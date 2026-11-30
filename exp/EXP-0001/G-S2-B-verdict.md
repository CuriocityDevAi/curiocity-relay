APPROVE · 이유: 채점 조건 충족(confirmed→earnForOrder 1회 · 비-confirmed→미호출) · customer_flow_state 선-확인 순서 수정으로 버그 뿌리 정확히 처리 · 테스트 959/959 전부 초록

## 판정 세부

브랜치: `exp/EXP-0001/B/G-S2` · 커밋 `12923f14`  
판정 허브: M0-1130-P  
수정 전 커밋 `c0cbbd33` 대비 diff.

---

### selfcheck 대조

| 계약 항목 | selfcheck | 직접 테스트 실행 |
|---|---|---|
| `payment.captured + confirmed` → earnForOrder 1회 | 초록 | ✓ |
| `confirmed + customer_id null`(선-확정) → earnForOrder 호출 | 초록 | ✓ |
| `skipped` → 미호출 | 초록 | ✓ |
| `unconfirmed` → 미호출 | 초록 | ✓ |
| `confirming` → 미호출 | 초록 | ✓ |
| `payment_status: pending`(미결제) → 미호출 | 초록 | ✓ |
| snapshot 없음 + customer_id NULL → 미호출(하위 호환) | 초록 | ✓ |
| snapshot 없음 + customer_id SET → 호출(하위 호환) | 초록 | ✓ |
| order 미전달(order_id만) → fetchOrderWithTotals 재조회 | 초록 | ✓ |

---

### diff 점검

| 항목 | 확인 |
|---|---|
| 증상과 무관한 변경 | 없음 — `loyalty-earn-on-paid.ts` 체크 순서·확정 플래그·order 제거만 |
| 기존 호출부 깨짐 | 없음 — subscriber Medusa default export, 직접 호출부 없음 |
| 수정 파일 범위 | `loyalty-earn-on-paid.ts` 1개 + 신규 테스트 파일 1개 (spec 범위 정합) |
| earn.ts · resolve-order-id.ts 미수정 | 확인 |

---

### 테스트 실행 결과

```
Test Suites: 79 passed, 79 total
Tests:       959 passed, 959 total
Snapshots:   18 passed, 18 total
Time:        50.749 s
```

selfcheck 수치(`79 pass / 959 pass`)와 일치.

---

### 결론

APPROVE. 버그 뿌리(`customer_id` 조기 체크 → `confirmed` 경로 조기 종료) 정확히 식별·수정.  
채점 조건 2개 모두 충족. 기존 하위 호환 경로 불변. 무관한 변경 없음.
