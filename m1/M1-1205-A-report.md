PR #185 · 실제 사진 ✓ · 로컬 저장 ✓ · 반응 지연 <실측불가(브라우저 환경 없음)> · 실측 스샷 0

## 작업 내용

### 변경 파일 (8개)
- `sim/.gitignore` — `core/bridge/vendor/**` 예외 추가 (vendor 파일 추적 허용)
- `sim/core/bridge/vendor/html-to-image.js` — html-to-image 1.11.11 UMD 로컬 파일 (신규)
- `sim/core/bridge/bridge.js` — pointerdown 시 DOM 비동기 캡처 → POST /captures → sim:capture-img 전달
- `sim/core/build/assemble.mjs` — vendor/ 복사 단계 추가 · `</head>` 직전 html-to-image.js 주입
- `sim/core/build/serve.mjs` — POST /captures 엔드포인트 · pruneCapturesDir(최근 200장)
- `sim/core/shell/app.js` — sim:capture-img 메시지 핸들러 추가 (captureUrl 반영 + re-render)
- `sim/core/shell/state.js` — pendingCapture 주석에 captureUrl? 필드 명시
- `sim/core/shell/ui.js` — renderComponentPopup: captureUrl 있으면 실제 사진 + 빨간 네모, 클릭=새 탭

### 방식 (REQ 1 준거)
html-to-image 1.11.11 UMD (로컬 vendor 파일, CDN 없음). pointerdown 에서 `htmlToImage.toJpeg(document.documentElement, { skipFonts:true, canvasWidth:600, pixelRatio:1 })` 비동기 시작 — 복제는 lib 내부 동기 cloneNode(false) 로 먼저 진행, 렌더(CSS 인라인 등)는 비동기. 앱 반응 차단 없음.

### 저장 (REQ 2 준거)
`SIM_OUT/captures/<YYYY-MM-DD>/<testid>.jpg` · git-ignore (SIM_OUT 는 리포 외부) · 최근 200장 유지.

### 팝업 (REQ 3 준거)
captureUrl 있으면: `<img width:100% height:auto>` + normRect 기반 빨간 네모 절대 위치. 사진 클릭 = `window.open(url, '_blank')`.

## 검증

- 단위 테스트: `sim/core/build/__tests__/serve-proposals.test.mjs` 5/5 ✓
- 브라우저 실기 실측: **미검증** — assemble + 앱 dist 환경 없이 브라우저 실행 불가. 코드 로직 리뷰로만 확인.

## PR
https://github.com/CuriocityDevAi/curiocity-relay/pull/185
