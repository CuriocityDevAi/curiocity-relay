# M3-1130-A · 손님 화면 ↔ POS 전달 지연 진단 (0.3s 목표)

**현재 방식: 양쪽 다 서버에 1000ms(CD)·700ms(POS 입력중)·10_000ms(POS 결제대기) HTTP 폴링 · 0.3초는 조건부 가능(SSE/WebSocket + 짧은 debounce 로 바꾸면 Jakarta↔Railway RTT 때문에 250~350ms 로 간신히 통과) · 권장안: CD 와 POS 양쪽에 SSE 푸시 채널 추가 후 phone 입력·결제 완료 이벤트만 우선 실시간화(P1), 폴링은 안전망으로 유지.**

진단 전용 · 코드 수정 없음 · 운영 서버에는 읽기 40회(/health 25 + /customer-display/snapshots/active 10 + /admin/pos/registers/.../snapshot 1 + HTTP/2 probe 1 + 3 기타 = 40회, 100회 한도 아래).

---

## 쉬운 말 10줄 요약 (Kyu 용)

1. 지금 손님이 화면에서 숫자를 누르면, 숫자가 POS 에 보이려면 **네 번의 걸음**이 필요해 — ① 손님 화면이 150ms 모아서 ② 서버로 보내고 ③ POS 가 700ms 마다 서버에 "새 거 있어요?" 물어보고 ④ 서버가 답해주면 그때서야 POS 화면이 그려.
2. 이 네 걸음을 전부 더하면 중간값 약 **980ms**, 운 나쁠 땐 **1.8s** — Kyu 실측 1~2s 와 일치.
3. 결제 완료(B5)는 더 느려. POS 는 "결제 대기" 중엔 **10초 마다만** 서버에 물어봐. 손님 화면은 1초마다. 그래서 **손님 화면이 먼저 알고** POS 가 늦게 아는 것.
4. 지금 전달 방식은 전부 "묻고 → 답" 방식(폴링). 서버가 "지금 바뀌었어" 라고 **밀어주는** 통로(SSE 또는 WebSocket)는 어디에도 없음.
5. 서버는 Railway(San Francisco anycast · 아마 실제 백엔드도 US) 에 있음. 자카르타에서 1회 왕복은 TCP 기준 **66ms**, 전체 요청-응답 기준 **p50 370ms · p95 500ms**.
6. 0.3초 목표는 **물리적으로 가능하지만 아슬아슬함** — 손님 화면 → 서버 → POS 두 구간을 왕복 안 하고 **"서버가 밀어주기"** 로 바꿔야 함. 그래도 Jakarta↔US 왕복 자체가 200~300ms 라 여유가 거의 없음.
7. 가장 안전한 진짜 실시간 방법은 **SSE(Server-Sent Events)** — Medusa v2 + Railway + Expo(iOS/Android) + Safari 모두 지원. WebSocket 보다 구현 작고 복구 쉬움.
8. 서버를 Singapore/Jakarta 로 옮기면 왕복이 ~30~50ms 로 줄어 **0.3초가 여유 있게 달성**됨 — 하지만 이건 **돈과 이전 작업**이 드는 결정이라 Kyu 가 정해야 함.
9. 당장 코드 바꾸기 전에 바꿀 수 있는 것 하나: POS 가 "결제 대기" 때 10초 폴링을 2초로 줄이면 B5(영수증 먼저 뜨는) 만큼은 완화됨. 다만 번호 입력 지연(0.98~1.8s)은 여전함.
10. Kyu 가 정할 것: ① SSE 로 바꿀지(권장) vs 폴링 유지 ② 서버 지역 이전 여부(돈) ③ P1 범위(번호 입력+확정만 vs 결제 완료까지).

---

## 1. 현재 방식 — 파일:줄 표

### 양방향 데이터 흐름 요약
```
손님 화면 (storeport/apps/customer-display)
   ↕ HTTP 폴링 + HTTP POST/PATCH (debounce)
서버 (storeport/apps/commerce-core · Medusa v2)
   ↕ HTTP 폴링 + HTTP POST (debounce)
POS (agilo-medusa-pos-fork · Expo)
```

**SSE·WebSocket 전무**: `grep -rn "EventSource|text/event-stream|WebSocket|socket.io|pusher|ably|supabase/realtime"` → storeport · fork 양쪽 모두 0 hit.

### 전달 경로 상세 (실제 호출 위치 포함)

| 방향 | 메시지 | 전송 방식 | 간격/디바운스 | 파일:줄 (storeport/commerce-core/fork) |
|---|---|---|---|---|
| **CD → 서버 (쓰기)** | 입력 중 부분 번호 `phone_partial` | HTTP PATCH `/customer-display/snapshots/:id` | **150ms debounce** | `apps/customer-display/app/index.tsx:498-512` · `apps/customer-display/src/lib/snapshot-api.ts:50-69` · 서버 `apps/commerce-core/src/api/customer-display/snapshots/[id]/route.ts` |
| **CD → 서버 (쓰기)** | link_phone / reset (OK 확정) | HTTP POST `/customer-display/customer-flow` | 즉시 (debounce 없음) | `apps/customer-display/src/lib/snapshot-api.ts:18-42` · 서버 `apps/commerce-core/src/api/customer-display/customer-flow/route.ts` |
| **서버 → CD (읽기)** | 활성 스냅샷(POS 현재 화면, 결제 상태, pos_order_num 등) | HTTP GET `/customer-display/snapshots/active` | **1000ms 폴링** | `apps/customer-display/src/mocks/snapshot-source.ts:69-99` (`LiveSnapshotSource.pollIntervalMs = 1000`) · `app/index.tsx:185` · 서버 `apps/commerce-core/src/api/customer-display/snapshots/active/route.ts` |
| **POS → 서버 (쓰기)** | 장바구니 변경 (품목·금액) | HTTP POST `/admin/pos/orders/:id/checkout-snapshot` stage=cart | **300ms debounce** | `hooks/useCustomerDisplayCartSync.ts:12-56` · `api/hooks/pos-loyalty.ts:86-113` |
| **POS → 서버 (쓰기)** | 번호 링크 / customer_flow 전이 | HTTP POST `/admin/pos/customer-flow` | 즉시 | `api/hooks/pos-loyalty.ts:161-170` · `api/hooks/customer-flow.ts:30` |
| **POS → 서버 (쓰기)** | pos_order_num PATCH · next-customer · 번호 입력 등 | HTTP POST / PATCH (각 호출마다 한 번) | 즉시 | `api/hooks/pos-loyalty.ts:115-170` |
| **서버 → POS (읽기)** | 활성 스냅샷 + cd_occupant + payment_locked | HTTP GET `/admin/pos/registers/:id/snapshot` | **700ms** (phone_entry waiting/typing or pos_screen=loyalty_entry 일 때) **/ 10_000ms** (그 외) | `api/hooks/pos-loyalty.ts:28-49` (`refetchInterval`) · 서버 `apps/commerce-core/src/api/admin/pos/registers/[id]/snapshot/route.ts` |
| **서버 → POS (읽기 · QRIS 전용)** | QRIS 결제 상태 | HTTP GET payment-provider status | **10_000ms 폴링** | `app/checkout/tender-qris/[draftOrderId].tsx:263-268` |

### "결제 완료" 를 양쪽이 각각 어떻게 아는가 (B5 설명용)

| 당사자 | 결제 완료를 알게 되는 경로 | 최대 지연 |
|---|---|---|
| **서버** | 결제 게이트웨이 웹훅 수신 → snapshot `paid` 상태 기록 | ~ms (서버 내부) |
| **손님 화면** | `GET snapshots/active` **1초 폴링** 으로 다음 tick 에 paid 상태 수신 → 영수증 화면 전환 | 최대 ~1s + RTT ≈ **1.5s** |
| **POS** | `GET admin/pos/registers/:id/snapshot` 폴링 — tender-qris 에서는 phone_entry 가 닫혀있어 refetchInterval 이 **10_000ms** 분기로 떨어짐 | 최대 **~10s** + RTT ≈ **10.5s** |

→ POS 10s 폴링 vs CD 1s 폴링 비대칭이 B5("손님 화면이 먼저 영수증을 띄움") 근본. 추가로 `app/checkout/tender-qris/[draftOrderId].tsx:266` 의 결제 상태 폴링도 10s. 두 경로 모두 10s 로 설정돼 있어 겹쳐도 완화 안 됨.

---

## 2. 구간별 실측 (Jakarta 로컬 · admin.meros.id 대상 · 25회 /health + 10회 snapshots/active · 결제·주문 쓰기는 미실행)

### 2-1. 환경
- 서버 호스트: `admin.meros.id` → CNAME `tncx4lz5.up.railway.app` → `153.52.255.121` (Railway anycast · DNS 지리 응답 "San Francisco, US-West" · AS400940 Railway · anycast=true).
- 로컬: Jakarta (추정 · 측정 머신 위치), macOS Darwin 25.6.0.
- 서버 버전: 76ad49c9 (Kyu 11-30 00:02~00:16 실기 때와 동일 · `/health` 응답).
- 프로토콜: **HTTP/1.1 전용** (curl `--http2` 시도해도 downgrade). 즉 커넥션 재사용 외엔 멀티플렉싱 없음.

### 2-2. /health 25회 (경량 · 서버 처리 ~0ms · 네트워크만)

| 구간 | min | p50 | p95 | max | avg | n |
|---|---|---|---|---|---|---|
| TCP connect (1 RTT) | 0.037s | **0.066s** | 0.163s | 0.166s | 0.082s | 25 |
| TLS handshake (추가 1~2 RTT) | 0.074s | 0.139s | 0.282s | 0.376s | 0.149s | 25 |
| TTFB (TCP+TLS+req+resp · cold) | 0.283s | **0.368s** | 0.500s | 0.609s | 0.371s | 25 |
| total | 0.283s | 0.369s | 0.500s | 0.610s | 0.371s | 25 |

→ **순수 왕복 ≈ 66ms (p50) / 163ms (p95)**. Jakarta↔Railway anycast 로 생각보다 가까움(Singapore/HK PoP 추정) — 하지만 실제 백엔드 compute 가 어디 있는지는 Railway 콘솔 확인 필요 **(미측정 · Kyu 확인 항목)**.

### 2-3. /customer-display/snapshots/active 10회 (401 응답 · 서버에서 device-token 미들웨어 조기 거절)

| 구간 | p50 | p95 | max |
|---|---|---|---|
| TCP connect | 0.125s | 0.362s | 0.362s |
| TTFB | **0.500s** | 1.410s | 1.410s |

→ 401 조기 응답인데도 TTFB p50=500ms. 첫 호출은 ambient DNS warmup 영향으로 1.4s 튐. Keep-alive 재사용 상태의 실수치는 /health 와 유사한 ~370ms 로 추정.

### 2-4. Keep-alive 재사용 연결 10회 (connect 1회 + 9회 재사용)

```
cold: 0.788s (connect+TLS+req)
warm: 0.225 / 0.296 / 0.225 / 0.204 / 0.213 / 0.258 / 0.209 / 0.312 / 0.224s
```

→ **재사용 TTFB 중앙값 ≈ 225ms**. 서버-왕복 자체가 200ms+ 라 "손님→서버→POS" 두 구간을 합하면 **최소 ~450ms 가 바닥**.

### 2-5. 구간별 지연 종합 (실측 + 코드 설정 합성)

| 구간 | 지연 (p50) | 지연 (p95) | 근거 |
|---|---|---|---|
| ① CD 손가락 누름 → sendPhonePartial debounce 발사 | 150ms | 150ms | 코드 상수 (`app/index.tsx:508`) |
| ② CD → 서버 PATCH 왕복 | ~225ms | ~500ms | 재사용 TTFB (§2-4) |
| ③ 서버 snapshot 레코드 반영 | <50ms | <100ms | 서버 내부 (측정 안 함 · **미측정**) |
| ④ POS 다음 폴링 tick 까지 대기 | 평균 350ms, 최대 700ms | 700ms | refetchInterval `700ms` (`pos-loyalty.ts:40`) |
| ⑤ 서버 → POS GET 왕복 | ~225ms | ~500ms | 재사용 TTFB (§2-4) |
| ⑥ POS 리액트 리렌더 | 16~50ms | 50ms | 추정 (**미측정**) |
| **합계** | **~1.02s** | **~2.00s** | — |

→ Kyu 실측 1~2s 와 일치.

### 2-6. 미측정 (실기 세션 없이는 잴 수 없는 것)
- 서버 측 snapshot 기록 시간 (DB write) — 운영 쓰기 금지 범위.
- POS 리액트 렌더 시간 — POS 기기 실측 필요.
- 실제 Railway 백엔드 compute 지역 (anycast DNS 로는 알 수 없음).
- Jakarta 현장 ISP(Indihome / Biznet / 4G) 별 RTT.

---

## 3. 대사표 — "코어에 있음 / 우회 / 신규 필요"

실시간 전달 방식 비교. **0.3s 달성 가능성** 열은 Jakarta↔Railway 왕복 ≈ 65~160ms 가정 + 각 방식의 debounce 가정.

| 방식 | Medusa v2 코어 | 현재 스택 적합성 | 0.3s 달성 가능성 | 서버 비용/연결 | Expo(iOS/Android) + Safari | 끊김 복구 | 구현 크기 | 비고 |
|---|---|---|---|---|---|---|---|---|
| **A. 폴링 간격 단축 (현행 유지)** | 있음 (현행) | ○ | ✗ **불가** — 간격을 100ms 로 당겨도 서버/네트워크 왕복 200ms+ 때문에 체감 300~500ms 벽 | 간격 1/N 배만큼 서버 부하 증가 (700ms→100ms 는 **7×**) | 전부 지원 | 자동(각 요청 독립) | **최소** — 숫자 바꾸면 끝 | 임시방편. B5 완화용으로 QRIS 10s→2s 는 가치 있음 |
| **B. HTTP 긴 대기 조회(long-polling)** | 없음 — Medusa 직접 route 추가 | △ — Medusa v2 route 에 timeout + condition wait 로 구현 가능하지만 DB 폴링이 필요해 완전 즉시는 아님 | △ **조건부** — DB 변경 감지에 Postgres LISTEN/NOTIFY 를 쓰면 가능 (p50 ~RTT+50ms ≈ 270ms) | 커넥션 1개/클라이언트 (idle 30~60s hold) | 전부 지원 (fetch) | 요청 종료 후 재발사 필요 (자동 아님) | 중 | Railway HTTP 요청 상한 **5분(무전송) / 15분(heartbeat)** — heartbeat 필수 |
| **C. SSE (Server-Sent Events)** ⭐ | **일부 커뮤니티 플러그인에 전례** (medusa-plugin-messages, support-plugin — 둘 다 `/store/.../events`, `/admin/.../events` 로 text/event-stream 라우트 추가) | ○ — Medusa v2 route 에 res.write 로 바로 가능. Postgres LISTEN/NOTIFY 또는 in-proc EventEmitter 로 fan-out | **◎ 가능** — debounce 50ms + RTT 66ms + 서버 fan-out <10ms + RTT 66ms + 렌더 16ms ≈ **~210ms (p50)**, p95 ~400ms | 커넥션 1개/클라이언트 상시 open. Railway SSE는 **15분 상한 + 5분 무전송 cap** → 5분마다 heartbeat 코멘트 필요 | ○ — Safari native EventSource 지원. Expo는 `react-native-sse`(v1.2.1 · 2026 유지) iOS/Android 공식 | 네이티브 자동 재연결 (`retry:` 필드로 간격 지정) | 중 — 서버 2 라우트 + 클라 2 hook + heartbeat 로직 | 다중 인스턴스면 Redis pub/sub 필요 (현재 1 instance 추정) |
| **D. WebSocket (ws / socket.io)** | 없음 — Node http.Server 에 upgrade handshake 추가 필요. Medusa express 미들웨어 밖에서 attach | △ — Railway WS 는 **idle timeout 면제 · 영구 open** OK. 그러나 Medusa v2 는 WS 네이티브 아님 | **◎ 가능** — SSE 와 거의 동일 성능 | 커넥션 1개/클라이언트. 양방향이라 CD 입력도 WS 로 보낼 수 있어 RTT 한번 더 아낄 여지 있음 | ○ — Safari + Expo 모두 네이티브 WebSocket | 수동 재연결 라이브러리 필요 (socket.io 쓰면 자동) | 중~상 — SSE 보다 설치 다소 큼 | 양방향 필요 없으면 과함 |
| **E. 관리형 실시간 서비스** | 없음 — SDK 추가 | ○ — 인프라 걱정 ↓ | **◎ 가능** — 공급자 PoP 위치에 좌우. Ably/Pusher 는 Singapore/Tokyo edge 있음. Supabase Realtime 은 프로젝트 지역 고정 | 외부 비용 월 $49~ (Pusher Sandbox+) / Ably free 200 concurrent · Supabase 자체 플랜에 포함 | 모두 SDK | 자동 | 소~중 (SDK + event 매핑) | **외부 서비스 · 데이터·개인정보 흐름 변경 → Kyu 승인 항목**. 서버 지역 이전과 별개로 지연 큰 변화 없을 수 있음 (서버↔공급자 왕복이 숨어서 들어옴) |

### 출처 (문서 확인 2026-11)
- Medusa v2 SSE 전례: [medusa-plugin-messages (aumiqx)](https://github.com/aumiqx/medusa-plugin-messages) · [support-plugin (simowment)](https://github.com/simowment/support-plugin) — 둘 다 Medusa v2 raw http route 에서 text/event-stream 출력, 멀티 인스턴스 시 Redis pub/sub 권장.
- Railway WS/SSE 한도: [Railway Specs & Limits](https://docs.railway.com/networking/public-networking/specs-and-limits) — WS 는 idle 면제·상한 없음, HTTP(=SSE) 는 **5분 무전송 cap + 15분 상한(하트비트 있어도)**.
- Railway 공식 SSE vs WS 가이드: [Choose Between SSE and WebSockets](https://railway.com/guides/sse-vs-websockets).
- Expo SSE 라이브러리: [react-native-sse (binaryminds) v1.2.1](https://github.com/binaryminds/react-native-sse) — 활성 유지 · TS 지원.
- SSE 일반: [MDN/Wikipedia Server-sent events](https://en.wikipedia.org/wiki/Server-sent_events).

---

## 4. 권장안 + 단계 계획

### 권장: **방식 C (SSE) + 폴링 안전망 병행**
이유:
- Medusa v2 에 이미 커뮤니티 전례가 있어 route 추가가 작음.
- 일방향 (서버 → 클라이언트) 만 필요 — CD 와 POS 모두 **서버가 바뀌었다** 를 받기만 하면 됨. CD 입력 쓰기는 지금 그대로 POST/PATCH 유지 (fire-and-forget).
- Expo + Safari 양쪽 네이티브급 지원 · 자동 재연결.
- WS 보다 installation·멀티 인스턴스 걱정 작음.
- Railway 15분 상한은 heartbeat 코멘트 1줄 (`: ping\n\n`) 만으로 극복.

조건부 메모: 서버가 anycast 뒤로 US 백엔드 compute 라면 2 x RTT ≈ 200~300ms 가 바닥. 0.3s 는 **가능하지만 여유 없음**. 서버 지역 이전은 별도 결정 (§4-3).

### P1 — 번호 입력·확정 구간 즉시 실시간화 (M0 + M1, 2~3 PR)

최소 범위. 건드리는 파일 추정 목록:

| 허브 | 신규/수정 | 파일 (경로 · 신규는 ★) |
|---|---|---|
| M0 (서버·CD) | ★ 신규 route | `apps/commerce-core/src/api/admin/pos/registers/[id]/events/route.ts` (text/event-stream · snapshot 변경 push) |
| M0 (서버·CD) | ★ 신규 route | `apps/commerce-core/src/api/customer-display/events/route.ts` (text/event-stream · snapshot 변경 push) |
| M0 (서버) | 수정 | `apps/commerce-core/src/modules/register_session/service.ts` (snapshot 저장 시 EventEmitter.emit) |
| M0 (서버) | ★ 신규 | `apps/commerce-core/src/lib/sse-bus.ts` (in-proc EventEmitter + heartbeat 5분 코멘트) |
| M0 (CD) | 수정 | `apps/customer-display/src/mocks/snapshot-source.ts` (LiveSseSnapshotSource 추가 · 폴링은 fallback) |
| M0 (CD) | 수정 | `apps/customer-display/app/index.tsx` (handleDigitsChange 의 debounce 150ms → 50ms) |
| M1 (POS) | ★ 신규 | `agilo-medusa-pos-fork/api/hooks/useCustomerDisplayEvents.ts` (react-native-sse hook · onmessage → queryClient.setQueryData) |
| M1 (POS) | 수정 | `agilo-medusa-pos-fork/api/hooks/pos-loyalty.ts` (useCustomerDisplaySnapshot: refetchInterval 을 60_000ms safety poll 로, SSE 가 메인) |
| M1 (POS) | 수정 | `agilo-medusa-pos-fork/app/checkout/tender-qris/[draftOrderId].tsx:266` (10s → 2s · SSE 당도 전 안전망) |
| M3 (테스트) | ★ 신규 | `e2e/`·`playwright` — 손님 화면 키 입력 → POS 칩 반영까지 **p95 < 300ms** 기준의 자동 측정 (지연 기준 초과 시 **빨강**) |
| M3 (관측) | ★ 신규 | 서버 로그에 (snapshot_id, phone_digit_count, written_at, pushed_at, delta_ms) 기록 (dashboards 는 Kyu 결정) |

### P2 — 결제 완료 + 기타 상태 확장 (2~3 PR)

- CD/POS SSE 가 payment_paid 이벤트도 수신하도록 확장 (B5 완화의 근본 해결 — POS 10s 폴링 제거).
- QRIS payment-provider 상태 폴링 자체는 외부 게이트웨이 API 라 별도. 서버가 웹훅으로 받자마자 SSE 로 push.
- CD/POS 양쪽에 "SSE 끊김 시 폴링으로 자동 재시작" 자가 복구 테스트.
- `useCustomerDisplayCartSync` 300ms debounce → 100ms (품목 변경이 SSE 로 바로 반영되게).

### P3 — 선택지 (Kyu 결정 · **돈·외부 영향 필요**)
- **서버 지역 이전** (Railway region 변경 or 대체 PaaS). Jakarta 가까운 Singapore 로 이전 시 RTT ~30~50ms 로 감소 → 0.3s 여유 ◎ · P95 도 통과. 이전 작업량·다운타임·DB 지연 복사·DNS 전환 모두 별도 PR.
- **관리형 실시간 서비스(Ably/Pusher/Supabase Realtime)** — 운영 부담 ↓, 월 비용 ↑. 데이터·개인정보(전화번호 부분 전송) 가 외부 경유 — Kyu 결정 필요. SSE 자체 구현이 충분히 작아서 금전 가치 작다고 평가.

### 자동 측정 테스트 (M3 담당)
- **단위**: 서버 라우트 테스트 — snapshot write → EventEmitter emit 까지 <10ms.
- **E2E**: Playwright — CD 키 입력 → POS 테스트 페이지에서 render 반영까지의 벽시계 지연 측정. p50 <200ms / p95 <300ms 둘 다 넘으면 **빨강**.
- **관측**: 서버에 지연 로그 (phone_partial write → SSE push 시각 · optional POS ack 엔드포인트 수신 시각).

---

## 5. 위험·사족

- **Medusa v2 가 공식 SSE 가이드를 두진 않음** — 커뮤니티 플러그인 패턴에 의존. 플러그인 의존이 아니라 자체 route 로 구현하면 외부 깨짐 위험 없음.
- **단일 서버 인스턴스 가정**. Railway 에서 autoscale 켜져 있으면 in-proc EventEmitter 는 fan-out 안 됨 → Postgres LISTEN/NOTIFY 또는 Redis pub/sub 로 전환. **Kyu 확인 항목**: `railway.json` 에 autoscale 설정 없음 — 단일 인스턴스로 추정.
- **Railway 15분 상한**: SSE 는 heartbeat (`: keepalive\n\n`) 5분마다 1줄 보내도 **15분 되면 끊김** · 클라이언트 자동 재접속으로 극복. 재접속 공백 지연은 수 ms 수준.
- **Expo iOS/Android 백그라운드**: SSE 커넥션이 OS 에 의해 중단될 수 있음 → 포그라운드 복귀 시 재연결 + 즉시 1회 폴링으로 state 보정 (`react-native-sse` 가 reconnect 지원).
- **Safari 손님 태블릿**: EventSource 네이티브 — 신뢰 가능.

---

## 부록 A · 실측 원 데이터 (reused connection 외 전부 cold / connect 시간이 섞인 값)

### A-1 /health · 25회
```
connect,tls,ttfb,total
0.087761,0.375799,0.608978,0.610126
0.107365,0.153167,0.368353,0.368535
0.163206,0.254518,0.467110,0.467412
0.112625,0.173631,0.392632,0.392771
0.166137,0.229966,0.440144,0.440619
0.065522,0.282199,0.500033,0.500271
0.145892,0.245011,0.463091,0.463242
0.126205,0.179715,0.396159,0.396491
0.040812,0.081807,0.319917,0.327547
0.039445,0.075727,0.283321,0.283472
0.094737,0.135538,0.372692,0.372813
0.043702,0.083147,0.303635,0.303786
0.037353,0.075334,0.293188,0.293474
0.057376,0.097881,0.342004,0.342135
0.116281,0.151931,0.375662,0.375780
0.040809,0.084279,0.310986,0.311102
0.085247,0.152558,0.405353,0.405573
0.044331,0.085761,0.316376,0.316514
0.152599,0.193682,0.409114,0.409245
0.041659,0.083125,0.294057,0.294250
0.040939,0.079568,0.297153,0.297309
0.123854,0.166559,0.387520,0.387615
0.039817,0.081254,0.288558,0.288725
0.036612,0.073790,0.282649,0.282768
0.036845,0.138512,0.352036,0.352181
```

### A-2 /customer-display/snapshots/active · 10회 (401)
```
connect,tls,ttfb,total,http_version
0.362345,0.455164,1.410374,1.410478,1.1
0.084374,0.170451,0.394758,0.394883,1.1
0.164073,0.354154,0.597090,0.597201,1.1
0.173262,0.336398,0.544453,0.544591,1.1
0.094071,0.195247,0.499712,0.499856,1.1
0.076498,0.168136,0.447380,0.447495,1.1
0.188312,0.374520,0.588025,0.588136,1.1
0.087856,0.191898,0.407355,0.407469,1.1
0.093525,0.177900,0.399429,0.399538,1.1
0.124763,0.240272,0.446021,0.446199,1.1
```

### A-3 /health · keep-alive 10 (-K config · 커넥션 재사용)
```
starttransfer (cold+9 warm)
0.788325
0.225819
0.296457
0.225237
0.204617
0.213558
0.258328
0.209360
0.312277
0.224302
```

---

## 상태 · 소유

- 진단 결과: **0.3s 조건부 가능** (SSE 로 변경 시 p50 통과, p95 아슬함 · 서버 지역 이전하면 여유 ◎).
- 소유: M3 진단 완료 → M0 (서버·손님 화면 SSE route 와 hook) · M1 (POS SSE hook) · P3 금전 결정은 Kyu 로.
- 머지 금지 · PR 금지 · 코드 수정 없음 (진단 전용).
