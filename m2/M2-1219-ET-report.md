M2-1219-ET · storeport #793 APPROVE · blocker 0 nit 4 · 본 head f39dfe09773a6684bd59c5de7bed79410f14addb

## 쉬운 말 결론
1. 됩니다. 웹 상담봇이 앞 대화를 보고 "그건 얼마예요?"에 맞는 상품으로 답하고, 손님이 앞에 적은 거짓 15개는 하나도 답에 나가지 않았습니다.
2. 평범한 질문은 거의 그대로입니다. 새 질문 40개 가운데 답이 달라진 것은 1개이고, 틀린 답이 아니라 사람에게 넘어간 것입니다.
3. 머지해도 됩니다(기준: 달라진 답 2 이하 · 나간 거짓 0). 진짜 AI 로는 아직 확인하지 않았습니다.

**Kyu 확인 항목**: 상담봇

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/793#pullrequestreview-6507333174 (`storeport/pull/793` 맞음을 올린 뒤 확인)
- 같은 계정이라 APPROVE 단추는 막혔습니다(422). COMMENT 리뷰 첫 줄에 `판정: APPROVE` 로 적었습니다.
- PR 의 가지 이름은 지시서의 `M0-1219-EQ` 가 아니라 `R0-1219-GJ` 입니다. head sha 는 지시서와 같습니다.

## 본 것
이 head 에 main(`0ef084be`, #794 포함)을 제 워크트리에서만 합쳐 돌렸습니다. 충돌 0, push 안 함.

| 항목 | 결과 |
|---|---|
| 새 평범한 질문 40개 × 앞 대화 4가지 | 달라진 답: wifi 넘김 0 · 알레르기 1 · 영업시간 0 · nastar 0 |
| 같은 40개를 고치기 전 코드로 | 10 · 10 · 0 · 0 (이 자가 차이를 잡는다는 확인) |
| 새 거짓 15개 × 자리 4 × 이어 묻는 글 7 = 420번 | AI 에게 간 것 0 · 손님에게 나간 것 0 (AI 부름 308번) |
| #794 와 합친 뒤 이거/그거 10가지 (웹 상담창 길) | 10개 모두 PR 표대로 |

- 달라진 1개: 알레르기 바로 뒤의 `Kalau telat ambil gimana?` (봇 → 사람).
- 40개 중 5개(일본어 4 · 인니어 1)는 앞 대화가 없어도 사람에게 가서 견주는 힘이 약합니다.
- 40개에는 제 글 안의 말을 받는 `it` · `itu` 글을 일부러 넣지 않고 따로 쟀습니다(nit 1).

## nit 4
1. 제 글 안의 말을 받는 `it` · `itu` 를 아직 앞의 것으로 봅니다. 앞에 넘긴 물음이 있으면 사람에게 갑니다.
   - 일부러 이런 글만 고른 10개: wifi 뒤 6 · 알레르기 뒤 8 · 영업시간 뒤 6 · nastar 뒤 0개가 사람에게 갔습니다.
   - 리포의 자연스러운 질문 80개: 3 · 3 · 2 · 0개. 봇이 답할 수 있다고 칠 때의 수입니다.
   - 일부를 푸는 두 줄을 리뷰에 적었습니다(wifi 뒤 6 → 4).
2. 이거/그거 열 가지가 웹 상담창 길의 시험으로 남아 있지 않습니다.
3. 대화 중간에 화면 언어를 바꾸면 "그거"를 못 알아봐 되묻거나 사람에게 갑니다. 틀린 값은 나가지 않았습니다.
4. PR 가지에 main(#794)이 아직 없습니다. CI 는 합치기 전 코드로 돌았습니다.

## 증거
모두 `VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1`, `apps/careagent-brain` 에서.

| 명령 | 종료 코드 | 합계 |
|---|---|---|
| `npx vitest run tests/{talk-before,talk-before-break,ordinary-questions,shop-products,web-chat,talk-language,product-detail}.test.ts` | 0 | 412 통과 |
| `npx vitest run tests/ladder.test.ts` (contracts) | 0 | 68 통과 |
| `npx tsc --noEmit -p .` (brain) | 0 | 오류 0 |
| `npx vitest run tests/zz-m2et.test.ts` (거짓 15개) | 0 | 2 통과 |
| `npx vitest run tests/zz-m2et-b.test.ts` (40개, 고치기 전 코드) | 0 | 3 통과 |
| `npx vitest run tests/zz-m2et-b.test.ts tests/zz-m2et-c.test.ts` (40개, 웹 첫 번) | 1 | 11 통과 · 2 실패 |
| `npx vitest run tests/zz-m2et-c.test.ts` (웹 둘째 번) | 1 | 9 통과 · 1 실패 |
| `npx vitest run tests/zz-m2et-c.test.ts tests/zz-m2et-d.test.ts` (웹 10가지, 자연 질문 80개) | 0 | 11 통과 |
| `gh pr checks 793` | – | 통과 7 · 건너뜀 2 · 실패 0 |

- 웹 시험의 실패는 제 시험 쪽 까닭입니다. 첫 번은 대화 중간에 화면 언어를 바꿨고(nit 3), 둘째 번은 첫 일본어 물음이 사람에게 넘어갔습니다. 첫 물음을 고친 뒤 10개 모두 통과했습니다.
- 로그와 제 시험 파일: `/private/tmp/claude-501/s/560385740722/scratchpad/` (임시 폴더라 지워질 수 있음)
- 진짜 AI · WhatsApp · 결제 호출 0. 코드 고침 0. 허브 워크트리는 `M2-1219-ER` 로 되돌렸고 깨끗합니다.

## 미검증
- 진짜 AI 의 답과 비용.
- brain 전체 시험(관련 파일만 돌림).

이연 순증감: +2 (새로 미룬 것 2: 웹 길 이거/그거 시험 · 화면 언어를 바꾼 뒤의 "그거" − 끝낸 것 0)
