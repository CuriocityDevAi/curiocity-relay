# 손님 화면(Customer Display · CD) — 승인된 화면 요소

범위: 손님이 보는 iPad(또는 web) · 상태 조합(payment_phase × customer_flow.state × tender) 으로 패널을 선택.
정본 리포: `storeport/apps/customer-display` · 현재 main(또는 운영 배포) 기준.
흐름 정본: `ledger/decision-cd-pos-sync-flow-20261125.md` · 디자인 정본: `ledger/decision-cd-pos-sync-design-20261125.md`.
계약서: `plans/cd-sync-contract-20261125.md` v1.3 (**폐기됨 11-26**) + storeport `docs/contracts/cd-sync-contract-v1.4.md` **(정본)**.

**점유 규칙 (11-29 추가 · M0-1129-E 계획서 반영)**: 결제 완료 후 CD 가 "점유 중" 인 동안(손님이 번호 입력 또는 Points earned 5초 이내) POS 의 Hand over·Done·Sell 복귀는 CD 를 **강제로** 초기화하지 않는다. 캐셔가 눈으로 보고 초기화하려면 번호 칩 왼쪽 reset 아이콘(`POS-RESET-CD`). 자세한 규칙 1~10 과 서버 상태 모델(`cd_occupancy_state`) = `ledger/decision-cd-occupancy-20261129.md` + `plans/cd-occupancy-20261129.md`. 이 명세 테이블의 변경 행은 근거 표기 `[cd-occ]`.

**주제별 도메인 규칙(정본)**: [../domain/order-number.md](../domain/order-number.md) · [../domain/loyalty-points.md](../domain/loyalty-points.md) · [../domain/tax-pb1.md](../domain/tax-pb1.md). 색인 → [../INDEX.md](../INDEX.md).

## 레이아웃 룰 (전역)

11-25 17:58 Kyu "대부분 승인" + 17:45 결정(`decision-cd-pos-sync-design-20261125.md:7` · `decision-cd-pos-sync-flow-20261125.md:22-24`).

| 상태 | 좌 1/3 | 우 2/3 |
|---|---|---|
| building(Sell/Cart/Checkout), flow=none | — | 주문내역(크게) · [Enter phone number] 비활성 |
| tendering(결제수단), flow=none, method=cash/card | 화면명 | 주문내역 · [Enter phone number] 활성 |
| tendering, flow=none, method=qris | — (풀스크린 아님 — v4 QR 큰 레이아웃) | 큰 QR + 금액 + 작은 장바구니 + [Enter phone number] (V4-4 · 2026-11-26) |
| tendering, flow≠none(입력/확인 중) | 화면명(cash/card) · 큰 QR(qris) · 남은 금액(split) | 키패드 / First visit / Confirm / Skipped |
| paid, flow=none | 전체 폭 영수증 → 3초 뒤 좌 1/3 로 밀려남 + 우 2/3 키패드 | — (전환 후 좌 1/3 mini + 우 keypad) |
| paid, flow≠none | mini 영수증 | 상태별 패널 (keypad/confirm/earned/payment-complete …) |
| failed/cancelled | 비움 | Failed 패널 |

문구 기본 언어 = English (Kyu 11-25 17:58).

## 요소

| ID | 위치 | Kyu 원문 · 승인일 | 승인된 모습 | 현재 구현 | 일치 여부 |
|---|---|---|---|---|---|
| `CD-CHIP-ORDERNUM` | CD 화면 구석 `#N` 칩 | 11-24 10:52 피드백 7 "Customer 화면에서도 몇번 주문 고객을 위한 화면인지 **칩 번호**가 나와줬으면해. #[번호] 형태로 … Order 번호를 칩번호로 쓰던지 해야할듯" (`decision-pos-phone-status-20261124.md:12`) + 11-24 11:03 승인 "모든 POS 화면 · 손님 화면 구석 · 영수증 맨 위 = 칩 번호 #N 하나" (`decision-pos-ui-approval-20261124.md:10`) **+ 11-26 22:13 "Square 처럼 1~99 순환"** (`decision-kyu-4q-20261126.md:6`) — 정본 [../domain/order-number.md § 2](../domain/order-number.md) | `#N` 단일 칩 · 긴 Order display_id 2중 관리 금지 · N 은 매장별 1~99 순환(진행 중 M0-1126-Q) | `storeport/apps/customer-display/app/cd-sync.tsx` (OrderChip) + mini receipt header 에 `#N` | **일치**(위치·단일성) · **1~99 순환 진행 중 M0-1126-Q** |
| `CD-ORDER-LIST` | 우 2/3 주문내역 패널 | 11-25 17:58 "기존에 결제내역이 나오는 고객화면이 있는데, 거기에 나오는 상품 리스트와 결제금액이 너무 작아서 고객식별하기에 부족함이 있었어. 그 내용도 반영해서 **더 크게** 키워줘야해" (`decision-cd-pos-sync-design-20261125.md:11`) | 품목 22px · 합계 45px (11-25 "더 크게" 반영본 32/64px 에서 **Kyu 11-26 09:00 실기 요구로 약 70% 로 조정** · M1-1126-B · 명세 갱신 11-27 — M2-1127-C 대조에서 발견) · 우측 1/3 에 적립 예정 + [Enter phone number] 영역 | `storeport/apps/customer-display/src/components/cd-sync/` (OrderList 컴포넌트) + `cd-screen-selector.ts:83-99` `kind: 'order-list'` 분기 | **일치** |
| `CD-ENTER-PHONE-BTN` | CD 주문내역 우측 또는 QRIS 큰 QR 옆 | 11-25 17:45 결정 4 "QRIS: 번호 흐름 중 좌 1/3 에 QR, 결제 완료 시 그 자리가 영수증 — OK" · 11-26 15:40 V4-4 "QRIS 결제 중에도 번호 입력 버튼 활성" (`decision-cd-pos-sync-v4-20261126.md:9`) · **11-29 05:01 AB 확정** "QRIS 를 고르는 순간부터(Generate QR 전) 활성 — Cash·Card 와 동일" (`decision-qris-phone-ab-20261129.md` A · 원문 `decision-kyu-qris-phone-20261129-0456.md`) | 버튼 `Enter phone number` · 활성 조건 = `payment_phase = tendering` **또는 `tender.method = qris`**(QR 생성 전 포함) · method = qris 포함 (v4) · 누르면 `start_entry` → CD 는 키패드로 전환 | `storeport/apps/customer-display/src/lib/cd-screen-selector.ts` qris-full + order-list 두 분기에서 각각 true (M1-1129-B 에서 **QRIS 는 phase 무관 활성** 추가) | **갱신 중** (M1-1129-B) |
| `CD-QRIS-QR` | tendering + method=qris + flow=none | 11-25 17:45 결정 4 · 11-26 V4-4 "QRIS 결제 중 CD 에 QR 미표시" 재확정 (`decision-cd-pos-sync-v4-20261126.md:V4-4`) | **큰 QR** + 금액 + 작은 장바구니 + [Enter phone number] (M0-1126-H · V4-4) · qr_string 없으면 placeholder `Preparing…` | `storeport/apps/customer-display/src/lib/cd-screen-selector.ts:66-78` `kind: 'qris-full'` 분기 + `LeftPaymentPanel.tsx:129-178` (left-qris · left-qris-amount) | **일치** |
| `CD-KEYPAD` | 우 2/3 · state=entering | 11-25 17:23 핵심 화면 "2. 전화번호 입력화면" (`decision-cd-pos-sync-flow-20261125.md:10`) + flow table | 입력창 `08` 미리 채움(Kyu 11-27 13:01 승인) · 10 키 + Del + OK + Skip 버튼 · 오른쪽에서 밀려 나오는 속도 = **지금보다 40% 느리게**(Kyu 11-27 13:01 "너무 속도가 빨라. 지금보다 40%는 늦게" → 애니메이션 시간 ×1.4) · **값 (M0-1127-N · Kyu 11-27 15:38 "위압적" 해소):** Animated.timing · `duration=700ms` · `Easing.out(Easing.cubic)` · overshoot 없음 (spring 제거) · `PhoneFlowScreen.tsx:64` · 실시간 phone_partial 서버 전송(계약서 §1 v1.3) | `storeport/apps/customer-display/src/components/cd-sync/KeypadPanel.tsx:92,101,126,140,154,167,191` (testID: `keypad-panel` · `phone-display` · `key-N` · `del-button` · `ok-button` · `skip-button`) | **일치** |
| `CD-FIRST-VISIT` | 우 2/3 · state=first_visit | 11-25 17:23 핵심 화면 3번째 사이 (`decision-cd-pos-sync-flow-20261125.md:10`) | 첫 방문 안내 패널 · `[Continue]` · `[Change number]` | `storeport/apps/customer-display/src/components/cd-sync/FirstVisitPanel.tsx:23,54,63,74` (testID: `first-visit-panel` · `first-visit-phone` · `continue-button` · `change-number-button`) | **일치** |
| `CD-CONFIRM` | 우 2/3 · state=confirming | 11-25 17:23 "전화번호를 입력해서 OK 까지 고객이 눌렀는데, 전화번호 입력을 하는 버튼이 나오면 안되지, 그것보다 **입력된 전화번호를 보여주면서 기존 포인트 점수도 보여주고 맞는지 확인하고**, 만약 안맞으면 전화번호를 수정할수 있는 버튼" (`decision-cd-pos-sync-flow-20261125.md:8`) | 번호 전체 · 현재 포인트 잔액 · `[맞아요]` 큰 버튼 · `[번호 수정]` | `storeport/apps/customer-display/src/components/cd-sync/ConfirmPanel.tsx:47,63,82,91,102` (testID: `confirm-panel` · `confirm-phone` · `confirm-balance` · `confirm-yes-button` · `change-number-button`) | **일치** |
| `CD-EARNED` | 우 2/3 · state=confirmed + phase=paid | 11-25 17:23 "Point earned 의 전제조건은, 결제가 성공이면서, 전화번호를 고객이 확인한 경우에만" (`decision-cd-pos-sync-flow-20261125.md:12`) · **11-29 12:31 A 확정** "Points earned 5초" `[cd-occ]` (`decision-cd-occupancy-20261129.md` 규칙 1·15) · **R0-1130-X R-E** `[2026-11-30]` · **12-02 Kyu 결정** "Points earned 5초 뒤 감사합니다 5초 · 그 뒤 Welcome" (R-E `decision-kyu-cd-handover-phone-20261130-1718.md` 의 "유지" 부분 대체 · `decision-cd-thankyou-20261202.md`) | 적립 완료 패널 · 이번 적립액 · **10초 노출 뒤 `cd_occupancy_state='finished'`** (earned 5초 + thanks 5초 · `CD_POINTS_EARNED_WINDOW_MS`=10000 안 A). **비워지는 조건 = 10초 뒤 자동 release (카트 유무 무관 · Q3) 또는 초기화 아이콘(R-C 즉시)**. ~~5초 뒤 이름·포인트만 가림 · "감사합니다" 유지 (Kyu 2026-11-30 17:40 보정: 기존 30초→5초)~~ 대체됨(12-02 Kyu 결정 · `decision-cd-thankyou-20261202.md`) → Points earned **5초** 뒤 이름·포인트 가림 · **감사합니다 5초** · 그 뒤 Welcome/다음 카트. | `storeport/apps/customer-display/src/components/cd-sync/EarnedPanel.tsx:23,32` (testID: `earned-panel` · `earned-amount` · `earned-thanks-only`) · selector = `cd-screen-selector.ts:60` `confirmed + paid → earned` · `remaining_ms` ≤5000 → thanks-only 분기 · storeport `0bd466bf` (M1-1202-E · R2 · #527) `CD_POINTS_EARNED_WINDOW_MS`=10000 · storeport `1fc037c0` (M2-1202-I · R3 · #528) `EarnedPanel.tsx` thanks-only | **일치** (storeport #527 R2 · #528 R3) |
| `CD-FAILED` | 우 2/3 · state=confirmed + phase ∈ {failed, cancelled} | 11-25 17:23 "전화번호 확인까지 했는데, 결제가 POS쪽에서 실패하면 Point earned 화면에서는 결제 실패입니다 라는 메세지" (`decision-cd-pos-sync-flow-20261125.md:12`) | 결제 실패 메시지 패널 | `storeport/apps/customer-display/src/components/cd-sync/FailedPanel.tsx:13` (testID: `failed-panel`) · selector `cd-screen-selector.ts:61` | **일치** |
| `CD-SKIPPED` | 우 2/3 · state=skipped/unconfirmed | 11-25 17:45 결정 1 "번호 안 넣고 가면: [건너뛰기] + 무입력 20초 자동 처음화면" · 결정 2 "확인 안 누르면 20초 뒤 포인트 없이 종료(자동확인 없음) · POS 에 '확인 안 됨' 표시" (`decision-cd-pos-sync-flow-20261125.md:32-33`) · **11-29 05:01 B 확정** "Skipped 화면 약 5초 + 전화번호 재입력 버튼" (`decision-qris-phone-ab-20261129.md` B) · **11-29 12:21/25/31** "`Skipped` = '끝남'" `[cd-occ]` · **R0-1130-X R-B** "entering_partial 30초 무입력 → 자동 SKIP 처리(C1)" `[2026-11-30]` · **12-02 Kyu 결정 "A 로 해줘"** (11-29 B 대체 · `decision-cd-thankyou-20261202.md`) | Skipped 패널 · **5초 표시** · 하단 `Enter phone number` 재입력 버튼(누르면 키패드) · ~~5초 뒤 전환: 결제 완료 → 영수증 + 재입력 버튼 유지 · 결제 전 → 주문 화면 복귀~~ 대체됨(12-02 Kyu 결정 · `decision-cd-thankyou-20261202.md`) → **5초 뒤 감사합니다 5초 · 그 뒤 Welcome** (결제 전: 주문 화면 복귀). **SKIP 트리거 = 버튼 또는 entering_partial 30초 무입력(R-B/C1)** | `storeport/apps/customer-display/src/components/cd-sync/SkippedPanel.tsx` (testID: `skipped-panel` · `skipped-enter-phone-button` · `skipped-thanks-only`) · selector `cd-screen-selector.ts` + `app/index.tsx` · storeport `0bd466bf` (M1-1202-E · R2 · #527) `CD_SKIPPED_WINDOW_MS`=10000 · storeport `1fc037c0` (M2-1202-I · R3 · #528) `SkippedPanel.tsx` thanks-only 분기 | **일치** (storeport #527 R2 · #528 R3) |
| `CD-PAYMENT-COMPLETE` | 우 2/3 · phase=paid 직후(일시) | 11-26 M0-1126-D · CD-2 (오케 제안 · Kyu 복합 승인) | "Payment complete" 패널 · 좌 1/3 영수증 유지 · 3초 뒤 keypad 로 sheet 밀림 | `storeport/apps/customer-display/src/components/cd-sync/PaymentCompletePanel.tsx:43,47,67` (testID: `payment-complete-panel` · `payment-complete-check` · `payment-complete-method`) | **일치** · 출처=오케(Kyu 직접 승인 문구 없음 · 디자인 범위 승인 11-25 17:58 의 "대부분 승인" 안에) |
| `CD-RECEIPT-FULL` | 전체 화면 (phase=paid + flow=none) | 11-25 17:23 경우 1 "영수증 출력을 다 보여주고나서 3초 후에 > 영수증이 화면좌측으로 밀려나면서 ENTER PHONE 화면이 우측으로부터 밀려나옴. (영수증은 화면의 1/3 정도만 할애해서 보여주고 나머지 우측 2/3 영역을 전화번호 입력화면으로 배치)" (`decision-cd-pos-sync-flow-20261125.md:11`) | 영수증 전체 → 3초 → 좌 1/3 로 밀림 + 우 2/3 keypad | `cd-screen-selector.ts:82` `paid + none → receipt-full` + `receipt-then-keypad` 전환 | **일치** |
| `CD-RECEIPT-MINI` | 좌 1/3 (paid + flow 활성) | 위 흐름 연장 · 11-24 10:52 피드백 9 "POS 영수증 = 손님 화면 영수증" (`decision-pos-phone-status-20261124.md:14`) + 11-24 11:03 승인 (`decision-pos-ui-approval-20261124.md:12`) | POS 영수증과 **같은 데이터·배치** · mini 레이아웃 · 로고 · 매장 이름 · 주소 · WA · (**M2-1203-A 이후** 번호는 Queue + Order 2개만 · R- 전면 제거) · 일시 · 캐셔 · 품목+옵션 · 세금 · 결제 · Received · QR · Thank you | `storeport/apps/customer-display/src/components/cd-sync/LeftPaymentPanel.tsx:214,307-390` (testID: `left-receipt-mini` · `left-receipt-paper` · `mini-receipt-*` 다수) | **일치**(모양은 구현됨) · 데이터 포맷은 `CD-RECEIPT-FORMAT` 참조 |
| `CD-RECEIPT-FORMAT` | 좌 1/3 영수증 **내용** | 11-24 10:52 피드백 9 (위) + 11-26 14:19 "CD 영수증 머리 = 'Store' (매장 이름·로고·주소·영수증 번호·일시·캐셔 없음) → POS 영수증과 형태 다름" (`decision-cd-pos-sync-v3-20261126.md:17`) + **12-03 08:41 M2-1203-A** "영수증에는 Queue + Order PIM... 2개만 · No. R-... 는 내부만" (`decision-receipt-numbers-20261203.md`) | POS 영수증과 **완전히 같은** 데이터. 노출 번호 = 맨 위 `Queue #N` (`pos_order_num`) + 아래 `Order {긴 번호}` (`order_custom_display_id`) **딱 2개**. `No. R-...` · Medusa `display_id` 폴백 · 중복 `Order #N` 메타 전부 금지. 긴 번호 없으면 아래 줄 숨김. 환불/취소는 `Original Order {긴 번호}` 로 원 주문 참조. [../domain/order-number.md § 1~3](../domain/order-number.md). | `storeport/apps/customer-display/src/components/cd-sync/LeftPaymentPanel.tsx:311-413` + `apps/customer-display/src/screens/ReceiptScreen.tsx` (M2-1203-A · Queue/Order 라벨) + `packages/receipt-view-model/src/receipt-view.ts` (display_id 폴백 제거) | **일치** (M2-1203-A 반영) |
| `CD-LEFT-SCREEN-NAME` | 좌 1/3 · tendering + flow 활성 · method=cash/card | 11-25 17:23 경우 2 "좌측은 **화면명 정도만 텍스트로 보여주고 대부분 흰색으로 비어둠**" (`decision-cd-pos-sync-flow-20261125.md:12`) | 작은 텍스트 "Cash payment" 또는 "Card payment" · 흰 공간 다수 | `storeport/apps/customer-display/src/components/cd-sync/LeftPaymentPanel.tsx:103` (testID: `left-screen-name`) · selector `cd-screen-selector.ts:74-76,79` | **일치** |
| `CD-LEFT-REMAINING` | 좌 1/3 · tendering + flow 활성 + is_split=true | 11-25 17:45 결정 6 "나눠 결제 중엔 좌 1/3 에 남은 금액, 완납 시 영수증 — OK" (`decision-cd-pos-sync-flow-20261125.md:36`) | 남은 금액 노출 · 완납 시 영수증으로 전환 | `storeport/apps/customer-display/src/components/cd-sync/LeftPaymentPanel.tsx:179-199` (testID: `left-remaining` · `left-remaining-amount`) · selector `cd-screen-selector.ts:74` | **일치** |
| `CD-STATE-FROM-SNAPSHOT` | 전역 — "CD 어떤 화면 보일지" 선택 | 11-25 17:23 매핑 테이블(위) · 11-26 15:40 V4-1 "Next customer 후 지난 주문 (#202 cart/draft) 스냅샷이 다시 CD 에 뜸" (`decision-cd-pos-sync-v4-20261126.md:V4-1`) · **11-29 12:21/25/31 추가** 랭킹에 `cd_occupancy_state` 반영 `[cd-occ]` | 서버 snapshot 에서 `payment_phase × customer_flow.state × tender` 3개로 **순수 함수 하나로 결정** · POS reset / Next customer / phone_entry_open 이면 `isPostSettlementStale` 로 과거 snapshot 거름. **M0-1129-F 이후**: `pickBestSnapshot` 랭킹을 `cd_occupancy_state ∈ {in_progress, finished}` paid > active > 그 외 paid 로 변경. | `storeport/apps/customer-display/src/lib/cd-screen-selector.ts:88-122` `selectCdView` 순수 함수 · `apps/commerce-core/src/lib/customer-flow`·`register_session/lifecycle.ts` 의 `isPostSettlementStale` **(→ M0-1129-F `deriveCdOccupancy` 로 치환 예정)** | **갱신 필요** (M0-1129-F) |
| `CD-OCCUPANCY-STATE` | 전역 — "현재 CD 를 잡은 paid 주문의 라이프사이클" (서버 파생) | **11-29 12:21/25/31** "진행 중/끝남/해제됨" 세 상태 (원장 §확정 규칙 용어) · 서버 단일 원천 (`plans/cd-occupancy-20261129.md` §2.3) `[cd-occ]` · **12-02 Kyu 결정** 윈도 10초 확장 (`decision-cd-thankyou-20261202.md` · 안 A) | 값: `none` (paid 아님) · `in_progress` (entering/first_visit/confirming OR ~~confirmed+earned<5s OR skipped+<5s~~ 대체됨(12-02) → **confirmed/skipped 10초 이내** · in_progress 중 UI 분기: `remaining_ms`>5000 → full(Points earned/Skipped 패널) · ≤5000 → **thanks-only**(이름·포인트 가림 · 감사합니다)) · `finished` (confirmed/skipped **10초** 경과 · `CD_POINTS_EARNED_WINDOW_MS`=`CD_SKIPPED_WINDOW_MS`=10000) · `released` (`cd_released_at` 세팅 · 10초 경과 시 카트 유무 무관 자동 · Q3). POS/CD 공용 응답 필드. | storeport `0bd466bf` (M1-1202-E · R2 · #527) `lifecycle.ts` `CD_POINTS_EARNED_WINDOW_MS`·`CD_SKIPPED_WINDOW_MS`=10000 + `shouldAutoReleaseFinishedOccupantNoCart` (Q3). CD 소비자 (`CD-STATE-FROM-SNAPSHOT` 랭킹) · POS `payment_locked` · `cd_occupant`. | **일치** (storeport #527 R2) |
| `CD-RELEASE-REQUEST` | 서버 — POS 가 "끝나는 순간 놓아 달라" 요청 | **11-29 규칙 1·2** "Hand over → POS Sell · CD 진행 중이면 대기 · 끝나는 순간 초기화" `[cd-occ]` · **12-02 Kyu 결정** 끝나는 시점 = confirmed/skipped **10초** 뒤 (`decision-cd-thankyou-20261202.md`) | `POST /admin/pos/orders/:id/request-cd-release` → `cd_release_requested_at` 세팅. `cd_occupancy_state='finished'` 가 되는 순간(= confirmed/skipped 로부터 ~~5초~~ 대체됨(12-02) → **10초** 뒤) 서버가 `cd_released_at=now` 로 승격 → 다음 폴링에서 next snapshot 승격 또는 Welcome. 카트 없어도 10초 뒤 자동 release (Q3 · `decision-cd-thankyou-q-20261202.md`). | storeport `0bd466bf` (M1-1202-E · R2 · #527) `service.ts:finalizeReleaseRequestsForRegister` branch(3) Q3 자동 release 추가. | **일치** (storeport #527 R2) |
| `CD-THANKYOU` | 우 2/3 · confirmed/skipped 5초 뒤 (thanks-only 상태 · `remaining_ms` ≤5000) | **12-02 Kyu 결정** "Points earned 5초 뒤 이름·포인트 가림 · 감사합니다 5초 · 그 뒤 Welcome/다음 카트" (`decision-cd-thankyou-20261202.md`) · Q-결정 Q1·Q2·Q3 (`decision-cd-thankyou-q-20261202.md`) | 감사합니다 전용 화면 · 이름·포인트 가림 · 5초 표시 · 그 뒤 Welcome(또는 다음 카트 · 서버 released 신호로만). EarnedPanel·SkippedPanel 의 `remaining_ms` ≤5000 → thanks-only 분기. 타이밍: earned/skipped 5초(full) → thanks 5초 → Welcome. Q1: 감사합니다 중 Ask Phone → phone/confirmed_at 리셋 · entering 재진입(in_progress 재진입). | storeport `1fc037c0` (M2-1202-I · R3 · #528) `EarnedPanel.tsx` testID `earned-thanks-only` · `SkippedPanel.tsx` testID `skipped-thanks-only` · `PhoneFlowScreen` `panelRemainingMs` prop · `index.tsx` `earnedThanksOnly`·`skippedThanksOnly` 5s 타이머. | **일치** (storeport #528 R3) |
| `CD-FORCE-RELEASE` | 서버 — 캐셔 초기화 아이콘 즉시 해제 | **11-29 규칙 6** "초기화 아이콘: 상태 무관 즉시 초기화(캐셔 강제 수단). 주문 자체는 건드리지 않음" `[cd-occ]` | `POST /admin/pos/registers/:id/release-cd` → 현재 occupying paid snapshot 에 `cd_released_at=now`. 주문 자체(link_open_until 등) 는 건드리지 않음. | 신설 예정 (M0-1129-F · `apps/commerce-core/src/api/admin/pos/registers/[id]/release-cd/route.ts`). | **새로 필요** (M0-1129-F) |

## 적립 꺼짐 (`CD-LOYALTY-OFF`)

- 결정: Kyu 12-12 17:31 "너 말이 맞아. 적립이 꺼진 매장에서는 번호 입력 요청 자체를 안띄우는게 맞아." (`queue/m2/M2-1212-F.md` · `R093`)
- 상태: **승인됨 · 미구현** · 상세 대사표 = [`plans/loyalty-off-no-phone-20261212.md`](../../plans/loyalty-off-no-phone-20261212.md)
- 지금 스위치는 매장별이 아니라 **브랜드 공통**(`loyalty_settings.enabled`).

| 대상 요소 | 꺼짐일 때 |
|---|---|
| `CD-ENTER-PHONE-BTN` (주문내역 · QRIS) | 버튼을 그리지 않음 (11-29 "QRIS 를 고르는 순간부터 활성"은 켜짐일 때만) |
| `CD-RECEIPT-FULL` → 키패드 | 키패드로 넘어가지 않음 (11-25 17:23 "3초 후 ENTER PHONE"은 켜짐일 때만) |
| 결제 완료 뒤 | 영수증 + Payment complete → 10초 뒤 최초 화면 (오케 기본값 · 12-02 "10초"와 같은 길이) |
| `CD-KEYPAD` · First visit · `CD-CONFIRM` · `CD-EARNED` · `CD-FAILED` · `CD-SKIPPED` | 도달하지 않음 |
| 진행 중에 설정을 끈 경우 | **결정 대기**(Q3 · 권장 = 주문 화면으로 즉시 복귀) |

켜짐일 때 위 요소는 모두 기존 그대로.

## 충돌·미결 목록 (CD)

### ~~충돌 1~~ → 오케 결정(11-26) · relay 계약서 v1.3 폐기됨
- [pos-payment-flow.md](./pos-payment-flow.md) ~~충돌 2~~ 오케 결정 반영 — relay `plans/cd-sync-contract-20261125.md` 폐기 · storeport v1.4 가 정본. **CD 쪽 `actions`/`locked` 필드는 storeport #456(머지 완료 · ce4f6ad) 에서 서버 측 추가됨** → storeport v1.4 §1 `docs/contracts/cd-sync-contract-v1.4.md:12-33`. CD 앱 자체는 변화 없음(POS 가 사용).

### ~~충돌/미결 2~~ → **보존 테스트 항목** · CD 상태가 서버 derive 한 줄에 좌우되는 구조 (M2-1126-J 감사 발견 2)
- M2-1126-J 결론(`plans/phone-status-history-20261126.md` 섹션 4): 서버 쪽 `deriveCustomerFlow` 한 줄 변경이 POS UI 를 조용히 바꾼다 — 구조적 위험.
- 현상태: `cd-screen-selector.ts` 는 순수 함수(검증 가능) · 그 입력을 derive 하는 서버 코드에 UI 영향이 집중.
- **보존 테스트 항목(통합 테스트 필요)**: `POS-HDR-PHONE` — `customer_flow` 입력 항상 존재 조건(production 입력 조건) 통합 테스트 · `customer_flow` 입력 + ① 버튼 노출 + ④ Re-enter + ⑤ Ask again 한 번에 어설션하는 테스트. 다음 라운드에서 추가. _(Kyu 질문 아님 — 기술 판단으로 처리)_

### ~~미결 1~~ → 해결 · `CD-RECEIPT-FORMAT` 매장 데이터 주입 (V3-2)
- 매장명·주소 (#454 f3161c8) · 결제수단·PB1·영수증번호·날짜 (#457) · 캐셔 이름·로고 (#458) — **모두 머지 완료 (b22c2ed · 2026-11-26)**. Kyu 승인 "**POS 영수증 = 손님 영수증**" 유지. _(Kyu 질문 아님)_

### ~~미결 2~~ → 해결 · PB1 세율 **10%**
- 11-25 17:58 `decision-cd-pos-sync-design-20261125.md:21` 의 "앱 라벨 11% vs 금액 10% — Kyu 확인 요청" 는 **11-26 22:03 Kyu "10%야." 로 확정** (`decision-kyu-4q-20261126.md:7`). 손님 화면 폴백 11 제거 M0-1126-P 진행 중 (`queue/m0/M0-1126-P.md:11`). **정본 → [../domain/tax-pb1.md](../domain/tax-pb1.md)**.

### ~~미결 3~~ → 진행 중 PR · V4-1 lingering previous order snapshot
- 11-26 15:40 "Next customer 를 눌렀어 … 기존매출 Order 상세내역이 고객화면에 떴어(불량)" (`decision-cd-pos-sync-v4-20261126.md:6`). storeport #457 (진행 중) 에서 수정 중. _(Kyu 질문 아님)_

## 보존 테스트 목록 (CD)

| 요소 | 자동 검사 1줄 | 기존 테스트 파일 |
|---|---|---|
| `CD-CHIP-ORDERNUM` | 우측 상단 `#N` 1개 노출 · 긴 display_id 미노출 | 없음(?) |
| `CD-ORDER-LIST` | building + flow=none 입력 → `order-list` 패널 + 품목·합계 크기 (실측) | 없음 |
| `CD-ENTER-PHONE-BTN` | tendering + flow=none (cash/card/qris 전부) → `enterPhoneEnabled=true` **+ building + method=qris 도 활성** (11-29 A) | `apps/customer-display/e2e/cd-pos-sync-v4-qris-none.spec.ts` (부분) + `m1-1129-b-qris-skipped-button.spec.ts` (M1-1129-B) |
| `CD-QRIS-QR` | tendering + method=qris + flow=none → `qris-full` + `left-qris-amount` · qr_string 없으면 placeholder | `apps/customer-display/e2e/cd-pos-sync-v4-qris-none.spec.ts` |
| `CD-KEYPAD` | state=entering → `keypad-panel` + 10 키 + ok-button + skip-button | `apps/customer-display/e2e/cd-sync-flow.spec.ts` 부분 |
| `CD-FIRST-VISIT` | state=first_visit → `first-visit-panel` + `continue-button` · `change-number-button` | `apps/customer-display/e2e/cd-sync-flow.spec.ts` 부분 |
| `CD-CONFIRM` | state=confirming → `confirm-panel` + `confirm-yes-button` · 번호/잔액 노출 | `apps/customer-display/e2e/cd-sync-flow.spec.ts` 부분 |
| `CD-EARNED` | state=confirmed + paid → `earned-panel` + `earned-amount` · 5초 뒤 `earned-thanks-only` 분기 | `apps/customer-display/e2e/cd-sync-flow.spec.ts` 부분 (M2-1202-I #528: #12 earned · #13 skipped e2e 추가) |
| `CD-FAILED` | state=confirmed + failed/cancelled → `failed-panel` | 없음 |
| `CD-SKIPPED` | state=skipped → `skipped-panel` + `skipped-enter-phone-button` · 5초 뒤 `skipped-thanks-only` · 그 뒤 Welcome (~~paid: 영수증+재입력 유지~~ 대체됨(12-02)) | `apps/customer-display/e2e/cd-sync-flow.spec.ts` 부분 (M2-1202-I #528: `m1-1129-d-skipped-to-main-transition.spec.ts` 개정) + `m1-1129-b-qris-skipped-button.spec.ts` (M1-1129-B) |
| `CD-THANKYOU` | confirmed/skipped 5초 뒤 `earned-thanks-only` / `skipped-thanks-only` · 5초 뒤 Welcome | `apps/customer-display/e2e/cd-sync-flow.spec.ts` #12(earned)·#13(skipped) (M2-1202-I #528 신규) · `EarnedPanel.test.ts` 순수 로직 6종 (신규) |
| `CD-PAYMENT-COMPLETE` | 결제 완료 직후 `payment-complete-panel` → 3초 뒤 keypad | `apps/customer-display/e2e/cd-pos-sync-v2.spec.ts` (CD-2) |
| `CD-RECEIPT-FULL` | paid + flow=none → `receipt-full` · 3초 뒤 `receipt-then-keypad` | `apps/customer-display/e2e/receipt-done.spec.ts` 부분 |
| `CD-RECEIPT-MINI` | paid + flow 활성 → `left-receipt-mini` + mini-receipt-* 필드 | `apps/customer-display/e2e/receipt-same-as-pos.spec.ts` |
| `CD-RECEIPT-FORMAT` | mini-receipt-store-name ≠ "Store" (실제 매장 이름) · mini-receipt-store-logo 자산 존재 | `storeport/apps/customer-display/e2e/receipt-same-as-pos.spec.ts` (#457/#458 머지 b22c2ed) |
| `CD-LEFT-SCREEN-NAME` | tendering + flow + cash/card → `left-screen-name` | `apps/customer-display/e2e/cd-sync-flow.spec.ts` 부분 |
| `CD-LEFT-REMAINING` | is_split + flow 활성 → `left-remaining` + `left-remaining-amount` | 없음 |
| `CD-STATE-FROM-SNAPSHOT` | 선택기 순수 함수 + production 입력 조건 통합 어설션(= 서버 derive 변경이 UI 를 조용히 바꾸는 것을 막는 테스트) | **없음** (보존 테스트 항목 — 다음 라운드 추가 예정) |
| `CD-OCCUPANCY-STATE` | `deriveCdOccupancy` 단위 테스트 (4 상태 × earned 5s · skipped 5s 경계) + `pickBestSnapshot` 랭킹 변경 어설션 | **없음** (M0-1129-F 라운드에서 신설) |
| `CD-RELEASE-REQUEST` | `request-cd-release` 호출 → `cd_occupancy_state=in_progress` 면 `cd_released_at` 보류 · `finished` 면 즉시 세팅 | **없음** (M0-1129-F) |
| `CD-FORCE-RELEASE` | `release-cd` 호출 → 상태 무관 `cd_released_at=now` · 주문 자체는 건드리지 않음(어설션) | **없음** (M0-1129-F) |
| `CD-SKIPPED` 5초 유지 | paid + skipped → 5초 뒤 영수증 + 재입력 버튼 유지 (Welcome 금지) 어설션 | **없음** (M0-1129-G) |
| `CD-KEYPAD` 20s timeout 삭제 | 입력 중 20s 지나도 자동 skip 호출 **없음** 어설션 | **없음** (M0-1129-G) |

## 대조에서 나온 것 (11-27 · M2-1127-C · storeport#470)

| 요소 | 상태 | 메모 |
|---|---|---|
| `CD-WAITING` (대기 화면 · `waiting-panel`) | 구현에 있음 · **명세에 없었음** | 페어링 전·주문 없을 때의 대기 Splash. 승인 기록 미확인 — Kyu 실기 때 모습 확인 후 요소로 등재 |
| `CD-KEYPAD` 입력창 "08" | ✅ **Kyu 승인 11-27 13:01** "08들어가 있음. (내가 원하던거야) 맞아." | 키패드 입력창에 `08` 이 실제 값으로 미리 들어가고 손님은 뒤 숫자만 누름(`KeypadScreen.tsx:91,106` `"08" + digits`) → 정본 요소로 등재 |
| `CD-CHIP-ORDERNUM` | **복구 ✅** (storeport#470 · d5248b4 · 11-27) | 주문내역 화면도 `#N` 칩(`pos-chip-badge` · 우상단 · 다른 CD 화면과 같은 컴포넌트) · 긴 번호 미노출 · 보존 테스트가 내용 형식(`#` + 1~2자리 · 긴 번호 없음)까지 렌더로 확인. Kyu 실기 확인 남음 |
