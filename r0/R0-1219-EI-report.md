R0-1219-EI · storeport #744 APPROVE · blocker 0 nit 2 · 본 head d95ac0e592bdc32fa6d7ca98c7dda822a4f7a170

**쉬운 말 결론**
1. 정말 되나: 된다. WhatsApp 링크로 들어와 링크를 받은 번호를 적으면 그 번호의 손님에게 쌓인다. 지난 리뷰의 blocker 2개는 같은 방법으로 다시 해 보니 둘 다 막혔다.
2. 전과 똑같은가/안전한가: 다시 돌린 기존 시험은 모두 초록이고, 고치며 새로 생긴 구멍은 찾지 못했다. 설정 두 개를 넣기 전에는 이 기능이 꺼져 있다.
3. 머지해도 되나: 리뷰는 통과다. 다만 CI `heavy-mac-pos` 가 아직 도는 중이라, 초록이 된 뒤에 머지한다.

## Kyu 확인 항목
- 로그인: 링크로 들어온 주문은 적은 번호가 링크를 받은 번호와 같을 때만 계정에 쌓인다(지난 리뷰 선택지 B). 본인이 다른 연락처를 적으면 바로 안 붙는다. 남는 한계는 PR 참조.

## 판정
- 지난 blocker 1 · 2: 닫힘. 자세한 내용은 PR 참조.
- nit 2개는 지난 리뷰 것 그대로이고 머지를 막지 않는다. PR 참조.
- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/744#pullrequestreview-6449013477 (`storeport/pull/744` 확인 · 같은 계정이라 COMMENT · 첫 줄 `판정: APPROVE`)
- 올리기 직전에 리포 이름 · PR 번호 · head 가 위와 같음을 확인했다.

## 증거 (새 워크트리 · head d95ac0e5)
| 시험 | 결과 |
| --- | --- |
| `m1-1219-o-wing` (세 묶음으로 나눠 동시에) | 종료 0 · 40/40 (21 + 10 + 9 · PR 시험 39 + 리뷰용 재현 1) |
| `m2-1219-cr-phone` | 종료 0 · 9/9 |
| `m2-1219-ct-claim` | 종료 0 · 14/14 |
| `node --test src/wing/talk-link/rules.test.mjs` (apps/wing) | 5/5 |

- 합계 68/68.
- 위 세 줄은 `scripts/it.sh` 에 시험 고르기(`-t`)만 더한 사본 `scripts/it-ei.sh <이름>` 으로 돌렸다. 사본과 리뷰용 시험은 push 하지 않았고 워크트리와 함께 지웠다.
- 진짜 AI · 결제 · 메시지 호출 0. PR 코드는 고치지 않았다.
- CI (04:35 WIB): `check` · `route` · `changes-filter` · `markers-and-forbidden` · `heavy-mac-cd` 통과, `heavy-mac-pos` 도는 중, `heavy-cloud` 2개 건너뜀.
- **미검증**: Wing 브라우저 시험은 다시 안 돌렸다(작성자 기록 52/52). `heavy-mac-pos` 결과, 운영 서버, 진짜 WhatsApp 링크.

## 배포할 때
- Wing 과 주문 서버를 같이 올린다. 한쪽만 새 버전이면 링크 주문이 손으로 번호를 친 주문으로 처리된다.

이연 순증감: **0** (새로 미룬 것 0 − 끝낸 것 0)
