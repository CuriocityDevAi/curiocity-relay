M1-1219-IB · storeport #963 · 새 head 47cf51f638b5cbfe5b64764490e204146d5a04fa · blocker 1 고침 · nit 2 고침(1 · 5) · 남은 nit 4

**쉬운 말 결론**
1. 안내문의 채팅 줄에 빠졌던 "사진"을 네 언어 모두 넣었다. 리뷰가 적어 준 글 그대로다.
2. 작은 지적 여섯 가운데 둘도 고쳤다: AI 회사에 "바로 앞 대화"도 보낸다는 것, 결제 화면에 적던 번호가 창을 닫을 때까지 브라우저에 남는다는 것.
3. 아직 머지하지 않았다. M0 이 아래 "다시 볼 줄"만 보면 된다. 글은 여전히 초안이다.

**알아 둘 것**: 이 PR 에는 CI 가 돌지 않는다(`gh pr checks` = "no checks reported", 바탕이 `OKE-1226-G-next`). 상담봇(careagent-brain) 전체 시험은 이번에 돌지 않았다. 고친 파일에 상담봇 코드는 없다.

**다시 볼 줄** (https://github.com/CuriocityDevAi/storeport/pull/963)
- `apps/wing/src/wing/i18n/messages/{ko,en,id,ja}.json` 의 `privacyNotice`:
  - `items.chat.what` — blocker 1
  - `shared.ai` — nit 1
  - `items.browser.what` · `items.browser.keep` — nit 5
- `apps/wing/src/wing/privacy/rules.test.mjs` — "채팅으로 받는 것에 사진이 적혀 있다" 시험 하나
- PR 본문의 모으는 것 표에서 채팅 줄 · 쿠키 줄 · 전하는 곳
- 바탕 충돌은 앞 head 64a33d86 에서 이미 풀려 있었고, 지금 GitHub 는 MERGEABLE · CLEAN 이다.

**고치지 않은 nit 4**
- 2: 배달 메모를 배달 업체에 전하는지 — **Kyu 가 정할 것**
- 3: WhatsApp 줄 — 번호 확인 코드 발송을 켜는 일감에서
- 4: "번호도 직접 바꿀 수 있다" — 코드 발송이 꺼져 있어 지금은 바꿀 수 없다. 적으면 못 지킬 약속이라 넣지 않았다
- 6: 연락처가 보이는지 — 글을 확정할 때

**스스로 깨뜨려 본 것**
- 다른 문장이 바뀜: diff 를 줄마다 봄. 언어마다 위의 네 줄만 바뀌었다. 채팅 한 줄 말고 세 줄은 nit 1 · 5 때문에 일부러 고친 것이다.
- 하지 않는 약속이 생김: 새 글을 코드와 맞대 봄. 앞 대화 = `real-ai/client.ts`(가려서 보냄), 적던 번호 = `pickup/form.tsx` 의 `sessionStorage`, 사진 = `chatwoot/webhook.ts` 의 첨부. 새 약속은 찾지 못했다.
- 새 시험이 정말 잡는지: 한국어에서 "사진"을 빼니 그 시험이 실패(통과 5 · 실패 1). 되돌린 뒤 통과.

**돌린 것**
- wing 단위 시험(`node --test`): 353 통과 · 실패 0 · 종료 0
- `npx tsc --noEmit`(wing): 종료 0. 첫 번째는 오류 1개로 종료 2 였다. 새 worktree 에 Next 가 만드는 `next-env.d.ts` 가 없던 탓으로 보이고, 파일이 생긴 뒤 0 이다.
- `pnpm lint`(wing): 종료 0
- `git push` 종료 0. push 전 시험: wing 353 · careagent-admin 166 · careagent-contracts 419 통과, commerce-core 끝까지 통과(331초)
- `git ls-remote origin M1-1219-HY` = 내 HEAD 47cf51f6
- `check:pr` 는 발부서대로 돌리지 않음. 진짜 AI · WhatsApp · 결제 0.

**미검증**: 고친 글을 브라우저 화면으로 보지 않음(PR 의 스샷은 고치기 전 글) / 네 언어의 원어민 확인 / 상담함이 WhatsApp 프로필 이름도 남기는지

**고른 길**
- 선택지: (A) 새 가지로 새 PR (B) 새 가지 `M1-1219-IB` 에서 고쳐 #963 의 가지 `M1-1219-HY` 로 push
- 채택: B
- 이유: 발부서 [REQ] 3 이 "같은 PR(#963)에 올린다"이고, 리뷰가 그 자리만 다시 볼 수 있다

**이연 순증감**: 새로 미룬 것 4(nit 2 · 3 · 4 · 6) − 끝낸 미룬 것 0 = **+4**

걸린 시간: 21:53 ~ 22:05 WIB.
