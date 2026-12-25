R0-1219-GZ · storeport #799 CHANGES · blocker 2 nit 3 · 본 head 70469a5fb1c28f3fdaf28c89195eb7cea80ded6d

**쉬운 말 결론**
1. 정말 되나: 대부분 됩니다. 다른 날을 물은 새 글 30개 중 영업시각이 나간 것이 20개에서 7개로 줄었습니다. 하지만 "제가 가는 날 몇 시까지 해요?" 같은 한국어 "~는 날" 물음에는 아직 오늘 시각을 말합니다.
2. 전과 똑같은가: 거의 같습니다. 평범한 질문은 292/308 그대로입니다. 다만 "seharian buka?"(하루 종일)와 "these days"(요즘)를 물으면 전과 달리 사람에게 갑니다.
3. 머지해도 되나: 아직 아닙니다. 여섯 줄만 더하면 되고, 그 줄을 리뷰에 적었습니다. 제 쪽에서 넣어 보니 두 문제가 모두 풀리고 관련 시험도 초록입니다.

- 리뷰: https://github.com/CuriocityDevAi/storeport/pull/799#pullrequestreview-6509269429 (`storeport/pull/799` 확인 · 같은 계정이라 COMMENT, 첫 줄 `판정: CHANGES`)
- Kyu 확인 항목: 상담봇 — 고친 뒤 "제가 가는 날 몇 시까지 해요?" 를 물으면 사람에게 가고, "몇 시까지 해요?" 를 물으면 오늘 시각이 나온다.

## blocker
1. **다른 날을 물었는데 오늘 시각이 나감**: `제가 가는 날` · `결혼식 날` · `시험 끝나는 날` · `비 오는 날` · `제가 고른 날` · `그때` · `불토` · 인니어 `waktu itu` · `old and new`(12월 31일 밤). main 에서도 새던 글이고 이 PR 이 새로 만든 것은 아니다. `그때` · `waktu itu` · `제가 고른 날` 은 PR 본문이 다음 일감으로 적어 둔 것인데 같은 줄로 막힌다.
2. **보통 물음이 새로 사람에게 감**: `seharian buka gak kak?` · `What are your hours these days?`

## nit
1. `dua sabtu lagi` · `sabtu depannya lagi` · `two Saturdays from now` 는 토요일 시각을 준다. 요일은 맞지만 그 주가 쉬는 주면 틀린다.
2. `When the kids are off school …` · `pas saya ambil pesanan …` 처럼 날 말이 없는 글은 고친 뒤에도 오늘 시각이 나간다(요일은 적어서 답한다).
3. `주말 선물 말고 … 오늘 몇 시까지 해요?` 는 새로 사람에게 간다. PR 본문이 밝힌 꼴이다.

## 잰 것 (가짜 AI · 지금 = 2026-12-25 금요일)
| 새 글 60개 | main 의 규칙 | 이 head | 고침을 넣으면 |
| --- | --- | --- | --- |
| 다른 날 30개 중 시각이 나감 | 20 | 7 (오늘 4 · 토요일 3) | 4 (오늘 1 · 토요일 3) |
| 보통 물음 30개 중 시각이 나감 | 24 | 21 | 23 |

- 일본어 다른 날 7개는 모두 사람에게 간다.
- #793 앞 대화("토요일에 갈게요")와 #797 고른 픽업 날(27일 일요일)을 함께 넣어도 60개 결과가 같다. AI 한도를 다 쓴 상태에서는 다른 날 글에 시각이 나간 것이 0.
- "~는 날" 꼴을 좁게 보려고 글 30개를 더 지었다. 다른 날 18개 중 시각이 나간 것은 head 13 → 고침 2, 보통 물음 12개는 모두 시각이 나간다.

## 돌린 것
`apps/careagent-brain` 에서 `VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1` 로 하나씩 돌렸다.

| 명령 | 종료 | 합계 |
| --- | --- | --- |
| `npx vitest run tests/{asked-day,japanese-day,japanese-out,japanese-gate,gates,ordinary-questions,talk-before,talk-before-break,shop-products,rule-answer,korean}.test.ts` (head) | 0 | 11파일 1,730 통과 |
| `npx tsc --noEmit` (head) | 0 | 오류 0 |
| `npx vitest run tests/{asked-day,japanese-day,gates,ordinary-questions,korean}.test.ts` (고침을 넣고) | 0 | 5파일 1,048 통과 |
| `npx tsc --noEmit` (고침을 넣고) | 0 | 오류 0 |
| 새 글 재기 `npx vitest run tests/zz-gz-probe.test.ts` (임시 파일, 커밋 안 함) | 0 | 60개 + 30개 |

- CI(2026-12-26 00:01 WIB): 끝난 검사는 모두 초록(건너뜀 2), `heavy-mac-pos` 는 대기 중이었다. main 과 충돌 없음. main 이 두 커밋(#800 · #802) 앞서 있다.
- 미검증: 두뇌 시험 전체 · `check:pr` · 최신 main 과 합친 상태 · 진짜 손님 글 · 진짜 AI.
- 진짜 AI · WhatsApp · 결제 호출 0. 코드 push 0. 고침은 내 워크트리에만 넣어 보고 되돌렸다.

이연 순증감: 0 (새로 미룸 0 − 끝냄 0)
