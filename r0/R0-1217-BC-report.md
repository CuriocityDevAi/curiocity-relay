R0-1217-BC · relay #349 APPROVE · blocker 0 nit 4 · 범용 5항 통과 3/해당 없음 2 (빠짐 0) · 본 head 5e715aa5cfbcf883b732cfdeaa277b0a03c2c068

쉬운 말 결론
1. 고친 것이 정말 됩니다. 흔들리던 시험 "실제로 걸은 경로"를 8번 돌려 8번 다 초록이었습니다. 시험 기준은 그대로입니다(단계 1개 이상 · 바뀜 박스 1개 이상).
2. 다른 앱으로도 돕니다. 견본 앱(sample-toy)으로도 시험 3개가 실제로 돌아 초록이고, 앱 이름이나 경로가 코어 코드에 새로 들어가지 않았습니다(charter 36 = main 36).
3. 머지해도 됩니다. 다만 sim-flow 103 은 이번에도 다른 허브 3개가 서버를 쓰고 있어(동시 상한 3) 못 돌렸습니다("미검증"). 이 PR 은 그쪽 시험 파일을 건드리지 않습니다. #348 과 합칠 때 sim-unit-floor.txt 한 줄 충돌이 있는데, 바닥 값만 맞추면 됩니다.

막힌 것: 없음 (sim-flow 103 은 허브 동시 상한(3) 때문에 부팅이 거부되어 미검증입니다. 상한이 풀린 뒤 오케나 다음 리뷰어가 한 번 돌리면 됩니다.)

## PR 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/349#pullrequestreview-6400470921 (리포 CuriocityDevAi/curiocity-relay · PR 349 를 올리기 전후로 확인 · commit_id = 5e715aa5c)
- 같은 계정이라 APPROVE 가 거부됨(422 "Can not approve your own pull request") → COMMENT 리뷰로 올리고 첫 줄을 `판정: APPROVE` 로 둠

## 실측 (워크트리 ~/projects/curiocity-relay-wts/R0-1217-BC · head detach · node_modules 는 M3-1212-J 것을 심볼릭 링크)
| 명령 | 종료 | 결과 |
|---|---|---|
| `cd sim && npm run test:unit` | 0 | 파일 44 · 돈 시험 481 · 바닥 481 · 문제 0 |
| `npx playwright test -c scripts/__tests__/sim-flow2-intake` | 0 | 2 passed |
| `SHOT_DIR=… npx playwright test -c scripts/__tests__/sim-timeline-passive` ×3 | 0·0·0 | 7 passed 1 skipped ×3 (sample-toy 3개 실제로 돎 · skip 은 sample-toy "실제로 걸은 경로"를 일부러 건너뛴 것) |
| `… --project meros-pos-cd -g '실제로 걸은' --repeat-each 5` | 0 | 5 passed · 매회 "걸음 2~3단계 · 바뀜 박스 1 · 동작 없는 박스 2" |
| `npx playwright test -c scripts/__tests__/sim-flow` (마지막 1회) | 1 | **미검증** — "sim-boot-storeport 허브 동시 상한(3) 초과"(다른 허브가 8090·8091·8092 사용 중) · 시험 자체가 실패한 것은 아님 |
| `bash scripts/sim-charter-check.sh --mode report` | — | head TOTAL 36 · main(4c27c3fc4 · 깨끗한 worktree) TOTAL 36 |
| `gh pr checks 349` | — | charter · dup-gate · sim-unit 모두 pass |
| `git merge-tree --write-tree origin/main(4c27c3fc4) <head>` | 0 | 충돌 없음 |
| merge-tree pull/348/head (9b1c38c21) | 1 | `.github/workflows/sim-unit-floor.txt` 충돌 (nit · 바닥 값) |
| merge-tree pull/351/head (03ac68433) | 0 | 충돌 없음 |
- 시험이 끝난 뒤 이 워크트리에서 남은 프로세스 0개 · 시험 포트(8089/8099/8196~8198) LISTEN 0개 · 임시 main worktree 는 지움
- 로그: /private/tmp/claude-501/s/661956092215/scratchpad/logs/{unit,intake,passive-1,passive-2,passive-3,walk-x5,simflow}.log
- 스샷: /private/tmp/claude-501/s/661956092215/scratchpad/logs/shots/ (passive-real-walk-1440.png · passive-real-walk-timeline.png · legacy-sidebar-1440.png · legacy-sidebar-intake.png · passive-all-lanes-*-1440.png · passive-1024.png)
- 리뷰 본문: /private/tmp/claude-501/s/661956092215/scratchpad/review.md

## M3-1217-V 지적 대조
- blocker(걸은 경로 흔들림): **풀림**. 8회 중 실패 0. `timeline-passive.e2e.spec.mjs:109-112` 에서 걷기 전에 남은 상태를 비우고, `:113` 에서 단계를 비우고, `:116` walk click 은 15초, `:139` 더 누르기는 5초 뒤 막히면 멈춥니다. 기준은 그대로입니다: `:144` 단계 ≥1 · `:153` 동작 없는 박스 >0 · `:162` 바뀜 박스 >0(meros-pos-cd 에 expectChange 가 없으므로 이 어설션이 켜져 있음)
- 남은 주문 비우기는 시험 스택에서만 돕니다: `app-stacks.mjs:31` 의 reset 은 첫 레인 frame 안에서 누르고, baseURL 은 own-stack SIM_PORT(새 DB · 빈 채널)입니다. 상시 서버 · 실채널에는 접근하지 않습니다.
- nit1 INTAKE_WATCH_SINCE: **풀림**(주석 `intake.js:15` · 동작은 `:103` `watch.since ?? 상수`)
- nit2 `app.js:530` 후보 0개면 return 하던 줄 삭제: 안 풀림(AQ 범위 밖 · nit 으로 둠)
- nit3 `app.js:603` `_markerOnly` 가 매번 다시 계산: 안 풀림(nit 으로 둠)
- nit4 `renderer.js:856` 조건에 주석 부족: 안 풀림(nit 으로 둠)
- 새 nit: `:113` 에서 단계를 비울 때 stepLaneScreen 은 남겨 둡니다 → `:148` poll 이 reset 누름 흔적만으로도 참이 될 수 있습니다. 바뀜 박스 어설션이 DOM 에서 현재 단계 기준으로 따로 보므로 blocker 는 아닙니다.
- nit 4개 = 남은 3 + 새 1 (sim-unit-floor.txt 충돌은 오케가 맞추는 몫이라 세지 않음)

## 범용 5항
1. intake app 필드: 해당 없음 (intake 에 쓰지 않음)
2. 레인 수 무관: 통과 (LANES 를 모두 돌고 · 가로 스크롤 0 · sample-toy 4레인 초록)
3. whereOf 레인 3개: 해당 없음 (안 건드림)
4. 단계 사진 레인 무관: 통과 (AQ 는 제품 코드를 바꾸지 않음 · 단위 시험 레인 3개 그대로)
5. 앱 이름 · 경로: 통과 (charter 36 = 36 · 앱별 testid 는 app-stacks metadata 에만 있음 · e2e 레인 라벨은 설정에서 읽음)

## Kyu 원문 대조
- 옛 말풍선이 회색 "이전 기록 · 상태 기록 없음"으로 뜹니다(`:170` 시험이 2앱에서 초록). POS 만 눌러도 손님 화면 줄에 바뀜 박스가 생깁니다(걸은 경로 8회 초록). 원문과 맞습니다.

## Kyu 확인 항목
- 설계심 사이드바와 말풍선 목록에서 예전 말풍선이 회색 '이전 기록 · 상태 기록 없음'으로 보이는지, POS 에서 Checkout 한 뒤 타임라인 손님 화면 줄에 점선 상자가 생기는지 확인

## 이연 순증감
- 새로 미룬 것 1 (sim-flow 103 미검증 · 상한이 풀린 뒤 재확인 — V 의 같은 항목이 이어진 것) − 끝낸 미룬 것 1 (V 의 sim-flow 미검증 항목은 이번에도 못 끝냈으므로 0, 대신 V nit1 주석이 풀린 것을 확인 = 1) = **0**
