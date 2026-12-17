M3-1218-A · relay #355 · head 857b544 · 단위 518/518 (fakes 16/16) · 왕복 초록 · 새는 길 0 · CI 3/3 초록

**쉬운 말 결론**
1. 앱이 WhatsApp · LLM 을 부르면 설계심의 가짜가 대신 받아 정해진 답을 주고, 오간 글 · 버튼 · 목록이 대화 레인 말 목록으로 쌓이는 통로(`sim/core/fakes`)를 만들었다.
2. 진짜 WhatsApp · LLM 호스트로 나가려는 요청은 막히고 빨강이 된다 — 막기를 빼면 시험이 빨강으로 바뀌는 것까지 확인했다.
3. CareAgent 는 아직 뼈대뿐이라(보내기 · LLM 코드 0) 웹훅 경로 `/webhook/whatsapp` · `/health` 만 코드로 답이 나왔고, 바깥 주소 환경 변수 이름은 앱이 보내기 코드를 넣을 때 정해진다.

## 바뀐 것 (PR #355 · 가지 M3-1218-A)
- `sim/core/fakes/` 새 폴더: `config.mjs`(fakes[] 읽기 · TODO/빈칸이면 기동 거부) · `hub.mjs`(가짜마다 127.0.0.1 빈 포트 HTTP 서버 · env 주입 · 기록 · 판정 · 닫기) · `whatsapp.mjs`(Cloud API 글/버튼/목록 받기 + 웹훅 모양 사람 말 만들기 · per_pair 줄기 · 시험 번호만) · `llm.mjs`(정해진 답 표 · 없으면 500 + 입력 기록) · `guard.mjs` · `guard-preload.mjs`(새는 길 막기) · 시험 2파일 + 가짜 앱 받침.
- `.github/workflows/sim-unit-floor.txt` 502 → 518.

## 선택지 · 채택 · 이유
- (가) MSW — 앱이 다른 프로세스(wrangler dev → workerd)라 닿지 않음 · 설치 필요 → 버림.
- (나) 작은 HTTP 서버 + `env_base_url` (채택) — 프로세스 · 런타임 무관 · 설치 0. 견본 `kind:"msw"` 는 옛 이름으로 같은 길.
- (다) HTTP(S)_PROXY — workerd 가 안 따르고 HTTPS 위조 필요 → 버림.

## 실측
- `cd sim && node --test core/fakes/__tests__/` → exit 0 · tests 16 · pass 16 · fail 0 (글 · 버튼 · 목록 왕복 · LLM 있음 4/없음 1 · 새는 길 막힘 · 두 번 같음 · 포트 0).
- 망가뜨리기(guard 막기 끔) → exit 1 · fail 3 → 되돌림(git status 깨끗).
- CI head 857b544: sim-unit 초록 · 파일 47 · 돈 시험 518 · 바닥 518 · 문제 0 (run 50172638228) · charter · dup-gate 초록.
- `bash scripts/sim-charter-check.sh --mode report` → TOTAL:36 (main 36 · 늘지 않음). 코어에 앱 이름 grep 0.
- 로컬 `npm run test:unit` 전체: 머신 부하(load 5.3)로 다른 파일들이 300초 상한에 걸려 빨강 — 로컬 전체 판정은 **미검증**, CI 로 대신.
- 진짜 LLM · WhatsApp · 결제 호출 0 · 실채널 · 상시 서버 · 러너 폴더 쓰기 0.

## CareAgent 확인 (storeport origin/main 89901d9 · 읽기만)
- env: `WHATSAPP_ACCESS_TOKEN` · `WHATSAPP_VERIFY_TOKEN` · `WHATSAPP_APP_SECRET`(주석) · base URL env 없음.
- 답 나온 TODO: inbound path / external_callbacks path = `/webhook/whatsapp` · health = `/health`. 답 없음: WA base URL env · LLM 호스트/env.

## 다음 일감 몫
- `stack.mjs` · `serve.mjs` 기동에 `hub.env` 합치기 · teardown `hub.close()` · `adapter-manifest.mjs`(U3 #353)에 `fakes[].serves` 칸 · 대화 레인 그리기가 `messages()` 읽기 · CareAgent 에 바깥 주소 env 넣기(storeport 몫).

## 이연 순증감
- 새로 미룬 것 3(기동 끼우기 · serves 스키마 칸 · CareAgent base URL env) − 끝낸 미룬 것 3(견본 TODO 중 inbound path · callback path · health path) = **0**.
