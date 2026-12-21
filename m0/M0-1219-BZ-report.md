M0-1219-BZ · storeport #706 APPROVE · blocker 0 nit 0 · 본 head 4c6a465d87b46c01ea20f2326dab26424030fa1e

## 쉬운 말 결론
1. **된다.** 60,000 중 20,000 만 받은 주문은 이제 검색에서 "Paid" 가 아니라 "Partially paid" 값으로 나온다.
2. **다른 주문은 전과 같다.** 다 낸 주문은 Paid 그대로이고, 환불이 섞인 주문도 맞다. 진짜 서버와 DB 로 확인했다.
3. **머지해도 된다. 단, CI `heavy-mac-pos` 가 초록이 된 뒤에.** 10:48 WIB 에 아직 도는 중이었다. 나머지 CI 는 초록이거나 건너뜀이다.

**Kyu 확인 항목**: POS 주문 검색(다 낸 주문은 Paid, 나눠 내기 도중인 주문은 Partially paid).

리뷰: https://github.com/CuriocityDevAi/storeport/pull/706#pullrequestreview-6434597960
- 올리기 전과 올린 뒤에 리포 · 번호(`storeport/pull/706`)와 head 를 확인했다. 같은 계정이라 승인이 막혀 COMMENT 리뷰로 올렸고, 첫 줄이 `판정: APPROVE` 다.

## [REQ] 결과
1. **지난 재현**: 현금 20,000/60,000 draft 를 POS 요청 꼴로 검색했다. 리뷰 때 코드는 `captured`, 지금은 `partially_captured`. 같은 주문의 `/admin/pos/draft-orders` 는 `paid_so_far 20000 · remaining 40000` 이다.
2. **POS 칩**: PR 본문이 맞다. POS `origin/master`(`fecc9570`)의 `toPayState` 는 `partially_captured` 를 `partially_paid`("Partially paid")로 그린다. 코드로만 봤다.

## 다시 본 값
| 주문 | 리뷰 때 | 지금 | 기본 목록 |
| --- | --- | --- | --- |
| **현금 20,000 / 60,000 (draft)** | captured | **partially_captured** | 안 나옴 |
| QRIS 20,000 / 60,000 (draft) | captured | partially_captured | 안 나옴 |
| 현금 59,999 / 60,000 (draft) | captured | partially_captured | 안 나옴 |
| 봉사료·세금 포함 69,300 중 60,000 (draft) | captured | partially_captured | 안 나옴 |
| 현금 20,000 뒤 40,000 QR 취소 (draft) | partially_captured | partially_captured | 안 나옴 |
| 60,000 QR 취소 · 받은 돈 없음 (draft) | not_paid | not_paid | 안 나옴 |
| 69,300 다 받았지만 draft 로 남음 | captured | captured | 안 나옴 |
| 다 받음 (나눠서 · 한 번에 · QR 취소 뒤 현금) | captured | captured | captured |
| 20,000 받고 5,000 환불 (draft) | partially_refunded | partially_refunded | 안 나옴 |
| 그 뒤 40,000 을 더 받음 | partially_refunded | partially_refunded | partially_refunded |
| 20,000 받고 20,000 환불 (draft) | refunded | refunded | 안 나옴 |

## 친 명령 (`apps/commerce-core`)
| 명령 | 코드 | 종료 코드 | 합계 |
| --- | --- | --- | --- |
| `bash scripts/it.sh m2-1219-bx-orders-list` | PR | 0 | 1 통과 |
| `bash scripts/it.sh pos/orders-list.spec` | PR | 0 | 11 통과 |
| `TEST_TYPE=unit npx jest orders-list` | PR | 0 | 34 통과 |
| `npx tsc --noEmit -p .` | PR | 0 | 오류 0 |
| `bash scripts/it.sh zz-review-probe` (내가 쓴 시험 · 위 표) | PR | 0 | 1 통과 |
| 같은 시험 | 리뷰 때 route (`9bf9801f`) | 1 | 1 실패 (옛 문제를 잡는다는 뜻) |

- 진짜 AI · 진짜 결제 · 진짜 메시지 호출 0 (Xendit 은 가짜 응답). 상시 서버 · 러너 폴더 · PR 가지는 건드리지 않았다. 내가 만든 시험 파일과 워크트리는 지웠다.

## 남는 위험 (이 PR 밖 · 막지 않음)
- **예약 주문은 계약금만 받아도 "Paid"** 다. 기본 목록은 전부터 그렇고, 이 PR 뒤에는 검색도 "Not paid" 대신 "Paid" 가 된다.
- 계약금 비율(`dp_percent`)의 기본값이 100 이라, 매장이 100 보다 낮게 정했을 때만 생긴다. 실제 매장 설정값은 보지 않았다.
- M2-1219-BY 리포트의 "다음 일감 1" 로 이미 적혀 있다.

## 미검증
- `heavy-mac-pos` 결과 (10:48 WIB 에 도는 중).
- POS 화면 (칩은 코드로만 봤다).
- 예약 주문 계약금 값은 PR 본문과 코드로 봤고 다시 돌리지 않았다.
- 전체 시험 묶음은 돌리지 않았다.

## 이연 순증감
**0** (새로 미룬 것 0 · 끝낸 미룬 것 0)
