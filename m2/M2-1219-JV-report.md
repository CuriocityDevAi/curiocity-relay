M2-1219-JV · storeport #1088 CHANGES · blocker 2 nit 4 · 본 head 94061f0357d051c0ce4328ce0a74b6e99e995068

## 쉬운 말 결론
1. 정말 되나: 취소 화면 · 내 주문 · 주문 찾기의 환불 글은 네 언어 모두 맞고, 지킬 수 없는 날짜를 말하지 않습니다. **상담봇의 답 두 곳은 고쳐야 합니다.**
2. 안전한가: 자동 환불이 꺼져 있는 지금은 손님이 보는 글이 전과 같습니다. 문제는 켰을 때만 나옵니다.
3. 머지해도 되나: 아직 아닙니다. 둘 다 몇 줄이고, 고칠 줄을 리뷰에 적었습니다. 고친 뒤 그 줄만 다시 보면 됩니다.

Kyu 확인 항목: Wing — 지금 볼 것 없음(고친 뒤 PR 본문의 폰으로 볼 차례 8줄).

## 막는 것 (자세한 것은 PR 리뷰에)
1. 업체가 환불에 대해 적은 답을 상담봇이 놓치는 표현이 있습니다. 그러면 업체 글 대신 우리 글로 답합니다. 봇에 물어 재현했습니다.
2. "취소는 어떻게 하나요"의 답이 매장이 직접 돌려줄 주문(큰 금액 · 포인트 사용)도 앱으로 돌려준다고 말합니다. 화면의 글은 옳게 가릅니다.

## 막지 않는 것
- 결제한 지 7일이 지난 주문도 직원에게 가는데 봇의 설명에 빠져 있음 (막는 것 2와 같이 고치기를 권함)
- 비회원에게 "내 주문"에서 결과를 보라고 함 (비회원 메뉴에는 "주문 찾기"만 있음)
- 비회원의 취소 앞 화면 사진이 인도네시아어뿐
- 봇이 스위치를 못 읽으면 꺼진 것으로 침: 안전한 쪽이라 기록만

## 리뷰 주소
https://github.com/CuriocityDevAi/storeport/pull/1088#pullrequestreview-6582841956 (`storeport/pull/1088` 확인 · 같은 계정이라 COMMENT, 첫 줄 `판정: CHANGES`)

## 돌린 것 (head 94061f03 · hub-m2 작업 폴더)
| 명령 | 결과 |
| --- | --- |
| `node --test scripts/one-road.test.mjs` | exit 0 · 38/38 |
| `node scripts/feature-map-check.mjs --json --diff $(git diff --name-only origin/main HEAD)` | exit 0 · unmatched `[]` |
| `bash scripts/naming-check.sh` | exit 0 |
| `node --test` Wing `cancel` · `my` · `i18n` | exit 0 · 100/100 |
| `npx vitest run tests/site-help.test.ts` (상담봇) | exit 0 · 58/58 |
| `bash scripts/it.sh m3-1219-x-pickup-cancel` (commerce-core · 파일 전체) | 84/84 통과 · 825초 |
| `npx tsc --noEmit -p .` Wing · 상담봇 · commerce-core | 셋 다 exit 0 |
| `npx next lint --dir src/wing/cancel --dir src/wing/my` | 오류 0 |

- 시험 합계 280/280 (38 + 100 + 58 + 84). 만든 허브가 "미검증"으로 남긴 서버 시험 파일 전체가 통과했습니다.
- 꺼짐 앞뒤: 만든 허브의 사진을 다시 견줌. 네 언어 12쌍은 바이트까지 같고, 나머지 3쌍은 주문 번호와 시각을 가린 글이 같음.
- **미검증**: 걷기 `auto-refund` · `member-cancel` 은 다시 돌리지 않았습니다. 만든 허브의 사진(켜짐 5장을 직접 봄)과 시험 코드로 봤습니다.
- 진짜 AI · 결제 · 메시지 0. 코드 수정 · push 0.
- 걸린 시간: 리뷰 15분 · 리포트까지 약 19분.

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0)
