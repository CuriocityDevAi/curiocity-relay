M0-1219-BW · storeport #706 CHANGES · blocker 1 nit 1 · 본 head 9bf9801f09c47f1a456e30a4757bfebf724f1a6c

## 쉬운 말 결론
1. **거의 된다.** 돈을 다 낸 주문은 이제 검색에서도 Paid 로 나오고, 환불 · 미결제도 기본 목록과 같다. 원인 설명도 코드와 맞다.
2. **새 위험이 하나 생겼다.** 나눠 내기로 60,000 중 20,000 만 받은 주문이 검색에서 "Paid" 로 보인다(전에는 "Not paid"). 직원이 40,000 을 안 받고 물건을 내줄 수 있다.
3. **아직 머지하면 안 된다.** 몇 줄이면 고쳐진다. 고칠 줄을 돌려 보고 리뷰에 적어 두었다.

**Kyu 확인 항목**: POS 주문 검색(고친 뒤 — 다 낸 주문은 Paid, 나눠 내기 도중인 주문은 Partially paid).

리뷰: https://github.com/CuriocityDevAi/storeport/pull/706#pullrequestreview-6434118954
- 올리기 전과 올린 뒤에 리포 · 번호(`storeport/pull/706`)를 확인했다. COMMENT 리뷰이고 첫 줄이 `판정: CHANGES` 다.

## blocker 1 — 일부만 낸 주문이 검색에서 "Paid"
- POS 가 보내는 꼴(`q=<display_id>&stock_location_id=…&limit=50`)로 재현했다. 검색은 `captured` 인데, 같은 주문을 `/admin/pos/draft-orders` 는 `paid_so_far 20000 · remaining 40000` 이라고 한다.
- 까닭: POS 는 낸 몫만큼만 결제 묶음을 만들고, Medusa 함수는 주문 총액을 보지 않는다. 기본 목록은 draft 주문을 내지 않아 이 문제가 없다.
- 제안: draft 주문이고 받은 돈이 총액보다 적으면 `partially_captured`. 넣어 보니 이 주문만 바뀌고 나머지는 그대로였다.

## nit 1
- 단위 시험의 "일부만 받음" 이 POS 가 실제로 만드는 결제 묶음 꼴이 아니어서 위 문제를 못 잡았다.

## 나란히 본 결과 (진짜 서버 · 진짜 DB · 가짜 Xendit)
| 주문 | 기본 목록 | 검색 · main | 검색 · 이 PR |
| --- | --- | --- | --- |
| 현금 · QRIS · Wing | captured | null | captured |
| 전액 환불 (QRIS · 현금) | refunded | null | refunded |
| 일부 반품 (현금 하나 · 현금+QRIS) | partially_refunded | null | partially_refunded |
| void | refunded | 안 봄 | refunded |
| 미결제 | not_paid | null | not_paid |
| QR 만 띄움 (draft) | 안 나옴 | null | not_paid |
| **나눠 내기 첫 몫만 (draft)** | 안 나옴 | null | **captured (틀림)** |

- 손님 이름 · 전화: 응답 칸 이름이 main 과 같고 마스킹 시험이 초록이다.

## 친 명령
| 명령 (`apps/commerce-core`) | 코드 | 종료 코드 | 합계 |
| --- | --- | --- | --- |
| `bash scripts/it.sh m2-1219-bx-orders-list` | PR | 0 | 1 통과 |
| `bash scripts/it.sh pos/orders-list.spec` (마스킹 포함) | PR | 0 | 11 통과 |
| `npx jest … orders-list` (단위) | PR | 0 | 27 통과 |
| 같은 단위 시험 | main 의 route | 1 | 12 실패 · 15 통과 (버그를 잡는다는 뜻) |
| `bash scripts/it.sh zz-review-probe` (내가 쓴 비교 시험) | PR | 0 | 1 통과 · 위 표 |
| 같은 비교 시험 | main 의 route | 1 | 1 실패 (모두 null) |
| 비교 시험 · PR 통합 시험 · 단위 시험 | PR + 제안한 줄 | 0 · 0 · 0 | 1 · 1 · 27 통과 |
| `npx tsc --noEmit -p .` | PR + 제안한 줄 | 0 | 오류 0 |

- 비교 시험은 draft 줄에서 실패하지 않는다(견줄 기본 목록 값이 없음). blocker 는 출력값으로 판정했다.
- 진짜 AI · 진짜 결제 · 진짜 메시지 호출 0. 상시 서버 · 러너 폴더 · PR 가지는 건드리지 않았다. 내가 만든 워크트리 2개는 지웠다.

## 미검증
- **CI**: 09:26 WIB 에 `route` · `markers-and-forbidden` 통과, `changes-filter` · `check` 는 대기 중이었다. 빨강은 없었다.
- POS 화면은 띄우지 않았다. "Paid" 칩은 POS 코드(`toPayState`: `captured` → paid)로 판단했다.
- 전체 시험 묶음은 돌리지 않았다.

## 새 일감이 필요한 것 (이 PR 밖)
- POS 는 전액 환불(`refunded`) 주문을 "Not paid" 칩으로 그린다. 기본 목록과 검색 목록이 같다. 코드로만 봤다(`agilo-medusa-pos-fork` `components/orders/StatusChip.tsx` 의 `toPayState`).

## 이연 순증감
**+1** (새로 미룬 것 1: 위 환불 칩 · 끝낸 것 0)
