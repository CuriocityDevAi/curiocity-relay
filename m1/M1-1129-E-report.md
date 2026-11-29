# M1-1129-E · PARTIAL — 결제 완료 화면 버튼 정리 (Next customer 삭제 · Reset-CD 아이콘 · Sell 자동 reset)

PR
- fork: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/307 — `feat/M1-1129-E-success-buttons` (base master · d0501a9)
- relay docs: https://github.com/CuriocityDevAi/curiocity-relay/pull/85 — `docs/M1-1129-E-success-buttons`

머지 금지 · 리허설 run URL 결과는 "미검증(실행 중)" (아래 §5 참조).

---

## 항목별 결과

### 1. Next customer 버튼 삭제 · Takeaway=Hand over · Pre-order/Delivery=Done ✅

**master 빨강**: `SuccessReceiptAnim.tsx` 하단 `testID="next-customer-footer"` + `testID="next-customer"` 존재(0f-301d0501a9). `e2e/flows/M0-1123-E-checkout.spec.ts:138-141` 가 `next-customer-footer` 를 어설트.

**브랜치 초록** (commit d3f904b):
- `components/payment/SuccessReceiptAnim.tsx` 하단 footer 블록·`onNextCustomer` prop 삭제. Takeaway 는 Hand over 한 버튼만 큰 버튼, Pre-order/Delivery 는 기존 `onDone` 버튼(DISPATCH_HINT + Done) 그대로.
- `app/checkout/success/[orderId].tsx`: SuccessReceiptAnim 에 `onNextCustomer` prop 미전달. (fork#303 로 추가된 `onHandOver` 안의 CD reset 로직은 그대로 — Takeaway Hand over 는 fulfill 뒤 CD 도 자동 Welcome.)
- 어설션: spec-guard `[SUCC-NEXT-CUSTOMER-DEL] SuccessReceiptAnim.tsx 에 testID="next-customer" 미존재` + `onNextCustomer prop 미존재` (scripts/spec-guard-pos-playwright.mjs).
- 단위 테스트 REQ 2 블록(`__tests__/m2-1119-s-pos-slip-fixes.test.ts`) 를 부재 assert 로 갱신(vitest 1250 PASS).

스샷: 없음 (실기 브라우저 미실행). 리허설 run 의 `e2e/screenshots/M1-1129-E-success-reset-icon.png` 가 Takeaway success 화면 — 하단 footer 없음을 시각 증명 예정.

### 2. POS 가 Sell 로 돌아오면 CD 자동 reset (Done · 뒤로가기 · 탭바 Sell · View order→Done→Sell) ✅

**master 빨강**: `app/(tabs)/sell.tsx` `useFocusEffect` 는 `setPosScreenHint(null)` + `reconcileDraftOrderList` 만. `app/(tabs)/products.tsx` 는 `setPosScreenHint(null)` 만. CD reset 호출 경로는 결제 완료 화면의 Next customer / Hand over 안쪽에만 있었음.

**브랜치 초록**:
- `app/(tabs)/sell.tsx:90-109` · `app/(tabs)/products.tsx:82-96` 의 `useFocusEffect` 안에서 `flowAction.mutateAsync({ action: 'reset', stock_location_id, register_session_id })` 호출(.catch(()=>{}) 멱등).
- 주문 상태는 변경 없음 — storeport action=reset 은 CD 스냅샷의 customer_flow / pos_screen 만 리셋하고 Medusa order 는 안 건드림(decision-success-buttons-20261129:9 "주문은 Pending 으로 남음").
- 어설션: `[SUCC-AUTO-RESET-CD] sell.tsx/products.tsx useFocusEffect 가 action:'reset' 호출` (spec-guard-pos-playwright.mjs) · 단위 테스트 REQ 2 `Sell / products useFocusEffect 가 customer-flow action=reset 호출`.

### 3. 결제 완료 화면 상단 칩 왼쪽 "손님 화면 초기화" 아이콘 (44pt, 글자 없음) ✅

**master 빨강**: `components/customer-display/CustomerPhoneStatus.tsx` 에 reset 아이콘 미존재. props 에 `onResetDisplay` 없음.

**브랜치 초록**:
- `CustomerPhoneStatus.tsx`: `onResetDisplay?: () => void` prop 추가. `ResetDisplayButton` 컴포넌트 (RotateCcw 아이콘 · 36×36 원형 + hitSlop 14 = 64pt 접근성 영역 · `testID="reset-customer-display"` · `accessibilityLabel="Reset customer display"`).
- `app/checkout/success/[orderId].tsx`: `useCustomerFlowAction` 로 `onResetDisplay` 핸들러 구성(stockLocationId + registerId 로 `action:'reset'`) → `CustomerPhoneStatus` 에 `onResetDisplay={onResetDisplay}` 로 전달. 다른 6화면(cart/checkout/tender-*/split)은 prop 미전달 → 노출 안 됨.
- 어설션: `[SUCC-RESET-CD] reset-customer-display testID 존재` · `onResetDisplay prop 존재` · `success 화면이 onResetDisplay 를 넘김`.

### 4. "Awaiting confirm" 칩이 confirmed 뒤에도 수 초 머무는 증상 수정 ✅(코드 수정) · 미검증(E2E)

**원인 (파일:줄)**: `api/hooks/pos-loyalty.ts:33-41` `refetchInterval` 이 `phone_entry_state ∈ {waiting,typing}` 또는 `phone_entry_open=true` 일 때만 700ms, 나머지는 10_000ms. 손님이 OK 누른 직후 CD 는 `phone_entry_open=false` + `customer_flow.state='confirming'` 로 전이 → **10초 slow-path 걸림** → 서버가 수백 ms 안에 confirmed 로 전이해도 다음 poll 까지 칩이 "Awaiting confirm" 에 멈춤. M0-1129-B 진단 (b) "손님 화면 Points earned 인데 POS 칩 Awaiting confirm 멈춤" 재현.

**브랜치 초록**: `const awaitingConfirm = snap.customer_flow?.state === 'confirming'; return phoneEntering || awaitingConfirm ? 700 : 10_000;` (api/hooks/pos-loyalty.ts:33-45).

**검증 상태**: 단위 커버리지는 vitest 1250 PASS(리팩터 호환). 실제 "confirm → Done 지연 0" 확인은 CD-POS e2e 흐름이 요구 — §5 참조. 소스 수정은 들어감(머지 전에 Kyu 실기로 확인 권장).

### 5. 리허설 e2e (가로 iMac + CD 헤드리스) — 미검증 (실행 중) ⏳

- 신규 spec: `e2e/cd-pos/m1-1129-e-success-buttons.spec.ts`
  - (1) `getByTestId("next-customer")` count=0 · `next-customer-footer` count=0
  - (2) `hand-over` 노출
  - (3) `reset-customer-display` 노출 · boundingBox ≥ 32×32
  - (4) reset 클릭 → `cdPage.main-screen` + `posPage.payment-success` 유지
  - (5) Hand over → `cdPage.main-screen` (sell focus action=reset)
- 기존 spec 최소 수정:
  - `e2e/cd-pos/sequential.spec.ts`: `next-customer` 클릭 2건 → `hand-over` 로 (takeaway 완결 · CD reset 은 useFocusEffect 가 담당).
  - `e2e/flows/M3-1121-B-btn-height.spec.ts`: `next-customer` 어설션 → `reset-customer-display`.
  - `e2e/flows/M0-1123-E-checkout.spec.ts`: 하단 footer 어설션 → 상단 reset 아이콘 어설션.

워크플로 트리거:
`gh workflow run e2e-cd-pos.yml --ref feat/M1-1129-E-success-buttons -f storeport_sha=aa3906bb`

Run URL: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46205541329

**상태**: 50분 상한 안에 완료 안 됨 — "미검증(실행 중)". 머지 전 해당 run 결과 확인 필수.

---

## spec-guard / 명세 선반영
- relay `specs/screens/pos-payment-flow.md` Payment successful 섹션: `SUCC-NEXT-CUSTOMER` 삭제 · `SUCC-NEXT-CUSTOMER-DEL`(부재 assert) · `SUCC-DONE` · `SUCC-RESET-CD` · `SUCC-AUTO-RESET-CD` 4건 신설 — PR #85.
- fork `scripts/spec-guard-map.json` + `scripts/spec-guard-pos-playwright.mjs`: 위 4건 어설션 추가.
- fork `__tests__/m2-1119-s-pos-slip-fixes.test.ts` REQ 2 블록을 M1-1129-E 로 갱신(부재 assert · reset 아이콘 · useFocusEffect action=reset).

---

## precheck 요약 블록 (PR 본문)
```
════════════════════════════════════════
 precheck 요약  PASS=5  FAIL=0
════════════════════════════════════════
  PASS: 머지 여부 (현재 브랜치는 미머지)
  PASS: origin/master 충돌 없음 · 최신 상태
  PASS: lint (소스 변경 없음 — 스킵)
  PASS: typecheck (TS 변경 없음 — 스킵)
  PASS: 단위 테스트
════════════════════════════════════════
```
(첫 precheck 는 커밋 전이라 lint/typecheck "스킵". 커밋 후 재실행: lint PASS · 단위 테스트 97 files/1250 PASS · typecheck 는 origin/master 에 이미 상주하는 사전 에러 — `ghost variant` · FlashList estimatedItemSize · `global.css` 사이드이펙트 import · hooks/use-network-status · split-pending · M3-1127-H draft-duplicate 등 — 외에 M1-1129-E 유발 신규 오류 **없음**. 전체 npx tsc 출력 로그는 커밋 안의 precheck 재실행 로그 참조.)

---

## 보존 요소 확인
- [x] Hand over = fulfilled + Sell 복귀 + CD 초기화 (#303) — 그대로.
- [x] Reprint · Share · View order — 그대로.
- [x] 칩 6상태 + 점 3개 (#303) — 그대로.
- [x] 나눠결제 완료 화면 (split-tender) — 변경 없음.
- [x] 서버 계약: next-customer API(storeport) 재사용 — `useNextCustomer` 는 Hand over 안에서만 호출.
- [x] `app/orders/**` 미수정 (M3-1129-F 작업 영역 — 충돌 회피 확인).

---

## 50분 상한 안 미완
- E2E 리허설 run 46205541329 `pending → in_progress` — 완료 전. 머지 전 결과 확인 필수.
- 실기 브라우저 스샷(Kyu 확인용): 미생성 — 리허설 run 의 `M1-1129-E-success-reset-icon.png` 가 대신.
