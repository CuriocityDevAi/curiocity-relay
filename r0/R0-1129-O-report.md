# R0-1129-O 리뷰 리포트

**판정: APPROVE**

대상: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/310 (M3-1129-I · 바텀시트 스크림 + 그림자)

---

## 판정 근거

### REQ 1. 막 탭 닫힘 / 시트 안 터치 / 드래그 / #303 아래 붙기

| 항목 | 판정 | 근거 |
|------|------|------|
| ① 막 탭 닫힘 | PASS | `overlayTapGesture`가 scrim `Animated.View`를 직접 감싸고, `dismissOnOverlayPress` 가드 로직은 그대로 유지 |
| ② 시트 안 터치 → 막으로 새지 않음 | PASS | 외부 container는 `pointerEvents="box-none"` → 시트 자식이 먼저 터치를 받고 scrim에는 전달되지 않음. spacer도 `pointerEvents="none"` 유지 |
| ③ 드래그로 닫기 | PASS | `panGesture`는 drag handle에 그대로 부착. `overlayOpacity` shared value가 scrim opacity를 제어하는 구조 동일 |
| ④ #303 아래 붙기·높이 | PASS | `height: windowDimensions.height, minHeight: windowDimensions.height`가 container `View`로 이동. `flex-1 items-center justify-end` 레이아웃 보존 |

### REQ 2. 닫히면 안 되는 시트

| 시트 | `dismissOnOverlayPress` | 판정 |
|------|------------------------|------|
| CustomerLinkSheet | `false` | PASS — 가드 그대로 |
| LinkCustomerSheet | `false` | PASS — 가드 그대로 |
| CartPanel | `false` | PASS — 가드 그대로 |
| login BottomSheet | 기본값(`true`) | PASS — 이메일 선택기이므로 dismissable 의도 맞음. 로그인 폼 자체는 BottomSheet 아님 |

`overlayTapGesture.onEnd()` 안의 `if (dismissOnOverlayPress)` 체크가 scrim 이동 후에도 동일하게 작동.

### REQ 3. 색 토큰

- `constants/brand.ts` → `TOKEN_SCRIM = 'rgba(0, 0, 0, 0.4)'`, `TOKEN_SHADOW_SHEET_WEB = \`0 -4px 24px ${TOKEN_INK}20\`` ✓
- `tailwind.config.js` → `scrim: 'rgba(0, 0, 0, 0.4)'` ✓
- `BottomSheet.tsx` 내 인라인 `rgba(...)` 없음 — `backgroundColor: TOKEN_SCRIM`, `boxShadow: TOKEN_SHADOW_SHEET_WEB`, `shadowColor: TOKEN_INK` 토큰만 사용 ✓

### REQ 4. 테스트 기준 완화 여부

새 파일 `e2e/flows/m3-1129-i-scrim.spec.ts` 추가 (3 tests). 기존 테스트 파일 수정 없음. 기준 완화 없음.

### REQ 5. 직접 실행

**실행**: `pos-m3` worktree (`fix/M3-1129-I-bottom-sheet-scrim`), 2026-11-29

```
npx playwright test e2e/flows/m3-1129-i-scrim.spec.ts --config playwright.config.ts

[M3-1129-I vp=1280x800] scrim rect={"top":0,"left":0,"right":1280,"bottom":800,"width":1280,"height":800}
[M3-1129-I vp=1280x800] scrim opacity=1
[M3-1129-I vp=1280x800] sheet boxShadow="rgba(14, 27, 24, 0.125) 0px -4px 24px 0px"
✓ 1 — 1280x800 (3.8s)
✓ 2 — 1194x834 (3.4s)
✓ 3 — 834x1194 (3.4s)
3 passed (11.4s)
```

**눈으로 판정**: 구분된다.
- master(`5d7f33b`): 시트 뒤 흰색 배경, 스크림 없음
- branch: 반투명 어두운 막(rgba 0,0,0,0.4) + 시트 상단 그림자 + 둥근 모서리 → 판매 화면과 뚜렷하게 구분됨

결제 시트 Sell→결제 흐름 시각 확인: 백엔드 필요로 Playwright 직접 실행 불가. 코드 분석으로 `dismissOnOverlayPress={false}` 가드 동작 확인.

---

## 증거 경로

```
r0/evidence/R0-1129-O/master-1280x800.png       — master: 스크림 없음
r0/evidence/R0-1129-O/branch-scrim-1280x800.png — branch: 어두운 막 + 그림자
r0/evidence/R0-1129-O/branch-scrim-834x1194.png — branch: 세로 뷰포트
```

## PR 코멘트

자가 승인 불가로 COMMENT 제출 완료 (GitHub 계정 동일). 판정 본문은 PR에 기록됨.
