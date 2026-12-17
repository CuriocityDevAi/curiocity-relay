R0-1217-AQ · storeport #610 APPROVE · blocker 0 nit 2 · 재현 합계 320(목표 320) · 본 head 0c36a99d813e022abb241869dcc0cb8eb396b5a0

쉬운 말 결론
1. **지난 구멍은 막혔습니다.** 장부 조회가 첫 시도부터 실패한 환불을 늦게 다시 해도 이제 손님은 320 만 냅니다(빚 0). 지난번에는 380 이었습니다. 앞선 리뷰들의 재현도 모두 320 입니다.
2. **새 구멍은 찾지 못했습니다.** 새 순서 7개를 돌렸습니다(도중 죽음 + 조회 실패 + 잔액 증가 · 두 번 연속 실패 · withheld > requested · 같은 ref 재시도 · 미리보기 뒤 잔액 변동). 손님이 적립보다 더 내거나 덜 내는 경우는 없었습니다. 덤으로 이전 head · main 에서 380 · 420 · 540 이던 순서 4개도 320 이 됐습니다.
3. **머지해도 됩니다.** 다만 CI heavy-mac-pos · heavy-mac-cd 둘은 14:53 WIB 에도 pending 입니다. 오케가 초록을 확인한 뒤 머지하면 됩니다.

## PR 리뷰
- 올리기 전 두 번 확인했습니다. 시작할 때와 올리기 직전 모두 `gh repo view` → `CuriocityDevAi/storeport` 였습니다. `gh pr view 610` → `610 0c36a99d813e022abb241869dcc0cb8eb396b5a0 OPEN` 으로, 발부 head 와 같습니다(바뀌지 않음).
- `gh pr review 610 --approve` → exit 1(`Can not approve your own pull request`). 그래서 `gh pr review 610 --comment --body-file …/review.md` → exit 0 으로 올렸습니다.
- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/610#pullrequestreview-6387143398
  - state COMMENTED · commit_id = 본 head · 주소에 `storeport/pull/610` 이 있음 · 본문 첫 줄 `판정: APPROVE` (API 로 다시 읽어 확인)

## 1. 지난 blocker 재현 (32,000 결제 · 적립 320 · 잔액 100 · 덜 돌려준 60)
| 순서 | 0c36a99 | b208290 |
|---|---|---|
| S4 첫 시도 조회 실패 → 잔액 +1,000 → r2 → r1 재시도 | **320** · 빚 0 | 380 |
| S5 첫 시도 조회 실패 → 잔액 +1,000 → r1 재시도 → r2 | **320** · 빚 0 | 380 |
| R0-1217-AI probe (`zz-r0-probe`) | 320 | — |
| AM S1 · S2 · S3 | 320 · 320 · 320 | — |

## 2. 새 순서 scratch (커밋 안 함 · `~/curiocity-live/r0-1217-aq-logs/zz-r0-aq.unit.spec.ts`)
손님 합계 = 덜 돌려준 현금 + 깎은 포인트 + 빚. 비교 열은 recover.ts 만 그 버전으로 바꿔 돌렸고, 돌린 뒤 되돌렸습니다.
| 순서 | 0c36a99 | b208290 | main |
|---|---|---|---|
| N1 (가)(라) 도중 죽음 → 재시도 조회 실패(자리표시) → 잔액↑ → r1 재시도(alreadyWritten) → r2 | 320 | 320 | 320 |
| N2 (나) 첫 시도 실패 → 잔액↑ → 재시도도 실패(basis 되돌림) → r2 → r1 재시도 | 320 | 380 | 380 |
| N3 (나) r1 두 번 연속 실패 → r2(덜 돌려준 160)도 실패 → 잔액↑ → 둘 다 늦게 성공 | 320 | 540 | 540 |
| N4 (다) withheld 200 > requested 160 → 깎지 않음 · 빚 0 (음수 → 0) | 200 (현금만) | 360 | 360 |
| N5 미리보기가 잔액을 못 읽어 160 전부 덜 돌려줌 · 실제 잔액 100 → r2 | 320 | 420 | 420 |
| N6 미리보기 뒤 잔액 100→50 → 빚 50 → r2 | 320 | 320 | 320 |
| N7 (라) 같은 ref 재시도 · 새 미리보기 withheld 0 · 자리표시가 60 기억 | 320 | 380 | 379 |
- 분석: `- withheld` 한 줄은 평소 경로에서 값이 같습니다. withheld 가 미리보기 부족분(requested − 잔액)이므로 toDebit = 잔액이 됩니다. 한 환불에서 손님이 내는 돈은 `max(requested, withheld)` 로, withheld ≤ requested 이면 정확히 requested 입니다. 같은 포인트를 두 번 깎는 경우는 없었습니다. alreadyWritten 경로는 이 줄이 바꾸지 않습니다.

## nit (머지 막지 않음 · 리뷰 본문에 적음)
1. N4: 호출자가 requested 보다 큰 withheld 를 넘기면 넘친 현금(예 40)이 생깁니다. 이 돈은 미리보기 단계에서 이미 나간 돈이라 recover 가 돌려줄 수 없습니다. 미리보기와 실제 사이에 다른 환불이 끼어들 때만 생기고, 이 PR 은 오히려 360 → 200 으로 줄였습니다. 관찰로만 남깁니다.
2. 이 한 줄이 함께 고친 N5(420 → 320) · N7(380 → 320)에는 PR 안 회귀 시험이 없습니다. 후속 일로 시험 2개를 더하길 권합니다.

## 3. 그대로여야 할 것
평소 260 · M0-1217-L 도중 죽음 260 · 조회 실패 단독 320 · 같은 ref max 고침 160 · 미리보기 = 실제는 아래 recover-ledger-guard 17/17 과 preview-recover-restore 4/4 의 해당 시험이 모두 초록입니다. R0-1217-AI 순서 320 은 위 표에 있습니다.

## 4. 실제로 친 명령 (워크트리 `~/curiocity-live/storeport-wts/R0-1217-AQ` · detached 0c36a99 · 로컬 임시 DB · 로그 `~/curiocity-live/r0-1217-aq-logs/`)
| 명령 | 종료 | 합계 | 로그 |
|---|---|---|---|
| `pnpm install --frozen-lockfile --prefer-offline` | 0 | — | install.log |
| `npx jest zz-r0-` (AI probe + AM S1~S5 + AQ N1~N7) | 0 | 13/13 | probe-head.log |
| 같은 AQ 시험 · recover.ts = b208290 / origin/main (되돌림) | 1 / 1 | 위 표 | probe-b208290.log · probe-origin-main.log |
| `npx jest recover-ledger-guard` | 0 | 17/17 | unit-guard.log |
| `npx jest preview-recover-restore` | 0 | 4/4 | unit-preview.log |
| `bash scripts/it.sh m0-1212-i` | 0 | 30/30 | it-m0-1212-i.log |
| `bash scripts/it.sh m1-1217-k` | 0 | 4/4 | it-m1-1217-k.log |
| `bash scripts/it.sh m0-1217-l` | 0 | 2/2 | it-m0-1217-l.log |
| `bash scripts/it.sh refund-recover` | 0 | 30/30 + 6/6 | it-refund-recover.log |
| `pnpm test` (commerce-core · scratch 뺀 상태) | 0 | 95 suites · 1159 passed · 1 skipped | unit-all.log |
| `npx tsc --noEmit` | 0 | 오류 0 | tsc.log |
| `git merge-tree --write-tree origin/main HEAD` (main 167eefc) | 0 | 충돌 없음 · main 은 head 의 조상 | merge-tree.log |
| `gh pr checks 610` (14:48 · 14:53 WIB) | — | check · changes-filter · markers-and-forbidden · route pass · heavy-cloud skipping · heavy-mac-pos · heavy-mac-cd pending | pr-checks.log |
- 워크트리는 깨끗합니다(변경 0줄 · scratch 는 로그 폴더로 옮김). 코드 수정 · 커밋 · push 는 하지 않았습니다.

## 미검증
- CI heavy-mac-pos · heavy-mac-cd: 14:53 WIB 에 pending 이었습니다. 오케가 머지 전에 초록인지 확인해야 합니다.
- 실제 POS · 개발 서버는 쓰지 않았습니다. 잔액 변동 · 조회 실패 순서는 단위 시험 모형에서만 재현했습니다.

## 선택지 · 채택 · 이유
- 선택지: (A) nit 2(N5 · N7 회귀 시험)를 이 PR 에 요구해 CHANGES (B) APPROVE 하고 후속 일로 넘김
- 채택: B. 고정 머리의 blocker 기준 4개(더 냄/덜 받음 · 이중 차감 · 돈 시험 회귀 · CI 빨강)에 해당하는 것이 없습니다. N5 · N7 은 이 PR 이 main 보다 좋아진 경우이고, 시험이 없다는 것은 품질 문제입니다.

## 이연 순증감
- 새로 미룬 것 2(nit 1 관찰 · nit 2 회귀 시험 2개) − 끝낸 미룬 것 1(R0-1217-AM nit 1 · basis 되돌리기, N2 · N3 로 확인) = **+1**
