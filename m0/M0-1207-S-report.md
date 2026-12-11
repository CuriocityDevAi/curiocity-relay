M0-1207-S · PR #222 · 화면 표 24개(빠짐 0) ✓ · 한국어 제목 ✓ · 이름 없는 화면 0 ✓ · 실측 캡처 3 ✓ · 테스트 74/74

## 화면 전수 표 (REQ 1)

| app | id | 이름 | 판별 근거 |
|-----|----|------|-----------|
| pos | pos.initial | 초기 화면 | testid: `meros-logo-wordmark` · paths: `/(tabs)/`, `/login`, `/` |
| pos | pos.sell | 판매 | testid: `sell-top-bar`, `product-list`, `product-detail-add-to-cart` · paths: `/(tabs)/sell`, `/sell` |
| pos | pos.cart | 장바구니 | testid: `cart-items`, `cart-pay` · paths: `/cart` |
| pos | pos.checkout | 결제 수단 | testid: `checkout-pay-cash`, `checkout-pay-qris` · paths: `/checkout` |
| pos | pos.tender.cash | 현금 결제 | testid: `cash-process`, `cash-numpad` · paths: `/checkout/tender-cash` |
| pos | pos.tender.card | 카드 결제 | testid: `card-process`, `card-numpad` · paths: `/checkout/tender-card` |
| pos | pos.tender.qris | QRIS 결제 | testid: `qris-screen`, `qris-simulate-btn` · paths: `/checkout/tender-qris` |
| pos | pos.tender.split | 나눠 결제 | testid: `split-tender-screen` · paths: `/checkout/split-tender` |
| pos | pos.success | 결제 완료 | testid: `payment-success`, `hand-over`, `payment-slip-card` · paths: `/checkout/success` |
| pos | pos.orders | 주문 목록 | testid: `order-list` · paths: `/(tabs)/orders` |
| pos | pos.order_detail | 주문 상세 | testid: `order-detail` · paths: `/orders/` |
| pos | pos.settings | 설정 | testid: `settings-screen` · paths: `/(tabs)/settings` |
| cd | cd.welcome | 대기 화면 | testid: `main-screen` |
| cd | cd.order_list | 장바구니 화면 | testid: `order-list-screen`, `cart-screen`, `enter-phone-button` |
| cd | cd.keypad | 번호 입력 | testid: `keypad-screen`, `del-button`, `skip-button` |
| cd | cd.first_visit | 첫 방문 확인 | testid: `first-visit-panel` |
| cd | cd.confirm | 번호 확인 | testid: `confirm-panel` |
| cd | cd.qris_full | QRIS 화면 | testid: `qris-screen`, `qris-enter-phone-button` |
| cd | cd.payment_complete | 결제 완료 | testid: `payment-complete-panel` |
| cd | cd.earned | 적립 완료 | testid: `earned-panel` |
| cd | cd.skipped | Skip 완료 | testid: `skipped-panel` |
| cd | cd.failed | 결제 실패 | testid: `failed-panel` |
| cd | cd.receipt_full | 영수증 | testid: `receipt-screen` |
| cd | cd.receipt_mini | 미니 영수증 | testid: `mini-receipt-store-name` |

**합계: POS 12 · CD 12 = 24개 · 빠짐 0**

## 버그 수정 (REQ 3)

| 버그 | 원인 | 수정 위치 |
|------|------|-----------|
| 판매 화면 클릭 시 "INITIAL SCREEN" | `sell-top-bar` testid가 `pos.initial.sell` 액션에 등록 → `pos.initial` 반환 | pos-cd.yaml: `pos.sell` `non_action_testids`로 이동 |
| `/checkout/tender-cash/…` → 이름 없는 화면 | URL path → screen 매핑 없음 | pos-cd.yaml `paths:` 추가 + renderer.js 접두사 판별 3단계 |
| `/sell` path → 이름 없는 화면 | 동일 | 동일 |

## 단위 테스트 (REQ 4)

파일: `sim/apps/meros-pos-cd/__tests__/screen-name.test.js`

| 스위트 | 테스트 수 | 결과 |
|--------|-----------|------|
| 화면 이름 · 한국어 전수 | 24 | ✓ |
| POS 화면 · testid 판별 | 15 | ✓ |
| POS 화면 · URL path 판별 | 10 | ✓ |
| CD 화면 · testid 판별 | 17 | ✓ |
| 이름 없는 화면 0 (전수) | 28 | ✓ |
| **합계** | **74** | **전부 통과** |

이름 없는 화면: 0

## 실측 캡처 (REQ 5)

파일 위치: `sim/apps/meros-pos-cd/demo-shots/`

| 파일 | 시나리오 |
|------|----------|
| scenario-1-cash.png | 현금 결제 1회 — POS: 판매→장바구니→결제 수단→현금 결제→결제 완료 / CD: 대기 화면→장바구니 화면→결제 완료→적립 완료 |
| scenario-2-qris-cancel-cash.png | QRIS 대기→Cancel→현금 결제 — POS: QRIS 결제 박스 + 현금 결제 박스 / CD: QRIS 화면 박스 |
| scenario-3-phone-entry.png | 번호 입력 포함 — CD: 번호 입력→번호 확인→결제 완료→적립 완료→영수증 |

E2E: `vlite-m0-1207-s.e2e.spec.mjs` 3/3 통과 (포트 8197)

## 변경 파일

| 파일 | 내용 |
|------|------|
| `sim/apps/meros-pos-cd/action-map/pos-cd.yaml` | 이름 한국어화 24개 · `paths[]` 추가 · `sell-top-bar` testid 이동 |
| `sim/apps/meros-pos-cd/build/action-map.json` | 위 YAML에서 재생성 |
| `sim/core/shell/renderer.js` | `_resolveScreenObj` paths[] 접두사 판별 3단계 추가 |
| `sim/apps/meros-pos-cd/__tests__/screen-name.test.js` | 단위 테스트 신규 (74개) |
| `sim/apps/meros-pos-cd/demo-shots/*.png` | 실측 캡처 3장 |
| `sim/core/shell/__tests__/vlite-m0-1207-s.e2e.spec.mjs` | E2E 데모 시나리오 3개 |
| `sim/core/shell/__tests__/vlite-m0-1207-s.playwright.config.mjs` | E2E config |
