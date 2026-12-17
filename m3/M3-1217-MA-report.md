M3-1217-MA · 착지 · relay PR #332 · 설계심 2단계 D 실패 창 바로 쓰기

**쉬운 말 결론**
1. 실패 저장 창에 말풍선이 하나도 없으면 예전에는 "말풍선이 없어요"로 막혔습니다. 이제 그 자리에 [+ 여기서 바로 쓰기] 단추가 있습니다.
2. 단추를 누르면 걸은 단계를 고를 수 있고(기본은 마지막 단계), 말풍선 팝업이 실패 창 위에 뜹니다. 글을 쓰고 달면 [실패로 저장하고 보내기]가 켜집니다.
3. 시험은 전부 초록입니다(새 e2e 4개 × 2회, 기존 e2e 5묶음 134개, 단위 352개, PR CI 3개). 머지는 하지 않았습니다.

- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/332 (브랜치 `M3-1217-MA` · 커밋 `62316c0c1` · CI charter/dup-gate/sim-unit 모두 pass)
- 시작 때 상태(12:33 WIB): #327 = OPEN → 새 파일 · 시험부터 만들었습니다. 12:4x 에 #327 MERGED 를 보고 `origin/main` 으로 rebase 한 뒤 flow.js 를 고쳤습니다. C(M2-1217-AE)는 시작 때 PR 이 없었고, 끝날 때 #333 OPEN 입니다.
- 기준 main: rebase 때 `abaa6d986`(#327 머지 포함 · C 미포함) · 끝날 때 `origin/main` = `b22179c2f` 이고 `git merge-tree` 충돌은 없습니다(exit 0).
- C 보다 먼저 머지될 때: C 가 없는 main 에서는 `targetLabel` 이 tl-action 을 모릅니다. 그래서 팝업 대상 문구가 기본값(testid 이름)으로 나옵니다. 그래도 저장 · 보내기는 됩니다(e2e 로 확인). C #333 도 flow.js · index.html · sim-unit-floor.txt 를 고칩니다. 늦게 머지되는 쪽이 rebase 하고 floor 숫자를 다시 셉니다.

## 한 일
- `sim/core/shell/flow.js` — `renderFailPanel` 안 2줄만 고쳤습니다. 빈 문구 대신 `renderFailDirect(panel, walk, judged.length > 0)` 를 부릅니다. 저장 단추 켜짐 조건 `judged.length` 는 그대로입니다. targetLabel · targetScreenId · whereOf · renderBubblePopover 는 손대지 않았습니다.
- 새 파일 `sim/core/shell/fail-direct.js`:
  - `failDirectTarget` = `{kind:'tl-action',app,screen_id,step,action_id,testid}`
  - `failDirectChoices` (이름은 `timelineActionLabel` 로 만듦)
  - `failDirectPick` (state.sel 에 넣고 → B 팝업 · 단계 사진이 있으면 `_pendingSelShot` 으로 넘김)
  - `failDirectSync` (저장 뒤 말풍선 step · screen_id · where 를 고른 단계로 맞춤 · 단계 사진이 없으면 지금 화면 사진을 받지 않음)
  - `renderFailDirect`
- 새 파일 `fail-direct.css` · `index.html` 2줄 · 새 단위 시험 `sim/core/shell/__tests__/fail-direct.test.mjs` 9개 · 새 e2e `scripts/__tests__/sim-flow2-fail-direct/` 4개 · `.github/workflows/sim-unit-floor.txt` 341 → 352.
- 말풍선 0개 칸에 예전 `data-testid-fp-empty` 를 그대로 남겼습니다. 기존 `sim-flow` e2e 가 이 testid 를 찾기 때문에, 기존 e2e 는 고치지 않았습니다.

## 실제로 친 명령 · 종료 코드 · 합계
| 명령 | exit | 결과 |
|---|---|---|
| `node --test sim/core/shell/__tests__/fail-direct.test.mjs` | 0 | pass 9 / fail 0 |
| `cd sim && npm run test:unit` | 0 | 파일 35 · 돈 시험 352 · 바닥 341 → 352 로 올림 · 문제 0 |
| `npx playwright test -c scripts/__tests__/sim-flow2-fail-direct` (1회) | 0 | 4 passed (55.7s) |
| 같은 명령 (2회) | 0 | 4 passed (1.2m) |
| `… -c scripts/__tests__/sim-flow2-popover` | 0 | 6 passed |
| `… -c scripts/__tests__/sim-flow2-sidebar` | 0 | 8 passed |
| `… -c scripts/__tests__/sim-flow2-fail-material` | 0 | 5 passed |
| `… -c scripts/__tests__/sim-flow` | 0 | 103 passed (15.5m · ⌘A 흔들림 없어서 재돌림 안 함) |
| `… -c scripts/__tests__/sim-flow2-fail-case` | 0 | 12 passed (14.5m) |
| 1024 · 1440 가로 스크롤 (새 e2e 안) | — | 두 폭 모두 0 px |
| 망가뜨리기 (scratch): `renderFailDirect` 줄을 `null` 로 바꾸고 `-g "말풍선 0개로"` | 1 | 1 failed (`[data-testid-fp-write="first"]` not found) → `git checkout` 으로 되돌림 · 커밋 안 함 |
| `bash scripts/sim-charter-check.sh --mode report` | 0 | TOTAL 36 (A5 36, 원래 있던 것) · 이 PR 몫 0 |
| `git merge-tree --write-tree origin/main HEAD` | 0 | 충돌 없음 |
| `gh pr checks 332` | — | charter · dup-gate · sim-unit pass |

- 규칙 검사 중간에 한 번 걸렸습니다. 처음 쓴 단위 시험의 가짜 앱 이름 `pos`/`cd` 가 A4 위반 10건으로 잡혔습니다. 중립 이름으로 바꾼 뒤 0건입니다.
- e2e 는 전부 own-stack 으로 돌렸습니다. playwright 는 `M0-1217-N` worktree 의 node_modules 를 잠깐 링크해서 썼고, 끝난 뒤 링크를 지웠습니다(커밋 안 함).
- 진행 중 실수 1건: sim-flow · fail-case 가 백그라운드로 도는 동안 규칙 검사 비교용으로 바뀐 파일을 1초쯤 stash 했다가 바로 되돌렸습니다. 두 묶음 모두 끝까지 초록이었습니다.

## 로그 · 스샷 경로 (러너 로컬 scratch · 커밋 안 함)
- 로그: `/private/tmp/claude-501/s/261385875446/scratchpad/` 아래 `e2e1.log`, `e2e-sim-flow2-*.log`, `e2e-sim-flow.log`, `unit.log`, `break.log`
- 스샷: `/private/tmp/claude-501/s/261385875446/scratchpad/shots/` 아래
  - `fail-direct-button-1440.png` (실패 창 단추)
  - `fail-direct-pick-1440.png` · `fail-direct-pick-1024.png` (단계 고르기 + 팝업)
  - `fail-direct-popover-1440.png` (팝업 열림 · 글 씀)
  - `fail-direct-saved-1440.png` (저장 단추 켜짐)

## 선택지 · 채택 · 이유
- 말풍선 단계 맞추기: app.js `saveBubble` 고치기 vs 저장 뒤 fail-direct.js 가 맞추기 → **뒤쪽**을 골랐습니다. app.js 는 이 일감 범위 밖입니다.
- 사진: 지금 화면 vs 그 단계 `__step__` 사진(없으면 사진 없음) → **단계 사진**. 계획 그대로입니다.
- 예전 fp-empty testid: 없애기 vs 남기기 → **남김**. 기존 e2e 를 고치지 않기 위해서입니다.

## 남은 것 · 확인(실기)
- 실기 확인은 미검증입니다(Kyu 확인 필요). Air 설계심에서 말풍선 없이 경로를 걷고 [실패로 종료] 를 누릅니다.
  1. [+ 여기서 바로 쓰기] 가 보이면 정상
  2. 단계를 고르면 팝업이 창 위에 뜨면 정상
  3. 글을 쓰고 달면 [실패로 저장하고 보내기] 가 켜지면 정상
- 팝업이 처음 뜨는 자리는 POS 화면 기준(B 의 `placePopover`)이라, 실패 창 아래쪽 단추 일부를 가립니다. 말풍선을 달거나 닫으면 사라지므로 기능에는 문제가 없습니다. 팝업 자리를 다듬는 일은 B/C 몫이라 손대지 않았습니다(이연으로 세지 않음).
- 이연 순증감: 0 (새로 미룬 것 0 − 끝낸 미룬 것 0)
