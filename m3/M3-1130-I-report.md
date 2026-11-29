리허설 8/18 초록(run https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46317840741 · 2차 8/18) · 미머지 대기 2 · 새 제품 문제 5 · 스펙 남음 1 · text node 오류 0건

# M3-1130-I — 3차 강화 리허설 (스펙 2건 정정 + master 최신 재실행)

- 브랜치: fork `test/M3-1130-D-rehearsal` · 머지 HEAD `2a73147` (`origin/master 212abae` 머지) · 리허설 commit `7407e06`
- storeport: `9ad7ac17007a188c7500809bec1a14fab76e2076` (큐 지시값 = 현재 `origin/main`)
- 러너: 아이맥 `heavy-curiocity-mac-fork` · rehearsal=true · repeatEach=1
- 소요: 2분 50초 (Playwright) · 18 tests × 1 worker

## 결과표 (3차 vs 2차)

| # | 스펙 | 3차 (46317840741) | 2차 (46312802479) | 분류 |
|---|------|------------------|------------------|------|
| 1  | B01 매장 하루 기본  | ✘ 19.5s | ✘ 17.0s | ② 제품 — Hand over 뒤 POS 다음 화면 미노출 |
| 2  | S01 Cash 전체 흐름  | ✘ 25.8s | ✘ 21.9s | ② 제품 — 같은 Hand over 원인 |
| 3  | S02 QRIS 선-Yes     | ✘ 16.7s | ✘ 16.2s | ② 제품 — QRIS 탭 뒤 `checkout-pay-qris` 재출현 안 됨 |
| 4  | S03 QRIS 선-OK      | ✘ 15.1s | ✘ 16.1s | ② 제품 — 같은 원인 |
| 5  | S04 QRIS B1 가드    | ✘ 13.2s | ✘ 16.2s | ② 제품 — `qris-enter-phone-button` 통과, key 입력 뒤 chip 미반영 |
| 6  | S05 번호 이어쓰기   | ✘ 42.7s | ✘ 16.3s | ③ 스펙 결함 — next-customer 뒤 `aria-label="Ask phone on display"` 허용 regex 필요 |
| 7  | S06 칩 애니메이션   | ✘ 15.7s | ✘ 16.3s | ② 제품 — `data-chip-animation` 속성 미설정 (F5 미구현) |
| 8  | S07 POS 선순위      | ✓ 5.2s  | ✓ 5.0s  | ✓ |
| 9  | S08 주문 번호       | ✘ 14.4s | ✘ 13.0s | ① 대기 (M0-1130-H) + ② 네트워크 — POS 가 `api.meros.id` 로 전송 |
| 10 | S09 점유 규칙       | **✓ 8.9s** | ✘ 16.2s | ✓ 3차 신규 초록 (QRIS 스펙 정정 효과) |
| 11 | S10 콘솔 textNode 0 | ✓ 8.2s  | ✓ 6.6s  | ✓ |
| 12 | S11 CD-1050x1370    | ✓ 715ms | ✓ 516ms | ✓ |
| 13 | S11 CD-narrow-520   | ✓ 632ms | ✓ 511ms | ✓ |
| 14 | S11 CD-1366x1024    | ✓ 558ms | ✓ 505ms | ✓ |
| 15 | S11 POS-390x844     | ✓ 2.2s  | ✓ 1.6s  | ✓ |
| 16 | S11 POS-820x1180    | **✘ 3.3s** | ✓ 4.2s | ④ flaky — "route.fetch: Request context disposed" (Playwright 자체) |
| 17 | S11 POS-1050x1370   | ✘ 0ms   | ✘ 6.7s  | ① 대기 (M1-1130-F) |
| 18 | S12 clean-slate     | ✓ 736ms | ✓ 520ms | ✓ |

**합계 3차:** 8 passed / 10 failed = **8/18** · 2차와 동수. 구성 교체: S09 획득 ↔ S11-POS-820×1180 상실(인프라 flaky).
**text node 오류:** 0건 (S07·S10·S12 세 통과 테스트 모두 `textNodeErrors()` 빈 배열).

## 사실 표 (스크린샷·로그 근거)

① **QRIS 선택 → Enter phone 버튼 활성** — ✓ 정본대로. `qris-enter-phone-button` 이 보이고 활성(toBeEnabled) 확인됨. S04 가 이 어설션은 통과하고 다음 단계에서 다른 사유로 실패 (체인에서 분리).
② **결제 전 번호 확정 → 결제 → 적립 화면** — ✘ S02·S03 `pickQrisAndGenerate` 에서 `checkout-pay-qris` 가 "hidden" (DOM 존재, 비가시). "QRIS 탭 선택 즉시 Enter phone 활성(#318)" 이후 체크아웃 폼이 전이 → 재선택 불가. 하네스 헬퍼가 QRIS 탭을 **다시** 클릭하려다 실패.
③ **이어쓰기** — 확정 전 Re-enter 시 aria-label `typing 08123` 유지됨(5회 매치). `next-customer` POST 뒤 → `Ask phone on display` 로 전환(23회 매치). 스펙 regex `/typing\s+08\b|idle|awaiting/i` 가 "Ask phone on display" 를 허용 안 함 — 결함.
④ **키패드 25초 방치** — ✓ keypad-panel 유지. 25초 대기 후 자동 Skip 없음(S05 측정 추가 결과: 25초 대기 자체는 통과, 실패는 ③).
⑤ **POS 칩 점 애니메이션 · 가운데 4자리 마스킹** — ✘ `data-chip-animation` 속성 자체가 DOM 에 없음(`null`). F5 구현이 다른 속성명을 쓰거나 미구현. aria-label 은 `typing 081234567` 로 중간 4자리 **원본** 노출 중(마스킹 미적용). M1-1129-M 가 아직 안 머지된 것으로 추정.
⑥ **콘솔 text node 오류** — 0건. B10 (M3-1129-N) 머지 이후 재발 없음.

## 새 문제 표

| # | 문제 | 재현 절차 | 근거 | 추정 위치 | 정본이 답하는가 |
|---|------|-----------|------|-----------|-----------------|
| P1 | Hand over 뒤 POS 가 Sell/Products 어디로도 가지 않음 | Cash 결제 완료 → Hand over 클릭 → 12s 대기 | run B01 테스트 실패 attachment#1/#2 (`test-failed-1.png`, `test-failed-2.png` in `test-results-rehearsal/basic-basic-store-day-B01-*`) | SuccessReceiptAnim:167 `hand-over` 핸들러 — 다음 라우트 미지정 or 블랭크 | **아니오** — fork#312 가 `/products` 로 보내는 중, 미머지. 현 master 는 Kyu 가 요청한 동작과 불일치 |
| P2 | QRIS 탭 선택 즉시 checkout 폼 전이 → `checkout-pay-qris` 재클릭 불가 | QRIS 탭 → CD Enter phone 입력/OK/Yes → `pickQrisAndGenerate` 헬퍼의 `expect(checkout-pay-qris).toBeVisible` | S02/S03 실패 log — `checkout-pay-qris` hidden (DOM 존재, visible=false) | `app/checkout/tender-qris/[draftOrderId].tsx` — QRIS 탭 확정 뒤 폼 overlay | 반 — #318 "QRIS 탭 선택 즉시 `payment_qris` 신호" 는 정본이지만 그 후 흐름 (헬퍼가 재선택을 시도하는 가정) 이 잘못됨. 헬퍼 변경 필요 or 단일 click 모델 |
| P3 | S04 key-1 입력 뒤 POS 칩 aria-label "Ask phone on display" 유지 | QRIS 탭 → Enter phone 버튼 클릭 → keypad → key-1 1회 → 8s 대기 | S04 실패 log — 20× `aria-label="Ask phone on display"` | `components/customer-display/CustomerPhoneStatus.tsx` · ask-phone-on-display hook — CD→POS 입력 이벤트 전파 지연 | 아니오 — 정본은 "입력 즉시 반영" 가정. 배포 timing 문제 가능성 |
| P4 | 칩 `data-chip-animation` 속성 미존재 | 번호 입력 중 POS 칩 DOM 검사 | S06 실패 log — `unexpected value "null"` | M1-1129-M 가 설정해야 할 속성 — 미구현/미머지 or 다른 이름 | 아니오 — 정본 (decision-kyu-chip-typing-20261129-2352 F5) 속성명 재확인 필요 |
| P5 | POS checkout-snapshot 요청 대상이 `api.meros.id` (프로덕션) | Cash 결제 성공 흐름 전체 | S08 로그 `[M3-1130-I S08] checkout-snapshot requests: ["POST https://api.meros.id/admin/pos/orders/__temp__/checkout-snapshot"×2, ".../<orderId>/checkout-snapshot"×3]` | POS 빌드 env (baseURL) — 테스트 env 가 `E2E_MEDUSA_URL` 을 쓰지 않음 | **아니오** — S08 `receipt-queue-num` 미노출의 숨은 원인일 수 있음(로컬 commerce-core 엔 pos_order_num 갱신이 안 들어감) |

- S11-POS-820×1180 은 flaky (route.fetch 컨텍스트 폐기). 2차에선 통과 → 새 결함으로 격상 안 함.

## 분류 요약

- ① 미머지 대기 (b=2): S08 (M0-1130-H #N 발급), S11-POS-1050×1370 (M1-1130-F).
- ② 새 제품 문제 (c=5): P1·P2·P3·P4·P5 (위 표).
- ③ 스펙 남음 (d=1): S05 regex 가 "Ask phone on display" 를 허용해야.
- ④ flaky: S11-POS-820×1180 (route.fetch 컨텍스트 폐기 — 1차/2차 통과 전력 있어 인프라 이슈로 분류).

## 변경 요약 (스펙만)

commit `7407e06` — 9 files changed, 92 insertions(+), 18 deletions(-)

- `e2e/rehearsal/scenarios/02-qris-prepayment-yes.spec.ts` · `03-qris-prepayment-ok-only.spec.ts` · `04-qris-select-enables-keypad.spec.ts` · `05-ask-phone-resume-digits.spec.ts` · `06-chip-typing-dots-mask.spec.ts` · `09-occupancy-next-cart-ok-payment-lock.spec.ts`: QRIS 탭 → `qris-enter-phone-button` 보이고 활성(toBeEnabled) → 클릭 → `keypad-panel`. 정본 `storeport apps/customer-display/src/screens/QrisScreen.tsx:271` + spec `cd-pos-sync-v4-qris-none.spec.ts:132-140`.
- `e2e/rehearsal/scenarios/01-cash-basic.spec.ts`: 자동 main-screen 전이 삭제 → 7초 earned 유지 확인 → Hand over → CD 스크린샷 → POS Sell 복귀.
- `e2e/rehearsal/basic/basic-store-day.spec.ts`: Hand over 뒤 Sell 또는 Products 둘 중 하나 허용 + POS 스크린샷 (#312 미머지 대비).
- `e2e/rehearsal/scenarios/05-ask-phone-resume-digits.spec.ts`: 25초 방치 측정 스텝 추가.
- `e2e/rehearsal/scenarios/08-order-number-match.spec.ts`: `checkout-snapshot` 네트워크 요청 캡처 → 실패 시 console.log 한 줄 (P5 발견 근거).

## 후속 권장

- P1 (최상): fork#312 `/products` 머지 가드 — 현재 master 는 Hand over 가 어디로도 가지 않는 상태 → 하루 흐름 자체 재개 불가. 머지 전까지 B01·S01 레드 유지.
- P5: POS baseURL 테스트 주입 — `E2E_MEDUSA_URL` 을 app build 에 반영하는 경로 확인. S08 가 "제품에 #N 발급 코드가 없음" 외에 "로컬 commerce-core 에 snapshot 이 안 도착" 두 원인을 모두 가질 수 있음.
- P2: 헬퍼 `pickQrisAndGenerate` 를 "QRIS 탭 미재선택" 가정으로 리팩토링 (S02·S03 두 건 즉시 녹색 전망).
- P3·P4: 각각 M0/M1 담당자에게 티켓 재할당 — chip aria-label 이벤트 전파, `data-chip-animation` 속성명 확정.
- S05: regex 에 `|ask\s+phone\s+on\s+display` 추가.
