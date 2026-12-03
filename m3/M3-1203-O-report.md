PR #162 · 실패 표시 ✓ · stale 계산 ✓ · 정상 경로 회귀 없음 ✓

## 커밋
10eaf85e7 — fix(sim): 빌드 실패를 숨기지 않고 빨간 배지로 표시 (M3-1203-O)

## PR
https://github.com/CuriocityDevAi/curiocity-relay/pull/162
브랜치: fix/sim-pos-build-fail-visible → main

## REQ 체크리스트

### REQ 1 — sim-boot.sh:263 || true 제거 ✓
- `|| true` 삭제, `BUILD_EXIT=$?` 캡처
- 비-0 종료 시 `echo "⚠ 빌드 실패(exit $BUILD_EXIT) — 옛 dist 사용, 실패 사이드카 기록됨"` 로그 (기동 계속)
- 실패 사이드카는 sim-build-fork.mjs per-lane try-catch 에서 작성 (`stale:true · error 한 줄 · 시도한 sha`)

### REQ 2 — 셸 머리 배지 ✓
- 실패(`info.error` 있음): 빨간 `POS fork@<sha7> ✗ 빌드 실패 — 옛 빌드 사용 중`
- 사이드카 없을 때(`build_sources` 선언 있으면): 회색 `POS 빌드 정보 없음` (`data-stale="unknown"`)
- 기존 stale 배지(빨강) · 정상 배지(초록) 로직 유지

### REQ 3 — sim-build-fork.mjs:179 stale 하드코드 제거 ✓
- `stale: false` → `const distSha7 = originSha7; stale: distSha7 !== originSha7`
- 성공 경로에서는 항상 같으므로 동작 변화 없음

### REQ 4 — 실측 ✓/△
- (a) 정상: `curl /sim-config.json` → `stale=false error=null` ✓
- (b) 실패: `curl /sim-config.json` → `stale=true error="npx expo export -p web 실패 (exit 1)"` ✓
- 단위 테스트 6/6 통과
- **실 브라우저 스크린샷 미검증** (headless 환경 — screencapture 불가)

## 변경 파일
| 파일 | 내용 |
|------|------|
| scripts/sim-build-fork.mjs | per-lane try-catch, 실패 사이드카, stale 계산 |
| scripts/sim-boot.sh | || true 제거, 경고 로그 |
| sim/core/build/serve.mjs | error 필드 전달 |
| sim/core/shell/app.js | 빨간/회색 배지 렌더링 |
| sim/core/shell/index.html | data-stale="unknown" CSS |
| scripts/__tests__/sim-build-fork.test.mjs | 실패 사이드카·stale 계산 테스트 |
