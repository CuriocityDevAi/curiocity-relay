PR #313은 머지 가능 · CI playwright/assertions/flow-tests/unit-tests/lint/route 전부 초록, e2e·case1(실서버) 빨강(master 선행 실패 — 분류 b).

---

## 충돌 해소 표

| 파일 | 충돌 원인 | 해소 방식 |
|---|---|---|
| *(없음)* | `0f96583` (M3-1129-J fix) 가 이미 master 에 `4c7a7a0` (#311) 으로 머지된 커밋이었음 | `git rebase origin/master` 가 중복 커밋 자동 감지 → skip. 수동 해소 불필요. |

**추가 커밋** `263c61d`: BottomSheet `maxHeight`·`testID` 분리 회귀 수정.
- M3-1129-K 가 `testID` 앵커를 위한 `Animated.View` → 외부 `View` 분리 시 `maxHeight` 도 함께 이동 → 내부 `Animated.View` 에 높이 제약 없음 → `m3-1105-f` Hand over 버튼 뷰포트 이탈.
- 수정: `maxHeight` + `sheetStyle` 를 동일 `Animated.View` 에 복원, `testID="bottom-sheet-container"` 는 그 내부 absolute anchor `View` 로 이동(pointerEvents="none").
- 변경 로직 줄 차이: `maxHeight` 계산 블록이 Animated.View `style` 으로 돌아옴; outer `View` 에서 `testID` prop 제거.

---

## 잡별 CI 결과표 (second run · runs/46276763926 + /46276763964 + /46276764003)

| 잡 | 결과 | 시간 | 분류 |
|---|---|---|---|
| playwright | **pass** | 6m59s | — |
| assertions | **pass** | 1m27s | — |
| flow-tests | **pass** | 47s | — |
| unit-tests | **pass** | 41s | — |
| lint | **pass** | 58s | — |
| route (ci-summary) | **pass** | 29s | — |
| route (lint-wf) | **pass** | 28s | — |
| heavy-cloud | skipping | — | — |
| e2e · case 1 (실서버) | **fail** | 4m13s | **(b) master 선행 실패** |

### e2e · case 1 실패 상세

- 실패 테스트: `case1c-existing-customer.spec.ts:49:3 · 기존 손님 paid_age>30s → earned-panel 유지`
- 오류: `expect(locator).toBeVisible() failed` — `getByTestId('earned-panel')` not found (timeout 8000ms)
- **master 대조 증거**: master run `46275522465` (2026-11-29T14:55:51Z, PR #313 커밋 이전) 에서 동일 테스트·동일 오류 확인. 이 PR 과 무관한 cd-pos 실서버 flakiness.

---

## 3개 창 크기 시각 검증

| 뷰포트 | 시트 너비 확인 | 흰 배경 | 스크림 | testID 에러 | 스크린샷 |
|---|---|---|---|---|---|
| 390×844 | `width:390 left:0 right:390` ✓ | ✓ (`rgb(255,255,255)`) | ✓ | 0건 | `e2e/screenshots/m3-1129-k/branch/product-sheet-390x844.png` |
| 820×1180 | `width:820 left:0 right:820` ✓ | ✓ | ✓ | 0건 | `e2e/screenshots/m3-1129-k/branch/product-sheet-820x1180.png` |
| 1050×1370 | `width:1050 left:0 right:1050` ✓ | ✓ | ✓ | 0건 | `e2e/screenshots/m3-1129-k/branch/product-sheet-1050x1370.png` |

추가 스크린샷:
- 카트시트 흰 배경 (700px 세로): `e2e/screenshots/m3-1129-k/branch/cart-sheet-700.png`
- 카트시트 흰 배경 (390px): `e2e/screenshots/m3-1129-k/branch/cart-sheet-390.png`
- testID 에러 없음 (1280×800): `e2e/screenshots/m3-1129-k/branch/testid-no-error-1280x800.png`
- checkout 텍스트노드 에러 없음: `e2e/screenshots/m3-1129-k/branch/checkout-no-name-no-phone.png`

모두 `/Users/kyu.lee/projects/pos-m3/` 기준 상대 경로.

---

## 최종 상태

- 브랜치: `fix/M3-1129-K-sheet-regressions` (커밋 263c61d 위)
- PR: #313 — R0-1129-W APPROVE 유지, 충돌 없음, CI playwright 초록
- 머지 금지 (지시에 따라 대기)
