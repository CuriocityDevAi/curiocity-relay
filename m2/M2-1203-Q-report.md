PR #536 · 재현 빨강→초록 ✓ · 환불 영수증 유지 ✓ · 회귀 없음 ✓

## 원인
`ReceiptModuleService.buildSnapshot` 반환 객체에 `pos_order_num` 필드가 없었음.
`ReceiptSnapshotInput.order` 에도 필드 미정의.

## 수정 범위

| 파일 | 변경 |
|------|------|
| `modules/receipt/service.ts` | `ReceiptSnapshotInput.order.pos_order_num` 추가 · `buildSnapshot` 반환에 포함 |
| `modules/receipt/__tests__/receipt-snapshot.unit.spec.ts` | 재현 테스트 2개 추가 (전달 → 7, 미전달 → null) |
| `workflows/pos-fulfill/steps/mint-sale-receipt.ts` | `md.pos_order_num` 전달 |
| `workflows/pos-refund/steps/mint-receipt.ts` | `order.metadata.pos_order_num` 전달 |
| `workflows/pos-return/steps/mint-receipt.ts` | `order.metadata.pos_order_num` 전달 |
| `api/admin/pos/orders/[id]/tenders/route.ts` | `order.metadata.pos_order_num` 전달 |
| `api/admin/pos/orders/[id]/void/route.ts` | `order.metadata.pos_order_num` 전달 |
| `api/hooks/payment/xendit/route.ts` | `md.pos_order_num` 전달 |

## 테스트 결과
- receipt-snapshot.unit: 11/11 pass (신규 2개 빨강→초록)
- receipt all: 58/58 pass
- TypeScript 에러: 0

## PR
https://github.com/CuriocityDevAi/storeport/pull/536
