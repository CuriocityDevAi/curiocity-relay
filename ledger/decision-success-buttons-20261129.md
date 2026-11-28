# 결제 완료(Payment successful) 버튼 의미 정리 — Kyu 확정 (2026-11-29 04:22 WIB "버튼정리 : 전부 권장.")

원문·배경: decision-kyu-basic-flow-20261129-0417.md

## 확정
- Hand over = 고객에게 물건 전달(fulfilled) → POS 는 Sell · 손님 화면 초기화(Welcome).
- View order = 전달 전 판매내용·영수증 검증(아직 fulfilled 아님) → POS 주문 상세 · 손님 화면 Points earned 유지 · 주문 상세에서 Hand over 누르면 완성.
- Next customer 버튼 = 화면 아래에서 삭제.
- (1) POS 가 Sell 화면으로 돌아오면 손님 화면 자동 초기화 — 그 주문 화면(결제 완료 · 주문 상세)에 있는 동안만 Points earned 유지. 전달 안 된 주문은 Pending 으로 Orders 에 남고 나중에 상세에서 Hand over.
- (2) Pre-order · Delivery(결제 완료 화면에 Hand over 없음 · decision-delivery-ui-20261110) = 그 자리에 Done 버튼 → Sell + 손님 화면 초기화. Takeaway = Hand over 하나만 큰 버튼.
- (3) 번호 칩 왼쪽에 '손님 화면 초기화' 아이콘 버튼(글자 버튼 아님) — 누르면 손님 화면만 첫 화면 · POS 화면·주문 상태 그대로.

## 기존 명세와 충돌(구현 전 갱신 대상)
- relay specs/screens/pos-payment-flow.md 의 Next customer 버튼 · spec-guard SUCC-NEXT-CUSTOMER · e2e/cd-pos sequential(next-customer testID).

## 발부
- M3-1129-A(같은 파일: 결제 완료 화면·Hand over) 착지 뒤 발부 — 명세 갱신 먼저. 함께: Orders 목록 Pending 주문 "Unknown Customer" 표시.
- 주문 상세 금액 표시(품목·Subtotal 세금 포함 16,500 / Tax Total·PB1 중복) = Kyu 판단 대기(04:22 "고칠지 결정하자").

## 운영 메모
- Kyu 04:18·04:22: 주간 한도 복구(사용 4%) → **오늘(11-29) 한정** 모든 허브 프롬프트 Opus 지정 허용(R0 포함). 기본 규칙(M0 만 Opus)은 그대로.
