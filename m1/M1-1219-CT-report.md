M1-1219-CT · #737 · head 75d7ef66401f3d413bce5ce9b22deb6257cc17af · blocker 2 고침 · CI 진행 중(heavy-mac-pos 1개 대기 · 끝난 것은 모두 초록)

## 쉬운 말 결론
1. "is this Korean?" · "I like Japanese" 라고 해도 이제 대화 언어가 바뀌지 않는다. 이어서 영어로 물으면 영어로 답한다.
2. "I don't speak Indonesian" 은 사람에게 넘기지 않고 "Sure, let's continue in English." 로 답한다. "그만 보내세요" 는 지금처럼 사람에게 간다.
3. 아직 머지하면 안 된다. R0 재확인과 CI 마지막 1개가 남았다. 확인은 가짜 AI 로만 했다.

## 못 끝낸 것
- CI `heavy-mac-pos` 가 02:15 WIB 까지 대기 중이라 결과를 보지 못했다(작업 상한 60분이라 여기서 끝냄).
- `check:pr` 은 lint 1건으로 빨강이다. main 에 이미 있는 `apps/wing/src/wing/pickup/product-calls.test.mjs:75` 이고, 고침은 #729(아직 열림)에 있다.

## 내기 전에
| 항목 | 해 본 것 | 결과 |
|---|---|---|
| is this Korean? 뒤 영어 질문 | EN 화면 대화 시험(판 5 · 7): 이어서 "hi" · "what time do you open today?" | 둘 다 영어 답 |
| I don't speak Indonesian | ID 화면 대화 시험(판 5 · 7) | 영어로 이어 감 · AI 호출 0 |
| 그만 보내세요 | EN 화면 대화 시험(판 5 · 7) · 언어 부탁과 섞은 글 5개도 | 모두 사람에게 넘김 |

## 한 것
- blocker 1: `web-chat/words.ts` 와 Wing `words.mjs` 에 `ABOUT` 규칙을 넣었다. 리뷰 문구에 "This is Japanese" · "we are Japanese" 처럼 순서가 바뀐 꼴도 더했다.
- blocker 2: `brain.ts` 에서 `!seen.refuses &&` 한 줄을 뺐다.
- 시험하다 찾은 오타: 일본어 `分かりません` 의 첫 글자가 한글 `분` 이라 "英語が分かりません" 을 못 알아들었다. 두 파일 모두 고쳤다.
- 리뷰 문장을 한 · 영 · 인니 · 일 시험으로 넣었고, PR 본문에 전/후 표를 더했다.
- 새 PR 없이 `M1-1219-CO` 가지에 올렸다. 고침 커밋 `298446dd`, 그 위에 main `10e1496d`(#738) 합침. 충돌 없음.

## 선택지
- A) 리뷰 문구 그대로 · B) 순서가 바뀐 꼴까지 넓힘
- 채택: B
- 이유: "This is Japanese" 도 낱말 목록만으로 언어 부탁이 되는 같은 문제다. "is English ok?" · "it is better in English" 는 그대로 부탁으로 듣는 것을 시험으로 확인했다.

## 실제로 친 명령
| 명령 | 종료 | 결과 |
|---|---|---|
| 상담봇 `vitest run` | 따로 적지 않음 | 35 파일 · 1839 통과 |
| 상담봇 `tsc --noEmit --skipLibCheck` | 0 | 오류 없음 |
| Wing `pnpm test` | 0 | 147 통과 · 0 실패 |
| `npm run check:pr` (main 합친 뒤) | 1 | PASS 4 · FAIL 1(위 lint) · 상담봇 1839 · Wing 147 통과 |
| `git push` 2번 (pre-push 포함, `--no-verify` 안 씀) | 0 · 0 | `git ls-remote` 와 HEAD 가 같음 |

- CI(75d7ef66): route · changes-filter · check · markers-and-forbidden · heavy-mac-cd 통과 · heavy-cloud 건너뜀 · heavy-mac-pos 대기

## 미검증
폰 · 브라우저 · 진짜 AI. 일본어 영업시간 질문은 가짜 AI 가 몰라서 "hi" 로 언어만 확인했다.

## 다음 일감으로
- 리뷰 nit 는 고치지 않았다: "한국어 말고 영어로" 등은 아직 사람에게 가고, `Japanese?` · `I want Japanese` 는 아직 언어를 바꾼다.
- "I like speaking English" 는 `like` 때문에 이제 언어 부탁으로 듣지 않는다(코드로 읽은 것 · 돌려 보지 않음).

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0). nit 는 리뷰에 이미 있던 것이라 세지 않았다.
