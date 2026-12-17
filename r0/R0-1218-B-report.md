R0-1218-B · relay #355 CHANGES · blocker 2 nit 5 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 857b54482cf2cb9cc39d8cc8dde54b13505d2f5a

쉬운 말 결론
- 정말 되나: 가짜 WhatsApp(글 · 버튼 · 목록)과 가짜 LLM(정해진 답, 답이 없으면 빨강)은 실제로 돈다. 쌓인 말을 대화 레인에 넣으니 셋 다 그려졌다.
- 전과 똑같은가/안전한가: 같은 입력이면 기록도 매번 같다. 하지만 새는 길 막기는 Node 의 fetch 만 막는다. http · https · 소켓으로 나가는 요청과 CareAgent 가 도는 workerd 는 막지 못하는데, PR 은 막는다고 적었다.
- 머지해도 되나: 아직 안 된다. 막기 범위를 넓히거나 못 막는 곳을 정직하게 적은 뒤 다시 판정해야 한다. 머지해도 기존 화면 · 서버에는 영향이 없다(새 폴더뿐).

Kyu 확인 항목: 이번 PR 은 설계심 화면에 보이지 않는다(기동에 연결하는 다음 일감 뒤에 확인).

## PR 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/355#pullrequestreview-6401561858 (`curiocity-relay/pull/355` 맞음 · commit_id 857b544 · 본문 첫 줄 "판정: CHANGES")
- REQUEST_CHANGES 는 같은 계정이라 거절됨("Can not request changes on your own pull request") → COMMENT 리뷰로 올림

## blocker
1. B1: `guard.mjs` · `guard-preload.mjs` 는 globalThis.fetch 만 감싼다. 실측 결과 fetch=BLOCKED, http · https · net 은 NOT_BLOCKED(ENOTFOUND, 곧 DNS 조회까지 나감). Node 앱이 axios · got 같은 http 계열을 쓰면 요청이 새고 빨강도 0이다.
2. B2: workerd(wrangler dev)에는 preload 가 걸리지 않는다. 주소를 코드에 박은 workerd 앱은 막을 수 없는데, PR 본문 (다)와 guard.mjs:1 은 "guard 로 막고 빨강"이라고 적었다(막지 못하는 경우를 막는다고 적음).

## nit
1. 시험 번호 표시 무늬 `/시험|test|sim/i` 가 느슨하다.
2. kind "msw" 라는 이름이 헷갈린다.
3. LEAK_URL 이 없으면 막기만 하고 기록은 남지 않는다.
4. IP · 별칭 호스트로 가는 요청은 걸리지 않는다.
5. merge-tree 에서 sim-unit-floor.txt 바닥 값이 충돌한다.

## 요구 대조
REQ 1·2·3·5 됨. 4 안 됨(B1 · B2). 6 됨(망가뜨리기 재실행은 미검증). 파일:줄 근거는 리뷰 본문에 있다.

## 실제로 친 명령 · 종료 코드 · 합계
- `git worktree add --detach ~/projects/curiocity-relay-wts/R0-1218-B origin/pr355`(head 857b544): 리뷰 전용, 커밋 없음
- `node --test sim/core/fakes/__tests__/` ×3 → exit 0/0/0 · 16/16 ×3 · 흔들림 0
- `cd sim && npm run test:unit` → exit 0 · tests 518 pass 518 fail 0 · 40초
- `SIM_FAKES_BLOCK=sim-probe.invalid node --import …/guard-preload.mjs probe.mjs`(scratchpad) → exit 0 · fetch BLOCKED · http/https/net NOT_BLOCKED
- 왕복 탐침 rt.mjs(견본 careagent 레인 · 메시지 6건 · 두 번 실행) → exit 0 · 상태 200,200,200,400,200,500 · verdict red(problems 2: 시험 번호 아님 · 정해진 답 없음) · chatRows 에 text,text,button,list · 두 번의 기록이 같음 true
- `bash scripts/sim-charter-check.sh --mode report` → head TOTAL:36 · main(임시 워크트리, 확인 뒤 지움) TOTAL:36
- `git diff --stat origin/main...HEAD` → sim/core/fakes/** 11개 + sim-unit-floor.txt 1개
- `git merge-tree --write-tree origin/main HEAD` → sim-unit-floor.txt 충돌 1개(바닥 파일)
- 끝난 뒤 내가 띄운 프로세스 · 포트 0(lsof 확인). 실채널 · 상시 서버 · 러너 폴더 쓰기 0. 진짜 LLM · WhatsApp 호출 0(탐침은 .invalid 호스트만 씀)

## 이연 순증감
+0 (새로 미룬 것 0 − 끝낸 것 0. 망가뜨리기 재실행 미검증 1건은 리뷰 범위 안의 확인 생략이라 이연으로 세지 않음)
