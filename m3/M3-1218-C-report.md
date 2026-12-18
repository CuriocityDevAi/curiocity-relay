M3-1218-C · relay #355 · head 7220d96e7 · B1~B2 풀림 2/2 · 막는 길 10/10 (node 9: fetch · http×2 · https×2 · net×2 · tls · 소켓 바닥 + workerd Miniflare 1 · wrangler dev 는 못 막음 → 빨강) · CI 3/3 초록

쉬운 말 결론
1. 가짜 WhatsApp 통로의 "실제 손님에게 새어 나가는 요청 막기"가 이제 fetch 뿐 아니라 http · https · net · tls 와 맨 밑 소켓까지 막고 기록한다(길마다 시험 · 하나씩 빼 보면 12/12 빨강).
2. CareAgent 처럼 workerd 로 도는 앱은 `wrangler dev` 로 띄우면 막을 방법이 없다(설치본 확인). 대신 Miniflare API 로 띄우면 막힌다(진짜 실행으로 확인). 막는 장치가 하나도 안 붙으면 판정이 빨강 "막는 장치 없음"을 내서 모르고 지나가지 않는다.
3. nit 1·3 은 코드로, nit 2·4 는 주석으로 고쳤고, main 을 합쳐 바닥 값은 CI 실측 553 이다. PR #355 본문에 "고침 1차" 절과 막는 범위 표를 붙였다.

## 한 일
- 리포 curiocity-relay · 가지 M3-1218-A(PR #355) 이어서 · worktree `~/projects/curiocity-relay-wts/M3-1218-C`(로컬 가지 M3-1218-C → `origin M3-1218-A` 로 push) · 새 PR 없음
- 커밋: `dd012247d` origin/main 합침(바닥 파일 충돌 해결) · `7220d96e7` 고침
- 건드린 파일: `sim/core/fakes/**`(guard-node.mjs 새로 · guard.mjs · guard-preload.mjs · hub.mjs · config.mjs · whatsapp.mjs · index.mjs · 시험 fakes-guard.test.mjs · fixtures/leak-probe.mjs) + `.github/workflows/sim-unit-floor.txt`(553). 겹침 0

## B1 · B2
- B1: http.request/get · https.request/get · net.connect/createConnection · tls.connect · net.Socket.connect(바닥) 를 같은 호스트 목록으로 막고 `via` 와 함께 기록. 막을 때 DNS 조회도 안 함. 이름 import(`import { request } from 'node:http'` · `import { connect } from 'node:tls'`) · CJS 구조 분해도 시험.
- B2: 설치본 실측 — wrangler 3.114.17 `dev --help` 에 가로채기 옵션 0 · `cli.js` 에 outboundService 구현 0(타입만). Miniflare 3.20250718.3 `outboundService` 는 진짜 workerd 에서 가로챔(599 · leaks 1 · via workerd.outbound). → `hub.workerdOutbound()` 추가 · 장치 0 이면 `verdict()` 빨강 `reasons: ["막는 장치 없음"]`.
- 선택지: (가) wrangler dev CLI 가로채기 — 옵션 없음·버림 / (나) Miniflare API outboundService — 채택(실측 됨) / (다) 앱 코드에 fetch 감싸기 — 헌장 A2 밖·버림.

## 실측 증거
- `node --test sim/core/fakes/__tests__/` ×3: 3번 모두 tests 38 · pass 38 · fail 0
- 망가뜨리기(스크립트 /private/tmp/claude-501/s/648887293910/scratchpad/mutate.sh · 로그 같은 폴더 mutate.log): 12/12 빨강 · 되돌린 뒤 git status 깨끗
- Miniflare 실측(scratchpad/mf/run2.mjs): exit 0 · 붙이기 전 unguarded 빨강 → 붙인 뒤 status 599 · leaks 1
- CI head 7220d96e7: charter · dup-gate · sim-unit 초록 · "sim-unit 초록 · 파일 49개 · 돈 시험 553개 · 바닥 값 553 · 문제 0건"
- 헌장 report: 이 worktree TOTAL:36(리뷰가 잰 main 36 과 같음). 같은 방식 스냅숏 비교(git archive main vs HEAD)도 168 = 168 → 증가 0
- 끝난 뒤 이 작업 프로세스 · 포트 0(lsof 에 M3-1218-C 프로세스 0)
- 미검증: 로컬 `npm run test:unit` 전체 — `core/build/__tests__/serve-img-proxy.test.mjs`(고정 포트 18096~8 · 이 PR 과 무관)에서 로컬로 멈춰 중단함. 같은 전체 시험은 CI 에서 초록(553/553).

## 범용 5항
1. intake app 필드: 해당 없음(intake 안 씀) 2. 레인 수 무관: 해당 없음(새 화면 없음 · 레인은 `chat.channel.fake` 로 찾음) 3. whereOf 레인 3개: 해당 없음 4. 단계 사진 레인 무관: 통과(fakes 에 iframe/pos/cd 단어 0) 5. 앱 이름·경로: 통과(charter 증가 0)

## 이연 순증감: +1
- 새로 미룸 1: `wrangler dev` 로 도는 workerd 앱 막기 — U3 boot 에서 workerd 앱을 Miniflare API(outboundService)로 띄우는 일감(PR 본문에 적음)
- 이번에 끝낸 미룬 것 0
