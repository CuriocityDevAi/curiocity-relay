M0-1217-Y · relay #350 · head e72edd13b · 새 e2e 12/12 ×3 · sim-flow 103/103 · charter 합계 36(main 36)

쉬운 말 결론
1. 설계심 위쪽 안내가 이제 짧은 한 줄(클릭 = 조작 · Shift + 클릭 = 말풍선 대상 · Esc = 선택 해제)이라 잘리지 않고, 끝의 [? 전체 안내] 단추는 늘 보입니다.
2. [? 전체 안내]를 누르면 예전 안내 전체가 항목별 목록(14줄)으로 펼쳐지고, 다시 누르거나 Esc 로 닫힙니다(키보드 Enter/Space 도 됨). 문구는 바꾸지 않고 나누기만 했습니다.
3. 시험은 전부 초록이고, 안내 줄을 옛 긴 문구로 되돌리면 새 시험이 빨강이 되는 것도 확인했습니다. 머지는 리뷰 뒤 오케 몫입니다.

막힘: 없음.

## 바뀐 것
- `sim/core/shell/app.js` — 안내 줄 부분만(HINT_SHORT · HINT_FULL 상수 · [? 전체 안내] 단추 · 펼친 목록) + Esc 처리 첫 줄(전체 안내가 펼쳐져 있으면 그것만 닫음).
- 새 `sim/core/shell/hint.css` + `sim/core/shell/index.html` 한 줄(link).
- 새 e2e `scripts/__tests__/sim-hint/`(playwright.config.mjs · hint.e2e.spec.mjs) — 앱 설정마다 project(meros-pos-cd · sample-toy), 띄우기는 `sim-flow2-timeline-select/app-stacks.mjs` · `lanes.mjs` 를 같이 씀. 레인 · 기기 프리셋 폭은 `/sim-config.json` 에서 읽음.
- 보내기 부분(M0-1217-X) · flow.js · sidebar.js · intake.js · proposal.js · renderer.js 안 건드림.

## 시험 (실측 · 워크트리 ~/projects/curiocity-relay-wts/M0-1217-Y)
| 명령 | 종료 | 합계 |
|---|---|---|
| `cd sim && npm run test:unit` | 0 | 466/466 (바닥 466 · 문제 0) |
| `npx playwright test -c scripts/__tests__/sim-hint` 1회째 | 0 | 12/12 (meros-pos-cd 6 · sample-toy 6) |
| 같은 명령 2회째 | 0 | 12/12 |
| 같은 명령 3회째 | 0 | 12/12 |
| `npx playwright test -c scripts/__tests__/sim-flow2-popover` (기존 `.hint` 자리 쓰는 시험) | 0 | 6/6 |
| `npx playwright test -c scripts/__tests__/sim-flow` (마지막 1회) | 0 | 103/103 (13.9m) |
| `bash scripts/sim-charter-check.sh --mode report` | — | 합계 36 · main(같은 워크트리 변경 치운 상태) 36 |
| 망가뜨리기(scratch · 커밋 안 함): 한 줄을 옛 긴 문구로 | 1 | ① 2개 빨강 → 원래대로 되돌림 |

- e2e 내용: ① 가장 작은 기기 프리셋 폭(meros 800 · sample-toy 480 · 사이드바는 셸 기본값=닫힘)과 1024(사이드바 열림)에서 안내 줄·핵심 문구 `scrollWidth <= clientWidth` · [?] 보임 ② [?] → 항목 수 = 옛 문구 ' · ' 로 나눈 수(14) · 문구 동일 · 한 줄에 하나 · 다시 누르기/Esc 닫힘 · Enter/Space · aria-expanded · 펼친 목록이 창 안 ③ 1024(사이드바 열림/닫힘) · 1440 에서 안내 닫힘/펼침 모두 가로 스크롤 0 · 설정의 모든 레인 화면 보임.
- 미검증: `sim/core/shell/__tests__/vlite-r1b-polish.e2e.spec.mjs`(`.hint` 에 '1·2·3 제안' 없음 확인 — 새 모양에서도 성립하나 상시 서버 포트를 써서 돌리지 않음). CI 결과는 아직 안 봄.

## 실 브라우저(Playwright) 스샷
- 좁은 폭: `/private/tmp/claude-501/s/510305952088/scratchpad/shots/hint-narrow-sample-toy-480.png` · `/private/tmp/claude-501/s/510305952088/scratchpad/shots/hint-narrow-meros-pos-cd-800.png` · `/private/tmp/claude-501/s/510305952088/scratchpad/shots/hint-narrow-meros-pos-cd-1024.png` · `/private/tmp/claude-501/s/510305952088/scratchpad/shots/hint-narrow-sample-toy-1024.png`
- 펼친 목록: `/private/tmp/claude-501/s/510305952088/scratchpad/shots/hint-open-meros-pos-cd-800.png` · `/private/tmp/claude-501/s/510305952088/scratchpad/shots/hint-open-sample-toy-480.png`
- 로그: `/private/tmp/claude-501/s/510305952088/scratchpad/` 의 e2e-1.log · e2e-2.log · e2e-3.log · popover.log · simflow.log · unit.log · break.log (임시 폴더 — 재부팅 때 지워질 수 있음)

## 선택지 · 채택 · 이유
- 선택지: A 가장 작은 기기 프리셋 폭(480/800)에서 페이지 가로 스크롤까지 0 / B 그 폭에서는 안내 자리만 보고, 가로 스크롤 0 은 셸이 받치는 1024(사이드바 열림·닫힘)·1440 에서 / C 프레임 최소 폭까지 고침.
- 채택: B.
- 이유: 480 폭은 두 레인 화면의 최소 폭(레인마다 300px)만으로 넘치는 기존 배치(안내와 무관 · 범위 밖)라 A 는 이 일감으로 초록이 될 수 없음. 안내 줄·펼친 목록이 창 밖으로 나가지 않는지는 최소 폭에서도 확인함.
- 덧: 전체 목록은 지시대로 ' · ' 그대로 나눠, 괄호 문장 "(승인·실패 저장 뒤엔 … 처음으로" / "승인한 길과 보낸 말풍선은 남음)" 이 두 줄로 갈림(문구 불변 우선 · 원하면 괄호를 지키는 나누기로 바꿀 수 있음).

## 범용 5항
1. intake app 필드 — 해당 없음.
2. 레인 수 무관 — 안내 줄은 레인과 무관 · e2e 는 설정의 모든 레인을 돌며 화면 보임 · 가로 스크롤 0 확인 · 두 앱 설정 project.
3. whereOf 레인 3개 — 해당 없음.
4. 단계 사진 레인 무관 — 해당 없음.
5. 앱 이름 · 경로 — 새로 늘지 않음(charter 36 = main 36) · 시험에 레인 라벨 · 앱 이름 박지 않음.

## 이연 순증감
- 새로 미룬 것 1(셸이 기기 프리셋 최소 폭 480 등에서 가로로 넘치는 기존 배치 — 프레임 최소 폭 300px · 범위 밖) − 끝낸 미룬 것 1(백로그 5번 안내 줄 잘림) = **0**.
