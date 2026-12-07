R0-1207-S · PR #213 · REQUEST_CHANGES · 심링크 기동 ✓ · CI JSON 부작용 0 ✓ · verify 실패 감지 ✓ · v8.8 preflight 전부 0 ✗ · CI 초록 ✓

## 결론

**REQUEST_CHANGES** — REQ4 bug6 호환 불완전: v8.8.3 preflight 중 `--selftest-bug7-relay-report-early-recover` · `--selftest-m1206c-untracked-quarantine` 가 v8.11.2에서 exit 2 (미지원). v8.8.3이 v8.11.2로 self-update 시 preflight 실패 → 업그레이드 차단.

---

## REQ1 · 심링크 기동 ✓

**테스트**: `/tmp/r0-review-lSBa/bin/hub-runner.mjs → scripts/hub-runner-v8.11.mjs` 심링크 생성 후 `node <심링크> --all --once --dry-run`

**결과**: 첫 줄 `[hub-runner-v8.11.2 ...] 시작 · v8.11.2 · script=hub-runner-v8.11.mjs` 출력 ✓

**수정 내용 확인**:
- 수정 전: `const IS_MAIN = process.argv[1] === SELF_SCRIPT_ABS` (심링크 경로 ≠ 실제 경로 → false)
- 수정 후: `realpathSync(process.argv[1]) === SELF_SCRIPT_ABS` (양쪽 realpathSync → true)
- `SELF_SCRIPT_ABS = realpathSync(fileURLToPath(import.meta.url))` → 심링크 따라 실제 파일 경로

실제 파일 경로 직접 실행도 `시작 · v8.11.2` 확인 ✓

---

## REQ2 · import 부작용 차단 ✓

**수정 내용**:
```js
// 수정 전 (ci-health.mjs line 855)
if (process.argv.includes('--once')) {

// 수정 후
// M1-1207-H: main guard 추가 — import 시 --once 가 argv 에 있어도 실행되지 않도록.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1] && process.argv.includes('--once')) {
```

**테스트**: PR commit `2fd95fd089` 파일을 격리 환경(`HOME=/tmp/isolated`)으로 추출 후 심링크 실행

```
HOME=$TMPDIR node <symlink> --all --once --dry-run 2>/dev/null | wc -l
→ 0  (CI JSON 없음 ✓)

stderr 첫 줄: [hub-runner-v8.11.2 ...] 시작 · v8.11.2 ...
```

**주의**: 이전 테스트에서 CI JSON이 출력된 것은 worktree HEAD가 origin/main으로 리셋된 상태(fix 없는 버전)에서 실행했기 때문. PR 커밋 파일 사용 시 CI JSON 완전 차단 확인.

---

## REQ3 · install.sh verify 강화 ✓

**코드 확인** (`hub-runner-install.sh` lines 315–349):

```bash
verify_loaded() {
  # phase 1: 10초 내 PID > 0 확인
  while (( tries < 10 )); do
    pid=$(launchctl list | awk -v L="$LABEL" '$3 == L {print $1; exit}')
    [[ pid > 0 ]] && break; sleep 1
  done
  [[ pid <= 0 ]] && echo "verify 실패 · pid>0 못 봄" && return 1

  # phase 2: 10초 내 "시작 · v" 로그 줄 확인
  while (( ver_tries < 10 )); do
    grep -q "시작 · v" "$LOG_FILE" && echo "verify OK" && return 0
    sleep 1
  done
  echo "verify 경고 · 10초 내 시작 줄 미확인"
  echo "이전 버전으로 복구하려면: TARGET=$FALLBACK_RUNNER bash scripts/hub-runner-install.sh"
  return 1
}
```

**시뮬레이션**: 깨진 러너(즉시 exit, 로그 없음)
```
# 로그 없는 경우 → "FAIL detected correctly - no startup log ✓"
# 2초 뒤 로그 작성 → "verify OK · 시작 줄 발견 at 3s ✓"
```

bash 3.2 syntax check: `bash --norc -n install.sh` → 0 ✓

---

## REQ4 · bug6 호환 ✗ **REQUEST_CHANGES**

**v8.8.3 DEFAULT_SELF_UPDATE_PREFLIGHT 전체 실행 결과** (v8.11.2 대상):

| 테스트 | 결과 |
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
| **--selftest-bug7-relay-report-early-recover** | **✗ 2 (미지원)** |
| **--selftest-m1206c-untracked-quarantine** | **✗ 2 (미지원)** |

**문제**: v8.8.3 `DEFAULT_SELF_UPDATE_PREFLIGHT`에 `bug7`·`m1206c`가 포함돼 있으나 v8.11.2에서 `process.exit(2)` (Usage 출력). v8.8.3 self-update preflight가 v8.11.2를 검증할 때 실패 → 업그레이드 차단.

**필요 수정**: v8.11.2에 아래 두 selftest 추가 필요
- `--selftest-bug7-relay-report-early-recover` (v8.8.2에서 추가, M3-1203-U)
- `--selftest-m1206c-untracked-quarantine` (M1-1206-C에서 추가)

IS_MAIN 조건 블록에 `!SELFTEST_BUG7_*` · `!SELFTEST_M1206C_*` 추가 + 각 selftest 구현 필요.

---

## REQ5 · 회귀 없음 ✓

**가드 차단(bash3.2)**: `bash --norc -n hub-runner-install.sh` → 0 (문법 오류 없음) ✓

**needs_human 유지**: `--selftest-needs-human-sticky` → `OK · 충돌 해소 → needs_human false 1회 발행 · since=null` EXIT: 0 ✓

**dry-run 버전**: 심링크 실행 첫 줄 `시작 · v8.11.2` ✓

---

## CI

- charter: **SUCCESS** ✓
- dup-gate: **SUCCESS** ✓

---

## 요약

PR #213 v8.11.2는 핵심 버그(심링크 IS_MAIN, import 부작용, install verify)를 올바르게 수정했으나, bug6 호환 작업이 불완전함. v8.8.3 프리플라이트의 `bug7`·`m1206c` 테스트가 v8.11.2에서 미지원(exit 2)으로 실제 self-update 경로를 차단함. 두 selftest 구현 추가 후 재검토 필요.
