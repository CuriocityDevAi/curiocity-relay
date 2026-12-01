# 설계심 ↔ 실제 storeport 싱크 순서 대조 (M0-1201-D · 진단 전용)

- 날짜: 2026-12-01
- 모델: opus
- 원장 대사: Kyu 15:41 — 설계심과 실제 앱의 싱크 순서가 다름. 가짜 서버(`sim/apps/meros-pos-cd/server/**`)가 실제 storeport 와 맞아야 테스트가 의미 있다.
- 원장 참조: `ledger/decision-sim-v2-20261201.md` 문제 ① · M3-1201-E 커밋 `bdd37af919d7e551f8ecf058fa7dc5c9432935f9` (2026-12-01 15:08)
- 🔴 회귀 금지 (Kyu 13:41): "이번 변경과 관련이 없는 항목중에 기존에 되던게 안되거나 하면 안됨." → 이 진단 자체는 코드 수정 없음 · 다음 라운드에서 적용 시 반드시 기존 verify 전체 재확인.
- 이 파일: **진단 전용**. 코드 수정은 M0-1201-D 범위 밖. 다음 라운드(별도 티켓)에서 fixer 가 이걸 근거로 순서 맞춤.

---

## 0. 요약 (한 줄)

- 다른 곳 **🔴 9개** · 뿌리 **"가짜 서버가 storeport markSnapshotPaid 의 1/3 만 흉내 — M3-1201-E 가 snapshot_state=paid 만 때림 · receipt/link_open_until/phone_deferred/earn 전 누락"**
- 권장안 **(b) 가짜 서버가 storeport register_session/lifecycle 모듈을 직접 vendor-import 해 재사용** · 매 storeport main 머지에 자동 추종
- 실측 **진짜 ✗ (코드 근거만 · 매장 DB 접근 금지)** · **가짜 ✓ (8095 curl 검증 완료)**

---

## 1. 대조표 — Cash 결제 → 번호 입력 → 맞아요 → 적립 → Hand over

### 1-A. POS Cash 결제 완료 직후 CD 전이

| # | 신호 / 호출 | 진짜 (storeport main) | 가짜 (sim · M3-1201-E 후) | 차이 |
|---|---|---|---|---|
| 1 | POS → POST `/admin/pos/orders/:id/tenders` (`method=cash`) | 결제 처리 · receipt mint · draft→order 변환 | 결제 처리 · receipt mint | OK |
| 2 | ↳ 서버 inline: `markSnapshotPaidByOrder(order_id, paid_at, receipt, closing_time)` → `markSnapshotPaid`:<br>· `snapshot_state='paid'`<br>· `paid_at=now`<br>· **`link_open_until=computeLinkOpenUntil(paid_at, closing_time)`**<br>· **`phone_deferred`** (sibling 이 phone_entry_open 이면 true)<br>· **`receipt={earned, new_balance, phone_masked, payment_method:'cash', cashier}`** (earn subscriber 와 머지)<br>· 이어서 `patchSnapshotReceiptByOrder` 로 full buildSnapshot 덮기 (items·subtotal·PB1·receipt_no·issued_at) | `upsertActiveSnapshot({pos_screen:'paid', snapshot_state:'paid', paid_at, server_now})` **만**. 나머지 전부 **누락** | 🔴 **D1/D2/D3** |
| 3 | ↳ `payment.captured` 이벤트 → subscriber `loyalty-earn-on-paid` (별도) → earn.ts 가 store_credit_account.balance += N · snapshot.receipt.earned/new_balance 머지 | 없음 (subscriber 미구현) | 🔴 **D4** |
| 4 | 폴링 1 틱 후 CD GET `/customer-display/snapshots/active` → `{snapshot:{snapshot_state:'paid', paid_at, link_open_until, receipt:{earned, items, grand_total, receipt_no, issued_at, ...}, customer_flow:{state:'none', ...}}, server_now, config_version}` | 가짜 응답: `{snapshot:{snapshot_state:'paid', paid_at, pos_screen:'paid', **receipt 없음**, **link_open_until 없음**}, server_now, config_version}` | 🔴 **D1**,**D2** 지속 |
| 5 | POS 폴링 1 틱 `GET /admin/pos/registers/:id/snapshot` → `{snapshot, cd_occupant:{order_id, pos_order_num, state:'in_progress'\|'finished'}, payment_locked:boolean}` | `{snapshot}` **만**. `cd_occupant`/`payment_locked` 키 **없음** (curl 검증 2026-12-01 08:49: `cd_occupant=undefined · payment_locked=undefined`) | 🔴 **D5** |

### 1-B. POS 칩 ① Ask → 번호 입력 열기

| # | 신호 / 호출 | 진짜 | 가짜 | 차이 |
|---|---|---|---|---|
| 6 | POS 칩 ① tap → POST `/admin/pos/customer-flow {action:'start_entry', register_session_id}` | `applyCustomerFlow` 오케스트레이터 → `snap.customer_flow_state='entering'` (**flat 컬럼**) · `customer_flow_source='pos'` · 보조로 `phone_entry_state='waiting'` · 전이 검증 (paid+phone_entry_open) 실패면 `{ok:false, reason:'phone_entry_busy'\|'invalid_transition'}` | sim 핸들러: `snap.customer_flow = {state:'entering', ...}` (**nested 오브젝트**) + `snap.phone_entry_state='waiting'` + `pos_screen='loyalty_entry'`. **flat `customer_flow_state` 미세팅** · 검증 없음<br>**curl 실측 결과**: `customer_flow_state=undefined` (= deriveCdOccupancy 가 'none' 으로 봄) | 🔴 **D6** |
| 7 | CD 폴링 → keypad 패널 (`phone_entry_open=true`) | OK (customer_flow_state='entering' · link_open_until 유효 + phone_deferred=false) | 🔴 `link_open_until` 자체가 없어 `isPhoneEntryOpen` false → 서버가 phone_entry_open 을 승격하지 못함 · CD 는 phone_entry_state='waiting' 만 보고 임시 keypad 띄울 수도 있지만 `pickBestSnapshot` 랭킹에서 밀림 | 🔴 **D2** 연쇄 |

### 1-C. 손님 숫자 입력 · OK · "맞아요"

| # | 신호 / 호출 | 진짜 | 가짜 | 차이 |
|---|---|---|---|---|
| 8 | 손님 입력 중 → PATCH `/customer-display/snapshots/:id {phone_partial}` | `updatePhonePartial(id, partial)` → `phone_entry_state='typing'` · `phone_partial=...` (150ms debounce) | `phone_entry_state='typing'` · `phone_partial=...` · emit `PHONE_TYPED` | OK |
| 9 | OK → POST `/customer-display/customer-flow {action:'submit_phone', phone}` | `applyCustomerFlow` → 기존 고객이면 `customer_flow_state='confirming'`, 신규면 `'first_visit'`. 검증 거치고 `earn_triggered=false` | sim 액션명: **`phone_ok`** (!= 진짜 `submit_phone`) · 핸들러는 `is_first_visit` 로 분기 but **진짜 CD 가 보내는 액션명과 다름** → 400 Unknown action | 🔴 **D7** |
| 10 | "맞아요" → POST `/customer-display/customer-flow {action:'confirm'}` | `applyCustomerFlow` → `customer_flow_state='confirmed'` · `customer_flow_confirmed_at=now`. 서브스크라이버가 `earn_triggered=true` 받고 포인트 적립 | sim: 직접 `setCustomerFlow` 호출, `customer_flow_state='confirmed'` · `confirmed_at=now`. **earn 트리거 없음** (적립 안 됨) | 🔴 **D8** |
| 11 | CD 폴링 → earned 패널 ("감사합니다 · +Rp 500" 5초간) | `deriveCdOccupancy='in_progress'` (confirmed 5초 창) → 5초 후 `'finished'` · receipt.earned 가 5초 창 안에 CD 에 보임 | 가짜 서버도 `deriveCdOccupancyState` 는 같은 로직 (5s 창) · but **receipt.earned 가 없음** → 숫자 0 표시 | 🟡 derive OK · **D4** 때문에 숫자 틀림 |

### 1-D. Hand over → CD 초기화

| # | 신호 / 호출 | 진짜 | 가짜 | 차이 |
|---|---|---|---|---|
| 12 | Hand over 버튼 → POST `/admin/pos/orders/:id/request-cd-release` | `requestCdReleaseForOrder`: `cd_release_requested_at=now` · `deriveCdOccupancy` 가 'finished' 면 즉시 `cd_released_at=now` · 응답 `{ok:true, state:'in_progress'\|'released'}` | 같은 로직 (sim `pos/index.js:1031-1066` 이 real svc 1680-1694 복제 · paid_at 체크 포함) | ✅ 동일 |
| 13 | POS fork 는 `requestCdRelease.mutate(orderId)` 뒤 즉시 `router.replace('/products')` (fire-and-forget) · fulfillOrder 도 병행 | 동일 (fork `app/checkout/success/[orderId].tsx:198-220`) | sim 응답만 받으면 됨 | ✅ |
| 14 | 폴링 1 틱 후 서버 `getActiveSnapshotForRegister` → `finalizeReleaseRequestsForRegister` → in_progress 였던 snapshot 이 finished 로 전환되면 `cd_released_at=now` 승격 | 가짜 서버 `finalizeReleaseRequests(store, now)` 가 폴링마다 호출 (snapshots.js:194) · 동일 | ✅ |
| 15 | CD 폴링 → `pickBestSnapshot` 이 released snapshot 을 걸러 다음 best 선택 · 없으면 null · CD = 대기 화면 | 동일 (sim snapshots.js:222-272) · Welcome 화면으로 돌아감 | ✅ |

---

## 2. 대조표 — Card 결제 (번호 없이 30초)

| # | 진짜 | 가짜 | 차이 |
|---|---|---|---|
| 1 | tender card 완료 → 1-A 와 동일 (receipt attach · link_open_until) | 1-A 의 D1/D2/D3 누락 반복 | 🔴 **D1/D2/D3** |
| 2 | CD 는 "번호 미입력 30초" 상태 → PAY-PAID-SKIP-01 (R-B 30초 무입력 SKIP) | **30초 타이머 없음** · 가짜 서버는 아무것도 안 함 (명세 `PAY-PHONE-IDLE-SKIP-01` R-B 미구현) | 🔴 **D-R-B** |
| 3 | 30초 경과 → 서버가 `customer_flow_state='skipped'` + `skipped_at=now` (옛 `skipSnapshot` 또는 `openPostSettlementPhoneEntry`) | 없음 | 🔴 |
| 4 | Hand over → 1-D 와 동일 | 1-D 와 동일 (OK) | ✅ |

---

## 3. 대조표 — QRIS 전체 (Kyu 실전 시나리오 `53ca02d292`)

### 3-A. QRIS 탭 선택 → QR 생성 (결제 전)

| # | 진짜 | 가짜 | 차이 |
|---|---|---|---|
| 1 | fork `tender-cash/[draftOrderId].tsx:155` QRIS 탭 선택 → `payment_qris` signal → storeport `lifecycle.ts:572` `pos_screen='tender_qris'` → CD = Enter phone 활성 (fork#318) | **sim POST `/admin/pos/orders/:id/tenders` method=qris 가 upsertActiveSnapshot 을 호출하지 않음** (pos/index.js:660-698 · QR 만 반환). CD 는 building/none 상태 유지 | 🔴 **D12** |
| 2 | POS 가 Generate QR → POST `/admin/pos/orders/:id/tenders` method=qris → QR 반환 + `ctx.emit('QR_GENERATED')` + snapshot `qr_string`/`pos_screen='qris_qr'` 세팅 | QR 반환 + emit('QR_GENERATED') · but snapshot 업데이트 없음 | 🔴 **D12** 지속 |
| 3 | CD 폴링 → 큰 QR 패널 + "QRIS 로 결제" 문구 | 가짜 서버 snapshot 에 qr_string 없음 → CD 는 building 유지 | 🔴 |

### 3-B. QRIS paid (webhook / simulate)

| # | 진짜 | 가짜 | 차이 |
|---|---|---|---|
| 4 | 실 webhook `/hooks/payment/xendit` → `markSnapshotPaidByOrder` + `patchSnapshotReceiptByOrder` (1-A 와 동일) + receipt_no/issued_at 머지 | sim POST `/admin/pos/orders/:id/qris-simulate` (M3-1201-E): `upsertActiveSnapshot({pos_screen:'paid', snapshot_state:'paid', paid_at, server_now})` **만**. receipt / link_open_until / earn 전 누락 | 🔴 **D11** (= D1/D2/D3/D4 QRIS 짝) |

### 3-C. QRIS 후 Phone entry + 적립 (R-D "건너뛰기 + Ask phone + 다시 입력 + 신규 고객 적립")

| # | 진짜 | 가짜 | 차이 |
|---|---|---|---|
| 5 | QRIS paid 후 손님이 Skip 누름 → POST `/customer-display/snapshots/:id/skip-phone` → `skipped_at=now · customer_flow_state='skipped'` (v4) | 가짜 동일 (`cd/routes.js:146-173`) | ✅ |
| 6 | POS 칩 ⑤ "Ask Phone" tap → POST `/admin/pos/orders/:id/phone-entry` → eligibility 4조건 통과 → `skipped_at=null · phone_deferred=false · phone_entry_state='waiting'` + `initialDigits` 보존 (PAY-PHONE-ASKAGAIN-01 · storeport#508) | sim `/admin/pos/orders/:id/phone-entry` 핸들러: 그냥 `phone_entry_state='waiting' · phone_partial=''` 로 reset (initialDigits 유실) · eligibility 검증 없음 · `phone_entry_busy`/`new_cart_started`/`link_window_closed` 거부 분기 없음 | 🔴 **D-ELIG** (별도 가산 안 함 · D6 와 성격 유사하므로 D6 에 묶음) |
| 7 | 손님이 번호 다시 입력 → OK (신규 고객) → PAY-ORDER-MANUAL-CONF-01 "이 번호 맞으세요?" → confirm | sim `phone_ok` 액션 (액션명 D7) → is_first_visit 로 분기 · but confirm 액션은 earn 안 됨 (D8) | 🔴 **D7/D8** |
| 8 | "맞아요" → 서브스크라이버 earn 적립 → 5초 earned 패널 | sim: 적립 없음 (D8) · 5초 창 derive 는 OK | 🔴 **D4/D8** |
| 9 | Hand over → 1-D 와 동일 | OK | ✅ |

---

## 4. 대조표 — 결제 후 초기화 아이콘 (R-C) · 다음 카트 (R-E)

| # | 진짜 | 가짜 | 차이 |
|---|---|---|---|
| 1 | POS 칩 왼쪽 RotateCcw → POST `/admin/pos/registers/:id/release-cd` → 상태 무관 즉시 `cd_released_at=now` (phone_partial 비움) | sim `pos/index.js:1070-1073` → `releaseCd(store, {register_id, released_at})` 호출. 동작 동등 | ✅ |
| 2 | POS 가 Sell 복귀 + 새 draft 생성 → 서버가 `shouldAutoReleaseFinishedOccupant` 로 finished occupant 자동 release (M0-1129-H) | sim: `shouldAutoReleaseFinishedOccupant` 미구현 (snapshots.js:168 의 deriveCdOccupancyState 만 있고 자동 넘김 분기 없음) | 🟡 **D10** (영향 작음 · 명시 request-cd-release 가 있으면 동일) |
| 3 | POS 폴링 → payment_locked=true → "다른 주문 결제 중" 토스트 · 신규 cart 결제 블록 | sim: payment_locked 응답 없음 (D5) → POS fork 는 false 로 fallback → **블록 없음** → 두 결제 연속 가능 (회귀 가능) | 🔴 **D5** 지속 |

---

## 5. 뿌리 (왜 달라졌나)

1. **분기 시점**: sim 서버 (M1-1130-V · 2026-11-30 작성 · 1098 줄) 는 storeport 의 당시 snapshot schema 를 "코드를 안 보고 직접" 재구현. 이후 storeport 가 M0-1123-B (closing_time) · M0-1123-F (phone_deferred) · M0-1125-R (orchestrator) · M3-1116-F (receipt attach) · M0-1126-B/M0-1129-D (patchReceipt) 로 진화했지만 sim 에 반영 안 됨.
2. **M3-1201-E 의 좁은 fix**: `bdd37af91` 은 Kyu 12:58 "CD 연동 안 됨" 신고에 대해 **최소 변경** — `upsertActiveSnapshot({snapshot_state:'paid', paid_at, server_now})` 만 넣음. 나머지 markSnapshotPaid 본체 (link_open_until · phone_deferred · receipt · earn subscriber) 는 미반영. "paid 로 전환은 되는데 그 다음 단계 (phone entry 창 · receipt 표시 · 적립 숫자) 가 불완전" 이 Kyu 15:41 "순서가 다르다" 의 실체.
3. **구조 뿌리**: sim 서버는 `sim/apps/meros-pos-cd/server/**` 에 **독립 구현**. storeport `apps/commerce-core/src/modules/register_session/{service.ts, lifecycle.ts}` 와 코드 공유 **없음**. storeport main 머지에 sim 이 자동 추종할 장치 없음.
4. **액션명 불일치 (D7)**: sim CD `/customer-display/customer-flow` 액션 셋 (`phone_ok · reenter · ask_again`) 이 storeport 의 실 셋 (`submit_phone · continue_first_visit · change_number · confirm · skip · confirm_timeout · cancel_entry`) 과 다름. sim 의 `reenter · ask_again` 은 storeport 에선 POS 쪽 액션 (storeport POS 는 `start_entry · cancel_entry · link_phone · reset`).

---

## 6. 고치는 안 (3개)

### 안 (a) · 가짜 서버를 표 기준으로 수동 패치

- 범위: `sim/apps/meros-pos-cd/server/pos/index.js` tenders 핸들러 · `qris-simulate` 핸들러 · `snapshots.js` `getActiveSnapshot` 에 cd_occupant/payment_locked 생산 · CD 액션명 정렬 · POS customer-flow 가 `customer_flow_state` (flat) 로 세팅
- 예상 작업량: 중간 (300~500 줄 · 1~2 세션)
- 장점: 외부 의존 없음 · ES module/빌드 셋업 그대로
- 단점: storeport 가 또 바뀌면 또 drift (이번이 세 번째) · 자동 추종 X
- 회귀 리스크: 🟢 sim 자체 테스트 (`server/pos/__tests__/basic-flow.test.js` 등 33개) 통과 유지 가능

### 안 (b) · storeport 모듈 vendor-import (권장)

- 범위:
  1. `sim/apps/meros-pos-cd/server/vendor/sync-logic.js` (이미 로드 시도 중 · `snapshots.js:17`) 가 실제로 **storeport `register_session/lifecycle.ts` + orchestrator.ts** 의 **순수 함수부**를 로드하도록 묶음. 현재는 vendor 없이 fallback 만 돌아감.
  2. markSnapshotPaid 본체 (service.ts:733-816 · link_open_until · phone_deferred · merged receipt) 를 `lib/snapshot-paid.ts` 로 **순수 함수화** · storeport 쪽에서 service.ts 가 그 함수를 호출. sim 도 같은 함수를 import.
  3. `vendor.sh` 가 storeport main checkout → 해당 파일만 esbuild 로 bundle → sim 에 배치 (CI 에서 매번).
- 예상 작업량: 큼 (한 라운드 전체 · storeport 쪽도 리팩터 1~2 PR)
- 장점: 매 storeport 머지에 sim 이 자동 추종 (CI 에서 vendor 재빌드) · 설계심 테스트가 "진짜와 동치" 라는 보장
- 단점: storeport 쪽 서비스 코드 refactor 필요 (Medusa 의존 모듈과 pure logic 분리) · 초기 투자 큼
- 회귀 리스크: 🟡 service.ts 리팩터는 storeport e2e 전체로 검증 필요

### 안 (c) · 실 서버 응답 기록·재생 (contract test)

- 범위: storeport 통합 테스트 서버를 `pnpm test:integration` 로 띄우고 Kyu 시나리오 53ca02d292 를 흘려 각 폴링/호출의 응답 JSON 을 `specs/flows/pos-cd-sync.replay.json` 에 기록 · sim 은 해당 request→response 매핑을 그대로 재생
- 예상 작업량: 중간 · 1 라운드
- 장점: 가장 정확 (실 서버 응답 그 자체) · storeport 가 바뀌면 fixture 만 재녹화
- 단점: 상태 머신적 상호작용 (여러 폴링 · 시간 경과) 재생이 복잡 · 분기 (현금 vs 카드 vs QRIS) 마다 녹화 반복 · fixture 가 금방 많아짐
- 회귀 리스크: 🟡 fixture drift 는 자동 녹화로 해결 가능하나 명시적 오프박스 테스트가 녹화를 덮을 위험

### 권장: **(b)** · 중기 투자로 "진짜와 자동 동치" 가 테스트의 전제가 될 것

- 이유: 설계심의 정체성 = "진짜 코드를 띄우고 **그 뒤 서버만 가짜**". 뒤 서버가 진짜 모듈을 직접 호출하면 설계심이 곧 통합 테스트. (a) 는 매번 drift 확인·수동 패치의 비용이 더 큼.
- 임시 조치 (다음 티켓): 안 (a) 로 D1~D5, D7, D11, D12 중 **Kyu 15:41 신고 직접 원인 (D1,D2,D5,D12)** 만 당장 봉합 → 그 다음 라운드부터 (b) 설계로 이관.

### 진짜 변경 자동 감지 장치 (대조 자동 점검)

- `scripts/sim-parity-check.sh` 신규:
  1. storeport integration-test server 띄움 (`pnpm --filter commerce-core test:integration -- --serve`)
  2. sim 띄움 (SIM_PORT=8095)
  3. 양쪽에 동일 curl 시퀀스 (cash flow · qris flow · card flow · request-cd-release · ask-phone) 날림
  4. CD snapshot JSON 을 **지정 필드 셋** (snapshot_state · paid_at · link_open_until · phone_deferred · customer_flow_state · phone_entry_state · cd_released_at · receipt.earned · receipt.payment_method) 으로 좁혀 diff
  5. diff 있으면 CI fail · fixture 갱신 지시
- `.github/workflows/sim-parity.yml` 매 main push + nightly 트리거

---

## 7. M3-1201-F (R2 한국어 라벨) · M1-1201-G (점검 안정화) 와의 겹침

- **M3-1201-F**: R2 설계심 단계 띠 한국어 — UI 라벨만. 이번 진단 (서버 싱크) 과 **겹치지 않음**. 평행 진행 가능.
- **M1-1201-G**: 점검(parity-check 등) 안정화 — 이번 §6 의 "대조 자동 점검 (sim-parity.yml)" 과 **직접 겹침**. M1-1201-G 에 §6 끝의 스크립트 작성을 통합 발주 추천.

---

## 8. 기존 보존 (회귀 금지 체크리스트)

다음 라운드 (sim fix) 에서 적용 시 **반드시** 재확인:

- [ ] `sim/apps/meros-pos-cd/server/pos/__tests__/basic-flow.test.js` 33개 테스트 전원 통과
- [ ] `sim/apps/meros-pos-cd/server/cd/__tests__/routes.test.js` CD 7개 경로 테스트 통과
- [ ] sim vendor `sync-logic.js` 없이도 fallback 으로 가동 (local dev 배려)
- [ ] 설계심 8095 Welcome → Cart build → Payment → Hand over 플로우 Playwright 녹화 재생 (`m1-1130-y-bridge-test.mjs` 재사용)
- [ ] M3-1201-E 의 CASH_PAID/CARD_PAID/QRIS_PAID emit 유지 (이번 fix 로 덮어쓰지 말 것)
- [ ] `specs/flows/pos-cd-sync.md` 41 결정칸 유지 · fix 가 어떤 칸을 코드로 메우는지 PR 본문에 명시

---

## 9. 실측 로그 (요약)

- 환경: `~/projects/curiocity-relay-wts/M0-1201-D` · SIM_PORT=8095 (dev-server.mjs)
- 실행: 2026-12-01 08:49 WIB · curl 7단계 cash flow
- 결과: 
  - STEP 3 (tender cash): HTTP 200 · receipt_id/receipt_no 반환 OK
  - STEP 4 (CD snapshot 폴링): `snapshot_state=paid · paid_at=2026-12-01T08:49:52.774Z · receipt=no · link_open_until=none` **← D1/D2 실증**
  - STEP 5 (POS snapshot 폴링): `cd_occupant=undefined · payment_locked=undefined` **← D5 실증**
  - STEP 7 (CD after POS start_entry): `customer_flow_state=undefined · phone_entry_state=waiting` **← D6 실증**
- 실 storeport 서버 직접 재생: 미검증 (운영 DB 접근 금지 · 로컬 commerce-core 통합 테스트 서버 셋업은 이번 범위 밖)
- 추후 §6 안 (c) 또는 안 (b) 진행 시 real-side 실측 녹화 필요

---

## 10. 변경 요약

- 이 플랜은 **진단**. 코드 수정 없음.
- 다음 라운드 (fix 티켓 제안): **M0-1201-E · sim 서버 markSnapshotPaid 패리티** · 안 (a) 로 범위 좁혀 발주. 범위 상한: `sim/apps/meros-pos-cd/server/pos/index.js` (tenders · qris-simulate · phone-entry · customer-flow 핸들러 · POS snapshot 응답) + `snapshots.js` (cd_occupant/payment_locked 생산) + 테스트 2개 추가.
- 사후 (M3-1202-??): §6 안 (b) vendor-import 리팩터.
