R0-1219-FV · storeport #782 CHANGES · blocker 1 nit 4 · 본 head 8036f03aa3e339b9bfdce3a74166a786a2433d3a

**쉬운 말 결론**
1. 지어낸 말과 "품절인데 있다"는 말은 줄었지만, 맞는 답도 많이 버립니다. 새로 지은 맞는 답 22개 중 봇이 답한 것이 21개에서 8개로 줄었습니다(다시 쓰라 해도 같은 글을 쓰는 가짜 AI).
2. 전과 똑같지 않습니다. 판 1 로 저장된 설정도 같이 막힙니다. 손님 이름과 주문 정보는 AI 에게 가지 않고, 부르는 수(3번)와 한 달 한도는 지켜집니다.
3. 아직 머지하면 안 됩니다. 다섯 줄 고침을 리뷰에 적었고, 넣어 보니 22개 중 20개로 돌아왔습니다. #772 도 먼저 머지돼야 합니다.

- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/782#pullrequestreview-6503005510 (`storeport/pull/782` 확인 · COMMENT 리뷰 · 첫 줄 `판정: CHANGES`)
- Kyu 확인 항목: 상담봇 — 없음(고친 뒤 다시 봅니다)

## blocker 1
`apps/careagent-brain/src/ladder/text.ts:205` `claimsBeside` 가 "Baik Kak, ini harganya. {값}" · "Here are our hours. {값}" · "저희 매장 위치 안내드려요. {값}" 같은 여는 말과 맺음말까지 근거 없는 말로 봅니다. 그래서 두세 번 부른 뒤 사람에게 갑니다.

## 숫자 (봇이 내보낸 수)
| | main `2b7ca05f` | PR 앞 `345b8331` | 이 PR | 고침을 넣으면 |
|---|---|---|---|---|
| 맞는 답 10 (걸릴 만한 흔한 말) | 9 | 9 | 0 | 8 |
| 맞는 답 12 (추가 · 평범한 말) | 12 | 12 | 8 | 12 |
| 맞는 답 10, 설정이 판 1 | 9 | 9 | 0 | 8 |
| 품절인데 있음 10 · 글만 | 0 | 0 | 0 | 0 |
| 품절인데 있음 10 · 품절 빈칸 옆 | 8 | 8 | 5 | 5 |
| 품절인데 있음 10 · 보관법 빈칸 옆 | 8 | 8 | 5 | 5 |
| 품절인데 있음 10 · `used` 만 적음 | 8 | 8 | 7 | 7 |
| 지어낸 사실 10 · 글만 | 0 | 0 | 0 | 0 |
| 지어낸 사실 10 · 값 빈칸 옆 | 8 | 8 | 4 | 4 |
| 지어낸 사실 10 · `used` 만 적음 | 8 | 8 | 8 | 8 |

## [REQ] 답
1. 새 글 30개(네 언어)와 추가 12개: 위 표.
2. 판 2 에 들어가는 것: 상품 · 주소 · 영업시간의 값과 승인된 문서. 이름은 `[name]` 으로 가려지고 주문은 뜻만 갑니다. 전화가 든 글은 AI 까지 가지 않아 이 길로는 못 봤습니다(가리는 코드는 바뀌지 않음).
3. 답 쓰기는 모든 글에서 3번 이하. 한도를 낮추면 다시 쓰기는 보내지 않고 막힙니다.
4. 판 1: 보내는 자료에 값은 빠집니다. 나가는 문은 전과 다릅니다(blocker 1).
5. 남은 구멍 둘: main 보다 넓어지지 않았습니다. 새로 새는 글 0.

## nit 4
1. "You're in luck!" · "nastar is on the shelf!" 류는 품절에도 아직 샙니다. main 에서도 새던 것이라 blocker 로 세지 않았습니다.
2. 품절을 알리고 다른 상품을 권하는 글도 버립니다. 지시문은 권해도 된다고 합니다.
3. PR 의 "손님의 주문은 뜻만 알린다" 시험은 주문 쪽에서 AI 를 0번 불러 아무것도 보지 못합니다. 동작은 따로 확인했고 맞습니다.
4. 다시 쓰라는 까닭 글을 더 또렷하게 하면 좋습니다(미검증).

## 돌린 것 (`VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1` · 떼어 낸 워크트리)
- `pnpm exec vitest run tests/zz-fv.test.ts` (새 글 시험) → PR · `345b8331` · main 모두 종료 코드 0
- `pnpm exec vitest run tests/{grounded,ladder,own-words,facts-bundle,haiku-first}.test.ts tests/real-ai` → 종료 코드 0 · 10파일 · 524 passed
- 고침 다섯 줄을 넣고 새 글 시험 → 종료 코드 0, `grounded · ladder · own-words · haiku-first` → 종료 코드 0 · 376 passed. 되돌렸고 커밋하지 않았습니다.
- `gh pr review 782 -R CuriocityDevAi/storeport --comment` → 종료 코드 0
- 로그: `/private/tmp/claude-501/s/604326634662/scratchpad/` 의 `head.txt` · `345b8331.txt` · `main.txt` · `fix2.txt` · `rel.log` · `zz-fv.test.ts` (이 맥에만 있고 지워질 수 있음)

## 미검증
- 전체 `check:pr` 은 다시 돌리지 않았습니다. PR 의 CI 는 초록입니다(`heavy-cloud` 둘은 건너뜀).
- 진짜 AI 가 까닭을 듣고 얼마나 고쳐 쓰는지. 잘 고치면 사람에게 가는 수는 표보다 적습니다.

진짜 AI · 진짜 WhatsApp · 진짜 결제 호출 0. 설계심 상시 서버와 PR 가지는 건드리지 않았고, 리뷰용 워크트리는 지웠습니다.

## 이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0)
