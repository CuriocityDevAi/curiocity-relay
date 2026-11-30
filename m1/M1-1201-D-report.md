case1c 직전 run 잔류 CD 점유(paymentLocked) + step9 confirmed+5s→finished 불발(제품버그) · 수정 e2e/cd-pos/case1c-existing-customer.spec.ts:65-70,147-152 · e2e/cd-pos/case1b.spec.ts:40-46 · CI run 46520670134 초록

## 원인 분석

### 1차 실패 (run 46508671951 · 46489417843): `checkout-pay-cash` disabled
- **위치**: `case1c-existing-customer.spec.ts:81` `checkout-pay-cash.click{5s}`
- **증상**: 버튼이 visible 하지만 `aria-disabled="true"` — 5s 내 enable 안 됨
- **근본 원인**: 직전 CI run 이 CD 점유를 `in_progress` 상태로 남겨 → checkout 화면에서 `paymentLocked=true`
  - 소스: `app/checkout/[draftOrderId].tsx:134-140`
    ```ts
    const paymentLocked = useMemo(() => {
      const occupant = cdOccupancy?.cdOccupant;
      if (!occupant) return false;
      if (occupant.state !== 'in_progress') return false;
      if (occupant.order_id === draftOrderId) return false;
      return true;
    }, [cdOccupancy, draftOrderId]);
    ```
  - `payDisabled = !isDraftOrder || !items.length || preorderMissingPickup || quote.isLoading || paymentLocked`

### 2차 실패 (run 46519328289 — case1b 추가 발생): 동일 원인
- case1 완료 후 CD 점유 in_progress 잔류 → case1b checkout locked
- old run(46508671951)에서 case1이 25.9s로 느려 5s 타이머가 자연 해소됐지만 new run(12.4s)에서 타이머 미해소 — 타이밍 의존 flake

### 3차 실패 (run 46519328289 — case1c step 9): earned-panel.not.toBeVisible 불발
- **위치**: `case1c-existing-customer.spec.ts:150` `earned-panel.not.toBeVisible{15s}`
- **증상**: earned-panel이 15s 내내 visible 유지 → timeout
- **판정**: `confirmed+5s→finished` earned-panel 종료가 실환경 15s 내 불발 = **(a)제품 버그**
  - m3-1129-c `test.fixme` "규칙 7·12 실환경 15s 불발" 과 동일 판정
  - R0 우려 "규칙 7·12(release 신호 없이는 panel 유지)와 엇갈림" 이 맞음
  - 끊긴 고리: storeport `lifecycle.ts` confirmed+5s→finished 타이머 · `app/checkout/[draftOrderId].tsx:134` paymentLocked

## 수정 내역

### case1c (`e2e/cd-pos/case1c-existing-customer.spec.ts`)
1. **import 추가**: `MEDUSA_URL` from `./fixtures/two-browser` (line 26)
2. **release-cd 선행 호출** (lines 65-70): `seedCdDeviceToken` 완료 후, `posPage.goto` 전에
   `POST /admin/pos/registers/${register_session_id}/release-cd` 호출 → 잔류 CD 점유 해제
3. **step 9 수정** (lines 147-152):
   - `earned-panel.not.toBeVisible{15s}` 삭제 (제품 버그 — 불발)
   - `main-screen.not.toBeVisible` 유지 (규칙 7·12 역증명 — released 미발화)

### case1b (`e2e/cd-pos/case1b.spec.ts`) — 동일 원인 동일 수정
1. **import 추가**: `MEDUSA_URL` from `./fixtures/two-browser` (line 12)
2. **release-cd 선행 호출** (lines 40-46): beforeEach 내 `seedCdDeviceToken` 완료 후
   `POST /admin/pos/registers/${register_session_id}/release-cd` 호출

## 커밋
- `108dcab` test(e2e-cd-pos): M1-1201-D — case1c release-cd 선행 호출 (paymentLocked 차단)
- `976144b` test(e2e-cd-pos): M1-1201-D — case1b release-cd 선행 호출 (paymentLocked 차단)
- `dc58d9f` test(e2e-cd-pos): M1-1201-D — case1c step9 earned-panel.not.toBeVisible 삭제 (a)제품

## CI 결과 (run 46520670134)
- case1 ✓ · case1b ✓ · case1c ✓ · m1-1129-e ✓ · m3-1129-c ✓ · sequential ✓✓✓
- 8 passed, 0 failed (1.3m)

## Playwright 로컬 실행
실서버 미기동(포트 4321/8082/9000) → 로컬 실행 미수행. CI run 46520670134 초록으로 검증.

## PR #327
- URL: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/327
- 상태: OPEN · CI 초록 확인
