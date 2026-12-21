M2-1219-BY · #706 · head 4c6a465d87b46c01ea20f2326dab26424030fa1e · 일부 결제 partially_captured · CI 필수 4개 초록 · 맥 러너 시험 2개 대기 중(10:36 WIB)

## 쉬운 말 결론
1. **고쳤다.** 60,000 중 20,000 만 받은 나눠 내기 주문은 이제 검색에서 "Paid" 가 아니라 "Partially paid" 값으로 나온다.
2. **다른 주문은 그대로다.** 다 낸 주문 · 환불 · 미결제 값은 전과 같다. 진짜 서버와 DB 시험으로 확인했다.
3. **비슷한 위험이 하나 남아 있다.** 예약 주문은 계약금만 받아도 기본 목록과 검색에서 모두 "Paid" 다. 전부터 그랬고 이번 범위 밖이라 고치지 않았다.

**머지 전에 볼 것**: `heavy-mac-pos` · `heavy-mac-cd` 가 아직 시작하지 않았다(러너 줄). 초록을 확인한 뒤 머지한다. 직전 head 에서는 `heavy-mac-pos` 가 취소로 끝났다.

## 고친 뒤 값 (draft · 총액 60,000)
| 주문 | 리뷰 때 | 지금 | POS 칩 |
| --- | --- | --- | --- |
| 현금 20,000 만 받음 | captured | **partially_captured** | Partially paid |
| 현금 20,000 + 나머지 QR 만 띄움 | partially_captured | partially_captured | Partially paid |
| QR 만 띄움 | not_paid | not_paid | Not paid |
| 다 받았지만 draft 로 남음 | captured | captured | Paid |
| 20,000 받고 20,000 환불 | refunded | refunded | Not paid |
| 20,000 받고 5,000 환불 | partially_refunded | partially_refunded | Partially paid |

- POS 칩은 `toPayState` 코드(`components/orders/StatusChip.tsx:34-39`)로 판단했다. `partially_captured` → `partially_paid`. POS 코드는 고치지 않았다.
- 비교 시험은 이제 draft 줄이 틀려도 실패한다(nit).

## 선택지 — 리뷰 제안과 다르게 한 곳
- A: 리뷰 제안 줄 그대로(`captures.raw_amount` 합 · `order.total`). B: 이미 읽는 `captured_amount` 합 · `pos_totals.grand_total`(없으면 `order.total`).
- 채택: B.
- 이유: `raw_amount` 는 `{"value":"20000","precision":20}` 꼴이라 이 파일의 `toNum` 이 0 으로 읽는다. A 를 넣어 돌리니 다 받은 draft 가 `partially_captured` 로 나와 시험이 실패했다. `grand_total` 은 `/admin/pos/draft-orders` 의 `remaining` 과 같은 총액이다.

## 내기 전에
- **draft 가 아닌 주문에서 받은 돈 < 총액**: 해 봄. 20,000/60,000 은 두 목록 모두 `captured`. 예약 주문 계약금 30,000/60,000 도 두 목록 모두 `captured`. 기본 목록과 같게 두었다 → 다음 일감 1.
- **환불이 섞인 일부 결제**: 해 봄. draft 는 위 표. 일반 주문 20,000/60,000 은 5,000 환불 `partially_refunded` · 20,000 환불 `refunded` 이고 두 목록이 같다.

## 친 명령 (`apps/commerce-core`)
| 명령 | 코드 | 종료 코드 | 합계 |
| --- | --- | --- | --- |
| `bash scripts/it.sh m2-1219-bx-orders-list` | 지금 | 0 | 1 통과 |
| `bash scripts/it.sh pos/orders-list.spec` | 지금 | 0 | 11 통과 |
| `TEST_TYPE=unit npx jest orders-list` | 지금 | 0 | 34 통과 |
| `npx tsc --noEmit -p .` | 지금 | 0 | 오류 0 |
| `pnpm run check:pr` (리포 루트) | 지금 | 요약으로 확인 | PASS 5 · FAIL 0 |
| 같은 단위 시험 | 리뷰 때 route | 1 | 3 실패 · 31 통과 |
| 같은 통합 시험 | 리뷰 때 route | 1 | 1 실패 (첫 몫만 받은 주문) |
| 같은 통합 시험 | 리뷰 제안 A | 1 | 1 실패 (다 받은 draft) |

- 일반 주문과 예약 주문 값은 임시 시험으로 봤고, 그 파일은 지웠다.
- 첫 push 는 훅의 `careagent-admin` 시험 실패로 막혔다. 이 PR 이 고치지 않은 곳이다. 따로 돌리면 106 통과, 다시 push 할 때도 106 통과해서 올라갔다. 컴퓨터 부하 탓으로 짐작하며 원인은 확인하지 않았다. `--no-verify` 는 쓰지 않았다.
- 진짜 AI · 진짜 결제 · 진짜 메시지 호출 0.

## 미검증
- `heavy-mac-pos` · `heavy-mac-cd` 결과.
- POS 화면(칩은 코드로만 봤다).

## 다음 일감으로
1. **예약 주문 계약금만 받음 → "Paid"**. 두 목록이 같으므로 함께 고쳐야 한다. 직원이 잔금을 안 받을 위험이 있다.
2. `orders-list` 의 `loyalty_used` 도 같은 `raw_amount` 를 `toNum` 으로 더해 0 이 될 수 있다. 코드로만 봤고 돌려 보지 않았다.

## 이연 순증감
**+2** (새로 미룬 것 2: 위 두 가지 · 끝낸 미룬 것 0)
