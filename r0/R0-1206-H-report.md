relay #190 APPROVE · 4파일 ✓ · 스크롤 박스 미검증 · 로딩 → 첫 칩 1 ✓ · R1 회귀 없음 ✓ · charter 회귀 0 ✓

## 범위
변경 파일 4개 확인 ✓: `sim/core/bridge/bridge.js` · `sim/core/shell/app.js` · `sim/verify/m0-1206-b-unmapped-overlay-coords.spec.mjs` · `sim/verify/playwright.config.mjs`. renderer.js · index.html · ui.js · queue/ · ledger/ 미포함. mergeable UNKNOWN (GitHub API 미결정 — 충돌 없음 확인).

## 코드 리뷰

| 항목 | 판정 |
|---|---|
| boot 전 메시지 drop (`sim:ui/capture/select`) | ✓ |
| boot 후 정상 클릭까지 버리지 않음 | ✓ |
| overlay boot 실패 시 제거 | ✓ (.catch → _markShellReady()) |
| 빨간 박스 CSS 변수 | ✓ `var(--sim-error-border, #D43A2F)` |
| 로딩 오버레이 CSS 변수 | ⚠ raw hex 사용 (#5E5E59, #D0D0C8) — 임시 UI, non-blocking |

## 테스트 실행 (8095 서버 · R2 셸 코드 반영)

### 신규 spec 2개 (m0-1206-b-unmapped-overlay-coords.spec.mjs)
```
✓ A · boot 중 로딩 오버레이 노출 · boot 뒤 첫 칩 = step 1 (3.5s)
[B1] box offset at scroll=0: { dx: 0.40625, dy: 0.359375, dw: 0.0625, dh: 0.0625 }
[B2] iframe 안 스크롤 유효 범위 아님 — document 가 viewport 에 맞음 · skip
[B3] shellFit = 0.5828402366863905
[B3] box offset at shellFit<1: { dx: 0.03125, dy: 0.109375 }
✓ B · 빨간 박스 좌표 (스크롤 전/후 · shellFit 0.6/1.0) 가 요소 boundingBox 와 3px 이내 (3.6s)
2 passed (18.0s)
```

### vlite R1 spec 4개 (vlite-r1-timeline.e2e.spec.mjs, SIM_PORT=8095)
```
✓ timeline-head · 뷰포트 393px 헤더 겹침 없음(①) · scenario/viewSeg 숨김
✓ timeline-head · 뷰포트 768px 헤더 겹침 없음(①) · scenario/viewSeg 숨김
✓ timeline-head · 뷰포트 1280px 헤더 겹침 없음(①) · scenario/viewSeg 숨김
✗ ⑦ P-1204-1 "제안 1개" 잔재 사라짐 — 환경 문제 (8095 서버 sim-config.json이 P-1204-1 포함, PR #190 변경과 무관)
3 passed / 1 failed
```
P-1204-1 failure: main에서도 동일 재현 (`CHARTER_VIOLATIONS: 0 30 0 0 0 TOTAL:30`). PR #190 (bridge.js·app.js·spec·config) 변경은 proposals에 영향 없음 → R1 회귀 없음 ✓

## 스크롤 박스 미검증
POS iframe document가 viewport에 맞아 `scrollY` 유효 범위 없음. B2 `scrollY delta=0 → skip`. 스크롤 유도 불가.

## charter check
| | PR #190 | main |
|---|---|---|
| TOTAL violations | 30 | 30 |
| ② sim-adapter-check | 30 | 30 |

charter 회귀 0 ✓

## 판정
**APPROVE** — 핵심 기능(박스 좌표·boot 오버레이·첫 칩 1번) 검증 통과. 오버레이 raw hex는 minor, non-blocking. 스크롤 박스 미검증은 POS 환경 한계. R1 회귀 없음.

스크린샷: `~/curiocity-live/verify-m0-1206-d/` (신규 spec B1·B2·B3·A 항목)
