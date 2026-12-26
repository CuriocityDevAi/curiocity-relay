M1-1219-FR · storeport #835 APPROVE · blocker 0 nit 4 · 본 head 9d37f554dc097bfe857c712d48f7e8485d3de35f
M1-1219-FR · storeport #833 CHANGES · blocker 1 nit 2 · 본 head ca36fb34319912c1105061a3cefa6e8c3563928e

## 쉬운 말 결론
1. **정말 되나**: 결제 뒤 글 둘과 단추(#835)는 됩니다. 그 글의 주문만 보이고, 준비상태는 "접수됨 · 찾아가심 · 취소됨"만 말합니다.
2. **안전한가**: #835 에서는 남의 주문이 보이거나 같은 글이 두 번 가는 길을 찾지 못했습니다. #833(안 낸 링크 알림)은 드물게 이미 낸 손님에게 알림이 갈 수 있습니다.
3. **머지해도 되나**: #835 는 됩니다. #833 은 몇 줄 고친 뒤에 머지합니다. 아직 아무 데서도 부르지 않아 지금 손님에게 나가는 알림은 없습니다.

## 리뷰 주소 (같은 계정이라 APPROVE · CHANGES 단추가 막혀 COMMENT 로 올림 · 본문 첫 줄이 판정)
- #835: https://github.com/CuriocityDevAi/storeport/pull/835#pullrequestreview-6511264271 (`storeport/pull/835` 맞음)
- #833: https://github.com/CuriocityDevAi/storeport/pull/833#pullrequestreview-6511264403 (`storeport/pull/833` 맞음)

## #833 에서 고칠 것
- **blocker**: 알림 앞의 "냈나" 확인이 낸 손님을 모두 잡지 못합니다. 고칠 줄과 근거는 PR 리뷰에 있습니다.
- **QR 을 띄워 둔 손님(알려진 구멍)**: 막아야 한다고 판정했습니다. 위와 같은 고침 하나로 함께 막힙니다.
- nit: [그만할게요] 를 눌러도 답이 없음 · 시계에서 앞일이 실패했을 때도 알림이 도는지 정해 두기. 둘 다 봇에 잇는 PR 에서 하면 됩니다.
- 괜찮은 것: 두 번 가는 길 없음 · 취소하거나 고친 주문에는 안 감 · 자카르타 09:00~20:59 만 · 광고로 읽힐 말 없음.

## 둘을 함께 켤 때
- 두 가지는 충돌 없이 합쳐집니다. 정상 결제에서는 완료 글과 알림이 같은 주문에 겹쳐 가지 않습니다. 예외는 위 blocker 하나입니다.

## Kyu 확인 항목
- 상담봇: 주문에 적힌 번호의 주인에게도 그 주문의 상품과 합계가 보입니다(선물 받는 분 등). 전부터 있던 규칙이지만 #835 부터 손님에게 보입니다. 켜기 전에 그대로 둘지 정해 주세요.

## 증거 (진짜 AI · WhatsApp · 결제 호출 0)
#835 와 #833 을 새 워크트리에서 로컬로만 합쳐 돌렸습니다. 커밋도 push 도 하지 않았습니다.

| 명령 | 종료 코드 | 결과 |
|---|---|---|
| `npx tsc --noEmit` (careagent-brain) | 0 | 오류 0 |
| `npx vitest run` paid · order-views · order-talk · remind | 0 | 194/194 |
| `npx vitest run` brain · gates · connector · customer-phone · postgres-store · quality + 깨뜨려 보기 | 0 | 263/263 (원래 시험 256 + 제가 만든 7) |
| `vite-node money.ts` (임시 Postgres 에서 결제 확인 함수 비교) | 0 | blocker 확인 |
| `gh pr review 835 --approve` · `833 --request-changes` | 1 · 1 | 같은 계정이라 막힘 |
| `gh pr review 835 --comment` · `833 --comment` | 0 · 0 | 올라감 |

- 로그: `/private/tmp/claude-501/s/218104234327/scratchpad/t1.log` · `/private/tmp/claude-501/s/218104234327/scratchpad/t2.log` · `/private/tmp/claude-501/s/218104234327/scratchpad/money.log`
- 시험은 한 번에 하나만 돌렸습니다. 상시 설계심은 건드리지 않았고, 제가 켠 임시 DB 는 껐습니다.

## 미검증
- commerce-core 의 통합 시험과 타입 검사 · lint · 끝까지 걷기는 다시 돌리지 않았습니다. 작성자 리포트의 값만 봤습니다.
- 두 가지에는 CI 가 돌지 않았습니다. 바탕이 `main` 이 아니라서입니다.
- #833 의 blocker 를 진짜 서버에서 처음부터 끝까지 걸어 보지는 않았습니다. 함수 값과 코드로 판정했습니다.
- 진짜 WhatsApp 이 누른 단추의 글자를 그대로 돌려주는지는 모릅니다.

## 남긴 것
- 검토용 워크트리 `~/projects/storeport-wts/M1-1219-FR` 가 남아 있습니다. 지워도 됩니다.

이연 순증감: +1 (새로 미룬 것 1 = 위 Kyu 확인 항목 · 끝낸 미룬 것 0)
