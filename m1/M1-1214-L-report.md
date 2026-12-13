M1-1214-L · relay #300 · blocker 1 닫음 · 새 head e48c6aae3 · 단위 287/287 · 묶음 7개

쉬운 말 결론
1. "판매 화면 전체 바꾸기"와 "장바구니 결제 버튼 바꾸기"를 같이 고르면 이제 묻습니다. 리뷰어가 낸 세 짝 모두 묻습니다.
2. 앱 코드를 읽어 같은 꼴을 더 찾아 넣었습니다. 새 화면이 생겼는데 같이 보이는지 안 따져 보면 시험이 빨강이 됩니다.
3. 머지는 안 했습니다. 다시 리뷰를 받으면 됩니다. 화면 시험은 지시대로 안 돌렸습니다.

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/300 (브랜치 M2-1214-E · main 합침 · CI charter · dup-gate · sim-unit 초록)

## 같이 보이는 화면 묶음 (sim/apps/meros-pos-cd/sim.config.json 의 screens_together)

POS = agilo-medusa-pos-fork origin/master · CD = storeport/apps/customer-display origin 기본 브랜치

| 묶음 | 왜 같이 보이나 | 근거 |
|---|---|---|
| pos.sell · pos.cart · pos.initial | 넓으면 장바구니가 오른쪽 칸, 좁으면 올라오는 창 · 아래 탭 줄 | POS app/(tabs)/sell.tsx:421-446 · app/(tabs)/_layout.tsx:21 |
| pos.orders · pos.order_detail · pos.initial | 주문 상세는 목록 위에 뜨는 창 | POS app/_layout.tsx:120-123 · app/orders/[orderId].tsx:687 |
| pos.settings · pos.initial | 아래 탭 줄 | POS app/(tabs)/_layout.tsx:21 |
| pos.success · pos.order_detail | 결제 완료 위에 주문 상세 창 | POS app/checkout/success/[orderId].tsx:265 |
| pos.tender.qris · pos.order_detail | QRIS 결제 위에 주문 상세 창 | POS app/checkout/tender-qris/[draftOrderId].tsx:231 |
| pos.tender.cash · qris · split | 한 화면 안에 수단 탭 · 현금 칸 · QRIS 칸 | POS tender-cash:460,490,497 · split-tender:840,975 |
| cd.keypad · first_visit · confirm · payment_complete · earned · skipped · failed · thankyou · receipt_mini · receipt_full | 모두 phone-flow-screen 한 틀 안 (왼쪽 결제 칸 + 오른쪽) | CD src/screens/PhoneFlowScreen.tsx:196-232 · app/index.tsx:788-818 |

혼자 뜨는 화면 4개: pos.checkout · cd.welcome · cd.order_list · cd.qris_full

여러 화면에 나오는 부품 9줄

| 부품 | 나오는 화면 | 근거 |
|---|---|---|
| 손님 화면 미리보기 창 · 오프라인 띠 · 시작 그림 | POS 전부 | POS app/_layout.tsx:84,196,198 |
| 손님 번호 칸 (POS-HDR-PHONE · cd-phone-status) | 장바구니 · 결제 수단 · 현금 · QRIS · 나눠 결제 · 완료 · 주문 상세 | CartSheet.tsx:94 · checkout:356 외 5곳 |
| checkout-split-hint | 결제 수단 (지도에는 나눠 결제) | checkout/[draftOrderId].tsx:499 |
| 전표 카드 (slip-*) | 결제 완료 · 나눠 결제 | SuccessReceiptAnim.tsx:279 · split-tender:1047 |
| product-detail-add-to-cart | 판매 · 주문 상세 | sell.tsx:144 · orders/[orderId].tsx:469 |
| 늦은 적립 알림 · 시작 그림 | 손님 화면 전부 | CD app/index.tsx:939 · app/_layout.tsx:169 |
| 위쪽 행사 띠 · 언어 버튼 | 손님 화면 7개 | CD src/screens/*Screen.tsx |
| 주문 번호 칩 | 장바구니 · 번호 입력 · QRIS | CD src/screens |
| 붙은 손님 카드 | 장바구니 · QRIS · 번호 입력 흐름 | CD OrderListScreen:169 · QrisScreen:270 · PhoneFlowScreen:227 |

확실하지 않은 짝은 묶었으므로(예: 번호 입력과 적립 완료) 물음이 조금 더 나올 수 있습니다. 판매+결제 수단, 판매+주문 목록처럼 같이 안 보이는 화면은 그대로 안 묻습니다.

## 그 밖에 고친 것
- 지도에 있는데 묶음 표에 없는 화면: 단위 시험이 빨강 · 판정은 "묻는다".
- nit 2: 남은 제안이 없는 카드는 "고른 시안이 거둬졌어요 — 새 제안을 기다리는 중".
- nit 1 은 지시대로 그대로. nit 3: 바닥 값 287 (257 + 새 시험 30).

## 선택지
- A 묶음을 화면 지도 파일에 적기 · B 앱 설정(sim.config.json)에 적기
- 채택: B
- 이유: 지도는 생성기가 고쳐 쓰는 파일이고, 설정은 사람이 근거와 함께 적는 곳입니다.

## 실측
- `cd sim && npm run test:unit`: 종료 0 · 287/287 · 건너뜀 0 (SIM_REPLAY_LOCK 은 임시 파일로 주어 재생 차례를 안 건드림)
- 새 시험을 고치기 전 parts.mjs 로 돌림: 30개 중 빨강 23 (전에는 실제로 안 물었다는 확인)
- 지도에 가짜 새 화면을 넣어 봄: 빨강 1 (따져 보라는 시험)
- scripts/__tests__ 의 sim 단위: 299/299 (sim-script-red 는 뺌)
- CI: charter · dup-gate · sim-unit 모두 초록 (head e48c6aae3)

## 알릴 것
- 제 실수: main 을 합친 커밋 0baf2614d 에 바닥 값 파일의 충돌 표시가 남은 채 push 했고, 바로 다음 커밋에서 고쳤습니다.
- cece44f9d 에서는 charter 가 빨강이었습니다(앱 폴더에 시험 코드를 둠). 시험을 공용 폴더로, 짝 목록을 앱 자료(fixtures/overlap-pairs.json)로 나눠 고쳤습니다.
- scripts 단위 시험을 한꺼번에 돌리다 sim-script-red 까지 불렀습니다. 작업 폴더에 playwright 가 없어 빨강으로 끝났습니다. 빈 포트의 가짜 앱만 썼고 상시 서버와 재생 잠금은 안 건드렸습니다.
- 지시서 파일 목록 밖에서 고친 것: sim/core/shell/merge.js(nit 2 글자) · merge.e2e.spec.mjs(그 글자 한 줄) · plans/sim-flow2-contract.md(규칙 한 문장). D9 파일은 안 건드렸습니다.

## 미검증
- 화면 시험 전부. nit 2 글자도 화면으로는 못 봤고, 고친 merge.e2e.spec.mjs 도 안 돌렸습니다.
- sim-script-red (playwright 없음).
- 묶음은 코드를 읽어 정했고 아이패드에서 눈으로 보지는 않았습니다.
- 실제 채널의 진짜 제안.

이연 순증감: -1 (새로 미룸 0 · 끝냄 1 = 지난번에 남긴 "화면 이름이 다른 안팎 부품은 안 물음")
