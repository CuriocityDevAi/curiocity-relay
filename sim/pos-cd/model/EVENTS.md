# 모델 이벤트 (확정본) · 상태 기계 입력

CONTRACT §5 의 임시 목록을 첫 범위(CONTRACT §2 1·2·3) 에 맞게 확정. 처리기 쪽에서 `ctx.emit(이벤트명, data)` 로 낸다. 이름 변경·추가분은 M1·M2 가 반영.

**읽는 법**: `EVENT_NAME` — 어느 HTTP 요청(가짜 서버 라우트) 이나 가상 시계 경과가 이 이벤트를 낳나 · 한 줄 의미.

## 세션·카트

- `SESSION_OPENED` — POST `/admin/pos/registers/:id/open-session` · 영업 시작 또는 새 세션. 초기 상태(`idle`) 로.
- `ITEM_ADDED` — POST `/admin/draft-orders/:id/items` · POS 에서 상품을 담음. `building` 진입.
- `ITEM_REMOVED` — DELETE `/admin/draft-orders/:id/items/:item_id` · 카트에서 제거. (첫 범위 밖 — 모델에 포함하되 외곽에서만 사용)
- `CHECKOUT_OPENED` — GET `/admin/pos/checkout/:id` 또는 POS navigation signal · Checkout 화면으로 전환. 여전히 `building`.

## Tendering 진입

- `TENDER_CASH` — POST `/admin/pos/orders/:id/tenders` with `method='cash'` 로 Cash payment 화면 진입. CONTRACT 기록상 **진입 신호** 는 Cash 탭 선택 (fork 의 signal 전송) 으로 간주.
- `TENDER_CARD` — 동일 라우트 `method='card'` 로 Card payment 화면 진입.
- `TENDER_SPLIT` — 동일 라우트 `method='split'` (또는 Split tab 선택 signal) 로 Split tender 진입.
- `TENDER_QRIS` — fork `app/checkout/tender-cash/[draftOrderId].tsx:155` 의 QRIS 탭 선택 signal → storeport `lifecycle.ts:572` `payment_qris` → `method='qris'` 세팅 · Generate QR 전.
- `QR_GENERATED` — POST `/admin/pos/orders/:id/qris-generate` 완료 · `qr_string`, `payment_reference` 저장 · CD 큰 QR 패널.

## Phone entry

- `PHONE_ASKED` — POST `/admin/pos/orders/:id/phone-entry` `action='start_entry'` · 캐셔가 POS 칩 ① Ask phone 누름 (또는 CD 의 Enter phone 버튼). `customer_flow.state=entering` · `phone_partial=''`.
- `PHONE_TYPED` — POST `/customer-display/phone-entry/typing` body `{partial}` · 손님이 숫자 한 글자 누름 (실시간 전달 목표 0.3s). `phone_partial` 갱신.
- `PHONE_OK` — POST `/customer-display/phone-entry/ok` body `{phone}` · 손님이 OK 누름. 서버가 기존 고객이면 `confirming`, 신규면 `first_visit` 로 라우팅.
- `PHONE_YES` — POST `/customer-display/phone-entry/confirm` · 손님이 '맞아요' 누름. `customer_flow.state=confirmed`.
- `PHONE_SKIP` — POST `/customer-display/phone-entry/skip` · 손님이 Skip 누름. `customer_flow.state=skipped` · `skipped_at=now`.
- `PHONE_CHANGE` — POST `/customer-display/phone-entry/change-number` · 손님이 '번호 수정' 누름. `customer_flow.state=entering` · `phone_partial=이전 번호`.
- `PHONE_REENTER` — POST `/admin/pos/orders/:id/phone-entry` `action='reenter'` · 캐셔가 ④ Re-enter 누름. `confirmed → entering`.
- `PHONE_ASKAGAIN` — POST `/admin/pos/orders/:id/phone-entry` `action='ask_again'` · 캐셔가 ⑤ Ask again 누름. `skipped → entering` (initialDigits 복원).

## 결제 완료·실패

- `CASH_PAID` — POST `/admin/pos/orders/:id/capture` with cash · 현금 결제 완료. `payment_phase=paid`.
- `QRIS_PAID` — POST `/hooks/payment/xendit` (실제) 또는 가짜 서버 `/_sim/qris-pay` · QRIS webhook 결제 완료.
- `QRIS_CANCELLED` — POST `/admin/pos/orders/:id/cancel-qris` · QRIS 취소. `payment_phase=cancelled`.
- `PAYMENT_FAILED` — webhook `failed` 또는 capture 실패 응답 · `payment_phase=failed`.

## 영수증·Hand over·다음 손님

- `RECEIPT_SHOWN` — POST `/customer-display/snapshots/:id/receipt-ack` (or render idle signal) · CD 가 영수증을 화면에 그렸다는 bridge idle 신호. 가상 시계 없이 즉시.
- `HAND_OVER` — POST `/admin/pos/orders/:id/request-cd-release` (fire-and-forget) · 캐셔가 Payment successful 에서 Hand over 누름 · `fulfilled=true` · `cd_release_requested_at=now`.
- `CD_RELEASED` — POST `/admin/pos/registers/:id/release-cd` 또는 서버가 `finalizeReleaseRequestsForRegister` 에서 자동 세팅한 결과 · `cd_released_at=now`.
- `RESET_ICON_CLICKED` — POST `/admin/pos/registers/:id/release-cd` from 칩 왼쪽 RotateCcw 아이콘 · 상태 무관 즉시 초기화.
- `NEXT_CUSTOMER` — POS navigation 으로 Sell 탭 복귀 (명시 요청 없음 · 라우트 재진입 또는 새 `SESSION_OPENED`). 한 거래의 종결 신호.

## 다중 손님 (occupancy)

- `NEXT_CART_PAY_ATTEMPT` — POST `/admin/pos/orders/:id/tenders` 를 **다른 draft order** 로 — 앞 손님 (#1) 이 CD 점유 중일 때 #2 Payment 눌러 봄. 서버가 `payment_locked=true` · `cd_occupant.pos_order_num=1` 로 응답 (fork `tender-cash:107-115` paymentLocked). 상태 전이: `*_in_progress → next_cart_locked`.

## 가상 시계

- `TICK_5S` — `ctx.clock.advance(5000)` 로 5 초 경과 (고정량 5 초). `confirmed_at+5s`, `skipped_at+5s` 임계를 넘겨 `cd_occupancy_state: in_progress → finished`. `deriveCdOccupancy` 서버 폴링에 대응.
- `TICK_20S_IDLE` — 키패드 무입력 20s 경과. `keypadTimeoutSec=0` 이므로 **아무 일도 안 일어난다** 는 것을 모델이 확인 (PAY-OCC-TIMEOUT-DEL-01 self-loop).

## 변경 요약 (vs CONTRACT §5 임시 목록)

| 원래 임시 이름 | 확정 이름 | 비고 |
|---|---|---|
| `PHONE_SUBMITTED` | `PHONE_OK` | OK 버튼 (first_visit/confirm 분기 전) · CONTRACT 의 submit 은 '숫자 다 넣고 OK' 를 가리키므로 UI 레이블 `PHONE_OK` 가 더 정확 |
| `PHONE_SKIPPED` | `PHONE_SKIP` | Skip 버튼 그대로 |
| `PHONE_TIMEOUT` | `TICK_20S_IDLE` | 자동 Skip 삭제 (addendum 규칙 12) · 가상 시계 계열로 명칭 통일 |
| `TENDER_CASH` 하나 | `TENDER_CASH` · `TENDER_CARD` · `TENDER_SPLIT` · `TENDER_QRIS` | 결제수단별 CD 화면 분기 때문 |
| `QRIS_PENDING` | `TENDER_QRIS` · `QR_GENERATED` 2단계 | PRE (Generate 전) vs QR (Generate 후) 두 칸을 분리해서 다룸 |
| `PAID` | `CASH_PAID` · `QRIS_PAID` | 결제수단별 효과 다름 (QRIS pre-confirm 버그 분기 때문에 분리) |
| — (신설) | `TENDER_SPLIT` · `TENDER_QRIS` · `QR_GENERATED` · `PHONE_CHANGE` · `PHONE_YES` · `PHONE_REENTER` · `PHONE_ASKAGAIN` · `QRIS_CANCELLED` · `PAYMENT_FAILED` · `RESET_ICON_CLICKED` · `NEXT_CART_PAY_ATTEMPT` · `TICK_5S` · `TICK_20S_IDLE` · `HAND_OVER` · `CD_RELEASED` · `CHECKOUT_OPENED` · `ITEM_REMOVED` | 설계서 35칸 커버용 신설 |
| `CD_RELEASED` | `CD_RELEASED` 유지 · `RESET_ICON_CLICKED` 는 별도 (occupant/forcing 의미가 달라 모델에서 구분) |

M1·M2 는 이 목록을 그대로 `ctx.emit` 에 사용. 추가·변경 시 이 문서를 먼저 고친다.
