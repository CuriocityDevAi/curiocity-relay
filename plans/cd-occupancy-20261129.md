# 계획서 — 손님 화면 점유 규칙 (M0-1129-E · 계획서만)

범위: 손님 화면(CD) · POS 결제 완료 화면 + Cart·Checkout·Payment 화면의
"누가 CD 를 잡고 있는가" 규칙. 제품 코드는 이 라운드에서 **한 줄도 고치지 않는다**.
이 문서는 오케가 M0(storeport)·M1(POS) 로 발부할 구현의 사전 합의.

**근거 원장**
- `ledger/decision-cd-occupancy-20261129.md` — 확정 규칙 1~10, 미정 1건 (정본).
- `ledger/decision-success-buttons-20261129.md` — 11-29 04:22 결정 (**이 문서가 일부 대체**).
- `ledger/decision-qris-phone-ab-20261129.md` — QRIS A·B.
- `ledger/decision-cd-pos-sync-flow-20261125.md` · `-v4-20261126.md` · `-case2-20261126.md`
  — 기존 CD/POS 동기 규칙.

**관련 열린 PR** (살려 쓸지 닫을지는 §5 권고)
- `agilo-medusa-pos-fork#307` — Sell/products 포커스에서 CD reset 래치 발사.
- `curiocity-relay#85` — 위 PR 의 명세 반영 (SUCC-AUTO-RESET-CD 신설).

---

## 1. 지금 코드가 어떻게 동작하는지 (규칙 1~10 대사표)

각 규칙에 대해 "**지금 동작(파일:줄)** / **판정** (이미 맞음 · 바꿔야 함 · 새로 필요)".

### 규칙 1 — Hand over: POS 는 Sell · CD 는 진행 중이면 대기, 끝났으면 즉시 초기화

| 포인트 | 파일 : 줄 | 지금 동작 | 판정 |
|---|---|---|---|
| POS Hand over 처리 | `agilo-medusa-pos-fork/app/checkout/success/[orderId].tsx:169-179` | `fulfillOrder.mutateAsync` → `router.replace('/products')`. CD reset 신호 **없음**. | **이미 맞음** (POS 측) |
| `pos_screen` 해제 | 같은 파일 `117-124` (useEffect cleanup) | success 화면 unmount 시 `setPosScreenHint(null)` → 다음 폴링에서 `pos_screen='idle'` 유사 효과. 하지만 snapshot 자체는 그대로. | **바꿔야 함** — "진행 중일 땐 reset 금지" 를 서버가 보장해야. 지금은 이 unmount 가 CD 를 바꾸는 유일한 신호 (약함). |
| `fork#307` Sell/products 포커스 reset 래치 | `agilo-medusa-pos-fork/lib/customer-display-reset-latch.ts` (미머지) + `app/(tabs)/sell.tsx`·`products.tsx` useFocusEffect | Hand over/Done/View-order→Sell 시 `customer-flow action=reset` 발사. **진행 중/끝남 구분 없음** — 즉시 reset. | **규칙 1 과 충돌 — 재설계** (§5 PR 권고) |
| CD 선택 로직 | `apps/customer-display/src/lib/cd-screen-selector.ts:93-118` + `app/index.tsx:319-406` | `cdSnapshot` 이 서버 snapshot 그대로. POS 가 reset 을 보내도 그 레지스터의 phone_entry_open paid snapshot 이 살아있으면 CD 는 keypad 유지. | **이미 맞음** (서버가 보내준 것을 그대로 그린다) |
| 서버 "진행 중" 판정 | `apps/commerce-core/src/modules/register_session/lifecycle.ts:82-118` `isPostSettlementStale` | `customer_flow_state ∈ {entering, first_visit, confirming, confirmed}` 이면 settled 로 안 봄 — paid snapshot 을 CD 응답에서 **제외 안 함** (keypad/earned 유지). | **이미 맞음** (진행 중 가드) |
| 서버 "끝남" 판정 | 같은 파일 `113-117` | `skipped_at` · `customer_phone` · `phone_deferred` 중 하나면 settled → 30s 뒤 CD 응답에서 제외. | **바꿔야 함** — "끝남 = Points earned 5초 경과 or Skip 누름". 현재는 `customer_phone` 세팅만으로 settled 간주 (confirmed 는 위 ①로 가드 하지만 **confirmed_at + 5s 경과** 조건 미구현). |

### 규칙 2 — Hand over 없이 다음 카트 시작(B): 같은 규칙

| 포인트 | 파일 : 줄 | 지금 동작 | 판정 |
|---|---|---|---|
| `pickBestSnapshot` 랭킹 | `lifecycle.ts:168-203` | ① phone_entry_open(paid+window+미연결, oldest paid_at) > ② active(newest updated_at) > ③ paid. | **이미 맞음** (랭킹 자체는 규칙 2 를 자연히 만족) |
| 다음 카트 들어오면 CD 전환 | 같은 랭킹 — 1번이 `isPhoneEntryOpen=false` 로 떨어지면 2번 active 가 CD 를 잡음. | 1번 **끝남** 판정이 confirmed_at+5s 로 조여지면 자연 동작. | **바꿔야 함** (규칙 1 끝남 판정 개선과 연동) |

### 규칙 3 — 앞 손님 진행 중일 때 POS 는 새 카트 담기·Checkout 허용 · Payment 만 비활성

| 포인트 | 파일 : 줄 | 지금 동작 | 판정 |
|---|---|---|---|
| 새 카트 생성 | `agilo-medusa-pos-fork/api/hooks/draft-orders.tsx:157` `++_sessionOrderCounter` · Sell 탭에서 상품 클릭 | 1번 진행 중이어도 상품 클릭하면 신규 draft 생성 (멀티 draft). | **이미 맞음** |
| Checkout 허용 | `app/checkout/[draftOrderId].tsx` | 진입 가드 없음 → 아무 draft 로도 checkout 가능. | **이미 맞음** |
| Payment 버튼 비활성 (앞 손님 진행 중) | `app/checkout/[draftOrderId].tsx:368-425` (Cash/Card/QRIS 3 버튼) · `tender-cash/[draftOrderId].tsx` · `tender-qris/[draftOrderId].tsx` | **없음** — 1번이 keypad 점유 중이어도 2번 Payment 로 바로 진입 가능. | **새로 필요** — 서버 응답에 `payment_locked` 또는 `cd_occupant` 필드 필요. |
| 유사 기존 가드 | `tender-qris/[draftOrderId].tsx:360-384` (busy 배너 "Show QR here") | QRIS 에만 busy 배너 (CD 가 다른 주문에 잡혔다고 표시 · 하지만 Payment 자체는 비활성 아님) | **참고용** — 같은 신호를 Cash/Card 포함 공통화해야. |

### 규칙 4 — Payment 해제: 앞 손님 끝남 또는 캐셔 초기화 아이콘

| 포인트 | 파일 : 줄 | 지금 동작 | 판정 |
|---|---|---|---|
| "앞 손님 끝남" 전파 경로 | 폴링 — POS 가 1 Hz~0.7 Hz 로 `GET /admin/pos/registers/:id/customer-display/snapshot` 를 호출. | 끝나는 순간 서버 snapshot 의 `phone_entry_open=false` + `customer_flow.locked=false` 로 떨어짐 → 다음 폴링에서 UI 반영 (지연 ~1s). | **바꿔야 함** — `payment_locked` 필드 신설(+ `cd_occupant: {order_id, pos_order_num}`) 후 UI 가 그 필드만 보도록. |
| 캐셔 초기화 아이콘 | `agilo-medusa-pos-fork` : 존재 X. relay#85 명세 `SUCC-RESET-CD` 예정. | 지금은 없음 (fork#307 이 Sell 포커스 자동 reset 만 넣음). | **새로 필요** — `POST /admin/pos/registers/:id/release-cd` (또는 `release-occupying-order`) 신설. UI = `cd-phone-status` 칩 왼쪽 44pt 아이콘. |

### 규칙 5 — Payment 잠금 표시(C): 비활성 버튼 밑 "손님 화면: #1 번호 입력 중" + 초기화 아이콘

| 포인트 | 파일 : 줄 | 지금 동작 | 판정 |
|---|---|---|---|
| 현재 잠금 표시 | **없음**. | | **새로 필요** — Payment 비활성일 때 버튼 아래 캡션 1줄 + 아이콘. |
| 아이콘 배치 | relay#85 `SUCC-RESET-CD` 는 성공 화면 chip 왼쪽. | 성공 화면용만 명세 중. 규칙 5 는 **Payment 화면**에도 같은 아이콘 필요. | **새로 필요** — 공용 컴포넌트로 `POS-HDR-RESET-CD`(옆에 두면 모든 화면 공통). 또는 Payment 잠금 캡션 옆. |

### 규칙 6 — 초기화 아이콘: 상태 무관 즉시 초기화 (주문은 보존)

| 포인트 | 파일 : 줄 | 지금 동작 | 판정 |
|---|---|---|---|
| 기존 reset 경로 | `apps/commerce-core/src/modules/register_session/service.ts:588-600` `clearSnapshotForRegister` (active 만 expire · paid 보존) · `462-497` `nextCustomerForRegister` (전부 expire + idle 재심기) | 둘 다 주문 자체는 안 건드리지만, **snapshot 레벨에서 paid 를 어떻게 다룰지** 가 다름. | **바꿔야 함** — 신규 메서드 `releasePhoneEntryForRegister(register_session_id)`: 현재 점유 paid snapshot 만 `released_at=now` 세팅 → `isPhoneEntryOpen=false` + `isPostSettlementStale=true` 로 떨어뜨림. 다른 paid snapshot 의 link_open_until 는 보존. |

### 규칙 7 — 자동 시간 초과 없음 (입력 중이면 계속 기다림)

| 포인트 | 파일 : 줄 | 지금 동작 | 판정 |
|---|---|---|---|
| 20초 keypad 타임아웃 | `apps/customer-display/app/index.tsx:166-169` `keypadTimeoutSec: 20` + `KeypadAfterScreen` onTimeout. | 손님이 20초 아무 입력 없으면 skip 자동 호출. | **바꿔야 함** — 규칙 7 "자동 시간 초과 없음" 과 충돌. 11-25 결정 1 의 20초 자동은 결제 완료 뒤 구간 한정이었고, 11-29 결정 B 가 이를 대체 (Skipped 5초 → 영수증+재입력 화면 유지 · 자동 Welcome 금지). → **keypad 입력 중 20초 skip 은 삭제**. |
| 유기 ghost 가드 | `lifecycle.ts:80 PHONE_ENTRY_ABANDON_MS = 120_000` | paid 뒤 2분 동안 아무 반응 없으면 phone_entry_open 꺾임. | **유지 vs 삭제 — Kyu 결정 필요** (§4-K1). |

### 규칙 8 — 번호 칩: 어느 카트 손님인지 카트 번호 표시

| 포인트 | 파일 : 줄 | 지금 동작 | 판정 |
|---|---|---|---|
| 번호 칩 | `apps/customer-display/src/components/cd-sync/ReceiptScreen.tsx` · `cd-sync.tsx` + `pos-chip-badge` (복구 완료 storeport#470) | `#N` 하나 (주문 번호). | **바꿔야 함** — "POS 가 #2 를 보고 있어도 '#1 · 입력 중…' 표시" 하려면 POS 측 칩을 **점유 중 주문의 pos_order_num 로 바꿔야**. 응답 필드 `cd_occupant.pos_order_num` 가 있으면 자연. |

### 규칙 9 — Skip 뒤: 5초 → 영수증 + 다시 입력 버튼 화면 (= "끝남")

| 포인트 | 파일 : 줄 | 지금 동작 | 판정 |
|---|---|---|---|
| Skipped 5초 타이머 | `apps/customer-display/app/index.tsx:434-453` | **3초** · `setTimeout(() => setSkippedDismissed(true), 3000)`. 3s 뒤 paid 면 `cdSnapshot=null` → MainScreen(Welcome), 결제 전이면 `customer_flow=none` 오버라이드. | **바꿔야 함** — 11-29 결정 B 는 **5초** + "paid 상태면 Welcome 금지 · 영수증 + 재입력 버튼 유지". 2 곳 수정: 타이머 3000 → 5000, paid 분기에서 Welcome 전환 → 영수증 + 재입력 버튼 화면 유지. |
| "다시 입력" 버튼 | `apps/customer-display/src/components/cd-sync/SkippedPanel.tsx` (`skipped-enter-phone-button` testID) | 존재. | **이미 맞음** |

> **[대체됨 · 12-02 Kyu 결정 · `decision-cd-thankyou-20261202.md`]** 11-29 결정 B "영수증+재입력 유지" 는 Skipped 5초 → **감사합니다 5초 → Welcome** 으로 대체. 타이머 "바꿔야 함" 판정은 storeport #527 (R2 · `CD_SKIPPED_WINDOW_MS`=10000) · #528 (R3 · `SkippedPanel` thanks-only 분기) 로 완료. `plans/cd-thankyou-flow-20261202.md` §4.2 참조.

### 규칙 10 — View order · Next customer 삭제 · Pre-order/Delivery Done

| 포인트 | 파일 : 줄 | 지금 동작 | 판정 |
|---|---|---|---|
| View order | `agilo-medusa-pos-fork/app/checkout/success/[orderId].tsx:208-223` `onViewOrder` | `router.navigate('/(tabs)/orders')` → 상세 modal push. Success 화면 unmount → `setPosScreenHint(null)`. CD 는 pickBestSnapshot 이 선택한 상태 유지. | **이미 맞음** (CD 자동 유지) |
| Next customer 삭제 | 같은 파일 `295` `onNextCustomer` 아직 존재. relay#85 가 삭제 명세. | 버튼은 여전히 있음. | **바꿔야 함** (삭제 — fork#307 가 이미 삭제 반영) |
| Pre-order/Delivery Done | 같은 파일 `181-187` `onDone` | 존재. CD reset 명시 신호 없음 (unmount cleanup 만). | **바꿔야 함** — Done 눌러도 "진행 중이면 대기, 끝났으면 reset" 규칙 적용. |

---

## 2. 상태 모델 제안 (서버 단일 원천)

### 2.1 신설 개념

- **점유 주문** (`cd_occupant`) — "손님 화면을 잡고 있는 결제 완료 주문". `register_session` 당 0 또는 1 개. 서버 산출.
- **점유 상태** (`cd_occupancy_state`) — `none` · `in_progress` · `finished` · `released`.
  - `in_progress` — 손님이 번호 입력 중(entering/first_visit/confirming) 또는 Points earned 5초 이내.
  - `finished` — Points earned 5초 경과, 또는 Skipped 5초 경과 (영수증+재입력 버튼 유지 상태).
  - `released` — 캐셔 초기화 아이콘 or 다음 카트가 CD 를 승격해 가져간 상태.
- **해제 요청** (`cd_release_requested_at`) — Hand over · Done · (Sell 복귀) 가 보낸 "끝나는 순간 놓아 달라" 신호. `in_progress` 이면 유지하다가 `finished` 되는 순간 released 로 전환.

### 2.2 데이터 위치

- **단일 원천 = 서버** (`order_snapshot` row + 파생 계산).
- 기존 컬럼 재사용 + 신규 2 컬럼:
  - `customer_flow_confirmed_at` (이미 존재) — Points earned 5초 타이머 시작점.
  - `skipped_at` (이미 존재) — Skipped 5초 타이머 시작점.
  - **신규** `cd_release_requested_at: Date | null` — POS 가 Hand over/Done/Sell 복귀 시 세팅.
  - (선택) **신규** `cd_released_at: Date | null` — 해제 완료 시각. `released` 상태 식별용.

### 2.3 서버 파생 규칙 (단일 함수)

`deriveCdOccupancy(snapshot, now)` → `{ state: 'none'|'in_progress'|'finished'|'released', occupant?: {order_id, pos_order_num}, points_earned_elapsed_ms?, skipped_elapsed_ms? }`.

```
if snapshot.snapshot_state != 'paid' → 'none'
if snapshot.cd_released_at → 'released'
if flow.state ∈ {entering, first_visit, confirming} → 'in_progress'
if flow.state == 'confirmed' and now - confirmed_at < 5000ms → 'in_progress'
if flow.state == 'confirmed' and now - confirmed_at ≥ 5000ms → 'finished'
if flow.state == 'skipped' and now - skipped_at < 5000ms → 'in_progress'  # Skipped 5s 안
if flow.state == 'skipped' and now - skipped_at ≥ 5000ms → 'finished'      # 영수증 + 재입력
otherwise → 'finished'
```

- `cd_release_requested_at` 세팅돼 있고 위 함수가 `finished` 를 돌려주면 서버가 바로 `cd_released_at = now` 로 돌려놓는다 (다음 폴링에서 released).

### 2.4 Snapshot 선택 (`pickBestSnapshot` 수정)

현재 랭킹 (`phone_entry_open > active > paid`) 을 다음으로 변경:

1. **`cd_occupancy_state ∈ {in_progress, finished}` 인 paid snapshot** (가장 오래 전 paid_at).
2. active (newest updated_at).
3. 그 외 paid.

→ 규칙 1·2 가 자연히 만족. 캐셔 초기화 아이콘이 `cd_released_at` 를 세팅하면 ① 에서 빠지고 ② 가 승격.

### 2.5 타이머의 "주인"

- **Points earned 5초** · **Skipped 5초** = **서버 시각 기준**. 서버는 `customer_flow_confirmed_at` · `skipped_at` 만 저장. 클라(CD · POS)는 매 폴링에서 `cd_occupancy_state` 를 서버가 돌려준 값 그대로 쓴다.
- **재접속·새로고침**: 서버 상태만 보면 자연 복원. CD 가 중간에 빠져도 server_now - timer_start 로 즉시 올바른 분기.
- 손님 화면 자체의 "다 끝나면 5초 뒤 전환" UI 애니메이션은 서버 상태를 그대로 그리므로 폴링 1 틱 (≤ 1s) 지연은 그대로 둔다 (Kyu 11-27 "지금보다 40% 는 늦게" 기조 유지).

### 2.6 API 계약 초안 (v1.5 · docs/contracts/cd-sync-contract-v1.4.md 확장)

**응답 필드 추가** (`OrderSnapshot` + session-level 요약):

```ts
// 기존 + 추가 (session-wide)
type CdSyncSnapshotResponse = {
  snapshot: OrderSnapshot | null;  // pickBestSnapshot 결과
  cd_occupant: {
    order_id: string;
    pos_order_num: number | null;
    state: 'in_progress' | 'finished';  // released·none 이면 필드 자체 생략
  } | null;
  payment_locked: boolean;         // = cd_occupant !== null && 호출자 order ≠ occupant
  server_now: string;              // 기존
};

// 신규 action (customer-flow endpoint 확장)
type CustomerFlowAction =
  | { action: 'start_entry' }
  | { action: 'cancel_entry' }
  | { action: 'request_release'; order_id: string }   // Hand over/Done
  | { action: 'force_release'; register_session_id: string };  // 캐셔 초기화 아이콘
```

**신규 엔드포인트**:
- `POST /admin/pos/orders/:id/request-cd-release` — Hand over/Done/Sell 복귀 공통.
  입력: 없음. 동작: 해당 order_id 의 snapshot 에 `cd_release_requested_at = now` · `isPostSettlementStale` 판정이 `finished` 면 즉시 released 로. 응답: `{ ok: true, state: 'in_progress'|'released' }`.
- `POST /admin/pos/registers/:id/release-cd` — 캐셔 초기화 아이콘 (상태 무관 즉시).
  동작: 현재 session 의 occupying paid snapshot 에 `cd_released_at = now`. 응답: `{ ok: true, released_order_id: string|null }`.

**POS 응답 소비**:
- Cart·Checkout·Payment 화면 = `payment_locked` 를 보고 Payment 버튼 비활성 + 캡션 `"손님 화면: #${cd_occupant.pos_order_num} 번호 입력 중"`.
- Cart 칩에 `#${cd_occupant.pos_order_num}` 표시 (규칙 8).
- Payment successful 화면 Hand over 버튼 = 성공 시 `request-cd-release` 추가 호출 (fulfill 과 병렬). POS 는 Sell 로 이동하지만 CD 는 서버 판정대로.

---

## 3. 경계 사례 표

각 행 = 한 줄 기대 동작. **Kyu 결정 필요**는 §4 로 분리.

| # | 시나리오 | 기대 동작 |
|---|---|---|
| E1 | Hand over → 손님 계속 입력 → Correct → 적립 5초 → #2 로 전환 | POS 즉시 Sell. CD 는 keypad → confirming → earned 5s → 서버가 released 세팅 → pickBestSnapshot 이 #2 (active) 승격. |
| E2 | Hand over 후 fulfilled 된 주문에 늦게 번호 연결·적립 | fulfilled 여부와 무관. link_open_until(EOB) + `cd_occupancy_state='in_progress'` 이면 적립 가능. 이미 released 면 LateLink (매니저 PIN) 경로. |
| E3 | Skip → 5초 뒤 영수증+재입력 → 재입력 누름 (재점유) · 그 사이 #2 Payment 시작됨 | Skip→5s 뒤 **finished** (CD 는 영수증+재입력 버튼 유지 / POS 가 아직 success 면 Payment 는 해제됨). 손님이 재입력 누르면 action=start_entry → 서버가 `cd_release_requested_at`·`cd_released_at` 은 없고 flow.state=entering → **다시 in_progress**. 이미 #2 Payment 가 눌려서 결제 중이면? → **Kyu 결정 필요 K2**. |
| E4 | Ask again (POS 가 Skipped 상태에서 재요청) | 기존 `start_entry` 그대로. CD = keypad 재진입. `cd_occupancy_state` 는 다시 in_progress. |
| E5 | QRIS 결제 전 번호 입력 (QR 표시 중) | 결제 전 번호 입력 (기본 흐름 ②) 은 **점유와 무관**. `cd_occupant` 은 paid snapshot 만 대상. QRIS 생성 전/중 는 active snapshot → payment_locked 판정 밖. |
| E6 | 결제 전 번호 입력 (Cash/Card) = 기본 흐름 ② | E5 와 동일. `payment_locked` 여부는 "다른 손님의 paid snapshot 이 CD 점유 중인지" 로만 판정. |
| E7 | 카트 #2 · #3 동시 (앞 #1 아직 진행 중) | #2 cart 생성·Checkout OK. #3 cart 생성·Checkout OK. 둘 다 Payment 비활성. 1 끝남 → 둘 중 `active + newer updated_at` 이 승격 (현 랭킹). Payment 는 #2·#3 중 **먼저 Checkout 시트 연 쪽** 이 아니라 **CD 가 승격한 그 order** 만 해제. → **Kyu 결정 필요 K3** ("#2·#3 둘 다 해제 vs 한 번에 한 장만"). |
| E8 | 카트 #2 비우거나 삭제 | 기존 Cart X 처리. 점유와 무관. #1 승격 조건 유지. |
| E9 | 초기화 아이콘을 **점유 없을 때** 누름 | 서버 응답 `{ok:true, released_order_id: null}`. CD 는 Welcome 유지 (변화 없음). POS 는 silent (toast 없음). |
| E10 | POS 새로고침 | 폴링 재개 → `cd_occupant` 재수신 → Payment 잠금/칩 자동 복원. 로컬 상태 없음. |
| E11 | 손님 화면 새로고침 | `cd_occupancy_state` 를 서버 시각 기준으로 재계산 → earned 5s 남은 ms 또는 Skipped 5s 남은 ms 그대로 반영. |
| E12 | View order → 상세 → Hand over | Hand over 시 상세에서 `request-cd-release` 호출. 성공 화면에서의 Hand over 와 동일 경로. |
| E13 | Pre-order Done | pre-order 는 결제 완료 화면에 Hand over 대신 Done. Done = `request-cd-release` 호출 (Hand over 와 같음). CD 는 진행 중이면 대기. |
| E14 | `cd_release_requested_at` 세팅된 상태에서 손님이 번호 입력을 아직 시작도 안 함 (flow.state=none · paid+3s 전) | `in_progress` 로 간주 (손님이 아직 "해볼 기회" 가 있음). CD 자동 start_entry 기존 3초 (receipt-full→keypad) 그대로. 시작하면 자연 흐름. 시작하지 않고 `PHONE_ENTRY_ABANDON_MS` 넘김 → `finished` → released. **Kyu 결정 필요 K1** (ABANDON 유지 여부). |
| E15 | Hand over 뒤 fulfill 성공·CD 는 아직 진행 중 → 손님이 Skip 누름 | POS 는 Sell. CD 는 Skipped 5s → finished → released → Welcome (POS 는 그대로 Sell). 손님이 재입력 누르면? CD 는 다시 in_progress 가 되지만 POS 는 이미 Sell 이라 성공 화면 UI 없음 — **점유 재발생**. #2 Payment 는 다시 잠김. → **Kyu 결정 필요 K4** (Hand over 뒤 재점유 허용 vs 금지). |
| E16 | Payment 잠금 중 캐셔가 초기화 아이콘 → 즉시 해제 → Payment 누름 | 서버가 `cd_released_at` 세팅 → 다음 폴링 (≤1s) 에서 `payment_locked=false` → POS Payment 활성. race 가능 (아이콘 누르자마자 Payment): POS 가 `payment_locked=true` 여도 Payment 호출을 서버가 거절해야 안전 — 이미 결제 라우트는 register 상태 체크 안 함 → **새 서버 가드 필요** (`beforePaymentCapture` interceptor 에서 `cd_occupant` 체크). → **구현 시 서버 가드 필수**. |

---

## 4. Kyu 결정 필요 목록 (추측 금지 · 쉬운 말 설명 + 권장안)

### K1. `PHONE_ENTRY_ABANDON_MS` (2분) 를 유지할지
- **쉬운 말**: 손님이 결제 후 번호를 안 넣고 2분이 지나면 지금은 서버가 자동으로 손님 화면을 놓는다. 새 규칙은 "자동 시간 초과 없음"(규칙 7) 이라 이것도 삭제해야 하는 것 아닌지.
- **권장안**: **삭제**. 캐셔가 눈으로 보고 초기화 아이콘을 누르는 것이 규칙 7 의 취지. 자동 해제는 캐셔가 자리에 없을 때 다음 손님 결제를 막는 유일한 실제 피해만 막으면 되는데, 그건 규칙 3 의 Payment 잠금 표시 + 초기화 아이콘으로 충분. 유지하면 "자동 시간 초과 없음" 원칙과 충돌.

### K2. Skip 뒤 "finished" 상태에서 #2 Payment 가 이미 시작된 뒤 손님이 재입력 → 재점유 허용?
- **쉬운 말**: 1번 손님이 Skip 했다. 5초 지나서 2번 Payment 가 시작됐다. 그 사이 1번이 다시 "번호 입력" 을 누르면 어떡할지. 지금 규칙 9 는 "다시 입력을 누르면 다시 진행 중" 이지만 2번 Payment 가 시작된 상태.
- **권장안**: **#2 Payment 시작됐으면 1번 재점유 거부**. "뒤에서 다음 손님 결제 중" 을 손님 화면 재입력 버튼 밑에 1 줄 안내로 보여주고 비활성. 원장 규칙 9 는 "다시 입력을 누르면 다시 진행 중" 을 말하지만 이는 **점유가 풀리지 않은 상태** 가정이고, released 이후는 비활성이어야 2번 결제가 안전. 코드 단순성: `cd_released_at` 세팅된 뒤 들어오는 `start_entry` 는 거부.

### K3. #2·#3 동시 cart · Payment 해제 시 둘 다 해제 vs 한 번에 한 장만
- **쉬운 말**: 1번이 끝났는데 2번·3번 둘 다 Checkout 까지 와 있다. Payment 를 둘 다 열어 줄지 아니면 CD 가 승격한 한 쪽만.
- **권장안**: **둘 다 해제**. CD 는 한 번에 한 손님(랭킹) 만 보지만, POS Payment 는 캐셔 판단. 2·3 중 먼저 결제한 쪽이 CD paid 로 승격. 다른 쪽은 phone_deferred=true 로 들어가 기존 규칙 B 가 자동 적용 (캐셔가 Ask phone 누르기 전까지 CD 승격 안 됨).

### K4. Hand over 뒤 CD 가 released 됐는데 손님이 다시 입력 → 재점유 허용?
- **쉬운 말**: 1번 손님 Hand over → POS 는 Sell · CD 는 Welcome. 그 뒤 어떻게 됐는지 모르지만 손님이 영수증 들고 다시 와서 "번호 넣을게요" 한다. 지금 코드는 released 된 snapshot 을 되살리는 `openPostSettlementPhoneEntry` 가 있다 (link_open_until 안 지났으면). 이 때 CD 를 다시 잡아도 될지.
- **권장안**: **매니저 PIN 경로로만 허용**. Hand over 후 재점유는 Order 상세 → `Phone entry` 버튼 (M0-1126-M, V4-7) 으로 이미 존재. released 됐다고 자동 재점유 허용하면 다음 손님 결제 중 1번이 돌아와서 CD 가 다시 1번으로 넘어가는 혼선. 결정 원장의 "주문 자체는 건드리지 않음" (규칙 6) 과 "상태 무관 즉시 초기화" 는 그대로 — released 이후는 매뉴얼 경로만.

### K5. 미정 (Kyu 원장 미정 1건) — Hand over 안 끝난 주문 표시 위치
- **쉬운 말**: Hand over 로 POS 는 Sell 왔지만 fulfillment 는 아직 안 됨. 어딘가에 "아직 안 끝난 주문" 표시.
- **권장안**(원장 오케 권장): **카트 칩 줄에 그 주문 칩 남김**. 예: `[#1 · Hand over]` 작은 회색 칩. 누르면 그 주문의 Payment successful 화면 복귀 (`SuccessReceiptAnim` 재진입). 팝업 비권장.
- **이 라운드에서는 명세에 자리만 두고 확정하지 않음** (원장 지시).

---

## 5. 구현 분할안 (M0 storeport · M1 POS)

### 5.1 PR 분할 (의존 순서)

| # | 리포 | 브랜치명 | 제목 | 건드릴 파일 | 선행 PR |
|---|---|---|---|---|---|
| **P1** | storeport | `feat/M0-1129-F-cd-occupancy-server` | 서버 상태 모델 + API v1.5 (파생 · 2 신규 엔드포인트) | `apps/commerce-core/src/modules/register_session/lifecycle.ts` (deriveCdOccupancy · pickBestSnapshot 수정) · `service.ts` (releasePhoneEntryForRegister · requestCdRelease) · `src/api/admin/pos/orders/[id]/request-cd-release/route.ts` (신규) · `src/api/admin/pos/registers/[id]/release-cd/route.ts` (신규) · `src/types/customer-display.ts` (CdOccupant · payment_locked) · `docs/contracts/cd-sync-contract-v1.5.md` (신규) · `src/subscribers/order-snapshot-paid.ts` (customer_flow_confirmed_at 세팅 확인) · migrations (`cd_release_requested_at` · `cd_released_at` 컬럼) | 없음 |
| **P2** | storeport | `feat/M0-1129-G-cd-5s-fixes` | CD Skipped 3s→5s · paid 유지 영수증+재입력 · receipt→keypad 분리 · 20s keypad timeout 삭제 | `apps/customer-display/app/index.tsx:434-453` (3000→5000 · paid 분기 Welcome 금지) · `apps/customer-display/src/screens/KeypadAfterScreen.tsx` (timeoutSec 제거) · `apps/customer-display/src/mocks/adapter.ts` (DEFAULT keypadTimeoutSec 제거) · e2e `apps/customer-display/e2e/cd-sync-flow.spec.ts` · `receipt-done.spec.ts` | P1 |
| **P3** | POS fork | `feat/M1-1129-G-payment-lock-ui` | Payment 잠금 UI + 번호 칩 점유 표시 · 초기화 아이콘 공용화 | `agilo-medusa-pos-fork/components/customer-display/CustomerPhoneStatus.tsx` (occupant.pos_order_num 표시) · `app/checkout/[draftOrderId].tsx` (payment_locked 로 버튼 비활성 + 캡션) · `tender-cash/[draftOrderId].tsx` · `tender-qris/[draftOrderId].tsx` (busy 캡션 통일) · `split-tender/[draftOrderId].tsx` · `components/customer-display/ResetCdIcon.tsx` (신규 44pt 아이콘) · `app/checkout/success/[orderId].tsx` (chip 왼쪽 ResetCdIcon · Next customer 삭제 · Hand over = fulfill + request-cd-release) · `app/orders/[orderId].tsx` (Hand over = request-cd-release) | P1 |
| **P4** | POS fork | `feat/M1-1129-H-sell-auto-release` | Sell 복귀 시 request-cd-release (진행 중이면 서버가 대기) | `app/(tabs)/sell.tsx` · `app/(tabs)/products.tsx` (useFocusEffect 에서 "직전 success 주문" 에 대해 request-cd-release · 폭주 방지: fork#307 의 `customer-display-reset-latch.ts` 를 **release-latch** 로 재활용) | P1 + P3 |
| **P5** | relay | `docs/M0-1129-E-cd-occupancy` (이 PR) | 명세 갱신 + 계획서 등재 | `specs/screens/customer-display.md` · `pos-payment-flow.md` · `pos-order-detail.md` · `plans/cd-occupancy-20261129.md` (이 문서) | 없음 (문서 선반영) |

### 5.2 머지 순서 · 중간 상태 안전성

1. **P5 (docs 선반영)** — 구현 전 명세 선반영. 머지 영향 없음.
2. **P1 (서버 상태 모델)** — 서버는 신규 필드를 내려주지만, POS/CD 는 아직 쓰지 않아 기존 동작 유지. 레거시 `isPostSettlementStale` 규칙은 P1 안에서 **deriveCdOccupancy 로 치환** (동작 등가 보존 · 테스트로 검증).
3. **P2 (CD 5s · 20s 삭제)** — CD 단독 변경. POS 는 영향 없음. Case 2 (결제 전 번호 입력) 는 `app/index.tsx` 의 조건부로 보존 (skippedDismissed paid vs non-paid 분기 유지).
4. **P3 (POS Payment 잠금 UI)** — P1 응답 필드 사용. P1 미머지 시 `payment_locked` 폴백 = false → 기존 동작.
5. **P4 (Sell 자동 release)** — P3 머지 뒤. request-cd-release 호출 — 진행 중이면 서버가 유보 → 안전.

### 5.3 fork#307 · relay#85 권고

**둘 다 닫고 새로 열기** 를 권고한다.
- `fork#307` 의 핵심 설계 "Sell/products 포커스 즉시 reset" 는 규칙 1·2 와 정면 충돌. BLOCKER-1 fix 로 `exitingToDetailRef` + 래치 로 완화했지만 여전히 "즉시 reset" 라 진행 중 손님 번호 입력을 끊음 (= 규칙 1 위반). 
- `release-latch` 로 이름만 바꾸면 되는 코드가 많지만, **서버 단일 원천 원칙** (§2.2) 을 지키려면 POS 는 `request-cd-release` 를 보내는 것으로 역할이 좁아지고, 실제 release 판정은 서버가 한다. fork#307 의 모듈 변수 + sessionStorage 래치는 그대로 재사용 가능 (P4 에서 재활용).
- `relay#85` 의 `SUCC-NEXT-CUSTOMER-DEL` · `SUCC-DONE` · `SUCC-RESET-CD` 명세는 그대로 유효 (단, `SUCC-AUTO-RESET-CD` 는 "즉시 reset" → "request-release" 로 표현 수정).

**대안**: fork#307 과 relay#85 를 유지하되 BLOCKER 를 추가로 제시하고 설계 전환을 받아 재작업. 오케 권장 = 닫고 새로 열기 (레거시 설계 흔적이 커밋 로그에 남는 것보다 명료).

### 5.4 기존 리허설 케이스 영향 (기대값 변경 · 신규 필요)

| 케이스 | 영향 | 근거 원장 |
|---|---|---|
| `case1` (number-flow) | **그대로** — Case 1 자동 start_entry 3s 그대로. earned 5s 는 **신규** (이전은 무제한). 어설션 "earned 패널 ≥ 1s 노출" 을 "earned 패널 5초 노출" 로 **조이기**. | decision-cd-occupancy-20261129 규칙 15 |
| `case1b`, `case1c` | 그대로 | — |
| `3-5` (sequential) | Next customer 삭제됨 → `hand-over` 로 전환 (fork#307 에 이미 반영). **그대로 유효**. | 결정 10 |
| `3-6(a)(b)(c)` | 새로고침·재접속에서 earned 5s 남은 ms 복원 어설션 추가. | 규칙 15 + 2.5 |
| `m3-1129-c-handover` | **기대값 변경** — Hand over 후 CD 가 즉시 Welcome 되는 어설션을 "진행 중이면 유지 · 끝난 뒤 Welcome" 로. | 규칙 1 |
| `m1-1129-e-success-buttons` | **기대값 변경** — `SUCC-AUTO-RESET-CD` 를 "즉시 reset" → "request-release + 서버 판정 대기" 로. | 규칙 1 |

**신규 케이스 (P1~P4 보존 테스트)**

1. `m0-1129-f-cd-occupancy-server` — deriveCdOccupancy 단위 테스트 (4 상태 × 타이머 경계).
2. `m0-1129-f-pick-best-snapshot` — 신규 랭킹 (occupant > active > paid).
3. `m0-1129-g-skipped-5s-paid-persist` — Skip 뒤 5s → 영수증 + 재입력 버튼 유지 (Welcome 금지).
4. `m0-1129-g-keypad-no-20s-timeout` — keypad 입력 중 20s 지나도 skip 자동 호출 **없음**.
5. `m1-1129-g-payment-locked-cash-card-qris` — 앞 손님 in_progress 중 3 결제수단 전부 Payment 비활성 + 캡션.
6. `m1-1129-g-reset-cd-icon` — 초기화 아이콘 44pt · 점유 중이면 즉시 release · 없으면 silent.
7. `m1-1129-h-sell-release-does-not-cut` — Case 2 (결제 전 번호 입력) 보존 (Sell 포커스 request-release 는 paid snapshot 만 대상).
8. `cd-pos/E7-two-pending-carts` — #2·#3 동시 (K3 권장안 = 둘 다 해제).
9. `cd-pos/E16-race-release-pay` — 초기화 아이콘 직후 Payment capture — 서버 가드로 거절 확인.

---

## 6. 보존 요소 체크 (이 라운드)

- [x] 제품 코드 · 테스트 수정 금지. 이 PR 은 `plans/` + `specs/screens/` 문서만 건드린다.
- [x] 열린 PR (fork#307 · relay#85) 에 **커밋하지 않음**. §5.3 권고는 별도 라운드.
- [x] Kyu 실기 폴더 `~/projects/agilo-fork-test` 사용 안 함.
- [x] 미정 (K5 Hand over 안 끝난 주문 표시) 는 자리만 둠.

---

## 7. 변경 안 하는 결정

- OrderSnapshot `snapshot_state` enum 추가 안 함 (`cd_occupancy_state` 는 파생 필드로 응답만).
- POS 폴링 주기 변경 안 함 (0.7~1 Hz 기존 유지).
- `link_open_until` (EOB) 규칙 유지 — released 와 별개.
- 적립·결제·환불 라우트 수정 금지 (지시 §5 항시).
- MEROS 네이밍 노출 금지 (admin UI 제외 — CLAUDE.md §0).
