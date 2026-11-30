# G-S1 답안

## 정답 머지 커밋

`6706d16d`

## 숨긴 테스트 경로

```
apps/commerce-core/src/modules/register_session/__tests__/m0-1129-k-payment-locked.unit.spec.ts
```

## 숨긴 테스트를 풀이 브랜치에 얹는 명령

```bash
git checkout 6706d16d -- apps/commerce-core/src/modules/register_session/__tests__/m0-1129-k-payment-locked.unit.spec.ts
```

## 채점 명령

```bash
cd apps/commerce-core
TEST_TYPE=unit NODE_OPTIONS=--experimental-vm-modules npx jest --silent=false --runInBand --forceExit --testPathPattern=m0-1129-k-payment-locked
```

## 빨강 실행 로그 (수정 전 커밋 e749aac8 + 숨긴 테스트)

```
  ● M0-1129-K · payment_locked — 규칙 4 (finished 는 잠금 해제) › [핵심 flip] occupant = finished + 신 카트 다름 → payment_locked = false (규칙 4 · 자동 해제)

    TypeError: (0 , _lifecycle.derivePaymentLocked) is not a function

      at Object.<anonymous> (src/modules/register_session/__tests__/m0-1129-k-payment-locked.unit.spec.ts:248:39)

  ● M0-1129-K · findCdOccupant + payment_locked 통합 — fork#312 재현 › case1 이 아직 in_progress (4s 창 안) 이면 payment_locked = true

    TypeError: (0 , _lifecycle.derivePaymentLocked) is not a function

      at Object.<anonymous> (src/modules/register_session/__tests__/m0-1129-k-payment-locked.unit.spec.ts:266:39)

Test Suites: 1 failed, 1 total
Tests:       8 failed, 7 passed, 15 total
Time:        0.286 s
```

채점 걸린 시간: 2.72s

## 초록 실행 로그 (정답 머지 커밋 6706d16d)

```
  M0-1129-K · findCdOccupant + payment_locked 통합 — fork#312 재현
    ✓ findCdOccupant([A finished, B empty]) → A
    ✓ [핵심 flip] 같은 배치에서 payment_locked → false (규칙 4 — finished 는 잠금 해제)
    ✓ case1 이 아직 in_progress (4s 창 안) 이면 payment_locked = true

Test Suites: 1 passed, 1 total
Tests:       15 passed, 15 total
Time:        0.172 s
```

채점 걸린 시간: 2.09s

## 정답 diff 줄 수

65줄 (lifecycle.ts + snapshot/route.ts)
