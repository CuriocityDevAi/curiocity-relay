R0-1214-T · fork #363 · APPROVE · blocker 0 · nit 3

## 쉬운 말 결론
1. 열린 교대 없이 현금을 돌려주려다 막히면 캐셔가 까닭과 [Open shift] 단추를 본다. 교대를 연 뒤 주문을 다시 열면 Void 가 된다.
2. 마감 화면의 "돌려준 건수 · 금액"은 서버가 준 값 그대로이고, "있어야 할 현금"은 이 PR 전과 똑같다(두 번 빼지 않는다). **머지해도 된다.**
3. 하나 남는다: 실패한 환불을 **다시 시도하는 창**에는 까닭만 보이고 단추가 없다. 전부터 그랬고 막다른 길은 아니어서 후속으로 권한다.

판정 코멘트: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/363#issuecomment-7685088213
대상 커밋: `f9a767a` (PR head 와 같음) · 코드 고침 없음 · 머지 안 함

## 막힘
| 길 | 까닭 | [Open shift] |
|---|---|---|
| Void · 품목 반품 · 전액 환불 | 보임 | 보임 |
| 환불 재시도(현금 몫 · QR 대신 현금) | 보임 | 없음 (nit 1) |

다른 까닭의 거절 5가지(금액 초과 2 · 이미 Void · 이미 환불 · 수량 초과)는 master 빌드와 글자가 같다.

## 숫자 표
같은 서버 응답(흉내 · 기대 현금 100,000)을 master 빌드와 PR 빌드에 넣어 비교했다.

| 서버 `refunds` | 기대 현금 master → PR | 화면의 환불 줄 |
|---|---|---|
| 세 수단 섞임 | 100.000 → 100.000 | 합계 192.000 · 3건 / 현금 84.000 · 2 / 카드 64.000 · 1 / QR 44.000 · 1 |
| 현금만 | 100.000 → 100.000 | 1.234.500 · 1 / 나머지 0 |
| 0건 | 100.000 → 100.000 | 모두 0 |
| 집계 실패(null) · 칸 없음(옛 서버) | 100.000 → 100.000 | 줄 없음 |

- 센 돈 100,000 → 차이 0 · 16,000 → −84,000. 두 빌드가 같다.
- 서버(storeport `6d76ac6`)의 기대 현금은 현금 환불을 이미 뺀 값이다(코드로 확인).
- 금액 꼴은 같은 화면의 다른 금액과 같다 · 색은 토큰만 · 1180×820 과 1024×768 에서 잘리지 않는다.

## 새 글자와 뜻
| 글자 | 뜻 |
|---|---|
| Open a shift first · cash refunds are paid from an open drawer | 먼저 교대를 여세요 · 현금 환불은 열린 서랍에서 나갑니다 |
| Open shift | 교대 열기 |
| A shift is already open / Try again. If it still fails, open a shift at the store that took this order. | 교대가 이미 열려 있음 / 다시 해 보고, 안 되면 이 주문을 받은 매장에서 교대를 여세요 |
| Could not check the shift / Check the connection and try again. | 교대를 확인하지 못함 / 연결을 보고 다시 하세요 |
| Refunds this shift · 3 orders | 이 교대에서 돌려준 돈 · 주문 수 |
| − cash refunds | 현금 환불은 이미 뺀 값 |

## 시험
| 무엇 | 종료 코드 | 결과 |
|---|---|---|
| 화면 시험 9묶음, PR 빌드 (`npx playwright test` m1-1214-p · 04-order · M0-1213-J · M0-1213-K · m3-1214-f · 10-m1-1117-g · spec-guard · m3-1129-g · m0-1213-t) | 1 | 66 통과 · 6 빨강 (새 시험 12/12) |
| 같은 묶음, master `9984d8c` 빌드 | 1 | 58 통과 · 14 빨강 = **같은 6개** + PR 에만 있는 기능의 새 시험 8개 |
| 리뷰용 시험 (재시도 · 다른 거절 · 마감 숫자), 두 빌드 | 기록 안 함 | 12/12 · 12/12. 값은 위 표 |
| `npx vitest run` | 기록 안 함 | 1,581 통과 |

- 발부문은 master 에서도 빨강인 것이 1개라고 했지만 실제로는 6개다: `04 V1` · `10-m1-1117-g ③` · `spec-guard` 4개(SELL-TAB-LABEL · SELL-PRODUCT-SHEET-IMG · CHECKOUT-ORDER-CHIP · ORDER-LINK-CUSTOMER).
- 로그 · 사진 · 리뷰용 시험은 이 컴퓨터의 임시 폴더에만 있다: `/private/tmp/claude-501/s/957334079191/scratchpad` (`suite-pr.log` · `suite-master.log` · `shots/` · `zz-r0-probe.spec.ts`)

## ci-summary
전부 초록(`playwright` 7분 12초 포함 · `heavy-cloud` 는 건너뜀). 적힌 커밋 `f9a767a` = PR head.

## nit (머지를 막지 않음)
1. 환불 재시도 창(`RefundRetrySheet.tsx`)에 [Open shift] 가 없다. 지금은 주문을 닫고, 다시 열었다 닫아야 교대 여는 창이 나온다. M1 발부 범위 밖이었다.
2. 새 화면 시험 12개는 CI 에서 돌지 않는다. CI 의 `playwright` 는 `scripts/*-playwright.mjs` 만 돌리고 `e2e/flows` 는 안 돌린다. 이번에는 이 컴퓨터에서 돌렸다.
3. 서버가 환불 집계에 실패하면 마감 화면의 식에 "− cash refunds" 가 안 붙는다. 숫자는 맞고 설명 글자만 전과 같다.

## 미검증
- iPad 실기: 주문 창이 닫히고 교대 여는 창이 뜨는 순간(웹 빌드에서만 봄)
- 실제 서버 #589 와 붙여 누르기(응답은 모두 흉내 · Xendit · DB 에 닿지 않음)
- 매장이 둘 이상일 때

## 이연 순증감
+2 (새로 미룸 2: 재시도 창의 [Open shift] · `e2e/flows` 를 CI 에서 돌리기 / 끝낸 미룸 0)
