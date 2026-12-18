R0-1218-E · relay #355 CHANGES · blocker 1 nit 5 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 7220d96e7c79ff55b1aae3593aefb6bf586930fd

쉬운 말 결론
- 정말 되나: 보통 node 앱이 진짜 WhatsApp · LLM 으로 나가는 길은 이제 다 막히고 기록된다(첫 지적 B1 풀림). CareAgent 같은 workerd 앱도 Miniflare API 로 띄우면 막힌다.
- 전과 똑같은가/안전한가: `wrangler dev` 로 띄운 앱은 막을 수 없어서 빨강이 나와야 한다. 그런데 막기 장치를 실행 명령에 같이 걸면, 앱은 안 막혔는데 판정이 초록으로 나온다(3번 해서 3번 다). 내 컴퓨터 안 주소로 가는 정상 요청은 그대로 잘 된다.
- 머지해도 되나: 아직 안 된다. "어느 실행기에 장치가 붙었나"까지 보게 고치고 시험 1개를 넣은 뒤 다시 판정한다. 새 폴더뿐이라 지금 화면 · 서버에는 영향이 없다.

Kyu 확인 항목: 이번엔 설계심 화면에 안 보임(기동 연결 뒤 확인).

## PR 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/355#pullrequestreview-6412086698 (`curiocity-relay/pull/355` 맞음 · 올리기 전 두 번 확인 · commit_id 7220d96e7 · 본문 첫 줄 "판정: CHANGES")
- 같은 계정이라 처음부터 COMMENT 리뷰로 올림

## blocker
1. B2-잔여: `sim/core/fakes/hub.mjs:165` 는 붙은 장치의 개수만 센다. `guard-preload.mjs:19` 는 wrangler CLI(node) 프로세스에서도 "장치 붙음"을 알린다. 그래서 workerd 는 안 막혔는데 초록이 된다.
   - `wrangler dev` 그냥: 워커 fetch 안 막힘 · guards 0 · 빨강 "막는 장치 없음"(맞음)
   - `NODE_OPTIONS=--import guard-preload.mjs` + `wrangler dev`(2회): 안 막힘 · leaks 0 · guards 3 · **초록**
   - `node --import guard-preload.mjs wrangler.js dev`(1회): 안 막힘 · leaks 0 · guards 2 · **초록**
   - 제안: 허브가 막아야 할 실행기를 받고, 그 실행기마다 장치가 붙어야 초록. 시험 = workerd 가 필요한데 node 장치만 붙으면 빨강.

## 지난 지적 대조
- B1 풀림: `guard-node.mjs:60-98`
- B2 절반: Miniflare 풀림(`hub.mjs:152`) · wrangler dev 는 위 blocker
- nit1 풀림(`whatsapp.mjs:13-15`) · nit2 풀림(`config.mjs:9`) · nit3 풀림(`guard-preload.mjs:15`) · nit4 풀림(`guard.mjs:7` 문서화) · nit5 풀림(main 충돌 0)

## nit
1. `new Worker(코드, { eval: true })` 안의 fetch · https 는 안 막힘(파일로 띄운 worker 는 막힘).
2. preload 없이 띄운 자식 프로세스 · dgram(UDP)은 안 막힘. 범위 표에 적을 것.
3. http2 는 막히지만 `connect` 이벤트가 먼저 나오고 오류 이름이 `ERR_SOCKET_CLOSED` 로 보임.
4. http2 · undici · WebSocket 은 막히지만 작업자 시험에 없음.
5. `pull/356/head` 와 `sim-unit-floor.txt` 충돌(바닥 값).

## 범용 5항
1 해당 없음(intake 안 씀) · 2 해당 없음(새 화면 없음) · 3 해당 없음(whereOf 안 건드림) · 4 통과(fakes 에 iframe/pos/cd 0) · 5 통과(헌장 합계 main 과 같음)

## 실제로 친 명령 · 종료 코드 · 합계
- `node --test sim/core/fakes/__tests__/` ×3 → exit 0/0/0 · 38/38 ×3 · 흔들림 0
- `cd sim && npm run test:unit` 1회 → exit 0 · 553/553 · 46초
- 프로브(`node --import guard-preload.mjs probe.mjs` · `.invalid` 호스트) → exit 0 · fetch · http · https · net · tls · undici · 이름 import · http2 · WebSocket 막힘 · dgram 안 막힘 · 로컬 주소 8가지 전부 통과
- `wrangler dev`(storeport 설치본 · 포트 18931/18941/18951/18961) 4회 → 위 blocker 표
- Miniflare API(작업자 run2.mjs 를 이 head 로) → exit 0 · 붙이기 전 빨강 "막는 장치 없음" → 붙인 뒤 599 · leaks 1 · via workerd.outbound
- 망가뜨리기 14가지(사본에서 · `fakes-guard.test.mjs`) → 14/14 빨강 · 안 망가뜨린 사본은 22/22 초록
- `git merge-tree --write-tree origin/main HEAD` → 충돌 0 · `origin/pr356` 과는 바닥 파일 1개 충돌
- `bash scripts/sim-charter-check.sh --mode report` → head TOTAL:36 · main 과는 같은 방식(git archive 사본)으로 비교해 168 = 168 · 증가 0
- CI(head 7220d96e7): charter · sim-unit · dup-gate 초록 3/3
- 끝난 뒤 이 리뷰가 띄운 프로세스 · 포트 0. 리뷰용 worktree 는 지움(커밋 없음)
- 실채널 · 상시 서버 쓰기 0. 러너 폴더는 `git fetch` 와 worktree 만들기/지우기만 함. 진짜 LLM · WhatsApp · 결제 호출 0

## 미검증
- node 앱과 workerd 앱을 한 허브에 같이 띄운 경우: 코드로만 봄(개수만 세므로 같은 구멍).

## 이연 순증감
+0 (새로 미룬 것 0 − 끝낸 것 0)
