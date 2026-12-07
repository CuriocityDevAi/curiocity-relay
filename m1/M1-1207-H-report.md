M1-1207-H · PR #213 · 심링크 실행 본체 기동 ✓ · import 부작용 1건 막음 · install verify 강화 ✓ · bug6 호환 ✓ · 테스트 27/27

## 작업 요약

### REQ 1 — IS_MAIN realpathSync 수정 (hub-runner-v8.11.mjs:521)
```js
// 수정 전
const IS_MAIN = process.argv[1] === fileURLToPath(SELF_SCRIPT_URL);

// 수정 후
const IS_MAIN = (() => {
  if (!process.argv[1]) return false;
  try { return realpathSync(process.argv[1]) === SELF_SCRIPT_ABS; } catch { return false; }
})();
```
`SELF_SCRIPT_ABS`는 이미 `realpathSync(SELF_SCRIPT_RAW)` 로 계산된 값. 양쪽 모두 realpath로 비교하여 심링크 경로 오판 수정.

### REQ 2 — import 부작용 목록 및 수정
- **lib/ci-health.mjs:855** — `if (process.argv.includes('--once'))` → 러너가 `--all --once --dry-run`으로 실행 시 ci-health가 import 되면서 CI 집계 JSON 출력. main guard 추가로 차단.
- lib/mem-sample.mjs:94 — `process.argv[1] === pathname` 패턴이나 import 시 발동 안 함 (argv[1] 비교).
- ci-watch-v2.mjs:256,353 — `import.meta.url === pathToFileURL(process.argv[1]).href` 적절한 guard.
- tower.mjs — IS_DEPLOYED는 경로 비교 (실행 차단 용도 아님).
- **수정 1건**: lib/ci-health.mjs

### REQ 3 — 심링크 실행 테스트 (scripts/__tests__/hub-runner-symlink-main.test.mjs)
```
$ node --test scripts/__tests__/hub-runner-symlink-main.test.mjs
# pass 2 / fail 0
```
테스트: 임시 디렉터리 심링크 → `node <symlink> --all --once --dry-run` → stderr 첫 줄 `시작 · v8.11` 확인

### REQ 4 — install.sh verify_loaded 강화
Phase 2 추가: PID 확인 후 10초 내 `launchd.err.log`에 "시작 · v" 줄 확인. 미확인 시 실패 반환 + rollback 안내 출력.

### REQ 5 — bug6 done-claim 복구 (v8.8 → v8.11 self-update 호환)
`autoRecoverDivergence`에 `TERMINAL_STATES = new Set(['done', 'blocked', 'cancelled', 'question', 'ci-wait'])` + `originClaim` 비교 추가.
`--selftest-bug6-done-claim-recovery` 플래그 추가 → v8.8 preflight 목록에서 exit 2가 아닌 OK 반환.

### REQ 6 — 버전 v8.11.2
`RUNNER_VERSION = 'v8.11.2'`

## 심링크 실행 로그 첫 5줄
```
[hub-runner-v8.11.2 2026-12-07T07:36:31.182Z] 시작 · v8.11.2 · script=hub-runner-v8.11.mjs · boot_sha=2ceba84d862b · mode=--all · once=true · dry-run=true · poll=30000ms · claude=/Users/kyu.lee/.local/bin/claude · version=2.1.128 (Claude Code) · model=opus · display=cmux-split · cmux=/Applications/cmux.app/Contents/Resources/bin/cmux · cmux_password=(none) · heartbeat=30m · run_timeout=60m · self_update=10m
[hub-runner-v8.11.2:self-update 2026-12-07T07:36:34.883Z] 변화 감지 · target=hub-runner-v8.11.mjs renamed=false bytesDiffer=true
[hub-runner-v8.11.2:self-update 2026-12-07T07:36:35.035Z] node --check hub-runner-v8.11.mjs → status=0
[hub-runner-v8.11.2:self-update 2026-12-07T07:36:35.035Z] selftest --selftest-stale-lock → status=1
[hub-runner-v8.11.2:self-update 2026-12-07T07:36:35.035Z] blocked event 기록 · .../events/runner-selfupdate-blocked-2026-12-07T07-36-35-035Z.md
```

## PR
https://github.com/CuriocityDevAi/curiocity-relay/pull/213

## 커밋
2fd95fd08 fix(runner-v811): M1-1207-H · v8.11.2 — launchd 심링크 IS_MAIN 수정 · bug6 호환 · import 부작용 차단 · install verify 강화
