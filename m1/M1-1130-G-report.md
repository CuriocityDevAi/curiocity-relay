relay#93 · CI 대기 넘겨받기 구현 O · 러너 테스트 17/17 · 같이 고친 것 (a)(b)(c) 모두 O

# M1-1130-G 리포트 — 러너에 "CI 대기 넘겨받기" 추가

- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/93 (feat/M1-1130-G-ci-wait · runner v8.3.9 → v8.3.10)
- 상태: 코드·테스트·문서 완료. **실러너 end-to-end 실행은 미검증 — 머지 후 다음 CI-WAIT 포함 리포트가 올라올 때 확인 필요.**
- 60분 상한: 50분 지점에 작업·테스트·PR·리포트 다 끝남. 상한 안.

## 계획서 (수정 전 러너 v8.3.9 읽고 정리)

### 현 러너의 착지/타임아웃/claims 흐름

- **착지 판정** — `scripts/hub-runner-v8.3.mjs:2475-2476` `isReportLanding` = {report-origin, head-moved, report, runner-proxy-landing}. v7.3 이후 로컬 → 원격 2단계 (`lib/land-detect-v2.mjs:67-258`). M1-1125-B 로 pane idle 연속 3폴 요구가 들어옴.
- **pane busy 판정** — `scripts/lib/pane-busy.mjs:38-45` BUSY_PATTERNS 4종(기존): `to interrupt` · `thinking` · `shells,monitor` · `◼`·`◻`.
- **타임아웃** — 전체 60m (`DEFAULT_RUN_TIMEOUT_MIN = 60` in `hub-runner-v8.3.mjs:186`). remote 2단계 대기 상한 5m (`REPORT_REMOTE_WAIT_MS` 라인 248).
- **claim 흐름** — `runClaim` (1222-1303) → `claim.mjs` 서브프로세스. 상태 {issued, started, blocked, done}. `recoverStuckStartedClaims` (2908-2982) 가 60m 초과 started 를 blocked 로 승격.
- **gh-watchdog** — `fireGhWatchdog` (3582-3603). POLL_MS=30s tick 마다 fire-and-forget. 각 종류(mac-heavy/light · fork-heavy/light) 당 1 gh api call + 캐시. 분당 대략 8 호출 추정.

### 어떻게 넣을지 (채택안)

- **상태 이름** — `ci-wait` + `ci-wait-expired` 두 개. 기존 {issued, started, blocked, done, cancelled} 에 둘 추가. 상태판·ci-watch 는 모르는 상태를 skip 하므로 호환.
- **리포트 안의 표시 형식** — `CI-WAIT:` 헤더 다음에 `- <owner>/<repo>#<PR>` 또는 `- <owner>/<repo>:run:<run_id>` 목록, 선택적 `then:` 1줄. 다른 안(frontmatter·JSON block) 대비 사람 눈으로 읽기 쉬움.
- **폴링 간격** — claim 당 **최소 60s**. 이유 (3안 비교):
  - 30s (= 메인 tick): gh-watchdog 와 같이 돌며 분당 호출 2배. 한도 소진 위험.
  - 60s: PR 1건당 workflows 2-3 → `gh api .../actions/runs?head_sha=...` 1호출로 일괄. 동시 ci-wait 15 claim 까지 시간당 1380 호출 (한도 5000/hr 의 28%).
  - 5m: 반응이 너무 느림 — PR 머지 흐름 체감 지연 큼.
  → 60s 채택. 기록은 `claim.ci_wait.last_checked` 에.
- **후속 프롬프트 ID 규칙** — `<원 ID>-ci`. 파일 = `queue/<hub>/<원 ID>-ci.md`. 이유: 큐 정렬이 파일명 오름차순 → 같은 허브의 다른 뉴큐가 먼저 들어와 있어도 `-ci` 접미사가 뒤에 밀려 중단되지 않음. 원 ID 를 유추할 수 있어 pipeline-log 와 연결 유지.
- **실패/취소/장시간 대기** — 모두 러너가 결과만 담아 후속 큐 투입. 90m 상한은 **ci-wait-expired** 로 사람 판단에 넘김 (오케 모니터링).

### 선택지 · 채택 · 이유 (3줄)

1. `ci-wait` 를 claim 상태로 vs 별도 `status/ci-wait/<ID>.json` 한 곳으로 — **claim 상태** 채택. 기존 recoverStuckStartedClaims · suspect_done · hub decision 이 claim 만 보면 됨. 별도 보조 상태만 `status/ci-wait/<ID>.json` 로 분리.
2. GitHub API 조회 — `gh pr checks` vs `gh api .../actions/runs?head_sha=...` — **후자** 채택. PR 의 headRef 로 모든 workflow 를 한 번에 가져와 결정론적. `gh pr checks` 는 결과 포맷이 커맨드 버전마다 달라 파싱 취약.
3. 실패 로그 수집 — 각 실패 job 당 `--log-failed` → tail 80줄. 전체 `gh run view --log` 는 수십 MB 가능 → tail 로 타이트하게 자름.

## 구현

- `scripts/lib/ci-wait.mjs` **신규** — `parseCiWait` · `checkCiWaitTargets` · `fetchFailedJobLogs` · `formatCiWaitQueueFile` · `listCiWaitClaims` · `writeCiWaitQueueFile` · `shouldCheckNow` · `isExpired` · `buildCiWaitClaimNote`. gh 호출은 `ghFn` 주입 가능(테스트).
- `scripts/hub-runner-v8.3.mjs` 수정:
  - `RUNNER_VERSION` v8.3.9 → **v8.3.10**.
  - import ci-wait lib.
  - `ciWaitTick(config)` 신규 (2985-3105 근처) — 매 tick 호출. min-interval 60s · expiry 90m · 완료 시 queue 파일 생성 + claim done 치환 + 보조 `status/ci-wait/<ID>.json`.
  - `tryCiWaitFromReport` + `enqueueCiWaitClaim` helper.
  - 두 개의 done 분기(cmux-split · cmux-tab)에 CI-WAIT 감지 분기 삽입.
  - `recoverStuckStartedClaims` 에 origin/main guard 추가 (fix b).
  - `writeState` 의 push 로직을 stderr 캡처 + 1회 재시도로 보강 (fix c).
  - `paneTitle` 에 `ci-wait` 라벨(`⏳`) 추가.
- `scripts/claim.mjs` — `VALID_STATES` 에 `ci-wait`/`ci-wait-expired` 추가. `--ci-wait-json <json>` 플래그 — payload.ci_wait 로 머지.
- `scripts/lib/pane-busy.mjs` — BUSY_PATTERNS 에 2개 추가 (사고 M0-1130-G 재발 방지).
- `scripts/lib/hub-preamble.mjs` — `HUB_CI_WAIT_GUIDE_SNIPPET` 상수 (오케가 발부문에 붙여넣는 용도).
- `docs/hub-runner.md` — 큐 규약에 "CI 대기 넘겨받기" 하위 섹션.

## 같이 고친 것

### (a) landing 판정 기존 분기 유지 + pane-busy 확장 — **O**

- 사고 M0-1130-G 로그 재현 (`~/.hub-runner/m0/M0-1130-G.log:40-48`): `✻ Proofing… (11m 27s · ↓ 30.0k tokens)` 상태인데 기존 BUSY_PATTERNS 4종 모두 매치 안 됨 → `pane idle` 가 연속 3폴 되는 순간 head-moved 가 resolve → `[pane-exit]`.
- 기존 `isPaneIdle` 콜백 자체는 유지 (land-detect-v2 의 streak 로직 유효). **판정 함수만 더 엄격하게** 손봄:
  - `/[✻✶*][ \t]+[A-Z][a-z]+(?:ing|ming|ting|zing|fing|aing)(?:…|\.\.\.)/u` — 활동 스피너
  - `/\(\s*\d+\s*m?\s*\d*\s*s?\s*·\s*[↓↑]/u` — 토큰/시간 상태선
- 실측 (단위 테스트): `✻ Proofing… (11m 27s · ↓ 30.0k tokens)` → `isClaudePaneIdleFromScreen = false` (전: true). 리포트 본문엔 `✻` 가 없어 오탐 없음.

### (b) done 뒤 blocked 로 다시 찍는 오판 — **O**

- 사고 R0-1130-F 로그 재현: 20:34:53 R0-1130-F done 이 `[claim] committed · [claim] pushed` 로 올라감. 21:11:49 `복구 · R0-1130-F started 60m · pane shell · blocked 처리`. pipeline-log 에도 done 이벤트 없음 → 사이에 로컬 파일/pipeline 이 reset 됨(main-guard rescue 흔적 추정).
- 수정: `recoverStuckStartedClaims` 가 **블록 처리 직전** `git show origin/main:status/claims/<ID>.json` 을 읽음. origin 이 done/blocked/cancelled/ci-wait 면 **덮지 않음** + `markRecovered` (반복 억제) + 로컬 파일을 origin 상태로 체크아웃해 복원.
- 실측: 단위 테스트는 없음(실 git 조작이 필요). 로직 자체는 코드 리뷰 가능.

### (c) state.json push 실패 — **O (진단 + 1회 재시도)**

- 로그에는 `Command failed: git -C ... push --force origin ...` 만 보이고 **stderr 가 숨겨져 있음**. 원인은 알 수 없는 상태.
- 수정: push 호출을 `stdio: ['ignore', 'pipe', 'pipe']` 로 바꿔 **stderr 를 캡처**해 로그에 남김 (끝 300자, 2줄까지). 1차 실패 시 `git fetch origin runner-status` 후 **1회 재시도**. 재시도도 실패면 상위 catch 가 로그 남김.
- 실측: 단위 테스트 없음 (실 git 네트워크 조작). 다음에 push 실패가 재현되면 진짜 사유가 로그에 남을 것 → 다음 티켓에서 사유별 대책 세움.

## 테스트 (실행 로그)

```
$ cd ~/projects/curiocity-relay-wts/M1-1130-G
$ node --test scripts/test/ci-wait.test.mjs
# ...
# tests 17
# pass 17
# fail 0
# cancelled 0
# skipped 0
# todo 0
```

인접 테스트 (hub-runner-landing-v2 · hub-runner-login-expiry · selftest-m2-1129-d-redgreen · ci-wait) 통합:
```
$ node --test scripts/test/hub-runner-landing-v2.test.mjs scripts/test/hub-runner-login-expiry.test.mjs scripts/test/selftest-m2-1129-d-redgreen.mjs scripts/test/ci-wait.test.mjs
# tests 43
# pass 43
# fail 0
```

(b) origin/main 가드 · (c) state.json 재시도 는 실 git 네트워크 조작을 요구해 단위 테스트에 포함 안 됨. 코드 리뷰 대상.

## 허브 발부문 안내 (오케가 발부문에 붙여넣는 문구)

```
## CI 대기 넘겨받기

CI 를 `gh run watch` 같은 걸로 기다리지 마라. PR 올리고 리포트 끝에 CI-WAIT 블록을 쓰고 종료해라. 러너가 60s 이상 간격으로 CI 를 조회하다가 끝나면 결과(잡별 표 · 실패 로그 끝 80줄)를 담아 후속 프롬프트 `queue/<hub>/<ID>-ci.md` 를 자동 투입한다. 허브 세션은 그 사이 비어 있어 다음 일을 받을 수 있다.

예시:

\`\`\`
CI-WAIT:
- CuriocityDevAi/agilo-medusa-pos-fork#321
- CuriocityDevAi/storeport:run:46307923448
then: 전부 초록이면 PR 머지 + 리허설 재실행
\`\`\`

규칙:
- `- <owner>/<repo>#<PR>` 또는 `- <owner>/<repo>:run:<run_id>` 1줄에 1개씩.
- `then:` 은 완료 뒤 다음 세션이 할 일(한 줄). 비워도 됨.
- 90m 넘게 안 끝나면 `ci-wait-expired` 로 올라감(오케 판단).
```

(파일로도 export: `scripts/lib/hub-preamble.mjs` → `HUB_CI_WAIT_GUIDE_SNIPPET`.)

## 머지 후 러너 자기 업데이트 때 주의할 점

- `scripts/hub-runner-install.sh` 의 TARGET 이 `hub-runner-v8.3.mjs` 를 그대로 가리키므로 자기 업데이트는 **origin/main 머지 즉시** 발동.
- Pre-flight 는 `--selftest-split · --selftest-timeout · --selftest-layout` 3개 (lib/self-update.mjs 참조). 어느 것도 ci-wait 흐름을 타지 않아 통과 예상. 실패 시 events/runner-selfupdate-blocked-<ts>.md 가 남음.
- `status/ci-wait/<ID>.json` 디렉터리는 신규. RUNNER_SCOPE_PREFIXES 의 `status/` 하위라 main-guard 복구 범위 안 (로컬 보존 대상).
- `queue/<hub>/<ID>-ci.md` 는 러너가 생성하고 바로 `git add` → 다음 claim 커밋에 번들. 혹시 커밋이 누락되면 다음 tick 의 `autoRecoverDivergence` 가 받아 처리.
- RUNNER_VERSION v8.3.9 → **v8.3.10** — all.json heartbeat 에 바로 반영.

## 미완/남은 일

- (실측) PR 머지 후 다음 CI-WAIT 포함 리포트가 올라올 때 end-to-end 동작 확인 필요.
- (별도 티켓) `gh-watchdog` 30s 간격이 GH API 한도 소진에 기여하는지 측정 — queue 가 요청한 "간격 조정 제안" 은 이번 PR 범위에서 뺌 (30s tick 은 pane idle 감지 · heartbeat · recovery 에 필요하므로 분리 분석).
- (별도 티켓) state.json push 실패 사유가 로그에 남으면 사유별 대책 — 가령 non-fast-forward 라면 force-push 뒤 fetch 재시도가 효과적일지, 네트워크 타임아웃이라면 재시도 횟수를 늘릴지.

## 작성 스냅샷 (파일 변경)

```
docs/hub-runner.md           |  19 ++++
scripts/claim.mjs            |  19 +++-
scripts/hub-runner-v8.3.mjs  | 266 ++++++++++++++++++++++++++++++++++++++++---
scripts/lib/ci-wait.mjs      | 311 +++++++++++  (신규)
scripts/lib/hub-preamble.mjs |  23 ++++
scripts/lib/pane-busy.mjs    |  30 +++--
scripts/test/ci-wait.test.mjs| 243 +++++++++   (신규)
```

커밋: f32ca6912 feat(runner): M1-1130-G — CI 대기 넘겨받기 + pane-busy 확장 + 복구 가드
