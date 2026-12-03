# M2-1203-T 리포트

**첫 줄**: PR #536 갱신 · 폴백 제거 ✓ · 서버 수정 유지 ✓ · 테스트 ✓ · 원인(옛 base — M2-1203-A 이전 베이스로 작성된 브랜치를 origin/main rebase로 수정)

---

## 원인 분석

PR #536 (`fix/receipt-snapshot-pos-order-num`) 는 M2-1203-A (`fe5f828b`) 가 main 에 머지되기 전에 작성됨.  
브랜치 베이스 커밋 `2c6b08e5` 에는 아직 옛 `receipt-view.ts` (display_id·fallbackOrderNumber 폴백 있음) 가 있었음.  
따라서 PR diff 에서는 `receipt-view.ts`·`ReceiptScreen.tsx` 변경이 보이지 않았지만, 브랜치 자체 파일 내용은 M2-1203-A 이전 상태였음.

## 수행 작업

1. `fix/receipt-snapshot-pos-order-num` 브랜치를 `origin/main` (4bab3082) 위로 rebase.
2. 충돌 발생 파일 2개 (`tenders/route.ts`, `xendit/route.ts`) 를 수동 해결:
   - HEAD(main) 구조 유지 (raw order fields + overrides 블록)
   - M2-1203-Q 에서 `pos_order_num` 추가만 취사선택
3. rebase 완료 후 `receipt-view.ts` · `ReceiptScreen.tsx` 는 M2-1203-A 버전으로 자동 반영됨:
   - `topOrderNumber`: `pos_order_num` 하나만 → null 폴백 금지 ✓
   - `bottomOrderNumber`: `order_custom_display_id` 하나만 → `display_id` 폴백 없음 ✓
   - `ReceiptScreen`: `Queue ${topOrderNumber}` · `Order ${bottomOrderNumber}` · `order` label 제거 ✓

## 최종 diff (origin/main..HEAD)

8개 서버 파일만 변경 (56 insertions):
- `tenders/route.ts`, `void/route.ts`, `xendit/route.ts`
- `receipt/service.ts` (ReceiptSnapshotInput.order.pos_order_num 추가)
- `receipt-snapshot.unit.spec.ts`
- `mint-sale-receipt.ts`, `pos-refund/mint-receipt.ts`, `pos-return/mint-receipt.ts`

## 테스트 결과

| 패키지 | 결과 |
|--------|------|
| receipt-view-model | 15/15 ✓ (pos_order_num 없음→null 테스트 포함) |
| customer-display | 387/387 ✓ |
| commerce-core | 981 passed, 1 skipped ✓ (83 suites) |
| receipt-lines | 50/50 ✓ |

TypeScript: 에러 1개 (`apps/wing/button.tsx TS2786`) — main 에 이미 존재하는 pre-existing 에러, 이번 변경과 무관.

## push

`c9b81c95` → `origin/fix/receipt-snapshot-pos-order-num` force-with-lease push 완료
