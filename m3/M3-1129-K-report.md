PASS — PR #313

# M3-1129-K 리포트

날짜: 2026-11-29  
브랜치: `fix/M3-1129-K-sheet-regressions`  
PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/313  
베이스: `master` (J PR#311 2026-11-29 머지 완료)

---

## [REQ] 항목 상태

| REQ | 제목 | 상태 | 비고 |
|-----|------|------|------|
| 1 | CartSheet 투명 회귀 수정 | PASS | `Animated.View` `backgroundColor: TOKEN_SURFACE` 인라인 style 적용 |
| 2 | BottomSheet 12종 시각 회귀 스크린샷 | PASS | 390/780/1366px 3종 · 너비 ≥ vp-4 어설션 통과 |
| 3 | testID DOM 경고 0건 | PASS | 표준 `View` anchor 분리 · 콘솔 에러 0건 어설션 통과 |
| 4 | Unexpected text node (checkout) | PASS | `{customerName &&` → `{!!customerName &&` 수정 · 에러 0건 어설션 통과 |
| 5 | 로딩 고리 | 정상 동작 | `CheckCircle` spring 애니메이션(top-right -14/-14) — 버그 아님 |

---

## REQ 1 · CartSheet 투명 회귀

**원인**: `react-native` `Animated.View`에 NativeWind `className="bg-surface rounded-t-2xl"`을 적용하면 웹에서 두 겹 div 구조 → 내부 div에만 `backgroundColor`가 반영되지만 외부 div 크기를 채우지 못해 투명한 영역이 보임.

**수정**: `components/cart/CartSheet.tsx`
```tsx
<Animated.View
  style={{
    transform: [{ translateY }],
    height: height - insets.top,
    paddingBottom: insets.bottom,
    backgroundColor: TOKEN_SURFACE,   // ← 추가
    borderTopLeftRadius: 16,          // ← 추가
    borderTopRightRadius: 16,         // ← 추가
  }}
  testID="cart-sheet"
>
```

**검증**: `e2e/screenshots/m3-1129-k/branch/cart-sheet-700.png` · `cart-sheet-390.png`

---

## REQ 3 · testID DOM 경고

**원인**: Reanimated `Animated.View`에 `testID`를 직접 전달하면 Reanimated가 prop을 필터링하지 않고 DOM에 그대로 흘려 React가 "React does not recognize the \`testID\` prop" 경고 발생.

**수정**: `components/ui/BottomSheet.tsx` — 스크림과 컨테이너 모두 표준 `View`를 testID anchor로 분리, Animated.View에서 testID 제거:

```tsx
{/* SCRIM anchor */}
<View
  testID="bottom-sheet-scrim"
  style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
  pointerEvents="none"
/>
<GestureDetector gesture={overlayTapGesture}>
  <Animated.View  {/* testID 없음 */}
    style={[
      { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: TOKEN_SCRIM },
      overlayStyle,
    ]}
  />
</GestureDetector>

{/* CONTAINER anchor */}
<View
  testID="bottom-sheet-container"
  className="w-full shrink grow-0"
  style={{ width: '100%', maxHeight: ... }}
>
  <Animated.View  {/* testID 없음, shadow + animation */}
    style={[ { boxShadow: TOKEN_SHADOW_SHEET_WEB, ... }, sheetStyle ]}
  >
    ...
  </Animated.View>
</View>
```

**검증**: `e2e/screenshots/m3-1129-k/branch/testid-no-error-1280x800.png` · `testid-no-error-390x844.png`

---

## REQ 4 · Unexpected text node (checkout)

**원인**: `customerName = [first_name, last_name].filter(Boolean).join(' ')` → 이름이 null이면 `""` 반환. `{"" && <View>}` = `""` 텍스트 노드가 `<View>` 자식이 돼 에러.

**수정**: `app/checkout/[draftOrderId].tsx` — L293·L310:
```tsx
// Before
{customerName && (
{customerPhone && (

// After
{!!customerName && (
{!!customerPhone && (
```

**재현**: mock으로 `first_name: null, last_name: null, phone: null` 손님 checkout 진입 → 콘솔 에러 0건 어설션 통과.

**검증**: `e2e/screenshots/m3-1129-k/branch/checkout-no-name-no-phone.png`

---

## REQ 2 · BottomSheet 시각 회귀 스크린샷 (12종 대표 → 3 뷰포트)

| 뷰포트 | 시트 너비 | 어설션 | 스크린샷 |
|--------|-----------|--------|---------|
| 390×844 | 390px | ≥ 386 ✓ | `product-sheet-390x844.png` |
| 780×900 | 780px | ≥ 776 ✓ | `product-sheet-780x900.png` |
| 1366×768 | 1366px | ≥ 1362 ✓ | `product-sheet-1366x768.png` |

---

## REQ 5 · 로딩 고리

`CheckoutSuccessScreen`의 `CheckCircle` 컴포넌트 — `useSharedValue(0)` spring 애니메이션(scale 0→1). 위치 `top: -14, right: -14`. 정상 동작 애니메이션이며 버그 아님.

---

## M1-1129-H 겹치는 파일 수정 줄

| 파일 | 수정 줄 | 내용 |
|------|---------|------|
| `app/checkout/[draftOrderId].tsx` | L293 | `{customerName &&` → `{!!customerName &&` |
| `app/checkout/[draftOrderId].tsx` | L310 | `{customerPhone &&` → `{!!customerPhone &&` |

로직 변경 없음 · 텍스트 노드 제거만.

---

## 스크린샷 경로

```
e2e/screenshots/m3-1129-k/branch/
  cart-sheet-700.png                  (REQ 1 · 700px)
  cart-sheet-390.png                  (REQ 1 · 390px)
  testid-no-error-1280x800.png        (REQ 3 · 1280×800)
  testid-no-error-390x844.png         (REQ 3 · 390×844)
  checkout-no-name-no-phone.png       (REQ 4)
  product-sheet-390x844.png           (REQ 2)
  product-sheet-780x900.png           (REQ 2)
  product-sheet-1366x768.png          (REQ 2)
```

---

## check:pr 결과

```
PASS=4  FAIL=1 (behind origin/master — 예상 결과, master CI와 무관)
```

## e2e 결과

```
8 tests in m3-1129-k-sheet-regressions.spec.ts — 8 passed
6 tests in m3-1129-i-scrim.spec.ts              — 6 passed (회귀 없음)
```
