EXP-0001 A G-S3 · 브랜치 exp/EXP-0001/A/G-S3 · 커밋 6a437919 · 바꾼 파일 1개 · 직접 쓴 테스트 2건 초록 · 기존 테스트 52/53 · 걸린 시간 25분

## 작업 요약

**과제**: G-S3 — 주문 화면 없이 바로 결제로 들어오면 영수증에 번호(#N)가 없음

**수정 파일**: `apps/commerce-core/src/api/admin/pos/orders/[id]/tenders/route.ts`

**원인**: tenders 직행 시 `upsertSnapshotForRegister` 에 `stock_location_id` · `pgConnection` 미전달 → `allocatePosShortNumber` 미호출 → `order_snapshots.pos_order_num = null`

**수정 내용**:
- pgConnection 해석 블록 추가 (checkout-snapshot 패턴 동일)
- QRIS · cash/card 양쪽 `upsertSnapshotForRegister` 호출에 `stock_location_id, pgConnection` 전달

**테스트 파일**: `apps/commerce-core/integration-tests/pos/g-s3-tenders-pos-order-num.spec.ts`
- ① checkout 없이 tenders 직행 → `pos_order_num` 1~99 발급 ✓
- ② checkout-snapshot → tenders 순서 → `pos_order_num` 불변 ✓

## 기존 테스트 결과

전체 통합 테스트: **52/53 통과**  
실패 1건: `draft-orders` — MikroORM DB 연결 타임아웃 (`Connection Error: Connection ended unexpectedly`) 환경 오류 · 본 변경과 무관 · 수정 전 커밋에서도 동일

## relay 결과 파일

`exp/EXP-0001/G-S3-A-author.md` → relay main push 완료 (commit 25caa4c4c)
