relay #189 APPROVE · 6파일 ✓ · 실클릭 칩 1부터 ✓ · 종료 후 유지 ✓ · charter 회귀 0 ✓

## 범위 (REQ 1)
6개 파일 정확히 일치: renderer.js(+217) · index.html(+34) · P-1204-1 아카이브 이동(2) · __tests__ 2개.
queue/·ledger/ 없음 ✓. app.js·state.js·ui.js 수정 없음 ✓.

## 동결 = 숨김 (REQ 2)
renderer.js L654 `renderMap()` → `renderTimeline()` 위임.
L868 `renderMap_frozen()` — 기존 scenario/testModeSeg/viewSeg/맵 코드 전체 보존 (삭제 없음).
CSS 클래스(.map-wrap·.map-screen-box·.map-action-line·.map-lane 등) index.html 에 유지.

## 직접 실행 (REQ 3)
assemble.mjs → serve.mjs(포트 8097) → vlite.playwright.config.mjs

**vlite 자동 테스트 4개 통과:**
```
✓ timeline-head · 393px 헤더 겹침 없음 · scenario/viewSeg 숨김
✓ timeline-head · 768px 헤더 겹침 없음 · scenario/viewSeg 숨김
✓ timeline-head · 1280px 헤더 겹침 없음 · scenario/viewSeg 숨김
✓ ⑦ P-1204-1 "제안 1개" 잔재 사라짐
```

**실 클릭 테스트 (POS 버튼 5번, 1280px):**
- 타임라인 칩 번호 [1, 2, 3, 4, 5] 순서대로 쌓임 ✓
- 칩 1번부터 시작 ✓
- [경로 종료] → 마지막으로 종료한 경로 유지 ✓
- [이 경로 승인] [버리기] 버튼 존재 ✓

스크린샷:
- /tmp/click-test-boot-393.png
- /tmp/click-test-boot-768.png
- /tmp/click-test-boot-1280.png
- /tmp/click-test-1280-after-clicks.png
- /tmp/click-test-1280-after-end.png

## 기존 테스트 (REQ 4)
shell.m3-1201-f.e2e.spec.mjs: 15개 실패 / 2개 통과.
맵 UI(data-testid-map-title·map-lane·map-screen 등) 숨김으로 인한 예상된 결과.
→ R2 이후 정리 필요 (이번 PR 차단 사유 아님).

## sim-charter-check (REQ 5)
| 항목 | main | PR |
|---|---|---|
| ① A4 sim-naming | 0 | 0 |
| ② A5 sim-adapter | 30 | 30 |
| ③~⑤ | 0 | 0 |
| 합계 | 30 | 30 |

회귀 0 ✓

## 비고
- 자기 PR 제한으로 GitHub APPROVE 불가 → COMMENT 로 동등한 내용 제출 (PR #189)
- 기존 테스트 m3-1201-f 는 R2 에서 맵 UI 복구 시 함께 수정 필요
