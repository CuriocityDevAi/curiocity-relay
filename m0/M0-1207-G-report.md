M0-1207-G · SHA 3356d08de4 · 카드 ✓ · 스샷 ✓(로컬 /sim/bubble-shots 엔드포인트 추가) · 수정본 재전송 ✓(revisions 배열) · 연결 ✓(카드↔타임라인 blink/scroll) · 회귀 0 ✓

## 구현 내용

### 변경 파일 (8개)
- `sim/core/bridge/bridge.js` — `sim:request-shot` 핸들러 추가: html-to-image 캡처 → `sim:bubble-shot` 반환
- `sim/core/build/serve.mjs` — `POST /sim/bubble-shots` (로컬 `~/curiocity-sim-store/shots/<id>.webp` 저장) + `GET /sim/shots/:id` 서빙
- `sim/core/shell/state.js` — `bubbleShots`, `highlightBubbleId`, `scrollToBubbleId`, `lightboxBubbleId` 추가
- `sim/core/shell/app.js` — `saveBubble` 시 `_requestBubbleShotsFor` 호출 · `commitEditBubble` revisions 추적 · `isPendingForCards`/`pendingBubblesForCards` 헬퍼 · `bubbleCards`/`lightbox` 슬롯 추가
- `sim/core/shell/renderer.js` — `renderBubbleCardSection` (썸네일+노란 테두리+상태 배지+수정/삭제) + `renderBubbleLightbox` · 타임라인 ● `data-testid-timeline-bubble` + scrollIntoView 추가
- `sim/core/shell/index.html` — 카드(.bc-*)·라이트박스·blink 애니메이션 CSS 추가
- `sim/core/shell/__tests__/vlite-m0-1207-g.e2e.spec.mjs` — Playwright 6개 테스트 (A~F)
- `sim/core/shell/__tests__/vlite-m0-1207-g.playwright.config.mjs` — 테스트 config

### 테스트 결과 (실클릭 Playwright)
| 스펙 | 결과 |
|---|---|
| M0-1207-G A~F (신규) | **6/6 pass** |
| M0-1207-B (회귀) | **5/5 pass** |
| R1 timeline (회귀) | **4/4 pass** |
| M0-1207-A (회귀) | 4/5 pass — B spec 생성 1건은 사전 기존 실패(내 변경 무관 확인) |

### REQ 체크리스트
- [x] REQ 1: 말풍선 저장 순간 스샷 → `sim:request-shot` → bridge → WebP → `/sim/bubble-shots` → `~/curiocity-sim-store/shots/`
- [x] REQ 2: 말풍선 카드 목록 — 썸네일(노란 테두리) + 단계/화면/원문 + 상태 배지 + [수정][삭제]
- [x] REQ 3: [수정] → `revisions` 배열 추적 · sent 말풍선 수정 시 `dirty=true` + revisions 1건
- [x] REQ 4: 카드 클릭 → 타임라인 ● `tl-bubble-blink` 애니메이션 · 타임라인 ● 클릭 → 카드 `scrollIntoView`
- [x] REQ 5: 스샷 없을 때 `data-testid-bc-no-shot` "화면 없음" 회색 자리
- [x] REQ 6: Playwright 6/6 · raw hex 없음 · 이미지 git diff 없음
