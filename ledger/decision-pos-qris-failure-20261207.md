# 결정 — POS QRIS 실패 화면 (2026-12-07 01:15 WIB · Kyu "전부 권장")

계획서 = plans/pos-qris-failure-20261207.md (PR #199 · M3-1207-B) · 계기 = 말풍선 BB-20261207-0017-2c7f · P-CASH(BB-3830) P3

- Q1 [Pay another way] → 대기 중 QRIS 자동 취소(qris-cancel) 후 현금·카드로 — 이중 결제 방지
- Q2 [Cancel order] → 간단한 확인창 하나 · 매니저 PIN 불필요(미결제 주문)
- Q3 손님 화면 실패 표시 = 다음 라운드
- 실패 종류 F1 만료 · F2 결제 실패/거절 · F3 손님 취소 · F4 상태 확인 불가 · F5 금액 불일치 — 이유 한 줄 + 버튼(계획서)
- Orders 의 QRIS 대기 주문 [Continue payment] 도 같은 선택지(QRIS 취소 후 다른 수단)로 — M2-1207-A P3

소유: M3 (M3-1207-D)
