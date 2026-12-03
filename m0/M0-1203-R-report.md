# M0-1203-R 리뷰 결과

**#536 REQUEST_CHANGES · diff 서버만 ✓ · 폴백 0 ✗ · 테스트 ✗**

PR 리뷰 코멘트: https://github.com/CuriocityDevAi/storeport/pull/536

---

## REQ 1 — diff 서버만 ✓

변경 파일 8개 전부 `apps/commerce-core/src/` 서버 코드:
- `api/admin/pos/orders/[id]/tenders/route.ts`
- `api/admin/pos/orders/[id]/void/route.ts`
- `api/hooks/payment/xendit/route.ts`
- `modules/receipt/__tests__/receipt-snapshot.unit.spec.ts`
- `modules/receipt/service.ts`
- `workflows/pos-fulfill/steps/mint-sale-receipt.ts`
- `workflows/pos-refund/steps/mint-receipt.ts`
- `workflows/pos-return/steps/mint-receipt.ts`

`packages/receipt-view-model/` · `apps/customer-display/` 변경 없음.

---

## REQ 3 — 테스트 ✗ (heavy-mac-pos FAIL)

CI `heavy-mac-pos` → `build-commerce-core` FAILURE.

**원인 (TypeScript TS2353)**:
```
tenders/route.ts:1564 — 'pos_order_num' does not exist in type 'PosReceiptSnapshotInput.order'
xendit/route.ts:716   — 동일
```

`receipt-snapshot.ts:PosReceiptSnapshotInput.order` (라인 27-36) 에 `pos_order_num` 필드 미추가.
두 route 는 `pos_order_num` 을 넘기도록 수정됐으나 중간 타입 정의가 누락됨.

**필요 수정**:
1. `receipt-snapshot.ts:PosReceiptSnapshotInput.order` 에 `pos_order_num?: number | null` 추가
2. `buildPosReceiptSnapshot` 함수 본문에서 `input.order.pos_order_num` → `receiptSvc.buildSnapshot` 전달

---

## REQ 2 — 폴백 ✗

`packages/receipt-view-model/src/receipt-view.ts:190-196` (`topOrderNumber`):

```ts
if (snapshot.display_id != null) return `#${snapshot.display_id}`;  // 금지
return `#${store.fallbackOrderNumber}`;                               // 금지
```

- 이 파일은 PR diff 에 없음 (main 미수정)
- Kyu 12-03 08:41 결정 "display_id·fallback 폴백 금지" 위반 상태로 main 에 잔존
- 엣지케이스(레거시 데이터)에서 Medusa display_id 가 Queue #N 으로 오표시 가능
- 이 PR 에서 함께 수정하거나 별도 티켓 처리 필요

---

## CI 요약

| 체크 | 결과 |
|------|------|
| heavy-mac-pos | FAIL (build-commerce-core TS2353) |
| heavy-mac-cd | PASS |
| markers-and-forbidden | PASS |
| unit-commerce-core | PASS |
