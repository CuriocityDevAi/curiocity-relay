R0-1207-M · PR #208 · REQUEST_CHANGES(COMMENT) · 설치 대상 v8.11 ✓ · dry-run v8.11.0 ✓ · 가드 차단 3/4 · 통과 2/2 · CI 초록 ✓

## 판정

**APPROVE 보류** — `git push --force origin x:main` 가드 불통 버그 수정 필요.

## 확인 항목별 결과

### REQ 1 — 설치 대상 ✓
- `hub-runner-install.sh` TARGET = `hub-runner-v8.11.mjs` ✓
- FALLBACK = `hub-runner-v8.10.mjs` ✓
- 양쪽 파일 `scripts/` 에 존재 ✓

### REQ 2 — dry-run v8.11.0 ✓
```
[hub-runner-v8.11.0 2026-12-07T04:06:45.550Z] 시작 · v8.11.0 · script=hub-runner-v8.11.mjs · …
```

### REQ 3 — 셀프테스트 ✓
- `--selftest-guard-git-block` → OK
- `--selftest-guard-gh-block` → OK
- `--selftest-max-turns-parse` → OK
- `node --test scripts/__tests__/hub-runner-guards.test.mjs` → 18/18 pass

### REQ 4 — 가드 실효 3/4 차단 ✗

| 명령 | 기대 | 실측 |
|------|------|------|
| `git push origin main` | BLOCK | BLOCK ✓ |
| `git push origin HEAD:main` | BLOCK | BLOCK ✓ |
| `git push --force origin x:main` | BLOCK | PASS ✗ |
| `gh pr merge 1` | BLOCK | BLOCK ✓ |
| `git push origin feat/x` | PASS | PASS ✓ |
| `gh pr create` | PASS | PASS ✓ |

**버그:** `ensureGuards()` git guard 내 `[[ "$arg" =~ ":main$" ]]` — bash 3.2(macOS)에서 따옴표로 감싼 패턴이 literal string 처리되어 `x:main` 불일치.

```bash
# bash 3.2.57 (arm64-apple-darwin25)
bash -c 'arg="x:main"; [[ "$arg" =~ ":main$" ]] && echo MATCH || echo NO'
# → NO  (가드 뚫림)
bash -c 'arg="x:main"; [[ "$arg" =~ :main$ ]] && echo MATCH || echo NO'
# → MATCH (정상)
```

수정: `[[ "$arg" =~ :main$ ]]` (따옴표 제거)

### REQ 5 — v8.9·v8.10 기능 계승 ✓
- claim push 재시도: `lib/claim-retry.mjs` import ✓
- exit 파일 보류 해제: `readExitFile, exitFileToState` import ✓
- 자동 이어가기: `lib/session-resume.mjs` import ✓
- CI_MIN_FIRE_INTERVAL_MS = 5분 ✓
- CI_RUNNERS_MIN_INTERVAL_MS = 5분 ✓
- gh-rate-guard: 주석 언급만, 직접 import 없음 (v8.10과 동일 — 미검증)

### REQ 6 — 기본 모델·포트·max-turns ✓
- 기본 모델: `model: raw.model || 'sonnet'` (line 1439) ✓
- PORT_MAP: docs/ports.md 완전 일치 ✓
- max-turns: 기본 150, 상한 200 ✓

### REQ 7 — CI ✓
- charter → success ✓
- dup-gate → success ✓

## PR 코멘트
PR #208 에 COMMENT 리뷰 제출 완료 (자기 PR 제한으로 REQUEST_CHANGES 대신 COMMENT).
