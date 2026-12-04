# PR #181 · 접기 ✓ · 들어갈 때 펼침 ✓ · 5개 ✓ · 실측 스샷 3 ✓

## PR

https://github.com/CuriocityDevAi/curiocity-relay/pull/181

브랜치: `feat/sim-map-v2-r2` → `main` (curiocity-relay)

## 구현 요약

| 항목 | 내용 |
|------|------|
| 화면 접힘 기본 | screenExpanded Set 에 없으면 머리 + 요약만 |
| 들어갈 때 펼침 | testidToScreenId 역인덱스(onUi) → screenExpanded.add(screenId) |
| 수동 토글 | 접힘 박스 클릭 → 펼침 / 펼침 머리 클릭 → 접기 |
| LIMIT 5 | 레벨 2 최대 5개 + "＋N 개 더" (기존 7→5) |
| 요약 텍스트 | 미방문: "액션 N 개" / 방문 후: "walked/total ✓" |

## 실측 (포트 8196 · Playwright)

| 장면 | 어설션 | 결과 |
|------|--------|------|
| (a) 시작 직후 | collapsed=1 화면 19개 | PASS |
| (b) SELL 진입 | "+4 개 더" 버튼 존재 | PASS |
| (c) 4개 화면 순차 방문 | 6개 이상 펼쳐짐 | PASS |

스크린샷: `ss1-a-initial.png` · `ss2-b-sell-expanded.png` · `ss3-c-multi-screens.png`

## 건드린 파일

- `sim/core/shell/app.js`: screenExpanded·testidToScreenId 상태, renderScreenBox 접힘 분기, LIMIT 7→5, onUi/loadConfig 갱신
- `sim/core/shell/index.html`: `.map-screen-summary` · `.map-screen-collapsed:hover` CSS 추가
