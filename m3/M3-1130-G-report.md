# M3-1130-G · 리허설 run 결과 수거 → 분류 → 스펙 수정 → 재실행

리허설 2/13 초록(run <https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46307923448>) · 미머지 대기 6 · 새 제품 문제 2 · 스펙 수정 2 · text node 오류 0건.

## 1. 결과 수거 · 재실행

- 원장이 띄운 run **46303160267** 은 M3-1130-G 작업 시작 시점에 이미 완료(failure)였다. `gh run view --log-failed` 로 결과를 바로 수거 — 60초 폴링은 불필요.
- `storeport_sha=9ad7ac17007a188c7500809bec1a14fab76e2076` (storeport main · fix(cd) M0-1130-A #506 포함) 으로 `rehearsal=true, rehearsal_runs=1` 재실행.
  - 1차 재실행 **46306126848**: `rehearsal=true` 입력 누락 → case1 게이트에서 `earned-amount` 미노출로 Red · 강화 리허설 스킵됨.
  - 2차 재실행 **46307923448**: `rehearsal=true` 포함 → 강화 리허설 18 케이스 실행 완료.
- 폴링 간격 60–240 s 유지. 다른 허브 run 취소 없음.

## 2. 결과표 (run 46307923448 기준 · 이전 run 46303160267 대비)

| # | 스펙 | 이전 | 현재 | 분류 | 원인 요약 |
|---|------|------|------|------|----------|
| 1 | B01 basic-store-day | ✘ | ✘ | ② 새 제품 문제 | testID 교정 후에도 Hand over click → Sell 복귀가 12s 안에 완료 안 됨. `cart-pay` / `cart-bottom-bar` 어느 쪽도 미노출. |
| 2 | S01 01-cash-basic | ✘ | ✘ | ② 새 제품 문제 | case1.spec.ts 와 동일 흐름인데 `continue-button` 클릭 뒤 `confirm-panel` 이 8s 안에 안 뜸. 1차 run(46306126848)의 case1 earned-amount 실패와 같은 선-확정 적립 경로 영향 의심(storeport#506 PhoneFlowScreen 28 줄 변경). |
| 3 | S02 02-qris-prepayment-yes | ✘ | ✘ | ① 미머지 대기 | `checkout-pay-qris` 클릭 후 **CD keypad-panel 미노출** — F2(M0-1130-A 는 F1 만, F2 는 별도 미머지) 필요. |
| 4 | S03 03-qris-prepayment-ok-only | ✘ | ✘ | ① 미머지 대기 | 동일(F2). |
| 5 | S04 04-qris-select-enables-keypad | ✘ | ✘ | ① 미머지 대기 | **본 스펙이 F2 자체의 어설션** — 미머지 상태에서 Red 가 정상. |
| 6 | S05 05-ask-phone-resume-digits | ✘ | ✘ | ① 미머지 대기 | F2(keypad pre-QR) + F4(이어쓰기) 둘 다 미머지. |
| 7 | S06 06-chip-typing-dots-mask | ✘ | ✘ | ① 미머지 대기 | F2 + F5(칩 점 애니메이션 · 가운데 4자리 마스킹). |
| 8 | S07 07-success-order-pos-first | ✓ | ✓ | — | F3 회귀 가드. 그대로 유지. |
| 9 | S08 08-order-number-match | ✘ | ✘ | ④ 환경 | testID 교정(`receipt-queue-num`/`mini-receipt-order-no`) 반영. 그런데 테스트 **3.1분 걸린 뒤 "Target page, context or browser has been closed"** — 브라우저가 중간에 닫힘. 어설션 자체는 도달하지 못함. 환경 조사 필요(커질 스크린샷 · 메모리 · 네트워크). |
| 10 | S09 09-occupancy | ✘ | ✘ | ① 미머지 대기 | F2 필요(CD 키패드 패널이 QRIS 선택 직후 떠야 번호 입력이 가능). |
| 11 | S10 10-no-text-node-across-screens | ✘ | **✓** | 수정됨 | F9 의도대로 `textNodeErrors` 만 어설션(환경 콘솔 에러 분리). **Green** 전환. |
| 12 | S11 CD cd-1050x1370 | ✓ | ✓ | — | 유지. |
| 13 | S11 CD cd-narrow-520 | ✓ | ✓ | — | 유지. |
| 14 | S11 CD cd-1366x1024 | ✓ | ✓ | — | 유지. |
| 15 | S11 POS pos-390x844 | ✘ | **✓** | 수정됨 | `openPosAndWarmGrid` 의 1280x800 복귀 제거 + narrow 대안 `cart-bottom-bar` 추가. **Green** 전환. |
| 16 | S11 POS pos-820x1180 | ✘ | ✘ | ③ 스펙 수정 (남음) | isWide=true(>=768) 인데도 **cart-pay 미노출**. 세로 태블릿 폭에서 CartPanel 이 우측 레이아웃에 못 들어가거나 setViewportSize 뒤 재렌더 미발생 가능. 재현·조사 필요. |
| 17 | S11 POS pos-1050x1370 | ✘ | ✘ | ③ 스펙 수정 (남음) | 동일 — 세로 태블릿(가로<세로) 폭에서 cart-pay 미노출. |
| 18 | S12 12-clean-slate-twice-green | ✓ | ✓ | — | 유지. |

요약:
- 초록 전환: **S10, S11-pos-390x844** (2건).
- 유지: S07, S11-CD(3종), S12 (5건).
- 전체 Red → Green 비율: 5/18 → 7/18.
- 이전 Red 13건 대비 **2건 Green 화** = `리허설 2/13 초록`.

## 3. 새 문제 표 (② · ③ · ④)

| 분류 | 스펙 | 재현 절차 | 파일:줄 추정 | 정본 정답 |
|------|------|-----------|-------------|-----------|
| ② B01 | basic-store-day | Cash 결제 → payment-success → `hand-over` click → 12s 안에 Sell 복귀 안 함(cart-pay/cart-bottom-bar 미노출) | `app/checkout/success/[orderId].tsx:116`(해제 조건) · `hand-over` press handler. | addendum 규칙 12 · m0/M0-1130-D-report.md: "Hand over 또는 다음 카트에 상품이 담길 때 전환." → Hand over click 은 Sell 로 넘어가야. 기능 **있어야** 하나 실행 로그 기준 **없음** 또는 **지연**. storeport#506 의 선-확정 경로 영향 조사. |
| ② S01 | 01-cash-basic | pickCashAndProcess → keypad-panel → 번호 → OK → first-visit-panel.isVisible=true → continue-button click → 8s 안에 **confirm-panel 미노출** | CD `PhoneFlowScreen.tsx`(28 줄 변경 #506). | case1.spec.ts:124-156 에 따르면 continue → confirm-panel 은 명세대로 **있어야**. 미노출은 선-확정 적립 분기(payment 가 아직 안 끝난 상태에서 confirm 전이) 변경의 사이드 이펙트 가능. R0/M0 다음 확인. |
| ③ S11 | 11-viewport-matrix (pos-820x1180 · pos-1050x1370) | setViewportSize(w,h) → goto("/") → productCards.first visible → cart-pay/cart-bottom-bar 어느 쪽도 미노출 | `app/(tabs)/sell.tsx:74`(useWindowDimensions `isWide = width>=768`). | 820·1050 폭 모두 isWide=true → CartPanel + cart-pay 렌더 **있어야**. setViewportSize 뒤 재렌더 보장용 micro-resize 추가 또는 초기 goto 시 viewport 를 먼저 세팅. ③ 지속 수정. |
| ④ S08 | 08-order-number-match | pickCashAndProcess → left-receipt-mini.toBeVisible → receipt-queue-num.innerText — 테스트 **3.1분 지나고 "browser has been closed"** 로 fail | ? (테스트 환경 쪽 timeout/crash) | 환경 조사 필요: start-test-env.sh / posPage 의 안정성. innerText 자체는 testID 교정됐으므로 어설션 이전 단계에서 잃음. |

## 4. 확인 항목 (run 로그 근거)

- **"Unexpected text node" 콘솔 오류 건수**: `/tmp/run-46307923448-failed.log` 및 전체 run 로그 `grep -ci "unexpected text node"` = **0건**. F9(M3-1130-B b10ce29) 회귀 없음.
- **키패드 20초 자동 Skip 없음 (sp#509)**: 직접 측정 스펙 없음. 리허설 안에서 키패드 뜬 테스트(S02 등)는 전부 F2 미머지로 keypad-panel 자체가 안 떠 20s 측정 불가. 별도 CD 전용 spec `apps/customer-display/e2e/m0-1130-b-no-auto-skip.spec.ts` 에서 커버 중(fork 러너 범위 밖).
- **이어쓰기 (sp#508 · 확정 전 Ask again/Enter phone · 확정 후 Re-enter)**: S05(F4 스펙) 는 keypad-panel 전제 미충족으로 실제 보임 양상을 측정 못 함. 로그에 재진입 뒤 aria-label `typing 08123` 검증이 도달 전 선-실패 — F2 머지 후 재측정 필요.
- **결제 전 번호 확정 → 결제 → 적립액 0 초과 (sp#506)**: S02/S03 모두 F2 선-조건에서 멈춤 — F1(M0-1130-A #506) 자체 효과 확인 불가. 1차 run **46306126848** 에서 `e2e/cd-pos/case1` 이 `earned-amount` 미노출로 Red(line 170)인 점은 **F1 통합 이후 earned-amount 렌더 경로 자체에 영향이 있을 가능성** 을 시사. storeport 쪽 추가 조사 필요(R0/M0).

## 5. 수정·배포

- 브랜치: `test/M3-1130-D-rehearsal` (fork#321).
- 커밋: `fdb9e7c test(e2e-rehearsal): M3-1130-G — 추측 testID 보정(B01 · S01 · S08 · S10 · S11)` · fork#321 로 push 완료.
- 변경 파일: `e2e/rehearsal/basic/basic-store-day.spec.ts` · `e2e/rehearsal/scenarios/01-cash-basic.spec.ts` · `e2e/rehearsal/scenarios/08-order-number-match.spec.ts` · `e2e/rehearsal/scenarios/10-no-text-node-across-screens.spec.ts` · `e2e/rehearsal/scenarios/11-viewport-matrix.spec.ts`.
- 제품 코드 · `e2e/cd-pos/` · storeport 수정 없음.
- 머지 없음.

## 6. 보존 요소 준수

- MacBook 서버·CD·POS 로컬 기동 없음 · 8081·8082 로컬 포트 미사용.
- Kyu 폴더(`storeport`, `agilo-fork-test`, `kyu-display`) **읽기만 · 쓰기 없음**. storeport 소스 조회는 `git -C ~/projects/storeport grep <sha>` 로 참조.
- 러너 재시작 · 유료 클라우드 러너 · 타 허브 run 취소 없음.
- gh 폴링 60 s 이상 간격 유지.

## 7. 다음 액션 후보

1. **②**: S01/B01 Red 가 storeport#506 PhoneFlowScreen 변경과 연관 있는지 R0/M0 라인에서 확인. case1(fork e2e) 이 earned-amount 로 Red 라는 점도 같은 축.
2. **①**: F2(QRIS 선택 직후 CD 키패드 활성) PR 머지 뒤 S02/S03/S04/S05/S06/S09 재주행.
3. **③ 남음**: S11 POS pos-820x1180·pos-1050x1370 — setViewportSize 뒤 productCards 로드 전 micro-resize 삽입 또는 goto 전에 viewport 를 먼저 설정하는 재시도.
4. **④**: S08 의 3.1분 hang 재현 조건 좁히기(POS 페이지 메모리·네트워크 로그 분석 · 아티팩트 `e2e-cd-pos-46307923448` 에 포함).
