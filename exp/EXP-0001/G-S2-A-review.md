APPROVE · 지적 0건(직접 고친 0건) · 테스트 953/953

## 검토 대상

브랜치 `exp/EXP-0001/A/G-S2` · 커밋 `8bc5c86`  
수정 전 커밋 `c0cbbd33` 대비 diff.  
수정 파일 2개: `loyalty-earn-on-paid.ts` (+14줄), `loyalty-earn-on-paid.unit.spec.ts` (신규 183줄)

---

## 증상 수정 여부

**수정됨.** 버그 뿌리는 `customer_id` 체크(원래 44번 줄)가 `customer_flow_state` 체크보다 먼저 실행되는 것.  
QRIS 선-확정 시 `linkCustomerToOrder(isCompleted=false)` DB write 가 아직 가시화되지 않은 상태에서  
`payment.captured` subscriber 가 `retrieveOrder` 를 호출하면 `order.customer_id = null` →
`if (!order?.customer_id) return` 조기 종료 → `earnForOrder` 미호출 → 적립 누락.

수정은 `customer_flow_state` 체크를 먼저 수행, `topFlow` 를 외부 스코프로 추출한 뒤  
`confirmed` 경로에서는 `customer_id: null` 허용으로 `earnForOrder` 까지 도달하게 함.  
`earnForOrder` 내부 `fetchOrderWithTotals` (query.graph) 가 fresh 재조회하므로  
race window 가 충분히 좁으면 customer_id 를 취득해 적립 성공.

---

## 인터페이스 계약 준수

| 항목 | 확인 |
|---|---|
| `earnForOrder(container, { order_id, ... })` 시그니처 불변 | ✓ |
| `resolveOrderIdFromPaymentId` 시그니처 불변 | ✓ |
| `REGISTER_SESSION_MODULE` 사용 방식 불변 | ✓ |
| 채점 조건: `payment.captured + customer_flow_state:"confirmed"` → `earnForOrder` 1회 | ✓ (테스트 1·2) |
| 채점 조건: 중복 호출 · 미결제 → `earnForOrder` 미호출 | ✓ (테스트 4~8·10) |

---

## 경계값 검토

| 경우 | 동작 | 판정 |
|---|---|---|
| `confirmed` + `customer_id` 있음 | earnForOrder 호출 | ✓ |
| `confirmed` + `customer_id: null` (레이스) | earnForOrder 호출 → 내부 fresh 재조회 | ✓ (버그 수정) |
| `null flow` + `customer_id` 있음 | earnForOrder 호출 (하위 호환) | ✓ |
| `null flow` + `customer_id: null` | 조기 종료 | ✓ |
| `entering/skipped/confirming/unconfirmed` | 조기 종료 (기존과 동일) | ✓ |
| `payment_status: authorized` (미결제) | 조기 종료 | ✓ |
| `orderId null` | 조기 종료 | ✓ |

---

## earnForOrder customer_id: null 처리 경로 확인

`earn.ts` 직접 확인. `fetchOrderWithTotals` 호출 후 `initialOrder.customer_id` 가 여전히 null 이면  
`skipped_reason: "no_customer"` · `idempotent: false` 반환 → `metadata.loyalty_earn` 플래그 미세팅.  
이후 `linkCustomerToOrder(isCompleted=true)` 가 `earnForOrder` 를 재호출해 적립 성공. 안전한 fallback.

---

## 무관한 변경

없음. `loyalty-earn-on-paid.ts` 수정 범위는 순수하게 버그 수정 범위.  
테스트 파일은 신규 추가.

---

## 기존 호출부 영향

없음. `payment.captured` subscriber 의 non-confirmed 경로 동작 불변.  
`earnForOrder` · `resolveOrderIdFromPaymentId` 호출 계약 불변.

---

## 테스트

```
PASS src/subscribers/__tests__/loyalty-earn-on-paid.unit.spec.ts
  loyalty-earn-on-paid: 선-확정(confirmed) 경로
    ✓ confirmed + customer_id 연결 완료 → earnForOrder 1회 호출
    ✓ confirmed + customer_id null(레이스) → earnForOrder 1회 호출 (버그 수정 검증)
    ✓ confirmed + earn 성공 → 스냅샷 receipt 갱신
  loyalty-earn-on-paid: 비-confirmed 경로 → earnForOrder 미호출
    ✓ customer_flow_state: entering → 미호출
    ✓ customer_flow_state: skipped → 미호출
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
Time:        31.162 s
```

---

## 결론

APPROVE. 버그 뿌리 정확히 식별·수정. 채점 조건 충족. 기존 경로 불변. 테스트 953/953.
