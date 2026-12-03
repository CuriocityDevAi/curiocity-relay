# M3-1203-W — 가로 맵 흐름 순서 바로잡기

PR #172 · 주 흐름 한 줄 ✓ · 갈래 같은 열 ✓ · 실제 연결 화살표만 ✓ · 점선 보임 ✓ · 헌장 ✓

## 선택지 권장안

A안(채택): `main_flows` 를 action-map yaml 최상단 선언으로 둠 → 사람이 "결제 해피 패스" 순서를 명시 · 비선언 레인은 BFS 로 떨어짐. B안(셸이 길이 최장 경로 자동 추출) 보다 Kyu 의 의도가 그대로 데이터에 남고 변경 추적 쉬움.

## PR 본문 3줄

- 열(column) = 흐름 단계 · 같은 단계 갈래 화면은 **같은 열에 위아래**로 쌓음 (`.map-col`).
- 주 흐름(main_flow) 매니페스트 선언 → POS 위 줄이 `1 INITIAL → 2 SELL → 3 CART → 4 CHECKOUT → 5 CASH → 8 SUCCESS` 로 한 줄.
- 박스 사이 화살표 = 실제 goes_to 만 · 액션 0개 화면(C7·C8·C10·C11·C13) = 머리만 작게 · 레인 간 연동 점선 유지.

## 실행 로그 (요약)

- `node scripts/build-action-map.mjs` → `화면: 24 · 액션: 80 · unmapped: 0 · 재실행 diff: 0`.
- `node --test scripts/__tests__/test-action-map-schema.mjs` → `tests 14 · pass 14 · fail 0`.
- `SIM_PORT=18095 npx playwright test` (sim/core/shell/__tests__) → `17 passed (12.9s)`.
  - 기존 13 개 유지 · M3-1203-W 신규 4 개 녹색:
    - main-flow-row (POS 열 첫 박스 = 1·2·3·4·5·8)
    - branches-stacked (POS col 1 = [2, 9, 11])
    - arrows-only-main-flow (`1→2`, `2→3`, `3→4`, `4→5`, `5→8` 각 1 개)
    - head-only (`data-screen-head-only="1"` ≥ 3 · C7/C8/C10 포함)
- 실기동 어설션 (page.evaluate):
  - `pos:5` 첫 박스 = `8`.
  - 실제(비어있지 않은) 화살표 = 7 (POS 5 + CD 2).
  - 점선 cross-lane 1 개 (pos.cart.add_customer → cd.keypad).
  - 머리만 박스 5 개 (C7·C8·C10·C11·C13).

## 어설션 파일

- `sim/core/shell/__tests__/shell.m3-1201-f.e2e.spec.mjs:157` — M3-1203-W main-flow-row
- `sim/core/shell/__tests__/shell.m3-1201-f.e2e.spec.mjs:173` — M3-1203-W branches-stacked
- `sim/core/shell/__tests__/shell.m3-1201-f.e2e.spec.mjs:186` — M3-1203-W arrows-only-main-flow
- `sim/core/shell/__tests__/shell.m3-1201-f.e2e.spec.mjs:196` — M3-1203-W head-only

## 환경

- worktree: `~/projects/curiocity-relay-wts/M3-1203-W` · 브랜치 `fix/sim-action-map-flow-order`
- 다른 포트: `SIM_PORT=18095` · 포트별 아웃 폴더 `~/curiocity-live/sim-out/meros-pos-cd-M3-1203-W/` (Kyu 포트 8095 와 분리 · 기존 sim-out 은 main HEAD 로 복원).
- 스샷: 커밋 `reports/m3/M3-1203-W-map.png` (relay 레포 안 · 러너가 올림).
- 헌장 증가 0: `data-lane-direction="horizontal"` · `data-testid-map-flow-arrow` · `[data-cross-lane-line]` 셀렉터 전부 보존.

## 변경 파일

- `sim/apps/meros-pos-cd/action-map/pos-cd.yaml` — `main_flows:` 최상단 신규.
- `scripts/build-action-map.mjs` — `main_flows` 통과.
- `specs/sim/action-map.schema.json` — `main_flows` 프로퍼티.
- `sim/apps/meros-pos-cd/build/action-map.json` — 생성기 재생성.
- `sim/core/shell/app.js` — `assignColumns` · `fallbackMainFlow` 신규 · 열 기반 렌더 · 화살표 실제 연결에만 · 머리만 박스.
- `sim/core/shell/index.html` — `.map-col` · `.map-screen-head-only` · `.map-flow-arrow-empty` CSS.
- `sim/core/shell/__tests__/shell.m3-1201-f.e2e.spec.mjs` — M3-1203-W assertion 4 개.
- `reports/m3/M3-1203-W-map.png` — 다른 포트 실기동 스샷.
