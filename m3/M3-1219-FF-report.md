M3-1219-FF · storeport #1099(base G-next) · 나눠 내다 환불 → 남은 돈 16.000 ✅ · credit line 을 가르는 기준 = 손님이 credit 으로 낸 것(`store-credit` · `gift-card`)만 뺀다 · m1-1213-e 34/34(안 고침) ✅ · 꼴 41 ✅ · 영수증 둘 ✅ · 돌린 통합 42파일 41/42(남은 1 = #1096 이 고친 시험) · 못 돌린 것 25 · 지킴이 ✅

🔴 **#1096 과 함께 쌓아야 묶음 AH 가 초록이다.** 이 가지만으로는 `m0-1212-i` 가 29/30 이다. 떨어지는 하나는 #1096 이 고친 낡은 기대값이고, #1096 의 시험 파일을 넣어 돌리면 30/30 이다.

## 쉬운 말 결론
1. 나눠 내는 도중에 일부를 환불해도 남은 돈이 맞게 나오고 잔금 결제가 된다. 할인 주문은 여전히 할인된 금액만 받는다.
2. 지난번에 적어 둔 고침 후보는 그대로 쓰지 않았다. Medusa Admin 에서 환불 사유를 골라 환불하면 같은 흠이 남기 때문이다. 시험으로 다시 만들어 보니 잔금 결제가 거절됐다.
3. 시험 서버에서만 확인했다. 태블릿에서 눌러 보지는 않았다.

Kyu 확인 항목: 지금 할 것 없음.

## credit line 을 가르는 기준
Medusa 2.17.2 와 loyalty-plugin 의 코드를 읽어 확인했다.

| 누가 적나 | 적히는 이름 | 낼 돈에서 |
| --- | --- | --- |
| 환불 · 주문 취소 | `payment_collection` | 빼지 않는다 |
| 사유를 고른 환불 | 사유의 이름 (기본으로 든 사유 있음) | 빼지 않는다 |
| Medusa Admin 의 차액 정리 | `refund` | 빼지 않는다 |
| 적립금으로 냄 | `store-credit` | 뺀다 |
| 상품권으로 냄 | `gift-card` | 뺀다 |
| 직원이 API 로 직접 준 credit | 아무 글자 | 위 두 이름일 때만 뺀다 |

- 까닭: 환불 쪽은 이름이 정해져 있지 않아 다 적을 수 없다. 손님이 낸 쪽은 이름이 둘뿐이다.
- 우리 포인트는 적립금 계좌의 거래이고 주문의 credit line 이 아니다.
- 남는 점: 직원이 API 로 다른 이름의 credit 을 주면 낼 돈에서 빠지지 않는다. 그런 credit 을 만드는 화면도 우리 코드도 없다.

## 같은 셈을 쓰는 곳
- 낼 돈: `tenders` · `quote` · `checkout-snapshot`(손님 화면) 모두 `posAmountDue` 를 쓴다.
- 영수증: `receipt-snapshot.ts` 도 같은 함수다. `hooks/payment/xendit/route.ts` 는 칸을 하나씩 옮겨 적어서 `credit_lines` 를 더했다. 이 줄을 빼면 새 시험에서 영수증이 462.000 대신 382.000 이 된다.

## 돌린 것
| 무엇 | 결과 |
| --- | --- |
| `m1-1213-e` (고치지 않음) | 34/34 |
| `m3-1219-eu-promo-tender` (#1069 의 꼴 · 기대값 그대로) | 1/1 |
| 새 시험 `m3-1219-ff-split-refund-due` (12꼴) | 1/1 · 옛 코드와 지난 후보에서는 떨어짐 |
| `m0-1212-i` | 이 가지 29/30 · #1096 의 파일로 30/30 |
| `tenders` | 99/99 |
| FE 가 못 돌린 `/tenders` 24파일 | 24/24 |
| 환불 · 반품 · Void 12파일 | 12/12 |
| 조회 문서의 질의 `m3-1219-eu-overcharge-query` | 1/1 |
| 유닛 `pos-amount-due` | 7/7 |
| `npx tsc --noEmit` | 종료 코드 0 · 오류 0 |
| `npx medusa lint` | 종료 코드 0 · 오류 0 · 경고 29 |
| `one-road` | 38/38 |
| `careagent-filter` + `tested-tree` | 44/44 |
| `feature-map-check` | unmatched `[]` |
| push | 종료 코드 0 · 원격 = 내 HEAD `a4e98887` |

- 새 시험의 12꼴 = 할인 코드 있음/없음 × 포인트 있음/없음 × (사유 없는 환불 · 사유 있는 환불 · QRIS 로 낸 잔금). 꼴마다 합계 = 손님 화면 = 잔금 = 영수증.
- FE 가 못 돌린 24파일: checkout-snapshot · m0-1130-c · m0-1212-e · m0-1212-f · m0-1213-af · cd-occupancy-server · cd-pos-sync-v4-next-customer · cd-pos-sync-v4 · cd-signal-pool-and-poll · m0-1130-h · m0-1203-w · m2-1201-g · m2-1201-h · m2-1213-x · m2-1219-d · m3-1217-d · open-order-reservations · order-number-receipt · orders-list · phone-entry-and-earn-pool · pos-cd-sync(31 통과 · 전부터 있던 skip 8) · pos-qris-simulate · qris-receipt-parity · r0-1219-bp
- 환불 12파일: void-refund-restock · refund-qris-tender · partial-refund-anytime · net-refund-preview-small · m2-1212-l · refund-retry-qris · m0-1203-f · refund-decision-bc · fulfilled-order-after-sales · refund-receipt-kind · pos-tax-lines · refund-recover
- 통합 시험은 한 번에 하나씩 돌렸다. 로그: `/private/tmp/claude-501/s/144962647274/scratchpad/logs/` (임시 폴더)

## 못 돌린 것 (미검증)
- FE 가 고치기 전 코드로 돌린 41파일 가운데 25파일은 이 고침으로 다시 돌리지 않았다.
- 태블릿에서 눌러 보기.

## 조회 문서
`pos-promo-overcharge-check.md` 의 질의는 바꾸지 않는다. 할인 기록과 받은 돈 · 환불만 읽고 credit line 은 읽지 않는다.

## 내기 전에
- 옛 시험을 고쳐서 초록으로 만듦 → 아니다. 옛 시험의 기대값은 하나도 바꾸지 않았다. 유닛 파일에는 시험 하나를 더하기만 했다.
- 할인 주문이 다시 할인 전 금액을 받음 → 아니다. 꼴 시험이 기대값 그대로 통과했고, 새 시험의 할인 꼴도 환불 앞뒤 모두 415.800 이다.
- 가게의 실제 자료를 읽음 → 아니다. 시험 DB 만 썼다.

## 선택지
- A 지난 후보(`payment_collection` 만 거름) / B `store-credit` · `gift-card` 만 뺌 / C 환불 사유를 함께 읽어 견줌
- 채택: B
- 이유: A 는 사유를 고른 환불에서 흠이 남는다. C 는 읽는 것이 늘고 사유 이름을 바꾸면 어긋난다.

## 다음 일감으로
없음.

진짜 결제 · 메시지 · AI 호출 0. 머지하지 않음.

이연 순증감: −1 (새로 미룸 0 · 끝냄 1 = FE 가 미룬 환불 뒤 잔금 셈)
