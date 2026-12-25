M1-1219-EB · storeport #782 CHANGES · blocker 1 nit 1 · 본 head a97554a1aad4fccdb0659d8d105f35807d3350f1

**쉬운 말 결론**
1. 정말 되나: 이번에 고친 쉼표와 인사는 맞게 됩니다. 지난 blocker 는 닫았습니다. 그런데 "Cara simpan nastar gimana?"(나스타 보관법)처럼 **상품 이름을 넣어 하나만 물으면** 맞는 답이 사람에게 가는 구멍을 새로 찾았습니다.
2. 전과 똑같은가 · 안전한가: 틀린 말이 main 보다 더 나가는 것은 0 입니다. 맞는 답은 위와 같은 질문 6개에서 main 6, 이 PR 1 입니다. 전에도 있던 구멍인데 앞 리뷰들이 놓쳤습니다.
3. 머지해도 되나: 아직 아닙니다. 고칠 곳은 한 곳(세 줄)이고 리뷰에 그대로 적었습니다. 넣어 보니 6개 모두 나가고 새는 말은 늘지 않았습니다. 고친 뒤에는 그 줄만 보면 됩니다.

**Kyu 확인 항목**: 상담봇 — 지금 확인할 것은 없습니다.

리뷰: https://github.com/CuriocityDevAi/storeport/pull/782#pullrequestreview-6504596066 (리포 `CuriocityDevAi/storeport` · #782 를 올리기 전과 뒤에 확인 · 같은 계정이라 COMMENT 이고 첫 줄이 `판정: CHANGES`)

## 카드와 다르게 한 것
카드는 "바뀐 두 줄과 시험만" 보라고 했습니다. 새 blocker 는 그 두 줄 밖(`apps/careagent-brain/src/ladder/text.ts:324` `answersAll`)입니다. 카드가 시킨 새 글 12개에서 나왔고 "맞는 답이 main 보다 더 사람에게 감" 에 그대로 맞아 blocker 로 올렸습니다.

## 잰 것 (가짜 AI · 판 1 과 판 2 같음 · 머리말 60개는 판 2 만)
| 맞는 답이 나간 수 | main `fd78e302` | 이 PR | 제안한 고침 |
|---|---|---|---|
| 쉼표 머리말 6 | 5 | 5 | 재지 않음 |
| 인사로 시작 3 | 3 | 3 | 재지 않음 |
| 인사처럼 보이는 말 3 | 3 | 1 | 하나만 재서 나감 |
| 상품 이름을 넣어 가게 답 하나만 물은 글 6 | 6 | 1 | 6 |
| 가게 답 60개, 머리말 없음 / 있음 | 55 / 55 | 55 / 55 | 55 / 55 |

- 인사처럼 보이는 말에서 막힌 둘은 인사 탓이 아니라 글에 든 `nastar` 때문입니다(새 blocker 와 같은 까닭).
- 샘 묶음 셋(글 151개 × 판 2): main 은 막고 이 PR 이 새로 내보낸 것 0, 앞 head `a9d2dd7e` 보다 는 것 0. 고침을 넣어도 는 것 0.
- 고침을 노린 틀린 말 20개 × 판 2(품절 상품): 이 PR 0, 고침 0. main 은 재지 않음.
- nit: `Halo-halo` · `Hello Kitty` 로 시작해도 "Halo!" 한 줄이 붙을 수 있음. 틀린 말은 아님.

## 돌린 것 (`VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1`, `apps/careagent-brain` 에서)
| 명령 | 종료 코드 | 결과 |
|---|---|---|
| `npx --no-install vitest run tests/zz-*.test.ts` (새 글과 앞 리뷰의 글 · main · PR · 고침) | 모두 0 | 위 표 |
| `npx --no-install vitest run` shop-answers · grounded · facts-bundle (PR) | 0 | 166 통과 |
| `npx --no-install vitest run` ladder · own-words · haiku-first (PR) | 0 | 312 통과 |
| `npx --no-install vitest run tests/real-ai` (PR · 가짜 응답) | 0 | 81 통과 |
| 위의 166 + 312 를 고침을 넣고 다시 | 0 | 478 통과 |
| `npx --no-install tsc --noEmit` (고침) | 0 | 오류 0 |

- PR 의 기존 시험 합계 559 통과. 이 head 의 CI 는 초록(`heavy-cloud` 둘은 건너뜀).
- 미검증: 전체 시험은 따로 돌리지 않음. `tests/real-ai` 는 고침을 넣고 다시 돌리지 않음. 진짜 AI 가 여는 말에 "toko kami" 같은 말을 얼마나 붙이는지 모름.
- 진짜 AI · WhatsApp · 결제 호출 0. 설계심은 건드리지 않음.
- 새 워크트리 0 · 부품 내려받기 0. 있던 `storeport-wts/M1-1219-DY` 를 잠시 쓰고 원래 가지로 되돌림. PR 가지에 push 하지 않음.
- 로그와 시험 글(임시 폴더라 지워질 수 있음): `/private/tmp/claude-501/s/926591273462/scratchpad/`

이연 순증감: **0** (새로 미룬 것 0 − 끝낸 미룬 것 0)
