# M1-1203-Q report

PR #163 갱신 · 액션 80(+7) · 비액션 104 · 미분류 0 ✓ · 가드 fail 확인 ✓

## 커밋

```
bf3039259  feat(sim-action-map): R-α3 — testid 157개 전수 분류 · 가드 threshold 0 (M1-1203-Q)
```

브랜치: `feat/sim-action-map-data` → push ✓

---

## 분류 근거 표 (111개)

| testid | 화면 | 종류 | 분류 |
|--------|------|------|------|
| register-menu-btn | pos.sell | 버튼 | **액션** 2.8 |
| product-detail-add-to-cart | pos.sell | 버튼 | **액션** 2.9 |
| cart-sheet-close | pos.cart | 버튼 | **액션** 3.7 |
| tender-check-orders | pos.tender.cash | 버튼 | **액션** 5.6 |
| tender-retry-clear | pos.tender.cash | 버튼 | **액션** 5.7 |
| disconnect-corner | cd.welcome | 버튼(숨겨진) | **액션** C1.1 |
| repair-btn | cd.welcome | 버튼 | **액션** C1.2 |
| sell-connected-badge | pos.sell | badge(연결 상태 표시) | 비액션 |
| next-customer-warning | pos.sell | dialog 컨테이너 | 비액션 |
| order-chips | pos.sell | 칩 목록 컨테이너 | 비액션 |
| cart-items | pos.cart | 항목 목록 컨테이너 | 비액션 |
| cart-bottom-bar | pos.cart | 하단 바 컨테이너 | 비액션 |
| cart-sheet | pos.cart | 시트 컨테이너 | 비액션 |
| checkout-title | pos.checkout | 텍스트 표시 | 비액션 |
| checkout-tax-lines | pos.checkout | 데이터 표시 | 비액션 |
| checkout-subtotal | pos.checkout | 금액 표시 | 비액션 |
| checkout-sc-line | pos.checkout | 라인 표시 | 비액션 |
| checkout-pb1-line | pos.checkout | 라인 표시 | 비액션 |
| checkout-grand-total | pos.checkout | 금액 표시 | 비액션 |
| checkout-pay-bar | pos.checkout | 버튼 바 컨테이너 | 비액션 |
| checkout-pay-hint | pos.checkout | 안내 텍스트 | 비액션 |
| cash-tender-panel | pos.tender.cash | 패널 컨테이너 | 비액션 |
| cash-total | pos.tender.cash | 금액 표시 | 비액션 |
| cash-change | pos.tender.cash | 거스름돈 표시 | 비액션 |
| cash-numpad | pos.tender.cash | 숫자 키패드 컨테이너 | 비액션 |
| tender-title | pos.tender.cash | 제목 텍스트 | 비액션 |
| tender-summary | pos.tender.cash | 요약 표시 | 비액션 |
| tender-order-may-exist | pos.tender.cash | 경고 패널 컨테이너 | 비액션 |
| qris-screen | pos.tender.qris | 화면 컨테이너 | 비액션 |
| qris-summary | pos.tender.qris | 요약 표시 | 비액션 |
| qris-scan-here-banner | pos.tender.qris | 배너 | 비액션 |
| qris-scan-here-title | pos.tender.qris | 텍스트 | 비액션 |
| qris-scan-here-reason | pos.tender.qris | 텍스트 | 비액션 |
| qris-qr-container | pos.tender.qris | QR 컨테이너 | 비액션 |
| qris-qr-svg | pos.tender.qris | QR 이미지 | 비액션 |
| qris-expired-block | pos.tender.qris | 만료 블록 | 비액션 |
| qris-expired-label | pos.tender.qris | 텍스트 | 비액션 |
| qris-awaiting-block | pos.tender.qris | 대기 블록 | 비액션 |
| qris-countdown | pos.tender.qris | 카운트다운 표시 | 비액션 |
| qris-check-error | pos.tender.qris | 오류 메시지 | 비액션 |
| checkout-split-hint | pos.tender.split | 안내 텍스트 | 비액션 |
| checkout-success-screen | pos.success | 화면 컨테이너 | 비액션 |
| payment-success | pos.success | 애니메이션 컨테이너 | 비액션 |
| splash-receipt-anim | pos.success | 애니메이션 | 비액션 |
| slip-store-name-block | pos.success | 블록 컨테이너 | 비액션 |
| slip-store-name | pos.success | 텍스트 표시 | 비액션 |
| slip-store-header | pos.success | 헤더 텍스트 | 비액션 |
| slip-title | pos.success | 제목 텍스트 | 비액션 |
| slip-sequence | pos.success | 번호 표시 | 비액션 |
| slip-disclaimer | pos.success | 텍스트 표시 | 비액션 |
| receipt-card | pos.success | 카드 컨테이너 | 비액션 |
| receipt-logo-block | pos.success | 로고 블록 | 비액션 |
| receipt-store-name | pos.success | 텍스트 표시 | 비액션 |
| receipt-watermark | pos.success | 워터마크 | 비액션 |
| meros-logo-wordmark | pos.initial | 로고 (공통) | 비액션 |
| main-screen | cd.welcome | 화면 컨테이너 | 비액션 |
| brand-mark | cd.welcome | 로고 | 비액션 |
| main-store-name | cd.welcome | 텍스트 표시 | 비액션 |
| splash-text | cd.welcome | 텍스트 | 비액션 |
| order-list-screen | cd.order_list | 화면 컨테이너 | 비액션 |
| order-list-total | cd.order_list | 금액 표시 | 비액션 |
| cart-screen | cd.order_list | 장바구니 화면 컨테이너 | 비액션 |
| cart-grand-value | cd.order_list | 금액 표시 | 비액션 |
| earn-preview-amount | cd.order_list | 금액 표시 | 비액션 |
| keypad-screen | cd.keypad | 화면 컨테이너 | 비액션 |
| phone-display | cd.keypad | 번호 표시 | 비액션 |
| keypad-countdown | cd.keypad | 카운트다운 표시 | 비액션 |
| keypad-countdown-number | cd.keypad | 숫자 표시 | 비액션 |
| keypad-countdown-fill | cd.keypad | 프로그레스 바 | 비액션 |
| keypad-countdown-track | cd.keypad | 프로그레스 트랙 | 비액션 |
| keypad-summary | cd.keypad | 요약 패널 | 비액션 |
| keypad-summary-items | cd.keypad | 항목 목록 | 비액션 |
| keypad-summary-order | cd.keypad | 주문 번호 | 비액션 |
| keypad-summary-total | cd.keypad | 합계 | 비액션 |
| phone-flow-screen | cd.keypad | 플로우 화면 컨테이너 | 비액션 |
| first-visit-panel | cd.first_visit | 패널 컨테이너 | 비액션 |
| first-visit-phone | cd.first_visit | 번호 표시 | 비액션 |
| confirm-panel | cd.confirm | 패널 컨테이너 | 비액션 |
| confirm-phone | cd.confirm | 번호 표시 | 비액션 |
| masked-phone | cd.confirm | 마스킹 번호 표시 | 비액션 |
| qris-qr-placeholder | cd.qris_full | QR 대기 플레이스홀더 | 비액션 |
| qris-amount | cd.qris_full | 금액 표시 | 비액션 |
| payment-complete-panel | cd.payment_complete | 패널 컨테이너 | 비액션 |
| payment-complete-check | cd.payment_complete | 체크 아이콘 | 비액션 |
| payment-complete-headline | cd.payment_complete | 헤드라인 텍스트 | 비액션 |
| payment-complete-method | cd.payment_complete | 결제 수단 텍스트 | 비액션 |
| waiting-panel | cd.payment_complete | 대기 패널 | 비액션 |
| paid-badge | cd.payment_complete | 완료 배지 | 비액션 |
| method-badge | cd.payment_complete | 결제 수단 배지 | 비액션 |
| earned-panel | cd.earned | 패널 컨테이너 | 비액션 |
| earned-amount | cd.earned | 금액 표시 | 비액션 |
| earn-amount | cd.earned | 금액 표시(대형) | 비액션 |
| skipped-panel | cd.skipped | 패널 컨테이너 | 비액션 |
| failed-panel | cd.failed | 패널 컨테이너 | 비액션 |
| receipt-screen | cd.receipt_full | 화면 컨테이너 | 비액션 |
| receipt-items | cd.receipt_full | 상품 목록 | 비액션 |
| receipt-tenders | cd.receipt_full | 결제 수단 목록 | 비액션 |
| receipt-total | cd.receipt_full | 합계 표시 | 비액션 |
| receipt-bottom-order-no | cd.receipt_full | 주문 번호 | 비액션 |
| receipt-paper | cd.receipt_full | 용지 뷰 컨테이너 | 비액션 |
| receipt-store-address | cd.receipt_full | 주소 텍스트 | 비액션 |
| receipt-subtotal | cd.receipt_full | 소계 표시 | 비액션 |
| receipt-tax | cd.receipt_full | 세금 표시 | 비액션 |
| mini-receipt-store-name | cd.receipt_mini | 미니 영수증 매장 이름 | 비액션 |
| mini-receipt-total | cd.receipt_mini | 미니 영수증 합계 | 비액션 |
| left-screen-name | cd.receipt_mini | 왼쪽 패널 화면 이름 | 비액션 |
| left-qris | cd.receipt_mini | 왼쪽 패널 QRIS QR | 비액션 |
| left-remaining | cd.receipt_mini | 왼쪽 패널 남은 금액 | 비액션 |
| left-remaining-amount | cd.receipt_mini | 왼쪽 패널 금액 숫자 | 비액션 |
| left-receipt-mini | cd.receipt_mini | 왼쪽 패널 미니 영수증 | 비액션 |
| left-empty | cd.receipt_mini | 왼쪽 패널 빈 화면 | 비액션 |

---

## 화면·액션 번호 전체 표 (Kyu 이름 확인용)

| 번호 | id | label |
|------|----|-------|
| 1 | pos.initial | INITIAL SCREEN |
| 1.1 | pos.initial.sell | Choose Sell |
| 1.2 | pos.initial.orders | Choose Orders |
| 1.3 | pos.initial.settings | Settings |
| 2 | pos.sell | SELL |
| 2.1 | pos.sell.add_product | Add product |
| 2.2 | pos.sell.scan_qr | Scan QR |
| 2.3 | pos.sell.pickup_filter | Pickup filter |
| 2.4 | pos.sell.next_customer | Next customer |
| 2.5 | pos.sell.keep_waiting | Keep waiting |
| 2.6 | pos.sell.next_customer_anyway | Next customer anyway |
| 2.7 | pos.sell.close_product_list | Close product list |
| 2.8 | pos.sell.register_menu | Register menu ★NEW |
| 2.9 | pos.sell.add_to_cart_from_detail | Add to cart (product detail) ★NEW |
| 3 | pos.cart | CART |
| 3.1 | pos.cart.new_order | New order |
| 3.2 | pos.cart.add_customer | Add customer (Ask phone) |
| 3.3 | pos.cart.adjust | Adjust product order |
| 3.3.1 | pos.cart.adjust.count | Adjust product count |
| 3.3.2 | pos.cart.adjust.add_more | Add additional product |
| 3.4 | pos.cart.promotion | Add promotion |
| 3.5 | pos.cart.checkout | Checkout |
| 3.6 | pos.cart.clear | Clear |
| 3.7 | pos.cart.close_sheet | Close cart sheet ★NEW |
| 4 | pos.checkout | CHECKOUT |
| 4.1 | pos.checkout.cash | Cash |
| 4.2 | pos.checkout.card | Card |
| 4.3 | pos.checkout.qris | QRIS |
| 4.4 | pos.checkout.split | Split tender |
| 4.5 | pos.checkout.tappable | Tappable |
| 5 | pos.tender.cash | CASH PAYMENT |
| 5.1 | pos.tender.cash.exact | Exact amount |
| 5.2 | pos.tender.cash.round | Round up |
| 5.3 | pos.tender.cash.100k | 100,000 |
| 5.4 | pos.tender.cash.other | Other amount |
| 5.5 | pos.tender.cash.process | Process payment |
| 5.6 | pos.tender.cash.check_orders | Check pending orders ★NEW |
| 5.7 | pos.tender.cash.retry_clear | Retry or clear ★NEW |
| 6 | pos.tender.qris | QRIS PAYMENT |
| 6.1 | pos.tender.qris.generate | Generate QR |
| 6.2 | pos.tender.qris.show_here | Scan here (show on POS) |
| 6.3 | pos.tender.qris.check | Check payment |
| 6.4 | pos.tender.qris.simulate | Simulate payment |
| 6.5 | pos.tender.qris.cancel_qr | Cancel QR |
| 6.6 | pos.tender.qris.cancel | Cancel QRIS |
| 6.7 | pos.tender.qris.new_qr | New QR |
| 7 | pos.tender.split | SPLIT TENDER |
| 7.1 | pos.tender.split.remaining_input | Enter remaining amount |
| 7.2 | pos.tender.split.method_tabs | Choose payment method |
| 7.3 | pos.tender.split.process | Process split payment |
| 8 | pos.success | PAYMENT SUCCESSFUL |
| 8.1 | pos.success.hand_over | Hand over |
| 8.2 | pos.success.view_receipt | View receipt |
| 8.3 | pos.success.reset_cd | Reset customer display |
| 9 | pos.orders | ORDERS |
| 9.1 | pos.orders.search | Search orders |
| 9.2 | pos.orders.filter_status | Filter by status |
| 9.3 | pos.orders.filter_date | Filter by date |
| 9.4 | pos.orders.select_order | Select order |
| 10 | pos.order_detail | ORDER DETAIL |
| 10.1 | pos.order_detail.refund | Refund |
| 10.2 | pos.order_detail.reprint_receipt | Reprint receipt |
| 10.3 | pos.order_detail.cancel | Cancel order |
| 11 | pos.settings | SETTINGS |
| 11.1 | pos.settings.region | Region |
| 11.2 | pos.settings.sales_channel | Sales channel |
| 11.3 | pos.settings.stock_location | Stock location |
| 11.4 | pos.settings.printer | Printer |
| C1 | cd.welcome | WELCOME |
| C1.1 | cd.welcome.disconnect | Disconnect (hidden corner) ★NEW |
| C1.2 | cd.welcome.repair | Re-pair ★NEW |
| C2 | cd.order_list | ORDER LIST |
| C2.1 | cd.order_list.enter_phone | Enter phone number |
| C3 | cd.keypad | ENTER PHONE |
| C3.1 | cd.keypad.digit_0 | 0 |
| C3.2 | cd.keypad.digit_1 | 1 |
| C3.3 | cd.keypad.digit_2 | 2 |
| C3.4 | cd.keypad.digit_3 | 3 |
| C3.5 | cd.keypad.digit_4 | 4 |
| C3.6 | cd.keypad.digit_5 | 5 |
| C3.7 | cd.keypad.digit_6 | 6 |
| C3.8 | cd.keypad.digit_7 | 7 |
| C3.9 | cd.keypad.digit_8 | 8 |
| C3.10 | cd.keypad.digit_9 | 9 |
| C3.11 | cd.keypad.del | Delete |
| C3.12 | cd.keypad.ok | OK |
| C3.13 | cd.keypad.skip | Skip |
| C4 | cd.first_visit | FIRST VISIT CONFIRM |
| C4.1 | cd.first_visit.continue | Continue |
| C4.2 | cd.first_visit.change_number | Change number |
| C5 | cd.confirm | CONFIRM PHONE |
| C5.1 | cd.confirm.yes | Yes, that's me |
| C5.2 | cd.confirm.change | Change number |
| C6 | cd.qris_full | QRIS QR (full screen) |
| C6.1 | cd.qris_full.enter_phone | Enter phone number |
| C7 | cd.payment_complete | PAYMENT COMPLETE |
| C8 | cd.earned | POINTS EARNED |
| C9 | cd.skipped | SKIPPED |
| C9.1 | cd.skipped.enter_phone | Enter phone number |
| C10 | cd.failed | PAYMENT FAILED |
| C11 | cd.thankyou | THANK YOU |
| C12 | cd.receipt_full | RECEIPT (full) |
| C12.1 | cd.receipt_full.get_points | Get points |
| C13 | cd.receipt_mini | RECEIPT (mini) |

---

## 실행 로그

```
# build (미분류 0 · diff 0)
화면: 24 · 액션: 80 · unmapped: 0 · 재실행 diff: 0
→ .../build/action-map.json

# 가드 fail 확인 (guard-test-fake-btn 주입)
ERROR: 미분류 testid 1개 — yaml 에 액션 또는 non_action_testids 로 선언하세요.
  UNMAPPED "guard-test-fake-btn"
exit_code=1

# 복원 후 build
화면: 24 · 액션: 80 · unmapped: 0 · 재실행 diff: 0

# test suite
# tests 14 · pass 14 · fail 0
```

## 변경 파일

| 파일 | 내용 |
|------|------|
| `sim/apps/meros-pos-cd/action-map/pos-cd.yaml` | 액션 7개 추가, non_action_testids 20개 화면에 추가, 주석 액션 수 80 |
| `specs/sim/action-map.schema.json` | screen 에 non_action_testids 필드 추가 |
| `scripts/build-action-map.mjs` | collectDeclaredTestids non_action_testids 포함, 미분류 시 exit 1 |
| `scripts/__tests__/test-action-map-schema.mjs` | THRESHOLD 200 → 0 |
| `sim/apps/meros-pos-cd/build/action-map.json` | 재생성 |
