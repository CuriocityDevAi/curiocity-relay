M3-1219-EJ · storeport #1040 CHANGES · blocker 1 nit 4 · 본 head 056586b4d100e687be56f124a00a9bb588d31b8f

**쉬운 말 결론**
1. 정말 되나: Kyu 가 물은 그 물음은 이제 맞게 답한다. 단추 이름과 차례도 실제 화면과 같다.
2. 전보다 나빠진 것이 하나 있다: 로그인이나 비밀번호 이야기에 다른 일을 섞으면 다른 일이 버려진다. "로그인은 됐는데 어제 산 케이크가 상했어요" 가 전에는 직원에게 갔는데, 지금은 로그인하는 법만 나온다.
3. 머지는 아직 안 된다. 섞인 글을 AI 나 직원에게 보내게 고친 뒤 그 부분만 다시 보면 된다.

리뷰 주소(`storeport/pull/1040` 확인함): https://github.com/CuriocityDevAi/storeport/pull/1040#pullrequestreview-6575868153
같은 계정이라 COMMENT 리뷰로 올렸고 첫 줄이 `판정: CHANGES` 다.

## 막는 것
- 섞인 글 11개를 main 과 이 PR 에 똑같이 물었다(가짜 AI). 8개에서 가게 쪽 일이 버려졌다. main 에서는 6개가 직원에게 갔고 2개는 봇이 답했다.
- 이 8개는 AI 를 부르기 전에 코드가 답해 버린다. 진짜 AI 를 켜도 같다.
- 고치는 방향과 8개 문장은 PR 리뷰에 적었다. 시험 삼아 거칠게 고쳐 보니 8개 가운데 6개가 돌아왔다. 다듬어야 쓸 수 있다.

## 물은 것에 대한 답
- 해 달라는 말 10개: 봇이 해 준 것처럼 답한 것 0개.
- 비밀번호나 메일 주소를 봇에게 보내라고 이끄는 답: 없음.
- "명령 한 줄"은 #1039 · #1041 · #1043 을 빨갛게 만들지 않는다. 넷을 합친 가지에서 명령 없이 초록이다.
- #1040 은 묶음(G-next)과도 세 PR 과도 부딪히지 않는다. 셋을 다 합치면 #1041 과 #1043 이 두 파일에서 서로 부딪힌다(`ci-walks.config.ts` · `feature-map.yaml`). 둘 다 살리면 된다.
- 올리는 차례가 바뀌어 Wing 이 먼저 올라가도 깨지지 않는다. 새 답만 봇이 올라갈 때까지 안 나온다.

## nit 4
남의 사이트(구글 · 넷플릭스) 물음에 우리 사이트로 답함 · 돌려 말한 물음은 AI 가 알아들어야 함 · "맨 아래 언어" 가 #1041 뒤에는 맨 아래가 아님 · 배달 화면에서 취소를 물으면 "이 화면에서" 라고 함.
첫째는 일감의 막는 목록에 있지만, 드물고 해가 없어 nit 로 내렸다.

## 돌린 것 (포크 1 · 진짜 AI · 메시지 · 결제 0)
- PR 의 CI: 빨강 없음. `heavy-mac-cd` · `heavy-mac-pos-shard (1)` 는 리뷰 때 대기
- 두뇌 `npx vitest run tests/site-help.test.ts tests/ladder tests/gates tests/rule-answer tests/web-chat tests/old-configs tests/limits` → exit 0 · 388 통과
- 약속 `npx vitest run` → exit 0 · 419 통과
- 두뇌 · 약속 `npx tsc --noEmit` → exit 0
- Wing `npm test` → exit 1 · 475 중 474 통과. 빨강 1개(`basics.test.mjs`)는 이 맥에서 main 도 같다
- G-next + PR 넷, Wing `npm test` → exit 1 · 480 중 479 통과. 같은 빨강 1개
- G-next + #1040, 두뇌 3파일 246 통과 · 타입 검사 exit 0 · 약속 lock 통과
- 로그: `/private/tmp/claude-501/s/078543388544/scratchpad/` 의 `brain.log` · `contracts.log` · `wing-pr.log` · `wing-merged.log` · `probe.txt` · `mixed-pr.txt` · `mixed-main.txt`

## 미검증
진짜 AI 의 알아듣기(볼 목록은 PR 리뷰에) · 진짜 브라우저에서 화면 이름이 넘어오는지 · Wing e2e · Wing 타입 검사와 lint

코드 수정 0 · push 0 · 시험용 worktree 는 지웠다.

Kyu 확인 항목: 상담봇 — 고친 뒤 비밀번호 찾기 화면에서 "그 다음은 어떻게 되나요?", 이어서 "로그인 어떻게 해요? 일요일에도 문 열어요?" 를 물어 둘 다 답하는지 본다.

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0)
