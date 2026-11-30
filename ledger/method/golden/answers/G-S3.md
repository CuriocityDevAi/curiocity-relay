# G-S3 답안

## 정답 머지 커밋

`85968530`

## 숨긴 테스트 경로

```
apps/commerce-core/integration-tests/pos/m0-1130-h-pos-order-num-tenders-fallback.spec.ts
```

## 숨긴 테스트를 풀이 브랜치에 얹는 명령

```bash
git checkout 85968530 -- apps/commerce-core/integration-tests/pos/m0-1130-h-pos-order-num-tenders-fallback.spec.ts
```

## 채점 명령

```bash
cd apps/commerce-core
bash scripts/it.sh m0-1130-h-pos-order-num
```

## 빨강 실행 로그 (수정 전 커밋 9ad7ac17 + 숨긴 테스트)

```
    expect(received).toBe(expected) // Object.is equality

    Expected: "number"
    Received: "object"

      189 |         const snap = await latestSnapshotForOrder(container, order.id);
      190 |         expect(snap).toBeTruthy();
    > 191 |         expect(typeof snap.pos_order_num).toBe("number");

      at Object.toBe (integration-tests/pos/m0-1130-h-pos-order-num-tenders-fallback.spec.ts:191:43)

Test Suites: 1 failed, 1 total
Tests:       2 failed, 1 passed, 3 total
Time:        23.19 s
```

채점 걸린 시간: 26.4s

## 초록 실행 로그 (정답 머지 커밋 85968530)

```
PASS integration-tests/pos/m0-1130-h-pos-order-num-tenders-fallback.spec.ts (14.151 s)
    M0-1130-H · tenders 예비 snapshot 경로도 pos_order_num(#N) 발급
      ✓ ① Cash · checkout-snapshot 생략 → tenders 예비 경로가 pos_order_num 숫자로 발급 (1444 ms)
      ✓ ② QRIS · checkout-snapshot 생략 → tenders QRIS 예비 경로가 pos_order_num 숫자로 발급 (2138 ms)
      ✓ ③ checkout-snapshot → tenders 정상 경로의 #N 은 tenders 이후에도 불변 (851 ms)

Test Suites: 1 passed, 1 total
Tests:       3 passed, 3 total
Time:        14.219 s
```

채점 걸린 시간: 16.6s

## 정답 diff 줄 수

48줄 (tenders/route.ts)
