# M0-1130-I — 운영 POS 주문이 항상 매장 ID를 갖는지 판정

매장 ID 누락 가능: **(가)없음** — 정상 운영. 단, **이론적 엣지 케이스 2종** + **레거시 주문** 에서는 (나)에 해당.

---

## 1. POS 클라이언트 — draft 생성 경로 호출 지점 표

| # | 경로 | 파일:줄 | stock_location_id 넣음 O/X | 값의 출처 |
|---|------|---------|---------------------------|----------|
| 1 | 새 카트 (New order) | `api/hooks/draft-orders.tsx:145-152` | **O** (조건부) | `settings.data?.stock_location?.id` |
| 2 | 복구 경로 (stale draft reset) | `api/hooks/draft-orders.tsx:248-254` | **O** (조건부) | `settings.data?.stock_location?.id` |
| 3 | 결제 완료 직전 update | `api/hooks/draft-orders.tsx:1322-1324` | **O** (조건부) | `settings.data?.stock_location` |

**조건부 = `locationId ? { stock_location_id: locationId } : undefined`** (경로 1·2) 또는 `if (stockLocation?.id) nextMetadata.stock_location_id = stockLocation.id` (경로 3).

**Setup gate (`app/_layout.tsx:64-69`)**:
```typescript
const isSetupComplete =
  settings.isSuccess && !!settings.data &&
  !!settings.data.sales_channel &&
  !!settings.data.region &&
  !!settings.data.stock_location;   // ← stock_location 없으면 sell screen 진입 차단
```
Sell 화면 전체가 `Stack.Protected guard={... && isSetupComplete}` 안. 정상 운영에서는 세 경로 모두 `stock_location` 설정된 상태에서만 호출된다.

**멀티 카트 (`useCreateNewDraft`, OrderChips)**: OrderChips.tsx:32 가 `useCreateNewDraft` 를 호출. 경로 #1 와 동일 로직.

**매장 선택 없는 화면 경로**: 없음. 모든 order-creation 호출은 sell 화면 내부에서만 발생하며 위 gate 가 막는다.

---

## 2. storeport 서버 — 매장 ID 검증·보정 경로

| 라우트 | 파일:줄 | stock_location_id 출처 | null 시 동작 |
|--------|---------|----------------------|-------------|
| checkout-snapshot POST | `checkout-snapshot/route.ts:89-91` | `order.metadata.stock_location_id ?? order.metadata.location_id ?? null` | store-scope 설정 fallback · `pos_order_num = null` |
| tenders POST | `tenders/route.ts:316-318` | 동일 패턴 | store-scope 설정 fallback |
| generateCustomDisplayId | `order_number/lib/reserve.ts:118-128` | metadata → shipping_methods → sales_channel 링크 (3단계) | `custom_display_id = null` (경고 로그) |

**pos_order_num 발급 조건** (`register_session/service.ts:260`):
```typescript
if (input.stock_location_id && input.pgConnection) {
  posOrderNum = await this.allocatePosShortNumber(...)
}
// 없으면 posOrderNum = null → CD 에 #N 없음
```

**register_session fallback 없음**: `checkout-snapshot` 과 `tenders` 는 `register_session_id` 를 받아도 세션의 `stock_location_id` 를 역조회하지 않음. `order.metadata` 가 단일 출처.

---

## 3. 판정

### (가) 정상 운영: 없음

Setup gate가 `stock_location` 없는 태블릿을 완전히 차단하므로, **정상 운영 POS 에서 생성되는 모든 신규 주문은 `order.metadata.stock_location_id` 를 가진다**.

### 이론적 엣지 케이스 (실운영 발생 확률 낮음)

1. **Settings 쿼리 race**: 첫 성공 후 revalidation 도중 `stock_location.retrieve()` 가 네트워크 오류로 실패 → `settings.data.stock_location = undefined` → 그 순간 `useCreateNewDraft` 가 호출되면 metadata 없이 생성될 수 있음 (거의 불가능하지만 이론상 존재).

2. **레거시 주문 (M3-1124-M 이전, ~2026-11-24 이전)**: 당시 POS가 `stock_location_id` 를 보내지 않아 생성된 주문들은 현재도 metadata에 없음 (`order_number/lib/reserve.ts:14-20` 주석에 근거). 이 주문들을 checkout-snapshot이나 tenders 가 처리하면 여전히 `#N` 없음.

### 가장 작은 수정안 (고치지 말 것 — 판정만)

`checkout-snapshot/route.ts` 와 `tenders/route.ts` 에서 `order.metadata.stock_location_id` 가 null 일 때, `register_session_id`(body 또는 `order.metadata.register_session_id`) 로 `regSvc.retrieveRegisterSession(id)` 를 한 번 호출해 그 row의 `stock_location_id` 를 fallback으로 사용하면 된다. `register_session` 모델에는 `stock_location_id` 컬럼이 있으므로 (`models/register-session.ts:17`) 추가 쿼리 없이 직접 읽을 수 있다. 이렇게 하면 POS 가 세션을 열 때 항상 매장 ID를 등록하므로 레거시·race 주문 모두 커버된다.

---

## 근거 파일 목록 (직접 읽은 파일만)

- `agilo-medusa-pos-fork/api/hooks/draft-orders.tsx` 줄 123-266, 1290-1370
- `agilo-medusa-pos-fork/app/_layout.tsx` 줄 64-69
- `agilo-medusa-pos-fork/app/index.tsx` 줄 14-19
- `agilo-medusa-pos-fork/contexts/settings.tsx` 줄 40-82
- `storeport/apps/commerce-core/src/api/admin/pos/orders/[id]/checkout-snapshot/route.ts` 줄 86-170
- `storeport/apps/commerce-core/src/api/admin/pos/orders/[id]/tenders/route.ts` 줄 316-320
- `storeport/apps/commerce-core/src/modules/register_session/service.ts` 줄 108-115, 169-213, 258-266
- `storeport/apps/commerce-core/src/modules/register_session/models/register-session.ts` 줄 9-17
- `storeport/apps/commerce-core/src/modules/pos_settings/service.ts` 줄 43-89
- `storeport/apps/commerce-core/src/modules/order_number/lib/reserve.ts` 줄 1-128
- `agilo-medusa-pos-fork/components/receipt/ReceiptCard.tsx` 줄 250-267
- `agilo-medusa-pos-fork/types/receipt.ts` 줄 146-149
