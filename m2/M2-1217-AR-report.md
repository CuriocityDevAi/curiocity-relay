M2-1217-AR · relay #352 · head 6a6374ebf · 단위 21/21 (전체 491/491) · e2e 2/2 · CI 3/3 초록 (charter · dup-gate · sim-unit)

쉬운 말 결론
1. 대화 레인 부품이 생겼다: 손님 · 봇 · 직원 세 사람의 말이 한 대화창에 순서대로 보이고, 봇이 직원에게 넘기면 구분선이 한 줄 생긴다.
2. "손님 눈" · "직원 눈" 을 고르면 그 사람이 보내거나 받은 말만 보인다. 모르는 종류의 말은 빠지지 않고 회색 한 줄로 보이고, 대화창 사진(png + 글)도 낸다.
3. 아직 설계심 화면에는 안 보인다. 셸에 끼우는 한 줄은 다음 일감(U5) 몫이고, 시험 화면 스샷을 PR 에 붙였다.

## 바뀐 것 (relay 브랜치 M2-1217-AR · PR #352)
- 새 파일: `sim/core/shell/lanes/chat/{model,render,snapshot}.mjs` · `sim/core/shell/lanes/index.mjs`(laneMaker(kind))
- 시험: `lanes/chat/__tests__/chat-lane.test.mjs`(단위 21) · `chat-lane.e2e.spec.mjs`(e2e 2 · 빈 포트 정적 서버) · `fixtures/three-party.messages.json`(가짜 말 목록) · `fixtures/harness.html` · 스샷 `chat-lane.e2e.png`
- `.github/workflows/sim-unit-floor.txt` 470 → 491
- 기존 셸 파일(flow/sidebar/intake/renderer/app.js) · stack.mjs · serve.mjs 안 건드림. 실채널 · 상시 서버(8094/8095) · 러너 폴더 · Air 쓰기 0. 진짜 LLM · WhatsApp 호출 0.

## 선택지 3줄
- (가) chatscope(React) 설치 (나) 바닐라 DOM · 모양만 참고 (다) 셸 h() 재사용
- 채택 (나). 셸은 React 없는 전역 스크립트라 chatscope 는 React+번들이 새로 들어옴 · 설치 0 · 셸 파일 안 건드림.

## 실측
- `cd sim && npm run test:unit` → exit 0 · "sim-unit 초록 · 파일 44개 · 돈 시험 491개 · 바닥 값 491 · 문제 0건"
- `npx playwright test -c chat-lane.playwright.config.mjs` → 2 passed
- 망가뜨리기(scratch · 커밋 안 함): views 거르기 줄 삭제 → 단위 pass 18 · fail 3 → 되돌림 21/21
- `bash scripts/sim-charter-check.sh --mode report` → TOTAL:36 (= main 36). 중간에 e2e 변수 `over` 가 헌장 용어와 겹쳐 38 이 됐고 이름을 바꿔 36 으로 되돌림(커밋 6a6374ebf).
- 한 번 관찰: e2e 직후 겹쳐 돌린 test:unit 1회가 "문제 7건" 빨강이었으나 내용 확인 전 다시 돌리니 초록 · 이후 2회 · CI 모두 초록. 원인 미검증(동시 부하 추정).
- CI: charter pass · dup-gate pass · sim-unit pass (PR #352)

## 범용 5항
1 intake app — 범위 밖(intake 안 씀) · 2 레인 수 무관 — e2e 가 설정의 모든 레인을 띄우고 가로 스크롤 0 확인 · 3 whereOf — 범위 밖(안 건드림) · 4 사진 레인 무관 — 이름에 iframe/pos/cd 없음(단위 시험 고정) · 5 앱 이름 — 헌장 합계 main 과 같음 · 기대 라벨은 설정에서 읽음.

## 남은 것 · 이연
- 셸 연결 한 줄(U5 몫) · e2e 의 CI 편입(기존 셸 e2e 처럼 로컬만) · 견본 설정에 견본 대화 칸 없음(가짜 말 목록은 시험 fixture 로).
- 이연 순증감: +2 (새로 미룸: 셸 연결 1 · e2e CI 편입 1) − 0 (끝낸 미룸) = +2
