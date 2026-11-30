# G-S2 답안

## 정답 머지 커밋

`9ad7ac17`

## 숨긴 테스트 경로

```
apps/commerce-core/src/subscribers/__tests__/m0-1130-a-loyalty-earn-preconfirm.unit.spec.ts
apps/commerce-core/src/subscribers/__tests__/m0-1130-a-loyalty-scenarios.unit.spec.ts
```

## 숨긴 테스트를 풀이 브랜치에 얹는 명령

```bash
git checkout 9ad7ac17 -- apps/commerce-core/src/subscribers/__tests__/m0-1130-a-loyalty-earn-preconfirm.unit.spec.ts
git checkout 9ad7ac17 -- apps/commerce-core/src/subscribers/__tests__/m0-1130-a-loyalty-scenarios.unit.spec.ts
```

## 채점 명령

```bash
cd apps/commerce-core
TEST_TYPE=unit NODE_OPTIONS=--experimental-vm-modules npx jest --silent=false --runInBand --forceExit --testPathPattern="m0-1130-a-loyalty"
```

## 빨강 실행 로그 (수정 전 커밋 c0cbbd33 + 숨긴 테스트)

```
  ● M0-1130-A · 세 시나리오 (①②③) › ① 확정 → 결제 (운영 재현) · subscriber 가 earnForOrder 를 1회 호출

    expect(jest.fn()).toHaveBeenCalledTimes(expected)

    Expected number of calls: 1
    Received number of calls: 0

      at Object.toHaveBeenCalledTimes (src/subscribers/__tests__/m0-1130-a-loyalty-scenarios.unit.spec.ts:94:30)

  ● M0-1130-A · 세 시나리오 (①②③) › ①-regr · 두 번째 payment.captured 재진입 → 적립은 idempotent

    expect(jest.fn()).toHaveBeenCalledTimes(expected)

    Expected number of calls: 2
    Received number of calls: 0

      at Object.toHaveBeenCalledTimes (src/subscribers/__tests__/m0-1130-a-loyalty-scenarios.unit.spec.ts:187:30)

Test Suites: 2 failed, 2 total
Tests:       3 failed, 5 passed, 8 total
Time:        1.677 s
```

채점 걸린 시간: 3.72s

## 초록 실행 로그 (정답 머지 커밋 9ad7ac17)

```
PASS src/subscribers/__tests__/m0-1130-a-loyalty-earn-preconfirm.unit.spec.ts
PASS src/subscribers/__tests__/m0-1130-a-loyalty-scenarios.unit.spec.ts

Test Suites: 2 passed, 2 total
Tests:       8 passed, 8 total
Time:        1.323 s
```

채점 걸린 시간: 2.26s

## 정답 diff 줄 수

109줄 (loyalty-earn-on-paid.ts)
