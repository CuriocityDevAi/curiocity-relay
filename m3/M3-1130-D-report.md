PR #321 · 시나리오 13개 작성 · 현재 초록 0 / 수정 대기 빨강 13 / 새 문제 0 / 미실행 13

# M3-1130-D — 강화 리허설 준비

- PR: <https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/321> (`test/M3-1130-D-rehearsal`)
- 브랜치 기준: `origin/master` @ `b10ce29` (M3-1129-N + M3-1130-B 머지 뒤).
- 앱 코드 수정 0 · 스펙·헬퍼·워크플로 입력만.
- 로컬 실서버 하네스 미기동(medusa/CD/POS 포트 000 응답) → 전 스펙 **미실행(미검증)**. CI `e2e-cd-pos` 를 `workflow_dispatch(rehearsal=true, rehearsal_runs=2)` 로 돌려 러너 오케가 발부 판정.

## 대사표 — 자동 테스트 있는 흐름 / 없는 흐름 / 이번에 추가

| # | 매장 기본 흐름 | fork 기존 자동 테스트 | storeport 기존 자동 테스트 | 이번에 추가(M3-1130-D) |
|---|---|---|---|---|
| 1 | 계산대 열기(시재) | 없음 | 없음 | B01(최소 생존 경로 · 존재 시 처리) |
| 2 | 상품 담기 · 수량 · 옵션 · 비우기 | `__tests__/add-to-cart-*.test.ts`(단위) · `e2e/flows/09-cart-instant-display.spec.ts`(flows) · `e2e/cd-pos/case1.spec.ts:63~71`(e2e 실서버) | — | S01~S03 beforeEach 에서 담기만 재사용(옵션/수량/비우기는 추가 안 함) |
| 3 | Checkout 진입(Takeaway) | `e2e/flows/01-cash-sale-receipt.spec.ts`(flows) · `case1.spec.ts:75~78`(e2e) | — | 공통 `openCheckout` helper |
| 4 | Pre-order · Delivery Checkout | 없음 | 없음 | — (범위 외 — Kyu 아침 기본 흐름엔 Cash/QRIS 중심) |
| 5 | Cash(거스름) | `__tests__/cash-tender-panel.test.ts` · `e2e/flows/01-*.spec.ts` · `e2e/cd-pos/case1.spec.ts`(e2e) | — | S01 재구성(기본 흐름) |
| 6 | Card | 없음 (수동) | — | — (범위 외) |
| 7 | QRIS 생성/대기/승인/만료/취소 | `e2e/flows/05-qris-payment.spec.ts` · `07-qris-simulate-bk.spec.ts` · `M3-1119-E-qris-width.spec.ts` · `M3-1126-G-qris-snapshot.spec.ts` (전부 flows mock) | — | **S02 · S03 · S04**(e2e 실서버) |
| 8 | 나눠 결제 | `e2e/flows/02-split-cash-card.spec.ts` · `09-split-slip2-anim.spec.ts` · `M2-1119-Y-slip-identity.spec.ts`(flows) | — | — (범위 외 — 0035 §12 미포함) |
| 9 | 결제 완료 화면(영수증 · Hand over · Reprint · Share · View order) | `__tests__/checkout-success-share.test.ts` · `e2e/flows/M3-1124-L-success-custom-id.spec.ts` · `e2e/cd-pos/m3-1129-c-handover.spec.ts`(e2e) | — | **S07**(POS→CD 순서) · **S08**(주문 번호 일치) |
| 10 | Orders 목록/검색 | `e2e/flows/11-orders-channel-label.spec.ts` · `m3-1129-g-orders-phone-label.spec.ts` | — | B01 간소 확인 |
| 11 | Orders 상세 | `e2e/flows/m3-1129-g-order-detail-amounts.spec.ts` · `M2-1123-E-receipt-num.spec.ts` | — | B01 간소 확인 |
| 12 | 환불 | `e2e/flows/04-order-void-refund.spec.ts`(flows) | — | B01 간소 확인(testID 존재 시) |
| 13 | Hand over · Fulfill | `e2e/cd-pos/m3-1129-c-handover.spec.ts`(e2e) | — | S01 · B01 호출 |
| 14 | 계산대 닫기(Z) | 없음 | 없음 | B01 간소 확인(testID 존재 시) |
| 15 | 손님 화면 페어링 | `e2e/cd-pos/helpers/cd-pair.ts`(헬퍼로만 · obtainDeviceToken) | storeport apps/customer-display e2e(참고) | setup() 에서 재사용 |
| 16 | 손님 화면 카트 표시 | `e2e/flows/09-cart-instant-display.spec.ts` · `m3-1130-b-text-node-sell.spec.ts` | — | S10(콘솔 가드)로 커버 |
| 17 | 손님 화면 번호 입력 | `e2e/cd-pos/case1.spec.ts`(e2e) · `M0-1118-N-ask-phone-on-display.spec.ts`(flows) · `M1-1124-B-phone-status.spec.ts` | storeport customer-display KeypadScreen | **S02·S03·S04·S06**(전 화면 마스킹) |
| 18 | 번호 확정(Yes · Correct) | `e2e/cd-pos/case1.spec.ts`(e2e) | — | S02 · S03 재구성 |
| 19 | Skip / Re-enter / Ask again / 손님 직접 Enter | `e2e/cd-pos/case1b.spec.ts`(Re-enter 만) · `m3-1129-b-chip-dots.spec.ts` | — | **S05**(결제 전 이어쓰기) |
| 20 | 적립(earned-panel · balance) | `e2e/cd-pos/case1.spec.ts`(e2e) · `__tests__/loyalty-link.test.ts` | storeport apps/customer-display loyalty | S01·S02·S03 어설션 |
| 21 | 초기화(next-customer) | `e2e/flows/03-nav-cleanup.spec.ts`(flows) · fork#314 clean-slate(미머지) | — | **S12**(clean-slate) + 모든 리허설 beforeEach |
| 22 | 점유(다음 손님 결제 잠금) | 없음(fork#312 미머지) | 없음(storeport#503 리뷰 중) | **S09** |
| 23 | 번호 칩 — 애니메이션 · 가운데 4자리 마스킹 | `e2e/flows/m3-1129-b-chip-dots.spec.ts` · `m3-1129-c-chip-dots.spec.ts`(flows) · `M1-1124-B-phone-status.spec.ts` | — | **S06**(전 화면 매트릭스) |
| 24 | 주문 번호 표기 | `e2e/flows/M2-1123-E-receipt-num.spec.ts`(flows) | — | **S08**(CD/POS 일치) |
| 25 | 창 크기 매트릭스 | `e2e/flows/M3-1119-E-qris-width.spec.ts` · `M3-1121-B-btn-height.spec.ts` · `m3-1129-j-sheet-width.spec.ts` | — | **S11**(CD 3종 · POS 3종) |
| 26 | 콘솔 "Unexpected text node" 전 화면 | `e2e/flows/m3-1129-c-text-node.spec.ts` · `m3-1129-n-text-node-success.spec.ts` · `m3-1130-b-text-node-sell.spec.ts`(flows) | — | **S10**(실서버 e2e 가드) |

종류 표기 = 단위(`__tests__`) / flows(`e2e/flows` — Playwright + mock·MSW) / e2e 실서버(`e2e/cd-pos` — 실제 commerce-core·CD·POS) / 수동.

## 결과표 (현재 master + 이번 PR)

| # | 파일 | 상태 | 이유/대기 수정 |
|---|---|---|---|
| S01 | scenarios/01-cash-basic.spec.ts | 미실행 | 실서버 하네스 미기동 — CI 에서 러너 발부 |
| S02 | scenarios/02-qris-prepayment-yes.spec.ts | 미실행 · 수정 대기 | **F1** M0-1130-A (QRIS 전 확정 시 +Rp 0 회귀) |
| S03 | scenarios/03-qris-prepayment-ok-only.spec.ts | 미실행 | — |
| S04 | scenarios/04-qris-select-enables-keypad.spec.ts | 미실행 · 수정 대기 | **F2** M0-1130-A (Generate QR 전 CD 키패드 비활성) |
| S05 | scenarios/05-ask-phone-resume-digits.spec.ts | 미실행 · 수정 대기 | **F4** M0 다음 (번호 이어쓰기 미동작) |
| S06 | scenarios/06-chip-typing-dots-mask.spec.ts | 미실행 · 수정 대기 | **F5** M1-1129-M (점 애니 · 가운데 4자리 마스킹) · `data-chip-animation` attr 존재 여부는 PR 리뷰에서 검증 필요 |
| S07 | scenarios/07-success-order-pos-first.spec.ts | 미실행 · 수정 대기 | **F3** M0-1130-A → M0/M1 (CD 가 POS 보다 먼저 영수증) |
| S08 | scenarios/08-order-number-match.spec.ts | 미실행 · 수정 대기 | **F6** M1 다음 (주문 번호 #N 통일) · `cd-receipt-order-num`·`payment-success-order-num` testID 존재 확인 필요 |
| S09 | scenarios/09-occupancy-next-cart-ok-payment-lock.spec.ts | 미실행 · 수정 대기 | **F7** fork#312 R0 미머지 · **F8** storeport#503 리뷰 |
| S10 | scenarios/10-no-text-node-across-screens.spec.ts | 미실행 (회귀 가드) | F9 M3-1130-B 머지(b10ce29). 이 스펙은 회귀 가드 — 머지 후 초록 기대 |
| S11 | scenarios/11-viewport-matrix.spec.ts | 미실행 | — (레이아웃만 스냅샷) |
| S12 | scenarios/12-clean-slate-twice-green.spec.ts | 미실행 · 수정 대기 | fork#314 clean-slate 미머지. 본 PR 은 로컬 복제로 돌지만, #314 가 들어와야 전체 e2e-cd-pos 가 일관되게 clean-slate 사용 |
| B01 | basic/basic-store-day.spec.ts | 미실행 | 영업 준비 점검표 — `register-open-cash` 등 testID 미존재 가능성, 실행 때 fallback 처리로 통과 또는 skipped |

## 새 문제 표 (고치지 않음 · 아침 보고/오케 발부 몫)

| # | 증상 | 추정 원인 파일:줄 | 필요 결정 |
|---|------|-------------------|-----------|
| N0 | (해당 없음) | — | — |

> 리허설 스펙 작성 과정에서 발견된 새 문제 없음. 기존 F1~F13 이외의 회귀/문제는 실행 결과가 나오기 전엔 **추정만 가능**. 실서버 하네스에서 돌린 뒤 러너 오케가 N1+ 로 추가.

## 가정·외부 확인 필요

이번 스펙이 참조하는 testID 중 **현재 master 에 존재 여부가 확실치 않은 것** — 리뷰/러너에서 실존 확인 후 필요하면 fallback 어설션으로 교체 요청:

- `cd-phone-status` `data-chip-animation` attr (S06) — 원천은 `CustomerPhoneStatus.tsx`. 현재 state 기반 aria-label 만 있고 애니메이션 상태 attribute 노출 여부 미확인. 없으면 F5 PR(M1-1129-M)이 추가하거나, 스펙이 CSS keyframes/opacity transition 으로 대체해야.
- `cd-receipt-order-num` · `payment-success-order-num` (S08) — F6(order-number-20261130-0032)이 추가할 가능성 큼. 미존재 시 S08 는 F6 머지 전까지 해당 testID 로 **빨강**.
- `earned-balance` (S02) — `earned-panel` 하위 잔액 영역 testID. 미존재 시 earned-amount 어설션으로 충분.
- `register-open-cash` / `register-open-confirm` / `tab-orders` / `order-row-*` / `order-refund` / `refund-confirm` / `register-close` / `register-close-confirm` (B01) — 영업 준비 흐름 testID. 있으면 통과, 없으면 `isVisible()` 폴백으로 skipped.
- `payment-success-handover` (S01·B01) — Hand over 버튼 testID. m3-1129-c-handover.spec.ts 가 참고(테스트명 있음), 실제 testID 는 러너 실행 시 확인.

## 실행 명령

로컬:
```bash
STOREPORT_PATH=~/projects/storeport npm run test:e2e:cd-pos:env:up
E2E_REHEARSAL_RUNS=2 npx playwright test --config e2e/rehearsal/playwright.config.ts
npm run test:e2e:cd-pos:env:down
```

CI(러너):
```bash
gh workflow run e2e-cd-pos.yml \
  -R CuriocityDevAi/agilo-medusa-pos-fork \
  -r test/M3-1130-D-rehearsal \
  -f rehearsal=true -f rehearsal_runs=2
```

## check:pr 요약 (fork 리포 워크트리에서)
```
 precheck 요약  PASS=5  FAIL=0
  PASS: 머지 여부 (현재 브랜치는 미머지)
  PASS: origin/master 충돌 없음 · 최신 상태
  PASS: lint (소스 변경 없음 — 스킵)
  PASS: typecheck (TS 변경 없음 — 스킵)
  PASS: 단위 테스트
```

추가 검증:
```
./node_modules/.bin/tsc --noEmit -p tsconfig.json  (e2e/rehearsal 범위 오류 0)
```

## 노트
- 머지 금지(허브 프롬프트). PR 은 리뷰·CI 대기.
- 새 러너 라벨/새 러너 금지 · Kyu 실기 폴더 금지 · master 직접 push 금지 — 모두 준수.
- fork#314 머지 시 `e2e/rehearsal/helpers/clean-slate.ts` 는 `e2e/cd-pos/helpers/clean-slate.ts` import 로 교체 가능(후속 PR).
- 러너가 실행 결과(CI run) 를 받아 결과표·새 문제 표를 갱신.
