M1-1217-X · relay #332 APPROVE · blocker 0 nit 3 · 지난 blocker 풀림 1/1 · 범용 5항 통과 3/해당 없음 2 (빠짐 0) · 본 head 7890d8d7e2b77d9d8bd339eef969431c2b4fb55d

**쉬운 말 결론**
1. **모든 레인을 보나**: 봅니다. 실패 창 바로 쓰기 폭 시험(1024 · 1440)이 설정(`/sim-config.json`)의 레인을 전부 세어, 하나하나 그려졌고 · 보이고 · 화면 안인지 확인합니다. 단위 시험에도 레인 3개 예시가 있고, 붙은 앱 설정마다 한 번씩 돕니다.
2. **레인을 숨기면 잡나**: 잡습니다. 레인 하나를 숨겨 봤고(A), 화면 밖으로 밀어도 봤습니다(B). 두 경우 모두 빨강이었습니다. 시험은 scratch 로만 했고, 원복했으며 커밋하지 않았습니다.
3. **머지해도 되나**: 됩니다. main 과 충돌이 없습니다. CI · 단위 359 · e2e 4/4 · 기존 sim-flow 103/103 모두 초록입니다. #331 · #333 과 `sim-unit-floor.txt` · `index.html` 이 충돌하는데, 늦게 머지되는 쪽이 맞추면 됩니다(nit).

- **PR 리뷰 주소**: https://github.com/CuriocityDevAi/curiocity-relay/pull/332#pullrequestreview-6387581654
  - COMMENT 리뷰이고 본문 첫 줄은 `판정: APPROVE` 입니다.
  - `--approve` 는 "Can not approve your own pull request" 로 막혀서 COMMENT 로 올렸습니다.
  - 리뷰가 달린 커밋은 7890d8d7e 입니다.
  - 리포 · 번호를 올리기 전후로 확인했습니다: `CuriocityDevAi/curiocity-relay` #332.
- **본 head**: 시작 때와 올리기 직전 모두 `7890d8d7e2b77d9d8bd339eef969431c2b4fb55d` 로 바뀌지 않았습니다.
- **작업 자리**: `~/projects/curiocity-relay-wts/M1-1217-X` (detached).
  - e2e 는 own-stack 으로 돌렸습니다: 임시 DB · 임시 채널 · 자체 포트.
  - 8094/8095 · 실채널 · 러너 폴더 · Air 에는 쓰지 않았습니다.
  - node_modules 는 M0-1217-N 것을 잠깐 링크했다가 지웠습니다.
  - main 헌장 비교용 임시 worktree 는 지웠습니다.
  - 코드 수정 · 커밋 없음.

## 확인한 것
- **지난 blocker(범용 2항) 풀림**
  - e2e 는 `readLanes` 로 `selected_lanes`(없으면 `config.apps`)를 읽습니다. `everyLaneOnScreen` 은 다음을 확인합니다.
    - 그려진 `iframe[data-app]` = 설정 레인
    - 레인마다 보임 · 왼쪽 ≥ 0 · 오른쪽 ≤ 폭 · 위쪽이 화면 안
  - 단위 시험에 레인 3개(till · kitchen · board) 3건이 있습니다. `sim/apps/*/sim.config.json` 을 도는 시험도 있습니다(meros-pos-cd · sample-toy).
  - `'pos'` · `#frame-pos` · `#frame-cd` · 앱 이름을 grep 했고 0건입니다.
- **nit 1 고침**
  - 고친 자리는 `flow.js` `renderFailPanel` 안 한 줄입니다: 카드보다 먼저 `failDirectSync` 를 부릅니다.
  - `_failDirect` 표시가 있어 두 번 불러도 같습니다.
  - 단위 시험 1건이 있습니다.
- **main 맞춤**
  - merge-tree 로 main 과 충돌이 없습니다.
  - floor 359 는 test:unit 의 359 와 같습니다.
- **범용 5항**
  - 1 intake: 해당 없음
  - 2 레인 수 무관: 통과
  - 3 whereOf: 해당 없음(C 몫)
  - 4 단계 사진: 통과. 키는 `단계:레인` 이고, 3레인 시험에서 다른 레인 사진으로 채우지 않습니다.
  - 5 앱 이름: 통과. charter 36 = main 36 이고, e2e 에 "POS" · "손님" 라벨 비교가 없습니다.

## nit (3)
1. `everyLaneOnScreen` 은 실패 창을 열기 전에만 봅니다. 연 뒤에는 가로 넘침만 봅니다.
2. 꺼진 레인(off_lanes)은 시험에서 빠집니다. app.js 규칙과 같아 맞는 동작이지만, 붙은 앱에 꺼진 레인이 생기면 안내 칸도 확인할 만합니다.
3. 지난 nit 2 · 3 · 5 · 6 은 PR 본문에 이연으로 적혀 있어 그대로 둡니다(#331 · #333 충돌 포함).

## 실제로 친 명령 · 종료 코드 · 합계
| 명령 | exit | 결과 |
|---|---|---|
| `cd sim && npm run test:unit` | 0 | 파일 35 · 돈 시험 359 · 바닥 359 · 문제 0 |
| `node --test sim/core/shell/__tests__/fail-direct.test.mjs` | 0 | 16 pass / 0 fail |
| `npx playwright test -c scripts/__tests__/sim-flow2-fail-direct` | 0 | 4 passed (57.1s) |
| 망가뜨리기 A: app.js 에서 마지막 선택 레인을 display:none (scratch) | 1 | 1024 · 1440 빨강 `레인 cd 프레임` toBeVisible → `git checkout` 원복 |
| 망가뜨리기 B: 마지막 레인을 fixed left:4000px (scratch) | 1 | 1024 · 1440 빨강 `레인 cd 오른쪽` → 원복 |
| `npx playwright test -c scripts/__tests__/sim-flow` | 0 | 103 passed (14.1m) · ⌘A 흔들림 없음 → 재돌림 안 함 |
| `bash scripts/sim-charter-check.sh --mode report` (PR / main 8ac5cba18) | 0 / 0 | TOTAL 36 / 36 |
| `git merge-tree --write-tree origin/main HEAD` | 0 | 충돌 없음 |
| `git merge-tree --write-tree <#331 b77b44b2> HEAD` | 1 | 충돌 sim-unit-floor.txt · index.html (nit) |
| `git merge-tree --write-tree <#333 d4f91e44> HEAD` | 1 | 충돌 sim-unit-floor.txt · index.html (nit) |
| `gh pr checks 332` | 0 | charter · dup-gate · sim-unit pass |
| `gh pr review 332 --approve` | 1 | 같은 계정이라 거부 → `--comment` exit 0 |

- **로그**: `/private/tmp/claude-501/s/513301884535/scratchpad/` 아래에 있습니다.
  - `unit.log` · `fd.log` · `fd-e2e1.log`
  - `break-a.log` · `break-b.log`
  - `sim-flow1.log`
  - `charter-pr.log` · `charter-main.log`
  - `review.md`
- **미검증**
  - Air 실기는 리뷰 범위 밖입니다.
  - 실제 3레인 앱 e2e 는 3레인 앱 설정이 아직 없어 돌리지 못했습니다. 단위 시험의 3레인 예시와, 레인 수를 설정에서 읽는 e2e 로 대신했습니다.

## 선택지 · 채택 · 이유
- **망가뜨리기 방식**: 설정에 레인을 더하면 own-stack 빌드가 그 레인을 요구합니다. 그래서 셸 쪽에서 "숨김(A)"과 "화면 밖(B)" 두 가지로 흉내 냈습니다.
- **B 를 더한 이유**: B 는 가로 스크롤을 만들지 않습니다. 그래서 뷰포트 확인이 가로 넘침 확인과 따로 잡는지 볼 수 있습니다.
- **판정**: blocker 조건 7가지에 해당하는 것이 없어 APPROVE 입니다.

## 이연 순증감
- **0**: 새로 미룬 것 0 − 끝낸 미룬 것 0.
  - 지난 nit 2 · 3 · 5 · 6 은 이미 이연 목록에 있던 것이라 그대로입니다.
  - 이번 nit 1 · 2 는 제안이라 이연으로 세지 않았습니다.
