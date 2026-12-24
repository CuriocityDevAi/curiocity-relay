M2-1219-DL · storeport #762 · blocker 고침

**쉬운 말 결론**
1. 리뷰가 찾은 구멍 세 개를 막았다. 큰 주문은 다시 사람에게 가고, 물은 것과 다른 상품의 값만 적은 답은 버려지고, 묻지 않은 품절 상품은 AI 에게 가지 않는다.
2. 내일 영업하는지 물으면 오늘이 아니라 내일 시각으로 답한다. 상품 두 개를 같이 물으면 두 값이 다 있어야 답이 나간다.
3. 머지는 아직이다. CI 의 무거운 시험 두 개가 도는 중이고, 리뷰를 다시 받아야 한다. 진짜 AI 호출은 0번이다.

## 먼저 알릴 것
- **CI 가 끝나지 않았다** (23:15 WIB). `heavy-mac-cd` 와 `heavy-mac-pos-shard (1)` 이 도는 중이다. 가벼운 검사 네 개는 통과했다.
- **첫 push 가 늦었다.** 10분 · 30분 약속을 못 지키고 23:12 WIB 쯤에야 올라갔다. push 훅이 전체 시험을 돌리는데, 맥이 붐벼 `trial-batch` 시험이 5초 제한을 두 번 넘겼다. 첫 번째는 내가 시험을 나눠 동시에 돌린 것도 부하를 키웠다. 훅은 건너뛰지 않았고 세 번째에 통과했다.
- **`check:pr` 는 PASS 4 · FAIL 1 이다.** main 이 문서 커밋(#751) 하나 앞서 있어서다. 충돌은 없다. 합치면 CI 와 훅이 처음부터 다시 돌아 합치지 않았다.
- **가지**: 고정 머리는 새 가지 `M2-1219-DL` 을 말하지만 [REQ] 1 이 #762 가지에서 고치라고 해서 `M2-1219-DJ` 에 올렸다. PR 은 #762 하나다.

## 고친 것
| 리뷰 | 고친 곳 (`apps/careagent-brain/src`) | 결과 |
| --- | --- | --- |
| blocker 1 큰 주문 | `ladder/answer.ts` | 개수가 둘 이상이면 늘 모든 상품의 값으로 센다. 리뷰의 글 4개가 AI 를 부르지 않고 사람에게 간다 |
| blocker 2 다른 상품 값 | `ladder/text.ts` `answersAsked` · `facts.ts` `coversNames`, `unsure` | 어느 봇이 썼든 물은 상품의 값이 빠지면 버린다. 어느 상품인지 모르면 "물은 것" 표시를 붙이지 않는다 |
| blocker 3 품절 | `facts.ts` `shown` | 손님이 부른 품절 상품만 주고 `sold out` 이라고 적는다 |
| nit 1 내일 | `facts.ts` `laterDays` | 내일 · 모레(인니어 · 영어 · 한국어)를 요일로 바꾼다. 그날이 따로 쉬는 날이면 사람에게 간다 |

- 선택지: (A) 리뷰의 고칠 줄 그대로 (B) 거기에 "부른 이름을 모두 담았나" 검사를 더한다.
- 채택: B.
- 이유: A 는 물은 상품 중 하나만 답해도 통과시키고, "red velvet cake" 처럼 어느 상품인지 모를 때는 막는 문이 없다.

**대가**: 사람에게 가는 글이 조금 는다. 비싼 상품이 있는 가게에서 싼 과자 몇 개를 물어도 사람에게 갈 수 있다. 상품 이름에 흔한 말(kue · cookie)이 있으면 그 말이 든 질문은 빠른 봇이 답하지 않는다.

## 내기 전에
- 상품 두 개를 같이 물을 때 둘 다 제 값으로 답하는지: **그렇다.** "nastar dan choco chip berapa" 는 95.000 과 18.000, "choco chip dan almond berapa" 는 18.000 과 72.000 이 함께 나갔다. 하나만 적은 답은 버려지고 사람에게 갔다. 가짜 AI 로 한 시험이다.

## 돌린 시험
| 명령 | 종료 코드 | 합계 |
| --- | --- | --- |
| push 훅 (세 번째) | 0 | 두뇌 1,971 · 약속 410 · 관리자 화면 148 모두 통과. `must-go-human` · `wrong-ai` 포함 |
| `vitest run tests/facts-bundle.test.ts` | 0 | 50개 통과 (새 시험 27개) |
| 같은 시험을 고치기 전 코드에 | 1 | 50개 중 22개 깨짐. 새 시험이 구멍을 잡는다는 뜻이다 |
| `tsc --noEmit` | 0 | |
| `scripts/precheck.sh` (= `check:pr`) | 1 | PASS 4 · FAIL 1 (위에 적은 까닭) |

- 정상 글 102개 중 사람에게 가는 것은 2개 그대로다.
- 중간에 다른 시험도 떨어졌다. `web-late` · `serve-admin` · `trial-batch` 의 시간 초과 4개와, Postgres 공유 메모리가 모자라 서버가 못 뜬 `serve-admin` 3개다. 다시 돌리니 모두 통과했다. 남의 Postgres 는 건드리지 않았다.
- 로그: `/private/tmp/claude-501/s/671691866233/scratchpad/push3.log`, `/private/tmp/claude-501/s/671691866233/scratchpad/pre.log`, `/private/tmp/claude-501/s/671691866233/scratchpad/old.log` (임시 폴더라 지워질 수 있다)

## 미검증
- 진짜 AI 가 이 자료로 쓴 답의 질, 진짜 토큰 수, 실제 상품 서버와 이은 상태.

## 다음 일감으로
- 자연스러운 질문을 빠른 봇에서 시작하기 (리뷰의 "다음 일감").
- 로컬 push 훅의 시험 제한은 5초이고 CI 는 30초다(#754). 맥이 붐비면 push 가 막히니 훅도 맞추는 것이 좋다.

## 이연 순증감
**+3** = 새로 미룬 것 3 − 끝낸 미룬 것 0. 미룬 것은 남은 nit 셋이다: 승인된 문서 길이 한도(G7), `late.ts` 의 크기 질문, 품절된 크기 표시. PR 본문에 적었다.

- PR: https://github.com/CuriocityDevAi/storeport/pull/762 · 원격 head `c56dcc2d39c57cef2561eb0beaf4f1c8eb39f25a` = 내 HEAD
- PR 코멘트: https://github.com/CuriocityDevAi/storeport/pull/762#issuecomment-8039141921
