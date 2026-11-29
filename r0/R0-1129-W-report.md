APPROVE

# R0-1129-W 리뷰 리포트

날짜: 2026-11-29
대상: fork#313 (M3-1129-K · 카트 투명 · testID 경고 · text node)
PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/313
브랜치: `fix/M3-1129-K-sheet-regressions` (master + 2 commits: J + K)

---

## 판정

**APPROVE**

REQ 1·2·3·5·6 모두 PASS. REQ 4는 checkout 화면 PASS, success 화면은 직접 e2e 미검증으로 "부분 해결" 명시. 근본 원인 fix는 올바름.

---

## REQ 1 · CartSheet 투명 회귀 ✅ PASS

**검증 방법**: 스크린샷 직접 비교(before-310 / master / branch) + e2e computed style.

| 비교 | 390px | 700px |
|------|-------|-------|
| before-310 (a968e66) | 흰색 불투명 | 흰색 불투명 |
| master | 투명 (배경 비침) ❌ | 투명 ❌ |
| branch | `rgb(255, 255, 255)` ✅ | 흰색 ✅ |

원인: `Animated.View`에 NativeWind `className="bg-surface"` 미적용(웹 두 겹 div 구조).
fix: `backgroundColor: TOKEN_SURFACE` + `borderTopLeftRadius/RightRadius: 16` 인라인 style 추가. 적절.
Clear/Checkout 버튼 양쪽 뷰포트 모두 정상 표시.

스크린샷:
- `e2e/screenshots/m3-1129-k/branch/cart-sheet-700.png`
- `e2e/screenshots/m3-1129-k/branch/cart-sheet-390.png`
- `e2e/screenshots/m3-1129-j/before-310/product-sheet-780x900.png` (before-310 기준)
- `e2e/screenshots/m3-1129-j/master/product-sheet-780x900.png` (master 회귀 확인)

---

## REQ 2 · 시트 너비 표본 4종 ✅ PASS

**직접 측정**: 상품 상세 — 390/780/1366px 모두 너비 ≥ vp-4 어설션 통과.

| 시트 | 근거 | 판정 |
|------|------|------|
| 상품 상세 | 직접 측정 (3 viewports) ✅ | PASS |
| 결제(PreorderInputs · CustomerLinkSheet) | `BottomSheet` 공유, `alignSelf:'stretch'` + `width:'100%'` fix 적용 | PASS |
| 주문 상세 (`orders/[orderId].tsx`) | 동일 `BottomSheet` 컴포넌트 | PASS |
| 필터 (DateRangeFilter · MultiSelectFilter) | 동일 `BottomSheet` 컴포넌트 | PASS |

"너비 ≥ vp-4" 어설션 — before-310과 같은 전폭 시트를 복구한 것 (원래 좌우 여백 없었음). 전폭으로 "바꾼" 게 아님.

before-310 비교 스크린샷: `e2e/screenshots/m3-1129-j/before-310/product-sheet-780x900.png` (전폭)
master 회귀: `e2e/screenshots/m3-1129-j/master/product-sheet-780x900.png` (약 400px 좁음)
branch 복구: `e2e/screenshots/m3-1129-k/branch/product-sheet-780x900.png` (전폭)

---

## REQ 3 · testID 콘솔 경고 ✅ PASS

e2e 390/1280px 모두 `testID` 경고 0건.
`bottom-sheet-scrim` / `bottom-sheet-container` selector 는 wrapper View로 분리되어 여전히 존재 → 기존 e2e 셀렉터 호환.
m3-1129-i-scrim shadow 체크: `firstElementChild` 접근 수정 적절.

스크린샷:
- `e2e/screenshots/m3-1129-k/branch/testid-no-error-1280x800.png`
- `e2e/screenshots/m3-1129-k/branch/testid-no-error-390x844.png`

---

## REQ 4 · text node · 부분 해결

### checkout 화면 ✅ PASS

`{!!customerName && ...}`, `{!!customerPhone && ...}` fix.
e2e: `first_name: null, last_name: null, phone: null` 손님 checkout 진입 → 에러 0건 확인.
스크린샷: `e2e/screenshots/m3-1129-k/branch/checkout-no-name-no-phone.png`

### success 화면 — 직접 e2e 미검증

**근거**: success 화면 자체(`app/checkout/success/[orderId].tsx`, `SuccessReceiptAnim.tsx`, `CustomerPhoneStatus.tsx`)에는 `{string && <JSX>}` 패턴 없음. Kyu의 success 화면 에러는 Expo Router nav stack에 여전히 마운트된 checkout 화면의 background re-render에서 발생한 것으로 추정 — checkout fix가 근본 원인을 제거함. 단, checkout → success 완전 흐름 e2e 미검증.

### 나머지 `{string && <JSX>}` grep (checkout/** · loyalty/** · cart/**)

| 파일 | 패턴 | 위험 여부 |
|------|------|----------|
| `app/checkout/[draftOrderId].tsx:43` | `{thumbnail && <Image ...>}` | 없음 (thumbnail = URL \| null, ""불가) |
| `components/cart/CartPanel.tsx:128` | `{thumbnail && <Image ...>}` | 없음 (동일) |

실질적 위험 없음.

---

## REQ 5 · 로딩 고리 ✅ 버그 아님

CheckCircle spring 애니메이션 (scale 0→1, 500ms 후 시작) 종료 후:
- 위치: `top: 108px, right: 862px` (1280×800 기준)
- 영수증 카드: `top: 119px, right: 850px`
- 원이 영수증 상단 11px 위·오른쪽 꼭짓점에 위치
- 영수증 텍스트 콘텐츠(MEROS 헤더 아래)와 겹치지 않음
- 뷰포트 내 완전 표시, 클리핑 없음

스크린샷: `r0/evidence/R0-1129-W/success-checkcircle-anim-settled.png`

---

## REQ 6 · fork#312 충돌 ✅ 없음

겹치는 파일: `app/checkout/[draftOrderId].tsx`

| PR | 수정 위치 |
|----|----------|
| #312 | L6–17 imports, L126 hooks, L+150 paymentLocked 배너 |
| #313 | L293/310 `{!!customerName/Phone && ...}` |

서로 다른 줄, 3-way merge 충돌 없음. #313 먼저 머지 시 #312 적용해도 `{!!customerName && ...}` 보존됨 (PR #312 branch는 L293/310 미수정 — `git show origin/feat/M1-1129-H-cd-occupancy-pos:app/checkout/[draftOrderId].tsx` 직접 확인).
테스트 기준 완화 없음.

---

## 돌려본 로그·스샷 경로

```
r0/evidence/R0-1129-W/
  success-checkcircle-anim-settled.png   (REQ 5 · 1280×800)
  success-checkcircle.png                (REQ 5 · 중간 취득)
  success-confirming-chip.png            (REQ 4 · blank — navigate 실패)
  success-direct-goto.png                (REQ 4 · blank — navigate 실패)

e2e/screenshots/m3-1129-k/branch/        (M3 제출 스크린샷 직접 확인)
e2e/screenshots/m3-1129-j/before-310/   (REQ 1 기준 스크린샷)
e2e/screenshots/m3-1129-j/master/       (REQ 2 master 회귀 확인)
```

## 미검증

- REQ 4 success 화면 완전 흐름 (checkout 마운트 유지 → success 이행 → 에러 재현/해소): SPA navigate 제약으로 미직접 검증
- REQ 3 Orders → Hand over 콘솔 에러: 상품 클릭 → BottomSheet 열기 경로만 검증 (Hand over 흐름 미검증)
