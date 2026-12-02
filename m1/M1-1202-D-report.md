PR #125 · 자동 이어가기 ✓ · all.json stuck·awake_s·slept_s ✓ · push 실패 원인 e.message 만 로그 → stderr 유실(stdio:'pipe' 미분리) · 테스트 19/19

## 작업 요약

브랜치 `feat/runner-auto-continue` · PR https://github.com/CuriocityDevAi/curiocity-relay/pull/125 · 머지 금지 (허브 전부 쉴 때 오케가 교체).

변경 파일 (4개):
- `scripts/lib/detect-stuck.mjs` — `extractErrorLine` · `evaluateAutoContinue` (pure 로직) 추가.
- `scripts/hub-runner-v8.9.mjs` — RUNNER_VERSION v8.9.0 → v8.9.2 · `hubAutoContinueState` map · `sendAutoContinueToPane` · `checkAllHubStuck` 재작성 · `writeHeartbeat` busy 분기에 `awake_s/slept_s/budget_s/stuck` · `pushHeartbeatIfDue` stderr 캡처+재시도 · `--selftest-stuck-auto` · `--selftest-all-json-stuck` · `STUCK_IDLE_MS` → `STUCK_IDLE_MIN_UNCHANGED_MS` 오탈자 수정.
- `scripts/test/hub-runner-stuck-auto.test.mjs` — 신규 node --test 11건.
- `docs/hub-runner.md` — all.json hubs 필드 표 + 멈춤 원인→조치 표.

## REQ 매핑

### REQ1 자동 이어가기 (✓)
- `kind=api_error` 2분 연속 유지 → pane 에 `continue`+Enter 1회 · 로그 `자동 이어가기 · api_error · n회`. 같은 ID 최대 2회. 3번째 감지 → `enqueueClaim({state:'blocked', note:'api_error 반복 · 마지막 오류: <첫 줄>'})`.
- `kind=idle_no_landing` 5분+ 유지 → pane 에 `계속 진행해서 끝까지 마치고 리포트 쓰고 /exit 해줘` 1회. 다시 5분+ → blocked.
- `kind=asking_user` 는 로그만 · 미개입.
- 구현: `evaluateAutoContinue` (pure, scripts/lib/detect-stuck.mjs) + `hubAutoContinueState` Map (hub-runner-v8.9.mjs).

### REQ2 all.json 필드 (✓)
- 상주 코드가 `writeHeartbeat` 에서 busy 중인 허브에만 다음을 발행:
  - `stuck: {kind, line, since, actions, resolved_at?}` — kind 바뀔 때만 `since` 갱신 · 풀려도 그 ID done 때까지 유지 (`resolved_at` 만 추가).
  - `awake_s` · `slept_s` — started_at 이후 sleep-tracker.accumulatedSleepMs 로 분리.
  - `budget_s` — 기본 3600. 남은 예산은 ci-watch 가 계산.
- 필드 정의 표: `docs/hub-runner.md` 최상단 (v8.9.2 블록) 2개 표 — 필드 표 + 조치 요약 표.

### REQ3 runner-status push 실패 원인 (✓)
- 원인(파일·줄): `scripts/hub-runner-v8.9.mjs:4190-4194` (리팩토링 전) 의 `execFileSync('git', [...push --force...], { stdio: 'pipe' })` + `catch(e) { log('heartbeat', ...e.message.split('\\n')[0]); }` — `e.message` 는 `Command failed: git -C ... push --force ...` 라 git 의 실제 stderr(예: non-fast-forward, 원격 거부 사유)가 유실돼 로그에 명령 라인만 찍혔다. 그래서 "오늘 56회" 의 push 실패 로그 전부 사유 미상.
- 수정: `writeState` (line 847~856) 와 동일한 패턴으로 교체 — `stdio:['ignore','pipe','pipe']` + catch 에서 `e.stderr.toString()` 2줄 300자 요약 + 1차 실패 시 `git fetch origin runner-status` 후 pushOnce 재시도. 이제 같은 사고 재발 시 실제 사유가 로그에 남는다.

### REQ4 테스트 (✓)
- (a) api_error 화면 → 2분 뒤 continue 1회: `--selftest-stuck-auto` 1번째 케이스.
- (b) 3회째 blocked: 같은 selftest + `evaluateAutoContinue — api_error 같은 ID 3번째 감지 → blocked (note 에 라인)`.
- (c) idle_no_landing → 문구 1회: 같은 selftest + 2개 node --test.
- (d) all.json 에 stuck·awake_s·slept_s 존재 · 풀린 뒤에도 stuck 유지: `--selftest-all-json-stuck`.
- 기존 러너 테스트 전부 통과:
  - node --test 714건 중 708 pass · 6 fail (ci-watch T-Q1/T-C2/T-W6 · usage-limit M0/M2/M3 fixture · main 과 동일 · 내가 만든 11건은 전부 pass).
  - 기존 `--selftest-stuck` 는 v8.9.0 부터 `STUCK_IDLE_MS` 미정의로 깨져 있었는데 이 PR 에서 `STUCK_IDLE_MIN_UNCHANGED_MS` 로 고쳐 복구.

### REQ5 설치·재시작 금지 (준수)
- v8.8 파일 · 설치 스크립트 · launchd 건드리지 않음. 머지 금지.

## 기술 선택지 (PR 본문 3줄과 동일)
- stuck 지속: `hubStuckState` Map 에 kind 변경 시에만 `since` 갱신 · null 로 되돌아가도 `resolved_at` 만 추가해 유지.
- 자동 이어가기: `scripts/lib/detect-stuck.mjs` pure `evaluateAutoContinue` + 러너 `hubAutoContinueState` Map 으로 ID 당 action count 보존.
- push 실패 로그: `stdio:['ignore','pipe','pipe']` 로 stderr 캡처 → `writeState` 와 동일 패턴 (fetch + pushOnce 재시도) 적용.

## 테스트 로그

```
$ node --test scripts/test/hub-runner-stuck-auto.test.mjs scripts/test/hub-runner-stuck.test.mjs
# tests 19
# pass 19
# fail 0

$ node scripts/hub-runner-v8.9.mjs --selftest-stuck-auto
[selftest-stuck-auto] OK · api_error 2m→continue→2회→blocked · idle_no_landing 1회→blocked · asking_user 무개입

$ node scripts/hub-runner-v8.9.mjs --selftest-all-json-stuck
[selftest-all-json-stuck] OK · stuck.kind=api_error · line≤80 · actions=1 · awake_s/slept_s/budget_s ✓ · resolved_at 유지 ✓

$ node scripts/hub-runner-v8.9.mjs --selftest-stuck
[selftest-stuck] OK · api_error="api_error" · asking_user="asking_user" · idle_no_landing="idle_no_landing"

$ node --test scripts/test/*.test.mjs | tail -8
# tests 714
# pass 708
# fail 6
# cancelled 0
# skipped 0
# todo 0
```

## 다음 허브가 알아야 할 것
- ci-watch 는 `all.json.hubs.<h>.stuck.kind` · `stuck.line` · `awake_s` · `slept_s` · `budget_s` 를 읽어 붉은색 표기에 쓰면 된다 (M0-1202-E 소유). `stuck.resolved_at` 이 있으면 "풀렸으나 이력 유지" 상태.
- 러너는 `blocked` 발행까지 하지만 pane 은 닫지 않는다 — 허브가 `continue` 로 복구 가능. 오케가 리포트 수거/정리 후 pane 종료.
