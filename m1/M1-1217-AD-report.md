M1-1217-AD · relay #348 · head 4022613fb · 새 e2e 7/7 ×3 (+ sample-toy 7/7) · sim-flow 103/103 · charter 합계 36(main 36)

쉬운 말 결론
1. 설계심 왼쪽 사이드바가 위에서부터 '제안 → 진행 중 → 경로 목록' 순서가 됐고, 감시 장치 상태는 맨 아래 한 줄로 늘 보인다.
2. 쓸모없던 '보낸 말풍선' 칸은 '진행 중' 칸이 됐다. 답이 안 온 것만 보이고, 누르면 그 말풍선이 있는 창이 열린다. 답이 오면 빠지고, 비면 칸이 숨는다.
3. 칸마다 접을 수 있고 새로고침해도 기억한다(처음엔 경로 목록만 접힘). 줄이 많아도 사이드바가 아래로 늘지 않고 칸 안에서 스크롤한다.

막힌 것: 없음.

## 한 일
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/348 (브랜치 M1-1217-AD · 바탕 origin/main 43cc83f6d · 머지 안 함)
- 고친 파일
  - sim/core/shell/sidebar.js: 칸 순서 SIDEBAR_ORDER, 바닥 줄, 진행 중 칸, 접기 기억, 칸 스크롤과 포커스 유지, 머리 주석
  - sim/core/shell/sidebar.css
  - sim/core/shell/intake.js: renderIntakeSection 만 고침 (한 줄 모양)
  - sim/core/shell/proposal.js: renderProposalChain 만 고침 (고를 것 / 지난 제안 N개)
  - 시험: scripts/__tests__/sim-flow2-sidebar/** (새 stage2-sidebar-reorg 스펙, sample-toy config, 기존 스펙 갱신), sim/core/shell/__tests__/sidebar.test.mjs, .github/workflows/sim-unit-floor.txt (466 → 471)
  - 범위 밖이지만 새 모양에 맞춘 시험 한 곳: scripts/__tests__/sim-flow2-intake/stage2-intake.e2e.spec.mjs. 말풍선별 접수 줄이 '진행 중' 칸으로 옮겨 가서 찾는 자리만 바꿨다. intakeLabel · intakeLabelOf · renderer.js · flow.js 는 건드리지 않았다.
- 선택지 · 채택 · 이유 (PR 본문에 적음)
  - 줄 클릭: 제안이 달린 말풍선이면 제안 창, 그 밖에는 보낸 말풍선 창에서 그 말풍선을 반짝여 보여 준다. 지난 걸음의 말풍선은 지금 걸음의 단계로 옮겨 갈 수 없어서 이렇게 정했다.
  - 높이: 100vh 를 칸들이 flex 로 나눠 쓴다. 칸 하나는 60% 까지, 펼친 칸은 최소 96px, 칸 안은 overflow:auto.

## 실측 증거 (모두 실제로 돌림)
| 명령 | 결과 |
|---|---|
| `cd sim && npm run test:unit` | exit 0 · 돈 시험 471개 초록 |
| `npx playwright test -c scripts/__tests__/sim-flow2-sidebar` ×3 | exit 0 ×3 · 15/15 (새 7 + 기존 8) |
| `... -c scripts/__tests__/sim-flow2-sidebar/playwright.sample-toy.config.mjs` ×2 | exit 0 · 7/7 |
| `-c scripts/__tests__/sim-flow2-intake` | exit 0 · 2/2 |
| `-c scripts/__tests__/sim-flow2-reproposal` | exit 0 · 3/3 |
| `-c scripts/__tests__/sim-flow` | exit 0 · 103/103 (14.3m) |
| `bash scripts/sim-charter-check.sh --mode report` | 합계 36 · main(43cc83f6d) 36 |
| 망가뜨리기: 접기 기억 저장 줄 제거 | ② 빨강 (exit 1) → 되돌림 |
| 망가뜨리기: answered 거르기 제거 | ⑤ 빨강 (기대 1 · 실제 2) → 되돌림 |

- 로그: ~/.hub-runner/reports/m1/M1-1217-AD/logs/ (sb-run1..3 · intake · reprop · flow · toy2 · break1 · break2)
- 실제 브라우저(Playwright) 스샷: ~/.hub-runner/reports/m1/M1-1217-AD/shots/
  - default-sidebar-full.png: 사이드바 전체
  - default-sidebar-folded.png: 칸 접힘
  - default-sidebar-section-scroll.png: 줄 30개일 때 칸 안 스크롤 · 바닥 줄 보임
  - sample-toy-*.png: 견본 앱으로 찍은 같은 세 장
- 미검증: CI 결과(PR 을 올린 뒤 아직 보지 않음) · Kyu 의 실제 채널 데이터로 본 모양.

## 범용 5항
- 2(레인 수 무관): e2e ⑥ 이 설정의 모든 레인을 돌며 가로 스크롤 0 을 확인하고, sample-toy 로도 돈다.
- 5(앱 이름 · 경로): 새로 늘어난 것 없음. charter 합계 36 = main 36.
- 1 · 3 · 4: 이번 일감과 해당 없음.

## 이연 순증감: 0
(새로 미룬 것 0 − 이번에 끝낸 미룬 것 0)
- 참고: 채널에서 읽은 옛 말풍선 중 접수 기록이 없는 것은 '아직 아무도 안 봄'으로 진행 중 칸에 남는다(요구대로 intake 만으로 거름). 줄이 많아져도 칸 높이 상한 안에서 스크롤된다. 옛 말풍선을 답 카드로도 거를지는 정해 둔 결정이 아니라서 이연으로 세지 않았다.
