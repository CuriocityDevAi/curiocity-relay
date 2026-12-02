# M3-1202-D · 설계심 V-1 — 하단 "단계 기록" → 지도 통합

PR #126 · verify 19/19 (storeport 기동 재사용 · 8095) · 단계 기록 영역 0 ✓ · 노드 점프 ✓ · 💬 ✓ · ＋ ✓

## 결과
- 브랜치 `feat/sim-v1-map-merge` ← base `test/sim-v0-preserve` (relay #122 · 42 스펙 기준선).
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/126
- verify: 45/45 ✓ (REQUIRED_OK 42 → 45).

## 바뀐 점
- `sim/core/shell/app.js` — `renderSteps`(하단 .steps-wrap) 제거. 지도 노드가 단계 기록 역할. `renderSelBar` · `stepPathMatch` · `toggleInsert` 도 dead code 로 제거. renderSummary 는 "오케 정리 · 바뀐 점" 만 남김.
- `sim/core/shell/app.js` — 지도 chip 에 `data-testid-map-node="step-N"` (N=걸은 첫 스텝). 노드 사이 ＋ 버튼 + EVENT 선택 메뉴 (path.events 중복 제거 소스). 💬 아이콘 버튼은 노드가 담은 walkedSteps 전체의 말풍선 합을 표시.
- `sim/core/shell/app.js` — `state.bubbleSidePanelStep` · `state.insertMenuAt` 신규 상태. Escape 는 둘을 먼저 닫음.
- `sim/core/shell/app.js` — `renderBubbleSidePanel(step)` 신규. 기존 bubble-pane 구현을 그대로 이관, 셀렉터 전부 유지 (`bubble-edit-ta-${id}` · `data-testid-bubble-edit="edit-{id}"` · `-del` · `-edit-input` · `-edit-save` · `-edit-cancel` · `data-testid-undo-toast` · `data-testid-undo`).
- `sim/core/shell/app.js` — `renderEventPicker(i, pathEvents)` 신규. 메뉴 셀렉터 `[data-testid-map-insert^="insert-"]`, `[data-testid-map-insert-menu^="menu-"]`, `[data-testid-map-insert-event^="event-"]`.
- `sim/core/shell/index.html` — steps/step-card/step-slot CSS 제거. `.bubble-side-panel` · `.map-chip-bubble` · `.map-insert-wrap` · `.map-insert-btn` · `.map-insert-menu` 신규.
- `sim/core/model/coverage.mjs` — 신규. `computeNodeCoverage(boxes, steps, mapMode)` + `summarizeCoverage(coverage)`. V-2(색 4단계·안 가본 길) 가 재사용. 앱 이름 하드코드 0.
- `sim/verify/kyu-walkthrough.spec.mjs` — A-noscroll sanity 를 `section.map-wrap` 로 교체. C-jump 셀렉터 → `[data-testid-map-node="step-3"]`. E-edit/E-delete 는 사이드 패널 열고 수행. I-inline 수정 테스트도 패널 열고 수행. N-insert-step 는 지도 ＋ → EVENT 선택지 클릭 경로로 교체. 신규 테스트 `V1 지도 통합` 에서 세 단언(no-step-record · bubble-icon · event-picker) 생성.
- `sim/verify/run.sh` — `REQUIRED_OK=42 → 45`.

## 기술 선택지 (권장안 적용 · PR 본문 §기술 선택지 참고)
1. **＋ EVENT 소스** = `curPath.events` (paths.json · machine.js build 산출물). 셸이 머신을 import 하지 않아 A4 유지.
2. **💬 범위** = 노드가 포함한 walkedSteps 전체의 말풍선 합. 재방문 노드가 여러 step 을 담을 때도 한 지점에서 묶임.
3. **사이드 패널 저장·삭제·되돌리기** = 기존 bubble-pane 구현을 그대로 이관. 셀렉터·단축키·되돌리기 5초 토스트 전부 보존.

## verify 로그 요약 (`bash sim/verify/run.sh`)
```
[run.sh] 셸 소스 → sim-out 동기화
[run.sh] 서버 이미 8095 에서 실행 중 — 재사용
Running 19 tests using 1 worker
  ✓ 1..18  kyu-walkthrough.spec.mjs (A·B·C·D·E·F·G·I·H·J·K·L·M·N·P·V1)
  ✓ 19     serve-double-start.spec.mjs
  19 passed (59.8s)
[run.sh] ✓ 42 단언 전수 통과: ✓45/45
```
스크린샷 디렉토리: `~/curiocity-live/verify/2026-12-02T14-35-37/`
V-1 맵 샘플: `~/.hub-runner/reports/m3/M3-1202-D/map-v1.png` (37-V1-03-event-picker.png · ＋ 메뉴 열린 상태).

## Kyu 실기 1줄
자유 테스트 → 맵 3번 노드 클릭 → 그 단계 복원 · 💬 아이콘 보이는지.

## 보존
- `plans/sim-v2-rebase-20261202.md §4` 보존 28 항목 재확인. 셀렉터 변경은 §4.1 표 (9·13) 범위에만 들어감.
- 포트 8093/8095 미접근 (M2-1202-G·R0-1202-E 소유 그대로 · 공유 OUT_DIR `~/curiocity-live/sim-out/meros-pos-cd/shell/` 에만 shell 소스 cp — 기존 serve.mjs 가 그 자리를 읽어 서빙).
- Kyu 폴더 브랜치 전환 0 · 작업은 `~/projects/curiocity-relay-wts/M3-1202-D` worktree 전용.
- 운영 DB·운영 xendit·keychain·8081/8082 미접근.

## 범위 밖 (큐 §5)
- S7 "[수정] 원문 빈칸" · "채널 push 로그" · "보내기 disabled" (V-6) 미수정.
- 색 4단계 · 두 모드 (V-2) 미수정.
