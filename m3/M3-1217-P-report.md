M3-1217-P · relay #337 고침 1 · blocker 풀림 1/1 · 망가뜨리기 3/3 빨강 · 반복 0/20 실패 · 새 head c31b11e67c714049c54e3cc87571e2019ce59260

쉬운 말 결론
1. "다시 해 보기"를 버튼 누르는 한 줄로만 좁혔다. 막힘이 딱 한 번 뚫리는 고장을 다시 넣어 보니 예전 시험은 초록(가림)이었고 새 시험은 빨강이다.
2. 계속 뚫리는 고장 2개(대기가 안 풀림 · 버튼이 켜짐)도 빨강이고, 고장이 없으면 초록이다.
3. 흔들림은 20번 중 0번 실패, 같은 확인을 쓰는 다른 시험 3개도 30번 중 0번, 전체 103개 초록이다. CI 3개 통과. 머지는 R0 승인 뒤 오케가 한다.

- 시작 head 확인: `841b1f3c5b83abc426ce7ef371f4d0262816d7b9` 와 같았음.
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/337 (같은 PR · 가지 `M3-1217-O` 에 커밋 1개 더함 · 새 PR 없음) · 본문 끝에 "고침 1 (M1-1217-W)" 절 추가.
- 작업 worktree: `~/projects/curiocity-relay-wts/M3-1217-P` (로컬 가지 `M3-1217-P-work` → `origin M3-1217-O` 로 push). 러너 폴더 · 실채널 · 8094/8095 쓰기 없음. e2e 는 own-stack 만.

## 바뀐 것
- `scripts/__tests__/sim-flow/flow.e2e.spec.mjs` 1개만(+6 −5 · main 대비 +6 −2).
  - `expectBlocked`: `await expect(() => passButton(page).click({ force: true, timeout: 2_000 })).toPass({ timeout: 10_000 })` — 다시 해 보는 건 이 한 줄뿐. `approvalPosts` 리스너 · `before = walkNow` 는 함수 처음에 한 번, 비교는 끝에 한 번.
  - 시험 '⌘A 로 승인을 걸어 둔 뒤 틀림을 달면 대기가 풀린다': 바깥 `toPass` 걷어 내고 `await expectBlocked(page)` 로 되돌림.
- 선택지 A(클릭 한 줄만 다시) / B(시험에서 기준을 toPass 밖으로). A 채택 — 다른 3 시험 · `finish` 의 같은 겹침도 같이 풀리고 nit 2 도 없어짐.

## 실제로 친 명령 · 종료 코드 · 합계
로그: /private/tmp/claude-501/s/592540692387/scratchpad/p/*.log
| 명령 | 종료 | 합계 |
|---|---|---|
| `npx playwright test -c scripts/__tests__/sim-flow -g "⌘A 로 승인을 걸어 둔 뒤"` (고장 없음) | 0 | 1 passed (5.8s) |
| `… -g "⌘A 로 승인을 걸어 둔 뒤" --repeat-each=20` | 0 | 20 passed · 실패 0/20 (4.0m) |
| `… -g "틀림 말풍선 → 통과 비활성\|경로를 끝낸 뒤에 단 틀림" --repeat-each=10` | 0 | 30 passed · 실패 0/30 (4.5m) |
| `npx playwright test -c scripts/__tests__/sim-flow` | 0 | 103 passed (14.1m) |
| `bash scripts/sim-charter-check.sh --mode report` | 0 | PR 36 · main(dc064eeeb) 36 · 증가 0 |
| `git merge-tree --write-tree origin/main HEAD` | 0 | 충돌 없음 |
| `gh pr checks 337` | 0 | charter · dup-gate · sim-unit pass |

## 망가뜨리기 (scratch worktree `M3-1217-P-break` · 커밋 안 함 · 끝나고 지움)
| 망가뜨린 것 | 새 시험 | 고치기 전 시험(841b1f3c5) |
|---|---|---|
| ① 틀림 달아도 대기 안 풀림(`app.js` render 의 armed 풀기 주석) | 빨강 EXIT 1 (armed toBeNull · 371줄) | — |
| ③ 틀림 있어도 [통과로 종료] 켜짐(`flow.js` disabled 끔 + `openUnsentApproveConfirm` 가드 끔) | 빨강 EXIT 1 (toBeDisabled) | — |
| ④ 첫 Enter 한 번만 막힘 뚫림(Enter 처리에서 한 번만 가드 우회 → `openUnsentApproveConfirm`) | 빨강 EXIT 1 (unsent-confirm 개수 · 20.7s) | 초록 EXIT 0 (21.4s) = W 가 본 가림 재현 |
- 참고: 처음엔 ④를 `openUnsentApproveConfirm` 가드 첫 호출만 건너뛰는 식으로 넣었는데, 막힌 상태에선 Enter 가 armed 없이 그 함수에 닿지 않아 고장이 실제로 안 일어났다(초록). Enter 처리에서 한 번 뚫는 식으로 다시 넣어 위 결과를 얻음. W 의 정확한 패치는 리포트에 없어 같은 뜻으로 다시 만든 것.

## nit · 범위 밖
- nit 1 (sim-flow config `trace: 'retain-on-failure'`): 설정 파일이 범위 밖이라 이연.
- nit 2 (리스너가 시도마다 쌓임): 이번 고침으로 풀림(리스너는 `expectBlocked` 호출마다 한 번).
- n2 (CI e2e 잡 · 러너 B/A): 범위 아님 · Kyu 결정 K-1217-23 대기.
- 미검증: CPU 부하를 따로 건 반복(이번 반복은 부하 없이 순서대로 돌림).

## 이연 순증감: 0
- 새로 미룸 1: nit 1 (실패 trace 보존). 끝낸 미룸 1: M1-1217-W 의 blocker 1(toPass 가 한 번 새는 고장을 가림). W 가 이미 nit 1 을 이연으로 셌으므로 허브 전체로는 새로 늘지 않음.
