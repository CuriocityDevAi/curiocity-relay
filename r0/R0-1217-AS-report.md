R0-1217-AS · relay #333 APPROVE · blocker 0 nit 3 · 지난 blocker 풀림 1/1 · 범용 5항 통과 3/해당 없음 2 (빠짐 0) · 본 head d358cbdce1fc10df7223b7931e07294324609805

쉬운 말 결론
1. 레인(화면 줄)이 3개인 앱에서도 맞다. 레인 3개, 그리고 견본 앱을 포함한 모든 앱 설정으로 "어디" 문구 · 💬N · 단계 사진 시험이 돈다(33/33). 일부러 레인 2개만 보게 망가뜨리면 시험이 빨강이 된다.
2. 기존 동작은 안 깨졌다. sim-flow 103개는 첫 회에 모두 초록이었고 흔들림도 없었다. popover · sidebar · timeline-select · 단위 403개도 모두 초록이다.
3. E 접수 상태 줄도 그대로다. intake 시험(단위 27 · e2e 2)이 초록이고 CI 3개도 초록이다. 머지해도 된다. 같은 계정이라 승인 버튼은 막혔고, COMMENT 리뷰 첫 줄에 "판정: APPROVE"로 적었다.

- 막힘: 없음
- PR 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/333#pullrequestreview-6387960367 (COMMENTED · 첫 줄 "판정: APPROVE" · commit d358cbdce1fc · 올리기 전에 리포 이름과 PR 번호를 2회 확인 · 올린 뒤 주소에 curiocity-relay/pull/333 확인)
- 시작 head: d358cbdce1fc10df7223b7931e07294324609805 (지시와 같음 · 리뷰를 올리기 직전에 다시 확인해도 같았음)

## REQ 결과
1. 지난 blocker → 풀림. target-kinds.test.mjs 가 레인 3개 LAYOUTS(이름 없는 3개 + sim/apps/*/sim.config.json 전부 · sample-toy · meros-pos-cd)로 돈다. 망가뜨리기는 scratch worktree 에서 했고 커밋하지 않았다. flow.js whereOf 를 `apps.slice(0,2).map` 으로 바꾸니 exit 1 · 30 pass / 3 fail 이었다.
2. nit 1 → 풀림(e2e 가 레인 id 를 config.apps 에서, 라벨을 laneLabel 로 읽음). nit 3 → 풀림(tlActionTarget 이 batch 를 받으면 steps 를 붙이고, boxBubbleCount · timelineStepShot 이 tlActionSteps 를 씀).
3. main 맞춤 → 문제 없음. index.html 에 intake.css · timeline-select.css · intake.js 가 모두 있다. 돈 시험 403 = floor 403 이고, intake 단위 27/27 · sim-flow2-intake 2 passed 다.
4. 범용 5항
   1. intake app 필드: 해당 없음 (intake 쓰는 쪽을 건드리지 않음)
   2. 레인 수 무관: 통과
   3. whereOf 레인 3개: 통과 (sample-toy 포함)
   4. 단계 사진 레인 무관: 통과 (timelineStepShot(targets) · 키 n:app)
   5. 앱 이름 · 경로 금지: 해당 없음 (새 코어에 앱 이름을 넣지 않음 · 헌장 36 = main 36)
5. 시험 → 아래 표. 모두 초록이다.

## nit 3
1. e2e 시험 제목과 주석에 "POS" · "손님" 글자가 남아 있다. 단언 비교는 laneLabel 로 한다.
2. #332 와 sim-unit-floor.txt · index.html 이 각 1줄씩 텍스트 충돌한다(merge-tree exit 1). 늦게 머지되는 쪽이 맞춘다. origin/main 과는 충돌이 없다.
3. e2e 는 레인 2개 앱으로만 돈다. 레인 3개는 단위 시험이 덮는다. sample-toy 로 e2e 를 돌리는 일은 이연한다.

## 실제로 친 명령 · 종료 코드 · 합계 (worktree ~/projects/curiocity-relay-wts/R0-1217-AS · head detach · own-stack · 8094/8095 · 실채널 · 러너 폴더 · Air 에 쓰기 없음)
| 명령 | exit | 결과 |
|---|---|---|
| cd sim && npm run test:unit | 0 | 파일 38 · 돈 시험 403 · 바닥 403 · 문제 0 |
| node --test sim/core/shell/__tests__/target-kinds.test.mjs | 0 | 33/33 |
| 같은 명령 · 망가뜨리기(scratch) | 1 | 30 pass · 3 fail |
| node --test intake-status · intake · serve-intake | 0 | 27/27 |
| npx playwright test -c scripts/__tests__/sim-flow2-intake | 0 | 2 passed |
| … -c sim-flow2-timeline-select | 0 | 3 passed |
| … -c sim-flow2-popover | 0 | 6 passed |
| … -c sim-flow2-sidebar | 0 | 8 passed |
| … -c sim-flow | 0 | 103 passed (14.2m) · 첫 회 · ⌘A 흔들림 없음 → 재돌림 불필요 |
| bash scripts/sim-charter-check.sh --mode report (PR / main) | - | TOTAL 36 / 36 |
| git merge-tree --write-tree origin/main HEAD | 0 | 충돌 없음 |
| git merge-tree pr332 HEAD | 1 | floor · index.html 충돌 (nit 2) |
| gh pr checks 333 | - | charter · dup-gate · sim-unit pass |

- playwright 는 처음에 `@playwright/test` 를 찾지 못해 모두 exit 1 이었다. 지난 리뷰 worktree 처럼 node_modules 심링크(M3-1212-J)를 걸고 다시 돌렸고, 위 표가 그 결과다. 심링크와 worktree 는 끝난 뒤 지웠다.
- 로그(로컬 scratch): /private/tmp/claude-501/s/415322401376/scratchpad/logs/
- 코드 수정 · 커밋 · push 없음.

## 이연
- 새로 미룬 것 1: sample-toy 로 own-stack e2e 를 돌리는 일(nit 3)
- 끝낸 미룬 것 0: main 의 sim-timeline #5 는 이번 범위가 아니다
- 이연 순증감: +1
