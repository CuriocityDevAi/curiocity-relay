# M3-1129-J 리포트 — 바텀시트 폭 회귀 수정

**판정: PASS** · PR #311 · 브랜치 `fix/M3-1129-J-bottom-sheet-width`

## 원인 파일:줄

`components/ui/BottomSheet.tsx` — 두 위치

| 위치 | 증상 |
|------|------|
| `:208` 레이아웃 `View` style | `alignSelf` 미결 → 웹에서 콘텐츠 너비로 수축 |
| `:234` `bottom-sheet-container` `Animated.View` style | NativeWind `className="w-full"` 이 웹 CSS 에 미반영 → `width: 100%` 없음 |

## 근본 원인

#310(M3-1129-I) 에서 스크림을 별도 `position: absolute` Animated.View 로 분리할 때, 레이아웃 컨테이너 View 의 `alignSelf` 가 명시되지 않아 웹 flex 환경에서 `GestureHandlerRootView` cross-axis stretch 미적용. 추가로 `Animated.View`(react-native-reanimated) 에 NativeWind `className` 이 웹 CSS 에 반영되지 않아 `w-full` → `width: 100%` 가 무효화됨(DOM 확인: `bottom-sheet-container` class 목록에 `w-full` 없음).

## 수정

```
레이아웃 View style: alignSelf: 'stretch' 추가
bottom-sheet-container style: width: '100%' 직접 추가
```

## PR 번호

#311 — https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/311

## 세 장 스크린샷 경로 (창 폭 780px)

| 상태 | 경로 |
|------|------|
| ① before-#310 (`a968e66`) | `e2e/screenshots/m3-1129-j/before-310/product-sheet-780x900.png` |
| ② master 현재(좁음) | `e2e/screenshots/m3-1129-j/master/product-sheet-780x900.png` |
| ③ 브랜치(수정) | `e2e/screenshots/m3-1129-j/branch/product-sheet-780x900.png` |

①③ 모두: 전폭, "Iced Tea" 한 줄, Rp 25,000 가시, Add to cart 버튼 가시
②: 중앙 377.7px 폭, "Iced Tea" 두 줄, Add to cart 잘림

## 폭 측정값 표

| 창 폭 | before-#310 | master(좁음) | 브랜치(수정) |
|-------|-------------|-------------|------------|
| 780 | 780px ✅ | 377.7px ❌ | 780px ✅ |
| 1024 | — | 377.7px ❌ | 1024px ✅ |
| 1366 | — | 377.7px ❌ | 1366px ✅ |

## 어설션 파일

`e2e/flows/m3-1129-j-sheet-width.spec.ts` — 창 폭 780·1024·1366 세 가지:
- `bottom-sheet-container.width ≥ viewport.width - 4`
- 780px 에서 "Add to cart" 버튼 가시

## M3-1129-I 자기 검증이 못 잡은 이유

`m3-1129-i-scrim.spec.ts` 는 스크림 크기·opacity·그림자·탭 닫힘만 검증했고, **`bottom-sheet-container` 너비를 측정하지 않았다**. 뷰포트 세 개 모두 너비 단언 없음.

## check:pr

```
 precheck 요약  PASS=5  FAIL=0
  PASS: 머지 여부
  PASS: origin/master 충돌 없음 · 최신 상태
  PASS: lint (소스 변경 없음 — 스킵)
  PASS: typecheck (TS 변경 없음 — 스킵)
  PASS: 단위 테스트
✅ 모든 검사 PASS
```

## Playwright e2e 실행 로그 요약

```
[M3-1129-J vp=780x900]  sheet rect={"left":0,"right":780,"width":780,"top":658,"bottom":900}  ✓
[M3-1129-J vp=1024x768] sheet rect={"left":0,"right":1024,"width":1024,"top":526,"bottom":768} ✓
[M3-1129-J vp=1366x768] sheet rect={"left":0,"right":1366,"width":1366,"top":526,"bottom":768} ✓

m3-1129-i-scrim: 3 passed (scrim·opacity·shadow·tap-close)
m3-1129-c-product-sheet: 3 passed (바닥 고정)
m3-1129-j-sheet-width: 3 passed (폭 가드)
```
