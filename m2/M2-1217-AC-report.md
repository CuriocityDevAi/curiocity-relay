M2-1217-AC · 착지 · relay PR #327 · 설계심 2단계 B 뒤 작은 고장 3

쉬운 말 결론
- 길을 승인하면 사이드바 경로 목록 수가 바로 바뀐다("통과 확정 1"). 예전에는 30초마다 한 번 다시 읽을 때까지 옛 수(처음이면 0)가 보였다. 고치기 전에는 새 시험이 빨강이었고, 지금은 초록이다.
- 말풍선을 새로 달면 목록을 펼쳐 보여 주지만, 사용자가 접어 둔 선택은 더 이상 덮어쓰지 않는다. 새로고침해도 접힌 채다. 이 고침을 일부러 되돌리면 새 시험이 빨강이 된다.
- 사이드바 시험에서 늘 건너뛰던 확인을 지금 화면에 맞는 확인으로 바꿨다: 떠 있는 창이 두 앱 화면의 폭과 자리를 바꾸지 않고 사이드바도 덮지 않는지 본다. PR CI 3개는 모두 초록이다.

## 원인 (nit 1)
- `sidebar.js` 는 처음 한 번, 그리고 30초마다 도는 받기(`ui.js checkUpdates`)에서만 `/sim/paths` 를 읽었다. 승인은 이 읽기를 부르지 않는다.
- 확인 방법: 새 시험("승인 직후 5초 안에 통과 확정 1")은 고치기 전 빨강이었다(`element(s) not found`). 같은 시험의 기다림을 40초로 늘리면 초록이 되고, 걸린 시간이 14.3초에서 34.6초로 늘었다. 30초 받기가 돌고 나서야 수가 보였다는 뜻이다.

## 선택지 · 채택 · 이유
- nit 1: A는 app.js 승인 뒤에서 바로 다시 읽기, B는 postJson 덮어쓰기, C는 sidebar.js 가 그릴 때 `state.pathEnded` 가 true에서 false로 바뀌는 것을 보고 다시 읽기. **C를 채택했다.** 파일 주인 범위(sidebar.js) 안에서 끝나고, 승인과 실패 저장을 둘 다 잡는다. 버리기 때도 다시 읽지만 GET 두 번뿐이다.
- nit 3: 펼침은 메모리 표시(`_bubbleListShown`)로만 한다. `sim.bubbleList.open` 은 사용자가 줄을 누를 때만 저장한다. 펼쳐 보인 채로 누르면 접힌다.
- nit 2: 시험을 지우지 않고 바꿨다. "밀지 않음"은 popover 시험이 이미 보므로, sidebar 시험은 사이드바와의 관계만 본다: 팝업이 fixed 인지, 두 화면의 폭·자리가 그대로인지, 팝업이 사이드바 오른쪽에 뜨는지, 팝업이 위에 있는지. 늘 0이던 `intoPanel` 은 지웠다.

## 실제로 친 명령 · 종료 코드 · 합계
작업 폴더: `~/projects/curiocity-relay-wts/M2-1217-AC` (가지 M2-1217-AC · 커밋 dce45690c)

| 명령 | 종료 | 합계 |
|---|---|---|
| `npx playwright test -c scripts/__tests__/sim-flow2-popover` (고치기 전 · 새 시험 포함) | 1 | 4 passed · 2 failed (nit 1 · nit 3 새 시험) |
| 같은 것 `-g "새 길 시작"` · 기다림 40초 (고치기 전 · 원인 확인 · 임시로만 바꿈) | 0 | 1 passed (34.6s) |
| `npx playwright test -c scripts/__tests__/sim-flow2-sidebar` 1회 · 2회 | 0 · 0 | 8 passed · 8 passed |
| `npx playwright test -c scripts/__tests__/sim-flow2-popover` 1회 | 1 | 5 passed · 1 failed (아래 참고) |
| 같은 것 2 · 3 · 4회 | 0 · 0 · 0 | 6 passed × 3 |
| `npx playwright test -c scripts/__tests__/sim-flow2-library` | 0 | 18 passed |
| `cd sim && npm run test:unit` | 0 | 파일 34 · 돈 시험 337 · 바닥 335 · 문제 0 |
| `bash scripts/sim-charter-check.sh --mode report` | 0 | TOTAL 36 · 모두 ② sim-adapter-check · 이 PR 파일과 무관(원래 있던 것) |
| 망가뜨리기: flow.js 를 main 것으로 되돌리고 `-g "접어 둔"` (scratch · 커밋 안 함 · 바로 되돌림) | 1 | 1 failed · `접어 둔 선택을 덮지 않는다` Expected "0" Received "1" |
| `gh pr checks 327` | 0 | charter · dup-gate · sim-unit 모두 pass |

- popover 1회차 실패는 기존 시험 "단 말풍선은 두 화면 아래 접히는 줄"이 150초 시간 초과로 끝난 것이다. 어설션 실패는 아니다. 그 뒤 3번 연속 초록이었다. 흔들리는 시험으로 보지만 원인은 **미검증**이다.
- 로그: `/private/tmp/claude-501/s/157213378680/scratchpad/ac/` 안
  - `0-before-fix.log` · `0b-cause-40s.log`
  - `1-sidebar-{1,2}.log` · `2-popover-{1..4}.log`
  - `3-library.log` · `4-unit.log` · `5-charter.log` · `6-break-nit3.log`
- 스샷: `/Users/kyu.lee/.hub-runner/reports/m2/M2-1217-AC/` 안
  - `after-approve-new-path.png`: 승인 직후 사이드바 "경로 목록 1 · 통과 확정 1"
  - `popover-open-1024.png` · `popover-open-1440.png`
  - `open-1440-target.png`
  - `impl-open-1024.png` · `impl-closed-1024.png` · `impl-open-1440.png` · `impl-closed-1440.png`

## 건드린 파일 (고정 머리 목록만)
- `sim/core/shell/sidebar.js`: `reloadPathsWhenDecided` 를 더했다.
- `sim/core/shell/flow.js`: 말풍선 줄 접힘 저장 부분만 바꿨다.
- `scripts/__tests__/sim-flow2-sidebar/stage2-sidebar.e2e.spec.mjs`
- `scripts/__tests__/sim-flow2-popover/stage2-popover.e2e.spec.mjs`: 새 시험 1개를 넣었고, 승인 시험에 어설션 2줄을 더했다.

다음은 건드리지 않았다:
- library.mjs · library-apart 시험 · sim-unit-floor.txt
- popover.css · index.html · app.js
- 상시 8094/8095
- nit 4 · 5

## 알림
- sim-unit 이 "돈 시험 337개 > 바닥 335 · 바닥을 337로 올려 달라"는 경고를 낸다. 이 경고는 main 에 이미 있던 것이고, 바닥 파일은 #326 의 것이라 손대지 않았다.
- 작업 폴더에 `node_modules` 심볼릭 링크(→ M3-1212-J)를 놓아 playwright 를 돌렸다. 이 링크는 커밋하지 않았다.

## Kyu 실기 (오케가 묶어서 안내)
- 설계심 재기동 뒤 길 하나를 승인하면, 사이드바 경로 목록 수가 바로 늘어나는지 본다.
- 말풍선 목록을 접고 말풍선을 하나 더 단 뒤 새로고침하면, 목록이 접힌 채인지 본다.

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 미룬 것 0). nit 1 · 2 · 3 은 원장에 미룸으로 오른 적이 없다. nit 4 · 5 는 계속 Kyu 실기 뒤 결정이고, 이번에 새로 미룬 것이 아니다.
