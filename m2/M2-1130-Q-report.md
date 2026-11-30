# M2-1130-Q 리포트

정답표 재확인 · 칸 35 · 결정됨 34 · 코드 불일치 0 · 결정 충돌 0 · 미정 1 · 바뀜 칸 17 · 실기 필요 25

## 작업 요약

- 대상: `specs/flows/pos-cd-sync.yaml` (v1.0 → v1.1) + `specs/flows/pos-cd-sync.md`
- 기준 커밋: storeport main `85968530` · fork master `dee2713`
- relay push: `75d59aa87` → main (2026-11-30)

## 바뀐 17칸 근거

| ID | 고친 PR | 핵심 변경 |
|---|---|---|
| PAY-TEND-QRIS-PRE-01 | fork#318 | QRIS 탭 → `payment_qris` 시그널 → lifecycle.ts `:572` `method='qris'` → CD `qris-full+enterPhoneEnabled=true` |
| PAY-PHONE-TYPE-01 | fork#315 | `maskPhonePartial` + `TYPING_TIMEOUT_MS=3000` Dots 애니메이션 |
| PAY-PHONE-EARN-PRE-BUG-01 | storeport#506 | pre-confirm loyalty 계산 fix (service.ts) |
| PAY-PHONE-SKIP-01 | storeport#509 | `keypadTimeoutSec=0` + `SKIPPED_DISMISS_MS=5000` |
| PAY-PHONE-ASKAGAIN-01 | storeport#508 | `KeypadPanel.tsx:45-83` `initialDigits` + `normalizeInitialDigits` |
| PAY-PAID-SKIP-01 | storeport#509 | `index.tsx:383-388` skippedDismissed → paid+none → receipt-full (Welcome 없음) |
| PAY-OCC-EARN-5S-01 | storeport main | `lifecycle.ts:186-190` `deriveCdOccupancy` confirmed_at+5s→finished · `service.ts:1763-1776` `finalizeReleaseRequestsForRegister` |
| PAY-OCC-SKIP-5S-01 | storeport#509 + main | `deriveCdOccupancy` skipped_at+5s→finished + `SKIPPED_DISMISS_MS=5000` |
| PAY-OCC-HANDOVER-PROG-01 | fork#312 | `success/[orderId].tsx:198-204` `onHandOver` → requestCdRelease fire-and-forget + Sell 이동 |
| PAY-OCC-HANDOVER-FIN-01 | fork#312 + storeport | `request-cd-release/route.ts` finished → `cd_released_at=now` 즉시 |
| PAY-OCC-RESET-ICON-01 | fork#312 | `CustomerPhoneStatus.tsx:255-275` `WithResetIcon` RotateCcw 아이콘 |
| PAY-OCC-NEXT-CART-LOCK-01 | fork#312 | `tender-cash/[draftOrderId].tsx:107-115` paymentLocked + `:462-498` Payment 버튼 disabled + `CustomerPhoneStatus.tsx:305-318` 노랑 칩 |
| PAY-OCC-NEXT-CART-UNLOCK-01 | storeport#503 + fork#312 | `finalizeReleaseRequestsForRegister` finished → `cd_released_at` + Payment 버튼 활성 |
| PAY-OCC-CHIP-OTHER-01 | fork#312 | `CustomerPhoneStatus.tsx:305-318` locked → `#N entering…` occupant order num |
| PAY-OCC-CHIP-HANDOVER-01 | fork#312 | `OrderChips.tsx:299-309` `hand_over_pending` → 회색 `#N · Hand over` 칩 |
| PAY-OCC-TIMEOUT-DEL-01 | storeport#509 | `keypad-countdown.ts` `timeoutSec<=0→visible=false` + `lifecycle.ts:97-99` 2분 타이머 삭제 |
| PAY-MISC-NEXT-CUST-DEL-01 | fork#312 | `success/[orderId].tsx` `onNextCustomer` 완전 제거 |

## verify 집계

- auto (10): PAY-TEND-CASH-01, PAY-TEND-CARD-01, PAY-TEND-SPLIT-01, PAY-TEND-QRIS-QR-01, PAY-PAID-FAIL-01, PAY-PHONE-SKIP-01, PAY-OCC-EARN-5S-01, PAY-OCC-SKIP-5S-01, PAY-OCC-TIMEOUT-DEL-01, PAY-PHONE-EARN-PRE-BUG-01
- 실기 필요 (25): 나머지 전부

## 미정 1칸

- `PAY-BUILD-02`: building phase에서 캐셔가 Ask phone 누를 때 CD 가 무엇을 보여줘야 하는지 결정 문서 없음. 결정 필요.

## 다음 허브가 알아야 할 것

1. **PAY-OCC-CHIP-OTHER-01 세부 sub-state 레이블**: 현재 코드는 모든 locked 상태에서 `#N entering…` 고정. 결정 문서는 `입력 중…·Awaiting confirm 등` 복수 레이블을 기대. Kyu 실기에서 판정 필요.
2. **fork#323 (CD 폴링 10s→1s)**: entering_partial 상태에서 폴링 주기 1초로 단축. PAY-PHONE-TYPE-01 의 "0.3s 이내 반영" 목표와 연관. 실기 타이밍 측정 필요.
3. **PAY-BUILD-02 결정 미정**: building phase phone entry 허용 여부 Kyu 판정 없음. 현재 POS 에서 Cart/Checkout 화면 Ask phone 버튼이 tendering 아닌 상태에서도 보임. 1칸 추가 결정 필요.
4. **실기 필요 25칸**: 모두 Playwright 또는 실물 기기 테스트 대상. 가장 우선순위 높은 것: PAY-OCC-EARN-5S-01 (5초 타이밍), PAY-OCC-NEXT-CART-UNLOCK-01 (Payment 잠금 해제), PAY-TEND-QRIS-PRE-01 (QRIS Enter phone 활성 타이밍).
5. **fork master(dee2713) = PR#312+315+318+319+320+323 모두 반영됨**. storeport main(85968530) = PR#503+506+507+508+509+512 모두 반영됨. 다음 storeport merge 전까지 이 커밋이 기준.
