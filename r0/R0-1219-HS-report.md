R0-1219-HS · storeport #839 APPROVE · blocker 0 nit 1 · 본 head 19823dde020e935a1c8ef0e99c645ec4bf6aa521

## 쉬운 말 결론
1. 정말 됩니다. 돈을 냈는데 주문이 안 만들어진 손님, QR 을 띄워 둔 손님, 지워진 QR 로 낸 손님에게 "안 낸 링크" 알림이 가지 않습니다.
2. 전과 똑같고 안전합니다. 기존 시험이 모두 초록이고, 알림은 아직 봇에 이어지지 않아 손님에게 나가는 글은 0 입니다.
3. 머지해도 됩니다(볼 때 이미 묶음 G 에 머지돼 있었습니다). 다만 **알림을 봇에 잇기 전에 할 일이 하나** 있습니다(아래).

## 봇에 잇기 전에 할 일 (M0 · M1)
- 결제 소식이 우리 서버에 끝내 안 오면, 낸 손님도 3시간 뒤 알림을 받을 수 있습니다. M1 이 적은 "2분" 구멍이 적힌 것보다 넓습니다.
- 고치는 길은 PR 리뷰에 적었습니다(보내기 전에 결제 회사에 한 번 묻기).
- 지금 blocker 가 아닌 이유: 알림을 부르는 곳이 아직 없고, 이 PR 이 만든 구멍도 아닙니다.

## 판정
| 물은 것 | 답 |
|---|---|
| 채택한 안 B(`paying` 에 넣기) | 맞음. A 는 주문이 없는 손님에게 "이미 접수됐다" 고 말하게 됨 |
| 남은 구멍 1: QR 이 끝나고 2분 | 이 PR 은 그대로 두어도 됨 · 봇에 잇기 전에는 막아야 함 |
| 남은 구멍 2: 아주 짧은 사이 | 그대로 두어도 됨 |
| #837 마지막 커밋 `9deaf322` | APPROVE. 시험이 느슨해지지 않음. nit 1: 끝 쉼표가 지워져 prettier 모양과 다름 |

## 올린 곳 (주소 확인함)
- 리뷰: https://github.com/CuriocityDevAi/storeport/pull/839#pullrequestreview-6511512959 (COMMENT 리뷰 · 첫 줄에 판정)
- 코멘트: https://github.com/CuriocityDevAi/storeport/pull/837#issuecomment-8081098432

## 돌린 것 (시험은 한 번에 하나 · 진짜 AI · WhatsApp · 결제 0 · 상시 서버 안 건드림)
| 명령 | 종료 | 합계 |
|---|---|---|
| `npx vitest run` remind · paid · order-talk · order-views (포크 1) | 0 | 212/212 |
| `bash scripts/it.sh m0-1219-fg` (진짜 서버 · Postgres) | 0 | 12/12 |
| `bash scripts/it.sh r0-1219-ha` | 0 | 7/7 |
| `npx tsc --noEmit` careagent-brain · commerce-core | 0 · 0 | |
| 봇의 `paying` 확인을 빼고 remind 시험 | 1(기대대로) | 3개 실패 · 57개 통과 |
| #837 커밋에서 `m1-1219-o-wing-order` 의 바뀐 시험만 (`it.sh` 사본에 `-t`) | 0 | 1 통과 · 44 건너뜀 |

- 로그: `/private/tmp/claude-501/s/785671260321/scratchpad/` 의 `vitest.log` · `mut.log` · `fg.log` · `ha.log` · `tsc-core.log` · `o.log` (임시 폴더라 지워질 수 있음)
- 새 워크트리는 다 쓰고 지웠습니다. 코드 수정 · push 0.
- **미검증**: 진짜 서버와 알림 보내기를 한 번에 이어 걷기 · 결제 소식이 끝내 안 오는 경우를 3시간 알림까지 걷기(코드와 기존 시험으로 판단) · lint · #837 의 나머지 44개(CI 가 도는 중이었음).

## Kyu 확인 항목
- 상담봇: 지금 볼 것은 없습니다. 알림이 봇에 이어진 뒤, 낸 손님에게 알림이 안 가는지 봅니다.

## 이연 순증감
+1 (새로 미룬 것 1: 알림을 잇기 전에 결제 회사에 묻기 − 끝낸 것 0)
