R0-1219-EA · storeport #737 APPROVE · blocker 0 nit 2 · 본 head 75d7ef66401f3d413bce5ce9b22deb6257cc17af

## 쉬운 말 결론
1. 된다. "is this Korean?" · "I like Japanese" 라고 해도 대화가 영어 그대로고, "I don't speak Indonesian" 은 사람에게 넘기지 않고 영어로 이어 간다(가짜 AI 로 확인).
2. 안전하다. "그만 보내세요" 류는 네 언어 화면 모두에서 전처럼 사람에게 가고, 기존 시험도 모두 초록이다. 진짜 AI · 결제 · 메시지 호출은 0이다.
3. 코드는 머지해도 된다. 다만 리뷰를 올릴 때 CI 의 `heavy-mac-pos` 가 아직 줄 서 있어서, 그것이 초록이 된 뒤에 머지한다.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/737#pullrequestreview-6446773874 (`storeport/pull/737` 확인 · 같은 계정이라 COMMENT · 첫 줄 `판정: APPROVE`)
- head 는 시작할 때와 올리기 직전이 같았다. 가지 이름은 지시서의 `M1-1219-CT` 가 아니라 `M1-1219-CO` 다(CT 는 이 가지에 커밋하라는 일감). PR 번호와 sha 는 지시서와 같다.
- 지난 리뷰(`73e59521`) 뒤 바뀐 것: 두 고침과 그 시험(`298446dd`) · main 합치기(`75d7ef66`, 손으로 고친 곳 없음).

## 지난 재현 문장 (판 5 · 판 7 결과 같음)
| 화면 | 손님 글 | 결과 |
|---|---|---|
| EN | is this Korean? → what time do you open today? | 영어로 사람에게 넘김 → 영어로 영업시간 |
| EN | I like Japanese → what time do you open today? | 영어로 사람에게 넘김 → 영어로 영업시간 |
| ID | I don't speak Indonesian → hi → 영업시간 | 모두 영어로 답함 |
| ID | sorry, I don't understand Indonesian · I can't read Korean | 영어로 이어 감 |
| EN | saya tidak bisa bahasa Inggris | 인니어로 이어 감 |
| 네 언어 | 그만 보내세요 | 사람에게 넘김 |
| EN · KO | English please, don't message me · in English please. stop · pakai bahasa Inggris, jangan chat lagi · 한국어로 해주세요. 그만 보내세요 | 사람에게 넘김 |

더 넣어 본 "don't chat me in English" · "stop English" · "한국어로 보내지 마세요" · "한국어 그만" 도 사람에게 간다.

## 실제로 친 명령
| 명령 | 종료 | 결과 |
|---|---|---|
| 상담봇 `npx vitest run --exclude 'tests/zz-probe*' --minWorkers=1 --maxWorkers=5` | 0 | 35 파일 · 1839 통과 |
| Wing `pnpm test` | 0 | 147 통과 · 0 실패 |
| 상담봇 `npx tsc --noEmit --skipLibCheck` | 0 | 오류 없음 |
| 재현 대화 임시 시험 (판 5 · 7) | 0 | 위 표 |

- 상담봇 시험의 첫 실행은 내가 준 worker 옵션이 서로 어긋나 시험이 하나도 돌지 않고 종료 1 이었다. 옵션을 고쳐 다시 돌린 것이 위 결과다.
- 코드를 고치거나 push 하지 않았다. 임시 시험과 워크트리는 지웠다.

## CI (리뷰 올리기 직전)
`check` · `markers-and-forbidden` · `changes-filter` · `route` · `heavy-mac-cd` 초록 · `heavy-cloud` 2개 건너뜀 · `heavy-mac-pos` 대기 중.

## Nit (막지 않음)
1. 지난 리뷰의 nit 4개는 그대로다("한국어 말고 영어로" 를 아직 못 알아듣는 것 등).
2. "is this Korean?" 은 언어는 지키지만 답은 사람에게 넘긴다. main 과 같고 이 PR 범위 밖이다.

## 미검증
폰 · 브라우저 · 진짜 AI · lint(다시 돌리지 않음. PR 본문은 main 에서 온 1건 빨강이라고 적었다).

## Kyu 확인 항목
- [ ] 상담봇 언어: 머지 뒤 폰 Wing 영어 화면에서 "hi" → 영어, "is this Korean?" 다음 영어 질문 → 그대로 영어

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0)
