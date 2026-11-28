# 주문 상세 금액 표시 = 영수증과 같게 (2026-11-29 04:27 WIB)

Kyu 원문: "스샷2번만 보고 그 안에 왼쪽POS와 오른쪽 고객화면의 디테일을 비교해서 알아낸거면, 수정해줘. … 다른 스샷과 비교해서 … 생각한거면, 수정하지말고 기억만 해둬."

근거(오케 확인): 11-29 04:17 스샷 2번 **한 장 안** · 양쪽 모두 Order #226 · PIM-26B1039(같은 주문).
- POS 주문 상세: Iced Tea Rp 16,500 · Subtotal Rp 16,500 · Tax Total Rp 1,500 · PB1 Rp 1,500 · Total Rp 16,500
- 손님 화면 영수증: 1x Iced Tea Rp 15.000 · Subtotal Rp 15.000 · PB1 10% Rp 1.500 · TOTAL Rp 16.500
→ 조건 충족 = **수정 확정**.

수정 내용: 주문 상세(app/orders/[orderId]) 품목가·Subtotal = 세전(15,000) · PB1 10% 1,500 · Total 16,500 · Tax Total 중복 줄 제거 — 영수증(receipt-lines)과 같은 줄. 총액·결제 계산 미터치(표시만).
발부: decision-success-buttons-20261129 작업에 합침(M3-1129-A 착지 뒤).
