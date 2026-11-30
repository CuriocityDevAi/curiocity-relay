EXP-0001 B G-S2 · 브랜치 exp/EXP-0001/B/G-S2 · 커밋 12923f14 · 바꾼 파일 2개 · 직접 쓴 테스트 17건 초록 · 기존 테스트 942/942 · 걸린 시간 ~20분 · 자체 검증 항목 18/18

## 증상

QRIS 선-확정 흐름(손님이 결제 전에 CD에서 번호 확인) → 결제 완료 후 영수증에 "Points earned +Rp 0 · New balance Rp 0".

## 근본 원인 (2개)

1. **check 순서 버그** — `loyalty-earn-on-paid.ts` 에서 `order.customer_id` 체크가 `customer_flow_state` 체크보다 먼저 위치.
   QRIS 선-확정 경로에서는 `linkCustomerToOrder` 가 미결제 상태이므로 `order.customer_id` 가 아직 null →
   subscriber 가 조기 종료 → `earnForOrder` 미호출.

2. **BigNumber 0 오계산** — `orderModule.retrieveOrder` 반환 order 를 그대로 `earnForOrder` 에 넘기면
   `item_subtotal: 0`(null 이 아님) → `earn.ts` 의 `fetchOrderWithTotals` 우회 → `subtotal=0` → `earned=0`.

## 수정 내용 (`loyalty-earn-on-paid.ts` 1파일)

- `customer_flow_state` 체크를 먼저 수행; `customer_id` 게이트는 snapshot 이 없을 때(하위호환)에만 적용.
- `earnForOrder` 호출 시 `order` 객체 제거 → `order_id` 만 전달 → `fetchOrderWithTotals` 강제 경유.

```
// 수정 전
if (!order?.customer_id) return;           // ← customer_id 선체크 (버그)
// ... flow state check ...
await earnForOrder(container, { order_id, order });  // ← order 전달 (버그)

// 수정 후
let confirmedBySnapshot = false;
// ... flow state check → confirmedBySnapshot 설정 ...
if (!confirmedBySnapshot && !order?.customer_id) return;  // 하위호환
await earnForOrder(container, { order_id });               // order 미전달
```

## 자체 검증

- 자체검증 파일: `exp/EXP-0001/G-S2-B-selfcheck.md`
- 계약 항목 9/9 · 경계값 5/5 · diff 점검 4/4 = 18/18 모두 초록

## 테스트 결과

| 구분 | 수정 전 | 수정 후 |
|---|---|---|
| Test Suites | 78 pass | 79 pass |
| Tests pass | 942 | 959 (+17 신규) |
| Tests fail | 0 | 0 |

## 커밋

- storeport: `12923f14` on `exp/EXP-0001/B/G-S2` (pushed to `CuriocityDevAi/storeport`)
- relay selfcheck: `ceacbeda8` on `R0-1130-Q` (pushed to `CuriocityDevAi/curiocity-relay`)
