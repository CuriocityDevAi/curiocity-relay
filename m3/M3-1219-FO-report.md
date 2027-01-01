M3-1219-FO · storeport #1111 APPROVE · blocker 0 nit 4 · 본 head 517624e04159e618bbe064d7996c4cb398c7a7c0

**쉬운 말 결론**
1. 됩니다. 태블릿에 보여 줄 문장과 손님에게 나가는 문장을 같은 함수가 고릅니다. 보고 나서 업체가 문장을 바꿨으면 보내지 않고 "바뀌었다" 고 알립니다.
2. 안전합니다. 맡지 않은 사람 · 다른 매장에는 문장을 주지 않고, 꺼져 있으면 봇을 부르지 않습니다. 지금 쓰는 태블릿 앱은 코드로 맞대어 보니 전과 똑같이 돕니다.
3. 머지해도 됩니다. 묶음 가지와 충돌도 없습니다. 올릴 때는 봇을 주문 서버보다 먼저 올려야 합니다.

- Kyu 확인 항목: 상담봇
- 리뷰: https://github.com/CuriocityDevAi/storeport/pull/1111#pullrequestreview-6586507772 (리포 `CuriocityDevAi/storeport` · `pull/1111` 맞음 · COMMENT 리뷰, 첫 줄 `판정: APPROVE`)
- head 는 발부에 적힌 것과 같았고, 리뷰를 올리기 직전에도 그대로였습니다.

## nit 4 (막지 않음 · 자세한 것은 PR)
1. 문장이 바뀐 뒤 둘이 같은 순간에 누르면, 아무것도 안 나갔는데 한쪽에는 "벌써 보냄" 으로 보입니다. 드물고, 곧 다시 누를 수 있습니다.
2. 다음 POS 일감(M1)은 보여 준 문장의 `text_id` 를 꼭 보내고 `changed` 를 다뤄야 합니다.
3. 보내기가 막힌 손님에게도 문장은 보입니다. 누르면 "안 나감" 입니다.
4. 올리는 순서: 봇 먼저, 그다음 주문 서버.

## 실측 (모두 종료 0)
| 명령 | 결과 |
| --- | --- |
| 봇 `vitest run tests/store-phone.test.ts` | 26/26 |
| 봇 `vitest run tests/store-wait-notice.test.ts` | 26/26 |
| 봇 `vitest run tests/serve-walk tests/serve.test.ts` | 18/18 |
| `it.sh m1-1219-jr` (진짜 Postgres) | 18/18 |
| 주문 서버 `jest quick-reply.unit.spec.ts` | 2/2 |
| 약속 꾸러미 `vitest run` | 428/428 |
| 임시 시험(같은 순간 · 빈 문장 · 중국어 손님) | 1/1 |
| `tsc --noEmit` 세 곳 | 오류 0 |
| `hub-check.sh --light --base origin/OKE-1226-G-next` | 통과 14 · 실패 0 · 안 돌림 4 |

- hub-check 가 안 돌린 4(타입 셋 · serve-walk 와 고친 시험 1)는 위 표에서 따로 돌렸습니다.
- 시험을 한 번에 하나만 돌리지 않았습니다. 도는 중에 받은 시스템 지시에 따라 많아야 3개를 함께 돌렸습니다(vitest 는 일꾼 1개씩).
- 첫 시험 명령은 제 실수(입력을 기다리는 명령)로 시작도 못 하고 10분을 썼습니다. 끄고 다시 돌렸습니다.
- 진짜 AI · WhatsApp · 결제 부름 0. 코드 수정 · 커밋 · push 0. 임시 시험과 작업 폴더는 지웠습니다.

## 미검증
- 봇 시험 전체(만든 허브가 6871/6871 이라고 적음) · eslint · 주문 서버와 봇을 함께 켠 끝에서 끝 · 진짜 상담함과 WhatsApp · 실제 태블릿.

이연 순증감: **0** (새로 미룬 것 0 · 끝낸 것 0)
