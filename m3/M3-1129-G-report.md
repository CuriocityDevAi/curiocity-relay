# M3-1129-G 리포트 — PASS

- fork#306 head: `1a771c00cfd0941692be3be73dd31fc641794728` (test(e2e): M3-1129-G — M3-1129-F 화면 증명 스샷)
- PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/306
- 리베이스 완료 (origin/master `faa4911` 포함) · precheck 5/5 PASS · 결함 수정 없음(기존 M3-1129-F 로직만으로 branch 초록).

## ① 주문 상세 금액 (Iced Tea × 1 · 세전 15,000 · PB1 10% 1,500 · 총 16,500)

| 상태 | 스샷 | 관측값 |
|---|---|---|
| master 빨강 | `e2e/screenshots/m3-1129-g/master/order-detail-pos-totals.png` | 품목가 Rp 16,500 · Subtotal Rp 16,500 · **Tax Total Rp 1,500** · PB1 Rp 1,500 · Total Rp 16,500 |
| 브랜치 초록 | `e2e/screenshots/m3-1129-g/branch/order-detail-pos-totals.png` | 품목가 Rp 15,000 · Subtotal Rp 15,000 · **PB1 10%** Rp 1,500 · Total Rp 16,500 · Tax Total 없음 |

- 어설션: `order-line-amount_it_g_01` = `Rp 15,000` · `order-summary-subtotal` = `Rp 15,000` · `order-summary-pb1-label` = `PB1 10%` · `page.getByText(/^Tax Total/)` count = 0. 1280×800 viewport.
- 스펙: `e2e/flows/m3-1129-g-order-detail-amounts.spec.ts` (브랜치 ✓ · master test-failed 캡처).

### pos_totals 없는 옛 주문 — 회귀 0 확인

| 상태 | 스샷 | 관측값 |
|---|---|---|
| master | `e2e/screenshots/m3-1129-g/master/order-detail-legacy.png` | Coffee Rp 40,000 · Subtotal Rp 40,000 · Tax Total Rp 0 · Total Rp 40,000 · PB1 라벨 없음 |
| 브랜치 | `e2e/screenshots/m3-1129-g/branch/order-detail-legacy.png` | master 와 동일 (옛 포맷 유지) |

## ② Orders 목록 손님 라벨

| 상태 | 스샷 | Order #226 (POS email + phone) | Order #225 (phone 없음) |
|---|---|---|---|
| master 빨강 | `e2e/screenshots/m3-1129-g/master/orders-phone-label.png` | **POS (Unknown Customer)** ← 결함 | POS (Unknown Customer) |
| 브랜치 초록 | `e2e/screenshots/m3-1129-g/branch/orders-phone-label.png` | **POS (0813-****-2480)** | POS (Unknown Customer) |

- 어설션: Order #226 `toContainText('POS (0813-****-2480)')` · Order #225 `toContainText('POS (Unknown Customer)')`.
- 스펙: `e2e/flows/m3-1129-g-orders-phone-label.spec.ts`.

## ③ 서버 가설 (storeport@`2c6b08e5` main · 읽기 전용)

**결론 1줄: 서버 수정 불필요 — 원인은 POS 쪽 React-Query 캐시 무효화 누락이며 M3-1129-F 가 이미 해결.**

- `/admin/orders` 목록 API: POS 가 `fields: '+customer.phone'` 요청 (`pos-m3 api/hooks/orders.ts:28`) → 서버는 `+customer.phone` 를 투영한다.
- 주문에 phone 이 어떻게 연결되는가: phone-entry 자체는 `/admin/pos/orders/:id/phone-entry` (`storeport apps/commerce-core/src/api/admin/pos/orders/[id]/phone-entry/route.ts`) — eligibility 창만 열고 customer 는 아직 안 바꿈. 실제 연결은 customer-flow confirm → `linkCustomerToOrder` (`storeport apps/commerce-core/src/lib/link-customer-order.ts:174`). 이 함수가 `orderModule.updateOrders([{ id, customer_id: upsert.customer_id, metadata }])` 로 **order.customer_id 를 phone-based customer 로 교체** (`link-customer-order.ts:503-509`).
- 새 customer 생성: `customerModule.createCustomers([{ phone: phoneE164, first_name: phoneMasked, metadata: { phone_e164 }}])` (`link-customer-order.ts:102-112`) — **email 필드는 설정하지 않아 null**. 따라서 서버 응답 shape = `customer.{id, email: null, phone: "+628...", first_name: "0813-****-2480"}`.
- Kyu 스샷 재해석:
  - #226 Pending = Unknown → phone-entry 창이 열려도 confirm 전이면 `order.customer_id` 는 여전히 기본 POS guest (email=`noreply+pos-guest@agilo.com`) → Unknown. 또는 confirm 뒤 POS 목록 캐시가 invalidate 안 돼 이전 customer_id 표시.
  - #225 Completed = 번호 노출 → confirm 끝나 `order.customer_id` 가 phone-customer 로 바뀌어 `customer.phone` 반환.
- POS 수정 위치: `api/hooks/customer-flow.ts:77` (useOpenPostSettlementPhoneEntry.onSettled) + `api/hooks/pos-orders.ts:189` (useLinkOrderCustomer.onSettled) 에 `qc.invalidateQueries(['orders'])` 추가 — M3-1129-F 가 이미 반영.

## ④ precheck 요약 (fork#306 branch)

```
 precheck 요약  PASS=5  FAIL=0
  PASS: 머지 여부 (현재 브랜치는 미머지)
  PASS: origin/master 충돌 없음 · 최신 상태
  PASS: lint
  PASS: typecheck (변경 파일 오류 없음 · 기존 16건은 무시)
  PASS: 단위 테스트
```

- 스샷 6장(master/branch × 3) + 스펙 2개 커밋: `1a771c0 test(e2e): M3-1129-G …` → push 완료.
- PR 본문에 결과 코멘트 첨부: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/306#issuecomment-7248216526
- 머지 금지 (상시 조항 ⓒ).

## 노트 — 캡처 과정에서 드러난 1건

- 스플래시 오버레이(`SplashScreenController` · `splash-receipt-anim` testID)가 오르더스 리스트/상세 화면 위에 ~2.3s 떠있다. Playwright 어설션은 DOM 기준으로 통과하지만 `page.screenshot` 결과는 스플래시 PNG로 캡처된다. 두 스펙 모두 `page.getByTestId('splash-receipt-anim').waitFor({ state: 'detached', timeout: 10_000 })` 후 스샷을 찍도록 작성 — 향후 e2e flows 템플릿에 공유 헬퍼화 가치가 있는 패턴.
