# POS 결제 흐름 — 승인된 화면 요소 (정본)

범위: 로그인 · Sell 탭 · Cart 시트 · Checkout · Cash/Card/QRIS payment · 나눠결제 · Payment successful.
Order 상세는 [pos-order-detail.md](./pos-order-detail.md), 손님 화면은 [customer-display.md](./customer-display.md) 참조.
정본 리포: `agilo-medusa-pos-fork` (= "fork") · 현재 master = `05c4bac` (2026-11-26 10:28).
머지 완료: **fork #276 (6eb28bd · 2026-11-26)** — 6상태 + 버튼 3종 + Phone entry + 보존 테스트 1호 · **storeport #457·#458 (b22c2ed · 2026-11-26)** — 영수증 실제 결제수단·세액·머리·캐셔·로고 · 20초 무입력 · 지난 주문 재등장 차단 · storeport #456 (ce4f6ad) · fork #274 (8f092f5) · fork #271 (2669fb0).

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
| ② | `waiting` | `state = 'entering'` · `phone` 없음 | 회색 테두리 · 점 3개 | `#N · Waiting` + dots | 없음 | — |
| ③ | `typing` | `state = 'entering'` · `phone.length > 0` | **파랑**(info) · 점 3개 | `#N · <phone>` + dots (실시간) | 없음 | — |
| ④ | `done` | `state = 'confirmed'` · customer_phone 세팅 · `actions ⊇ ['reenter']` | **초록**(success) · 체크 | `#N · <phone>` (또는 마스크) · 선택적 `· +Rp <earned>` 또는 `· IDR <balance>` | **Re-enter** (칩 안) | `start_entry` (customer_phone 보존 · phone_partial만 리셋) |
| ⑤ | `skipped` | `state = 'skipped' \| 'unconfirmed'` · `actions ⊇ ['ask_again']` | 회색 테두리 | `#N · Skipped` | **Ask again** (칩 안) | `start_entry` (skipped → entering) |
| ⑥ | `busy` | `locked = true` (= 같은 레지스터 타 snapshot `phone_entry_open`) | **노랑**(warning) · 자물쇠 | `Display · #M entering` (M = `entering_order_id` 의 pos_order_num) | 없음 (tap 비활성) | — |

### 추가 사실
- **영수증 아래 `[Ask phone on display]` 는 삭제됨**(별도 ID `POS-SUCC-ASK-PHONE-DEL` 참고). ① 과 ⑤ 가 그 역할을 대신.
- `customer_phone` 은 **Re-enter 중 보존**(v1.4 §2.1) · `cancel_entry` 로 돌려놓으면 복원.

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

### 보존 테스트
- Title: 없음 — 제목 단어 `payment` 어설션 필요.
- HDR-PHONE: 공용 참조.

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
| `SUCC-RECEIPT` | 본문 영수증 | 11-24 10:52 피드백 9 "POS 에서 payment successful 화면에서 영수증이 나왔는데, 고객화면에서는 완전히 다른 영수증이 나오고있어> **같은 영수증이 나왔으면해**" (`decision-pos-phone-status-20261124.md:14`) + 11-24 11:03 승인 "POS 영수증 = 손님 화면 영수증" (`decision-pos-ui-approval-20261124.md:12`) | POS 영수증 = CD 영수증 (같은 데이터·배치 · 로고 · 매장 이름 · 주소 · WA · 영수증 번호 · 일시 · Order# · 캐셔 · 품목+옵션 · 세금 · 결제 · Received · QR · Thank you) | `fork/app/checkout/success/[orderId].tsx:294` `<SuccessReceiptAnim .../>` | **일치**(POS 쪽) · CD 쪽은 `CD-RECEIPT-FORMAT` (불일치) 참조 |
| `SUCC-HAND-OVER` | SuccessReceiptAnim 내부 Hand over 버튼 | 11-24 11:03 승인 범위 · `queue/m3/M3-1126-D.md` POS-4 Hand over · **11-29 04:22 "전부 권장"** (`ledger/decision-success-buttons-20261129.md:6`) — Takeaway 는 Hand over **하나만 큰 버튼** | Hand over 버튼(Takeaway 전용) · fulfill 후 Sell · 손님 화면 초기화 | `fork/app/checkout/success/[orderId].tsx` `onHandOver` | **일치** (#303 머지 · Hand over 시 CD 초기화 포함) |
| `SUCC-DONE` | SuccessReceiptAnim 내부 Done 버튼 (Pre-order / Delivery 전용) | **11-29 04:22 "전부 권장"** (`ledger/decision-success-buttons-20261129.md:6`) + `decision-delivery-ui-20261110.md:14` (Pre-order·Delivery = Hand over 없음) — Next customer 자리를 Done 이 대체 → Sell + 손님 화면 초기화 | Done 버튼(Pre-order/Delivery) · `router.replace('/products')` + CD reset | `fork/app/checkout/success/[orderId].tsx` `onDone` | **진행 중** (M1-1129-E 발부) |
| `SUCC-NEXT-CUSTOMER-DEL` | **(삭제된) SuccessReceiptAnim 하단 Next customer 버튼** | **11-29 04:17 Kyu "지금은 필요가 없어진것같고"** → 11-29 04:22 "전부 권장" (`ledger/decision-kyu-basic-flow-20261129-0417.md:7` · `ledger/decision-success-buttons-20261129.md:6`) — Next customer 자리는 Takeaway=Hand over, Pre-order/Delivery=Done 이 대체. 역할은 ① POS 가 Sell 로 돌아가면 자동 CD 초기화 + ② 칩 왼쪽 "손님 화면 초기화" 아이콘 버튼. | 하단 **고정 Next customer 버튼 없어야 함** · Sell 복귀 시 CD 자동 초기화 · 결제 완료 화면에서만 칩 왼쪽 reset 아이콘 노출 | 삭제 예정 · M1-1129-E | **진행 중** (M1-1129-E 발부) |
| `SUCC-RESET-CD` | 상단 `POS-HDR-PHONE` 칩 **왼쪽** '손님 화면 초기화' 아이콘 버튼 (글자 없음 · 44pt) | **11-29 04:22 "전부 권장"** (`ledger/decision-success-buttons-20261129.md:6` · (3)) — "번호 칩 왼쪽에 '손님 화면 초기화' 아이콘 버튼 · 누르면 손님 화면만 첫 화면 · POS 화면·주문 상태 그대로" | 아이콘 전용 Pressable · hitSlop 또는 44×44 · accessibilityLabel="Reset customer display" · 결제 완료 화면에만 노출 · 누르면 `customer-flow action=reset` 호출 (CD → MainScreen) · POS 는 결제 완료 화면 유지 | 추가 예정 · M1-1129-E | **진행 중** (M1-1129-E 발부) |
| `SUCC-AUTO-RESET-CD` | Sell 화면 포커스 시 CD 자동 초기화 훅 (좁힘 조건) | **11-29 04:22 "전부 권장"** (`ledger/decision-success-buttons-20261129.md:9` · (1)) — "POS 가 Sell 화면으로 돌아오면 손님 화면 자동 초기화 — **그 주문 화면(결제 완료 · 주문 상세)에 있는 동안만 Points earned 유지**. 전달 안 된 주문은 Pending 으로 Orders 에 남고 나중에 상세에서 Hand over." + 보존: `ledger/decision-cd-pos-sync-case2-20261126.md` (Case 2 결제 전 번호 입력 보존) · `ledger/decision-cd-parallel-20261123.md §7` (번호 입력 중 손님 화면 점유). | `app/(tabs)/sell.tsx` + `app/(tabs)/products.tsx` 의 `useFocusEffect` 는 **결제 완료 화면 (또는 거기서 열린 주문 상세) 을 나와 Sell 로 돌아올 때 1회만** `customer-flow action=reset` 호출. 구현: `lib/customer-display-reset-latch.ts` — `app/checkout/success/[orderId].tsx` unmount cleanup 에서 1회용 래치를 세우고(단, `onViewOrder` 경유는 `exitingToDetailRef` 로 성공 언마운트에서 래치 안 세우고 `app/orders/[orderId].tsx` 가 `fromSuccess=1` 로 열렸을 때 그 unmount 에서 래치 세움), Sell/products focus 가 `consumeCustomerDisplayResetPending()` 로 소비할 때만 발사. **앱 시작 · 새로고침 · Checkout→뒤로 · 탭 전환 · 칩 폴링 재렌더에서는 reset 이 나가지 않는다** (R0-1129-L BLOCKER-1·2 해소). 주문 상태는 변경 없음 (Pending 유지). | 추가 예정 · M1-1129-E (R0-1129-L CHANGES → M1-1129-F 재구현 · 래치 방식) | **진행 중** (M1-1129-F 재구현) |
| `SUCC-ASK-PHONE-DEL` | **(삭제된) 영수증 아래 Ask phone on display 버튼** | 11-24 10:52 피드백 9 "현재, ask phone on display 라는 버튼은, 신규로 만드는 우측 상단의 고객 번호입력 상태 섹션이 생긴다면 영수증 아래에는 더이상 필요가 없을듯" (`decision-pos-phone-status-20261124.md:14`) + 11-24 11:03 승인 "영수증 아래 Ask phone on display 버튼 **삭제**" (`decision-pos-ui-approval-20261124.md:7`) | **버튼 없어야 함**. 역할은 `POS-HDR-PHONE` ① Ask phone + ⑤ Ask again 이 대신. | `fork/app/checkout/success/[orderId].tsx:84` 코멘트 "영수증 아래의 Ask phone 버튼은 삭제 (역할은 ① · ⑤ 가 대신)" · 삭제 완료 (`7236d88` PR #247) | **일치** (삭제됨) |
| `SUCC-HDR-PHONE` | 헤더 headerRight | → 공용 `POS-HDR-PHONE` | ← | `fork/app/checkout/success/[orderId].tsx:274-287` | **일치** (fork #276 머지 · 6eb28bd) |
| `SUCC-LINK-CUSTOMER` | 영수증 옆 LinkCustomerCard (매니저 PIN 필수) | 11-18 16:58 "추후에 order을 찾아서 link 를 하는 경우는 매니저 4자리 비밀번호를 넣게 하자" (`decision-cd-ask-phone-20261118.md:5`) · **11-26 22:13 Kyu "A. 숨김 유지"** (`decision-kyu-4q-20261126.md:5`) — 손님이 번호 입력 중/완료면 카드 숨김 · 오른쪽 위 6상태 칸(Re-enter)이 대신. PIN 필수 진입점은 Order 상세(=`ORDER-LINK-CUSTOMER`)로 일원화. | Payment successful 화면 LinkCustomerCard = **`customer_flow.state ∈ {entering, first_visit, confirming, confirmed}` 이면 숨김** (= 상태 칸 ④ Done + Re-enter 가 대신) | `fork/components/loyalty/LinkCustomerCard.tsx` — POS-5 (`queue/m3/M3-1126-D.md`) 로 조건부 숨김 구현 | **일치** (Kyu 11-26 22:13 "A. 숨김 유지" 승인 — 옛 "충돌 1" 해결 · 주제별 정본 [../domain/loyalty-points.md § 5](../domain/loyalty-points.md)) |
| `POS-SUCC-PHONEENTRY` | ~~상단 칩~~ 삭제됨 (V4-7 → 11-26 23:07 Kyu) | 11-26 15:40 "Link Customer 오른쪽에 Phone Entry 라는 버튼을 넣는거야. 그러면 아직 새로운 주문이 들어오기전이라면 phone entry 의 버튼이 생기는거고 … 캐시어가 Link Customer 버튼을 눌러서 매니저의 비번을 받아서" + 15:53 "응 그렇게 하자" (`decision-cd-pos-sync-v4-20261126.md:12-13`) **→ 11-26 23:07 Kyu "결제 완료 화면에서는 하나만. Ask phone 이라는 버튼이 그 전단계에서도 있던거라면 그냥 그걸남기는게 나아."** (`ledger/decision-success-single-phone-button-20261126.md:3`) | Payment successful **Phone entry 칩 삭제** (11-26 23:07) · 오른쪽 위 상태 칸(Ask phone / Ask again)이 대신. 조건 4가지 · 엔드포인트 `POST /admin/pos/orders/:id/phone-entry` (storeport v1.4 §4) 는 그대로 유지. **Order 상세 Link customer 오른쪽 `Phone entry` 버튼은 유지** (이번 결정 범위 밖 — `ledger/decision-success-single-phone-button-20261126.md:13`) | `fork/app/checkout/success/[orderId].tsx` — #276 에서 칩 추가됨(6eb28bd) · 23:07 Kyu 결정으로 **삭제 예정** · 구현 = M3 다음 라운드 | **불일치** — #276 에 칩 존재 · 23:07 Kyu 결정으로 삭제 예정 · M3 다음 라운드 적용 |

### 보존 테스트
- `SUCC-ASK-PHONE-DEL`: `fork/e2e/flows/M0-1118-N-ask-phone-on-display.spec.ts` — **삭제 후 적절한 어설션 필요**(현재 버튼이 "없음" 을 검증하는지 점검 필요).
- `SUCC-RECEIPT`: `storeport/apps/customer-display/e2e/receipt-same-as-pos.spec.ts` (CD 쪽) · POS 쪽 없음.
- `SUCC-HAND-OVER` · ~~`SUCC-NEXT-CUSTOMER`~~ (삭제됨 · M1-1129-E): `fork/e2e/flows/M3-1126-D-pos-fixes.spec.ts` 부분 커버.
- `SUCC-DONE` · `SUCC-NEXT-CUSTOMER-DEL` · `SUCC-RESET-CD` · `SUCC-AUTO-RESET-CD`: `fork/e2e/cd-pos/m1-1129-e-success-buttons.spec.ts` (M1-1129-E).
- `SUCC-LINK-CUSTOMER`: 없음 — 조건부 숨김 assert 필요(충돌 해소 뒤).
- `POS-SUCC-PHONEENTRY`: 없음 — 11-26 23:07 Kyu 결정으로 Payment successful 칩 **삭제 완료**(fork #280 · M3-1126-S) · `Phone entry 없음` assert = M1-1127-A case1 · M3-1127-A audit.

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
| `SUCC-DONE` | Pre-order / Delivery 결제 완료 화면: `testID="done"` 노출 · 눌러서 `/products` 이동 + CD reset | `fork/e2e/cd-pos/m1-1129-e-success-buttons.spec.ts` (M1-1129-E) |
| `SUCC-NEXT-CUSTOMER-DEL` | 결제 완료 화면 하단 `testID="next-customer"` 버튼 **없음** assert (SRC: `SuccessReceiptAnim.tsx` 에 `testID="next-customer"` 미존재) | spec-guard-pos-playwright.mjs (M1-1129-E) |
| `SUCC-RESET-CD` | 결제 완료 화면 상단 칩 왼쪽 `testID="reset-customer-display"` 아이콘 버튼 노출 · 누르면 CD → MainScreen · POS 유지 | `fork/e2e/cd-pos/m1-1129-e-success-buttons.spec.ts` (M1-1129-E) |
| `SUCC-AUTO-RESET-CD` | 래치 소비 시에만 reset (앱 시작·새로고침·Checkout→뒤로·탭 전환: 0건 / 결제 완료→Sell: 1건 / View order→상세→Sell: 1건) | 단위: `fork/__tests__/m1-1129-f-cd-reset-latch.test.ts` · 통합(Case 2 보존): `fork/e2e/cd-pos/sequential.spec.ts:196` (3-6(c) 번호 입력 중 CD 새로고침 → 키패드 복원) · `fork/e2e/cd-pos/m1-1129-e-success-buttons.spec.ts` |
| `SUCC-RECEIPT` | POS 영수증 = CD 영수증 (필드 1:1) | storeport `receipt-same-as-pos.spec.ts` (CD 쪽) · POS 쪽 없음 |
| `SUCC-LINK-CUSTOMER` | `customer_flow.state ∈ {entering, first_visit, confirming, confirmed}` → 숨김 assert (Kyu "A. 숨김 유지") | 없음 — 다음 라운드 추가 |
| `POS-SUCC-PHONEENTRY` | ~~Payment successful 칩 존재~~ → **삭제 완료 (11-26 23:07 결정 · fork #280 머지)** · `Phone entry 없음` assert. Order 상세 쪽 `POST /admin/pos/orders/:id/phone-entry` 는 유지. | storeport `M0-1126-M` 보존 테스트 (663e260) · fork 쪽 없음 |
