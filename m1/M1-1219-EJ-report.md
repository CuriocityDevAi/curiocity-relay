M1-1219-EJ · storeport #792 CHANGES · blocker 3 nit 4 · 본 head f1b8337e21c3501e75568d9a1b50ed74293b7e84

**쉬운 말 결론**
1. 맛 · 크기 물음에는 상품 화면의 글로 잘 답한다. 두 상품을 견줘 물어도 크기가 섞이지 않는다.
2. 아직 안전하지 않다. 맛만 물었는데 "Halalan thayyiban"(할랄) 문장이 그대로 나가고, "방부제 없음" 목록이 "방부제 · 색소"로 뒤집혀 나간다. main 은 이런 물음을 사람에게 보낸다.
3. 지금은 머지하면 안 된다. 한 파일만 고치면 되고, 그 고침이 셋 다 막는 것을 확인해 리뷰에 그대로 적었다.

- **리뷰**: https://github.com/CuriocityDevAi/storeport/pull/792#pullrequestreview-6506260587 (같은 계정이라 COMMENT · 첫 줄 `판정: CHANGES` · 주소가 storeport/pull/792 인 것을 확인)
- **Kyu 확인 항목(상담봇)**: 지금은 없다. Wing 설계심에서는 이 기능이 보이지 않을 것이다(아래 4번).

## Blocker
1. **할랄 · 재료 · 먹어도 되는 사람을 장담함.** 할랄(`Halalan thayyiban`), 당뇨 환자, 셀리악, 유아, `si kecil`(아이), `방부제 zero`, `mede`(캐슈넛)가 거르는 낱말 목록에 없어 그대로 나간다.
2. **뜻이 뒤집힘.** `Tanpa:`(없음) 같은 머리말만 빠지고 아래 목록이 남는다. `Free from:` · `Not included:` 도 같다.
3. **다른 상품의 크기를 말함.** 나스타 설명의 `Juga ada Choco Chip Cookie. Diameter 8 cm.` 에서 앞 문장만 빠지고 `8 cm` 가 나스타 설명으로 나간다. 크기를 직접 물을 때 `8 cm` 가 나가는 것은 main 도 같다.

## Nit
1. 유통기한도 설명 글로 답한다(`Keeps well until New Year`).
2. 문장 속의 속재료(`isi kurma dan kismis`)는 고친 뒤에도 나간다.
3. 첫 문장이 300글자를 넘으면 설명이 통째로 없는 것이 된다. 사람에게 가므로 안전하다.
4. 새로 찾은 문장을 시험에 더하면 좋겠다.

## [REQ] 답
1. **처음 보는 설명 20개**: 비건 · 채식 · 돼지고기 물음은 사람에게 갔다. 선물 물음은 바르게 답했다. 새는 것은 blocker 1 과 nit 1 · 2 에 적었다.
2. **두 상품 견주기 4개**: 크기가 각자의 상품 이름 아래에 나왔다.
3. **300글자**: 문장 가운데를 자르지 않아 한도 때문에 뒤집히지는 않는다. 뒤집힘은 머리말을 빼는 데서 생긴다(blocker 2).
4. **설정 두 줄**: `CAREAGENT_PRODUCT_URL`(상품 서버 주소) · `CAREAGENT_PRODUCT_KEY`(공개 열쇠). Air 의 Wing 설계심 설정(`sim/apps/wing/boot.json`)에 둘 다 있다. 그러나 봇의 가짜 상품 목록(나스타 등)과 설계심 상품(초콜릿 케이크 등 6개)이 서로 달라 설명까지 닿지 않는다. 코드로 읽은 것이고 켜 보지는 않았다.

## 돌린 것
모두 `VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1` · 폴더 `storeport-wts/M1-1219-DY/apps/careagent-brain`

| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| `npx vitest run tests/product-description.test.ts tests/product-detail.test.ts` | 0 | 140개 통과 |
| `npx vitest run tests/ej-attack.test.ts` (내가 쓴 임시 시험 · 답을 찍어 눈으로 봄) | 0 | 물음 37개 · blocker 3개 재현 |
| 같은 시험을 main 의 `facts.ts` · `product-detail.ts` 로 | 0 | 봇이 답한 것 7개(크기 3 · 견주기 4) · 할랄 · 재료 장담 0 |
| 고침을 넣고 임시 시험 + `product-description` · `product-detail` · `facts-bundle` | 0 | 208개 통과 · blocker 3개 사라짐 |
| `gh pr checks 792` | - | 실패 0 · heavy-cloud 2개 건너뜀 |

- 로그(이 맥의 임시 폴더라 지워질 수 있다): `/private/tmp/claude-501/s/767837122511/scratchpad/attack.log` · `/private/tmp/claude-501/s/767837122511/scratchpad/attack-main.log` · `/private/tmp/claude-501/s/767837122511/scratchpad/fix2.log`
- 고침: `/private/tmp/claude-501/s/767837122511/scratchpad/ej-fix.patch` (리뷰 본문에도 전부 있음)
- 진짜 AI · WhatsApp · 결제 호출 0. PR 가지에 push 하지 않았다. 빌린 워크트리는 원래 가지로 되돌렸고 임시 시험은 지웠다.

## 미검증
- 진짜 AI 로는 돌리지 않았다. 진짜 AI 는 재료 물음을 먼저 알레르기로 알아보고 사람에게 보낼 수 있다. 다만 blocker 1 · 2 는 맛 물음에서도 나온다.
- brain 전체 시험은 다시 돌리지 않았다(PR 의 CI 초록으로 갈음). 고침을 넣은 전체 시험도 돌리지 않았다.

## 이연 순증감: +1
- 새로 미룬 것 1: Wing 설계심의 봇 상품 목록과 상품 서버의 상품을 맞추기(Kyu 가 이 기능을 시험하려면 필요).
- 끝낸 것 0.
