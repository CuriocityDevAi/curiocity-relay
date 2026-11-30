EXP-0001 A G-S2 · 브랜치 exp/EXP-0001/A/G-S2 · 커밋 8bc5c86 · 바꾼 파일 2개 · 직접 쓴 테스트 11건 초록 · 기존 테스트 953/953 · 걸린 시간 22분

## 수정 요약

**버그**: `loyalty-earn-on-paid.ts` 의 `customer_id` 체크(44번 줄)가 `customer_flow_state` 체크보다 먼저 실행 → QRIS 선-확정 후 race condition 시 `order.customer_id` 가 아직 null 이면 subscriber 조기 종료, `earnForOrder` 미호출, 적립 누락.

**수정**: `customer_flow_state` 체크를 먼저 수행, `topFlow` 추출 후 `confirmed` 경로에서는 `customer_id` null 허용. `earnForOrder` 내부 `fetchOrderWithTotals` fresh 재조회로 customer_id 취득.

## 바꾼 파일

1. `apps/commerce-core/src/subscribers/loyalty-earn-on-paid.ts` — customer_flow_state 체크 선행, topFlow 외부 스코프 추출, customer_id 조건 변경
2. `apps/commerce-core/src/subscribers/__tests__/loyalty-earn-on-paid.unit.spec.ts` — 신규 단위 테스트 11건 (버그 재현 케이스 포함)

## 직접 실행한 테스트 로그

```
PASS src/subscribers/__tests__/loyalty-earn-on-paid.unit.spec.ts
  loyalty-earn-on-paid: 선-확정(confirmed) 경로
    ✓ confirmed + customer_id 연결 완료 → earnForOrder 1회 호출 (3 ms)
    ✓ confirmed + customer_id null(레이스) → earnForOrder 1회 호출 (버그 수정 검증) (1 ms)
    ✓ confirmed + earn 성공 → 스냅샷 receipt 갱신
  loyalty-earn-on-paid: 비-confirmed 경로 → earnForOrder 미호출
    ✓ customer_flow_state: entering → 미호출
    ✓ customer_flow_state: skipped → 미호출 (1 ms)
    ✓ customer_flow_state: confirming → 미호출
    ✓ customer_flow_state: unconfirmed → 미호출
    ✓ 스냅샷 없음 + customer_id null → 미호출(기존 하위 호환)
  loyalty-earn-on-paid: 하위 호환 경로
    ✓ 스냅샷 없음 + customer_id 있음 → earnForOrder 호출(기존 경로)
    ✓ payment_status: authorized(미결제) → 미호출
    ✓ orderId null → 미호출

Test Suites: 79 passed, 79 total
Tests:       953 passed, 953 total
Snapshots:   18 passed, 18 total
Time:        33.054 s
```

## 미검증

- 통합 테스트(실 DB)는 미실행 (G-S2 는 단위 테스트 범위)
- Xendit webhook end-to-end 는 미실행
