R0-1214-E · relay #296 · 시험 초록 193/193 · 새 head e2f2fe6ee

## 쉬운 말 결론
1. 빨강이던 시험은 고장을 잡은 것이 아니라 **낡은 시험**이었습니다. #296 이 일부러 바꾼 동작을 옛 기대값으로 보고 있었습니다.
2. 시험만 새 동작에 맞췄고 제품 코드는 한 줄도 안 바꿨습니다. 설계심(`sim/`) 단위 시험은 193개 모두 초록이고, PR 의 CI 도 초록입니다.
3. 이 빨강 때문에 #296 머지를 미룰 이유는 없어졌습니다. 머지는 하지 않았습니다.

## 낡은 시험인가, 진짜 고장인가 → 낡은 시험
- 빨강이던 곳: `sim/core/store/__tests__/replies.test.mjs:88` (기대 200 · 실제 409).
- 지키던 뜻: 새 응답이 오면 앞 응답에는 답할 수 없고, 새 응답에 ✓ 가 남는다.
- 빨강인 까닭: 시험의 답에는 판정(`outcome`)이 없다. #296 은 이런 답을 "고치기 전과 견주지 않음"으로 읽고(`sim/core/store/judged.mjs` `judgedOf`), ✓ 를 바로 남기지 않고 한 번 더 묻는다(`sim/core/store/promote.mjs:195`).
- 일부러 바꾼 것이라는 근거: 약속 문서 `plans/sim-flow2-contract.md:121` "견주지 않음 = 까닭을 보이고 한 번 더 묻는다(`confirmed`)". M3-1214-B 리뷰도 동작은 약속대로라고 했다.

## 바꾼 것 (시험 파일 1개)
- 첫 ✓ 는 409 와 "한 번 더 묻기"가 오고 기록이 안 남는다 → `confirmed` 로 다시 보내면 200 이고 ✓ 가 남는다.
- "앞 응답에는 답할 수 없다" 확인은 그대로 두었다.
- 시험 1개 추가(192 → 193): "고쳐짐"이 실린 답은 묻지 않고 바로 ✓ 가 남는다.
- 약하게 만들지 않았는지: `promote.mjs` 의 묻기를 잠깐 빼 보니 이 시험이 빨강이 됐다. 확인 뒤 되돌렸다.

선택지: A 시험의 답에 "고쳐짐"을 싣기 / B `confirmed: true` 만 보내기 / C 묻기까지 확인하고 "고쳐짐"은 따로 시험.
채택: C.
이유: A · B 는 초록은 되지만 새로 생긴 "한 번 더 묻기"를 이 시험이 지키지 못한다.

## 돌린 것
명령: `node --test $(find sim -name '*.test.mjs' -not -path '*/node_modules/*')`

| 대상 | 결과 | 종료 | 로그 (Air) |
|---|---|---|---|
| main `80f8e9cae` (#289 포함) | 192 / 192 | 0 | `/tmp/r0e-main.log` |
| #296 고치기 전 `2f82b7895` | 191 / 192 | 1 | `/tmp/r0e-before.log` |
| #296 고친 뒤 `e2f2fe6ee` | **193 / 193** | 0 | `/tmp/r0e-final.log` |
| `scripts/__tests__` 중 reply · promote · outbox · library 단위 (커밋 직전, 같은 내용) | 162 / 162 | 0 | `/tmp/r0e-scripts.log` |

- CI (`e2f2fe6ee`): charter 초록 · dup-gate 초록.
- #296 에는 #289 머지(`351605056`)가 들어 있다. 그 뒤 main 에 더 쌓인 것은 큐 · 원장 · 상태 기록뿐이라 다시 합치지 않았다.
- PR 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/296#issuecomment-7678165779

## M2 가 #291 에서 "main 에서도 빨강"이라고 한 시험과 같은가 → 다르다
M2 의 것은 브라우저 시험 둘이다: `scripts/__tests__/sim-flow/flow.e2e.spec.mjs:441`(QRIS 한 바퀴), `scripts/__tests__/sim-flow2-parts/parts.e2e.spec.mjs:83`(30초 안에 온다). 이번 시험은 단위 시험이고 main 에서는 초록이다.

## CI 가 안 돌리는 까닭
`.github/workflows/sim-charter.yml:154` 의 `node --test` 가 `test-sim-schema-dup.mjs` 파일 하나만 가리키고, `sim/` 시험을 돌리는 단계가 어느 워크플로에도 없다. 고치지 않았다.

## 미검증
- 브라우저 시험(`sim-flow2-reply` · `library` · `parts` · `promote-replay` · `sim-flow`)은 이번에 안 돌렸다. 제품 코드가 안 바뀌었다. M2 가 말한 두 빨강은 main 에 남아 있을 수 있다.
- 실제 채널 · 상시 서버 · 실제 아이폰. 상시 서버와 실제 채널은 건드리지 않았고, 재생기와 `ds on/off` 도 안 썼다.

## 남은 것 (M3-1214-B nit · 범위 밖이라 안 고침)
- nit 2: ✓ 가 막혔을 때의 안내 글에 [실패로 종료] 단추가 빠져 있다. Kyu 가 첫 시험에서 막힐 수 있는 자리다.
- nit 3: `promote.mjs` `gateOf` 에 "재현 안 됨 = 묻기"가 남아 있다. 저장 쪽이 먼저 거절해 지금은 해가 없다.

이연 순증감: −1 (새로 미룬 것 0 − 끝낸 것 1)
