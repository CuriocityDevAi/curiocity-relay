PARTIAL · PR #306 · https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/306

# M3-1129-F — POS 주문 상세 금액 = 영수증 + Orders "Unknown Customer"

## 스샷
- ① 주문 상세 금액: 미검증 (기존 Playwright 스위트에 상세 Summary 렌더링 어설션이 없어 master/branch red·green 쌍 미획득).
- ② Orders 목록 손님 표시: 미검증 (기존 스위트에 phone-entry 뒤 카드 반영 어설션 없음).
- 요약값 자체는 단위 테스트(`__tests__/m3-1117-f-format-order-customer.test.ts` 신규 케이스)로 커버 — vitest 1249 PASS.

## ① 주문 상세 금액 수정 (app/orders/[orderId].tsx)
- `OrderInformation`: `pos_totals.pb1 > 0 || pos_totals.service_charge > 0` 일 때 (hasPosBreakdown)
  - Subtotal 라벨: `Subtotal` (세전) · 소스: `pos_totals.subtotal` → fallback `order.item_subtotal`
  - **"Tax Total" 중복 줄 삭제** (pb1 > 0 분기)
  - PB1 라벨에 비율: `PB1 10%` (`pb1Amount / (preTaxSubtotal + scAmount) * 100`)
- `renderItem`: `itemsUsePreTax` 일 때 `item.subtotal`(세전) 사용 — 영수증 `unit_price * quantity` 와 일치
- 결과: 15,000 + 0 + 1,500 = 16,500 (= `pos_totals.grand_total`)
- 영수증 단일 출처(`lib/receipt-lines`)는 fork#292 미머지 — 머지 뒤 교체 예정 (PR 본문 명시)

## ② Orders 목록 손님 표시 — 원인 파일:줄
세 가설 중 UI/캐시는 수정, 서버 가설은 리포팅만.

### UI 가설 (수정함) — `lib/format-order-customer.ts:20`
- 기존: `if (customer.email === POS_DEFAULT_CUSTOMER_EMAIL) return 'POS (Unknown Customer)'` → phone 이 있어도 early return.
- 수정: 같은 분기에서 `maskedPhone` 있으면 `POS (<masked>)` 로 변환, 없을 때만 Unknown.
- 근거: phone-entry · link-customer 성공 후 서버가 기본 email 을 유지하고 phone 만 채우는 경로가 있으면 번호 연결 주문이 Unknown 으로 떨어짐.

### 캐시 가설 (수정함) — `api/hooks/customer-flow.ts:77`, `api/hooks/pos-orders.ts:189`
- 기존: `useOpenPostSettlementPhoneEntry` · `useLinkOrderCustomer` mutation 이 `['orders']` invalidate 안 함 → 번호 연결 뒤 목록 캐시 유지 → "Unknown" 잔존.
- 수정: 양쪽 mutation `onSettled` 에 `qc.invalidateQueries({ queryKey: ['orders'], exact: false })` 추가.

### 서버 가설 (서버 필요 + 파일:줄) — `api/hooks/orders.ts:28-32`
- `useOrders` 가 `fields: '+customer.*,+total,+currency_code'` 전달 — `+customer.*` 가 list endpoint 에서 phone 을 확실히 투영하는지 서버(Storeport Medusa) 리포에서 재확인 필요.
- 화면 우회 금지 지시에 따라 UI 변경 없음. 가능 원인:
  - `admin.order.list` 가 `+customer.*` 로 phone 을 포함하지 않는 서버 쿼리 투영
  - 또는 phone-entry/link-customer 가 `order.customer_id` 를 즉시 설정하지 않음(fulfillment 이후 커밋)
- 서버 쪽 확인 포인트: `/admin/orders` list handler 의 customer 투영, `/admin/pos/orders/:id/phone-entry` 및 `/admin/pos/orders/:id/customer` 가 바로 `order.customer_id` 를 교체·커밋하는지.

## npm run check:pr 요약
```
 precheck 요약  PASS=4  FAIL=1
  PASS: 머지 여부 (현재 브랜치는 미머지)
  PASS: origin/master 충돌 없음 · 최신 상태
  PASS: lint
  FAIL: typecheck
  PASS: 단위 테스트 (vitest 1249 PASS · 97 files)
```
- typecheck FAIL = **master 기존 오류** (본 PR 소스와 무관). 동일 오류가 origin/master 순수 체크아웃에서도 재현됨:
  - `__tests__/m3-1125-t-link-customer-no-location.test.ts(15,11)` · `app/_layout.tsx(12,8) global.css` · `app/checkout/[draftOrderId].tsx` FlashList · `components/cart/CartPanel.tsx` FlashList · `config/toast.tsx` ToastData · `hooks/use-network-status.ts` any · `e2e/flows/09-cart-instant-display.spec.ts` TestDetails 등.
  - 본 PR 변경 파일 5개(`app/orders/[orderId].tsx`, `lib/format-order-customer.ts`, `api/hooks/customer-flow.ts`, `api/hooks/pos-orders.ts`, `__tests__/m3-1117-f-format-order-customer.test.ts`) 는 타입 오류 없음.
- CLAUDE.md "`npm run check:pr` 초록 필수" 는 master 자체 타입 오류가 전제 조건 위반 상태 — 별도 정리 PR 필요 (범위 밖).

## 변경 파일
- `app/orders/[orderId].tsx` — Summary 재조립 + 품목가 세전 표시
- `lib/format-order-customer.ts` — 기본 email + phone 결합 분기
- `api/hooks/customer-flow.ts` — phone-entry onSettled orders invalidate
- `api/hooks/pos-orders.ts` — link-customer onSettled orders invalidate
- `__tests__/m3-1117-f-format-order-customer.test.ts` — 기본 email + phone 테스트 추가

## 보존 요소 (queue 보증)
- 총액·결제 계산 로직 (deriveGrandTotal · deriveOutstanding) 미터치 — 표시 레이어만 수정
- 환불·Void·Fulfill·Phone entry 버튼 로직 미터치
- 좁은 폭 버튼 줄바꿈 규칙 (flex-wrap · numberOfLines=1) 미터치
- 번호 마스킹 형식 (0813-****-2480) 유지 (maskE164 재사용)

## 미검증 항목 (명세)
- master vs 브랜치 상세·목록 스샷 쌍 — Playwright flow 추가가 필요하며 45m 한도 내 미확보.
- phone-entry 실제 서버 호출 후 목록 반영 e2e — 서버 모킹 필요.

## 상시 조항 ⓒ · 머지 금지 · /loop 금지 · 예약 깨우기 금지 — 준수
