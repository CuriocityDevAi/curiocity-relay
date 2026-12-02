#527 커밋 d9778d8f · 통합 14/14 · unit 971/972(1 skipped)

## 작업 요약

- 브랜치: `feat/M1-1202-E-thankyou-10s` (#527)
- 수정 파일: `apps/commerce-core/integration-tests/pos/cd-occupancy-server.spec.ts`

## G1 수정

Q3(`shouldAutoReleaseFinishedOccupantNoCart`) 도입으로 `finalizeReleaseRequestsForRegister`가 finished occupant A(confirmed+11s)를 auto-release → B가 occupant(in_progress)이자 snapshot이 됨.

| 항목 | 변경 전 | 변경 후 |
|------|---------|---------|
| 테스트 제목 | `cd_occupant.state='finished' + payment_locked=false (Rule 4)` | `Q3 auto-release: B 가 occupant(in_progress)·payment_locked=false(B=snapshot)` |
| `r.cd_occupant?.order_id` | `orderA.id` | `orderB.id` |
| `r.cd_occupant?.state` | `"finished"` | `"in_progress"` |
| `r.payment_locked` | `false` | `false` (유지) |

**R0-1202-I 예측 `payment_locked → true` 불채택 사유:**
`derivePaymentLocked(B_in_progress, B.id)` → `occId === snapId` → `false`. B가 occupant이자 current snapshot이므로 POS는 자신의 주문을 보는 상황 → 잠금 없음. 서비스 코드 수정 없이 테스트만으로 올바른 동작 확인.

## H 수정

DTO가 `customer_flow_state`(flat) 대신 `customer_flow.state`(nested)로 노출. `customer_flow_confirmed_at`은 DTO에 미노출.

| 항목 | 변경 전 | 변경 후 |
|------|---------|---------|
| assertion 1 | `snapshot.customer_flow_state` | `snapshot.customer_flow?.state` |
| assertion 2 | `snapshot.customer_flow_confirmed_at` (제거) | — |

## 테스트 결과

- 통합(cd-occupancy-server): **14/14 pass**
- unit(commerce-core): **971/972 pass (1 skipped)**
- push: `origin/feat/M1-1202-E-thankyou-10s` SHA `d9778d8f`
- #527 PR 코멘트: "R0-1202-I G1·H 반영 · 커밋 d9778d8f"
