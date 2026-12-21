M2-1219-BX · storeport #706 · head 9bf9801f09c47f1a456e30a4757bfebf724f1a6c · 다섯 상태 맞음 · 마스킹 초록 · CI 미완(heavy-mac-pos · heavy-mac-cd 가 실행 차례를 기다리는 중 · 나머지 초록)

## 쉬운 말 결론
1. **고쳤다.** POS 검색 목록에서도 돈을 낸 주문이 Paid 로 나온다. 기본 목록과 같은 값이다.
2. **환불도 맞다.** 전액 환불, 일부 환불, 미결제가 두 목록에서 똑같이 나온다. 손님 전화는 전처럼 가려진다.
3. **아직 머지하면 안 된다.** CI 의 무거운 시험 두 개가 09:51 까지 시작하지 못했다. 초록이 된 뒤 머지한다.

PR: https://github.com/CuriocityDevAi/storeport/pull/706

## 원인
- `payment_status` 는 DB 칸이 아니다. Medusa 2.17.2 는 `getOrdersListWorkflow` 안에서 결제 묶음을 보고 계산해 붙인다.
- 기본 목록(`GET /admin/orders`)은 그 길을 지난다. 검색 목록(`GET /admin/pos/orders-list`)은 `query.graph` 로 주문을 바로 읽어 계산이 빠졌고, 값이 늘 `null` 이었다.
- POS 는 `null` 을 `not_paid` 로 바꿔 그린다. 그래서 "Not paid" 가 보였다.

## 고친 것
화면에 낼 주문만 결제 묶음을 읽어 기본 목록과 같은 Medusa 함수(`getLastPaymentStatus`)로 계산한다. POS 화면 코드는 안 건드렸다.

| 주문 | 기본 목록 | 검색 · 전 | 검색 · 후 |
| --- | --- | --- | --- |
| 현금 결제 | captured | null | captured |
| QRIS 결제 | captured | null | captured |
| Wing 결제 | captured | null | captured |
| 전액 환불 | refunded | null | refunded |
| 현금+QRIS 중 일부 환불 | partially_refunded | null | partially_refunded |
| 미결제 | not_paid | null | not_paid |

## 선택지
- A: 기본 목록의 workflow 를 그대로 부른다. B: 같은 계산 함수만 부른다.
- 채택: B.
- 이유: A 는 지워진 결제 묶음을 가리키는 링크가 하나만 섞여도 목록 전체가 500 이 된다. 값은 같다.

## 스스로 깨뜨려 본 것
- **검색어 번호 · 빈칸**: 번호 전체, 번호 앞부분, 빈칸, 공백, 전화로 찾았다. 기본 목록과 다른 줄 0.
- **검색어 이름**: "Tamu" 로 찾으면 0줄이다. 이 검색은 원래 손님 이름을 보지 않는다. 상태가 틀리게 나올 줄은 없지만, 이름으로 주문을 찾을 수는 없다.
- **결제가 둘인 주문의 부분 환불**: 현금 40,000 + QRIS 20,000 주문에서 한 개를 반품했다. 두 목록 모두 `partially_refunded`.

## 확인한 것
| 명령 | 결과 |
| --- | --- |
| `bash scripts/it.sh m2-1219-bx` (새 통합 시험 · 진짜 서버와 DB · 가짜 Xendit) | 종료 0 · 1 통과 |
| 같은 시험을 옛 코드로 | 종료 1 · 여섯 주문 모두 `null` |
| 단위 시험 `route.unit.spec.ts` | 27 통과 · 옛 코드로는 12 실패 |
| `bash scripts/it.sh pos/orders-list` (마스킹 포함 · 시험 안 고침) | 종료 0 · 11 통과 |
| 따로 띄운 서버(포트 8586)에서 `node live.mjs` | 종료 0 · 두 목록이 다른 줄 0 |
| `pnpm run check:pr` | 종료 0 · 5 통과 · commerce-core 단위 1212 통과 · 1 건너뜀 |
| `git push` (훅 켠 채) | 종료 0 |

- 로그(임시 폴더라 지워질 수 있음): `/private/tmp/claude-501/s/786942719689/scratchpad/it-bx.log` · `/private/tmp/claude-501/s/786942719689/scratchpad/it-red.log` · `/private/tmp/claude-501/s/786942719689/scratchpad/it-ol.log` · `/private/tmp/claude-501/s/786942719689/scratchpad/live.log` · `/private/tmp/claude-501/s/786942719689/scratchpad/pr2.log`
- 통합 시험의 Wing 주문은 Medusa 기본 결제로 만든 Wing 꼴이다. 가게용 API 와 가짜 QRIS 로 만든 Wing 주문은 따로 띄운 서버에서 봤다.
- 띄운 서버에서 Wing 주문을 POS 환불 API 로 환불하니 `PAYMENT_ID_NOT_FOUND` 로 거절됐다. 가짜 결제사에 그 결제 기록이 없어서로 보이며, 더 파지 않았다. 환불과 부분 환불은 Medusa 환불 API 로 만들었다.
- 진짜 AI · WhatsApp · 결제 호출 0. 띄운 서버와 내가 만든 임시 빌드는 치웠다.

## 미검증
- CI 의 `heavy-mac-pos` · `heavy-mac-cd`. main 과 다른 PR 의 CI 도 함께 줄을 서 있다.
- POS 화면과 실제 태블릿. 서버가 주는 값까지만 봤다.

## 다음 일감으로
1. 같은 검색 목록의 `fulfillment_status` 도 같은 까닭으로 늘 `null` 이다. POS 는 이것을 "not_fulfilled" 로 바꾼다.
2. 손님 이름으로는 검색되지 않는다. 필요한 기능인지 정해야 한다.

## 이연 순증감
**+1** (새로 미룬 것 2: 위 두 가지 · 끝낸 것 1: BW 의 검색 목록 "Not paid")
