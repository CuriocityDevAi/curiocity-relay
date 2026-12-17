M0-1217-U · relay #341 APPROVE · blocker 0 nit 4 · 범용 5항 통과 3/해당 없음 2 (빠짐 0) · 본 head de1bf951eee73db6dacdd78fd97ff994d826a562

## 쉬운 말 결론
1. **다른 앱으로도 도나**: 돕니다. 견본 앱(sample-toy · 레인 이름 전혀 다름)으로 타임라인 고르기 3/3 · 실패 창 4/4 를 각 3회 돌려 모두 통과(건너뜀 0). 시험에 "POS" 를 박자 견본 앱 쪽이 빨강이 됐습니다.
2. **기존 시험이 느슨해졌나**: 아닙니다. POS 쪽 단언은 줄지 않았고(옮겨간 1개 · 늘어난 2개), POS 앱도 각 3회 통과, 기존 sim-flow 103/103, 헌장 36 = main.
3. **머지해도 되나**: 됩니다. CI 3개 초록 · main 과 충돌 없음. 남은 것은 nit 4개(새 앱을 붙일 때 시험 파일에 앱 목록을 손으로 더해야 하는 점 등)뿐입니다.

## PR 리뷰
- 리포 · PR 두 번 확인: `CuriocityDevAi/curiocity-relay` #341 · 가지 M3-1217-R · head de1bf951e (시작 때와 같음)
- 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/341#pullrequestreview-6389175103 (COMMENT · 본문 첫 줄 `판정: APPROVE` · commit_id de1bf951e)

## 실제로 친 명령 · 종료 코드 · 합계
(worktree ~/projects/curiocity-relay-wts/M0-1217-U detach · node_modules 는 M3-1212-J 심링크 · 끝난 뒤 worktree · 심링크 지움)
| 명령 | exit | 결과 |
|---|---|---|
| npx playwright test -c scripts/__tests__/sim-flow2-timeline-select --project sample-toy ×3 | 0·0·0 | 3 passed ×3 · skip 0 |
| npx playwright test -c scripts/__tests__/sim-flow2-fail-direct --project sample-toy ×3 | 0·0·0 | 4 passed ×3 · skip 0 |
| … -c sim-flow2-timeline-select --project meros-pos-cd ×3 | 0·0·0 | 3 passed ×3 |
| … -c sim-flow2-fail-direct --project meros-pos-cd ×3 | 0·0·0 | 4 passed ×3 |
| … -c sim-flow2-timeline-select (두 project) | 0 | 6 passed |
| … -c sim-flow2-fail-direct (두 project) | 0 | 8 passed |
| npx playwright test -c scripts/__tests__/sim-flow | 0 | 103 passed (13.6m) |
| 망가뜨리기 (별도 scratch worktree · 커밋 안 함 · 지움): `firstLane: 'POS'` · --project sample-toy | 1 | 2 failed 1 passed — Expected "대상: POS · 전구 조작 화면" / Received "대상: 전구 조작 · 전구 조작 화면" → 빨강 1/1 |
| bash scripts/sim-charter-check.sh --mode report (head · main) | 0 · 0 | TOTAL:36 · TOTAL:36 |
| gh pr checks 341 | 0 | charter · dup-gate · sim-unit pass |
| git merge-tree --write-tree origin/main de1bf951e | 0 | f3e4e7619 · 충돌 없음 |
| 매 회 뒤 lsof 8099 · 8190~8239 LISTEN | — | 0 |

로그: `~/curiocity-live/M0-1217-U/` (toy-*.log · pos-*.log · pos-summary.txt · all-tl.log · all-fd.log · break.log · flow.log · review.md)

## 약속 유지 (diff 맞대기)
- 타임라인 spec: expect 46→47 (레인 ≥2 단언 추가). 레인 라벨 단언은 main 과 같이 window.laneLabel(설정).
- 실패 창 spec: expect 66→65 = readLanes 의 레인 수 단언이 lanes.mjs 로 옮겨감(같은 단언). everyLaneOnScreen 팝업 뒤 1회 추가. meros 는 walk 데이터로 예전처럼 실제 클릭.

## 범용 5항
1 intake app — 해당 없음 · 2 레인 수 무관 — 통과(nit 4) · 3 whereOf 3레인 — 해당 없음 · 4 단계 사진 — 통과 · 5 앱 이름·경로 — 통과(36=36 · 두 폴더 "POS"/"손님" 0)

## nit
1. app-stacks.mjs 에 project 목록 · 걷기 데이터(croissant)가 박힘 → 새 앱마다 이 파일 수정 필요 · sim/apps/<id> 데이터에서 읽게.
2. sample-toy 는 단계를 셸 상태에 직접 넣음 — 누르면 단계가 잡히는지는 견본 앱에서 미검증(PR 이연 1 과 같음).
3. 8099 가 이미 떠 있으면 남의 앱 서버를 그대로 씀.
4. 타임라인 시험은 앞 레인 2개만 · everyLaneOnScreen 미호출.

## 이연 순증감: +0 (리뷰만 · 새로 미룬 것 0 − 끝낸 것 0. nit 4 는 PR 리뷰에 기록, 일감 발부는 오케 판단)
