M3-1217-V · relay #349 CHANGES · blocker 1 nit 4 · 범용 5항 통과 3/해당 없음 2 (빠짐 0) · 본 head 42c26966a4257bede10c17f501d44e190fe151df

쉬운 말 결론
1. 고친 것은 됩니다 — 감시 장치 전 옛 말풍선은 회색 "이전 기록", 그 뒤 것은 예전 그대로이고, POS 만 눌러도 손님 화면 줄에 점선 상자가 섭니다(되돌리면 시험이 빨강).
2. 다른 앱으로도 돕니다 — 레인 이름·수를 가정하지 않고, 견본 앱(sample-toy 4레인)과 레인 3개 단위 시험이 초록입니다.
3. 아직 머지하면 안 됩니다 — 새 e2e "실제로 걸은 경로"가 6번 중 3번 시간 초과(흔들림)로 빨강입니다. 시험 코드의 click 한 줄에 시간 제한만 넣으면 됩니다(제품 코드 문제 아님).

막힌 것: 없음 (sim-flow 103 은 허브 동시 상한(3) — 다른 허브 M1-1217-AE 의 sim-flow 가 가동 중 — 으로 2회 부팅 거부 → 미검증)

## PR 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/349#pullrequestreview-6394096775 (리포 · PR 번호 올리기 전후 확인 · commit_id = 42c26966a)
- 같은 계정이라 REQUEST_CHANGES 거부 → COMMENT 리뷰 · 첫 줄 `판정: CHANGES`

## blocker 1 — 새 e2e 흔들림
- `scripts/__tests__/sim-timeline-passive/timeline-passive.e2e.spec.mjs:104` "실제로 걸은 경로"(meros-pos-cd) · 전체 3회 중 1회차 빨강 + 그 시험만 `--repeat-each 3` → 1 pass 2 fail (합 6번 중 3 fail · 모두 150초 시간 초과)
- 원인(trace): spec.mjs:127 `lane.getByTestId('product-list').first().click()` — `<div class="css-g5y9jx"> … subtree intercepts pointer events` → 시간 제한 없는 click 이 시험 전체 시간까지 다시 누름. 앞 회차 상태(장바구니 · 덮개)에 따라 갈림.
- 권장 고침: click 에 `{ timeout: 5_000 }` + 실패 시 break (이미 `clicked=false → break` 모양 있음) 또는 덮개 닫힘 기다리기 → `--repeat-each 3` 초록이면 APPROVE.

## nit 4
1. 경계 시각 `INTAKE_WATCH_SINCE = '2026-12-17T07:05:45Z'` 가 intake.js 상수(날짜 박힘). 어느 앱·채널에나 "그 전엔 기록이 생길 수 없음"은 맞음 · 나중에 감시 시작한 새 채널은 그 사이 것이 "아직 아무도 안 봄" 유지. `intakeLabelOf` 가 `watch.since` 우선 → 감시 장치가 since 쓰면 따라감.
2. `app.js _requestCandidateValuesForStep` 의 `cands.length === 0 return` 삭제 → spec 비고 replay.customer 있는 설정에서 손님 레인 오류 문구가 새로 수집되어 judge "화면에 오류가 떴어요" 가 뜰 수 있음.
3. `_markerOnly` 가 testid 마다 `_laneScreenMarkers()` 재계산.
4. `laneScreenGroups` 의 `!(last && last.screenId === after && cur == null)` 조건 주석 부족.

## 경계 시각 · 기준 뒤 상태
- 새 분기는 `!st && since != null && sent < since` 하나 · 같은 시각 · since 모름 · intake 있음 → 지금 사다리 그대로 (단위 시험 있음) → 기준 뒤 말풍선 상태 바뀜 없음.

## 설계 skip 1개
- sample-toy "실제로 걸은 경로" skip — 바깥 주소 레인이라 누른 것이 단계로 안 잡힘 · 같은 그리기를 주입 시험 2개가 sample-toy 로 봄 → 정당.

## 실측 (명령 · 종료 · 합계) — 워크트리 ~/projects/curiocity-relay-wts/M3-1217-V (head detach · node_modules 는 M3-1212-J 것 심볼릭 링크)
| 명령 | 종료 | 결과 |
|---|---|---|
| `cd sim && npm run test:unit` | 0 | 파일 44 · 돈 시험 477 · 바닥 477 · 문제 0 |
| `npx playwright test -c scripts/__tests__/sim-timeline-passive` 1회 | 1 | 6 passed 1 failed 1 skipped (:104 시간 초과) |
| 같은 것 2회 · 3회 | 0 · 0 | 7 passed 1 skipped · 7 passed 1 skipped |
| `… --project meros-pos-cd -g '실제로 걸은' --repeat-each 3 --trace retain-on-failure` | 1 | 1 passed 2 failed |
| `npx playwright test -c scripts/__tests__/sim-timeline` | 0 | 13 passed |
| 망가뜨리기: `git checkout origin/main -- sim/core/shell/state.js sim/core/shell/renderer.js` 후 `-g '모든 레인\|끝낸 경로'` | 1 | 4 failed (Expected 1 Received 0) → `git checkout HEAD --` 로 되돌림 · 커밋 안 함 |
| `npx playwright test -c scripts/__tests__/sim-flow` ×2 | 1 · 1 | **미검증** — 허브 동시 상한(3) 초과로 부팅 거부(다른 허브 M1-1217-AE) |
| `bash scripts/sim-charter-check.sh --mode report` | — | head TOTAL 36 · main(1093824a7 깨끗한 worktree) TOTAL 36 |
| `gh pr checks 349` | — | charter · dup-gate · sim-unit 모두 pass |
| `git merge-tree --write-tree origin/main <head>` | — | 충돌 없음 (1f10a5b58) |
| merge-tree pull/346/head (0a34aef17) | — | 충돌 없음 |
| merge-tree pull/348/head (4022613fb) | — | `.github/workflows/sim-unit-floor.txt` 한 줄 충돌 (바닥 값 · 오케가 맞춤) |
| merge-tree pull/350/head (e72edd13b) | — | 충돌 없음 |
| merge-tree pull/347/head (참고) | — | `sim-unit-floor.txt` 한 줄 충돌 |
- 시험 뒤 프로세스 · 포트: 이 워크트리 프로세스 0 · 8099/8197 비어 있음 (8091 은 다른 허브 M1-1217-AE 것)
- 로그: /private/tmp/claude-501/s/707554470924/scratchpad/logs/{unit,passive-1,passive-2,passive-3,passive-realwalk-x3,break,timeline,simflow,simflow2}.log
- trace: /private/tmp/claude-501/s/707554470924/scratchpad/trace1/ (실패 회차 · click 가로막힘 로그)
- 스샷: 새로 찍힌 것 없음 (spec 의 SHOT_DIR 은 주었으나 통과 회차가 남긴 파일 없음) — M2 리포트 스샷 참고

## 범용 5항
1. intake app 필드 — 해당 없음 (intake 를 쓰지 않음 · 읽는 쪽 앱 이름 없음)
2. 레인 수 무관 — 통과 (모든 레인 돌기 · 가로 스크롤 0 · sample-toy 4레인)
3. whereOf 레인 3개 — 해당 없음 (안 건드림)
4. 단계 사진 레인 무관 — 통과 (인자에 iframe/pos/cd 없음 · 단위 시험 레인 3개)
5. 앱 이름·경로 — 통과 (charter 36=36 · e2e 레인 라벨 laneLabel)

## Kyu 확인 항목
- 옛 말풍선이 회색 "이전 기록 · 상태 기록 없음" · POS 만 눌러도 타임라인 손님 화면 줄에 점선 상자.

## 이연 순증감
새로 미룬 것 1 (sim-flow 103 미검증 — 상한 풀린 뒤 재확인) − 끝낸 미룬 것 0 = **+1**
