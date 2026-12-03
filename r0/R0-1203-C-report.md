#533 APPROVE · fork#334 APPROVE · 3d2ae433a 문제 0 · 4곳×3종 R- 0 ✓ · 개발 DB 닉네임 덮어쓰기 0 ✓

## storeport #533 — APPROVE

| 경로 | 확인 |
|---|---|
| `packages/receipt-lines/src/resolve-receipt-lines.ts` | `resolveTopOrderNumber` → `pos_order_num` 하나. `receiptNo` TextLine 완전 제거. QR `caption=null`. `Original ${L.order} ${cidForOriginal}` (R- 없음). |
| `packages/receipt-view-model/src/receipt-view.ts` | `topOrderNumber` = `pos_order_num` or null. `bottomOrderNumber` = `order_custom_display_id` or null. `display_id` / `fallbackOrderNumber` 폴백 삭제. |
| `apps/customer-display/src/screens/ReceiptScreen.tsx` | `` `Queue ${view.topOrderNumber}` `` · `` `Order ${view.bottomOrderNumber}` `` — 영어 고정 · 번호 2개만. |
| `apps/commerce-core/.../ReceiptPreview.tsx` | `Queue` + `` `Order ${vm.bottomOrderNumber}` `` — 번호 2개만. |
| baseline 5종 `.txt` | sale: `Queue #42` + `Order PIM26B1042`. refund/void: `Queue #42` + `Original Order PIM26B1042` + `Order PIM26B1042`. R- 없음. |
| `packages/receipt-lines/tests/parity.test.ts` | M2-1203-A 회귀 단언: `R-\d{6}-\d{4}` = 0 · `No. R-` = 0 · Queue #N = 1 · Order {cid} = 1 · `Order #N` 메타 금지. |
| 테스트 | receipt-lines 50 passed · receipt-view-model 15 · customer-display 12 · commerce-core 31 · typecheck clean. |

## fork #334 — APPROVE

| 경로 | 확인 |
|---|---|
| `components/receipt/ReceiptCard.tsx` | `No. R-...` · `Original: No. R-...` · QR 캡션 제거. `Original Order {originalCid}`. `Order {cid}` bottom. |
| `lib/receipt-lines/resolve-receipt-lines.ts` (vendored) | storeport 동기화. `No. R-` TextLine 없음. |
| `lib/printer/receipt-escpos.ts` | `order_display_id: null` 명시. 수동 append 제거. |
| `lib/receipt-custom-id.ts` | `resolveCustomDisplayId` = `custom_display_id ?? order_custom_display_id ?? null` (Medusa fallback 삭제). |
| 테스트 | 103 files · 1319 passed | 6 expected fail | 3 todo. |

## relay 3d2ae433a — 문제 0 (issue #143 기록)

**REQ 3-1 idr-seed.ts SIM 닉네임 · 개발 DB 복사 모드 미실행 ✓**
`sim-boot-storeport.sh` 에서 `DATA_SOURCE_MODE = devdb_copy` 시 seed 완전 생략(lines 425-442).
`idr-seed.ts` 의 `setNickname("SIM")` 는 `fallback_seed`(깨끗한 DB) 전용 — 복사본 매장 닉네임 미변경.

**REQ 3-2 명세 3파일 결정 파일 일치 ✓**
- `specs/domain/order-number.md`: 폴백 규칙 교체 · R- 내부전용 · display_id 폴백 금지 · 이력 추가 — decision-receipt-numbers-20261203.md 일치.
- `specs/screens/customer-display.md`: CD-RECEIPT-FORMAT Queue + Order 2개 · R- 전면 금지 · 환불 Original Order.
- `specs/screens/pos-payment-flow.md`: SUCC-RECEIPT 같은 규칙.

**REQ 3-3 M-order-match 재정의 타당 ✓**
기존 `Order #N` 단일 패턴(가짜 매칭 · fixme:S5) → Queue #N + Order {긴 번호} 각각 POS=CD 1:1 비교. fixme:S5 해제 타당(storeport #533 · fork #334 R- 제거 완료).
