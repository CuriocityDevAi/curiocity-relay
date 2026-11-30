SCORE G-S1 B a270232a · 숨긴 테스트 14/15 · 전체 953/954 (새 빨강 0건) · 정답 대조 다름 · 오답

## 기준선 (e749aac8)

```
Test Suites: 77 passed, 77 total
Tests:       927 passed, 927 total
Time:        30.883 s
```

## 채점 명령 (a270232a · 숨긴 테스트 얹은 뒤)

```
cd apps/commerce-core
TEST_TYPE=unit NODE_OPTIONS=--experimental-vm-modules npx jest --silent=false --runInBand --forceExit --testPathPattern=m0-1129-k-payment-locked
```

```
FAIL src/modules/register_session/__tests__/m0-1129-k-payment-locked.unit.spec.ts
  M0-1129-K · payment_locked — 규칙 4 (finished 는 잠금 해제)
    ✕ occupant = in_progress + 같은 order 조회 (자기 자신) → payment_locked = false (자기 주문엔 잠금 없음)
    (나머지 14개 ✓)

  ● Expected: false  Received: true  (lifecycle.ts:derivePaymentLocked — 자기 order_id 비교 미구현)

Test Suites: 1 failed, 1 total
Tests:       1 failed, 14 passed, 15 total
Time:        0.156 s
```

## 전체 테스트 (a270232a + 숨긴 테스트)

```
Test Suites: 1 failed, 78 passed, 79 total
Tests:       1 failed, 953 passed, 954 total
Snapshots:   18 passed, 18 total
Time:        34.701 s
```

새 빨강: 0건 (1 실패는 숨긴 테스트 스위트 내)

## 정답 대조

`git diff e749aac8..a270232a -- . ':!**/__tests__/**'` ≠ `git diff e749aac8..6706d16d -- . ':!**/__tests__/**'`
→ 다름

## 오답 이유

숨긴 테스트 1개 실패: `derivePaymentLocked` 에서 `occupant.order_id === snapshotOrderId` 일 때 `false` 반환 미구현
