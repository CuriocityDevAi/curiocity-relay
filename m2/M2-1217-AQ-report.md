M2-1217-AQ · relay #349 고침 · head 5e715aa5c · 걸은 경로 ×3 3/3 · 전체 ×3 3/3 초록(7p1s) · CI 3/3 초록(charter · dup-gate · sim-unit)

쉬운 말 결론
1. 흔들리던 시험 "실제로 걸은 경로"가 이제 3번 다 초록입니다. 원인은 앞 회차가 남긴 "기다리는 주문"이었습니다. 이 주문 때문에 손님 화면이 이미 바뀐 상태에서 시작했고, 시험이 화면이 바뀌는 걸 찾으려 더 걷다가 상품 상세 창에 막혀 150초 동안 멈춰 있었습니다.
2. 이제는 걷기 전에 남은 주문을 비우고 매번 같은 출발점(손님 화면 "환영")에서 시작합니다. 누르기가 막혀도 5초 뒤 멈추고 바로 빨강을 띄웁니다. 시험 기준은 느슨하게 만들지 않았습니다(단계 ≥1 · 바뀜 박스 >0 그대로).
3. 제품 코드는 바꾸지 않았습니다(intake.js 주석 한 줄만). main 을 합쳤고 바닥 값은 481 로 맞췄습니다. 같은 PR #349 에 push 했습니다(머지 안 함).

막힌 것: 없음

## 한 일
- 리포 curiocity-relay · 가지 M2-1217-AO (워크트리 ~/projects/curiocity-relay-wts/M2-1217-AQ 에서 작업 · `git push origin HEAD:M2-1217-AO`) · 시작 head 42c26966a 확인
- origin/main 합침 (merge commit 0e9933904) · `.github/workflows/sim-unit-floor.txt` 충돌 → 481 (`cd sim && npm run test:unit` "돈 시험 481개" 실측)
- 커밋 5e715aa5c:
  - `scripts/__tests__/sim-timeline-passive/timeline-passive.e2e.spec.mjs`: walk 전에 `META.reset` 를 화면에 보이는 동안 누르고(그 누름은 단계에서 지움) · 더 걷기 전 바뀜 박스 3초 기다림 · 더 누르기 click `{ timeout: 5_000 }` → 실패하면 break · walk click 15초 제한 · 주석에 더 누른 것 기록
  - `scripts/__tests__/sim-flow2-timeline-select/app-stacks.mjs`: meros-pos-cd metadata 에 `reset: [기다리는 주문 칩, quantity-trash]` (앱별 값은 원래 walk 가 있던 자리 · spec 에는 앱 이름 없음). ⚠ 발부서 [BUILD] 목록 밖 파일이지만 열린 PR 중 이 파일을 건드리는 것은 없음(gh pr list 확인) · metadata 한 필드 추가
  - `sim/core/shell/intake.js` 주석 한 줄 (nit 1)
- PR #349 본문에 '고침 1차(M2-1217-AQ)' 절 추가 (선택지 · 채택 · 이유 + 시험 합계)

## 선택지 · 채택 · 이유
- (A) click timeout+break 만 (B) 덮개가 닫히길 기다리기 (C) 걷기 전 앞 회차 상태 지우기 + A
- C 채택. A 만 넣었을 때 실측: 150초 매달림은 없어졌지만 2·3회차가 "바뀜 0"으로 18초 만에 빨강(1/3). 흔들림의 원인이 덮개가 아니라 출발 상태였음
- 디버그 실측: 고치기 전 2회차 단계 1 뒤 cd=cd.order_list(이미 바뀜) → 고친 뒤 3회 모두 cd.welcome → cd.order_list

## 실측 (명령 · 종료 · 합계)
| 명령 | 종료 | 결과 |
|---|---|---|
| `npx playwright test -c scripts/__tests__/sim-timeline-passive --project meros-pos-cd -g '실제로 걸은' --repeat-each 3` 고치기 전(합친 head) | 1 | 1 passed 2 failed (150초 · :127 덮개) — 재현 |
| 같은 것 click timeout 만 | 1 | 1 passed 2 failed (18초 · 바뀜 0) |
| 같은 것 최종 | 0 | 3 passed |
| `npx playwright test -c scripts/__tests__/sim-timeline-passive` ×3 | 0·0·0 | 7 passed 1 skipped ×3 (skip = sample-toy 설계 skip) |
| `npx playwright test -c scripts/__tests__/sim-timeline` | 0 | 13 passed |
| `npx playwright test -c scripts/__tests__/sim-flow2-timeline-select` (app-stacks 같이 씀) | 0 | 6 passed |
| `cd sim && npm run test:unit` ×4 | 0·1·1·0 | 돈 시험 481 · 바닥 481 · 빨강 2회 = `core/build/__tests__/serve-approval-script.test.mjs` 7건(socket closed · 임시 파일 ENOENT) — 이 가지에서 core/build 변경 없음 · 로컬 동시 부하로 봄 · CI sim-unit 초록 |
| `bash scripts/sim-charter-check.sh --mode report` | — | TOTAL 36 (main 36 · M3-1217-V 측정) |
| `gh run list --branch M2-1217-AO` | — | 5e715aa5c sim-charter-check success · sim-unit success · dup-gate pass |
- 로그: /private/tmp/claude-501/s/673885458061/scratchpad/logs/{before,after-walk,after-walk2,dbg*,final-walk,final-full-1..3,final-timeline,final-select,unit2}.log
- 스샷: 새로 찍지 않음 (SHOT_DIR 미지정) — 미검증

## 범용 5항
1. intake app 필드 — 해당 없음
2. 레인 수 무관 — 통과 (spec 은 LANES 와 META 만 읽음 · reset 은 첫 레인 frame 기준)
3. whereOf 레인 3개 — 해당 없음
4. 단계 사진 레인 무관 — 통과 (제품 코드 무변경)
5. 앱 이름 · 경로 — 통과 (charter 36 = main 36 · 앱별 testid 는 app-stacks metadata 에만)

## 겹치지 않기
- sidebar.js · proposal.js · intake.js renderIntakeSection · flow.js placePopover 등 안 건드림 (intake.js 는 상수 위 주석 한 줄)

## 이연 순증감
- 새로 미룬 것 0 − 끝낸 미룬 것 1(M3-1217-V nit 1 INTAKE_WATCH_SINCE 주석) = **−1**
- 남은 nit 2·3·4(app.js 후보 수집 · _markerOnly 재계산 · laneScreenGroups 주석)는 이번 발부 범위 밖으로 그대로 둠(새로 미룬 것 아님)
- 별도 관찰: serve-approval-script.test.mjs 로컬 흔들림(2/4) — 이 PR 밖 · 후속 후보
