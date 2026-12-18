M3-1219-B · relay #355 · head b70c3896d4a6557cae2b680a762fce3323fc94a1 · blocker 1/1 풀림 · 가짜 토큰만 · CI 3/3 초록

쉬운 말 결론
- 이름만 같은 다른 프로그램에 막는 장치가 붙어도 "안전"이라고 나오던 구멍을 막았다. 이제 실제 파일 경로로 구분하고, 지금 떠 있는 그 프로그램 전부에 장치가 붙어 있어야 초록이다. 모르면 빨강이다.
- 두 번째 안전줄을 넣었다. WhatsApp 토큰과 전화번호 id 는 가짜 값만 받고, 진짜처럼 보이면 아예 띄우지 않는다.
- 아직 못 막는 길(장치 없이 띄운 자식 프로그램 · UDP · eval worker)은 남아 있고, 그때는 가짜 토큰이 지킨다. 아직 어떤 앱에도 연결 안 된 폴더라 지금 화면 · 서버에는 영향이 없다. R0 리뷰 차례다.

## 바꾼 것
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/355 (본문 "고침 3차" 절) · 가지 `M3-1218-A` 에 push · origin/main 합침 · 새 PR 없음 · 머지 안 함
- `processes.mjs`(새) 떠 있는 목록 + 경로 판정 · `credentials.mjs`(새) 가짜 값만 · `config.mjs` `hub.mjs` `guard-preload.mjs` `guard.mjs` `index.mjs` · 시험 파일 2개 새로
- 건드린 곳 = `sim/core/fakes/**` + 바닥 파일(604 → 659)

## REQ 대조
1. 경로로 견줌 · 이름만 적으면 "경로로 적을 것" → 됨
2. 떠 있는 프로세스마다 · 목록 모르면 "모름" 빨강 → 됨
3. 리뷰 재현 · 같은 이름 둘 · 링크 · 일꾼 둘 중 하나 → 진짜 node 프로세스 시험으로 넣음
4. wrangler dev 2가지 → 진짜로 다시 돌려 빨강 유지(그냥 띄운 것도 빨강)
5. 못 막는 것 표 · 가짜 토큰 요구 · 진짜처럼 보이면 멈춤 → 됨(시험 포함)
6. 아래 실측
7. 범용 5항: 1 해당 없음(intake 안 씀) · 2 해당 없음(새 화면 없음) · 3 해당 없음(whereOf 안 건드림) · 4 통과 · 5 통과(헌장 41 = main 41)

## 실측
- `node --test sim/core/fakes/__tests__/` ×3 → exit 0/0/0 · 55/55 ×3
- 망가뜨리기 17가지 → 17/17 빨강(exit 1) · 대조 초록(exit 0)
- 진짜 wrangler 3.114.17 · Miniflare 3.20250718.3 프로브 6가지(`.invalid` 호스트 · 포트 19071~19276 · 각 1회): wrangler dev 3가지 빨강 · Miniflare 장치 붙음 599 로 막힘 · Miniflare 옆에 wrangler 하나 더 빨강 · 장치만 만들고 안 띄움 빨강
- CI(head b70c3896d): charter · sim-unit · dup-gate 초록 · "파일 53개 · 돈 시험 659개 · 바닥 값 659 · 문제 0건" · sim-e2e 는 건너뜀
- 첫 push(10a9f238a)는 charter 빨강이었다(시험 변수 이름 `over` 가 이름 검사에 걸림 · 41 → 45) → 이름 바꿔 풀림
- 도중에 찾은 결함: 막 끝나는 중인 남의 node 프로세스를 "모름"으로 세어 헛빨강 → 다시 읽기로 고침
- 끝난 뒤 시험 포트 0 · 남은 workerd 0 · 진짜 LLM · WhatsApp · 결제 호출 0 · 실채널 · 상시 서버 쓰기 0
- 로그(임시 폴더): /private/tmp/claude-501/s/298792587537/scratchpad/f1.log · /private/tmp/claude-501/s/298792587537/scratchpad/w/out-0.log

## 선택지 · 채택 · 이유
- (가) 장치 알림만 경로로 — 일꾼 하나가 빠져도 초록이라 버림
- (나) 경로 + 떠 있는 프로세스 목록 — 채택
- (다) 띄우는 일을 통로가 도맡기 — 기동 코드(범위 밖)를 바꿔야 해서 버림

## 알아 둘 것
- CareAgent 개발용 `.dev.vars` 에 진짜 토큰이 있으면 설계심은 뜨지 않는다(일부러).
- 앱을 붙일 때 설정에 `fake_runtimes`(경로)와 `credentials`(가짜 값)를 적어야 한다. 판정은 앱이 떠 있는 동안 부른다.

## 미검증
- `npm run test:unit` 전체는 로컬에서 안 돌림(CI 로 확인).
- 자식 프로세스 · UDP · eval worker 가 새는 것은 이번에 다시 재현하지 않음(앞 판정과 코드로 아는 한계).
- workerd 프로브는 mac 에서만. linux 는 CI 의 node 시험까지.
- #356 과의 바닥 파일 충돌은 이번에 다시 안 봄.

## 이연 순증감
+0 (새로 미룬 것 0 − 끝낸 것 0)
