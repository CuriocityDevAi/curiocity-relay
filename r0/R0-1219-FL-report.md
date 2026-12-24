R0-1219-FL · storeport #772 CHANGES · blocker 1 nit 3 · 본 head dc537ecd9df3ae6dd33f425fd4594923536957f9

**쉬운 말 결론**
1. 정말 되나: 된다. 자연스러운 질문 24개 중 싼 AI(Haiku)로 시작하는 것이 2개에서 21개로 는다. 지어낸 값 · 시각 · 메뉴는 걸러진다.
2. 안전한가: 아직 아니다. 가게가 모르는 상품 이름(한국어 · 일본어 · 오타 · 안 파는 것)을 물었을 때 Haiku 가 다른 상품을 고르면 그 값이 그대로 손님에게 간다. 전에는 이 자리를 비싼 AI(Sonnet)가 맡았다.
3. 머지해도 되나: 아직 안 된다. 몇 줄만 고치면 되고, 고칠 줄은 리뷰에 적었다. 고치면 Haiku 로 시작하는 것은 24개 중 15개가 된다.

**Kyu 확인 항목**: 상담봇. 고친 뒤 "나스타 가격이 어떻게 되나요?" 를 물어 Nastar 값(Rp 95.000)이 오는지 본다.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/772#pullrequestreview-6501549472
- 리포(`CuriocityDevAi/storeport`)와 번호(772)를 올리기 전후로 확인했다. 같은 계정이라 "변경 요청"이 막혀 COMMENT 리뷰로 올렸고, 첫 줄이 `판정: CHANGES` 다.

## [REQ] 답
1. **틀린 글이 새나**: PR 의 틀린 글 시험(값 · 시각 · 메뉴 · 곳 · 요일 · 품절인데 있음)은 모두 버려진다. **다른 상품은 샌다.** 상품을 못 알아보는 글 12개에서 Haiku 만 틀리게 하니 main 은 0개, 이 PR 은 12개 모두 틀린 상품이 나갔다.
2. **AI 부르는 횟수**: 답 쓰기는 많아야 2번. 알아듣기의 재시도 · 예비까지 코드로 세면 한 질문에 많아야 5번(main 4번). 돈 상한은 단마다 다시 보고, 닿으면 사람에게 간다(Haiku 뒤에 닿게 해서 확인).
3. **"남은 구멍"**: main 에도 있던 것이다. 다만 그 글을 맡는 AI 가 Sonnet(12/12)에서 Haiku(12/12)로 바뀌므로 더 자주 나올 길이 된다고 보아 blocker 로 했다. PR 에 적힌 한국어 · 일본어만이 아니라 인니어 · 영어의 안 파는 상품과 오타도 같다.
4. **비율**: 24개 중 main 2 · PR 21 로 PR 본문과 같다. 고침을 넣으면 15, `price` 만 막으면 19(대신 "나스타 있어요?" 는 계속 샌다).

## 실측 (`apps/careagent-brain` · `VITEST_MAX_FORKS=2 VITEST_MIN_FORKS=1`)
| 명령 | 종료 코드 | 합계 |
| --- | --- | --- |
| `npx vitest run tests/{haiku-first,ladder,facts-bundle,wrong-ai,evals}.test.ts` (PR head) | 0 | 594 통과 |
| `npx vitest run tests/zz-fl.test.ts` (내 시험 · PR 과 main 따로) | 0 · 0 | 각 4 통과. 결과를 찍어 견주는 시험이다 |
| 고침을 넣고 `npx tsc --noEmit -p .` | 0 | - |
| 고침을 넣고 위 5파일 + 내 시험 | 1 | 598개 중 582 통과 · 16 실패. 첫 단을 `fast` 로 적은 기대값이라 작성자가 고쳐야 한다(`haiku-first` 15 · `ladder` 1) |

- 로그 · 내 시험 · 고침 patch: `/private/tmp/claude-501/s/715906365256/scratchpad/` (임시 폴더라 지워질 수 있다)
- GitHub 의 PR CI: 돌아간 검사는 모두 SUCCESS, `heavy-cloud` 2개는 SKIPPED.
- 진짜 AI · WhatsApp · 결제 호출 0. 코드 push 0. 리뷰용 워크트리 2개는 지웠다.

## 미검증
- 진짜 Haiku 가 상품을 얼마나 자주 잘못 고르는지(진짜 AI 호출 금지).
- 두뇌 시험 전체와 Postgres 시험은 다시 돌리지 않았다(PR 본문의 2,064개 통과와 CI 만 봤다).
- 알아듣기까지 합친 5번은 코드로 센 것이고, 돌려서 확인한 것은 답 쓰기 2번이다.

## nit (막지 않는다)
1. 품절 · 쉬는 날에 "Bisa Kak!" 뒤에 "habis" 가 붙는 어긋난 글.
2. 할인 · 날짜 질문을 값 질문으로 잘못 알아들으면 값을 답할 수 있다(main 도 같다. 약속은 하지 않는다).
3. 고친 뒤 비용은 월 3,000건에 대략 $21(15% 가 Sonnet 까지 갈 때 · 내 어림).

## 이연 순증감
0 (새로 미룬 것 0 · 끝낸 것 0. blocker 는 이 PR 에서 고친다)
