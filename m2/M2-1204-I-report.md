PR #184 · 경로 종료 ✓ · 화면 초기화 ✓ · 모드 전환 초기화 ✓ · TEST TYPE ✓ · 실측 스샷 미검증(CI 환경)

## 작업 요약

**PR**: https://github.com/CuriocityDevAi/curiocity-relay/pull/184  
**브랜치**: `feat/sim-map-v2-r4`  
**커밋**:
1. `9bf80c486` — feat(sim-shell): M2-1204-I — 맵 v2 R4 경로 종료·TEST TYPE·모드 전환 초기화
2. `08d62fa7f` — fix(sim-shell): M2-1204-I — 미승인 badgeClass·b-unapproved CSS·endPath save:true 보정

## 구현 내용

### REQ 1 — [경로 종료] 버튼 · 승인 활성 (R067)
- 맵 헤드 우측 `endPathBtn` 추가 (renderer.js)
- 클릭 시 `endPath({ save: true, savedAs: '미승인' })` 호출:
  - `state.steps = []` · `state.currentStep = 0` · `state.bubbles = []` 초기화
  - `mapExpandedParents/More/screenExpanded` clear
  - 각 iframe `src = data-src + ?_t=<now>` 재 mount (DB 건드리지 않음)
  - `state.pathHistory[pathId]` 에 steps/bubbles 보관 + `pathStatuses[pathId] = '미승인'`
  - `state.pathEnded = true` → 승인 버튼 활성
- [이 경로 승인] 버튼: `!state.pathEnded` 일 때 `.disabled` 클래스 + `title='경로 종료 후 활성화'`
- `approvePath()` guard: `if (!state.pathEnded) return;`

### REQ 2 — 한 바퀴 끝 제안 바 (R069)
- `sim:done` 수신 → `state.pendingEndSuggest = true`
- 이후 `onUi()` 에서 `step.screen === '1' && steps.length > 1` → `state.endSuggest = true`
- `renderEndSuggestBanner()` (ui.js): "한 바퀴 끝났어요. 경로 종료할까요? [종료] [계속]"
- 10초 후 자동 사라짐 · 강제 아님 — [계속]으로 무시 가능

### REQ 3 — 모드 전환·시나리오 선택 초기화 (R070)
- 자유↔시나리오 전환: `requestModeSwitch()` — `steps.length > 0` 이면 `state.switchDialog` 설정
- 시나리오 경로 선택: `renderPathPopover()` onClick — steps 있으면 switchDialog 설정
- `renderSwitchDialog()` (ui.js): [저장 후 전환] / [버리고 전환] / [취소] 모달

### REQ 4 — TEST TYPE (R071)
- 맵 타이틀 '시나리오' → `'TEST TYPE(테스트 유형)'`
- 자유 모드 시 경로 토글 영역 → `.path-free-indicator` "자유 테스트 중" (gray)

## 버그픽스 커밋 (`08d62fa7f`)

| 항목 | 오류 → 수정 |
|------|------------|
| `badgeClass()` | `'미승인'` case 누락 → `'row-badge b-unapproved'` 추가 |
| `index.html` CSS | `.b-unapproved` 미정의 → `background:#FDE3C8; color:#8A4300` 추가 |
| `endPathBtn` onClick | `endPath({ save: false })` → `endPath({ save: true, savedAs: '미승인' })` |
| 제안 바 [종료] | 동일 → 동일 수정 |
| `renderPathPopover` counts | `'미승인'` 카운트 누락 → 추가 + 필터 칩 |

## 건드린 파일

| 파일 | 주요 변경 |
|------|-----------|
| `sim/core/shell/state.js` | `pathHistory` · `pathEnded` · `endSuggest` · `pendingEndSuggest` · `switchDialog` 필드 추가 |
| `sim/core/shell/app.js` | `endPath()` · `approvePath()` guard · `sim:done` 핸들러 · `onUi()` 첫 화면 감지 · render() 슬롯 2개 추가 |
| `sim/core/shell/ui.js` | `renderEndSuggestBanner()` · `renderSwitchDialog()` · `applySwitchPending()` · renderPathPopover 수정 |
| `sim/core/shell/renderer.js` | TEST TYPE 타이틀 · `requestModeSwitch()` · `path-free-indicator` · `endPathBtn` |
| `sim/core/shell/index.html` | CSS: `.approve-btn.disabled` · `.map-end-path-btn` · `.path-free-indicator` · `.end-suggest-bar` · `.switch-dialog*` · `.b-unapproved` |

## 실측

미검증 — CI runner 환경으로 브라우저 직접 실행 불가. 스샷 없음. 어설션 파일 없음.  
JS syntax check (`node --check`) 전체 통과.

`screen='1'` 감지는 POS bridge 가 보내는 실제 screen 값에 의존 — 다를 경우 첫 화면 감지 조건 조정 필요.
