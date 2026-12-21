M3-1219-CD · storeport #725 CHANGES · blocker 1 nit 4 · 본 head 8421481d34b592fc4cf88a6a4a426809ac8a88dd

**쉬운 말 결론**
1. 정말 되나: "안녕허세요" 같은 오타 30개는 모두 알아듣고 손님 언어로 답한다. 그런데 한국어로 묻던 손님이 이어서 "?" 나 "ok" 를 보내면 안내가 다시 영어로 나온다.
2. 안전한가: 잠긴 말(환불 · 알레르기 · 큰 주문 · 사람)을 막는 문은 전보다 엄해졌다. 판 5 에서는 오타로 새는 것이 없었다. 판 6 에는 "오십게 얼마" 처럼 전부터 새던 것이 일부 남아 있다.
3. 머지해도 되나: 아직 아니다. 영어 안내를 몇 줄 고친 뒤에 머지한다. 고칠 줄은 리뷰에 적었고, 넣어 보니 한국어로 나왔다.

## Kyu 확인 항목
- CareAgent 답: 고친 뒤 폰 Wing 에서 "안녕허세여" → "화장실 있어요?" → "?" 를 차례로 보내 답과 안내가 모두 한국어인지 본다.

## blocker
- **한국어 손님에게 영어 안내.** 화면이 영어일 때 "화장실 있어요?" 다음에 "?" · "ok" · "nastar" 를 보내면 "I can't answer this one here." 와 "The shop is checking. The reply will come here." 가 나온다. "??" · "👍" 는 앞의 안내만 봤고 역시 영어다. "네" · "ㅇㅇ" 는 한국어다.
- 까닭: 글만 보고 언어를 모르면 손님이 앞에 쓴 글을 보지 않고 화면 언어로 간다.
- 고칠 곳: `web-chat/inbox.ts` 의 `words()` 와 Wing `modules/ask/words.mjs` 의 `talkLanguage`. `door.ts` 의 실패 안내 두 곳도 같은 까닭이다(코드로만 봤고 미검증).

## nit (막지 않음)
1. 판 6 에서 "Nastar 오십게 얼마에여" · "백게" 에 봇이 한 개 값을 답한다. main 도 같다. 한 글자를 더하면 막힌다(확인함).
2. 판 6 에 "ada sus ga" · "nust ada?" · "lma puluh" · "selusni" · "지권 있어요" 도 남아 있다. main 도 같다.
3. 판 6 에서 "새우 있나여" 가 사람 대신 메뉴 답을 받게 됐다. 바르게 쓴 "새우 있나요" 는 main 에서도 봇 답이다. 새우 · 호두가 잠긴 말 목록에 없다.
4. "hall" · "halla" 가 인사로 잡힌다. 인사만 나간다.

## 돌려 본 것
- `npx vitest run tests/typos.test.ts tests/web-chat.test.ts`: 종료 코드 0 · 124 통과(오타 표 30개 × 판 5 · 6 포함)
- `npx vitest run --exclude 'tests/zz-*'` (careagent-brain 전체): 종료 코드 0 · 1666 통과
- `pnpm test` (wing): 종료 코드 0 · 124 통과
- 새로 만든 잠긴 말의 오타 · 비슷한 말 109개: 판 5 두 가게 봇 답 0. 판 6 은 main 49개 → 이 PR 19개.
- 잠긴 말을 한 글자씩 바꾼 글 2,442개 × 설정 3벌: 판 5 두 가게 봇 답 0. 판 6 은 989 → 275. 새로 봇 답이 된 111개는 쉬운 말을 바르게 쓰면 main 에서도 모두 봇 답이다.
- 짧은 말 81개: "네" · "ㅇㅇ" · "?" 는 세 설정 모두 봇 답 0. main 과 달라진 것은 "hall" 과 판 6 의 "잇어여" 뿐이다.
- 고침을 버릴 워크트리에 넣고 `typos` · `web-chat` · wing `ask` 시험과 `tsc --noEmit`: 모두 종료 코드 0

## 미검증
- 폰 · 브라우저 화면.
- CI: `heavy-mac-cd` · `heavy-mac-pos` 가 20:09 WIB 무렵 대기 중이었다. 머지 전에 초록을 확인해야 한다.
- 시험 가게가 판 5 인지 판 6 인지는 확인하지 않았다.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/725#pullrequestreview-6440790312 (`storeport/pull/725` 맞음 · COMMENT · 첫 줄 `판정: CHANGES`)
- 올리기 직전 head 를 다시 확인했고 같았다.
- PR 가지에 push 하지 않았다. 진짜 AI · 결제 · 메시지 호출 0. 내가 만든 워크트리 2개는 지웠다.

## 이연 순증감
- +1 (새로 미룸 1: 판 6 의 새우 · 호두와 남은 오타 · 끝낸 미룬 것 0)
