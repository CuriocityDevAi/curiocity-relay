relay#93 REQUEST_CHANGES · 기존 흐름 동일 의심 1건 · 러너 테스트 17/17 + 인접 57/57 · 미검증 1건

# M0-1130-J · relay#93 리뷰 (M0 재발부 · R0-1130-J 가 API 400 으로 멈춘 뒤 M0 수행)

## 판정

**COMMENTED (REQUEST_CHANGES 의도)** — GitHub 가 자기 PR 에 REQUEST_CHANGES 를 차단하므로 COMMENT 로 전환하되 본문은 명시적으로 "머지 전 2건 해소 요청" 으로 작성.

리뷰 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/93

## 기존 흐름 (CI-WAIT 블록 없는 보통 리포트) 동일성

- `tryCiWaitFromReport` 가 null 반환이면 원래 `enqueueClaim({state:'done'})` 경로 그대로 (hub-runner-v8.3.mjs:4075-4082, 4111-4118).
- `claim.mjs` VALID_STATES 에 ci-wait/ci-wait-expired 만 추가, 기존 state 분기 안 바뀜.
- 기존 소비자 (build-hubs · ci-watch-web/server · token-meter/extract) 모두 unknown state 를 자연스럽게 무시 — 로직상 깨지는 소비자 없음.

**의심 1건** = pane-busy BUSY_PATTERNS 확장이 모든 세션에 적용. 패턴 (5) 의 `[✻✶*]` 문자 클래스 때문에 `* Testing...` 같은 markdown 불릿이 busy=true 로 오판 가능 (아래 "수정 요청 2" 참조).

## 러너 테스트 (실행 로그)

- `node --test scripts/test/ci-wait.test.mjs` → **17/17 pass** (parseCiWait 4 · checkCiWaitTargets 4 · fetchFailedJobLogs 1 · formatCiWaitQueueFile 1 · shouldCheckNow/isExpired 1 · writeCiWaitQueueFile idempotent 1 · listCiWaitClaims 1 · pane-busy 확장 4)
- 인접 테스트:
  - `hub-runner-landing.test.mjs` + `hub-runner-landing-v2.test.mjs` + `hub-runner-login-expiry.test.mjs` + `hub-runner-recovery.test.mjs` → **36/36 pass**
  - `hub-runner-main-guard.test.mjs` + `claim-push-recover.test.mjs` → **8/8 pass**
  - `hub-runner-stuck.test.mjs` + `hub-runner-version.test.mjs` + `hub-runner-pipeline-log.test.mjs` + `hub-runner-queue-update.test.mjs` + `runner-alerts.test.mjs` → **13/13 pass**
  - 합계 **17 + 57 = 74/74 pass**
- `node --check` (hub-runner-v8.3.mjs · ci-wait.mjs · pane-busy.mjs · claim.mjs) → 전원 OK
- preflight selftest 5개 (`merge-fail3 · report-path-off · main-guard-d · login-expiry · pane-busy-ext`) → 전원 OK (`stale-lock` 은 실러너 가동 중으로 skip — 예상 동작)

## 미검증 항목 (1건)

- **실러너 end-to-end 미검증**. Dry-run/테스트 모드 없음 + `~/.hub-runner` 쓰기 금지 + 러너 중지 금지 지시 때문에 실러너로 한 사이클 돌려보지 못함. 머지 후 다음 리포트에 CI-WAIT 블록 넣고 live 실측 필요.

## 수정 요청 (로직 2건)

### 1. `status/ci-wait/<ID>.json` 이 RUNNER_SCOPE 밖

- `ciWaitTick` 완료 분기에서 `claim.mjs 'done'` 실행 **직후** 에 `writeFileSync`+`git add status/ci-wait/<ID>.json` (hub-runner-v8.3.mjs:3137-3144). 커밋 없이 staged 로 남음.
- `main-guard.mjs:39-46` + `hub-runner-v8.3.mjs:807` 두 `RUNNER_SCOPE_PREFIXES` 모두 `status/ci-wait/` 미포함. 실측 git status + node prefix check 로 확인.
- 다음 tick safePull → `outOfScopeChanges` 가 foreign 으로 플래그 → `lastError = "blocked: 러너 폴더에 정리 안 된 파일"` 상주. runner-status 보드에 ci-wait 완료마다 블록 알림 들어옴.
- Fatal 은 아님 (fallback `git checkout origin/main -- queue/` 으로 신규 발부는 들어옴). 하지만 상태 지표 교란 + origin/main merge 가 다음 claim 커밋까지 skip.
- PR 본문 "status/ 하위라 main-guard 복구 범위 안" 주장은 사실 어긋남.
- 해결안 (택1): (A) 두 scope 리스트에 `'status/ci-wait/'` 추가. (B) side 파일을 claim.mjs 'done' 전에 쓰고 git add 해 commit 번들링. (C) side 파일 포기 (queue 파일에 결과 담겨 있어 중복).

### 2. pane-busy 패턴 (5) `[✻✶*]` 의 `*` false positive

- `/[✻✶*][ \t]+[A-Z][a-z]+(?:ing|ming|ting|zing|fing|aing)(?:…|\.\.\.)/u`
- 실측: `"* Testing..."` → idle=false (오탐) · `"✻ Proofing…"` → idle=false (의도) · `"* Reading files..."` → idle=true (공백 때문에 패스) · `"- Testing..."` → idle=true.
- 모든 세션 (CI-WAIT 미사용 포함) 에 적용. 상한 60m (`run_timeout_ms`) — 최대 허브 60m 점유 감수.
- 코드 주석 "`✻`·`✶` 는 Claude TUI 전용 Unicode" 와도 어긋남.
- 해결안: `[✻✶*]` → `[✻✶]` (한 글자 삭제). 테스트에 `isClaudePaneIdleFromScreen('* Testing...') === true` 1건 보강 권장.

## 머지 후 처음 확인할 3가지 (정상/비정상 신호)

1. `tail -f ~/.hub-runner/launchd.err.log` 에서 v8.3.9 → v8.3.10 교체 로그 1회 확인. `[self-update] 자기 업데이트 완료` + 3분 내 heartbeat 성공이 정상. heartbeat 3분 못 오면 자동 롤백 트리거.
2. `~/.hub-runner/*/log` 에 `[ci-wait]` 로그가 처음 등장 — `CI-WAIT 등록 · <ID> · targets=N` · 이후 60s+ 간격으로 `CI-WAIT 조회 · <ID> · targets=N` 반복. `tick 실패:` 로그 나오면 비정상.
3. `git log --oneline -5 origin/main` 에 `claim(hub): <ID> done · ... · CI-WAIT 완료 · success/failure · queue=queue/<hub>/<ID>-ci.md` 형식 커밋 + queue 파일이 번들된 커밋 확인. 바로 뒤 "blocked: 러너 폴더에 정리 안 된 파일 status/ci-wait/..." lastError 가 상주하는지 확인 (수정 요청 1 해소 여부 실증).

## 되돌리는 법

- `git revert f32ca6912 && git push origin main` (단일 커밋 PR).
- revert 머지가 push 되면 러너 pre-flight 가 다시 걸려 다음 idle 창에서 `hub-runner-v8.3.mjs` 를 revert 전 sha 로 되돌려 재기동. launchd KeepAlive 자동 재시작.

## 커밋

- PR 브랜치에 로직 수정 없음 (R4 scope · 로직 문제는 수정 요청). Doc/comment 1건 시험 편집했으나 다른 worktree (M1-1130-G) 가 브랜치 점유 중이라 롤백 — 사소 수준이므로 PR 리뷰 본문에서 언급만.

## 작업자 메모

- Worktree: `/Users/kyu.lee/projects/curiocity-relay-wts/M0-1130-J` (detached HEAD at f32ca6912)
- 러너 폴더 `~/projects/curiocity-relay` 는 읽기 전용으로만 접근 (gh pr view, diff 조회).
- 세션 시작 시 FETCH_HEAD 가 runner-status orphan 로 덮어씌워져 있었음 — 러너가 백그라운드로 fetch 하면서 발생. PR SHA f32ca6912 로 명시 checkout 해 해소.
