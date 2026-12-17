R0-1217-V · storeport #601 APPROVE blocker 0 nit 3 · 본 head 1f9aa9ac8b5630c5d9d3ee3d548f9f474109e267
- **두 번 빠지던 구멍은 막혔습니다.** 회수 도중 죽은 뒤 다시 회수해도 장부는 320 한 번만 빠집니다(main 은 −320 한 번 더). 고친 코드를 빼거나 망가뜨리면 시험이 모두 빨강입니다.
- **번호를 바꾼 손님의 포인트는 섞이지 않습니다.** 지금 계좌와 지금 적립 시각 이후의 줄만 셉니다. 장부 조회 오류는 삼키지 않고, 오류가 나면 깎지도 기록하지도 않습니다.
- **평소 회수 금액은 그대로입니다.** 남은 드문 경우가 하나 있습니다. 현금을 덜 돌려준 환불(NET)의 회수 도중 죽으면 다음 회수가 그만큼 더 걷습니다(예시 59, main 은 159). PR 본문은 "손님 유리" 라고 썼지만 실제로는 손님 불리 쪽입니다. main 보다 나아서 nit + 후속 권장으로 두었습니다.

## PR 리뷰
- 리포 · PR 을 두 번 확인했습니다: `CuriocityDevAi/storeport` #601, head `1f9aa9ac8b5630c5d9d3ee3d548f9f474109e267` (발부 때와 같음).
- `gh pr review --approve` 는 "Can not approve your own pull request" 로 막혔습니다. 그래서 COMMENT 리뷰로 올렸고, 본문 첫 줄은 `판정: APPROVE`.
- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/601#pullrequestreview-6383389218 (state COMMENTED · commit_id = 본 head · 주소에 `storeport/pull/601` 이 있는 것 확인)

## 실측 (워크트리 `~/curiocity-live/storeport-wts/R0-1217-V` · 로컬 Postgres 임시 DB · 끝나고 워크트리 지움)
| REQ | 명령 | 종료 | 합계 |
|---|---|---|---|
| 1 | `npx jest recover-ledger-guard` (PR) | 0 | 7/7 |
| 1 | `bash scripts/it.sh m1-1217-k` (PR) | 0 | 4/4 |
| 1 | 위 두 시험 · `recover.ts` · `recover-rule.ts` 만 origin/main (커밋 안 함) | 1 / 1 | 단위 6 실패 1 통과 · 통합 4 실패 |
| 2 | `priorRecoverWrites` 가 빈 Map 을 돌려줌 | 1 / 1 | 단위 6 실패 · 통합 4 실패 → 잡음 |
| 3 | 계좌 거르기 뺌 · 적립 시각 거르기 뺌 · 장부 오류 `.catch(()=>[])` | 1 · 1 · 1 | 각각 단위 1 실패 → 모두 잡음 |
| 4 | `it.sh refund-recover` | 0 | 30 + 6 |
| 4 | `it.sh link-earn` | 0 | 7 |
| 4 | `it.sh m0-1212-i` | 0 | 30 |
| 4 | `it.sh loyalty/` 전체 | 1 | 29 묶음 중 28 통과 · 412 통과 1 실패 (`m2-1213-p` POS새손님 → 320 · 적립 표시 줄 · 환불 없음) |
| 4 | `it.sh m2-1213-p` 다시 2번 | 0 · 0 | 11/11 · 11/11 → 흔들리는 시험 · PR 과 관계없음 |
| 4 | `pnpm test` (단위 전체) | 0 | 94 묶음 · 1145 통과 · 1 건너뜀 |
| 4 | `npx tsc --noEmit` | 0 | 오류 0 |
| 5 | `git merge-tree --write-tree origin/main HEAD` (main = 238e8ec #600 · PR 보다 3커밋 앞) | 0 | 충돌 없음 |
| 5 | `gh pr checks 601` | — | 7/7 pass (heavy-cloud pass 46m · 상태만) |
| 4 | 임시 단위 시험: NET 환불(W=60) 회수 도중 죽음 → 나머지 절반 (커밋 안 함 · 지움) | 0 | 안 죽음 260 · PR 319 · main 419 |

로그: `~/curiocity-live/r0-1217-v-logs/` (pr-*, main-*, mut1~4-*, it-*, unit-all, tsc)

## 판정 근거 (REQ 3 · 4)
- 같은 ref 로 다시 회수하면 장부를 다시 깎지 않고 기록만 채웁니다. 빚은 `addDebt` 의 ref unique 덕에 중복이 no-op 입니다. 다른 ref 의 기록 없는 줄은 되살려 `requestedBefore` 에 더합니다. 이 조회는 모두 주문 회수 잠금 안에서 돌아갑니다.
- 번호 변경: 장부 조회는 `account_id = loyalty_earn.account_id` 로 거르고 줄 안에서도 한 번 더 거릅니다. `created_at >= loyalty_earn.at` 조건도 겁니다. 빚은 지금 `customer_id` 로 거릅니다. 단위 시험 1건이 A 계좌 줄과 적립 이전 줄을 모두 빼는지 봅니다. 이 시험은 main 에서도 초록이라, 지키는지는 망가뜨리기 2·3 으로 확인했습니다.
- "남는 한계" 판정: 둘 다 **돈이 잘못 빠지는 쪽**입니다.
  - withheld=0: 되살린 줄의 requested 에서 W 가 빠져 다음 회수가 약 W 를 더 걷습니다(실측 +59).
  - 미리보기: 크게 나오면 NET 환불이 현금을 덜 돌려줍니다(코드를 읽고 계산하면 160 · 숫자 시험은 미검증).

  두 경우 모두 main 이 같거나 더 나쁩니다(회귀 아님). 그래서 blocker 가 아닌 nit 으로 두고 PR 본문을 고쳐 적도록 요청했습니다.
- nit 3: 적립 `at` 이 없는 옛 주문이면 시각 거르기가 꺼져 A→B→A 에서 예전 줄을 셀 수 있습니다(아주 드묾).

## 미검증
- R0-1213-W 하네스 `r0-w-once` 는 다시 돌리지 않았습니다(PR 작성자 로그만 봄).
- 미리보기 과대 → 현금을 덜 돌려주는 금액(160)은 코드를 읽고 계산한 값이고 시험으로 재지 않았습니다.
- 실제 POS · 개발/운영 서버 · Railway · Xendit 는 쓰지 않았습니다.

## 선택지 · 채택 · 이유
- 선택지: (A) withheld 과대 회수를 blocker 로 CHANGES (B) APPROVE + nit + 후속.
- 채택: B.
- 이유: main 보다 엄격히 낫고(159 → 59) 회귀가 없습니다. 장부만으로는 W 를 알 수 없어, 고치려면 쓰는 쪽을 새로 설계해야 하는 범위입니다.

## 이연 순증감
- 새로 미룬 것 2건: ① 회수 장부 줄에 withheld 를 적거나 기록을 먼저 쓰는 방식(write-ahead) ② 미리보기가 `priorRecoverWrites` 를 쓰게 하기.
- 이번에 끝낸 미룬 것 1건: plan.json held order 4 "회수 도중 죽으면 한 번 더 빠짐"의 리뷰.
- 순증감 = **+1**
