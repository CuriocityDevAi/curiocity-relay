# M0-1205-D 완료 보고

PR #188 — 구현/테스트/완주 팝업 모두 ✅ — 콘솔 에러 0

## 결과 요약

| 항목 | 상태 |
|------|------|
| PR | #188 (no-merge) |
| 구현 | ✅ |
| 단위 테스트 (node:test 6개) | ✅ 6/6 통과 |
| E2E (Playwright 5개) | ✅ 5/5 통과 (15.3s) |
| 완주 팝업 | ✅ |
| 콘솔 에러 | 0 |

## PR

https://github.com/CuriocityDevAi/curiocity-relay/pull/188

브랜치: `feat/sim-gamma3-scenario-path` → `main` (no-merge)

## 구현 (R-γ3)

### 핵심 로직 (app.js)

- `buildScenarioExpectedIds(pathId)`: `state.approvedTraces[pathId]` → localStorage `__sim_scenario_ref__<pathId>` 순으로 기준 경로 로드. testid → actionId 매핑 후 중복 제거한 `ids[]` 반환.
- `refreshScenarioGuidance(pathId)`: 경로 선택/모드 전환 시 호출. `scenarioExpectedIds`, `scenarioHasRef`, `scenarioTestidToActionId` 갱신. **R062 대응**: expected 액션이 속한 화면을 `state.screenExpanded`에 추가해 자동 펼침.
- `onUi()` 확장: `scenarioTestidToActionId`로 밟은 액션이 expected 집합 밖이면 `scenarioOffPathBar=true`. 모든 expected 밟으면 `scenarioMatchDialog` 세팅.

### 색상 (renderer.js)

`colorForAction()` — `ctx.expectedSet` 기반 4단계:
- `expected` (노랑): 시나리오 모드 + expectedSet에 있음 + 미밟음
- `walked` (초록): 밟음 + expectedSet에 있음
- `off-path` (빨강): 밟음 + expectedSet 밖
- `unvisited` (○): 나머지

"다음" 뱃지: `nextActionId` = 아직 안 밟은 expectedIds 중 첫 번째.

### UI (ui.js / index.html)

- `renderScenarioOffPathBanner()`: 이탈 시 화면 상단 빨강 배너 (`data-testid-scenario-offpath="offpath-bar"`). "되돌아가기 안내" / "자유 테스트로 전환" 버튼.
- CSS: `--chip-*` 변수 사용. raw hex 없음.

## Playwright 검증 상세

```
✓ [1] no-ref 안내    no-ref 안내 보임: true
✓ [2] 노랑 초기화   hasRef=true, expected 칩=1, '다음' 뱃지 1개
✓ [3] 초록 진행     offPathBar=false (expected 2개 밟은 후 이탈 없음)
✓ [4] 빨강 이탈     scenarioOffPathBar=true, 배너 DOM visible=true
✓ [5] 완주 팝업     scenarioMatchDialog={pathId:"53ca02d292",...}, 콘솔 에러 0
```

PATH_ID: `53ca02d292` (QRIS 결제 경로)
REF_STEPS: `['pos:product-list', 'pos:cart-pay', 'pos:checkout-pay-qris']`

## 커밋 목록

| SHA | 설명 |
|-----|------|
| `3315a43` | feat(sim): R-γ3 시나리오 모드 — 가야 할 길 노랑/밟으면 초록/벗어나면 빨강 |
| `b1e4cfe` | fix(sim): R-γ3 — 시나리오 경로 화면 자동 펼침 (접힌 화면 뱃지 미노출 수정) |
| `b7debf8` | test(sim): R-γ3 Playwright 검증 스펙 + 커스텀 설정 추가 |

## 특이사항

**R062 접힘 대응**: 화면은 기본 접힘(R062). `refreshScenarioGuidance` 에서 expected 액션 소속 화면을 `screenExpanded`에 추가해야 노랑 뱃지가 DOM에 렌더됨. 이를 발견·수정 후 테스트 [2] `expected 칩=0 → 1` 로 개선.

**map-lane 포인터 이벤트**: `.map-lane-horizontal` div가 포인터 이벤트를 가로채므로 Playwright `.click()` 대신 `page.evaluate(() => element?.click())` JS 클릭 사용.

**approved_traces 비어있음**: 실제 경로의 `approved_traces`는 비어있어 localStorage 폴백 경로로만 동작. localStorage `__sim_scenario_ref__<pathId>`에 ref 주입 후 테스트.
