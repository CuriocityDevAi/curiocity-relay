# Kyu 실기 (2026-11-30 00:02~00:16 WIB · 손님 화면 admin.meros.id 76ad49c9 · POS localhost:8081 · QRIS 주문 #245 · #246 · #247)

## Kyu 원문 (00:16 · 그대로)
"실기테스트중.
첨부1 : QRIS 를 선택했는데, 번호 입력할수 있는 Enter phone number 가 활성화 안됨. (버그)
첨부2 : 결제 전 핸드폰번호를 입력해서, it's me 를 안누른상태로 결제를 처리. (첨부3) , 그후에 번호를 확정하니까,  정상적으로 포인트 쌓임  (첨부 4, 성공)
첨부5 :  Ask phone 으로 미리 전화번호 받음
첨부 6 : 한참 번호를 안넣어서 skipped 되어버림., 그 상황에서 Ask again 눌러서 고객화면에 전화번호 입력 화면띄우고 Generate QR 을 함.
첨부 7 :  고객번호 입력 창을 띄움.(첨부 6의 결과), 번호를 입력하고 OK 를 누르니까, 이 화면이 나옴. 그리고 Simulate Payment 를 누르니까, POS는 아직 승인이 나지 않았는데, (웹훅으로 승인메세지 따오기 전), 갑자기 고객화면에서 영수증 출력이됨 (버그) , 고객 번호확인(Yes that's me) 을 누르니
첨부 8 : 포인트는 쌓였음.  그런데 영수증 번호가 다름. (버그)"

## 스크린샷 9장에서 확인되는 것 (각 장 안에서만 판정)
| # | 내용 | 판정 | 소유 | 문서화 | 구현 | 실기 |
|---|---|---|---|---|---|---|
| B1 | 주문 #245 · POS /checkout/tender-cash 에서 QRIS 선택(Generate QR 전) · POS 칩 "Ask phone" · 손님 화면은 카트(#1 · TOTAL Rp 39.600)와 "Enter phone number →" 버튼이 **비활성** | 버그(Kyu) · #490 "QRIS Enter phone 활성" 회귀 의심 | M0 | O | X | X |
| B2 | 주문 #246 · 결제 전 번호 입력+OK("Is this you?" · Yes 안 누름) → 결제 승인 → 그 뒤 Yes → "Points earned +Rp 180 · New balance Rp 11.160" | **정상** — 확정이 결제 **뒤**면 적립 표시 정상 | — | — | — | O |
| B3 | (23:43 실기 #244) 확정이 결제 **전**이면 "+Rp 0 · New balance Rp 0" | 🔴 버그 — B2 와 합치면 뿌리는 "확정 시점이 결제보다 앞선 경우" 로 좁혀짐 | M0 | O | X | X |
| B4 | 주문 #247 · 손님이 한참 입력 안 함 → 손님 화면 "Phone entry skipped" · POS 칩 "Skipped · Ask again" (결제 전 단계) | 점유 규칙 7·12(자동 시간 초과 없음)과 충돌로 보임 — Kyu 는 버그로 지목하지는 않음 · **Kyu 확인 필요** | M0 | O | — | — |
| B5 | 주문 #247 · Ask again → Generate QR → 번호 입력+OK → Simulate payment → POS 는 아직 "Awaiting payment 14:18" 인데 손님 화면 왼쪽에 결제 완료 영수증(PIM-26B1060 · QRIS Rp 19.800)이 먼저 뜸 | 버그(Kyu) — 손님 화면이 POS 보다 먼저 결제 완료를 앎(POS 가 늦게 아는 것인지 · 손님 화면이 너무 일찍 그리는 것인지 미확인) | M0 진단 → M0/M1 | O | X | X |
| B6 | 주문 #247 · 적립 완료 화면: 손님 화면 영수증 머리 "Order #1" · "PIM-26B1060" / POS 영수증 "Order #247" · "No. R-261129-0022" · "Order PIM-26B1060" | 버그(Kyu "영수증 번호가 다름") — 어느 번호로 맞출지 **Kyu 확인 필요**(11-27 결정 "보이는 곳 전부 #N" 과의 관계) | M0 · 영수증 | O | X | X |
| B7 | /checkout/[draftOrderId] 에서 손님 입력 중 POS 칩 "#1 · 08138044248" (번호 전체 노출 · 점 없음) | 🔴🔴 기존 — M1-1129-M | M1 | O | X | X |
| B8 | POS 빨간 오류 "Unexpected text node" — /checkout/tender-cash · tender-qris · success · /checkout/[draftOrderId] 모든 장에 있음 | 기존 — M3-1129-N 미재현·미해결 → M3-1130-B | M3 | O | X | X |
| B9 | POS Payment successful 에 Hand over · Reprint · Share · View order · Next customer 버튼(옛 구성) · "Printer not connected" | fork#312 미머지라 예상됨 | M1 | — | — | — |

## Kyu 답 대기
- B4: 결제 전 단계에서도 "한참 안 넣으면 자동 Skip" 을 없앨지.
- B6: 손님 화면·POS 영수증의 주문 번호를 어느 쪽으로 통일할지.
