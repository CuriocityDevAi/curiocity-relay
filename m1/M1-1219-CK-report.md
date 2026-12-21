M1-1219-CK · #725 · head 97253dd7441d2e147d0336955882ab47978d453d · 짧은 글 언어 고침 · CI 빠른 검사 4개 초록, `heavy-mac-cd` · `heavy-mac-pos` 대기 중(20:49 WIB)

쉬운 말 결론
- 한국어로 묻던 손님이 "?" · "ok" · "nastar" · 👍 를 보내도 이제 안내가 한국어로 나온다. 실패 안내도 같다.
- 대화 첫 글이 "?" 면 앞에 쓴 언어가 없으니 화면 언어로 나온다. 손님이 언어를 바꾸면 그 뒤로는 바꾼 언어다.
- PR 사전검사에서 lint 1개가 빨강이다. 이 일감의 파일이 아니라 main(#721)에서 온 것이라 고치지 않았다.

막힘: 없음. 머지 전에 `heavy-mac-cd` · `heavy-mac-pos` 가 초록인지 봐야 한다.

## 바뀐 것
- 상담봇: 물음까지의 손님 글을 차례로 보고 언어를 정하는 `languageAt` 을 `web-chat/words.ts` 에 두고, `inbox.ts` `words()` 와 `door.ts` 실패 안내 두 곳이 같이 쓴다.
- Wing: `modules/ask/words.mjs` 의 `talkLanguage` 가 앞 글의 언어를 잇는다.
- main 이 3커밋 앞서 있어 가지에 합쳤다(충돌 없음). PR 본문에 재현 전/후를 넣었다.

선택지: A) 리뷰 코드를 세 곳에 따로 넣기 · B) 상담봇은 함수 하나로 모으기
채택: B
이유: 같은 규칙이 갈라지지 않는다. 그래서 일감에 없던 `web-chat/words.ts` 도 고쳤다.

## 먼저 깨뜨려 본 것 (화면은 영어 · 가짜 AI)
| 해 본 것 | 결과 |
| --- | --- |
| 대화 첫 글이 `?` `??` `ok` `nastar` `👍` | 화면 언어(영어) |
| "화장실 있어요?" → 위 다섯 글, 두 번 연달아 | 한국어 (고치기 전 영어) |
| 그 뒤 영어로 묻고 → 위 다섯 글 | 영어 |
| "화장실 있어요?" → `?` 에서 두뇌 오류 / 마감 지남 | 둘 다 한국어 실패 안내 (고치기 전에는 이 시험이 떨어짐) |
| Wing: 위 다섯 글이 보내는 중일 때 / 보낸 뒤 | 둘 다 한국어 |

## 실측
| 명령 | 종료/결과 |
| --- | --- |
| 새 시험을 옛 코드에서 | 상담봇 6개 · Wing 1개 모두 떨어짐 |
| 새 시험을 고친 코드에서 | 모두 통과 |
| `git push` (훅이 시험을 돌림) | 0 · contracts 410 · admin 148 · brain 1672 통과 |
| `npm run check:pr` | **1** · PASS 4 · FAIL 1(lint) · brain 1672 · wing 138 통과 · typecheck 통과 |
| `git ls-remote origin M1-1219-CI` | 97253dd7 = 내 HEAD |
| PR CI | changes-filter · check · markers-and-forbidden · route 통과 · heavy-cloud 건너뜀 · heavy-mac 2개 대기 |

로그(임시 · 지워질 수 있음): `/private/tmp/claude-501/s/701916111249/scratchpad/push.log` · `/private/tmp/claude-501/s/701916111249/scratchpad/pre.log`

## 미검증
- 폰 · 브라우저 화면. 시험으로만 확인했다.
- `heavy-mac-cd` · `heavy-mac-pos` 결과.

## 다음 일감으로
1. main 의 lint 오류: `apps/wing/src/wing/pickup/product-calls.test.mjs:75` 에서 변수 이름 `module` 을 바꾸면 된다(#721). 그때까지 main 을 합친 Wing PR 은 `check:pr` 의 lint 가 떨어진다.
2. 준비된 질문 단추를 누르면 그 글도 손님이 쓴 글로 센다. 한국어 손님이 영어 단추를 누른 뒤 "?" 를 보내면 영어가 될 수 있다(코드로만 봄).

이연 순증감: +1 (새로 미룸 2 − 끝냄 1)

## Kyu 확인 항목
PR 이 배포된 뒤 폰 Wing 에서 "화장실 있어요?" 다음에 "?" 를 보내 안내가 한국어인지.
