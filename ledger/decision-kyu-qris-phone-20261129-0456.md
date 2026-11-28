# Kyu QRIS + 번호 입력 실기 (2026-11-29 04:56 WIB · POS 최신 c924540 + 손님 화면)

## Kyu 원문 요지
- "QRIS 를 결제수단으로 선택하면, 우측 고객화면에서 enter phone number 버튼이 비활성화 … 그 이유가 뭐야? cash 나 card 를 눌르면 … 활성화 됨." → "QRIS 일때도 enter phone number 버튼이 활성화되면 됨."(Ask phone 으로 키패드 띄워 확인: 좌 1/3 QR → Simulate 후 영수증 → 번호 입력 정상)
- 영수증 위 검정 바: "영수증보다 작게 디자인되어있어서 최소한 영수증보다 같거나 다소 컸으면해"
- Skipped: "SKIPPED 화면이 약 3초정도? 이후 바로 고객화면이 초기화 … 두번째기회가 없는거야. 차라리 SKIPPED 화면을 더 길게(약 5초) … 화면 하단에 전화번호 재 입력 버튼"
- Ask again: "Order not paid yet. … 영수증이 이미 나와있는데 … 명백한 오류 … POS 화면에서 보여주고 있는 영수증의 Order 에 연결하는 고객번호 입력화면을 다시 띄워주도록"

## 기존 명세 대조(오케)
- specs/screens/customer-display.md:73 `CD-ENTER-PHONE-BTN` = tendering + flow=none **cash/card/qris 전부 활성** → QRIS 비활성은 명세 위반 또는 조건 미충족. 11-26 V4 Kyu 관찰 "Generate QR 버튼을 누르니까 … Enter phone number 버튼만 활성화". 오늘 스샷 1 = Generate QR 누르기 전 + 칩 Skipped 상태 → 추정 원인 2개(QR 생성 전 = tendering 아님 / skipped 상태) · 미확정.
- `CD-SKIPPED` = 11-25 결정 1 "[건너뛰기] + 무입력 20초 자동 처음화면" → 재입력 버튼·5초는 명세 변경.

## 결정 대기(오케 권장)
- (A) QRIS 선택 즉시(Generate QR 전부터) Enter phone number 활성 — cash/card 와 동일. 키패드 좌 1/3 은 QR 생성 전 비움 → 생성되면 QR → 결제되면 영수증.
- (B) Skipped 화면 5초 + 재입력 버튼. 5초 뒤에도 **Welcome 이 아니라 영수증 + Enter phone number 버튼 화면으로** — POS 가 그 주문 화면에 있는 동안 계속 기회(오늘 확정 규칙 decision-success-buttons-20261129 (1) 과 같은 원리: 초기화는 Hand over / Sell 복귀 / 초기화 버튼).

## 확정 수정(결정 불요)
1. 영수증 위 검정 바 폭 ≥ 영수증 폭(손님 화면).
2. Ask again → "Order not paid yet" 오류: 결제 완료 화면의 주문에 번호 입력 다시 열기(서버 phone-entry not_paid 판정 · QRIS simulate 뒤 snapshot_state / 손님 화면 초기화 뒤 스냅샷 소멸 추정).

## 오케 관찰(같은 스샷 · 같은 주문만)
- 스샷 4 Order #230(QRIS 결제): 손님 화면 영수증 결제수단이 **Cash Rp 16.500** 로 표시(POS 는 QRIS · Ref) · 손님 화면 품목가 16.500 / Subtotal 15.000 · 로고·PIM 번호 없음(Cash 결제 때와 다른 모양) · POS 영수증 PB1 줄 없음(11-27 obs2 재확인 · fork#292 범위) · POS 칩 "Awaiting confirm" 인데 손님 화면은 이미 Points earned(칩 갱신 지연/누락).
- 스샷 5·6: **최신 코드에서도 빨간 "Unexpected text node" 재현** — QRIS payment 화면. 단서: 스샷 2·3 은 QR 위 글자가 `#1 · IDR 16,500`, 스샷 5(토스트 뜬 화면)는 `IDR 16,500`(#N 없음) → tender-qris 화면의 `#N · 금액` 조건부 렌더가 출처 후보.
