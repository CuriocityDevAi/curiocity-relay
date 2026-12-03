# M1-1203-T · R-β2 · 액션 지도 색 4단계

PR #168 · 초록 ✓ · 노랑 ✗(변환 전 — fixture 가 action id 없음 · R-δ 예정) · 빨강(미매핑) ✓ · ○ ✓ · 헌장 29/29 · e2e ✓

## 요약
- plans/sim-action-map-20261203.md R-β2 수용 조건 통과. 자유 모드에서 밟은 액션 초록 + ✓<step#> (복수 ✓1 ✓5), 안 가본 액션·화면에 ○, 지도 밖 testid 누르면 맵 아래 빨강 "미매핑(N)" 섹션. 시나리오 모드는 fixture 변환 전이라 "변환 전" 안내 1줄(§4.3 · R-δ 예약).
- 결정 지도(ledger/decision-action-map-20261203.md) 1~5 반영: 번호 깊이 3단 유지(자식 박스 체계 R-β1 기반), 안 가본 화면 머리 ○ (결정 4), 미매핑 클릭 빨강 (결정 3).

## 파일 요약
- sim/core/shell/app.js (+205/-16)
  - classifySteps(state.steps, state.actionMap) → { byActionId, unmapped }
  - buildActionIndex(screens) — (app, testid) → action[], non_action_testids Set
  - colorForAction (plan §5.2 4분기): walked · expected · off-path · unvisited
  - screenIsUnvisited (결정 4): 자식 액션까지 뒤져 "안 가본 화면" 여부
  - renderActionLine: 색 class + data-action-color + 뱃지 (✓N 복수 · ○ · 길 · ✗)
  - renderScreenBox: 안 가본 화면이면 머리에 ○ (data-testid-map-screen-unvisited)
  - renderMap: 시나리오 모드 "변환 전" 안내 · 맵 아래 미매핑 빨강 섹션 · ctx wiring
- sim/core/shell/index.html (+47)
  - .map-action-badge.{walked|expected|off-path|unvisited} 색 4단계 CSS (의미 색 변수 재사용)
  - .map-action-line.map-action-{walked|expected|off-path} 배경
  - .map-screen-unvisited · .map-scenario-notice · .map-unmapped(+row+head)
- sim/core/shell/__tests__/shell.m3-1201-f.e2e.spec.mjs (+16/-1)
  - R-β2 initial — 1.1 ○ · 화면 1 머리 ○
  - R-β2 scenario-notice — 시나리오 모드 "변환 전" 안내
- sim/core/shell/__tests__/playwright.config.mjs (신규 · SIM_PORT 지원 기본 18095)
- sim/apps/meros-pos-cd/__tests__/shell/shell.m1-1201-f.e2e.spec.mjs (+57)
  - M1-1203-T walked · walked-multi · unmapped · non-action-ignored (4개)
- sim/apps/meros-pos-cd/__tests__/shell/playwright.config.mjs (SIM_PORT 지원 · testMatch 확장)

## 실행 로그
### 셸 자체 e2e (alt 포트 18095 · Kyu 포트 8093/8095 안 침범)
```
# core (sim/core/shell/__tests__)
Running 8 tests using 1 worker
  ✓ R-β1 map-title · lanes · screen-box · action-line · goes_to · toggle-removed (6개)
  ✓ R-β2 initial — 1.1 ○ · 화면 1 머리 ○
  ✓ R-β2 scenario-notice — 시나리오 모드 "변환 전" 안내
8 passed (5.9s)

# apps (sim/apps/meros-pos-cd/__tests__/shell · shell.m1-1201-f 만)
Running 6 tests using 1 worker
  ✓ E-screen-select
  ✓ M1-1203-T walked — 자유 모드 클릭 시 액션 초록 + ✓<step#>
  ✓ M1-1203-T walked-multi — 같은 액션 두 번 밟으면 ✓1 ✓2
  ✓ M1-1203-T unmapped — 미매핑 testid 누름 → 맵 아래 빨강 섹션
  ✓ M1-1203-T non-action-ignored — non_action_testids 는 미매핑 아님
  - F-prop-ver-back (제안 2개 없음 · skip)
5 passed · 1 skipped (5.3s)
```

### 헌장 검사 (scripts/sim-charter-check.sh)
```
# PR 브랜치
① sim-naming-check    (A4) 0  PASS
② sim-adapter-check   (A5) 29 FAIL
③ sim-fake-server-check(A1) 0 PASS
④ sim-schema-check    (B2) 0 PASS
⑤ sim-model-check     (B1) 0 PASS
TOTAL 29

# main 베이스라인 (git stash 후 재실행)
TOTAL 29

Δ = 0 (증가 없음)
```

## 스샷 (shots/)
- 01-free-initial.png — 자유 모드 초기 상태 · 모든 액션/화면 ○
- 02-free-cash.png — 자유 모드 현금 결제 1건 (1.1 sell-top-bar → 3.5 cart-pay → 4.1 checkout-pay-cash → 5.5 cash-process) · ✓1~✓4 초록
- 03-free-unmapped.png — 미매핑 testid 1회 → 맵 아래 빨강 "미매핑 (1)" 섹션
- 04-scenario-notice.png — 시나리오 모드 "변환 전" 안내 노랑 띠

## 어설션 파일
- sim/core/shell/__tests__/shell.m3-1201-f.e2e.spec.mjs (R-β2 initial · scenario-notice)
- sim/apps/meros-pos-cd/__tests__/shell/shell.m1-1201-f.e2e.spec.mjs (M1-1203-T walked · walked-multi · unmapped · non-action-ignored)

## 선택지 · 권장안
- 다음 라운드 R-δ (변환기): 기존 scenario fixture(53ca02d292 등)의 cells 배열을 action id 로 변환해 state.actionMap 과 함께 expectedSet 을 셸에 주입. 그러면 노랑 하이라이트가 자동으로 뜬다.
- 다음 라운드 R-β3 (R060): map-section 세로 손잡이 + 전체/지나갈 길만 토글(scenario 모드 전용).
- 이번 라운드에서 색만 분기하고 클릭 핸들러(＋·💬)는 액션 단위로 옮기지 않음 → R-γ 로.

## PR 본문 요약 (3줄)
- R002 색 4단계·R003 안 가본 길 수용 (plan §5.2·§5.3).
- app.js 색 매핑 엔진 + 뱃지 + 미매핑 섹션 + 시나리오 "변환 전" 안내.
- 셸 e2e core 8/8 · 앱 5/5 green · 헌장 증가 0.
