# Hub Runner · 큐 자동 투입 (M1-1105-S / Y · 단일 프로세스)

> **v8.11.12 (M2-1212-I)**: 기기별 허브 목록 · 공유 허브 예약 · 화면 없는 실행 리포트 수거 → [`docs/imac-hub.md`](imac-hub.md). 기기 설정 파일이 없으면 이전과 같다.

> **v8.9.2 (M1-1202-D)**: 허브 멈춤 자동 이어가기 + all.json stuck/awake_s/slept_s 발행 (ci-watch 계약).
>
> - `kind=api_error` 가 2분 연속 유지 → pane 에 `continue`+Enter 1회. 같은 ID 최대 2회 · 3번째 감지 → claim `blocked` (note=`api_error 반복 · 마지막 오류: <첫 줄>`).
> - `kind=idle_no_landing` 가 5분+ 유지 → pane 에 `계속 진행해서 끝까지 마치고 리포트 쓰고 /exit 해줘` 1회. 다시 5분+ → blocked.
> - `kind=asking_user` 는 건드리지 않음 (로그만 · 기존대로).
> - runner-status push 실패 로그 개선 — stderr 캡처 + non-fast-forward 시 fetch + 1회 재시도.
> - Selftests: `--selftest-stuck-auto` · `--selftest-all-json-stuck` (2종).
>
> **all.json hubs[hub] 필드 (ci-watch 계약)**
>
> | 필드 | 타입 | 설명 |
> | --- | --- | --- |
> | `current` | string\|null | 진행 중 claim ID (없으면 null) |
> | `started_at` | ISO string | 그 ID 시작 시각 (busy 중에만) |
> | `model` | string\|null | opus/sonnet/haiku (busy 중에만) |
> | `last_activity` | ISO string\|null | 마지막 활동 시각 |
> | `awake_s` | int | 그 ID 시작 뒤 깨어 있던 초 (sleep-tracker 보정) |
> | `slept_s` | int | 그 ID 시작 뒤 잠들어 있던 초 (sleep-tracker 보정) |
> | `budget_s` | int | 60분 상한 · 기본 3600 (남은 예산은 ci-watch 가 계산) |
> | `stuck` | obj\|null | `{kind, line, since, actions, resolved_at?}` · 풀려도 그 ID done 때까지 유지 |
> | `stuck.kind` | enum | `api_error` \| `idle_no_landing` \| `asking_user` |
> | `stuck.line` | string | 화면 첫 오류 라인 ≤80자 (api_error) 또는 shell 라인 (idle) |
> | `stuck.since` | ISO string | kind 첫 감지 시각 (kind 전환 시에만 갱신) |
> | `stuck.actions` | array | `[{at, what}]` · `what` ∈ `continue` \| `continue-text` |
> | `stuck.resolved_at` | ISO string\|undefined | 풀렸을 때 기록 · 설정되어도 stuck 유지 |
> | `suspect_done` | obj\|null | started 상태인데 리포트 존재(기록-only) |
>
> **멈춤 원인 → 조치 요약**
>
> | kind | 감지 조건 | 자동 조치 | 한계 | blocked 전환 |
> | --- | --- | --- | --- | --- |
> | api_error | 화면 꼬리에 `API Error`/`rate limit` 패턴 + 같은 kind 2분 유지 | pane 에 `continue`+Enter | 같은 ID 2회 | 3번째 감지 |
> | idle_no_landing | pane=shell + 5분 불변 + 진행 표식 없음 | pane 에 `계속 진행해서 …` | 같은 ID 1회 | 2번째 감지 |
> | asking_user | pane=claude + 2분 무변화 + 질문 패턴 | 없음 (로그만) | — | — |

> **v8.9.1 (M1-1202-B)**: 중간 보고 판정 협소화 — 리포트 첫 줄이 `[중간 보고]` 또는 `[진행 중]` 으로 **시작**할 때만 수거 보류. 본문이나 헤더에 단어가 있어도 수거함.

> **v8.4.0 (M3-1130-T)**: v8.3 기반 + 이어가기·발견메모·질문칸·세션위생 (4건).
>
> **이어가기 (세션 재개)**
> 큐 파일에 `이어가기: <이전 프롬프트 ID>` 줄을 추가하면 러너가 이전 세션을 이어받는다.
> `~/.hub-runner/<hub>/<prevId>.log.jsonl` 에서 `{"type":"system","subtype":"init","session_id":"..."}` 를 찾아
> 컨텍스트 토큰 < 120000 이면 `claude --resume <session_id>` 플래그 추가.
> 토큰 초과 또는 세션 ID 없으면 새 세션 시작, 이전 리포트의 `## 다음 허브가 알아야 할 것` 절을 프롬프트 앞에 붙임.
> 허브 간 이어가기 금지 (M3가 M1 세션을 이어가는 것 금지). started claim note에 `resume=yes(<prefix>)|no(<이유>)` 포함.
>
> **발견 메모 (`## 다음 허브가 알아야 할 것`)**
> 리포트 마지막에 아래 형식으로 절을 쓰면 러너가 세션 종료 후 `knowledge/<저장소>.md` 에 자동으로 덧붙인다.
> ```
> ## 다음 허브가 알아야 할 것
> - 항목 1
> - 항목 2
> ```
> 중복 ID는 건너뜀. 150줄 상한(파일은 보존, 프롬프트 앞에 붙일 때만 최근 150줄). 저장소 판정: cwd/큐 경로에서 `agilo-medusa-pos-fork` / `storeport` / `curiocity-relay` 감지.
>
> **질문칸 (`QUESTION:` claim state)**
> 리포트 첫 줄을 `QUESTION: <질문 본문>` 으로 시작하면 러너가 claim state를 `done` 대신 `question` 으로 올린다.
> 오케가 답변 후 큐에 후속 프롬프트를 발부하여 이어간다.
> ```
> QUESTION: PR #321 에서 충돌 해소 방향을 어떻게 할까요? A: … vs B: …
> ```
>
> **세션 위생**
> 허브 preamble 에 위생 조항 한 줄이 추가된다:
> `테스트·빌드·로그 출력은 전체를 대화에 들이지 말고 요약(| tail -40, 실패 목록, 숫자 줄)만 읽는다. 큰 파일은 필요한 부분만 범위를 지정해 읽는다.`
>
> **v8.4.1 (M3-1130-U)**: prependText 미주입 버그 수정 · readKnowledgeMemo wire-up.
> - `dispatchInPane` · `spawnClaudeCmuxInteractive` · background 세 경로 모두 `prependText`(이전 리포트 요약) 주입.
> - `spawnClaudeCmuxInteractive` 에 누락됐던 `--resume` 플래그 추가.
> - `readKnowledgeMemo` 연결: 세션 시작 시 `knowledge/<저장소>.md` 최근 150줄을 프롬프트 앞에 붙임.
> - 붙는 순서: 발견 메모 → 이전 리포트 요약 → preamble → 프롬프트 본문.
> - `resume=yes|no` note를 cmux-tab · background claim에도 적용.
>
> Selftests: `--selftest-resume-yes` · `--selftest-resume-no-exceeded` · `--selftest-resume-no-missing` · `--selftest-knowledge-append` · `--selftest-knowledge-maxlines` · `--selftest-question-claim` · `--selftest-preamble-hygiene` · `--selftest-prepend-split` · `--selftest-prepend-tab` · `--selftest-prepend-bg` (10종).
>
> **v8.3.1 (M1-1125-E)**: v8.3 기반 + pipeline-log 이벤트 기록.
>
> `status/pipeline/<ID>.jsonl` 에 프롬프트 1개의 일생을 이벤트로 쌓는다(화면 변화 없음).
> 이벤트: `queued`(큐 선택) · `started`(세션 시작) · `report`(리포트 확인) · `artifact`(PR URL 추출 · pr_number·repo·head_sha) · `done/blocked`(종결).
> 기록 실패는 non-fatal(try/catch). push 는 claim 커밋에 번들. `status/pipeline/` 가 RUNNER_SCOPE_PREFIXES 에 추가됨.
> Selftest: `--selftest-pipeline-log` (6종 · 임시 디렉터리 · 쓰기 실패 non-fatal · archiveOldPipelineLogs 포함).
>
> **v8.2 (M1-1124-N)**: v8.1 기반 + 러너 폴더 main-guard · 자기 push rebase 제거 · 허브 preamble worktree 강제 · sleep 보정.
>
> 2026-11-24 러너 폴더 사고 3건이 뿌리.
>
> - **A**: 허브가 러너 폴더에서 `fix/*` 브랜치 + 커밋 → 러너 claim push 가 그 위에 쌓임 → `pull --rebase` 충돌 → "unmerged files" 로 push 전면 정지(18:47~20:55 WIB).
> - **B**: 노트북 뚜껑 닫힘 → rebase 중단 → `.git/rebase-merge` 디렉터리 잔존 → "already a rebase-merge directory" 로 push 정지. abort 시 HEAD 가 다시 fix/* 로 복귀.
> - **C**: 오케가 되돌려 둔 untracked 파일 때문에 `rebase --abort` 가 "would be overwritten by merge" 로 실패.
>
> 변경 사항:
> - **tick 시작 main-guard** (`scripts/lib/main-guard.mjs`): 매 tick 시작에 HEAD/rebase/merge/unmerged 를 검사해 위반이면 (a) rebase/merge abort — 실패 시 `.git/rebase-merge` 수동 제거, (b) `rescue-<ts>` 브랜치 ref 로 현재 HEAD 보존, (c) RUNNER_SCOPE 밖 파일 copy → `~/.hub-runner/rescue/<ts>/files/`, (d) `checkout -f main` + `reset --hard origin/main`, (e) runner scope 재적용 (ahead 커밋에서 추출), (f) `events/runner-main-guard-<ts>.md` 1줄 기록.
> - **ours-merge push** (`scripts/lib/safe-push.mjs`): `runnerProxyLand` · `collectIsolatedReport` 의 `pull --rebase` 를 fetch + `merge -X ours origin/main` + push 로 교체. 어떤 경우에도 `.git/rebase-merge` 디렉터리를 남기지 않는다.
> - **worktree-only hub preamble** (`scripts/lib/hub-preamble.mjs`): REPORT_PATH 조항 뒤에 "relay 작업은 `~/projects/curiocity-relay-wts/<ID>` worktree 에서만, 러너 폴더에서는 브랜치/커밋/rebase 금지" 를 자동 삽입. 허브가 러너 폴더에 브랜치 만드는 사고 A 1차 차단.
> - **sleep 보정 60m 상한** (`scripts/lib/sleep-tracker.mjs`): tick 간 벽시계 점프를 감지해 `~/.hub-runner/sleep-events.ndjson` 에 기록. `recoverStuckStartedClaims` 가 `Date.now()-stuck.at` 에서 누적 sleep 을 빼 '실제 돌았던 시간' 기준으로 60m 상한 판정.
>
> Selftests: `--selftest-main-guard-{a,b,c}` · `--selftest-safe-push` · `--selftest-hub-preamble` · `--selftest-sleep-tracker` 6종 추가. 기존 preflight 3종(stale-lock · merge-fail3 · report-path-off) 통과 유지.
>
> 설치 TARGET=`hub-runner-v8.2.mjs` · FALLBACK=`hub-runner-v8.1.mjs`. self-update 로 배포.
>
> **v7.8 (M1-1123-L)**: v7.7 기반 + 충돌 판정 기준 수정 + 로그 폭주 방지.
> `autoRecoverDivergence()` 의 "push 안 된 커밋 파일" 기준 → "실제 충돌(conflicted) 파일" 기준으로 변경.
> 허브 리포트(m*/·r0/)·queue/·ledger/ 가 ahead 커밋에 있어도 멈추지 않음.
> 연속 merge 실패 3회 → 로그 1줄 요약 + 반복 억제.
> 침범 감지 로그 파일 집합 바뀔 때만 1회 기록.
> 설치 TARGET=v7.8 · FALLBACK=v7.7.
>
> **v7.5 (M0-1119-I)**: v7.4 기반 + CI 상태·기록 + suspect_done 기록-only.
> 추가 요소(전부 `v7.4` 와 **추가-only**):
> - **백그라운드 CI 조회**: tick 과 분리된 fire-and-forget 1개(동시 1개만 · 전체 마감 30초).
>   결과는 메모리 `latestCi` 에 저장 · 다음 heartbeat 가 `all.json.ci` 로 읽기만. 실패/시간초과면
>   `{error, at}` 만. 러너 본체(큐 폴링 · claim · pull)에 `await` 추가 없음.
> - **스코프 확장**: `RUNNER_SCOPE_PREFIXES` 에 `status/ci/` 추가 → jsonl 이 safePull 의
>   out-of-scope 로 오인되지 않음. heartbeat 커밋에 `git add status/ci` 포함.
> - **분류**: GitHub job API 의 `labels` + `runner_name` 으로 mac-heavy · mac-light · cloud
>   분류 (run 레벨의 `runner_labels` 는 존재하지 않아 사용 금지).
> - **기록 범위**: 직전 lookback 이후 **completed 된 run 의 모든 job** 을 저장 (진행 중 run
>   안의 끝난 job만 보던 범위 버그 수정). wait = `job.created_at→started_at` · 날짜 =
>   `job.completed_at` 의 WIB. `storeport` + fork(KyuuuLee/storeport) 둘 다 조회.
> - **비용 추정**: `cloud_cost_est_usd` = Σ ceil(run_min) × `CLOUD_COST_PER_MIN_USD` ($0.008/min,
>   GitHub Linux 2-core 추정 단가 · 무료분/저장소 설정 미반영 · 상대 비교용 추정치).
> - **suspect_done 기록-only**: started 인데 `/tmp/<ID>-report.md` 가 있고 claim.at 로부터
>   15분 이상 지났으면 `all.json.hubs.<h>.suspect_done:{since,id}` 만 기록. 창 입력·busy
>   조작·blocked 승격 **일절 안 함** — 판단·조치는 오케 몫.
>
> **v3 (M1-1105-Y)**: 허브별 모델 (`hubs.<hub>.model`, R0/M2=sonnet · M0/M1/M3=opus) · 60 분 상한 (`run_timeout_min`, 초과 시 claim blocked note "timeout 60m" blocked_by=oke) · heartbeat 30 분 (`heartbeat_min`, 로컬 `status/runners/all.json` 은 매 tick 갱신 · git commit/push 만 30 분) · `--status` 에 model/elapsed/remaining · cmux workspace 이름 `<hub> · <ID>`. install.sh TARGET=`hub-runner-v3.mjs`, 실패 시 v2 자동 롤백.

**목적**: 오케가 `queue/<hub>/<ID>.md` 로 발부한 프롬프트를 Mac 러너 1 프로세스가 picking → `claude -p <본문> --dangerously-skip-permissions` 로 **허브 리포 폴더에서** 실행 → `status/claims/<ID>.json` 자동 업데이트. Kyu 수동 투입 없이 24h 돌음.

**설계 근거**: 방법론 ⑯ (프롬프트 상태판·claims 신호) · Kyu 2026-11-07 결정 "A안 Mac 러너" · M2-1105-O 리포트 + Kyu 실설치 로그 (cwd=null · unstaged changes · multiple branches) 재발 방지.

---

## Kyu 2줄 (전체 1 번만)

```bash
cd ~/projects/curiocity-relay
bash scripts/hub-runner-install.sh         # 인자 없음 = m0/m1/m2/m3/r0 전부
tail -f ~/.hub-runner/launchd.err.log      # 작동 확인
```

**끄기**: `bash scripts/hub-runner-uninstall.sh`
**로그**: `~/.hub-runner/launchd.*.log` (launchd 전체) · `~/.hub-runner/<hub>/<ID>.log` (라운드별 claude 실행)

---

## 뿌리 수정 (M1-1105-S)

1. **cwd 분리**: `status/runner-config.json` {hubs:{m0:{cwd}, m1:{cwd}, …}} — `build-hubs.mjs` 가 `hubs.json` 을 다시 써도 무영향. hubs.json 의 `cwd` 는 더 이상 참조하지 않음.
2. **단일 프로세스**: `node scripts/hub-runner.mjs --all` 한 루프가 5 허브를 처리. git 작업 (pull/commit/push) 전부 메인 프로세스에서 **직렬**. claude 실행만 허브별 child 로 병렬 (동시 최대 5).
3. **git 안전**: `git pull --rebase origin main` (branch 명시) · 실패 시 `git rebase --abort`. 변경 범위는 `status/claims` · `status/runners` · `status/hubs.json` 로 한정 — 스코프 밖 변경은 건드리지 않고 pull 자체를 건너뜀 (로그 경고).
4. **heartbeat 1 파일**: 5 분마다 `status/runners/all.json` 커밋. 허브별 `m0.json … r0.json` 은 더 이상 쓰지 않음.
5. **공존**: 큐 ID 가 이미 `started/in_progress` (허브 수동 투입) 이면 skip. `blocked` 는 claim 안에 `blocked_by:"kyu"` + note 에 로그 경로.
6. **launchd 1 개**: 단일 `com.curiocity.hub-runner` plist. 설치 스크립트가 레거시 `com.curiocity.hub-runner.<hub>.*` plist 를 bootout + 삭제.

---

## 큐 규약

- 파일: `queue/<hub>/<ID>.md`
  - `<hub>` ∈ {m0, m1, m2, m3, r0}
  - `<ID>` = 라운드 ID (예: `M1-1105-S-selftest`)
  - 본문 = **프롬프트 원문 그대로**. 첫 줄 "허브-월일-알파벳 (ID)" 권장.
- **발부자 = 오케** (git commit)
- **취소**: 파일 삭제 or `status/claims/<ID>.json` 에 `state: "cancelled"`

### CI 대기 넘겨받기 (M1-1130-G · v8.3.10)

허브는 PR 을 만들고 CI 가 끝날 때까지 세션을 잡고 있지 말 것. 리포트 끝에 다음 형식을 넣으면 러너가 CI 완료까지 지켜보고 결과를 담아 자동으로 후속 프롬프트를 투입한다.

```
CI-WAIT:
- CuriocityDevAi/agilo-medusa-pos-fork#321
- CuriocityDevAi/storeport:run:46307923448
then: 전부 초록이면 PR 머지 + 리허설 재실행
```

규칙:
- `- <owner>/<repo>#<PR번호>` — PR 의 head SHA 로 연결된 모든 workflow run 을 지켜봄.
- `- <owner>/<repo>:run:<run_id>` — 단일 run 직접 참조.
- `then:` — CI 가 끝난 뒤 수행할 작업 한 줄 (후속 프롬프트 본문에 그대로 복사됨).
- CI-WAIT 블록이 있으면 러너는 claim 을 `done` 대신 `ci-wait` 로 올리고 허브 세션을 즉시 해제한다. 러너가 60s 이상 간격으로 GitHub API 를 조회하다가 전부 completed 가 되면 `queue/<hub>/<ID>-ci.md` 를 만들고 claim 을 `done` 으로 올린다 (허브가 다음 tick 에 집는다).
- 90m 넘게 안 끝나면 `ci-wait-expired` claim (오케/Kyu 가 판단).
- `gh run watch` 를 쓰지 말 것. 러너의 60s 폴링이 GitHub API 한도를 아낀다.

---

## 러너 동작 사이클

1. 60 s 마다 `safePull`
   - 스코프 (`status/claims` · `status/runners` · `status/hubs.json`) 밖 변경이 있으면 pull 건너뜀 (경고 로그).
   - `git fetch origin main` + `git pull --rebase origin main` — branch 명시.
   - rebase 실패 시 `git rebase --abort` 후 다음 폴에 재시도.
2. 각 허브마다 `queue/<hub>/*.md` 스캔 → claim 없는/`issued` 상태 **파일명 최솟값** 1개 선택.
3. `status/runner-config.json` 의 cwd 확인 — 없거나 부재면 해당 허브 **skip** (claim 안 바꿈).
4. claim-op 큐에 `started` 넣고 `claude -p "<본문>" --dangerously-skip-permissions` 를 **허브 cwd** 에서 child 로 spawn (병렬).
5. claude 종료 → `safePull` 로 허브가 직접 올린 claim 반영 → `done`/`blocked` 결정:
   - 허브가 이미 `done/blocked/cancelled` 올렸으면 **덮어쓰지 않음**.
   - exit 0 → `done · 로그: ...`
   - exit N → `blocked`, payload 에 `blocked_by:"kyu"`, note = `runner exit N · 로그: ...`.
6. claim-op 큐는 메인 루프가 **1 개씩 drain** — git commit 직렬화.
7. 5 분마다 `status/runners/all.json` 1 커밋 (`chore(runner): heartbeat · m0=... · m1=... · ...`). ci 블록 + `ci.today` 블록 포함.
8. **suspect_done 감지** (M0-1119-H): started 허브가 cmux 창 프롬프트 5분+ · `/tmp/<ID>-report.md` 존재 → `착지 명령을 지금 실행해` 1회 tmux send-keys. 10분 내 claim 없으면 `blocked (done-not-landed)` 승격.

---

## CI 이력 · 러너 종류 · 비용 (M0-1119-H)

heartbeat 마다 GitHub API 에서 완료된 job 을 `status/ci/<YYYY-MM-DD WIB>.jsonl` 에 기록 (중복 방지 · job id 기준).

**runner_kind 분류**:

| runner_kind | 조건 |
|-------------|------|
| `mac-heavy` | runner_name 에 `curiocity-mac-heavy` / `MacBook` / `-M1` 포함 OR labels 에 `curiocity-mac` |
| `mac-light`  | runner_name 에 `curiocity-mac-light` 포함 OR labels 에 `curiocity-mac-light` |
| `cloud`      | 그 외 (ubuntu-latest 등) |

**jsonl 필드**: `{id, repo, pr, workflow, job, runner_kind, runner_name, queued_at, started_at, completed_at, wait_min, run_min, conclusion}`

**ci.today 요약** (`all.json` 의 `ci.today` 키):

```json
{
  "mac-heavy": { "jobs": N, "avg_wait_min": X, "avg_run_min": Y, "success_rate": Z, "run_min_total": T },
  "mac-light":  { ... },
  "cloud":      { ... },
  "cloud_cost_usd": C,
  "wasted_min": W
}
```

**비용 계산**: ubuntu (cloud) 러너 한정 · `ceil(run_min) × $0.008` per job.
**wasted_min**: `conclusion === "cancelled"` 인 job 의 `run_min` 합.

---

## 감시 화면 (M1-1123-I)

```
node ~/projects/curiocity-relay/scripts/ci-watch.mjs
```

빨간 줄 뜻: `⚠ relay 충돌 · 사람 필요: <파일>` → git 충돌 Kyu 직접 해소 / `⚠ 러너 응답 없음(Mac 잠자기?)` → Mac 잠금 해제 필요 / `⚠ 미투입: <ID>` → 러너가 큐를 처리 못하는 중 / `⚠ GitHub에 못 올린 기록 N개` → push 지연.

macOS 알림: 새 빨간 경보가 생길 때 1회 알림 (같은 경보 반복 안 함 · 해소되면 초기화).

**ci-watch 끄기**:
- `Ctrl+C` — 래퍼·node 한 번에 완전 종료
- `~/.hub-runner/bin/ci-watch.sh stop` — 다른 터미널에서 종료 (pid 파일 기반)
- 비정상 종료 5회/60초 → 자동 루프 중단 + "고친 뒤 다시 실행하세요" 출력 (ERR_MODULE_NOT_FOUND 루프 방지)

**ci-watch 배포 (M1-1124-L)**:
- `~/.hub-runner/bin/ci-watch.mjs` 는 `scripts/ci-watch.mjs` 에 대한 심링크 — 러너 허브 busy 중에도 매 self-update tick 마다 갱신.
- `CI_WATCH_ONCE=1 node ~/.hub-runner/bin/ci-watch.mjs` — import 스모크 테스트 (exit 0 = 정상 · 비정상 = ERR_MODULE_NOT_FOUND).

---

## 수동 실행 (디버그)

```bash
cd ~/projects/curiocity-relay
node scripts/hub-runner.mjs --all --once      # 1 tick 만 돌고 exit (셀프테스트)
node scripts/hub-runner.mjs --all             # 상시 loop
node scripts/hub-runner.mjs --hub m2          # 단일 허브 (디버그)
```

**선택적 override**:
- `CLAUDE_BIN=<path>` : `runner-config.json` 의 `claude_bin` 보다 우선 (디버그용).

---

## claude 경로·모델 바꾸는 법 (M1-1105-T)

1. 버전 비교: `/Applications/cmux.app/Contents/Resources/bin/claude --version` 과 `/opt/homebrew/bin/claude --version` 중 최신 쪽 경로 확인 (둘 다 구버전이면 `npm i -g @anthropic-ai/claude-code@latest` 후 `which claude` 경로 사용).
2. `status/runner-config.json` 의 `claude_bin` (전역) 또는 `hubs.<hub>.claude_bin` (허브별 override) 를 그 경로로 교체. 모델은 `model` 필드 (기본 `opus` 별칭 · 허브별 `hubs.<hub>.model` 지원).
3. launchd 재적용: `launchctl kickstart -k gui/$(id -u)/com.curiocity.hub-runner` — 러너가 재기동되며 새 바이너리/모델 로 spawn. 스폰 로그 헤더에 `claude_version` · `model` · `process_env_path` 기록됨.

### 일감별 모델 — queue 머리 `모델:` (v8.11.8 · M1-1211-I)

- queue 파일 머리 10줄 안의 `모델: opus|sonnet|haiku` (또는 `model:`) 가 있으면 그 모델 · 없으면 `hubs.<hub>.model` → 전역 `model`.
- 결정은 `resolveItemModel(queueText, hubCfg, config)` 한 함수. **pick**(busy · all.json `hubs.<hub>.model` · pipeline queued · done/blocked claim note) 과 **spawn**(`claude --model` · started claim note · 로그 `model:`/`model_source:`) 이 같은 함수를 쓴다.
- 고친 버그(12-11 실측 M2-1211-E·F): 실행은 opus(started note `model=opus · source=queue-line`)였는데 pick 이 허브 기본값(`cfg.model`=sonnet)을 써서 done note·all.json 이 `model=sonnet` 으로 기록됨. 이제 claim note 의 `model=` = 실제 실행 모델.
- selftest `--selftest-m1211i-model-pick` (opus/sonnet/없음/대문자 5건 + pick·spawn 같은 함수 사용 확인) · preflight 편입.

---

## 보안

- 큐 파일 · 로그 · claim · heartbeat 전부 **public relay 리포에 커밋**. 시크릿을 큐 파일/로그에 쓰면 안 됨.
- `--dangerously-skip-permissions` 는 허브 리포 내부에서만 작용. Kyu 가 발부한 프롬프트만 신뢰.
- `runner-config.json` 의 cwd 는 러너 실행자 홈 하위. 운영 전 Kyu 가 직접 확인.

---

## 파일 지도

```
curiocity-relay/
├─ queue/<hub>/<ID>.md              ← 오케 발부
├─ scripts/hub-runner.mjs           ← 레거시 `-p` 러너 (운영 사용 중단 · 설치 target 아님)
├─ scripts/hub-runner-v7.8.mjs      ← **현 설치 target (M1-1123-L · 충돌 판정 수정 + 로그 억제)**
├─ scripts/hub-runner-v7.7.mjs      ← 직전 버전 (fallback target)
├─ scripts/lib/ci-health.mjs        ← storeport+fork CI 조회 (job.labels+runner_name 분류 · 완료-run 범위)
├─ scripts/lib/ci-history.mjs       ← jsonl + today 요약 + cloud_cost_est_usd (M0-1119-I · WIB per-job)
├─ scripts/lib/ci-background.mjs    ← 동시 1개 · 30s 마감 fire-and-forget 러너
├─ scripts/lib/ci-suspect.mjs       ← suspect_done 기록-only 판정 (tmux/busy/blocked 조작 금지)
├─ scripts/hub-runner-install.sh    ← launchd 설치 (TARGET=hub-runner-v7.8.mjs · 인자 없음 = 전체)
├─ scripts/hub-runner-uninstall.sh  ← launchd 제거 (단일 + 레거시 plist 전부)
├─ scripts/claim.mjs                ← 라운드 state 1 줄 + --blocked-by 지원 (M1-1105-S)
├─ status/claims/<ID>.json          ← 라운드 state (started/blocked/done/cancelled)
├─ status/runners/all.json          ← 러너 heartbeat (단일 파일 · ci + ci.today 포함)
├─ status/ci/<YYYY-MM-DD WIB>.jsonl ← 완료된 CI job 이력 (날짜별 · M0-1119-H)
├─ status/pipeline/<ID>.jsonl       ← 프롬프트 일생 이벤트 (queued·started·report·artifact·done/blocked · M1-1125-E)
├─ status/runner-config.json        ← 허브별 cwd 지도 (M1-1105-S)
└─ docs/hub-runner.md               ← 이 문서
```

## tmux 허브 세션 운영 (M1-1211-B · v8.11.6)

허브 칸 = **허브마다 tmux 세션 하나** (Kyu 12-11 11:41 결정 B). cmux 는 fallback.

| 항목 | 값 |
|---|---|
| 세션 이름 | `hub-m0` · `hub-m1` · `hub-m2` · `hub-m3` · `hub-r0` (세션당 1칸 · 상태줄 왼쪽 `[hub-m0]` · 오른쪽 칸 제목 `M0 · idle` / `M0 · ⠐ <ID>` / `✓` / `✗`) |
| 칸 내용 | 평소 클로드코드 대화형 화면 (러너가 `claude …` 를 칸에 쳐서 띄움 — cmux 때와 동일) |
| 설정 | `status/runner-config.json` `display_backend: "tmux"` (또는 `display: "tmux"`). tmux 없으면 자동으로 cmux 로 fallback (시작 로그 `backend=cmux(fallback:tmux-missing)`) |
| 어댑터 | `scripts/hubs-tmux.mjs` — 러너의 cmux-split 경로가 쓰는 cmux 명령을 tmux 로 번역 (러너 로직 변경 없음). 5세션 = 가상 workspace "Hubs" 1개 |
| 자동 생성 | launchd `com.curiocity.hubs-tmux` (로그인 직후 + 60초마다 `ensure` · 빠진 세션만 생성 · `AbandonProcessGroup`). 설치 = `scripts/hubs-tmux-install.sh` (tmux 없으면 brew install) |
| 로그 | `~/.hub-runner/hubs-tmux.log` (ensure) · `~/.hub-runner/hubs-split.log` (러너 칸 채택/생성) |

**보기** (MBP · Air 공통 · 설치와 전체 목록 = [`docs/cmds.md`](cmds.md)):

- `hub m0` … `hub r0` — 허브 화면 보기(읽기 전용 · 창 크기 안 바꿈). 나가기 `Ctrl-b d`. 보고 있어도 러너 투입 가능(v8.11.7 paste-buffer).
- `hub all` — 5세션 한 줄 요약: `hubs 5/5 · m0 idle · m1 ⠐ M1-1211-B(claude) · …`
- `air status` — 허브 5개를 포함한 Air 전체 상태.
- 끼어들기(키가 그 허브 클로드코드로 들어감 · 러너 투입 중엔 금지)는 새 이름 미정 — MBP `hubview-live m0` · Air `hvl m0` 그대로.

**재부팅/뚜껑 닫힘 복구**: Air 는 자동 로그인 → launchd 가 `hub-*` 5세션 생성 → 러너(`com.curiocity.hub-runner`)가 tick 에서 `hubs-split` 재사용 경로로 5칸 채택(`~/.hub-runner/hubs-layout.json`). 수동 복구:
```bash
launchctl kickstart -k gui/$(id -u)/com.curiocity.hubs-tmux   # 빠진 세션 생성
~/.hub-runner/bin/hubs-tmux.mjs status                        # 한 줄 요약
```
세션을 손으로 죽이면 60초 안에 다시 생기고, 러너는 다음 투입 때 layout 무효 → 재채택한다.

**Zellij 보기 시험 (M1-1211-B)**: Air 에 zellij 0.46.1 을 설치해 시험. 헤드리스 세션 생성(`zellij attach -b`)은 됐다. 하지만 CLI attach 에 읽기 전용 옵션이 없고(읽기 전용 공유는 `zellij web` + 로그인 토큰뿐), 헤드리스 세션의 `action dump-screen` 은 빈 출력이었다. 그래서 `hubview` 읽기 전용 보기와 러너 칸 읽기 모두 tmux 를 대체하지 못한다. 기본 채택은 tmux.

## 읽기 전용 보기 중 투입 · push 지시 · stale started (M1-1211-D · v8.11.7)

- **증상(12-11 M2-1211-A/B)**: MBP cmux 에서 `hubview`(attach -r)로 보고 있으면 `tmux send-keys` 가 그 읽기 전용 client 를 대상으로 잡아 `client is read-only` 로 거절 → 러너는 이를 "pane busy" 로 기록. grouped view 세션으로 바꿔도 같음.
- **수정 ①**: `scripts/hubs-tmux.mjs` 의 `send`·`send-key` = `load-buffer -b <고유이름> -` + `paste-buffer -S -d -t <pane>`. client 와 무관하게 pane 에 직접 씀.
  - 줄바꿈: paste-buffer 기본 LF→CR 변환 대신 글자 조각과 `\r` 을 따로 붙임(사이 150ms · `HUBS_TMUX_ENTER_GAP_MS`).
  - 제어 키 = 바이트(ctrl-c `\x03` · ctrl-u `\x15` · esc `\x1b` · enter `\r`). **`-S` 필수** — 없으면 vis(3) 치환으로 `\x03` 이 `^C` 글자로 들어가 인터럽트가 안 됨(실측).
  - `-p`(bracketed paste) 안 씀. 실측: 읽기 전용 client 붙은 칸의 클로드코드에 한 줄 프롬프트 투입 → Enter 로 실행됨(gap 0/150ms 둘 다).
  - `HUBS_TMUX_SOCKET=<이름>` 이면 `tmux -L <이름>` (selftest 격리용).
- **수정 ②**: 어댑터 보내기 실패는 stderr 첫 줄을 기억해 `dispatch=send-failed:<사유>` 로 claim note·로그에 남기고 blocked(kyu). pane busy 재시도 경로와 분리.
- **수정 ③**: 허브 preamble(`lib/hub-preamble.mjs` DEFAULT_WORKTREE_RULE)의 "push 는 HEAD:main 만" → "자기 작업 브랜치로 push 하고 PR 을 연다 · main push 금지" (허브 git 가드와 일치). 러너 자신의 claim·heartbeat·report `HEAD:main` push 는 그대로.
- **수정 ④**: 투입할 일이 있는 허브에 started claim 이 48시간 넘게 갱신 없으면 `blocked`(note `stale-auto · … · 원 note: …`)로 닫고 진행. 로그 `stale-auto · <ID> …` 1줄.
- **보기**: `hubview` 는 직접 `attach -r` 유지(grouped view 불필요) · `TERM=xterm-256color` 강제.
- selftest: `--selftest-m1211c-paste-send`(격리 소켓에 읽기 전용 client 붙이고 send·ctrl-c·Enter) · `--selftest-m1211c-stale-claim` · 둘 다 preflight 편입.

## 사건 기록: status-wt 일반 폴더 점유 (12-10 23:01 ~ 12-11 11:29)

- **증상**: 12-10 23:01 `~/.hub-runner/status-wt` 가 git worktree 아닌 일반 폴더(all.json·mem-log 만)로 생성 → `git worktree add … runner-status` 가 "already exists" 로 40초마다 실패(2,600회+) → 12-10 22:51 이후 `origin/runner-status` 상태 push 0. 12-11 11:29 Kyu 손 복구 (옛 폴더 = `status-wt.bak-1211`, 보존).
- **쓰기 주체**: 러너 모듈 로드 시 `mkdirSync(STATUS_WT_PATH)` + 매 tick `writeHeartbeat`(all.json) · `appendMemLog`(mem-log) 가 worktree 확인 없이 씀. worktree 가 한 번 사라지면 이 코드가 같은 경로에 일반 폴더를 먼저 만들어 복구를 영구 차단. 추가로 self-update preflight 의 selftest 프로세스들도 같은 모듈 로드로 폴더를 만들고 실 all.json 을 덮어씀.
- **수정 (v8.11.6)**: mkdir 제거 · all.json/mem-log 는 worktree 준비 후에만 씀 · selftest 프로세스는 tmp sandbox 사용 · `ensureStatusWorktree` 가 일반 폴더면 `status-wt.quarantine-<시각>` 으로 mv 후 재시도 · 실패 시 지수 backoff(40s→30분) · 연속 5회면 `status/alerts/status-wt-stuck.jsonl` 경보 1건. selftest `--selftest-m1211b-status-wt-heal` (preflight 편입).
- **동반 사건 (self-update 차단)**: Air 에서 `--selftest-m1206c-untracked-quarantine` status=1 · 출력 없음 → PR #225 미설치. 원인 = Air git 전역 `init.defaultBranch` 미설정 → 테스트용 bare repo HEAD=master → 두 번째 클론이 unborn master 에서 root commit → `push HEAD:main` non-fast-forward. 메시지가 stderr 로만 나가 preflight 로그(stdout 마지막 줄)에 안 보였음. 수정 = bare init 에 `--initial-branch=main` 고정 + preflight 로그에 실패 시 stderr 첫 줄 덧붙임.

## 감시·경보: Air·iMac 서로 감시 (M1-1211-E)

같은 기기는 자기가 죽은 걸 알릴 수 없다 → **반대편 기기**가 상대의 상태 보고 커밋 시각을 5분마다 본다. 30분 넘게 조용하면 GitHub 이슈(라벨 `alert`)를 열고 텔레그램 봇으로 Kyu 폰에 알리며, 보고가 다시 들어오면 코멘트 1줄 + 자동 close.

| 감시자 | 대상 | 보는 것 | 실행 위치 |
| --- | --- | --- | --- |
| IMAC-M1 | AIR-M1 | `runner-status` 브랜치 최신 커밋 시각 (러너가 ~2분마다 force-push) | `scripts/ci-box/health.sh` 끝 `peer_watch_air` (5분 · 기존 heartbeat launchd) |
| AIR-M1 | IMAC-M1 | main 의 `chore(ci-box): heartbeat` 최신 커밋 시각 (5분마다) | launchd `com.curiocity.peer-watch` (5분 · 러너 본체와 독립) |

- **판정 공용**: `scripts/peer-watch.mjs --target air|imac` — 시각은 `gh api` 로 조회(로컬 clone 상태와 무관). 상태 = "열린 경보 이슈가 있느냐"(이슈 본문 `<!-- peer-watch:<target> -->` 표식) — 로컬 상태 파일 없음.
  - 오래됨 + 열린 이슈 없음 → 이슈 생성 · 오래됨 + 있음 → 아무것도 안 함(중복 금지) · 최신 + 있음 → 코멘트 + close · 조회 실패 → 아무것도 안 함(exit 2).
  - 생성 직후 몇 초간 `gh issue list` 가 새 이슈를 못 보여줌(실측) → 만든 번호를 `~/.peer-watch/<key>.json` 에 기억해 `gh issue view` 로도 확인.
- **기록**: 상태가 바뀔 때만 `status/alerts/peer-watch.jsonl` 1줄 → main 에 `chore(peer-watch): …` 커밋 (전용 clone 에서 fetch·reset·append·push · 최대 3회).
- **설치**: iMac 은 `health.sh` 갱신만(판정 스크립트는 relay clone 의 main 최신을 씀 · node 필요). Air 는 `bash scripts/peer-watch-install.sh` (전용 clone `~/.peer-watch-relay` · 로그 `~/.hub-runner/peer-watch.log` · `--status` / `--uninstall`).
  - (M0-1213-A) 설치 스크립트가 전용 clone 에 `http.lowSpeedLimit=1` · `http.lowSpeedTime=20` 을 넣는다 — 답 없는 연결에 `git fetch` 가 매달리면 launchd 가 다음 실행을 전부 건너뛰기 때문. **이미 설치된 기기에는 다음 설치 때 들어간다.** 바로 넣으려면 Air 에서: `git -C ~/.peer-watch-relay config http.lowSpeedLimit 1 && git -C ~/.peer-watch-relay config http.lowSpeedTime 20`
- **폰 알림(텔레그램 · M1-1211-H)**: 폰 GitHub 앱은 새 이슈 푸시를 안 보내고, 이슈 생성 계정 = 폰 앱 계정이라 자기 활동 알림도 없음 → 이슈는 기록용, 폰 알림은 텔레그램 봇. 나중에 같은 봇을 Claude Code Channels 대화에도 쓸 예정.
  - 설정 = 각 기기의 `~/.peer-watch/telegram.env` (`TELEGRAM_BOT_TOKEN=` · `TELEGRAM_CHAT_ID=` 두 줄 · 권한 600). 토큰이나 chat id 가 없으면 발송만 생략. **값은 리포·로그·커밋·PR 에 쓰지 말 것**(공개 리포 · 토큰을 아는 사람은 봇을 마음대로 씀).
  - alert → `[경보] <대상> 30분 무응답` + 마지막 보고 시각(WIB) + 이슈 링크 · recover → `[복구] <대상>` + 같은 두 줄 · hold 는 발송 안 함 · 시험 모드는 앞에 `[시험]`.
  - 발송 실패는 로그 1줄만 남기고 감시 계속 · **재발송 없음**(다음 tick 은 hold).
  - 처음 설정(두 기기 각각 · `SCRIPT` = Air `~/.peer-watch-relay/scripts/peer-watch.mjs` · iMac `~/.ci-box-relay/scripts/peer-watch.mjs`, iMac node 는 nvm):
    1. 텔레그램 BotFather 에서 `/newbot` 으로 봇 생성 (한 번만 · 두 기기가 같은 봇)
    2. 토큰 파일 생성(토큰이 화면·셸 기록에 안 남음):
       `bash -c 'umask 077; mkdir -p ~/.peer-watch; read -rsp "token: " T; echo; printf "TELEGRAM_BOT_TOKEN=%s\n" "$T" > ~/.peer-watch/telegram.env; chmod 600 ~/.peer-watch/telegram.env'`
    3. 폰에서 그 봇에게 아무 메시지나 전송
    4. `node SCRIPT --telegram-setup` → "chat id 저장됨"
    5. `node SCRIPT --test-push` → 폰 수신 확인. 안 오면 `TELEGRAM_CHAT_ID` 줄을 지우고 3부터 다시.
  - ⚠️ `--telegram-setup` 은 `getUpdates` 를 씀 → 나중에 Channels 플러그인이 같은 봇을 polling 하면 겹침. **setup 은 Channels 켜기 전에 기기당 1회만**. (경보 발송 `sendMessage` 는 겹치지 않음.)
  - 상태: Air 는 `bash scripts/peer-watch-install.sh --status` 에 `telegram: 설정됨/토큰만/없음`.
- **조치 세션 자동 복귀(M1-1212-A)**: Air tmux 세션 `tg`(`claude --channels plugin:telegram@claude-plugins-official --dangerously-skip-permissions` · cwd `~/projects/curiocity-relay`)가 재부팅·종료로 없어지면 launchd `com.curiocity.tg-session` 이 1분마다 확인해 다시 띄운다.
  - 살아 있으면(세션 있고 앞면이 셸 아님) 무동작 · 세션이 없거나 셸뿐이면 기동. 10분 안에 3번 기동했는데 또 필요하면 30분 쉬고 로그 1줄(`~/.hub-runner/tg-session.log`).
  - (M1-1212-B) 기동 명령에 PATH 직접 포함: `exec env PATH=~/.bun/bin:~/.local/bin:/opt/homebrew/bin:… claude --channels …` — tmux 서버 전역 PATH 에 `~/.bun/bin` 이 없어 텔레그램 플러그인(bun)이 안 뜨던 문제(12-12 실측) 수정.
  - (M1-1212-B) "살아 있음" = claude 있음 **+ bun 자식 있음**. bun 이 2분 넘게 없으면 고장으로 보고 다시 띄움(반복 실패 가드 그대로). 기동 후 60초 안에 bun 이 보이면 성공 알림, 아니면 실패 알림 + 로그. `--status` 에 `bun 있음/없음` · 시작 시각 표시(1970 버그 수정).
  - 폰 알림(`~/.peer-watch/telegram.env` 로 발송 · 값 미출력 · 없으면 생략): 성공 `[Air] 텔레그램 지시 처리용 Claude 세션이 다시 시작됨 (HH:MM) — 이 대화방에서 다시 지시할 수 있어요` · 실패 `[Air] 텔레그램 지시 처리용 Claude 세션을 다시 띄웠지만 텔레그램 연결이 안 됨 (HH:MM) — 지금은 지시가 전달되지 않아요. 30분 뒤 다시 시도`.
  - peer-watch 문구도 같은 원칙: `[경보] Air(사무실 · 허브 5개+러너)가 30분째 GitHub 에 상태 보고 없음 — 마지막 보고 HH:MM WIB · 정전/인터넷/러너 멈춤 의심` · `[복구] Air 상태 보고 다시 들어옴 (HH:MM WIB)` (iMac = `iMac(집 · CI)`).
  - 짝 맺기·allowlist 는 `~/.claude/channels/telegram/{.env,access.json}` 파일에 저장 → 재기동해도 유지(다시 짝 맺기 불필요). 파일이 없으면 로그에 경고.
  - (M1-1212-C) **실패 기억 정리**: Claude 는 MCP/플러그인 연결 실패를 `~/.claude/mcp-needs-auth-cache.json` 의 `plugin:telegram:telegram` 항목(`timestamp`·`id`)에 기록하고 15분간 재시도하지 않는다(`/mcp` 의 "recent failure cached"). tg-session 은 재기동 직전 **그 항목만** 지운다(다른 항목 보존 · 로그 `실패 기억 정리`). 근거 = 12-12 04:52 실측 파일 + 새 세션 `/mcp` 메시지.
  - (M1-1212-C) **tg 세션에서만 텔레그램 켜기**: 전역 `~/.claude/settings.json` 의 `enabledPlugins."telegram@claude-plugins-official"` 를 `false` 로 · tg 세션만 `claude --settings ~/.hub-runner/tg-session/tg-settings.json …`(그 값 `true`)로 기동 — `--settings` 는 사용자 settings 보다 우선(공식 settings 우선순위). 허브 5 cwd 는 전역 비활성이라 같은 봇에 붙지 않음. allowlist(`~/.claude/channels/telegram/access.json`)는 안 건드림 → 짝 맺기 유지.
  - 허브 cwd 확인: `python3 -c "import json;print(json.load(open('$HOME/.claude/settings.json'))['enabledPlugins'])"` → telegram `False` · 허브 세션 `/mcp` 에 plugin:telegram 없음(또는 disabled).
  - 되돌리기 1줄: `~/.hub-runner/bin/tg-session.sh --revert` (설치 스크립트가 `--enable-only` 를 자동 실행 · 백업 `settings.json.bak-tg`)
  - 설치(머지 후 Kyu · Air 1회): `bash ~/projects/curiocity-relay/scripts/tg-session-install.sh` (이미 뜬 `tg` 는 건드리지 않음) · 상태: `~/.hub-runner/bin/tg-session.sh --status`
  - 시험: `tmux kill-session -t tg` → 1~2분 뒤 자동 복귀 + 폰 알림 → 봇에 `hi` 보내 답이 오는지 확인. (B 머지 후엔 `tg-session-install.sh` 를 다시 실행해야 새 스크립트가 적용됨)
- **시험 모드**: `PEER_WATCH_TEST=1 node scripts/peer-watch.mjs --target imac --repo-dir <임시폴더>` — 임계 1분 · 제목 `[시험]` · 별도 표식(운영 경보와 안 섞임) · main push 안 함. `PEER_WATCH_THRESHOLD_MIN=N` 으로 임계 직접 지정. 오프라인 selftest: `node scripts/peer-watch.mjs --selftest`.
- **한계**: 두 기기가 **동시에** 죽거나 둘 다 인터넷이 끊기면 아무도 못 알림. GitHub 자체 장애 시에도 알림 없음(판정이 GitHub 조회·이슈에 의존).

## 자기 갱신: 비우고 다시 뜨기 (M2-1217-I)

**왜**: 예전에는 "모든 허브가 쉴 때만 · 10분마다 재확인" 일 때만 새 코드로 다시 떴다. 허브 큐를 늘 쌓아 두고 운영하니 그런 순간이 거의 오지 않아, 머지된 고침(#313)이 반영되지 않았다(12-17 22:08Z 로그 `self-update 보류 · busy=3`).

**흐름** (`maybeSelfUpdate` · 판정기 `createSelfUpdateDrainer`):

1. 10분(`selfUpdate.poll_minutes`)마다 origin/main 의 러너 파일과 지금 도는 파일을 비교한다(감지 방식은 예전 그대로: 파일 바이트 · 설치 대상 이름).
2. 달라졌으면 preflight 셀프테스트를 **바로** 돌린다. 실패하면 예전처럼 `events/` 에 blocked 기록 · 비우기 안 함 · 일감은 계속 집는다.
3. 통과하면 **비우기 시작**: 새 일감 집기를 멈춘다(허브 결정 = `skip:self-update-draining`). 큐에 새로 들어온 파일은 지우거나 옮기지 않는다 — 다시 뜬 뒤 집는다.
4. 매 tick(쿨다운 무관) 돌던 일감과 claim push 대기열이 비었는지 본다. 비면 심링크 교체 → `pending` 기록 → `exit(0)` → launchd 가 새 코드로 다시 띄운다(재기동 뒤 3분 건강 확인·실패 시 되돌림은 예전과 같음).
5. **상한** = `run_timeout_ms`(일감 실행 상한과 같은 값 · 기본 60분 · 새 상수 없음). 비우기 시작부터 상한이 지나도 남은 일감이 있으면, 기존 시간 초과와 같은 처리 — claim `blocked`(blocked_by=`oke`) · note `timeout 60m · self-update 비우기 상한 …` · 창은 그대로 둠 — 를 하고 claim push 가 끝나면 다시 뜬다.
6. 심링크 교체가 실패하면 비우기를 풀고 일감 집기를 다시 시작한다(옛 코드로 계속 돔 · 다음 감지 때 재시도).

**runner-status(`all.json`) 필드**:

| 필드 | 뜻 |
|---|---|
| `runner` | 버전 문자열 `v8.11.14+<sha7>` — 아래 참조 |
| `pid` | 러너 프로세스 번호. 바뀌었으면 다시 뜬 것 |
| `draining` | `true` = 새 코드를 감지해 비우는 중(새 일감 안 집음). 평소·다시 뜬 뒤 = `false` |
| `drain.since` | 비우기 시작 시각(ISO) |
| `drain.waiting_for` | 아직 끝나기를 기다리는 허브 목록 |
| `drain.new_sha` | 감지한 origin/main 의 `scripts/` 마지막 커밋 짧은 sha (= 다시 뜬 뒤 버전 끝자리) |
| `drain.file_sha` · `drain.target` | 새 러너 파일 sha256 앞 12자 · 설치 대상 파일 이름 |
| `drain.forced` | 상한이 지나 남은 일감을 timeout 처리했으면 `true` |

`drain` 은 비우는 중에만 있다. 감지 즉시·기다리는 허브가 바뀔 때 heartbeat 를 바로 쓴다.

**버전 문자열**: `RUNNER_VERSION = v8.11.14+<sha7>`. sha7 = 러너 기동 때 relay 체크아웃 HEAD 에서 `scripts/` 를 마지막으로 바꾼 커밋(`git log -1 --format=%H HEAD -- scripts`). claim·heartbeat 커밋은 `scripts/` 를 안 건드리므로 머지가 있을 때만 바뀐다. git 을 못 읽으면 `+unknown`. started claim note 는 `runner-<버전> · … · pid=<n>` 으로 끝난다 → claim 한 줄로 "새 코드로 다시 떴나" 를 본다.

**주의**: 감지는 여전히 러너 파일 바이트 기준이다. `scripts/lib/*.mjs` 만 바꾼 PR 은 러너 파일에 한 줄(주석)이라도 바꿔야 반영된다(예전 관례 그대로).

**옛 러너로 되돌리는 법** (Air 에 SSH 로 그대로):

```sh
git -C ~/projects/curiocity-relay fetch origin
git -C ~/projects/curiocity-relay worktree add --detach ~/projects/curiocity-relay-wts/revert-M2-1217-I origin/main
cd ~/projects/curiocity-relay-wts/revert-M2-1217-I
git switch -c revert-M2-1217-I
git revert --no-edit $(git log origin/main -1 --format=%H --grep='M2-1217-I' -- scripts/hub-runner-v8.11.mjs)
git push -u origin revert-M2-1217-I
gh pr create --fill --base main
```

PR 을 머지하면 이 (비우기) 러너가 바뀐 파일을 감지해 일감을 비운 뒤 옛 코드로 다시 뜬다. 바로 내려야 하면 머지 뒤 `launchctl kickstart -k gui/$(id -u)/com.curiocity.hub-runner` (도는 tmux 허브 창은 살아 있고 재기동 복구가 이어받는다). 확인 1줄:

```sh
grep -E '"(runner|pid|draining)"' ~/.hub-runner/status-wt/all.json
```

`runner` 끝 sha 가 되돌림 커밋으로 바뀌고 `draining` 이 없으면(옛 러너는 이 필드를 안 씀) 되돌려진 것이다.

## 이 맥이 러너를 돌려도 되나 (R0-1219-FB · v8.11.15)

12-24 에 맥북이 다시 켜지면서 옛 러너가 살아났고, 설정 파일이 없어 자기를 air 로 여기고 전 허브 일감을 집었다. 이제 켜질 때 relay 에 무엇이든 쓰기 전에 두 가지를 본다 (`scripts/lib/machine-guard.mjs`).

**① 기기 이름** — `scutil --get ComputerName` · `hostname`

| 맥 | `~/.hub-runner/config.json` | 결과 |
| --- | --- | --- |
| Air (`AIR-M1` · `AIR-M1 (2)` · `AIR-M1.local`) | 없음 또는 `hubs_except` | 그대로 시작 |
| iMac | `device` + `hubs_only` | 그대로 시작 |
| 맥북 · 새 Mac mini · 설정 없는 iMac | 없음, 또는 둘 중 하나라도 빠짐 | 일감 0 · 까닭 한 줄 · 종료 코드 0 |
| 아무 맥 | `device` + `hubs_only` | 적힌 허브만 |
| ComputerName 을 못 읽음 | 없음 | 시작한다 (잘못 막으면 Air 의 허브가 전부 멈추므로) |

- 까닭은 `~/.hub-runner/machine-refused.txt` 에 남고 같은 까닭은 다시 말하지 않는다. launchd 는 30초마다 되살리지만 로그는 늘지 않는다. 아주 끄려면 그 맥에서 `bash scripts/hub-runner-uninstall.sh`.
- 텔레그램은 그 맥에 `~/.peer-watch/telegram.env` 가 이미 있을 때만 한 번 나간다.
- 🔴 **Air 의 컴퓨터 이름을 바꾸면 다음 기동 때 멈춘다.** 이름을 되돌리거나 Air 에서 `printf '{"device":"air","hubs_only":["m0","m1","m2","m3","r0"]}\n' > ~/.hub-runner/config.json` → 30초 안에 저절로 뜬다.

**② 같은 기기 이름을 쓰는 다른 맥** — `state.json` 의 `machine` 이 내 이름과 다르고 신호가 5분 안이면, 겹치는 허브만 집지 않는다. 그 신호가 5분 끊기면 저절로 이어받는다. 켜질 때만 보며, 겹침이 없으면 도는 동안 다시 보지 않는다.

- `device` 가 서로 다른 기기(Air ↔ iMac)는 여기서 보지 않는다. 예약 커밋(`shared_hubs`)이 이미 막는다 — docs/imac-hub.md.
- 신호를 못 읽으면 막지 않고 다음 tick 에 다시 본다(최대 10번).
- v8.11.14 까지의 러너는 `machine` 을 안 남겨 ②로는 못 알아본다.
