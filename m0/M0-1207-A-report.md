M0-1207-A · PR #197 · 초기화 ✓ · 승인 대기 한 줄 ✓ · 기존 spec 회귀 0 ✓

## 작업 요약

### 구현 내용

1. **[경로 초기화] 버튼** (`sim/core/shell/renderer.js` · `app.js`)
   - [경로 종료] 왼쪽에 추가 · steps=0 시 비활성 (`data-testid-reset-path="reset-path-btn"`)
   - `window.confirm("이번 기록을 지우고 처음부터 다시 할까?")` → state.steps/bubbles 초기화 + iframe 재마운트
   - 승인 대기 상태에서는 헤드 버튼이 [이 경로 승인]/[버리기]로 교체 → reset 버튼 미노출

2. **"마지막으로 종료한 경로" 별도 줄 제거** (`renderer.js`)
   - [경로 종료] 클릭 → 현재 줄 자체가 `state.pathEnded=true` 로 전환
   - 칩 유지(gray 톤 `.timeline-rows-pending`) · 헤드 버튼 = [이 경로 승인] / [버리기]
   - 승인 → pathHistory 비움 + 토스트 "승인됨 · 테스트 대본 저장" + 줄 비움
   - 버리기 → pathHistory 비움 + 토스트 "버림" + 줄 비움

3. **CSS 헤드 레이아웃 그리드 전환** (`index.html`)
   - `.map-head.timeline-head { display:grid; grid-template-columns:1fr auto }` — 393px에서 3버튼 겹침 방지

4. **신규 함수** (`app.js`)
   - `resetPath()` — 초기화
   - `discardPath()` — 버리기
   - `_showPathToast(msg)` — 3초 토스트 헬퍼
   - `renderPathToast()` (`renderer.js`) — `data-testid-path-toast="1"`

5. **plans/sim-vlite-20261206.md** §6-⑥ 갱신 — 결정 M0-1207-A 반영

### 자기 검증 결과

```
SIM_PORT=8196  node sim/core/build/serve.mjs (meros-pos-cd assembled)

R1 timeline   4/4 ✓  (393·768·1280px 겹침 없음)
R1b polish    3/3 ✓  (버튼 미노출·숫자패드·말풍선 차단)
R3 change     5/5 ✓  (승인·전화번호스크럽·서버거절·1개제한·HTML swap)
M0-1207-A     5/5 ✓  (A초기화·A-cancel·B승인대기한줄·C버리기·초기비활성)

합계 17/17 ✓

charter-check: VIOLATIONS 0 30 0 0 0 (30 = A5 기존 위반 · 본 PR 기여 0)
```

### PR

https://github.com/CuriocityDevAi/curiocity-relay/pull/197

### 커밋

088cd560f feat(sim-shell): M0-1207-A — 경로 초기화 버튼 + 승인 대기 한 줄화

### 파일 변경

- `sim/core/shell/renderer.js` — renderTimeline() 개편 · historyRows 제거 · 버튼 세트 전환
- `sim/core/shell/app.js` — resetPath/discardPath/_showPathToast 신규 · hint 갱신
- `sim/core/shell/state.js` — pathToast/_pathToastTimer 필드
- `sim/core/shell/index.html` — 신규 CSS (.map-reset-path-btn/.timeline-rows-pending/grid 헤드)
- `sim/core/shell/__tests__/vlite-m0-1207-a-path-reset.e2e.spec.mjs` — 신규 (5개 테스트)
- `sim/core/shell/__tests__/vlite-m0-1207-a.playwright.config.mjs` — 신규
- `plans/sim-vlite-20261206.md` — §6-⑥ 갱신
