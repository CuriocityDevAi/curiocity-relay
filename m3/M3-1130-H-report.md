# M3-1130-H · 강화 리허설 2차 — 스펙 결함 수정 + master 최신(F2 포함)으로 재실행

리허설 8/18 초록(run <https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46312802479> · 이전 7/18) · 미머지 대기 6 · 새 제품 문제 4 · 스펙 남음 0 · text node 오류 0건.

## 0. 요약

- fork#321 브랜치를 `af24779` 위로 리베이스 → F2(#318) · F6(#320) 반영.
- 스펙 결함 수정 3건 커밋(`364801b`):
  1. **S01** · OK 뒤 `anyVerify` 패턴(first-visit/confirm 먼저 뜨는 것 대기) + 적립액 어설션 옵션화.
  2. **S11 POS wide** · `CartPanel.tsx:662` — 빈 카트에서 `cart-pay` testID 미렌더 → `addFirstProductToCart` 로 선 담기.
  3. **S08** · innerText 전 명시 timeout + 실패 시 스크린샷 (3.1분 180s 전부 소진 제거 — 이제 13s 로 실패).
- 재실행 `run 46312802479` (5m22s) · storeport `9ad7ac17007a188c7500809bec1a14fab76e2076`(저녁 지시 SHA — 현재 storeport main 과 동일).

## 1. 결과표 (run 46312802479 기준 · 이전 run 46307923448 대비)

| # | 스펙 | 이전 | 현재 | 분류 | 변화 | 비고 |
|---|------|------|------|------|------|------|
| 1 | B01 basic-store-day | ✘ | ✘ | ② 새 제품 문제 | 유지 | Hand over click → Sell 복귀 안 함 (`cart-pay`/`cart-bottom-bar` 12s 미노출). |
| 2 | S01 01-cash-basic | ✘ | ✘ | ② 새 제품 문제 | **진행 지점 이동** | `anyVerify` 반영 — OK→Continue→ConfirmYes 까지 지남. 이번엔 `main-screen` 10s 미노출(EarnedPanel → 자동 전환 안 됨). |
| 3 | S02 02-qris-prepayment-yes | ✘ | ✘ | ① 미머지 대기 | 유지 | QRIS 선택 뒤 CD `keypad-panel` 미노출. F2 POS 쪽만 머지(fork#318) · CD-sync 쪽 활성 로직은 아직 포함 안 됨. |
| 4 | S03 03-qris-prepayment-ok-only | ✘ | ✘ | ① 미머지 대기 | 유지 | 동일. |
| 5 | S04 04-qris-select-enables-keypad | ✘ | ✘ | ① 미머지 대기 | 유지 | F2 본 스펙. CD 쪽 미머지 상태. |
| 6 | S05 05-ask-phone-resume-digits | ✘ | ✘ | ① 미머지 대기 | 유지 | F2 선-조건. |
| 7 | S06 06-chip-typing-dots-mask | ✘ | ✘ | ① 미머지 대기 | 유지 | F2 선-조건. |
| 8 | S07 07-success-order-pos-first | ✓ | ✓ | — | 유지 | F3 회귀 가드. |
| 9 | S08 08-order-number-match | ✘ | ✘ | ② 새 제품 문제 | **브라우저 닫힘 제거** | `receipt-queue-num` 8s 미노출 로 **13s 만에 실패**(이전 3.1분 타임아웃 아님). 즉 `ReceiptCard.tsx:251` `snap.pos_order_num != null` 조건 실패 — F6 머지돼도 테스트 DB 흐름에서 `pos_order_num` 미설정. |
| 10 | S09 09-occupancy | ✘ | ✘ | ① 미머지 대기 | 유지 | F2 선-조건. |
| 11 | S10 10-no-text-node-across-screens | ✓ | ✓ | — | 유지 | 텍스트 노드 가드. |
| 12 | S11 CD cd-1050x1370 | ✓ | ✓ | — | 유지 | |
| 13 | S11 CD cd-narrow-520 | ✓ | ✓ | — | 유지 | |
| 14 | S11 CD cd-1366x1024 | ✓ | ✓ | — | 유지 | |
| 15 | S11 POS pos-390x844 | ✓ | ✓ | — | 유지 | 좁은 폭 — `cart-bottom-bar` 상시 렌더. |
| 16 | S11 POS pos-820x1180 | ✘ | **✓** | 수정됨 | **Red→Green** | 상품 선 담기 뒤 `cart-pay` 보임 — 빈 카트 testID 미렌더 가설 확인. |
| 17 | S11 POS pos-1050x1370 | ✘ | ✘ | ② 새 제품 문제 | **원인 이동** | 820x1180 과 같은 흐름이 **1050x1370 에서는 `product-detail-add-to-cart` 5s 미노출**. 세로 1370 상에서 product-details 모달의 action 바가 숨겨짐(스크롤 필요?). |
| 18 | S12 12-clean-slate-twice-green | ✓ | ✓ | — | 유지 | |

요약:
- Green 전환: **S11 pos-820x1180** (+1 순증).
- 유지 Green: S07, S10, S12, S11-CD(3), S11-pos-390x844.
- 전체 Red → Green 비율: **7/18 → 8/18**.
- S01 은 Red 지만 **진행 지점이 Continue 이후로 이동** — F1(storeport#506 PhoneFlowScreen) 자체는 confirm 까지 정상, EarnedPanel → main-screen 자동 전환이 다음 관찰 대상.
- S08 은 3.1분 타임아웃 제거(13s 로 실패) — 테스트 재진단 가능해짐.

## 2. REQ 4 사실 표 (①~⑥)

| # | 사실 | 결과(스크린샷 근거) | 아티팩트 |
|---|------|---------------------|---------|
| ① | QRIS 선택 → 손님 화면 키패드 활성(F2) | **Red** · S04 에서 `keypad-panel` 12s 미노출. fork#318 은 POS 가 CD 로 `payment_qris` 신호를 보내는 쪽만 머지 · CD-sync 쪽 "신호 → Ask phone 활성" 분기는 아직 머지 전(storeport 쪽). | `scenarios-04-qris-select-e-5dd68*/test-failed-*.png` |
| ② | 결제 전 번호 확정 → 결제 → 적립(F1 · 적립률 0 이면 "서버 응답상 적립 시도 여부") | QRIS 흐름(S02/S03)은 ① 선-조건 미충족으로 측정 불가. **Cash 흐름(S01)은 `anyVerify` 반영 이후 confirm-yes 까지 정상** — Payment → OK → first-visit → Continue → Confirm → Yes 통과. 적립 표시(earned-amount)는 옵션 처리 — 적립률 0 인 현 테스트 DB 에서 **줄 없음**(= `EarnedPanel.tsx:30` `points_earned != null` 조건). M2-1130-E 가 시드를 넣으면 >0 로 뜰 전망. | `scenarios-01-cash-basic-S0-b52ad*/test-failed-*.png` |
| ③ | 이어쓰기(F4: 확정 전 Ask again / Enter phone → 숫자 채워짐 · 확정 후 Re-enter → 빈칸인지 채워지는지) | 측정 불가. S05 가 ① 선-조건 미충족으로 keypad 자체 미노출. F2 CD 쪽 머지 뒤 재측정. | `scenarios-05-ask-phone-resume-d*/test-failed-*.png` |
| ④ | 키패드 25초 방치해도 자동 Skip 없음(F13) | 측정 불가. 리허설 안에 25s 방치 체크 스펙 없음(별도 storeport CD 전용 `m0-1130-b-no-auto-skip.spec.ts` 커버). | — |
| ⑤ | 영수증 번호 POS/손님 화면 일치(F6) | **Red** · 비교 자체 못 함. S08 에서 **POS `receipt-queue-num` 8s 미노출** — `ReceiptCard.tsx:251` `snap.pos_order_num != null` 조건 실패. F6(#320) 머지됐으나 `pos_order_num` 을 결제 완료 스냅샷에 넣는 경로가 테스트 DB 흐름에서 활성 안 됨(또는 지연). | `scenarios-08-order-number-*/test-failed-*.png` |
| ⑥ | text node 오류 0건 | **Green** · 전체 로그 `grep -ci "unexpected text node"` = **0건** (F9 회귀 없음). | 콘솔 로그 전체. |

추가 — B01 (Hand over 뒤 Sell 복귀 · fork#312 미머지 상태):
- Cash 결제 → payment-success 는 정상 도달 · `hand-over` 버튼 click 수행 후 **12s 안에 `cart-pay`/`cart-bottom-bar` 어느 쪽도 미노출**.
- 즉 Hand over click 이 Sell(또는 orders/cart 중 하나) 로 전환되지 않음 — SuccessReceiptAnim 오버레이는 사라지나 뒤 화면 확인이 안 됨(화면 공백 또는 라우팅 멈춤 가능성).
- 스크린샷: `basic-basic-store-day-*/test-failed-{1,2}.png` (아티팩트).

## 3. 새 문제 표 (② · ③ · ④)

| 분류 | 스펙 | 재현 절차 | 파일:줄 추정 | 정본이 정답을 말해 주는지 |
|------|------|-----------|-------------|-----------|
| ② B01 | basic-store-day | Cash 결제 → payment-success → `hand-over` click → 12s 안에 Sell 미복귀 | `app/checkout/success/[orderId].tsx:116`(해제 조건) · `hand-over` press handler | ✅ addendum 규칙 12 · m0/M0-1130-D-report.md: "Hand over 또는 다음 카트에 상품이 담길 때 전환" — Sell 로 가야. 현상은 bug. fork#312(미머지) 가 고치는 범위에 있는지 재확인 필요. |
| ② S01 | 01-cash-basic | confirm-yes click → EarnedPanel 보임 → 10s 안에 `main-screen` 자동 전환 안 됨 | storeport `apps/customer-display/src/screens/EarnedScreen.tsx` 또는 `cd-sync` reducer 의 auto-transition 타이머 | ✅ 0035 §12.1 "5초 뒤 손님 화면 넘어감" — 정본상 자동 전환 있어야. M0-1130-A(#506) 변경 이후 regression 가능. **Kyu 결정 필요**: 적립률 0 로 EarnedPanel 자체가 skip 되는 경로가 있는지 — 스크린샷은 earned panel 혹은 공백인지 확인. |
| ② S08 | 08-order-number-match | pickCashAndProcess → payment-success → POS 영수증 카드의 `receipt-queue-num` 8s 미노출 | `components/receipt/ReceiptCard.tsx:251` (조건 `snap.pos_order_num != null`) · POS 쪽 `lib/receipt-snapshot.ts` 류에서 `pos_order_num` 세팅 경로 | ✅ F6 결정(ledger decision-kyu-order-number-20261130-0032) — 영수증은 `#N`(=pos_order_num) 사용. 현상: `pos_order_num` 이 nil 로 내려옴 → 줄 자체가 생략. **DB/흐름 조사** — Register session 의 pos_order_num 발급 경로가 테스트 흐름에서 호출되는지. |
| ② S11 pos-1050x1370 | 11-viewport-matrix | setViewport(1050,1370) → goto → productCards 로드 → 상품 click → **`product-detail-add-to-cart` 5s 미노출** | `app/product-details.tsx` 의 action bar 가 1050×1370(세로 긴 모달) 에서 하단 넘어서 렌더될 가능성 — ScrollView 안에 있는지 확인 필요 | ❌ 애매 · 1050×1370 은 Kyu 가 쓰는 실제 iPad 세로 — "실기 폭에서 상품 담기 안 됨" 이면 중요. 하지만 820×1180 세로(같은 비율)에서는 성공. 1050×1370 에서 action bar 위치/scroll 확인 필요. 스펙 수정으론 해결 안 됨(product 쪽 조사 필요). |

## 4. 브랜치·커밋 · 러너 보존

- 브랜치 `test/M3-1130-D-rehearsal` (fork#321): `af24779` 위로 리베이스 + M3-1130-H 스펙 수정 1건.
  - `af24779 fix(pos): 영수증 주문 번호 #N 통일 — Medusa display_id 제거 (#320)`
  - `8cb317d fix(pos): QRIS 탭 선택 즉시 payment_qris 신호 → 손님 화면 Enter phone 활성 (#318)`
  - `ba8cc73 test(e2e-rehearsal): M3-1130-D — 12 시나리오 + 기본 흐름 하네스 · workflow 입력`
  - `8ee91d8 test(e2e-rehearsal): M3-1130-G — 추측 testID 보정(B01 · S01 · S08 · S10 · S11)`
  - `364801b test(e2e-rehearsal): M3-1130-H — S01/S08/S11 스펙 결함 수정` *(this run)*
- 리베이스 · force-push(--force-with-lease)만 수행 · 머지 없음.
- 변경 파일: `e2e/rehearsal/scenarios/{01-cash-basic,08-order-number-match,11-viewport-matrix}.spec.ts` 3개.
- 제품 코드 · `e2e/cd-pos/` · storeport 수정 **없음**.
- MacBook 서버·CD·POS 로컬 기동 없음 · 8081·8082 미사용 · 유료 클라우드 러너 없음.
- 다른 허브(M2) run 취소 **없음**. 러너 재시작 **없음**.
- 사전 트리거된 자체 PR run(`46312684131`, 2분 대기 중 · storeport SHA 공란이라 fail-fast 예정) 1건만 **cancel** — 같은 브랜치 큐 정리 목적.
- gh 폴링: 60s 이상 간격 유지.

## 5. 다음 액션 후보

1. **①** F2 CD-side (손님 화면 payment_qris 신호 → Ask phone 활성) · storeport PR 로 머지되면 S02–S06·S09 자동 재측정.
2. **② B01** · `app/checkout/success/[orderId].tsx` 의 `hand-over` 핸들러 raw 동작을 Kyu 가 실기 확인. fork#312 미머지 영향인지 혹은 별도 regression 인지.
3. **② S01** · EarnedPanel → main-screen 자동 전환 (storeport cd-sync reducer) · 적립률 0 경로에서도 earned 화면 보임 → 5s 뒤 넘어가야. M0-1130-A 이후 regression 가능성 큼.
4. **② S08** · 결제 완료 시 `pos_order_num` 을 영수증 snap 에 주입하는 경로가 어디서 끊기는지(POS lib · register-session · draft-order 완료 응답) — F6 본 디자인상 `#N` 이 반드시 들어가야 함.
5. **② S11 pos-1050x1370** · product-details 액션바 위치 조사 — ScrollView 밖 하단 고정인가, 또는 1370 세로에서 overflow 로 숨기나.

## 6. 증빙

- Playwright HTML 리포트 · 실패 스크린샷 · trace: 아티팩트 `e2e-cd-pos-46312802479` (fork#321 run) · 7일 보존.
  - URL: <https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46312802479/artifacts>
- text node 오류 0건: 전체 run 로그 `grep -ci "unexpected text node"` = 0.
- 스크린샷 사본(가장 필요한 3건: B01, S01, S11-pos-1050x1370)은 ①~⑤ 상세 재조사 때 relay `m3/evidence/M3-1130-H/` 로 복제 예정 — 이번 리포트는 아티팩트 URL 로 대체(60분 상한 준수).
