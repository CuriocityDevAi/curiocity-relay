M3-1217-U · relay #346 · head 0a34aef17 · sim-flow2-popover 6/6 ×3 · 새 e2e 4/4 ×3 · sim-flow 103/103 · sim-timeline 13/13

쉬운 말 결론
- 창 자리가 이제 늘 같은가: 같다. 같은 대상을 닫았다 다시 열면 같은 자리에 뜨고(새 시험이 확인), 기존 말풍선 창 시험이 3번 모두 초록이다(지난번은 3번 중 2번 빨강).
- 설계심 자기 단추를 안 덮나: 대개 안 덮는다. 단추를 덮는 자리는 감점하고, 타임라인 시험이 이를 확인한다. 다만 1440 화면에서 앱 첫 줄 카드를 고르면 옆 카드와 위쪽 셸 머리 중 하나는 덮을 수밖에 없다. 이때는 옆 카드를 지켜서 레인 머리줄 단추 일부를 덮는다(PR 본문에 적음).
- 옆 대상 더 고르기는 그대로 되나: 된다. 창을 띄운 채 바로 옆 대상을 Shift+클릭하면 대상이 2개가 된다(앱 화면 1440 · 1024 · 타임라인 · sample-toy 모두 초록).

## 한 일
- 지난 M3-1217-T 는 로컬 커밋 2개(399960a25 · 3fae40628)를 남기고 push 없이 끊겼다. 새 worktree `~/projects/curiocity-relay-wts/M3-1217-U`(origin/M3-1217-S 3f7b4f834 에서 시작)에서 origin/main 을 merge(ee01004e9)한 뒤 두 커밋을 cherry-pick 했다(598583605 · 0a34aef17). 그리고 `git push origin HEAD:M3-1217-S` 로 올렸다(같은 PR #346 · 3f7b4f834..0a34aef17).
- flow.js(placePopover 와 자리 함수만):
  - 후보 대상을 화면 좌표 순으로 정렬한다.
  - 값이 비슷하면(0.5 또는 15% 이내) 예전 순서의 앞 후보를 고른다.
  - 셸 조작 요소를 모양으로 찾아 덮으면 감점하고, 고르기는 두 단계(① 옆 대상 ② 셸 단추)로 한다.
  - 후보에 '세로 띠 맨 위 · 맨 아래'를 더했다.
- stage2-popover: 창이 위쪽에 떠 있으면 아래로 끈다. 세로 60 넘게 옮겨짐 확인 강도는 같다.
- popover-place 새 e2e:
  - '셸 단추 안 덮음 · 다시 열면 같은 자리' 확인을 더했다.
  - 타임라인 2개는 이름을 '회귀 지킴(가로 넘침 · 화면 안)'으로 바꿨다(nit 1).
- PR #346 본문에 "R0-1217-AX 고침" 절(무엇을 · 선택지/채택/이유 · 확인 항목 · 실측 · 범용 5항 · 이연)을 더했다.
- 선택지 · 채택 · 이유:
  - A 셸 감점을 그냥 합산 / B 두 단계(옆 대상 먼저) / C 셸 영역 후보 제외.
  - 채택 B — 옆 대상 더 고르기가 이 창의 일이다.
  - A 는 무게 맞추기가 어렵고 흔들림이 돌아오며, C 는 낮은 화면에서 설 자리가 없다.

## 실측 (worktree M3-1217-U · own-stack · env -u SIM_PORT -u SIM_CHANNEL_DIR -u SIM_OFF_PORT · node_modules 는 M3-1212-J 심링크)
| 명령 | 결과 |
|---|---|
| `npx playwright test -c scripts/__tests__/sim-flow2-popover` ×3 | 6 passed ×3 · exit 0 ×3 |
| `npx playwright test -c scripts/__tests__/sim-flow2-popover-place` ×3 (SHOT_DIR) | 4 passed ×3 · exit 0 ×3 |
| 망가뜨리기: flow.js ← origin/main 것 → 새 e2e → `git checkout --` 원복 | exit 1 · 2 failed(앱 화면 1440 · 1024 · Received "bubble-popover") · 2 passed(회귀 지킴 2개). 첫 시도는 허브 스택 동시 상한(3) 초과 환경 실패라 다시 돌림 |
| 참고: flow.js ← 3f7b4f834 것 → 새 e2e | 4 passed · exit 0 (예전 흔들림은 새 e2e 한 번 돌림으로는 안 잡힘 — 기존 시험 ×3 으로 확인) |
| `-c scripts/__tests__/sim-timeline` | 13 passed · exit 0 |
| `-c scripts/__tests__/sim-flow` (맨 마지막 1회) | 103 passed (14.2m) · exit 0 |
| `cd sim && npm run test:unit` | tests 466 · pass 466 · fail 0 · 바닥 466(floor 안 고침) |
| `bash scripts/sim-charter-check.sh --mode report` | TOTAL:36 (main 36 과 같음) |
| `gh pr checks 346` | charter · dup-gate · sim-unit pass |
| 시험 뒤 포트 | 내 worktree 프로세스 0 (남은 LISTEN 8094/8095 상시 · 8092/8393/8394 는 다른 worktree 것) |

로그 · 스샷 (로컬 scratch)
- 로그: /private/tmp/claude-501/s/763058940216/scratchpad/logs/ (pop-1..3.log · place-1..3.log · break-main.log(환경 실패) · break-main2.log · break-S.log · timeline.log · sim-flow.log · sum.txt)
- 스샷: /private/tmp/claude-501/s/763058940216/scratchpad/logs/shots-place-1..3/ (app-pos-1440 · app-pos-1024 · timeline-chip-1440 · sample-toy-timeline-chip-1440 .png)

## 범용 5항
1. intake app 필드 — 해당 없음
2. 레인 수 무관 — 통과 (셸 단추는 모양으로 찾고, 레인 수 · 이름은 안 봄. 시험은 설정의 모든 레인 + sample-toy 를 돌고 가로 넘침 0 을 단언)
3. whereOf 레인 3개 — 해당 없음
4. 단계 사진 레인 무관 — 해당 없음
5. 앱 이름 · 경로 금지 — 통과 (charter 36 = main 36)

## 쓰지 않은 곳
- 실채널 · 상시 서버 8094/8095 · 러너 relay 폴더(fetch · worktree add 만) · Air 설치본에는 쓰지 않았다.
- 범위 밖 파일(app.js · serve.mjs · sidebar.js · intake.js · renderer.js 등)은 PR diff 에 없다(origin/main...HEAD 4개 파일).
- 머지는 하지 않았다.

## 이연 순증감
- +2 − 0 = +2 (nit 3 POP_PICKABLE_MAX · nit 4 다른 출처 화면 안 대상 → PR 본문 '이연'. REQ 3 은 이름 바꾸기로 끝내서 이연 아님)
