M2-1219-BW · fork #371 APPROVE · blocker 0 nit 2 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head 51aef9861c7c0d47a7f4c798c2cbd20f9a27a587

## 쉬운 말 결론
1. **정말 된다.** 진짜 storeport 서버에 붙여 보니 온라인 픽업 주문이 POS 목록 · 검색 · 상세에서 "Pickup 12/25 13:00–15:00" 으로 보인다.
2. **전과 같다.** POS 에서 현금으로 판 주문은 "Takeaway" 그대로고, 손님 전화는 가려진 그대로다.
3. **머지해도 된다.** 다만 이 PR 과 별개로, 검색 목록에서는 돈을 낸 주문도 "Not paid" 로 보인다. 돈을 두 번 받을 수 있어 새 일감이 필요하다.

**Kyu 확인 항목**: POS 주문 목록의 픽업 칩.

리뷰: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/371#pullrequestreview-6433853492 (리포 · 번호 다시 확인함 · 같은 계정이라 승인 버튼이 막혀 COMMENT 로 올리고 첫 줄에 `판정: APPROVE`)

## 새 일감이 필요한 것 (이 PR 밖)
- 서버 `/admin/pos/orders-list` 가 `payment_status` 를 `null` 로 준다. Wing 주문과 POS 주문 둘 다 그랬다. 그래서 검색 목록의 칩이 "Not paid" 가 된다. 같은 Wing 주문이 기본 목록에서는 "Paid" 다.
- 고칠 곳은 storeport `apps/commerce-core/src/api/admin/pos/orders-list/route.ts:314` 근처. 원인은 더 파지 않았다.

## nit 2 (머지를 막지 않음)
1. 날짜가 월/일이다. 12월 5일이 "12/05" 로 나와 직원이 5월 12일로 읽을 수 있다. "5 Dec" 꼴을 권한다.
2. 결제된 Wing 주문의 상태 칩이 "Awaiting pickup" 이 아니라 "Pending" 이다. `lib/order-status-label.ts` 가 픽업을 모른다. 전부터 그랬다.

## 확인한 것
| 확인 | 결과 |
| --- | --- |
| `node sim/core/boot/run.mjs --recipe <one-shop 레시피 사본> --ref 6f2507aa` | READY 8486 · 41초 · 끈 뒤 종료 코드 0 |
| `node walk.mjs` (주문 만들기 → POS 화면 걷기) | 종료 코드 0 · 화면 오류 0 · 화면의 바깥 요청 0 |
| Wing 주문 PIM-26C1000 | 목록 · 검색 · 상세 모두 `Pickup 12/25 13:00–15:00` |
| POS 현금 판매 PIM-26C1001 | 목록 `Takeaway` · 서버의 `pickup` 은 null |
| 브라우저 시간대 로스앤젤레스 | 날짜가 하루 밀리지 않음 |
| PR CI | lint · unit-tests · assertions · flow-tests · playwright 통과 · heavy-cloud 와 sim-replay 는 건너뜀 |

- 시험 합계: 기존 시험은 다시 돌리지 않고 CI 초록으로 봤다. 작성자가 적은 단위 시험 수는 1705 통과다(내가 세지 않음).
- 서버는 `ds store on` 대신 같은 레시피의 사본으로 포트 8486 · 8488 에 띄웠다. 상시 서버는 안 건드렸고, 끝난 뒤 모두 내렸다.
- POS 화면은 작성자 폴더의 웹 빌드(`pos-r0/dist`)를 읽기만 했다. 이 PR 의 픽업 코드가 든 것을 확인했다.
- 결제는 가짜 결제사 · 진짜 AI · 진짜 메시지 호출 0.
- 사진(임시 폴더라 지워질 수 있음): `/private/tmp/claude-501/s/454453248808/scratchpad/w/list.png` · `/private/tmp/claude-501/s/454453248808/scratchpad/w/search.png` · `/private/tmp/claude-501/s/454453248808/scratchpad/w/detail.png`

## 미검증
- Wing 화면을 눌러 주문하지는 않았다. Wing 이 쓰는 Store API 로 주문을 만들었다.
- 틀린 꼴의 날짜와 취소된 픽업은 진짜 서버로 보지 않았다. 코드와 PR 의 시험으로만 봤다.
- 실제 태블릿.

## 이연 순증감
**+1** (새로 미룬 것 1: 검색 목록 "Not paid" · 끝낸 것 0)

범용 5항은 설계심 PR 용 점검표라 POS 리포인 이 PR 에는 해당 없음.
