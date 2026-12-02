PR #131 · 두 모드 ✓ · 색 4단계 ✓ · 안 가본 길 ✓ · verify 49/45(storeport 기동) ✓ · 포트 비움 ✓

## 작업 요약

- 브랜치: `feat/sim-v2-modes-colors` ← `feat/sim-v1-map-merge` (aaf7c93)
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/131

## 구현

| 항목 | 파일 | 내용 |
|------|------|------|
| mode 플래그 | app.js | `state.testMode: 'free'|'scenario'` 추가 |
| 토글 | app.js | 지도 헤더 "자유 / 시나리오" 세그먼트 버튼 |
| 색 4단계 | app.js | 초록(walked)·노랑(scenario+미방문)·무채(free+미방문)·빨강(steps>cells overflow) |
| 안 가본 길 | app.js | ○ 뱃지 `data-testid-map-unvisited="unvisited-{i}"` |
| CSS 변수 | index.html | `.map-chip.expected/.failed` · `.map-unvisited-badge` — hex 금지 |
| verify 단언 4개 | kyu-walkthrough.spec.mjs | V2-unvisited-badge · V2-free-green · V2-scenario-yellow · V2-off-path-red |
| run.sh | run.sh | spec 49개 주석 · REQUIRED_OK=45 |

## verify 결과

```
20/20 passed
✓48 + fixme1 = 49 ≥ 45
```

| 단언 | 결과 |
|------|------|
| V2-unvisited-badge | ✓ 27개 |
| V2-free-green | ✓ 1개 |
| V2-scenario-yellow | ✓ 26개 |
| V2-off-path-red | ✓ 1개 |

기존 45 유지 (B-qris 등 4개는 storeport 환경 의존 · V-2 변경과 무관).
