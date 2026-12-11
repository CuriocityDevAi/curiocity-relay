M1-1210-A · PR #225 · 원인: runClaim note 가 const 묶음이라 report_src append 시 TypeError · 러너 소유 상태 파일(status/ci/* · status/hubs.json 등) 로컬 modified 가 fetch+merge -X ours 를 "would be overwritten" 으로 막음 · 재현 ✓ · 수정 ✓ · 셀프테스트 2/2 · node --check ✓ · eslint no-const-assign ✓

# M1-1210-A · 허브 러너 v8.11.5 두 버그 수정 (note const · state-file dirty)

## 결론

- **PR**: https://github.com/CuriocityDevAi/curiocity-relay/pull/225 (`m1/M1-1210-A-hub-runner-note-statefile`)
- **대상 파일**: `scripts/hub-runner-v8.11.mjs` (단독)
- **상태**: main push 금지 지침 유지 · PR 열림만 · 머지는 오케 판단
- **동작 영향**: done + 격리 리포트 경로 claim 이 TypeError 로 매번 push 실패하던 사고 즉시 중단 · 러너 폴더에 로컬 dirty 가 생겨 ci-health push 가 수백 회 실패하던 재발(11-27 · 12-04 · 12-06 · 12-10) 근본 차단

## 원인

### REQ1 — runClaim 의 `note` 재할당 TypeError

- `scripts/hub-runner-v8.11.mjs:1755` 에서 `const { id, state, note, blockedBy, hub: claimHub } = op;` 로 `note` 를 **const** 묶음에 넣어둔 뒤, `1778` 에서 `note = note ? ...` 로 재할당.
- strict-mode(.mjs) 에서 const 재할당은 `TypeError: Assignment to constant variable`. 따라서 `state === 'done' && lastReportSource.has(id)` 조건 (= 격리/브랜치에서 수거한 리포트) 을 만족하는 모든 done claim 은 **100% push 실패**.
- 재시도 백오프에 들어가도 같은 TypeError 가 반복되어 결국 4회 소진 → `writeClaimExhaustedAlert` 로 경보만 쌓이던 상태.

### REQ2 — 러너 소유 상태 파일 로컬 modified 로 fetch + merge 가 막힘

- `RUNNER_SCOPE_PREFIXES` = `['status/claims/', 'status/runners/', 'status/hubs.json', 'status/ci/', 'status/ci-wait/', 'status/pipeline/', 'events/']` 는 "러너 자신만 쓰는 파일" 이므로 `outOfScopeChanges()` 는 이 경로를 '정리됨' 으로 본다. 그러나 **tracked 상태로 로컬 수정** 이 남아 있으면 origin 에 다른 버전이 올 때 `git merge -X ours origin/main` 이 "would be overwritten" 으로 **거절**.
- 이게 바로 ci-health push 실패가 11-27 · 12-04 · 12-06 · 12-10 4회 재발한 패턴: heartbeat 가 commit 후 push → origin 이 non-ff → 다음 tick 에서 fetch+merge 시도 → 러너 폴더에 로컬 dirty (status/hubs.json 등) → merge 실패 → push 실패 누적.
- 추가로 **mode-only diff** (실행 비트 fluctuation) 가 porcelain 에 뜨면 "out-of-scope" 로 오인될 여지가 있었다.

## 수정

### REQ1 — `let { note }` 로 분리

`scripts/hub-runner-v8.11.mjs:runClaim`

```js
const { id, state, blockedBy, hub: claimHub } = op;
let { note } = op;
```

이후 `note = note ? ... : ...` 재할당이 strict-mode 통과.

### REQ2 — `resetRunnerOwnedDirty()` + `ensureCoreFileModeDisabled()` + 연속 실패 경보

`scripts/hub-runner-v8.11.mjs:safePull` 맨 앞에 두 함수 호출을 추가.

1. `ensureCoreFileModeDisabled()` — 프로세스당 1회만, `.git/config` 에 `core.filemode=false` 를 로컬 설정. 이후 mode-only diff 가 더는 porcelain 에 뜨지 않음.
2. `resetRunnerOwnedDirty()` — `git status --porcelain=v1 -uno` 를 읽어서 `RUNNER_SCOPE_PREFIXES` 접두사를 가진 **tracked modified** 파일만 수집 (untracked / unmerged 는 제외 — 그건 quarantineStray 와 tryAutoMergeConflicts 가 담당). 각 파일을 `${RUNNER_HOME}/state-backup/<ts>/` 에 복제한 뒤 `git checkout HEAD -- <path>` 로 원복. 러너 자신만 쓰는 파일이라 origin 반영분을 잃어도 안전하고, 백업이 남아 사람이 사후 확인 가능.
3. `recordStatePushResult(ok, { reason, hint })` 를 ci-health 커밋 push 성공/실패 경로에 꽂았다. **10회 연속 실패** 시 `status/alerts/state-push-stuck.jsonl` 에 1건 append (쿨다운 1시간). 성공 1회로 카운터 리셋. 파일 경로는 기존 `writeClaimExhaustedAlert` 와 같은 `status/alerts/` 디렉터리.

## 재현 (✓) · 셀프테스트 2/2

```
$ node --check scripts/hub-runner-v8.11.mjs && echo OK
OK

$ node scripts/hub-runner-v8.11.mjs --selftest-m1210a-note-let
[selftest-m1210a-note-let] OK · const 재할당 TypeError 재현 + let 분리로 report_src append 성공

$ node scripts/hub-runner-v8.11.mjs --selftest-m1210a-state-reset
[selftest-m1210a-state-reset] OK · 상태 파일 reset → merge 성공 · 백업 보존 · mode-only 무시 확인
```

### 셀프테스트 내용

- `--selftest-m1210a-note-let`
  - 소스에 옛 `const` 묶음 토큰이 없고 새 `let { note } = op;` 가 있는지 확인.
  - `new Function('"use strict"; const { note } = op; note = ...')` 를 실제 실행해 TypeError 가 던지는지 재현.
  - `new Function('"use strict"; let { note } = op; note = note + " · report_src=isolated"')` 로 fix 실행 결과가 `base · report_src=isolated` 인지 확인.
- `--selftest-m1210a-state-reset`
  - 임시 bare+clone 2개를 만들어 origin 쪽에 `status/hubs.json` + `status/ci/health.jsonl` 수정 커밋.
  - local 쪽에 같은 파일을 로컬 수정 (= 사고 재현).
  - fetch + `merge -X ours origin/main` 가 **"would be overwritten"** 으로 실패하는지 사전 조건 확인.
  - `git checkout HEAD -- <path>` 로 되돌린 뒤 merge 가 성공하는지 재시도.
  - 백업 디렉터리에 원본 로컬 버전이 실제로 남아 있는지 확인 (`copyFileSync` 안전망).
  - `core.filemode=false` 적용 후 `chmod 755` 해도 porcelain 이 비어 있는지 확인.

두 플래그 모두 `DEFAULT_SELF_UPDATE_PREFLIGHT` 목록에 추가 — self-update 전 반드시 통과해야 새 바이너리 교체가 된다.

## 검증 (통과)

```
$ node --check scripts/hub-runner-v8.11.mjs
# exit 0

$ npx -p eslint@9 eslint --no-config-lookup --rule '{"no-const-assign":"error"}' scripts/hub-runner-v8.11.mjs
# exit 0  (no-const-assign: 0 errors)

$ node scripts/hub-runner-v8.11.mjs --selftest-m1210a-note-let
# OK

$ node scripts/hub-runner-v8.11.mjs --selftest-m1210a-state-reset
# OK

# 인접 셀프테스트 regression 확인
$ node scripts/hub-runner-v8.11.mjs --selftest-m1206c-untracked-quarantine
# OK
$ node scripts/hub-runner-v8.11.mjs --selftest-bug7-relay-report-early-recover
# OK
```

## 안전장치 / 비파괴

- 러너 소유 파일 reset 은 **백업 복제 뒤** 수행 — Kyu/오케가 사후 상태 확인 가능.
- `resetRunnerOwnedDirty` 는 `RUNNER_SCOPE_PREFIXES` 에 **접두사 매칭** 만 사용 — 허브 리포트(`m0/` · `m1/` · `queue/` · `ledger/`) 는 절대 안 건드림.
- untracked (`??`) · unmerged (`U`/`DD`/`AA`) 는 이 함수의 범위 밖 — 기존 quarantineStray · tryAutoMergeConflicts 경로가 그대로 유지.
- `core.filemode=false` 는 `.git/config` 로컬에만 저장 → origin 에 올라가지 않음.
- 10회 임계 + 1시간 쿨다운 → 경보가 반복 폭주하지 않음. 성공 1회로 쿨다운 해제.

## 배포 (원장 ⑯)

- 수정 = 수동 투입 + 새 파일 검증 후 교체. 이 PR 은 교체 전 "새 파일 검증" 단계.
- 교체는 오케 판단. 머지 이후 self-update loop 가 `DEFAULT_SELF_UPDATE_PREFLIGHT` (여기에 신규 2건 포함) 전체 통과 시에만 심링크 교체.
