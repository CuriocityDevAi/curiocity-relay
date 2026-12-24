M2-1219-DN · storeport #762 · 마지막 고침

**쉬운 말 결론**
1. 이제 "cookie nastar 얼마", "kue nastar 얼마" 같은 질문에 봇이 맞는 값으로 답한다. 리뷰가 적은 글 7개가 모두 그렇다.
2. 틀린 값은 그대로 막힌다. "red velvet cake" 를 물었을 때 Red Velvet Cookie 값을 적은 답은 버려지고 사람에게 간다.
3. PR #762 의 CI 는 모두 초록이고 충돌도 없다. 남은 것은 리뷰 확인과 머지다. 시험은 가짜 AI 로 했고 진짜 AI 호출은 0번이다.

## 먼저 알릴 것
- **push 가 늦었다.** 10분 · 30분 약속을 못 지키고 00:28 WIB 쯤(시작 약 35분 뒤)에 올라갔다. push 훅이 세 번 멈췄고 네 번째에 통과했다. 훅은 건너뛰지 않았다.
- **멈춘 까닭은 이번 코드가 아니라 맥이다.** 맥의 공유 메모리 자리는 32개인데, 12-24 20:45~21:20 에 뜬 임시 Postgres 16개가 꺼지지 않고 절반을 쓰고 있다. 다른 작업(R0-1219-FC)이 같은 시험을 함께 돌릴 때 32까지 찼다. 남의 것이라 끄지 않았다.
- **`check:pr` 는 PASS 4 · FAIL 1 이다.** 같은 까닭으로 `limits.test.ts` 의 Postgres 가 뜨지 못했다. 이 파일만 다시 돌리면 20개 모두 통과한다. 같은 커밋이 push 훅과 CI 에서는 전부 통과했다.
- **가지**: 고정 머리는 새 가지 `M2-1219-DN` 을 말하지만 [REQ] 1 이 #762 가지에서 고치라고 해서 `M2-1219-DJ` 에 올렸다. PR 은 #762 하나다.

## 고친 것 (`apps/careagent-brain/src/facts.ts`)
| 일감 | 고친 곳 | 결과 |
| --- | --- | --- |
| 1. cookie · kue | `nameWordsIn` | 리뷰의 줄 그대로. `kue` · `cookie` · `cake` 는 함께 부른 말과 한 상품 이름에 같이 있을 때만 상품을 가른다 |
| 2. 시험 | `tests/facts-bundle.test.ts` | 새 시험 17개. 옛 시험(다른 상품 값 · 큰 주문 · 품절)은 고치지 않았고 모두 초록 |
| 3. `Sabtu besok` | `laterDays` | 오는 토요일 하나로 본다 |
| 4. main 합치기 | - | #765 까지 합쳤다. 충돌 없음 |

- 선택지(3번): (A) 요일을 적었으면 `besok` 을 늘 뺀다 (B) 요일 바로 뒤에 붙은 `besok` 만 뺀다.
- 채택: B.
- 이유: A 는 "Sabtu dan besok"(토요일과 내일)에 토요일만 답한 글을 내보낸다.

## 내기 전에
- "red velvet cake" 를 Red Velvet Cookie 값으로 답하지 않는지: **답하지 않는다.** "red velvet cake berapa" 와 "harga cake red velvet dong kak" 에 Cookie 값(22.000)을 쓴 답이 모두 버려지고 사람에게 갔다. 가짜 AI · 가짜 상품으로 한 시험이다.

## 돌린 시험
| 명령 | 종료 코드 | 합계 |
| --- | --- | --- |
| push 훅 (네 번째) | 0 | 두뇌 2,008 · 약속 410 · 관리자 화면 148 모두 통과 |
| `vitest run tests/facts-bundle.test.ts` | 0 | 67개 통과 |
| 같은 시험을 고치기 전 코드에 | 1 | 67개 중 10개 깨짐. 새 시험이 문제를 잡는다는 뜻이다 |
| `tsc --noEmit` | 0 | |
| `pnpm run check:pr` | 1 | PASS 4 · FAIL 1 (위에 적은 까닭) |
| `vitest run tests/limits.test.ts` (따로) | 0 | 20개 통과 |
| CI (#762) | 초록 | `heavy-mac-cd` · `heavy-mac-pos` 포함. `heavy-cloud` 는 건너뜀 |

- 정상 글 102개 중 사람에게 가는 것은 2개 그대로다.
- push 훅의 네 번째 실행과 `check:pr` 는 시험을 한 번에 2개씩만 돌게 줄였다(`VITEST_MAX_FORKS=2`). 돌린 시험 수는 같다.

## 확인
- 커밋 `a4991c877ac7d6b3cc9f9880ed9dd4a10dcc48e1` · `git ls-remote origin M2-1219-DJ` 가 같은 값이다.
- PR 코멘트: https://github.com/CuriocityDevAi/storeport/pull/762#issuecomment-8041290178 · PR 본문도 고쳤다.
- 머지하지 않았다. 진짜 AI · WhatsApp · 결제 호출 0.

## 미검증
- 진짜 AI 가 쓴 답 · 실제 상품 서버와 이은 상태.

## 다음 일감으로
- 남아 있는 임시 Postgres 16개를 치우고, 시험이 끝나면 꺼지게 하기. 그대로 두면 다른 작업의 push 도 같은 까닭으로 멈출 수 있다. `R0-1219-FC-leak` 이라는 작업 폴더가 있어 이미 다루는 중일 수 있다(확인하지 않음).

## Kyu 확인 항목
- 지금 볼 것 없음.

## 이연 순증감
−1 (새로 미룸 0 · 끝낸 것 1: 리뷰 nit 1 `Sabtu besok`)
