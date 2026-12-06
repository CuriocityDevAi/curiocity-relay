# M2-1207-A · 원인: QRIS pending 주문에서 "Continue payment → Split" 진입 시 (a) amount=0 미방어 + (b) 서버 409 type/code 불일치로 "Payment failed" 토스트 · 재현 ✗(코드 검증) · 실제 서버도 발생 ✓(동일 코드) · 카드도 실패 ✓

## 시나리오 재구성

| 단계 | 상태 |
|------|------|
| Checkout → QRIS → Generate QR (webhook 없음) | `metadata.tenders = [{method:'qris', status:'pending', amount:39600}]` |
| `/admin/pos/draft-orders` 조회 | `paid_so_far=0, pending_amount=39600, remaining=39600, firstTender.method='qris'` |
| Orders → `PaymentInProgressCard` → "Continue payment" | `router.push('/checkout/split-tender', { paidSoFar:'0', remainingAmount:'39600', firstTenderMethod:'qris' })` |
| Split-tender 화면 진입 | `isFromOrders=true, paid=0 → paidSoFar <= 0 → return (step 유지 = 'first')` |
| Cash 선택, 금액 미입력 → CashTenderPanel | `total=firstAmount=0, received=0, insufficient=(0<0)=false → Process 활성` |
| "Process payment" 클릭 | `onProcessFirst(0)` → `buildSplitBody(..., amount:0, ...)` → POST |
| 서버 응답 | `400 { type:"invalid_data", message:"amount must be a positive number when provided" }` |
| 클라이언트 `onError` | `body.type === 'qris_pending_cannot_split_next'` → false → `showToast.error('Payment failed', { text2:'amount must be...' })` |

## 근본 원인 (2개)

### Bug 1 — CashTenderPanel Process 버튼이 total=0 에서 비활성화되지 않음 (스크린샷 직접 원인)

**파일**: `components/payment/CashTenderPanel.tsx:74`
```ts
const insufficient = !allowPartial && received < total;
// total=0, received=0 → 0 < 0 = false → insufficient=false → 버튼 활성
```

Split-tender 1st step에서 금액 미입력 시 `firstAmount=0` → `CashTenderPanel total=0` → `insufficient=false` → "Process payment" 버튼 활성.
`onProcessFirst`도 `firstAmount<=0` 가드 없음:

**파일**: `app/checkout/split-tender/[draftOrderId].tsx:319`
```ts
const tender = await createTender.mutateAsync(
  buildSplitBody(draftOrderId, PROVIDER_CASH, firstAmount, ...)  // firstAmount=0 그대로 전송
);
```

서버는 `amount must be a positive number` 400 반환 → "Payment failed" 토스트.

> `firstAmountInvalid = firstAmount <= 0 || firstAmount >= grandTotal` (line ~199) 는 계산되지만 CashTenderPanel `disabled` prop으로 전달되지 않음. QRIS 버튼에만 `disabled={isPending || firstAmountInvalid}` 적용(line ~881).

---

### Bug 2 — 서버 409 `type` vs 클라이언트 `body.type` 불일치 (유효 금액 입력 시에도 "Payment failed")

금액을 입력해도(예: 20,000) QRIS pending guard 가 작동:

**서버**: `apps/commerce-core/src/api/admin/pos/orders/[id]/tenders/route.ts:401-411`
```ts
if (lastActive && lastActive.method === "qris") {
  if (lastStatus !== "captured") {
    res.status(409).json({
      type: "conflict",           // ← "conflict"
      code: "qris_pending_cannot_split_next",  // ← 실제 에러 코드
      message: `previous QRIS tender is still ${lastStatus}...`,
    });
  }
}
```

**클라이언트**: `app/checkout/split-tender/[draftOrderId].tsx:303`
```ts
if (body.type === 'qris_pending_cannot_split_next') {  // "conflict" !== "qris_pending_cannot_split_next" → 불일치!
  showToast.error('1st QRIS payment pending', ...);    // 이 경로 도달 불가
  return;
}
showToast.error('Payment failed', ...);  // 항상 여기로 떨어짐
```

서버는 `type: "conflict"`, `code: "qris_pending_cannot_split_next"` 로 반환하지만  
클라이언트는 `body.type === 'qris_pending_cannot_split_next'` 를 확인하므로 체크가 항상 실패 → "Payment failed" 토스트.

---

## 흐름도 (amount > 0 입력 시)

```
POST /tenders { split:true, amount:20000, provider_id:'pp_cash_default' }
  ↓
activeTenders = [{method:'qris', status:'pending', amount:39600}]
tenderCountBefore = 1  (pending 도 active 로 간주)
  ↓
QRIS pending guard (line 401):
  lastActive.method === 'qris' → true
  lastStatus = 'pending' !== 'captured' → 409
  { type:"conflict", code:"qris_pending_cannot_split_next", ... }
  ↓
onError: body.type === 'qris_pending_cannot_split_next'
  → 'conflict' !== 'qris_pending_cannot_split_next' → false
  → showToast.error('Payment failed', ...)
```

---

## 카드도 동일하게 실패하는가

✓ 동일. QRIS pending guard(line 401)는 provider_id 무관하게 모든 tender 에 적용.  
카드(`pp_edc_manual_default`)로 시도해도 같은 409 → 같은 "Payment failed" 토스트.

---

## 설계심 전용인지 실제 서버도 발생하는가

✓ 실제 서버도 동일. 버그는 코드 로직에 있으며 Xendit webhook 유무와 무관.  
`metadata.tenders[].status` 가 `'pending'` 으로 기록된 이상 guard 는 항상 발동한다.

---

## 스크린샷 "Total IDR 0 · Amount received IDR 0" 해석

`CashTenderPanel`은 `total={firstAmount}` 를 받는다. `firstAmount=0` (미입력) 이므로:
- `received = total = 0` (useEffect 초기화: line 37-41)
- 화면: "Total IDR 0 · Amount received IDR 0 · Change IDR 0"
- 금액 0 → 최소 "Remaining for 2nd payment IDR 39,600" = grandTotal - firstAmount = 39600

즉 스크린샷은 금액 미입력 상태에서 Process 버튼을 클릭했을 때 (Bug 1).

---

## 고칠 곳

| 우선순위 | 파일 | 줄 | 변경 내용 | 소유 |
|----------|------|----|-----------|------|
| P1 | `app/checkout/split-tender/[draftOrderId].tsx` | ~303 | `body.type` → `body.code` 로 변경 | POS fork (hub-m2) |
| P1 | `apps/commerce-core/src/api/admin/pos/orders/[id]/tenders/route.ts` | 405 | `type: "conflict"` → `type: "qris_pending_cannot_split_next"` (또는 P1 클라이언트 fix 로 충분) | storeport server (hub-m2) |
| P2 | `app/checkout/split-tender/[draftOrderId].tsx` | ~314 | `onProcessFirst` 에 `if (firstAmount <= 0) return` 가드 추가 | POS fork (hub-m2) |
| P2 | `components/payment/CashTenderPanel.tsx` | 74 | `const insufficient = !allowPartial && (total <= 0 \|\| received < total)` | POS fork (hub-m2) |
| P3 | `app/(tabs)/orders.tsx` | ~114-131 | "Continue payment" 가 QRIS-pending 주문(paid=0, method=qris)에 대해 split-tender 대신 적절한 화면으로 라우팅 (QRIS 취소 후 재결제 흐름) | POS fork (hub-m2) |

---

## 바른 동작 제안

**단기 (P1+P2)**: 위 코드 패치로 오류 메시지 개선 + 0원 제출 방어.

**중기 (P3)**: QRIS-pending 주문(paid_so_far=0, method=qris) 의 "Continue payment" 는 다음 흐름으로 변경:
1. "이 주문에 QRIS 대기 중인 결제가 있습니다. 취소하고 다른 수단으로 재결제하시겠습니까?" 확인 팝업
2. 확인 → `POST /admin/pos/orders/:id/qris-cancel` 호출 (기존 `discontinueOrderMutationFn` 로직 중 ①단계만)
3. 취소 성공 → `metadata.tenders` 에서 pending QRIS 엔트리 expired 처리 → 일반 checkout 화면으로 이동하여 현금/카드 선택

현재 `Discontinue` 버튼은 QRIS 취소 + 주문 삭제를 하는데, **주문 삭제 없이 QRIS만 취소**하는 경로가 없어 불편하다.  
(`QRIS_CANCEL_ENABLED` 플래그가 false 인 경우 Discontinue 버튼도 미노출 — 더 막힌 상태.)

---

## 검증 상태

- **코드 검증**: ✓ 완료 (storeport route.ts + agilo split-tender.tsx + CashTenderPanel.tsx)
- **실기 재현 (sim)**: ✗ 미실행 — 브라우저 조작이 불가한 환경이므로 코드 추적으로 대체
- **서버 실기**: ✗ 미실행

---

## 참조 파일

- `apps/commerce-core/src/api/admin/pos/orders/[id]/tenders/route.ts:401-411` (QRIS guard)
- `app/checkout/split-tender/[draftOrderId].tsx:303, 314, 199` (클라이언트 에러 핸들러, onProcessFirst, firstAmountInvalid)
- `components/payment/CashTenderPanel.tsx:74` (insufficient 계산)
- `app/(tabs)/orders.tsx:67, 114-131` (isQrisPending, Continue payment 라우팅)
- `apps/commerce-core/src/api/admin/pos/draft-orders/route.ts:114-126` (paid_so_far/remaining 계산)
