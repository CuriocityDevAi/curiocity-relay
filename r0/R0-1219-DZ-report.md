R0-1219-DZ · storeport #737 CHANGES · blocker 2 nit 4 · 본 head 73e59521e1d77f0581bf0c9583e706eee504c534

## 쉬운 말 결론
1. Kyu 가 폰에서 잡은 두 가지는 고쳐졌다. 영어 화면에서 "hi" 하면 영어로 답하고, "I want to use English to chat" 도 알아듣는다(가짜 AI 로 확인).
2. 그런데 새 문제가 하나 생겼고, 못 고친 것이 하나 있다. "is this Korean?" 하고 물으면 그 뒤로 계속 한국어로 답한다. "I don't speak Indonesian" 은 아직 사람에게 넘긴다.
3. 아직 머지하면 안 된다. 둘 다 몇 줄 고침이고, 그 줄을 리뷰에 적어 두었다. 고치면 그 줄만 다시 본다.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/737#pullrequestreview-6445809050 (`storeport/pull/737` 확인 · 같은 계정이라 COMMENT · 첫 줄 `판정: CHANGES`)
- head 는 시작할 때와 올리기 직전 모두 위 sha 와 같았다. 견준 main 은 `cacdf9d6907d604ab19578fbcf3c6f8e549603ad`.

## Blocker
1. **상품 · 사람 이야기가 언어를 바꾼다** (`web-chat/words.ts` · Wing `words.mjs`): "is this Korean?" → 한국어, "I like Japanese" → 일본어로 바뀌고, 이어서 영어로 물어도 그 언어로 답한다. main 에는 없던 문제다.
   - 고침: 물건 이야기 꼴을 거르는 `ABOUT` 규칙을 두 파일에 넣고, 목록 수 시험을 10 → 11 로.
2. **"그 언어를 못 한다"는 말을 사람에게 넘긴다** (`brain.ts:484`): "I don't speak Indonesian" · "saya tidak bisa bahasa Inggris". PR 본문이 된다고 적은 "I can't read Korean" 도 판 5 에서 넘어간다. 판 7 에서는 가짜 AI 가 쿠키 값을 답했다.
   - 고침: `!seen.refuses &&` 한 줄 빼기. "그만 보내세요" 류는 고친 뒤에도 사람에게 간다.

## [REQ] 1 전/후 대화 표
main 과 PR 에 같은 글을 넣어 12줄 모두 PR 본문과 똑같이 나왔다(한 · 영 · 인니 · 일).
- 한국어 대화 중 `?` · `ok` · `nastar` · `Kyu`: 한국어 안내 그대로
- `Japanese cheesecake` · `English breakfast`: 언어가 바뀌지 않음

## 실제로 친 명령
| 명령 | 종료 | 결과 |
|---|---|---|
| 상담봇 `vitest run` (PR head 그대로) | 0 | 35 파일 · 1790 통과 |
| Wing `pnpm test` (PR head 그대로) | 0 | 146 통과 · 0 실패 |
| 상담봇 `tsc --noEmit --skipLibCheck` | 0 | 오류 없음 |
| 전/후 대화 41벌 × 판 5 · 7 (PR · main) | 0 · 0 | 위 표 |
| 두 고침을 넣고 상담봇 전체 `vitest run --shard=1..3/3` | 0 · 0 · 0 | 1101 + 338 + 351 = 1790 통과 |
| 고침 1 을 넣고 Wing ask 시험 | - | 58 통과 · 0 실패 (종료 코드는 따로 적지 않음) |

- 진짜 AI · 결제 · 메시지 · 바깥 호출 0: 가짜 AI · 가짜 받은편지함을 쓰는 길이고, 상담봇 시험은 바깥 연결을 막고 센다.
- PR 가지에 push 하지 않았다. 고침은 임시 워크트리에서만 해 보고 지웠다.

## Nit (막지 않음)
1. "Can you reply in English instead of Indonesian?" · "why are you speaking Indonesian? English please" · "한국어 말고 영어로" 는 아직 사람에게 간다.
2. `Japanese?` · `I want Japanese` · `한글로 되나요?` 는 고친 뒤에도 언어를 바꾼다(뜻이 둘).
3. 한국어 대화 중 `Will` 같은 이름은 안내를 영어로 바꾼다. main 도 같다.
4. 새 고정 문장(네 언어의 바꿈 말 · 일본어 전부)은 Kyu 가 읽어 봐야 한다.

## 미검증
폰 · 브라우저 · 진짜 AI · lint(다시 돌리지 않음. PR 본문은 main 에서 온 1건 빨강이라고 적었다).

## Kyu 확인 항목
- [ ] 상담봇 언어: 고침이 머지된 뒤 폰 Wing 영어 화면에서 "hi" → 영어, "is this Korean?" → 그대로 영어

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0)
