M2-1219-JY · storeport #1088 APPROVE · blocker 0 nit 3 · 본 head 2bf9a48170409e8ce297d0ae50077536973e1104

## 쉬운 말 결론
1. 정말 되나: 앞에서 막은 두 가지가 풀렸습니다. 업체가 적은 환불 답이 먼저 나오고, 매장이 직접 돌려줄 주문은 그렇다고 말합니다.
2. 전과 똑같은가: 자동 환불이 꺼져 있는 지금은 상담봇의 답이 전과 같습니다. 켜도 취소와 환불 답만 바뀌고 결제 · 픽업 답은 그대로입니다.
3. 머지해도 되나: 됩니다. 다만 상담봇이 아직 못 알아듣는 환불 표현이 몇 가지 있어, **자동 환불을 켜기 전에** 고치기를 권합니다(한 줄 · 리뷰에 적음).

Kyu 확인 항목: Wing — 지금 볼 것 없음(켠 뒤 PR 본문의 폰으로 볼 차례 8줄).

## 막지 않는 것 (자세한 것은 PR 리뷰에)
1. 업체가 적을 만한 환불 표현 몇 가지를 아직 놓칩니다. 새로 지어 물어서 찾았습니다. 한 줄을 고치면 그중 넷이 잡힙니다. 더 튼튼한 길은 지식 화면에 환불 물음을 따로 두는 것입니다.
2. 넓게 알아듣게 한 만큼, 상관없는 줄을 환불 답으로 내보낼 수 있습니다. 틀린 약속은 아니라 그대로 둘 만합니다.
3. 하루 합계 한도는 봇의 설명에 없습니다. 손님이 알 수 없는 까닭이라 기록만 합니다.

## 리뷰 주소
https://github.com/CuriocityDevAi/storeport/pull/1088#pullrequestreview-6583366511 (`storeport/pull/1088` 확인 · 같은 계정이라 COMMENT, 첫 줄 `판정: APPROVE`)

- 일감에는 가지가 `M0-1219-JK` 로 적혀 있으나 PR 의 실제 가지는 `M0-1219-JI` 입니다. head 는 일감과 같습니다.

## 돌린 것 (head 2bf9a481 · hub-m2 작업 폴더)
| 명령 | 결과 |
| --- | --- |
| 봇에 다시 묻기(임시 시험 · 지움): 앞 리뷰의 표현 6줄 × 물음 3 | 18/18 업체 글이 나옴 · AI 부름 0 |
| 옛 글과 새 글 견주기(임시 시험 · 지움): 1440가지 | 꺼짐 720가지 다름 0 · 켜짐은 취소하는 법만 다름 |
| `npx vitest run tests/site-help.test.ts tests/knowledge-warnings.test.ts` (상담봇) | exit 0 · 308/308 |
| `node --test` Wing `cancel` · `my` · `i18n` · `ask` | exit 0 · 180/180 |
| `node --test scripts/one-road.test.mjs` | exit 0 · 38/38 |
| `node scripts/feature-map-check.mjs --json --diff …` | exit 0 · unmatched `[]` |
| `bash scripts/naming-check.sh` | exit 0 |
| `npx tsc --noEmit -p .` Wing · 상담봇 | 둘 다 exit 0 |
| `npx next lint --dir src/wing/cancel --dir src/wing/my` | exit 0 · 오류 0 |

- 시험 합계 526/526 (308 + 180 + 38).
- 비회원 안내: 사진 2장을 직접 봄. "주문 찾기"로 안내하고, 직원이 돌려줄 주문의 영어 글도 맞음.
- **미검증**: 상담봇 전체 시험(만든 허브 6810/6810) · 걷기 `auto-refund`(만든 허브 2/2) · 걷기 `member-cancel` · 서버 통합 시험(이번 고침에 서버 코드 없음). 이 PR 가지에는 CI 가 붙지 않음.
- 진짜 AI · 결제 · 메시지 0. 코드 수정 · push 0.

이연 순증감: +1 (새로 미룬 것 1: 자동 환불을 켜기 전에 놓치는 환불 표현 고치기 − 끝낸 것 0)
