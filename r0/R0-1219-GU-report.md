R0-1219-GU · storeport #802 APPROVE · blocker 0 nit 3 · 본 head cf4d04e0dd1eb595e612dc904649c95262b0ee71

## 쉬운 말 결론
1. 정말 된다: 적어 둔 폰이 아니면 답도 AI 도 0 이다. 목록이 비거나 한 줄이라도 틀리면 아무에게도 답하지 않는다.
2. Wing 상담창 · 시험해 보기 · 가짜 직원 폰은 전과 같다. 최신 main 과 합쳐 관련 시험 500개가 모두 통과했다.
3. 머지해도 된다. 다만 진짜 번호를 켜기 전에 아래 nit 1 을 넣기를 권한다: 창구 종류를 잘못 적으면 문이 사라져 모르는 사람에게 답한다.

## Kyu 확인 항목
- 상담봇: 켜는 날 Kyu 폰의 첫 글에 답이 오는지, 목록에 없는 폰에는 조용한지 본다.

## 리뷰
- https://github.com/CuriocityDevAi/storeport/pull/802#pullrequestreview-6508869565
- 올리기 전에 리포와 번호를 두 번 확인했고, 올린 뒤 주소가 `storeport/pull/802` 이고 head 가 그대로인 것을 봤다. 같은 계정이라 COMMENT 리뷰이고 첫 줄이 `판정: APPROVE` 다.

## nit
1. WhatsApp 창구를 설정에 `web` 으로 적으면 문이 만들어지지 않는다. 해 보니 목록 밖 사람에게 답이 나갔다(상담함 부름 1 · AI 1). 설정 실수가 있어야 하고, 지금 이 연결을 켜는 서버 코드가 없어 blocker 로 보지 않았다. 고칠 줄은 리뷰에 적었다(그 줄은 돌려 보지 않았다).
2. 같은 Chatwoot 에 웹 창구와 WhatsApp 창구를 같이 두면, 껐다 켠 뒤 웹 손님의 늦은 답도 손님이 다시 쓸 때까지 막힌다. Wing 상담창과는 무관하다.
3. 다시 알림을 따로 흘리는 시험이 없다. 아침 요약과 같은 문을 지나는 것은 코드로 봤다.

## [REQ] 별 결과
| 항목 | 결과 |
| --- | --- |
| 목록 밖 · 빈 목록 · 틀린 줄 · 사용자 ID 만 | 막힘(PR 의 시험을 다시 돌림) |
| 껐다 켠 직후 | 보내도 되는 대화가 비어 막힌 채 시작한다. 들인 적 없는 대화로는 안 나가는 시험 통과 |
| 직원 답 · 첫 알림 · 아침 요약 | 모두 문을 지난다(시험 + 코드) |
| 다시 알림 | 코드로만 확인 |
| 자료의 꼴이 다름 | 번호 칸을 비우거나 바꾸거나 다른 자리에 둔 것 모두 막힘 |
| Wing 상담창 · 시험해 보기 · 가짜 직원 폰 | 기존 시험 통과 |

## 실측
- 자리: 내 허브 워크트리 `storeport-wts/R0-1219-FK`. 끝나고 원래 가지로 되돌렸다(남은 변경 0). push 0.
- `npx vitest run tests/zz-r0-attack.test.ts` (임시 시험, PR head) → 종료 0 · 22 통과. nit 1 의 경우는 합격 여부를 매기지 않고 값만 찍었다. 파일은 지웠다.
- main `9de7daa1` 과 로컬에서 합침 → 충돌 없음
- `npx vitest run whatsapp-door chatwoot manager web-chat staff trial handoff message rule digest remind` (합친 것) → 종료 0 · 13파일 500 통과
- `npx tsc --noEmit` (합친 것) → 종료 0
- 두 시험 모두 `VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1` 로 돌렸다.
- PR 의 CI: 볼 때 실패 0(heavy-cloud 두 개는 SKIPPED)
- 진짜 AI · 진짜 WhatsApp · 진짜 결제 호출 0

## 미검증
- 진짜 WhatsApp 웹훅의 꼴. 녹화가 없다. 다른 꼴이면 허락한 폰도 막힌다.
- 문을 하나씩 없애 시험이 빨개지는지는 다시 해 보지 않았다.
- careagent-brain 전체 시험은 돌리지 않았다(관련 시험만).

## 이연 순증감: +1 (새로 1: nit 1 을 켜기 전에 넣기 − 끝낸 것 0)
