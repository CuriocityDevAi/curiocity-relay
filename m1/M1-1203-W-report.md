PR #169 갱신 · 헌장 A4(main) 0/0 ✓ · 연동 점선 ✓ · e2e 13/13 ✓

## 커밋

`e6c9690c0` — fix(sim-action-map): R-W — 헌장 A4 수정 · POS↔손님 연동 점선 (M1-1203-W)

## REQ 1 — 헌장 A4 수정 (레인 이름 하드코드 제거)

- `shell.m3-1201-f.e2e.spec.mjs:109` 에서 `data-testid-map-lane-track="pos"` 를
  `window.__shell_state__.config.apps[0].id` 동적 조회로 교체
- `sim-naming-check` (A4): 0 위반 → main 기준 통과

## REQ 2 — POS↔손님 연동 점선 SVG 오버레이

- `app.js` 에 `drawCrossLaneSVG / scheduleCrossLaneSVG / attachCrossLaneScrollListeners` 추가
- `renderActionLine`: `data-action-goes-to` 속성으로 모든 goes_to 대상 ID 기록
- `renderMap`: lanes 를 `[data-lanes-wrap]` div 로 감싸고 `[data-cross-svg]` SVG 오버레이 삽입
- 가로 스크롤 · 창 크기 변경(`resize`) 시 `requestAnimationFrame` 으로 재계산
- CSS: `[data-lanes-wrap] { position:relative }` · `[data-cross-svg] { position:absolute … overflow:visible }`
- 검증: DOM 평가 → 26 액션에 `data-action-goes-to` · SVG `[data-cross-lane-line]` 1개 이상 그려짐

## REQ 3 — e2e green

포트 18096 (Kyu 포트 아님) 실기동, `meros-pos-cd` 어댑터:

```
13 passed (12.3s)
  ✓ R-W cross-lane-line — 레인 넘는 goes_to 에 점선 1개 이상
```

스샷: `reports/m1/M1-1203-W-map.png` (커밋 포함)

## 헌장 요약

| 검사 | 위반 | 상태 |
|------|------|------|
| ① A4 sim-naming-check | 0 | PASS |
| ② A5 sim-adapter-check | 29 (기존) | — |
| ③ A1 sim-fake-server-check | 0 | PASS |
| ④ B2 sim-schema-check | 0 | PASS |
| ⑤ B1 sim-model-check | 0 | PASS |
