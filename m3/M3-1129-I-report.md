# M3-1129-I 리포트

DONE

## 조사 결과

- **스크림 제거 여부**: PR#303이 `BottomSheet.tsx`를 수정했지만 `bg-ink/50` 클래스는 제거하지 않았음. PR#303 이전부터 존재.
- **실제 원인**: Reanimated `Animated.View`에 NativeWind 클래스(`bg-ink/50`)를 사용하면 웹에서 background가 렌더되지 않는 문제. #303에서 발견된 "점 문제"(0×0 렌더)와 동일 원인 — Reanimated worklet 인라인 스타일과 NativeWind CSS class 충돌.
- **구조**: `product-details.tsx`는 `BottomSheet` 공통 부품을 사용하는 라우트 모달. 공통 부품에서 수정하면 모든 시트 적용 가능.

## 적용된 시트 목록

| 시트 | 파일 |
|------|------|
| 상품 상세 | `app/product-details.tsx` |
| 주문 상세 | `app/orders/[orderId].tsx` |
| 고객 연결 | `components/loyalty/LinkCustomerSheet.tsx` |
| 고객 연결(후) | `components/orders/LateLinkCustomerSheet.tsx` |
| 환불 재시도 | `components/orders/RefundRetrySheet.tsx` |
| 취소/환불 | `components/orders/VoidRefundSheet.tsx` |
| 풀필먼트 | `components/orders/FulfillSheet.tsx` |
| 사전주문 입력 | `components/payment/PreorderInputs.tsx` |
| 고객 연결(결제) | `components/payment/CustomerLinkSheet.tsx` |
| 날짜 필터 | `components/DateRangeFilter.tsx` |
| 다중 선택 | `components/MultiSelectFilter.tsx`, `components/form/BaseSelectField.tsx` |
| 로그인 | `app/login.tsx` |

## 변경 내용

- `constants/brand.ts`: `TOKEN_SCRIM = 'rgba(0,0,0,0.4)'`, `TOKEN_SHADOW_SHEET_WEB` 추가
- `tailwind.config.js`: `scrim: 'rgba(0,0,0,0.4)'` 토큰 추가
- `components/ui/BottomSheet.tsx`:
  - `bg-ink/50` NativeWind class 제거
  - 별도 `Animated.View testID="bottom-sheet-scrim"` (absolute, full-screen, `backgroundColor: TOKEN_SCRIM`) 추가
  - `overlayTapGesture` → scrim view로 이동 (막 탭 시 닫힘 유지)
  - `Animated.View testID="bottom-sheet-container"` 에 upward shadow 추가
    - web: `boxShadow: TOKEN_SHADOW_SHEET_WEB` + `borderTopLeftRadius: 16`
    - iOS: `shadowColor: TOKEN_INK`, `shadowOffset: {width:0, height:-4}`, `shadowOpacity: 0.12`, `shadowRadius: 16`
    - Android: `elevation: 24`

## PR

https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/310

## 증거 경로

- master (스크림 없음): `e2e/screenshots/m3-1129-i/master/scrim-1280x800.png`
- branch (막 + 그림자): `e2e/screenshots/m3-1129-i/branch/scrim-1280x800.png`
- branch 추가: `e2e/screenshots/m3-1129-i/branch/scrim-1194x834.png`, `scrim-834x1194.png`

## Playwright 실행 로그 (어설션 파일: `e2e/flows/m3-1129-i-scrim.spec.ts`)

```
M3-1129-I vp=1280x800: scrim rect={"top":0,"left":0,"right":1280,"bottom":800,"width":1280,"height":800}
M3-1129-I vp=1280x800: scrim opacity=1
M3-1129-I vp=1280x800: sheet boxShadow="rgba(14, 27, 24, 0.125) 0px -4px 24px 0px"
✓ 스크림 전체 화면 · opacity>0 · 탭 닫힘 — 1280x800 (3.1s)
M3-1129-I vp=1194x834: scrim rect={"top":0,"left":0,"right":1194,"bottom":834,"width":1194,"height":834}
M3-1129-I vp=1194x834: scrim opacity=1
M3-1129-I vp=1194x834: sheet boxShadow="rgba(14, 27, 24, 0.125) 0px -4px 24px 0px"
✓ 스크림 전체 화면 · opacity>0 · 탭 닫힘 — 1194x834 (3.4s)
M3-1129-I vp=834x1194: scrim rect={"top":0,"left":0,"right":834,"bottom":1194,"width":834,"height":1194}
M3-1129-I vp=834x1194: scrim opacity=1
M3-1129-I vp=834x1194: sheet boxShadow="rgba(14, 27, 24, 0.125) 0px -4px 24px 0px"
✓ 스크림 전체 화면 · opacity>0 · 탭 닫힘 — 834x1194 (3.4s)
3 passed (10.9s)
```

기존 M3-1129-B/C 테스트 6/6 통과 (회귀 없음).

precheck: PASS=5 FAIL=0
