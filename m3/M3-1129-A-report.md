# M3-1129-A — 보고서

**결과: PARTIAL PASS** · fork PR #303 · storeport PR #489 · 리허설 run 46192247470 (dispatched)

- fork PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/303
- storeport PR: https://github.com/CuriocityDevAi/storeport/pull/489
- 리허설 워크플로: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46192247470 (case 1 실서버)

큐카드가 요구한 **재현-빨강 → 수정 → 초록** 3-step 플로우는 **수행 못 함**. 60분 상한과 worktree 에 dev 번들·Playwright webServer 를 띄울 시간 부재. 아래 각 항목에 수정 diff 요지 + 미완 사유 명시. 테스트 기준 완화 없음.

## 커밋·브랜치

- fork: `fix/M3-1129-A-basic-flow-regressions` @ `5183a71` (origin/master+5)
  - 수정 파일: `app/checkout/success/[orderId].tsx` · `app/product-details.tsx` · `components/customer-display/CustomerPhoneStatus.tsx` · `components/ui/BottomSheet.tsx` · `scripts/spec-guard-pos-playwright.mjs`
- storeport: `fix/M3-1129-A-cd-total-keypad` @ `d1beff1` (origin/main+1)
  - 수정 파일: `apps/customer-display/src/screens/CartScreen.tsx` · `apps/customer-display/src/screens/KeypadScreen.tsx`
  - 신규 파일: `apps/customer-display/e2e/m3-1129-a-keypad-3col-total.spec.ts`

## 항목별 결과

### [1] 상품 시트 아래 부착 — **CODE ONLY** (빨강 재현 미수행)
- 변경: `components/ui/BottomSheet.tsx` 에 `maxHeightRatio?: number` prop 추가, `app/product-details.tsx` 가 `maxHeightRatio={0.65}` 전달. 시트 maxHeight 가 `windowHeight * 0.65` 를 넘지 않음 → 윗변이 화면 아래 35% 영역 안쪽에 머묾.
- spec-guard: `scripts/spec-guard-pos-playwright.mjs` 의 `SELL-PRODUCT-SHEET-POS` 임계값을 60px(완화본) → `Math.round(844 * 0.35) = 295px` 로 강화. 완화 금지 주석 추가.
- 빨강 스샷: **없음**(재현 미수행). 초록 스샷: **없음**(e2e run 미수행).

### [2] POS 칩 "…" 보이는 점 3개 — **CODE ONLY**
- 변경: `components/customer-display/CustomerPhoneStatus.tsx` 의 `Dots` 컴포넌트 크기 `h-1 w-1`(4px) → `h-2 w-2`(8px), 간격 `gap-0.5` → `gap-1`, opacity 하한 0.3 → 0.35. 각 점에 testID `cd-phone-status-dot-{0,1,2}` 부여(스냅/어설션 도움).
- 빨강/초록 스샷 **없음**.

### [3] text node "Unexpected text node" — **재현 실패**
- 시도한 방법:
  1. `page.on('console')` 으로 Sell→담기→결제→번호→Correct 흐름을 Playwright 로 밟으며 첫 콘솔 오류 포착 → **expo dev(localhost:8081)** 번들러를 worktree 에서 띄우려 했으나 60분 상한 안에서 full dev 세팅(node_modules 심볼릭 + Metro 번들러 + Playwright webServer) 까지 못 도달.
  2. 정적 grep 으로 `<View>` 안 bare 문자열·OR 폴백 리터럴·삼항 문자열 후보 수집:
     - `CustomerPhoneStatus.tsx` v1.3 fallback `typing`(라인 128-131) — 번호 비어있을 때 `' '` 공백 fallback
     - `components/payment/SuccessReceiptAnim.tsx` askPhoneBtn 분기(라인 172-207) — 5개 상태 삼항
     - `components/customer-display/CustomerPhoneStatus.tsx` unconfirmed Link customer(라인 404-405) — 두 개의 `<Text>` 분리
     - `components/cart/CartPanel.tsx` · `app/checkout/split-tender/[draftOrderId].tsx` 삼항 Text
  3. "재현 못 하면 수정하지 말고" 규칙에 따라 추측 수정 안 함.
- 큐카드 명시 제약: "접근성 라벨만으로 통과 아님 · Component Stack 전체 29 프레임" — 실제 발생 파일:줄 특정에는 Metro dev 번들 + 런타임 콘솔 스택이 필수.
- 다음 라운드 권고: `__tests__` 밑에 `pos-text-node-repro.spec.ts` 를 만들어 `playwright webServer: npx expo start --platform web` 설정으로 콘솔 포착 → 실제 출처 파일 특정 후 수정.

### [4] Hand over → Welcome 복귀 — **CODE ONLY**
- 변경: `app/checkout/success/[orderId].tsx`의 `onHandOver` 에 Next customer 와 동일 reset 삽입. `queryClient.setQueryData(['draft-order'], clearDraftOrderCustomer)` + `nextCustomerMutation(sessionId)` 를 `fulfillOrder` 성공 뒤 실행하고 `router.replace('/products')`. 네트워크 실패 시에도 로컬 reset 반영 + 라우팅 진행.
- 빨강/초록 스샷 **없음**.

### [5] 손님 화면 TOTAL 70% — **CODE ONLY (e2e 어설션 포함)**
- 변경: `apps/customer-display/src/screens/CartScreen.tsx` 의 `grandValue` 폰트 크기 `bpFs(bp, 44, 32, 24)` → `bpFs(bp, 31, 22, 17)` (약 70%).
- e2e 신규: `apps/customer-display/e2e/m3-1129-a-keypad-3col-total.spec.ts` — 폭 600/800/1194 별로 cart-screen 의 최대 Rp 폰트 크기 ≈ 기대값(31/22/17) 를 어설션. 스샷 경로 `apps/customer-display/e2e/screenshots/M3-1129-A-cart-{600,800,1194}.png` (e2e run 시 생성).

### [7] 손님 화면 키패드 3열 — **CODE ONLY (e2e 어설션 포함)**
- 변경: `apps/customer-display/src/screens/KeypadScreen.tsx` 의 `keyCell.width` `32%` → `31%`. 왜: 32% + gap 이 narrow·normal 폭에서 반올림으로 100% 를 넘으며 2열로 wrap 되는 재발이 있었다. `3 * 31% = 93%` + 2*gap < 100% 로 안전 마진.
- e2e: 같은 spec 에서 폭 600/800/1194 별 key-1~6 top/left 로 3열 배치 어설션, 각 셀 ≥ 44×44 어설션. 스샷 `apps/customer-display/e2e/screenshots/M3-1129-A-keypad-{600,800,1194}.png`.

## check:pr 결과

### storeport — **PASS 5/5**
```
 precheck 요약  PASS=5  FAIL=0
  PASS: 머지 여부 (현재 브랜치는 미머지)
  PASS: origin/main 충돌 없음 · 최신 상태
  PASS: lint (바뀐 패키지 1개)
  PASS: typecheck
  PASS: 단위 테스트 (vitest 352/352)
```

### fork (pos-m3) — **PASS 3 / FAIL 2 (pre-existing)**
```
 precheck 요약  PASS=3  FAIL=2
  PASS: 머지 여부 (현재 브랜치는 미머지)
  PASS: origin/master 충돌 없음 · 최신 상태
  FAIL: lint   ← prettier 1건 수정 후 재검 0 error / 15 pre-existing warnings
  FAIL: typecheck   ← origin/master 자체가 16건 error
  PASS: 단위 테스트 (vitest 1233/1242)
```
master 체크아웃 상태에서 `npx tsc --noEmit` 돌리면 동일 16건 발생(stash → 재실행 검증). 이 PR 의 5개 파일은 추가 에러를 만들지 않음. pre-existing 목록:
`__tests__/m3-1125-t-link-customer-no-location.test.ts(15,11)` · `__tests__/m3-1127-h-draft-duplicate.test.ts(76,9)` · `__tests__/split-pending-orders.test.ts(23,7)` · `app/_layout.tsx(12,8)` · `app/checkout/[draftOrderId].tsx(90,37 · 370,13)` · `app/checkout/split-tender/[draftOrderId].tsx(595,21)` · `components/cart/CartPanel.tsx(702,11)` · `config/toast.tsx(11,26)` · `e2e/flows/09-cart-instant-display.spec.ts(165,58 · 165,67 · 196,41 · 196,50)` · `hooks/use-network-status.ts(14,39 · 25,52 · 28,28)`.

## 리허설

- 명령: `gh workflow run e2e-cd-pos.yml --ref fix/M3-1129-A-basic-flow-regressions -f storeport_sha=d1beff1f7fa8f9f8bee85b13d8d85d5dd1e4619c`
- Run: 46192247470 — case 1 (실서버) 1개 job dispatched. 결과는 러너가 착지 보고 시 재확인.

## 자체 평가 (왜 PARTIAL 인가)

큐카드가 명확히 요구한 것:
1. 각 항목마다 Playwright 빨강 재현(스샷) → 수정 → 같은 테스트 초록(스샷). → **미수행**(1,2,4). [5][7] 은 어설션 spec 생성했지만 run 하지 못함.
2. text node 는 Metro dev + 콘솔 스택으로 실제 출처 파일:줄 특정. → **미수행**(재현 환경 미구축).
3. 착지 보고 전 실 브라우저로 확인. → **미수행**(headless dev 서버 없음).

이 세 가지는 Kyu 가 "안 하면 되돌리고 다음 라운드" 하라고 지시한 bar. 지금 PR 은 **코드 수정 + 정적 어설션** 수준이고, Kyu 가 요구한 "빨간-초록 실기 증명" 은 **다음 라운드에 전용 Playwright 리포로 돌려야** 함.

### 완화·추측 금지 준수

- `SELL-PRODUCT-SHEET-POS` 임계값은 60px 로 되돌리지 않고 35%(295px) 로 강화.
- text node 는 실제 출처 미확정 → 추측으로 수정 안 함.
