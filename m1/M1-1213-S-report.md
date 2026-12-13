# M1-1213-S · blocker 닫음 · storeport #576 · head `92a06c4a583a22b132279d5055f6ac76a16081ce`

**쉬운 말 결론**
- 캐셔의 "대신 확인"은 이제 그 주문이 손님 화면에 지금 떠 있을 때만 됩니다. 차례를 기다리는 주문에 캐셔가 자기 번호를 넣고 눌러도 포인트가 쌓이지 않습니다.
- 점검하다 같은 구멍을 두 개 더 찾아 막았습니다: 손님 화면 짝짓기가 끊긴 계산대, 닫힌 계산대. 둘 다 고치기 전에는 320 포인트가 쌓였습니다.
- 남은 한계: 짝지어져 있지만 꺼진 iPad 는 서버가 알 수 없어 그대로 확인됩니다. 재리뷰와 CI 가 남았고 머지하지 않았습니다.

PR: https://github.com/CuriocityDevAi/storeport/pull/576 · main(#573 · #574 · #575 포함)을 합쳤고 충돌은 없었다.

## 전 / 후
"전"은 같은 시험을 고치기 전 코드(main 만 합친 `ff765e1`)에 돌린 값이다.

| 시도 | 전 | 후 |
|---|---|---|
| A 가 번호 입력 중 · 결제된 B 에 캐셔 번호 + 대신 확인 | 320 적립 | `not_on_display` · 0 |
| 그때 B 의 `actions` | `["confirm_for_customer"]` | `[]` |
| B 의 차례가 온 뒤 손님이 번호 입력 → 대신 확인 | 320 적립 | 320 적립 (정상 길 그대로) |

## 허용 목록 점검
성공 조건: **그 주문이 지금 그 계산대의 짝지어진 손님 화면에 떠 있고, 번호가 다 들어가 확인만 남았다.**
판정은 `register_session/service.ts` 의 `isOnCustomerDisplay` 한 곳이고, 확인 요청과 `actions` 가 같이 쓴다.

| 더 시도한 것 | 전 | 후 |
|---|---|---|
| Hand over 를 누른 주문 | `cd_released` · 0 | 같음 |
| 분할 결제의 두 번째 대기 중 · 화면에 떠 있음 | 확인됨 | 확인됨 · 다 낸 뒤 320 한 번 |
| 분할 결제 중 다른 장바구니가 화면에 뜸 | `cd_released` · 0 | 같음 |
| 손님 화면 짝짓기가 끊김 | 320 적립 | `not_on_display` · 0 |
| 닫힌 계산대의 주문 | 320 적립 | `not_on_display` · 0 |

조건 밖에서 아직 성공하는 길 (둘 다 다음 일감):
1. **꺼진 iPad**: 짝짓기만 남아 있으면 떠 있는 것으로 본다. `polled_at` 은 POS 조회로도 바뀌어 쓸 수 없다. 화면만의 조회 시각을 저장해야 한다(DB 구조 변경).
2. **다른 계산대의 로그인**: `register_session_id` 를 안 보내면 확인할 수 있다(보내면 다를 때 403). 서버에 지금 누가 그 계산대를 쓰는지 기록이 없다. 화면에 떠 있어야 하는 조건은 이때도 적용된다.

## nit
1. 기다리는 주문에 캐셔가 손님을 직접 붙이면 적립 화면이 안 나올 수 있음: **다음 일감** (main 도 같고 파일 범위 밖의 저장 규칙).
2. POS 는 `snapshot.order_id` 가 지금 연 주문과 같을 때만 버튼: **고침** (PR 본문에 추가).

## 시험 (로컬 임시 DB)
| 명령 | 종료 코드 · 결과 |
|---|---|
| `bash scripts/it.sh m1-1213-q` | 0 · 28 / 28 (기존 22 는 고치지 않음 + 새 6) |
| `it.sh m1-1213-e` (#564) | 0 · 34 / 34 |
| `it.sh m2-1213-p` (#572) | 0 · 11 / 11 |
| `it.sh cd-occupancy-server` | 0 · 15 / 15 |
| `it.sh checkout-handover-smoke` | 0 · 2 / 2 |
| `it.sh m3-1213-j-same-number` (#574) | 0 · 11 / 11 |
| `it.sh cd-pos-sync-v4.spec` | 0 · 20 / 20 |
| 서버 단위 `npm test` | 0 · 1096 통과 · 1 건너뜀 |
| 손님 화면 단위 (push 훅) | 690 통과 |
| `tsc --noEmit` | 0 |

- 통합 시험은 커밋 `3db5e97` 의 코드로 돌렸다. 그 뒤 head 까지는 단위 시험의 가짜 서비스 이름만 바뀌었다(라우트 단위 시험 2파일 · 3건이 새 함수 이름을 몰라 실패해서 맞춤).
- 로그: `/private/tmp/claude-501/s/358929636078/scratchpad/` 의 `before.log` · `red.log` · `green.log` · `it-*.log` · `unit.log` (임시 폴더)

## POS 일감이 쓸 API 모양
- 버튼: `GET /admin/pos/registers/:id/snapshot` 에서 `snapshot.order_id` = 지금 연 주문 **그리고** `customer_flow.actions` 에 `"confirm_for_customer"`.
- `actions`: `none` → `["ask"]` · `entering` → `[]` · `first_visit`/`confirming` → 화면에 떠 있으면 `["confirm_for_customer"]`, 아니면 `[]` · `confirmed` → `["reenter"]`(번호 없으면 `["ask"]`) · `skipped`/`unconfirmed` → `["ask_again"]`.
- `"confirm_for_customer"` 는 위 GET 과 `customer-flow` POST 응답에만 들어간다.
- 누르기: `POST /admin/pos/customer-flow` `{ action: "confirm_for_customer", snapshot_id, register_session_id }`
- 성공: `ok: true` (먼저 확인돼 있었으면 `already_confirmed: true`)
- 거절(200 · `ok: false`): `not_on_display`(새로 추가 · 화면에 올라오면 된다) · `cd_released`(이미 떠남 · 다시 눌러도 같다) · `phone_entry_incomplete` · `no_phone_to_confirm` · `loyalty_disabled` · `link_failed`(+ `link_error`)
- 그 밖: 400 `snapshot_id` 없음 · 403 `register_mismatch` · 404 `snapshot_not_found`

## 선택한 것
- 선택지: A 라우트마다 검사 / B 서비스 한 곳에서 판정하고 `actions` 도 같이 사용.
- 채택: B. 화면 상태를 만드는 기본 함수는 이 버튼을 절대 넣지 않고, 떠 있음을 확인한 응답만 넣는다.
- 이유: 새 길이 생겨도 기본이 거절이다. 대가로 확인 대기 중인 동안만 조회가 몇 개 늘어난다.

## 미검증
- 실제 POS + iPad.
- 초기화와 대신 확인이 정확히 같은 순간.
- CI: push 직후 대기 중이었고 기다리지 않았다.
- 손님 화면 Playwright · `phone-entry-and-earn-pool` · `cd-signal*` 은 이번 head 에서 다시 돌리지 않았다.

## 이연 순증감
+1 (새로 미룬 것 2: 꺼진 iPad · nit 1 / 끝낸 것 1: 차례를 기다리는 주문)
