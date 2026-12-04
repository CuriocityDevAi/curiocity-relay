#181 REQUEST_CHANGES raw hex #F4F4F0 미변수화 · 실측 ✓

## REQ 1 — diff
- 파일: `app.js` + `index.html` 2개만 ✓
- raw hex 위반: `index.html:335` `.map-screen-collapsed:hover { background:#F4F4F0; }` — `:root` 변수 없이 직접 사용 ✗
- `var(--ink-sub, #5E5E59)` fallback은 허용 범위 ✓

## REQ 2 — 8196 포트 실측 (3 스샷: shot1-initial / shot2-sell-expanded / shot3-toggled-back)
| 항목 | 결과 |
|------|------|
| 시작 직후 전부 접힘 | ✓ 19개 collapsed · 5개 action-less head-only |
| SELL(9개) 클릭 → "+4 개 더" | ✓ |
| 머리 클릭 → 다시 접힘 토글 | ✓ |
| [선택된 액션만] 버튼 | ✓ |
| 높이 조절 손잡이 4개 | ✓ |
| 진한 초록·연동 점선 | 코드 미변경 · 이상 없음 ✓ |

## REQ 3 — 판정
REQUEST_CHANGES — GitHub COMMENT 제출 완료 (#181).
수정 필요: `#F4F4F0` → `var(--map-collapsed-hover-bg, #F4F4F0)` + `:root` 변수 추가.
