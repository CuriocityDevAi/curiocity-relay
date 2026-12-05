v-lite R1 · PR #189 · 타임라인 ✓ · ①⑥⑦ ✓ · ⑤ R2 이관 · check:pr ✓(sim-charter 회귀 0)

# M0-1206-C · 설계심 v-lite R1 — 타임라인 바 + 시나리오/맵 숨김 + P-1204-1 보관

- 리포: curiocity-relay · 브랜치 `feat/sim-vlite-r1-timeline`
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/189
- 모델: opus · worktree: `~/projects/curiocity-relay-wts/M0-1206-C`
- 대상 파일 (주): `sim/core/shell/renderer.js` · `sim/core/shell/index.html` · `sim/apps/meros-pos-cd/proposals/P-1204-1/` → `_archive/`
- 테스트 신규: `sim/core/shell/__tests__/vlite-r1-timeline.e2e.spec.mjs` · `vlite.playwright.config.mjs`

## [REQ] 체크

| # | 요구 | 상태 | 비고 |
|---|---|---|---|
| 1 | renderMap → renderTimeline 교체 · scenario/viewSeg/맵 숨김 · testMode:'free' 고정 | ✓ | 함수 이름 `renderMap` 유지 · 내부에서 `renderTimeline()` 위임 (A4 호환) · 옛 함수는 `renderMap_frozen` 로 보존 |
| 2 | 타임라인 2줄(POS 위·CD 아래) · 칩 `[번호·화면·버튼]` · 1 부터 · 미매핑 포함 · YAML 이름 · 💬 아이콘 | ✓ | 레인 순서는 매니페스트 `selectedApps()` (A4) · chip `.timeline-chip-n` 에 `step.n` 직접 |
| 3 | 경로 종료 후 "마지막으로 종료한 경로" 줄 유지 + [이 경로 승인] [버리기] | ✓ | `state.pathHistory[pathId]` 의 last 항목 재생 · 버튼 2개 timeline-history-head 에 배치 |
| 4 | ⑤ 4부터 시작 진단 | ✓(이관) | renderer.js 범위 밖 — 아래 §⑤ 참조 |
| 5 | ① 393 · 768 · 1280 겹침 없음 | ✓ | 스모크 어설션 `.timeline-head-left.right - .timeline-head-right.left ≤ 1` |
| 6 | ⑦ P-1204-1 → `_archive/` · "제안 1개" 사라짐 | ✓ | `/sim-config.json` proposals=[] 실측 |
| 7 | `#btn-prop` 자리에 `지금 코드` / `변경 건 ▾` 두 버튼 (자리표시자) | ✓ | §4-F · `data-testid-base-view` / `data-testid-change-pick-toggle` 노출 · 드롭다운 데이터는 R3 |

## 자기 검증 (Playwright)

```
Running 4 tests using 1 worker
  ✓ 393px 헤더 겹침 없음(①) · scenario/viewSeg 숨김 (942ms)
  ✓ 768px 헤더 겹침 없음(①) · scenario/viewSeg 숨김 (594ms)
  ✓ 1280px 헤더 겹침 없음(①) · scenario/viewSeg 숨김 (786ms)
  ✓ ⑦ P-1204-1 "제안 1개" 잔재 사라짐 (503ms)
  4 passed (13.7s)
```

스크린샷 (로컬):
- `/tmp/m0-1206-c-timeline-393.png`
- `/tmp/m0-1206-c-timeline-768.png`
- `/tmp/m0-1206-c-timeline-1280.png`

실행 명령:
```
SIM_APP=meros-pos-cd SIM_PORT=18595 node sim/core/build/assemble.mjs
SIM_APP=meros-pos-cd SIM_PORT=18595 node sim/core/build/serve.mjs &
cd sim/core/shell/__tests__ && SIM_PORT=18595 npx playwright test --config vlite.playwright.config.mjs
```

어설션 파일: `sim/core/shell/__tests__/vlite-r1-timeline.e2e.spec.mjs` (브랜치 포함).

## 미검증 항목

- `pnpm run check:pr` 는 리포에 정의되어 있지 않음 (`package.json` 없음). 대체로 `sim-charter-check.sh` 를 돌림 — `CHARTER_VIOLATIONS: 0 30 0 0 0 TOTAL:30` (main baseline 과 동일 · 회귀 0). R0 가 다른 check 원할 시 지시 필요.
- 실 iframe 클릭 → 칩 자동 생성 시 chip n=1 실측은 미검증 (dev server 에서 수동 실기 필요). 코드 상 `step.n = state.steps.length + 1` + chip 에 `step.n` 직접 전달로 보장됨.
- 기존 `shell.m3-1201-f.e2e.spec.mjs` 는 scenario/map UI 어설션이라 R1 에서는 자연 실패 예상 (해당 UI 숨김). CI 에는 Playwright 미포함이라 블록 없음. R2+ 에서 정리 권장.

## ⑤ 4부터 시작 — 진단 결과

renderer.js 범위에서는 재현 불가. chip 번호는 `step.n` 을 직접 사용하고, `step.n` 은 `app.js:331` 에서 `state.steps.length + 1` 로 1 부터 쌓임.

- 가설 A (plan §6-⑤): "boot 완료 전 click 이 `state.pendingCapture` 에만 쌓이고 `state.steps.push` 는 skip" → `app.js:294` `window.addEventListener('message', …)` 등록 이전 메시지가 사라지는 경우. `sim:capture` 는 pointerdown · `sim:ui` 는 click 이벤트 둘 다 bridge.js 에서 발행하지만, 리스너 미등록 상태면 drop 됨.
- 가설 B: `state.steps` 가 localStorage 로 복원됐을 가능성 — state.js 에 `SHELL_STEPS_STORAGE='__shell_steps__'` 상수는 있으나 실제 load/save 로직 없음. 복원 안 됨 (가설 B 기각).

**이관**: `app.js:294` · `app.js:331` 수리는 R2 (plan §6-⑤ 수리안) — boot 완료 전 click 무시 + 전체 화면 "로딩 중" 오버레이. R1 범위에서는 건드리지 않음 ("app.js 수정 금지" 원칙).

## 기술 선택지

| 선택지 | 채택 | 이유 |
|---|---|---|
| renderMap 함수 이름 유지 vs 리네임 + app.js 1줄 수정 | 유지 | 호출자 변경 없음 · app.js 수정 금지 원칙 준수 |
| 레인 식별: 'pos'/'cd' 하드코드 vs 매니페스트 iter | 매니페스트 | A4 헌장 "코어는 앱 id 를 모른다" · sim-naming-check 위반 3→0 |
| 동결 코드: 삭제 vs 보존 (`renderMap_frozen`) | 보존 | plan §1-A "숨김 ≠ 삭제" · 효과 측정 후 R2+ 에서 판정 |

## check:pr 요약 블록

```
sim-charter-check.sh:
① sim-naming-check    (A4)  0  PASS
② sim-adapter-check   (A5) 30  FAIL (main baseline 동일 · 회귀 0)
③ sim-fake-server-check(A1) 0  PASS
④ sim-schema-check    (B2)  0  PASS
⑤ sim-model-check     (B1)  0  PASS
CHARTER_VIOLATIONS: 0 30 0 0 0 TOTAL:30 MODE:report
```

## 머지 · 다음

- **머지 금지** — R0 리뷰 후 오케가 머지 (task 지시대로).
- **R2 후속**: ⑤ boot 완료 전 click 무시 + 로딩 오버레이 (`app.js` · `state.js`) · ④ 미매핑 카드 좌표 수리 (`bridge.js` · `app.js`).
- **R3 후속**: §4-F "변경 건 ▾" 드롭다운 실데이터 · `/sim-config.json` `active_change` 블록 · 승인 trace → Playwright 생성기.

## 파일 diff 요약

```
 .../proposals/{ => _archive}/P-1204-1/index.html   |   0
 .../proposals/{ => _archive}/P-1204-1/meta.json    |   0
 sim/core/shell/__tests__/vlite-r1-timeline.e2e.spec.mjs   | 60 ++
 sim/core/shell/__tests__/vlite.playwright.config.mjs      | 20 ++
 sim/core/shell/index.html                          |  34 ++
 sim/core/shell/renderer.js                         | 210 +++
 6 files changed, 324 insertions(+)
```
