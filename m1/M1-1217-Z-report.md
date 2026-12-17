M1-1217-Z · 착지 · relay PR #340 · sim-timeline 12/12 · 원인 = 시험 낡음 · head 394dcd0c1

## 쉬운 말 결론
- main 에서 늘 빨갛던 설계심 Shift+클릭 시험(#5)은 앱 고장이 아니라 시험이 낡은 것이었다.
- 12-17 #325 부터 말풍선 창이 고른 대상 바로 옆에 떠서, 시험이 옆 카드를 누를 때 그 창을 눌렀다.
- 시험을 지금 화면에 맞추고 지키던 약속(단계 0 · 앱에 이벤트 0 · 대상 쌓임 · Esc 로 풀림)은 그대로 둬서 12/12 를 세 번 연속 통과한다.

## 진단
- 마지막 초록 `a53055679` (#324) · 첫 빨강 `accc13c2e` (#325 떠 있는 말풍선 창) — `sim/core/shell` 만 각 시점으로 돌려 #5 단독 실행: ✓ exit 0 / ✘ exit 1.
- 실패: `scripts/__tests__/sim-timeline/timeline.e2e.spec.mjs:96` `sel` 길이 2 기대 · 받은 것 1 (`product-handle_croissant_card`).
- 원인: `sim/core/shell/flow.js:143-145` `placePopover` 가 창을 마지막 대상 오른쪽 아래에 둔다 → card(1) 가운데가 창에 가림 (card1 중심 elementFromPoint = `SPAN.bp-sub`). #325 계획서 3-3 대로의 설계라 회귀 아님.

## 한 일 (파일 = scripts/__tests__/sim-timeline/** 만)
- #5: 오른쪽 → 왼쪽 카드 순으로 고르고, "다음 대상이 창에 안 가림"을 먼저 단언 · 첫 클릭 직후 앱 이벤트 0 · 대상 2개 순서 · 창의 "대상: <레인 label>" · Esc 뒤 대상 0 · 창 닫힘 · 앱 이벤트 0.
- 레인 id · label 을 `/sim-config.json` 에서 읽음 (`#frame-` · `#btn-screen-` · `#preset-` · 타임라인 칩 · 단계 app/screen).
- config 에 `globalSetup: ../own-stack.mjs` (새 DB · 빈 채널 · 임시 포트 — 상시 서버 8094/8095 · 실채널 · 러너 폴더 안 씀).
- 선택지: A 창 끌어 치우기 / B 고르는 순서 바꾸고 안 가림 단언 / C placePopover 수정(파일 주인 밖). 채택 B — 시험만 고치고, 나중에 창이 다시 가리면 메시지로 바로 원인이 보임.

## 실측 (로그: /private/tmp/claude-501/s/581706378823/scratchpad/)
| 명령 | 결과 |
|---|---|
| 고치기 전 `npx playwright test -c scripts/__tests__/sim-timeline` | 11 passed · 1 failed(#5) · exit 1 (tl1.log) |
| bisect #5 @ a53055679 / accc13c2e | ✓ exit 0 / ✘ exit 1 (bis-*.log) |
| 고친 뒤 sim-timeline ×3 (+수정 중 ×3) | 12 passed — 6회 모두 (final-tl1..3.log, tl-fix1..3.log) |
| 망가뜨리기(scratch · bridge.js 가 Shift 클릭을 앱에 흘림) | #5 ✘ 3.0s `:115` "첫 Shift+클릭부터 앱에 새면 안 된다" · 원복 (break.log) |
| `npx playwright test -c scripts/__tests__/sim-flow` | 102 passed · 1 failed (#31 상태 표 · 틀림 있음 × 통과로 종료 · `:311` force click "not visible") · exit 1 → 그 1건 재실행 ✓ exit 0 = 흔들림. 이 PR 은 sim-flow · 앱 코드 안 건드림 (final-flow.log, flow31.log) |
| `bash scripts/sim-charter-check.sh --mode report` | TOTAL:36 — origin/main 도 TOTAL:36 (같음) |

## 이연
- 새로 미룸 1: sim-flow #31 흔들림(force click "not visible", 단독 재실행 초록).
- 끝낸 미룸 1: M0-1217-PBA 리포트 이연 "main sim-timeline #5 빨강".
- 순증감 = 0.
- 참고(판단거리 · 이연 아님): 떠 있는 창이 바로 옆 대상을 가려 여러 개 Shift+클릭 고르기가 불편할 수 있음 — 고치려면 `flow.js placePopover`(C #333 쪽 주인).
