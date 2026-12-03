진단 · Queue# 원인: `buildSnapshot`이 `pos_order_num` 미포함(서버 버그·설계심 무관) · Order 번호 원인: M2-1203-A 미배포로 CD가 세션칩(#1) POS가 Medusa display_id(#251) 혼용 · 설계심만의 문제 N

## Queue #N 없음

**코드 근거**:
- `ReceiptCard.tsx:249` — `{snap.pos_order_num != null ? <Queue block> : null}`
- `receipt-escpos.ts:193` — `if (snap.pos_order_num != null)`
- `snap` = `GET /admin/pos/receipts/:id` 의 `receipt.snapshot`
- `receipt/service.ts:105` — `ReceiptSnapshotInput`에 `pos_order_num` 없음
- `buildSnapshot` 출력에 `pos_order_num` 미포함 → 조건 항상 false

**조건(픽업/번호입력/매장설정)**: 없음. `pos_order_num`만 있으면 항상 표시. 설정 조건 없음.

**설계심 DB 문제 여부**: 아니오. DB 데이터 무관 · 서버 코드가 draft order metadata의 `pos_order_num`을 receipt snapshot에 복사하지 않는 코드 버그.

**실제 iPad라면 찍히는지**: 아니오. 동일 버그로 실제 iPad에서도 Queue #N 미출력.

## Order #1 vs #251 불일치

**POS "Order #251" 출처**:
- `success/[orderId].tsx:194` — `receiptQuery.data?.snapshot.order_display_id`
- `buildSnapshot` 출력 `order_display_id` = Medusa 주문 `display_id` = 251

**CD "Order #1" 출처**:
- 설계심 storeport@4bab308 = M2-1203-A 이전 코드
- OLD `receipt-view-model/src/receipt-view.ts` — `topOrderNumber = #${snapshot.pos_order_num}` (#1 · 세션 첫 번째 칩)
- CD `ReceiptScreen`: `{labels.order} ${view.topOrderNumber}` = "Order #1"

**R031과 같은 원인**: 예. M2-1203-A 배포 후 → CD "Queue #1" + "Order PIM-26C1003", 불일치 해소.

## 그 밖에 다른 점

- **"No. R-..." 여전히 표시**: agilo 2a1d532(M2-1203-A fork fix) 미배포 · `ReceiptCard.tsx:270` `No. {receipt.receipt_no}` 줄이 아직 살아있음.
- **Points Rp 180 / balance Rp 11.520**: 설계심 loyalty DB 데이터 기반 · 코드 버그 없음.

## 결론 표

| 항목 | 원인 | 원인 유형 | 고칠 파일 | 제안 허브 | 크기(분) |
|------|------|---------|---------|---------|--------|
| Queue #N 없음 | `ReceiptSnapshotInput`에 `pos_order_num` 없음 → buildSnapshot 미포함 | 앱(서버) 버그 | `receipt/service.ts` · `receipt-snapshot.ts` · `tenders/route.ts` | M2-1203-R(신규) | 30~45 |
| Order #1 vs #251 | M2-1203-A 미배포 · OLD receipt-view-model | 배포 미완 | `packages/receipt-view-model/src/receipt-view.ts` + ReceiptCard | M2-1203-A 설계심 배포 | 10 |
| "No. R-..." | M2-1203-A agilo fix(2a1d532) 미배포 | 배포 미완 | `agilo/components/receipt/ReceiptCard.tsx` | 위 동일 | — |

## 설계심만의 문제 Y/N

**N.** 세 현상 모두 설계심에 한정되지 않는다. Queue #N은 서버 버그로 실제 iPad도 미출력. 번호 불일치는 M2-1203-A 미배포로 iPad도 동일.

---
relay commit: 3fe82f451 (ledger/diag-m2-1203-p.md)
