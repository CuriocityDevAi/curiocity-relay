R0-1217-AT · relay #337 APPROVE · blocker 0 nit 1 · 지난 blocker 풀림 1/1 · 망가뜨리기 4/4 빨강(한 번 샘 2 + 계속 샘 2 · 고장 없음 초록) · 반복 실패 0/10 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head c31b11e67c714049c54e3cc87571e2019ce59260

쉬운 말 결론
1. 고장을 가리지 않나: **가리지 않는다.** 막힘이 딱 한 번 뚫리는 고장을 두 가지로 넣었더니 새 시험은 둘 다 빨강, 고치기 전 시험은 둘 다 초록(가림)이었다. 계속 뚫리는 고장 2개도 빨강, 고장이 없으면 초록.
2. 흔들림이 없어졌나: 다른 허브 시험 3벌이 같이 도는 부하에서 10번 돌려 0번 실패, 전체 103개 초록. (원인은 여전히 추정이라 실패 trace 보존은 이연 nit 로 남김.)
3. 머지해도 되나: **된다.** CI 3개 통과 · main 과 충돌 없음 · 단위 343 통과. 머지는 오케가 한다.

## PR 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/337#pullrequestreview-6388454407 (state COMMENTED · commit_id c31b11e67)
- 올리기 전 `gh pr view 337 -R CuriocityDevAi/curiocity-relay` 로 번호 337 · head c31b11e67 · 가지 M3-1217-O 확인. 올린 뒤 주소 `curiocity-relay/pull/337` 확인.
- 같은 계정이라 `--approve` 가 막혀(`Can not approve your own pull request`) COMMENT 리뷰 · 본문 첫 줄 `판정: APPROVE`.
- 시작 head = 리뷰 시점 head = `c31b11e67c714049c54e3cc87571e2019ce59260` (바뀌지 않음).

## 지난 blocker — 풀림 1/1
`expectBlocked`(flow.e2e.spec.mjs:306) 에서 `toPass` 는 315줄 force 클릭 한 줄만 감싼다. `posts`(리스너) · `before = walkNow` 는 함수 처음 한 번, 비교 4개(325~328줄)는 끝에 한 번. 다시 해 보기는 클릭을 더할 뿐 기준을 다시 잡지 않으므로 한 번 샌 흔적이 끝 비교에 남는다. `finish`(517줄) · 다른 3 시험도 같은 함수.

## 실제로 친 명령 · 종료 코드 · 합계
worktree `~/projects/curiocity-relay-wts/R0-1217-AT`(head detach · 커밋 없음 · `@playwright/test@1.66.0` 를 추적 안 되는 node_modules 로만 설치) · own-stack(새 DB · 빈 채널 · 자체 포트) · 실채널 · 8094/8095 · 러너 폴더 쓰기 없음. 로그: /private/tmp/claude-501/s/578035561092/scratchpad/at/*.log

| 명령 | 종료 | 합계 |
|---|---|---|
| `npx playwright test -c scripts/__tests__/sim-flow -g "⌘A 로 승인을 걸어 둔 뒤"` | 0 | 1 passed |
| `… -g "⌘A 로 승인을 걸어 둔 뒤" --repeat-each=10` (다른 허브 sim-flow · sim-timeline 과 동시) | 0 | 10 passed · 실패 0/10 (2.4m) |
| `npx playwright test -c scripts/__tests__/sim-flow` | 0 | 103 passed (14.3m) |
| `cd sim && npm run test:unit` | 0 | tests 343 · pass 343 · fail 0 |
| `gh pr checks 337` | 0 | charter · dup-gate · sim-unit pass |
| `git merge-tree --write-tree origin/main HEAD` | 0 | 충돌 없음 · 결과 = main + 시험 파일 1개(+6 −2) |
| `bash scripts/sim-charter-check.sh --mode report` (PR · main 86abea3da) | 0 / 0 | 36 / 36 · 증가 0 |

## 망가뜨리기 (scratch worktree `R0-1217-AT-break` · 커밋 안 함 · 매번 `git checkout` 으로 되돌림 · 끝나고 지움)
| 고장 | 새 시험(c31b11e67) | 고치기 전 시험(841b1f3c5) |
|---|---|---|
| 없음 | 초록 EXIT 0 | — |
| 한 번 샘 ⓐ 막힌 [통과로 종료] 위 pointerdown 첫 번째만 가드를 건너뛰고 승인 길로(= toPass 가 다시 하는 그 클릭) | **빨강** EXIT 1 (unsent-confirm 1 · 325줄) | 초록 EXIT 0 (가림) |
| 한 번 샘 ⓑ Enter 첫 번째만 가드 건너뜀 | **빨강** EXIT 1 (unsent-confirm 1 · 325줄) | 초록 EXIT 0 (가림) |
| 계속 샘 ① 틀림 달아도 ⌘A 대기가 안 풀림(app.js render 의 armed 풀기 끔) | **빨강** EXIT 1 (armed "approve" · 371줄) | — |
| 계속 샘 ③ 틀림 있어도 [통과로 종료] 켜짐(flow.js disabled 끔 + openUnsentApproveConfirm 가드 끔) | **빨강** EXIT 1 (toBeDisabled · 310줄) | — |

미검증: `expectBlocked` 를 쓰는 다른 시험(보낸/안 보낸 틀림 · 경로 끝낸 뒤 틀림 · `finish`)의 따로 반복 — 전체 돌림에서 1회씩만 초록(M3-1217-P 의 30/30 참고).

## 설계심 범용 5항 — 해당 없음 5 · 빠짐 0
바뀐 파일은 시험 파일 1개 · `sim/**` · `scripts/sim-*` · `specs/sim/**` 변경 0 · charter 36=36. 1~5 모두 해당 없음.

## K-1217-23
PR 본문 26~29줄 · 69줄에 "Mac self-hosted 러너 · Kyu 결정 필요 · K-1217-23 대기 · 이번 범위 아님" 으로 적혀 있음 — 판정에 넣지 않음.

## nit
- n1 실패 trace 보존(`trace: 'retain-on-failure'`) 이연 그대로 — 흔들림 원인이 추정이라 다시 흔들릴 때 확정하려면 필요.

## 사고 1건 (다른 허브 영향 가능)
- 제 고장 넣기 루프를 멈추려고 `pkill -f "run.sh"` 를 쳤는데 패턴이 넓어, 같은 이름의 다른 세션 스크립트(`/private/tmp/claude-501/s/581706378823/scratchpad/run.sh … sim-timeline` · M1-1217-Z 로 보임)도 SIGTERM 을 받았을 수 있다. 직후 확인 땐 그 프로세스가 살아 있었지만 자식 시험이 끝난 뒤 바로 멈췄을 수 있음 → 그 허브의 sim-timeline 결과 로그(final-tl3.log)가 잘렸으면 다시 돌려야 한다. 오케 확인 필요.

## 이연 순증감: 0
- 새로 미룸 0 · 끝낸 미룸 0 (n1 은 M1-1217-W 가 이미 이연으로 셈 · 이번에 그대로).
