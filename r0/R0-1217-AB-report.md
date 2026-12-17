R0-1217-AB · relay #323 APPROVE blocker 0 nit 3 · 본 head 7dc31a0236a46d30108af7f52b3e358b8230beb6

쉬운 말 결론
1. main 에서 빨강이던 "값 빼기" 시험이 이 가지에서 초록이다 (경로 목록 시험 18/18).
2. 시험이 약해지지 않았다 — 확인 줄(단언)은 하나도 안 바뀌었고, 앱의 짝 거절을 일부러 망가뜨리면 바뀐 시험이 빨강으로 잡는다.
3. #318 의 QRIS 헛빨강 고침은 그대로다 — sim-replay --strict 현금 · QRIS 둘 다 초록 · 종료 0.

## PR 리뷰
- 리포 `CuriocityDevAi/curiocity-relay` · PR 323 · head 7dc31a0 (시작 · 리뷰 직전 두 번 확인, 안 바뀜)
- 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/323#pullrequestreview-6384390583 (COMMENTED · commit_id 7dc31a0 · 첫 줄 `판정: APPROVE`)
- `gh pr review --approve` 는 "Can not approve your own pull request" 로 막혀 COMMENT 리뷰로 올림.

## 판단 확인 (REQ 1)
- #318(53dae1ae7): sim/apps/meros-pos-cd/sim.config.json also_see `qris-amount → qris-qr-svg` 에 `after: pos qris-generate-btn`. select.mjs `addAlsoSee` 가 `pressedBy(after, s.n)` 일 때만 짝을 채움. library.mjs:232 `changeAnswer` 는 같은 판정(rec.trace)으로 짝 거절.
- 바뀐 길: n=3 · app=pos · testid=qris-generate-btn → 값이 걸린 3단계에서 pressedBy 참 → 거절. 규칙과 맞음.
- diff +3줄(길 재작성 · 커밋 · push)뿐. 단언(checks 2 · 짝 거절 · 빼기 · checks 1 · spec 에서 qris-amount 빠짐 · 마지막 값 거절) 무변경. WALK · seedAnswers · 앱 · 설정 · 재생기 무변경.

## 실제로 친 명령 · 종료 코드 · 합계 (워크트리 ~/projects/curiocity-relay-wts/R0-1217-AB · own-stack · SIM_* 비움)
| 명령 | 코드 | 종료 | 합계 |
|---|---|---|---|
| `npx playwright test -c scripts/__tests__/sim-flow2-library/playwright.config.mjs -g "값 빼기"` | origin/main c37cbd2 | 1 | 1 failed (`늘 같이 보는 항목` 못 찾음) — 빨강 재현 |
| 같은 설정 전체 | 7dc31a0 | 0 | 18 passed |
| 같은 설정 전체 | origin/main 3688e0c | 1 | 17 passed · 1 failed(값 빼기) |
| `cd sim && npm run test:unit` | 7dc31a0 | 0 | 326 · 문제 0 (바닥 323) |
| `bash scripts/sim-replay.sh --strict --out <scratch>` | 7dc31a0 | 0 | 초록 2(현금 5d94d2010f · QRIS df5b9bb95c) · 빨강 0 · 재생 불가 0 · pos@db6d202 cd@966aa5d |
| 망가뜨리기: library.mjs:232 `rec.trace`→`[]` 후 "값 빼기" (scratch · 즉시 git checkout 으로 되돌림 · 커밋 없음) | 7dc31a0 | 1 | 1 failed (`늘 같이 보는 항목`) — 단언이 회귀를 잡음 |
| `gh pr checks 323` | — | 0 | charter · dup-gate · sim-unit pass |
| `git merge-tree --write-tree origin/main HEAD` | main 3688e0c (9e24dc5 포함) | 0 | 충돌 없음 |
| 합친 트리(로컬 commit-tree 1dd08ec · push 안 함) 전체 ×3 | — | 1 · 1 · 0 | 17+1 실패(폰) · 17+1 실패(진짜 앱 한 바퀴) · 18 passed |
| 합친 트리 `-g "폰:\|값 빼기"` ×2 | — | 0 · 0 | 2 · 2 passed |

로그: /private/tmp/claude-501/s/040710186097/scratchpad/ (main-val.log · br-lib.log · unit.log · replay.log · sab.log · main-lib.log · merged-lib*.log · merged-phone-*.log)

## nit (막지 않음)
1. 합친 트리 전체 실행에서 매번 다른 시험(폰 폭 · 진짜 앱 한 바퀴)이 가끔 빨강 — 둘 다 이 PR 이 안 건드린 시험, 따로/다시 돌리면 초록. 기존 흔들림으로 판단 · 이 PR 원인 아님. 따로 볼 일감 후보.
2. 이 시험의 path.json flow 는 `판매 → 결제 수단 → 현금` 그대로인데 걸은 기록은 QRIS 길 — 글자만 안 맞음.
3. 화면을 연 뒤 길을 다시 커밋·push 하는 방식은 맞게 돌지만 `seedAnswers(page, steps, walk)` 가 더 분명 — 공용 helper 를 건드리니 지금도 괜찮음.

## 미검증
- 없음 (리뷰 범위 항목 전부 돌림). 앱 실기 · Kyu 실기는 범위 밖.

## 이연 순증감
- 새로 미룸 1 (nit 1: 경로 목록 전체 실행 흔들림 조사) − 끝낸 미룸 0 = **+1**
