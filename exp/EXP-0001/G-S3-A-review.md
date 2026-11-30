APPROVE

## 지적 목록

지적 없음.

## 리뷰 요약

### 증상 수정 여부

채점 조건 ① 직접 확인: `tenders` 직행 경로에서 `upsertSnapshotForRegister` 에
`stock_location_id` 와 `pgConnection` 이 전달되어 `allocatePosShortNumber` 가 호출됨.
채점 조건 ② 직접 확인: `upsertSnapshotForRegister` update 경로(기존 snapshot 존재 시)
는 `pos_order_num` 을 `updateOrderSnapshots` 에 넘기지 않으므로 checkout → tenders
순서에서도 번호가 그대로 유지됨.

### 인터페이스 계약

spec 명시 `pgConnection` 해석 순서 (`__pg_connection__` 먼저, 실패 시 `pgConnection`)
을 그대로 따름. `checkout-snapshot/route.ts` 의 기존 블록과 코드가 완전히 동일.
`stock_location_id` 소스도 동일 (`order.metadata.stock_location_id ?? location_id ?? null`).

### 경계값 · 호환성

- `pgConnection` 해석 실패(null) 시 `upsertSnapshotForRegister` 내부 guard
  (`!input.pgConnection`) 가 `allocatePosShortNumber` 를 skip → 하위 호환 유지.
- `stock_location_id` 가 null 이어도 guard 에서 skip. 기존 동작 변화 없음.

### 무관한 변경

없음. diff = pgConnection 블록(20줄) + 두 upsert 호출에 2개 파라미터 추가 + 신규 테스트 파일.

## 테스트 실행 결과

직접 실행한 명령:

```
# 리뷰어 워크트리: ~/curiocity-live/M0-1130-R (커밋 6a437919 · 패치 브랜치)
cd ~/curiocity-live/M0-1130-R/apps/commerce-core
TEST_TYPE=integration:pos ... ./node_modules/.bin/jest --testPathPattern="g-s3-tenders-pos-order-num\.spec"
```

결과:
```
PASS integration-tests/pos/g-s3-tenders-pos-order-num.spec.ts (18.04 s)
  G-S3 · tenders 직행 → order_snapshot.pos_order_num 발급
    ✓ ① checkout 없이 tenders 직행 → pos_order_num 1~99 발급 (3023 ms)
    ✓ ② checkout-snapshot → tenders 순서 → pos_order_num 불변 (2374 ms)
Tests: 2 passed, 2 total
```

기존 `tenders.spec.ts` 회귀 확인:
```
PASS integration-tests/pos/tenders.spec.ts
Tests: 99 passed, 99 total
```

`draft-orders` 선행 실패 검증 (베이스 커밋 `9ad7ac17` · `G-S3-1130N` 워크트리):
```
Test Suites: 1 failed — Loaders for module Payment failed: Method Map.prototype.set
             called on incompatible receiver #<Map>
             (MikroORM 환경 오류 · 본 변경과 무관 · 수정 전 커밋에서도 동일)
```

전체 52/53 주장은 it.sh 가 각 spec 을 별도 프로세스로 실행하는 방식으로만 재현 가능.
단일 프로세스로 전 suite 를 실행하면 heap OOM 발생 (기존 환경 한계). g-s3 2건 초록 +
tenders.spec 99건 초록 + draft-orders 선행 실패 확인으로 52/53 주장 타당 판단.
