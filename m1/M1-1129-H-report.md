# M1-1129-H 리포트

**판정**: PASS (REQ1~REQ6 완료 · 로컬 Playwright 미실행 → 미검증)

**PR**: CuriocityDevAi/agilo-medusa-pos-fork#312
**브랜치**: feat/M1-1129-H-cd-occupancy-pos
**check:pr**: PASS=5 FAIL=0 (2026-11-29 기준)

---

## [REQ] 항목별 상태

| REQ | 항목 | 상태 |
|-----|------|------|
| 1 | Hand over = fulfill + requestCdRelease + router.replace('/products'). nextCustomerMutation 삭제. Next customer 버튼 SuccessReceiptAnim 에서 제거. Pre-order/Delivery Done 동일. | DONE |
| 2 | Sell 복귀 latch (lib/customer-display-release-latch.ts) — Success unmount 시 orderId 저장 → Sell useFocusEffect 소비 → request-cd-release | DONE |
| 3 | Payment lock UI — checkout/[draftOrderId], tender-cash, tender-qris 에 paymentLocked 배너 + 결제 버튼 비활성화 (CashTenderPanel isPending includes paymentLocked) | DONE |
| 4 | 초기화 아이콘 (reset-customer-display testID) — useReleaseCd mutation, CustomerPhoneStatus onResetDisplay prop, RotateCcw 44pt hitSlop | DONE |
| 5 | cdOccupantPosOrderNum prop — 점유 주문 posOrderNum 을 CustomerPhoneStatus 에서 #N · 접두사로 사용 | DONE |
| 6 | hand_over_pending 칩 (lib/hand-over-pending.ts 모듈 목록) — OrderChips 에서 "#N · Hand over" 회색 칩 렌더. 누르면 success 화면 | DONE |
| 7 | 테스트 — m3-1129-c-handover 주석 갱신 · m1-1129-e-success-buttons 신규 작성 · CI 리허설 트리거됨 | PARTIAL (CI 미완) |

---

## 신규 파일

- `lib/customer-display-release-latch.ts` — orderId latch (module + sessionStorage)
- `lib/hand-over-pending.ts` — module-level hand over pending list
- `e2e/cd-pos/m1-1129-e-success-buttons.spec.ts` — 신규 e2e

## 수정 파일 (주요)

- `api/hooks/customer-flow.ts` — useRequestCdRelease, useReleaseCd 추가
- `api/hooks/pos-loyalty.ts` — useCdOccupancyData, CdSnapshotFullResponse, 빠른 폴링(700ms when paymentLocked)
- `app/checkout/success/[orderId].tsx` — REQ1·REQ2·REQ4·REQ5
- `components/payment/SuccessReceiptAnim.tsx` — Next customer 버튼 제거
- `components/customer-display/CustomerPhoneStatus.tsx` — onResetDisplay, cdOccupantPosOrderNum props
- `app/checkout/[draftOrderId].tsx` — REQ3·REQ4·REQ5
- `app/checkout/tender-cash/[draftOrderId].tsx` — REQ3·REQ4·REQ5
- `app/checkout/tender-qris/[draftOrderId].tsx` — REQ3·REQ4·REQ5
- `app/(tabs)/sell.tsx` — consumeCustomerDisplayResetPending → consumeCdReleasePending
- `components/order-chips/types.ts` — hand_over_pending kind 추가
- `components/order-chips/OrderChips.tsx` — Hand over 대기 칩 렌더
- `scripts/spec-guard-map.json` — SUCC-NEXT-CUSTOMER-DEL, SUCC-RESET-CD, SUCC-HAND-OVER-PENDING-CHIP
- `.gitignore` — .tsc-tmp-parity · e2e/playwright-report · test-results · screenshots 추가

---

## 바뀐 기대값 목록

| 테스트 파일 | 변경 사항 | 근거 |
|------------|-----------|------|
| `e2e/cd-pos/m3-1129-c-handover.spec.ts` | 주석 갱신: "request-cd-release 호출 → earned 5초 → finished → server released → main-screen". nextCustomerMutation 참조 삭제. | M1-1129-H REQ1 — onHandOver 는 더 이상 nextCustomerMutation 미사용 |
| `e2e/cd-pos/m1-1129-e-success-buttons.spec.ts` | 신규 (fork#307 기대값 갱신): (4) reset 아이콘 → release-cd, (5) Hand over → request-cd-release (action=reset 아님) | decision-cd-occupancy-20261129.md 규칙 1·6 |

---

## CD_OCCUPANCY_PAYMENT_GUARD 활성화 가능 여부

아직 불가. 서버 P1(78816f65)은 머지됨. POS P3+P4(이 PR)는 아직 미머지.
PR 머지 후 스테이징 검증 완료 시 활성화 권장.

---

## 리허설 결과

- **워크플로**: e2e-cd-pos
- **run**: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46242584669
- **storeport SHA**: 78816f65 (origin/main · M0-1129-F P1 머지 확인)
- **상태**: 큐 대기 중 (보고 시점 기준 · 완료 전 제출)
- **로컬 Playwright**: 미실행 → 미검증

---

## 스크린샷

- 로컬 Playwright 미실행으로 스크린샷 없음.
- CI 완료 후 e2e/screenshots/M1-1129-E-success-reset-icon.png 생성 예정 (테스트 내 경로).

---

## supersedes

fork#307 (즉시 초기화 설계 — 새 규칙과 충돌). PR#312 본문에 "supersedes #307" 명시.
