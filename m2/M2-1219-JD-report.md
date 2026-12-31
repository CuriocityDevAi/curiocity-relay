M2-1219-JD · storeport #1040 CHANGES · blocker 1 nit 5 · 본 head 68a33242f2d86c3eaff58ed6ad29b4846614f870

**쉬운 말 결론**
1. 정말 되나: 지난번에 막은 둘은 풀렸다. "안 돼요" 류의 새 글 33개 가운데 봇의 코드가 쓰는 법으로 먼저 답해 버린 것은 0개다. 봇이 말하는 단추 이름도 지금 화면(바로 담기 #1054 까지)과 같다.
2. 전과 똑같은가: 하나가 나빠졌다. 영어로 "How can I pay?" 하고 물으면 전에는 사장이 적은 답(예: 현금이나 QRIS)이 나갔는데, 지금은 QRIS 쓰는 법만 나간다. 이 PR 의 CI 도 이것 때문에 빨갛다.
3. 머지는 아직 안 된다. 고칠 줄을 리뷰에 적었고, 넣어 보니 관련 시험이 모두 초록이다. 고친 뒤 그 줄과 상담봇 CI 만 보면 된다.

리뷰 주소(`storeport/pull/1040` 확인함): https://github.com/CuriocityDevAi/storeport/pull/1040#pullrequestreview-6579870047
같은 계정이라 COMMENT 리뷰로 올렸고 첫 줄이 `판정: CHANGES` 다.

## 🔴 오케가 따로 볼 것 (이 PR 탓이 아님)
`heavy-mac-pos-shard (1)` 도 빨갛다. M1-1219-JE 가 더한 장바구니 길 하나가 `docs/wing/STORE-ROUTES.md` 표에 안 적혀서다. 지금의 G-next 와 `OKE-1226-AF-bundle` 의 표에도 아직 없다. 묶음에서 표에 한 줄을 넣지 않으면 같은 시험이 묶음의 CI 에서도 빨개질 것이다.

## 막는 것
CI 의 상담봇 시험 5개가 빨갛다.
- 1개는 해가 바뀐 탓이고 G-next 의 #1057 이 이미 고쳤다.
- 3개는 위의 "How can I pay?" 때문이다. AI 를 부르기 전에 코드가 답하므로 진짜 AI 를 켜도 같다.
- 1개는 "주문은 어떻게 취소해요?" 가 직원에게 가야 한다는 옛 기대다. 이제 봇이 답하는 것이 맞으니 시험에서 그 줄을 뺀다.

지난 두 리뷰는 이 시험 파일들을 돌리지 않아 놓쳤다.

## 물은 것에 대한 답
- **안 되는 일**: 새 글 33개(네 언어). AI 가 "문제" 나 "모르겠다" 로 들으면 33/33 직원에게 간다. AI 가 쓰는 법으로만 잘못 들으면 17/33 이다.
- **남은 구멍**: 받아들일 만하다(nit). 목록에 없는 말로 막혔다고 한 26개 가운데 16개는, AI 까지 잘못 들으면 쓰는 법만 나간다. 코드가 먼저 답하는 것은 0이고 손님이 다시 말할 수 있어 막지 않았다. 진짜 AI 가 얼마나 잘못 듣는지는 아직 아무도 재지 않았다. 값싼 보완 둘을 리뷰에 적었다.
- **쓰는 법만 물었는데 직원에게**: 새로 지은 36개 가운데 15개. 일부러 "안 · gak" 이 든 말투를 많이 넣은 숫자다. main 에서도 봇이 답하지 못하던 글이라 막지 않았고, 흔한 "bisa cancel gak kak?" 는 한 줄로 풀린다.
- **단추 이름**: G-next `c7a70438` 과 합쳐 5/5. 글 파일에서 이름을 지우면 시험이 빨개지고, 봇은 빈 이름을 말하지 않는다.
- **23파일 밖**: G-next 를 합친 커밋이 이 PR 의 파일 밖을 바꾼 것은 0이다.
- **AI 부름 수**: 쓰는 법만이면 0번, 나머지는 1번. 늘지 않는다.
- **사이트 물음 26 · 거절 5 · 섞인 글 36**: 그대로다.

## 돌린 것 (포크 1 · 진짜 AI · 메시지 · 결제 · 바깥 부름 0)
- 두뇌 `npx vitest run tests/order-link.test.ts tests/shop-answers.test.ts tests/knowledge-routes.test.ts tests/cost.test.ts`
  - G-next 만: exit 0 · 196 통과
  - G-next + 이 PR: exit 1 · 192 통과, 4 실패
- 새 글 75개(막힘 33 · 쓰는 법 36 · 섞인 글 6)를 끝까지 돌림 → exit 0
- 리뷰에 적은 고침을 넣고 두뇌 시험 파일 13개 → exit 0 · 595 통과(내 시험 1개 포함) · `npx tsc --noEmit` → exit 0
- Wing `node --test src/modules/ask/site-help.test.mjs` → exit 0 · 5/5
- PR 의 CI: 빨강 3개(`heavy-mac-cd` · `heavy-mac-pos-shard (1)` · 둘째를 모으는 `heavy-mac-pos`)
- 로그: `/private/tmp/claude-501/s/238064550750/scratchpad/red-base.log` · `/private/tmp/claude-501/s/238064550750/scratchpad/red-review.log` · `/private/tmp/claude-501/s/238064550750/scratchpad/probe.txt` · `/private/tmp/claude-501/s/238064550750/scratchpad/pay.txt` · `/private/tmp/claude-501/s/238064550750/scratchpad/fix.log` · `/private/tmp/claude-501/s/238064550750/scratchpad/wing.log`

## 미검증
진짜 AI 의 알아듣기 · 진짜 브라우저 · Wing e2e · 고친 뒤의 두뇌 전체 시험(CI 가 본다)

일감에는 가지가 `M1-1219-JI` 로 적혀 있으나 PR 의 실제 가지는 `M1-1219-JC` 다. head 는 일감과 같다.
PR 코드 수정 0 · push 0 · 시험용 worktree 둘은 지웠다.

시간: 06:51 시작 · 리뷰 올림 06:55.

Kyu 확인 항목: 상담봇 — 고친 뒤 "How can I pay?" 를 물어 가게가 적은 결제 방법이 나오는지, "결제가 안 돼요" 를 물어 직원에게 가는지 본다.

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0)
