M3-1217-A · 착지 · relay PR #314 · 시안 위 말풍선만 남은 길도 [버리기]로 비우고, 그 말풍선은 이번 길의 "실패"로 치지 않는다

**쉬운 말 결론**
1. 고장: 걷지 않고 제안(시안)에만 말풍선을 달아 보내면 "걸은 단계 0"이 돼서 종료 단추 셋이 다 막혔고, 그 말풍선이 브라우저에 저장돼 새로고침해도 다시 살아났다.
2. 고침: 말풍선만 남은 길도 [버리기]가 눌린다(화면 기록만 비우고 보낸 말풍선은 오케에게 그대로 남음). 시안 위 말풍선만 있을 때는 "실패로 종료"가 기본값이 아니다.
3. Kyu 가 실기로 볼 것: 설계심 새로고침 → 타임라인 오른쪽 [버리기] 가 진하게 보이면 눌러서 비우기 → 다시 새로고침해도 "말풍선 1" 카드가 안 돌아오면 됨. (PR 머지 · 설계심 재기동 뒤)

## 재현 (고치기 전)
- 시험이 Kyu 화면을 그대로 재현: 단계 0 · 말풍선 1(보냄 ✓) · [통과로 종료]·[버리기] 회색 · [실패로 종료] 연한 빨강 · "말풍선이 1개 달려 있어 기본값이 '실패로 종료'예요" · 새로고침 뒤 "새로고침 전 경로를 되살렸어 · 말풍선 1개".
- 스샷(PR 가지에 올림): `m3/M3-1217-A-screenshots/before-1-back.png` · `before-2-reloaded.png` / 고친 뒤 `after-1-back.png` · `after-2-reloaded.png` · `after-3-discarded.png`

## 원인 (`파일:줄` = origin/main c096c66fc 기준)
- `sim/core/shell/flow.js:284` `none = walk.steps.length === 0` → `:287` `btn()` 가 세 단추 모두 disabled. `:490` `discardPath()` 도 단계 0 이면 그냥 return.
- `sim/core/shell/flow.js:9` `isJudged = kind !== 'tool'` → 시안 위 말풍선(대상에 `proposal` 표시 · `proposal.js:51`)도 실패 판정에 들어가 `:285` fail → 기본값 "실패로 종료" · `:311` 안내 문구.
- 새로고침 뒤 남는 곳: `flow.js:239-252` `persistWalk()` → `localStorage['__shell_walk__']` · `:254-266` `restoreWalk()` (`:260` 단계 0 이면 `state.bubbles` 로 복원).
- 쉬운 말: "걸은 게 없으면 끝낼 것도 없다"고 버리기까지 막아 놨는데, 말풍선만 남는 길을 빠뜨렸다. 그 말풍선은 브라우저에 저장돼서 새로고침해도 돌아왔다.

## 고친 것 (`sim/core/shell/flow.js` +10 −4)
- `onProposal(b)` 추가 · `isJudged` 에서 제외 · `wrongCount` 는 판정 말풍선만.
- 단계 0 + 말풍선 있음 → [버리기] 활성 · `discardPath` 가드 완화 → 기존 확인창 뒤 `dropWalk()` (화면·localStorage 만 비움, 채널 무손).
- 시안 말풍선만 있을 때 안내 문구 새로.

## 시험 (실제 명령 · 종료 코드)
- 새 시험 `scripts/__tests__/sim-flow2-proposal-reset/{playwright.config.mjs, proposal-reset.e2e.spec.mjs}` (1개)
  - 고치기 전: `SHOT_DIR=… npx playwright test -c scripts/__tests__/sim-flow2-proposal-reset` → **exit 1 · 1 failed**
    - `toBeEnabled` Received: disabled `<button disabled … title="걸은 단계가 없어요" data-testid-reset-path="reset-path-btn">버리기</button>` (돌아가기 뒤 · 새로고침 뒤 둘 다)
    - `[data-testid-end-fail="default"]` Expected 0 Received 1
    - end-note Received "말풍선이 1개 달려 있어 기본값이 \"실패로 종료\"예요. …"
    - 마지막 `locator.click: Timeout 20000ms exceeded` (버리기 disabled)
  - 고친 뒤: 같은 명령 → **exit 0 · 1 passed (36.0s)** — 버리기 후 localStorage null · 다시 새로고침해도 말풍선 0 · 채널 bubbles 에 그 말풍선 1개 그대로.
- 설계심 기존 e2e (고친 뒤, 각 `npx playwright test -c scripts/__tests__/<d>`):
  - sim-flow exit=0 · 103 passed · sim-flow2-proposal exit=0 · 9 passed 1 skipped · sim-flow2-fail-case exit=0 · 12 passed · sim-flow2-library exit=0 · 18 passed · sim-flow2-merge exit=0 · 4 passed 1 skipped → **합계 146 passed · 0 failed · 2 skipped** (+ 새 시험 1 passed)
- sim-unit `node .github/workflows/sim-unit-check.mjs` → exit 1 · "파일 141개 · 시험 2094개 · 문제 19건" — **origin/main 그대로(고침 되돌려서)도 exit 1 · 같은 19건**(diff 동일). 전부 scripts/test 의 ci-watch-v2 · ci-watch-m2-1129-k · runner-alerts · tower-m2-1203-e · hub-runner-usage-limit (로컬 환경 의존 · 셸과 무관). PR CI 의 sim-unit 은 **pass**(charter · dup-gate 도 pass).
- 미검증: 다른 sim-flow2-* 폴더(reply · outbox · parts · promote · fail-material 등)와 sim-timeline · sim-approval 은 이번에 안 돌림. Kyu 실제 브라우저(기존 localStorage 남은 상태)에서의 확인은 머지·재기동 뒤라 미검증.

## #305 겹침
- #305(`M3-1214-K`, OPEN · 미머지) 파일 목록(merge.mjs · merge.js/css · serve.mjs · merges.mjs · 시험들) 과 **겹침 없음** → 고정 머리대로 진행.
- 오른쪽 "말풍선 달기" 칸은 같은 파일 `sim/core/shell/flow.js`(origin/main :118-160)에 있음 — 그 줄은 손대지 않음. PR 본문에 적음.

## 선택지 / 채택 / 이유
- 버리기 범위: 보낸 말풍선만 남았을 때만 vs 단계 0 + 말풍선 있음 → 후자. 안 보낸 말풍선만 남아도 똑같이 갇히므로; 확인창이 몇 개 사라지는지 먼저 묻는다.
- 시안 말풍선 판별: kind vs 대상의 `proposal` 표시 → 표시. 시안 위에선 kind 가 늘 change 라 진짜 화면 "화면 바꾸기"와 구별 불가.
- 새로고침 복원(M3-1212-G)은 그대로 두고 판정만 고침.

## 건드린 파일 (relay · 가지 M3-1217-A · 커밋 c6a8ce9d0 · 05a66c780)
- sim/core/shell/flow.js
- scripts/__tests__/sim-flow2-proposal-reset/playwright.config.mjs (새)
- scripts/__tests__/sim-flow2-proposal-reset/proposal-reset.e2e.spec.mjs (새)
- m3/M3-1217-A-screenshots/{before-1-back,before-2-reloaded,after-1-back,after-2-reloaded,after-3-discarded}.png (새)

## 이연 순증감
- 새로 미룸 0 · 끝낸 미룸 0 → **순증감 0** (오른쪽 "말풍선 달기" 칸 없애기는 원래 M2-1216-B 몫 · 이번 신규 이연 아님)

## 메모
- 리포트는 지시대로 이 경로에만 씀(relay 리포에 쓰지 않음 · 단계별 뼈대 push 생략).
- worktree `~/projects/curiocity-relay-wts/M3-1217-A` 에 시험 실행용 `node_modules` 링크(→ pos-m3/node_modules · 커밋 안 함)가 남아 있음.
