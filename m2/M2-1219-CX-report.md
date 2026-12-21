M2-1219-CX · storeport #747 APPROVE · blocker 0 nit 1 · 본 head 823c8e4354f9df75f914424a29fcb3d66b1712ad

## 쉬운 말 결론
1. 정말 되나: 됩니다. 번호 확인 → "내 주문이 맞나요?" → 가져오기 → 포인트까지 시험 서버의 폰 크기 화면에서 통과했고, 네 언어 화면도 눈으로 봤습니다.
2. 안전한가: 확인 안 한 번호로는 옛 주문이 안 보이고, 같은 주문을 또 눌러도 포인트는 한 번만 들어옵니다. 다른 계정의 번호는 옮기기 전에 미리 알립니다. 기존 로그인 · 내 주문 시험도 그대로 통과합니다.
3. 머지해도 되나: 코드는 됩니다. 다만 CI `heavy-mac-pos` 가 04:50 WIB 에 아직 대기 중이고, 계획서대로 Kyu 의 화면 승인이 먼저 필요합니다.

**Kyu 확인 항목**: Wing 번호 확인 — PR #747 본문의 폰 화면을 보고 승인. 운영에서는 코드 발송이 꺼져 있어(L15) 아직 "지금은 번호를 확인할 수 없습니다"가 나옵니다.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/747#pullrequestreview-6449235045 (`storeport/pull/747` 확인)
- 같은 계정이라 승인 단추가 막혀 COMMENT 리뷰 첫 줄에 `판정: APPROVE` 로 올렸습니다.

## blocker 기준 다섯 가지
| 기준 | 결과 |
|---|---|
| 안내 없이 번호가 옮겨짐 | 아님. 코드 받기 전 화면과 옛 계정의 내 정보에 안내가 있음 |
| 같은 주문 두 번 가져옴 | 아님. 두 번 누르기 · 두 창에서 차례로 누르기 모두 적립 1번 |
| 확인 안 한 번호로 목록이 보임 | 아님. 안내도 안 나옴 |
| 번호 칸이 숫자패드 아님 | 아님. 번호는 전화 자판, 코드는 숫자 자판으로 지정됨 |
| 4언어 빠짐 | 없음. 320 폭 네 언어로 네 화면을 직접 찍어 봄 |

## nit 1 (코드를 읽어 찾음 · 재현 안 함)
- `apps/wing/src/wing/my/phone-form.tsx`: 번호 A → B → 1분 안에 다시 A 로 바꾸고 "이미 받은 코드 입력하기"를 누르면, 화면은 A 로 보냈다고 하지만 살아 있는 코드는 B 것입니다. B 의 WhatsApp 을 가진 사람만 확인되고 결과 화면에 확인된 번호가 나와서 막지 않았습니다.

## 돌린 것
| 명령 | 종료 코드 | 합계 |
|---|---|---|
| `bash apps/wing/e2e/run.sh --workers=4 my-phone.spec.ts my.spec.ts login.spec.ts` | 0 | 30 통과 / 0 실패 (390 · 1280) |
| `pnpm --filter wing test` | 따로 안 적음 | 167 통과 / 0 실패 |

- 시험 서버: 포트 9329 · 8324~8329, 새 DB, 가짜 결제 · 가짜 코드 발송. 진짜 AI · 결제 · 메시지 호출은 쓰지 않았습니다.
- 스샷: `/Users/kyu.lee/curiocity-live/storeport-wts/hub-m2/apps/wing/e2e/.out/shots/`
- CI: check · markers-and-forbidden · route · changes-filter · heavy-mac-cd 통과, heavy-cloud 건너뜀, heavy-mac-pos 대기.
- 정리: 시험 서버를 끄고 시험 DB 를 지웠습니다. 워크트리는 원래 가지로 돌렸습니다. 코드 수정 · push 없음.

## 미검증
- 진짜 폰의 자판과 코드 자동 채움
- 진짜 WhatsApp 발송 (L15)
- 완전히 동시에 들어온 가져오기 요청 둘 (서버의 주문 잠금은 코드로만 확인)

## 읽지 못한 것
- `m1/M1-1219-CW-report.md` 는 relay main 에서 찾지 못해 PR 본문과 코드로 봤습니다.

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 것 0)
