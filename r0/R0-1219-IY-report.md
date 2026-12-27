R0-1219-IY · storeport #901 APPROVE · blocker 0 nit 4 · 본 head 7ad0c8c7ea99f64b2f2c9ab8b7692c0b2e2abda5

## 쉬운 말 결론
- **정말 되나**: 된다. 바뀐 두 열쇠는 한 번에 고쳐지고, 문 닫은 때의 답에는 다음에 여는 때가 붙는다. 여는 때를 모르면 시각을 말하지 않는다.
- **전과 똑같은가 / 안전한가**: Wing 시험 상담창의 손님 화면은 낮도 밤도 전과 같다. 열쇠는 화면과 기록에 안 남는다. 달라진 것은 밤에도 가짜 직원 폰에 다시 알림이 가는 것뿐이다.
- **머지해도 되나**: 된다. 다만 이 PR 에는 CI 가 돌지 않으므로 전체 시험은 main 으로 가는 묶음의 CI 에서 초록을 봐야 한다.

Kyu 확인 항목: 상담봇 — 우리 가게의 진짜 영업시간(요일별 시각 · 쉬는 날)을 주면 폰 시험에서도 여는 시각이 나온다. 그 전에는 밤에도 "매니저가 곧" 이라고 한다.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/901#pullrequestreview-6522488123 (`storeport/pull/901` 확인 · 같은 계정이라 COMMENT · 첫 줄 `판정: APPROVE`)
- 올리기 직전에 head 가 그대로인 것을 확인했다. PR 가지에 push 하지 않았고 코드를 고치지 않았다.

## 돌린 것 (한 번에 하나 · `VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1`)
| 명령 | 종료 | 결과 |
|---|---|---|
| `npx vitest run tests/web-chat-postgres.test.ts` (PR 이 못 돌린 것) | 0 | 1개 통과 |
| `npx vitest run tests/trial-natural.test.ts` (PR 이 못 돌린 것) | 0 | 86개 통과 |
| `npx vitest run tests/gates.test.ts` | 0 | 153개 통과 |
| `npx vitest run tests/handoff.test.ts` | 0 | 89개 통과 |
| `npx vitest run tests/shop-products.test.ts` | 0 | 38개 통과 |
| `npx vitest run tests/chatwoot.test.ts` | 0 | 44개 통과 |
| `npx tsc --noEmit` | 0 | 오류 0 |
| `node --test scripts/customer-sentences.test.mjs` | 0 | 6개 통과 |
| `node --test --test-concurrency=1` 폰 시험(포트를 바꾼 사본) | 1 | 36개 중 35 통과 · 1 실패 |

- 두뇌 시험 합계 411개 통과 · 실패 0.
- 폰 시험의 실패 1개는 켠 뒤 9초에 저절로 꺼지는지 보는 시험이다. 부하 34 에서 서버가 뜨기 전에 9초가 지났다. 그것만 다시 돌려도 실패했고, 사본에서 36초로 늘리면 통과했다. 이 PR 이 고친 줄이 아니다.
- 폰 시험의 첫 판은 8개가 실패했다. 내 사본이 문 확인 스크립트의 포트를 안 바꾼 탓이었고, 바꾼 뒤 위의 결과가 나왔다.
- 상담창 앞뒤 비교: 같은 물음 다섯을 밤과 낮에 넣어 손님 창의 줄이 모두 같았다.
- 여는 때 검산: 지어낸 가게 둘의 닫힌 때 1,480개에서 틀린 것 0.

## 미검증
- 두뇌의 나머지 시험(묶음의 CI 몫) · lint(리포에 eslint 설정이 없다) · 되돌리면 빨강인지(PR 의 표) · 폰 시험의 실패 1개가 바탕에서도 나는지.

## nit (자세한 것은 PR 리뷰)
1. 바꿔 적기를 물을 때 어느 칸과 바꾸는지 이름이 안 나온다.
2. 진짜 영업시간을 넣을 때 "늘 연 것" 줄도 같이 고쳐야 한다.
3. 폰 시험에서 밤에도 "곧" 이라고 한다(PR 에 적힌 선택).
4. 9초짜리 시험은 느린 맥에서 흔들린다.

## 그 밖
- 진짜 AI · 진짜 WhatsApp · 진짜 결제 0. 상시 설계심 · 폰 시험의 포트와 폴더는 건드리지 않았다. 내 워크트리는 치웠다.
- 이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0). nit 4개는 일감으로 만들지 않았다.
