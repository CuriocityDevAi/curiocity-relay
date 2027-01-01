M3-1219-FE · storeport #1096(base G-next) · 세 시험 1 ✅ 2 ❌(제품이 틀려서 안 고침) · 같은 꼴로 깨진 것 0(고침 0) · 돌린 통합 41파일 40/41 · 못 돌린 것 24 · 할인 주문의 포인트는 달라지지 않는다 · 제품이 틀려 보이는 곳 1

🔴 **묶음 AH 는 아직 막혀 있다.** 푸는 길은 제품 코드 `apps/commerce-core/src/lib/pos-amount-due.ts` 를 고치는 것이고, 이 일감은 제품 코드 수정을 금한다. 오케가 고침 일감을 내면 풀린다. 고침 후보는 #1096 본문에 있다.

## 쉬운 말 결론
1. 세 시험 중 하나는 낡은 시험이라 고쳤다. 할인된 57.600 을 내고, 확인하던 뜻(받은 돈 대비 회수)은 그대로다.
2. 나머지 둘은 시험이 맞고 계산대가 틀렸다. 나눠 내는 도중에 일부를 환불하면, 계산대가 돌려준 돈을 낼 돈에서 한 번 더 뺀다. 할인과는 관계없고 #1069 가 만든 흠이다.
3. 할인 주문의 적립 포인트는 달라지지 않는다. 전부터 할인된 금액의 1% 로 쌓였다(57.600 → 576).

Kyu 확인 항목: 지금 할 것 없음.

## 제품이 틀린 곳
32.000 주문을 반씩 나눠 내다가 8.000 을 환불한 경우:

| | 전 | #1069 뒤 |
| --- | --- | --- |
| 첫 결제 | 16.000 | 16.000 |
| 일부 환불 | −8.000 | −8.000 |
| 서버가 받겠다는 남은 돈 | 16.000 | **8.000** |

- 원인: Medusa 는 환불을 주문의 credit line 으로 적는다. `posAmountDue` 는 credit line 을 모두 깎아 준 돈으로 보고 뺀다.
- 매장에서는: 주문 목록은 남은 돈을 16.000 으로 주고 서버는 8.000 만 받으므로, 잔금 결제가 거절된다. 코드로 읽은 것이고 태블릿에서 눌러 보지 않았다.
- 확인: 환불 시험 셋이 지금 코드 1/3 · credit 을 빼지 않는 옛 셈 3/3 · 고침 후보 3/3. 확인 뒤 제품 코드는 되돌렸다.
- 후보는 환불 시험 셋과 타입 검사만 돌렸다. 영수증 두 곳(`hooks/payment/xendit/route.ts` · `receipt-snapshot.ts`)은 따로 봐야 한다.

## 세 시험
| 시험 | 결과 |
| --- | --- |
| `m0-1212-i` 할인이 붙은 주문 | ✅ 64.000 → 57.600 · 적립 576 그대로 · 파일 30/30 |
| `m1-1213-e` 일부 환불 · 이동 전 | ❌ 고치지 않음 |
| `m1-1213-e` 일부 환불 · 이동 뒤 | ❌ 고치지 않음 · 파일 32/34 |

## 내기 전에
- 제품 코드를 고침 → 아니다. PR 의 변경은 시험 파일 하나뿐이다.
- 시험이 확인하던 뜻을 지움 → 아니다. 반품할 때마다 "받은 돈 대비 환불한 만큼" 회수되는지 그대로 본다. 환불 시험의 기대값을 8.000 에 맞추면 흠이 가려지므로 그렇게 하지 않았다.
- 시험을 건너뛰게 함 → 아니다. skip 을 더하지 않았다.

## 돌린 것
| 무엇 | 결과 |
| --- | --- |
| 통합 41파일 (한 번에 하나) | 40파일 종료 코드 0 · 1파일 1 · 726 통과 · 2 실패 · todo 1 |
| `npx tsc --noEmit` | 오류 0 |
| `npx medusa lint` | 오류 0 · 경고 29 |
| `one-road` | 38/38 |
| `careagent-filter` + `tested-tree` | 44/44 |
| `feature-map-check` | unmatched `[]` |
| push | 종료 코드 0 · 원격 = 내 HEAD `a8611f34` |

- 통과한 40: m0-1212-i · m0-1217-l · m0-1213-d · m3-1213-q · m2-1213-p · m1-1217-k · m1-1213-q · m0-1213-ah · m2-1219-cw · refund-recover · m2-1219-bx · m2-1213-z · pin-audit · m2-1219-ct · m0-1219-jc · refund-ghost-reservation · m0-1222-a · m3-1213-j · m1-1213-b · m3-1219-eu-promo-tender · m0-1219-is · m3-1222-a · refund-qris-tender · m0-1217-f · store-day-rehearsal · m3-1214-j · p6-e2e · m0-1213-i · partial-refund-anytime · refund-decision-bc · void-refund-restock · fulfilled-order-after-sales · refund-receipt-kind · net-refund-preview-small · m0-1214-i · pos-tax-lines · tenders · refund-retry-qris · m2-1212-l · m0-1203-f
- 실패 1: m1-1213-e
- 로그: `/private/tmp/claude-501/s/373402881123/scratchpad/logs/` (임시 폴더)

## 못 돌린 것 (미검증)
`/tenders` 를 부르는 65파일 가운데 할인 · 코드 · 포인트 · 환불 · 나눠 내기 글자가 없는 24파일: m0-1212-f · checkout-snapshot · m0-1213-af · m0-1212-e · m0-1130-c · pos-qris-simulate · m0-1203-w · cd-occupancy-server · m3-1217-d · cd-pos-sync-v4 · m0-1130-h · orders-list · m2-1219-d · phone-entry-and-earn-pool · order-number-receipt · r0-1219-bp · m2-1213-x · cd-signal-pool-and-poll · pos-cd-sync · cd-pos-sync-v4-next-customer · m2-1201-h · open-order-reservations · m2-1201-g · qris-receipt-parity. 글자로 골랐으므로 도우미 함수로만 할인을 붙이는 시험은 빠졌을 수 있다.

## 선택지
- A 환불 시험의 기대값을 8.000 으로 / B 제품을 같이 고침 / C 그대로 두고 알림
- 채택: C
- 이유: A 는 흠을 가리고, B 는 일감이 금한다.

## 다음 일감으로
- `posAmountDue` 가 환불로 생긴 credit line 을 빼지 않게 고친다 → `m1-1213-e` 34/34 를 확인한다. 묶음 AH 를 푸는 일이라 먼저 해야 한다.

진짜 결제 · 메시지 · AI 호출 0. 머지하지 않음.

이연 순증감: +1 (새로 미룸 1 = 환불 뒤 잔금 셈 · 끝냄 0)
