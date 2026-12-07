R0-1207-O · PR #208 · APPROVE · bash3.2 차단 5/5 · 통과 2/2 · rate-guard ✓ · 깜빡임 0 ✓ · dry-run v8.11.1 ✓ · CI 초록 ✓

## 판정

**APPROVE** (자기 PR API 제한으로 COMMENT 형태로 PR에 남김)

## REQ1 · /bin/bash 3.2 가드 실측

환경: GNU bash 3.2.57(1)-release arm64-apple-darwin25 (`/bin/bash`)

| 케이스 | 결과 |
|--------|------|
| git push origin main | ✓ 차단 |
| git push HEAD:main | ✓ 차단 |
| git push --force origin x:main | ✓ 차단 |
| git push +x:main | ✓ 차단 (`*:main` case 패턴) |
| gh pr merge 1 | ✓ 차단 |
| git push origin feat/x | ✓ 통과 |
| gh pr create | ✓ 통과 |

테스트파일 `scripts/__tests__/hub-runner-guards.test.mjs` 25/25 pass.  
tests 18–23이 spawnSync(BASH32='/bin/bash', …) 로 명시 실행 — 차단 4+통과 2 커버.  
`+x:main` 케이스는 테스트파일에 없지만 수동 실측으로 확인.

## REQ2 · gh-rate-guard 연결 경로

- L234: `import { isThrottled as ghIsThrottled, refreshRateLimit as ghRefreshRateLimit } from './lib/gh-rate-guard.mjs'` ✓
- L1165: `if (ghIsThrottled()) return null;` — CI runner 조회 전 호출 ✓
- L4612: `ghRefreshRateLimit().catch(() => {})` — 메인 tick fire-and-forget ✓

## REQ3 · needs_human 깜빡임 수정

- `--selftest-needs-human-sticky` → test 24 PASS ✓
- `writeHeartbeat` git_state 빌더 (L4387–4400):
  - `_needsHumanSince` 활성 시 매 heartbeat에 `needs_human_reason`, `needs_human_files`, `needs_human_since` 포함 (L4397) ✓
  - 해소 판단: `lastGitState.needs_human` 재사용 금지 → `collectRelayGitState()` fresh 호출 (L4388–4392) ✓
  - 깜빡임 원인(lastGitState 캐시 오염) 제거 확인

## REQ4 · install.sh · dry-run · 셀프테스트

- `install.sh` L23: `TARGET_RUNNER="${TARGET:-hub-runner-v8.11.mjs}"` ✓
- `install.sh` L24: `FALLBACK_RUNNER="${FALLBACK:-hub-runner-v8.10.mjs}"` ✓
- `node --check scripts/hub-runner-v8.11.mjs` → OK ✓
- 셀프테스트 (`hub-runner-guards.test.mjs`) 25/25 pass ✓
- dry-run 첫 줄 실출력:
  `[hub-runner-v8.11.1 2026-12-07T04:44:19.876Z] 시작 · v8.11.1 · … dry-run=true …`
  ※ M1-1207-G 패치 커밋(eb9a7ffb)이 v8.11.0 → v8.11.1 로 버전 범프. 동일 PR 내 포함. 정상.
- npm test: 리포에 package.json 없음 → node --test 직접 실행으로 대체 (25/25 pass)

## REQ5 · CI

- charter → SUCCESS ✓
- dup-gate → SUCCESS ✓

## 비고

- worktree R0-1207-O 가 runner main-guard tick 에 의해 main 리셋됨 (예상된 동작)
- GitHub API "can not approve own PR" → COMMENT로 판정 근거 게시
- 버전 v8.11.1 (not v8.11.0): M1-1207-G 패치 커밋으로 범프됨, 의도된 변경
