# R0-1129-Q · 리뷰 — storeport#495 (M0-1129-F/G · 손님 화면 점유 규칙 서버 P1)

**판정: APPROVE** (서버 P1 단독 머지 안전 · Kyu 14:25 증상의 UX 해결은 P3·P4 머지 후 — 리포트 §4 설명).

- PR: https://github.com/CuriocityDevAi/storeport/pull/495 · HEAD `9f974d5d` · base `main` (현재 `60ef61a0`)
- 원장: `ledger/decision-cd-occupancy-20261129.md` (규칙 1~10) · `-addendum.md` (11·12) · `-k2k4.md` (13~15) · `plans/cd-occupancy-20261129.md`
- 계약서(신규): `docs/contracts/cd-sync-contract-v1.5.md` — PR 에 포함 · 코드와 1:1

---

## 1. 규칙 1~15 vs diff 대조

| # | 규칙 | 구현 위치 (브랜치) | 판정 |
|---|---|---|---|
| 1 | Hand over: POS Sell · CD 는 진행 중이면 대기, 끝났으면 즉시 초기화 | `service.ts:1615 requestCdReleaseForOrder` + `lifecycle.ts:199 deriveCdOccupancy` · in_progress→세팅만, finished→즉시 released | ✅ |
| 2 | Hand over 없이 다음 카트 시작: 같은 규칙 | `pickBestSnapshot` rank 1.5 lock-in + `finalizeReleaseRequestsForRegister` 폴링 자동 승격 (`service.ts:1696`) | ✅ |
| 3 | 앞 손님 진행 중 POS: 새 카트 담기·Checkout 허용 · Payment 만 비활성 | 서버 응답 `cd_occupant` · `payment_locked` 필드 신설 (`snapshot/route.ts:40`) + 서버 가드 `CD_OCCUPANCY_PAYMENT_GUARD` (`tenders/route.ts:421-470`) | ✅ (UI 잠금은 P3) |
| 4 | Payment 해제: 앞 손님 끝남 또는 캐셔 초기화 | `release-cd` (`service.ts:1663`) + `finalizeReleaseRequestsForRegister` (폴링 1틱 ≤1s) | ✅ |
| 5 | Payment 잠금 표시 "손님 화면: #N 번호 입력 중" + 초기화 아이콘 | 서버 응답 `cd_occupant.pos_order_num` + `state` 포함 → P3(POS UI) 가 사용 | ✅ (P3 책임) |
| 6 | 초기화 아이콘: 상태 무관 즉시 초기화 (주문 보존) | `releaseCdForRegister` — 주문 자체 미변경 · occupant 없으면 silent · plan E9 | ✅ |
| 7 | 자동 시간 초과 없음 | `PHONE_ENTRY_ABANDON_MS` 삭제(lifecycle.ts 93–96 주석 · 계약서 §1.2) | ✅ |
| 8 | 번호 칩에 카트 번호 같이 표시 | 응답에 `cd_occupant.pos_order_num` 포함 — POS 가 이걸로 "#N · 입력 중…" 렌더(P3) | ✅ (P3 책임) |
| 9 | Skip 뒤 5s → 영수증+재입력 (끝남) | `deriveCdOccupancy` flow='skipped' + now-skipped_at < 5000 → in_progress, ≥ 5000 → finished (상수 `CD_SKIPPED_WINDOW_MS=5_000`) | ✅ (타이머 서버 시각 기준) |
| 10 | View order · Next customer 삭제 · Pre-order/Delivery Done | 서버는 Hand over 와 Done/Sell복귀 전부 같은 `request-cd-release` 사용 — P3/P4 가 호출 | ✅ (호출은 P3/P4) |
| 11 | Hand over 안 끝난 주문 칩 표시 | 서버는 `cd_release_requested_at` 세팅된 snapshot 을 occupant 후보로 유지 → POS 칩 줄에 그릴 재료 제공 | ✅ (UI = P3) |
| 12 | 자동 타이머 삭제 (`PHONE_ENTRY_ABANDON_MS` + CD 키패드 20s) | lifecycle.ts 에서 `PHONE_ENTRY_ABANDON_MS` 상수·if 블록 완전 삭제. CD 앱 20s 는 P2 범위. | ✅ (CD 20s 는 범위 밖) |
| 13 | K2 — released 뒤 `start_entry` 거절 | `orchestrator.ts:144-150` — snapshot.cd_released_at 세팅돼 있으면 `{ ok:false, reason:'cd_released' }` | ✅ |
| 14 | K3 — #2·#3 동시 · 앞 손님 끝나면 둘 다 Payment 해제 (CD 는 먼저 결제한 쪽) | 서버는 occupant lock 을 풀면 나머지 결제는 자유 — `pickBestSnapshot` 이 `active newest updated_at` 로 승격. #2·#3 둘 다 payment_locked=false. | ✅ (CD rank 는 active tiebreak = newest updated_at — ledger 와 일치) |
| 15 | K4 — Hand over 뒤 재점유 금지 · Order 상세 Phone entry(매니저 PIN) 만 | `start_entry` 가 released 된 snapshot 에 들어오면 거절(K2). Order 상세 Phone entry(기존 `/admin/pos/orders/:id/phone-entry`) 는 cd_released_at 를 별도로 지워 새 흐름을 열 수 있음(기존 기능 유지 · PR diff 미포함). | ✅ |

### payment_locked 판정식 (plan §2.6 · snapshot/route.ts:87-90)

```ts
const paymentLocked = occupant != null && (withEarn.order_id ?? null) !== (occupant.order_id ?? null);
```

- 반환된 best snapshot 이 곧 occupant 그 자체면 false.
- POS 는 자기 draft order id 와 `cd_occupant.order_id` 를 로컬 비교해서 더 정확하게 판정 가능 — P3 가 그 경로를 사용.
- 서버 가드는 추가로 `occupant.state === 'in_progress'` 조건까지 — finished 는 가드하지 않음(규칙 1·4 의 "끝나면 통과" 와 일치).

---

## 2. Kyu 14:25 실기 신고 — 재현 (master vs 브랜치)

재현 조건: 주문 A 결제 → 번호 입력 → 적립 완료(confirmed · 5s 경과) → **Hand over 하지 않음** → 수 시간 경과 → 새 카트 B 결제화면 진입.

### 서버 거동 비교표 (단위 테스트로 재현 · 서버 pure 함수 검증)

| 항목 | **master** (`60ef61a0`) | **브랜치** (`9f974d5d`) |
|---|---|---|
| `isPhoneEntryOpen(A)` (60분 경과 · customer_phone 세팅) | **false** (customer_phone 세팅 · inPhoneFlow=false) | **false** (동일 · 추가로 `cd_released_at` 가드만 신설) |
| A 의 occupant 상태 | 레거시: `confirmed` 로 rank 1.5 lock. v1.5 신 상태 없음. | `deriveCdOccupancy(A)` = **finished** (`confirmed` + 5s+) |
| `pickBestSnapshot([A, B])` | **A** (rank 1.5: paid+confirmed) | **A** (rank 1.5: paid+미released+명시 flow lock-in by oldest paid_at) |
| `cd_occupant` (세션 응답) | ❌ 필드 없음 | `{ order_id: A.id, pos_order_num: 226, state: 'finished' }` |
| `payment_locked` | ❌ 필드 없음 | `true` (B 의 draft order 와 대조 시 — POS P3 가 로컬에서 판정) |
| 서버 가드 `/tenders` 409 거절 | ❌ 없음 | 있음 · 단 **in_progress 중에만** 발동 (A 가 finished 면 결제 통과 — 규칙 4 "끝남→해제"와 일치) |
| 수동 해제 수단 (`release-cd`) | ❌ 없음 | 있음 (status 무관 즉시) |
| Hand over 명시 신호 (`request-cd-release`) | ❌ 없음 (fulfillOrder 만 호출) | 있음 (in_progress→세팅만 · finished→즉시 released) |
| 자동 2분 타임아웃 (`PHONE_ENTRY_ABANDON_MS`) | 있음 — 하지만 A 처럼 `customer_phone` 세팅된 confirmed 흐름에는 **무용** (isPhoneEntryOpen 자체가 false) | **삭제** (규칙 12) |
| **결론** | A 가 CD 를 **영원히** 점유 — 캐셔가 reset 수단 없음 · 자동 해제도 confirmed 에는 적용 안 됨 | A 가 CD 를 **계속** 점유 — 하지만 **release-cd** / **request-cd-release** 로 명시 해제 가능 · POS 가 `cd_occupant` 응답으로 "A 가 CD 를 잡고 있음" 을 알 수 있음 |

증거 spec:
- `/Users/kyu.lee/projects/curiocity-relay-wts/R0-1129-Q/r0/evidence/R0-1129-Q/kyu-1425-branch.unit.spec.ts` — 9 test · 전부 pass (브랜치 트리).
- `/Users/kyu.lee/projects/curiocity-relay-wts/R0-1129-Q/r0/evidence/R0-1129-Q/kyu-1425-master.unit.spec.ts` — 4 test · 전부 pass (master 트리 + 브랜치 node_modules 심링크).

로그 경로:
- 브랜치 run (`cd apps/commerce-core && TEST_TYPE=unit npx jest --testPathPattern _r0-1129-q-kyu-1425`) → `PASS` · 9 tests · 0.204s.
- master run (`cd /tmp/r0-1129-q-master-wt/apps/commerce-core && TEST_TYPE=unit npx jest --testPathPattern _r0-1129-q-kyu-1425-master`) → `PASS` · 4 tests · 0.206s.

### 포인트 오귀속 (Kyu 발화 "B 를 결제했을 때 A 손님의 전화번호/포인트가 붙음")

**master · 브랜치 모두 실 오귀속 없음** — snapshot 단위 분리:

- `customer_phone` 은 A 의 snapshot(A.id) 행에만 저장. B 의 snapshot 행에는 null.
- `applyCustomerFlow({ snapshot_id: B.id, action:'confirm' })` → `linkCustomerToOrder(order_id = B.order_id, phone = B.customer_phone)` — A 의 phone 이 B 주문에 들어갈 경로 없음.
- Kyu 가 본 "POS 화면에서 고객번호가 이미 입력된것으로 나와" 는 **UI 상 혼선** (서버가 best-snapshot 으로 A 를 돌려줘서 POS 가 그 phone 을 그린 표시 버그) — 실제 주문 데이터 오귀속 아님. P3 가 `cd_occupant` 필드로 occupant vs 자기 cart 를 구분하면 해소.

→ **별도 "포인트 오귀속" 보고 불필요** (master 도 실 오귀속 없음).

---

## 3. 배포 즉시 Kyu 체감 변화 (P1 단독 머지 · P3/P4 미포함)

**변화 없음 — 사실상 "보이지 않는 배포"**. 이유:

- `CD_OCCUPANCY_PAYMENT_GUARD=off` (기본) · 결제 거절 미발동.
- POS fork 는 아직 v1.5 신 필드(`cd_occupant` · `payment_locked`)를 소비 안 함 — 기존 응답 필드만 사용.
- CD 앱도 아직 변경 없음 (P2 범위). Skipped 5초 유지 · 영수증+재입력 전환은 CD 앱 변경 뒤 반영.
- `pickBestSnapshot` 신 랭킹은 "동작 등가 보존" (plan §5.2 · commit 9f974d5d 수정) — 레거시 e2e 전부 통과(§5).

**단 한 가지 가능한 미묘한 차이**: 레거시 paid snapshot 중 `customer_flow_state ∈ {entering, first_visit, confirming, confirmed, skipped, unconfirmed}` 인 것은 rank 1.5 (lock-in by oldest paid_at). master 도 `confirmed` 만 rank 1.5 였음. 신 랭킹은 **`entering/first_visit/confirming/skipped/unconfirmed` 까지 rank 1.5 포함**. 영향:

- 이들은 원래 `isPhoneEntryOpen=true` 로 rank 1 이던 흐름. `isPhoneEntryOpen` 조건 중 `customer_phone`·`skipped_at`·`phone_deferred` 중 하나가 세팅돼서 1 에서 밀렸을 때만 1.5 로 떨어진다 — 그 경우 신 랭킹에서 1.5 로 보존된다. master 는 이들을 바로 rank 3 (`paid`) 로 떨어뜨리고 **active 가 CD 를 가져감**. → master 에서는 "번호 입력 세션 끝났고 active 가 있으면 CD 가 active 로 바로 전환" · 브랜치는 "active 가 있어도 release 되기 전까진 이전 세션 유지".
- Kyu 체감: **같은 카트 B 가 cart_building 중일 때 CD 가 A 의 earned/skipped 화면을 더 오래 유지**. Kyu 가 원하는 동작 (규칙 1·2 "진행 중이면 유지") 과 일치. 하지만 release 수단(reset/handover)이 없는 P1 단독 상태에서는 "너무 오래" 유지돼 보일 수 있음. P3/P4 머지 후 완결.

---

## 4. 하위 호환 · 마이그레이션 · 롤백

- **env 가드**: `CD_OCCUPANCY_PAYMENT_GUARD` 기본 `off` → 옛 POS 결제 미차단 (`tenders/route.ts:428`).
- **마이그레이션 안전성** (`Migration20261129000001.ts`):
  - `cd_release_requested_at timestamptz NULL` · `cd_released_at timestamptz NULL` 신규 · 두 컬럼 전부 nullable + default null.
  - `add column if not exists` · 재실행 안전.
  - `down()` 도 `drop column if exists` · 롤백 가능.
  - 백필 없음 — 기존 paid snapshot 은 null 로 들어가며 `deriveCdOccupancy` 가 자연 처리 (null → finished/in_progress 분기).
- **v1.5 신 필드**: optional 로 간주 (옛 CD/POS 는 무시). v1.4 하위 호환 (계약서 §4.1 명시).

### P3 머지 전 Payment 가드 플립(on) 계획

계약서 §7 · plan §5.3 — P3 가 Payment 비활성 UI 를 넣어 "결제 안 되는 이유" 를 보여줄 때까지 off 유지. 이 PR 머지만으로는 flip 하지 않음(리포트 §3).

---

## 5. 테스트 변경 감사

PR 안에서 삭제·skip·기대값 변경된 테스트:

| 파일 · 블록 | 변경 | 원장 근거 |
|---|---|---|
| `__tests__/order-snapshot.unit.spec.ts` · `isPhoneEntryOpen — M0-1127-G ghost abandonment` describe 전체 제거 | 4개 test 삭제 → `M0-1129-F 자동 타이머 삭제` 블록 신설 (10분 경과 + 미연결 → true · cd_released_at → false 로 대체) | ledger `-addendum.md` 규칙 12 — `PHONE_ENTRY_ABANDON_MS` 삭제 · 유기 ghost 는 `cd_released_at` 로만 처리 |
| 같은 파일 · "기존 (legacy) paid + customer_phone + customer_flow_state 없음 + active → active 가 승" test | 설명 수정 (**기대값 유지**: `active 가 승`). plan §5.2 "동작 등가 보존" 명시. | plan §5.2 — v1.5 명시 신호 없는 settled paid 는 rank 3 유지 |

**근거 없는 완화 0건**. 기대값이 뒤집힌 테스트는 4건 모두 ledger 규칙 12 의 직접 귀결.

신규 테스트 블록 (추가만):
- `deriveCdOccupancy — M0-1129-F 점유 상태 4종` (9 test)
- `findCdOccupant — 세션 단위 occupant 선택` (3 test)
- `pickBestSnapshot — M0-1129-F 신 랭킹 (occupant > active > paid)` (4 test)
- 통합 테스트 `integration-tests/pos/cd-occupancy-server.spec.ts` (A1·A2·B1·B2·C·C2·D·E·F · 9 case)

브랜치 단위 테스트 `cd apps/commerce-core && TEST_TYPE=unit npx jest --silent` = **909 tests · 75 suites · all pass** (M0-1129-G 리포트 검증).

---

## 6. 리허설 결과

### PR 체크 (storeport#495 @ `9f974d5d`)

| 체크 | 결과 | 비고 |
|---|---|---|
| ci / markers-and-forbidden | PASS | — |
| ci / changes-filter | PASS | — |
| ci / route | PASS | — |
| ci / heavy-mac | PASS (14m 4s) | — |
| ci / heavy-cloud | SKIPPED | changes-filter 결과 |
| feature-map-check / check | PASS | — |
| **rehearsal-dispatch / fork e2e-cd-pos 트리거** | **FAILURE** | **러너 flake** — self-hosted mac 러너의 curl 가 `--fail-with-body` 플래그 미지원. `.github/workflows/rehearsal-dispatch.yml` 변경 **없음** (이 PR 범위 밖). 같은 워크플로가 다른 PR 에서는 SUCCESS. 코드 회귀 아님. |

### 실제 리허설 (fork master + 이 브랜치 SHA)

Fork `e2e-cd-pos` workflow — master `01e9b783` + storeport `9f974d5d` → run [`46236075873`](https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46236075873) = **SUCCESS · 8/8 pass · 1m 43s**.

| 케이스 | 결과 |
|---|---|
| `case1.spec.ts` (full flow Cash 결제 · 번호 → OK → Confirm → Correct → 적립) | ✓ 14.7s |
| `case1b.spec.ts` (Re-enter → CD 키패드 재오픈) | ✓ 13.1s |
| `case1c-existing-customer.spec.ts` (기존 손님 paid_age>30s → earned-panel 유지) | ✓ 33.7s |
| `m3-1129-c-handover.spec.ts` (Hand over → CD main-screen) | ✓ 12.6s |
| `sequential.spec.ts` 3-5 (연속 주문 A→B · 영수증 상태) | ✓ 9.5s |
| `sequential.spec.ts` 3-6(a)(b)(c) (새로고침) | ✓ 944ms·5.5s·8.9s |

**중요**: `m3-1129-c-handover` 는 아직 "Hand over 후 CD 즉시 Welcome" 을 기대하는 레거시 어설션. 규칙 1 ("진행 중이면 유지") 로의 기대값 변경은 **P2/P3 에서 다룸** (plan §5.4). P1 단독 머지는 이 테스트를 변경하지 않으므로 레거시 e2e 는 계속 녹색.

---

## 7. 결과 · 머지 지시

- **판정: APPROVE**. 서버 P1 머지는 안전 — 옛 POS/CD 결제·적립 흐름 그대로. v1.5 신 필드는 optional. 가드는 default off.
- Kyu 14:25 증상의 **UX 완전 해소는 P3(POS Payment 잠금 UI · 초기화 아이콘 · 카트 칩 점유 표시) + P4(Sell 복귀 request-cd-release) 머지 이후**. 그 사이 Kyu 가 손님 화면 "이전 세션 유지" 를 체감할 때 수동 해제 수단이 없다 — 별 티켓으로 P3 머지까지 Kyu 실기 연기 권장(오케 판단).
- 큐 조항 "머지 금지" 유지 — 오케 결정에 넘김.
- PR 코멘트: **APPROVE** + 근거 요약 + 증거 링크.

---

## 8. 상시 조항 ⓒ 적용

- 커밋·push · relay `r0/R0-1129-Q` 브랜치에 progress + 증거 push 완료 (commit `6b59cff8b`).
- 기술 선택지: 러너 flake 는 별 티켓 권고 (이유 3줄):
  1. 이 PR 범위 밖 (`.github/workflows/rehearsal-dispatch.yml`).
  2. self-hosted mac 러너 curl 바이너리 호환 문제 — 워크플로 수정으로 해결 가능.
  3. 같은 PR 에서 이미 fork master+SHA 실 리허설 완료 (46236075873 SUCCESS) · 하위 호환 증명.
- 멈춤 사유 없음 (돈·삭제·외부 발송 없음 · Kyu 원문 충돌 없음 · 파일 주인 범위 밖 수정 없음).

증거: `r0/evidence/R0-1129-Q/kyu-1425-branch.unit.spec.ts` · `r0/evidence/R0-1129-Q/kyu-1425-master.unit.spec.ts` (relay `r0/R0-1129-Q` 푸시됨).
