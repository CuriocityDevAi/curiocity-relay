PR #166 갱신 · 헌장 0/0 ✓ · e2e ✓ · 모양 그대로 ✓

## 작업 요약

### A4 위반 7건 → 0건

| 파일 | 수정 내용 |
|------|-----------|
| `sim/core/shell/app.js:1352` | 주석에서 `POS 레인 · CD 레인 · pos · cd` 제거 |
| `sim/core/shell/app.js:1369` | 주석에서 `"pos.cart"` 예시 제거 |
| `sim/core/shell/app.js:1520` | 주석에서 `pos/cd` 제거 |
| `sim/core/shell/app.js:1528` | `laneLabelMap = { pos:'POS', cd:'손님 화면' }` → `laneLabel(lane)` (manifest 읽기) |
| `sim/core/shell/__tests__/shell.m3-1201-f.e2e.spec.mjs:27` | `'[data-testid-map-lane="pos"]'` → `'[data-testid-map-lane]'` count 2 |
| `sim/core/shell/__tests__/shell.m3-1201-f.e2e.spec.mjs:60` | 주석 `pos.sell` → 번호만 |
| `sim/core/shell/__tests__/shell.m3-1201-f.e2e.spec.mjs:63` | 주석 `pos.checkout` → 번호만 |

### 헌장 검사 결과

```
[sim-naming-check] ① A4 위반: 0 건  (main: 0, PR: 0 — green)
```

### 셸 e2e (6/6 pass, port 8097)

```
✓ R-β1 map-title — 지도 제목이 "시나리오"
✓ R-β1 lanes — POS · 손님 화면 레인 2개
✓ R-β1 screen-box — 화면 박스 1개 이상
✓ R-β1 action-line — 액션 줄 3단 들여쓰기
✓ R-β1 goes_to — goes_to 가 다음 화면 번호로 보인다
✓ R-β1 toggle-removed — 단계/화면 토글 0개
6 passed (3.9s)
```

### 맵 모양

스크린샷(/tmp/m1-1203-s-map.png): port 8097 · POS 11개 화면 + 손님 화면 13개 화면 렌더 정상.
레인 라벨은 `sim.config.json` → `state.config.apps[*].label` 에서 읽어 표시 (변화 없음).

### 커밋

`9c7f606` fix(sim-charter): A4 위반 7건 제거 — 레인 라벨 하드코드 → manifest 읽기 (M1-1203-S)  
push → `origin/feat/sim-action-map-render`
