M0-1219-FH · storeport #835 · head 9d37f554 · 글 둘 · 단추 셋 · 네 언어

1. 결제가 끝나면 손님은 대화에서 "감사합니다. … 주문이 완료되었습니다."를 받고, 바로 다음 글의 단추로 며칠 뒤에도 그 주문의 내용과 준비상태를 봅니다.
2. 직원은 손님이 [직원에게 물어보기]를 눌렀을 때만 주문 번호 · 상품 · 픽업이 적힌 알림을 받습니다. 봇은 접수됨 · 찾아가심 · 취소됨만 말합니다.
3. 새 DB 와 가짜 결제로 끝까지 걸어서 통과했습니다(8/8). `chat_order` 는 꺼진 채이고, 머지하지 않았습니다.

PR: https://github.com/CuriocityDevAi/storeport/pull/835 (바탕 `OKE-1226-F-bundle` · 충돌 없음 · 네 언어 글 전부와 390 화면은 PR 본문에 있음)

## 못 고쳤거나 확인하지 못한 것
- **이 PR 에서는 CI 가 돌지 않습니다.** CI 는 `main` 으로 가는 PR 에서만 돕니다. 두뇌 전체 시험은 묶음 F 가 `main` 으로 갈 때 처음 돕니다. 여기서는 관련 시험 파일 8개만 돌렸습니다.
- **미검증**: 진짜 Chatwoot · WhatsApp 이 누른 단추의 글자를 그대로 돌려주는지. 녹화가 없습니다.
- **진짜 WhatsApp 손님은 번호 확인(C16)을 켠 뒤에야 주문을 볼 수 있습니다.** 그 전에 누르면 "지금은 주문을 볼 수 없어요"와 직원 단추가 나옵니다.
- POS 배달 주문도 끝나면 "찾아가심"으로 나옵니다. 주문 문이 배달인지 알려 주지 않습니다.

## Kyu 가 볼 것
- 단추 끝에 주문 번호의 뒤쪽이 붙습니다(`주문 상세내역 보기 26C1042`). 그 글의 주문을 열기 위해서입니다.
- WhatsApp 단추가 20자까지라 영어와 인니어 단추는 짧게 줄였습니다(`View order` · `Cek detail`).

## 내기 전에 스스로 깨뜨려 본 것
- ① 오래된 단추가 다른 주문을 보여 줌: 새 주문이 있을 때 옛 단추를 누르고, 목록에 없는 번호와 매장만 다른 같은 뒤쪽 번호도 넣었습니다. 그 주문만 보이거나, "찾지 못했어요"가 나오거나, 어느 주문인지 되물었습니다.
- ② 같은 글이 두 번 감: 여럿이 겹쳐 부르기 · 첫 글 답 없음 · 첫 글 거절 · 둘째 글 실패 · 두 글 사이에 꺼짐을 해 봤습니다. 손님에게 두 번 간 글은 없었습니다. 첫 글이 갔는지 모르면 둘째도 보내지 않습니다.
- ③ 전달받은 사람이 남의 주문을 봄: 다른 번호와 확인 안 된 번호로 같은 글을 보냈습니다. 상품도 금액도 나오지 않았습니다. 다른 번호는 진짜 서버 걷기에서도 확인했습니다.

## 고른 것
- 선택지: A 단추 글자에 번호 싣기 · B 대화 약속과 상담함 연결에 "누른 단추" 칸 더하기 · C 최근 주문으로 짐작하기.
- 채택: A.
- 이유: C 는 틀린 주문을 보일 수 있고, B 는 약속의 판 올림과 새 표가 필요합니다. A 는 껐다 켜도 맞습니다.

## 증거 (모두 종료 코드 0 · 진짜 AI · WhatsApp · 결제 호출 0)
| 명령 | 결과 |
|---|---|
| `CHAT_PORT=8659 bash apps/wing/e2e/chat-to-order.sh` | 8/8 (1.4분) |
| `bash scripts/it.sh m0-1222-a` | 6/6 |
| `bash scripts/it.sh r0-1219-ha` | 7/7 |
| 두뇌 `vitest run` (brain · gates · serve-admin · customer-phone · order-views · order-talk · paid · connector) | 414/414 |
| pre-push 의 `careagent-contracts` · `careagent-admin` | 419/419 · 161/161 |
| `tsc --noEmit` (careagent-brain · commerce-core) · lint (commerce-core 의 care-agent · wing 의 걷기 시험) · `naming-check.sh` | 오류 0 |
| `git ls-remote origin M0-1219-FH` | 9d37f554 = 내 HEAD |

- `check:pr` 는 지시대로 돌리지 않았습니다.
- 첫 push 는 한 번 막혔습니다. 제가 두뇌의 판정 줄 모양을 바꿔 `careagent-contracts` 시험이 깨진 탓이었고, 두뇌 쪽을 고쳤습니다. 다시 한 push 는 시작 약 24분 뒤에 올라갔습니다.
- 화면: storeport `apps/wing/e2e/screenshots/m0-1219-fh-1` ~ `5-*-390.png`
- 로그: `/private/tmp/claude-501/s/060507688209/scratchpad/` 의 `e2e2.log` · `it1.log` · `it2.log` · `brain.log` · `push2.log`

## 일감의 파일 목록 밖에서 고친 것
- `careagent-brain/src/web-chat/customer-phone.ts` · `.html`: 시험용 손님 폰이 결제 소식을 보이지 않았고, 지난 글의 단추를 막고 있었습니다.
- `apps/wing/e2e/chat-to-order.sh`: 이름으로 시험 하나만 돌릴 수 있게 했습니다.
- `careagent-brain/README.md` 와 관련 시험 파일(두뇌 시험, commerce-core 통합 시험 둘).

## 켤 때
- 상담봇을 먼저, commerce core 를 나중에 올립니다. 옛 상담봇은 새 칸(`cancel`)이 든 답을 읽지 못합니다.
- 직원이 대화를 맡고 있는 동안에는 지금 규칙대로 봇이 말하지 않으므로 단추에도 답하지 않습니다.

## 다음 일감으로
- 배달 주문의 끝난 상태를 "찾아가심"이 아닌 말로 하기 (주문 문에 배달 여부 더하기).

이연 순증감: **+1** (새로 미룬 것 1: 배달 주문의 말 − 끝낸 미룬 것 0)
