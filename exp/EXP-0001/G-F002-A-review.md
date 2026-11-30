APPROVE · 지적 0건 · 테스트 56/56(대상) · 1306/1306(전체) · 걸린 시간 약 5분

## diff 검토

**수정 파일**: `app/checkout/tender-cash/[draftOrderId].tsx:140`

변경 내용:
```
- method === 'cash' ? 'payment_cash' : method === 'qris' ? 'checkout_review' : 'payment_card'
+ method === 'cash' ? 'payment_cash' : method === 'qris' ? 'payment_qris' : 'payment_card'
```

- 증상 수정: QRIS 탭 선택 시 CD `payment_qris` emit — 고쳐짐 ✓
- 채점 조건 ①: `method === 'qris' ? 'payment_qris'` 포함 ✓
- 채점 조건 ②: `method === 'qris' ? 'checkout_review'` 없음 ✓
- 기존 호출부(cash/card 경로·언마운트 복귀) 영향 없음 ✓
- 무관한 변경 없음 ✓

## 인터페이스 계약

`lib/tender-cleanup.ts` 함수 계약 확인:

**isTenderFinalComplete**
- `is_complete: false` → false ✓
- `preorder_stage: 'dp_paid'` → false ✓
- `preorder_stage: 'paid_full'` → true ✓
- `is_complete: true` → true ✓
- `undefined` → true ✓

**isNonDraftOrderResponse**
- `is_draft_order: false` → true ✓
- `status: 'completed'` → true ✓
- `status: 'pending'` → true ✓
- `{ is_draft_order: true, status: 'draft' }` → false ✓
- `null` → false ✓

## 테스트

```
__tests__/g-f002-qris-cd-screen.test.ts   56 passed (신규 15 + 기존 41)
__tests__/m3-1125-m-qris-cd-flow.test.ts  Q1 기대값 올바르게 업데이트
전체: 102 파일 · 1306 passed
```
