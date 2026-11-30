호스트 무관 가로채기 됨 · 로그인 없이 Sell 통과 · 운영 서버 요청 0건 · Checkout 까지 통과 · preload 키 6개

## 다음 허브가 알아야 할 것

1. bridge preload는 `<script data-preload='{"localStorage":{...}}'>` 인라인 JSON — `</head>` 삽입으로 `<script defer>` 앱보다 먼저 실행된다. 필요 키: `meros.secureStorage.v1.{medusaUrl, apiKey, userEmail, sales_channel_id, stock_location_id, region_id}`.
2. draft order 생성 전 guest 고객 자동 생성 흐름 필수 — `GET /admin/customers?email=noreply+pos-guest@agilo.com` → 없으면 `POST /admin/customers` → 받은 `customer_id`로 `POST /admin/draft-orders`. 이 흐름 없으면 add-to-cart 전체가 "Not Found" 오류.
3. 시뮬 draft order 응답은 반드시 `status: "draft"` 사용 — `useCurrentDraftOrder`가 `status !== "draft"` 를 받으면 폐기하고 null 반환(빈 카트).
4. add-to-cart 후 checkout 도달 경로: `cart-bottom-bar` 클릭 → cart sheet → `cart-pay` → `/checkout/:draftOrderId`. `/(tabs)/cart`는 `/(tabs)/sell`로 즉시 리다이렉트하므로 별도 탭 아님.
5. checkout 화면은 `GET /admin/pos/orders/:id/quote` 로딩 중 Pay 버튼 비활성 — 시뮬에서 `{ subtotal, grand_total }` 응답 없으면 버튼이 계속 비활성 상태일 수 있음(실제론 fallback으로 동작).

## 로그 (끝 30줄)

```
=== M1-1130-Y 테스트 결과 ===
① 로그인 없이 Sell: PASS
② api.meros.id 요청: 0건
③ Checkout 까지: PASS
  preload 키: 6개
  localStorage: {"medusaUrl":"https://api.meros.id","apiKey":"sim_fake_jwt_ok_v1","email":"demo@meros.id","sc":"sc_01","sl":"sloc_01","reg":"reg_01"}
  req 목록: [
  'GET /admin/users/me',
  'GET /admin/sales-channels/sc_01',
  'GET /admin/stock-locations/sloc_01',
  'GET /admin/regions/reg_01',
  'GET /admin/register-sessions',
  'GET /admin/pos/registers/sloc_01/snapshot',
  'GET /admin/register-sessions',
  'GET /admin/sales-channels/sc_01',
  'GET /admin/draft-orders',
  'GET /admin/stock-locations/sloc_01',
  'GET /admin/regions/reg_01',
  'GET /admin/register-sessions',
  'GET /admin/pos/registers/rsess_01/snapshot',
  'GET /admin/products',
  'GET /admin/register-sessions',
  'GET /admin/sales-channels/sc_01',
  'GET /admin/draft-orders',
  'GET /admin/stock-locations/sloc_01',
  'GET /admin/regions/reg_01',
  'GET /admin/products/prod_01',
  ...
  'POST /admin/customers',
  'POST /admin/draft-orders',
  'POST /admin/pos/draft-orders/do_sim_01/items',
  'GET /admin/draft-orders/do_sim_01',
  'GET /admin/pos/orders/do_sim_01/quote'
]
  blocked: []
```
