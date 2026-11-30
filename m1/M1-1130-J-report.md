기준 과제 storeport 3건 · 빨강/초록 직접 확인 3건 · 버린 후보 1건(#508 unit test self-contained · 프로덕션 코드 미참조)

## 과제별 표

| 항목 | G-S1 | G-S2 | G-S3 |
|---|---|---|---|
| 수정 전 커밋 | `e749aac8` | `c0cbbd33` | `9ad7ac17` |
| 정답 커밋 | `6706d16d` | `9ad7ac17` | `85968530` |
| 채점 명령 | `TEST_TYPE=unit npx jest --testPathPattern=m0-1129-k-payment-locked` | `TEST_TYPE=unit npx jest --testPathPattern="m0-1130-a-loyalty"` | `bash scripts/it.sh m0-1130-h-pos-order-num` |
| 채점 걸린 시간 (빨강) | 2.72s | 3.72s | 26.4s |
| 채점 걸린 시간 (초록) | 2.09s | 2.26s | 16.6s |
| 정답 diff 줄 수 | 65줄 | 109줄 | 48줄 |

## G-S1 — 빨강 로그

```
  ● M0-1129-K · payment_locked — 규칙 4 (finished 는 잠금 해제) ›
    [핵심 flip] occupant = finished + 신 카트 다름 → payment_locked = false (규칙 4 · 자동 해제)

    TypeError: (0 , _lifecycle.derivePaymentLocked) is not a function

      at Object.<anonymous> (src/modules/register_session/__tests__/m0-1129-k-payment-locked.unit.spec.ts:248:39)

Test Suites: 1 failed, 1 total
Tests:       8 failed, 7 passed, 15 total
Time:        0.286 s
```

## G-S1 — 초록 로그

```
  M0-1129-K · findCdOccupant + payment_locked 통합 — fork#312 재현
    ✓ findCdOccupant([A finished, B empty]) → A
    ✓ [핵심 flip] 같은 배치에서 payment_locked → false (규칙 4 — finished 는 잠금 해제)
    ✓ case1 이 아직 in_progress (4s 창 안) 이면 payment_locked = true

Test Suites: 1 passed, 1 total
Tests:       15 passed, 15 total
Time:        0.172 s
```

## G-S2 — 빨강 로그

```
  ● M0-1130-A · 세 시나리오 (①②③) › ① 확정 → 결제 (운영 재현) · subscriber 가 earnForOrder 를 1회 호출

    expect(jest.fn()).toHaveBeenCalledTimes(expected)
    Expected number of calls: 1
    Received number of calls: 0

      at Object.toHaveBeenCalledTimes (src/subscribers/__tests__/m0-1130-a-loyalty-scenarios.unit.spec.ts:94:30)

Test Suites: 2 failed, 2 total
Tests:       3 failed, 5 passed, 8 total
Time:        1.677 s
```

## G-S2 — 초록 로그

```
PASS src/subscribers/__tests__/m0-1130-a-loyalty-earn-preconfirm.unit.spec.ts
PASS src/subscribers/__tests__/m0-1130-a-loyalty-scenarios.unit.spec.ts

Test Suites: 2 passed, 2 total
Tests:       8 passed, 8 total
Time:        1.323 s
```

## G-S3 — 빨강 로그

```
    expect(received).toBe(expected) // Object.is equality
    Expected: "number"
    Received: "object"

      191 |         expect(typeof snap.pos_order_num).toBe("number");

      at Object.toBe (integration-tests/pos/m0-1130-h-pos-order-num-tenders-fallback.spec.ts:191:43)

Test Suites: 1 failed, 1 total
Tests:       2 failed, 1 passed, 3 total
Time:        23.19 s
```

## G-S3 — 초록 로그

```
PASS integration-tests/pos/m0-1130-h-pos-order-num-tenders-fallback.spec.ts (14.151 s)
    ✓ ① Cash · checkout-snapshot 생략 → tenders 예비 경로가 pos_order_num 숫자로 발급 (1444 ms)
    ✓ ② QRIS · checkout-snapshot 생략 → tenders QRIS 예비 경로가 pos_order_num 숫자로 발급 (2138 ms)
    ✓ ③ checkout-snapshot → tenders 정상 경로의 #N 은 tenders 이후에도 불변 (851 ms)

Test Suites: 1 passed, 1 total
Tests:       3 passed, 3 total
Time:        14.219 s
```

## 버린 후보

- **#508** (a47ccd02): 숨긴 unit test `keypad-panel-initial-digits.test.ts` 가 vitest만 import, 프로덕션 코드 미참조. 수정 전 커밋에서도 8/8 PASS → RED/GREEN 성립 불가. e2e test(`m0-1130-b-phone-reentry.spec.ts`)는 서버 기동 필요 · 5분 초과.

## 기술 선택지 · 채택 · 이유

- **선택지**: unit only 2건 채택 vs integration 포함 3건 채택 vs 2건에서 마감
- **채택**: unit 2건 + integration 1건(G-S3)
- **이유**: PostgreSQL이 로컬 실행 중이고 G-S3 통합 테스트가 26초로 5분 미만 · 과제 묶음 완성을 위해 채택.

## 임시 워크트리 경로 (삭제 금지)

- `~/curiocity-live/G-S1` — storeport parent e749aac8 (#503 검증)
- `~/curiocity-live/G-S2` — storeport parent c0cbbd33 (#506 검증)
- `~/curiocity-live/G-S3-512` — storeport parent 9ad7ac17 (#512 검증)
- `~/curiocity-live/G-S3-508` — storeport parent 659c140d (#508 폐기 검증)

## relay PR

https://github.com/CuriocityDevAi/curiocity-relay/pull/95
