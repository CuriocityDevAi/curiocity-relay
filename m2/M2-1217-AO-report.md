M2-1217-AO · relay #349 · head 42c26966a · 손님 화면 줄 (a)누락 고침 · 단위 477 · 새 e2e 7/7 ×3 (1 skip 설계) · sim-flow 103/103

쉬운 말 결론
1. 감시 장치가 생기기 전(12-17 14:05 WIB 전)에 보낸 말풍선·되물음은 이제 "아직 아무도 안 봄 · 1063분째" 대신 회색 "이전 기록 · 상태 기록 없음"으로 보입니다. 그 뒤에 보낸 것은 예전 그대로입니다.
2. 손님 화면 줄이 "—"였던 것은 일부러 그런 것이 아니라 빠뜨린 것이었습니다. 타임라인은 그 레인에서 누른 것만 상자로 그렸고, 손님 화면은 주소가 바뀌지 않아 화면이 바뀐 것을 기록하지도 않았습니다.
3. 지금은 POS만 눌러도 손님 화면 줄에 점선 상자(예: "장바구니 화면 · 3 POS 누른 뒤 바뀜")가 생깁니다. 실제 POS로 걸어서 확인했습니다.

막힌 것: 없음.

## 1. 옛 말풍선 (intake.js 사다리만)
- `intakeLabel(intake, sentAt, watchAt, now, watchSince = INTAKE_WATCH_SINCE)` · 기록 없음 + 보낸 시각 < 시작 → state `legacy` · 회색. 같은 시각 · 시작 뒤 · 시작을 모름(null·이상값) → 지금 사다리. intake 없으면 "작업 중"/"오케 확인" 안 냄 규칙 유지(시험 있음).
- 호출하는 쪽(보내기 상태 줄 · 사이드바 접수 상태 · proposal.js chainLabel)은 인자 4개 그대로 → 기본값이 적용됨. renderIntakeSection · renderProposalChain · sidebar.* 는 건드리지 않음.
- 진단(읽기만): 채널 bubbles/BB-20261217-0254-ae3d.json at = 2026-12-16T19:54:40Z · 채널 첫 intake/_watch.json 커밋 = 2026-12-17T07:05:45Z → 시작 전 = legacy.
- 선택지: A _watch.json 에 since(감시 장치 수정 금지) / B 서버가 채널 git log 에서 계산(route·store 범위 밖) / **C 상수 채택** — 감시 장치 프로그램이 그 시각 전에는 어디에도 없어 어느 채널·앱에나 맞는 아래 경계 · 앱 이름 없음.
- **제안(감시 장치 · 이 일감 범위 밖)**: sim-channel-watch.mjs 가 _watch.json 에 `since`(처음 쓴 시각 · 그 뒤 유지)를 쓰고 store/channel.mjs readIntake 가 그 값을 넘기면 intakeLabelOf 가 이미 `watch.since` 를 먼저 씀 → 상수 없이 따라감.

## 2. 손님 화면 줄 진단 — (a) 누락 (main 기준 줄)
- sim/core/shell/renderer.js:816-833 groupStepsByScreen `if (s.app !== app) continue` → 단계 없는 레인 = 박스 0 → renderer.js:1107-1116 '—'.
- sim/core/shell/app.js:603 단계 뒤 화면 = pathname 만 → 손님 화면(주소 고정 · non_action_testids 로 화면 구분)은 바뀌어도 그대로. app.js:533 값 후보 없는 레인은 묻지도 않음.
- renderer.js:1326 screenNameAfterStep 도 누른 레인 [step.app] 만.
- 근거: 계획서 docs/plans/sim-stage2-plan-20261217.md 21줄 "타임라인 | 레인(POS·손님) × 화면 박스 × 액션 칩" — 동작 없는 레인을 비운다는 문장 없음. placeBubbles(M3-1212-E) 주석 "아무것도 안 누르고 지나간 화면이면 '화면 표시' 상자를 새로 세운다" = 지나간 화면도 상자로 보이는 것이 의도.
- 고침: app.js _laneScreenMarkers/_laneScreenOf(단계마다 모든 레인에 지도 화면 표식 보임 → 화면 id · 근거 stepLaneScreen · 표식만 물은 testid 는 값·오류 판정에 안 섞음) · flow.js EVIDENCE lanes 1줄 · state.js 1줄 · renderer.js laneScreenGroups + renderPassiveRow(점선 · 칩 없음 · 단계 번호 · "<레인> 누른 뒤 바뀜" / 처음 알게 된 화면은 "떠 있던 화면") · index.html CSS 4줄(BUILD 목록 밖 — 타임라인 CSS 가 그 파일에만 있음).

## 실측 (명령 · 종료 · 합계)
- cd sim && npm run test:unit → 0 · 돈 시험 477 · 바닥 466→477
- npx playwright test -c scripts/__tests__/sim-timeline-passive ×3 → 0/0/0 · 매회 7 passed 1 skipped(sample-toy 실제 걸음 — 바깥 주소 레인이라 단계가 안 잡힘 · 주입 시험이 그리기를 봄) · 로그 /private/tmp/claude-501/s/809088582825/scratchpad/logs/passive-{1,2,3}.log
- -c sim-timeline → 0 · 13 passed · -c sim-flow2-timeline-select → 0 · 6 passed · -c sim-flow2-intake → 0 · 2 passed · -c sim-flow → 0 · 103 passed (로그 /private/tmp/claude-501/s/809088582825/scratchpad/logs/)
- sim-charter-check --mode report → TOTAL 36 · main(깨끗한 worktree) 36
- 망가뜨리기: legacy 한 줄 삭제 → intake-status 3 fail(exit 1) · laneScreenGroups→groupStepsByScreen 되돌림 → 새 e2e 2 fail(exit 1) · 둘 다 되돌려 초록 · 커밋 안 함
- 허브 동시 상한(3) 때문에 몇 번 부팅 대기 후 재시도함 (시험 실패 아님)

## 실 브라우저 스샷 (Playwright · /private/tmp/claude-501/s/809088582825/scratchpad/shots/)
- legacy-sidebar-intake.png · legacy-sidebar-1440.png — 회색 "이전 기록 · 상태 기록 없음" + 새 것은 "아직 아무도 안 봄 · 20분째"
- passive-real-walk-timeline.png — 실제 POS 걸음: 손님 화면 줄 "대기 화면 · 1 POS 누른 뒤 떠 있던 화면" → "장바구니 화면 · 3 POS 누른 뒤 바뀜"
- passive-all-lanes-{pos,cd,ca,la}-1440.png · passive-1024.png — 설정의 모든 레인 (meros-pos-cd · sample-toy)

## 범용 5항 (범위 1·2·4·5)
1. 읽는 쪽만 · 앱 이름 안 박음(상수는 시각뿐). 2. e2e 가 설정의 모든 레인을 차례로 누른 레인으로 돌며 나머지 줄마다 박스 · 1440/1024 가로 스크롤 0 · sample-toy 포함. 4. laneScreenGroups 인자에 iframe/pos/cd 없음 · 단위 시험 레인 3개. 5. charter 36=36 · e2e 기대 문구 레인 라벨은 laneLabel(설정).

## 이연 순증감
새로 미룬 것 1 (감시 장치 _watch.json since 제안 — 감시 장치 쪽 일감) − 끝낸 미룬 것 0 = **+1**
