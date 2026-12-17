# POS 결제 흐름 — 승인된 화면 요소 (정본)

범위: 로그인 · Sell 탭 · Cart 시트 · Checkout · Cash/Card/QRIS payment · 나눠결제 · Payment successful.
Order 상세는 [pos-order-detail.md](./pos-order-detail.md), 손님 화면은 [customer-display.md](./customer-display.md) 참조.
정본 리포: `agilo-medusa-pos-fork` (= "fork") · 현재 master = `05c4bac` (2026-11-26 10:28).
머지 완료: **fork #276 (6eb28bd · 2026-11-26)** — 6상태 + 버튼 3종 + Phone entry + 보존 테스트 1호 · **storeport #457·#458 (b22c2ed · 2026-11-26)** — 영수증 실제 결제수단·세액·머리·캐셔·로고 · 20초 무입력 · 지난 주문 재등장 차단 · storeport #456 (ce4f6ad) · fork #274 (8f092f5) · fork #271 (2669fb0).

**점유 규칙 (11-29 추가 · M0-1129-E 계획서)**: `ledger/decision-cd-occupancy-20261129.md` 가 `decision-success-buttons-20261129.md` 의 "Hand over = 손님 화면 초기화" · "(1) Sell 복귀 자동 초기화" 를 **대체**. 요지: 앞 손님 결제 완료 후 CD 가 "점유 중" 인 동안 다음 손님의 Payment 는 비활성 · Hand over·Done·Sell 복귀는 "진행 중이면 대기 · 끝나면 초기화". 서버 상태 모델 = `plans/cd-occupancy-20261129.md` §2. 이 명세의 변경 행 근거 = `[cd-occ]`.

**주제별 도메인 규칙(정본)**: [../domain/order-number.md](../domain/order-number.md) · [../domain/loyalty-points.md](../domain/loyalty-points.md) · [../domain/tax-pb1.md](../domain/tax-pb1.md). 색인 → [../INDEX.md](../INDEX.md).

## 공용 요소 `POS-HDR-PHONE` — 우측 상단 손님 번호 상태 칸 (6 상태)

| 항목 | 값 |
|---|---|
| ID | `POS-HDR-PHONE` |
| 노출 화면 | **Cart 시트 · Checkout · Cash payment · Card payment · QRIS payment · 나눠결제 · Payment successful** (7화면 전원) |
| 위치 | 각 화면 `Stack.Screen` 의 `headerRight` |
| Kyu 원문 (② 요구) | 2026-11-24 10:52 피드백 3 "고객이 숫자를 입력하면 바로 POS 화면 우상단에 고객의 전화번호가 실시간으로 뜨도록 … 입력중이면 ... 이 나오도록 … OK 를 눌렀을 때에는 #[번호] 081380442480 (Done) 이라고 바뀌었으면해 … 잘못넣었다고 할수 있으니, 그때 **버튼이 우측에 하나더 생기면서 고객에게 phone number를 다시 입력하는 화면을 보여주게 하는 버튼** … Cart, Checkout, Cash tender, Card tender, QRIS Payment 를 막론하고 화면 우측 상단에 같은방식으로 항상 보이도록 … Payment Successful 화면에서도 마찬가지로" (출처 `ledger/decision-pos-phone-status-20261124.md:8`) |
| Kyu 승인 (6상태 명세) | 2026-11-24 11:03 "다 승인" — "우측 상단 손님 번호 상태 칸 **6상태** ① Ask phone · ② Waiting · ③ 입력 중 실시간 파랑+점 3개 · ④ Done 초록+체크+**Re-enter** · ⑤ Skipped+**Ask again** · ⑥ 다른 손님 사용 중 노랑+자물쇠 — Cart · Checkout · Cash/Card/QRIS payment · 나눠결제 · Payment successful 공통" (출처 `ledger/decision-pos-ui-approval-20261124.md:6`) |
| Kyu 재확정 (V4-8) | 2026-11-26 15:53 "번호를 고객이 다 입력후 OK 를 누르고나서도, 잘못 입력했다고 할수 있으니, 캐시어가 고객화면에 번호입력 화면(phone entry) 를 보여줄수 있는 버튼도 만들어달라고 했었었어 … 결제도중에 언제든지 캐시어가 할수 있어야 … 우측상단에 그 버튼을 상시로" (출처 `ledger/decision-cd-pos-sync-v4-20261126.md:14`) |
| 승인 원형 ≠ 계약서 | 계약서 §5 `plans/cd-sync-contract-20261125.md:78` 는 **4 상태 chip** 로 축약(entering/confirming/confirmed/not_confirmed) · 버튼 3종(Ask/Re-enter/Ask again) 미반영 — **"계약서 축약"** 꼬리표. M2-1126-J 감사 경로 1 그대로. `docs/contracts/cd-sync-contract-v1.4.md`(storeport) 는 §1 에 6상태 + `actions: ['ask'|'reenter'|'ask_again']` 를 복구함(2026-11-26 M0-1126-I) — v1.4 가 Kyu 원형과 1:1 일치, v1.3 relay 계약서는 축약본으로 **폐기 예정**. |
| 현재 구현 | `fork/components/customer-display/CustomerPhoneStatus.tsx:72` (05c4bac) — **early-return `if (customerFlow !== null) return <CustomerFlowChip .../>`** 때문에 라인 85–185 의 6상태 분기가 dead code. 호출부 7화면 모두 `onAskPhone/onReenter/onAskAgain` prop 을 넘기지만 `CustomerFlowChip` (224-309) 는 **버튼 3종 미렌더** (Not confirmed 때 `onLinkCustomer` 만). 실시간 숫자 `partial…` 는 M3-1126-D 로 복구됨(라인 227-243). |
| 일치 여부 | **일치** (fork #276 머지 완료 · 6eb28bd · 2026-11-26) — 6상태 + 버튼 3종(Ask/Re-enter/Ask again) + 보존 테스트 1호. storeport #456·#457·#458 머지 완료(서버 쪽 `actions`/`locked`/`cancel_entry`/`start_entry` + v1.4 §1 필드) |

### 상태/변형 표 (6 상태 — 정본)

| # | 상태 | 조건(v1.4 기준) | 색/배지 | 문구 | 추가 버튼 | 버튼 동작 |
|---|---|---|---|---|---|---|
| ① | `ask` | `customer_flow.state = 'none'` · `actions ⊇ ['ask']` · 레지스터 lock 없음 | 회색 테두리 · pill | `#N · Ask phone` | 칩 전체가 버튼 | `start_entry` (POS → CD 번호 입력 열기 · PIN 없음) |
| ② | `waiting` | `state = 'entering'` · `phone` 없음 | 회색 테두리 · 점 3개 | `#N · Waiting` + dots | **[초기화]** (R-C) | — |
| ③ | `typing` | `state = 'entering'` · `phone.length > 0` | **파랑**(info) · 점 3개 | `#N · <phone>` + dots (실시간) | **[초기화]** (R-C) | — |
| ④ | `done` | `state = 'confirmed'` · customer_phone 세팅 · `actions ⊇ ['reenter']` | **초록**(success) · 체크 | `#N · <phone>` (또는 마스크) · 선택적 `· +Rp <earned>` 또는 `· IDR <balance>` | **Ask Phone** (칩 안 · 구 Re-enter · R-C2) + **[초기화]** (R-C) | `start_entry` (customer_phone 보존 · phone_partial만 리셋 · 기존 입력 내용 유지) |
| ⑤ | `skipped` | `state = 'skipped' \| 'unconfirmed'` · `actions ⊇ ['ask_again']` | 회색 테두리 | `#N · Skipped` | **Ask Phone** (구 Ask again · PAY-PHONE-ASKAGAIN-RENAME-01 결정됨 · Kyu 17:40) + **[초기화]** (R-C) | `start_entry` (skipped → entering) |
| ⑥ | `busy` | `locked = true` (= 같은 레지스터 타 snapshot `phone_entry_open`) | **노랑**(warning) · 자물쇠 | `Display · #M entering` (M = `entering_order_id` 의 pos_order_num) | **[초기화]** (R-C) | — |

### 추가 사실
- **영수증 아래 `[Ask phone on display]` 는 삭제됨**(별도 ID `POS-SUCC-ASK-PHONE-DEL` 참고). ① 과 ⑤ 가 그 역할을 대신.
- `customer_phone` 은 **Ask Phone(구 Re-enter) 중 보존**(v1.4 §2.1 · R-C2) · `cancel_entry` 로 돌려놓으면 복원.
- **R-C (R0-1130-X)**: ②③④⑤⑥ 상태(CD 가 최초 화면이 아닌 모든 상태)에서 [초기화] 버튼 표시. ① 에서는 미표시. 근거: `ledger/decision-kyu-cd-handover-phone-20261130-1718.md R-C`.
- **R-C2 (R0-1130-X)**: ④ Re-enter → **Ask Phone** 명칭 변경. 기존 입력 내용 지우지 않고 유지. 근거: `ledger/decision-kyu-cd-handover-phone-20261130-1718.md R-C2 · H1`.

### 보존 테스트 매핑
- 존재: `fork/e2e/flows/M1-1124-B-phone-status.spec.ts` (6상태 assert · `phone_entry_state`+`phone_partial` 입력 · **옛 분기**)
- 존재: `fork/e2e/flows/M3-1125-R-customer-flow.spec.ts` (4상태 chip assert · `customer_flow` 입력 · **새 분기**)
- **감사 경로 2**: 둘이 상호 배타 입력이라 CI 가 dead code 를 못 잡음. **없음** — `customer_flow` 입력 + ① 버튼 노출 + ④ Re-enter + ⑤ Ask again 을 한 번에 어설션하는 **production 입력 조건 통합 test**. (다음 라운드)

### 이력
- 2026-11-18: 입구 A `[Ask phone on display]` 추가 (영수증 아래 · fork `360cca5` PR #195)
- 2026-11-24 15:48: 6상태 + 버튼 3종 신설 (fork `7236d88` PR #247)
- 2026-11-25 20:59: `CustomerFlowChip` 도입 · 6상태가 dead code 로 (fork `e5d2116` PR #266 · M3-1125-R) — **승인 요소 소실**
- 2026-11-26 11:28·11:47: 실시간 숫자만 복구 (fork `05c4bac` PR #270 · M3-1126-D) — 버튼 3종 미복구
- 2026-11-26 15:53+: V4-8 재확정 · 복구 라운드 진행 중 (fork #276 · storeport #457·#458) · storeport #456 머지 완료(ce4f6ad · 계약 v1.4 서버 측 `actions`/`locked` 필드)

---

## 로그인 화면

출처: `ledger/decision-pos-login-20261126.md:6-10` · Kyu 2026-11-26 11:20 WIB · 실기 맥북 Chrome `http://localhost:8081/login`.

| ID | 위치 | Kyu 원문 · 승인일 | 승인된 모습 | 현재 구현 | 일치 여부 |
|---|---|---|---|---|---|
| `LG-1` | 브라우저 탭 favicon | 11-26 11:20 "브라우저 탭에 보면, 메로스의 예전 로고(색깔이 주황색에 가까운)가 떠. > 새로운 버젼의 로고를 사용해줘. (가능하면 톱니무늬 반영된것으로)" (`decision-pos-login-20261126.md:7`) | 새 MEROS 로고(톱니무늬 반영) favicon · 옛 주황 로고 제거 | `fork/app.json:33` favicon (새 로고 적용됨 · M1-1126-I) | **일치** (fork #271 · 2669fb0 · M1-1126-I 머지 완료) |
| `LG-2` | 로그인 화면 중앙 로고 | 11-26 11:20 "화면 중앙에 POS 위에 메로스 로고가 있는데, 영수증모양의 M을 둘러싸고있는 네모난 노란색 박스 아랫부분에 영수증 뜯겨져나간 톱니무늬가 없어" (`decision-pos-login-20261126.md:8`) | 노란 박스 **아래 가장자리 영수증 톱니무늬** 있음 | `fork/app/login.tsx` (톱니 반영됨 · M1-1126-I) | **일치** (fork #271 · 2669fb0 · M1-1126-I 머지 완료) |
| `LG-3` | Email/Password 입력칸 | 11-26 11:20 "Email Address / Password 칸이 2칸을 입력할수 있는 세로 싸이즈이고, 너무 커. 1줄이면 충분한데, 첫줄에 빈칸이 들어가있는듯한 느낌이야" (`decision-pos-login-20261126.md:9`) | 1줄 높이 · 글자 세로 가운데 · 위쪽 빈 줄 느낌 제거 | `fork/app/login.tsx:131,144` 1줄 높이 (M1-1126-I) | **일치** (fork #271 · 2669fb0 · M1-1126-I 머지 완료) |

### 보존 테스트
- 없음 — 다음 라운드(fork #271 머지 완료 · 테스트 추가는 별도 라운드).

---

## Sell 탭 (하단 탭 선택 · 상품 담기)

| ID | 위치 | Kyu 원문 · 승인일 | 승인된 모습 | 현재 구현 | 일치 여부 |
|---|---|---|---|---|---|
| `SELL-TAB-LABEL` | 하단 탭 `Sell` 선택 시 글자 | 11-26 15:40 "POS 화면 하단에 Sell 이 선택되어있을때, Sell 글자가 까맣게 되어서 전혀 안보여.(불량), 선택되어있을때에도 최소한 Sell 글자는 보여야한다고 봐." (`decision-cd-pos-sync-v4-20261126.md:7`) | 선택된 Sell 탭에서도 글자 `Sell` 명확히 보임 | `fork/app/(tabs)/_layout.tsx` (색 대비 수정됨 · M3-1126-H) | **일치** (fork #274 · 8f092f5 · M3-1126-H 머지 완료) |
| `SELL-PRODUCT-SHEET-IMG` | 상품 상세 시트 상단 사진 | 11-26 15:40 "Sell 화면에서 물건을 하나 클릭하면 … 아래에서 시트가 올라오는데, 사진이 좀 이상한 부분이 확대되어 보여 … 전체 사진이 sheet 의 상품 사진 영역에 맞게 fit 하게 줄어들어야 한다고 봐. (불량)" (`decision-cd-pos-sync-v4-20261126.md:8`) | 사진 **object-fit: contain** (전체 사진 fit) · crop 금지 | 해당 시트 컴포넌트 (contain 적용됨 · M3-1126-H) | **일치** (fork #274 · 8f092f5 · M3-1126-H 머지 완료) |
| `SELL-NEXT-CUSTOMER` | Sell 탭 상단 버튼 | 11-18 16:49 "'다음손님' 버튼 옆에 POS 에서 고객에게 핸드폰 번호 넣는 화면 보여주기 버튼이 있으면 어떨까" (`decision-cd-ask-phone-20261118.md:4`) + 11-25 M3-1125-R 경고 확장 | `[Next customer]` 버튼 · `customer_flow.state ∈ {entering, first_visit, confirming}` 이면 경고 시트 `[Keep waiting] [Next customer anyway → reset]` | `fork/app/(tabs)/sell.tsx:77-402` (M3-1125-R + S) · `fork/app/(tabs)/products.tsx:69-125` 경고 시트 | **일치** |
| `SELL-HAND-OVER` | ~~Sell 탭 상단 버튼~~ **명세 오기재 — 요소 아님** (11-27 정정) | 11-24 "다 승인"(`decision-pos-ui-approval-20261124.md:3`)은 결제 완료 화면 버튼군 승인 — Sell 탭 Hand over 는 Kyu 가 요구·승인한 적 없음 | Hand over 는 결제 완료 화면에만(`SUCC-HAND-OVER`) | `fork/app/(tabs)/products.tsx:262-264` 는 "Hand over 와 같은 높이 유지" 주석뿐 · 버튼이 있었던 적 없음(M3-1127-C 추적 · `docs/spec-guard/sell-hand-over-trace.md` · fork#283) | **명세 오류였음** — 11-26 명세 작성 때 주석을 버튼으로 잘못 읽음. spec-guard-audit(M3-1127-A)가 발견 |

### 보존 테스트
- `SELL-NEXT-CUSTOMER` 경고 시트: `fork/e2e/flows/M3-1125-R-customer-flow.spec.ts` (`next-customer-anyway` testID)
- `SELL-TAB-LABEL` · `SELL-PRODUCT-SHEET-IMG`: 없음 — M3-1126-H 라운드에서 추가.

---

## Cart 시트

| ID | 위치 | Kyu 원문 · 승인일 | 승인된 모습 | 현재 구현 | 일치 여부 |
|---|---|---|---|---|---|
| `CART-CHECKOUT-BTN` | Cart 패널 하단 버튼 | 11-24 10:52 피드백 1 "View Cart 에 아래에 Clear와 Pay 버튼이 있는데, 실제 Pay 버튼을 누르면, Checkout 화면으로 넘어가고, 다시 Pay버튼을 눌러야해. 즉, Cart 에서 Pay버튼의 명칭이 잘못되었어 > 내 생각에는 **Checkout** 이라고 버튼명을 바꾸는게 맞아" (`decision-pos-phone-status-20261124.md:6` · 승인 11-24 11:03 "다 승인") | 버튼 레이블 `Checkout` (기존 `Pay` 폐기) | `fork/components/cart/CartPanel.tsx:664,746` `Checkout` | **일치** |
| `CART-X-44PT` | Cart 시트 우측 상단 X 버튼 | 11-24 10:52 피드백 6 "View Cart 우측 상단에 있는 x 버튼이 있는데, 이 버튼이 좀 작은 느낌이야. 아이폰이나 아이패드 설정을 보면 … (좀더 커서 누르기 쉽고, 눌렀을때, 눌렸다는 느낌나도록)" (`decision-pos-phone-status-20261124.md:11`) | **44×44pt 원형 터치 영역** + 눌림 피드백(opacity/scale) · Apple HIG 최소 접근성 | `fork/components/cart/CartSheet.tsx:95-108` (M3-1124-O · PR #254) | **일치** |
| `CART-ORDER-CHIP` | Cart 시트 헤더 `#N` 칩 | 11-24 10:52 피드백 7 "Customer 화면에서도 몇번 주문 고객을 위한 화면인지 칩 번호가 나와줬으면해. #[번호] 형태로 적당하게 … Order 번호를 칩번호로 쓰던지 해야할듯. 지금은 2중관리 되고있어" (`decision-pos-phone-status-20261124.md:12`) + 11-24 11:03 승인 "모든 POS 화면 · 손님 화면 구석 · 영수증 맨 위 = 칩 번호 #N 하나 · 긴 Order 번호는 영수증 아래·주문 상세에만 작게" (`decision-pos-ui-approval-20261124.md:10`) **+ 11-26 22:13 Kyu "Square 처럼 1부터 99까지만" (`decision-kyu-4q-20261126.md:6`) — `#N` 은 매장별 1~99 순환** (주제별 정본 [../domain/order-number.md § 2](../domain/order-number.md)) | 칩 `#N` 단일(긴 Order display_id 제거) · N 은 매장별 1~99 순환(진행 중 M0-1126-Q) · 현재 코드는 세션 누적 카운터 | `fork/components/cart/CartSheet.tsx:113` `<OrderChips />` + M3-1125-C `8c8bc19` PR #255 로 긴 display_id 제거 · 현재 숫자 = `fork/api/hooks/draft-orders.tsx:157` `++_sessionOrderCounter` (= 세션 누적 · 1~99 교체 대상) | **일치**(위치·단일성) · **1~99 순환 진행 중 M0-1126-Q** |
| `CART-HDR-PHONE` | Cart 시트 headerRight | → 공용 `POS-HDR-PHONE` 참조 | ← | `fork/components/cart/CartSheet.tsx:85` | **일치** (fork #276 머지 · 6eb28bd) (공용 요소 상태 따름) |

### 보존 테스트
- `CART-CHECKOUT-BTN`: 없음 — 버튼 레이블 어설션 필요(다음 라운드).
- `CART-X-44PT`: 없음 — hit area px 어설션 필요.
- `CART-HDR-PHONE`: 공용 참조.

---

## Checkout 화면

| ID | 위치 | Kyu 원문 · 승인일 | 승인된 모습 | 현재 구현 | 일치 여부 |
|---|---|---|---|---|---|
| `CHECKOUT-TITLE` | 헤더 타이틀 | 11-24 11:03 승인 (제목·화면 이름) · `decision-pos-ui-approval-20261124.md:8` | 제목 `Checkout` · 긴 display_id 제거 (M3-1125-C) | `fork/app/checkout/[draftOrderId].tsx:361` `<Text className="text-2xl">Checkout</Text>` | **일치** |
| `CHECKOUT-ORDER-CHIP` | 헤더 우측 (옆) `#N` 칩 | → `CART-ORDER-CHIP` 과 같은 승인 (모든 POS 화면 · 칩 번호 단일 · 1~99 순환 — [../domain/order-number.md § 2](../domain/order-number.md)) | `#N` 단일 (1~99 순환 진행 중 M0-1126-Q) | `fork/app/checkout/[draftOrderId].tsx:334` headerRight 내 OrderChips | **일치** (단, 1~99 순환 M0-1126-Q 진행 중) |
| `CHECKOUT-TENDER-B` | 합계 아래 결제수단 3 버튼 | 11-24 11:03 승인 "Checkout = **B안**(아래에 Cash/Card/QRIS 버튼 바로 · Pay in parts 작은 링크)" (`decision-pos-ui-approval-20261124.md:7`) | `[Cash] [Card] [QRIS]` 3 버튼 바로 노출 · 선택 시 tender 화면 이동 | `fork/app/checkout/[draftOrderId].tsx:368-425` (M3-1124-O · PR #254) | **일치** |
| `CHECKOUT-PAY-IN-PARTS` | 결제수단 버튼 밑 작은 링크 | 11-24 11:03 승인 "Pay in parts 작은 링크" (`decision-pos-ui-approval-20261124.md:7`) | 작은 링크 `Pay in parts` → split-tender 흐름 · preorder 에서 비활성 | `fork/app/checkout/[draftOrderId].tsx:427-450` (preorder guard 325) | **일치** |
| `CHECKOUT-HDR-PHONE` | 헤더 headerRight | → 공용 `POS-HDR-PHONE` | ← | `fork/app/checkout/[draftOrderId].tsx:334-346` | **일치** (fork #276 머지 · 6eb28bd) |

### 보존 테스트
- `CHECKOUT-TENDER-B`: `fork/e2e/flows/M3-1126-B-checkout-snapshot.spec.ts` (B안 레이아웃 스냅샷)
- 나머지: 없음.

---

## Cash/Card/QRIS payment 화면

| ID | 위치 | Kyu 원문 · 승인일 | 승인된 모습 | 현재 구현 | 일치 여부 |
|---|---|---|---|---|---|
| `TENDER-CASH-TITLE` | 화면 타이틀 | 11-24 10:52 피드백 3 "Cash tender, Card tender 에서 tender 는 Payment 와 같은 의미야? 영어단어가 맞게 들어간건지 궁금해서" (`decision-pos-phone-status-20261124.md:8`) + 11-24 11:03 승인 "화면 제목 tender → **Cash payment / Card payment / QRIS payment**" (`decision-pos-ui-approval-20261124.md:9`) | 타이틀 `Cash payment` (단어 `tender` 금지) | `fork/app/checkout/tender-cash/[draftOrderId].tsx:340,398` `Cash payment` | **일치** |
| `TENDER-CARD-TITLE` | 화면 타이틀 | 위와 동일 | `Card payment` | `fork/app/checkout/tender-cash/[draftOrderId].tsx:397` (단일 파일에서 method 분기 · title 395-398) | **일치** |
| `TENDER-QRIS-TITLE` | 화면 타이틀 | 위와 동일 | `QRIS payment` | `fork/app/checkout/tender-cash/[draftOrderId].tsx:395` · `tender-qris/[draftOrderId].tsx` (QRIS 전용 화면) | **일치** |
| `TENDER-CASH-HDR-PHONE` | 헤더 headerRight | → 공용 `POS-HDR-PHONE` | ← | `fork/app/checkout/tender-cash/[draftOrderId].tsx:402-415` | **일치** (fork #276 머지 · 6eb28bd) |
| `TENDER-QRIS-HDR-PHONE` | 헤더 headerRight | → 공용 `POS-HDR-PHONE` | ← | `fork/app/checkout/tender-qris/[draftOrderId].tsx:84` | **일치** (fork #276 머지 · 6eb28bd) |
| `TENDER-CARD-HDR-PHONE` | 헤더 headerRight | → 공용 `POS-HDR-PHONE` | ← | `fork/app/checkout/tender-cash/[draftOrderId].tsx:402-415` (Card 는 Cash 화면 재사용) | **일치** (fork #276 머지 · 6eb28bd) |
| `TENDER-CARD-NUMBER` | Card 탭 · EDC 안내 아래 왼쪽 칸(오른쪽 = Approval code) | Kyu 12-17 12:03 WIB "시안 2로 해줘" (설계심 말풍선 BB-20261217-0254-ae3d 제안 2) + 12-17 05:01 JST "1. 응 2. 공개 목록으로." (`ledger/decision-kyu-answers-20261217-0501.md`) · 말풍선 원문 "6자리만 넣는게 이상해." · 시안 `m1/M1-1217-B-sian2.html` (relay #315) | 한 칸 "Card number" `455633 •••••• 1234` — 승인 전표 숫자를 왼쪽부터 앱 숫자패드로(키보드 없음) · 10자리 = 앞 6 + 뒤 4 · 12자리 = 앞 8 + 뒤 4 · 가운데 `••••••` 자동 · 기존 "Card last 4" 칸 합침 · **13자리째부터 안 받음**(카드번호 전체 금지 · PCI DSS) · 10 · 12 아니면 빨간 안내 `Enter first 6 + last 4 (or first 8 + last 4).` · 서버로는 뒤 4자리만(`card_last4`) | `fork/components/payment/CardTenderPanel.tsx:120-142` (`card-number-input`) · `fork/lib/card-bin/index.ts:27,42` (fork 가지 `M3-1217-M`) | **일치** (fork #367 · 머지 대기) |
| `TENDER-CARD-BANK-AUTO` | Card 탭 · "Issuing bank" 칸 | 위와 동일 | 앞 6자리가 차면 앱 안 공개 BIN 목록(CC BY 4.0 · 결제 중 외부 조회 없음 · 앞 8 → 앞 6 순)으로 은행 **큰 표시** + 흑백 글자 배지 `BCA` · `BNI` · `MDR` · `BRI`(로고 파일 없음) + `Auto · from card number` · 탭하면 버튼으로 바꿈 → 자동 결과를 다른 은행으로 바꾼 때만 `Changed by cashier` | `fork/components/payment/CardTenderPanel.tsx:180-199,260-277` (`card-bank-auto` · `card-bank-badge`) · `fork/lib/card-bin/bin-data.ts` (107개 · 두 목록 어느 행이든(나라 무관) 다른 발급사를 말하는 앞자리는 뺌 · 다시 만들기 `fork/lib/card-bin/build-bin-table.mjs`) | **일치** (fork #367 · 머지 대기) |
| `TENDER-CARD-BANK-PICK` | Card 탭 · "Issuing bank" 칸 | 위와 동일 | 목록에 없는 앞자리면 `Not in the bank list — tap the bank.` + 버튼 한 줄 `BCA` · `BNI` · `Mandiri` · `BRI` · `Others` 바로(높이 ≥ 44) · Others → `bank: "Others"` · 버튼으로 처음 고르면 `Picked by cashier`(`Changed by cashier` 아님) · 은행 없으면 Confirm 비활성 | `fork/components/payment/CardTenderPanel.tsx:201-235` (`card-bank-pick-<은행>`) | **일치** (fork #367 · 머지 대기) |

- 충돌 → Kyu 결정으로 대체: 기존 Card 탭 "Issuing bank" 키보드 입력칸(`card-bank-input`) · "Card last 4" 칸(`card-last4-input`)은 위 `TENDER-CARD-NUMBER` · `TENDER-CARD-BANK-AUTO` · `TENDER-CARD-BANK-PICK`(Kyu 12-17 12:03 "시안 2로 해줘")으로 바뀐다 · 서버 계약(`bank` · `approval_code` · `card_last4`)은 그대로.

### 보존 테스트
- Title: 없음 — 제목 단어 `payment` 어설션 필요.
- HDR-PHONE: 공용 참조.
- `TENDER-CARD-NUMBER` · `TENDER-CARD-BANK-AUTO` · `TENDER-CARD-BANK-PICK`: fork `__tests__/m3-1217-m-card-bin.test.ts`(찾기 455633 → BCA · 410505 → BNI · 421405 → 없음 · 앞 8 우선 · 10 · 12 자리 나누기 · 13자리째 거부 · onConfirm 에 앞자리 없음 · 데이터 4개 은행만 · 충돌 앞자리 414931 · 407357 · 421313 · 451348 · 356280 · 403423 → 없음 · 일치 표본 12개 그대로) + `scripts/m3-1105-p-playwright.mjs` (C-7 · C-7b 실 브라우저 전송값).

---

## 나눠결제(Split tender)

| ID | 위치 | Kyu 원문 · 승인일 | 승인된 모습 | 현재 구현 | 일치 여부 |
|---|---|---|---|---|---|
| `SPLIT-TITLE` | 화면 타이틀 | 11-24 11:03 승인 범위 (`decision-pos-ui-approval-20261124.md:9` tender 대체) | 단어 `tender` 금지 · 분할 UI | `fork/app/checkout/split-tender/[draftOrderId].tsx` | **일치**(단, 경로명 `split-tender` 는 내부 URL — 사용자 눈 제목은 별도 확인 필요) |
| `SPLIT-HDR-PHONE` | 헤더 headerRight | → 공용 `POS-HDR-PHONE` | ← | `fork/app/checkout/split-tender/[draftOrderId].tsx:32` | **일치** (fork #276 머지 · 6eb28bd) |

### 보존 테스트
- 공용 참조.

---

## Payment successful 화면

| ID | 위치 | Kyu 원문 · 승인일 | 승인된 모습 | 현재 구현 | 일치 여부 |
|---|---|---|---|---|---|
| `SUCC-TITLE` | 헤더 타이틀 | 11-24 11:03 승인 범위 · M3-1125-C 긴 display_id 제거 | 제목 `Payment successful` · 긴 display_id 제거 | `fork/app/checkout/success/[orderId].tsx:273` `title: 'Payment successful'` | **일치** |
| `SUCC-RECEIPT` | 본문 영수증 | 11-24 10:52 피드백 9 "POS 에서 payment successful 화면에서 영수증이 나왔는데, 고객화면에서는 완전히 다른 영수증이 나오고있어> **같은 영수증이 나왔으면해**" (`decision-pos-phone-status-20261124.md:14`) + 11-24 11:03 승인 "POS 영수증 = 손님 화면 영수증" (`decision-pos-ui-approval-20261124.md:12`) + **12-03 08:41 M2-1203-A** "영수증에는 Queue + Order PIM... 2개만" (`decision-receipt-numbers-20261203.md`) | POS 영수증 = CD 영수증 = 프린터. 번호 **딱 2개**: 맨 위 `Queue #N` + 아래 `Order {긴 번호}`. `No. R-...` · 중복 `Order #N` · Medusa `display_id` 폴백 전면 금지. 환불/취소는 `Original Order {긴 번호}`. 긴 번호 없으면 아래 줄 숨김. [../domain/order-number.md § 1~3](../domain/order-number.md). | `fork/components/receipt/ReceiptCard.tsx` (M2-1203-A · R- 라인 제거) + `fork/lib/printer/receipt-escpos.ts` (forkReceiptToArgs 가 pos_order_num/order_custom_display_id 명시 전달) + `fork/lib/receipt-custom-id.ts` (display_id 폴백 제거) | **일치** (M2-1203-A) |
| `SUCC-HAND-OVER` | SuccessReceiptAnim 내부 Hand over 버튼 | 11-24 11:03 승인 범위 · `queue/m3/M3-1126-D.md` POS-4 Hand over · **11-29 12:21** "Handover 을 눌르면 POS는 첫 화면인 Sell로 오는게 맞는데, 고객화면에서 고객이 아직 핸드폰 번호를 입력하고 있을수 있잖아. 그래서 강제적으로 손님화면을 초기화 하면 안될것같음" `[cd-occ]` (`decision-cd-occupancy-20261129.md` 규칙 1) · **12-02 Kyu 결정** "CD 는 감사합니다까지 보여준 뒤(총 10초) released" (`decision-cd-thankyou-20261202.md`) | Hand over 버튼 · 누르면 ① `fulfillOrder` + ② `POST /admin/pos/orders/:id/request-cd-release` 병렬 호출 → POS Sell 복귀. CD 는 서버 판정대로 (진행 중이면 유지 · 끝나면 자동 초기화). **끝나는 시점 = confirmed/skipped+10초** (12-02 Kyu 결정 · `decision-cd-thankyou-20261202.md`). | `fork/app/checkout/success/[orderId].tsx:198-204` `onHandOver` (fork#312 · `requestCdRelease.mutate(orderId)` fire-and-forget 머지 완료) | **일치** (fork#312) |
| `SUCC-NEXT-CUSTOMER-DEL` | SuccessReceiptAnim 내부 Next customer 버튼 **삭제** | 11-29 04:22 "Next customer 버튼 = 화면 아래에서 삭제" (`decision-success-buttons-20261129.md:8`) + 11-29 결정 10 "`SUCC-NEXT-CUSTOMER` 삭제 유지" `[cd-occ]` | Next customer 버튼이 **없음** assert. 역할은 Hand over · Done · 상단 reset 아이콘(`POS-RESET-CD`) 이 대신. | `fork/app/checkout/success/[orderId].tsx:295` `onNextCustomer` **(M1-1129-G 로 삭제 예정 — fork#307 재작업)** | **삭제 필요** (M1-1129-G) |
| `POS-RESET-CD` | **공용** · 번호 칩 왼쪽 44pt 아이콘 (Cart·Checkout·Cash/Card/QRIS payment·Split tender·Success 7화면 공통) | **11-29 12:21** "사장이 판단해서 고객이 이미 떠난경우에는 초기화 아이콘을 누르는거고" · 규칙 5·6 `[cd-occ]` + 11-29 04:22 "번호 칩 왼쪽 손님 화면 초기화 아이콘 버튼(글자 버튼 아님)" (`decision-success-buttons-20261129.md:12`) | RotateCcw 아이콘 · 44×44pt 접근성 · `testID="reset-customer-display"`. 누르면 `POST /admin/pos/registers/:id/release-cd` → CD 만 즉시 초기화. 주문 상태·POS 화면은 그대로. 점유 없을 때 눌러도 silent (toast 없음). | 신설 예정 (M1-1129-G · `fork/components/customer-display/ResetCdIcon.tsx`). fork#307 가 success 화면용만 넣었으나 **공용화 재작업 예정**. | **새로 필요** (M1-1129-G) |
| `POS-PAYMENT-LOCK` | **공용** · Cart 하단 Checkout 버튼 · Checkout 의 Cash/Card/QRIS 3 버튼 · 나눠결제 Payment 버튼 비활성 조건 | **11-29 12:21** "캐시어가 상품을 클릭하면 새로운 카트를 만들어서 (#2) … checkout 까지만 허용하되, Payment 버튼만 비활성화" · 규칙 3·4·5 `[cd-occ]` · **12-02 Kyu 결정** 끝남 = ~~Points earned 5초 뒤~~ 대체됨(12-02 · `decision-cd-thankyou-20261202.md`) → **감사합니다 5초 뒤 (총 10초)** | 서버 응답 `payment_locked: boolean` + `cd_occupant: {order_id, pos_order_num}` 가 있고 호출자 order ≠ occupant 이면 Payment 비활성 + 버튼 밑 1줄 캡션 `"손님 화면: #${pos_order_num} 번호 입력 중"` + 옆에 `POS-RESET-CD` 아이콘. 서버 occupant 끝남(finished→released) 자동 해제. 해제 시각 = occupant confirmed/skipped 로부터 **10초** (12-02 Kyu 결정 · `decision-cd-thankyou-20261202.md`). | 신설 예정 (M1-1129-G · `fork/app/checkout/[draftOrderId].tsx` · `tender-cash/*` · `tender-qris/*` · `split-tender/*`). | **새로 필요** (M1-1129-G) |
| `POS-CART-CHIP-OCCUPANT` | Cart 시트/번호 칩 — 점유 중인 **다른 주문** 번호 표시 | **11-29 12:21** "번호칩에서 보여주는 번호입력과 포인트 상태는 카트 칩 번호도 같이 보여줘야할것같아" · 규칙 8 `[cd-occ]` | POS 가 #2 를 보고 있어도 CD 가 #1 을 잡고 있으면 상단 칩이 `#1 · 입력 중…` 또는 `#1 · Awaiting confirm` 등 **점유 중 카트 번호** 로 표시. 자기 주문이 CD 를 잡고 있으면 평소 번호. | `fork/components/customer-display/CustomerPhoneStatus.tsx:220-232` `locked` 분기 "#M entering…" **(이미 유사 · occupant.pos_order_num 로 소스 교체 예정 M1-1129-G)** | **갱신 필요** (M1-1129-G) |
| `SUCC-AUTO-RELEASE` | Payment successful 화면 unmount 시 request-cd-release | **11-29 규칙 1·10** "View order · Hand over · Done · Sell 복귀 — 진행 중이면 대기" `[cd-occ]` · **12-02 Kyu 결정** "끝나는 시점 = confirmed/skipped+10초" (`decision-cd-thankyou-20261202.md`) | success 화면이 unmount 할 때 (Hand over · Done · View order · Back · Sell 탭) 그 주문에 대해 1회 `request-cd-release`. 서버가 `cd_occupancy_state` 로 즉시/대기 판정. **"즉시 reset" 금지** (= fork#307 BLOCKER-1 뿌리). **끝나는 시점 = confirmed/skipped 로부터 10초** (12-02 Kyu 결정 · `decision-cd-thankyou-20261202.md`). | 신설 예정 (M1-1129-G · success unmount + orders 상세 unmount + Sell 포커스 소비). fork#307 의 `customer-display-reset-latch.ts` 를 **release-latch** 로 재활용. | **새로 필요** (M1-1129-G) · fork#307 재작업 |
| `SUCC-ASK-PHONE-DEL` | **(삭제된) 영수증 아래 Ask phone on display 버튼** | 11-24 10:52 피드백 9 "현재, ask phone on display 라는 버튼은, 신규로 만드는 우측 상단의 고객 번호입력 상태 섹션이 생긴다면 영수증 아래에는 더이상 필요가 없을듯" (`decision-pos-phone-status-20261124.md:14`) + 11-24 11:03 승인 "영수증 아래 Ask phone on display 버튼 **삭제**" (`decision-pos-ui-approval-20261124.md:7`) | **버튼 없어야 함**. 역할은 `POS-HDR-PHONE` ① Ask phone + ⑤ Ask again 이 대신. | `fork/app/checkout/success/[orderId].tsx:84` 코멘트 "영수증 아래의 Ask phone 버튼은 삭제 (역할은 ① · ⑤ 가 대신)" · 삭제 완료 (`7236d88` PR #247) | **일치** (삭제됨) |
| `SUCC-HDR-PHONE` | 헤더 headerRight | → 공용 `POS-HDR-PHONE` | ← | `fork/app/checkout/success/[orderId].tsx:274-287` | **일치** (fork #276 머지 · 6eb28bd) |
| `SUCC-LINK-CUSTOMER` | 영수증 옆 LinkCustomerCard (매니저 PIN 필수) | 11-18 16:58 "추후에 order을 찾아서 link 를 하는 경우는 매니저 4자리 비밀번호를 넣게 하자" (`decision-cd-ask-phone-20261118.md:5`) · **11-26 22:13 Kyu "A. 숨김 유지"** (`decision-kyu-4q-20261126.md:5`) — 손님이 번호 입력 중/완료면 카드 숨김 · 오른쪽 위 6상태 칸(Re-enter)이 대신. PIN 필수 진입점은 Order 상세(=`ORDER-LINK-CUSTOMER`)로 일원화. | Payment successful 화면 LinkCustomerCard = **`customer_flow.state ∈ {entering, first_visit, confirming, confirmed}` 이면 숨김** (= 상태 칸 ④ Done + Re-enter 가 대신) | `fork/components/loyalty/LinkCustomerCard.tsx` — POS-5 (`queue/m3/M3-1126-D.md`) 로 조건부 숨김 구현 | **일치** (Kyu 11-26 22:13 "A. 숨김 유지" 승인 — 옛 "충돌 1" 해결 · 주제별 정본 [../domain/loyalty-points.md § 5](../domain/loyalty-points.md)) |
| `POS-SUCC-PHONEENTRY` | ~~상단 칩~~ 삭제됨 (V4-7 → 11-26 23:07 Kyu) | 11-26 15:40 "Link Customer 오른쪽에 Phone Entry 라는 버튼을 넣는거야. 그러면 아직 새로운 주문이 들어오기전이라면 phone entry 의 버튼이 생기는거고 … 캐시어가 Link Customer 버튼을 눌러서 매니저의 비번을 받아서" + 15:53 "응 그렇게 하자" (`decision-cd-pos-sync-v4-20261126.md:12-13`) **→ 11-26 23:07 Kyu "결제 완료 화면에서는 하나만. Ask phone 이라는 버튼이 그 전단계에서도 있던거라면 그냥 그걸남기는게 나아."** (`ledger/decision-success-single-phone-button-20261126.md:3`) | Payment successful **Phone entry 칩 삭제** (11-26 23:07) · 오른쪽 위 상태 칸(Ask phone / Ask again)이 대신. 조건 4가지 · 엔드포인트 `POST /admin/pos/orders/:id/phone-entry` (storeport v1.4 §4) 는 그대로 유지. **Order 상세 Link customer 오른쪽 `Phone entry` 버튼은 유지** (이번 결정 범위 밖 — `ledger/decision-success-single-phone-button-20261126.md:13`) | `fork/app/checkout/success/[orderId].tsx` — #276 에서 칩 추가됨(6eb28bd) · 23:07 Kyu 결정으로 **삭제 예정** · 구현 = M3 다음 라운드 | **불일치** — #276 에 칩 존재 · 23:07 Kyu 결정으로 삭제 예정 · M3 다음 라운드 적용 |

### 보존 테스트
- `SUCC-ASK-PHONE-DEL`: `fork/e2e/flows/M0-1118-N-ask-phone-on-display.spec.ts` — **삭제 후 적절한 어설션 필요**(현재 버튼이 "없음" 을 검증하는지 점검 필요).
- `SUCC-RECEIPT`: `storeport/apps/customer-display/e2e/receipt-same-as-pos.spec.ts` (CD 쪽) · POS 쪽 없음.
- `SUCC-HAND-OVER` · `SUCC-NEXT-CUSTOMER`: `fork/e2e/flows/M3-1126-D-pos-fixes.spec.ts` 부분 커버.
- `SUCC-LINK-CUSTOMER`: 없음 — 조건부 숨김 assert 필요(충돌 해소 뒤).
- `POS-SUCC-PHONEENTRY`: 없음 — 11-26 23:07 Kyu 결정으로 Payment successful 칩 **삭제 완료**(fork #280 · M3-1126-S) · `Phone entry 없음` assert = M1-1127-A case1 · M3-1127-A audit.

---

## 적립 꺼짐 (`POS-LOYALTY-OFF`)

- 결정: Kyu 12-12 17:31 "너 말이 맞아. 적립이 꺼진 매장에서는 번호 입력 요청 자체를 안띄우는게 맞아." (`queue/m2/M2-1212-F.md` · `R093`)
- 상태: **승인됨 · 미구현** · 상세 대사표 = [`plans/loyalty-off-no-phone-20261212.md`](../../plans/loyalty-off-no-phone-20261212.md)
- 지금 스위치는 매장별이 아니라 **브랜드 공통**(`loyalty_settings.enabled`).

| 대상 요소 | 꺼짐일 때 |
|---|---|
| `POS-HDR-PHONE` (7화면) | 칸을 숨김. 11-26 "우측상단에 그 버튼을 상시로"는 켜짐일 때만 |
| `POS-RESET-CD` | 그대로 둠 |
| `SUCC-LINK-CUSTOMER` | 숨김 — **결정 대기**(Q2) |
| 적립금 **사용** 화면 | **결정 대기**(Q1) |

---

## 충돌·미결 목록 (POS)

> Kyu 답이 필요한 항목. **본 문서에서 답을 쓰지 말 것**. 발부 시점에 Kyu 질문 후보로.

### ~~충돌 1~~ → Kyu 결정(11-26 22:13) · `SUCC-LINK-CUSTOMER` = **"A. 숨김 유지"**
- 11-26 22:13 Kyu "A. 숨김 유지" — 손님이 번호 입력 중/완료면 LinkCustomerCard **숨김** · 오른쪽 위 6상태 칸(Re-enter)이 대신 역할 · Order 상세의 PIN 필수 Link customer 는 그대로 보존(= 입구 B). 출처 `ledger/decision-kyu-4q-20261126.md:5`. 정본 [../domain/loyalty-points.md § 5](../domain/loyalty-points.md).

### ~~충돌 2~~ → 오케 결정(11-26) · 계약서 v1.3 §5 축약(4상태) vs Kyu 11-24 11:03 승인(6상태+버튼 3종)
- 승인(정본): `decision-pos-ui-approval-20261124.md:6` **6상태 + Re-enter + Ask again**.
- 계약서 v1.3 (`plans/cd-sync-contract-20261125.md:78`): **4상태 chip** (entering/confirming/confirmed/not_confirmed) · 버튼 3종 미반영.
- storeport v1.4 (`docs/contracts/cd-sync-contract-v1.4.md:12-33`): 6상태 + `actions` 복구(승인 원형과 일치).
- **오케 결정(11-26)**: relay `plans/cd-sync-contract-20261125.md` 는 **폐기됨** — 정본 = storeport `docs/contracts/cd-sync-contract-v1.4.md`. 명세서는 **Kyu 승인 6상태**를 정본으로 계속 기록(계약서 축약 꼬리표 그대로). relay 계약서에 폐기 표시 추가됨.

### ~~미결 1~~ → 해결 · 긴 Order 번호 채번 체계
- 11-24 11:03 "긴 Order 번호 채번 체계 — 오케 조사 후 Kyu 결정" (`decision-pos-ui-approval-20261124.md:14`) 은 **같은 날 11:15·11:31 Kyu 결정** (`decision-order-number-20261124.md`) 으로 해결 · 11-25 M1-1125-L 하이픈 추가 · 11-26 22:13 Kyu "지금 반영되어있는거 기준" 재확인(`decision-kyu-4q-20261126.md:6`). **정본 → [../domain/order-number.md § 1](../domain/order-number.md)**. 짧은 칩 `#N` 매장별 1~99 순환은 § 2 참조(진행 중 M0-1126-Q).

---

## 보존 테스트 목록 (POS · 요약)

| 요소 ID | 자동 검사 1줄 | 기존 테스트 파일 |
|---|---|---|
| `POS-HDR-PHONE` | 7화면에서 `cd-phone-status` testID 존재 + 6상태별 라벨/버튼(`cd-phone-status-reenter`·`cd-phone-status-ask-again`) 노출 | 분리됨(기존 2개 · 통합 필요) |
| `POS-HDR-PHONE / ⑥ busy` | `locked=true` 입력 시 "Display · #M entering" + 자물쇠 아이콘 | **없음** |
| `LG-1` | 웹 favicon = 새 로고 asset (해시) | 없음 |
| `LG-2` | 로그인 화면 로고 자산 톱니 포함(image diff) | 없음 |
| `LG-3` | Email/Password input height ≤ 48pt | 없음 |
| `SELL-TAB-LABEL` | 선택된 Sell 탭 글자 contrast ratio ≥ 4.5 | 없음 |
| `SELL-PRODUCT-SHEET-IMG` | 상품 시트 이미지 `object-fit: contain` | 없음 |
| `SELL-NEXT-CUSTOMER` | `customer_flow.state ∈ {entering, first_visit, confirming}` → 경고 시트 (`next-customer-anyway` testID) | `e2e/flows/M3-1125-R-customer-flow.spec.ts` |
| `CART-CHECKOUT-BTN` | Cart 패널 하단 버튼 레이블 = `Checkout` (단어 `Pay` 금지) | 없음 |
| `CART-X-44PT` | Cart X 버튼 터치 영역 ≥ 44×44 | 없음 |
| `CART-ORDER-CHIP` | 칩 `#N` 1개 · 긴 display_id 미노출 | 없음 |
| `CHECKOUT-TENDER-B` | 합계 아래 `[Cash] [Card] [QRIS]` 버튼 3개 노출 (B안) | `e2e/flows/M3-1126-B-checkout-snapshot.spec.ts`(부분) |
| `CHECKOUT-PAY-IN-PARTS` | `Pay in parts` 작은 링크 노출 · preorder 비활성 | 없음 |
| `TENDER-*-TITLE` | 타이틀에 `payment` 포함 · `tender` 금지 | 없음 |
| `SUCC-ASK-PHONE-DEL` | 영수증 아래 `[Ask phone on display]` 버튼 **없음** assert | 부분(`M0-1118-N-ask-phone-on-display.spec.ts` — 점검 필요) |
| `SUCC-RECEIPT` | POS 영수증 = CD 영수증 (필드 1:1) | storeport `receipt-same-as-pos.spec.ts` (CD 쪽) · POS 쪽 없음 |
| `SUCC-LINK-CUSTOMER` | `customer_flow.state ∈ {entering, first_visit, confirming, confirmed}` → 숨김 assert (Kyu "A. 숨김 유지") | 없음 — 다음 라운드 추가 |
| `POS-SUCC-PHONEENTRY` | ~~Payment successful 칩 존재~~ → **삭제 완료 (11-26 23:07 결정 · fork #280 머지)** · `Phone entry 없음` assert. Order 상세 쪽 `POST /admin/pos/orders/:id/phone-entry` 는 유지. | storeport `M0-1126-M` 보존 테스트 (663e260) · fork 쪽 없음 |
| `SUCC-NEXT-CUSTOMER-DEL` | Payment successful 에 "Next customer" 버튼 **없음** assert · `getByTestId('next-customer')` 미존재 | 없음 — M1-1129-G 라운드 신설 |
| `POS-RESET-CD` | 7화면 공통 `testID="reset-customer-display"` 노출 · 44pt · 점유 중 눌림 → `release-cd` 호출 · 점유 없을 때 silent | 없음 — M1-1129-G |
| `POS-PAYMENT-LOCK` | `payment_locked=true` + `cd_occupant.pos_order_num=1` 응답 → Checkout 3 버튼 · Cart Checkout · Split Payment 전부 `disabled` + 캡션 `"손님 화면: #1 번호 입력 중"` assert · `payment_locked=false` 가 되면 해제 | 없음 — M1-1129-G |
| `POS-CART-CHIP-OCCUPANT` | POS 가 #2 화면에 있을 때 상단 칩 = `#1 · <상태>` (occupant.pos_order_num) · 자기 주문 점유 시 평소 번호 | 없음 — M1-1129-G |
| `SUCC-AUTO-RELEASE` | success unmount 시 orderId 당 1회 request-cd-release · deps churn 폭주 방지 (latch) · Case 2 (결제 전 번호 입력 보존) 는 release 호출 **안 함** (paid snapshot 전제) | fork#307 `__tests__/m1-1129-f-cd-reset-latch.test.ts` 를 M1-1129-G 에서 **release-latch** 테스트로 재작업 |
