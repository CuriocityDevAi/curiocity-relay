PR #184 · 리베이스 ✓ · 충돌 1파일 · 실측 ✓

## 작업 요약

- **브랜치**: `feat/sim-map-v2-r4`
- **충돌 파일**: `sim/core/shell/app.js` 1개
  - `sim:capture-img` (R3 캡처 완료 핸들러) + `sim:done` (R4 R067 종료 감지) 양쪽 살림
- **force-with-lease push**: `ab3e47007 → 1e3303f48` (3커밋 origin 반영 완료)
- **PR #184 베이스**: origin/main `c7695528` (최신 · 일치 ✓)

## 테스트

| 테스트 | 결과 |
|--------|------|
| `sim/core/build/__tests__/serve-img-proxy.test.mjs` | 3/3 pass |
| `sim/core/shell/__tests__` (Playwright E2E) | 11/17 pass · 6 pre-existing fail |
| pre-existing 증명 | main=10pass/7fail · R4=11pass/6fail (R4 가 1건 추가 수정) |

## 실측 결과 (스모크 테스트)

- **서버**: `sim-try.sh feat/sim-map-v2-r4 --sp-port 8096 --sim-port 8197` (9293은 sim 범위 외 · 8096 대체)
- **shell 헤더** `#root header.hdr`: 렌더 ✓
- **map-title**: `TEST TYPE(테스트 유형)` ✓ (R4 M2-1205-A)
- **[경로 종료] 버튼** `data-testid-end-path="end-path-btn"`: DOM 존재 1개 ✓ (R4 R067)
- **콘솔 에러**: 0 ✓
- **스크린샷**: `/tmp/smoke-1-shell.png` · `/tmp/smoke-2-map.png` 2장 취득

## 비고

- 머지는 오케 몫. 이 세션에서 main push 없음.
- worktree: `~/projects/curiocity-relay-wts/M2-1204-I` (기존 M2-1204-I 재사용)
- 신규 worktree `M2-1205-B` 생성 후 branch 충돌로 M2-1204-I 에서 작업
