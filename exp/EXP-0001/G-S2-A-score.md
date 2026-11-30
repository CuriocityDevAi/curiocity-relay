SCORE G-S2 A 8bc5c869 · 숨긴 테스트 5/8 · 전체 958/961 (새 빨강 0건) · 정답 대조 다름 · 오답

## 기준선 (c0cbbd33)

```
Test Suites: 78 passed, 78 total
Tests:       942 passed, 942 total
Time:        31.495 s
```

## 채점 명령 (8bc5c869 · 숨긴 테스트 얹은 뒤)

```
cd apps/commerce-core
TEST_TYPE=unit NODE_OPTIONS=--experimental-vm-modules npx jest --silent=false --runInBand --forceExit --testPathPattern="m0-1130-a-loyalty"
```

```
FAIL src/subscribers/__tests__/m0-1130-a-loyalty-earn-preconfirm.unit.spec.ts
  ● loyalty-earn-on-paid · M0-1130-A · 선-확정 QRIS 재현 › retrieveOrder 가 payment_status=undefined · 선-확정 snapshot · query.graph 폴백 → earn 호출
    Expected number of calls: 1  Received: 0

FAIL src/subscribers/__tests__/m0-1130-a-loyalty-scenarios.unit.spec.ts
  ● M0-1130-A · 세 시나리오 (①②③) › ① 선-확정(결제 전 confirm) · QRIS 승인 → earn 1 회 · snapshot.receipt 갱신
    Expected: 1  Received: 0
  ● M0-1130-A · 세 시나리오 (①②③) › ①-regr · 두 번째 payment.captured 재진입 → 적립은 idempotent
    Expected: 2  Received: 0

Test Suites: 2 failed, 2 total
Tests:       3 failed, 5 passed, 8 total
Time:        1.648 s
```

## 전체 테스트 (8bc5c869 + 숨긴 테스트)

```
Test Suites: 2 failed, 79 passed, 81 total
Tests:       3 failed, 958 passed, 961 total
Snapshots:   18 passed, 18 total
Time:        42.706 s
```

새 빨강: 0건 (3 실패는 숨긴 테스트 2개 스위트 내)

## 정답 대조

`git diff c0cbbd33..8bc5c869 -- . ':!**/__tests__/**'` ≠ `git diff c0cbbd33..9ad7ac17 -- . ':!**/__tests__/**'`
→ 다름

## 오답 이유

숨긴 테스트 3개 실패: 선-확정 경로에서 `earnForOrder` 미호출. `payment_status=undefined` 폴백(query.graph 재해석) 미구현
