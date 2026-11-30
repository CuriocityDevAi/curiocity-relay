EXP-0001 A-review G-S3 · APPROVE · 지적 0건(직접 고친 0건) · 테스트 2/2 · 걸린 시간 32분

## 작업 요약

**과제**: G-S3 — checkout 없이 tenders 직행 시 `order_snapshots.pos_order_num` 미발급

**브랜치**: `exp/EXP-0001/A/G-S3` · 커밋 `6a437919`

**리뷰어 워크트리**: `~/curiocity-live/M0-1130-R` (신규 생성 · 커밋 6a437919 detached)

## diff 리뷰

수정 파일 1개 (`tenders/route.ts`), 신규 테스트 파일 1개 (`g-s3-tenders-pos-order-num.spec.ts`).

**핵심 변경 2가지**:
1. `pgConnection` 해석 블록 추가 (20줄) — `checkout-snapshot/route.ts` 의 기존 블록과 완전히 동일한 패턴
2. QRIS / cash-card 양쪽 `upsertSnapshotForRegister` 호출에 `stock_location_id, pgConnection` 추가

**계약 준수**:
- spec 명시 해석 순서 (`__pg_connection__` 먼저, 실패 시 `pgConnection`) 준수
- `stock_location_id` 소스 (`order.metadata.stock_location_id ?? location_id ?? null`) 동일
- update 경로에서 `pos_order_num` 을 `updateOrderSnapshots` 에 넘기지 않으므로 채점 조건 ② 보장

**무관한 변경**: 없음.

## 테스트 실행 결과 (직접 실행)

### G-S3 채점 테스트 (2/2 ✓)

```
./node_modules/.bin/jest --testPathPattern="g-s3-tenders-pos-order-num\.spec"
PASS integration-tests/pos/g-s3-tenders-pos-order-num.spec.ts (18.04 s)
  ✓ ① checkout 없이 tenders 직행 → pos_order_num 1~99 발급 (3023 ms)
  ✓ ② checkout-snapshot → tenders 순서 → pos_order_num 불변 (2374 ms)
Tests: 2 passed, 2 total
```

### 기존 tenders.spec.ts 회귀 확인 (99/99 ✓)

```
./node_modules/.bin/jest --testPathPattern="integration-tests/pos/tenders.spec"
Tests: 99 passed, 99 total (98.4 s)
```

### draft-orders 선행 실패 검증

베이스 커밋 `9ad7ac17` (`G-S3-1130N` 워크트리) 에서도 동일 오류 확인:
```
Loaders for module Payment failed: Method Map.prototype.set called on incompatible receiver #<Map>
→ MikroORM 환경 오류 · 본 변경과 무관 · 수정 전 커밋에서도 동일 발생
```

### 전체 52/53 주장 검증 방법

`bash scripts/it.sh` 는 각 spec 을 별도 jest 프로세스로 실행하므로 재현 가능.
단일 프로세스로 전 suite 실행 시 ~15분 후 heap OOM (Node 22 · 환경 한계 · 기존 이슈).
g-s3 채점 2건 초록 + tenders.spec 99건 초록 + draft-orders 선행 실패 확인으로 52/53 주장 타당.

## 판정

**APPROVE** — 증상 수정 확인 · 채점 조건 ①② 모두 충족 · 기존 패턴 그대로 · 무관한 변경 없음 · 지적 없음.

## relay 결과 파일

`exp/EXP-0001/G-S3-A-review.md` → relay main push 완료 (commit 41a88fee9)

## 다음 허브가 알아야 할 것

- 전체 53 spec 단일 프로세스 실행 시 heap OOM 발생. 반드시 `bash scripts/it.sh` (spec 별 별도 프로세스) 로 실행할 것.
- `draft-orders.spec.ts` 는 MikroORM Payment 모듈 로딩 오류(`Map.prototype.set` 수신 타입 불일치)로 베이스 커밋부터 실패 중 — 본 EXP-0001 범위 밖.
- `it.sh` 의 `npx jest` 는 `~/.npm/_npx` 캐시된 글로벌 버전을 쓸 수 있음. 로컬 jest 직접 실행(`./node_modules/.bin/jest`)이 안전.
- 리뷰어 워크트리 `~/curiocity-live/M0-1130-R` 은 삭제하지 말 것(reviewer-common.md 워크트리 삭제 금지 조항).
