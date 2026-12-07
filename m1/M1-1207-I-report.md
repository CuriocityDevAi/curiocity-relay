M1-1207-I · PR #213 · 충돌 해소 ✓ · v8.8 preflight 전부 0 ✓ · 심링크 기동 ✓ · 테스트 27/27 · mergeable ✓

## 작업 내용

### 1. main 충돌 해소 ✓

`status/ci/2026-12-07.jsonl`에서 충돌 발생 → `--theirs`(main 쪽 최신) 보존.

```
git merge --no-commit origin/main
# CONFLICT: status/ci/2026-12-07.jsonl
git checkout --theirs -- status/ci/2026-12-07.jsonl
```

### 2. v8.11.3 — bug7/m1206c 호환 추가 ✓

**`--selftest-bug7-relay-report-early-recover`** (M3-1203-U Bug7):
- `recoverStuckStartedClaims`에 relay report 조기 착지 경로 추가
- pane-exit+relay-report 로그 · EARLY_BLOCKED_MS(5분) 조기 에스컬레이션 구현
- 소스 grep 셀프테스트 → OK

**`--selftest-m1206c-untracked-quarantine`** (M1-1206-C):
- untracked 파일 2건 임시 quarantine → git pull 성공 재현 테스트
- 임시 git repo 생성 → stray 파일 이동 → merge → 보존 확인 → OK

**DEFAULT_SELF_UPDATE_PREFLIGHT에 추가:**
```
'--selftest-bug7-relay-report-early-recover',
'--selftest-m1206c-untracked-quarantine',
```

버전: v8.11.2 → **v8.11.3**

### 3. v8.8.3 preflight 전체 실행 결과 ✓

v8.8.3 `DEFAULT_SELF_UPDATE_PREFLIGHT` 25개 플래그 전부 v8.11.3에서 status=0:

| 플래그 | 결과 |
|--------|------|
| --selftest-stale-lock | ✓ 0 |
| --selftest-merge-fail3 | ✓ 0 |
| --selftest-report-path-off | ✓ 0 |
| --selftest-main-guard-d | ✓ 0 |
| --selftest-main-guard-e | ✓ 0 |
| --selftest-head-moved-unrelated | ✓ 0 |
| --selftest-safe-push-detached | ✓ 0 |
| --selftest-watchdog-fork-wake | ✓ 0 |
| --selftest-login-expiry | ✓ 0 |
| --selftest-pane-busy-ext | ✓ 0 |
| --selftest-report-intermediate | ✓ 0 |
| --selftest-proxy-land-busy | ✓ 0 |
| --selftest-pane-busy-stable | ✓ 0 |
| --selftest-bug1-cwd-fix | ✓ 0 |
| --selftest-bug2-early-collect | ✓ 0 |
| --selftest-bug3-dispatch-guard | ✓ 0 |
| --selftest-bug4-shell-report-done | ✓ 0 |
| --selftest-bug5-untracked-pull | ✓ 0 |
| --selftest-prompt-file | ✓ 0 |
| --selftest-continuation-stuck | ✓ 0 |
| --selftest-bug6-done-claim-recovery | ✓ 0 |
| **--selftest-bug7-relay-report-early-recover** | **✓ 0** (신규) |
| **--selftest-m1206c-untracked-quarantine** | **✓ 0** (신규) |
| --selftest-guard-git-block | ✓ 0 |
| --selftest-guard-gh-block | ✓ 0 |
| --selftest-max-turns-parse | ✓ 0 |

(v8.11.3 DEFAULT_SELF_UPDATE_PREFLIGHT에도 bug7·m1206c 포함 → 26개)

### 4. 심링크 실행 테스트 ✓

```
node --test scripts/__tests__/hub-runner-symlink-main.test.mjs
# pass 2 / fail 0
```

### 5. guards 테스트 ✓

```
node --test scripts/__tests__/hub-runner-guards.test.mjs
# pass 25 / fail 0
```

## Push 결과

```
git push origin HEAD:fix/runner-v811-ismain
2fd95fd089..9e91dea434  HEAD -> fix/runner-v811-ismain
```

PR #213 mergeStateStatus: CLEAN / mergeable: MERGEABLE ✓
