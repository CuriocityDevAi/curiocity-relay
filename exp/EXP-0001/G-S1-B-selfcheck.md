# EXP-0001 B G-S1 자체 검증

## 기술 선택

| 항목 | 선택지 | 채택 | 이유 |
|---|---|---|---|
| derivePaymentLocked 위치 | lifecycle.ts 직접 vs service.ts 경유 vs route.ts 인라인 | lifecycle.ts 직접 추가 | 인터페이스 계약이 모듈 경로 `src/modules/register_session/lifecycle` 를 명시. service.ts 는 이미 lifecycle 을 import — 중간 레이어 불필요 |

## 인터페이스 계약 항목 → 테스트 대응표

| 계약 항목 | 테스트 이름 | 결과 |
|---|---|---|
| `occupant === null` → `false` | `[C1] occupant null 이면 false` | 초록 |
| `occupant === null` + snapshotOrderId 있어도 `false` | `[C1] occupant null + snapshotOrderId 있어도 false` | 초록 |
| `occupant.state !== "in_progress"` (finished) → `false` | `[C2] occupant.state finished 이면 false` | 초록 |
| finished + 다른 snapshotOrderId → `false` | `[C2] occupant.state finished + snapshotOrderId 다른 주문이어도 false` | 초록 |
| `occupant.state === "in_progress"` → `true` | `[C3] occupant.state in_progress 이면 true` | 초록 |
| in_progress + snapshotOrderId 같아도 → `true` | `[C3] occupant.state in_progress + snapshotOrderId 같아도 true` | 초록 |

## 경계값 테스트

| 경계값 | 테스트 이름 | 결과 |
|---|---|---|
| order_id null + in_progress | `order_id null 인 occupant in_progress → true` | 초록 |
| order_id null + finished | `order_id null 인 occupant finished → false` | 초록 |
| snapshotOrderId 빈 문자열 + in_progress | `snapshotOrderId 빈 문자열 + in_progress → true` | 초록 |
| snapshotOrderId 긴 문자열(200자) + finished | `snapshotOrderId 매우 긴 문자열 + finished → false` | 초록 |
| order_id 빈 문자열 + in_progress | `order_id 빈 문자열 + in_progress → true` | 초록 |
| occupant null + snapshotOrderId null | `occupant null + snapshotOrderId undefined 처리 (null 전달) → false` | 초록 |

## Diff 자기 점검

| 항목 | 결과 |
|---|---|
| 증상과 무관한 변경 | 0건 — lifecycle.ts 에 derivePaymentLocked 추가(12줄), route.ts 에 import + 두 군데 호출 교체 + 헤더 주석 갱신(payment_locked 직접 설명) |
| 기존 호출부 깨짐 | 없음 — `payment_locked` 는 route.ts 2곳만 사용. 모두 derivePaymentLocked 로 교체 완료 |
| 임시 코드 | 0건 |

## 기존 테스트 전체 실행 결과

| 구분 | 수정 전(e749aac8) | 수정 후(a270232a) |
|---|---|---|
| Test Suites | 77 pass | 78 pass (+1 신규) |
| Tests | 927 pass | 939 pass (+12 신규) |
| 실패 | 0 | 0 |
