M2-1217-T · storeport #605 APPROVE blocker 0 nit 3 · 본 head 9325e82e63bd852de7af1626a6053dcad99ae39b
- **죽어도 더 안 걷습니다.** 현금을 덜 돌려준 환불(NET)의 회수가 도중에 죽은 뒤 나머지를 환불해도, 장부 합계는 260 으로 안 죽은 경우와 같습니다(main 은 319). 고친 줄을 빼면 시험이 빨강이 됩니다.
- **평소 회수는 그대로입니다.** 안 죽은 경우 장부 260 · 미리보기 160 이 main 과 같습니다. 옛 장부 줄 처리는 #601 과 같은 값이고, DB 구조 · 적립 · PIN 은 바뀌지 않았습니다.
- **② 주장은 맞습니다.** main 에서 실측하면 미리보기 부족분 640 · 실제 회수 요구 320 · 덜 돌려준 돈 640 입니다. 손님이 현금 320 을 덜 받습니다. 그 시험이 만드는 상태(포인트 320 되돌림)는 인위적입니다. 하지만 "장부 줄 있음 · 기록 없음"은 실제 도중 죽음 상태라 같은 어긋남이 생깁니다.

## PR 리뷰
- 리포 · PR 을 두 번 확인했습니다: `gh repo view` → `CuriocityDevAi/storeport` · `gh pr view 605` → head `9325e82e63bd852de7af1626a6053dcad99ae39b` · 가지 `M0-1217-L` (발부 때와 같음).
- `gh pr review --approve` 는 "Can not approve your own pull request" 로 막혔습니다. 그래서 COMMENT 리뷰로 올렸고, 본문 첫 줄은 `판정: APPROVE` 입니다.
- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/605#pullrequestreview-6384343270 (state COMMENTED · commit_id = 본 head · 주소에 `storeport/pull/605` 이 있는 것 확인)
- 보충 댓글(heavy-mac-pos pass): https://github.com/CuriocityDevAi/storeport/pull/605#issuecomment-7793513462

## 실측 (워크트리 `~/curiocity-live/storeport-wts/M2-1217-T` = PR head · `M2-1217-T-main` = origin/main f7029a1 · 로컬 Postgres 임시 DB · 끝나고 두 워크트리 지움)
| REQ | 명령 | 종료 | 합계 |
|---|---|---|---|
| 3 | `npx jest recover-ledger-guard` | 0 | 8/8 |
| 3 | `bash scripts/it.sh m0-1217-l` | 0 | 2/2 · `{"base":[260,160],"crash":[260,319]}` |
| 3 | `bash scripts/it.sh m1-1217-k` | 0 | 4/4 |
| 3 | `bash scripts/it.sh refund-recover` | 0 | 30 + 6 |
| 3 | `bash scripts/it.sh link-earn` | 0 | 7/7 |
| 3 | `bash scripts/it.sh m0-1212-i` | 0 | 30/30 |
| 3 | `pnpm test` (commerce-core 단위) | 0 | 94 묶음 · 1146 통과 · 1 건너뜀 |
| 3 | `npx tsc --noEmit` | 0 | 오류 0 |
| 2 | main 코드 + PR 의 m0-1217-l 시험 복사(커밋 안 함) · `it.sh m0-1217-l` | 1 | 1 실패 1 통과 · `{"base":[260,160],"crash":[319,319]}` → 평소 260/160 main 과 같음 |
| 3 | 망가뜨리기: `note: recoverNote(requested, withheld),` 줄 삭제(커밋 안 함 · 되돌림) · `jest recover-ledger-guard` · `it.sh m0-1217-l` | 1 · 1 | 단위 1 실패 7 통과 · 통합 1 실패(crash 319) → 잡음 |
| 4 | ② diff(PR 본문 그대로) 적용(커밋 안 함 · 되돌림) · `tsc` · `it.sh m0-1212-i` · `it.sh m0-1217-l` | 0 · 1 · 0 | tsc 0 · 29/30(부족분 기대 640 · 실제 320) · 2/2 `{"crash":[260,160]}` |
| 4 | main 코드 · m0-1212-i 에 탐침 로그 3줄(커밋 안 함) · `it.sh m0-1212-i` | 0 | 30/30 · 미리보기 부족분 640 · 실제 entries 끝 `requested 320 · recovered 0 · withheld 640` |
| 3 | `git merge-tree --write-tree origin/main HEAD` (main f7029a1) | 0 | 충돌 없음 |
| 3 | `gh pr checks 605` | — | 6 pass · heavy-cloud skipping · heavy-mac-pos pass 40m50s(리뷰 올린 직후 끝남 · 보충 댓글) |

로그: `~/curiocity-live/m2-1217-t-logs/` (unit-guard, it-*, unit-all, tsc, main-it-*, mut-*, fix2-*, fix2.patch, review.md)

## 판정 근거 (REQ 1 · 2)
- note `refund_recover requested=R withheld=W` 는 `recover.ts` 안에서만 쓰고 읽습니다. store_credit 거래 note 를 파싱하거나 화면에 보여 주는 코드는 `apps/commerce-core/src` · `apps/anchor/src` · `apps/wing` 에 없습니다(grep). 빚 줄 `meta` 는 기존 json 칸이고, `refund_shortfall` 빚을 쓰는 곳은 recover.ts 하나뿐입니다.
- 옛 줄(note · meta 없음)은 `requested = recovered + debt` · `uncollected = debt` · `withheld 0` 입니다. #601 과 같은 값입니다.
- `restoreUnrecordedRecovers` 로 빼낸 뒤에도 순서(멱등 검사 → 되살리기 → returned 계산)와 `entries` 배열 동일성이 유지됩니다. FULL 환불(withheld 0)은 되살린 withheld 0 이라 결과가 같습니다.
- nit 1: 머리 주석의 "미리보기도 같은 되살리기를 거친다"는 ② 를 뺀 지금은 맞지 않습니다.
- nit 2: `noteFromMeta` 가 `requested: null` 을 0 으로 읽습니다. 지금 쓰는 곳은 항상 숫자라 실제로 생기지는 않습니다.
- nit 3: 장부를 깎은 뒤 빚 쓰기 전에 죽으면 빠진 빚 줄은 다시 만들지 않습니다. 손님 유리 · main 과 같음 · 기록용입니다.

## ② 결론 (오케 다음 발부용)
- 빨강 원인: m0-1212-i "회수 기록이 없는 주문" 시험이 기록만 지우고 회수 장부 줄은 남깁니다. ② 를 넣으면 미리보기가 그 줄을 되살려 부족분이 640 → 320 이 되고, 그 시험의 기대값 640 과 어긋납니다.
- 그 시험이 거둔 320 을 `reference_id:"test"` 로 되돌려 주는 것은 실제로는 없는 상태입니다. 하지만 "장부 줄 있음 · 기록 없음"은 M1-1217-K 의 실제 도중 죽음 상태이고, main 에서 미리보기(기록만 봄)와 실제 회수(장부 줄을 셈)가 어긋납니다. NET 이면 손님이 현금을 덜 받습니다(실측 320).
- 후속 권장: 그 시험의 재현에서 장부 줄도 지우거나 기대 부족분을 320 으로 바꾸고, PR 본문 ② diff 를 넣으면 됩니다. diff 를 넣고 돌린 결과는 m0-1217-l crash `[260,160]` 으로 미리보기 = 실제입니다.

## 미검증
- 실제 POS · 개발 서버 · Railway · Xendit 는 쓰지 않았습니다.
- `it.sh loyalty/` 전체 묶음은 돌리지 않았습니다(지정된 5묶음만).

## 선택지 · 채택 · 이유
- 선택지: (A) ② 가 빠진 것과 주석 불일치를 CHANGES 로 (B) APPROVE + nit.
- 채택: B. ② 는 발부가 blocker 에서 뺐습니다. 주석 · meta 파싱은 돈에 영향이 없고, 지정 blocker(과다 · 과소 회수 · 평소 금액 · 옛 줄 · DB · 적립 · PIN · 회귀)는 모두 해당 없음을 실측했습니다.

## 이연 순증감
- 이번에 끝낸 미룬 것 0건 (리뷰만 · 대상 이연 ① 의 종결은 머지 때 셈).
- 이번에 새로 미룬 것 0건 (nit 1 은 이미 미룬 ② 후속에 포함 · nit 2·3 은 기록용).
- 순증감 = **0**
