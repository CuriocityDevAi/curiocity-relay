# M3-1130-AB 보고서 — 설계심 가짜 서버 빈 곳 채우기

날짜: 2026-11-30

---

## REQ 3 — CD 서버 라우트

**있음.**  
`sim/apps/meros-pos-cd/server/cd/routes.js` 에 7개 엔드포인트 모두 구현.

| 엔드포인트 | 상태 |
|---|---|
| GET /customer-display/snapshots/active | 있음 |
| POST /customer-display/customer-flow | 있음 |
| PATCH /customer-display/snapshots/:id | 있음 |
| POST /customer-display/snapshots/:id/skip-phone | 있음 |
| POST /customer-display/pair | 있음 |
| GET /customer-display/me | 있음 |
| GET /customer-display/display-config | 있음 |

---

## REQ 1 — QRIS 가짜 서버 구현

### 변경 내용 (`sim/apps/meros-pos-cd/server/pos/index.js`)

**1. `POST /admin/pos/orders/:id/tenders` — QRIS 단락(short-circuit)**

기존: QRIS provider를 현금과 동일하게 처리 → `receipt_id` 반환  
수정: `provider_id.startsWith('pp_xendit_qris_')` 감지 시:
- EMV QR string 생성 (`00020101...`)
- `qris_sessions` store에 세션 저장 (`status: 'pending'`)
- `{pending: true, qr_string, expires_at, payment_request_id, test_mode: true}` 반환

실제 `storeport tenders/route.ts` 1080–1114 라인과 동일한 응답 형태.

**2. `GET /admin/orders/:id` 추가 (신규)**

Success 화면 전환 후 POS가 호출하는 엔드포인트. 기존에 없었음(404).  
`draft_orders` + `orders` 목록에서 주문 조회 후 `{ order: { ...order, custom_display_id } }` 반환.

**3. `POST /admin/pos/orders/:id/qris-simulate` — Receipt 형태 완전화**

기존: `{ id, receipt_no, items, total, tenders, store }` (snapshot 없음)  
수정: 타입 `Receipt`의 완전한 형태로 생성:
- `snapshot.order_type: 'takeaway'`
- `snapshot.store`, `snapshot.items`, `snapshot.tenders`, `snapshot.tax`, `snapshot.labels`
- `kind: 'sale'`, `issued_at`, `public_token`, `delivered_via: null`

이 수정으로 Success 화면의 `receiptQuery.data?.snapshot.order_type` 접근 에러 해소.

### QRIS simulate 트리거 방법

`test_mode: true` 가 반환되면 POS UI에 **"Simulate payment (test)"** 버튼이 표시됨.  
버튼 클릭 → `POST /admin/pos/orders/:id/qris-simulate` → `qris_sessions[id].status = 'paid'`  
→ 폴링(`GET qris-status`) 이 `status: 'paid'` 감지 → Success 화면 전환.

---

## REQ 2 — POS 엔드포인트 × 가짜 서버 커버리지 표

### 인증 / 세션

| 엔드포인트 | 가짜 서버 | 비고 |
|---|---|---|
| POST /auth/user/emailpass | 있음 | |
| POST /auth/token | 있음 | |
| GET /admin/users/me | 있음 | |
| GET /admin/users/:id | 있음 | |
| GET /admin/register-sessions | 있음 | |
| POST /admin/register-sessions | 있음 | |
| POST /admin/register-sessions/:id/pos-complete | 있음 | |
| POST /admin/register-sessions/:id/close | 있음 (501) | 미구현 stub |
| GET /admin/register-sessions/:id/x-report | 있음 (501) | 미구현 stub |
| GET /admin/register-sessions/:id/z-report/text | 있음 (501) | 미구현 stub |
| POST /admin/register-sessions/:id/cash-movements | 있음 | |
| POST /admin/register-sessions/:id/fulfill | 있음 | |

### 카탈로그 / 재고

| 엔드포인트 | 가짜 서버 | 비고 |
|---|---|---|
| GET /admin/products | 있음 | |
| GET /admin/products/:id | 있음 | |
| GET /admin/product-variants | 있음 | |
| GET /admin/inventory-items | 있음 | |
| GET /admin/sales-channels/:id | 있음 | |
| GET /admin/stock-locations/:id | 있음 | |
| GET /admin/regions/:id | 있음 | |
| GET /admin/pos/settings | 있음 | |

### 주문 / 카트

| 엔드포인트 | 가짜 서버 | 비고 |
|---|---|---|
| GET /admin/draft-orders | 있음 | |
| GET /admin/draft-orders/:id | 있음 | |
| POST /admin/draft-orders | 있음 | |
| PATCH /admin/draft-orders/:id | 있음 | |
| DELETE /admin/draft-orders/:id | 있음 | |
| GET /admin/orders/:id | 있음 | 이번 세션 추가 |
| POST /admin/pos/draft-orders/:id/items | 있음 | |
| POST /admin/draft-orders/:id/edit | 있음 | |
| POST /admin/draft-orders/:id/edit/items | 있음 | |
| POST /admin/draft-orders/:id/edit/items/item/:itemId | 있음 | |
| POST /admin/draft-orders/:id/edit/confirm | 있음 | |
| DELETE /admin/draft-orders/:id/edit | 있음 | |
| POST /admin/draft-orders/:id/convert-to-order | 있음 | |
| GET /admin/pos/orders/:id/quote | 있음 | |
| POST /admin/pos/orders/:id/checkout-snapshot | 있음 | |
| DELETE /admin/pos/orders/:id/checkout-snapshot | 있음 | |
| POST /admin/pos/orders-list | 있음 | |

### 고객

| 엔드포인트 | 가짜 서버 | 비고 |
|---|---|---|
| GET /admin/customers | 있음 | |
| POST /admin/customers | 있음 | |
| GET /admin/pos/customers/search | 있음 | |
| POST /admin/pos/customers/search | 있음 | |
| POST /admin/pos/customers | 있음 | |
| POST /admin/pos/orders/:id/customer | 있음 | |
| POST /admin/pos/orders/:id/ask-phone-on-display | 있음 | |
| POST /admin/pos/orders/:id/phone-entry | 있음 | |

### 결제 — 현금 / 카드

| 엔드포인트 | 가짜 서버 | 비고 |
|---|---|---|
| POST /admin/pos/orders/:id/tenders (cash/card) | 있음 | receipt_id 반환 |
| GET /admin/pos/receipts/:id | 있음 | |
| POST /admin/pos/orders/:id/fulfill | 있음 | |

### 결제 — QRIS (이번 세션 수정)

| 엔드포인트 | 가짜 서버 | 비고 |
|---|---|---|
| POST /admin/pos/orders/:id/tenders (qris) | 있음 (수정) | qr_string/expires_at/pending:true |
| GET /admin/pos/orders/:id/qris-status | 있음 | |
| POST /admin/pos/orders/:id/qris-simulate | 있음 (수정) | Receipt snapshot 완전화 |
| POST /admin/pos/orders/:id/qris-regenerate | 있음 | |
| POST /admin/pos/orders/:id/qris-cancel | 있음 | |
| POST /admin/pos/orders/:id/qris-pending (POST) | 있음 | fake-only |
| GET /admin/pos/orders/:id/qris-pending | 있음 | |

### 환불 / 취소

| 엔드포인트 | 가짜 서버 | 비고 |
|---|---|---|
| POST /admin/pos/orders/:id/void | 있음 | |
| POST /admin/pos/orders/:id/return | 있음 | |
| POST /admin/pos/orders/:id/refund | 있음 | |
| GET /admin/pos/orders/:id/refund-status | 있음 | |
| POST /admin/pos/manager-pin/verify | 있음 | |

### 손님 화면 (POS 쪽 — CD 쪽은 REQ 3 참조)

| 엔드포인트 | 가짜 서버 | 비고 |
|---|---|---|
| POST /admin/pos/customer-display/snapshots/:id | 있음 | |
| POST /admin/pos/customer-flow | 있음 | |
| POST /admin/pos/orders/:id/request-cd-release | 있음 | |
| POST /admin/pos/registers/:id/release-cd | 있음 | |
| POST /admin/pos/registers/:id/next-customer | 있음 | |
| GET /admin/pos/registers/:id/snapshot | 있음 | |
| POST /admin/pos/loyalty/sessions | 있음 | |

### 미구현 (M2 보고서 12개 중 잔존)

| 엔드포인트 | 이유 |
|---|---|
| POST /admin/register-sessions/:id/close (501) | 세션 종료 UI 미구현 |
| GET /admin/register-sessions/:id/x-report (501) | 보고서 UI 미구현 |
| GET /admin/register-sessions/:id/z-report/text (501) | 보고서 UI 미구현 |
| Group E 점유율 7개 (OCC-*) | POS UI 자체 미구현 — M2 판정 그대로 |

---

## REQ 4 — 단위 테스트 + Playwright E2E

### 단위 테스트 (`server/pos/__tests__/basic-flow.test.js`)

**24/24 통과** (기존 20 + 신규 4)

추가된 테스트 (`describe: tenders QRIS (pp_xendit_qris_default)`):
1. `POST tenders(qris)` → `qr_string`, `expires_at`, `pending: true`, `test_mode: true` 반환
2. `POST tenders(qris)` → `GET qris-status` 폴링 (`status: pending` 초기값)
3. `POST tenders(qris)` → `POST qris-simulate` → `GET qris-status` → `status: paid`
4. `POST tenders(cash)` → 여전히 `receipt_id` 반환 (회귀 없음)

### Playwright E2E (`build/e2e-qris-sale.mjs`)

**8/8 통과** (포트 8095, 헤드리스 Chromium)

| 단계 | 결과 |
|---|---|
| [1] POS 로드 · 상품 목록 | 통과 |
| [2] 상품 담기 | 통과 |
| [3] Cart Pay 클릭 | 통과 |
| [4] QRIS 탭 선택 | 통과 |
| [5] Generate QR 버튼 클릭 | 통과 |
| [6] QR 코드 화면 표시 (qris-qr-svg) | 통과 |
| [7] Simulate payment 버튼 클릭 | 통과 |
| [8] Payment Success 화면 (payment-success testID) | 통과 |

스크린샷: `~/.hub-runner/reports/m3/M3-1130-AB/shots/`

---

## 커밋

`ed4bc7872` — `sim(M3-1130-AB): QRIS fake server + 단위 테스트 + Playwright E2E 8/8`

변경 파일:
- `sim/apps/meros-pos-cd/server/pos/index.js` (+311 −11)
- `sim/apps/meros-pos-cd/server/pos/__tests__/basic-flow.test.js` (+수정)
- `sim/apps/meros-pos-cd/build/e2e-qris-sale.mjs` (신규)
