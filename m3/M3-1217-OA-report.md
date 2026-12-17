M3-1217-OA · relay #332 고침 1 · blocker 풀림 1/1 · 단위 16(fail-direct) · 전체 359 · e2e 4/4 · 새 head 7890d8d7e2b77d9d8bd339eef969431c2b4fb55d

**쉬운 말 결론**
1. 실패 창 바로 쓰기의 폭 시험(1024 · 1440)이 이제 설정에 있는 화면 줄(레인)을 전부 세어, 하나하나 그려졌고 · 보이고 · 화면 안인지 확인합니다. 레인을 하나 숨기면 바로 빨강이 됩니다(망가뜨리기 2번 확인).
2. 단위 시험에 레인 3개 예시를 넣었고, 붙은 앱 설정(`sim/apps/*/sim.config.json`)마다 그 레인으로도 돕니다. 앱 이름은 코드에 박지 않습니다(헌장 검사 36 = 그대로).
3. 저장 직후 카드 제목이 잠깐 이전 단계로 보이던 것도 한 줄로 고쳤습니다(시험 1개 추가). 같은 PR #332 · CI 초록 · 다시 판정 받을 차례입니다.

## 시작 확인
- 시작 head = `62316c0c15f4edfb36587b3df7c7fd01e5a49eb5` (지시와 같음).
- 작업 자리: `~/projects/curiocity-relay-wts/M3-1217-OA` (origin/M3-1217-MA 에서 떼어 냄 · 로컬 가지 `M3-1217-OA`) → `git push origin HEAD:M3-1217-MA` 로 같은 PR #332 가지에 올림. 새 PR 없음 · 머지 안 함.
  - `M3-1217-MA` 가지가 이미 `~/projects/curiocity-relay-wts/M3-1217-MA` worktree 에 체크아웃되어 있어 같은 이름으로 switch 할 수 없었습니다. 그래서 이렇게 했습니다.
- 러너 폴더 · 실채널 · 8094/8095 에는 쓰지 않았습니다. e2e 는 own-stack(임시 DB · 임시 채널 · 자체 포트)입니다.
- node_modules 는 M0-1217-N 것을 잠깐 링크했다가 커밋 전에 지웠습니다.

## 바뀐 파일 (커밋 7890d8d7e)
- `scripts/__tests__/sim-flow2-fail-direct/stage2-fail-direct.e2e.spec.mjs`
  - 레인을 `/sim-config.json` 에서 읽습니다(`selected_lanes`, 없으면 `config.apps` 전부 · app.js loadConfig 와 같은 규칙).
  - `everyLaneOnScreen`: 그려진 `iframe[data-app]` 묶음 = 설정 레인. 레인마다 프레임이 보이는지, x ≥ 0 · 오른쪽 ≤ 폭 · 위쪽이 화면 안인지 봅니다.
  - `app:'pos'` 기대값은 단계 기록의 app 에서 읽고, 그 값이 설정 레인 안에 있는지 확인합니다.
  - `#frame-pos` / `#frame-cd` 대신 `#frame-${LANES[0]}` 를 쓰고, 건너뛰기 단추는 나머지 레인 전부에서 찾습니다.
- `sim/core/shell/__tests__/fail-direct.test.mjs`: 9 → 16건
  - 레인 3개(till · kitchen · board) 3건
  - 앱 설정 전부 1 + 2건 (meros-pos-cd · sample-toy)
  - nit 1 첫 그림 1건: flow.js 의 renderFailPanel 만 떼어 vm 에 올리고, 카드가 그려질 때의 단계를 봅니다.
- `sim/core/shell/flow.js`: renderFailPanel 안에 한 줄 `failDirectSync(panel, walk);` 를 카드보다 먼저 넣었습니다(nit 1). 다른 함수는 건드리지 않았습니다.
- `.github/workflows/sim-unit-floor.txt`: 352 → 359
- renderer.js · index.html 은 건드리지 않았습니다.

## 실측 (명령 · exit · 결과)
| 명령 | exit | 결과 |
|---|---|---|
| `node --test sim/core/shell/__tests__/fail-direct.test.mjs` | 0 | 16 pass / 0 fail |
| `cd sim && npm run test:unit` | 0 | 파일 35 · 돈 시험 359 · 바닥 359 · 문제 0 |
| `npx playwright test -c scripts/__tests__/sim-flow2-fail-direct` 1회 · 2회 | 0 · 0 | 4 passed (56.6s) · 4 passed (55.8s) |
| 망가뜨리기 A (scratch · 커밋 안 함): app.js 에서 설정의 마지막 레인을 안 그림 | 1 | 1024 · 1440 둘 다 빨강 `그려진 레인 = 설정 레인` → app.js 원복 |
| 망가뜨리기 B (scratch · 커밋 안 함): 마지막 레인을 그리되 display:none | 1 | 둘 다 빨강 `레인 cd 프레임` toBeVisible → 원복 |
| nit 1 고침 한 줄을 빼고 단위 시험 | 1 | 1 fail (actual [3] ≠ expected [1]) → 원복하면 초록 |
| `bash scripts/sim-charter-check.sh --mode report` (이 PR / 원래 head 62316c0c1) | 0 / 0 | TOTAL 36 / 36 (main 36 · UB 리포트) — 늘지 않음 |
| `gh pr checks 332` | 0 | charter · dup-gate · sim-unit pass |

- 첫 버전 단위 시험은 앱 이름 `sample-toy` 를 박아서 헌장 A4 가 +4(TOTAL 40)였습니다. 앱 디렉터리를 도는 방식으로 바꿔 36 으로 되돌렸습니다.
- 로그(로컬 scratch): `/private/tmp/claude-501/s/653034200002/scratchpad/` 아래 `e2e-run1.log` · `e2e-run2.log` · `break-a.log` · `break-b.log` · `unit.log` · `charter-pr.log`
- 스샷: `/private/tmp/claude-501/s/653034200002/scratchpad/shots/fail-direct-*.png`
- 미검증:
  - 전체 `sim-flow` 103 건은 다시 돌리지 않았습니다. 바꾼 코드는 flow.js 한 줄이고, 단위 시험과 fail-direct e2e 로 덮었습니다.
  - Air 실기는 확인하지 않았습니다.
  - "레인 3개 앱"의 실제 e2e 는 3레인 앱 설정이 아직 없어 돌리지 못했습니다. e2e 는 레인 수를 설정에서 읽으므로 그런 앱이 붙으면 그대로 돕니다.

## 선택지 · 채택 · 이유
- 실제 앱 설정 시험: (A) `sample-toy` 를 박기 · (B) `sim/apps/*/sim.config.json` 전부 돌기 → **B** 를 골랐습니다. A 는 헌장 A4(앱 이름 금지)를 +4 올립니다. B 는 Todoboss · Wing · CareAgent 가 붙으면 저절로 늘어납니다.
- 망가뜨리기: 설정에 레인을 실제로 더하면 own-stack 이 그 레인 빌드를 요구합니다. 그래서 "설정 레인이 화면에 안 보임"을 셸 쪽에서 두 가지 방식(안 그림 · 숨김)으로 흉내 냈습니다.
- 걷는 레인: e2e 시나리오(크루아상 담기)는 설정의 첫 레인에서 걷습니다. 상품 카드 · 건너뛰기 testid 는 시나리오 자체라서 남겼고, 레인 id 는 박지 않았습니다.

## 이연
- 그대로 이연: nit 2(`bubbleShots` no-op setter) · nit 3(단계 사진 경로는 단위 시험만) · nit 5(C 없이 머지하면 팝업 대상 문구가 testid) · nit 6(#333 과 `sim-unit-floor.txt` · `index.html` 충돌, 늦게 머지되는 쪽이 main 에 맞춤. 이번 floor 359 로 충돌 줄은 그대로 남음)
- 이연 순증감: **+4** (새로 미룬 것 4 [nit 2 · 3 · 5 · 6] − 끝낸 미룬 것 0)
  - blocker 와 nit 1 · 4 는 이번에 끝냈습니다. 원래 이연 목록에 있던 항목이 아니라서 빼지 않았습니다.
