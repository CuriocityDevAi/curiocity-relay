M0-1219-BO · storeport #696 APPROVE · blocker 0 nit 6 · 본 head 2e0e0c443a4d4a1b6983e8912de9278598de951d

## 쉬운 말 결론
1. **정말 되나**: 됨. 이 화면의 서버 쪽 코드를 상담봇 서버(#695)의 진짜 웹 채팅 문에 HTTP 로 붙여(가짜 AI) 열기 → 준비된 질문 누르기 → "How much is Nastar?" → 답 "Nastar: Rp 95.000, available." 까지 한 바퀴 돌았다. 두 PR 이 서로 맞는다.
2. **전과 똑같은가 / 안전한가**: 끄면(기본) 상품 화면 코드는 예전과 같은 것을 그린다. 서버가 없거나 늦으면 칸이 아예 안 보인다. 화면은 방문자·주문 번호를 보내지 않고, 손님 글은 글자로만 그리며, 서명 비밀값은 화면에 나가지 않는다. 두 언어 다 있다.
3. **머지해도 되나**: 된다. 남은 6개는 작은 것(손님 주소 머리글을 안 보내 한 가게 손님 전체가 "주소 하나"로 묶임 등)이라 다음 일감으로 넘긴다.

## PR 리뷰
- 리포 · PR 두 번 확인: `CuriocityDevAi/storeport` #696 (head `2e0e0c44…` 시작 때와 올릴 때 같음)
- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/696#pullrequestreview-6432592488 (`storeport/pull/696` 확인 · COMMENTED · commit_id = 본 head)
- APPROVE 는 "Can not approve your own pull request" 로 막혀서 COMMENT 리뷰로 올렸고, 본문 첫 줄을 `판정: APPROVE` 로 적었다

## blocker 기준 (전부 통과)
- 꺼졌을 때 화면이 바뀌는가: 바뀌지 않음. `openProductAsk` 가 설정이 없으면 `cookies()` 를 부르기 전에 null 을 돌려준다 → `AskSlot` 의 children 이 null 이라 감싸는 div 도 안 생긴다 · `BottomBar ask=undefined` · `/api/ask` 는 404. 픽셀 0 은 작성자 실측을 인용(리뷰어가 브라우저로 다시 해 보지는 않음 = 미검증)
- 상담봇 서버가 없는데 칸이 보이는가: 보이지 않음. 1.5초 시간 초과 · 응답 약속 불일치 · ok:false 면 null 이라 칸이 없다. chat_off 는 화면에서도 숨긴다
- 화면이 방문자·주문 번호를 보내는가: 보내지 않음. 보내는 본문에 그 칸이 없다. 서버 문은 금지 칸 6개를 중첩된 곳까지 찾아 거절한다. 방문자 번호는 HttpOnly 쿠키에만 있다
- 손님 글을 HTML 로 그리는가: 아니다. `dangerouslySetInnerHTML` 0건
- 담기 단추가 가려지는가: 가려지지 않음. 묻기 칸은 고정 묶음 맨 위에 더해질 뿐이다(Safari 320×300 · 390 답 뜬 상태 사진으로 확인)
- 두 언어 가운데 하나가 빠졌는가: 빠지지 않음. `ask.*` 키 12개가 en · id 똑같다
- CI 빨강: 없음. check · route · markers-and-forbidden · docker-build 초록 · heavy-cloud 건너뜀 · heavy-mac-pos/cd 는 대기 중
- 서명 비밀값: `server.ts` 는 server-only 다. 화면으로 넘기는 값은 appId/language/productId/conversationId/lastSeq/prepared 뿐이다. `ask.tsx` 는 core.mjs 를 import 하지 않고, NEXT_PUBLIC_ 값도 없다

## 실제로 친 명령 · 종료 코드 · 합계
- `gh pr view 696 -R CuriocityDevAi/storeport --json headRefOid,...` → head 2e0e0c44 (exit 0)
- `git worktree add --detach ~/curiocity-live/rv-M0-1219-BO 2e0e0c44` · `pnpm install --frozen-lockfile --offline` → exit 0
- `pnpm test` (apps/wing) → exit 0 · **tests 87 · pass 87 · fail 0**
- `pnpm typecheck` (apps/wing): 처음엔 `logo.svg` 모듈 오류 1건. 원인은 `next-env.d.ts` 가 없는 새 워크트리라서(gitignore · next 가 만드는 파일). 그 파일을 임시로 만들고 다시 돌리니 오류 0. 파일은 다시 지웠다
- `bash scripts/naming-check.sh` → exit 0
- #695 연동: #695 head `c81a9fe9` 워크트리에 임시 vitest 파일(커밋 안 함 · 바깥 통신 차단 설정 없이 127.0.0.1:8461 에서만)을 만들었다. 실행은 `npx vitest run -c zz-rv.config.mts tests/zz-rv-m0-1219-bo.test.ts` → **1/1 pass**
  - OPEN ok · prepared ["How do I store it?"] / PICK ok [asked, answer] / ASK → answer "Nastar: Rp 95.000, available." / POLL 로 같은 답을 받음 · 모든 응답이 WebChatReply 통과
  - 서명 틀림 → not_signed(Wing 의 forward 가 server_error 로 바꿔 화면엔 "연결 안 됨") · 서버 없음 → server_error
- `gh pr review --approve` → exit 1(자기 PR) → `gh pr review --comment` → exit 0
- 끝난 뒤 임시 워크트리 2개를 `git worktree remove --force` 로 지웠다(남은 것 0)
- 진짜 LLM · 진짜 WhatsApp · 진짜 결제 · 바깥 호출 0. 8094/8095 · 실채널 · relay 폴더 · PR 가지 push 0

## 미검증
- 폰 390 · 1280 · Safari 엔진에서 켬/끔/늦음/바쁨을 리뷰어 브라우저로 다시 해 보지 않았다. Wing e2e 는 commerce-core 백엔드와 next 빌드가 있어야 하는 무거운 검사라서 돌리지 않았다. 판단은 작성자 사진 9장과 코드 읽기로 했다
- 작은 폰에서 키보드가 올라온 채로 답이 뜬 뒤의 모습(nit 5)

## nit 6 (다음 일감으로)
1. Wing 이 `x-careagent-client-address` 를 보내지 않는다. 그래서 #695 의 "주소당 240/분" 한도를 모든 손님이 Wing 서버 주소 하나로 나눠 쓴다. 고침: callBot headers 에 한 줄 + route 에서 x-forwarded-for 첫 값을 넘긴다
2. 쿠키가 없는 첫 방문이면 open 이 상품 화면마다 버리는 새 방문자 번호를 쓴다
3. `applyReply` 의 reset 값을 아무도 쓰지 않는다(W1 "after 0 으로 다시 열기"를 하지 않음)
4. `scroll-mb-32`(128px) 가 묻기 칸이 들어간 폰의 아래 묶음 높이보다 작다. Tab 초점이 묶음 뒤로 가려질 수 있다
5. 답 칸 `max-h-[30vh]` · 320×300 에서 키보드가 뜬 채 답이 오면 묶음 위쪽이 잘릴 수 있다(담기 단추는 보인다)
6. 켬일 때 상품 화면이 최대 1.5초 더 기다리고 동적 렌더가 된다(PR 에 적힌 선택 · 기록만)

## Kyu 확인 항목 (한 줄)
- 켜고 상품 화면을 열어, 설명 아래의 "질문 3줄"(지금은 가짜 서버라 1줄)과 담기 단추 위의 ASK 칸이 시안대로 보이는지 본다.

## 이연 순증감
- 새로 미룬 것 6 (nit 6) − 이번에 끝낸 미룬 것 0 = **+6**
