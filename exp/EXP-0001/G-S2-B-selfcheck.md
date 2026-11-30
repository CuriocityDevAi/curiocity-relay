# EXP-0001 B G-S2 자체 검증

## 기술 선택

| 항목 | 선택지 | 채택 | 이유 |
|---|---|---|---|
| earnForOrder 처리 | 실제 함수 호출 vs mock | mock | unit test — DB·외부 의존 없이 호출 여부·인자 검증 가능 |
| order 미전달 방식 | order=undefined vs order 필드 삭제 | order 필드 삭제(order_id만) | earn.ts 조건 `item_subtotal != null` 우회 보장 |

## 인터페이스 계약 항목 → 테스트 대응표

| 계약 항목 | 테스트 이름 | 결과 |
|---|---|---|
| `payment.captured` + `confirmed` → earnForOrder 1회 호출 | `customer_id SET + confirmed → earnForOrder 호출` | 초록 |
| `confirmed` + customer_id NULL(선-확정) → earnForOrder 호출 | `customer_id NULL + confirmed (선-확정) → earnForOrder 호출 (G-S2 핵심)` | 초록 |
| `customer_flow_state: skipped` → earnForOrder 미호출 | `customer_flow_state: skipped → earnForOrder 미호출` | 초록 |
| `customer_flow_state: unconfirmed` → earnForOrder 미호출 | `customer_flow_state: unconfirmed → earnForOrder 미호출` | 초록 |
| `customer_flow_state: confirming` → earnForOrder 미호출 | `customer_flow_state: confirming → earnForOrder 미호출` | 초록 |
| 미결제(payment_status: pending) → earnForOrder 미호출 | `payment_status: pending(미결제) → earnForOrder 미호출` | 초록 |
| snapshot 없음 + customer_id NULL → earnForOrder 미호출(하위호환) | `customer_id NULL + snapshot 없음 → earnForOrder 미호출 (하위 호환)` | 초록 |
| snapshot 없음 + customer_id SET → earnForOrder 호출(하위호환) | `customer_id SET + snapshot 없음 → earnForOrder 호출 (하위 호환)` | 초록 |
| earnForOrder 인자: order 미전달(order_id만) | `order_id 만 전달 (order 객체 없음) → fetchOrderWithTotals 로 최신 totals 조회` | 초록 |

## 경계값 테스트

| 경계값 | 테스트 이름 | 결과 |
|---|---|---|
| event.data.id 빈 값(undefined) | `event.data.id 빈 값(undefined) → no-op` | 초록 |
| event.data.id null | `event.data.id null → no-op` | 초록 |
| earned 0 · idempotent false → receipt 미업데이트 | `earned 0(적립 대상 없는 주문) + confirmed → earnForOrder 호출·receipt 미업데이트` | 초록 |
| idempotent true → receipt 업데이트 실행 | `idempotent=true → receipt 업데이트 실행` | 초록 |
| resolveOrderId null → no-op | `resolveOrderId 가 null → earnForOrder 미호출` | 초록 |

## Diff 자기 점검

| 항목 | 결과 |
|---|---|
| 증상과 무관한 변경 | 0건 — subscriber 체크 순서 변경 + earnForOrder 인자에서 order 제거만 |
| 기존 호출부 깨짐 | 없음 — subscriber는 Medusa default export auto-register, 직접 호출부 없음 |
| 임시 코드 | 0건 |
| earn.ts·resolve-order-id.ts 미수정 | 확인 — 수정 파일은 loyalty-earn-on-paid.ts 1개만 |

## 기존 테스트 전체 실행 결과

| 구분 | 수정 전(c0cbbd33) | 수정 후 |
|---|---|---|
| Test Suites | 78 pass | 79 pass |
| Tests pass | 942 | 959(+17 신규) |
| Tests fail | 0 | 0 |
