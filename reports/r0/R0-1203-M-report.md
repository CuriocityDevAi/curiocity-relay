# #169 APPROVE · 헌장 ✓ · 점선 ✓ · 회귀 없음 ✓

## 환경
- 브랜치: `feat/sim-action-map-horizontal` (HEAD `e6c9690c`)
- 포트: SIM=18095, SIM_APP=meros-pos-cd
- 이전 리뷰: R0-1203-K REQUEST_CHANGES (헌장 +1 · 연동 점선 미구현)

## REQ1 헌장 증가 0
- CI charter: `head=33, main=33` → 증가 0 ✓
- 이전 위반(`data-testid-map-lane-track="pos"` 하드코딩 A4 위반) → `window.__shell_state__.config.apps[0].id` 동적 참조로 수정 ✓

## REQ2 연동 점선
- `drawCrossLaneSVG()`: `[data-action-goes-to]` 순회, 다른 레인의 화면 박스와 베지어 곡선으로 연결
- SVG path `stroke-dasharray="4,3"` 오렌지색(`#C44D1F`) · `position:absolute` 오버레이 ✓
- playwright 실측: `[data-cross-lane-line]` count=1 (CART 3.2 → C3 연결) ✓
- 가로 스크롤 시 재계산: `attachCrossLaneScrollListeners()` scroll 이벤트 리스너 ✓
- 창 크기 변경 시 재계산: `window.addEventListener('resize', scheduleCrossLaneSVG)` ✓
- POS 레인 헤더 `⇢` 뱃지: 연동 있음 표시 ✓
- 스샷: `reports/r0/R0-1203-M-map.png` (CART 3.2→C3 · POS 헤더 ⇢ 확인)

## REQ3 이전 통과 항목 회귀
e2e `shell.m3-1201-f.e2e.spec.mjs` 13/13 green:
1. R-β1 map-title ✓
2. R-β1 lanes ✓
3. R-β1 screen-box ✓
4. R-β1 action-line ✓
5. R-β3 level-3-collapsed ✓
6. R-β1 goes_to ✓
7. R-β1 toggle-removed ✓
8. R-β2 initial ✓
9. R-β2 scenario-notice ✓
10. R-β3 horizontal-flow ✓
11. R-β3 grouping (C3.A Number keys ×10) ✓
12. R-β3 level2-fold ✓
13. R-W cross-lane-line ✓

## 결론
REQUEST_CHANGES 두 항목(헌장 A4 위반 · 연동 점선 미구현) 모두 수정 확인. APPROVE.
