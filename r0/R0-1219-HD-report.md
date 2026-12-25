R0-1219-HD · storeport #812 APPROVE · blocker 0 nit 1 · 본 head 322ef96c782feb0c3fbaa6e2472ade93e0e7e333

**쉬운 말 결론**
1. 정말 되나: 된다. 알레르기로 직원에게 넘긴 주문은 손님이 그만두고 다시 주문해도 직원이 답할 때까지 기다린다. 직원이 답하면 다시 주문할 수 있다.
2. 안전한가: 고쳐 달라던 두 곳이 리뷰에 적은 대로 들어갔고, 관련 시험 413개가 모두 통과했다. 인니어 손님에게 다른 언어로 답하던 길도 막혔다.
3. 머지해도 되나: 이 리뷰로는 된다. 다만 CI 의 맥 검사가 아직 도는 중이라 초록을 보고 합친다.

**Kyu 확인 항목**: 상담봇 — 지금 확인할 것은 없다.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/812#pullrequestreview-6509747786 (storeport · 812 확인함)
- 같은 계정이라 COMMENT 로 올렸다. 본문 첫 줄이 `판정: APPROVE` 다.
- 올리기 전과 뒤의 head 가 같다.

## 요청별

| REQ | 결과 |
| --- | --- |
| 1 넘긴 뒤 봇이 이어받지 않나 | 알레르기: 새 대화 10개에서 직원이 답하기 전에 나간 링크 0. 환불: "맞아요" 만으로는 링크가 안 나가고 요약을 다시 보여 준다. 손님이 새로 주문하면 요약과 확인을 거쳐 링크가 나간다(막을 일이 아니라고 봤다) |
| 2 말투 네 줄 | #814 리뷰에 적힌 줄과 같다. 표정 글자와 이웃 언어로 재현했고 인니어로 답한다 |
| 3 나머지 | 다시 보지 않았다 |

## Nit 1 (자세한 것은 PR 리뷰)
1. AI 가 인니어를 이웃 언어(말레이어 등)로 잘못 들으면, 사람에게 넘길 때의 안내 한 줄이 영어로 나간다. main 도 똑같아 이 PR 이 만든 것이 아니어서 blocker 로 세지 않았다.

## 실측 (vitest 는 한 번에 하나만 · `VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1`)

| 명령 | 종료 | 합계 |
| --- | --- | --- |
| 새로 쓴 시험 두 파일 `vitest run tests/r0-hd-order.test.ts tests/r0-hd-tone.test.ts` | 0 | 51 통과 |
| `vitest run tests/order- tests/tone tests/answers-order tests/brain tests/gates` | 0 | 8파일 413 통과 |
| `vitest run tests/real-ai/tone.test.ts -t "글자로 아는 언어"` (AI 호출 없음) | 0 | 15 통과 · 109 건너뜀 |
| 넘길 때의 안내를 main(`bc7a05dc`)과 견줌 | 0 · 0 | 16 · 16, 답이 같음 |
| 고친 줄을 일부러 되돌리고 `order-talk` · `tone-talk` | 1 (깨져야 맞음) | 7 실패 · 67 통과 |
| `tsc --noEmit` | 0 | |

- 진짜 AI · 결제 · 메시지 호출 0. 코드 수정 · push 0. 시험용 워크트리 두 개는 지웠다.
- **미검증**: brain 시험 전체, Postgres 장부로 알레르기 대화 전체, 진짜 AI 의 알아듣기. lint 는 이 패키지에 명령이 없어 못 돌렸다.
- CI(01:48 WIB): 가벼운 검사는 초록, `heavy-mac` 은 도는 중 · 대기 중이고 `heavy-cloud` 는 건너뜀으로 나온다.

## 지시서와 달랐던 것
- PR 가지 이름은 `M1-1219-FH` 가 아니라 `OKE-1226-B-bundle` 이다. 리포 · 번호 · head 는 맞아서 그대로 봤다.
- 먼저 읽으라던 `OKE-1226-B-bundle` 지시서와 리포트는 relay 에 없었다. PR 본문과 #813 · #814 리뷰를 읽고 했다.

이연 순증감: **-1** (새로 미룬 nit 1 − 끝난 것 2: #813 의 nit 1 · 2)
