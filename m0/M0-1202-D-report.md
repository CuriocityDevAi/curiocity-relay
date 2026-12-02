fork #333 갱신 c6bf783 · spec-guard ✓ · 스샷 2 첨부 ✓ · CI 관련 체크 초록 ✓

## 작업 내용

### REQ-1: spec-guard-pos-playwright.mjs contain → cover
- SRC 어설션: `resizeMode="contain"` 검사 → `object-cover` 존재 검사
- PW 어설션: `background-size contain` → `cover` / 크기 체크 `≤` → `≥`
- 헤더 주석 / console.log 설명도 모두 cover 로 갱신
- 커밋: `c6bf783`
- push: `origin/fix/M2-1202-E-revert-product-image`

### REQ-2: PR 본문 스샷 실 첨부
- Portrait: `e2e/screenshots/M3-1126-H-product-sheet-portrait.png` → raw.githubusercontent.com URL로 img 태그 첨부
- Landscape: `e2e/screenshots/M3-1126-H-product-sheet-landscape.png` → 동일 방식
- PR #333 body 갱신 완료 (gh API)

### REQ-3: CI 결과 (run 46897680922)
- Lint: ✓ success
- route: ✓
- unit-tests: ✓
- assertions: ✓
- flow-tests: ✓
- playwright: ✓ (7m27s)
- heavy-cloud: - (스킵 — 사전 설정 · 무관)
- m3-1105-m-preorder 관련 fail 없음 (해당 CI에서 미발생)

## 실측 증거
- `gh run view 46897680922` → all jobs ✓, playwright "Upload tmp screenshots on failure" step skipped (실패 없음)
- `git log --oneline` → c6bf783 HEAD
