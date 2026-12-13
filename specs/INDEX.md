# specs — 주제 색인

**오케 읽는 순서**: Kyu 에게 뭔가 묻기 전에 반드시 이 색인부터. 해당 주제의 정본 파일을 먼저 읽고(= "이미 정해져 있나") → 없으면 `ledger/decision-*` 검색 → 그래도 없으면 질문.

## 도메인 규칙 (주제별 · 정본)

| 주제 키워드 | 정본 파일 | 요약 |
|---|---|---|
| 주문번호 · 채번 · 긴 번호 · 매장 닉네임 · 시작번호 | [domain/order-number.md](./domain/order-number.md) | 긴 번호 `PIM-26B1001` (11-24 + 11-25 하이픈) · 짧은 칩 `#N` 매장별 1~99(진행 중 M0-1126-Q) · 영수증 하단 R-… |
| 짧은 번호 · 칩 번호 · `#N` · `pos_order_num` · Square | [domain/order-number.md § 2](./domain/order-number.md) | 레지스터 열 때 #1 · 1→99→1 순환 (Kyu 11-27 · M0-1127-E 진행) — domain/order-number.md §2.2 |
| 포인트 · 적립 · 회수 · 로열티 · store credit · 적립금 | [domain/loyalty-points.md](./domain/loyalty-points.md) | paid · 전화번호 있음 · 주문당 1회 · 손님 흐름 상태가 있으면 confirmed(캐셔 직접 연결은 확인으로 인정) · 환불 · 취소 · 반품 회수 = 받은 돈 대비 돌려준 돈 비율(#557 · §2 · 일부 환불 · 취소 주문 차단(#560)은 오케 기본값 · Kyu 확인 전) · 분할 결제 두 배 적립 닫힘(#562) · **맨 위 = Kyu 실기 기대값 · 결정 대기 D1~D8** · 알려진 한계 §2.5 · Re-enter A→B 이동 |
| 적립 꺼짐 · 번호 요청 숨김 · loyalty off · Ask phone 숨김 | [domain/loyalty-points.md § 8](./domain/loyalty-points.md) | 꺼짐이면 번호 입력 요청 안 띄움(12-12) · 화면별 = `CD-LOYALTY-OFF`·`POS-LOYALTY-OFF`·`ORDER-LOYALTY-OFF` · 서버 깃발(#554) · 손님 화면(#556) · POS(meros-pos #351) · 서버 거절(#558) · 10초 자동 해제(#561) 모두 머지 · 실기 미확인 |
| Re-enter · 번호 교체 · A→B | [domain/loyalty-points.md § 3](./domain/loyalty-points.md) | A 남은 적립 전부 회수 + B 적립(앞선 환불 몫 차감) · 멱등 · 한 트랜잭션 아님 · 취소/건너뜀 시 A 그대로 |
| Link customer · 나중 연결 · 매니저 PIN | [domain/loyalty-points.md § 5](./domain/loyalty-points.md) | 입구 A(PIN 없음 · 결제완료) vs 입구 B(PIN 필수 · 주문 상세) · 서버 기록 → Admin 조회 |
| PB1 · 세금 · 세율 · PBJT · PPN | [domain/tax-pb1.md](./domain/tax-pb1.md) | 10% 고정(11-26) · 값 없으면 세금 줄 전체 숨김 · 과세표준 = store credit 차감 전 total |
| 손님 번호 상태 칸 · 6상태 · phone status chip | [screens/pos-payment-flow.md § POS-HDR-PHONE](./screens/pos-payment-flow.md) | 7화면 공용 · ① Ask · ② Waiting · ③ Typing · ④ Done+Re-enter · ⑤ Skipped+Ask again · ⑥ Busy |
| Phone entry · 결제완료 번호 입력 · V4-7 | [screens/pos-order-detail.md ORDER-PHONE-ENTRY](./screens/pos-order-detail.md) · [screens/pos-payment-flow.md POS-SUCC-PHONEENTRY](./screens/pos-payment-flow.md) | Link customer 오른쪽 · PIN 없음 · 조건 4가지 · `POST /admin/pos/orders/:id/phone-entry` |
| 영수증 · POS = 손님 화면 영수증 · 영수증 번호 | [screens/customer-display.md CD-RECEIPT-FORMAT](./screens/customer-display.md) · [domain/order-number.md § 3](./domain/order-number.md) | POS 영수증과 **같은 데이터** · 영수증 하단 번호 = 긴 주문번호 |
| 검게 안 보이는 Sell 탭 · 상품 사진 fit | [screens/pos-payment-flow.md SELL-TAB-LABEL · SELL-PRODUCT-SHEET-IMG](./screens/pos-payment-flow.md) | 11-26 V4 · 복구 완료 (`fork` #274) |
| 로그인 화면 로고 · 톱니 · Email 입력 | [screens/pos-payment-flow.md LG-1·LG-2·LG-3](./screens/pos-payment-flow.md) | 11-26 Kyu · 복구 완료 (`fork` #271) |
| ci-watch · 감시 화면 · 진행 중 · 9단계 띠 · 9칸 · 파이프라인 | [screens/ci-watch.md](./screens/ci-watch.md) | 기본 화면 하나 · 진행 중 = 프롬프트별 9단계 띠(11-24·11-25 승인 · 11-26 소실 · 복구 M0-1127-A) |

## 흐름 정답표 (상태 × 동작 · 기계 판독 + 사람용)

| 파일 | 범위 |
|---|---|
| [flows/pos-cd-sync.yaml](./flows/pos-cd-sync.yaml) | POS ↔ 손님 화면 동기화 — 상태×동작 35칸 · 결정됨17 · 코드불일치17 · 미정1 · `kyu_decision` 칸 (기계 판독) |
| [flows/pos-cd-sync.md](./flows/pos-cd-sync.md) | 위 YAML 의 사람용 요약 — stateDiagram · 불일치 목록 · 2부 범위 · 결정 파일 색인 |

## 화면 명세서 (정본)

| 파일 | 범위 |
|---|---|
| [screens/pos-payment-flow.md](./screens/pos-payment-flow.md) | POS 로그인 · Sell · Cart · Checkout · Cash/Card/QRIS · 나눠결제 · Payment successful + 공용 `POS-HDR-PHONE` |
| [screens/pos-order-detail.md](./screens/pos-order-detail.md) | POS Orders → 주문 상세 (결제 완료 뒤 Link customer · V4-7 Phone entry) |
| [screens/customer-display.md](./screens/customer-display.md) | 손님 화면(CD) 대기 · Order list · QRIS QR · 키패드 · First visit · Confirm · Earned · Failed · Skipped · Payment complete · 영수증 full/mini · 좌측 패널 |
| [screens/ci-watch.md](./screens/ci-watch.md) | 감시 화면 ci-watch — 머리줄 · 허브 큐 · CI 큐 표 · **진행 중 9단계 띠** · 오늘 완료 · 주의 |
| [screens/simulator.md](./screens/simulator.md) | 설계심 — 종료 3버튼 · 실패로 종료 팝업 · 말풍선 달기(종류 3 · 정답) · 대상 고르기 · 경로 목록 |
| [screens/README.md](./screens/README.md) | 화면 명세서 작성 규약 (ID 체계 · 갱신 절차 · 보존 테스트) |

## 결정 기록 (날짜별)

- `ledger/decision-*.md` 는 **언제 누가 무엇을 정했나** 의 기록. 현재 정답은 여기 `specs/` 로. 양방향 꼬리표:
  - 결정 파일의 "미결" 줄 끝에 `→ 해결: <파일>` (내용 수정 금지 · 꼬리표만).
  - specs 각 규칙 줄에 `(ledger/decision-...:줄)` 출처 링크.

## 발부 전 체크

1. 이 INDEX 에서 주제 키워드 찾기.
2. 찾은 정본 파일을 **읽기** (요약만 보지 말고 § 1·2 규칙까지).
3. 새 요청이 명세와 **부딪히면** → Kyu 에게 "기존 `<ID>` 와 충돌 — 바꿀까/유지할까".
4. Kyu 답 뒤 → `ledger/` 에 새 결정 파일 + 옛 파일에 `→ 해결/갱신` 꼬리표 + 이 색인·정본 파일 갱신 → 그 다음 프롬프트 발부.
