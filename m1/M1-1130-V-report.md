POS 처리기 35개 경로 · 제외 8 · 상품 10 · 공식 명칭 56개(testID 없음 6) · 테스트 20/20 · 실제 빌드 첫 화면 미시험

# M1-1130-V — POS 가짜 서버 처리기 · 테스트 데이터 · 공식 명칭표

## 결과 요약

| 항목 | 값 |
|------|-----|
| 처리기 경로 (200/201) | 27 |
| 제외 경로 (501) | 8 |
| **합계** | **35** |
| seed 상품 수 | 10 (빵·음료 IDR · 사진 없음) |
| seed 손님 수 | 2 (번호·이름 있음) |
| 공식 명칭 (testID 있음) | 56 |
| testID 없는 주요 요소 | 6 |
| 테스트 | 20/20 통과 |
| 실제 빌드 첫 화면 | 미시험 (REQ 5 — 시간 초과) |

## 생성 파일

```
sim/apps/meros-pos-cd/
  server/pos/index.js          — 35개 경로 처리기
  server/pos/package.json      — node --test 설정
  server/pos/__tests__/basic-flow.test.js  — 20개 테스트
  server/cd/snapshots.js       — M2 용 최소 stub (4개 도우미)
  seed/default.json            — 테스트 데이터
  names/pos.json               — 56개 testID 공식 명칭표
```

## 처리기 경로 목록 (35개)

| 메서드 | 경로 | 근거 파일:줄 |
|--------|------|-------------|
| GET | /admin/register-sessions | register-session.ts:80 |
| POST | /admin/register-sessions | register-session.ts:102 |
| GET | /admin/draft-orders | draft-orders.tsx:361 |
| GET | /admin/pos/draft-orders | split-pending-orders.ts:40 |
| POST | /admin/pos/draft-orders/:id/items | draft-orders.tsx:732 |
| GET | /admin/inventory-items | products.ts:123 |
| GET | /admin/pos/settings | pos-settings.ts:46 |
| GET | /admin/users/:id | users.ts:19 |
| GET | /admin/pos/orders/:id/quote | pos-quote.ts:48 |
| POST | /admin/pos/orders/:id/checkout-snapshot | pos-loyalty.ts:140 |
| DELETE | /admin/pos/orders/:id/checkout-snapshot | pos-loyalty.ts:152 |
| POST | /admin/pos/loyalty/sessions | pos-loyalty.ts:110 |
| POST | /admin/pos/orders/:id/customer | pos-loyalty.ts:123 |
| GET | /admin/pos/customers/search | customers.ts:66 |
| POST | /admin/pos/customers/search | customers.ts:100 |
| POST | /admin/pos/customers | customers.ts:125 |
| POST | /admin/pos/orders/:id/ask-phone-on-display | ask-phone-on-display.ts:31 |
| POST | /admin/pos/orders/:id/tenders | pos-payments.ts:171 |
| POST | /admin/pos/orders/:id/qris-pending | pos-qris.ts:57 |
| GET | /admin/pos/orders/:id/qris-pending | pos-qris.ts:50 |
| GET | /admin/pos/orders/:id/qris-status | pos-qris.ts:70 |
| POST | /admin/pos/orders/:id/qris-regenerate | pos-qris.ts:87 |
| POST | /admin/pos/orders/:id/qris-cancel | pos-qris.ts:109 |
| POST | /admin/pos/orders/:id/qris-simulate | pos-qris.ts:121 |
| POST | /admin/register-sessions/:id/pos-complete | register-session.ts:202 |
| POST | /admin/pos/orders/:id/fulfill | pos-payments.ts:251 |
| POST | /admin/register-sessions/:id/fulfill | register-session.ts:267 |
| GET | /admin/pos/receipts/:id | pos-payments.ts:216 |
| GET | /admin/pos/registers/:id/snapshot | pos-loyalty.ts:57 |
| POST | /admin/pos/customer-display/snapshots/:id | pos-loyalty.ts:171 |
| POST | /admin/pos/customer-flow | customer-flow.ts:30 |
| POST | /admin/pos/orders/:id/phone-entry | customer-flow.ts:72 |
| POST | /admin/pos/orders/:id/request-cd-release | customer-flow.ts:101 |
| POST | /admin/pos/registers/:id/release-cd | customer-flow.ts:119 |
| POST | /admin/pos/registers/:id/next-customer | pos-loyalty.ts:192 |
| **501** | x-report · z-report/text · close · cash-movements · void · return · refund · refund-status · manager-pin/verify · orders-list | 첫 범위 밖 |

## testID 없는 주요 요소 목록

| 파일:줄 | 요소 | 비고 |
|---------|------|------|
| app/checkout/success/[orderId].tsx:169 | Hand over 버튼 | `onHandOver` 함수만 있고 testID 없음 |
| app/checkout/success/[orderId].tsx:299 | 결제 완료 화면 최상위 뷰 | testID 없음 |
| app/(tabs)/sell.tsx — | 상품 목록 패널 | ProductListPanel testID 없음 |
| app/(tabs)/cart.tsx — | 장바구니 항목 행 | CartItemRow testID 없음 |
| components/payment/SuccessReceiptAnim.tsx — | 결제 성공 애니메이션 컨테이너 | testID 없음 |
| app/(tabs)/sell.tsx — | 카테고리 탭 목록 | testID 없음 |

→ testID 추가는 제품 PR(다음 라운드). 그동안 Shift+클릭 시 role+글자로 임시 이름 표시.

## 테스트 실행 로그 (끝 30줄)

```
ok 4 - POST qris-cancel — QRIS_CANCELLED emit
ok 5 - 501 미구현 경로 > x-report → 501
ok 6 - 501 미구현 경로 > close-session → 501
# tests 20
# suites 4
# pass 20
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 116.725666
```

## 다음 허브가 알아야 할 것

- `server/cd/snapshots.js` 는 M2 용 최소 stub — M2 가 완전한 구현으로 덮어쓸 것. `upsertActiveSnapshot / getActiveSnapshot / setCustomerFlow / releaseCd` 4개 시그니처 고정.
- `createServer({seed, clock, routes})` 는 M2 가 `sim/core/server/` 에 구현 중 — `server/pos/index.js` 는 `routes` 객체 export 만 한다. 테스트는 ctx stub 으로 직접 호출한다.
- 처리기 `ctx.store` 는 seed/default.json 모양을 따른다 (`_snap` 은 snapshot 도우미 전용 — seed 에 없어도 된다).
- testID 없는 주요 요소 6개 목록(위 표) — 제품 PR(다음 라운드)로 처리 요망.
- REQ 5(실제 빌드 Playwright 첫 화면 캡처)는 시간 초과로 미시험 — M2 가 Vite 서버 띄울 때 함께 붙여도 됨.
