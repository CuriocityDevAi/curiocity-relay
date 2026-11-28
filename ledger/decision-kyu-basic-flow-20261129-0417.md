# Kyu 기본 흐름 ① 실기 (2026-11-29 04:17 WIB · POS 최신 + 손님 화면)

## 확정 요구
- 손님 화면 키패드: "가로폭을 줄였을떄, 번호 키가 2줄로 나오는데, 항상 3줄을 기본으로 … 다소 버튼 사이즈가 작아지더라도 형태는 123, 456" → M3-1129-A 항목 7.

## 제안(결정 대기) — Payment successful 버튼 의미 정리
Kyu 원문 요지: Hand over = 고객에게 물건 전달(fulfilled) → POS 는 Sell · 손님 화면 초기화. View order = 전달 전 판매내용·영수증 검증(아직 fulfilled 아님) → POS 주문 상세 · 손님 화면 Points earned 유지 · 상세에서 Hand over 누르면 완성. Next customer = "지금은 필요가 없어진것같고" → 화면 아래 버튼 삭제, 대신 "전화번호 보여지는 칩 왼쪽에 '고객화면 초기화' 의미의 버튼" 제안 · "너 생각은 어때?"
관찰 버그(Kyu): View order → Done → Sell 로 나가도 손님 화면이 Points earned 에 계속 남음.

오케 의견(Kyu 회신 대기): 방향 동의 + 3가지 — (가) POS 가 Sell 로 돌아가면 손님 화면 자동 초기화 (나) Pre-order·Delivery 는 결제 완료 화면에 Hand over 가 없으므로(decision-delivery-ui-20261110) Next customer 자리에 "Done" 필요 (다) 칩 왼쪽 초기화 버튼 = 아이콘 버튼.
기존 명세 충돌: pos-payment-flow 의 Next customer 버튼 · spec-guard SUCC-NEXT-CUSTOMER · e2e sequential(next-customer testID) → 결정 후 명세 먼저 갱신.

오케 관찰: Orders 목록 #226·#224 가 "POS (Unknown Customer)"(상세에는 번호 +6281380442480 있음) · 주문 상세 품목가·Subtotal 이 세금 포함 16,500 으로 표시(손님 화면은 15,000 + PB1 1,500).
