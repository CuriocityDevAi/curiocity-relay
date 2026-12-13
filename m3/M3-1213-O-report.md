M3-1213-O(재리뷰) · storeport #576 · APPROVE · blocker 0 · nit 2

## 쉬운 말 결론
1. 캐셔의 "대신 확인"은 이제 그 주문이 손님 화면에 떠 있을 때만 된다. 지난번에 찾은 구멍(앞 손님이 화면을 쓰는 동안 결제된 주문)은 거절되고 포인트가 0 이다.
2. 새 방법으로 우회를 시도했지만 조건 밖에서 성공한 것은 없었고, 정상 손님이 잘못 거절된 순서도 없었다. CI 가 초록이 되면 머지해도 된다.
3. **Kyu 결정 1개(머지와 별개)**: 캐셔가 확인하자마자 초기화를 누르면 포인트는 쌓이고 손님은 적립 화면을 못 볼 수 있다. 캐셔가 손님을 직접 붙일 때도 똑같다.

판정 코멘트: https://github.com/CuriocityDevAi/storeport/pull/576#issuecomment-7668666844 (head `92a06c4`)

## 시도 표
재현 시험 12개(10 + 초기화 2) · 모두 exit 0 · 로컬 임시 DB.

| 시도 | 결과 | 판정 |
|---|---|---|
| **지난 blocker**: A 입력 중 · B 결제 · B 에 캐셔 번호 + 대신 확인 | `not_on_display` · 0 | 막힘 |
| B 의 차례가 온 뒤 손님이 번호 입력 → 대신 확인 | 성공 · 320 | 정상 |
| 계산대 2대가 화면 하나를 번갈아 씀 | 떠 있지 않은 쪽 `not_on_display` · 떠 있는 쪽 성공 | 정상 |
| 주문 보류 중 / 보류 중에 다른 손님이 입력 중 | 둘 다 `not_on_display` · 0 | 막힘 |
| 보류한 주문을 다시 꺼내 화면에 뜸 | 성공 | 정상 |
| 결제 직후 · 번호 없이 | `no_phone_to_confirm` · 0 | 막힘 |
| 결제 직후 · 떠 있는 주문에 캐셔가 번호를 넣고 확인 | 성공 · 320 · 적립 화면 나옴 | 허용된 길 |
| 화면 짝짓기가 끊김 → 다시 짝지은 직후 | `not_on_display` → 성공 · 320 | 정상 |
| 건너뛰고 끝난 옛 주문에 캐셔 번호(화면은 새 장바구니) | `cd_released` · 0 | 막힘 |
| 새 장바구니와 동시에 6번 | 6번 성공 · 320 · 적립 화면 유지 | 정상 |
| 초기화와 동시에 6번 | 6번 거절 · 0 | 막힘 |
| 대신 확인 직후 초기화 | 320 · 화면은 바로 떠남 | nit 1 |
| 손님을 직접 붙인 직후 초기화 | 320 · 화면은 바로 떠남 | nit 1 (같은 결과) |

**정상 손님이 잘못 거절되는가: 없음**
| 순서 | 결과 |
|---|---|
| 번호가 늦게 도착 | 먼저 누르면 `phone_entry_incomplete` · 도착 뒤 성공 |
| 번호를 고쳐 다시 넣음 | 성공 · 고친 번호에만 320 |
| 분할 결제(현금 절반 → POS 신호 재전송 → QR 나머지) | 중간에 성공 · 다 낸 뒤 320 한 번 |

## 성공 조건이 한 곳인가: 그렇다
- 판정: `apps/commerce-core/src/modules/register_session/service.ts:806` `isOnCustomerDisplay`
- 쓰는 곳 2개: 확인 요청 `lib/customer-flow/orchestrator.ts:256` · POS 버튼 목록 `service.ts:838`
- "손님 화면 조회가 준 주문 = 버튼이 있음 = 확인 성공"을 14번 비교했고 모두 같았다.

## 기존 시험 다시 (head `92a06c4`)
| 명령 | 결과 |
|---|---|
| `bash scripts/it.sh m1-1213-q` (동시 6건 = 1건 · 캐셔가 붙인 손님의 적립 화면 · 초기화/다음 손님 거절 포함) | exit 0 · 28/28 |
| `it.sh m1-1213-e` | exit 0 · 34/34 |
| `it.sh cd-occupancy-server` | exit 0 · 15/15 |

- **PR 본문(REQ 5)**: 성공 조건 · 거절 이유 · `actions` 가 코드와 같다.
- **main 합침(REQ 6)**: head 가 최신 main `7f4bde4`(#573 · #574 · #575 포함)를 이미 담고 있고 충돌이 없다. #574 시험과 서버 단위 시험은 M1-1213-S 의 결과(11/11 · 1096 통과)를 썼고 다시 돌리지 않았다.

## nit 2 (다음 일감)
1. **확인 직후 초기화** → Kyu 결정 필요.
   - 확인하는 순간에는 주문이 화면에 떠 있으므로 이번 조건의 구멍은 아니다. 직접 붙이기에서도 같은 일이 나서 이 PR 만 막아서는 닫히지 않는다.
   - 초기화는 "언제든 즉시"가 정해진 규칙이다. 권장: 적립 화면이 뜬 뒤 5초 동안은 초기화를 늦춘다. 대가: 그 5초 동안 다음 손님 화면으로 바로 못 넘어간다.
2. **계산대 2대가 번갈아 쓰면** 먼저 넣은 번호가 새 화면 기록으로 넘어오지 않아 손님이 다시 넣어야 한다. 이 PR 이 바꾼 코드가 아니고, 지난 nit 1 과 같은 원인(`upsertSnapshotLocked` 가 같은 주문의 기록을 또 만듦)이라 같이 고치면 된다.

## POS 버튼 일감이 알아야 할 것
1. 버튼은 `snapshot.order_id` 가 지금 연 주문과 같고 **그리고** `customer_flow.actions` 에 `confirm_for_customer` 가 있을 때만 띄운다. 상태(`confirming`)만 보고 띄우지 않는다.
2. 누를 때 `snapshot_id` 와 `register_session_id` 를 항상 보낸다. `already_confirmed: true` 는 성공으로 다룬다.
3. 거절은 200 에 `ok: false` 로 온다. HTTP 코드만 보면 성공으로 착각한다.
4. 거절되면 화면 상태를 다시 조회해 버튼을 새로 그린다. `not_on_display` 는 차례가 오면 버튼이 다시 나타나고, `cd_released` 는 다시 나타나지 않는다.
5. 거절 이유별 문구 제안:

| 이유 | 캐셔에게 보일 말 | 버튼 |
|---|---|---|
| `not_on_display` | "Not on the customer screen right now." | 숨김 · 차례가 오면 다시 |
| `cd_released` | "This order has left the customer screen." | 내림 |
| `phone_entry_incomplete` | "Customer is still typing." | 숨김 · 다 넣으면 다시 |
| `no_phone_to_confirm` | "No number to confirm." | 숨김 |
| `loyalty_disabled` | "Loyalty is off for this store." | 숨김 |
| `link_failed` + `manager_pin_required` | "Over 10 minutes. Manager PIN needed." | 유지 |
| `link_failed` (그 밖) | "Couldn't add points. Try again." | 유지 |
| 403 · 404 | "Screen changed. Refreshing…" | 다시 조회 |

## Kyu 실기 안내 초안 (POS 버튼 일감이 머지된 뒤)
1. 주문을 결제하고 손님 iPad 에 번호를 넣은 뒤 "Is this you?" 에서 멈춘다. POS 에서 `That's me` 를 누른다 → 손님 화면에 "Points earned!" 와 가린 번호가 나온다.
2. 손님 A 가 번호를 넣는 동안 주문 B 를 연다 → B 에는 `That's me` 버튼이 없다.
3. A 가 끝나고 B 가 손님 화면에 뜬 뒤 번호를 넣는다 → 버튼이 나오고, 누르면 적립된다.
4. "Is this you?" 에서 초기화를 누른다 → 버튼이 사라지고 포인트가 쌓이지 않는다.

## 미검증
- 실제 POS + 손님 iPad.
- CI `heavy-mac-pos`(대기) · `heavy-mac-cd`(실행 중): 15:04 기준. 머지 전에 초록 확인이 필요하다.
- 짝지어져 있지만 꺼진 iPad: 서버가 몰라서 확인이 된다(M1 이 다음 일감으로 적어 둔 것, 다시 재지 않음).
- nit 1 은 이 PR 의 head 에서만 쟀다. main 에서는 돌리지 않았다. 적립 화면이 iPad 에 잠깐이라도 보이는지도 재지 않았다(서버 값만 봄).
- "건너뛴 지 20초" 같은 지난 시간은 실제로 기다리지 않고 저장된 시각을 앞당겨 쟀다.

## 참고
- PR 코드는 고치지 않았다. 시험용 사본은 지웠다.
- 개발/운영 DB · 8093~8098 · 실제 결제사는 쓰지 않았다(결제사는 흉내).
- 로그와 재현 시험: `/private/tmp/claude-501/s/795630999764/scratchpad/` 의 `probe.log` · `z1.log` · `it-m1-1213-q.log` · `it-m1-1213-e.log` · `it-cd-occupancy-server.log` · `zz-o-probe.spec.ts` · `zz-o-z1.spec.ts` (임시 폴더라 재부팅하면 지워질 수 있다)

## 이연 순증감
+1 (새로 미룬 것 1: nit 1 / 끝낸 미룬 것 0). nit 2 는 이미 미룬 지난 nit 1 과 같은 원인이라 새로 세지 않았다.
