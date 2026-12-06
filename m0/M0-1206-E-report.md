R1 보완 · PR #191 · YAML 이름 ✓ · 숫자패드 묶음 ✓ · 상단 중복 제거 ✓ · 말풍선 승인 차단 ✓ · raw hex 0 ✓

## 요약

설계심 v-lite R1 (타임라인) 이 Kyu 실기에서는 돌았지만, 오케 검토에서 계획서(`plans/sim-vlite-20261206.md` §2-1·2-2·2-3·2-5) 미충족 4건 발견 + R2 리뷰에서 로딩 오버레이 raw hex 2개. R3 (변경 건) 전에 전부 교정.

## 변경 (PR #191 · branch `feat/sim-vlite-r1b-polish`)

- `sim/core/shell/renderer.js`
  - `shortenScreenPath()` — 미해결 경로에서 ID 토큰 (`order_…` · 10자 이상 영숫자 · 4자리 이상 연속 숫자) 제거 후 `/checkout/…` 로 축약.
  - `timelineScreenName()` — YAML `screens[].name` 매핑 fallback 경로 축약.
  - `findActionForStep()` + `isNumpadGroup()` — YAML `action_groups` 중 모든 멤버 label 이 `/^[0-9]$/` 인 그룹 자동 감지.
  - `renderTimelineChip()` — 숫자패드 단일 입력도 그룹 이름 표시 (digit 값 노출 금지).
  - `renderTimelineNumpadBatch()` + `renderTimelineRow()` 수정 — 같은 화면 · 같은 숫자패드 그룹 연속 입력 묶음 칩 1개, 범위 (`6~15`) + 자릿수 (`(10자리)`) 표시.
  - history 승인 버튼 — 말풍선 남은 경로는 disabled + `data-bubble-block=1` + 안내 `말풍선이 있는 경로는 변경 건으로 보내세요`.
- `sim/core/shell/app.js`
  - 상단 `seg` (지금 코드 0 / 제안 N / ▾) + `#btn-approve` 삭제. 힌트에서 `1·2·3 제안` · `0 지금 코드` 안내 제거.
  - `lastHistoryHasBubbles()` guard — `approvePath()` + `⌘A` arm 핸들러 둘 다 차단.
  - 로딩 오버레이 raw hex `#5E5E59` · `#D0D0C8` → `var(--ink-sub)` · `var(--color-border)`.
  - 테스트 훅 `window.__shell_render__` 노출.
- `sim/core/shell/index.html`
  - history 승인 안내 · `.timeline-history-approve:disabled` · 묶음 칩 · 미매핑 접힘 뱃지 스타일 (모두 CSS 변수만).
- `sim/core/shell/ui.js`
  - `renderUnmappedCardStack()` 기본 접힘 — 뱃지 `미매핑 N ▴` 만 노출. popup · `state.unmappedExpanded` 로 펼침. 오케 정리 · 손님 프레임 가림 방지.
  - "제안" → "변경 건" 문구 교체.
- `sim/core/shell/state.js` — `unmappedExpanded: false` 플래그.
- `sim/core/shell/__tests__/vlite-r1b-polish.e2e.spec.mjs` (new · 3 tests) + `vlite-r1b.playwright.config.mjs`.

## 자기 검증 (Playwright · 1280 viewport · 실제 브라우저)

```
✓ 상단 중복 정리 — #btn-prop · #btn-approve 비표시, 변경 건 토글 하나만 (673 ms)
✓ 칩 YAML 이름 + 숫자패드 묶음 — order_ 노출 금지 · 4자리 연속 숫자 금지 · 번호 입력 칩 1개 (954 ms)
✓ 승인 규칙 (가) — 말풍선 단 경로는 [이 경로 승인] disabled (887 ms)
3 passed (13.3s)
```

- `order_` · 연속 4자리 숫자 비노출 어설션 ✓
- 숫자패드 묶음 칩 `data-testid-timeline-chip-batch` count = 1 ✓
- `#btn-prop` · `#btn-code` · `#btn-approve` count = 0 · `[data-testid-change-pick-toggle="1"]` visible ✓
- `[data-testid-timeline-approve="1"]` disabled + `data-bubble-block="1"` + `[data-testid-timeline-bubble-note="1"]` visible ✓

기존 R1 테스트 `vlite-r1-timeline.e2e.spec.mjs` (4 건) 전부 pass — 회귀 없음.

스크린샷:
- `/tmp/m0-1206-e-top-cleanup.png` (상단 중복 정리)
- `/tmp/m0-1206-e-chips.png` (칩 YAML 이름 + 숫자패드 묶음)
- `/tmp/m0-1206-e-bubble-block.png` (말풍선 승인 차단)

## sim-charter-check 회귀

main (stash 전) · 보완 (stash 후) 둘 다 `CHARTER_VIOLATIONS: 3 30 0 0 0 TOTAL:33`. 회귀 0.

## 머지

머지 금지 — R0 (오케) 후 소관.

## PR

https://github.com/CuriocityDevAi/curiocity-relay/pull/191
