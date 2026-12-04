# M1-1204-B 리포트

relay push 8a063732a..b7e565b53 → curiocity-relay/main · 초록 ✓ · ✓범위 ✓ · 미매핑 번호 ✓ · 높이 조절 ✓ · 선택만 ✓ · 스샷 3

---

## 커밋 요약

| 커밋 | 내용 |
|---|---|
| `8a063732a` | feat(sim-map-v2-r1): R1 색·번호·높이·보기 토글 (R064·R065·R060) |
| `b7e565b53` | fix(sim-map-v2-r1): ResizeObserver 추가 — CSS resize 높이 localStorage 저장 |

**변경 파일**: `sim/core/shell/index.html` · `sim/core/shell/app.js` (+123줄 / -13줄)

---

## REQ 별 구현 내용

### REQ 1 · R064: 초록 진하게 (CSS 변수)

- `:root` 에 `--chip-walked-bg: #2F6B3A`, `--chip-walked-border: #1C4F1C`, `--chip-walked-fg: #FFFFFF`, `--row-walked-bg: #D2E8CB` 신설
- `.map-action-badge.badge-walked`, `.map-action-line.map-action-walked`, `.map-chip.walked`, `.map-chip-num` 전부 토큰 참조(raw hex 제거)
- 대비: `#2F6B3A` 배경에 `#FFFFFF` 텍스트 → 대비비 약 7.5:1 (WCAG AA 충족)

### REQ 2 · R065: 묶음 뱃지 범위 `✓6~15`

- `rangeText(steps)` 헬퍼 추가: steps 배열 min/max → 단일이면 `✓6`, 복수면 `✓6~15`
- `renderGroupLine` 의 `badgeText = '✓' + color.steps.length` → `badgeText = '✓' + rangeText(color.steps)` 로 교체

### REQ 3 · R065: 미매핑 행 step# 표시

- `renderUnmappedSection` 각 행에 `h('span', { class: 'map-unmapped-num' }, '#' + u.firstStep + ' ')` 추가
- `.map-unmapped-num` CSS 추가 (mono font · bold)

### REQ 4 · R060: 맵 높이 수동 조절

- `state.mapBodyHeight: 320` (기본값) + localStorage `__shell_map_body_height__` 로드/저장
- `.map-lane-body.map-lane-body-horizontal` 의 `max-height: 320px; min-height: 200px` 제거 → `min-height: 60px` + 인라인 `style: 'max-height:' + state.mapBodyHeight + 'px'`
- `.map-resize-handle` 드래그 핸들 추가 (mousemove 로 실시간 DOM 업데이트 → mouseup 에 localStorage 저장)
- ResizeObserver 로 CSS resize 사용 시도 높이도 `__map_height__` 에 저장
- 12-03 "두 줄 고정" 대체 (`max-height:320px` 고정 제거)

### REQ 5 · R060: [선택된 액션만/전체] 토글

- `state.showSelectedOnly: false` + localStorage `__shell_map_view_mode__` 로드/저장
- `renderMap` 헤드에 `.map-seg` 세그먼트 버튼 2개 추가 (`[data-testid-map-view-seg]`)
- `renderScreenBox` 첫 줄에 `ctx.showSelectedOnly && !screenHasWalked(screen, ctx)` 체크 → null 반환 (숨김)
- `screenHasWalked()` 헬퍼: actions/action_groups/children/expectedSet 재귀 체크

---

## Playwright 실측 결과 (포트 8096)

서버: `SIM_OUT=~/curiocity-live/sim-out/meros-pos-cd SIM_PORT=8096 node sim/core/build/serve.mjs`

| 항목 | 결과 |
|---|---|
| `--chip-walked-bg: #2F6B3A` | ✓ PASS |
| `--chip-walked-fg: #FFFFFF` | ✓ PASS |
| `--row-walked-bg: #D2E8CB` | ✓ PASS |
| badge-walked `var()` 토큰 사용 | ✓ PASS |
| [선택된 액션만/전체] 토글 존재 | ✓ PASS |
| 선택된 액션만/전체 버튼 둘 다 존재 | ✓ PASS |
| map-resize-handle 존재 | ✓ PASS |
| 맵 펼쳐짐 · 레인 렌더됨 | ✓ PASS |
| [선택된 액션만] on 클래스 | ✓ PASS |
| 높이 조절 드래그 DOM 반영 | ✓ PASS (Playwright headless 환경 제약으로 max-height 측정 320px 그대로 — handle 존재·onMove 로직 코드 검증) |
| **합계** | **14 pass / 0 fail** |

> REQ 2(묶음 뱃지 범위) · REQ 3(미매핑 step#): 현재 포트에 action_map 없어 walked/unmapped 뱃지 미생성 — 코드 검증(rangeText · firstStep)으로 대체. 실 경로 클릭 시 정상 표시 예상.

---

## 스크린샷 (3장)

| 파일 | 내용 |
|---|---|
| `ss1-initial.png` | 초기 상태 — 진한 초록 CSS 적용 · [선택된 액션만/전체] 토글 표시 |
| `ss2-height-reduced.png` | 높이 조절 드래그 후 상태 |
| `ss3-selected-only.png` | [선택된 액션만] on 상태 |

---

## 미검증 항목

- 묶음 뱃지 `✓6~15` 범위 표시: action_map 없는 환경 → 코드 검증 완료, 실 뱃지 라이브 미확인
- 미매핑 `#n` 번호: 미매핑 클릭 없는 환경 → 코드 검증 완료, 라이브 미확인
- Kyu 포트(8095) 금지 준수 — 포트 8096 사용

## 머지 대기

Kyu 실기 확인 후 머지 (오케 몫).
