# QRIS 번호 입력 A·B 확정 (Kyu 2026-11-29 05:01 WIB "AB 권장.")

배경·원문: decision-kyu-qris-phone-20261129-0456.md

- (A) QRIS 를 고르는 순간부터(Generate QR 전) 손님 화면 Enter phone number 버튼 활성 — Cash·Card 와 동일. 키패드 좌 1/3 = QR 생성 전 비움 → 생성되면 QR → 결제되면 영수증. Kyu 참고: "현재도 Ask phone 버튼을 눌렀을때 … 키패드 왼쪽 1/3은 잠깐 비어 있다가 QR이 생기는 순간 채워져" = **이미 구현된 동작 · 버튼 활성 조건만 바꾸면 됨**.
- (B) Skipped 화면 약 5초 + 전화번호 재입력 버튼. 5초 뒤에도 Welcome 이 아니라 **영수증 + Enter phone number 버튼 화면** 유지 — POS 가 그 주문 화면에 있는 동안. 초기화 = Hand over / Sell 복귀 / 초기화 버튼(decision-success-buttons-20261129). 11-25 결정 1 "무입력 20초 자동 처음화면" 대체(결제 완료 뒤 구간).
- 확정 수정: 영수증 위 검정 바 폭 ≥ 영수증 폭.

명세 갱신 대상: specs/screens/customer-display.md `CD-ENTER-PHONE-BTN`(QRIS = 선택 즉시) · `CD-SKIPPED`.
발부: M3-1129-B 착지 뒤 버튼 정리 작업과 묶음.
