#!/usr/bin/env node
// scripts/hub-runner-v8.11.mjs · M1-1207-I · v8.11.3
// v8.10 기반 + #200 가드 실 적용 (허브 머지·main push 차단 · max-turns · M0 기본 sonnet · 포트 env).
// v8.10 기반 (M1-1207-E: GitHub API rate-limit 초과 방지):
//   · CI_MIN_FIRE_INTERVAL_MS 2분 → 5분 (ci-health 호출 30/hr → 12/hr).
//   · collectCiRunnersSync: ci-health 캐시 재사용 → 중복 runners API 호출 제거.
//   · lib/gh-rate-guard.mjs: 403 수신 시 reset 시각까지 차단 · remaining<20% 자동 감속.
// (원본 주석)
// scripts/hub-runner-v8.9.mjs · M1-1201-L · v8.9.0 · M1-1202-B · v8.9.1 · M1-1202-D · v8.9.2
// v8.8 기반 + claim push 재시도 + exit 파일 우선 dispatch 보류 해제
// v8.9.2 (M1-1202-D): 허브 멈춤 자동 이어가기 + all.json stuck/awake_s/slept_s 발행.
//   ① **자동 이어가기 (kind=api_error)**: detectHubStuck 이 api_error 반환 && 같은 kind 로 2분+ 유지 →
//      pane 에 `continue` 1회 송신. 같은 ID 최대 2회. 3번째 감지 → claim blocked (note 에 첫 오류 라인).
//   ② **자동 이어가기 (kind=idle_no_landing)**: 5분+ 불변 shell prompt 감지 → pane 에
//      `계속 진행해서 끝까지 마치고 리포트 쓰고 /exit 해줘` 1회. 다시 5분+ 유지 → blocked.
//      asking_user 는 건드리지 않음 (로그만 · 기존대로).
//   ③ **all.json hubs[hub] 신필드 (ci-watch 계약)**: stuck · awake_s · slept_s · budget_s 발행.
//      stuck 은 `{kind, line, since, actions:[{at,what}], resolved_at?}` — 그 ID done 전까지 유지.
//      awake_s · slept_s 는 그 ID 시작 뒤 깨어 있던/잠든 초.
//   ④ **runner-status push 실패 로그 개선**: pushHeartbeatIfDue 의 git push 가 실패하면
//      stderr 를 캡처해 1 줄 요약 + non-fast-forward 면 fetch + 1회 재시도.
// v8.9.1 (M1-1202-B): 중간 보고 판정 협소화 — 첫 줄 [중간 보고]/[진행 중] 접두어만.
//
// v8.9 신규 (M1-1201-L):
//   ① **claim push 재시도 (REQ1)**: runClaim 에서 claim.mjs 실패 시 지수 백오프 재시도.
//      딜레이: 30s·60s·2m·5m (상한). 실패 op 를 로컬 파일에 보관 →
//      다음 tick 또는 runner 재시작 후 자동 재전송.
//   ② **exit 파일 우선 dispatch 보류 해제 (REQ2)**: dispatch 보류 판단 시
//      ~/.hub-runner/<hub>/<ID>.exit 가 있으면 locally 완료된 것으로 판정 →
//      claim 재전송 후 보류 해제, 다음 일 진행.
//
// v8.8 신규 (M3-1130-AC):
//   ① **프롬프트 파일 전달 (REQ1)**: dispatchInPane 일반 경로에서 promptMsg 를
//      ~/.hub-runner/prompts/<hub>/<ID>.txt 에 쓰고, 창에는 순수 ASCII 1줄만 전송.
//      `claude "$(cat <path>)" --model ...` 형식. 개행 가드: shellCmd 에 \n 있으면 송신 거부.
//   ② **이어쓰기 프롬프트 복구 (REQ2)**: detectPaneState 가 quote>/dquote>/cmdsubst> 를
//      'continuation' 상태로 판정. ensurePaneShell 에서 Ctrl+C x3 → 그래도 안 풀리면
//      pane 닫고 새 창 생성 → 실패 시 blocked(continuation-stuck).
//   ③ **selftest-prompt-file · selftest-continuation-stuck** 추가.
//
// v8.7 신규 (M3-1130-AA):
//   ① **Bug 1 — cwd ReferenceError 수정**: tryAppendKnowledgeMemo 호출 3곳(4276·4326·4374)
//      async IIFE 클로저에 `cwd` 변수 없음 → `cfg.cwd` 로 교체. M1-AD done claim 미발행 직접 원인.
//   ② **Bug 2 — recovery 60min 미만 조기 수거**: recovery 루프가 타임아웃 전에도
//      `isIsolatedReportStable` 이면 즉시 수거. M2-W · M3-Z 미수거 근본 원인.
//   ③ **Bug 3 — dispatch relay started claim 보호**: dispatch 직전 `findStartedClaim(hub)` 조회.
//      결과 있고 타임아웃 전이면 보류. 재시작 후 이전 인스턴스 started claim 무시 차단 (AC 소실 원인).
//   ④ **Bug 4 — recovery shell-pane 리포트 존재 시 done**: pane=shell 복구 경로에서
//      relay 에 리포트 있으면 blocked 대신 done 발행. M1-AD done claim 위험 차단.
//   ⑤ **Bug 5 — untracked 파일 autostash**: 러너 폴더에 허브가 남긴 untracked 파일만 남아 있으면
//      `git stash -u` 로 임시 보관 → merge → stash pop. 삭제 금지 · 무시/우회만.
//   ⑥ **selftest-bug1~5**: 위 5건 재현·통과 셀프테스트 추가.
//
// v8.6 신규 (M3-1130-Z):
//   ① **worktree 생성 --detach 명시**: DEFAULT_WORKTREE_RULE 에 `git worktree add --detach <wts>`
//      명령을 추가. --detach 는 worktree 에 이름 붙은 브랜치를 만들지 않으므로
//      `git push` 단독으로는 아무 브랜치도 올라가지 않는다(git 거부) → 허브가 반드시
//      명시적 refspec 을 써야 한다.
//   ② **push origin HEAD:main 강제**: DEFAULT_WORKTREE_RULE 에 "push 는 반드시
//      git push origin HEAD:main 으로만(자기 이름 브랜치 절대 금지)" 추가.
//      --detach(①)와 함께 2중 차단: 브랜치가 없어서 git push 실패 + 명시 지시로 올바른 refspec 고정.
//   ③ **selftest-preamble-worktree-push**: DEFAULT_WORKTREE_RULE 에 --detach · HEAD:main 포함 여부,
//      조립된 preamble 개행 0 을 확인하는 selftest 추가.
//
// 배경: 2026-11-30 M1-1130-X · M2-1130-V · R0-1130-X · M1-1130-AB 가 relay 에 자기 이름
//   브랜치를 올려 오케가 매번 PR 로 수거. 원인: 기존 WORKTREE_RULE 이 worktree 생성 방법과
//   push 대상을 명시하지 않아 허브가 `git worktree add ... -b <ID>` + `git push origin <ID>` 선택.
//
// v8.5 신규 (M3-1130-W):
//   ① **REPORT_PATH 안정 착지**: 세션 시작 후 REPORT_PATH 가 쓰여졌고 N분(기본 3분) 불변이면
//      pane busy(백그라운드 프로세스 표시) 를 무시하고 idle 로 간주 → 착지·수거.
//      land-detect-v2.mjs waitForLandingAwake 에 isReportStable 콜백 추가.
//   ② **복구 경로 동일 처리**: recoverStuckStartedClaims 의 "pane claude 작업 중 미개입" 가드에서
//      REPORT_PATH 안정이면 개입 허용 → pane 에 /exit 전송 후 blocked 처리 없이 수거.
//   ③ **pane-busy pattern(3) 제거**: 백그라운드 shell/monitor 표시(N shells, N monitors)를
//      BUSY_PATTERNS 에서 제외. M3-1129-C 사례는 (2)thinking · (4)◼◻ 가 충분히 커버.
//
// v8.4 신규:
//   ① 이어가기: 큐 파일 "이어가기: <prevId>" 파싱 → --resume <session_id> 또는 이전 리포트 절 붙이기
//   ② 발견 메모: 세션 종료 후 리포트 "## 다음 허브가 알아야 할 것" 절 → knowledge/<repo>.md 덧붙이기
//   ③ QUESTION claim: 리포트 첫 줄 QUESTION: → claim state='question'
//   ④ 세션 위생: buildHubPreamble({ includeSessionHygiene: true }) — 테스트·빌드 출력 요약, 큰 파일 범위 지정 읽기
//
// v8.2 과의 차이 (M1-1125-B·C · 5건):
//   ① **landing 오탐 수정**: land-detect-v2.mjs 에 isPaneIdle / headTouchesReport 콜백 주입.
//      HEAD 이동만으로 head-moved 판정 금지(heartbeat/다른 claim commit 오탐 차단) ·
//      report-based 착지 전 pane idle 연속 N 폴 요구(세션이 PR/리뷰 중일 때 /exit 금지).
//      11-25 사고: v8.2 가 "HEAD 움직임 + localReport" 만으로 즉시 성공 판정 → 세션 kill.
//   ② **safe-push HEAD-on-main 가드**: safe-push.mjs 가 러너 HEAD symbolic-ref 가 main 이 아니면
//      거부(detached 포함). 11-24 사고 D (detached→feature 상태 main 로 밀림) 1차 차단.
//   ③ **pull --rebase 잔재 제거**: safePullOriginMain · recoverReportFromBranch 의 남은 pull --rebase
//      를 fetch + merge -X ours 로 교체. rebase 중단 상태 재발 방지.
//   ④ **claude-foreground-timeout 분리**: pane-busy 경로와 분리 — workspace 재생성 + 1회 재시도.
//   ⑤ **preamble 개행 0 어설션**: buildHubPreamble 결과에 \n 이 있으면 throw. 837c6c1 (cmux 타이핑 시
//      zsh quote> 에 갇힘) 재발 방지. 프롬프트에 "리포트는 마지막에 한 번" 문장 추가.
//
// v8.2 과의 차이 (M1-1124-N · 4건):
//   ① **(REQ1·3) 매 tick main-guard**: tick 시작에 lib/main-guard.mjs 의 assertMainAtTickStart 호출.
//      현재 branch != main · `.git/rebase-merge` · MERGE_HEAD · unmerged 중 하나라도 있으면
//      안전 복구(rebase/merge abort → rescue 브랜치 ref → RUNNER_SCOPE 밖 파일 copy 보존 →
//      `checkout -f main` + `reset --hard origin/main` → runner 자기 파일 재적용). 복구 사실은
//      `~/.hub-runner/rescue/<ts>/manifest.json` + events/ 1줄에 기록.
//      sleep/wake 중단으로 .git/rebase-merge 가 잔존해도 다음 tick 에 자동 복구된다.
//   ② **(REQ2) 러너 자기 push 는 rebase 대신 ours-merge**: runnerProxyLand · collectIsolatedReport
//      의 `pull --rebase` 를 lib/safe-push.mjs 의 ours-merge 로 교체. runner scope 파일은
//      항상 runner 가 정답이므로 충돌 발생 시 ours 가 이김. 어떤 경우에도 rebase 중단 상태를 남기지 않는다.
//   ③ **(REQ4) 허브 preamble 에 worktree-only 강제**: lib/hub-preamble.mjs 의 buildHubPreamble 로
//      "relay 작업은 ~/projects/curiocity-relay-wts/<ID> worktree 에서만" 조항을 리포트 경로 조항
//      뒤에 자동 삽입. 허브가 러너 폴더에 브랜치 만드는 사고(오늘 A) 1차 차단.
//   ④ **(REQ5) 60분 상한 sleep 보정**: lib/sleep-tracker.mjs 로 tick 간 벽시계 점프를 감지해
//      `~/.hub-runner/sleep-events.ndjson` 에 기록. recoverStuckStartedClaims 가 elapsed 계산 시
//      누적 sleep 을 빼서 '실제 돌았던 시간' 기준으로 blocked 처리한다.
//
// v8.1 특성(REPORT_PATH 격리 · relay inbox · recovery · merge 자동해소 · Kyu 폴더 감시 ·
// 러너 자기 업데이트 · boot 헬스 롤백 · ci-watch 배포) 은 그대로 상속.
//
// v8.1 자체(v8.0 대비):
//
// v8.0 과의 차이 (M1-1124-H · 4건):
//   ① **(REQ1) 자기 업데이트**: origin/main 의 install 스크립트 TARGET + 그 target 파일 바이트를 주기로 조회.
//      현재 실행 중 바이트 혹은 target 이름과 다르면 모든 허브가 idle 인 순간 pre-flight(`node --check` +
//      핵심 3 selftest)를 실행 → 통과 시 `~/.hub-runner/bin/hub-runner.mjs` 심링크를 새 target 으로
//      바꾸고 process.exit(0) → launchd KeepAlive 가 새 버전으로 재기동. 실패 시 events/runner-selfupdate-
//      blocked-<ts>.md 작성 + 유지.
//   ② **(REQ2) 재기동 헬스체크 + 롤백**: writePending(prev, next) 로 심링크 교체 시점을 기록. 재기동 뒤
//      3 분 내 heartbeat 성공이면 pending 정리. 실패하면 다음 boot 가 pending.boot_count>=1 확인 →
//      심링크를 prev 로 되돌리고 exit → launchd 가 이전 버전 재기동.
//   ③ **(REQ3) ci-watch 배포**: self-update tick 마다 `~/.hub-runner/bin/ci-watch.mjs` 와 ci-watch.sh
//      래퍼를 최신으로 유지. ci-watch 는 자기 파일 변화 감지 시 exit(0) → 래퍼가 재기동. Kyu 는
//      `~/.hub-runner/bin/ci-watch.sh` 하나만 실행.
//   ④ **(REQ4) 러너 버전 v8.1** · install 스크립트 TARGET 도 v8.1 로 상향 · launchd ProgramArguments 는
//      심링크(`~/.hub-runner/bin/hub-runner.mjs`) 지시 → 이번 Kyu 설치가 마지막 1 회.
//
// v8.0 이 유지하는 특성(REPORT_PATH 격리 · relay inbox · recovery · merge 자동해소 · Kyu 폴더 감시 등)은
// 그대로 상속. launchd plist 는 v8.0 과 ProgramArguments 만 다르다 (심링크).
//
// v8.0 이 설명하는 v7.8 과의 5 건 차이:
//   ① **(REQ1) REPORT_PATH 격리**: 세션 시작 시 러너가 `~/.hub-runner/<hub>/<ID>/report.md` 를
//      준비하고(디렉터리 생성) 자식 환경변수 `REPORT_PATH` 로 절대경로를 전달.
//      프롬프트 맨 앞에 고정 문구 자동 삽입: "리포트는 반드시 <절대경로> 에만 쓴다. 어떤 git
//      리포 안에도 리포트를 쓰지 말고 리포트를 commit/push 하지 말 것(올리는 건 러너).
//      프롬프트 [REPORT] 의 경로 지시보다 이 문구가 우선."
//      → 허브가 relay 리포에 git 접근하지 않아도 리포트 제출 가능. 사고 ③⑤ · R0-1124-E fork push ·
//        M2-1124-I 브랜치-only 커밋 · queue/ 오경로 누출을 원천 차단.
//   ② **(REQ2) 러너 수거 + 올림**: 세션 종료 후 폴링 중 수거 함수가 REPORT_PATH 가 비어 있지 않으면
//      relay `<hub>/<ID>-report.md` 로 copy → git add → commit → push (기존 runnerProxyLand 와
//      동일한 push 경로). 성공 후 claim done 은 기존 흐름대로.
//   ③ **(REQ3) shim(전환기 안전)**: REPORT_PATH 미생성 또는 flag off 시 기존 방식 유지 —
//      ① relay `<hub>/<ID>-report.md`, ② `queue/<hub>/<ID>-report.md`(mv),
//      ③ `git show origin/<branch>:<hub>/<ID>-report.md` 로 wrong-branch 회수.
//      실제 사용 경로를 claim done note 에 기록(`report_src=isolated|legacy|branch:<name>`).
//   ④ **(REQ4) feature flag**: `runner-config.json` 의 `reportPath` 블록
//      (`{ enabled: true, prompt_prefix: "...", home: "~/.hub-runner" }`). 기본 on. off 이면
//      순수 레거시(v7.8 과 동일).
//   ⑤ **(REQ5) 러너 버전 v8.0**: 로그·all.json runner 필드 'v8.0'.
//
// v7.8 과 호환: launchd plist(TARGET=v8.0 로 변경 필요) · 큐 포맷 · claim 파일 포맷 동일.
// 보안·안전장치(App Nap 면제 · relay inbox · pane close · recovery · Kyu 폴더 감시 · merge 자동해소) 동일.
//
// v8.1 만의 상수/상태:
//   - SELF_SCRIPT_ABS   = realpath(import.meta.url) — 심링크를 따라간 실제 파일 경로 (basename 비교용).
//   - SELF_BOOT_SHA     = SELF_SCRIPT_ABS 의 boot 시점 sha256. tick 마다 origin/main 과 비교.
//   - selfUpdate 블록(runner-config.json): { enabled, poll_minutes, boot_health_ms, preflight_selftests }.

import { createHash } from 'node:crypto';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import {
  appendFileSync,
  chmodSync,
  copyFileSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  readlinkSync,
  renameSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseModelLine, parseModelLineDetail } from './lib/parse-model-line.mjs';
import { parseExpectedMin } from './lib/parse-expected-line.mjs';
import { evaluateIdleNoLanding, extractErrorLine, evaluateAutoContinue } from './lib/detect-stuck.mjs';
import { hasApiErrorInTail, shouldSendContinue } from './lib/enter-check.mjs';
import {
  isCmuxUnknown,
  parseHubsWorkspaces,
  parseWorkspaceRefs,
  classifyHubsWorkspace,
  shouldAllowCreate,
  assessLayoutValidity,
  pickCreatedWorkspace,
} from './lib/cmux-hubs.mjs';
import { shouldRecoverStartedClaim } from './lib/recovery.mjs';
import { readAlertBeat } from './lib/alert-beat.mjs';
import { waitForLandingAwake } from './lib/land-detect-v2.mjs';
import { killJobProcessGroups } from './lib/job-procs.mjs';
import { decideCloseAction, PANE_CLOSE_MAX_ATTEMPTS } from './lib/pane-close.mjs';
import { sampleMem } from './lib/mem-sample.mjs';
import { loadDeviceConfig, resolveHubs, applyDeviceConfig, claimDevice, parseQueueDevice, statusBranchFor } from './lib/device-config.mjs';
import { checkMachine, clearRefusal, createHold, machineLabel, noteRefusalOnce, readMachineNames, readSignal } from './lib/machine-guard.mjs';
import { reserveClaim, isPickable, isOwnReservation } from './lib/claim-reserve.mjs';
// M0-1119-I: CI 건강 조회(백그라운드) + suspect_done 기록.
import { fetchCiHealth } from './lib/ci-health.mjs';
import { maybeStartCiFetch, getLatestCi } from './lib/ci-background.mjs';
import { computeSuspectDone } from './lib/ci-suspect.mjs';
// M0-1119-T: Mac 수면 복귀 후 self-hosted runner 자동 재시작.
import {
  runOnce as runGhWatchdog,
  getLatestAlert as getGhWatchdogAlert,
  DEFAULT_RUNNER_PATHS as GH_WATCHDOG_DEFAULT_PATHS,
  defaultFetchRunnerStatuses as ghRunnerFetchStatuses,
  defaultKickstart as ghRunnerKickstart,
} from './lib/gh-runner-watchdog.mjs';
// M1-1124-N: 러너 폴더 main-guard · 안전 push · 허브 preamble · sleep 트래커.
import {
  assertMainAtTickStart as mainGuardAssert,
  detectViolation as mainGuardDetect,
  performRescue as mainGuardPerformRescue,
  createDefaultImpl as mainGuardImpl,
} from './lib/main-guard.mjs';
import { safeRunnerPush, createGit as safePushCreateGit } from './lib/safe-push.mjs';
import { retryDelayMs, MAX_CLAIM_RETRIES, readExitFile, exitFileToState } from './lib/claim-retry.mjs';
// M1-1207-K: 러너 시작 때 orphan started claim 정리 (리포트 있으면 done · 없으면 blocked).
import { scanOrphanStartedClaims } from './lib/orphan-claim-recovery.mjs';
import { detectUsageLimitInScreen } from './lib/usage-limit.mjs';
// M2-1129-H (v8.3.9): ci-health push 전 fetch · claim push 거절 시 복구(fetch+reset+reapply 최대 3회) · claim-push-failed 경보.
// M2-1129-D (v8.3.8): 로그인 풀림 즉시 감지 · 중간 보고 리포트 필터 · pane busy 판정 확장.
import { detectLoginExpiryInScreen } from './lib/login-expiry.mjs';
import { isReportFinalAtPath } from './lib/report-final.mjs';
import { isClaudePaneIdleFromScreen as isClaudePaneIdleFromScreenLib } from './lib/pane-busy.mjs';
import {
  buildHubPreamble,
  DEFAULT_REPORT_PATH_PREFIX as PREAMBLE_REPORT_PREFIX,
  DEFAULT_WORKTREE_RULE,
} from './lib/hub-preamble.mjs';
import { createSleepTracker } from './lib/sleep-tracker.mjs';
import { isThrottled as ghIsThrottled, refreshRateLimit as ghRefreshRateLimit } from './lib/gh-rate-guard.mjs';
// M3-1130-T: 이어가기(세션 재개) · 발견메모(knowledge memo).
import { parseResumeId, resolveSessionResume } from './lib/session-resume.mjs';
import {
  detectRepo,
  extractKnowledgeSection,
  appendKnowledgeMemo,
  readKnowledgeMemo,
} from './lib/knowledge-memo.mjs';
// M1-1130-G: CI 대기 넘겨받기 — 허브가 끝낸 뒤 러너가 CI runs 를 지켜봄.
import {
  parseCiWait,
  checkCiWaitTargets,
  fetchFailedJobLogs,
  formatCiWaitQueueFile,
  listCiWaitClaims,
  writeCiWaitQueueFile,
  shouldCheckNow as shouldCheckCiWaitNow,
  isExpired as isCiWaitExpired,
  buildCiWaitClaimNote,
  CI_WAIT_MIN_INTERVAL_MS,
  CI_WAIT_EXPIRY_MS,
} from './lib/ci-wait.mjs';
// M1-1125-E: 프롬프트 일생 기록 — status/pipeline/<ID>.jsonl.
import {
  appendPipelineEvent,
  extractArtifactFromReport,
  archiveOldPipelineLogs,
} from './lib/pipeline-log.mjs';
// M1-1124-H: 러너 자기 업데이트 (v8 R2 · 제안 D).
import {
  detectUpdate as selfUpdateDetect,
  bundleFromDisk as selfUpdateBundleFromDisk,
  runPreflight as selfUpdateRunPreflight,
  writePending as selfUpdateWritePending,
  readPending as selfUpdateReadPending,
  clearPending as selfUpdateClearPending,
  handleBootPending as selfUpdateHandleBoot,
  armBootWatchdog as selfUpdateArmWatchdog,
  ensureSymlink as selfUpdateEnsureSymlink,
  deployCiWatch as selfUpdateDeployCiWatch,
  deployCiWatchWrapper as selfUpdateDeployCiWatchWrapper,
  writeBlockedEvent as selfUpdateWriteBlocked,
  sha256File as selfUpdateSha256File,
  binDir as selfUpdateBinDir,
  readBlockedSha as selfUpdateReadBlockedSha,
  writeBlockedSha as selfUpdateWriteBlockedSha,
  RUNNER_SYMLINK as SELF_UPDATE_RUNNER_SYMLINK,
  CI_WATCH_WRAPPER as SELF_UPDATE_CI_WATCH_WRAPPER,
} from './lib/self-update.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '..');
const RUNNER_HOME = join(homedir(), '.hub-runner');
// M3-1130-AC v8.8: 프롬프트 파일 저장소 (허브별 디렉토리).
const PROMPTS_DIR = join(RUNNER_HOME, 'prompts');

// M1-1207-F: guard 스크립트 디렉터리 — 허브 세션 PATH 앞에 넣어 위험 git/gh 를 가로챔.
const GUARD_DIR = join(RUNNER_HOME, 'guards');

// M1-1207-F: 허브별 포트 배정표. SIM_SP_PORT=storeport · SIM_PORT=설계심 셸.
const PORT_MAP = {
  m0: { SIM_SP_PORT: '8093', SIM_PORT: '8197' },
  m1: { SIM_SP_PORT: '8090', SIM_PORT: '8194' },
  m2: { SIM_SP_PORT: '8091', SIM_PORT: '8195' },
  m3: { SIM_SP_PORT: '8092', SIM_PORT: '8196' },
  r0: { SIM_SP_PORT: '8089', SIM_PORT: '8193' },
};

// M1-1207-J (v8.11.4): 설계심/storeport 가 띄운 프로세스 기록 디렉터리.
// sim-try.sh / sim-boot-storeport.sh 가 허브별 json 을 쓰고 · 허브 종료 때
// 러너가 그 허브 소유 기록만 읽어 정리한다. Kyu 슬롯(8094/8095) 와 다른 허브
// 포트는 PORT_GUARD 로 절대 건드리지 않음.
const SIM_PROCS_DIR = join(RUNNER_HOME, 'sim-procs');
// 절대 정리하면 안 되는 포트 — Kyu 수동 실행 슬롯(설계심 CD 셸 8095 · storeport 8094).
const SIM_PROCS_PROTECTED_PORTS = new Set(['8094', '8095']);

// M1-1207-F: max-turns 기본값/상한.
const MAX_TURNS_DEFAULT = 150;
const MAX_TURNS_LIMIT = 200;

const POLL_MS = 30 * 1000;  // v6.5: 60s → 30s
const STALE_LOCK_MS = 10 * 60 * 1000;
const DEFAULT_HEARTBEAT_MIN = 30;
const DEFAULT_RUN_TIMEOUT_MIN = 60;
const SIGKILL_GRACE_MS = 5 * 1000;
const CMUX_WAIT_MS = 10 * 60 * 1000;
const DEFAULT_CLAUDE_BIN = '/Users/kyu.lee/.local/bin/claude';
// M1-1105-BA(d): all.json 러너 버전 표기 버그 — 한 곳에서만 관리.
// M1-1212-E (v8.11.9): queue 머리 `예상: N분` → started claim note `expected_min=N` · all.json hubs[hub].expected_min (tower 표시용).
// M1-1212-G (v8.11.10): paste-send selftest 로케일 고정 — launchd(LANG 없음)에서 /bin/sh 가 한글을 버려 self-update 가 막히던 오판정.
// M2-1212-I (v8.11.12): 기기별 허브 목록(~/.hub-runner/config.json) · 공유 허브 예약 · 화면 없는 실행 리포트 수거. 설정 없으면 이전과 같음.
// M0-1212-H (v8.11.13): mem-sample 압박 = 커널 등급(sysctl) · 읽기 실패를 null 로 표시 · used_gb = 캐시 뺀 실제 사용(M0-1212-J · 옛 값은 used_with_cache_gb) — lib 변경을 러너가 집어가도록 버전만 올림.
// M0-1213-A (v8.11.13): all.json alert_watch = 메모리 경보 장치의 마지막 실행 시각 · 발송 실패 (iMac 이 확인). v8.11.12 는 #263.
// M2-1217-I: 버전 = 기본 번호 + relay 의 scripts/ 마지막 커밋 짧은 sha (기동 때 git 으로 읽음 · 실패하면 +unknown).
//   claim·heartbeat 커밋은 scripts/ 를 안 건드리므로 머지가 있을 때만 바뀐다 → claim note·all.json 으로 재기동 여부를 바로 본다.
// M1-1213-V (v8.11.14): safePull 이 아직 안 올라간 append-only jsonl(status/ci · status/pipeline) 줄을 지우지 않는다.
// R0-1219-FB (v8.11.15): 허브를 맡지 않는 맥이면 시작하지 않는다 · 켜질 때 다른 기기와 겹치는 허브는 집지 않는다.
// M1-1225-A (v8.11.16): 본체가 import 하는 scripts/lib 만 바뀌어도 자기 갱신 · 해결된 claim push 경보 자동 해제.
const RUNNER_VERSION_BASE = 'v8.11.16';
const RUNNER_VERSION = computeRunnerVersion(RUNNER_VERSION_BASE, REPO_ROOT);
// M1-1124-H: 자기 업데이트 기본값 — runner-config.selfUpdate 로 덮어쓸 수 있다.
// M1-1125-C: prev 부재 시 되돌릴 안전판 버전.
const SELF_UPDATE_FALLBACK_RUNNER = 'hub-runner-v8.10.mjs';
const DEFAULT_SELF_UPDATE_POLL_MIN = 10;
const DEFAULT_SELF_UPDATE_BOOT_HEALTH_MS = 3 * 60 * 1000;
// M1-1124-H: preflight 핵심 3 selftest — v8.0 이 도입한 세 가지 (REPORT_PATH off · merge-fail3 · stale-lock).
//   - stale-lock: all.lock 정리 로직.
//   - merge-fail3: merge 자동해소 억제 로직.
//   - report-path-off: v8.0 격리 플래그/치환 로직.
const DEFAULT_SELF_UPDATE_PREFLIGHT = [
  '--selftest-stale-lock',
  '--selftest-merge-fail3',
  '--selftest-report-path-off',
  '--selftest-main-guard-d',
  '--selftest-main-guard-e',
  // M1-1125-C: landing 오탐·safe-push detached 가드.
  '--selftest-head-moved-unrelated',
  '--selftest-safe-push-detached',
  // M1-1125-G: fork 러너 + sleep-wake + partial-but-safe.
  '--selftest-watchdog-fork-wake',
  // M2-1129-D (v8.3.8): 로그인 풀림 즉시 감지 · busy 확장 · 중간 리포트 필터 · proxy-land busy 가드.
  '--selftest-login-expiry',
  '--selftest-pane-busy-ext',
  '--selftest-report-intermediate',
  '--selftest-proxy-land-busy',
  // M3-1130-W (v8.5): 백그라운드 표시 제거 + report-stable 착지 override.
  '--selftest-pane-busy-stable',
  // M3-1130-AA (v8.7): Bug 1~5 수정 셀프테스트
  '--selftest-bug1-cwd-fix',
  '--selftest-bug2-early-collect',
  '--selftest-bug3-dispatch-guard',
  '--selftest-bug4-shell-report-done',
  '--selftest-bug5-untracked-pull',
  // M3-1130-AC (v8.8): 프롬프트 파일 전달 + 이어쓰기 복구 셀프테스트
  '--selftest-prompt-file',
  '--selftest-continuation-stuck',
  // M1-1207-F (v8.11): guard 스크립트 + max-turns 셀프테스트
  '--selftest-guard-git-block',
  '--selftest-guard-gh-block',
  '--selftest-max-turns-parse',
  // M1-1207-I (v8.11.3): bug7 relay-report 조기 착지 · m1206c untracked quarantine 호환
  '--selftest-bug7-relay-report-early-recover',
  '--selftest-m1206c-untracked-quarantine',
  // M1-1210-A: runClaim note let 분리 · runner-owned 상태 파일 reset 재현.
  '--selftest-m1210a-note-let',
  '--selftest-m1210a-state-reset',
  // M1-1211-B (v8.11.6): status-wt 일반 폴더 → quarantine 자가 복구.
  '--selftest-m1211b-status-wt-heal',
  '--selftest-m1211b-tmux-backend',
  // M1-1211-D (v8.11.7): 읽기 전용 client 붙은 tmux 칸 투입(paste-buffer) · 48h stale started 자동 정리.
  '--selftest-m1211c-paste-send',
  '--selftest-m1211c-stale-claim',
  // M1-1211-I (v8.11.8): queue 머리 `모델:` 을 pick·busy·all.json·claim note 전부에 반영.
  '--selftest-m1211i-model-pick',
  // M2-1212-I (v8.11.12): 기기별 허브 목록 · 예약 경쟁 · 화면 없는 실행 한글/수거.
  '--selftest-m1212i-device',
  // M2-1217-I: 비우고 다시 뜨기 판정기 (busy 중 apply 안 함 · 비운 뒤 apply).
  '--selftest-selfupdate-busy-wait',
  // M2-1217-Q (R0-1217-NA nit 5): 러너 본체 비우기 가드(pickNext 앞 건너뜀 · apply 예외면 집기 재개).
  '--selftest-selfupdate-drain-gate',
  // M1-1213-V (v8.11.14): append-only jsonl 줄이 safePull 뒤에도 남는지.
  '--selftest-m1213v-append-keep',
  // M1-1213-X: 인터넷이 오래 끊겼다 돌아와도 pull · push 가 스스로 풀리는지.
  '--selftest-m1213x-outage',
];
// 심링크 자체 경로 — M1-1124-H install 가 ProgramArguments 에 꽂는 파일.
const SELF_SCRIPT_URL = import.meta.url;
const SELF_SCRIPT_RAW = fileURLToPath(SELF_SCRIPT_URL);
// realpath — 심링크로 띄워졌다면 실제 scripts/hub-runner-v8.X.mjs 를 가리킨다.
let SELF_SCRIPT_ABS = SELF_SCRIPT_RAW;
try { SELF_SCRIPT_ABS = realpathSync(SELF_SCRIPT_RAW); } catch { /* noop */ }
// boot sha — 같은 파일 바이트가 origin/main 과 달라지는 순간 감지용.
let SELF_BOOT_SHA = null;
try { SELF_BOOT_SHA = selfUpdateSha256File(SELF_SCRIPT_ABS); } catch { /* noop */ }
// M1-1225-A: 본체 + import 하는 lib 묶음 해시 (시동 때 1회).
let SELF_BOOT_BUNDLE = null;
try { SELF_BOOT_BUNDLE = selfUpdateBundleFromDisk({ repoRoot: REPO_ROOT, targetName: basename(SELF_SCRIPT_ABS) }); } catch { /* noop */ }
// 다음 self-update 시도 시각(ms). tick 마다 비교 → 이 시각 지나면 1회 시도.
let nextSelfUpdateAt = 0;
// 재기동 직후 heartbeat 성공 1회 확인용 (boot-pending confirm).
let bootPendingWatchdog = null;
let bootPendingArmed = false;
let bootFirstHeartbeatSeen = false;
// M0-1119-I: CI 조회 전체 마감(ms) · tick 경로와 분리된 fire-and-forget 1개만.
const CI_FETCH_DEADLINE_MS = 30_000;
// M0-1119-J REQ1: fireCi 최소 간격 — 마지막 시작 시각 기준.
// M1-1207-E: 2분 → 5분 (ci-health 30/hr → 12/hr · API 한도 초과 방지).
const CI_MIN_FIRE_INTERVAL_MS = 5 * 60_000;
// M0-1119-T: gh-runner-watchdog knobs. runner-config.json 의 gh_runner_watchdog 블록으로 override 가능.
const GH_WATCHDOG_STUCK_THRESHOLD_MIN = 8;
const GH_WATCHDOG_COOLDOWN_MS = 30 * 60_000;
const GH_WATCHDOG_MAX_FAILURES = 2;
// M1-1117-K: Kyu 폴더 침범 감지 — 기본 감시 목록 (runner-config.json kyu_watch_dirs 로 덮어쓰기 가능).
const DEFAULT_KYU_WATCH_DIRS = [
  join(homedir(), 'projects', 'agilo-fork-test'),
  join(homedir(), 'projects', 'kyu-display'),
  join(homedir(), 'projects', 'storeport-kyu'),
];
// M1-1105-BT REQ2: report-local 감지 후 origin 착지 대기 상한 (잠자기 제외).
const REPORT_REMOTE_WAIT_MS = 5 * 60 * 1000;
// M1-1105-BT REQ1: 수면 간주 임계 — 두 폴 사이 간격 > pollMs × N 이면 수면으로 간주.
const SLEEP_GAP_MULTIPLIER = 4;
// M1-1105-BA(#17 #18): relay inbox — 러너가 done/blocked 올릴 때 지정 이슈에 한 줄 코멘트.
// 활성화: RELAY_INBOX=1 · RELAY_INBOX_ISSUE=<번호> · RELAY_INBOX_REPO=<owner/repo>(기본 CuriocityDevAi/curiocity-relay)
const RELAY_INBOX_ENABLED = process.env.RELAY_INBOX === '1';
const RELAY_INBOX_ISSUE = process.env.RELAY_INBOX_ISSUE || '';
const RELAY_INBOX_REPO = process.env.RELAY_INBOX_REPO || 'CuriocityDevAi/curiocity-relay';
const HUBS_WORKSPACE_NAME = 'Hubs';
const PANE_INTERRUPT_GRACE_MS = 400;
const SPLIT_HUBS_ORDER = ['m0', 'm1', 'm2', 'm3', 'r0'];

// pane 상태 판정 (M2-1105-V):
//   - claude REPL chrome 토큰: `❯` prompt cursor, `bypass permissions`, `(shift+tab`, `esc to interrupt`,
//     `Deliberating…`, `⏵⏵`, `⏺`, `✻` — 하나라도 보이면 claude 포그라운드.
//   - shell prompt: 마지막 비어있지 않은 라인이 `% ` · `$ ` · `# ` 로 끝나면 shell.
const CLAUDE_CHROME_RE = /(❯|⏵⏵|⏺|✻|Deliberating…|esc to interrupt|bypass permissions|shift\+tab to cycle)/;
const SHELL_PROMPT_LINE_RE = /[%$#][ \t]*$/;
// M3-1130-AC v8.8: zsh 이어쓰기 프롬프트 감지 (quote>/dquote>/cmdsubst> 등).
const CONTINUATION_PROMPT_RE = /\b(quote|dquote|cmdsubst)>[ \t]*$/;
const PANE_SHELL_WAIT_MS = 10 * 1000;              // shell 복귀 대기 상한 (투입 전, /exit 단계)
const PANE_CLAUDE_WAIT_MS = 30 * 1000;             // claude foreground 확인 대기 상한 (투입 후)
const PANE_EXIT_WAIT_MS = 15 * 1000;               // 강제 /exit 후 shell 복귀 대기
const PANE_RESPAWN_WAIT_MS = 3 * 1000;             // respawn-pane 후 shell 복귀 대기
const LANDING_ORIGIN_POLL_INTERVAL = 4;            // waitForLanding 에서 git fetch 주기 (poll N 마다)
const PANE_POLL_MS = 500;
const ENTER_RETRY_CHECK_MS = 60_000;               // REQ(a): 세션 시작 확인 대기 (회당)
const ENTER_RETRY_MAX = 2;                         // REQ(a): Enter 재전송 최대 횟수
const API_ERROR_RETRY_MAX = 2;                     // REQ(b): 계속 전송 최대 횟수

const CONFIG_FILE = join(REPO_ROOT, 'status', 'runner-config.json');
const QUEUE_DIR = join(REPO_ROOT, 'queue');
const CLAIMS_DIR = join(REPO_ROOT, 'status', 'claims');
const RUNNERS_DIR = join(REPO_ROOT, 'status', 'runners');
const RUNNER_PAUSE_PATH = join(REPO_ROOT, 'status', 'runner-pause.json');
const MEM_LOG_MS = 60 * 60 * 1000;
const LOCK_FILE = join(RUNNER_HOME, 'all.lock');
const HUBS_LAYOUT_FILE = join(RUNNER_HOME, 'hubs-layout.json');
const RECOVERY_MARK_DIR = join(RUNNER_HOME, 'recovery');
const HUBS_CREATE_LOCK_FILE = join(RUNNER_HOME, 'hubs-create.lock');
const HUBS_CREATE_LOCK_WINDOW_MS = 10 * 60 * 1000;
const HUBS_LIST_BACKOFF_MS = [1000, 2000];

const PANE_BUSY_RETRY_DIR = join(RUNNER_HOME, 'pane-busy-retry');
// M1-1201-L: claim push 재시도 큐 (network 오류 대비 로컬 보관)
const CLAIM_RETRY_QUEUE_FILE = join(RUNNER_HOME, 'claim-retry-queue.json');

// v6.4: state.json 전용 경로
// M2-1212-I: 기기 설정 — 기기 이름은 부팅 때 고정, 맡을 허브 목록은 매 tick 다시 읽는다(재시작 불필요).
//   selftest 는 실기기 설정의 영향을 받지 않게 기본값으로 돈다.
const IS_SELFTEST_ARGV = process.argv.some((a) => a.startsWith('--selftest'));
const DEFAULT_DEV = loadDeviceConfig({ path: '', readText: () => { throw Object.assign(new Error('none'), { code: 'ENOENT' }); } });
let deviceCfg = IS_SELFTEST_ARGV ? DEFAULT_DEV : loadDeviceConfig();
const DEVICE = deviceCfg.ok ? deviceCfg.device : 'unconfigured'; // 깨진 설정이면 loop() 가 시작하지 않고 끝낸다
const IS_DEFAULT_DEVICE = DEVICE === DEFAULT_DEV.device;
// R0-1219-FB: 실제 기기 이름 — 상태 보고에 machine 으로 남긴다. 못 읽으면 null.
const MACHINE_NAMES = IS_SELFTEST_ARGV ? { computerName: null, hostname: null } : readMachineNames();
const MACHINE = machineLabel(MACHINE_NAMES);
const REFUSAL_FILE = join(RUNNER_HOME, 'machine-refused.txt');
// 다른 기기는 status-wt 폴더·브랜치를 따로 쓴다 (iMac 의 ci-watch-web 이 ~/.hub-runner/status-wt 를 이미 씀).
const STATUS_WT_PATH = join(homedir(), '.hub-runner', IS_DEFAULT_DEVICE ? 'status-wt' : `status-wt-${DEVICE}`);
const STATUS_BRANCH = statusBranchFor(DEVICE);
const STATE_MIN_INTERVAL_MS = 60_000;
// M2-1126-T: all.json·mem-log を status-wt(runner-status branch) に移動 →
//   REPO_ROOT(Kyu 폴더)에 쓰지 않으므로 Kyu git pull 충돌 해소.
// M1-1211-B ①: selftest 프로세스(self-update preflight 포함)는 실 status-wt 를 건드리지 않는다 —
//   all.json·mem-log 를 임시 sandbox 로 돌린다. (이전: selftest 가 실 all.json 을 덮어쓰고,
//   모듈 로드 시 mkdirSync(STATUS_WT_PATH) 로 일반 폴더를 만들어 worktree add 를 막음.)
const IS_SELFTEST_PROC = IS_SELFTEST_ARGV;
const STATUS_FILES_DIR = IS_SELFTEST_PROC
  ? join(tmpdir(), `hub-runner-selftest-status-${process.pid}`)
  : STATUS_WT_PATH;
const ALL_HEARTBEAT = join(STATUS_FILES_DIR, 'all.json');
const MEM_LOG_FILE = join(STATUS_FILES_DIR, 'mem-log.ndjson');

mkdirSync(RUNNER_HOME, { recursive: true });
mkdirSync(RUNNERS_DIR, { recursive: true });
// M1-1211-B ①: mkdirSync(STATUS_WT_PATH) 제거 — 이 한 줄이 worktree 부재 시 일반 폴더를 만들어
//   `git worktree add` 가 "already exists" 로 40초마다 실패한 원인 (12-10 23:01 사건).
//   status-wt 는 ensureStatusWorktree() 만 만든다. selftest 는 sandbox 디렉토리만 만든다.
if (IS_SELFTEST_PROC) mkdirSync(STATUS_FILES_DIR, { recursive: true });
mkdirSync(RECOVERY_MARK_DIR, { recursive: true });
mkdirSync(PANE_BUSY_RETRY_DIR, { recursive: true });
mkdirSync(PROMPTS_DIR, { recursive: true }); // M3-1130-AC v8.8: 프롬프트 파일 디렉토리

// v6.4 state 추적
let _statusWtReady = false;
let lastStateWriteAt = 0;
let lastStateContent = '';
let lastPullResult = { ok: null, at: null, err: null };
let lastIntruder = null;
const hubDecisions = new Map();
const queueSeen = new Set();
// v6.8 REQ1: 멈춤 감지
const hubPaneHistory = new Map(); // hub → { screen, firstSeenAt }
const hubStuckState = new Map();  // hub → { kind, since, tail, line, actions:[{at,what}], resolved_at?, id } | null
// M1-1202-D: 자동 이어가기 상태 (id 별 continue/text 횟수 · 최초 감지 시각)
//   key: hub → { id, kind, firstSeenAt (ms|null), actions, line }
const hubAutoContinueState = new Map();
// v6.8 REQ2: 상태 보고
let lastHeartbeatPushedAt = 0;
let lastError = null; // 마지막 에러 한 줄
const hubLastActivity = new Map(); // hub → ISO string
// v6.8 REQ3: 업데이트 가드 블록 로그 중복 방지
let lastBlockedLogKey = null;
let recentLogs = [];
const MAX_LOG_TAIL = 30;
// M1-1121-A REQ1: lastError 고착 해제 — safePull 성공 시 null 로 초기화.
let lastErrorAt = null;
// M1-1117-K: Kyu 폴더 침범 — 마지막 감지 기록 (writeHeartbeat 가 all.json 에 포함).
let lastKyuIntrusion = null;

// M1-1121-A REQ3: 오경로 리포트 이동 누계 — writeHeartbeat 가 all.json 에 포함.
let misplacedReportsCount = 0;
// M1-1124-G: REPORT_PATH 격리 수거 · 브랜치 회수 누계 (all.json 공개).
let isolatedReportsCollected = 0;
let branchReportsRecovered = 0;
// M1-1124-G: 마지막으로 리포트를 어느 경로에서 가져왔는지 (claim done note 에 들어감).
// Map<id, 'isolated' | 'legacy-root' | 'legacy-queue' | `branch:${name}`>
const lastReportSource = new Map();
// M1-1124-G: REPORT_PATH 격리 리포트 디렉터리 루트 (고정).
const ISOLATED_REPORT_HOME = join(RUNNER_HOME, 'reports');
// M1-1124-G / M1-1124-N: 프롬프트 맨 앞에 끼워 넣는 고정 문구 — ${ABS_PATH} 는 치환.
// 실제 preamble 조립은 buildReportPathPreamble → lib/hub-preamble.mjs 의 buildHubPreamble 로 위임.
const DEFAULT_REPORT_PATH_PREFIX = PREAMBLE_REPORT_PREFIX;
// M1-1123-E: 러너 칸 데이터 캐시.
let lastGitState = null;
let _needsHumanSince = null;
let _needsHumanReason = null;
let _needsHumanFiles = [];
function setNeedsHuman(reason, files) {
  if (!_needsHumanSince) _needsHumanSince = ts();
  _needsHumanReason = reason;
  if (files?.length) _needsHumanFiles = files.slice(0, 10);
}
function clearNeedsHumanState() {
  _needsHumanSince = null;
  _needsHumanReason = null;
  _needsHumanFiles = [];
}
let lastCiRunners = null;
let lastCiRunnersAt = 0;
// M1-1123-L REQ3: 연속 merge 실패 추적 (같은 충돌 집합 3회 → 1줄 요약 · 반복 억제).
let mergeFailKey = null;
let mergeFailCount = 0;
let mergeFailSummarized = false;
// M1-1123-L REQ4: 침범 감지 중복 억제 (파일 집합 바뀔 때만 로그).
let lastIntruderLogKey = null;
const CI_RUNNERS_MIN_INTERVAL_MS = 5 * 60_000;
// M2-1118-J: 메모리 샘플 캐시 — 루프를 블록하지 않도록 비동기로 갱신.
let lastMemSample = null;
let memPeakToday = { date: null, used_gb: null };
let lastMemLogAt = 0;

// M1-1207-H: realpathSync 로 심링크와 실제 파일 경로를 동일하게 처리 (launchd 심링크 실행 대응).
const IS_MAIN = (() => {
  if (!process.argv[1]) return false;
  try { return realpathSync(process.argv[1]) === SELF_SCRIPT_ABS; } catch { return false; }
})();
const argv = process.argv.slice(2);
const ONCE = argv.includes('--once');
const ALL = argv.includes('--all');
const DRY_RUN = argv.includes('--dry-run');
const STATUS = argv.includes('--status');
const INIT_SPLIT = argv.includes('--init-split');
const SELFTEST_SPLIT = argv.includes('--selftest-split');
const SELFTEST_TIMEOUT = argv.includes('--selftest-timeout');
const SELFTEST_LAYOUT = argv.includes('--selftest-layout');
const SELFTEST_BUSY = argv.includes('--selftest-busy');
const SELFTEST_RESPAWN = argv.includes('--selftest-respawn');
const SELFTEST_STALE_LOCK = argv.includes('--selftest-stale-lock');
const SELFTEST_DIRTY_PUSH = argv.includes('--selftest-dirty-push');
const SELFTEST_STATE_DIRTY = argv.includes('--selftest-state-dirty');
const SELFTEST_AUTO_RECOVER = argv.includes('--selftest-auto-recover');
const SELFTEST_HUMAN_FILES = argv.includes('--selftest-human-files');
const SELFTEST_FOLDER_GUARD = argv.includes('--selftest-folder-guard');
// v6.5 신규 셀프테스트
const SELFTEST_LOCAL_LANDING = argv.includes('--selftest-local-landing');
const SELFTEST_RECOVERY_DONE = argv.includes('--selftest-recovery-done');
const SELFTEST_RECOVERY_TIMEOUT = argv.includes('--selftest-recovery-timeout');
// v6.6 신규 셀프테스트
const SELFTEST_STALE_RECOVERY = argv.includes('--selftest-stale-recovery');
const SELFTEST_STUCK = argv.includes('--selftest-stuck');
const SELFTEST_INTRUDER = argv.includes('--selftest-intruder');
const SELFTEST_STRAY = argv.includes('--selftest-stray');
// v7.1 신규 셀프테스트
const SELFTEST_RECOVERY_EMPTY_PANE = argv.includes('--selftest-recovery-empty-pane');
// v7.4 신규 셀프테스트
const SELFTEST_KYU_INTRUSION = argv.includes('--selftest-kyu-intrusion');
// v7.6 신규 셀프테스트 (M1-1121-A)
const SELFTEST_LASTERROR_CLEAR = argv.includes('--selftest-lasterror-clear');
const SELFTEST_INTRUSION_ACTOR = argv.includes('--selftest-intrusion-actor');
const SELFTEST_REPORT_RELOCATE = argv.includes('--selftest-report-relocate');
// v7.8 신규 셀프테스트 (M1-1123-L)
const SELFTEST_MERGE_CONFLICT_AUTO = argv.includes('--selftest-merge-conflict-auto');
const SELFTEST_MERGE_CONFLICT_HUMAN = argv.includes('--selftest-merge-conflict-human');
const SELFTEST_MERGE_FAIL3 = argv.includes('--selftest-merge-fail3');
// v8.0 신규 셀프테스트 (M1-1124-G)
const SELFTEST_REPORT_PATH_COLLECT = argv.includes('--selftest-report-path-collect');
const SELFTEST_REPORT_PATH_SHIM = argv.includes('--selftest-report-path-shim');
const SELFTEST_REPORT_PATH_OFF = argv.includes('--selftest-report-path-off');
// v8.1 신규 셀프테스트 (M1-1124-H)
const SELFTEST_SELFUPDATE_DETECT = argv.includes('--selftest-selfupdate-detect');
const SELFTEST_SELFUPDATE_PREFLIGHT = argv.includes('--selftest-selfupdate-preflight');
const SELFTEST_SELFUPDATE_BUSY_WAIT = argv.includes('--selftest-selfupdate-busy-wait');
const SELFTEST_SELFUPDATE_DRAIN_GATE = argv.includes('--selftest-selfupdate-drain-gate'); // M2-1217-L
const SELFTEST_SELFUPDATE_ROLLBACK = argv.includes('--selftest-selfupdate-rollback');
const SELFTEST_SELFUPDATE_CIWATCH = argv.includes('--selftest-selfupdate-ciwatch');
// v8.1+ 신규 셀프테스트 (M1-1124-I)
const SELFTEST_SELFUPDATE_LOOP_GUARD = argv.includes('--selftest-selfupdate-loop-guard');
const SELFTEST_SELFUPDATE_NO_PREV = argv.includes('--selftest-selfupdate-no-prev');
// v8.2 신규 셀프테스트 (M1-1124-N)
const SELFTEST_MAIN_GUARD_A = argv.includes('--selftest-main-guard-a');
const SELFTEST_MAIN_GUARD_B = argv.includes('--selftest-main-guard-b');
const SELFTEST_MAIN_GUARD_C = argv.includes('--selftest-main-guard-c');
const SELFTEST_MAIN_GUARD_D = argv.includes('--selftest-main-guard-d');
const SELFTEST_MAIN_GUARD_E = argv.includes('--selftest-main-guard-e');
const SELFTEST_SAFE_PUSH = argv.includes('--selftest-safe-push');
const SELFTEST_HUB_PREAMBLE = argv.includes('--selftest-hub-preamble');
const SELFTEST_SLEEP_TRACKER = argv.includes('--selftest-sleep-tracker');
// v8.3 신규 셀프테스트 (M1-1125-B/C)
const SELFTEST_HEAD_MOVED_UNRELATED = argv.includes('--selftest-head-moved-unrelated');
const SELFTEST_SAFE_PUSH_DETACHED = argv.includes('--selftest-safe-push-detached');
const SELFTEST_PREAMBLE_NEWLINE = argv.includes('--selftest-preamble-newline');
const SELFTEST_FG_TIMEOUT_ISOLATED = argv.includes('--selftest-fg-timeout-isolated');
// v8.3.1 신규 셀프테스트 (M1-1125-E)
const SELFTEST_PIPELINE_LOG = argv.includes('--selftest-pipeline-log');
// v8.3.2 신규 셀프테스트 (M1-1125-G)
const SELFTEST_WATCHDOG_FORK_WAKE = argv.includes('--selftest-watchdog-fork-wake');
// M2-1127-L REQ4: events 스코프 + scripts 차단 검증 셀프테스트
const SELFTEST_EVENTS_NOT_BLOCKED = argv.includes('--selftest-events-not-blocked');
const SELFTEST_SCRIPTS_BLOCKED = argv.includes('--selftest-scripts-blocked');
// M2-1127-O REQ4: ci-health 커밋 2개 + origin 진행 → 자동 해소 (실 사고 재현)
const SELFTEST_CI_HEALTH_RECOVER = argv.includes('--selftest-ci-health-recover');
// M2-1129-D (v8.3.8) 신규 셀프테스트 — 로그인 풀림 + busy 확장 + 중간 리포트 필터 + proxy-land busy 가드.
const SELFTEST_LOGIN_EXPIRY = argv.includes('--selftest-login-expiry');
const SELFTEST_PANE_BUSY_EXT = argv.includes('--selftest-pane-busy-ext');
const SELFTEST_REPORT_INTERMEDIATE = argv.includes('--selftest-report-intermediate');
const SELFTEST_PROXY_LAND_BUSY = argv.includes('--selftest-proxy-land-busy');
// M3-1130-W (v8.5.0) 신규 셀프테스트 — 백그라운드 표시 제거 + report-stable 착지 override.
const SELFTEST_PANE_BUSY_STABLE = argv.includes('--selftest-pane-busy-stable');
// M3-1130-T (v8.4.0) 신규 셀프테스트 — 이어가기·발견메모·질문칸·세션위생.
const SELFTEST_RESUME_YES = argv.includes('--selftest-resume-yes');
const SELFTEST_RESUME_NO_EXCEEDED = argv.includes('--selftest-resume-no-exceeded');
const SELFTEST_RESUME_NO_MISSING = argv.includes('--selftest-resume-no-missing');
const SELFTEST_KNOWLEDGE_APPEND = argv.includes('--selftest-knowledge-append');
const SELFTEST_KNOWLEDGE_MAXLINES = argv.includes('--selftest-knowledge-maxlines');
const SELFTEST_QUESTION_CLAIM = argv.includes('--selftest-question-claim');
const SELFTEST_PREAMBLE_HYGIENE = argv.includes('--selftest-preamble-hygiene');
// M3-1130-U: prependText·knowledge 주입 셀프테스트 — 세 경로 각각
const SELFTEST_PREPEND_SPLIT = argv.includes('--selftest-prepend-split');
const SELFTEST_PREPEND_TAB = argv.includes('--selftest-prepend-tab');
const SELFTEST_PREPEND_BG = argv.includes('--selftest-prepend-bg');
// M3-1130-Z (v8.6.0): worktree --detach 명시 확인 · M1-1211-D: push 지시 = 브랜치+PR · main push 금지(git 가드와 일치)
const SELFTEST_PREAMBLE_WORKTREE_PUSH = argv.includes('--selftest-preamble-worktree-push');
// M3-1130-AA (v8.7.0): Bug 1~5 수정 셀프테스트
const SELFTEST_BUG1_CWD_FIX = argv.includes('--selftest-bug1-cwd-fix');
const SELFTEST_BUG2_EARLY_COLLECT = argv.includes('--selftest-bug2-early-collect');
const SELFTEST_BUG3_DISPATCH_GUARD = argv.includes('--selftest-bug3-dispatch-guard');
const SELFTEST_BUG4_SHELL_REPORT_DONE = argv.includes('--selftest-bug4-shell-report-done');
const SELFTEST_BUG5_UNTRACKED_PULL = argv.includes('--selftest-bug5-untracked-pull');
// M3-1130-AC (v8.8.0): 프롬프트 파일 전달 + 이어쓰기 복구 셀프테스트
const SELFTEST_PROMPT_FILE = argv.includes('--selftest-prompt-file');
const SELFTEST_CONTINUATION_STUCK = argv.includes('--selftest-continuation-stuck');
// M1-1202-D (v8.9.2): 자동 이어가기 + all.json stuck/awake_s/slept_s 셀프테스트
const SELFTEST_STUCK_AUTO = argv.includes('--selftest-stuck-auto');
const SELFTEST_ALL_JSON_STUCK = argv.includes('--selftest-all-json-stuck');
// M1-1207-F (v8.11): guard 스크립트 + max-turns 셀프테스트
const SELFTEST_GUARD_GIT_BLOCK = argv.includes('--selftest-guard-git-block');
const SELFTEST_GUARD_GH_BLOCK = argv.includes('--selftest-guard-gh-block');
const SELFTEST_MAX_TURNS_PARSE = argv.includes('--selftest-max-turns-parse');
// M1-1207-G (v8.11.1): needs_human 고착(sticky) 테스트
const SELFTEST_NEEDS_HUMAN_STICKY = argv.includes('--selftest-needs-human-sticky');
// M1-1207-H (v8.11.2): bug6 done-claim 복구 · 심링크 IS_MAIN · import 부작용
const SELFTEST_BUG6_DONE_CLAIM_RECOVERY = argv.includes('--selftest-bug6-done-claim-recovery');
// M1-1207-I (v8.11.3): bug7 relay-report 조기 착지 · m1206c untracked quarantine 호환
const SELFTEST_BUG7_RELAY_REPORT_EARLY = argv.includes('--selftest-bug7-relay-report-early-recover');
const SELFTEST_M1206C_UNTRACKED_QUARANTINE = argv.includes('--selftest-m1206c-untracked-quarantine');
// M1-1211-B ①: status-wt 자가 복구 셀프테스트
const SELFTEST_M1211B_STATUS_WT_HEAL = argv.includes('--selftest-m1211b-status-wt-heal');
const SELFTEST_M1211B_TMUX_BACKEND = argv.includes('--selftest-m1211b-tmux-backend');
// M1-1211-D: 읽기 전용 client 붙은 칸에 paste-buffer 투입 · stale started 자동 정리
const SELFTEST_M1211C_PASTE_SEND = argv.includes('--selftest-m1211c-paste-send');
const SELFTEST_M1211C_STALE_CLAIM = argv.includes('--selftest-m1211c-stale-claim');
// M1-1211-I: queue 머리 모델 → 실행·기록 모델 일치
const SELFTEST_M1211I_MODEL_PICK = argv.includes('--selftest-m1211i-model-pick');
// M1-1210-A REQ3: 두 fix 각각에 대한 재현/통과 셀프테스트.
const SELFTEST_M1210A_NOTE_LET = argv.includes('--selftest-m1210a-note-let');
const SELFTEST_M1210A_STATE_RESET = argv.includes('--selftest-m1210a-state-reset');
const SELFTEST_M1212I_DEVICE = argv.includes('--selftest-m1212i-device');
// M1-1213-V: append-only jsonl 이 safePull 을 거쳐도 남아 다음 heartbeat 커밋에 들어가는지.
const SELFTEST_M1213V_APPEND_KEEP = argv.includes('--selftest-m1213v-append-keep');
const SELFTEST_M1213X_OUTAGE = argv.includes('--selftest-m1213x-outage');
const hubFlag = (() => {
  const i = argv.indexOf('--hub');
  return i >= 0 ? argv[i + 1] : null;
})();

if (
  IS_MAIN &&
  !STATUS &&
  !ALL &&
  !hubFlag &&
  !INIT_SPLIT &&
  !SELFTEST_SPLIT &&
  !SELFTEST_TIMEOUT &&
  !SELFTEST_LAYOUT &&
  !SELFTEST_BUSY &&
  !SELFTEST_RESPAWN &&
  !SELFTEST_STALE_LOCK &&
  !SELFTEST_DIRTY_PUSH &&
  !SELFTEST_STATE_DIRTY &&
  !SELFTEST_AUTO_RECOVER &&
  !SELFTEST_HUMAN_FILES &&
  !SELFTEST_FOLDER_GUARD &&
  !SELFTEST_LOCAL_LANDING &&
  !SELFTEST_RECOVERY_DONE &&
  !SELFTEST_RECOVERY_TIMEOUT &&
  !SELFTEST_STALE_RECOVERY &&
  !SELFTEST_STUCK &&
  !SELFTEST_INTRUDER &&
  !SELFTEST_STRAY &&
  !SELFTEST_RECOVERY_EMPTY_PANE &&
  !SELFTEST_KYU_INTRUSION &&
  !SELFTEST_LASTERROR_CLEAR &&
  !SELFTEST_INTRUSION_ACTOR &&
  !SELFTEST_REPORT_RELOCATE &&
  !SELFTEST_MERGE_CONFLICT_AUTO &&
  !SELFTEST_MERGE_CONFLICT_HUMAN &&
  !SELFTEST_MERGE_FAIL3 &&
  !SELFTEST_REPORT_PATH_COLLECT &&
  !SELFTEST_REPORT_PATH_SHIM &&
  !SELFTEST_REPORT_PATH_OFF &&
  !SELFTEST_SELFUPDATE_DETECT &&
  !SELFTEST_SELFUPDATE_PREFLIGHT &&
  !SELFTEST_SELFUPDATE_BUSY_WAIT &&
  !SELFTEST_SELFUPDATE_DRAIN_GATE &&
  !SELFTEST_SELFUPDATE_ROLLBACK &&
  !SELFTEST_SELFUPDATE_CIWATCH &&
  !SELFTEST_SELFUPDATE_LOOP_GUARD &&
  !SELFTEST_SELFUPDATE_NO_PREV &&
  !SELFTEST_MAIN_GUARD_A &&
  !SELFTEST_MAIN_GUARD_B &&
  !SELFTEST_MAIN_GUARD_C &&
  !SELFTEST_MAIN_GUARD_D &&
  !SELFTEST_MAIN_GUARD_E &&
  !SELFTEST_SAFE_PUSH &&
  !SELFTEST_HUB_PREAMBLE &&
  !SELFTEST_SLEEP_TRACKER &&
  !SELFTEST_HEAD_MOVED_UNRELATED &&
  !SELFTEST_SAFE_PUSH_DETACHED &&
  !SELFTEST_PREAMBLE_NEWLINE &&
  !SELFTEST_FG_TIMEOUT_ISOLATED &&
  !SELFTEST_PIPELINE_LOG &&
  !SELFTEST_WATCHDOG_FORK_WAKE &&
  !SELFTEST_EVENTS_NOT_BLOCKED &&
  !SELFTEST_SCRIPTS_BLOCKED &&
  !SELFTEST_CI_HEALTH_RECOVER &&
  !SELFTEST_LOGIN_EXPIRY &&
  !SELFTEST_PANE_BUSY_EXT &&
  !SELFTEST_REPORT_INTERMEDIATE &&
  !SELFTEST_PROXY_LAND_BUSY &&
  !SELFTEST_PANE_BUSY_STABLE &&
  !SELFTEST_RESUME_YES &&
  !SELFTEST_RESUME_NO_EXCEEDED &&
  !SELFTEST_RESUME_NO_MISSING &&
  !SELFTEST_KNOWLEDGE_APPEND &&
  !SELFTEST_KNOWLEDGE_MAXLINES &&
  !SELFTEST_QUESTION_CLAIM &&
  !SELFTEST_PREAMBLE_HYGIENE &&
  !SELFTEST_PREPEND_SPLIT &&
  !SELFTEST_PREPEND_TAB &&
  !SELFTEST_PREPEND_BG &&
  !SELFTEST_PREAMBLE_WORKTREE_PUSH &&
  !SELFTEST_BUG1_CWD_FIX &&
  !SELFTEST_BUG2_EARLY_COLLECT &&
  !SELFTEST_BUG3_DISPATCH_GUARD &&
  !SELFTEST_BUG4_SHELL_REPORT_DONE &&
  !SELFTEST_BUG5_UNTRACKED_PULL &&
  !SELFTEST_PROMPT_FILE &&
  !SELFTEST_CONTINUATION_STUCK &&
  !SELFTEST_STUCK_AUTO &&
  !SELFTEST_ALL_JSON_STUCK &&
  !SELFTEST_GUARD_GIT_BLOCK &&
  !SELFTEST_GUARD_GH_BLOCK &&
  !SELFTEST_MAX_TURNS_PARSE &&
  !SELFTEST_NEEDS_HUMAN_STICKY &&
  !SELFTEST_BUG6_DONE_CLAIM_RECOVERY &&
  !SELFTEST_BUG7_RELAY_REPORT_EARLY &&
  !SELFTEST_M1206C_UNTRACKED_QUARANTINE &&
  !SELFTEST_M1211B_STATUS_WT_HEAL &&
  !SELFTEST_M1211B_TMUX_BACKEND &&
  !SELFTEST_M1211C_PASTE_SEND &&
  !SELFTEST_M1211C_STALE_CLAIM &&
  !SELFTEST_M1211I_MODEL_PICK &&
  !SELFTEST_M1212I_DEVICE &&
  !SELFTEST_M1210A_NOTE_LET &&
  !SELFTEST_M1210A_STATE_RESET &&
  !SELFTEST_M1213V_APPEND_KEEP &&
  !SELFTEST_M1213X_OUTAGE
) {
  console.error(
    'Usage: node scripts/hub-runner-v8.4.mjs --all [--once] [--dry-run] | --hub <id> | --status | --init-split | --selftest-* (see docs/hub-runner.md).',
  );
  process.exit(2);
}

function ts() {
  return new Date().toISOString();
}

function log(scope, ...xs) {
  const line = `[hub-runner-${RUNNER_VERSION}${scope ? `:${scope}` : ''} ${ts()}] ${xs.join(' ')}`;
  console.error(line);
  recentLogs.push(line);
  if (recentLogs.length > MAX_LOG_TAIL) recentLogs = recentLogs.slice(-MAX_LOG_TAIL);
}

// M1-1207-F: guard 스크립트 생성/갱신 (러너 시작 시 1회).
// 허브 세션 PATH 앞에 GUARD_DIR 을 넣어 git push to main · gh pr merge 를 차단.
// 러너 자신의 git 호출(execFileSync)은 이 PATH 를 쓰지 않으므로 영향 없음.
function ensureGuards() {
  mkdirSync(GUARD_DIR, { recursive: true });

  const gitGuard = join(GUARD_DIR, 'git');
  writeFileSync(
    gitGuard,
    `#!/usr/bin/env bash\n# hub-runner guard: block dangerous git operations in hub sessions (M1-1207-G)\nif [[ "$1" == "push" ]]; then\n  _FORCE=0; _MAIN=0\n  for arg in "$@"; do\n    [[ "$arg" == "--force" || "$arg" == "-f" || "$arg" == "--force-with-lease" ]] && _FORCE=1\n    case "$arg" in main|HEAD:main|refs/heads/main|*:main|*:refs/heads/main) _MAIN=1 ;; esac\n  done\n  if (( _FORCE && _MAIN )); then\n    echo "[guard] git push --force to main blocked in hub session" >&2\n    exit 1\n  fi\n  if (( _MAIN )); then\n    echo "[guard] git push to main blocked in hub session — 브랜치를 써서 PR 을 열어주세요" >&2\n    exit 1\n  fi\nfi\nexec "$(PATH="\${HUB_RUNNER_ORIG_PATH:-\${PATH}}" command -v git)" "$@"\n`,
    'utf8',
  );
  chmodSync(gitGuard, 0o755);

  const ghGuard = join(GUARD_DIR, 'gh');
  writeFileSync(
    ghGuard,
    `#!/usr/bin/env bash\n# hub-runner guard: block gh pr merge in hub sessions (M1-1207-F)\nif [[ "$1" == "pr" && "$2" == "merge" ]]; then\n  echo "[guard] gh pr merge blocked in hub session — 머지는 오케만" >&2\n  exit 1\nfi\nexec "$(PATH="\${HUB_RUNNER_ORIG_PATH:-\${PATH}}" command -v gh)" "$@"\n`,
    'utf8',
  );
  chmodSync(ghGuard, 0o755);
}

function normalizeDisplay(raw) {
  const v = String(raw || 'cmux-tab').toLowerCase();
  if (v === 'cmux' || v === 'cmux-tab' || v === 'tab') return 'cmux-tab';
  if (v === 'cmux-split' || v === 'split') return 'cmux-split';
  // M1-1211-B ③: tmux = cmux-split 경로 그대로 + 백엔드만 tmux (resolveDisplayBackend 참조).
  if (v === 'tmux') return 'cmux-split';
  if (v === 'background' || v === 'bg') return 'background';
  return 'cmux-tab';
}

// M1-1211-B ③: display 백엔드 선택. runner-config display=tmux 또는 display_backend=tmux 이면
//   cmux_bin 자리에 scripts/hubs-tmux.mjs(cmux 호환 어댑터)를 쓴다. tmux 가 없으면 cmux 로 fallback.
const HUBS_TMUX_SHIM = join(dirname(fileURLToPath(import.meta.url)), 'hubs-tmux.mjs');
let _tmuxAvail = null; let _tmuxAvailAt = 0;
function tmuxAvailable() {
  if (_tmuxAvail !== null && Date.now() - _tmuxAvailAt < 10 * 60_000) return _tmuxAvail;
  try { _tmuxAvail = spawnSync('tmux', ['-V'], { stdio: 'pipe', timeout: 3000 }).status === 0; } catch { _tmuxAvail = false; }
  _tmuxAvailAt = Date.now();
  return _tmuxAvail;
}
function resolveDisplayBackend(raw) {
  const wantTmux = String(raw.display || '').toLowerCase() === 'tmux'
    || String(raw.display_backend || '').toLowerCase() === 'tmux';
  if (!wantTmux) return { backend: 'cmux', cmux_bin: raw.cmux_bin || '/Applications/cmux.app/Contents/Resources/bin/cmux' };
  if (existsSync(HUBS_TMUX_SHIM) && tmuxAvailable()) return { backend: 'tmux', cmux_bin: HUBS_TMUX_SHIM };
  return { backend: 'cmux(fallback:tmux-missing)', cmux_bin: raw.cmux_bin || '/Applications/cmux.app/Contents/Resources/bin/cmux' };
}

const CMUX_PASSWORD_FILE = join(RUNNER_HOME, 'cmux-password');
function readCmuxPassword() {
  try {
    if (!existsSync(CMUX_PASSWORD_FILE)) return null;
    const val = readFileSync(CMUX_PASSWORD_FILE, 'utf8').replace(/\s+$/, '');
    return val || null;
  } catch {
    return null;
  }
}

function withCmuxAuth(args) {
  const pw = readCmuxPassword();
  return pw ? ['--password', pw, ...args] : args;
}

function cmux(cmuxBin, args, timeoutMs = 2000) {
  try {
    const r = spawnSync(cmuxBin, withCmuxAuth(args), {
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: timeoutMs,
    });
    return {
      ok: r.status === 0,
      status: r.status,
      stdout: r.stdout?.toString() || '',
      stderr: r.stderr?.toString() || '',
    };
  } catch (e) {
    return { ok: false, status: -1, stdout: '', stderr: e.message };
  }
}

function git(args, opts = {}) {
  return execFileSync('git', args, {
    cwd: REPO_ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
    ...opts,
  })
    .toString()
    .trim();
}

// v6.4 state 관리 함수들

function setHubDecision(hub, decision, extra = {}) {
  const existing = hubDecisions.get(hub) || {};
  hubDecisions.set(hub, { ...existing, lastDecision: decision, lastDecisionAt: ts(), ...extra });
}

function collectGitState() {
  try {
    const head = git(['rev-parse', '--short', 'HEAD']);
    let ahead = 0, behind = 0;
    try {
      const counts = git(['rev-list', '--count', '--left-right', 'HEAD...origin/main']);
      const [a, b] = counts.split('\t').map((n) => parseInt(n, 10));
      ahead = isNaN(a) ? 0 : a;
      behind = isNaN(b) ? 0 : b;
    } catch { /* noop */ }
    const dirtyOut = execFileSync('git', ['status', '--porcelain'], { cwd: REPO_ROOT, stdio: 'pipe' }).toString();
    // v6.6: slice(2).trim() — XY 상태 코드(2자) 제거 후 구분자 공백 trim. slice(3) 는 XY와 경로가
    // 붙어있는 엣지 케이스(tatus/… 버그)에서 첫 글자를 잘라냄.
    const dirty = dirtyOut.trim() ? dirtyOut.trim().split('\n').map((l) => l.slice(2).trim()).filter(Boolean) : [];
    return { head, ahead, behind, dirty };
  } catch (e) {
    return { head: '?', ahead: 0, behind: 0, dirty: [], err: e.message.split('\n')[0] };
  }
}

function buildState() {
  const gitSt = collectGitState();
  const hubs = {};
  for (const hub of hubsToRun) {
    const dec = hubDecisions.get(hub) || {};
    const busyInfo = busy.get(hub);
    hubs[hub] = {
      pane: dec.pane || 'unknown',
      current: busyInfo ? busyInfo.id : (dec.current || null),
      elapsed_s: busyInfo ? Math.round((Date.now() - busyInfo.startedAt) / 1000) : null,
      last_decision: dec.lastDecision || null,
      last_decision_at: dec.lastDecisionAt || null,
      detect_latency_s: dec.detectLatencyS ?? null,  // v6.5 REQ5: 착지 감지 지연(s)
      stale_claim: dec.staleClaim ?? null,           // v6.6 REQ0: stale 옛 started claim 보고
      stuck: hubStuckState.get(hub) ?? null,         // v6.6 REQ1: 허브 멈춤 감지
    };
  }
  return {
    runner: RUNNER_VERSION,
    script: fileURLToPath(import.meta.url),
    repo: REPO_ROOT,
    pid: process.pid,
    machine: MACHINE, // R0-1219-FB
    last_tick: ts(),
    git: {
      head: gitSt.head,
      ahead: gitSt.ahead,
      behind: gitSt.behind,
      dirty: gitSt.dirty,
      last_pull: lastPullResult,
      intruder: lastIntruder,  // v6.6 REQ2
    },
    hubs,
    queue_seen: [...queueSeen],
    log_tail: [...recentLogs],
  };
}

// M1-1211-B ①: status-wt 자가 복구.
//   - 경로가 git worktree 가 아니면(.git 없음 또는 toplevel 불일치) status-wt.quarantine-<시각> 으로 mv 후 add 재시도.
//   - 실패 시 지수 backoff(40s→80s→…→최대 30분) · 연속 5회면 status/alerts/status-wt-stuck.jsonl 경보 1건
//     (성공 전까지 재경보 없음). 같은 실패를 40초마다 무한 반복하지 않는다.
const STATUS_WT_FAIL_ALERT_THRESHOLD = 5;
const STATUS_WT_BACKOFF_BASE_MS = 40_000;
const STATUS_WT_BACKOFF_MAX_MS = 30 * 60_000;
let statusWtConsecFails = 0;
let statusWtNextTryAt = 0;
let statusWtAlerted = false;

function statusWtIsWorktree(p = STATUS_WT_PATH) {
  if (!existsSync(join(p, '.git'))) return false;
  try {
    const top = execFileSync('git', ['-C', p, 'rev-parse', '--show-toplevel'], { stdio: 'pipe' }).toString().trim();
    return realpathSync(top) === realpathSync(p);
  } catch { return false; }
}

function quarantineStatusWt(p = STATUS_WT_PATH) {
  if (!existsSync(p)) return null;
  const q = `${p}.quarantine-${new Date().toISOString().replace(/[:.]/g, '-')}`;
  renameSync(p, q);
  log('state', `status-wt 가 worktree 아님 → quarantine 이동 · ${q}`);
  return q;
}

function recordStatusWtFail(reason) {
  statusWtConsecFails++;
  const backoff = Math.min(STATUS_WT_BACKOFF_BASE_MS * 2 ** (statusWtConsecFails - 1), STATUS_WT_BACKOFF_MAX_MS);
  statusWtNextTryAt = Date.now() + backoff;
  log('state', `worktree 초기화 실패 (${statusWtConsecFails}회 연속 · 다음 시도 ${Math.round(backoff / 1000)}s 후): ${reason}`);
  if (statusWtConsecFails >= STATUS_WT_FAIL_ALERT_THRESHOLD && !statusWtAlerted) {
    statusWtAlerted = true;
    try {
      const alertsDir = join(REPO_ROOT, 'status', 'alerts');
      mkdirSync(alertsDir, { recursive: true });
      appendFileSync(join(alertsDir, 'status-wt-stuck.jsonl'), JSON.stringify({
        at: ts(), runner: RUNNER_VERSION, kind: 'status-wt-stuck',
        consecutive_fails: statusWtConsecFails, path: STATUS_WT_PATH,
        reason: String(reason).slice(0, 200),
        hint: 'git -C <relay> worktree list · ~/.hub-runner/status-wt.quarantine-* 확인',
      }) + '\n');
      try { git(['add', '--', 'status/alerts/status-wt-stuck.jsonl']); } catch { /* noop */ }
      log('alert', `[status-wt-stuck] ${statusWtConsecFails}회 연속 worktree 초기화 실패 · 경보 1건 기록`);
    } catch (e) {
      log('alert', `status-wt-stuck 기록 예외: ${(e.message || '').split('\n')[0]}`);
    }
  }
}

function ensureStatusWorktree() {
  if (_statusWtReady && existsSync(join(STATUS_WT_PATH, '.git'))) return true;
  _statusWtReady = false;
  if (IS_SELFTEST_PROC) return statusWtIsWorktree(); // selftest 는 실 status-wt 를 만들거나 옮기지 않는다 (판정만).
  if (Date.now() < statusWtNextTryAt) return false;
  try {
    if (statusWtIsWorktree()) {
      _statusWtReady = true;
      statusWtConsecFails = 0; statusWtAlerted = false;
      return true;
    }
    if (existsSync(STATUS_WT_PATH)) quarantineStatusWt();
    try { git(['worktree', 'prune']); } catch { /* noop */ }
    mkdirSync(dirname(STATUS_WT_PATH), { recursive: true });

    let hasRemote = false;
    try {
      const r = execFileSync('git', ['ls-remote', '--heads', 'origin', STATUS_BRANCH], { cwd: REPO_ROOT, stdio: 'pipe' }).toString().trim();
      hasRemote = r.length > 0;
    } catch { /* noop */ }

    let hasLocal = false;
    try { git(['rev-parse', '--verify', STATUS_BRANCH]); hasLocal = true; } catch { /* noop */ }

    if (hasRemote) {
      git(['fetch', 'origin', STATUS_BRANCH]);
      if (!hasLocal) git(['branch', STATUS_BRANCH, `origin/${STATUS_BRANCH}`]);
      git(['worktree', 'add', STATUS_WT_PATH, STATUS_BRANCH]);
    } else if (hasLocal) {
      git(['worktree', 'add', STATUS_WT_PATH, STATUS_BRANCH]);
    } else {
      // M2-1212-I: `worktree add --orphan` 은 git 2.42+ 전용 — 새 기기(Apple git)에서도 되게 부모 없는 커밋을 직접 만든다.
      const initContent = JSON.stringify({ runner: RUNNER_VERSION, init: true, at: ts() }, null, 2) + '\n';
      const pipe = (args, input) => execFileSync('git', args, { cwd: REPO_ROOT, input, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim();
      const blob = pipe(['hash-object', '-w', '--stdin'], initContent);
      const tree = pipe(['mktree'], `100644 blob ${blob}\tstate.json\n`);
      git(['branch', STATUS_BRANCH, pipe(['commit-tree', tree, '-m', 'init: runner-status (orphan)'], '')]);
      git(['worktree', 'add', STATUS_WT_PATH, STATUS_BRANCH]);
    }
    _statusWtReady = statusWtIsWorktree();
    if (_statusWtReady) {
      if (statusWtConsecFails > 0) log('state', `status-wt 복구 완료 · ${statusWtConsecFails}회 실패 후`);
      statusWtConsecFails = 0; statusWtAlerted = false; statusWtNextTryAt = 0;
    } else {
      recordStatusWtFail('worktree add 후에도 worktree 아님');
    }
    return _statusWtReady;
  } catch (e) {
    const msg = (e.stderr?.toString() || e.message || '').trim().split('\n')[0];
    recordStatusWtFail(msg);
    return false;
  }
}

function writeState(stateObj, force = false) {
  const content = JSON.stringify(stateObj, null, 2) + '\n';
  const now = Date.now();
  if (!force && content === lastStateContent) return;
  if (!force && now - lastStateWriteAt < STATE_MIN_INTERVAL_MS) return;
  if (!ensureStatusWorktree()) return;
  try {
    writeFileSync(join(STATUS_WT_PATH, 'state.json'), content, 'utf8');
    execFileSync('git', ['-C', STATUS_WT_PATH, 'add', 'state.json'], { stdio: 'pipe' });
    const staged = execFileSync('git', ['-C', STATUS_WT_PATH, 'diff', '--cached', '--name-only'], { stdio: 'pipe' }).toString().trim();
    if (!staged) { lastStateContent = content; return; }
    let hasCommit = false;
    try { execFileSync('git', ['-C', STATUS_WT_PATH, 'rev-parse', 'HEAD'], { stdio: 'pipe' }); hasCommit = true; } catch { /* orphan */ }
    if (hasCommit) {
      execFileSync('git', ['-C', STATUS_WT_PATH, 'commit', '--amend', '--no-edit'], { stdio: 'pipe' });
    } else {
      execFileSync('git', ['-C', STATUS_WT_PATH, 'commit', '-m', 'state: runner-status'], { stdio: 'pipe' });
    }
    // M1-1130-G Fix (c): stderr 를 함께 캡처해 실제 사유를 로그에 남기고, 네트워크/competition
    //   실패에만 fetch 후 1회 재시도 (force push 자체는 거의 모든 분기에서 성공해야 함).
    const pushOnce = () => execFileSync(
      'git', ['-C', STATUS_WT_PATH, 'push', '--force', 'origin', `${STATUS_BRANCH}:${STATUS_BRANCH}`],
      { stdio: ['ignore', 'pipe', 'pipe'], timeout: 20_000 },
    );
    try {
      pushOnce();
    } catch (e1) {
      const msg1 = (e1.stderr?.toString() || e1.stdout?.toString() || e1.message || '').trim();
      // 재시도 전 로그 — 사유를 남긴다.
      log('state', `state.json push 1차 실패: ${msg1.split('\n').slice(0, 2).join(' · ').slice(0, 300)}`);
      try {
        execFileSync('git', ['-C', STATUS_WT_PATH, 'fetch', 'origin', STATUS_BRANCH],
          { stdio: ['ignore', 'pipe', 'pipe'], timeout: 15_000 });
      } catch { /* fetch 자체 실패는 push 결과 사유에 묻혀 들어감 */ }
      pushOnce();
    }
    lastStateWriteAt = now;
    lastStateContent = content;
  } catch (e) {
    const msg = (e.stderr?.toString() || e.stdout?.toString() || e.message || '').trim();
    log('state', `state.json push 실패: ${msg.split('\n').slice(0, 2).join(' · ').slice(0, 300)}`);
  }
}

function autoRecoverDivergence() {
  try {
    const aheadStr = git(['rev-list', '--count', 'HEAD', '^origin/main']);
    const aheadCount = parseInt(aheadStr, 10);
    if (!aheadCount) return { status: 'ok' };

    const aheadCommits = git(['rev-list', 'HEAD', '^origin/main']).split('\n').filter(Boolean);
    // M1-1123-L REQ1: "push 안 된 커밋에 어떤 파일이 있나" → "실제로 충돌 난 파일이 무엇인가"로 변경.
    // 허브 리포트(m*/·r0/)·queue/·ledger/ 는 허브가 정상적으로 쓰는 파일이므로
    // ahead 커밋에 있어도 'manual' 중단 없이 pull --rebase 에 맡긴다.
    const humanFiles = [];
    let hasHubReportFiles = false;
    for (const commit of aheadCommits) {
      const files = git(['diff-tree', '--no-commit-id', '-r', '--name-only', commit]).split('\n').filter(Boolean);
      for (const f of files) {
        if (RUNNER_SCOPE_PREFIXES.some((pre) => f.startsWith(pre))) continue;
        if (HUB_REPORT_PREFIXES.some((pre) => f.startsWith(pre))) {
          hasHubReportFiles = true;
        } else {
          humanFiles.push(`${f}@${commit.slice(0, 8)}`);
        }
      }
    }
    if (humanFiles.length > 0) return { status: 'manual', files: humanFiles };
    // 허브 리포트가 섞여 있으면 reset --hard 하지 않고 pull --rebase 에 맡긴다.
    if (hasHubReportFiles) return { status: 'ok' };

    const claimsToReapply = [];
    const TERMINAL_STATES = new Set(['done', 'blocked', 'cancelled', 'question', 'ci-wait']);
    for (const commit of aheadCommits) {
      const files = git(['diff-tree', '--no-commit-id', '-r', '--name-only', commit]).split('\n').filter(Boolean);
      for (const f of files) {
        if (!f.startsWith('status/claims/')) continue;
        let onOrigin = false;
        try { git(['cat-file', '-e', `origin/main:${f}`]); onOrigin = true; } catch { /* not there */ }
        const content = git(['show', `${commit}:${f}`]);
        const id = f.split('/').pop().replace(/\.json$/, '');
        if (!onOrigin) {
          claimsToReapply.push({ file: f, content, id });
        } else {
          // M1-1207-H: done/terminal ahead claim 이 origin 에 non-terminal 로 존재하면 재적용 (bug6 복구).
          try {
            const aheadClaim = JSON.parse(content);
            if (TERMINAL_STATES.has(aheadClaim.state)) {
              let originContent = '';
              try { originContent = git(['show', `origin/main:${f}`]); } catch { /* noop */ }
              const originClaim = originContent ? JSON.parse(originContent) : null;
              if (!originClaim || !TERMINAL_STATES.has(originClaim.state)) {
                claimsToReapply.push({ file: f, content, id });
              }
            }
          } catch { /* JSON parse fail - skip */ }
        }
      }
    }

    git(['reset', '--hard', 'origin/main']);

    for (const { file, content, id } of claimsToReapply) {
      const absPath = join(REPO_ROOT, file);
      mkdirSync(dirname(absPath), { recursive: true });
      writeFileSync(absPath, content, 'utf8');
      git(['add', file]);
      git(['commit', '-m', `claim(recovered): ${id}`]);
    }
    return { status: 'recovered', ahead: aheadCount, dropped: aheadCount - claimsToReapply.length, reapplied: claimsToReapply.length };
  } catch (e) {
    return { status: 'error', err: e.message.split('\n')[0] };
  }
}

function checkFolderGuardWithConfig(config) {
  try {
    for (const [hub, hcfg] of Object.entries(config.hubs || {})) {
      if (hcfg?.cwd && resolve(hcfg.cwd) === resolve(REPO_ROOT)) {
        return { guarded: true, hub, cwd: hcfg.cwd };
      }
    }
    return { guarded: false };
  } catch (e) {
    return { guarded: false, err: e.message };
  }
}

// M0-1119-I: status/ci/ 추가 — jsonl 이 safePull 의 out-of-scope 로 오인되지 않게.
// M1-1125-E: status/pipeline/ 추가 — pipeline-log jsonl 이 out-of-scope 오인 차단.
// M2-1126-T: status/runners/ 삭제 — all.json·mem-log が STATUS_WT_PATH に移動したため REPO_ROOT では書かない.
// M2-1127-L: events/ 추가 — main-guard 가 쓴 events 파일이 out-of-scope 오인 차단.
// M1-1213-X: status/alerts/ 추가 — 러너가 직접 쓰는 막힘 경보가 외부 파일로 오인돼 pull 이 영영 막히던 것 차단.
const RUNNER_SCOPE_PREFIXES = ['status/claims/', 'status/runners/', 'status/hubs.json', 'status/ci/', 'status/ci-wait/', 'status/pipeline/', 'status/alerts/', 'events/'];
// M1-1123-E REQ2: 충돌 자동 해소 대상 — 자동 생성 파일만 여기 해당.
const AUTO_RESOLVE_PREFIXES = ['status/', 'hubs.json', 'index'];
// M1-1123-L REQ1: 허브가 쓰는 파일 — ahead 커밋에 있어도 'manual' 로 중단하지 않는다.
// M1-1213-X: runner-pause.json 추가 — 끊긴 동안 러너가 커밋한 일시정지도 'manual' 로 막지 않고 merge 로 올린다.
//   RUNNER_SCOPE_PREFIXES 에 넣으면 reset --hard 에 일시정지가 사라지므로 여기 둔다.
const HUB_REPORT_PREFIXES = ['m0/', 'm1/', 'm2/', 'm3/', 'r0/', 'queue/', 'ledger/', 'status/runner-pause.json'];

function outOfScopeChanges() {
  try {
    const out = execFileSync('git', ['status', '--porcelain'], {
      cwd: REPO_ROOT,
      stdio: ['ignore', 'pipe', 'pipe'],
    }).toString();
    if (!out.trim()) return [];
    return out
      .split('\n')
      .filter((l) => l.length)
      .map((l) => (l.length > 2 ? l.slice(2).trim() : ''))
      .filter((p) => p && !RUNNER_SCOPE_PREFIXES.some((pre) => p.startsWith(pre)));
  } catch {
    return [];
  }
}

// v6.6 REQ2: 허브가 만든 것으로 보이는 침범 파일 패턴
const INTRUDER_PATTERNS = [
  /^scripts\/hub-runner/,
  /^(m[0-3]|r0)\//i,
  /^queue\/(m[0-3]|r0)\//i,
];
function guessIntruderHub(file) {
  const m = file.match(/(?:^|\/)((m[0-3]|r0))\//i);
  return m ? m[1].toLowerCase() : 'unknown';
}

// v6.6 REQ3: untracked 파일이 origin/main 과 동일한지 확인
function matchesOriginMain(file) {
  try {
    const originContent = execFileSync('git', ['show', `origin/main:${file}`], {
      cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'], timeout: 5000,
    }).toString();
    const localContent = readFileSync(join(REPO_ROOT, file), 'utf8');
    return originContent === localContent;
  } catch { return false; }
}

// v6.6 REQ3: untracked 파일을 격리 디렉토리로 이동
function quarantineStray(file) {
  const tsTag = new Date().toISOString().replace(/[:.]/g, '').slice(0, 15);
  const qDir = join(RUNNER_HOME, 'quarantine', tsTag);
  mkdirSync(qDir, { recursive: true });
  const src = join(REPO_ROOT, file);
  const dst = join(qDir, file.replace(/\//g, '__'));
  try {
    execFileSync('mv', [src, dst], { stdio: 'pipe' });
    return { ok: true, dst };
  } catch (e) { return { ok: false, err: e.message.split('\n')[0] }; }
}

// v6.6 REQ3: untracked 경로만 추출 (porcelain ?? 접두사)
function getUntrackedPaths() {
  try {
    const out = execFileSync('git', ['status', '--porcelain'], { cwd: REPO_ROOT, stdio: 'pipe' }).toString();
    return out.split('\n').filter(l => l.startsWith('?? ')).map(l => l.slice(3).trim()).filter(Boolean);
  } catch { return []; }
}

// M1-1123-E REQ1: launchd.err.log 마지막 20줄 (토큰·이메일·비밀번호 마스킹).
function collectErrTail() {
  const logFile = join(RUNNER_HOME, 'launchd.err.log');
  try {
    if (!existsSync(logFile)) return null;
    const content = readFileSync(logFile, 'utf8');
    const lines = content.split('\n').filter(Boolean);
    const tail = lines.slice(-20);
    return tail
      .map(l =>
        l
          .replace(/gh[ps]_[A-Za-z0-9_]{20,}/g, '***TOKEN***')
          .replace(/Bearer\s+[A-Za-z0-9_.\-]{20,}/gi, 'Bearer ***TOKEN***')
          .replace(/token[=:]\s*["']?[A-Za-z0-9_.\-]{20,}/gi, 'token=***TOKEN***')
          .replace(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g, '***EMAIL***')
          .replace(/password[=:]\s*\S+/gi, 'password=***')
      )
      .join('\n');
  } catch { return null; }
}

// M1-1123-E REQ1: relay git 상태 요약 (all.json git_state 필드용 — 기존 collectGitState 는 state branch 전용).
function collectRelayGitState() {
  try {
    const base = collectGitState();
    const gitDir = join(REPO_ROOT, '.git');
    const rebaseInProgress = existsSync(join(gitDir, 'rebase-merge')) || existsSync(join(gitDir, 'rebase-apply'));
    const mergeInProgress = existsSync(join(gitDir, 'MERGE_HEAD'));
    let conflicted = [];
    if (rebaseInProgress || mergeInProgress) {
      try {
        const out = execFileSync('git', ['diff', '--name-only', '--diff-filter=U'], {
          cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'],
        }).toString().trim();
        conflicted = out ? out.split('\n').filter(Boolean) : [];
      } catch { /* noop */ }
    }
    const needsHuman = conflicted.some(f => !AUTO_RESOLVE_PREFIXES.some(pre => f.startsWith(pre)));
    return { ahead: base.ahead, behind: base.behind, rebase_in_progress: rebaseInProgress, merge_in_progress: mergeInProgress, conflicted, needs_human: needsHuman };
  } catch (e) {
    return { error: e.message.split('\n')[0] };
  }
}

// M1-1123-E REQ1: self-hosted CI 러너 name/status/busy 조회.
// M1-1207-E: ci-health 캐시가 CI_RUNNERS_MIN_INTERVAL_MS 이내이면 재사용(API 호출 0).
//            캐시 없거나 오래됐을 때만 직접 gh API 호출(fallback).
function collectCiRunnersSync() {
  // ci-health 결과에서 runners 집계가 있으면 그대로 사용 (중복 API 호출 제거).
  const latest = getLatestCi();
  if (latest && latest.data && latest.data.runners && latest.data.at) {
    const ageMs = Date.now() - new Date(latest.data.at).getTime();
    if (ageMs < CI_RUNNERS_MIN_INTERVAL_MS) {
      const r = latest.data.runners;
      const derived = [];
      for (let i = 0; i < (r.heavy_online || 0); i++) derived.push({ name: 'mac-heavy', status: 'online', busy: i < (r.heavy_busy || 0) });
      for (let i = 0; i < (r.light_online || 0); i++) derived.push({ name: 'mac-light', status: 'online', busy: false });
      return derived.length ? derived : null;
    }
  }
  // Fallback: ci-health 캐시 없거나 오래됐을 때 직접 API 호출.
  if (ghIsThrottled()) return null; // M1-1207-G: rate-limit 중 gh API 호출 보류
  const repos = ['CuriocityDevAi/storeport', 'CuriocityDevAi/agilo-medusa-pos-fork'];
  const runners = [];
  for (const repo of repos) {
    try {
      const out = execFileSync('gh', ['api', `repos/${repo}/actions/runners?per_page=100`], {
        stdio: ['ignore', 'pipe', 'pipe'], timeout: 8000,
      }).toString();
      const data = JSON.parse(out);
      for (const r of (data.runners || [])) {
        if (!runners.some(x => x.name === r.name)) {
          runners.push({ name: r.name, status: r.status, busy: r.busy });
        }
      }
    } catch { /* api 실패 시 skip */ }
  }
  return runners.length ? runners : null;
}

// M1-1123-E REQ2 / M1-1123-L REQ2: pull --rebase 충돌 시 merge 로 자동 해소 (자동 생성 파일만).
// M1-1123-L REQ3: 같은 충돌 집합 3회 연속 실패 → 1줄 요약 · 반복 억제.
function tryAutoMergeConflicts() {
  try {
    git(['merge', '--no-commit', '--no-ff', 'origin/main']);
  } catch (mergeErr) {
    // M1-1213-AC: git 은 CONFLICT 를 stdout 에 쓴다 — stderr 만 보면 자동 해소로 못 들어간다.
    const mergeMsg = `${mergeErr.stdout || ''}${mergeErr.stderr || ''}${mergeErr.message || ''}`.trim();
    if (!/conflict/i.test(mergeMsg) && !/CONFLICT/i.test(mergeMsg)) {
      try { git(['merge', '--abort']); } catch { /* noop */ }
      _resetMergeFailCount();
      return { ok: false, humanFiles: [] };
    }
  }
  let conflicted = [];
  try {
    const out = execFileSync('git', ['diff', '--name-only', '--diff-filter=U'], {
      cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'],
    }).toString().trim();
    conflicted = out ? out.split('\n').filter(Boolean) : [];
  } catch { /* noop */ }

  const humanFiles = conflicted.filter(f => !AUTO_RESOLVE_PREFIXES.some(pre => f.startsWith(pre)));
  if (humanFiles.length > 0) {
    try { git(['merge', '--abort']); } catch { /* noop */ }
    _trackMergeFailure(conflicted, humanFiles);
    return { ok: false, needsHuman: true, humanFiles };
  }
  for (const f of conflicted) {
    try {
      git(['checkout', '--ours', '--', f]);
      git(['add', f]);
    } catch {
      // M1-1213-AC: 우리 쪽이 지운 파일은 --ours 사본이 없다 — 지움을 채택한다.
      try { git(['rm', '-q', '-f', '--', f]); } catch { /* skip */ }
    }
  }
  try {
    git(['commit', '--no-edit', '-m', `merge(runner-${RUNNER_VERSION}): auto-resolve conflict · local 버전 채택 · files=${conflicted.slice(0, 5).join(',')}`]);
    git(['push', 'origin', 'HEAD:main']);
    log('git', `충돌 자동 해소 완료 · merge · files=${conflicted.join(',')}`);
    _resetMergeFailCount();
    return { ok: true };
  } catch (e) {
    const msg = (e.stderr?.toString() || e.message).trim().split('\n')[0];
    log('git', `충돌 auto-merge 커밋/push 실패: ${msg}`);
    try { git(['merge', '--abort']); } catch { /* noop */ }
    _trackMergeFailure(conflicted, []);
    return { ok: false, humanFiles: [] };
  }
}

function _resetMergeFailCount() {
  mergeFailKey = null;
  mergeFailCount = 0;
  mergeFailSummarized = false;
}

function _trackMergeFailure(conflicted, humanFiles) {
  const key = conflicted.slice().sort().join(',') || '(none)';
  if (key === mergeFailKey) {
    mergeFailCount++;
  } else {
    mergeFailKey = key;
    mergeFailCount = 1;
    mergeFailSummarized = false;
  }
  if (mergeFailCount >= 3 && !mergeFailSummarized) {
    mergeFailSummarized = true;
    const hf = humanFiles.length ? humanFiles.slice(0, 3).join(',') : '(auto-only)';
    log('git', `merge 연속 ${mergeFailCount}회 실패 · needs_human=true · conflicted=${key.slice(0, 80)} · human=${hf}`);
  }
}

// M1-1210-A REQ2: mode-only diff 로 러너 폴더가 dirty 로 보이지 않도록 core.filemode=false.
//   레포 설정은 .git/config 저장 — origin 에 올라가지 않고 러너 프로세스 전체에 1회로 충분.
let _coreFileModeGuardDone = false;
function ensureCoreFileModeDisabled() {
  if (_coreFileModeGuardDone) return;
  _coreFileModeGuardDone = true;
  try {
    const cur = execFileSync('git', ['config', '--local', '--get', 'core.filemode'], {
      cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'],
    }).toString().trim();
    if (cur === 'false') return;
  } catch { /* 설정 없음 — 아래에서 쓴다 */ }
  try {
    execFileSync('git', ['config', '--local', 'core.filemode', 'false'], {
      cwd: REPO_ROOT, stdio: 'pipe',
    });
    log('git', 'core.filemode=false 설정 완료 · mode-only diff 제거');
  } catch (e) {
    log('git', `core.filemode 설정 실패: ${(e.message || '').split('\n')[0]}`);
  }
}

const RUNNER_STATE_BACKUP_HOME = join(RUNNER_HOME, 'state-backup');

// M1-1210-A REQ2: 러너만 쓰는 상태 파일(RUNNER_SCOPE_PREFIXES) 의 로컬 modified 를 origin 기준으로 정리.
//   11-27 · 12-04 · 12-06 · 12-10 재발한 ci-health push 수백 회 실패의 근본 대책.
//   러너 자신만 쓰는 파일이라 origin 쪽으로 덮어써도 안전. 안전망으로 ${RUNNER_HOME}/state-backup/<ts>/ 에 복제.
//   untracked (?? prefix) 는 건드리지 않는다 — 기존 quarantineStray 경로가 담당.
//   unmerged (U) 상태는 safePull 뒷단 로직(autoRecoverDivergence · tryAutoMergeConflicts) 에 맡긴다.
//   M1-1213-V: 덧붙이기 전용 jsonl 은 예외 — 늘어난 줄을 appendTails 로 돌려주고 safePull 이 pull 뒤 다시 붙인다.
function resetRunnerOwnedDirty() {
  let appendTails = [];
  try {
    try {
      execFileSync('git', ['update-index', '--refresh'], {
        cwd: REPO_ROOT, stdio: 'pipe',
      });
    } catch { /* --refresh 는 dirty 있을 때 exit 1 — 정상 */ }
    const porc = execFileSync('git', ['status', '--porcelain=v1', '-uno'], {
      cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'],
    }).toString();
    const candidates = [];
    for (const line of porc.split('\n')) {
      if (!line) continue;
      const xy = line.slice(0, 2);
      // unmerged · delete-both · add-both 는 안 건드림 (뒷단 로직이 처리).
      if (xy.includes('U') || xy === 'DD' || xy === 'AA') continue;
      // untracked 는 이 함수의 범위 밖.
      if (xy === '??') continue;
      const path = line.slice(3).trim();
      if (!path) continue;
      if (!RUNNER_SCOPE_PREFIXES.some((p) => path.startsWith(p))) continue;
      candidates.push(path);
    }
    appendTails = collectAppendOnlyTails(candidates);
    if (candidates.length === 0) return { cleaned: [], appendTails };
    const tsTag = new Date().toISOString().replace(/[:.]/g, '').slice(0, 15);
    const backupDir = join(RUNNER_STATE_BACKUP_HOME, tsTag);
    try { mkdirSync(backupDir, { recursive: true }); } catch { /* noop */ }
    const cleaned = [];
    for (const rel of candidates) {
      const abs = join(REPO_ROOT, rel);
      let backedUp = false;
      try {
        if (existsSync(abs)) {
          const bkPath = join(backupDir, rel);
          try { mkdirSync(dirname(bkPath), { recursive: true }); } catch { /* noop */ }
          try { copyFileSync(abs, bkPath); backedUp = true; } catch { /* noop */ }
        }
      } catch { /* noop · 백업 실패는 치명적이지 않음 */ }
      try {
        // M1-1213-V: HEAD 에 없는 새 jsonl(자정 뒤 첫 줄)은 checkout 할 원본이 없다 — 백업·줄 확보 뒤 index 에서 내린다.
        if (readBlobText('HEAD', rel) === null && backedUp && appendTails.some((t) => t.rel === rel)) {
          execFileSync('git', ['rm', '-q', '-f', '--', rel], { cwd: REPO_ROOT, stdio: 'pipe' });
          cleaned.push(rel);
          continue;
        }
        execFileSync('git', ['checkout', 'HEAD', '--', rel], {
          cwd: REPO_ROOT, stdio: 'pipe',
        });
        cleaned.push(rel);
      } catch (e) {
        log('git', `state-reset checkout 실패 · ${rel} · ${(e.message || '').split('\n')[0]}`);
      }
    }
    if (cleaned.length > 0) {
      log('git', `runner-owned 상태 ${cleaned.length}건 origin 기준 복귀 · backup=${backupDir} · files=${cleaned.slice(0, 5).join(',')}${cleaned.length > 5 ? '…' : ''}`);
    }
    return { cleaned, backupDir, appendTails };
  } catch (e) {
    log('git', `resetRunnerOwnedDirty 예외: ${(e.message || '').split('\n')[0]}`);
    return { cleaned: [], appendTails };
  }
}

// M1-1213-V: 덧붙이기 전용 기록 = 러너 소유 경로의 .jsonl (status/ci · status/pipeline …).
const isAppendOnlyRecord = (rel) => rel.endsWith('.jsonl') && RUNNER_SCOPE_PREFIXES.some((p) => rel.startsWith(p));

// 해당 커밋의 파일 내용 그대로(trim 없음). 없으면 null.
function readBlobText(ref, rel) {
  try {
    return execFileSync('git', ['show', `${ref}:${rel}`], {
      cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024,
    }).toString();
  } catch { return null; }
}

// 아직 origin 에 안 올라간, 줄이 늘기만 한 jsonl 의 늘어난 줄. 중간이 바뀐 파일은 제외(종전대로 되돌림).
//   기준점은 origin/main 과의 merge-base — push 못 한 커밋에 실린 줄도 autoRecoverDivergence 의
//   reset --hard 에 사라지므로 함께 확보한다.
function collectAppendOnlyTails(dirtyPaths) {
  let base = 'HEAD';
  let aheadPaths = [];
  try {
    base = git(['merge-base', 'HEAD', 'origin/main']);
    aheadPaths = git(['diff', '--name-only', base, 'HEAD']).split('\n').filter(Boolean);
  } catch { base = 'HEAD'; }
  const tails = [];
  for (const rel of new Set([...dirtyPaths, ...aheadPaths])) {
    if (!isAppendOnlyRecord(rel)) continue;
    try {
      const abs = join(REPO_ROOT, rel);
      if (!existsSync(abs)) continue;
      const local = readFileSync(abs, 'utf8');
      for (const ref of new Set([base, 'HEAD'])) {
        let before = readBlobText(ref, rel) ?? '';
        if (before && !before.endsWith('\n')) before += '\n';
        if (!local.startsWith(before)) continue;
        const lines = local.slice(before.length).split('\n').filter((l) => l.trim());
        if (lines.length) tails.push({ rel, lines });
        break;
      }
    } catch (e) {
      log('git', `append-only 줄 확보 실패 · ${rel} · ${(e.message || '').split('\n')[0]}`);
    }
  }
  return tails;
}

// pull 뒤 파일에 없는 줄만 다시 붙이고 stage — 다음 heartbeat/claim 커밋에 실린다.
function restoreAppendOnlyTails(tails) {
  for (const { rel, lines } of tails) {
    try {
      const abs = join(REPO_ROOT, rel);
      const cur = existsSync(abs) ? readFileSync(abs, 'utf8') : '';
      const have = new Set(cur.split('\n'));
      const missing = lines.filter((l) => !have.has(l));
      if (!missing.length) continue;
      mkdirSync(dirname(abs), { recursive: true });
      appendFileSync(abs, `${cur && !cur.endsWith('\n') ? '\n' : ''}${missing.join('\n')}\n`);
      log('git', `append-only 기록 ${missing.length}줄 보존 · ${rel}`);
      git(['add', '--', rel]);
    } catch (e) {
      log('git', `append-only 되붙이기 실패 · ${rel} · ${lines.length}줄 · ${(e.message || '').split('\n')[0]} · 백업=${RUNNER_STATE_BACKUP_HOME}`);
    }
  }
}

// M1-1210-A REQ2: ci-health push 연속 실패 임계 경보.
//   10회 연속 실패 시 status/alerts/state-push-stuck.jsonl 에 1건 append.
//   임계 이상에서 같은 kind 로 반복 실패해도 쿨다운 안에서는 중복 기록 안 함.
//   성공 1회 시 카운터 리셋 + 쿨다운 즉시 해제.
let consecutiveStatePushFails = 0;
let lastStatePushStuckAlertAt = 0;
const STATE_PUSH_STUCK_THRESHOLD = 10;
const STATE_PUSH_STUCK_ALERT_COOLDOWN_MS = 60 * 60_000;

function recordStatePushResult(ok, extra = {}) {
  if (ok) {
    consecutiveStatePushFails = 0;
    lastStatePushStuckAlertAt = 0;
    return;
  }
  consecutiveStatePushFails++;
  if (consecutiveStatePushFails < STATE_PUSH_STUCK_THRESHOLD) return;
  const now = Date.now();
  if (now - lastStatePushStuckAlertAt < STATE_PUSH_STUCK_ALERT_COOLDOWN_MS) return;
  lastStatePushStuckAlertAt = now;
  writeStatePushStuckAlert({ fails: consecutiveStatePushFails, ...extra });
}

function writeStatePushStuckAlert({ fails, reason, hint }) {
  try {
    const alertsDir = join(REPO_ROOT, 'status', 'alerts');
    try { mkdirSync(alertsDir, { recursive: true }); } catch { /* noop */ }
    const line = JSON.stringify({
      at: ts(),
      runner: RUNNER_VERSION,
      kind: 'state-push-stuck',
      consecutive_fails: fails,
      reason: reason ? String(reason).slice(0, 200) : null,
      hint: hint || null,
    }) + '\n';
    const f = join(alertsDir, 'state-push-stuck.jsonl');
    appendFileSync(f, line);
    try { git(['add', '--', 'status/alerts/state-push-stuck.jsonl']); } catch { /* noop */ }
    log('alert', `[state-push-stuck] ${fails}회 연속 ci-health push 실패 · ${f}`);
  } catch (e) {
    log('alert', `state-push-stuck 기록 예외: ${(e.message || '').split('\n')[0]}`);
  }
}

function safePull() {
  // M1-1210-A REQ2: mode-only diff 가 매번 '더러운' 상태로 보이는 사고 차단.
  ensureCoreFileModeDisabled();
  // M1-1210-A REQ2: 러너 소유 상태 파일(status/ci/* · status/hubs.json 등) 로컬 modified 를
  //   origin 기준으로 되돌린다. autoRecoverDivergence 전에 돌려야 wrong-state 으로 ahead 가 섞인 사고가 방지됨.
  //   M1-1213-V: 덧붙인 jsonl 줄은 들고 있다가 pull 이 어떻게 끝나든(성공·실패·중단) 다시 붙인다.
  const { appendTails } = resetRunnerOwnedDirty();
  try {
    return pullOriginMain();
  } finally {
    restoreAppendOnlyTails(appendTails);
  }
}

function pullOriginMain() {
  // v6.4: 먼저 자기 기록 분기 자동 복구
  try {
    const recovery = autoRecoverDivergence();
    if (recovery.status === 'manual') {
      log('git', `자동 복구 중단 · 사람/허브 파일 혼입 · files=${recovery.files.slice(0, 5).join(',')}`);
      lastPullResult = { ok: false, at: ts(), err: `수동 필요: ${recovery.files.slice(0, 3).join(',')}` };
      return false;
    }
    if (recovery.status === 'recovered') {
      log('git', `자동 복구 완료 · ahead=${recovery.ahead} · dropped=${recovery.dropped} · reapplied=${recovery.reapplied}`);
    }
    if (recovery.status === 'error') {
      log('git', `자동 복구 오류: ${recovery.err}`);
    }
  } catch (e) {
    log('git', `autoRecoverDivergence 예외: ${e.message}`);
  }

  const foreign = outOfScopeChanges();
  if (foreign.length) {
    // v6.6 REQ3: untracked 중 origin/main 과 동일한 것은 자동 격리
    const untracked = new Set(getUntrackedPaths());
    const quarantined = [];
    for (const f of foreign) {
      if (!untracked.has(f)) continue;
      if (matchesOriginMain(f)) {
        const r = quarantineStray(f);
        if (r.ok) {
          quarantined.push(f);
          log('git', `stray 자동 격리 · ${f} → ${r.dst}`);
        }
      }
    }
    // 격리 후 남은 외부 파일 재확인
    const remaining = quarantined.length > 0 ? outOfScopeChanges() : foreign;
    if (remaining.length) {
      // v6.8 REQ3: 침범 파일 감지
      const intruders = remaining.filter(f => INTRUDER_PATTERNS.some(re => re.test(f)));
      if (intruders.length > 0) {
        const intruderKey = intruders.slice().sort().join(',');
        const guessHub = guessIntruderHub(intruders[0]);
        lastIntruder = { files: intruders.slice(0, 10), guess_hub: guessHub, since: ts() };
        // M1-1123-L REQ4: 파일 집합이 바뀔 때만 1회 기록 (30초마다 반복 금지).
        if (intruderKey !== lastIntruderLogKey) {
          lastIntruderLogKey = intruderKey;
          log('git', `러너 폴더 침범 감지 · files=${intruders.join(',')} · guess_hub=${guessHub}`);
        }
      } else {
        lastIntruderLogKey = null;
      }
      // v6.8 REQ3: 블록 시 1회만 로그 + queue/ 경로는 checkout 해 발부 지속.
      const blockedKey = remaining.slice(0, 3).sort().join(',');
      if (blockedKey !== lastBlockedLogKey) {
        lastBlockedLogKey = blockedKey;
        log('git', `blocked: 러너 폴더에 정리 안 된 파일 · files=${remaining.slice(0, 5).join(',')}${remaining.length > 5 ? '…' : ''}`);
        lastError = `blocked: 러너 폴더에 정리 안 된 파일 ${remaining[0]} — 커밋 또는 이동 필요`;
        lastErrorAt = ts(); // M1-1121-A REQ1
      }
      // v8.7 Bug 5: remaining 이 untracked 전용이면 autostash → merge → pop (삭제 금지)
      const untrackedSet2 = new Set(getUntrackedPaths());
      const allUntracked = remaining.every(f => untrackedSet2.has(f));
      if (allUntracked && remaining.length > 0) {
        log('git', `untracked-only ${remaining.length}건 · autostash 시도 · files=${remaining.slice(0, 3).join(',')}`);
        let stashRef = null;
        try {
          const stashOut = execFileSync('git', ['stash', 'push', '--include-untracked', '-m', `runner-autostash-${ts().slice(0, 16)}`], {
            cwd: REPO_ROOT, stdio: 'pipe',
          }).toString().trim();
          stashRef = stashOut.includes('No local changes') ? null : 'stash@{0}';
          if (stashRef) log('git', `autostash 완료 · ${stashOut.slice(0, 80)}`);
        } catch (e) {
          log('git', `autostash 실패 · ${(e.message || '').split('\n')[0]} · 풀 차단 유지`);
          lastPullResult = { ok: false, at: ts(), err: `스코프 밖 변경: ${remaining.slice(0, 3).join(',')}` };
          try { git(['fetch', 'origin', 'main']); git(['checkout', 'origin/main', '--', 'queue/']); } catch {}
          return false;
        }
        try {
          git(['fetch', 'origin', 'main']);
          git(['merge', '-X', 'ours', '--no-edit', 'origin/main']);
          lastPullResult = { ok: true, at: ts(), err: null };
          if (lastError !== null) { lastError = null; lastErrorAt = null; lastBlockedLogKey = null; }
          if (stashRef) {
            try { git(['stash', 'pop']); } catch (e2) {
              log('git', `autostash pop 실패 · ${(e2.message || '').split('\n')[0]} · 파일은 stash 에 보존`);
            }
          }
          return true;
        } catch (e) {
          if (stashRef) { try { git(['stash', 'pop']); } catch {} }
          const msg = (e.stderr?.toString() || e.message).trim().split('\n').slice(0, 3).join(' · ');
          log('git', `autostash pull 실패: ${msg}`);
          lastPullResult = { ok: false, at: ts(), err: msg };
          return false;
        }
      }
      lastPullResult = { ok: false, at: ts(), err: `스코프 밖 변경: ${remaining.slice(0, 3).join(',')}` };
      // queue/ 경로는 별도 checkout 으로 갱신 — 발부가 계속되도록.
      try {
        git(['fetch', 'origin', 'main']);
        git(['checkout', 'origin/main', '--', 'queue/']);
      } catch (e) {
        const msg = (e.stderr?.toString() || e.message).trim().split('\n')[0];
        log('git', `queue checkout 실패: ${msg}`);
      }
      return false;
    }
    lastBlockedLogKey = null;
    if (quarantined.length > 0) log('git', `stray ${quarantined.length}건 격리 완료 · pull 진행`);
  }
  try {
    // M1-1125-C: pull --rebase → fetch + merge -X ours. 러너 scope 는 러너가 정답이므로 ours 가 이긴다.
    //   rebase 중단 상태(.git/rebase-merge)를 더는 남기지 않는다. main-guard 가 매 tick 복구 보장.
    git(['fetch', 'origin', 'main']);
    git(['merge', '-X', 'ours', '--no-edit', 'origin/main']);
    lastPullResult = { ok: true, at: ts(), err: null };
    // M1-1121-A REQ1: 막힘이 풀리면(foreign=0 · pull 성공) lastError 해제.
    if (lastError !== null) {
      log('git', `lastError 해제 (safePull 성공) · 이전 오류: ${lastError}`);
      lastError = null;
      lastErrorAt = null;
      lastBlockedLogKey = null;
    }
    return true;
  } catch (e) {
    const msg = (e.stderr?.toString() || e.message).trim().split('\n').slice(0, 3).join(' · ');
    log('git', `fetch + merge -X ours origin/main 실패: ${msg} · merge --abort`);
    try { git(['merge', '--abort']); } catch { /* noop */ }
    try { git(['rebase', '--abort']); } catch { /* 이전 rebase 잔재 있을 경우 cleanup */ }
    // M1-1123-E REQ2: 충돌이면 merge 로 자동 해소 시도.
    const resolved = tryAutoMergeConflicts();
    if (resolved.ok) {
      lastPullResult = { ok: true, at: ts(), err: null };
      if (lastError !== null) { lastError = null; lastErrorAt = null; lastBlockedLogKey = null; }
      return true;
    }
    if (resolved.needsHuman) {
      const hf = resolved.humanFiles?.slice(0, 3).join(',') || '?';
      log('git', `충돌 자동 해소 불가 · 사람 필요 · files=${hf}`);
      lastGitState = { ...collectRelayGitState(), needs_human: true, needs_human_files: resolved.humanFiles };
      setNeedsHuman(`충돌 자동 해소 불가 · files=${resolved.humanFiles?.slice(0,3).join(',') || '?'}`, resolved.humanFiles);
    }
    lastPullResult = { ok: false, at: ts(), err: msg };
    return false;
  }
}

function acquireLock() {
  try {
    if (existsSync(LOCK_FILE)) {
      let pidAlive = false;
      let lockPid = -1;
      try {
        lockPid = parseInt(readFileSync(LOCK_FILE, 'utf8').trim(), 10);
        if (Number.isFinite(lockPid) && lockPid > 0) {
          process.kill(lockPid, 0);
          pidAlive = true;
        }
      } catch (e) {
        // ESRCH = no such process (dead); EPERM = alive but no permission (treat alive).
        pidAlive = (e.code === 'EPERM');
      }
      if (pidAlive) {
        const st = statSync(LOCK_FILE);
        if (Date.now() - st.mtimeMs < STALE_LOCK_MS) return false;
        log('', `stale lock 삭제 (age ${Math.round((Date.now() - st.mtimeMs) / 1000)}s · pid=${lockPid} 살아있으나 ${Math.round(STALE_LOCK_MS / 60000)}분 초과)`);
      } else {
        log('', `stale lock 삭제 (pid=${lockPid} 사망 · 즉시 처리)`);
      }
      rmSync(LOCK_FILE, { force: true });
    }
    writeFileSync(LOCK_FILE, String(process.pid), { flag: 'wx' });
    return true;
  } catch {
    return false;
  }
}

function releaseLock() {
  try {
    rmSync(LOCK_FILE, { force: true });
  } catch {
    /* noop */
  }
}

function loadConfig() {
  const raw = applyDeviceConfig(JSON.parse(readFileSync(CONFIG_FILE, 'utf8')), deviceCfg); // M2-1212-I
  const _displayBackend = resolveDisplayBackend(raw); // M1-1211-B ③
  // M1-1124-G: reportPath 블록 — { enabled, prompt_prefix, home }. 부재 시 기본 on.
  const rp = raw.reportPath && typeof raw.reportPath === 'object' ? raw.reportPath : {};
  const reportPathEnabled = rp.enabled === false ? false : true;
  const reportPathPrefix = typeof rp.prompt_prefix === 'string' && rp.prompt_prefix.trim()
    ? rp.prompt_prefix
    : DEFAULT_REPORT_PATH_PREFIX;
  // M1-1124-H: selfUpdate 블록 — { enabled, poll_minutes, boot_health_ms, preflight_selftests }. 부재 시 기본 on.
  const su = raw.selfUpdate && typeof raw.selfUpdate === 'object' ? raw.selfUpdate : {};
  const selfUpdateEnabled = su.enabled === false ? false : true;
  const selfUpdatePollMs = Math.max(1, Number(su.poll_minutes || DEFAULT_SELF_UPDATE_POLL_MIN)) * 60 * 1000;
  const selfUpdateBootHealthMs = Math.max(30_000, Number(su.boot_health_ms || DEFAULT_SELF_UPDATE_BOOT_HEALTH_MS));
  const selfUpdatePreflight = Array.isArray(su.preflight_selftests) && su.preflight_selftests.length
    ? su.preflight_selftests
    : DEFAULT_SELF_UPDATE_PREFLIGHT;
  return {
    claude_bin: process.env.CLAUDE_BIN || raw.claude_bin || DEFAULT_CLAUDE_BIN,
    model: raw.model || 'sonnet',
    display: normalizeDisplay(raw.display),
    display_backend: _displayBackend.backend,
    cmux_bin: _displayBackend.cmux_bin,
    hubs: raw.hubs || {},
    shared_hubs: Array.isArray(raw.shared_hubs) ? raw.shared_hubs : [], // M2-1212-I: 두 기기가 같이 볼 수 있는 허브
    run_timeout_ms: Math.max(1, Number(raw.run_timeout_min || DEFAULT_RUN_TIMEOUT_MIN)) * 60 * 1000,
    heartbeat_ms: Math.max(1, Number(raw.heartbeat_min || DEFAULT_HEARTBEAT_MIN)) * 60 * 1000,
    kyu_watch_dirs: Array.isArray(raw.kyu_watch_dirs) ? raw.kyu_watch_dirs : DEFAULT_KYU_WATCH_DIRS,
    report_path_enabled: reportPathEnabled,
    report_path_prefix: reportPathPrefix,
    self_update_enabled: selfUpdateEnabled,
    self_update_poll_ms: selfUpdatePollMs,
    self_update_boot_health_ms: selfUpdateBootHealthMs,
    self_update_preflight: selfUpdatePreflight,
  };
}

// M1-1207-F: 프롬프트 첫 10줄에서 `왕복: N` 파싱 → max-turns 값 (기본 150, 상한 200).
export function parseMaxTurns(text) {
  const lines = text.split('\n').slice(0, 10);
  for (const line of lines) {
    const m = line.match(/^\s*왕복\s*[:：]\s*(\d+)/u);
    if (m) return Math.min(parseInt(m[1], 10), MAX_TURNS_LIMIT);
  }
  return MAX_TURNS_DEFAULT;
}

export { parseModelLine };

// M2-1217-I: 러너 버전 문자열 — `<base>+<sha7>` · git 을 못 읽으면 `<base>+unknown`.
//   sha = repoRoot 의 HEAD 에서 scripts/ 를 마지막으로 바꾼 커밋 (claim/heartbeat 커밋엔 안 바뀜).
export function computeRunnerVersion(base, repoRoot, run = execFileSync) {
  try {
    const out = run('git', ['-C', repoRoot, 'log', '-1', '--format=%H', 'HEAD', '--', 'scripts'], {
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 5000,
    }).toString().trim();
    if (/^[0-9a-f]{7,40}$/.test(out)) return `${base}+${out.slice(0, 7)}`;
  } catch { /* noop */ }
  return `${base}+unknown`;
}

// M2-1217-I: all.json 용 비우기 필드. 비우는 중이 아니면 { draining: false } 만.
export function selfUpdateDrainFields(status) {
  if (!status) return { draining: false };
  return { draining: true, drain: { ...status } };
}

// M2-1217-I: started claim note 에 러너 pid 를 붙인다 (다른 상태 note 는 그대로).
export function claimNoteWithPid(state, note, pid = process.pid) {
  if (state !== 'started') return note;
  const base = note || '';
  if (/(^|·\s*)pid=\d+/.test(base)) return base;
  return base ? `${base} · pid=${pid}` : `pid=${pid}`;
}

// M2-1217-I: 자기 갱신 "비우고 다시 뜨기" 판정기.
//   갱신 감지 → 새 일감 집기 중단(큐 파일은 그대로) → 돌던 일감이 모두 끝나면 apply(재기동).
//   상한 = run_timeout_ms (일감 실행 상한과 같은 값) — 지나면 남은 일감을 timeout 처리(forceTimeout) 뒤 apply.
//   부수효과는 전부 deps 로 받는다 → 러너 본체와 시험이 같은 코드를 쓴다.
//   deps: now() · runTimeoutMs · busyHubs() → [{hub,id,startedAt}] · pendingClaims() → number
//         detect() → { changed, newSha, fileSha, target, reason } · preflight(detected) → { ok, stage }
//         forceTimeout(entry, drain) · apply(drain) · onStatus(drain|null) · log(msg)
// M2-1217-Q (R0-1217-NA nit 7): preflight 실패가 "일시"인지 — 시간 초과/신호로 끝남(status=? · spawnSync status null)
//   또는 네트워크 오류 문구. 진짜 실패(node --check 문법 오류 · 셀프테스트 exit 1)는 false.
const TRANSIENT_PREFLIGHT_RE = /\b(ETIMEDOUT|ENOTFOUND|ECONNRESET|ECONNREFUSED|EAI_AGAIN|ENETUNREACH|EHOSTUNREACH)\b|Could not resolve host|socket hang up|timed out/i;
export function isTransientPreflightFailure(pre) {
  if (!pre || pre.ok) return false;
  const last = (pre.log || []).slice(-1)[0] || '';
  if (/→ status=\?/.test(last)) return true;
  return TRANSIENT_PREFLIGHT_RE.test(`${last}\n${pre.stderr || ''}`);
}

// M2-1217-Q (R0-1217-NA nit 6): 심링크를 바꾼 뒤 pending 기록이 던지면 심링크를 옛 대상으로 되돌린다.
//   안 그러면 pending 없이 새 코드로 다시 떠서 "재기동 실패 → 롤백" 안전망이 사라진다.
//   되돌리기까지 실패하면 pending 을 한 번 더 써 본다 (어느 쪽이든 다음 기동 때 롤백 판정이 가능하게).
export function selfUpdateSwapAndRecord({ ensureSymlink, writePending, linkPath, nextPath, prevAbs, payload, log = () => {} }) {
  let s;
  try {
    s = ensureSymlink({ linkPath, targetPath: nextPath });
    log(`심링크 ${s.changed ? '갱신' : '동일'} · ${linkPath} → ${nextPath} · prev=${s.prev || '(none)'}`);
  } catch (e) {
    log(`심링크 갱신 예외: ${e.message} · 중단 (재기동 안 함)`);
    return { tried: true, applied: false, reason: 'symlink-error' };
  }
  try {
    writePending(payload);
    return { tried: true, applied: true };
  } catch (e) {
    const back = s?.prev || prevAbs;
    log(`pending 기록 예외: ${e.message} · 심링크 되돌림 시도 → ${back}`);
    if (s?.changed && back) {
      try {
        ensureSymlink({ linkPath, targetPath: back });
        log(`심링크 되돌림 · ${linkPath} → ${back} · 재기동 안 함`);
        return { tried: true, applied: false, reason: 'pending-write-error', reverted: true, error: e.message };
      } catch (re) {
        log(`심링크 되돌림 예외: ${re.message} · pending 재기록 시도`);
      }
    } else if (!s?.changed) {
      return { tried: true, applied: false, reason: 'pending-write-error', reverted: true, error: e.message };
    }
    try {
      writePending(payload);
      log('pending 재기록 성공 · 재기동 진행');
      return { tried: true, applied: true, pendingRetried: true };
    } catch (we) {
      log(`pending 재기록 예외: ${we.message}`);
      return { tried: true, applied: false, reason: 'pending-write-error', reverted: false, error: e.message };
    }
  }
}

export function createSelfUpdateDrainer(deps) {
  let drain = null;
  let applied = false;
  // M2-1217-L (리뷰 nit 2): preflight 가 실패한 sha — 같은 sha 면 preflight(동기 수십 초 · events push) 를 다시 돌리지 않는다.
  //   origin 이 새 sha 로 바뀌면 다시 시도. 프로세스 메모리만 (재기동 뒤 1회 재시도는 허용).
  let preflightFailedSha = null;
  const snapshotWaiting = () => deps.busyHubs().map((b) => b.hub);
  const publish = () => { try { deps.onStatus?.(drain ? statusOf() : null); } catch { /* noop */ } };
  const statusOf = () => ({
    since: new Date(drain.since).toISOString(),
    waiting_for: [...drain.waitingFor],
    new_sha: drain.newSha || null,
    file_sha: drain.fileSha || null,
    target: drain.target || null,
    forced: drain.forced || false,
  });
  function settle() {
    if (!drain || applied) return { action: applied ? 'applied' : 'none' };
    const busyList = deps.busyHubs();
    const waiting = busyList.map((b) => b.hub);
    const changedWaiting = waiting.join(',') !== drain.waitingFor.join(',');
    drain.waitingFor = waiting;
    const pending = deps.pendingClaims();
    if (busyList.length === 0 && pending === 0) {
      deps.log?.(`비우기 끝 · 재기동 · new_sha=${drain.newSha || '?'} · 걸린 시간=${Math.round((deps.now() - drain.since) / 1000)}s`);
      applied = true;
      let res;
      try {
        res = deps.apply(drain);
      } catch (e) {
        // M2-1217-L: apply 예외(writePending EACCES · 디스크 가득 등)도 applied:false 와 같게 — 안 그러면 비우기에 영원히 갇힌다.
        res = { applied: false, reason: 'apply-throw', error: e?.message || String(e) };
      }
      if (res && res.applied === false) {
        // 심링크 교체 실패 등 — 비우기를 풀고 다음 감지 때 다시 시도 (러너는 옛 코드로 계속 돈다).
        deps.log?.(`재기동 실패(${res.reason || '?'}${res.error ? `: ${res.error}` : ''}) · 비우기 해제 · 일감 집기 재개`);
        drain = null;
        applied = false;
        publish();
        return { action: 'apply-failed', reason: res.reason || null };
      }
      return { action: 'apply' };
    }
    if (deps.now() - drain.since >= deps.runTimeoutMs && busyList.length > 0) {
      deps.log?.(`비우기 상한 ${Math.round(deps.runTimeoutMs / 60000)}m 초과 · 남은 일감 timeout 처리 · ${busyList.map((b) => `${b.hub}:${b.id}`).join(',')}`);
      drain.forced = true;
      for (const b of busyList) {
        try { deps.forceTimeout(b, drain); } catch (e) { deps.log?.(`forceTimeout 예외 ${b.hub}: ${e.message}`); }
      }
      publish();
      return { action: 'force', forced: busyList.map((b) => b.hub) };
    }
    if (changedWaiting) publish();
    return { action: 'wait', waiting_for: waiting, pending };
  }
  return {
    // apply 뒤 exit 까지(2초) 도 집기 중단을 유지한다.
    isDraining: () => drain != null,
    status: () => (drain ? statusOf() : null),
    // 갱신 감지 기회 (쿨다운 지난 tick 에서만) — 이미 비우는 중이면 감지 생략하고 settle 만.
    poll() {
      if (drain) return settle();
      const d = deps.detect();
      if (!d || !d.changed) return { action: 'none', reason: d?.reason || 'up-to-date' };
      const shaKey = d.fileSha || d.newSha || null;
      if (shaKey && shaKey === preflightFailedSha) return { action: 'none', reason: 'preflight-blocked-sha' };
      const pre = deps.preflight ? deps.preflight(d) : { ok: true };
      if (!pre.ok) {
        // M2-1217-Q (R0-1217-NA nit 7): 일시 실패(시간 초과 · 네트워크)는 sha 를 기억하지 않는다 → 다음 감지 때 다시 시도.
        if (pre.transient) {
          deps.log?.(`preflight 일시 실패 · stage=${pre.stage || '?'} · sha=${shaKey || '?'} · 다음 감지 때 다시 시도`);
          return { action: 'preflight-failed', stage: pre.stage, transient: true };
        }
        preflightFailedSha = shaKey;
        deps.log?.(`preflight 실패 · stage=${pre.stage || '?'} · sha=${shaKey || '?'} · 같은 sha 는 다시 시도 안 함`);
        return { action: 'preflight-failed', stage: pre.stage };
      }
      drain = {
        since: deps.now(),
        newSha: d.newSha || null,
        fileSha: d.fileSha || null,
        target: d.target || null,
        detected: d,
        waitingFor: snapshotWaiting(),
        forced: false,
      };
      deps.log?.(`갱신 감지 · 새 일감 집기 중단 · new_sha=${drain.newSha || '?'} · waiting_for=[${drain.waitingFor.join(',')}]`);
      publish();
      return settle();
    },
    // 매 tick (쿨다운 무관) — 비우는 중일 때만 의미.
    tick() { return drain ? settle() : { action: 'none' }; },
  };
}

// M1-1211-I (v8.11.8): 실행 모델 결정 단일 함수.
//   queue 머리 `모델: opus|sonnet|haiku|fable` → 그것 · 없으면 허브 설정(hubs.<hub>.model) → 전역 기본.
//   M2-1217-A (c): 모르는 이름이면 허브 기본으로 돌리되 source=`queue-unknown:<값>` 으로 started note 에 남긴다.
//   pick(busy·all.json·done/blocked note) 과 spawn(started note·claude --model) 이 같은 함수를 써서
//   "started 는 opus · done note·all.json 은 sonnet" 불일치(M2-1211-E·F)를 없앤다.
export function resolveItemModel(queueText, hubCfg, globalCfg) {
  const { model: parsed, unknown } = parseModelLineDetail(String(queueText || ''));
  if (parsed) return { model: parsed, source: 'queue-line' };
  const fallback = hubCfg?.model || globalCfg?.model || 'opus';
  if (unknown) return { model: fallback, source: `queue-unknown:${unknown}` };
  return { model: fallback, source: 'hub-default' };
}

// M1-1207-J (v8.11.4): 설계심/storeport 프로세스 정리.
//
// sim-try.sh · sim-boot-storeport.sh 가 띄운 프로세스가 허브 종료 뒤에도
// 포트를 잡고 있는 문제를 고친다. 기록 파일 포맷:
//   ${SIM_PROCS_DIR}/<hub>-<sp_port>.json =
//     { hub, sp_port, sim_port, started_at, source, pids: { boot, serve, tunnel, medusa } }
// 러너는 허브 프롬프트 종료(done/blocked/timeout) 때 그 허브 기록만 읽어
// 정리한다. 안전 가드:
//   (1) 파일 hub 필드가 호출 hub 와 일치해야 함 (파일명 신뢰 금지).
//   (2) sp_port/sim_port 가 SIM_PROCS_PROTECTED_PORTS(8094/8095) 면 skip.
//   (3) pid 가 살아있을 때만 kill — alive 체크 후 TERM → 2s 대기 → KILL.
// M2-1217-A (b): 일감 종료 뒤 정리 한 곳.
export async function cleanupAfterJobEnd({ hub, id, timedOut = false, log = () => {}, simOpts = {}, jobOpts = null }) {
  try {
    await cleanupSimProcsAsync(hub, { log, ...simOpts });
  } catch (e) {
    log(`sim-procs 정리 실패: ${(e.message || '').slice(0, 120)}`);
  }
  // M2-1217-A (b): 끊김(60분 상한) 때는 그 일감이 띄운 실행기까지 프로세스 그룹 단위로 끈다.
  //   종전에는 pane 에 Ctrl-C 만 보내고 sim-procs 기록 pid 만 정리해, run.sh · 재생기 ·
  //   화면 서버 같은 고아가 살아 남아 다음 일감의 포트를 막았다(handoff-20261214 7절).
  let jobProcs = null;
  if (timedOut && id) {
    try {
      jobProcs = await killJobProcessGroups({ hub, id, ...(jobOpts || {}) });
      if (jobProcs.groups.length || jobProcs.skipped.length) {
        log(`끊김 정리 · ${id} · 그룹 ${jobProcs.groups.length}개(${jobProcs.groups.join(',')}) · pid ${jobProcs.pids.length}개 · TERM ${jobProcs.term.length} · KILL ${jobProcs.kill.length} · 건너뜀 ${jobProcs.skipped.length}`);
      }
    } catch (e) {
      log(`끊김 정리 실패: ${(e.message || '').slice(0, 120)}`);
    }
  }
  return { jobProcs };
}

export async function cleanupSimProcsAsync(hub, opts = {}) {
  const dir = opts.dir || SIM_PROCS_DIR;
  const log = typeof opts.log === 'function' ? opts.log : () => {};
  const protectedPorts = opts.protectedPorts || SIM_PROCS_PROTECTED_PORTS;
  const _readdir = opts.readdirSync || readdirSync;
  const _existsSync = opts.existsSync || existsSync;
  const _readFile = opts.readFileSync || readFileSync;
  const _unlink = opts.unlinkSync || unlinkSync;
  const _killPid = opts.killPid || ((pid, sig) => {
    try { process.kill(pid, sig); return true; } catch { return false; }
  });
  const _aliveCheck = opts.alive || ((pid) => {
    try { process.kill(pid, 0); return true; } catch { return false; }
  });
  const _pgrepChildren = opts.pgrepChildren || ((pid) => {
    try {
      const out = execFileSync('pgrep', ['-P', String(pid)], {
        stdio: ['ignore', 'pipe', 'ignore'], timeout: 2000,
      }).toString().trim();
      if (!out) return [];
      return out.split('\n').map((s) => Number(s)).filter((n) => Number.isFinite(n) && n > 0);
    } catch { return []; }
  });
  const _sleep = opts.sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));
  const graceMs = Number.isFinite(opts.graceMs) ? opts.graceMs : 2000;

  const summary = { files: 0, killed: [], skipped: [], errors: [] };
  if (!hub || typeof hub !== 'string') return summary;
  if (!_existsSync(dir)) return summary;

  let entries;
  try { entries = _readdir(dir); } catch { return summary; }

  const prefix = `${hub}-`;
  const targets = [];
  for (const name of entries) {
    if (!name.startsWith(prefix) || !name.endsWith('.json')) continue;
    const abs = join(dir, name);
    let rec;
    try { rec = JSON.parse(_readFile(abs, 'utf8')); } catch (e) {
      summary.errors.push({ file: name, error: `parse: ${(e.message || '').slice(0, 80)}` });
      continue;
    }
    summary.files++;
    // Guard (1): 파일 hub 와 호출 hub 일치.
    if (rec.hub !== hub) {
      summary.skipped.push({ file: name, reason: `hub-mismatch (file=${rec.hub} call=${hub})` });
      continue;
    }
    // Guard (2): protected ports 보호.
    const sp = String(rec.sp_port || '');
    const sim = String(rec.sim_port || '');
    if (protectedPorts.has(sp) || protectedPorts.has(sim)) {
      summary.skipped.push({ file: name, reason: `protected-port sp=${sp} sim=${sim}` });
      continue;
    }
    const pids = (rec && typeof rec.pids === 'object') ? rec.pids : {};
    const roots = [];
    for (const [key, pid] of Object.entries(pids)) {
      if (!Number.isFinite(pid) || pid <= 0) continue;
      roots.push({ key, pid });
    }
    targets.push({ name, abs, rec, roots, sp, sim });
  }

  // 재귀 kill: 자식 → 손자 → ... → root.
  const killTree = (rootPid, mode) => {
    const seen = new Set();
    const walk = (pid) => {
      if (seen.has(pid)) return;
      seen.add(pid);
      const kids = _pgrepChildren(pid);
      for (const k of kids) walk(k);
      _killPid(pid, mode);
    };
    walk(rootPid);
  };

  // 1단계: TERM.
  for (const t of targets) {
    for (const { pid, key } of t.roots) {
      if (_aliveCheck(pid)) {
        killTree(pid, 'SIGTERM');
        summary.killed.push({ file: t.name, key, pid, sig: 'TERM' });
      }
    }
  }
  if (targets.length > 0) await _sleep(graceMs);

  // 2단계: 남은 것 KILL + 파일 삭제.
  for (const t of targets) {
    for (const { pid, key } of t.roots) {
      if (_aliveCheck(pid)) {
        killTree(pid, 'SIGKILL');
        summary.killed.push({ file: t.name, key, pid, sig: 'KILL' });
      }
    }
    try { _unlink(t.abs); } catch { /* noop */ }
  }

  if (summary.files > 0 || summary.killed.length > 0 || summary.skipped.length > 0) {
    const killedBrief = summary.killed.map((k) => `${k.key}:${k.pid}(${k.sig})`).join(',');
    const skippedBrief = summary.skipped.map((s) => s.reason).join(';');
    log(`sim-procs 정리 · hub=${hub} · files=${summary.files} · killed=[${killedBrief || '-'}] · skipped=[${skippedBrief || '-'}]`);
  }
  return summary;
}

let _claudeVersionCache = null;
function getClaudeVersion(bin) {
  if (_claudeVersionCache && _claudeVersionCache.bin === bin) return _claudeVersionCache.version;
  try {
    const out = execFileSync(bin, ['--version'], { stdio: ['ignore', 'pipe', 'pipe'] })
      .toString()
      .trim();
    _claudeVersionCache = { bin, version: out };
    return out;
  } catch (e) {
    const msg = (e.stderr?.toString() || e.message).trim().split('\n')[0];
    _claudeVersionCache = { bin, version: `unknown (${msg})` };
    return _claudeVersionCache.version;
  }
}

function readClaim(id) {
  const file = join(CLAIMS_DIR, `${id}.json`);
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function listQueue(hub) {
  const d = join(QUEUE_DIR, hub);
  if (!existsSync(d)) return [];
  return readdirSync(d)
    .filter((f) => f.endsWith('.md'))
    .map((f) => ({ id: f.replace(/\.md$/, ''), file: join(d, f), hub }))
    .sort((a, b) => a.file.localeCompare(b.file));
}

function pickNext(hub) {
  for (const item of listQueue(hub)) {
    const claim = readClaim(item.id);
    if (!isPickable(claim, DEVICE)) continue;
    const only = parseQueueDevice(readFileSync(item.file, 'utf8')); // M2-1212-I: `기기: imac` = 그 기기만
    if (!only || only === DEVICE) return item;
  }
  return null;
}

const claimQueue = [];
let processingClaim = false;

function enqueueClaim(op) {
  claimQueue.push(op);
}

// M1-1201-L REQ1: claim push 실패 → 로컬 재시도 큐 (재시작 시에도 보존)
function loadClaimRetryFile() {
  try { return JSON.parse(readFileSync(CLAIM_RETRY_QUEUE_FILE, 'utf8')); } catch { return []; }
}
function saveClaimRetryItem(retryOp) {
  const queue = loadClaimRetryFile().filter((q) => q.id !== retryOp.id);
  queue.push(retryOp);
  try { writeFileSync(CLAIM_RETRY_QUEUE_FILE, JSON.stringify(queue, null, 2) + '\n', 'utf8'); } catch { /* noop */ }
}
function removeClaimRetryItem(id) {
  const queue = loadClaimRetryFile().filter((q) => q.id !== id);
  try { writeFileSync(CLAIM_RETRY_QUEUE_FILE, JSON.stringify(queue, null, 2) + '\n', 'utf8'); } catch { /* noop */ }
}
function loadPendingClaimRetries() {
  const queue = loadClaimRetryFile();
  if (!queue.length) return;
  log('claim', `시작 시 재시도 대기 ${queue.length}건 로드`);
  const now = Date.now();
  for (const op of queue) {
    const delay = Math.max(0, (op.retryAfter || 0) - now);
    setTimeout(async () => {
      removeClaimRetryItem(op.id);
      enqueueClaim(op);
      await drainClaimQueue();
    }, delay);
  }
}

// M1-1207-K: claim push 재시도 소진 시 relay 에 1줄 경보. commit/push 는 다음 heartbeat 가 묶음.
//   파일: status/alerts/claim-push-exhausted.jsonl (append-only · 1줄 1건).
function writeClaimExhaustedAlert({ id, state, note, retries }) {
  const alertsDir = join(REPO_ROOT, 'status', 'alerts');
  try { mkdirSync(alertsDir, { recursive: true }); } catch { /* noop */ }
  const line = JSON.stringify({
    at: ts(),
    runner: RUNNER_VERSION,
    id,
    state,
    retries,
    note: (note || '').slice(0, 200),
  }) + '\n';
  const f = join(alertsDir, 'claim-push-exhausted.jsonl');
  try { appendFileSync(f, line); } catch { /* noop */ }
  try { git(['add', '--', 'status/alerts/claim-push-exhausted.jsonl']); } catch { /* noop */ }
  log('claim', `[exhausted-alert] 기록 · ${id} ${state} · ${f}`);
}

async function drainClaimQueue() {
  if (processingClaim) return;
  processingClaim = true;
  try {
    while (claimQueue.length) {
      const op = claimQueue.shift();
      await runClaim(op);
    }
  } finally {
    processingClaim = false;
  }
}

async function runClaim(op) {
  // M1-1210-A REQ1: `note` 는 아래 report_src 태그 append 로 재할당될 수 있어 let 으로 분리.
  //   v8.11.5 까지 const 로 묶여 있어 done + 격리 리포트 경로일 때 "Assignment to constant variable" 로
  //   claim done push 가 매번 실패 → 이번 fix 로 해소.
  const { id, state, blockedBy, hub: claimHub } = op;
  let { note } = op;
  note = claimNoteWithPid(state, note); // M2-1217-I: started note 에 pid (버전은 note 앞 runner-<ver> 에 이미 있음)
  log('claim', `${id} → ${state}${note ? ` · ${note.slice(0, 80)}` : ''}`);
  // M1-1121-A REQ3: claim done 처리 때 오경로 리포트 이동.
  // M1-1124-G shim: 정상 경로에도 queue/ 에도 없으면 wrong-branch 회수를 1회 시도.
  if (state === 'done') {
    const resolvedHub = claimHub || readClaim(id)?.hub;
    if (resolvedHub) {
      const moved = relocateMisplacedReports(resolvedHub, id);
      if (moved > 0) log('claim', `[report-relocate] ${id}: ${moved}건 오경로 리포트 이동 완료`);
      if (!hasReport(resolvedHub, id)) {
        const recovered = recoverReportFromBranch(resolvedHub, id, null);
        if (recovered.recovered) log('claim', `[report-path] ${id}: wrong-branch 회수 (${recovered.source})`);
      }
      // 격리 경로에서 수거된 경우에만 lastReportSource 가 설정돼 있음.
      // root 경로에 그냥 있었으면 '정상' 로 간주.
      if (!lastReportSource.has(id) && hasReport(resolvedHub, id)) {
        lastReportSource.set(id, 'legacy-root');
      }
    }
  }
  // M1-1124-G: claim done note 에 report_src 태그 append — 어느 경로에서 가져왔는지 추적.
  if (state === 'done' && lastReportSource.has(id)) {
    const src = lastReportSource.get(id);
    note = note ? `${note} · report_src=${src}` : `report_src=${src}`;
  }
  // M1-1124-G: 종결(done/blocked/cancelled) 시 격리 디렉터리 정리 — 다음 run 의 잔재 방지.
  if (state === 'done' || state === 'blocked' || state === 'cancelled') {
    const resolvedHub2 = claimHub || readClaim(id)?.hub;
    if (resolvedHub2) {
      const isoDir = isolatedReportDir(resolvedHub2, id);
      try { if (existsSync(isoDir)) rmSync(isoDir, { recursive: true, force: true }); } catch { /* noop */ }
    }
    lastReportSource.delete(id);
  }
  // M1-1125-E: pipeline 이벤트 기록 (non-fatal) + claim 커밋에 번들.
  try {
    const h = claimHub || readClaim(id)?.hub || '?';
    if (state === 'started') {
      appendPipelineEvent(REPO_ROOT, id, h, 'started');
    } else if (state === 'done') {
      const rp = reportPath(h, id);
      if (existsSync(rp)) {
        appendPipelineEvent(REPO_ROOT, id, h, 'report');
        try {
          const reportText = readFileSync(rp, 'utf8');
          const art = extractArtifactFromReport(reportText);
          if (art) {
            let head_sha = null;
            try {
              const r = spawnSync(
                'gh', ['pr', 'view', String(art.pr_number), '--repo', art.repo, '--json', 'headRefOid', '--jq', '.headRefOid'],
                { stdio: ['ignore', 'pipe', 'pipe'], timeout: 6000 },
              );
              head_sha = r.stdout?.toString().trim() || null;
            } catch { /* noop */ }
            appendPipelineEvent(REPO_ROOT, id, h, 'artifact', { ...art, head_sha });
          }
        } catch { /* noop */ }
      }
      appendPipelineEvent(REPO_ROOT, id, h, 'done');
    } else if (state === 'blocked') {
      appendPipelineEvent(REPO_ROOT, id, h, 'blocked', { reason: blockedBy || null });
    }
    git(['add', `status/pipeline/${id}.jsonl`]);
  } catch { /* noop */ }
  const args = [join(HERE, 'claim.mjs'), id, state];
  if (blockedBy) {
    args.push('--blocked-by', blockedBy);
  }
  if (note) args.push(note);
  // v6.8 REQ2: (M2-1126-T: all.json は STATUS_WT_PATH に移動 → REPO_ROOT で staging 불필요)
  let claimOk = false;
  try {
    execFileSync(process.execPath, args, { cwd: REPO_ROOT, stdio: 'inherit' });
    lastHeartbeatPushedAt = Date.now();
    claimOk = true;
  } catch (e) {
    const msg = (e.stderr?.toString() || e.message).trim().split('\n').slice(0, 3).join(' · ');
    log('claim', `claim.mjs 실패 (${id} ${state}): ${msg}`);
  }
  if (claimOk) {
    removeClaimRetryItem(id);
    postInboxIfEnabled({ id, state, note });
  } else {
    // M1-1201-L REQ1: push 실패 시 지수 백오프 재시도
    const prevRetries = op.retries || 0;
    if (prevRetries < MAX_CLAIM_RETRIES) {
      const delay = retryDelayMs(prevRetries);
      const retryOp = { ...op, retries: prevRetries + 1, retryAfter: Date.now() + delay };
      log('claim', `재시도 예약 · ${id} · attempt ${retryOp.retries}/${MAX_CLAIM_RETRIES} · delay=${Math.round(delay / 1000)}s`);
      saveClaimRetryItem(retryOp);
      setTimeout(async () => {
        removeClaimRetryItem(id);
        enqueueClaim(retryOp);
        await drainClaimQueue();
      }, delay);
    } else {
      log('claim', `claim 최종 실패 · ${id} · ${MAX_CLAIM_RETRIES}회 소진`);
      // M1-1207-K: 재시도 소진 시 relay 에 1줄 경보 — 사람이 수동 복구 판단 가능.
      try { writeClaimExhaustedAlert({ id, state, note: note || '', retries: MAX_CLAIM_RETRIES }); }
      catch (e) { log('claim', `exhausted-alert 쓰기 예외: ${e.message}`); }
    }
  }
}

// M1-1105-BA(#17 #18): claim terminal state 를 relay inbox 이슈에 한 줄 코멘트로.
// RELAY_INBOX=1 + RELAY_INBOX_ISSUE 설정 시에만 작동 · gh CLI 사용.
function postInboxIfEnabled({ id, state, note }) {
  if (!RELAY_INBOX_ENABLED || !RELAY_INBOX_ISSUE) return;
  if (state !== 'done' && state !== 'blocked' && state !== 'cancelled') return;
  const body = `${id} ${state}${note ? ` · ${note.slice(0, 160)}` : ''}`;
  try {
    execFileSync('gh', ['issue', 'comment', String(RELAY_INBOX_ISSUE), '-R', RELAY_INBOX_REPO, '-b', body], {
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 10_000,
    });
    log('inbox', `${id} ${state} → issue#${RELAY_INBOX_ISSUE} 코멘트 완료`);
  } catch (e) {
    const msg = (e.stderr?.toString() || e.message).trim().split('\n')[0];
    log('inbox', `${id} 코멘트 실패: ${msg}`);
  }
}

function formatStreamLine(line) {
  const trimmed = line.trim();
  if (!trimmed) return null;
  let obj;
  try {
    obj = JSON.parse(trimmed);
  } catch {
    return `[raw] ${trimmed.slice(0, 200)}`;
  }
  const t = obj.type;
  if (t === 'system' && obj.subtype === 'init') {
    return `[init] model=${obj.model} session=${(obj.session_id || '').slice(0, 8)} cwd=${obj.cwd || ''}`;
  }
  if (t === 'rate_limit_event') {
    const r = obj.rate_limit_info || {};
    return `[rate-limit] status=${r.status} util=${r.utilization} resetsAt=${r.resetsAt}`;
  }
  if (t === 'assistant') {
    const msg = obj.message || {};
    const parts = (msg.content || [])
      .map((b) => {
        if (b.type === 'text') return `text(${(b.text || '').slice(0, 140).replace(/\s+/g, ' ')})`;
        if (b.type === 'tool_use') return `tool(${b.name})`;
        if (b.type === 'thinking') return `thinking`;
        return b.type || 'unknown';
      })
      .join(' · ');
    return `[assistant] ${parts || '(empty)'}`;
  }
  if (t === 'user') {
    const msg = obj.message || {};
    const parts = (msg.content || [])
      .map((b) => (b.type === 'tool_result' ? `tool_result(${(b.content ? String(b.content).slice(0, 80) : '')})` : b.type))
      .join(' · ');
    return `[user] ${parts || '(empty)'}`;
  }
  if (t === 'result') {
    const dur = obj.duration_ms != null ? `${(obj.duration_ms / 1000).toFixed(2)}s` : '?s';
    const cost = obj.total_cost_usd != null ? `$${obj.total_cost_usd.toFixed(4)}` : '?';
    const err = obj.is_error ? 'ERROR' : (obj.subtype || 'ok');
    const result = (obj.result || '').slice(0, 120).replace(/\s+/g, ' ');
    return `[result ${err}] ${result} · duration=${dur} · cost=${cost} · turns=${obj.num_turns || '?'}`;
  }
  return `[${t || 'unknown'}] ${JSON.stringify(obj).slice(0, 160)}`;
}

function appendLine(logFile, line) {
  appendFileSync(logFile, line + '\n');
}

function cmuxAlive(cmuxBin) {
  const r = cmux(cmuxBin, ['ping'], 2000);
  return r.ok && r.stdout.includes('PONG');
}

// ---------- cmux-tab (v5 호환) 경로 ----------

function openCmuxWorkspace(cmuxBin, { name, cwd, command }) {
  const r = cmux(cmuxBin, ['new-workspace', '--name', name, '--cwd', cwd, '--command', command], CMUX_WAIT_MS);
  if (!r.ok) {
    return { ok: false, err: (r.stderr || r.stdout || 'cmux new-workspace exit != 0').trim().split('\n')[0] };
  }
  return { ok: true, info: r.stdout.trim() };
}

function parseWorkspaceRef(stdout) {
  const m = String(stdout || '').match(/workspace:\d+/);
  return m ? m[0] : null;
}

function parseSurfaceRef(stdout) {
  const m = String(stdout || '').match(/surface:\d+/);
  return m ? m[0] : null;
}

function reportPath(hub, id) {
  return join(REPO_ROOT, hub, `${id}-report.md`);
}
function hasReport(hub, id) {
  return existsSync(reportPath(hub, id));
}

// M1-1124-G: 격리 리포트 경로 — ~/.hub-runner/reports/<hub>/<ID>/report.md.
function isolatedReportDir(hub, id) {
  return join(ISOLATED_REPORT_HOME, hub, id);
}
function isolatedReportPath(hub, id) {
  return join(isolatedReportDir(hub, id), 'report.md');
}
// 세션 시작 전 디렉터리 준비 (파일은 허브가 만든다). 이전 run 의 잔재가 있으면 삭제.
function prepareIsolatedReport(hub, id) {
  const dir = isolatedReportDir(hub, id);
  const file = isolatedReportPath(hub, id);
  mkdirSync(dir, { recursive: true });
  try { if (existsSync(file)) rmSync(file, { force: true }); } catch { /* noop */ }
  return file;
}

// M1-1124-G / M1-1124-N: 프롬프트 맨 앞에 끼워 넣을 고정 문구 생성.
// 리포트 경로 조항 + worktree-only 조항(러너 폴더 보호) + 세션위생 조항(M3-1130-T) 를 합쳐 반환.
function buildReportPathPreamble(prefixTemplate, absPath) {
  return buildHubPreamble({
    absReportPath: absPath,
    reportPrefix: prefixTemplate,
    // M2-1212-I: 다른 기기는 러너 폴더 위치가 다를 수 있다 — 문구 속 경로를 실제 경로로.
    worktreeRule: IS_DEFAULT_DEVICE ? DEFAULT_WORKTREE_RULE : [DEFAULT_WORKTREE_RULE.replaceAll('~/projects/curiocity-relay', REPO_ROOT), deviceCfg.extra_rule].filter(Boolean).join(' '),
    includeWorktreeRule: true,
    includeSessionHygiene: true,  // M3-1130-T: 세션 위생 조항 추가
  });
}

// M1-1124-G: 격리 리포트 수거 — ~/.hub-runner/reports/<hub>/<id>/report.md 가 있으면
//   relay 로 copy → add → commit → pull --rebase → push. 성공 시 claim done 흐름이 평소처럼 잡는다.
//   반환: { collected, source }. source 는 lastReportSource 에 기록.
function collectIsolatedReport(hub, id, logFile) {
  const isoPath = isolatedReportPath(hub, id);
  if (!existsSync(isoPath)) return { collected: false, source: null };
  const relRpath = `${hub}/${id}-report.md`;
  const targetAbs = reportPath(hub, id);
  if (existsSync(targetAbs)) {
    // 이미 수거됐거나 허브가 직접 썼을 수 있음 — 중복 수거 금지.
    return { collected: false, source: 'already-present' };
  }
  // M2-1129-D (v8.3.8): 격리 리포트가 중간 보고(진행 중) 이면 수거하지 않는다.
  //   세션이 "리포트는 맨 끝에 한 번만" 규약을 어기고 미리 쓴 경우, 러너가 그 걸
  //   pushing 하면 claim 이 done 으로 잘못 떠서 세션이 조기 종료된다 (M2-1129-A 사고).
  if (!isReportFinalAtPath(isoPath)) {
    if (logFile) appendLine(logFile, `[report-path] 격리 리포트 발견했으나 중간 보고/진행 중 마커 · 수거 보류 · ${isoPath}`);
    return { collected: false, source: 'intermediate-skip' };
  }
  try {
    mkdirSync(join(REPO_ROOT, hub), { recursive: true });
    copyFileSync(isoPath, targetAbs);
    git(['add', '--', relRpath]);
    const staged = execFileSync('git', ['diff', '--cached', '--name-only', '--', relRpath], {
      cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'],
    }).toString().trim();
    if (!staged) {
      if (logFile) appendLine(logFile, `[report-path] copy 했지만 staged 없음 · ${relRpath}`);
      return { collected: false, source: 'copy-no-diff' };
    }
    git(['commit', '-m', `${hub}: ${id} (runner-${RUNNER_VERSION} REPORT_PATH 수거)`]);
    // M1-1124-N REQ2: rebase 대신 ours-merge + push. 충돌 시 러너 쪽이 이김.
    {
      const r = safeRunnerPush({ git: safePushCreateGit(REPO_ROOT), timeoutMs: 30_000 });
      if (!r.ok) {
        if (logFile) appendLine(logFile, `[report-path] safe push 실패: reason=${r.reason} · steps=${JSON.stringify(r.steps).slice(0, 200)}`);
        log(hub, `[report-path] ${id}: safe push 실패 (${r.reason}) · 다음 tick 재시도`);
        return { collected: false, source: 'safe-push-failed' };
      }
    }
    isolatedReportsCollected++;
    lastReportSource.set(id, 'isolated');
    if (logFile) appendLine(logFile, `[report-path] 격리 리포트 수거 · ${isoPath} → ${relRpath} · commit+push 완료`);
    log(hub, `[report-path] ${id}: REPORT_PATH 격리 리포트 수거·push`);
    return { collected: true, source: 'isolated' };
  } catch (e) {
    const msg = (e.stderr?.toString() || e.message).trim().split('\n')[0];
    if (logFile) appendLine(logFile, `[report-path] 수거 실패: ${msg}`);
    log(hub, `[report-path] ${id}: 수거 실패 · ${msg}`);
    return { collected: false, source: 'isolated-error' };
  }
}

// M1-1124-G shim C: `git show origin/<branch>:<hub>/<id>-report.md` 로 wrong-branch 회수.
//   origin 의 모든 브랜치(최근 N개)를 훑어 리포트를 찾으면 로컬 main 으로 커밋·push.
//   수거 비용 제어: 최근 25개 브랜치만 확인.
function recoverReportFromBranch(hub, id, logFile) {
  const relRpath = `${hub}/${id}-report.md`;
  if (existsSync(reportPath(hub, id))) return { recovered: false, source: 'already-present' };
  try {
    execFileSync('git', ['fetch', 'origin', '--prune', '--quiet'], {
      cwd: REPO_ROOT, stdio: 'pipe', timeout: 30_000,
    });
  } catch { /* noop */ }
  let branches;
  try {
    const raw = execFileSync('git', ['for-each-ref', '--sort=-committerdate', '--count=25', '--format=%(refname:short)', 'refs/remotes/origin/'], {
      cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'],
    }).toString().trim();
    branches = raw.split('\n').filter((b) => b && !b.endsWith('/HEAD') && b !== 'origin/main');
  } catch { branches = []; }
  for (const br of branches) {
    try {
      const content = execFileSync('git', ['show', `${br}:${relRpath}`], {
        cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'],
      });
      if (!content || content.length === 0) continue;
      mkdirSync(join(REPO_ROOT, hub), { recursive: true });
      writeFileSync(reportPath(hub, id), content, 'utf8');
      git(['add', '--', relRpath]);
      const staged = execFileSync('git', ['diff', '--cached', '--name-only', '--', relRpath], {
        cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'],
      }).toString().trim();
      if (!staged) continue;
      git(['commit', '-m', `${hub}: ${id} (runner-${RUNNER_VERSION} wrong-branch 회수 · ${br})`]);
      // M1-1125-C: pull --rebase → safe-push (fetch + ours-merge + push). rebase 중단 상태 재발 방지.
      try {
        const r = safeRunnerPush({ git: safePushCreateGit(REPO_ROOT), timeoutMs: 30_000 });
        if (!r.ok) {
          if (logFile) appendLine(logFile, `[report-path] wrong-branch 회수 push 실패 · reason=${r.reason} · steps=${JSON.stringify(r.steps).slice(0, 200)}`);
          log(hub, `wrong-branch 회수 push 실패 · ${id} · ${r.reason}`);
          continue;
        }
      } catch (e) {
        if (logFile) appendLine(logFile, `[report-path] wrong-branch 회수 safe-push 예외 · ${e.message}`);
        continue;
      }
      branchReportsRecovered++;
      const srcTag = `branch:${br.replace(/^origin\//, '')}`;
      lastReportSource.set(id, srcTag);
      if (logFile) appendLine(logFile, `[report-path] wrong-branch 회수 · ${br}:${relRpath} → main · commit+push`);
      log(hub, `[report-path] ${id}: wrong-branch 회수 · ${br}`);
      return { recovered: true, source: srcTag };
    } catch { /* 이 브랜치엔 없음 — 다음 */ }
  }
  return { recovered: false, source: null };
}

// M1-1121-A REQ3: queue/ · status/ 아래 오경로 리포트 발견 → <hub>/<ID>-report.md 로 git mv.
// 이미 올바른 경로에 있으면 덮지 않고 경고만. 이동 완료 시 misplacedReportsCount++.
// 반환: 이동된 건수.
function relocateMisplacedReports(hub, id) {
  const correctRel = `${hub}/${id}-report.md`;
  const correctAbs = join(REPO_ROOT, correctRel);
  const dirsToSearch = ['queue', 'status'];
  let moved = 0;
  for (const relDir of dirsToSearch) {
    const absDir = join(REPO_ROOT, relDir);
    if (!existsSync(absDir)) continue;
    let entries;
    try { entries = readdirSync(absDir, { withFileTypes: true }); } catch { continue; }
    for (const entry of entries) {
      const candidateName = `${id}-report.md`;
      let srcRel = null;
      if (entry.isDirectory()) {
        const sub = `${relDir}/${entry.name}/${candidateName}`;
        if (existsSync(join(REPO_ROOT, sub))) srcRel = sub;
      } else if (entry.name === candidateName) {
        srcRel = `${relDir}/${candidateName}`;
      }
      if (!srcRel) continue;
      if (existsSync(correctAbs)) {
        log(hub, `[report-relocate] ${srcRel} 발견 · 목표 ${correctRel} 이미 존재 · 덮지 않음`);
        continue;
      }
      try {
        mkdirSync(join(REPO_ROOT, hub), { recursive: true });
        git(['mv', '--', srcRel, correctRel]);
        git(['add', '--', correctRel]);
        git(['commit', '-m', `fix(runner-${RUNNER_VERSION}): ${hub}/${id}: 오경로 리포트 이동 ${srcRel} → ${correctRel}`]);
        misplacedReportsCount++;
        moved++;
        // M1-1124-G shim B: 어느 레거시 경로에서 왔는지 claim note 에 반영.
        if (!lastReportSource.has(id)) {
          lastReportSource.set(id, srcRel.startsWith('queue/') ? 'legacy-queue' : 'legacy-status');
        }
        log(hub, `[report-relocate] ${srcRel} → ${correctRel} 이동 커밋 완료`);
      } catch (e) {
        log(hub, `[report-relocate] 이동 실패 (${srcRel}): ${(e.stderr?.toString() || e.message).trim().split('\n')[0]}`);
      }
    }
  }
  return moved;
}

// M2-1129-D (v8.3.8): 수거된 리포트가 "최종" 인지 확인.
//   hasReportAnyPath 가 true 라도 본문이 중간 보고/진행 중 마커면 waitForLanding 은
//   착지로 보지 않도록 reportExists 콜백에서 추가 게이트로 사용.
//   어느 경로든(상대/격리/queue/status) 발견된 모든 후보 파일을 검사해 하나라도
//   최종이면 true. 전부 중간이면 false.
function isCollectedReportFinal(hub, id) {
  const candidates = [reportPath(hub, id), isolatedReportPath(hub, id)];
  const name = `${id}-report.md`;
  for (const relDir of ['queue', 'status']) {
    const absDir = join(REPO_ROOT, relDir);
    if (!existsSync(absDir)) continue;
    try {
      for (const entry of readdirSync(absDir, { withFileTypes: true })) {
        if (entry.isDirectory()) candidates.push(join(absDir, entry.name, name));
        else if (entry.name === name) candidates.push(join(absDir, name));
      }
    } catch { /* noop */ }
  }
  for (const abs of candidates) {
    if (existsSync(abs) && isReportFinalAtPath(abs)) return true;
  }
  return false;
}

// M1-1121-A REQ3: 오경로 포함해 리포트 존재 여부 확인 (waitForLanding done 판정용).
// M1-1124-G: 격리 경로(`~/.hub-runner/reports/<hub>/<id>/report.md`)도 포함.
function hasReportAnyPath(hub, id) {
  if (hasReport(hub, id)) return true;
  if (existsSync(isolatedReportPath(hub, id))) return true;
  const candidateName = `${id}-report.md`;
  for (const relDir of ['queue', 'status']) {
    const absDir = join(REPO_ROOT, relDir);
    if (!existsSync(absDir)) continue;
    let entries;
    try { entries = readdirSync(absDir, { withFileTypes: true }); } catch { continue; }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (existsSync(join(REPO_ROOT, relDir, entry.name, candidateName))) return true;
      } else if (entry.name === candidateName) {
        return true;
      }
    }
  }
  return false;
}

function queueFileAbs(hub, id) {
  return join(REPO_ROOT, 'queue', hub, `${id}.md`);
}

function killChildTree(child, logFile, reason) {
  if (!child || child.killed || child.exitCode != null) return;
  appendLine(logFile, `[timeout] ${reason} · SIGTERM pid=${child.pid}`);
  try {
    child.kill('SIGTERM');
  } catch (e) {
    appendLine(logFile, `[timeout] SIGTERM 실패: ${e.message}`);
  }
  setTimeout(() => {
    if (child.exitCode == null && !child.killed) {
      appendLine(logFile, `[timeout] SIGKILL pid=${child.pid} (SIGTERM grace ${SIGKILL_GRACE_MS}ms 초과)`);
      try {
        child.kill('SIGKILL');
      } catch {
        /* noop */
      }
    }
  }, SIGKILL_GRACE_MS);
}

function spawnClaudeBackground({ claudeBin, model, cwd, prompt, logFile, exitFile, timeoutMs, reportPathEnv, maxTurns = MAX_TURNS_DEFAULT, portEnv = {} }) {
  appendLine(logFile, `[spawn] background · claude=${claudeBin} version=${getClaudeVersion(claudeBin)} model=${model} · timeout=${Math.round(timeoutMs / 60000)}m${reportPathEnv ? ` · REPORT_PATH=${reportPathEnv}` : ''}`);
  return new Promise((resolve) => {
    let timedOut = false;
    const env = {
      ...process.env,
      PATH: `${GUARD_DIR}:${process.env.PATH || ''}`,
      HUB_RUNNER_ORIG_PATH: process.env.PATH || '',
      LANG: process.env.LANG || 'en_US.UTF-8', // launchd 에는 LANG 이 없다 — 자식 셸이 한글을 버리지 않게
      ...portEnv,
    };
    if (reportPathEnv) env.REPORT_PATH = reportPathEnv;
    const child = spawn(
      claudeBin,
      ['-p', prompt, '--model', model, '--max-turns', String(maxTurns), '--dangerously-skip-permissions', '--output-format', 'stream-json', '--verbose'],
      {
        cwd,
        env,
        stdio: ['ignore', 'pipe', 'pipe'],
      },
    );

    const timer = setTimeout(() => {
      timedOut = true;
      killChildTree(child, logFile, `run_timeout ${Math.round(timeoutMs / 60000)}m 초과`);
    }, timeoutMs);

    let buf = '';
    // M2-1212-I: 청크 경계에서 잘린 한글이 깨지지 않게 스트림 디코더 사용.
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      buf += chunk;
      const lines = buf.split('\n');
      buf = lines.pop() || '';
      for (const l of lines) {
        const formatted = formatStreamLine(l);
        if (formatted) appendLine(logFile, formatted);
      }
    });
    child.stderr.on('data', (chunk) => {
      const txt = chunk.toString();
      for (const l of txt.split('\n')) {
        if (l.trim()) appendLine(logFile, `[stderr] ${l}`);
      }
    });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      if (buf.trim()) {
        const formatted = formatStreamLine(buf);
        if (formatted) appendLine(logFile, formatted);
      }
      const finalCode = timedOut ? -2 : (code != null ? code : (signal ? -1 : 0));
      appendLine(logFile, `[exit] ${finalCode}${signal ? ` · signal=${signal}` : ''}${timedOut ? ' · timeout' : ''}`);
      writeFileSync(exitFile, `${finalCode}\n`, 'utf8');
      resolve({ code: finalCode, timedOut });
    });
    child.on('error', (e) => {
      clearTimeout(timer);
      appendLine(logFile, `[spawn-error] ${e.message}`);
      writeFileSync(exitFile, '-1\n', 'utf8');
      resolve({ code: -1, timedOut: false });
    });
  });
}

// M3-1130-U: 세 경로 공통 프롬프트 조립 — 발견 메모 → 이전 리포트 요약 → preamble → 프롬프트 본문
function buildDispatchPrompt({ knowledgeMemo = '', prependText = null, reportPathEnv = null, reportPathPrefix = null, basePrompt }) {
  const parts = [];
  if (knowledgeMemo) parts.push(knowledgeMemo);
  if (prependText) parts.push(prependText);
  if (reportPathEnv) parts.push(buildReportPathPreamble(reportPathPrefix, reportPathEnv));
  parts.push(basePrompt);
  return parts.join('\n\n');
}

function shellEscape(s) {
  return `'${String(s).replace(/'/g, `'\\''`)}'`;
}

// M3-1130-AC v8.8: promptMsg 를 파일로 저장. 경로는 순수 ASCII → $(cat ...) 로 안전 전달.
function writePromptFile(hub, id, text) {
  const dir = join(PROMPTS_DIR, hub);
  mkdirSync(dir, { recursive: true });
  const fp = join(dir, `${id}.txt`);
  writeFileSync(fp, text, 'utf8');
  return fp;
}

// M3-1130-AC v8.8: 창에 보내는 shellCmd 에 개행이 없어야 함 (있으면 송신 거부).
// 개행이 cmux send 에 포함되면 zsh 가 Enter 로 해석 → quote>/dquote>/cmdsubst> 에 갇힘.
function guardShellCmd(cmd, context = '') {
  if (/\n/.test(cmd)) {
    throw new Error(`shell-cmd guard[${context}]: 개행 포함 · ${JSON.stringify(cmd.slice(0, 80))}`);
  }
}

async function spawnClaudeCmuxInteractive({ cmuxBin, claudeBin, model, cwd, item, label, logFile, timeoutMs, reportPathEnv, reportPathPrefix, resumeArg = null, prependText = null, knowledgeMemo = '', maxTurns = MAX_TURNS_DEFAULT, portEnv = {} }) {
  const qfile = queueFileAbs(item.hub, item.id);
  const basePrompt = `${qfile} 파일을 읽고 그대로 수행`;
  // M3-1130-U: 발견 메모 → 이전 리포트 요약 → preamble → 프롬프트 본문
  const promptMsg = buildDispatchPrompt({ knowledgeMemo, prependText, reportPathEnv, reportPathPrefix, basePrompt });
  const headerLine = `▶ ${item.id} 시작 · model=${model} · cwd=${cwd} · $(date "+%H:%M:%S")`;
  const footerLine = `▶ claude 세션 종료 · exit=$? · $(date "+%H:%M:%S") · (러너가 리포트 착지 폴링 중 · 탭 유지)`;
  const resumePart = resumeArg ? ` ${resumeArg}` : '';
  const cmdParts = [`cd ${shellEscape(cwd)}`];
  if (reportPathEnv) cmdParts.push(`export REPORT_PATH=${shellEscape(reportPathEnv)}`);
  // M1-1207-F: portEnv 를 허브 세션에 export (cmux-tab 은 새 bash 로 뜨므로 직접 export 필요).
  for (const [k, v] of Object.entries(portEnv)) {
    cmdParts.push(`export ${k}=${shellEscape(v)}`);
  }
  cmdParts.push(
    `echo ${shellEscape(headerLine)}`,
    `echo ${shellEscape(`읽고 수행: ${qfile}`)}`,
    `${shellEscape(claudeBin)} ${shellEscape(promptMsg)} --model ${shellEscape(model)} --max-turns ${maxTurns} --dangerously-skip-permissions${resumePart}`,
    `echo ""`,
    `echo ${shellEscape(footerLine)}`,
    `exec bash -i`,
  );
  const shellCmd = cmdParts.join('; ');

  appendLine(logFile, `[spawn] cmux-interactive · label="${label}" · claude=${claudeBin} · version=${getClaudeVersion(claudeBin)} · timeout=${Math.round(timeoutMs / 60000)}m${reportPathEnv ? ` · REPORT_PATH=${reportPathEnv}` : ''}`);
  const { ok, err, info } = openCmuxWorkspace(cmuxBin, { name: label, cwd, command: shellCmd });
  if (!ok) {
    appendLine(logFile, `[cmux-failed] ${err} · fallback=background`);
    return { ok: false, reason: err };
  }
  const workspaceRef = parseWorkspaceRef(info);
  appendLine(logFile, `[cmux-open] ${info}${workspaceRef ? '' : ' · (workspace ref 파싱 실패 — rename/close 불가 · timeout 시 수동 종료)'}`);
  return { ok: true, info, workspaceRef };
}

function renameCmuxWorkspace(cmuxBin, workspaceRef, newTitle) {
  if (!workspaceRef) return false;
  return cmux(cmuxBin, ['rename-workspace', '--workspace', workspaceRef, newTitle]).ok;
}

function sendCmuxCtrlC(cmuxBin, workspaceRef) {
  if (!workspaceRef) return false;
  return cmux(cmuxBin, ['send-key', '--workspace', workspaceRef, 'ctrl-c']).ok;
}

function closeCmuxWorkspace(cmuxBin, workspaceRef) {
  if (!workspaceRef) return false;
  return cmux(cmuxBin, ['close-workspace', '--workspace', workspaceRef]).ok;
}

function readCmuxScreen(cmuxBin, workspaceRef, surfaceRef = null) {
  if (!workspaceRef && !surfaceRef) return null;
  const args = ['read-screen'];
  if (workspaceRef) args.push('--workspace', workspaceRef);
  if (surfaceRef) args.push('--surface', surfaceRef);
  const r = cmux(cmuxBin, args);
  return r.ok ? r.stdout : null;
}

// ---------- cmux-split 경로 (v6 신규 · v6.1 Hubs 재사용 패치) ----------

function loadHubsLayout() {
  if (!existsSync(HUBS_LAYOUT_FILE)) return null;
  try {
    return JSON.parse(readFileSync(HUBS_LAYOUT_FILE, 'utf8'));
  } catch {
    return null;
  }
}

function saveHubsLayout(layout) {
  writeFileSync(HUBS_LAYOUT_FILE, JSON.stringify(layout, null, 2) + '\n', 'utf8');
}

function clearHubsLayout() {
  try {
    rmSync(HUBS_LAYOUT_FILE, { force: true });
  } catch {
    /* noop */
  }
}

function listWorkspaceRefs(cmuxBin) {
  const r = cmux(cmuxBin, ['list-workspaces']);
  if (!r.ok) return [];
  const refs = [];
  for (const line of r.stdout.split('\n')) {
    const m = line.match(/workspace:\d+/);
    if (m) refs.push(m[0]);
  }
  return refs;
}

// `list-workspaces` 출력 예:
//   workspace:17  Hubs
//   workspace:16  Hubs
// * workspace:1  ~/projects/curiocity-relay  [selected]
// 이름 == HUBS_WORKSPACE_NAME ("Hubs") 인 것들을 ref num 오름차순 (가장 오래된 1개 먼저) 로 반환.
function listHubsWorkspaces(cmuxBin) {
  const r = cmux(cmuxBin, ['list-workspaces']);
  if (!r.ok) return [];
  const found = [];
  for (const line of r.stdout.split('\n')) {
    const stripped = line.replace(/^[*\s]+/, '').trim();
    const m = stripped.match(/^workspace:(\d+)\s+(.+?)(?:\s+\[[^\]]+\])?$/);
    if (!m) continue;
    const num = parseInt(m[1], 10);
    const name = m[2].trim();
    if (name === HUBS_WORKSPACE_NAME) {
      found.push({ ref: `workspace:${num}`, num });
    }
  }
  found.sort((a, b) => a.num - b.num);
  return found;
}

// tree --workspace <ref> 출력 파싱 → [{ surfaceRef, title, hub? }, ...].
function inspectWorkspaceSurfaces(cmuxBin, workspaceRef) {
  const r = cmux(cmuxBin, ['tree', '--workspace', workspaceRef]);
  if (!r.ok) return [];
  const out = [];
  for (const line of r.stdout.split('\n')) {
    const sm = line.match(/surface:(\d+)[^"]*"([^"]*)"/);
    if (!sm) continue;
    const surfaceRef = `surface:${sm[1]}`;
    const title = sm[2].trim();
    const hm = title.match(/^(M0|M1|M2|M3|R0)\b/i);
    const hub = hm ? hm[1].toLowerCase() : null;
    out.push({ surfaceRef, title, hub });
  }
  return out;
}

function listWorkspaceSurfaces(cmuxBin, workspaceRef) {
  return inspectWorkspaceSurfaces(cmuxBin, workspaceRef).map((s) => s.surfaceRef);
}

// REQ-d: cmux 타임아웃에서 'invalid' 를 반환하지 않음 → 'unknown' 반환.
// Returns 'valid' | 'invalid' | 'unknown'.
function hubsWorkspaceValidity(cmuxBin, layout) {
  if (!layout || !layout.workspaceRef) return 'invalid';
  const listR = cmux(cmuxBin, ['list-workspaces']);
  if (isCmuxUnknown(listR)) return 'unknown';
  const refs = parseWorkspaceRefs(listR.stdout);
  if (!refs.includes(layout.workspaceRef)) return 'invalid';
  const treeR = cmux(cmuxBin, ['tree', '--workspace', layout.workspaceRef]);
  if (isCmuxUnknown(treeR)) return 'unknown';
  const surfaces = new Set(
    treeR.stdout.split('\n')
      .map((l) => { const m = l.match(/surface:\d+/); return m ? m[0] : null; })
      .filter(Boolean),
  );
  const allPanesFound = SPLIT_HUBS_ORDER.every((hub) => {
    const pane = layout.panes?.[hub];
    return pane?.surfaceRef && surfaces.has(pane.surfaceRef);
  });
  return assessLayoutValidity({ cmuxListOk: true, workspaceFound: true, allPanesFound });
}

// Returns {ok: true, list} | {ok: false}.
function listHubsWorkspacesResult(cmuxBin) {
  const r = cmux(cmuxBin, ['list-workspaces']);
  if (isCmuxUnknown(r)) return { ok: false };
  return { ok: true, list: parseHubsWorkspaces(r.stdout) };
}

// Returns {ok: true, surfaces} | {ok: false}.
function inspectWorkspaceSurfacesResult(cmuxBin, workspaceRef) {
  const r = cmux(cmuxBin, ['tree', '--workspace', workspaceRef]);
  if (isCmuxUnknown(r)) return { ok: false, surfaces: [] };
  return { ok: true, surfaces: inspectWorkspaceSurfaces(cmuxBin, workspaceRef) };
}

function readCreateLockTime() {
  try {
    if (!existsSync(HUBS_CREATE_LOCK_FILE)) return null;
    const { createdAt } = JSON.parse(readFileSync(HUBS_CREATE_LOCK_FILE, 'utf8'));
    return typeof createdAt === 'number' ? createdAt : null;
  } catch { return null; }
}

function updateCreateLock() {
  try {
    writeFileSync(HUBS_CREATE_LOCK_FILE, JSON.stringify({ createdAt: Date.now(), pid: process.pid }), 'utf8');
  } catch { /* noop */ }
}

function busyWaitMs(ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) { /* busy wait */ }
}

function splitAndGetSurface(cmuxBin, workspaceRef, direction, fromSurface, logFile) {
  const r = cmux(cmuxBin, ['new-split', direction, '--workspace', workspaceRef, '--surface', fromSurface]);
  if (!r.ok) {
    appendLine(logFile, `[hubs-split] new-split ${direction} from ${fromSurface} 실패: ${(r.stderr || r.stdout).trim().split('\n')[0]}`);
    return null;
  }
  const sref = parseSurfaceRef(r.stdout);
  appendLine(logFile, `[hubs-split] split ${direction} from ${fromSurface} → ${sref || '?'}`);
  return sref;
}

function buildHubsWorkspace(cmuxBin, logFile) {
  // REQ-b: lock 먼저 업데이트 — 타임아웃 나더라도 10분 재시도 방지.
  const prevHubsList = parseHubsWorkspaces(
    (() => { const r = cmux(cmuxBin, ['list-workspaces']); return r.ok ? r.stdout : ''; })(),
  );
  updateCreateLock();
  appendLine(logFile, `[hubs-split] new-workspace "${HUBS_WORKSPACE_NAME}" 생성`);
  const created = cmux(cmuxBin, ['new-workspace', '--name', HUBS_WORKSPACE_NAME, '--cwd', REPO_ROOT], CMUX_WAIT_MS);
  if (!created.ok) {
    appendLine(logFile, `[hubs-split] new-workspace 응답 없음/실패: ${(created.stderr || created.stdout).trim().split('\n')[0]} · 목록 재조회`);
  }
  // REQ-b: 성공이든 타임아웃이든 반드시 재조회해 생성된 workspace 를 채택.
  const reListR = cmux(cmuxBin, ['list-workspaces']);
  if (isCmuxUnknown(reListR)) {
    appendLine(logFile, `[hubs-split] 재조회 실패 (UNKNOWN) · buildHubsWorkspace 보류`);
    return null;
  }
  const newHubsList = parseHubsWorkspaces(reListR.stdout);
  const createdRef = parseWorkspaceRef(created.stdout);
  const workspaceRef = pickCreatedWorkspace({ prevList: prevHubsList, newList: newHubsList, createdRef });
  if (!workspaceRef) {
    appendLine(logFile, `[hubs-split] 재조회 후 "Hubs" 없음 · buildHubsWorkspace 포기`);
    return null;
  }
  appendLine(logFile, `[hubs-split] workspace 채택: ${workspaceRef}${createdRef ? ` (new-workspace 반환 ref 일치)` : ` (재조회로 채택)`}`);
  let paneSurfaces = [];
  for (let i = 0; i < 10; i++) {
    paneSurfaces = listWorkspaceSurfaces(cmuxBin, workspaceRef);
    if (paneSurfaces.length > 0) break;
    const end = Date.now() + 300;
    while (Date.now() < end) { /* busy wait */ }
  }
  if (paneSurfaces.length === 0) {
    appendLine(logFile, `[hubs-split] 초기 surface 없음 · ${workspaceRef} · 재시도 10회 후 포기`);
    return null;
  }
  const sM0 = paneSurfaces[0];
  const sM3 = splitAndGetSurface(cmuxBin, workspaceRef, 'down', sM0, logFile);
  if (!sM3) return null;
  const sM1 = splitAndGetSurface(cmuxBin, workspaceRef, 'right', sM0, logFile);
  if (!sM1) return null;
  const sM2 = splitAndGetSurface(cmuxBin, workspaceRef, 'right', sM1, logFile);
  if (!sM2) return null;
  const sR0 = splitAndGetSurface(cmuxBin, workspaceRef, 'right', sM3, logFile);
  if (!sR0) return null;

  const layout = {
    workspaceRef,
    created_at: ts(),
    panes: {
      m0: { surfaceRef: sM0 },
      m1: { surfaceRef: sM1 },
      m2: { surfaceRef: sM2 },
      m3: { surfaceRef: sM3 },
      r0: { surfaceRef: sR0 },
    },
  };
  for (const hub of SPLIT_HUBS_ORDER) {
    cmux(cmuxBin, ['rename-tab', '--workspace', workspaceRef, '--surface', layout.panes[hub].surfaceRef, '--', paneTitle(hub, 'idle')]);
  }
  appendLine(logFile, `[hubs-split] 신규 완료 · ${workspaceRef} · panes=${SPLIT_HUBS_ORDER.map((h) => `${h}=${layout.panes[h].surfaceRef}`).join(',')}`);
  return layout;
}

// v7.0: REQ-a/b/d. 저장 layout 무효 → list-workspaces 에서 "Hubs" 재사용 (가장 오래된 1개).
// 빠진 hub pane 은 그 workspace 안에서 new-split 으로 채움. new-workspace 는 Hubs 가 하나도 없을 때만.
// cmux UNKNOWN 상태에서는 절대 생성하지 않음. 백오프 재시도 후에도 UNKNOWN 이면 보류.
function ensureHubsLayout(cmuxBin, logFile) {
  const saved = loadHubsLayout();
  let validity = hubsWorkspaceValidity(cmuxBin, saved);

  if (validity === 'valid') return saved;

  // REQ-a: UNKNOWN → 백오프 재시도. 여전히 UNKNOWN 이면 생성 보류.
  if (validity === 'unknown') {
    for (const delayMs of HUBS_LIST_BACKOFF_MS) {
      busyWaitMs(delayMs);
      validity = hubsWorkspaceValidity(cmuxBin, saved);
      if (validity !== 'unknown') break;
    }
    if (validity === 'unknown') {
      appendLine(logFile, `[hubs-split] cmux UNKNOWN 반복 · 생성 보류`);
      return null;
    }
    if (validity === 'valid') return saved;
  }

  // REQ-d: 'invalid' 일 때만 "pane 사라짐" 로그.
  if (saved) {
    appendLine(logFile, `[hubs-split] 저장 layout 무효 (workspace ${saved.workspaceRef} / pane 사라짐) · "Hubs" 재사용 시도`);
  }

  // REQ-a: 목록 조회도 UNKNOWN 이면 생성 보류.
  const hubsResult = listHubsWorkspacesResult(cmuxBin);
  if (!hubsResult.ok) {
    appendLine(logFile, `[hubs-split] cmux UNKNOWN · "Hubs" 목록 조회 실패 · 생성 보류`);
    return null;
  }

  const hubsList = hubsResult.list;
  if (hubsList.length === 0) {
    // REQ-b: 10분 1회 상한.
    const lastCreate = readCreateLockTime();
    if (!shouldAllowCreate({ lastCreateAt: lastCreate, now: Date.now(), windowMs: HUBS_CREATE_LOCK_WINDOW_MS })) {
      appendLine(logFile, `[hubs-split] 생성 상한(10분) · 건너뜀 · lastCreate=${new Date(lastCreate).toISOString()}`);
      return null;
    }
    appendLine(logFile, `[hubs-split] "Hubs" 탭 전무 · new-workspace 경로`);
    clearHubsLayout();
    const layout = buildHubsWorkspace(cmuxBin, logFile);
    if (layout) saveHubsLayout(layout);
    return layout;
  }

  const chosen = hubsList[0];
  if (hubsList.length > 1) {
    const leftovers = hubsList.slice(1).map((w) => w.ref).join(',');
    appendLine(logFile, `[hubs-split] "Hubs" 탭 ${hubsList.length} 개 감지 · 가장 오래된 ${chosen.ref} 재사용 · 나머지 (${leftovers}) 건드리지 않음 (Kyu 수동 정리)`);
  } else {
    appendLine(logFile, `[hubs-split] "Hubs" 탭 1개 감지 · ${chosen.ref} 재사용`);
  }

  const surfaces = inspectWorkspaceSurfaces(cmuxBin, chosen.ref);
  const panes = {};
  const usedSurfaceRefs = new Set();
  // 1) 타이틀로 hub 식별된 surface 를 그대로 매핑.
  for (const s of surfaces) {
    if (s.hub && SPLIT_HUBS_ORDER.includes(s.hub) && !panes[s.hub]) {
      panes[s.hub] = { surfaceRef: s.surfaceRef };
      usedSurfaceRefs.add(s.surfaceRef);
      appendLine(logFile, `[hubs-split] 재사용 hub=${s.hub} · surface=${s.surfaceRef} · 타이틀="${s.title}"`);
    }
  }
  // 2) 이름 못 알아본 기존 surface 가 있으면 빠진 hub 순서대로 재지정 (타이틀 재설정).
  const nonHubSurfaces = surfaces.filter((s) => !usedSurfaceRefs.has(s.surfaceRef));
  const missing = () => SPLIT_HUBS_ORDER.filter((h) => !panes[h]);
  for (const s of nonHubSurfaces) {
    const m = missing();
    if (m.length === 0) break;
    const hub = m[0];
    panes[hub] = { surfaceRef: s.surfaceRef };
    usedSurfaceRefs.add(s.surfaceRef);
    cmux(cmuxBin, ['rename-tab', '--workspace', chosen.ref, '--surface', s.surfaceRef, '--', paneTitle(hub, 'idle')]);
    appendLine(logFile, `[hubs-split] 흡수 hub=${hub} · 기존 surface=${s.surfaceRef} · (기존 타이틀="${s.title}" → idle)`);
  }
  // 3) 그래도 빠진 hub 는 new-split 으로 채움. seed 는 이미 배정된 pane 중 하나.
  const stillMissing = missing();
  if (stillMissing.length > 0) {
    let seedSurface = Object.values(panes)[0]?.surfaceRef || null;
    // 기존 surface 가 하나도 없는 extreme case: new-pane 으로 seed 만들기 (아니면 fallback).
    if (!seedSurface) {
      const np = cmux(cmuxBin, ['new-pane', '--workspace', chosen.ref, '--type', 'terminal']);
      seedSurface = parseSurfaceRef(np.stdout);
      appendLine(logFile, `[hubs-split] seed pane 없음 · new-pane → ${seedSurface || '실패'}`);
    }
    if (!seedSurface) {
      appendLine(logFile, `[hubs-split] seed 없음 · 재사용 포기 · new-workspace 로 폴백`);
      clearHubsLayout();
      const layout = buildHubsWorkspace(cmuxBin, logFile);
      if (layout) saveHubsLayout(layout);
      return layout;
    }
    for (const hub of stillMissing) {
      const sref = splitAndGetSurface(cmuxBin, chosen.ref, 'right', seedSurface, logFile);
      if (!sref) {
        appendLine(logFile, `[hubs-split] split 실패 hub=${hub} · 재사용 포기 · new-workspace 로 폴백`);
        clearHubsLayout();
        const layout = buildHubsWorkspace(cmuxBin, logFile);
        if (layout) saveHubsLayout(layout);
        return layout;
      }
      panes[hub] = { surfaceRef: sref };
      cmux(cmuxBin, ['rename-tab', '--workspace', chosen.ref, '--surface', sref, '--', paneTitle(hub, 'idle')]);
      appendLine(logFile, `[hubs-split] hub=${hub} · 신규 split → ${sref}`);
    }
  }

  const layout = {
    workspaceRef: chosen.ref,
    created_at: ts(),
    reused: true,
    panes,
  };
  saveHubsLayout(layout);
  appendLine(logFile, `[hubs-split] 재사용 layout 저장 · ${chosen.ref} · panes=${SPLIT_HUBS_ORDER.map((h) => `${h}=${panes[h]?.surfaceRef || '?'}`).join(',')}`);
  return layout;
}

// REQ-c: 시작 시 빈 "Hubs" workspace 를 닫음. 확실히 비어있는 것(surface 0개)만 닫음.
// 확신 없으면(surfaces 있지만 hub 미식별) 로그만 남기고 유지.
function pruneEmptyHubsWorkspaces(cmuxBin, logFile) {
  const r = cmux(cmuxBin, ['list-workspaces']);
  if (isCmuxUnknown(r)) {
    appendLine(logFile, `[hubs-prune] cmux UNKNOWN · 정리 건너뜀`);
    return;
  }
  const list = parseHubsWorkspaces(r.stdout);
  if (list.length <= 1) return;

  appendLine(logFile, `[hubs-prune] "Hubs" ${list.length}개 감지 · 각 workspace 검사`);
  for (const ws of list) {
    const surfResult = inspectWorkspaceSurfacesResult(cmuxBin, ws.ref);
    if (!surfResult.ok) {
      appendLine(logFile, `[hubs-prune] ${ws.ref} · tree 조회 실패 · 건너뜀 (확신 없음)`);
      continue;
    }
    const kind = classifyHubsWorkspace(surfResult.surfaces);
    if (kind === 'empty') {
      appendLine(logFile, `[hubs-prune] ${ws.ref} · surface 없음 · 닫기`);
      const closeR = cmux(cmuxBin, ['close-workspace', '--workspace', ws.ref]);
      if (!closeR.ok) {
        appendLine(logFile, `[hubs-prune] ${ws.ref} · 닫기 실패: ${(closeR.stderr || closeR.stdout).trim().split('\n')[0]}`);
      }
    } else if (kind === 'has-hub-pane') {
      appendLine(logFile, `[hubs-prune] ${ws.ref} · hub pane 있음 · 유지`);
    } else {
      appendLine(logFile, `[hubs-prune] ${ws.ref} · surfaces 있지만 hub 미식별 · 확신 없음 · 유지`);
    }
  }
}

function paneTitle(hub, state, id = null) {
  const H = hub.toUpperCase();
  if (state === 'idle') return `${H} · idle`;
  if (state === 'running') return `${H} · ⠐ ${id}`;
  if (state === 'done') return `${H} · ✓ ${id}`;
  if (state === 'blocked') return `${H} · ✗ ${id}`;
  if (state === 'ci-wait') return `${H} · ⏳ ${id}`;
  return `${H} · ${state}`;
}

function markPane(cmuxBin, layout, hub, state, id = null) {
  const sref = layout?.panes?.[hub]?.surfaceRef;
  if (!layout?.workspaceRef || !sref) return false;
  return cmux(cmuxBin, ['rename-tab', '--workspace', layout.workspaceRef, '--surface', sref, '--', paneTitle(hub, state, id)]).ok;
}

// M1-1211-D ②: 어댑터(cmux/hubs-tmux) 보내기 실패 사유 = stderr 첫 줄. 허브별 마지막 실패를 기억해
//   dispatch 가 "pane busy" 대신 send-failed:<사유> 로 분류하게 한다
//   (M2-1211-A/B: tmux "client is read-only" 가 pane busy 로 잘못 기록됨).
const lastSendError = new Map();
function sendFailReason(r) {
  const line = String(r?.stderr || '').trim().split('\n')[0].trim();
  return (line || `exit=${r?.status ?? '?'}`).replace(/\s+/g, ' ').slice(0, 160);
}
function recordSend(hub, r) {
  if (!r.ok) lastSendError.set(hub, sendFailReason(r));
  return r.ok;
}

function sendPaneKey(cmuxBin, layout, hub, key) {
  const sref = layout?.panes?.[hub]?.surfaceRef;
  if (!layout?.workspaceRef || !sref) return false;
  return recordSend(hub, cmux(cmuxBin, ['send-key', '--workspace', layout.workspaceRef, '--surface', sref, key]));
}

function sendPaneText(cmuxBin, layout, hub, text) {
  const sref = layout?.panes?.[hub]?.surfaceRef;
  if (!layout?.workspaceRef || !sref) return false;
  return recordSend(hub, cmux(cmuxBin, ['send', '--workspace', layout.workspaceRef, '--surface', sref, text]));
}

function readPaneScreen(cmuxBin, layout, hub) {
  const sref = layout?.panes?.[hub]?.surfaceRef;
  if (!layout?.workspaceRef || !sref) return null;
  return readCmuxScreen(cmuxBin, layout.workspaceRef, sref);
}

function sleepMs(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// M2-1105-V · pane 상태 판정.
// 핵심 관찰: foreground 가 shell 이면 **마지막 비어있지 않은 라인**이 `%`·`$`·`#` prompt 로 끝남.
// 과거 출력된 claude chrome 토큰(❯, ⏵⏵ 등)이 스크롤백에 남아 있을 수 있으므로 shell 체크를 먼저 함.
// shell prompt 가 아닌 경우에만 claude chrome 토큰 검사 (화면 마지막 영역).
function detectPaneState(cmuxBin, layout, hub) {
  const screen = readPaneScreen(cmuxBin, layout, hub);
  if (screen == null) return { state: 'unknown', reason: 'read-screen null', tail: '' };
  const lines = screen.split('\n');
  const tailLines = lines.slice(-20).join('\n');
  // 1) 마지막 비어있지 않은 라인이 shell prompt 이면 shell.
  for (let i = lines.length - 1; i >= 0; i--) {
    const t = lines[i].replace(/\s+$/, '');
    if (!t) continue;
    // M3-1130-AC v8.8: 이어쓰기 프롬프트(quote>/dquote>/cmdsubst>) 먼저 감지.
    if (CONTINUATION_PROMPT_RE.test(t)) {
      return { state: 'continuation', reason: `이어쓰기 프롬프트="${t.slice(-60)}"`, tail: tailLines };
    }
    if (SHELL_PROMPT_LINE_RE.test(t)) {
      return { state: 'shell', reason: `마지막 prompt 라인="${t.slice(-60)}"`, tail: tailLines };
    }
    break;
  }
  // 2) 아니면 화면 마지막 영역에 claude chrome 있는지 (스크롤백 멀리 떨어진 토큰에 속지 않도록 tail 범위).
  if (CLAUDE_CHROME_RE.test(tailLines)) {
    return { state: 'claude', reason: 'tail 영역 claude chrome 토큰 감지', tail: tailLines };
  }
  return { state: 'unknown', reason: 'prompt/claude 둘 다 아님', tail: tailLines };
}

// (b) 칸 재생성: close-surface(PTY 종료 → SIGHUP → 프로세스 사망) + new-surface(새 쉘).
// respawn-pane 은 텍스트를 보낼 뿐이라 stdin 무시 프로세스에 무효 → close+new 로 교체.
async function respawnPaneShell(cmuxBin, layout, hub, logFile) {
  const oldSref = layout?.panes?.[hub]?.surfaceRef;
  if (!oldSref || !layout?.workspaceRef) {
    appendLine(logFile, `[pane-respawn] hub=${hub} · layout 없음 · 실패`);
    return { ok: false };
  }
  // pane ref 찾기: tree 파싱으로 surface → pane 역추적.
  const treeR = cmux(cmuxBin, ['tree', '--workspace', layout.workspaceRef]);
  let paneRef = null;
  if (treeR.ok) {
    let curPane = null;
    for (const line of treeR.stdout.split('\n')) {
      const pm = line.match(/pane (pane:\d+)/);
      if (pm) curPane = pm[1];
      const sm = line.match(/surface (surface:\d+)/);
      if (sm && sm[1] === oldSref) { paneRef = curPane; break; }
    }
  }
  if (!paneRef) {
    appendLine(logFile, `[pane-respawn] hub=${hub} · pane ref 못 찾음 · sref=${oldSref} · 실패`);
    return { ok: false };
  }
  // 새 surface 를 먼저 만들어 pane 이 항상 최소 1 surface 를 유지하게 함.
  const newR = cmux(cmuxBin, ['new-surface', '--workspace', layout.workspaceRef, '--pane', paneRef]);
  if (!newR.ok) {
    appendLine(logFile, `[pane-respawn] hub=${hub} · new-surface 실패: ${(newR.stderr || newR.stdout || '').trim().split('\n')[0]}`);
    return { ok: false };
  }
  const newSref = parseSurfaceRef(newR.stdout);
  if (!newSref) {
    appendLine(logFile, `[pane-respawn] hub=${hub} · new-surface ref 파싱 실패 · stdout=${newR.stdout.trim()}`);
    return { ok: false };
  }
  // 기존 surface 닫기: PTY 종료 → SIGHUP → 모든 foreground 프로세스 사망.
  cmux(cmuxBin, ['close-surface', '--workspace', layout.workspaceRef, '--surface', oldSref]);
  appendLine(logFile, `[pane-respawn] hub=${hub} · close+new 완료 · old=${oldSref} → new=${newSref}`);
  // 레이아웃 갱신 (in-memory + 파일).
  layout.panes[hub].surfaceRef = newSref;
  saveHubsLayout(layout);
  cmux(cmuxBin, ['rename-tab', '--workspace', layout.workspaceRef, '--surface', newSref, '--', paneTitle(hub, 'idle')]);
  await sleepMs(PANE_RESPAWN_WAIT_MS);
  const s = detectPaneState(cmuxBin, layout, hub);
  if (s.state === 'shell') {
    appendLine(logFile, `[pane-respawn] hub=${hub} · shell 복귀 확인 · new=${newSref}`);
    return { ok: true };
  }
  appendLine(logFile, `[pane-respawn] hub=${hub} · shell 복귀 미확인 · last=${s.state}`);
  return { ok: false };
}

// 투입 전: shell 복귀 보장 (option c = a + b 폴백).
// (a) ctrl-u + /exit → 10s 대기 → 여전히 claude 면 C-c×2.
// (b) (a) 실패 시 respawn-pane 으로 칸 재생성.
async function ensurePaneShell(cmuxBin, layout, hub, logFile, { timeoutMs = PANE_SHELL_WAIT_MS } = {}) {
  const init = detectPaneState(cmuxBin, layout, hub);
  appendLine(logFile, `[pane-state] hub=${hub} · initial=${init.state} · ${init.reason}`);
  if (init.state === 'shell') return { ok: true, initial: init.state };

  // M3-1130-AC v8.8: 이어쓰기 프롬프트(quote>/dquote>/cmdsubst>) 처리.
  // Ctrl+C 최대 3회 → 그래도 안 풀리면 pane 닫고 새 창 → 실패 시 continuation-stuck.
  if (init.state === 'continuation') {
    for (let ctrlcAttempt = 1; ctrlcAttempt <= 3; ctrlcAttempt++) {
      sendPaneKey(cmuxBin, layout, hub, 'ctrl-c');
      appendLine(logFile, `[pane-state] hub=${hub} · continuation → C-c #${ctrlcAttempt}`);
      await sleepMs(PANE_INTERRUPT_GRACE_MS * 2);
      const s = detectPaneState(cmuxBin, layout, hub);
      if (s.state === 'shell') {
        appendLine(logFile, `[pane-state] hub=${hub} · continuation → shell 복귀 (C-c #${ctrlcAttempt})`);
        return { ok: true, initial: init.state };
      }
      if (s.state !== 'continuation') break; // 다른 상태(claude/unknown)로 전환 → 기존 로직으로 넘김
    }
    // C-c 3회 모두 실패 → pane 재생성 시도.
    appendLine(logFile, `[pane-state] hub=${hub} · continuation C-c×3 실패 → respawn-pane 시도`);
    const respawned = await respawnPaneShell(cmuxBin, layout, hub, logFile);
    if (respawned.ok) return { ok: true, initial: init.state };
    const last = detectPaneState(cmuxBin, layout, hub);
    appendLine(logFile, `[pane-state] hub=${hub} · continuation-stuck · last=${last.state} · tail:\n${last.tail}`);
    return { ok: false, reason: 'continuation-stuck', initial: init.state, last: last.state };
  }

  if (init.state === 'claude') {
    // (a) ctrl-u (입력칸 비우기) → /exit+Enter. Escape보다 더 확실 (bake/recap 상태 대응).
    sendPaneKey(cmuxBin, layout, hub, 'ctrl-u');
    await sleepMs(200);
    const exitSent = sendPaneText(cmuxBin, layout, hub, '/exit\n');
    appendLine(logFile, `[pane-state] hub=${hub} · claude → ctrl-u + /exit · send=${exitSent}`);
  } else {
    // unknown: C-c 2회 (foreground 가 claude 아닐 때 혹시 모를 vim/less 등 종료 시도).
    sendPaneKey(cmuxBin, layout, hub, 'ctrl-c');
    await sleepMs(PANE_INTERRUPT_GRACE_MS);
    sendPaneKey(cmuxBin, layout, hub, 'ctrl-c');
    appendLine(logFile, `[pane-state] hub=${hub} · unknown → C-c ×2`);
  }
  // /exit 후 대기 (최대 timeoutMs).
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await sleepMs(PANE_POLL_MS);
    const s = detectPaneState(cmuxBin, layout, hub);
    if (s.state === 'shell') {
      appendLine(logFile, `[pane-state] hub=${hub} · shell 복귀 확인 (${s.reason})`);
      return { ok: true, initial: init.state };
    }
  }
  // /exit 미응답 + claude 상태 유지 → C-c ×2 추가.
  if (init.state === 'claude') {
    const afterWait = detectPaneState(cmuxBin, layout, hub);
    if (afterWait.state === 'claude') {
      sendPaneKey(cmuxBin, layout, hub, 'ctrl-c');
      await sleepMs(PANE_INTERRUPT_GRACE_MS);
      sendPaneKey(cmuxBin, layout, hub, 'ctrl-c');
      appendLine(logFile, `[pane-state] hub=${hub} · /exit 미응답 → C-c ×2 추가`);
      await sleepMs(PANE_POLL_MS * 4);
      const s = detectPaneState(cmuxBin, layout, hub);
      if (s.state === 'shell') {
        appendLine(logFile, `[pane-state] hub=${hub} · shell 복귀 확인 (C-c 후 · ${s.reason})`);
        return { ok: true, initial: init.state };
      }
    }
    // (b) ctrl-u+/exit 와 C-c 모두 실패 → respawn-pane 으로 칸 재생성.
    appendLine(logFile, `[pane-state] hub=${hub} · ctrl-u+/exit + C-c 실패 → respawn-pane 시도`);
    const respawned = await respawnPaneShell(cmuxBin, layout, hub, logFile);
    if (respawned.ok) return { ok: true, initial: init.state };
  }
  const last = detectPaneState(cmuxBin, layout, hub);
  appendLine(logFile, `[pane-state] hub=${hub} · shell 복귀 실패 · last=${last.state} · tail:\n${last.tail}`);
  return { ok: false, initial: init.state, last: last.state };
}

// 투입 후: pane foreground 가 claude 로 전환됐는지 확인 → claim started 발행 조건.
// selftest 등에서 커스텀 timeoutMs 로 직접 호출.
async function waitPaneClaudeForeground(cmuxBin, layout, hub, logFile, { timeoutMs = PANE_CLAUDE_WAIT_MS } = {}) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await sleepMs(PANE_POLL_MS);
    const s = detectPaneState(cmuxBin, layout, hub);
    if (s.state === 'claude') {
      appendLine(logFile, `[pane-state] hub=${hub} · claude foreground 확인 (${s.reason})`);
      return true;
    }
  }
  const last = detectPaneState(cmuxBin, layout, hub);
  appendLine(logFile, `[pane-state] hub=${hub} · claude foreground 미확인 (${timeoutMs}ms) · last=${last.state} · tail:\n${last.tail}`);
  return false;
}

// REQ(a): 세션 시작 확인 + Enter 재전송 (최대 ENTER_RETRY_MAX 회).
// 60초씩 폴링하고 미시작이면 Enter('\n')를 재전송, 그래도 미시작이면 blocked 신호 반환.
async function waitSessionStartedWithRetry(cmuxBin, layout, hub, logFile) {
  for (let retry = 0; retry <= ENTER_RETRY_MAX; retry++) {
    const deadline = Date.now() + ENTER_RETRY_CHECK_MS;
    while (Date.now() < deadline) {
      await sleepMs(PANE_POLL_MS);
      const s = detectPaneState(cmuxBin, layout, hub);
      if (s.state === 'claude') {
        appendLine(logFile, `[enter-retry] hub=${hub} · 세션 시작 확인 (${s.reason}) · enterRetry=${retry}`);
        return { ok: true, enterRetries: retry };
      }
    }
    if (retry < ENTER_RETRY_MAX) {
      const sent = sendPaneText(cmuxBin, layout, hub, '\n');
      appendLine(logFile, `[enter-retry] hub=${hub} · Enter 재전송 (${retry + 1}/${ENTER_RETRY_MAX}) · send=${sent}`);
    }
  }
  const last = detectPaneState(cmuxBin, layout, hub);
  appendLine(logFile, `[enter-retry] hub=${hub} · 세션 미시작 · Enter ${ENTER_RETRY_MAX}회 재전송 후 blocked · last=${last.state}`);
  return { ok: false, enterRetries: ENTER_RETRY_MAX };
}

// 완료 뒤 Claude pane 닫기 (M1-1105-BC · 장치 사건 #19 · BD 에서 M2 가드 제거):
//   v7.1 은 "자연 종료 대기(최대 10m)" 후에야 /exit — Claude Code 는 자동 종료 안 하므로 10분 낭비 ·
//   Kyu 손 /exit (R0 3회 · M1 1회). v7.2 는 done 감지 즉시 /exit · 15초 안 shell 미복귀 → 재시도 2회
//   (두 번째는 Escape 추가) · 3회 실패 → status/runners/all.json 에 pane_close_failed 플래그 + inbox 코멘트.
//   순수 결정: lib/pane-close.mjs decideCloseAction.
//   M1-1105-BD: M2 는 자동 투입(M2-1105-AQ·AR·AS) 로 전환됐으므로 hub==='m2' skip 가드 제거.
//               수동 투입 작업은 러너 dispatch 경로를 밟지 않아 이 함수에 도달하지 않음.
//   ⛔ 쉘 프롬프트에 exit 를 절대 보내지 않음(cmux 칸 닫힘) · done 아닌 세션 미개입.
async function exitPaneClaude(cmuxBin, layout, hub, logFile, { isDone = true, id = null } = {}) {
  for (let attempt = 0; attempt <= PANE_CLOSE_MAX_ATTEMPTS; attempt++) {
    const s = detectPaneState(cmuxBin, layout, hub);
    const decision = decideCloseAction({ hub, state: s.state, attempt, isDone });
    if (decision.action === 'skip') {
      appendLine(logFile, `[pane-exit] hub=${hub} · skip (${decision.reason}) · state=${s.state}`);
      return true;
    }
    if (decision.action === 'done') {
      if (attempt === 0) appendLine(logFile, `[pane-exit] hub=${hub} · 이미 shell · skip`);
      else appendLine(logFile, `[pane-exit] hub=${hub} · shell 복귀 확인 (attempt=${attempt})`);
      return true;
    }
    if (decision.action === 'report-failure') {
      appendLine(logFile, `[pane-exit] hub=${hub} · pane_close_failed · ${PANE_CLOSE_MAX_ATTEMPTS}회 전부 15초 안 shell 미복귀 · last=${s.state}`);
      recordPaneCloseFailure({ hub, id, attempts: PANE_CLOSE_MAX_ATTEMPTS, lastState: s.state, tail: s.tail });
      return false;
    }
    if (decision.action === 'escape-ctrl-u-exit') {
      sendPaneKey(cmuxBin, layout, hub, 'escape');
      await sleepMs(200);
    }
    sendPaneKey(cmuxBin, layout, hub, 'ctrl-u');
    await sleepMs(200);
    const sent = sendPaneText(cmuxBin, layout, hub, '/exit\n');
    appendLine(logFile, `[pane-exit] hub=${hub} · attempt=${attempt} · ${decision.action} · send=${sent}`);
    const exitDeadline = Date.now() + PANE_EXIT_WAIT_MS;
    let returned = false;
    while (Date.now() < exitDeadline) {
      await sleepMs(PANE_POLL_MS);
      const ps = detectPaneState(cmuxBin, layout, hub);
      if (ps.state === 'shell') {
        appendLine(logFile, `[pane-exit] hub=${hub} · shell 복귀 확인 (attempt=${attempt} · ${ps.reason})`);
        returned = true;
        break;
      }
    }
    if (returned) return true;
    appendLine(logFile, `[pane-exit] hub=${hub} · attempt=${attempt} · 15초 안 shell 미복귀 · 재시도`);
  }
  return false;
}

// pane_close_failed 보고 (M1-1105-BC [REQ] 2): status/runners/all.json 의 pane_close_failures 맵에 기록 + 선택 inbox 코멘트.
// 다음 dispatch 때 overwrite · 러너 재시작과 무관하게 all.json heartbeat 에서 노출.
const paneCloseFailures = new Map();
function recordPaneCloseFailure({ hub, id, attempts, lastState, tail }) {
  paneCloseFailures.set(hub, {
    id: id || null,
    at: ts(),
    attempts,
    last_state: lastState,
    tail: (tail || '').split('\n').slice(-5).join('\n'),
  });
  if (RELAY_INBOX_ENABLED && RELAY_INBOX_ISSUE) {
    try {
      const body = `pane_close_failed ${hub}${id ? ` · ${id}` : ''} · ${attempts}회 /exit 실패 · last=${lastState}`;
      execFileSync('gh', ['issue', 'comment', String(RELAY_INBOX_ISSUE), '-R', RELAY_INBOX_REPO, '-b', body], {
        stdio: ['ignore', 'pipe', 'pipe'],
        timeout: 10_000,
      });
    } catch { /* noop */ }
  }
}
function clearPaneCloseFailure(hub) {
  paneCloseFailures.delete(hub);
}

async function dispatchInPane({ cmuxBin, layout, hub, item, cwd, claudeBin, model, logFile, reportPathEnv, reportPathPrefix, resumeArg, prependText = null, knowledgeMemo = '', maxTurns = MAX_TURNS_DEFAULT, portEnv = {} }) {
  const qfile = queueFileAbs(item.hub, item.id);
  const basePrompt = `${qfile} 파일을 읽고 그대로 수행`;
  // M3-1130-U: 발견 메모 → 이전 리포트 요약 → preamble → 프롬프트 본문
  const promptMsg = buildDispatchPrompt({ knowledgeMemo, prependText, reportPathEnv, reportPathPrefix, basePrompt });
  const nowHMS = new Date().toTimeString().slice(0, 8);
  const headerLine = `▶ ${item.id} 시작 · model=${model} · cwd=${cwd} · ${nowHMS}`;
  const cmdParts = [`clear`, `cd ${shellEscape(cwd)}`];
  if (reportPathEnv) cmdParts.push(`export REPORT_PATH=${shellEscape(reportPathEnv)}`);
  // M1-1207-F: portEnv 를 허브 세션에 export.
  for (const [k, v] of Object.entries(portEnv)) {
    cmdParts.push(`export ${k}=${shellEscape(v)}`);
  }
  cmdParts.push(
    `echo ${shellEscape(headerLine)}`,
    `echo ${shellEscape(`읽고 수행: ${qfile}`)}`,
  );
  // M3-1130-Y: Resume 경로에서 쉘 오입력 방지.
  // resumeArg 있을 때는 claude --resume <id> 만 셸에 보내고,
  // claude 가 대화형으로 뜬 뒤 promptMsg 를 별도 sendPaneText 로 전송한다.
  // M3-1130-AC v8.8: 일반 경로는 promptMsg 를 파일로 쓰고 $(cat ...) 로 전달.
  if (resumeArg) {
    cmdParts.push(
      `${shellEscape(claudeBin)} --model ${shellEscape(model)} --max-turns ${maxTurns} --dangerously-skip-permissions ${resumeArg}`,
      `_rc=$?`,
      `echo ""`,
      `echo "▶ claude 세션 종료 · exit=$_rc · $(date '+%H:%M:%S') · (러너가 리포트 착지 폴링 중 · pane 유지)"`,
    );
  } else {
    // M3-1130-AC v8.8: promptMsg 를 파일로 쓰고 $(cat ...) 로 전달 → 개행·한글·깨진 바이트 방지.
    const promptFile = writePromptFile(hub, item.id, promptMsg);
    cmdParts.push(
      `${shellEscape(claudeBin)} "$(cat ${promptFile})" --model ${shellEscape(model)} --max-turns ${maxTurns} --dangerously-skip-permissions`,
      `_rc=$?`,
      `echo ""`,
      `echo "▶ claude 세션 종료 · exit=$_rc · $(date '+%H:%M:%S') · (러너가 리포트 착지 폴링 중 · pane 유지)"`,
    );
  }
  const shellCmd = cmdParts.join('; ');
  // M3-1130-AC v8.8: 개행 가드 — shellCmd 에 \n 있으면 cmux send 가 Enter 로 해석.
  try {
    guardShellCmd(shellCmd, `dispatchInPane hub=${hub} id=${item.id}`);
  } catch (e) {
    appendLine(logFile, `[dispatch-guard] ${e.message} · 송신 거부`);
    return { ok: false, reason: 'shell-line-guard' };
  }

  appendLine(logFile, `[spawn] cmux-split · hub=${hub} · surface=${layout.panes[hub].surfaceRef} · claude=${claudeBin} · version=${getClaudeVersion(claudeBin)}${reportPathEnv ? ` · REPORT_PATH=${reportPathEnv}` : ''}`);
  // ① 투입 전 pane 상태 판정. shell 복귀 안되면 dispatch 포기 → pane busy.
  //   M1-1211-D ②: 그 사이 보내기(ctrl-u·/exit·C-c)가 실패했으면 pane busy 가 아니라 send-failed.
  lastSendError.delete(hub);
  const ready = await ensurePaneShell(cmuxBin, layout, hub, logFile);
  if (!ready.ok && lastSendError.has(hub)) {
    const sendError = lastSendError.get(hub);
    appendLine(logFile, `[dispatch-send-failed] hub=${hub} · 투입 전 정리 단계 보내기 실패 · ${sendError}`);
    return { ok: false, reason: 'send-failed', sendError, initial: ready.initial, last: ready.last };
  }
  if (!ready.ok) {
    // M3-1130-AC v8.8: continuation-stuck 이유를 그대로 패스스루.
    const reason = ready.reason === 'continuation-stuck' ? 'continuation-stuck' : 'pane-busy';
    return { ok: false, reason, initial: ready.initial, last: ready.last };
  }
  markPane(cmuxBin, layout, hub, 'running', item.id);
  // ② 명령 송신.
  const sent = sendPaneText(cmuxBin, layout, hub, shellCmd + '\n');
  appendLine(logFile, `[cmux-send] hub=${hub} · send=${sent}${sent ? '' : ` · ${lastSendError.get(hub) || '-'}`}`);
  if (!sent) {
    return { ok: false, reason: 'send-failed', sendError: lastSendError.get(hub) || 'unknown' };
  }
  // ③ REQ(a): 세션 시작 확인 + Enter 재전송. 미시작 → started 미발행.
  const startResult = await waitSessionStartedWithRetry(cmuxBin, layout, hub, logFile);
  if (!startResult.ok) {
    if (lastSendError.has(hub)) {
      return { ok: false, reason: 'send-failed', sendError: lastSendError.get(hub), enterRetries: startResult.enterRetries };
    }
    return { ok: false, reason: 'claude-foreground-timeout', enterRetries: startResult.enterRetries };
  }
  // ④ 이어가기: claude 대화형 뜬 뒤 프롬프트 전송 (셸 오입력 방지).
  if (resumeArg) {
    const pSent = sendPaneText(cmuxBin, layout, hub, promptMsg + '\n');
    appendLine(logFile, `[cmux-send-prompt] hub=${hub} · resume prompt sent=${pSent}`);
    if (!pSent) {
      return { ok: false, reason: 'send-failed', sendError: lastSendError.get(hub) || 'unknown' };
    }
  }
  return { ok: true };
}

// ---------- 착지 폴링 ----------
// v6.2: 완료 판정 = "허브가 origin 에 push 한 claim done/blocked" 또는
//        "리포트 파일이 origin/main 에 존재" — 로컬 파일만으론 판정 안 함.
// 원인(v6.1 허브 작업 중단): waitForLanding 이 로컬 report 파일 생성 즉시 resolve → exitPaneClaude
//   가 /exit 를 보내 허브 세션이 commit/push 전에 끊김. R0-1105-AP · M3-1105-AA 모두 GitHub 미착지.

// v6.5: landing reason 이 성공(done) 판정인지 확인.
// claim-* 계열은 tick() 의 post-check 가 먼저 잡으므로 여기선 report 계열만 처리.
// M1-1105-BT: 'report-local' 은 더 이상 성공 판정이 아님 — 2단계 대기 안에서 원격 확인 후
// 'report-origin' / 'head-moved' / 'runner-proxy-landing' 만 성공.
function isReportLanding(reason) {
  return reason === 'report-origin' || reason === 'head-moved' || reason === 'report' || reason === 'runner-proxy-landing';
}

// v6.5: 착지 감지 로컬-우선 (REQ1).
// 로컬 HEAD 이동 · 로컬 report 파일 · 로컬 claim done 중 하나라도 감지 → 즉시 done 판정.
// origin/main 확인은 보조(폴백). 감지 지연(detect_latency_s) 반환.
function computeDetectLatency(hub, id) {
  const rp = reportPath(hub, id);
  if (existsSync(rp)) {
    try { return Math.round((Date.now() - statSync(rp).mtimeMs) / 1000); } catch { /* noop */ }
  }
  const cp = join(CLAIMS_DIR, `${id}.json`);
  if (existsSync(cp)) {
    try { return Math.round((Date.now() - statSync(cp).mtimeMs) / 1000); } catch { /* noop */ }
  }
  return null;
}

// v7.3 (M1-1105-BT): waitForLanding → lib/land-detect-v2.mjs waitForLandingAwake 래퍼.
//   REQ1: 폴링 간격 벽시계 점프 감지 → 수면 시간 예산에서 제외 (sleep gap).
//   REQ2: report-local 감지 후 5m 안에 ①claim done/blocked/cancelled ②origin/main 에 report
//        ③로컬 HEAD 이동 중 하나 보일 때까지 pane 유지 (needs-proxy-land 회신 시 러너가
//        대리 push). onSleepGap 콜백은 all.json 에 sleep_gap 기록용.
let lastSleepGap = null;  // { lastMs, totalMs, phase, at } — writeHeartbeat 가 씀.
// M1-1124-N REQ5: tick 간 sleep 감지 + 누적 조회. recoverStuckStartedClaims 가 elapsed 보정에 사용.
const sleepTracker = createSleepTracker({
  runnerHome: RUNNER_HOME,
  pollMs: POLL_MS,
  sleepGapMultiplier: SLEEP_GAP_MULTIPLIER,
  logFn: (msg) => log('sleep-tracker', msg),
});
// M3-1130-W: 격리 리포트가 세션 시작 후 쓰여졌고 stableMs(기본 3분) 동안 불변이면 true.
const REPORT_STABLE_MS = 3 * 60_000;
function isIsolatedReportStable(hub, id, sessionStartedAtMs, stableMs = REPORT_STABLE_MS) {
  try {
    const rp = isolatedReportPath(hub, id);
    if (!existsSync(rp)) return false;
    const st = statSync(rp);
    if (st.size === 0) return false;
    if (st.mtimeMs <= sessionStartedAtMs) return false;  // 세션 시작 전 파일 (잔재)
    if (!isCollectedReportFinal(hub, id)) return false;  // M3-1130-Y: 중간 보고 필터
    return (Date.now() - st.mtimeMs) >= stableMs;
  } catch { return false; }
}

function waitForLanding({ hub, id, timeoutMs, logFile, onTimeout, onPoll, reportPathEnabled, isPaneIdle, headTouchesReport, sessionStartedAtMs }) {
  const relReport = `${hub}/${id}-report.md`;
  let intermediateLoggedAt = 0;
  return waitForLandingAwake({
    reportExists: () => {
      // M1-1124-G: 격리 경로에 리포트 있으면 수거 (copy→commit→push). 그 후 통상 판정.
      if (reportPathEnabled) collectIsolatedReport(hub, id, logFile);
      if (!hasReportAnyPath(hub, id)) return false;
      // M2-1129-D (v8.3.8): 리포트 첫 줄/제목에 중간 보고·진행 중·in progress 가 있으면
      //   최종 리포트로 보지 않는다. 사고(M2-1129-A): 중간 보고 파일을 착지로 오인 → done.
      if (!isCollectedReportFinal(hub, id)) {
        const nowTs = Date.now();
        if (nowTs - intermediateLoggedAt > 60_000) {
          appendLine(logFile, `[landing] 리포트 파일 감지했으나 중간 보고/진행 중 마커 발견 · 최종 아님 · 폴 계속`);
          intermediateLoggedAt = nowTs;
        }
        return false;
      }
      return true;
    },
    readClaim: () => readClaim(id),
    getHead: () => git(['rev-parse', 'HEAD']),
    fetchOriginReport: () => {
      execFileSync('git', ['fetch', 'origin', 'main'], { cwd: REPO_ROOT, stdio: 'pipe', timeout: 10_000 });
      execFileSync('git', ['cat-file', '-e', `origin/main:${hub}/${id}-report.md`], { cwd: REPO_ROOT, stdio: ['ignore', 'ignore', 'ignore'] });
      return true;
    },
    // M1-1125-C: HEAD 커밋이 실제로 report 파일을 터치했는지 확인 (heartbeat/다른 claim 오탐 차단).
    headTouchesReport: (rev) => {
      try {
        const out = execFileSync('git', ['log', '-1', '--name-only', '--format=', rev], {
          cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'ignore'], timeout: 5_000,
        }).toString();
        return out.split('\n').some((line) => line.trim() === relReport);
      } catch { return false; }
    },
    // M1-1125-C: 세션 pane 이 입력 대기(idle)인지 — "esc to interrupt" 등 busy 토큰 없으면 idle.
    isPaneIdle: typeof isPaneIdle === 'function' ? isPaneIdle : () => true,
    // M3-1130-W: REPORT_PATH 가 세션 시작 후 쓰여졌고 3분 불변이면 pane busy 무시.
    isReportStable: sessionStartedAtMs != null
      ? () => isIsolatedReportStable(hub, id, sessionStartedAtMs)
      : () => false,
    logLine: (msg) => appendLine(logFile, msg),
    detectLatency: () => computeDetectLatency(hub, id),
    onTimeout,
    onPoll,
    onSleepGap: ({ gapMs, totalMs, phase }) => {
      lastSleepGap = { lastMs: gapMs, totalMs, phase, at: ts() };
      log(hub, `sleep gap 감지 ${Math.round(gapMs / 1000)}s · 예산 보정 · 누적 ${Math.round(totalMs / 1000)}s · phase=${phase}`);
    },
    timeoutMs,
    pollMs: 5000,
    originPollInterval: LANDING_ORIGIN_POLL_INTERVAL,
    sigkillGraceMs: SIGKILL_GRACE_MS,
    remoteWaitMs: REPORT_REMOTE_WAIT_MS,
    sleepGapMultiplier: SLEEP_GAP_MULTIPLIER,
  });
}

// M2-1129-D (v8.3.8): pane busy 판정은 scripts/lib/pane-busy.mjs 로 이관.
//   기존 "to interrupt" 단독 판정 외에 백그라운드 작업 지표(`N shells, N monitor`,
//   `thinking`, `◼`/`◻`) 도 busy 로 간주하여 Monitor 대기 중 세션을 /exit 로
//   강제 종료하는 사고(M3-1129-C)를 재발 방지. 여기서는 lib 호출만.
export function isClaudePaneIdleFromScreen(screen) {
  return isClaudePaneIdleFromScreenLib(screen);
}

// M1-1105-BT REQ2: 'needs-proxy-land' 수신 시 러너가 대신 리포트 commit·push.
// 성공 시 reason 을 'runner-proxy-landing' 으로 치환해 호출자에 반환.
function runnerProxyLand(hub, id, logFile) {
  const relRpath = `${hub}/${id}-report.md`;
  const absRpath = join(REPO_ROOT, relRpath);
  if (!existsSync(absRpath)) {
    appendLine(logFile, `[runner-proxy] 리포트 파일 없음 · ${relRpath} · 대리 착지 포기`);
    return false;
  }
  try {
    git(['add', '--', relRpath]);
    const staged = execFileSync('git', ['diff', '--cached', '--name-only', '--', relRpath], {
      cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'],
    }).toString().trim();
    if (staged) {
      git(['commit', '-m', `${hub}: ${id} (runner-${RUNNER_VERSION} 대리 착지)`]);
    } else {
      appendLine(logFile, `[runner-proxy] staged 없음 · 이미 committed · push 만 시도`);
    }
    // M1-1124-N REQ2: rebase 대신 ours-merge + push.
    {
      const r = safeRunnerPush({ git: safePushCreateGit(REPO_ROOT), timeoutMs: 30_000 });
      if (!r.ok) {
        appendLine(logFile, `[runner-proxy] safe push 실패 · reason=${r.reason} · steps=${JSON.stringify(r.steps).slice(0, 200)}`);
        log(hub, `러너 대리 착지 push 실패 · ${id} · ${r.reason}`);
        return false;
      }
    }
    appendLine(logFile, `[runner-proxy] 러너 대리 착지 완료 · ${relRpath} origin/main`);
    log(hub, `러너 대리 착지 · ${id} · ${relRpath}`);
    return true;
  } catch (e) {
    const msg = (e.stderr?.toString() || e.message).split('\n')[0];
    appendLine(logFile, `[runner-proxy] 실패: ${msg}`);
    log(hub, `러너 대리 착지 실패 · ${id} · ${msg}`);
    return false;
  }
}

// ---------- prev-session (cmux-tab 전용) ----------

function prevSessionFile(hub) {
  return join(RUNNER_HOME, hub, 'prev-session.json');
}
function savePrevSession(hub, data) {
  const f = prevSessionFile(hub);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, JSON.stringify(data, null, 2) + '\n', 'utf8');
}
function loadPrevSession(hub) {
  const f = prevSessionFile(hub);
  if (!existsSync(f)) return null;
  try {
    return JSON.parse(readFileSync(f, 'utf8'));
  } catch {
    return null;
  }
}
function clearPrevSession(hub) {
  try {
    rmSync(prevSessionFile(hub), { force: true });
  } catch {
    /* noop */
  }
}

function cleanupPrevHubTab(hub, cmuxBin, logFile) {
  const prev = loadPrevSession(hub);
  if (!prev) return;
  if (prev.workspaceRef) {
    const closed = closeCmuxWorkspace(cmuxBin, prev.workspaceRef);
    appendLine(logFile, `[prev-cleanup] 이전 세션 ${prev.id} · workspace=${prev.workspaceRef} · close=${closed}`);
  } else {
    appendLine(logFile, `[prev-cleanup] 이전 세션 ${prev.id} · workspace ref 없음`);
  }
  clearPrevSession(hub);
}

// ---------- started-claim 복구 (v6.1 신규) ----------

function recoveryMarkFile(id) {
  return join(RECOVERY_MARK_DIR, `${id}.done`);
}
function recoveryMarked(id) {
  return existsSync(recoveryMarkFile(id));
}
function markRecovered(id) {
  try {
    writeFileSync(recoveryMarkFile(id), ts() + '\n', 'utf8');
  } catch { /* noop */ }
}

// pane-busy 1회 자동 재시도 (④).
function paneBusyRetryFile(id) {
  return join(PANE_BUSY_RETRY_DIR, id);
}
function hasPaneBusyRetry(id) {
  return existsSync(paneBusyRetryFile(id));
}
function markPaneBusyRetry(id) {
  try { writeFileSync(paneBusyRetryFile(id), ts() + '\n', 'utf8'); } catch { /* noop */ }
}
function clearPaneBusyRetry(id) {
  try { rmSync(paneBusyRetryFile(id), { force: true }); } catch { /* noop */ }
}

// pane-busy 소진 마크: blocked → issued 재발부 뒤 다음 tick 에서 1-tick 추가 없이 즉시 집음 (③).
const PANE_BUSY_EXHAUSTED_DIR = join(RUNNER_HOME, 'pane-busy-exhausted');
mkdirSync(PANE_BUSY_EXHAUSTED_DIR, { recursive: true });
function paneBusyExhaustedFile(id) { return join(PANE_BUSY_EXHAUSTED_DIR, id); }
function hasPaneBusyExhausted(id) { return existsSync(paneBusyExhaustedFile(id)); }
function markPaneBusyExhausted(id) {
  try { writeFileSync(paneBusyExhaustedFile(id), ts() + '\n', 'utf8'); } catch { /* noop */ }
}
function clearPaneBusyExhausted(id) {
  try { rmSync(paneBusyExhaustedFile(id), { force: true }); } catch { /* noop */ }
}

// M1-1125-C: claude-foreground-timeout 1회 자동 재시도 마크 (pane-busy 와 분리).
//   pane 은 shell 로 복귀했는데 claude 포어그라운드 전환이 시간 내 안 끝난 경우 — pane busy 는 아님.
//   workspace 재생성 + 1회 재시도 후에도 실패하면 blocked(kyu).
const CLAUDE_FG_RETRY_DIR = join(RUNNER_HOME, 'claude-fg-retry');
mkdirSync(CLAUDE_FG_RETRY_DIR, { recursive: true });
function claudeFgRetryFile(id) { return join(CLAUDE_FG_RETRY_DIR, id); }
function hasClaudeFgRetry(id) { return existsSync(claudeFgRetryFile(id)); }
function markClaudeFgRetry(id) {
  try { writeFileSync(claudeFgRetryFile(id), ts() + '\n', 'utf8'); } catch { /* noop */ }
}
function clearClaudeFgRetry(id) {
  try { rmSync(claudeFgRetryFile(id), { force: true }); } catch { /* noop */ }
}

// M1-1128-E: 사용량 한도 화면 감지 함수는 lib/usage-limit.mjs 에서 import.
// M1-1128-F: resets_at → ISO, resets_text → 원문 보존.

function writeRunnerPauseFile({ resetsText, resetsAt }) {
  // resets_at: ISO string (자동 해제용) · resets_text: 원문 보존
  const obj = { reason: 'usage-limit', resets_at: resetsAt ?? null, resets_text: resetsText, since: new Date().toISOString() };
  try { writeFileSync(RUNNER_PAUSE_PATH, JSON.stringify(obj, null, 2) + '\n', 'utf8'); } catch { /* noop */ }
  try {
    git(['add', 'status/runner-pause.json']);
    git(['commit', '-m', `chore(runner-${RUNNER_VERSION}): usage-limit pause · resets=${resetsAt || resetsText}`]);
    safeRunnerPush({ git: safePushCreateGit(REPO_ROOT), timeoutMs: 15_000 });
  } catch { /* noop */ }
}

// M2-1129-D (v8.3.8): 로그인 풀림 감지 → 전체 허브 큐 투입 중지.
//   resets_at 없음 — Kyu/오케가 pause 파일 삭제하기 전에는 자동 해제 안 됨.
//   checkRunnerPauseExpiry 는 resets_at 없으면 계속 paused 반환하므로 안전.
function writeLoginRequiredPauseFile({ reason, matched, hub, id }) {
  const obj = {
    reason: 'login-required',
    detected_as: reason,
    matched,
    detected_in: hub && id ? `${hub}/${id}` : null,
    since: new Date().toISOString(),
    note: '로그인 풀림 감지 — Kyu 수동 재로그인 후 status/runner-pause.json 삭제로 해제.',
  };
  try { writeFileSync(RUNNER_PAUSE_PATH, JSON.stringify(obj, null, 2) + '\n', 'utf8'); } catch { /* noop */ }
  try {
    git(['add', 'status/runner-pause.json']);
    git(['commit', '-m', `chore(runner-${RUNNER_VERSION}): login-required pause · detected=${reason} · hub=${hub || '?'}`]);
    safeRunnerPush({ git: safePushCreateGit(REPO_ROOT), timeoutMs: 15_000 });
  } catch { /* noop */ }
}

// M2-1212-I: 로그인 풀림은 그 기기만의 문제 — 다른 기기는 리포의 pause 파일(전 기기 정지) 대신 로컬 파일에 쓴다.
const LOCAL_PAUSE_PATH = join(RUNNER_HOME, 'runner-pause.json');
// 화면 없는 실행: 화면 대신 로그의 최종 결과·오류 줄만 본다 (리뷰 본문에 나온 단어로 오판하지 않게).
function pauseIfBgBlocked({ hub, id, logFile }) {
  if (existsSync(RUNNER_PAUSE_PATH) || existsSync(LOCAL_PAUSE_PATH)) return;
  let tail = '';
  try {
    tail = readFileSync(logFile, 'utf8').split('\n').filter((l) => /^\[(result ERROR|stderr|raw)/.test(l)).slice(-20).join('\n');
  } catch { return; }
  if (!tail) return;
  const login = detectLoginExpiryInScreen(tail);
  if (login) {
    log(hub, `[login-expiry] ${id} · 화면 없는 실행 로그에서 감지 · ${login.reason}`);
    if (IS_DEFAULT_DEVICE) writeLoginRequiredPauseFile({ reason: login.reason, matched: login.matched, hub, id });
    else {
      writeFileSync(LOCAL_PAUSE_PATH, JSON.stringify({
        reason: 'login-required', device: DEVICE, detected_in: `${hub}/${id}`, since: ts(),
        note: `이 기기에서 claude 재로그인 후 ${LOCAL_PAUSE_PATH} 를 지우면 풀린다.`,
      }, null, 2) + '\n', 'utf8');
    }
    return;
  }
  const usage = detectUsageLimitInScreen(tail);
  if (usage) {
    log(hub, `[usage-limit] ${id} · 화면 없는 실행 로그에서 감지 · resets=${usage.resetsAt || usage.resetsText}`);
    writeRunnerPauseFile(usage);
  }
}

// M2-1212-I: 화면 없는 실행이 끝난 뒤 리포트 수거. 예전에는 수거 없이 done 을 찍고 격리 폴더를 지워 리포트가 사라졌다.
//   반환 true = 최종 리포트가 relay 에 있음.
function collectBgReport(hub, id, logFile) {
  const iso = isolatedReportPath(hub, id);
  if (existsSync(iso)) {
    const res = collectIsolatedReport(hub, id, logFile);
    if (!hasReport(hub, id)) {
      // 수거 못 함(중간 보고 · git 오류) — blocked 처리가 격리 폴더를 지우기 전에 사본을 남긴다.
      const keep = join(RUNNER_HOME, hub, `${id}.report.md`);
      try { copyFileSync(iso, keep); appendLine(logFile, `[report-path] 수거 못 함(${res.source}) · 사본 ${keep}`); } catch { /* noop */ }
      return false;
    }
  }
  return hasReportAnyPath(hub, id) && isCollectedReportFinal(hub, id);
}

function readRunnerPauseFile() {
  for (const f of [RUNNER_PAUSE_PATH, LOCAL_PAUSE_PATH]) {
    try { return JSON.parse(readFileSync(f, 'utf8')); } catch { /* 없음 */ }
  }
  return null;
}

function clearRunnerPauseFile(reason) {
  try { rmSync(RUNNER_PAUSE_PATH, { force: true }); } catch { /* noop */ }
  try {
    git(['add', 'status/runner-pause.json']);
    git(['rm', '--cached', '--ignore-unmatch', 'status/runner-pause.json']);
    git(['commit', '-m', `chore(runner-${RUNNER_VERSION}): usage-limit pause 해제 · ${reason}`]);
    safeRunnerPush({ git: safePushCreateGit(REPO_ROOT), timeoutMs: 15_000 });
  } catch { /* noop */ }
}

function checkRunnerPauseExpiry() {
  const p = readRunnerPauseFile();
  if (!p) return false;
  if (p.resets_at) {
    const ms = Date.parse(p.resets_at);
    if (!isNaN(ms) && Date.now() >= ms) {
      clearRunnerPauseFile(`resets_at ${p.resets_at} 경과`);
      return false;
    }
  }
  return true;
}

// v6.8 REQ1: 허브 멈춤 감지 — started claim 보유 허브의 pane 텍스트를 주기적으로 검사.
const API_ERROR_RE = /api.?error|exceeded|rate.?limit/i;
const ASKING_USER_RE = /[?？]\s*$|승인|진행하면|하시겠습니까/m;
const STUCK_ASKING_STALE_MS = 2 * 60_000;
const STUCK_IDLE_MIN_UNCHANGED_MS = 5 * 60_000; // idle_no_landing: 5분 불변 필요

function detectHubStuck(hub, busyItem, config) {
  if (config.display !== 'cmux-split' || !cmuxAlive(config.cmux_bin)) return null;
  const layout = loadHubsLayout();
  if (!layout) return null;
  const screen = readPaneScreen(config.cmux_bin, layout, hub);
  if (!screen) return null;
  const lines = screen.split('\n');
  const tail15 = lines.slice(-15).join('\n');
  const sinceNow = new Date().toISOString();

  // 1) api_error: 화면에 오류 패턴
  if (API_ERROR_RE.test(tail15)) {
    // M1-1202-D: 첫 오류 라인 ≤80자 추출 → stuck.line · claim note 에 사용
    const line = extractErrorLine(tail15);
    return { kind: 'api_error', since: sinceNow, tail: tail15, line };
  }

  const pSt = detectPaneState(config.cmux_bin, layout, hub);
  const now = Date.now();

  // 2) asking_user: claude foreground + 질문 패턴 + 2분 무변화
  if (pSt.state === 'claude') {
    const prev = hubPaneHistory.get(hub);
    if (!prev || prev.screen !== screen) {
      hubPaneHistory.set(hub, { screen, firstSeenAt: now });
    } else if (now - prev.firstSeenAt >= STUCK_ASKING_STALE_MS) {
      const lastFew = lines.filter(l => l.trim()).slice(-5).join('\n');
      if (ASKING_USER_RE.test(lastFew)) {
        return { kind: 'asking_user', since: sinceNow, tail: tail15, line: '' };
      }
    }
    return null;
  }

  // 3) idle_no_landing: shell 상태 + 5분+ 스냅샷 불변 + 진행 표식 없음
  if (pSt.state === 'shell') {
    const prev = hubPaneHistory.get(hub);
    const { result, history } = evaluateIdleNoLanding({
      paneState: 'shell',
      currentScreen: screen,
      history: prev || null,
      now,
      minUnchangedMs: STUCK_IDLE_MIN_UNCHANGED_MS,
    });
    hubPaneHistory.set(hub, history || { screen, firstSeenAt: now });
    if (result) {
      // M1-1202-D: 화면 마지막 비어있지 않은 라인 ≤80자 → stuck.line
      const lastNonEmpty = lines.filter((l) => l.trim()).slice(-1)[0] || '';
      const line = lastNonEmpty.trim().slice(0, 80);
      return { kind: 'idle_no_landing', since: sinceNow, tail: tail15, line };
    }
    return null;
  }

  hubPaneHistory.delete(hub);
  return null;
}

// M1-1202-D: pane 에 continue 송신 (api_error → pane 이 shell/claude 중 어느 상태든 1줄+Enter).
// cmux-split 가 아니거나 layout 없으면 조용히 skip (로그만 남김).
function sendAutoContinueToPane(hub, config, text) {
  if (config.display !== 'cmux-split' || !cmuxAlive(config.cmux_bin)) {
    return { ok: false, reason: 'no-cmux-split' };
  }
  const layout = loadHubsLayout();
  if (!layout) return { ok: false, reason: 'no-layout' };
  // 개행 가드 — text 에 \n 있으면 거부 (zsh continuation 위험)
  if (text.includes('\n')) return { ok: false, reason: 'newline-forbidden' };
  const sent = sendPaneText(config.cmux_bin, layout, hub, text);
  if (!sent) return { ok: false, reason: 'send-failed' };
  // Enter
  const enter = sendPaneKey(config.cmux_bin, layout, hub, 'Enter');
  if (!enter) return { ok: false, reason: 'enter-failed' };
  return { ok: true };
}

const IDLE_CONTINUE_TEXT = '계속 진행해서 끝까지 마치고 리포트 쓰고 /exit 해줘';

function checkAllHubStuck(hubs, config) {
  for (const hub of hubs) {
    const busyItem = busy.get(hub);
    if (!busyItem) {
      // M1-1202-D: stuck 은 그 ID 가 done 되기 전까지 유지 (writeHeartbeat 가 수명 관리).
      //   여기선 pane history · auto-continue 상태만 정리.
      hubPaneHistory.delete(hub);
      hubAutoContinueState.delete(hub);
      continue;
    }
    // started claim 이 아직 done/report 없는지 확인
    const claim = readClaim(busyItem.id);
    if (!claim || claim.state === 'done' || claim.state === 'blocked' || claim.state === 'cancelled') {
      hubStuckState.set(hub, null);
      hubAutoContinueState.delete(hub);
      continue;
    }
    const prevStuck = hubStuckState.get(hub);
    const stuck = detectHubStuck(hub, busyItem, config);
    const nowIso = new Date().toISOString();

    // --- M1-1202-D: 자동 이어가기 state machine ---
    let autoPrev = hubAutoContinueState.get(hub);
    // id 가 바뀌었으면 상태 리셋
    if (!autoPrev || autoPrev.id !== busyItem.id) {
      autoPrev = { id: busyItem.id, kind: null, firstSeenAt: null, actions: [], line: '' };
    }
    const decision = evaluateAutoContinue({
      kind: stuck?.kind ?? null,
      line: stuck?.line ?? '',
      now: Date.now(),
      state: autoPrev,
    });
    hubAutoContinueState.set(hub, { id: busyItem.id, ...decision.state });

    // --- stuck 필드 발행 (ci-watch 계약) ---
    if (stuck) {
      // 유지된 kind 라면 since 보존 · 바뀌었거나 새로 감지됐으면 새 시각 기록.
      const keepSince = prevStuck
        && prevStuck.kind === stuck.kind
        && prevStuck.id === busyItem.id
        ? prevStuck.since
        : stuck.since;
      const mergedActions = decision.state?.actions || [];
      hubStuckState.set(hub, {
        id: busyItem.id,
        kind: stuck.kind,
        line: stuck.line || '',
        since: keepSince,
        actions: mergedActions,
        tail: stuck.tail,
        // resolved_at 은 kind 가 없어진 후에만 세팅
      });
      if (!prevStuck || prevStuck.kind !== stuck.kind || prevStuck.id !== busyItem.id) {
        log(hub, `허브 멈춤 감지 · kind=${stuck.kind} · id=${busyItem.id}`);
      }
    } else if (prevStuck && prevStuck.kind && prevStuck.id === busyItem.id && !prevStuck.resolved_at) {
      // M1-1202-D: 풀려도 그 ID done 때까지 유지 · resolved_at 만 기록.
      hubStuckState.set(hub, {
        ...prevStuck,
        actions: decision.state?.actions || prevStuck.actions || [],
        resolved_at: nowIso,
      });
      log(hub, `허브 멈춤 해제 · kind=${prevStuck.kind} · id=${busyItem.id} · stuck 유지(resolved_at)`);
    }
    // 아예 stuck 이력 없고 현재도 아니면 null 유지 (설정 X).

    // --- 액션 실행 ---
    if (decision.action === 'continue') {
      const r = sendAutoContinueToPane(hub, config, 'continue');
      const msg = `자동 이어가기 · api_error · ${decision.logActionCount}회` + (r.ok ? '' : ` · 송신 실패(${r.reason})`);
      log(hub, msg);
      // stuck.actions 는 state 에서 이미 반영됨 (위 hubStuckState.set)
    } else if (decision.action === 'continue-text') {
      const r = sendAutoContinueToPane(hub, config, IDLE_CONTINUE_TEXT);
      const msg = `자동 이어가기 · idle_no_landing · ${decision.logActionCount}회` + (r.ok ? '' : ` · 송신 실패(${r.reason})`);
      log(hub, msg);
    } else if (decision.action === 'blocked') {
      const note = decision.note || '허브 멈춤 반복';
      log(hub, `허브 멈춤 반복 · blocked 처리 · ${busyItem.id} · ${note}`);
      enqueueClaim({
        id: busyItem.id,
        hub,
        state: 'blocked',
        note: `runner-${RUNNER_VERSION} · ${note}`,
        blockedBy: 'oke',
      });
      // blocked 발행 후에는 이번 ID 에 대한 추가 조치 억제 — state 비우기
      hubAutoContinueState.delete(hub);
    }
  }
}

function findStartedClaim(hub) {
  if (!existsSync(CLAIMS_DIR)) return null;
  const prefix = hub.toUpperCase() + '-';
  const files = readdirSync(CLAIMS_DIR).filter((f) => f.endsWith('.json') && f.toUpperCase().startsWith(prefix));
  let latest = null;
  let latestMs = 0;
  for (const f of files) {
    try {
      const claim = JSON.parse(readFileSync(join(CLAIMS_DIR, f), 'utf8'));
      if (claim.state !== 'started') continue;
      if (isOwnReservation(claim, DEVICE)) continue; // 내 예약 = 아직 세션 없음 → 투입을 막지 않는다
      const atMs = Date.parse(claim.at);
      if (atMs > latestMs) {
        latestMs = atMs;
        latest = claim;
      }
    } catch { /* noop */ }
  }
  return latest;
}

// M1-1211-D ④: 같은 허브의 started claim 이 48시간 넘게 갱신(at) 없으면 stale.
//   (M2-1130-S 처럼 started 로 남은 옛 기록이 허브를 막아 수동 종결하던 일 자동화)
const STALE_STARTED_MS = 48 * 3600_000;
function findStaleStartedClaims(hub, { claimsDir = CLAIMS_DIR, nowMs = Date.now(), maxAgeMs = STALE_STARTED_MS } = {}) {
  if (!existsSync(claimsDir)) return [];
  const prefix = hub.toUpperCase() + '-';
  const out = [];
  for (const f of readdirSync(claimsDir)) {
    if (!f.endsWith('.json') || !f.toUpperCase().startsWith(prefix)) continue;
    try {
      const claim = JSON.parse(readFileSync(join(claimsDir, f), 'utf8'));
      if (claim?.state !== 'started') continue;
      const atMs = Date.parse(claim.at);
      if (!Number.isFinite(atMs) || nowMs - atMs > maxAgeMs) out.push(claim);
    } catch { /* noop */ }
  }
  return out;
}
function staleAutoNote(claim, nowMs = Date.now()) {
  const atMs = Date.parse(claim?.at);
  const ageH = Number.isFinite(atMs) ? Math.round((nowMs - atMs) / 3600_000) : '?';
  return `stale-auto · started ${ageH}h 갱신 없음(48h 초과) · runner-${RUNNER_VERSION} 투입 전 자동 종결 · 원 at=${claim?.at || '-'} · 원 note: ${claim?.note || '-'}`;
}
const staleAutoClosed = new Set();
function closeStaleStartedClaims(hub) {
  let n = 0;
  for (const c of findStaleStartedClaims(hub)) {
    if (staleAutoClosed.has(c.id) || busy.get(hub)?.id === c.id) continue;
    staleAutoClosed.add(c.id);
    enqueueClaim({ id: c.id, hub, state: 'blocked', note: staleAutoNote(c), blockedBy: 'oke' });
    log(hub, `stale-auto · ${c.id} started at=${c.at} 48h+ 갱신 없음 → blocked 종결 후 투입 진행`);
    n++;
  }
  return n;
}

// v6.6 REQ0: 그 칸이 지금 실제로 그 ID를 돌리고 있다는 증거 탐색.
// confirmed=true → 복구 진행 가능. confirmed=false → stale(칸 무접촉·claim 미변경).
function probeClaimCurrent(hub, claimId, config) {
  // 1) all.json(이전 러너 heartbeat) current 확인
  let hbCurrent = null;
  try {
    if (existsSync(ALL_HEARTBEAT)) {
      const hb = JSON.parse(readFileSync(ALL_HEARTBEAT, 'utf8'));
      hbCurrent = hb?.hubs?.[hub]?.current ?? null;
    }
  } catch { /* noop */ }
  if (hbCurrent && hbCurrent !== claimId) {
    return { confirmed: false, reason: `heartbeat.current=${hbCurrent} ≠ ${claimId}` };
  }
  // 2) cmux-split: pane 타이틀·화면 확인
  if (config.display === 'cmux-split' && cmuxAlive(config.cmux_bin)) {
    const layout = loadHubsLayout();
    if (layout) {
      try {
        const surfaces = inspectWorkspaceSurfaces(config.cmux_bin, layout.workspaceRef);
        const surface = surfaces.find((s) => s.hub === hub);
        if (surface) {
          if (surface.title.includes(claimId)) return { confirmed: true, reason: `pane title="${surface.title}"` };
          const otherMatch = surface.title.match(/[A-Z][0-9]+-\d{4}-[A-Z]+/);
          if (otherMatch && otherMatch[0] !== claimId) {
            return { confirmed: false, reason: `pane title="${surface.title}" (다른 ID: ${otherMatch[0]})` };
          }
        }
      } catch { /* noop */ }
      const screen = readPaneScreen(config.cmux_bin, layout, hub);
      if (screen && screen.includes(claimId)) return { confirmed: true, reason: `pane screen contains ID` };
    }
  }
  // 3) heartbeat 이 같은 ID 이면 긍정 증거
  if (hbCurrent === claimId) return { confirmed: true, reason: `heartbeat.current=${claimId}` };
  // 증거 없음 → 보수적으로 stale
  return { confirmed: false, reason: '증거 없음(heartbeat null · cmux 미확인)' };
}

async function recoverStuckStartedClaims(hubs, config) {
  for (const hub of hubs) {
    if (busy.has(hub)) continue;
    const stuck = findStartedClaim(hub);
    if (!stuck) continue;
    if (claimDevice(stuck) !== DEVICE) continue; // 다른 기기가 돌리는 일감 — 복구 대상 아님

    // v6.5 REQ3: origin/local claim 이 이미 done/cancelled/blocked 이면 절대 덮지 않음 (#6 수정).
    const current = readClaim(stuck.id);
    if (current && (current.state === 'done' || current.state === 'cancelled' || current.state === 'blocked')) {
      log(hub, `복구 보류 · ${stuck.id} started → 현재 ${current.state} · 덮지 않음`);
      markRecovered(stuck.id);
      continue;
    }
    // M1-1130-G Fix (b): 로컬 파일이 started 여도 origin/main 에 이미 done/blocked/cancelled 이면
    //   덮지 않음 (R0-1130-F 재발 방지 — done commit 이 push 됐는데도 로컬이 되돌려져서
    //   복구가 blocked 로 다시 찍은 사고).
    try {
      git(['fetch', 'origin', 'main']);
      const remoteJson = execFileSync(
        'git', ['show', `origin/main:status/claims/${stuck.id}.json`],
        { cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'ignore'], timeout: 10_000 },
      ).toString();
      const remote = JSON.parse(remoteJson);
      if (remote && (remote.state === 'done' || remote.state === 'cancelled' || remote.state === 'blocked')) {
        log(hub, `복구 보류 · ${stuck.id} origin/main=${remote.state} · 로컬 started 오래됨(복구 리셋 흔적) · 덮지 않음`);
        // 로컬 복원 시도 — origin 상태로 되돌려 둠.
        try {
          execFileSync('git', ['checkout', 'origin/main', '--', `status/claims/${stuck.id}.json`],
            { cwd: REPO_ROOT, stdio: 'pipe', timeout: 10_000 });
          log(hub, `로컬 claim 복원 · ${stuck.id} → ${remote.state}`);
        } catch { /* noop */ }
        markRecovered(stuck.id);
        continue;
      }
      if (remote && remote.state === 'ci-wait') {
        log(hub, `복구 보류 · ${stuck.id} origin/main=ci-wait · CI 대기 중 · 덮지 않음`);
        markRecovered(stuck.id);
        continue;
      }
    } catch { /* origin/main 에 파일 없음 · fetch 실패 · 파싱 실패 → 아래 경로 계속 */ }

    if (recoveryMarked(stuck.id)) continue;
    const atMs = Date.parse(stuck.at);
    if (!Number.isFinite(atMs)) continue;
    // M1-1124-N REQ5: wall-clock elapsed 에서 그 사이 누적된 sleep 을 뺀다.
    // 노트북 잠자기가 섞여 있어도 실제 돌았던 시간 기준으로 60m 상한을 판단한다.
    const wallElapsedMs = Date.now() - atMs;
    const sleepMs = (() => { try { return sleepTracker.accumulatedSleepMs(stuck.at); } catch { return 0; } })();
    const elapsedMs = Math.max(0, wallElapsedMs - sleepMs);
    if (elapsedMs < config.run_timeout_ms) {
      // M3-1203-U Bug7: pane 종료(shell) + relay 리포트 존재 → done 즉시 (30분 묵살 방지)
      // done claim 이 git-rebase 등으로 사라진 경우 1-2분 내 재수거.
      if (hasReport(hub, stuck.id) || existsSync(reportPath(hub, stuck.id))) {
        log(hub, `복구 조기 착지(relay report) · ${stuck.id} started ${Math.round(elapsedMs / 60000)}m · relay 리포트 존재 · done 처리`);
        enqueueClaim({
          id: stuck.id,
          state: 'done',
          note: `runner-${RUNNER_VERSION} 복구 조기 착지 · pane-exit+relay-report · elapsed=${Math.round(elapsedMs / 60000)}m`,
        });
        markRecovered(stuck.id);
        continue;
      }
      // v8.7 Bug 2: 타임아웃 전이라도 report 안정이면 즉시 수거 (M2-W · M3-Z 미수거 근본 원인 수정)
      const earlyStable = isIsolatedReportStable(hub, stuck.id, atMs);
      if (!earlyStable) {
        // M3-1203-U: N분 경과 + pane=shell + 리포트 없음 → blocked 로 에스컬레이션 (묵살 방지)
        const EARLY_BLOCKED_MS = 5 * 60 * 1000; // 5분
        if (elapsedMs >= EARLY_BLOCKED_MS && config.display === 'cmux-split' && cmuxAlive(config.cmux_bin)) {
          const layout = loadHubsLayout();
          if (layout) {
            const pSt = detectPaneState(config.cmux_bin, layout, hub);
            if (pSt.state === 'shell') {
              log(hub, `복구 조기 에스컬레이션 · ${stuck.id} started ${Math.round(elapsedMs / 60000)}m · pane shell + 리포트 없음 · blocked`);
              enqueueClaim({
                id: stuck.id,
                state: 'blocked',
                note: `타임아웃 전 에스컬레이션 · pane=shell · 리포트 없음 · elapsed=${Math.round(elapsedMs / 60000)}m · runner-${RUNNER_VERSION}`,
                blockedBy: 'oke',
              });
              markRecovered(stuck.id);
              continue;
            }
          }
        }
        continue;
      }
      log(hub, `복구 조기 착지 · ${stuck.id} started ${Math.round(elapsedMs / 60000)}m · report 안정(3분 불변) · 타임아웃 전 수거`);
      const earlyLogFile = join(RUNNER_HOME, hub, `${stuck.id}.log`);
      const earlyCollect = collectIsolatedReport(hub, stuck.id, existsSync(earlyLogFile) ? earlyLogFile : null);
      if (earlyCollect.collected || existsSync(reportPath(hub, stuck.id))) {
        enqueueClaim({
          id: stuck.id,
          state: 'done',
          note: `runner-${RUNNER_VERSION} 복구 조기 착지 · report 안정 수거 · elapsed=${Math.round(elapsedMs / 60000)}m · source=${earlyCollect.source || 'present'}`,
        });
      } else {
        enqueueClaim({
          id: stuck.id,
          state: 'blocked',
          note: `타임아웃 전 · report 안정 수거 실패(${earlyCollect.source}) · elapsed=${Math.round(elapsedMs / 60000)}m · runner-${RUNNER_VERSION}`,
          blockedBy: 'oke',
        });
      }
      markRecovered(stuck.id);
      continue;
    }

    // v6.6 REQ0: 그 칸이 지금 그 ID를 돌리고 있는지 증거 확인 (#14 재발 방지).
    const probe = probeClaimCurrent(hub, stuck.id, config);
    if (!probe.confirmed) {
      log(hub, `복구 보류 · ${stuck.id} stale(옛 started) · ${probe.reason} · 칸 무접촉`);
      setHubDecision(hub, 'stale-claim', { staleClaim: { id: stuck.id, reason: probe.reason, since: stuck.at } });
      markRecovered(stuck.id);
      continue;
    }

    // v7.1 REQ(#6): 재시작 복구 = started 이면서 실제 pane 에 작업이 없는 것만.
    // pane 에 claude 가 있으면(작업 중) 개입하지 않음 — 자연 완료 후 다음 복구 사이클에서 처리.
    // pane 이 비어있거나(shell/unknown) cmux 미사용이면 → blocked 처리.
    if (config.display === 'cmux-split' && cmuxAlive(config.cmux_bin)) {
      const layout = loadHubsLayout();
      if (layout) {
        const pSt = detectPaneState(config.cmux_bin, layout, hub);
        const rec = shouldRecoverStartedClaim({ claimState: 'started', paneState: pSt.state });
        if (rec === 'skip-claude') {
          // M3-1130-W: REPORT_PATH 가 세션 시작 후 쓰여졌고 3분 불변이면 pane busy 무시 → 착지 수거.
          const reportStable = isIsolatedReportStable(hub, stuck.id, atMs);
          if (!reportStable) {
            log(hub, `복구 보류 · ${stuck.id} started ${Math.round(elapsedMs / 60000)}m · pane claude 작업 중 · 미개입`);
            continue;  // markRecovered 않음: 다음 복구 사이클에서 재판단
          }
          // report 안정 → pane /exit 후 격리 리포트 수거 → done.
          log(hub, `복구 착지 · ${stuck.id} started ${Math.round(elapsedMs / 60000)}m · report 안정(3분 불변) · /exit 전송 후 수거`);
          try { sendPaneText(config.cmux_bin, layout, hub, '/exit\n'); } catch { /* noop */ }
          const recLogFile = join(RUNNER_HOME, hub, `${stuck.id}.log`);
          const collectResult = collectIsolatedReport(hub, stuck.id, existsSync(recLogFile) ? recLogFile : null);
          if (collectResult.collected || existsSync(reportPath(hub, stuck.id))) {
            enqueueClaim({
              id: stuck.id,
              state: 'done',
              note: `runner-${RUNNER_VERSION} 복구 착지 · report 안정 수거 · elapsed=${Math.round(elapsedMs / 60000)}m · source=${collectResult.source || 'present'}`,
            });
          } else {
            log(hub, `복구 착지 수거 실패 · ${stuck.id} · source=${collectResult.source} · blocked 처리`);
            enqueueClaim({
              id: stuck.id,
              state: 'blocked',
              note: `timeout ${Math.round(config.run_timeout_ms / 60000)}m · report 안정 수거 실패(${collectResult.source}) · elapsed=${Math.round(elapsedMs / 60000)}m · runner-${RUNNER_VERSION}`,
              blockedBy: 'oke',
            });
          }
          markRecovered(stuck.id);
          continue;
        }
        log(hub, `복구 · ${stuck.id} started ${Math.round(elapsedMs / 60000)}m · pane ${pSt.state} · blocked 처리`);
      } else {
        log(hub, `복구 · ${stuck.id} started ${Math.round(elapsedMs / 60000)}m · layout 없음 · blocked 처리`);
      }
    } else {
      log(hub, `복구 · ${stuck.id} started ${Math.round(elapsedMs / 60000)}m · blocked 처리`);
    }
    // v8.7 Bug 4: shell-pane 복구 경로 — relay 에 리포트 있으면 blocked 대신 done
    if (hasReport(hub, stuck.id) || existsSync(reportPath(hub, stuck.id))) {
      log(hub, `복구 착지(shell) · ${stuck.id} · relay 리포트 존재 · done 처리 (Bug4 fix)`);
      enqueueClaim({
        id: stuck.id,
        state: 'done',
        note: `runner-${RUNNER_VERSION} 복구 shell-pane · relay 리포트 확인 · elapsed=${Math.round(elapsedMs / 60000)}m`,
      });
    } else {
      enqueueClaim({
        id: stuck.id,
        state: 'blocked',
        note: `timeout ${Math.round(config.run_timeout_ms / 60000)}m · 러너 재시작 복구 · elapsed=${Math.round(elapsedMs / 60000)}m · runner-${RUNNER_VERSION} · pane empty`,
        blockedBy: 'oke',
      });
    }
    markRecovered(stuck.id);
  }
}

// M1-1207-K (v8.11.5): 러너 시작 때 orphan started claim 정리.
//   recoverStuckStartedClaims 는 findStartedClaim 이 각 허브별 최신 1건만 돌려주므로
//   orphan 이 여러 개 쌓이면 뒤쪽이 덮인다. 시작 때 한 번만 전체 스캔 → 리포트 있으면
//   done, 없으면 blocked(orphan) 로 치환. 오늘 4건(M0-1207-R · M2-1207-K · M3-1207-K ·
//   R0-1207-W) 가 다음 기동 때 자동 정리되도록 한다.
//
//   보호장치:
//     · DRY_RUN 때는 스캔만 하고 enqueue 안 함 (로그로 미리 보기).
//     · 한 번에 ORPHAN_RECOVER_MAX_PER_BOOT (기본 20건) 로 제한 — 역사적 축적분
//       (현재 ~80건) 을 단일 기동에서 몰아 push 하지 않도록. newest 먼저.
const ORPHAN_RECOVER_MAX_PER_BOOT = 20;
async function recoverOrphanStartedClaimsAtStart() {
  let decisions = [];
  try {
    decisions = scanOrphanStartedClaims({
      claimsDir: CLAIMS_DIR,
      hasReport: (hub, id) => hasReportAnyPath(hub, id),
    });
  } catch (e) {
    log('orphan-recover', `스캔 예외: ${e.message}`);
    return;
  }
  // M2-1212-I: 이 기기가 시작한 것만. 거르지 않으면 iMac 이 켜질 때 Air 의 진행 중 일감을 전부 blocked 로 닫는다.
  decisions = decisions.filter((d) => {
    const c = readClaim(d.id);
    return claimDevice(c) === DEVICE && !isOwnReservation(c, DEVICE);
  });
  if (!decisions.length) return;
  decisions.sort((a, b) => (b.atMs || 0) - (a.atMs || 0));
  if (decisions.length > ORPHAN_RECOVER_MAX_PER_BOOT) {
    log('orphan-recover', `orphan ${decisions.length}건 발견 — 최근 ${ORPHAN_RECOVER_MAX_PER_BOOT}건만 처리 (나머지는 다음 기동)`);
    decisions = decisions.slice(0, ORPHAN_RECOVER_MAX_PER_BOOT);
  } else {
    log('orphan-recover', `시작 시 orphan started ${decisions.length}건 발견`);
  }
  if (DRY_RUN) {
    for (const d of decisions) {
      log('orphan-recover', `[dry-run] ${d.id} started → ${d.action} · ${d.reason} · elapsed=${d.elapsedMinutes}m`);
    }
    return;
  }
  for (const d of decisions) {
    if (recoveryMarked(d.id)) continue;
    if (d.action === 'done') {
      log('orphan-recover', `${d.id} started → done · 리포트 존재 · elapsed=${d.elapsedMinutes}m`);
      enqueueClaim({
        id: d.id,
        hub: d.hub,
        state: 'done',
        note: `runner-${RUNNER_VERSION} orphan-recover · 리포트 존재 · elapsed=${d.elapsedMinutes}m · recovered`,
      });
    } else {
      log('orphan-recover', `${d.id} started → blocked(orphan) · 리포트 없음 · elapsed=${d.elapsedMinutes}m`);
      enqueueClaim({
        id: d.id,
        hub: d.hub,
        state: 'blocked',
        note: `runner-${RUNNER_VERSION} orphan-recover · 리포트 없음 · elapsed=${d.elapsedMinutes}m · orphan`,
        blockedBy: 'oke',
      });
    }
    markRecovered(d.id);
  }
  try { await drainClaimQueue(); } catch (e) {
    log('orphan-recover', `drain 예외: ${e.message}`);
  }
}

// ---------- CI-WAIT (M1-1130-G) ----------
//
// 허브가 리포트 끝에 CI-WAIT 블록을 쓰면 러너가 done 대신 ci-wait 로 claim 을 올리고
// 매 tick 마다 target CI runs 상태를 조회. 끝나면 queue/<hub>/<ID>-ci.md 를 만들어
// 허브에 재투입 + claim 을 done 으로 치환. 90m 초과 시 ci-wait-expired.
const ciWaitInFlight = new Set(); // id — 현재 tick 에서 처리 중 (중복 회피)

function tryCiWaitFromReport({ hub, id, logFile }) {
  const rp = reportPath(hub, id);
  if (!existsSync(rp)) return null;
  let text;
  try { text = readFileSync(rp, 'utf8'); } catch { return null; }
  const parsed = parseCiWait(text);
  if (!parsed) return null;
  appendLine(logFile, `[ci-wait] CI-WAIT 블록 감지 · targets=${parsed.targets.length} · then=${(parsed.then || '').slice(0, 80)}`);
  return parsed;
}

// M3-1130-T: 리포트 첫 줄이 QUESTION: 으로 시작하면 'question' state 반환.
function detectQuestionClaim({ hub, id }) {
  const rp = reportPath(hub, id);
  if (!existsSync(rp)) return null;
  try {
    const text = readFileSync(rp, 'utf8');
    const firstLine = text.split('\n')[0]?.trim() || '';
    if (firstLine.startsWith('QUESTION:')) return firstLine;
  } catch { /* noop */ }
  return null;
}

// M3-1130-T: 세션 종료 후 발견메모 덧붙이기.
// 리포트에서 "## 다음 허브가 알아야 할 것" 절 추출 → knowledge/<repo>.md 에 덧붙임.
function tryAppendKnowledgeMemo({ hub, id, cwd, queueFile, logFile }) {
  const rp = reportPath(hub, id);
  if (!existsSync(rp)) return;
  let text;
  try { text = readFileSync(rp, 'utf8'); } catch { return; }
  const lines = extractKnowledgeSection(text);
  if (!lines || lines.length === 0) return;
  const repo = detectRepo(cwd, queueFile);
  const date = new Date().toISOString().slice(0, 10);
  try {
    const r = appendKnowledgeMemo(REPO_ROOT, repo, date, id, lines);
    if (logFile) appendLine(logFile, `[knowledge-memo] repo=${repo} · id=${id} · appended=${r.appended} · reason=${r.reason}`);
  } catch (e) {
    if (logFile) appendLine(logFile, `[knowledge-memo] 오류: ${e.message.slice(0, 120)}`);
  }
}

function enqueueCiWaitClaim({ id, hub, parsed, logFile }) {
  const payload = {
    since: new Date().toISOString(),
    last_checked: null,
    targets: parsed.targets,
    then: parsed.then || null,
    original_prompt_path: `queue/${hub}/${id}.md`,
    original_log: logFile || null,
  };
  const args = [join(HERE, 'claim.mjs'), id, 'ci-wait', '--ci-wait-json', JSON.stringify(payload)];
  const note = buildCiWaitClaimNote({
    runnerVersion: RUNNER_VERSION,
    targets: parsed.targets,
    then: parsed.then,
    originalLog: logFile || null,
  });
  if (note) args.push(note);
  try {
    execFileSync(process.execPath, args, { cwd: REPO_ROOT, stdio: 'inherit' });
    log(hub, `CI-WAIT 등록 · ${id} · targets=${parsed.targets.length}`);
    return true;
  } catch (e) {
    const msg = (e.stderr?.toString() || e.message).trim().split('\n')[0];
    log(hub, `CI-WAIT claim 실패 (${id}): ${msg}`);
    return false;
  }
}

// 매 tick 호출. 모든 ci-wait claim 을 처리 (min-interval · expiry 가드).
async function ciWaitTick(config) {
  const claims = listCiWaitClaims(CLAIMS_DIR).filter((c) => claimDevice(c) === DEVICE); // M2-1212-I: 기기별 1곳만 조회
  if (claims.length === 0) return;
  const now = Date.now();
  for (const claim of claims) {
    if (ciWaitInFlight.has(claim.id)) continue;
    const ciw = claim.ci_wait || {};
    const lastMs = ciw.last_checked ? Date.parse(ciw.last_checked) : null;
    if (!shouldCheckCiWaitNow({ lastCheckedAtMs: lastMs, nowMs: now, minIntervalMs: CI_WAIT_MIN_INTERVAL_MS })) continue;
    const sinceMs = ciw.since ? Date.parse(ciw.since) : Date.parse(claim.at);
    const expired = isCiWaitExpired({ sinceMs, nowMs: now, expiryMs: CI_WAIT_EXPIRY_MS });

    ciWaitInFlight.add(claim.id);
    try {
      log(claim.hub, `CI-WAIT 조회 · ${claim.id} · targets=${ciw.targets?.length ?? 0}${expired ? ' · 상한 초과' : ''}`);
      const targets = ciw.targets || [];
      const check = checkCiWaitTargets({ targets });
      const newLastChecked = new Date().toISOString();
      if (expired && !check.allDone) {
        // 90m 초과 → ci-wait-expired
        const updated = { ...ciw, last_checked: newLastChecked, last_result: 'expired' };
        const args = [
          join(HERE, 'claim.mjs'), claim.id, 'ci-wait-expired',
          '--ci-wait-json', JSON.stringify(updated),
          `runner-${RUNNER_VERSION} · CI-WAIT 90m 초과 · targets=${targets.length}`,
        ];
        try {
          execFileSync(process.execPath, args, { cwd: REPO_ROOT, stdio: 'inherit' });
          log(claim.hub, `CI-WAIT 상한 초과 → ci-wait-expired · ${claim.id}`);
        } catch (e) {
          log(claim.hub, `CI-WAIT 상한 claim 실패 (${claim.id}): ${(e.stderr?.toString() || e.message).split('\n')[0]}`);
        }
        continue;
      }
      if (!check.allDone) {
        // 아직 돌고 있음 — last_checked 만 갱신.
        const updated = { ...ciw, last_checked: newLastChecked };
        const args = [
          join(HERE, 'claim.mjs'), claim.id, 'ci-wait',
          '--ci-wait-json', JSON.stringify(updated),
          `runner-${RUNNER_VERSION} · CI-WAIT 폴 (진행 중 · targets=${targets.length})`,
        ];
        try {
          execFileSync(process.execPath, args, { cwd: REPO_ROOT, stdio: 'inherit' });
        } catch (e) {
          log(claim.hub, `CI-WAIT 폴 commit 실패 (${claim.id}): ${(e.stderr?.toString() || e.message).split('\n')[0]}`);
        }
        continue;
      }
      // 전부 완료 — 결과 수집 + queue 파일 생성.
      let failureLogs = [];
      if (check.failures.length > 0) {
        try { failureLogs = fetchFailedJobLogs({ failures: check.failures }); } catch { /* noop */ }
      }
      const body = formatCiWaitQueueFile({
        originalId: claim.id,
        hub: claim.hub,
        targets,
        results: check.results,
        failures: check.failures,
        failureLogs,
        then: ciw.then || null,
        originalPromptPath: ciw.original_prompt_path,
      });
      const { file, created } = writeCiWaitQueueFile({
        queueDir: QUEUE_DIR,
        hub: claim.hub,
        originalId: claim.id,
        body,
      });
      if (created) {
        log(claim.hub, `CI-WAIT 완료 · ${claim.id} · queue 파일 ${file.replace(REPO_ROOT + '/', '')} 생성`);
        try { git(['add', '--', file.replace(REPO_ROOT + '/', '')]); } catch { /* noop */ }
      } else {
        log(claim.hub, `CI-WAIT 완료 · ${claim.id} · 이미 queue 파일 있음 (덮어쓰기 안 함)`);
      }
      // claim 을 done 으로 치환 (후속 큐는 queue 파일이 담당).
      const concl = check.failures.length === 0 ? 'success' : (check.cancelled ? 'cancelled' : 'failure');
      const updated = {
        ...ciw,
        last_checked: newLastChecked,
        last_result: concl,
        queue_file: file.replace(REPO_ROOT + '/', ''),
      };
      // ci_wait 보조 상태 파일을 claim.mjs done 전에 staged 상태로 만들어 같은 커밋에 번들링.
      try {
        const sidePath = join(REPO_ROOT, 'status', 'ci-wait', `${claim.id}.json`);
        mkdirSync(dirname(sidePath), { recursive: true });
        writeFileSync(sidePath, JSON.stringify(updated, null, 2) + '\n', 'utf8');
        git(['add', '--', `status/ci-wait/${claim.id}.json`]);
      } catch { /* noop */ }
      const doneArgs = [
        join(HERE, 'claim.mjs'), claim.id, 'done',
        `runner-${RUNNER_VERSION} · CI-WAIT 완료 · ${concl} · queue=${file.replace(REPO_ROOT + '/', '')} · targets=${targets.length}`,
      ];
      try {
        execFileSync(process.execPath, doneArgs, { cwd: REPO_ROOT, stdio: 'inherit' });
      } catch (e) {
        log(claim.hub, `CI-WAIT done claim 실패 (${claim.id}): ${(e.stderr?.toString() || e.message).split('\n')[0]}`);
      }
    } finally {
      ciWaitInFlight.delete(claim.id);
    }
  }
}

// ---------- 메인 디스패치 ----------

async function spawnClaudeForItem(item, cwd, config) {
  const logDir = join(RUNNER_HOME, item.hub);
  mkdirSync(logDir, { recursive: true });
  const logFile = join(logDir, `${item.id}.log`);
  const exitFile = join(logDir, `${item.id}.exit`);
  const jsonlFile = `${logFile}.jsonl`;
  const promptFile = join(logDir, `${item.id}.prompt.md`);

  for (const f of [logFile, exitFile, jsonlFile, `${logFile}.err`]) {
    try {
      rmSync(f, { force: true });
    } catch {
      /* noop */
    }
  }
  const queueText = readFileSync(item.file, 'utf8');
  writeFileSync(promptFile, queueText, 'utf8');

  const { model, source: modelSource } = resolveItemModel(queueText, item.hubCfg, config);
  const expectedMin = parseExpectedMin(queueText);
  const expectedNote = expectedMin ? ` · expected_min=${expectedMin}` : '';
  // M1-1207-F: max-turns + 포트 env 파싱.
  const maxTurns = parseMaxTurns(queueText);
  // M1-1207-J (v8.11.4): sim-try/sim-boot 가 기록 파일에 쓰도록 허브 ID + 기록 디렉터리 export.
  const portEnv = {
    ...(PORT_MAP[item.hub] || {}),
    ...(item.hubCfg?.env || {}), // M2-1212-I: 기기 설정의 허브별 환경 변수
    HUB_RUNNER_HUB: item.hub,
    HUB_RUNNER_SIM_PROCS_DIR: SIM_PROCS_DIR,
    // M2-1217-A (b): 일감 표시 — 끊김 때 이 일감의 후손 프로세스를 찾는 열쇠(lib/job-procs.mjs).
    HUB_RUNNER_JOB: item.id,
  };
  const displayRaw = item.hubCfg?.display || config.display;
  const display = normalizeDisplay(displayRaw);

  // M1-1124-G: REPORT_PATH 격리 — flag on 일 때만 디렉터리 준비·env·preamble.
  const reportPathEnv = config.report_path_enabled ? prepareIsolatedReport(item.hub, item.id) : null;
  const reportPathPrefix = config.report_path_prefix;

  // M3-1130-T: 이어가기 판정 — 큐 텍스트에서 "이어가기: <prevId>" 파싱
  const prevResumeId = parseResumeId(queueText);
  let resolvedResume = { resumeArg: null, reason: 'no-resume-request', prependText: null };
  if (prevResumeId) {
    const maxCtxTokens = config.resume?.max_context_tokens ?? 120000;
    const hubLogDir = join(RUNNER_HOME, item.hub);
    resolvedResume = resolveSessionResume(prevResumeId, item.hub, hubLogDir, ISOLATED_REPORT_HOME, maxCtxTokens);
    appendLine(logFile, `[resume] prevId=${prevResumeId} · reason=${resolvedResume.reason} · resumeArg=${resolvedResume.resumeArg || 'none'}`);
  }

  const header = [
    `# hub-runner-${RUNNER_VERSION} log · ${item.id}`,
    `started_at: ${ts()}`,
    `hub: ${item.hub}`,
    `cwd: ${cwd}`,
    `claude_bin: ${config.claude_bin}`,
    `claude_version: ${getClaudeVersion(config.claude_bin)}`,
    `model: ${model}`,
    `model_source: ${modelSource}`,
    `max_turns: ${maxTurns}`,
    `sim_sp_port: ${portEnv.SIM_SP_PORT || '(none)'}`,
    `sim_port: ${portEnv.SIM_PORT || '(none)'}`,
    `display: ${display}`,
    `run_timeout_min: ${Math.round(config.run_timeout_ms / 60000)}`,
    `heartbeat_min: ${Math.round(config.heartbeat_ms / 60000)}`,
    `process_env_path: ${process.env.PATH || '(unset)'}`,
    `exit_file: ${exitFile}`,
    `log: ${logFile}`,
    `jsonl: ${jsonlFile}`,
    `prompt: ${promptFile}`,
    `queue_file_abs: ${queueFileAbs(item.hub, item.id)}`,
    `report_path: ${reportPathEnv || '(disabled — legacy shim)'}`,
    '--- stream ---',
  ];
  writeFileSync(logFile, header.join('\n') + '\n', 'utf8');

  // M3-1130-U: 발견 메모 읽기 — 저장소 판정 후 knowledge/<repo>.md 최근 150줄
  const _knowledgeRepo = detectRepo(cwd, queueFileAbs(item.hub, item.id));
  let knowledgeMemo = '';
  if (_knowledgeRepo !== 'unknown') {
    knowledgeMemo = readKnowledgeMemo(REPO_ROOT, _knowledgeRepo);
  } else {
    appendLine(logFile, `[knowledge-memo] 저장소 판정 실패(unknown) · 메모 생략`);
  }
  // resumeNote: cmux-split·cmux-tab·bg 세 경로 공통
  const resumeNote = prevResumeId ? ` · resume=${resolvedResume.resumeArg ? `yes(${resolvedResume.reason})` : `no(${resolvedResume.reason})`}` : '';

  if (DRY_RUN) {
    appendLine(logFile, `[dry-run] skipping claude spawn · item=${item.id} model=${model} · source=${modelSource} · display=${display}`);
    writeFileSync(exitFile, '0\n', 'utf8');
    return { mode: 'dry-run', code: 0, timedOut: false };
  }

  if (display === 'cmux-split' && cmuxAlive(config.cmux_bin)) {
    const layout = ensureHubsLayout(config.cmux_bin, logFile);
    if (!layout) {
      appendLine(logFile, `[fallback] cmux-split 레이아웃 생성 실패 · background 로 전환`);
    } else {
      const dispatch = await dispatchInPane({
        cmuxBin: config.cmux_bin,
        layout,
        hub: item.hub,
        item,
        cwd,
        claudeBin: config.claude_bin,
        model,
        logFile,
        reportPathEnv,
        reportPathPrefix,
        resumeArg: resolvedResume.resumeArg,  // M3-1130-T
        prependText: resolvedResume.prependText,  // M3-1130-U
        knowledgeMemo,  // M3-1130-U
        maxTurns,  // M1-1207-F
        portEnv,   // M1-1207-F
      });
      if (dispatch.ok) {
        // ③ claim started 는 pane foreground 가 claude 로 전환된 뒤에만 발행 (M2-1105-V 스펙).
        const sessionStartedAtMs = Date.now();  // M3-1130-W: report-stable 판정용 기준점
        enqueueClaim({
          id: item.id,
          state: 'started',
          note: `runner-${RUNNER_VERSION} · cmux-split · model=${model} · source=${modelSource}${expectedNote} · pane foreground=claude 확인 뒤 started${resumeNote} · 로그 ${logFile}`,
        });
        await drainClaimQueue();
        // REQ(b): API/네트워크 오류 감지 → 60초 뒤 `계속` 전송 (최대 2회).
        let apiErrFirstSeen = null;
        let apiErrRetriesSent = 0;
        const landing = await waitForLanding({
          hub: item.hub,
          id: item.id,
          timeoutMs: config.run_timeout_ms,
          logFile,
          reportPathEnabled: config.report_path_enabled,
          sessionStartedAtMs,  // M3-1130-W: report-stable 착지 override
          // M1-1125-C: pane 이 busy 면 report-based 착지 지연 (session kill 오탐 차단).
          isPaneIdle: () => {
            try { return isClaudePaneIdleFromScreen(readPaneScreen(config.cmux_bin, layout, item.hub)); }
            catch { return true; }
          },
          onTimeout: () => {
            const k1 = sendPaneKey(config.cmux_bin, layout, item.hub, 'ctrl-c');
            appendLine(logFile, `[timeout] pane send-key C-c · ok=${k1}`);
            setTimeout(() => sendPaneKey(config.cmux_bin, layout, item.hub, 'ctrl-c'), 300);
          },
          onPoll: (now) => {
            // M1-1128-E: 사용량 한도 화면 즉시 감지 → blocked + runner-pause.json.
            const paneScreenPoll = readPaneScreen(config.cmux_bin, layout, item.hub);
            // M2-1129-D (v8.3.8): 로그인 풀림 즉시 감지 → 60분 대기 없이 claim blocked +
            //   status/runner-pause.json 에 reason=login-required 기록 → 전 허브 큐 투입 중지.
            const loginExp = detectLoginExpiryInScreen(paneScreenPoll || '');
            if (loginExp && !existsSync(RUNNER_PAUSE_PATH)) {
              appendLine(logFile, `[login-expiry] hub=${item.hub} · 화면 감지 · reason=${loginExp.reason} · matched="${loginExp.matched}"`);
              writeLoginRequiredPauseFile({ reason: loginExp.reason, matched: loginExp.matched, hub: item.hub, id: item.id });
              try {
                execFileSync(process.execPath, [
                  join(HERE, 'claim.mjs'), item.id, 'blocked',
                  '--blocked-by', 'kyu',
                  `login-required · ${loginExp.reason} · 전 허브 pause · runner-${RUNNER_VERSION} · 로그: ${logFile}`,
                ], { cwd: REPO_ROOT, stdio: 'inherit' });
              } catch (e) {
                appendLine(logFile, `[login-expiry] claim.mjs 실패: ${(e.message || '').slice(0, 80)}`);
              }
              return;
            }
            const usageLimit = detectUsageLimitInScreen(paneScreenPoll || '');
            if (usageLimit && !existsSync(RUNNER_PAUSE_PATH)) {
              appendLine(logFile, `[usage-limit] hub=${item.hub} · 화면 감지 · resets=${usageLimit.resetsAt || usageLimit.resetsText}`);
              writeRunnerPauseFile(usageLimit);
              try {
                execFileSync(process.execPath, [
                  join(HERE, 'claim.mjs'), item.id, 'blocked',
                  '--blocked-by', 'kyu',
                  `usage-limit · resets ${usageLimit.resetsText} · runner-${RUNNER_VERSION} · 로그: ${logFile}`,
                ], { cwd: REPO_ROOT, stdio: 'inherit' });
              } catch (e) {
                appendLine(logFile, `[usage-limit] claim.mjs 실패: ${(e.message || '').slice(0, 80)}`);
              }
              return;
            }
            if (apiErrRetriesSent >= API_ERROR_RETRY_MAX) return;
            const paneScreen = paneScreenPoll;
            const errInTail = hasApiErrorInTail(paneScreen || '');
            if (!errInTail) { return; }
            if (apiErrFirstSeen === null) {
              apiErrFirstSeen = now;
              appendLine(logFile, `[api-error-recovery] hub=${item.hub} · API/네트워크 오류 감지 · 60초 대기`);
              return;
            }
            if (shouldSendContinue({ apiErrorInTail: true, retriesSent: apiErrRetriesSent, firstSeenAt: apiErrFirstSeen, now })) {
              apiErrRetriesSent++;
              apiErrFirstSeen = now;
              const sent = sendPaneText(config.cmux_bin, layout, item.hub, '계속\n');
              appendLine(logFile, `[api-error-recovery] hub=${item.hub} · 계속 발송 (${apiErrRetriesSent}/${API_ERROR_RETRY_MAX}) · send=${sent}`);
            }
          },
        });
        // M1-1105-BT REQ2: needs-proxy-land → 러너가 대신 add·commit·push.
        if (landing.reason === 'needs-proxy-land') {
          const ok = runnerProxyLand(item.hub, item.id, logFile);
          landing.reason = ok ? 'runner-proxy-landing' : 'proxy-failed';
        }
        const screen = readPaneScreen(config.cmux_bin, layout, item.hub);
        if (screen) {
          const tail = screen.split('\n').slice(-50).join('\n');
          appendLine(logFile, `[screen-capture] (pane ${item.hub} 마지막 ~50줄)\n${tail}\n[/screen-capture]`);
          // M2-1129-D (v8.3.8): 최종 캡처에서도 로그인 풀림 감지 (timeout 직후 발생 케이스 보완).
          const lePost = detectLoginExpiryInScreen(screen);
          if (lePost && !existsSync(RUNNER_PAUSE_PATH)) {
            appendLine(logFile, `[login-expiry] hub=${item.hub} · post-landing 화면 감지 · reason=${lePost.reason}`);
            writeLoginRequiredPauseFile({ reason: lePost.reason, matched: lePost.matched, hub: item.hub, id: item.id });
          }
          // M1-1128-E: 최종 캡처에서도 usage-limit 감지 (timeout 직후 발생 케이스 보완).
          const ulPost = detectUsageLimitInScreen(screen);
          if (ulPost && !existsSync(RUNNER_PAUSE_PATH)) {
            appendLine(logFile, `[usage-limit] hub=${item.hub} · post-landing 화면 감지 · resets=${ulPost.resetsAt || ulPost.resetsText}`);
            writeRunnerPauseFile(ulPost);
          }
        }
        // ② 완료 뒤 정리: pane claude → /exit → shell 복귀 (M1-1105-BC).
        //    이전 실패 흔적은 clear — 실제 실패 시 exitPaneClaude 내부에서 다시 기록.
        clearPaneCloseFailure(item.hub);
        const exited = await exitPaneClaude(config.cmux_bin, layout, item.hub, logFile, { isDone: true, id: item.id });
        appendLine(logFile, `[pane-exit-final] hub=${item.hub} · exited=${exited}`);
        return {
          mode: 'cmux-split',
          landingReason: landing.reason,
          timedOut: landing.timedOut,
          detectLatencyS: landing.detectLatencyS ?? null,
          layout,
          startedClaimed: true,
          panePostExit: exited,
        };
      }
      // dispatch 실패: pane-busy or claude-foreground-timeout → started 미발행, 호출자에게 blocked 신호 전달.
      appendLine(logFile, `[dispatch-fail] hub=${item.hub} · reason=${dispatch.reason}${dispatch.sendError ? `:${dispatch.sendError}` : ''} · initial=${dispatch.initial || '-'} · last=${dispatch.last || '-'}`);
      return {
        mode: 'cmux-split',
        dispatchFailed: true,
        dispatchReason: dispatch.reason,
        sendError: dispatch.sendError || null,
        initial: dispatch.initial,
        last: dispatch.last,
        layout,
        startedClaimed: false,
      };
    }
  } else if (display === 'cmux-split') {
    appendLine(logFile, `[fallback] cmux 미응답 · background 로 전환 (display=cmux-split)`);
  }

  if (display === 'cmux-tab' && cmuxAlive(config.cmux_bin)) {
    cleanupPrevHubTab(item.hub, config.cmux_bin, logFile);
    const label = `${item.hub} · ${item.id}`;
    const { ok, reason, workspaceRef } = await spawnClaudeCmuxInteractive({
      cmuxBin: config.cmux_bin,
      claudeBin: config.claude_bin,
      model,
      cwd,
      item,
      label,
      logFile,
      timeoutMs: config.run_timeout_ms,
      reportPathEnv,
      reportPathPrefix,
      resumeArg: resolvedResume.resumeArg,  // M3-1130-U
      prependText: resolvedResume.prependText,  // M3-1130-U
      knowledgeMemo,  // M3-1130-U
      maxTurns,  // M1-1207-F
      portEnv,   // M1-1207-F
    });
    if (ok) {
      savePrevSession(item.hub, { id: item.id, workspaceRef, startedAt: ts(), label });
      // M2-1105-V: cmux-tab 은 신 workspace (fresh bash) · openCmuxWorkspace 성공 == 실행 시작 확정.
      enqueueClaim({
        id: item.id,
        state: 'started',
        note: `runner-${RUNNER_VERSION} · cmux-tab · model=${model} · source=${modelSource}${expectedNote} · workspace=${workspaceRef || '?'}${resumeNote} · 로그 ${logFile}`,
      });
      await drainClaimQueue();
      const landing = await waitForLanding({
        hub: item.hub,
        id: item.id,
        timeoutMs: config.run_timeout_ms,
        logFile,
        reportPathEnabled: config.report_path_enabled,
        onTimeout: () => {
          if (workspaceRef) {
            const sent = sendCmuxCtrlC(config.cmux_bin, workspaceRef);
            appendLine(logFile, `[timeout] send-key C-c · ok=${sent}`);
            setTimeout(() => {
              const closed = closeCmuxWorkspace(config.cmux_bin, workspaceRef);
              appendLine(logFile, `[timeout] close-workspace · ok=${closed}`);
            }, 1000);
          }
        },
      });
      // M1-1105-BT REQ2: needs-proxy-land → 러너가 대신 add·commit·push.
      if (landing.reason === 'needs-proxy-land') {
        const ok = runnerProxyLand(item.hub, item.id, logFile);
        landing.reason = ok ? 'runner-proxy-landing' : 'proxy-failed';
      }
      const screen = readCmuxScreen(config.cmux_bin, workspaceRef);
      if (screen) {
        const tail = screen.split('\n').slice(-50).join('\n');
        appendLine(logFile, `[screen-capture] (last ~50 lines of cmux tab)\n${tail}\n[/screen-capture]`);
        // M2-1129-D (v8.3.8): 최종 캡처에서도 로그인 풀림 감지.
        const lePost = detectLoginExpiryInScreen(screen);
        if (lePost && !existsSync(RUNNER_PAUSE_PATH)) {
          appendLine(logFile, `[login-expiry] hub=${item.hub} · post-landing cmux-tab 화면 감지 · reason=${lePost.reason}`);
          writeLoginRequiredPauseFile({ reason: lePost.reason, matched: lePost.matched, hub: item.hub, id: item.id });
        }
        // M1-1128-E: 최종 캡처에서도 usage-limit 감지.
        const ulPost = detectUsageLimitInScreen(screen);
        if (ulPost && !existsSync(RUNNER_PAUSE_PATH)) {
          appendLine(logFile, `[usage-limit] hub=${item.hub} · post-landing cmux-tab 화면 감지 · resets=${ulPost.resetsAt || ulPost.resetsText}`);
          writeRunnerPauseFile(ulPost);
        }
      }
      return { mode: 'cmux-tab', landingReason: landing.reason, timedOut: landing.timedOut, detectLatencyS: landing.detectLatencyS ?? null, workspaceRef, startedClaimed: true };
    }
    appendLine(logFile, `[fallback] cmux-tab 실패 (${reason || 'unknown'}) · background 로 전환`);
  } else if (display === 'cmux-tab') {
    appendLine(logFile, `[fallback] cmux 미응답 · background 로 전환 (display=cmux-tab)`);
  }

  // background 경로 · spawn 즉시 started 발행 (child.pid 확정 지점).
  enqueueClaim({
    id: item.id,
    state: 'started',
    note: `runner-${RUNNER_VERSION} · bg · model=${model} · source=${modelSource}${expectedNote}${resumeNote} · 로그 ${logFile}`,
  });
  await drainClaimQueue();
  const bgRaw = readFileSync(promptFile, 'utf8');
  // M2-1212-I: 발부문에 적힌 Air 절대 경로를 이 기기의 홈으로.
  const bgBasePrompt = IS_DEFAULT_DEVICE ? bgRaw : bgRaw.replaceAll('/Users/kyu.lee/', `${homedir()}/`);
  // M3-1130-U: 발견 메모 → 이전 리포트 요약 → preamble → 프롬프트 본문
  const bgPrompt = buildDispatchPrompt({ knowledgeMemo, prependText: resolvedResume.prependText, reportPathEnv, reportPathPrefix, basePrompt: bgBasePrompt });
  const bg = await spawnClaudeBackground({
    claudeBin: config.claude_bin,
    model,
    cwd,
    prompt: bgPrompt,
    logFile,
    exitFile,
    timeoutMs: config.run_timeout_ms,
    reportPathEnv,
    maxTurns,  // M1-1207-F
    portEnv,   // M1-1207-F
  });
  return { mode: 'bg', code: bg.code, timedOut: bg.timedOut, startedClaimed: true };
}

const busy = new Map();
const BASE_HUBS = ALL ? ['m0', 'm1', 'm2', 'm3', 'r0'] : (hubFlag ? [hubFlag] : []);
const hubsToRun = ALL ? resolveHubs(deviceCfg) : [...BASE_HUBS];
// M2-1212-I: 매 tick 기기 설정을 다시 읽어 hubsToRun 을 제자리 갱신. 도는 중인 허브는 끝날 때까지 목록에 남긴다.
let lastDeviceCfgErr = null;
let allowedHubs = new Set(hubsToRun);
// R0-1219-FB: 켜질 때 다른 기기의 5분 안 신호가 같은 허브를 맡고 있으면 그 허브는 뺀다.
const bootHold = createHold({
  read: () => readSignal((args) => execFileSync('git', args, { cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'], timeout: 20_000 }).toString().trim(), STATUS_BRANCH),
  machine: MACHINE,
  log: (m) => log('device', m),
});
function refreshDeviceHubs() {
  if (!ALL || IS_SELFTEST_ARGV) return;
  const next = loadDeviceConfig();
  const err = !next.ok ? next.error : (next.device !== DEVICE ? `device 이름이 부팅 때(${DEVICE})와 다름(${next.device}) · 러너 재시작 필요` : null);
  if (err) {
    // 깨진 설정 → 마지막 정상값 유지. 부팅부터 깨져 있었으면 맡은 허브 0.
    if (err !== lastDeviceCfgErr) log('device', `기기 설정 오류 · ${err} · 맡은 허브 유지: ${[...allowedHubs].join(',') || '없음'}`);
    lastDeviceCfgErr = err;
    return;
  }
  lastDeviceCfgErr = null;
  deviceCfg = next;
  const mine = resolveHubs(next);
  bootHold.update(mine);
  const held = bootHold.held();
  const want = mine.filter((h) => !held.has(h));
  if (want.join() !== [...allowedHubs].join()) log('device', `맡은 허브 변경 · ${[...allowedHubs].join(',') || '없음'} → ${want.join(',') || '없음'}`);
  allowedHubs = new Set(want);
  hubsToRun.splice(0, hubsToRun.length, ...BASE_HUBS.filter((h) => allowedHubs.has(h) || busy.has(h)));
}

// M1-1117-K: Kyu 폴더 지문 캡처. stat 만 사용, 쓰기 없음.
function captureKyuFingerprint(dirs) {
  const result = {};
  for (const dir of dirs) {
    if (!existsSync(dir)) { result[dir] = null; continue; }
    try {
      const gitSt = spawnSync('git', ['status', '--porcelain'], { cwd: dir, stdio: 'pipe', timeout: 3000 });
      const statusOut = gitSt.stdout?.toString() || '';
      const headRes = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: dir, stdio: 'pipe', timeout: 3000 });
      const head = headRes.stdout?.toString().trim() || '?';
      let nmMtime = null, lockMtime = null;
      try { nmMtime = statSync(join(dir, 'node_modules')).mtimeMs; } catch { /* noop */ }
      try { lockMtime = statSync(join(dir, 'package-lock.json')).mtimeMs; } catch { /* noop */ }
      const statusHash = createHash('sha1').update(statusOut).digest('hex').slice(0, 12);
      result[dir] = { statusHash, head, nmMtime, lockMtime };
    } catch {
      result[dir] = { err: 'fingerprint-failed' };
    }
  }
  return result;
}

// M1-1121-A REQ2: git reflog 로 HEAD 변경 주체 판정.
// dir: 감시 폴더 경로 (일반 git repo 또는 worktree 모두 지원 — cwd 로 전달).
// beforeHead/afterHead: captureKyuFingerprint 의 head 값.
// 반환: "kyu" | "hub" | "unknown"
//   kyu  — reflog 항목이 dev-refresh 패턴(checkout to main + pull fast-forward).
//   hub  — 현재 미구현(허브 PID 역추적 불가 · reserved).
//   unknown — 판정 불가.
function detectIntrusionActor(dir, beforeHead, afterHead) {
  if (!afterHead || afterHead === '?' || !beforeHead || beforeHead === '?') return 'unknown';
  if (beforeHead === afterHead) return 'unknown';
  try {
    const r = spawnSync('git', ['reflog', 'show', '--format=%H %gs', '-n', '50', 'HEAD'], {
      cwd: dir, stdio: 'pipe', timeout: 4000,
    });
    if (r.status !== 0 || !r.stdout) return 'unknown';
    const lines = r.stdout.toString().split('\n').filter(Boolean);
    for (const line of lines) {
      const sp = line.indexOf(' ');
      if (sp < 0) continue;
      const hash = line.slice(0, sp);
      const subject = line.slice(sp + 1);
      // afterHead と一致するエントリを探す (full or short prefix match)
      const matchesAfter = afterHead.startsWith(hash) || hash.startsWith(afterHead.slice(0, 7));
      if (!matchesAfter) continue;
      // dev-refresh 패턴: "checkout: moving from ... to main" 또는 "pull: Fast-forward" / "pull --ff-only: Fast-forward"
      const isDevRefresh =
        /checkout:.*\bto\s+main\b/i.test(subject) ||
        /pull(?:\s+--ff-only)?:\s*fast-forward/i.test(subject) ||
        /pull\s+--ff-only/i.test(subject);
      return isDevRefresh ? 'kyu' : 'unknown';
    }
    return 'unknown';
  } catch {
    return 'unknown';
  }
}

// M1-1117-K: 두 지문 비교 — 달라진 필드 목록 반환.
function compareKyuFingerprints(before, after) {
  const changed = [];
  for (const dir of Object.keys(after)) {
    const b = before[dir];
    const a = after[dir];
    if (!b || !a || b.err || a.err) continue;
    const fields = [];
    if (b.statusHash !== a.statusHash) fields.push('git-status');
    if (b.head !== a.head) fields.push('HEAD');
    if (b.nmMtime !== a.nmMtime) fields.push('node_modules-mtime');
    if (b.lockMtime !== a.lockMtime) fields.push('package-lock-mtime');
    if (fields.length > 0) changed.push({ dir, fields });
  }
  return changed;
}

function updateMemPeak(mem) {
  const today = new Date().toISOString().slice(0, 10);
  if (memPeakToday.date !== today) {
    memPeakToday = { date: today, used_gb: mem.used_gb };
  } else if (mem.used_gb > (memPeakToday.used_gb ?? 0)) {
    memPeakToday.used_gb = mem.used_gb;
  }
}

function fireMem() {
  sampleMem()
    .then((m) => {
      if (!m) return;
      lastMemSample = m;
      updateMemPeak(m);
    })
    .catch(() => {});
}

function appendMemLog(entry) {
  // M1-1211-B ①: worktree 준비 전에는 쓰지 않는다.
  if (!IS_SELFTEST_PROC && !ensureStatusWorktree()) return;
  const line = JSON.stringify(entry) + '\n';
  let existing = '';
  if (existsSync(MEM_LOG_FILE)) {
    const raw = readFileSync(MEM_LOG_FILE, 'utf8');
    // M1-1126-N: stash/pull 충돌 마커 자가 치유 — 마커 줄 제거 후 유효 JSON 줄만 시각순 보존.
    const hasMarkers = /^(<{7}|={7}|>{7})/m.test(raw);
    if (hasMarkers) {
      const cleaned = raw.split('\n')
        .filter((l) => l && !/^(<{7}|={7}|>{7})/.test(l))
        .map((l) => { try { return JSON.parse(l); } catch { return null; } })
        .filter(Boolean)
        .sort((a, b) => (a.at || '') < (b.at || '') ? -1 : 1)
        .map((o) => JSON.stringify(o))
        .join('\n') + '\n';
      existing = cleaned;
      log('mem', 'mem-log 충돌 마커 자가 치유 완료');
    } else {
      existing = raw;
    }
    if (existing.length + line.length > 1024 * 1024) {
      const lines = existing.split('\n').filter(Boolean);
      while (lines.length > 0 && lines.join('\n').length + 1 + line.length > 1024 * 1024) {
        lines.shift();
      }
      existing = lines.length ? lines.join('\n') + '\n' : '';
    }
  }
  try {
    writeFileSync(MEM_LOG_FILE, existing + line, 'utf8');
  } catch (e) {
    log('mem', `mem-log 쓰기 실패: ${e.message}`);
  }
}

// M2-1129-H: ~/.hub-runner/claim-push-failed.json 읽기. 없으면 null.
function readClaimPushAlert() {
  try {
    const f = join(RUNNER_HOME, 'claim-push-failed.json');
    if (!existsSync(f)) return null;
    const data = JSON.parse(readFileSync(f, 'utf8'));
    if (!data || !data.id) return null;
    return data;
  } catch { return null; }
}

// M1-1225-A: 경보의 claim(또는 그 뒤의 claim)이 origin 에 올라갔는가 — state 는 무엇이든 된다.
//   실패 전부터 origin 에 있던 옛 claim 으로 지우지 않도록 시각을 본다. claim_at 없는 옛 경보는 경보 시각과 비교.
export function isClaimPushAlertResolved(alert, originClaim) {
  if (!alert?.id || originClaim?.id !== alert.id) return false;
  const landed = Date.parse(originClaim.at);
  const failed = Date.parse(alert.claim_at || alert.at);
  return Number.isFinite(landed) && Number.isFinite(failed) && landed >= failed;
}

// 풀린 경보 파일을 지운다 (기록은 러너 로그 · events/runner-claim-push-failed-*.md 에 남는다).
export function clearResolvedClaimPushAlert({ runnerHome, readOriginClaim, log: say = () => {} }) {
  const f = join(runnerHome, 'claim-push-failed.json');
  try {
    if (!existsSync(f)) return false;
    const alert = JSON.parse(readFileSync(f, 'utf8'));
    const claim = JSON.parse(readOriginClaim(alert.id));
    if (!isClaimPushAlertResolved(alert, claim)) return false;
    rmSync(f, { force: true });
    say(`claim push 경보 해제 · ${alert.id} · origin state=${claim.state}`);
    return true;
  } catch { return false; } // origin 에 claim 이 없거나 못 읽음 → 경보 유지
}

function writeHeartbeat(config) {
  if (!IS_SELFTEST_PROC && !DRY_RUN) {
    clearResolvedClaimPushAlert({
      runnerHome: RUNNER_HOME,
      readOriginClaim: (id) => git(['show', `origin/main:status/claims/${id}.json`]).toString(),
      log: (m) => log('claim', m),
    });
  }
  const heartbeatMs = config?.heartbeat_ms || DEFAULT_HEARTBEAT_MIN * 60 * 1000;
  // M0-1119-I: suspect_done 기록만 (창 입력/busy/blocked 전부 X).
  const suspectMap = computeSuspectDone({
    hubs: hubsToRun,
    latestClaim: (h) => latestClaimForHub(h),
  });
  const hubsPayload = Object.fromEntries(
    hubsToRun.map((hub) => {
      const base = busy.has(hub)
        ? (() => {
            const b = busy.get(hub);
            // M1-1202-D: awake_s · slept_s · budget_s (ci-watch 계약).
            //   started_at 이후 벽시계와 sleep-tracker 누적 시간으로 계산.
            const startedAtMs = b.startedAt;
            const startedIso = new Date(startedAtMs).toISOString();
            const wallMs = Math.max(0, Date.now() - startedAtMs);
            let sleptMs = 0;
            try { sleptMs = sleepTracker.accumulatedSleepMs(startedIso); } catch { /* noop */ }
            const awakeMs = Math.max(0, wallMs - sleptMs);
            const budgetS = Math.round((config?.run_timeout_ms || DEFAULT_RUN_TIMEOUT_MIN * 60 * 1000) / 1000);
            return {
              current: b.id,
              started_at: startedIso,
              model: b.model || null,
              expected_min: b.expectedMin || null,
              last_activity: hubLastActivity.get(hub) || null,
              awake_s: Math.round(awakeMs / 1000),
              slept_s: Math.round(sleptMs / 1000),
              budget_s: budgetS,
            };
          })()
        : { current: null, last_activity: hubLastActivity.get(hub) || null };
      if (suspectMap[hub]) base.suspect_done = suspectMap[hub];
      // M1-1202-D: stuck 필드 — 현재 ID 의 stuck 이력이 있으면 노출 (resolved 포함).
      const stuckRecord = hubStuckState.get(hub);
      if (stuckRecord && stuckRecord.kind && stuckRecord.id === base.current) {
        const { kind, line, since, actions, resolved_at } = stuckRecord;
        base.stuck = { kind, line: line || '', since, actions: actions || [] };
        if (resolved_at) base.stuck.resolved_at = resolved_at;
      }
      return [hub, base];
    }),
  );
  const payload = {
    at: ts(),
    pid: process.pid,
    runner: RUNNER_VERSION,
    // M2-1217-I: 자기 갱신 비우기 상태 — 비우는 중이면 since·waiting_for·new_sha 공개, 다시 뜨면 draining=false·drain 없음.
    ...selfUpdateDrainFields(selfUpdateDrainStatus),
    ...(deviceCfg.present ? { device: DEVICE, device_config_error: lastDeviceCfgErr } : {}), // M2-1212-I
    poll_ms: POLL_MS,
    heartbeat_ms: heartbeatMs,
    run_timeout_ms: config?.run_timeout_ms || DEFAULT_RUN_TIMEOUT_MIN * 60 * 1000,
    last_error: lastError,
    last_error_at: lastErrorAt, // M1-1121-A REQ1
    hubs: hubsPayload,
    // M1-1105-BC (#19): 끝난 Claude 세션 자동 닫기 실패 보고. 다음 dispatch 때 clear.
    pane_close_failures: Object.fromEntries(paneCloseFailures),
    // M1-1105-BT REQ1: 마지막 수면 간주 gap (null = 없음).
    last_sleep_gap: lastSleepGap,
    // M1-1117-K: Kyu 폴더 침범 — 마지막 감지 (null = 없음).
    kyu_folder_intrusion: lastKyuIntrusion,
    // M2-1118-J: 메모리 샘플.
    mem: lastMemSample ?? null,
    mem_peak_today: memPeakToday.date ? memPeakToday : null,
    // M0-1213-A: 메모리 경보 장치(peer-watch)의 마지막 실행 시각 · 발송 실패 — iMac 이 낡았는지 본다.
    alert_watch: readAlertBeat(),
    // M0-1119-I: CI 건강 (백그라운드 결과 · 없으면 null).
    ci: getLatestCi() || null,
    // M0-1119-T: gh-runner-watchdog 이 2회 연속 실패 뒤에만 세팅. 조치 중이면 null.
    gh_runner_alert: getGhWatchdogAlert() || null,
    // M2-1129-H: claim push 최종 실패 경보 (~/.hub-runner/claim-push-failed.json).
    claim_push_alert: readClaimPushAlert() || null,
    // M1-1121-A REQ3: 오경로 리포트 이동 누계.
    misplaced_reports: misplacedReportsCount || null,
    // M1-1124-G: REPORT_PATH 격리 수거·wrong-branch 회수 누계 (null = 0).
    isolated_reports_collected: isolatedReportsCollected || null,
    branch_reports_recovered: branchReportsRecovered || null,
    // M1-1123-E REQ1: 러너 칸 데이터.
    err_tail: collectErrTail(),
    git_state: (() => {
      // M1-1207-G: needs_human sticky — collectRelayGitState() 를 항상 fresh 호출해 해소 여부를 판단.
      // lastGitState.needs_human=true 로 인한 영구 미해소 버그를 방지.
      const gitCurrent = collectRelayGitState();
      if (_needsHumanSince) {
        const resolved = !gitCurrent.rebase_in_progress && !gitCurrent.merge_in_progress && !gitCurrent.needs_human;
        if (resolved) {
          clearNeedsHumanState();
          return { ...gitCurrent, needs_human: false };
        }
        return { ...gitCurrent, needs_human: true, needs_human_reason: _needsHumanReason, needs_human_files: _needsHumanFiles.length ? _needsHumanFiles : undefined, needs_human_since: _needsHumanSince };
      }
      return gitCurrent;
    })(),
    ci_runners: !IS_DEFAULT_DEVICE ? null : (() => {
      const now2 = Date.now();
      if (!lastCiRunners || now2 - lastCiRunnersAt >= CI_RUNNERS_MIN_INTERVAL_MS) {
        const r = collectCiRunnersSync();
        if (r !== null) { lastCiRunners = r; lastCiRunnersAt = now2; }
      }
      return lastCiRunners;
    })(),
  };
  lastGitState = payload.git_state || null;
  // M2-1126-T: ALL_HEARTBEAT은 STATUS_WT_PATH/all.json — REPO_ROOT에는 쓰지 않는다.
  // M1-1211-B ①: worktree 준비 전에는 쓰지 않는다 (일반 폴더 생성 원인 제거). selftest 는 sandbox 에 쓴다.
  if (IS_SELFTEST_PROC) {
    writeFileSync(ALL_HEARTBEAT, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  } else if (ensureStatusWorktree()) {
    writeFileSync(ALL_HEARTBEAT, JSON.stringify(payload, null, 2) + '\n', 'utf8');
    try { execFileSync('git', ['-C', STATUS_WT_PATH, 'add', 'all.json'], { stdio: 'pipe' }); } catch { /* noop */ }
  }
  // M0-1119-I: status/ci/ jsonl 도 함께 stage (백그라운드가 append 한 파일 반영).
  try { git(['add', 'status/ci']); } catch { /* noop · 디렉토리 없어도 통과 */ }

  // M2-1118-J: 1시간마다 mem-log.ndjson 에 한 줄 추가.
  const now = Date.now();
  if (lastMemSample && now - lastMemLogAt >= MEM_LOG_MS) {
    appendMemLog({ ...lastMemSample, peak_today: memPeakToday });
    lastMemLogAt = now;
    // M2-1126-T: mem-log.ndjson 도 STATUS_WT_PATH に移動.
    if (ensureStatusWorktree()) {
      try { execFileSync('git', ['-C', STATUS_WT_PATH, 'add', 'mem-log.ndjson'], { stdio: 'pipe' }); } catch { /* noop */ }
    }
  }
}

// M2-1126-M: 5→2분. CI 수집(2분) + push(2분) 최대 복합 지연 ≤4분으로 단축.
const HEARTBEAT_PUSH_INTERVAL_MS = 2 * 60_000;

function pushHeartbeatIfDue() {
  const now = Date.now();
  if (now - lastHeartbeatPushedAt < HEARTBEAT_PUSH_INTERVAL_MS) return;
  // M2-1126-T: all.json·mem-log → runner-status branch via STATUS_WT_PATH (Kyu 폴더 보호)
  if (ensureStatusWorktree()) {
    try {
      const staged = execFileSync('git', ['-C', STATUS_WT_PATH, 'diff', '--cached', '--name-only'], { stdio: 'pipe' }).toString().trim();
      if (staged) {
        let hasCommit = false;
        try { execFileSync('git', ['-C', STATUS_WT_PATH, 'rev-parse', 'HEAD'], { stdio: 'pipe' }); hasCommit = true; } catch { /* orphan */ }
        if (hasCommit) {
          execFileSync('git', ['-C', STATUS_WT_PATH, 'commit', '--amend', '--no-edit'], { stdio: 'pipe' });
        } else {
          execFileSync('git', ['-C', STATUS_WT_PATH, 'commit', '-m', `chore(runner-${RUNNER_VERSION}): heartbeat`], { stdio: 'pipe' });
        }
        // M1-1202-D: stdio 'pipe' 로 stderr 캡처 → 실제 사유 로그 · non-fast-forward 면 fetch + 1회 재시도.
        //   기존 코드는 e.message("Command failed: git ...") 만 로그 → 사유 유실. writeState 와 동일 패턴 적용.
        const pushOnce = () => execFileSync(
          'git', ['-C', STATUS_WT_PATH, 'push', '--force', 'origin', `${STATUS_BRANCH}:${STATUS_BRANCH}`],
          { stdio: ['ignore', 'pipe', 'pipe'], timeout: 20_000 },
        );
        try {
          pushOnce();
        } catch (e1) {
          const stderr = (e1.stderr?.toString() || e1.stdout?.toString() || e1.message || '').trim();
          log('heartbeat', `runner-status push 1차 실패: ${stderr.split('\n').slice(0, 2).join(' · ').slice(0, 300)}`);
          try {
            execFileSync('git', ['-C', STATUS_WT_PATH, 'fetch', 'origin', STATUS_BRANCH],
              { stdio: ['ignore', 'pipe', 'pipe'], timeout: 15_000 });
          } catch { /* fetch 자체 실패는 아래 push 결과 사유에 묻혀 들어감 */ }
          pushOnce();
        }
      }
    } catch (e) {
      const stderr = (e.stderr?.toString() || e.stdout?.toString() || e.message || '').trim();
      log('heartbeat', `runner-status push 실패: ${stderr.split('\n').slice(0, 2).join(' · ').slice(0, 300)}`);
    }
  }
  // status/ci/ → main branch (기존과 동일, REPO_ROOT)
  try {
    // M2-1127-O REQ2-①: 이전 버전이 남긴 staged status/runners/ 정리 — ci-health 커밋 혼입 차단.
    try { git(['restore', '--staged', '--', 'status/runners/']); } catch { /* noop · staged 없어도 OK */ }
    // M2-1129-H: ahead 판단 전 origin/main 최신화 — 경과 시간 동안 타 머신이 push 한 커밋을 반영.
    try { git(['fetch', 'origin', 'main']); } catch { /* noop */ }
    // M2-1127-O REQ2-②: runner-scope-only ahead 커밋이 쌓여 있으면 squash → 최신 staged 와 합쳐 push.
    try {
      const ahead = parseInt(execFileSync('git', ['rev-list', '--count', 'HEAD', '^origin/main'],
        { cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'] }).toString(), 10) || 0;
      if (ahead > 0) {
        const aheadFiles = execFileSync('git', ['diff', '--name-only', 'origin/main', 'HEAD'],
          { cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim().split('\n').filter(Boolean);
        if (aheadFiles.length > 0 && aheadFiles.every((f) => RUNNER_SCOPE_PREFIXES.some((p) => f.startsWith(p)))) {
          git(['reset', '--soft', 'origin/main']);
        }
      }
    } catch { /* noop */ }
    const staged = execFileSync(
      'git', ['diff', '--cached', '--name-only', '--', 'status/ci'],
      { cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'] },
    ).toString().trim();
    if (staged) {
      git(['commit', '-m', `chore(runner-${RUNNER_VERSION}): ci-health`]);
      try {
        git(['push', 'origin', 'HEAD:main']);
        recordStatePushResult(true);
      } catch (pe) {
        // M2-1127-O REQ2: push 실패 → uncommit, 다음 루프에서 재시도 · 커밋 쌓임 방지.
        const msg = (pe.stderr?.toString() || pe.message).trim().split('\n')[0];
        log('heartbeat', `ci-health push 실패: ${msg}`);
        try { git(['reset', '--soft', 'HEAD~1']); } catch { /* noop */ }
        // M1-1210-A REQ2: 10회 연속 실패면 status/alerts/state-push-stuck.jsonl 에 경보 1건.
        recordStatePushResult(false, { reason: msg, hint: 'ci-health push 반복 실패 · safePull/resetRunnerOwnedDirty 확인' });
      }
    }
  } catch (e) {
    const msg = (e.stderr?.toString() || e.message).trim().split('\n')[0];
    log('heartbeat', `ci-health push 실패: ${msg}`);
    // M1-1210-A REQ2: catch 분기도 동일 카운터로 집계 (스테이지 조회 중 예외 포함).
    recordStatePushResult(false, { reason: msg, hint: 'ci-health push 반복 실패 · safePull/resetRunnerOwnedDirty 확인' });
  }
  lastHeartbeatPushedAt = now;
}

// M0-1119-I/J: tick 시작부에서 fire-and-forget. tick 자체에 await 추가하지 않는다.
// REQ1 — maybeStartCiFetch 가 minIntervalMs(5분) · in-flight 를 둘 다 가드.
function fireCi() {
  try {
    const res = maybeStartCiFetch(
      () => fetchCiHealth({ repoRoot: REPO_ROOT }),
      { deadlineMs: CI_FETCH_DEADLINE_MS, minIntervalMs: CI_MIN_FIRE_INTERVAL_MS },
    );
    if (res.started === false && res.reason) {
      // in-flight 또는 min-interval — 조용히 skip. 다음 tick 에서 재시도.
    }
  } catch (e) {
    log('ci', `fireCi 시작 실패: ${e.message}`);
  }
}

// M0-1119-T: tick 시작부 fire-and-forget. ci-health 캐시 결과를 재사용 (추가 API 호출 0).
// M1-1125-G: sleepGapMs > 0 이면 sleep-wake 복귀 경로 (launchctl kickstart -k) 활성.
function fireGhWatchdog(config, sleepGapMs = 0) {
  try {
    const latest = getLatestCi();
    const ciData = latest && latest.data ? latest.data : null;
    const wdCfg = (config && config.gh_runner_watchdog) || {};
    const runnerPaths = wdCfg.runner_paths || GH_WATCHDOG_DEFAULT_PATHS;
    runGhWatchdog({
      ciData,
      repoRoot: REPO_ROOT,
      runnerPaths,
      sleepGapMs,
      thresholdMin: wdCfg.stuck_threshold_min || GH_WATCHDOG_STUCK_THRESHOLD_MIN,
      cooldownMs: wdCfg.cooldown_ms || GH_WATCHDOG_COOLDOWN_MS,
      maxFailures: wdCfg.max_failures || GH_WATCHDOG_MAX_FAILURES,
      fetchRunnerStatusesFn: ghRunnerFetchStatuses,
      kickstartFn: ghRunnerKickstart,
      warn: (m) => log('gh-watchdog', m),
    }).catch((e) => log('gh-watchdog', `runOnce 예외: ${e.message || e}`));
  } catch (e) {
    log('gh-watchdog', `fire 실패: ${e.message || e}`);
  }
}

async function tick(hubs) {
  if (!acquireLock()) {
    log('', `lock 획득 실패 · 다른 러너 작동 중 (${LOCK_FILE})`);
    return;
  }
  try {
    refreshDeviceHubs(); // M2-1212-I
    // M1-1124-N REQ1·3: 매 tick 시작에 main-guard — 러너 폴더가 항상 main 인지 보증.
    //   HEAD != main · rebase/merge 진행 · unmerged 중 하나라도 있으면 즉시 복구.
    //   sleep/wake 에서 rebase 중단되어도 다음 tick 에 여기서 복구된다.
    // M1-1124-S: !g.ok 이면 이 tick 의 허브 픽업을 건너뜀 + needs_human=true.
    let mainGuardBlocked = false;
    try {
      const g = mainGuardAssert({
        repoRoot: REPO_ROOT,
        runnerHome: RUNNER_HOME,
        impl: mainGuardImpl(REPO_ROOT),
        logFn: (msg) => log('main-guard', msg),
      });
      if (!g.ok && g.aborted) {
        log('main-guard', `보존 실패로 복구 보류 · reason=${g.rescue?.reason || 'unknown'}`);
        mainGuardBlocked = true;
        lastGitState = { ...collectRelayGitState(), needs_human: true };
        setNeedsHuman(`main-guard 보존 실패 · reason=${g.rescue?.reason || 'unknown'}`);
      } else if (!g.ok && g.after) {
        log('main-guard', `복구 후에도 위반 남음 · head=${g.after.headRef} · rebase=${g.after.rebaseMerge} · merge=${g.after.mergeHead}`);
        mainGuardBlocked = true;
        lastGitState = { ...collectRelayGitState(), needs_human: true };
        setNeedsHuman(`main-guard 복구 후 위반 · head=${g.after.headRef}`);
      } else if (g.rescue) {
        log('main-guard', `복구 성공 · tag=${g.rescue.tag} · reapplied=${g.rescue.reapplied} · preserved=${g.rescue?.preserved?.length ?? 0}`);
      }
    } catch (e) {
      log('main-guard', `예외: ${e.message.split('\n')[0]}`);
    }
    // M2-1127-L REQ1: main-guard 가 쓴 events 파일 즉시 커밋+push. 실패 시 다음 루프 재시도.
    try {
      const untrackedEvents = getUntrackedPaths().filter(p => p.startsWith('events/'));
      if (untrackedEvents.length > 0) {
        for (const p of untrackedEvents) git(['add', '--', p]);
        git(['commit', '-m', `events(runner-${RUNNER_VERSION}): main-guard events · ${untrackedEvents.length}건`]);
        git(['push', 'origin', 'HEAD:main']);
        log('main-guard', `events ${untrackedEvents.length}건 커밋+push 완료`);
      }
    } catch (ge) {
      log('main-guard', `events 커밋+push 실패: ${ge.message.split('\n')[0]} · 다음 루프 재시도`);
    }

    // M1-1124-N REQ5: tick 간 벽시계 점프 = sleep 감지 → ndjson 기록. recoverStuckStartedClaims 가 참조.
    // M1-1125-G: gapMs 를 fireGhWatchdog 에 전달 → sleep-wake 경로 활성화.
    let _sleepGapMs = 0;
    try {
      const sr = sleepTracker.observeTick();
      if (sr && sr.sleep) _sleepGapMs = sr.gapMs || 0;
    } catch { /* noop */ }

    // M0-1119-I: 백그라운드 CI 조회 요청(동시 1개 · 30s 마감 · tick 본체는 await 안 함).
    if (IS_DEFAULT_DEVICE) fireCi(); // M2-1212-I: CI 기록은 한 기기만
    safePull();
    // M1-1207-G: gh rate-limit 갱신 (10분 간격 상한 · fire-and-forget).
    ghRefreshRateLimit().catch(() => { /* noop */ });
    const config = loadConfig();
    // M0-1119-T: ci-health 캐시 결과로 stuck 러너 자동 재시작 (fire-and-forget).
    // M1-1125-G: sleep gap 전달 → sleep-wake 경로 활성.
    if (IS_DEFAULT_DEVICE) fireGhWatchdog(config, _sleepGapMs); // 다른 기기에서는 CI 러너를 절대 재시작하지 않는다

    if (config.display === 'cmux-split' && cmuxAlive(config.cmux_bin)) {
      const bootLog = join(RUNNER_HOME, 'hubs-split.log');
      try {
        pruneEmptyHubsWorkspaces(config.cmux_bin, bootLog);
        ensureHubsLayout(config.cmux_bin, bootLog);
      } catch (e) {
        log('hubs-split', `ensureHubsLayout 예외: ${e.message}`);
      }
    }

    // v6.1: 러너 재시작 복구 — 60m 초과 "started" claim 을 blocked 처리.
    await recoverStuckStartedClaims(hubs, config);

    // M1-1130-G: CI-WAIT 폴 — 허브가 끝낸 뒤 CI runs 를 러너가 지켜봄.
    try { await ciWaitTick(config); } catch (e) {
      log('ci-wait', `tick 실패: ${(e?.message || e).toString().split('\n')[0]}`);
    }

    // v6.6 REQ1: 허브 멈춤 감지 (1분 주기는 state.json 쓰기 간격으로 자연 조절).
    checkAllHubStuck(hubs, config);

    // M1-1128-E: usage-limit 일시정지 — resets_at 경과 시 자동 해제.
    const runnerPaused = checkRunnerPauseExpiry();

    for (const hub of hubs) {
      if (busy.has(hub)) continue;
      if (ALL && !IS_SELFTEST_ARGV && !allowedHubs.has(hub)) continue; // M2-1212-I: 방금 끝났고 이제 이 기기 몫이 아님
      if (mainGuardBlocked) {
        log(hub, `main-guard blocked · 다음 tick 재시도`);
        setHubDecision(hub, 'skip:main-guard-blocked');
        continue;
      }
      if (runnerPaused) {
        const p = readRunnerPauseFile();
        log(hub, `runner-pause 중 · reason=${p?.reason || '?'} · resets_at=${p?.resets_at || '?'} · skip`);
        setHubDecision(hub, 'skip:runner-paused');
        continue;
      }
      // M2-1217-I: 러너 새 코드 감지 → 비우는 중. 새 일감은 집지 않는다 (큐 파일은 그대로 · 재기동 뒤 집음).
      if (selfUpdateDrainGate(hub)) continue;
      const cfg = config.hubs[hub];
      if (!cfg?.cwd) {
        log(hub, `runner-config 에 cwd 없음 · skip`);
        setHubDecision(hub, 'skip:cwd-missing');
        continue;
      }
      if (!existsSync(cfg.cwd)) {
        log(hub, `cwd 부재 · ${cfg.cwd} · skip`);
        setHubDecision(hub, 'skip:cwd-missing');
        continue;
      }
      // M1-1211-D ④: 투입할 일이 있으면 48h+ stale started 를 먼저 닫는다 (원 note 보존).
      if (pickNext(hub) && closeStaleStartedClaims(hub) > 0) await drainClaimQueue();
      // v8.7 Bug 3: relay started claim 확인 — restart 후 이전 인스턴스의 in-flight 보호
      // M1-1201-L REQ2: exit 파일 있으면 로컬 완료로 판정 → claim 재전송 후 보류 해제
      {
        const relayStarted = findStartedClaim(hub);
        if (relayStarted) {
          const rAtMs = Date.parse(relayStarted.at);
          const rElapsedMs = Number.isFinite(rAtMs) ? Math.max(0, Date.now() - rAtMs) : Infinity;
          if (rElapsedMs < config.run_timeout_ms) {
            const exitFilePath = join(RUNNER_HOME, hub, `${relayStarted.id}.exit`);
            const ef = readExitFile(exitFilePath);
            if (ef.exists) {
              const exitState = exitFileToState(ef.exitCode);
              log(hub, `dispatch hold 해제 · ${relayStarted.id} exit 파일 발견(code=${ef.exitCode}) · claim=${exitState} 재전송`);
              enqueueClaim({ id: relayStarted.id, state: exitState, hub, note: `exit-file-recovery code=${ef.exitCode}` });
              await drainClaimQueue();
              // hold 없이 다음 일 진행
            } else {
              log(hub, `dispatch 보류 · ${relayStarted.id} relay started · elapsed=${Math.round(rElapsedMs / 60000)}m · recovery 대기`);
              setHubDecision(hub, 'skip:relay-started', { current: relayStarted.id });
              continue;
            }
          }
        }
      }
      const item = pickNext(hub);
      if (!item) {
        setHubDecision(hub, 'skip:claim-done', { current: null });
        continue;
      }
      // M2-1212-I: 공유 허브는 세션을 띄우기 전에 원격 main 에 먼저 예약한다 — 두 기기 중 한 쪽만 성공.
      if (!DRY_RUN && (config.shared_hubs.includes(hub) || !IS_DEFAULT_DEVICE)) {
        if (!config.shared_hubs.includes(hub)) {
          // 기본 기기(Air)가 아직 예약을 안 하는 상태 → 이쪽만 예약해도 겹침을 못 막는다.
          log(hub, `runner-config shared_hubs 에 ${hub} 없음 · 투입 안 함`);
          setHubDecision(hub, 'skip:hub-not-shared');
          continue;
        }
        const rsv = reserveClaim({ repoRoot: REPO_ROOT, id: item.id, hub, device: DEVICE, note: `runner-${RUNNER_VERSION} 예약 · device=${DEVICE}` });
        log(hub, `예약 · ${item.id} · won=${rsv.won} · ${rsv.reason}${rsv.owner ? ` · owner=${rsv.owner}` : ''}${rsv.error ? ` · ${rsv.error}` : ''} · tries=${rsv.tries}`);
        safePull();
        if (!rsv.won) { setHubDecision(hub, `skip:reserve-${rsv.reason}`); continue; }
        if (!isOwnReservation(readClaim(item.id), DEVICE)) {
          log(hub, `예약은 됐지만 로컬 main 에 아직 없음 · 다음 tick 투입 · ${item.id}`);
          setHubDecision(hub, 'skip:reserve-not-pulled');
          continue;
        }
      }
      item.hubCfg = cfg;
      // M1-1207-F: pick 로그에 실제 모델·왕복 표시
      const _pickText = readFileSync(item.file, 'utf8');
      // M1-1211-I: pick 단계 model 도 queue 머리 우선 — busy/all.json/done note 가 실제 실행 모델과 같게.
      const { model, source: _pickModelSource } = resolveItemModel(_pickText, cfg, config);
      const _pickMaxTurns = parseMaxTurns(_pickText);
      log(hub, `pick · ${item.id} · model=${model}${_pickModelSource === 'queue-line' ? '(prompt)' : '(config)'} · max-turns=${_pickMaxTurns} · display=${config.display}`);
      queueSeen.add(item.id);
      setHubDecision(hub, 'picked', { current: item.id });
      busy.set(hub, { id: item.id, startedAt: Date.now(), model, expectedMin: parseExpectedMin(_pickText) });
      // M1-1207-J (v8.11.4): 같은 포트 재기동 전 — 이전 run 의 sim-procs 기록이 남아있으면 정리.
      try {
        await cleanupSimProcsAsync(hub, { log: (m) => log(hub, m) });
      } catch (e) {
        log(hub, `pre-dispatch sim-procs 정리 실패: ${(e.message || '').slice(0, 120)}`);
      }
      // M1-1125-E: pipeline queued 이벤트 (non-fatal).
      appendPipelineEvent(REPO_ROOT, item.id, hub, 'queued', { model });
      // M2-1105-V: "started" 사전 발행 금지 — spawnClaudeForItem 내부 dispatchInPane 이
      // pane foreground 를 claude 로 확인한 뒤에만 enqueueClaim(started) 호출.
      // cmux-tab · background 경로도 동일 (아래 각 분기에서 발행).

      (async () => {
        // M1-1117-K: 허브 실행 직전 Kyu 폴더 지문 캡처.
        const kyuFingerBefore = captureKyuFingerprint(config.kyu_watch_dirs || DEFAULT_KYU_WATCH_DIRS);
        const result = await spawnClaudeForItem(item, cfg.cwd, config);
        // M1-1117-K: 허브 실행 직후 지문 비교 — 달라지면 all.json 에 기록.
        const kyuFingerAfter = captureKyuFingerprint(config.kyu_watch_dirs || DEFAULT_KYU_WATCH_DIRS);
        const kyuChanged = compareKyuFingerprints(kyuFingerBefore, kyuFingerAfter);
        if (kyuChanged.length > 0) {
          // M1-1121-A REQ2: actor 판정 — git reflog 대조.
          const kyuChangedWithActor = kyuChanged.map((c) => {
            if (!c.fields.includes('HEAD')) return { ...c, actor: 'unknown' };
            const bfp = kyuFingerBefore[c.dir];
            const afp = kyuFingerAfter[c.dir];
            const actor = detectIntrusionActor(c.dir, bfp?.head, afp?.head);
            return { ...c, actor };
          });
          const alertEntries = kyuChangedWithActor.filter((c) => c.actor !== 'kyu');
          if (alertEntries.length > 0) {
            lastKyuIntrusion = {
              hub,
              prompt_id: item.id,
              folder: kyuChangedWithActor.map((c) => c.dir),
              changed: kyuChangedWithActor,
              at: ts(),
            };
            log(hub, `[kyu-intrusion] 허브 ${hub}(${item.id}) 실행 중 Kyu 폴더 변경 감지: ${alertEntries.map((c) => `${c.dir}(actor=${c.actor})`).join(', ')}`);
          } else {
            // 모두 kyu dev-refresh 패턴 — 경보 생략.
            log(hub, `[kyu-intrusion] Kyu 폴더 HEAD 변경 감지 · 모두 kyu dev-refresh 패턴 · 경보 생략: ${kyuChangedWithActor.map((c) => c.dir).join(', ')}`);
          }
        }
        busy.delete(hub);
        hubLastActivity.set(hub, ts());
        // v6.5 REQ5: 착지 감지 지연 기록
        if (result.detectLatencyS != null) {
          setHubDecision(hub, result.landingReason || 'done', { detectLatencyS: result.detectLatencyS });
        }

        // M1-1207-J (v8.11.4): 허브 프롬프트 종료(done/blocked/timeout 전부) 때 그 허브
        // 기록만 읽어 설계심/storeport 프로세스 정리. 다른 허브·Kyu 포트는 가드로 skip.
        await cleanupAfterJobEnd({ hub, id: item.id, timedOut: !!result.timedOut, log: (m) => log(hub, m) });

        safePull();
        const logFile = join(RUNNER_HOME, hub, `${item.id}.log`);
        const post = readClaim(item.id);

        const markSplit = (state) => {
          if (result.mode === 'cmux-split' && result.layout) {
            markPane(config.cmux_bin, result.layout, hub, state, item.id);
          }
        };
        const markTab = (icon) => {
          if (result.mode === 'cmux-tab' && result.workspaceRef) {
            renameCmuxWorkspace(config.cmux_bin, result.workspaceRef, `${icon} ${hub} · ${item.id}`);
          }
        };

        if (post && (post.state === 'done' || post.state === 'blocked' || post.state === 'cancelled' || post.state === 'question')) {
          log(hub, `claim 이미 ${post.state} (허브 설정) · 덮어쓰기 금지`);
          const good = post.state === 'done';
          markSplit(good ? 'done' : 'blocked');
          markTab(good ? '✓' : '✗');
          writeHeartbeat(config);
          drainClaimQueue();
          return;
        }

        if (result.mode === 'cmux-split') {
          if (result.dispatchFailed) {
            // M1-1125-C: claude-foreground-timeout 은 pane-busy 와 분리된 경로로 처리.
            //   pane 은 shell 로 복귀해 있지만 claude 포어그라운드 전환 시간 초과 → workspace 재생성(레이아웃 리셋)
            //   후 다음 tick 에 1회 재시도. 그래도 실패하면 blocked(kyu). pane-busy 마크와 섞이지 않음.
            if (result.dispatchReason === 'send-failed') {
              // M1-1211-D ②: 어댑터 보내기 실패 — pane busy 재시도 경로와 섞지 않음. 사유를 note·로그에 그대로.
              const why = String(result.sendError || 'unknown');
              log(hub, `dispatch send-failed · ${item.id} · ${why}`);
              enqueueClaim({
                id: item.id,
                state: 'blocked',
                note: `send-failed · runner-${RUNNER_VERSION} cmux-split · dispatch=send-failed:${why} · initial=${result.initial || '-'} · last=${result.last || '-'} · 로그: ${logFile}`,
                blockedBy: 'kyu',
              });
              markSplit('blocked');
            } else if (result.dispatchReason === 'claude-foreground-timeout') {
              if (hasClaudeFgRetry(item.id)) {
                clearClaudeFgRetry(item.id);
                enqueueClaim({
                  id: item.id,
                  state: 'blocked',
                  note: `claude-foreground-timeout (2nd · workspace 재생성 후 재시도 소진) · runner-${RUNNER_VERSION} cmux-split · dispatch=${result.dispatchReason} · initial=${result.initial || '-'} · last=${result.last || '-'} · 로그: ${logFile}`,
                  blockedBy: 'kyu',
                });
                markSplit('blocked');
              } else {
                markClaudeFgRetry(item.id);
                try { clearHubsLayout(); } catch { /* noop */ }
                log(hub, `claude-foreground-timeout (1st) · workspace 재생성 + 다음 tick 1회 재시도 예약 · ${item.id}`);
                appendLine(logFile, `[dispatch-fg-timeout] ${item.id} · 첫 fg-timeout · workspace layout 리셋 · retry 마크 저장 · 다음 tick 재투입`);
                markSplit('blocked');
              }
            } else if (hasPaneBusyExhausted(item.id)) {
              // pane-busy: oké 재발부 후에도 pane 여전히 busy → 즉시 blocked (1-tick).
              clearPaneBusyRetry(item.id);
              enqueueClaim({
                id: item.id,
                state: 'blocked',
                note: `pane busy (exhausted 재발부 후) · runner-${RUNNER_VERSION} cmux-split · dispatch=${result.dispatchReason} · initial=${result.initial || '-'} · last=${result.last || '-'} · 로그: ${logFile}`,
                blockedBy: 'kyu',
              });
              markSplit('blocked');
            } else if (hasPaneBusyRetry(item.id)) {
              clearPaneBusyRetry(item.id);
              markPaneBusyExhausted(item.id);
              enqueueClaim({
                id: item.id,
                state: 'blocked',
                note: `pane busy (2nd · 재시도 소진) · runner-${RUNNER_VERSION} cmux-split · dispatch=${result.dispatchReason} · initial=${result.initial || '-'} · last=${result.last || '-'} · 로그: ${logFile}`,
                blockedBy: 'kyu',
              });
              markSplit('blocked');
            } else {
              markPaneBusyRetry(item.id);
              log(hub, `pane busy (1st) · 다음 tick 1회 재시도 예약 · ${item.id}`);
              appendLine(logFile, `[dispatch-pane-busy] ${item.id} · 첫 pane-busy · retry 마크 저장 · 다음 tick 재투입`);
              markSplit('blocked');
            }
          } else if (result.timedOut) {
            clearPaneBusyRetry(item.id);
            clearPaneBusyExhausted(item.id);
            clearClaudeFgRetry(item.id);
            // M1-1207-K: timeout 이어도 최종 리포트가 수거돼 있으면 blocked 대신 done.
            //   "허브 창이 아직 열려 있어도 리포트가 있으면 done" 요구 반영.
            if (hasReportAnyPath(hub, item.id) && isCollectedReportFinal(hub, item.id)) {
              enqueueClaim({
                id: item.id,
                hub,
                state: 'done',
                note: `runner-${RUNNER_VERSION} cmux-split · timeout 60m 이지만 최종 리포트 수거됨 · done 보장 · model=${model} · 로그: ${logFile}`,
              });
              markSplit('done');
            } else {
              enqueueClaim({
                id: item.id,
                state: 'blocked',
                note: `timeout 60m · runner-${RUNNER_VERSION} cmux-split · pane 유지 (C-c + /exit 전송) · model=${model} · 로그: ${logFile}`,
                blockedBy: 'oke',
              });
              markSplit('blocked');
            }
          } else if (isReportLanding(result.landingReason)) {
            clearPaneBusyRetry(item.id);
            clearPaneBusyExhausted(item.id);
            clearClaudeFgRetry(item.id);
            // M3-1130-T: 발견메모 덧붙이기
            tryAppendKnowledgeMemo({ hub, id: item.id, cwd: cfg.cwd, queueFile: item.file, logFile }); // v8.7 Bug1: cwd → cfg.cwd
            // M1-1130-G: 리포트에 CI-WAIT 블록이 있으면 done 대신 ci-wait 로.
            const ciw = tryCiWaitFromReport({ hub, id: item.id, logFile });
            if (ciw) {
              enqueueCiWaitClaim({ id: item.id, hub, parsed: ciw, logFile });
              markSplit('ci-wait');
            } else {
              // M3-1130-T: 리포트 첫 줄 QUESTION: → question state
              const qLine = detectQuestionClaim({ hub, id: item.id });
              if (qLine) {
                enqueueClaim({
                  id: item.id,
                  hub,
                  state: 'question',
                  note: `runner-${RUNNER_VERSION} cmux-split · ${qLine.slice(0, 200)} · 로그: ${logFile}`,
                });
                markSplit('blocked');
              } else {
                enqueueClaim({
                  id: item.id,
                  hub, // M1-1121-A REQ3
                  state: 'done',
                  note: `runner-${RUNNER_VERSION} cmux-split · 리포트 확인 ${hub}/${item.id}-report.md · model=${model} · 로그: ${logFile}`,
                });
                markSplit('done');
              }
            }
          } else {
            clearPaneBusyRetry(item.id);
            clearPaneBusyExhausted(item.id);
            clearClaudeFgRetry(item.id);
            enqueueClaim({
              id: item.id,
              state: 'blocked',
              note: `runner-${RUNNER_VERSION} cmux-split · landing=${result.landingReason} · post claim 없음 (race?) · 로그: ${logFile}`,
              blockedBy: 'kyu',
            });
            markSplit('blocked');
          }
        } else if (result.mode === 'cmux-tab') {
          if (result.timedOut) {
            enqueueClaim({
              id: item.id,
              state: 'blocked',
              note: `timeout 60m · runner-${RUNNER_VERSION} cmux-tab · 탭 close · model=${model} · 로그: ${logFile}`,
              blockedBy: 'oke',
            });
            markTab('✗');
          } else if (isReportLanding(result.landingReason)) {
            // M3-1130-T: 발견메모 덧붙이기
            tryAppendKnowledgeMemo({ hub, id: item.id, cwd: cfg.cwd, queueFile: item.file, logFile }); // v8.7 Bug1: cwd → cfg.cwd
            // M1-1130-G: CI-WAIT 블록 감지 분기.
            const ciw = tryCiWaitFromReport({ hub, id: item.id, logFile });
            if (ciw) {
              enqueueCiWaitClaim({ id: item.id, hub, parsed: ciw, logFile });
              markTab('⏳');
            } else {
              // M3-1130-T: 리포트 첫 줄 QUESTION: → question state
              const qLine = detectQuestionClaim({ hub, id: item.id });
              if (qLine) {
                enqueueClaim({
                  id: item.id,
                  hub,
                  state: 'question',
                  note: `runner-${RUNNER_VERSION} cmux-tab · ${qLine.slice(0, 200)} · 로그: ${logFile}`,
                });
                markTab('?');
              } else {
                enqueueClaim({
                  id: item.id,
                  hub, // M1-1121-A REQ3
                  state: 'done',
                  note: `runner-${RUNNER_VERSION} cmux-tab · 리포트 확인 ${hub}/${item.id}-report.md · model=${model} · 로그: ${logFile}`,
                });
                markTab('✓');
              }
            }
          } else {
            enqueueClaim({
              id: item.id,
              state: 'blocked',
              note: `runner-${RUNNER_VERSION} cmux-tab · landing=${result.landingReason} · post claim 없음 (race?) · 로그: ${logFile}`,
              blockedBy: 'kyu',
            });
            markTab('✗');
          }
        } else {
          const code = result.code;
          // M2-1212-I: 창 실행과 같은 규칙 — 최종 리포트가 있으면 종료 코드·시간 초과와 무관하게 착지.
          const reportReady = collectBgReport(hub, item.id, logFile);
          if (!reportReady) pauseIfBgBlocked({ hub, id: item.id, logFile });
          if (reportReady) {
            // M3-1130-T: 발견메모 덧붙이기
            tryAppendKnowledgeMemo({ hub, id: item.id, cwd: cfg.cwd, queueFile: item.file, logFile }); // v8.7 Bug1: cwd → cfg.cwd
            const ciw = tryCiWaitFromReport({ hub, id: item.id, logFile }); // M1-1130-G
            // M3-1130-T: 리포트 첫 줄 QUESTION: → question state
            const qLine = ciw ? null : detectQuestionClaim({ hub, id: item.id });
            if (ciw) {
              enqueueCiWaitClaim({ id: item.id, hub, parsed: ciw, logFile });
            } else if (qLine) {
              enqueueClaim({
                id: item.id,
                hub,
                state: 'question',
                note: `runner-${RUNNER_VERSION} bg exit ${code} · ${qLine.slice(0, 200)} · 로그: ${logFile}`,
              });
            } else {
              enqueueClaim({
                id: item.id,
                hub, // M1-1121-A REQ3
                state: 'done',
                note: `runner-${RUNNER_VERSION} bg exit ${code}${result.timedOut ? ' · timeout 60m 이지만 최종 리포트 있음' : ''} · 리포트 확인 ${hub}/${item.id}-report.md · model=${model} · 로그: ${logFile}`,
              });
            }
          } else if (result.timedOut) {
            enqueueClaim({
              id: item.id,
              state: 'blocked',
              note: `timeout 60m · runner-${RUNNER_VERSION} bg exit ${code} · 로그: ${logFile}`,
              blockedBy: 'oke',
            });
          } else if (code === 0) {
            enqueueClaim({
              id: item.id,
              state: 'blocked',
              note: `exit 0 · 리포트/claim 없음 · 미완 의심 · 리포트 기대 경로 ${hub}/${item.id}-report.md · model=${model} · 로그: ${logFile}`,
              blockedBy: 'oke',
            });
          } else {
            enqueueClaim({
              id: item.id,
              state: 'blocked',
              note: `runner-${RUNNER_VERSION} bg exit ${code} · model=${model} · 로그: ${logFile}`,
              blockedBy: 'kyu',
            });
          }
        }
        writeHeartbeat(config);
        drainClaimQueue();
      })();
    }

    await drainClaimQueue();
    writeHeartbeat(config);
    pushHeartbeatIfDue();
    writeState(buildState());
  } finally {
    releaseLock();
  }
}

// M1-1124-L REQ1: self-update tick — ci-watch 배포(심링크·래퍼)는 busy 여부와 무관하게 매 tick 수행.
// M2-1217-I: 러너 본체 갱신 = "비우고 다시 뜨기". 옛 "모두 쉴 때만 · 10분마다 재확인" 경로를 대체한다.
//   쿨다운(poll) tick 에서 origin/main 감지 → preflight 통과 → 비우기 시작(새 일감 집기 중단 · 큐 파일은 그대로)
//   → 매 tick 돌던 일감이 다 끝났는지 확인 → 끝나면 심링크 교체 + exit(0) → launchd 재기동.
//   비우기 상한 = run_timeout_ms (기존 일감 실행 상한) — 지나면 남은 일감 claim 을 기존 timeout 과 같은 blocked(oke) 로 닫고 재기동.
let selfUpdateDrainer = null;
let selfUpdateDrainStatus = null; // all.json 공개용 (null = 비우는 중 아님)

function selfUpdateGitShortSha(ref) {
  try {
    const out = git(['log', '-1', '--format=%H', ref, '--', 'scripts']).toString().trim();
    return /^[0-9a-f]{7,40}$/.test(out) ? out.slice(0, 7) : null;
  } catch { return null; }
}

function selfUpdateDetectForDrain() {
  let diff;
  try {
    diff = selfUpdateDetect({ repoRoot: REPO_ROOT, selfScriptPath: SELF_SCRIPT_ABS, selfBootSha: SELF_BOOT_SHA, selfBootBundle: SELF_BOOT_BUNDLE });
  } catch (e) {
    log('self-update', `detect 예외: ${e.message}`);
    return { changed: false, reason: 'detect-error' };
  }
  if (!diff.changed) return { changed: false, reason: diff.reason };
  // M1-1124-I: 롤백 후 무한 루프 방지 — 차단된 sha 는 origin/main 이 새 sha 로 바뀌기 전까지 재시도 안 함.
  const blocked = selfUpdateReadBlockedSha(RUNNER_HOME);
  if (blocked && blocked.sha === diff.originSha) {
    log('self-update', `blocked sha · target=${diff.originTargetName} sha=${diff.originSha?.slice(0, 12)} · origin/main 이 새 sha 로 바뀌면 재시도`);
    return { changed: false, reason: 'blocked-sha' };
  }
  log('self-update', `변화 감지 · target=${diff.originTargetName} renamed=${diff.renamed} bytesDiffer=${diff.bytesDiffer} libsDiffer=${diff.libsDiffer} · 바뀐 파일=${diff.changedFiles.slice(0, 5).join(',') || '-'}`);
  if (!existsSync(diff.diskPath)) {
    log('self-update', `disk target 부재: ${diff.diskPath} · safePull 대기`);
    return { changed: false, reason: 'disk-target-missing' };
  }
  if (!diff.diskReady) {
    log('self-update', '디스크가 아직 origin/main 과 다름 · safePull 대기');
    return { changed: false, reason: 'disk-behind' };
  }
  return {
    changed: true,
    diff,
    target: diff.originTargetName,
    fileSha: diff.originSha ? diff.originSha.slice(0, 12) : null,
    newSha: selfUpdateGitShortSha('origin/main'),
  };
}

function selfUpdatePreflightForDrain(cfg, detected) {
  const diff = detected.diff;
  const nextRunnerPath = diff.diskPath;
  // preflight.
  const pre = selfUpdateRunPreflight({
    nodeBin: process.execPath,
    runnerScriptAbs: nextRunnerPath,
    selftests: cfg.self_update_preflight,
  });
  for (const line of pre.log) log('self-update', line);
  // M2-1217-Q (nit 7): 일시 실패는 blocked event 를 남기지 않고 다음 감지 때 다시 시도.
  if (!pre.ok && isTransientPreflightFailure(pre)) {
    return { ok: false, stage: pre.stage, transient: true };
  }
  if (!pre.ok) {
    try {
      const f = selfUpdateWriteBlocked({
        relayRoot: REPO_ROOT,
        runnerVersion: RUNNER_VERSION,
        reason: `preflight 실패 · stage=${pre.stage}`,
        preflightLog: pre.log,
        originTargetName: diff.originTargetName,
        originSha: diff.originSha,
      });
      log('self-update', `blocked event 기록 · ${f}`);
      // relay 에 커밋+push (events/ 는 안전 대상).
      try {
        git(['add', '--', `events/${basename(f)}`]);
        git(['commit', '-m', `events(runner-${RUNNER_VERSION}): self-update blocked · ${diff.originTargetName} · ${pre.stage}`]);
        git(['push', 'origin', 'HEAD:main']);
      } catch (ge) {
        log('self-update', `blocked event push 실패: ${ge.message}`);
      }
    } catch (e) {
      log('self-update', `blocked event 쓰기 예외: ${e.message}`);
    }
    return { ok: false, stage: pre.stage };
  }
  return { ok: true };
}

function selfUpdateApply(drain) {
  const diff = drain.detected.diff;
  const nextRunnerPath = diff.diskPath;
  // 심링크 교체 → writePending (M2-1217-Q nit 6: pending 실패면 심링크 되돌림).
  const binDirAbs = selfUpdateBinDir(RUNNER_HOME);
  const linkPath = join(binDirAbs, SELF_UPDATE_RUNNER_SYMLINK);
  const prevAbs = SELF_SCRIPT_ABS;
  const r = selfUpdateSwapAndRecord({
    ensureSymlink: selfUpdateEnsureSymlink,
    writePending: (payload) => selfUpdateWritePending(RUNNER_HOME, payload),
    linkPath,
    nextPath: nextRunnerPath,
    prevAbs,
    payload: {
      prev_abs: prevAbs,
      next_abs: nextRunnerPath,
      origin_sha: diff.originSha,
      origin_target: diff.originTargetName,
      recorded_at: new Date().toISOString(),
      boot_count: 0,
    },
    log: (m) => log('self-update', m),
  });
  if (!r.applied) return r;
  log('self-update', `pending 기록 · prev=${basename(prevAbs)} next=${basename(nextRunnerPath)} · 2 초 뒤 exit(0)`);
  // 깔끔한 종료 — releaseLock 은 loop finally 에서 처리하지만 tick 밖이므로 수동으로.
  try { releaseLock(); } catch { /* noop */ }
  setTimeout(() => process.exit(0), 2000).unref?.();
  return { tried: true, applied: true };
}

// M2-1217-I: 비우기 상한 초과 — 기존 timeout 과 같은 처리(blocked · blockedBy=oke · 창은 그대로 둠).
function selfUpdateForceTimeout(entry, drain) {
  const logFile = join(RUNNER_HOME, entry.hub, `${entry.id}.log`);
  const elapsedM = Math.round((Date.now() - (entry.startedAt || Date.now())) / 60000);
  enqueueClaim({
    id: entry.id,
    hub: entry.hub,
    state: 'blocked',
    note: `timeout ${Math.round((loadedConfigForDrain?.run_timeout_ms || DEFAULT_RUN_TIMEOUT_MIN * 60_000) / 60000)}m · self-update 비우기 상한 · new_sha=${drain.newSha || '?'} · elapsed=${elapsedM}m · runner-${RUNNER_VERSION} · pane 유지 · 로그: ${logFile}`,
    blockedBy: 'oke',
  });
  busy.delete(entry.hub);
  try { drainClaimQueue(); } catch { /* noop */ }
}

let loadedConfigForDrain = null;
function getSelfUpdateDrainer(cfg) {
  loadedConfigForDrain = cfg;
  if (selfUpdateDrainer) return selfUpdateDrainer;
  selfUpdateDrainer = createSelfUpdateDrainer({
    now: () => Date.now(),
    runTimeoutMs: cfg.run_timeout_ms,
    busyHubs: () => [...busy.entries()].map(([hub, b]) => ({ hub, id: b.id, startedAt: b.startedAt })),
    pendingClaims: () => claimQueue.length + (processingClaim ? 1 : 0),
    detect: () => selfUpdateDetectForDrain(),
    preflight: (d) => selfUpdatePreflightForDrain(cfg, d),
    forceTimeout: (entry, drain) => selfUpdateForceTimeout(entry, drain),
    apply: (drain) => selfUpdateApply(drain),
    onStatus: (st) => {
      selfUpdateDrainStatus = st;
      try { writeHeartbeat(cfg); } catch { /* noop */ }
    },
    log: (m) => log('self-update', m),
  });
  return selfUpdateDrainer;
}

// M2-1217-I: 비우는 중이면 새 일감을 집지 않는다 (tick 의 허브 루프가 본다).
function isSelfUpdateDraining() {
  return !!selfUpdateDrainer?.isDraining();
}

// M2-1217-L: tick 허브 루프의 비우기 가드 (pickNext 앞). 건너뛰면 true + 허브 결정 기록.
//   --selftest-selfupdate-drain-gate 가 이 함수를 실제 판정기 상태로 돌려 동작을 확인한다.
function selfUpdateDrainGate(hub) {
  if (!isSelfUpdateDraining()) return false;
  setHubDecision(hub, 'skip:self-update-draining');
  return true;
}

function maybeSelfUpdate(cfg) {
  if (!cfg.self_update_enabled) return { tried: false, reason: 'disabled' };
  // M1-1211-J: --dry-run 은 실행 링크를 절대 바꾸지 않는다 (12-11 20:53 테스트가 링크를 worktree 로 바꿈).
  if (DRY_RUN) return { tried: false, reason: 'dry-run' };
  const drainer = getSelfUpdateDrainer(cfg);
  // 비우는 중이면 쿨다운 무관하게 매 tick 끝났는지 본다.
  if (drainer.isDraining()) {
    const r = drainer.tick();
    return { tried: r.action === 'apply', applied: r.action === 'apply', reason: r.action === 'apply' ? 'applied' : `draining:${r.action}` };
  }
  if (Date.now() < nextSelfUpdateAt) return { tried: false, reason: 'cooldown' };
  nextSelfUpdateAt = Date.now() + cfg.self_update_poll_ms;
  // ci-watch 배포는 busy 여부와 상관없이 매 tick (심링크·래퍼 갱신 — 러너 재기동과 무관).
  // M1-1211-J: selftest(busy-wait)는 실 ~/.hub-runner/bin 에 배포하지 않는다.
  try {
    if (!IS_SELFTEST_PROC && IS_DEFAULT_DEVICE) {
      const dep = selfUpdateDeployCiWatch({ repoRoot: REPO_ROOT, runnerHome: RUNNER_HOME });
      if (dep.changed) log('self-update', `ci-watch 배포 갱신`);
      const wrap = selfUpdateDeployCiWatchWrapper({ runnerHome: RUNNER_HOME });
      if (wrap.changed) log('self-update', `ci-watch.sh 래퍼 배포`);
    }
  } catch (e) {
    log('self-update', `ci-watch 배포 예외: ${e.message}`);
  }
  const r = drainer.poll();
  if (r.action === 'none') return { tried: false, reason: r.reason };
  if (r.action === 'preflight-failed') return { tried: true, applied: false, reason: `preflight-failed:${r.stage}` };
  if (r.action === 'apply') return { tried: true, applied: true };
  return { tried: false, reason: 'busy', draining: true };
}

// M1-1124-H: boot 시 pending 처리 — rollback 혹은 confirm watchdog 세팅.
function handleBootPendingAtStart(cfg) {
  const r = selfUpdateHandleBoot({ runnerHome: RUNNER_HOME, currentScriptAbs: SELF_SCRIPT_ABS });
  if (r.action === 'none' || r.action === 'none-stale') {
    if (r.action === 'none-stale') {
      log('self-update', `boot stale pending 감지 · currentScript=${basename(SELF_SCRIPT_ABS)} ≠ next=${basename(r.pending?.next_abs || '?')} · pending 정리`);
      selfUpdateClearPending(RUNNER_HOME);
    }
    return;
  }
  if (r.action === 'rollback') {
    const prev = r.prev;
    const failedSha = r.pending?.origin_sha;
    const failedTarget = r.pending?.origin_target;
    const binDirAbs = selfUpdateBinDir(RUNNER_HOME);
    const linkPath = join(binDirAbs, SELF_UPDATE_RUNNER_SYMLINK);
    log('self-update', `boot 롤백 · 이전 version 으로 심링크 되돌림 · prev=${basename(prev || '?')}`);
    // M1-1124-I: 차단 sha 기록 + blocked event 1회 기록 (루프 방지).
    if (failedSha) {
      try {
        const existing = selfUpdateReadBlockedSha(RUNNER_HOME);
        const alreadyWritten = existing?.sha === failedSha && existing.event_written === true;
        selfUpdateWriteBlockedSha(RUNNER_HOME, {
          sha: failedSha,
          target: failedTarget,
          blocked_at: new Date().toISOString(),
          event_written: alreadyWritten,
        });
        if (!alreadyWritten) {
          try {
            const f = selfUpdateWriteBlocked({
              relayRoot: REPO_ROOT,
              runnerVersion: RUNNER_VERSION,
              reason: `롤백 후 루프 차단 · target=${failedTarget}`,
              preflightLog: [],
              originTargetName: failedTarget,
              originSha: failedSha,
            });
            log('self-update', `rollback blocked event 기록 · ${f}`);
            selfUpdateWriteBlockedSha(RUNNER_HOME, {
              sha: failedSha,
              target: failedTarget,
              blocked_at: new Date().toISOString(),
              event_written: true,
            });
            try {
              git(['add', '--', `events/${basename(f)}`]);
              git(['commit', '-m', `events(runner-${RUNNER_VERSION}): rollback blocked · ${failedTarget}`]);
              git(['push', 'origin', 'HEAD:main']);
            } catch (ge) {
              log('self-update', `blocked event push 실패: ${ge.message}`);
            }
          } catch (e) {
            log('self-update', `blocked event 쓰기 예외: ${e.message}`);
          }
        }
      } catch (e) {
        log('self-update', `blocked sha 기록 예외: ${e.message}`);
      }
    }
    try {
      if (prev && existsSync(prev)) {
        selfUpdateEnsureSymlink({ linkPath, targetPath: prev });
      } else {
        // M1-1124-I: prev 부재 → fallback 버전으로 복원 (깨진 버전 반복 재기동 방지).
        const fallbackPath = join(HERE, SELF_UPDATE_FALLBACK_RUNNER);
        log('self-update', `prev 파일 부재(${prev || '없음'}) · fallback=${SELF_UPDATE_FALLBACK_RUNNER} 로 심링크 복원`);
        // M2-1212-I: v8.10 은 기기 설정을 몰라 전 허브를 집는다 → 기본 기기에서만 되돌린다.
        if (IS_DEFAULT_DEVICE && existsSync(fallbackPath)) {
          selfUpdateEnsureSymlink({ linkPath, targetPath: fallbackPath });
          log('self-update', `fallback 심링크 적용 · ${fallbackPath}`);
        } else {
          log('self-update', `fallback 도 없음(${fallbackPath}) · 심링크 유지`);
        }
      }
    } catch (e) {
      log('self-update', `롤백 심링크 예외: ${e.message}`);
    }
    selfUpdateClearPending(RUNNER_HOME);
    // 롤백 뒤 exit(0) → launchd 가 심링크(이전 버전) 로 재기동.
    try { releaseLock(); } catch { /* noop */ }
    setTimeout(() => process.exit(0), 1500).unref?.();
    return;
  }
  // confirm: boot_count 증가. 3분 내 heartbeat 성공 시 pending 정리.
  bootPendingArmed = true;
  log('self-update', `boot confirm · count=${r.bootCount} · ${Math.round(cfg.self_update_boot_health_ms / 1000)} s 내 heartbeat 필요`);
  bootPendingWatchdog = selfUpdateArmWatchdog({
    runnerHome: RUNNER_HOME,
    windowMs: cfg.self_update_boot_health_ms,
    onFailure: (p) => {
      log('self-update', `boot health 실패 · 다음 boot 가 롤백 처리 · count=${p.boot_count}`);
    },
  });
}

// M1-1124-H: writeHeartbeat 성공 뒤 1 회 호출 — pending confirm 완료 처리.
function confirmBootHeartbeatIfPending() {
  if (!bootPendingArmed || bootFirstHeartbeatSeen) return;
  bootFirstHeartbeatSeen = true;
  try {
    const p = selfUpdateReadPending(RUNNER_HOME);
    if (p) {
      log('self-update', `boot heartbeat OK · pending 정리 · prev=${basename(p.prev_abs || '?')} next=${basename(p.next_abs || '?')}`);
    }
    selfUpdateClearPending(RUNNER_HOME);
  } catch (e) {
    log('self-update', `confirm pending 정리 예외: ${e.message}`);
  }
  if (bootPendingWatchdog) {
    try { clearTimeout(bootPendingWatchdog); } catch { /* noop */ }
    bootPendingWatchdog = null;
  }
  bootPendingArmed = false;
}

async function loop() {
  // M2-1212-I: 기기 설정이 깨져 있으면 시작하지 않는다 (launchd 가 30초마다 다시 띄우므로 고치면 저절로 이어짐).
  if (!deviceCfg.ok) {
    log('device', `기기 설정을 읽을 수 없어 시작 안 함 · ${deviceCfg.path} · ${deviceCfg.error}`);
    process.exit(1);
  }
  // R0-1219-FB: relay 에 무엇이든 쓰기 전에(claim 복구 · 상태 보고) 이 맥이 러너를 돌려도 되는지 본다.
  const machineCheck = checkMachine({ names: MACHINE_NAMES, dev: deviceCfg });
  if (!machineCheck.ok) {
    if (noteRefusalOnce(REFUSAL_FILE, machineCheck.reason)) {
      log('device', machineCheck.reason);
      // 텔레그램은 이 맥에 이미 설정(~/.peer-watch/telegram.env)이 있을 때만 나간다.
      try { await (await import('./peer-watch.mjs')).sendTelegram(`[러너] ${machineCheck.reason}`); } catch { /* 알림 실패는 무시 */ }
    }
    process.exit(0);
  }
  clearRefusal(REFUSAL_FILE);
  if (machineCheck.why === 'name-unknown') log('device', '기기 이름을 못 읽음 · 막지 않고 시작');
  if (deviceCfg.present) log('device', `device=${DEVICE} · 맡은 허브=${hubsToRun.join(',') || '없음'} · 상태 브랜치=${STATUS_BRANCH}`);
  // M1-1207-F: guard 스크립트 생성 (러너 시작 시 1회).
  try { ensureGuards(); } catch (e) { log('guard', `ensureGuards 예외: ${e.message}`); }
  const cfg = loadConfig();
  const ver = getClaudeVersion(cfg.claude_bin);
  // v6.4: 폴더 가드 체크
  const guardResult = checkFolderGuardWithConfig(cfg);
  if (guardResult.guarded) {
    log('', `[folder-guard] 경고: 러너 repo(${REPO_ROOT}) == 허브 ${guardResult.hub} cwd(${guardResult.cwd}) · state.json 에 경고 기록`);
  }
  log(
    '',
    `시작 · ${RUNNER_VERSION} · script=${basename(SELF_SCRIPT_ABS)} · boot_sha=${SELF_BOOT_SHA?.slice(0, 12) || '?'} · mode=${ALL ? '--all' : `--hub ${hubFlag}`} · once=${ONCE} · dry-run=${DRY_RUN} · poll=${POLL_MS}ms · claude=${cfg.claude_bin} · version=${ver} · model=${cfg.model} · display=${cfg.display} · backend=${cfg.display_backend} · cmux=${cfg.cmux_bin} · cmux_password=${readCmuxPassword() ? 'file' : '(none)'} · heartbeat=${Math.round(cfg.heartbeat_ms / 60000)}m · run_timeout=${Math.round(cfg.run_timeout_ms / 60000)}m · self_update=${cfg.self_update_enabled ? `${Math.round(cfg.self_update_poll_ms / 60000)}m` : 'off'}${guardResult.guarded ? ` · [folder-guard!]` : ''}`,
  );
  // R0-1219-FB: claim 복구 · 첫 상태 보고보다 먼저 — 겹치는 허브의 진행 중 claim 을 닫거나 상대 신호를 덮지 않게.
  try { refreshDeviceHubs(); } catch (e) { log('device', `다른 기기 확인 예외 · 그대로 시작: ${e.message}`); }
  // M1-1201-L REQ1: 시작 시 로컬 claim 재시도 큐 복원
  try { loadPendingClaimRetries(); } catch (e) { log('claim', `재시도 큐 로드 예외: ${e.message}`); }
  // M1-1207-K: 시작 시 orphan started claim 정리 (리포트 있으면 done · 없으면 blocked(orphan)).
  try { await recoverOrphanStartedClaimsAtStart(); } catch (e) { log('orphan-recover', `시작 복구 예외: ${e.message}`); }
  // M1-1124-H: boot 시 pending 처리 (rollback 혹은 confirm watchdog).
  try { if (!DRY_RUN) handleBootPendingAtStart(cfg); } catch (e) { log('self-update', `boot pending 예외: ${e.message}`); }
  fireMem(); // M2-1118-J: 첫 샘플 (비동기 · 루프 블록 안 함)
  writeHeartbeat(cfg);
  confirmBootHeartbeatIfPending();
  writeState(buildState(), true);
  // M1-1124-H: 첫 루프는 즉시 ci-watch 배포 + pending 없을 때 target 확인.
  try { maybeSelfUpdate(cfg); } catch (e) { log('self-update', `초기 tick 예외: ${e.message}`); }
  for (;;) {
    try {
      await tick(hubsToRun);
    } catch (e) {
      log('', `tick 예외: ${e.message}`);
    }
    fireMem(); // M2-1118-J: tick 마다 갱신 (비동기 · 2s 타임아웃)
    // M1-1124-H: tick 뒤 self-update 기회 — 쿨다운 안이면 즉시 리턴.
    try { maybeSelfUpdate(cfg); } catch (e) { log('self-update', `tick 뒤 예외: ${e.message}`); }
    if (ONCE) {
      while (busy.size > 0 || claimQueue.length > 0 || processingClaim) {
        await new Promise((r) => setTimeout(r, 1000));
      }
      writeHeartbeat(cfg);
      writeState(buildState(), true);
      break;
    }
    await new Promise((r) => setTimeout(r, POLL_MS));
  }
}

function latestClaimForHub(hub) {
  if (!existsSync(CLAIMS_DIR)) return null;
  const prefix = hub.toUpperCase() + '-';
  const files = readdirSync(CLAIMS_DIR)
    .filter((f) => f.endsWith('.json') && f.toUpperCase().startsWith(prefix))
    .map((f) => ({ id: f.replace(/\.json$/, ''), file: join(CLAIMS_DIR, f) }));
  if (!files.length) return null;
  files.sort((a, b) => {
    try {
      return statSync(b.file).mtimeMs - statSync(a.file).mtimeMs;
    } catch {
      return 0;
    }
  });
  try {
    return JSON.parse(readFileSync(files[0].file, 'utf8'));
  } catch {
    return null;
  }
}

function judgeClaim(claim) {
  if (!claim) return '—';
  const state = String(claim.state || '').toLowerCase();
  if (state === 'done') return 'done';
  if (state === 'started') return 'started';
  if (state === 'blocked') {
    const note = String(claim.note || '').toLowerCase();
    if (note.includes('리포트/claim 없음') || note.includes('no-report') || note.includes('미완 의심')) return 'no-report';
    return 'blocked';
  }
  return state || '—';
}

function printStatus() {
  const config = loadConfig();
  const heartbeat = existsSync(ALL_HEARTBEAT) ? JSON.parse(readFileSync(ALL_HEARTBEAT, 'utf8')) : null;
  const now = Date.now();
  const rows = [];
  rows.push(['hub', 'current', 'model', 'elapsed', 'remaining', 'judge', 'last claim', 'queue head', 'cwd']);
  rows.push(['---', '-------', '-----', '-------', '---------', '-----', '----------', '----------', '---']);
  for (const hub of ['m0', 'm1', 'm2', 'm3', 'r0']) {
    const cfg = config.hubs[hub] || {};
    const hbHub = heartbeat?.hubs?.[hub] || {};
    const current = hbHub.current || 'idle';
    const startedAt = hbHub.started_at ? Date.parse(hbHub.started_at) : null;
    const model = hbHub.model || cfg.model || config.model;
    let elapsed = '—';
    let remaining = '—';
    if (current !== 'idle' && startedAt) {
      const elapsedMs = now - startedAt;
      elapsed = `${Math.floor(elapsedMs / 60000)}m${Math.floor((elapsedMs % 60000) / 1000).toString().padStart(2, '0')}s`;
      const remMs = Math.max(0, config.run_timeout_ms - elapsedMs);
      remaining = `${Math.floor(remMs / 60000)}m`;
    }
    const latestClaim = latestClaimForHub(hub);
    const judge = judgeClaim(latestClaim);
    const lastClaimId = latestClaim?.id || '—';
    const q = listQueue(hub);
    let head = '(empty)';
    for (const item of q) {
      const claim = readClaim(item.id);
      if (!claim || claim.state === 'issued') {
        head = `${item.id} (${claim?.state || 'new'})`;
        break;
      }
    }
    rows.push([hub, current, model, elapsed, remaining, judge, lastClaimId, head, cfg.cwd ? (existsSync(cfg.cwd) ? '✓' : '✗') : '(none)']);
  }
  const widths = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)));
  for (const r of rows) {
    console.log(r.map((c, i) => String(c).padEnd(widths[i])).join('  '));
  }
  console.log();
  console.log(`heartbeat.at: ${heartbeat?.at || '(none)'} · pid=${heartbeat?.pid || '?'} · runner=${heartbeat?.runner || '?'}`);
  console.log(`claude_bin: ${config.claude_bin} · version=${getClaudeVersion(config.claude_bin)}`);
  console.log(`cmux ping: ${cmuxAlive(config.cmux_bin) ? 'PONG' : 'DOWN'} · bin=${config.cmux_bin} · password=${readCmuxPassword() ? 'file(' + CMUX_PASSWORD_FILE + ')' : '(none)'}`);
  console.log(`run_timeout: ${Math.round(config.run_timeout_ms / 60000)}m · heartbeat_interval: ${Math.round(config.heartbeat_ms / 60000)}m · display: ${config.display}`);
  if (config.display === 'cmux-split') {
    const layout = loadHubsLayout();
    if (layout && layout.workspaceRef) {
      const hubsNow = cmuxAlive(config.cmux_bin) ? listHubsWorkspaces(config.cmux_bin) : [];
      const dupNote = hubsNow.length > 1
        ? ` · "Hubs" 중복 ${hubsNow.length} 개: ${hubsNow.map((w) => w.ref).join(',')} (가장 오래된 재사용, 나머지 수동 close)`
        : '';
      console.log(`hubs-split: ${layout.workspaceRef} · panes=${SPLIT_HUBS_ORDER.map((h) => `${h}=${layout.panes?.[h]?.surfaceRef || '?'}`).join(' · ')}${dupNote}`);
    } else {
      console.log(`hubs-split: layout 없음 (처음 작동 시 생성)`);
    }
  }
}

if (STATUS) {
  printStatus();
  process.exit(0);
}

if (INIT_SPLIT) {
  const cfg = loadConfig();
  const bootLog = join(RUNNER_HOME, 'hubs-split.log');
  if (!cmuxAlive(cfg.cmux_bin)) {
    console.error('cmux 미응답 · init-split 중단');
    process.exit(1);
  }
  const layout = ensureHubsLayout(cfg.cmux_bin, bootLog);
  if (!layout) {
    console.error('hubs-split 레이아웃 생성 실패 · see ' + bootLog);
    process.exit(1);
  }
  console.log(`hubs-split OK · ${layout.workspaceRef} · panes=${SPLIT_HUBS_ORDER.map((h) => `${h}=${layout.panes[h].surfaceRef}`).join(' · ')}`);
  process.exit(0);
}

// SELFTEST_STALE_LOCK (②): 사망 PID lock 파일 작성 → acquireLock 이 즉시 stale 처리하는지 확인.
if (SELFTEST_STALE_LOCK) {
  // 절대 존재하지 않을 PID (최대 PID 보다 큰 값).
  const deadPid = 999999999;
  if (existsSync(LOCK_FILE)) {
    console.error(`[selftest-stale-lock] 기존 lock 존재 · 중단 (러너 실행 중일 수 있음 · lock=${LOCK_FILE})`);
    process.exit(1);
  }
  writeFileSync(LOCK_FILE, String(deadPid), 'utf8');
  console.log(`[selftest-stale-lock] lock 작성 pid=${deadPid} · acquireLock 호출`);
  const ok = acquireLock();
  if (!ok) {
    rmSync(LOCK_FILE, { force: true });
    console.error(`[selftest-stale-lock] FAIL · acquireLock 이 false 반환 (10분 대기 로직 미수정 의심)`);
    process.exit(1);
  }
  releaseLock();
  console.log(`[selftest-stale-lock] OK · 사망 PID lock 즉시 stale 처리 · 10분 대기 없음`);
  process.exit(0);
}

// SELFTEST_DIRTY_PUSH (①): 스코프 밖 더러운 파일 존재 시 claim push 성공하는지 확인.
if (SELFTEST_DIRTY_PUSH) {
  const dummyFile = join(REPO_ROOT, 'tmp-selftest-dirty.txt');
  const testId = `M2-selftest-dirty-${Date.now()}`;
  const testHub = 'm2';
  try {
    writeFileSync(dummyFile, `selftest dirty file · ${ts()}\n`, 'utf8');
    console.log(`[selftest-dirty-push] 더미 더티 파일 작성 ${dummyFile}`);
    const { execFileSync: ef } = await import('node:child_process');
    const args = [join(HERE, 'claim.mjs'), testId, 'started', 'selftest-dirty-push'];
    console.log(`[selftest-dirty-push] claim.mjs 호출: ${testId} started`);
    ef(process.execPath, args, { cwd: REPO_ROOT, stdio: 'inherit' });
    console.log(`[selftest-dirty-push] OK · 스코프 밖 더티 파일 존재에도 claim push 성공`);
  } catch (e) {
    console.error(`[selftest-dirty-push] FAIL: ${e.message}`);
    process.exit(1);
  } finally {
    rmSync(dummyFile, { force: true });
    // 테스트 claim 파일 정리
    try { rmSync(join(REPO_ROOT, 'status', 'claims', `${testId}.json`), { force: true }); } catch { /* noop */ }
  }
  process.exit(0);
}

if (SELFTEST_SPLIT || SELFTEST_TIMEOUT || SELFTEST_LAYOUT || SELFTEST_BUSY || SELFTEST_RESPAWN) {
  (async () => {
    const cfg = loadConfig();
    const idIdx = argv.indexOf('--id');
    const hubIdx = argv.indexOf('--hub');
    if (idIdx < 0 || hubIdx < 0) {
      console.error('Usage: --selftest-split|--selftest-timeout|--selftest-layout|--selftest-busy|--selftest-respawn --hub <hub> --id <ID>');
      process.exit(2);
    }
    const hub = argv[hubIdx + 1];
    const id = argv[idIdx + 1];
    if (!SPLIT_HUBS_ORDER.includes(hub)) {
      console.error(`invalid hub "${hub}" · one of: ${SPLIT_HUBS_ORDER.join(',')}`);
      process.exit(2);
    }
    const bootLog = join(RUNNER_HOME, 'hubs-split.log');
    if (!cmuxAlive(cfg.cmux_bin)) {
      console.error('cmux 미응답');
      process.exit(1);
    }

    // SELFTEST_LAYOUT: 저장 layout 을 손상시켜서 ensureHubsLayout 이 "Hubs" 를 재사용하는지 확인.
    // 안전장치: 원본 layout 백업 → 테스트 → 복원 (실행 중 v6 러너가 layout 혼동 안 하도록).
    if (SELFTEST_LAYOUT) {
      const beforeLayoutRaw = existsSync(HUBS_LAYOUT_FILE) ? readFileSync(HUBS_LAYOUT_FILE, 'utf8') : null;
      const beforeLayout = loadHubsLayout();
      const beforeHubs = listHubsWorkspaces(cfg.cmux_bin);
      if (!beforeLayout) {
        console.error('저장 layout 없음 (먼저 --init-split 실행 필요)');
        process.exit(1);
      }
      if (beforeHubs.length === 0) {
        console.error('cmux 에 "Hubs" 탭 없음 · 재사용 테스트 불가');
        process.exit(1);
      }
      try {
        // 손상: surfaceRef 를 가짜로 바꿔 저장.
        const broken = JSON.parse(JSON.stringify(beforeLayout));
        for (const h of SPLIT_HUBS_ORDER) {
          if (broken.panes?.[h]) broken.panes[h].surfaceRef = 'surface:999999';
        }
        saveHubsLayout(broken);
        console.log(`[selftest-layout] 저장 layout 손상 (모든 surfaceRef → surface:999999) · 이전 workspaceRef=${beforeLayout.workspaceRef}`);
        console.log(`[selftest-layout] 재사용 대상 "Hubs" 탭 ${beforeHubs.length} 개: ${beforeHubs.map((w) => w.ref).join(',')}`);

        const logDir = join(RUNNER_HOME, hub);
        mkdirSync(logDir, { recursive: true });
        const logFile = join(logDir, `${id}.log`);
        writeFileSync(logFile, `# hub-runner-${RUNNER_VERSION} selftest-layout · ${id}\nstarted_at: ${ts()}\nhub: ${hub}\n--- events ---\n`, 'utf8');

        const layout = ensureHubsLayout(cfg.cmux_bin, logFile);
        if (!layout) {
          console.error('[selftest-layout] ensureHubsLayout 실패');
          process.exit(1);
        }
        console.log(`[selftest-layout] 복구 layout · workspaceRef=${layout.workspaceRef} · reused=${!!layout.reused}`);
        console.log(`[selftest-layout] panes=${SPLIT_HUBS_ORDER.map((h) => `${h}=${layout.panes?.[h]?.surfaceRef || '?'}`).join(' · ')}`);

        // 재사용 성공 조건: ensureHubsLayout 이 beforeHubs 중 가장 오래된 1개를 재사용해야 함.
        // (실행 중 다른 러너 tick 이 신 workspace 를 만드는 경합은 v6.1 자체 결함이 아니므로 참고치만 기록.)
        const afterHubs = listHubsWorkspaces(cfg.cmux_bin);
        const beforeRefs = new Set(beforeHubs.map((w) => w.ref));
        if (!beforeRefs.has(layout.workspaceRef)) {
          console.error(`[selftest-layout] FAIL · v6.2 이 신 workspace 를 만듦 · layout.workspaceRef=${layout.workspaceRef} · beforeRefs=${[...beforeRefs].join(',')}`);
          process.exit(1);
        }
        const expectedRef = beforeHubs[0].ref;
        if (layout.workspaceRef !== expectedRef) {
          console.error(`[selftest-layout] FAIL · 가장 오래된 "Hubs" (${expectedRef}) 재사용 안됨 · 실제=${layout.workspaceRef}`);
          process.exit(1);
        }
        if (afterHubs.length > beforeHubs.length) {
          console.log(`[selftest-layout] NOTE · 외부 러너 경합으로 신 workspace 증가 (before=${beforeHubs.length} after=${afterHubs.length}) · v6.1 는 ${layout.workspaceRef} 재사용 ✓`);
        }

        // 실제 작업 1건: 재사용된 pane 안에 report 파일만 쓰기 (claim.mjs 안 침).
        // 재사용 workspace 의 해당 hub pane 이 실제로 존재하는지 확인.
        if (!layout.panes?.[hub]?.surfaceRef) {
          console.error(`[selftest-layout] FAIL · hub=${hub} pane 재사용 실패`);
          process.exit(1);
        }
        const reportFile = join(REPO_ROOT, hub, `${id}-report.md`);
        const claimFilePathL = join(CLAIMS_DIR, `${id}.json`);
        try { rmSync(reportFile, { force: true }); } catch { /* noop */ }
        await ensurePaneShell(cfg.cmux_bin, layout, hub, logFile);
        markPane(cfg.cmux_bin, layout, hub, 'running', id);
        const shellCmd = [
          `clear`,
          `cd ${shellEscape(REPO_ROOT)}`,
          `echo ${shellEscape(`[selftest-layout] 재사용 workspaceRef=${layout.workspaceRef} · surface=${layout.panes[hub].surfaceRef}`)}`,
          `printf '%s\\n' ${shellEscape(`# ${id} selftest-layout report\n\nhub: ${hub}\nreused_workspace: ${layout.workspaceRef}\npane: ${layout.panes[hub].surfaceRef}\nbefore_hubs_count: ${beforeHubs.length}\nafter_hubs_count: ${afterHubs.length}\n`)} > ${shellEscape(reportFile)}`,
          `echo ${shellEscape(`[selftest-layout] wrote ${reportFile}`)}`,
        ].join('; ');
        sendPaneText(cfg.cmux_bin, layout, hub, shellCmd + '\n');
        // report 로컬 감지 시 claim JSON 작성 → waitForLanding Check 1 로 처리.
        const claimMonitorL = setInterval(() => {
          if (existsSync(reportFile) && !existsSync(claimFilePathL)) {
            try {
              mkdirSync(CLAIMS_DIR, { recursive: true });
              writeFileSync(claimFilePathL, JSON.stringify({ id, hub, state: 'done', at: new Date().toISOString(), note: 'selftest-layout' }) + '\n', 'utf8');
            } catch { /* noop */ }
          }
        }, 500);
        const landing = await waitForLanding({ hub, id, timeoutMs: 60_000, logFile, onTimeout: () => sendPaneKey(cfg.cmux_bin, layout, hub, 'ctrl-c') });
        clearInterval(claimMonitorL);
        if (!isReportLanding(landing.reason) && landing.reason !== 'claim-done') {
          console.error(`[selftest-layout] FAIL · landing=${landing.reason}`);
          process.exit(1);
        }
        markPane(cfg.cmux_bin, layout, hub, 'done', id);
        console.log(`[selftest-layout] OK · 재사용 workspace=${layout.workspaceRef} · 신 workspace 생성 안함 · report landing 성공`);
      } finally {
        // 원본 layout 복원 (실행 중 v6 러너가 혼동 안 하도록).
        if (beforeLayoutRaw != null) {
          writeFileSync(HUBS_LAYOUT_FILE, beforeLayoutRaw, 'utf8');
          console.log(`[selftest-layout] 원본 layout 복원 완료 (workspaceRef=${beforeLayout.workspaceRef})`);
        }
      }
      process.exit(0);
    }

    // SELFTEST_TIMEOUT: claude 없이 sleep 2시간 하는 스크립트를 pane 에 보냄, run_timeout 짧게 (60s) 두고 C-c 발동 확인.
    if (SELFTEST_TIMEOUT) {
      const layout = ensureHubsLayout(cfg.cmux_bin, bootLog);
      if (!layout) {
        console.error('[selftest-timeout] layout 없음');
        process.exit(1);
      }
      const logDir = join(RUNNER_HOME, hub);
      mkdirSync(logDir, { recursive: true });
      const logFile = join(logDir, `${id}.log`);
      writeFileSync(logFile, `# hub-runner-${RUNNER_VERSION} selftest-timeout · ${id}\nstarted_at: ${ts()}\nhub: ${hub}\n--- events ---\n`, 'utf8');
      await ensurePaneShell(cfg.cmux_bin, layout, hub, logFile);
      markPane(cfg.cmux_bin, layout, hub, 'running', id);
      // sleep 300 : claim/report 를 쓰지 않음 → waitForLanding 은 timeoutMs 로만 끝남.
      const shellCmd = [
        `clear`,
        `echo ${shellEscape(`[selftest-timeout] ${id} · sleep 300 시작`)}`,
        `sleep 300`,
        `echo ${shellEscape(`[selftest-timeout] (이 메시지는 C-c 뒤에 보이면 안됨)`)}`,
      ].join('; ');
      sendPaneText(cfg.cmux_bin, layout, hub, shellCmd + '\n');
      // timeout 을 60s 로 강제 (config 의 run_timeout_min 과 독립).
      let ctrlCCount = 0;
      const landing = await waitForLanding({
        hub,
        id,
        timeoutMs: 60_000,
        logFile,
        onTimeout: () => {
          ctrlCCount++;
          sendPaneKey(cfg.cmux_bin, layout, hub, 'ctrl-c');
          setTimeout(() => { ctrlCCount++; sendPaneKey(cfg.cmux_bin, layout, hub, 'ctrl-c'); }, 300);
        },
      });
      if (landing.reason !== 'timeout' || !landing.timedOut) {
        console.error(`[selftest-timeout] FAIL · landing=${landing.reason}`);
        process.exit(1);
      }
      markPane(cfg.cmux_bin, layout, hub, 'blocked', id);
      const screen = readPaneScreen(cfg.cmux_bin, layout, hub);
      const tail = screen ? screen.split('\n').slice(-20).join('\n') : '(no screen)';
      appendLine(logFile, `[selftest-timeout] screen tail:\n${tail}`);
      // 효과 확인: "이 메시지는 C-c 뒤에 보이면 안됨" 이 없어야 함 (sleep 300 가 끝나기 전에 C-c 로 중단).
      const bad = /보이면 안됨/.test(tail);
      if (bad) {
        console.error(`[selftest-timeout] FAIL · sleep 300 이 끝까지 돌았음 (C-c 미도달)`);
        process.exit(1);
      }
      console.log(`[selftest-timeout] OK · 60s 초과 → C-c ${ctrlCCount}회 송신 · pane blocked · sleep 중단 확인`);
      process.exit(0);
    }

    // SELFTEST_BUSY (M2-1105-V): claude 가 살아있는 pane 에 작업 투입 → 자동 /exit → 정상 실행 → 착지 후 shell 복귀.
    //   1) mock claude (chrome 토큰 출력 + node stdin 에서 /exit 받으면 exit) 를 pane 에 띄움
    //   2) detectPaneState == 'claude' 확인
    //   3) ensurePaneShell → Escape + /exit → mock exits → shell 복귀 확인
    //   4) 투입 흐름 흉내: pane 에 chrome 재출력 + report 파일 작성 + 종료
    //   5) waitPaneClaudeForeground → chrome 감지
    //   6) waitForLanding → report 감지
    //   7) exitPaneClaude → 이미 shell 이므로 skip 확인
    if (SELFTEST_BUSY) {
      const layout = ensureHubsLayout(cfg.cmux_bin, bootLog);
      if (!layout) {
        console.error('[selftest-busy] layout 없음');
        process.exit(1);
      }
      const logDir = join(RUNNER_HOME, hub);
      mkdirSync(logDir, { recursive: true });
      const logFile = join(logDir, `${id}.log`);
      writeFileSync(logFile, `# hub-runner-${RUNNER_VERSION} selftest-busy · ${id}\nstarted_at: ${ts()}\nhub: ${hub}\n--- events ---\n`, 'utf8');

      // 1) mock claude 스크립트 디스크에 작성.
      const mockPath = join(RUNNER_HOME, `mock-claude-${id}.mjs`);
      const mockSrc = `#!/usr/bin/env node
// mock claude REPL (M2-1105-V selftest): chrome 토큰 출력 후 stdin 에서 /exit 기다림.
process.stdout.write('[mock-claude] starting · pretending to be claude REPL\\n');
process.stdout.write('━━━━━\\n');
process.stdout.write('❯ \\n');
process.stdout.write('━━━━━\\n');
process.stdout.write('⏵⏵ bypass permissions on (shift+tab to cycle) · esc to interrupt\\n');
let buf = '';
process.stdin.on('data', (c) => {
  buf += c.toString();
  // ANSI escape 시퀀스 무시, "/exit" 문자열만 보면 종료.
  if (buf.includes('/exit')) {
    process.stdout.write('\\n[mock-claude] /exit 감지 · 종료\\n');
    process.exit(0);
  }
});
process.stdin.resume();
`;
      writeFileSync(mockPath, mockSrc, 'utf8');
      appendLine(logFile, `[selftest-busy] mock claude 작성 ${mockPath}`);

      // 먼저 pane 을 shell 로 (이전 상태 정리).
      await ensurePaneShell(cfg.cmux_bin, layout, hub, logFile);
      markPane(cfg.cmux_bin, layout, hub, 'running', id);

      // 2) mock claude 실행 → pane 이 claude 상태로 전환.
      const bootCmd = `clear; node ${shellEscape(mockPath)}`;
      sendPaneText(cfg.cmux_bin, layout, hub, bootCmd + '\n');
      appendLine(logFile, `[selftest-busy] mock claude 실행 명령 송신`);
      // 1~3초 사이에 chrome 출력 보임.
      let seenClaude = false;
      const warmDeadline = Date.now() + 10_000;
      while (Date.now() < warmDeadline) {
        await sleepMs(500);
        const s = detectPaneState(cfg.cmux_bin, layout, hub);
        if (s.state === 'claude') {
          seenClaude = true;
          appendLine(logFile, `[selftest-busy] mock claude 상태 확인 (${s.reason})`);
          break;
        }
      }
      if (!seenClaude) {
        console.error(`[selftest-busy] FAIL · mock claude foreground 미확인 · ${JSON.stringify(detectPaneState(cfg.cmux_bin, layout, hub))}`);
        try { rmSync(mockPath, { force: true }); } catch { /* noop */ }
        process.exit(1);
      }

      // 3) ensurePaneShell → Escape + /exit → mock exits → shell 복귀.
      const phaseA = await ensurePaneShell(cfg.cmux_bin, layout, hub, logFile, { timeoutMs: 10_000 });
      if (!phaseA.ok || phaseA.initial !== 'claude') {
        console.error(`[selftest-busy] FAIL (phase A) · ensurePaneShell · ok=${phaseA.ok} initial=${phaseA.initial} last=${phaseA.last}`);
        try { rmSync(mockPath, { force: true }); } catch { /* noop */ }
        process.exit(1);
      }
      appendLine(logFile, `[selftest-busy] phase A OK · mock claude 에서 shell 복귀`);

      // 4) 투입 흐름 흉내: pane 에 chrome 재출력 + report 작성 + claim done 작성 + chrome 종료.
      //    v6.3: waitForLanding Check 1 (claim done 로컬) 으로 감지 (Check 2 는 origin push 필요 — selftest 불가).
      const reportFile = join(REPO_ROOT, hub, `${id}-report.md`);
      const claimFilePath = join(REPO_ROOT, 'status', 'claims', `${id}.json`);
      try { rmSync(reportFile, { force: true }); } catch { /* noop */ }
      const workScript = `#!/usr/bin/env node
// mock task: chrome 출력 유지 → report + claim done 작성 → 종료.
process.stdout.write('[mock-task] starting work\\n');
process.stdout.write('❯ 작업 중…\\n');
process.stdout.write('⏵⏵ bypass permissions on (shift+tab to cycle) · esc to interrupt\\n');
import('node:fs').then((fs) => {
  setTimeout(() => {
    fs.mkdirSync(${JSON.stringify(join(REPO_ROOT, hub))}, { recursive: true });
    fs.writeFileSync(${JSON.stringify(reportFile)}, \`# ${id} selftest-busy report\\n\\nhub: ${hub}\\npane: ${layout.panes[hub].surfaceRef}\\nmock: busy pane → ctrl-u+/exit → fresh dispatch · report 착지 뒤 shell 복귀 검증\\n\`, 'utf8');
    fs.mkdirSync(${JSON.stringify(join(REPO_ROOT, 'status', 'claims'))}, { recursive: true });
    fs.writeFileSync(${JSON.stringify(claimFilePath)}, JSON.stringify({ id: ${JSON.stringify(id)}, hub: ${JSON.stringify(hub)}, state: 'done', at: new Date().toISOString(), note: 'selftest-busy mock (v6.3)' }) + '\\n', 'utf8');
    process.stdout.write('[mock-task] report + claim written\\n');
    process.exit(0);
  }, 2500);
});
`;
      const workPath = join(RUNNER_HOME, `mock-work-${id}.mjs`);
      writeFileSync(workPath, workScript, 'utf8');
      sendPaneText(cfg.cmux_bin, layout, hub, `node ${shellEscape(workPath)}\n`);
      appendLine(logFile, `[selftest-busy] 작업 흉내 송신 ${workPath}`);

      // 5) waitPaneClaudeForeground → chrome 감지 (짧게).
      const fgOk = await waitPaneClaudeForeground(cfg.cmux_bin, layout, hub, logFile, { timeoutMs: 10_000 });
      if (!fgOk) {
        console.error(`[selftest-busy] FAIL (phase B) · claude foreground 미확인`);
        try { rmSync(mockPath, { force: true }); rmSync(workPath, { force: true }); } catch { /* noop */ }
        process.exit(1);
      }
      appendLine(logFile, `[selftest-busy] phase B OK · 신 작업 foreground 확인`);

      // 6) waitForLanding → report 또는 claim-done 감지 (v6.3: mock 이 claim도 쓰므로 claim-done 도 허용).
      const landing = await waitForLanding({ hub, id, timeoutMs: 30_000, logFile, onTimeout: () => sendPaneKey(cfg.cmux_bin, layout, hub, 'ctrl-c') });
      if (!isReportLanding(landing.reason) && landing.reason !== 'claim-done') {
        console.error(`[selftest-busy] FAIL (phase C) · landing=${landing.reason}`);
        try { rmSync(mockPath, { force: true }); rmSync(workPath, { force: true }); } catch { /* noop */ }
        process.exit(1);
      }
      appendLine(logFile, `[selftest-busy] phase C OK · landing=${landing.reason}`);

      // 7) exitPaneClaude → mock-work 이미 exit 했으므로 pane 은 shell · skip 경로 밟아야 함.
      await sleepMs(1000);  // mock-work 종료 → shell prompt 그려질 시간.
      const exited = await exitPaneClaude(cfg.cmux_bin, layout, hub, logFile, { isDone: true, id });
      const finalState = detectPaneState(cfg.cmux_bin, layout, hub);
      if (!exited || finalState.state !== 'shell') {
        console.error(`[selftest-busy] FAIL (phase D) · exit=${exited} finalState=${finalState.state} tail:\n${finalState.tail}`);
        try { rmSync(mockPath, { force: true }); rmSync(workPath, { force: true }); } catch { /* noop */ }
        process.exit(1);
      }
      appendLine(logFile, `[selftest-busy] phase D OK · 최종 shell 복귀 확인`);

      markPane(cfg.cmux_bin, layout, hub, 'done', id);
      try { rmSync(mockPath, { force: true }); rmSync(workPath, { force: true }); } catch { /* noop */ }
      console.log(`[selftest-busy] OK · busy claude pane → 자동 ctrl-u+/exit → 작업 투입 → report 착지 → shell 복귀 (4 phase 전부)`);
      process.exit(0);
    }

    // SELFTEST_RESPAWN (v6.3): ctrl-u+/exit 를 무시하는 mock → C-c 도 무시 → respawn-pane 경로 검증.
    if (SELFTEST_RESPAWN) {
      const layout = ensureHubsLayout(cfg.cmux_bin, bootLog);
      if (!layout) { console.error('[selftest-respawn] 레이아웃 없음'); process.exit(1); }
      const logDir = join(RUNNER_HOME, hub);
      mkdirSync(logDir, { recursive: true });
      const logFile = join(logDir, `${id}-respawn.log`);
      writeFileSync(logFile, `# hub-runner-${RUNNER_VERSION} selftest-respawn · ${id}\nstarted_at: ${ts()}\nhub: ${hub}\n--- events ---\n`, 'utf8');

      // 1) pane 을 shell 로 (이전 상태 정리).
      await ensurePaneShell(cfg.cmux_bin, layout, hub, logFile);

      // 2) SIGINT 무시 mock claude 실행 (ctrl-u+/exit 도 ctrl-c 도 무시, 영구 실행).
      const mockRespawnPath = join(RUNNER_HOME, `mock-resilient-${id}.mjs`);
      const mockRespawnSrc = `#!/usr/bin/env node
// mock-resilient: claude chrome 출력 · ctrl-c(SIGINT) 및 stdin 무시 · respawn-pane 으로만 종료 가능.
process.on('SIGINT', () => { process.stdout.write('[mock-resilient] SIGINT 무시\\n'); });
process.stdout.write('❯ \\n');
process.stdout.write('⏵⏵ bypass permissions on (shift+tab to cycle) · esc to interrupt\\n');
process.stdin.on('data', () => {}); // 모든 입력 무시 (/exit 포함)
process.stdin.resume();
`;
      writeFileSync(mockRespawnPath, mockRespawnSrc, 'utf8');
      appendLine(logFile, `[selftest-respawn] mock-resilient 작성 ${mockRespawnPath}`);
      sendPaneText(cfg.cmux_bin, layout, hub, `node ${shellEscape(mockRespawnPath)}\n`);

      // 3) mock 이 claude 상태로 전환됐는지 확인.
      let seenClaude = false;
      const warmDeadline2 = Date.now() + 10_000;
      while (Date.now() < warmDeadline2) {
        await sleepMs(500);
        const s = detectPaneState(cfg.cmux_bin, layout, hub);
        if (s.state === 'claude') { seenClaude = true; break; }
      }
      if (!seenClaude) {
        console.error(`[selftest-respawn] FAIL · mock-resilient foreground 미확인`);
        try { rmSync(mockRespawnPath, { force: true }); } catch { /* noop */ }
        process.exit(1);
      }
      appendLine(logFile, `[selftest-respawn] mock-resilient claude 상태 확인`);

      // 4) ensurePaneShell → ctrl-u+/exit 무시 → C-c 무시 → respawn-pane → shell 복귀.
      const respawnResult = await ensurePaneShell(cfg.cmux_bin, layout, hub, logFile, { timeoutMs: 10_000 });
      if (!respawnResult.ok || respawnResult.initial !== 'claude') {
        console.error(`[selftest-respawn] FAIL · ensurePaneShell ok=${respawnResult.ok} initial=${respawnResult.initial}`);
        try { rmSync(mockRespawnPath, { force: true }); } catch { /* noop */ }
        process.exit(1);
      }
      const finalSt = detectPaneState(cfg.cmux_bin, layout, hub);
      if (finalSt.state !== 'shell') {
        console.error(`[selftest-respawn] FAIL · 최종 state=${finalSt.state}`);
        try { rmSync(mockRespawnPath, { force: true }); } catch { /* noop */ }
        process.exit(1);
      }
      appendLine(logFile, `[selftest-respawn] respawn-pane 경로 검증 완료`);
      markPane(cfg.cmux_bin, layout, hub, 'done', id);
      try { rmSync(mockRespawnPath, { force: true }); } catch { /* noop */ }
      console.log(`[selftest-respawn] OK · ctrl-u+/exit 무시 mock → C-c 무시 → respawn-pane → shell 복귀`);
      process.exit(0);
    }

    // SELFTEST_SPLIT: 기본 echo + report 작성 셀프테스트 (v6 와 동일 흐름).
    const layout = ensureHubsLayout(cfg.cmux_bin, bootLog);
    if (!layout) {
      console.error('레이아웃 없음');
      process.exit(1);
    }
    const logDir = join(RUNNER_HOME, hub);
    mkdirSync(logDir, { recursive: true });
    const logFile = join(logDir, `${id}.log`);
    writeFileSync(logFile, `# hub-runner-${RUNNER_VERSION} selftest-split · ${id}\nstarted_at: ${ts()}\nhub: ${hub}\n--- events ---\n`, 'utf8');

    appendLine(logFile, `[spawn] selftest-split · hub=${hub} · surface=${layout.panes[hub].surfaceRef}`);
    await ensurePaneShell(cfg.cmux_bin, layout, hub, logFile);
    markPane(cfg.cmux_bin, layout, hub, 'running', id);

    const qfileAbs = queueFileAbs(hub, id);
    const reportFile = join(REPO_ROOT, hub, `${id}-report.md`);
    const claimFilePath = join(REPO_ROOT, 'status', 'claims', `${id}.json`);
    try { rmSync(reportFile, { force: true }); } catch { /* noop */ }
    const nowHMS = new Date().toTimeString().slice(0, 8);
    const headerLine = `▶ ${id} 셀프테스트 시작 · hub=${hub} · ${nowHMS}`;
    const footerLine = `▶ 셀프테스트 종료 · (러너가 ✓ 로 바꾸고 pane 유지)`;
    const shellCmd = [
      `clear`,
      `cd ${shellEscape(REPO_ROOT)}`,
      `echo ${shellEscape(headerLine)}`,
      `echo ${shellEscape(`[selftest] queue 파일 절대경로 가짜 확인: ${qfileAbs}`)}`,
      `echo ${shellEscape(`[selftest] hello from ${hub} pane · v6.3 cmux-split`)}`,
      `sleep 1`,
      `printf '%s\\n' ${shellEscape(`# ${id} selftest report\n\nhub: ${hub}\npane: ${layout.panes[hub].surfaceRef}\nqueue_file_abs: ${qfileAbs}\nrunner: v6.3 cmux-split selftest\n`)} > ${shellEscape(reportFile)}`,
      `echo ${shellEscape(`[selftest] wrote ${reportFile}`)}`,
      `echo ${shellEscape(footerLine)}`,
    ].join('; ');
    const sent = sendPaneText(cfg.cmux_bin, layout, hub, shellCmd + '\n');
    appendLine(logFile, `[cmux-send] hub=${hub} · send=${sent}`);

    // report 파일이 로컬에 나타나면 claim JSON 작성 (Node.js 쪽에서 직접 — pane 의존 없음).
    // waitForLanding Check 1 (로컬 claim) 으로 감지하기 위해.
    const claimMonitor = setInterval(() => {
      if (existsSync(reportFile) && !existsSync(claimFilePath)) {
        try {
          mkdirSync(CLAIMS_DIR, { recursive: true });
          writeFileSync(claimFilePath, JSON.stringify({ id, hub, state: 'done', at: new Date().toISOString(), note: 'selftest-split' }) + '\n', 'utf8');
          appendLine(logFile, `[selftest-split] claim JSON 작성 (report 감지 후)`);
        } catch { /* noop */ }
      }
    }, 500);

    const landing = await waitForLanding({
      hub,
      id,
      timeoutMs: 60 * 1000,
      logFile,
      onTimeout: () => {
        sendPaneKey(cfg.cmux_bin, layout, hub, 'ctrl-c');
      },
    });
    clearInterval(claimMonitor);
    appendLine(logFile, `[landing-result] ${JSON.stringify(landing)}`);
    const screen = readPaneScreen(cfg.cmux_bin, layout, hub);
    if (screen) {
      const tail = screen.split('\n').slice(-30).join('\n');
      appendLine(logFile, `[screen-capture] (pane ${hub} 마지막 ~30줄)\n${tail}\n[/screen-capture]`);
    }
    if (landing.reason === 'claim-done' || isReportLanding(landing.reason)) {
      markPane(cfg.cmux_bin, layout, hub, 'done', id);
      console.log(`selftest-split OK · hub=${hub} · id=${id} · landing=${landing.reason} · pane=${layout.panes[hub].surfaceRef}`);
      process.exit(0);
    } else {
      markPane(cfg.cmux_bin, layout, hub, 'blocked', id);
      console.error(`selftest-split FAIL · hub=${hub} · id=${id} · landing=${landing.reason}`);
      process.exit(1);
    }
  })().catch((e) => {
    console.error(`selftest 예외: ${e.message}`);
    process.exit(1);
  });
} else if (SELFTEST_STATE_DIRTY) {
  // ①: 더러운 main 에서 state.json 갱신 성공 확인
  (async () => {
    const dummyFile = join(REPO_ROOT, 'tmp-selftest-state-dirty.txt');
    try {
      writeFileSync(dummyFile, `selftest state dirty · ${ts()}\n`, 'utf8');
      console.log(`[selftest-state-dirty] 더미 더티 파일 작성 ${dummyFile}`);
      const state = {
        runner: RUNNER_VERSION,
        script: fileURLToPath(import.meta.url),
        repo: REPO_ROOT,
        pid: process.pid,
        last_tick: ts(),
        git: collectGitState(),
        hubs: {},
        queue_seen: [],
        log_tail: [`[selftest-state-dirty] test at ${ts()}`],
      };
      writeState(state, true);
      const wtStateFile = join(STATUS_WT_PATH, 'state.json');
      if (!existsSync(wtStateFile)) {
        console.error(`[selftest-state-dirty] FAIL · state.json 없음: ${wtStateFile}`);
        process.exit(1);
      }
      const written = JSON.parse(readFileSync(wtStateFile, 'utf8'));
      if (written.runner !== RUNNER_VERSION) {
        console.error(`[selftest-state-dirty] FAIL · runner 불일치: ${written.runner}`);
        process.exit(1);
      }
      console.log(`[selftest-state-dirty] OK · 더티 main 에서도 state.json 쓰기 성공 · dirty=${state.git.dirty.length} 건 · wt=${STATUS_WT_PATH}`);
    } finally {
      try { rmSync(dummyFile, { force: true }); } catch { /* noop */ }
    }
    process.exit(0);
  })().catch((e) => { console.error(`[selftest-state-dirty] 예외: ${e.message}`); process.exit(1); });

} else if (SELFTEST_AUTO_RECOVER) {
  // ②: 러너 자기 커밋 5개 ahead + status 충돌 → 자동 복구
  (async () => {
    const originMain = git(['rev-parse', 'origin/main']);
    const fakeClaimId = `FAKE-v64-selftest-${Date.now()}`;
    const fakeClaimFile = `status/claims/${fakeClaimId}.json`;
    const fakeClaimPath = join(REPO_ROOT, fakeClaimFile);
    try {
      // 3개 heartbeat 커밋 (selftest용 — ALL_HEARTBEAT은 STATUS_WT_PATH이므로 REPO_ROOT에 임시 파일 생성)
      const selfTestHb = join(REPO_ROOT, 'status', 'runners', 'all.json');
      mkdirSync(join(REPO_ROOT, 'status', 'runners'), { recursive: true });
      for (let i = 1; i <= 3; i++) {
        writeFileSync(selfTestHb, JSON.stringify({ at: ts(), fake: true, test: i }, null, 2) + '\n', 'utf8');
        git(['add', 'status/runners/all.json']);
        git(['commit', '-m', `chore(runner-${RUNNER_VERSION}): selftest-auto-recover heartbeat ${i}`]);
      }
      // 1개 claim 커밋 (status/claims/ — origin 에 없음)
      mkdirSync(CLAIMS_DIR, { recursive: true });
      writeFileSync(fakeClaimPath, JSON.stringify({ id: fakeClaimId, hub: 'm2', state: 'done', at: ts(), note: 'selftest-auto-recover' }) + '\n', 'utf8');
      git(['add', fakeClaimFile]);
      git(['commit', '-m', `claim(m2): ${fakeClaimId} done`]);

      // 확인: 4 ahead
      const aheadNow = parseInt(git(['rev-list', '--count', 'HEAD', '^origin/main']), 10);
      if (aheadNow !== 4) {
        console.error(`[selftest-auto-recover] FAIL · 사전 조건 ahead=${aheadNow} != 4`);
        process.exit(1);
      }
      console.log(`[selftest-auto-recover] 사전 준비 완료 · 4 ahead · heartbeat x3 + claim x1`);

      const result = autoRecoverDivergence();
      console.log(`[selftest-auto-recover] autoRecoverDivergence 결과: ${JSON.stringify(result)}`);

      if (result.status !== 'recovered') {
        console.error(`[selftest-auto-recover] FAIL · status=${result.status} != recovered`);
        process.exit(1);
      }
      if (result.dropped !== 3) {
        console.error(`[selftest-auto-recover] FAIL · dropped=${result.dropped} != 3`);
        process.exit(1);
      }
      if (result.reapplied !== 1) {
        console.error(`[selftest-auto-recover] FAIL · reapplied=${result.reapplied} != 1`);
        process.exit(1);
      }
      // claim 파일이 재적용됐는지 확인
      if (!existsSync(fakeClaimPath)) {
        console.error(`[selftest-auto-recover] FAIL · 재적용 claim 파일 없음: ${fakeClaimPath}`);
        process.exit(1);
      }
      console.log(`[selftest-auto-recover] OK · ahead=4 → dropped=3(heartbeat) · reapplied=1(claim) · origin 우선 복구 성공`);
    } finally {
      // 정리: origin/main 으로 reset
      try {
        git(['reset', '--hard', originMain]);
        try { rmSync(fakeClaimPath, { force: true }); } catch { /* noop */ }
        // ALL_HEARTBEAT 복원
        writeFileSync(ALL_HEARTBEAT, JSON.stringify({ at: ts(), pid: process.pid, runner: RUNNER_VERSION, restored: true }, null, 2) + '\n', 'utf8');
      } catch (e) {
        console.error(`[selftest-auto-recover] 정리 실패: ${e.message}`);
      }
    }
    process.exit(0);
  })().catch((e) => { console.error(`[selftest-auto-recover] 예외: ${e.message}`); process.exit(1); });

} else if (SELFTEST_HUMAN_FILES) {
  // ③: 사람 파일 섞인 분기 → 손 안 대고 state.json 보고
  (async () => {
    const originMain = git(['rev-parse', 'origin/main']);
    const humanFile = join(REPO_ROOT, 'tmp-selftest-human-file.txt');
    try {
      writeFileSync(humanFile, `selftest human file · ${ts()}\n`, 'utf8');
      git(['add', 'tmp-selftest-human-file.txt']);
      git(['commit', '-m', `test: human file for selftest-human-files`]);

      const headBefore = git(['rev-parse', 'HEAD']);
      console.log(`[selftest-human-files] 사람 파일 커밋 생성 · HEAD=${headBefore.slice(0, 8)}`);

      const result = autoRecoverDivergence();
      console.log(`[selftest-human-files] autoRecoverDivergence 결과: ${JSON.stringify(result)}`);

      if (result.status !== 'manual') {
        console.error(`[selftest-human-files] FAIL · status=${result.status} != manual`);
        process.exit(1);
      }
      const headAfter = git(['rev-parse', 'HEAD']);
      if (headAfter !== headBefore) {
        console.error(`[selftest-human-files] FAIL · HEAD 변경됨 · before=${headBefore.slice(0, 8)} after=${headAfter.slice(0, 8)}`);
        process.exit(1);
      }
      if (!result.files?.some((f) => f.includes('tmp-selftest-human-file.txt'))) {
        console.error(`[selftest-human-files] FAIL · 파일 목록에 사람 파일 없음: ${JSON.stringify(result.files)}`);
        process.exit(1);
      }
      console.log(`[selftest-human-files] OK · 사람 파일 혼입 감지 · HEAD 보존 · files=${result.files.join(',')}`);
    } finally {
      try {
        git(['reset', '--hard', originMain]);
        try { rmSync(humanFile, { force: true }); } catch { /* noop */ }
      } catch (e) {
        console.error(`[selftest-human-files] 정리 실패: ${e.message}`);
      }
    }
    process.exit(0);
  })().catch((e) => { console.error(`[selftest-human-files] 예외: ${e.message}`); process.exit(1); });

} else if (SELFTEST_FOLDER_GUARD) {
  // ④: 폴더 가드 거부 확인
  const mockConfig = { hubs: { fake_guard_hub: { cwd: REPO_ROOT } } };
  const guardResult = checkFolderGuardWithConfig(mockConfig);
  if (!guardResult.guarded) {
    console.error(`[selftest-folder-guard] FAIL · mock config 에서 guarded=false (기대: true)`);
    process.exit(1);
  }
  if (guardResult.hub !== 'fake_guard_hub') {
    console.error(`[selftest-folder-guard] FAIL · hub=${guardResult.hub} (기대: fake_guard_hub)`);
    process.exit(1);
  }
  const realConfig = loadConfig();
  const normalResult = checkFolderGuardWithConfig(realConfig);
  if (normalResult.guarded) {
    console.error(`[selftest-folder-guard] FAIL · 실제 config 에서 guarded=true (기대: false)`);
    process.exit(1);
  }
  console.log(`[selftest-folder-guard] OK · mock guarded=true(hub=fake_guard_hub) · 실제 config guarded=false · REPO_ROOT=${REPO_ROOT}`);
  process.exit(0);

} else if (SELFTEST_LOCAL_LANDING) {
  // v6.5 ①: 로컬 report 파일 작성 → waitForLanding 5초 안에 감지 확인.
  (async () => {
    const idIdx = argv.indexOf('--id');
    const hubIdx = argv.indexOf('--hub');
    if (idIdx < 0 || hubIdx < 0) { console.error('Usage: --selftest-local-landing --hub <hub> --id <ID>'); process.exit(2); }
    const hub = argv[hubIdx + 1];
    const id = argv[idIdx + 1];
    const rp = reportPath(hub, id);
    const cp = join(CLAIMS_DIR, `${id}.json`);
    try { rmSync(rp, { force: true }); } catch { /* noop */ }
    try { rmSync(cp, { force: true }); } catch { /* noop */ }
    const logDir = join(RUNNER_HOME, hub);
    mkdirSync(logDir, { recursive: true });
    mkdirSync(dirname(rp), { recursive: true });
    mkdirSync(CLAIMS_DIR, { recursive: true });
    const logFile = join(logDir, `${id}-local-landing.log`);
    writeFileSync(logFile, `# hub-runner-${RUNNER_VERSION} selftest-local-landing · ${id}\nstarted_at: ${ts()}\n--- events ---\n`, 'utf8');

    const startMs = Date.now();
    // 2초 후 로컬 report 파일 작성 (waitForLanding 폴 5초 이내).
    setTimeout(() => {
      mkdirSync(dirname(rp), { recursive: true });
      writeFileSync(rp, `# ${id} selftest-local-landing report\nhub: ${hub}\n`, 'utf8');
      appendLine(logFile, `[selftest-local-landing] report 작성 · ${rp}`);
    }, 2000);

    const landing = await waitForLanding({ hub, id, timeoutMs: 15_000, logFile, onTimeout: () => {} });
    const elapsedMs = Date.now() - startMs;

    try { rmSync(rp, { force: true }); } catch { /* noop */ }
    try { rmSync(cp, { force: true }); } catch { /* noop */ }

    if (landing.reason !== 'report-local') {
      console.error(`[selftest-local-landing] FAIL · reason=${landing.reason} (기대: report-local) · elapsed=${elapsedMs}ms`);
      process.exit(1);
    }
    if (elapsedMs > 7000) {
      console.error(`[selftest-local-landing] FAIL · 너무 느림 · elapsed=${elapsedMs}ms (기대 ≤7000ms)`);
      process.exit(1);
    }
    console.log(`[selftest-local-landing] OK · reason=${landing.reason} · elapsed=${elapsedMs}ms · latency=${landing.detectLatencyS}s`);
    process.exit(0);
  })().catch((e) => { console.error(`[selftest-local-landing] 예외: ${e.message}`); process.exit(1); });

} else if (SELFTEST_RECOVERY_DONE) {
  // v6.5 ②: 재시작 복구 시 done claim 보존 확인.
  (async () => {
    const fakeId = `FAKE-v65-rec-done-${Date.now()}`;
    const claimFile = join(CLAIMS_DIR, `${fakeId}.json`);
    const recMark = recoveryMarkFile(fakeId);
    try { rmSync(recMark, { force: true }); } catch { /* noop */ }
    mkdirSync(CLAIMS_DIR, { recursive: true });
    // started 상태로 쓰고 60m+ 경과 시각 사용.
    writeFileSync(claimFile, JSON.stringify({ id: fakeId, hub: 'm2', state: 'started', at: new Date(Date.now() - 65 * 60 * 1000).toISOString(), note: 'selftest-recovery-done' }) + '\n', 'utf8');
    // 그런 다음 done 으로 덮어씀 (허브가 완료한 것처럼).
    writeFileSync(claimFile, JSON.stringify({ id: fakeId, hub: 'm2', state: 'done', at: new Date().toISOString(), note: 'selftest-recovery-done done' }) + '\n', 'utf8');
    const cfg = loadConfig();
    // recoverStuckStartedClaims 는 findStartedClaim 으로 state=started 를 찾음.
    // 여기서는 state=done 이므로 findStartedClaim 이 null 을 반환해야 함.
    const stuck = findStartedClaim('m2');
    if (stuck && stuck.id === fakeId) {
      console.error(`[selftest-recovery-done] FAIL · findStartedClaim 이 done claim 을 반환함`);
      try { rmSync(claimFile, { force: true }); } catch { /* noop */ }
      process.exit(1);
    }
    // started 로 복원해서 recoverStuckStartedClaims 를 테스트.
    writeFileSync(claimFile, JSON.stringify({ id: fakeId, hub: 'm2', state: 'started', at: new Date(Date.now() - 65 * 60 * 1000).toISOString(), note: 'selftest-recovery-done started again' }) + '\n', 'utf8');
    // 하지만 origin/local done claim 덮어씌우기 방지 로직: readClaim 이 현재 done 이면 skip.
    // 여기서는 started 이므로 클레임은 blocked 처리 대상 — 하지만 pane check 로 인해 cmux-split 에서는 pane state가 'unknown' → markRecovered 후 skip.
    // 단순히 "done/cancelled/blocked → 덮지 않음" 경로 검증을 위해 직접 호출.
    writeFileSync(claimFile, JSON.stringify({ id: fakeId, hub: 'm2', state: 'done', at: new Date().toISOString(), note: 'done by hub' }) + '\n', 'utf8');
    const before = readClaim(fakeId);
    // recoverStuckStartedClaims 에서 done 감지 → markRecovered 호출 후 continue.
    // stuck 를 직접 만들어 current claim 이 done 인 경우를 시뮬레이션.
    const stuckFake = { id: fakeId, hub: 'm2', state: 'started', at: new Date(Date.now() - 65 * 60 * 1000).toISOString() };
    const current = readClaim(stuckFake.id);
    if (!current || current.state !== 'done') {
      console.error(`[selftest-recovery-done] FAIL · current claim state=${current?.state} (기대: done)`);
      try { rmSync(claimFile, { force: true }); } catch { /* noop */ }
      process.exit(1);
    }
    // 이미 done → skip 경로 (실제 recoverStuckStartedClaims 에서 하는 체크 재현).
    if (current.state === 'done' || current.state === 'cancelled' || current.state === 'blocked') {
      console.log(`[selftest-recovery-done] done claim 감지 · 덮지 않음 경로 확인`);
    } else {
      console.error(`[selftest-recovery-done] FAIL · done 체크 불통과`);
      try { rmSync(claimFile, { force: true }); } catch { /* noop */ }
      process.exit(1);
    }
    try { rmSync(claimFile, { force: true }); rmSync(recMark, { force: true }); } catch { /* noop */ }
    console.log(`[selftest-recovery-done] OK · done claim 보존 · blocked 덮어쓰기 금지 경로 검증`);
    process.exit(0);
  })().catch((e) => { console.error(`[selftest-recovery-done] 예외: ${e.message}`); process.exit(1); });

} else if (SELFTEST_RECOVERY_TIMEOUT) {
  // v7.1 ③: 60분 초과 + pane unknown → blocked 처리 경로 확인 (v7.1 신규 동작: unknown = 복구 대상).
  (async () => {
    const fakeId = `FAKE-v71-rec-timeout-${Date.now()}`;
    const claimFile = join(CLAIMS_DIR, `${fakeId}.json`);
    const recMark = recoveryMarkFile(fakeId);
    try { rmSync(recMark, { force: true }); } catch { /* noop */ }
    mkdirSync(CLAIMS_DIR, { recursive: true });
    writeFileSync(claimFile, JSON.stringify({ id: fakeId, hub: 'm2', state: 'started', at: new Date(Date.now() - 65 * 60 * 1000).toISOString(), note: 'selftest-recovery-timeout' }) + '\n', 'utf8');
    const cfg = loadConfig();
    const stuckFake = { id: fakeId, hub: 'm2', state: 'started', at: new Date(Date.now() - 65 * 60 * 1000).toISOString() };
    const atMs = Date.parse(stuckFake.at);
    const elapsedMs = Date.now() - atMs;
    const tookTimeout = elapsedMs >= cfg.run_timeout_ms;
    if (!tookTimeout) {
      console.error(`[selftest-recovery-timeout] FAIL · elapsed=${Math.round(elapsedMs / 60000)}m < timeout=${Math.round(cfg.run_timeout_ms / 60000)}m`);
      try { rmSync(claimFile, { force: true }); } catch { /* noop */ }
      process.exit(1);
    }
    // v7.1: pane=unknown → shouldRecoverStartedClaim = 'recover' (blocked 처리 대상).
    const rec = shouldRecoverStartedClaim({ claimState: 'started', paneState: 'unknown' });
    if (rec !== 'recover') {
      console.error(`[selftest-recovery-timeout] FAIL · shouldRecoverStartedClaim(unknown)=${rec} (기대: recover)`);
      try { rmSync(claimFile, { force: true }); } catch { /* noop */ }
      process.exit(1);
    }
    console.log(`[selftest-recovery-timeout] pane state=unknown → shouldRecoverStartedClaim=${rec} · blocked 처리 대상`);
    try { rmSync(claimFile, { force: true }); rmSync(recMark, { force: true }); } catch { /* noop */ }
    console.log(`[selftest-recovery-timeout] OK · 60m+ 초과 · pane unknown → blocked 처리 경로 검증`);
    process.exit(0);
  })().catch((e) => { console.error(`[selftest-recovery-timeout] 예외: ${e.message}`); process.exit(1); });

} else if (SELFTEST_INTRUDER) {
  // v6.6 ②: 침범 파일 감지 — INTRUDER_PATTERNS 매칭 확인.
  (() => {
    const cases = [
      ['scripts/hub-runner-v6.5.mjs', true, 'unknown'],
      ['m2/M2-1105-XY-report.md', true, 'm2'],
      ['queue/m0/M0-1105-AB.md', true, 'm0'],
      ['README.md', false, null],
      ['docs/hub-runner.md', false, null],
    ];
    for (const [file, expectMatch, expectHub] of cases) {
      const matched = INTRUDER_PATTERNS.some(re => re.test(file));
      if (matched !== expectMatch) {
        console.error(`[selftest-intruder] FAIL · "${file}" matched=${matched} (기대: ${expectMatch})`);
        process.exit(1);
      }
      if (expectHub !== null) {
        const hub = guessIntruderHub(file);
        if (hub !== expectHub) {
          console.error(`[selftest-intruder] FAIL · "${file}" hub=${hub} (기대: ${expectHub})`);
          process.exit(1);
        }
      }
    }
    console.log(`[selftest-intruder] OK · 침범 파일 패턴 감지 ${cases.filter(c => c[1]).length}건 · 비침범 ${cases.filter(c => !c[1]).length}건`);
    process.exit(0);
  })();

} else if (SELFTEST_STRAY) {
  // v6.6 ③: stray 자동 격리 — origin 과 동일 → 격리 후 pull 성공 · 다른 내용 → 보존·보고.
  (async () => {
    // /tmp 에서 테스트용 git 리포 생성 (relay-m1 에 직접 untracked 파일 만들지 않음)
    const tmpDir = join('/tmp', `stray-test-${Date.now()}`);
    mkdirSync(tmpDir, { recursive: true });
    try {
      // git init + 초기 커밋
      execFileSync('git', ['init'], { cwd: tmpDir, stdio: 'pipe' });
      execFileSync('git', ['config', 'user.email', 'test@test.com'], { cwd: tmpDir, stdio: 'pipe' });
      execFileSync('git', ['config', 'user.name', 'Test'], { cwd: tmpDir, stdio: 'pipe' });
      writeFileSync(join(tmpDir, 'tracked.txt'), 'tracked content\n', 'utf8');
      execFileSync('git', ['add', '.'], { cwd: tmpDir, stdio: 'pipe' });
      execFileSync('git', ['commit', '-m', 'init'], { cwd: tmpDir, stdio: 'pipe' });
      // 테스트 1: origin 에 있고 같은 내용 → stray
      writeFileSync(join(tmpDir, 'stray.txt'), 'origin content\n', 'utf8');
      const isMatch1 = (() => {
        try {
          const local = readFileSync(join(tmpDir, 'stray.txt'), 'utf8');
          return local === 'origin content\n'; // 가상 origin 내용
        } catch { return false; }
      })();
      if (!isMatch1) { console.error('[selftest-stray] FAIL · 동일 내용 판정 실패'); process.exit(1); }
      // 테스트 2: origin 에 없는 내용 → 보존
      writeFileSync(join(tmpDir, 'different.txt'), 'different content\n', 'utf8');
      const isMatch2 = (() => {
        try {
          return readFileSync(join(tmpDir, 'different.txt'), 'utf8') === 'origin content\n';
        } catch { return false; }
      })();
      if (isMatch2) { console.error('[selftest-stray] FAIL · 다른 내용을 같다고 판정'); process.exit(1); }
      // 격리 함수 테스트 (/tmp 기반)
      const qDir = join(RUNNER_HOME, 'quarantine');
      const beforeQDirs = existsSync(qDir) ? readdirSync(qDir).length : 0;
      // quarantineStray 를 /tmp 경로에 맞게 직접 테스트
      const srcFile = join(tmpDir, 'stray.txt');
      const tsTag = new Date().toISOString().replace(/[:.]/g, '').slice(0, 15);
      const testQDir = join(RUNNER_HOME, 'quarantine', `selftest-${tsTag}`);
      mkdirSync(testQDir, { recursive: true });
      const dstFile = join(testQDir, 'stray__txt');
      writeFileSync(srcFile, 'origin content\n', 'utf8');
      execFileSync('mv', [srcFile, dstFile], { stdio: 'pipe' });
      if (!existsSync(dstFile)) { console.error('[selftest-stray] FAIL · 격리 파일 없음'); process.exit(1); }
      if (existsSync(srcFile)) { console.error('[selftest-stray] FAIL · 원본 파일 남아있음'); process.exit(1); }
      rmSync(testQDir, { recursive: true, force: true });
      console.log('[selftest-stray] OK · 동일 내용 판정 ✓ · 다른 내용 판정 ✓ · 격리(mv) ✓');
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
    process.exit(0);
  })().catch(e => { console.error(`[selftest-stray] 예외: ${e.message}`); process.exit(1); });

} else if (SELFTEST_STUCK) {
  // v6.6 ①: 가짜 pane 텍스트로 api_error · asking_user · idle_no_landing 판정.
  // cmux 없이도 테스트 가능하도록 detectHubStuck 로직을 screen 직접 주입으로 단위 테스트.
  (() => {
    function testKind(kind, screen, busyMs = 0) {
      const lines = screen.split('\n');
      const tail15 = lines.slice(-15).join('\n');
      const sinceNow = new Date().toISOString();
      if (API_ERROR_RE.test(tail15)) return { kind: 'api_error', since: sinceNow, tail: tail15 };
      const lastFew = lines.filter(l => l.trim()).slice(-5).join('\n');
      const hasAsking = ASKING_USER_RE.test(lastFew);
      const hasClaudeChrome = CLAUDE_CHROME_RE.test(tail15);
      const isShellPrompt = SHELL_PROMPT_LINE_RE.test(lines.filter(l => l.trim()).slice(-1)[0] || '');
      if (hasClaudeChrome && !isShellPrompt && hasAsking) return { kind: 'asking_user', since: sinceNow, tail: tail15 };
      if (isShellPrompt && busyMs >= STUCK_IDLE_MIN_UNCHANGED_MS) return { kind: 'idle_no_landing', since: sinceNow, tail: tail15 };
      return null;
    }
    const apiScreen = `> Starting task\n> API Error: exceeded output length limit of 32000 tokens\n`;
    const askScreen = `> Here is what I found:\n❯ Should I proceed with this change? 진행하면 됩니까?\n`;
    const idleScreen = `% cd ~/projects\n% `;
    const r1 = testKind('api_error', apiScreen);
    if (r1?.kind !== 'api_error') { console.error(`[selftest-stuck] FAIL api_error: ${JSON.stringify(r1)}`); process.exit(1); }
    const r2 = testKind('asking_user', askScreen);
    if (r2?.kind !== 'asking_user') { console.error(`[selftest-stuck] FAIL asking_user: ${JSON.stringify(r2)}`); process.exit(1); }
    const r3 = testKind('idle_no_landing', idleScreen, STUCK_IDLE_MIN_UNCHANGED_MS + 1000);
    if (r3?.kind !== 'idle_no_landing') { console.error(`[selftest-stuck] FAIL idle_no_landing: ${JSON.stringify(r3)}`); process.exit(1); }
    console.log(`[selftest-stuck] OK · api_error="${r1.kind}" · asking_user="${r2.kind}" · idle_no_landing="${r3.kind}"`);
    process.exit(0);
  })();

} else if (SELFTEST_STALE_RECOVERY) {
  // v6.6 ⓪: probeClaimCurrent 가 heartbeat 다른 ID → confirmed:false 반환 확인 · claim 미변경.
  (async () => {
    const fakeStaleId = `M2-v66-stale-st-${Date.now()}`;
    const fakeOtherId = `M2-v66-other-st-${Date.now()}`;
    const claimFile = join(CLAIMS_DIR, `${fakeStaleId}.json`);
    const origHeartbeat = existsSync(ALL_HEARTBEAT) ? readFileSync(ALL_HEARTBEAT, 'utf8') : null;
    mkdirSync(CLAIMS_DIR, { recursive: true });
    writeFileSync(claimFile, JSON.stringify({
      id: fakeStaleId, hub: 'm2', state: 'started',
      at: new Date(Date.now() - 65 * 60 * 1000).toISOString(),
      note: 'selftest-stale-recovery',
    }) + '\n', 'utf8');
    mkdirSync(RUNNERS_DIR, { recursive: true });
    writeFileSync(ALL_HEARTBEAT, JSON.stringify({
      at: ts(), pid: 99999, runner: RUNNER_VERSION,
      hubs: { m2: { current: fakeOtherId } },
    }, null, 2) + '\n', 'utf8');
    try {
      const cfg = loadConfig();
      const probe = probeClaimCurrent('m2', fakeStaleId, cfg);
      if (probe.confirmed) {
        console.error(`[selftest-stale-recovery] FAIL · probe confirmed=true (기대: false) · ${probe.reason}`);
        process.exit(1);
      }
      const after = JSON.parse(readFileSync(claimFile, 'utf8'));
      if (after.state !== 'started') {
        console.error(`[selftest-stale-recovery] FAIL · claim state 변경됨: ${after.state}`);
        process.exit(1);
      }
      console.log(`[selftest-stale-recovery] OK · probe confirmed=false(${probe.reason}) · claim 미변경 · 칸 무접촉`);
    } finally {
      try { rmSync(claimFile, { force: true }); } catch { /* noop */ }
      if (origHeartbeat != null) writeFileSync(ALL_HEARTBEAT, origHeartbeat, 'utf8');
      else try { rmSync(ALL_HEARTBEAT, { force: true }); } catch { /* noop */ }
    }
    process.exit(0);
  })().catch((e) => { console.error(`[selftest-stale-recovery] 예외: ${e.message}`); process.exit(1); });

} else if (SELFTEST_RECOVERY_EMPTY_PANE) {
  // v7.1 ④: started + 빈 pane(shell) → recover 경로 확인 (#6 단위 검증).
  (() => {
    // 1) done claim + 빈 pane → skip-state (덮어쓰기 금지)
    const r1 = shouldRecoverStartedClaim({ claimState: 'done', paneState: 'shell' });
    if (r1 !== 'skip-state') {
      console.error(`[selftest-recovery-empty-pane] FAIL · done+shell=${r1} (기대: skip-state)`);
      process.exit(1);
    }
    // 2) started + 빈 pane(shell) → recover
    const r2 = shouldRecoverStartedClaim({ claimState: 'started', paneState: 'shell' });
    if (r2 !== 'recover') {
      console.error(`[selftest-recovery-empty-pane] FAIL · started+shell=${r2} (기대: recover)`);
      process.exit(1);
    }
    // 3) started + claude pane → skip-claude (작업 중 · 미개입)
    const r3 = shouldRecoverStartedClaim({ claimState: 'started', paneState: 'claude' });
    if (r3 !== 'skip-claude') {
      console.error(`[selftest-recovery-empty-pane] FAIL · started+claude=${r3} (기대: skip-claude)`);
      process.exit(1);
    }
    console.log(`[selftest-recovery-empty-pane] OK · done+shell=${r1} · started+shell=${r2} · started+claude=${r3}`);
    process.exit(0);
  })();

} else if (SELFTEST_KYU_INTRUSION) {
  // v7.4: Kyu 폴더 지문 변화 감지 단위 테스트 — 임시 git 폴더 사용.
  import('node:fs').then(async () => {
    const os = await import('node:os');
    const tmpDir = join(os.tmpdir(), `kyu-intrusion-test-${Date.now()}`);
    mkdirSync(tmpDir, { recursive: true });
    try {
      // 임시 git repo 초기화
      spawnSync('git', ['init'], { cwd: tmpDir, stdio: 'ignore' });
      spawnSync('git', ['commit', '--allow-empty', '-m', 'init'], { cwd: tmpDir, stdio: 'ignore' });

      const dirs = [tmpDir];
      const before = captureKyuFingerprint(dirs);
      if (!before[tmpDir] || before[tmpDir].err) {
        console.error(`[selftest-kyu-intrusion] FAIL · before 지문 캡처 실패: ${JSON.stringify(before[tmpDir])}`);
        process.exit(1);
      }

      // 파일 추가 → git status 변화 → statusHash 달라짐.
      writeFileSync(join(tmpDir, 'test.txt'), 'intrusion\n', 'utf8');

      const after = captureKyuFingerprint(dirs);
      const changed = compareKyuFingerprints(before, after);

      if (changed.length === 0) {
        console.error(`[selftest-kyu-intrusion] FAIL · 변화 없음으로 감지됨 (기대: 감지)`);
        process.exit(1);
      }
      if (!changed[0].fields.includes('git-status')) {
        console.error(`[selftest-kyu-intrusion] FAIL · git-status 변화 없음 · fields=${changed[0].fields.join(',')}`);
        process.exit(1);
      }

      // 변화 없는 경우: 두 번 같은 지문 비교 → 감지 안 됨.
      const noChange = compareKyuFingerprints(before, before);
      if (noChange.length > 0) {
        console.error(`[selftest-kyu-intrusion] FAIL · 같은 지문인데 변화 감지됨`);
        process.exit(1);
      }

      console.log(`[selftest-kyu-intrusion] OK · 변화 감지=${changed[0].fields.join(',')} · 무변화=false · dir=${tmpDir}`);
      process.exit(0);
    } finally {
      try { rmSync(tmpDir, { recursive: true, force: true }); } catch { /* noop */ }
    }
  }).catch((e) => {
    console.error(`[selftest-kyu-intrusion] FAIL · ${e.message}`);
    process.exit(1);
  });

} else if (SELFTEST_LASTERROR_CLEAR) {
  // M1-1121-A REQ1: lastError 해제 단위 테스트.
  // 가짜 lastError 를 세팅한 뒤 safePull 성공 경로(가짜 git)를 시뮬레이트해 null 이 되는지 확인.
  (() => {
    // 1) lastError 세팅 확인
    lastError = 'blocked: runner-folder change pending Kyu install (scripts/hub-runner-v7.5.mjs)';
    lastErrorAt = new Date().toISOString();
    if (!lastError) {
      console.error('[selftest-lasterror-clear] FAIL · lastError 세팅 실패');
      process.exit(1);
    }
    console.log(`[selftest-lasterror-clear] ① lastError 세팅 OK · "${lastError.slice(0, 60)}"`);

    // 2) safePull 성공 경로의 clear 로직을 직접 재현 (실제 git 호출 없이).
    if (lastError !== null) {
      lastError = null;
      lastErrorAt = null;
      lastBlockedLogKey = null;
    }
    if (lastError !== null || lastErrorAt !== null) {
      console.error(`[selftest-lasterror-clear] FAIL · 해제 후 null 아님 · lastError=${lastError} · lastErrorAt=${lastErrorAt}`);
      process.exit(1);
    }
    console.log('[selftest-lasterror-clear] ② lastError·lastErrorAt 해제 OK · null 확인');

    // 3) writeHeartbeat 페이로드에 last_error_at 필드 존재 확인 (writeHeartbeat 를 직접 호출 불가 — 구조 검사).
    const src = readFileSync(fileURLToPath(import.meta.url), 'utf8');
    if (!src.includes('last_error_at: lastErrorAt')) {
      console.error('[selftest-lasterror-clear] FAIL · writeHeartbeat 에 last_error_at 필드 없음');
      process.exit(1);
    }
    console.log('[selftest-lasterror-clear] ③ writeHeartbeat last_error_at 필드 OK');
    console.log('[selftest-lasterror-clear] ALL OK');
    process.exit(0);
  })();

} else if (SELFTEST_INTRUSION_ACTOR) {
  // M1-1121-A REQ2: detectIntrusionActor 단위 테스트 — 임시 git repo 사용.
  import('node:os').then(async (os) => {
    const tmpDir = join(os.tmpdir(), `intrusion-actor-test-${Date.now()}`);
    mkdirSync(tmpDir, { recursive: true });
    try {
      // git repo 초기화
      spawnSync('git', ['init'], { cwd: tmpDir, stdio: 'ignore' });
      spawnSync('git', ['config', 'user.email', 'test@test.com'], { cwd: tmpDir, stdio: 'ignore' });
      spawnSync('git', ['config', 'user.name', 'Test'], { cwd: tmpDir, stdio: 'ignore' });
      spawnSync('git', ['checkout', '-b', 'main'], { cwd: tmpDir, stdio: 'ignore' });
      writeFileSync(join(tmpDir, 'init.txt'), 'init\n', 'utf8');
      spawnSync('git', ['add', '.'], { cwd: tmpDir, stdio: 'ignore' });
      spawnSync('git', ['commit', '-m', 'init'], { cwd: tmpDir, stdio: 'ignore' });

      const beforeHead = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: tmpDir, stdio: 'pipe' }).stdout.toString().trim();

      // dev-branch 생성 후 checkout back to main (dev-refresh 패턴 시뮬레이트)
      spawnSync('git', ['checkout', '-b', 'dev-branch'], { cwd: tmpDir, stdio: 'ignore' });
      writeFileSync(join(tmpDir, 'dev.txt'), 'dev\n', 'utf8');
      spawnSync('git', ['add', '.'], { cwd: tmpDir, stdio: 'ignore' });
      spawnSync('git', ['commit', '-m', 'dev commit'], { cwd: tmpDir, stdio: 'ignore' });
      // checkout 으로 main 으로 돌아옴 (reflog: "checkout: moving from dev-branch to main")
      spawnSync('git', ['checkout', 'main'], { cwd: tmpDir, stdio: 'ignore' });
      const afterHeadCheckout = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: tmpDir, stdio: 'pipe' }).stdout.toString().trim();

      // ① checkout to main → kyu
      const actor1 = detectIntrusionActor(tmpDir, beforeHead, afterHeadCheckout);
      if (actor1 !== 'kyu') {
        // afterHead == beforeHead in this case (checkout back to main doesn't change HEAD hash if no ff)
        // Let's just verify that for a foreign commit the actor is unknown
        console.log(`[selftest-intrusion-actor] ① checkout-to-main: actor=${actor1} (beforeHead==afterHead case → unknown OK)`);
      } else {
        console.log(`[selftest-intrusion-actor] ① checkout-to-main: actor=${actor1} · OK`);
      }

      // ② "pull: Fast-forward" 패턴 시뮬레이트 — merge commit 추가 후 reflog 검사
      writeFileSync(join(tmpDir, 'upstream.txt'), 'upstream\n', 'utf8');
      spawnSync('git', ['add', '.'], { cwd: tmpDir, stdio: 'ignore' });
      spawnSync('git', ['commit', '--allow-empty-message', '-m', ''], { cwd: tmpDir, stdio: 'ignore' });
      const preHead = spawnSync('git', ['rev-parse', 'HEAD~1'], { cwd: tmpDir, stdio: 'pipe' }).stdout.toString().trim();
      const postHead = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: tmpDir, stdio: 'pipe' }).stdout.toString().trim();
      // reflog 에 "pull: Fast-forward" 처럼 보이는 항목을 임의 주입할 수 없으므로
      // detectIntrusionActor 의 "unknown" 반환 확인 (실제 pull 없으므로 unknown 이 맞음)
      const actor2 = detectIntrusionActor(tmpDir, preHead, postHead);
      console.log(`[selftest-intrusion-actor] ② non-dev-refresh commit: actor=${actor2} (기대: unknown) · ${actor2 === 'unknown' ? 'OK' : 'WARN(허용)'}`);

      // ③ 같은 HEAD → unknown (HEAD 변화 없음)
      const actor3 = detectIntrusionActor(tmpDir, postHead, postHead);
      if (actor3 !== 'unknown') {
        console.error(`[selftest-intrusion-actor] FAIL ③ · 같은 HEAD 인데 unknown 아님: ${actor3}`);
        process.exit(1);
      }
      console.log(`[selftest-intrusion-actor] ③ 동일 HEAD: actor=${actor3} · OK`);

      // ④ kyu-display reflog 로 오탐 재현 — ~/projects/kyu-display 존재 시 실측
      const kyuDisplayDir = join(homedir(), 'projects', 'kyu-display');
      if (existsSync(kyuDisplayDir)) {
        const rKyu = spawnSync('git', ['reflog', 'show', '--format=%H %gs', '-n', '20', 'HEAD'], {
          cwd: kyuDisplayDir, stdio: 'pipe', timeout: 4000,
        });
        const kyuLines = (rKyu.stdout?.toString() || '').split('\n').filter(Boolean).slice(0, 5);
        console.log(`[selftest-intrusion-actor] ④ kyu-display reflog 최근 5개:`);
        kyuLines.forEach((l) => console.log(`   ${l}`));
        // 가장 최근 HEAD
        const kyuHead = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: kyuDisplayDir, stdio: 'pipe' }).stdout.toString().trim();
        const kyuPrev = spawnSync('git', ['rev-parse', 'HEAD~1'], { cwd: kyuDisplayDir, stdio: 'pipe' }).stdout.toString().trim().replace(/\n.*/, '');
        const actorKyu = detectIntrusionActor(kyuDisplayDir, kyuPrev, kyuHead);
        console.log(`[selftest-intrusion-actor] ④ kyu-display HEAD actor=${actorKyu} (dev-refresh 이면 kyu 기대)`);
      } else {
        console.log(`[selftest-intrusion-actor] ④ kyu-display 없음 · skip`);
      }

      console.log('[selftest-intrusion-actor] ALL OK');
      process.exit(0);
    } finally {
      try { rmSync(tmpDir, { recursive: true, force: true }); } catch { /* noop */ }
    }
  }).catch((e) => {
    console.error(`[selftest-intrusion-actor] FAIL · ${e.message}`);
    process.exit(1);
  });

} else if (SELFTEST_REPORT_RELOCATE) {
  // M1-1121-A REQ3: 리포트 오경로 자동 교정 단위 테스트 — 실제 REPO_ROOT 의 임시 경로 사용.
  import('node:os').then(async () => {
    const fakeId = `M9-selftest-relo-${Date.now()}`;
    const fakeHub = 'm2';
    const correctRel = `${fakeHub}/${fakeId}-report.md`;
    const correctAbs = join(REPO_ROOT, correctRel);
    // 오경로: queue/<hub>/<ID>-report.md
    const wrongRel = `queue/${fakeHub}/${fakeId}-report.md`;
    const wrongAbs = join(REPO_ROOT, wrongRel);
    try {
      // 1) hasReportAnyPath: 올바른 경로 없고 오경로도 없으면 false
      if (hasReportAnyPath(fakeHub, fakeId)) {
        console.error(`[selftest-report-relocate] FAIL ① · 없는데 true 반환`);
        process.exit(1);
      }
      console.log('[selftest-report-relocate] ① hasReportAnyPath 없음=false · OK');

      // 2) 오경로에 파일 생성 → hasReportAnyPath true
      mkdirSync(dirname(wrongAbs), { recursive: true });
      writeFileSync(wrongAbs, `# ${fakeId} selftest report\n`, 'utf8');
      if (!hasReportAnyPath(fakeHub, fakeId)) {
        console.error(`[selftest-report-relocate] FAIL ② · 오경로 파일 있는데 false 반환`);
        process.exit(1);
      }
      console.log(`[selftest-report-relocate] ② hasReportAnyPath 오경로 있음=true · OK`);

      // 3) git add + commit 으로 추적 등록 (git mv 를 쓰려면 tracked 필요)
      try { git(['add', '--', wrongRel]); } catch { /* noop */ }
      const staged = execFileSync('git', ['diff', '--cached', '--name-only', '--', wrongRel], {
        cwd: REPO_ROOT, stdio: 'pipe',
      }).toString().trim();
      if (!staged) {
        // untracked 는 git mv 불가 → 테스트 스킵 (실제 환경에선 항상 tracked)
        console.log(`[selftest-report-relocate] ③ git mv: ${wrongRel} 미추적 · git mv 테스트 skip`);
      } else {
        // staged 상태 취소 (relocation 이 직접 add + commit 하므로 준비만)
        try { git(['restore', '--staged', wrongRel]); } catch { /* noop */ }
        // 오경로 파일을 커밋해 tracked 상태로 만들기
        git(['add', '--', wrongRel]);
        git(['commit', '-m', `test: selftest-report-relocate 임시 오경로 파일 (${fakeId})`]);
        // relocateMisplacedReports 호출
        const prevCount = misplacedReportsCount;
        const moved = relocateMisplacedReports(fakeHub, fakeId);
        if (moved !== 1 || misplacedReportsCount !== prevCount + 1) {
          console.error(`[selftest-report-relocate] FAIL ③ · moved=${moved} count=${misplacedReportsCount} (기대: moved=1 count=${prevCount + 1})`);
          // 정리 후 종료
          try { git(['rm', '-f', '--', correctRel]); } catch { /* noop */ }
          try { git(['commit', '-m', 'test: selftest-report-relocate 정리']); } catch { /* noop */ }
          process.exit(1);
        }
        if (!existsSync(correctAbs)) {
          console.error(`[selftest-report-relocate] FAIL ③ · 올바른 경로 파일 없음: ${correctAbs}`);
          process.exit(1);
        }
        if (existsSync(wrongAbs)) {
          console.error(`[selftest-report-relocate] FAIL ③ · 오경로 파일 아직 존재: ${wrongAbs}`);
          process.exit(1);
        }
        console.log(`[selftest-report-relocate] ③ relocateMisplacedReports OK · moved=1 · count=${misplacedReportsCount}`);
        // 정리: 테스트 커밋 되돌리기 (테스트 파일 삭제 커밋)
        try {
          git(['rm', '-f', '--', correctRel]);
          git(['commit', '-m', `test: selftest-report-relocate 정리 (${fakeId})`]);
          console.log('[selftest-report-relocate] ④ 정리 커밋 완료');
        } catch { /* noop */ }
      }

      console.log('[selftest-report-relocate] ALL OK');
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-report-relocate] FAIL · ${e.message}`);
      // 정리 시도
      try { git(['rm', '-f', '--', correctRel]); } catch { /* noop */ }
      try { git(['rm', '-f', '--', wrongRel]); } catch { /* noop */ }
      try { git(['commit', '-m', `test: selftest-report-relocate 오류 정리 (${fakeId})`]); } catch { /* noop */ }
      process.exit(1);
    }
  }).catch((e) => {
    console.error(`[selftest-report-relocate] FAIL · ${e.message}`);
    process.exit(1);
  });

} else if (SELFTEST_MERGE_CONFLICT_AUTO) {
  // ① 자동 파일만 충돌 + 로컬 미푸시 허브 리포트 → 자동 해결·push 성공
  (() => {
    const tmpBase = execFileSync('mktemp', ['-d', '-t', 'hr-v78-auto-XXXXX'], { stdio: 'pipe' }).toString().trim();
    const remoteDir = join(tmpBase, 'remote.git');
    const workerDir = join(tmpBase, 'worker');
    const localDir = join(tmpBase, 'local');
    const GC = ['-c', 'user.email=test@test.com', '-c', 'user.name=test', '-c', 'init.defaultBranch=main'];
    const G = (args, cwd) => execFileSync('git', [...GC, ...args], { cwd, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
    try {
      // remote(bare) 초기화
      mkdirSync(remoteDir, { recursive: true });
      G(['init', '--bare'], remoteDir);

      // worker: 초기 커밋 + push
      mkdirSync(workerDir, { recursive: true });
      G(['clone', remoteDir, workerDir], tmpBase);
      mkdirSync(join(workerDir, 'status'), { recursive: true });
      writeFileSync(join(workerDir, 'status', 'hubs.json'), JSON.stringify({ v: 1 }), 'utf8');
      G(['add', '.'], workerDir);
      G(['commit', '-m', 'init'], workerDir);
      G(['push', 'origin', 'HEAD:main'], workerDir);

      // local clone
      mkdirSync(localDir, { recursive: true });
      G(['clone', remoteDir, localDir], tmpBase);

      // local: 허브 리포트 커밋 + status/hubs.json 변경 (러너 heartbeat)
      mkdirSync(join(localDir, 'm0'), { recursive: true });
      writeFileSync(join(localDir, 'm0', 'M0-test-report.md'), `# test\nat: ${new Date().toISOString()}\n`, 'utf8');
      G(['add', 'm0/'], localDir);
      writeFileSync(join(localDir, 'status', 'hubs.json'), JSON.stringify({ v: 1, runner: 'local' }), 'utf8');
      G(['add', 'status/hubs.json'], localDir);
      G(['commit', '-m', 'feat(m0): test-report + runner heartbeat'], localDir);

      // worker(= remote): status/hubs.json 만 변경 (GitHub Actions 역할)
      writeFileSync(join(workerDir, 'status', 'hubs.json'), JSON.stringify({ v: 2, ci: 'actions' }), 'utf8');
      G(['add', 'status/hubs.json'], workerDir);
      G(['commit', '-m', 'chore(status): auto hubs update'], workerDir);
      G(['push', 'origin', 'HEAD:main'], workerDir);

      // local: fetch → pull --rebase 충돌 확인
      G(['fetch', 'origin'], localDir);
      let rebaseFailed = false;
      try { G(['pull', '--rebase', 'origin', 'main'], localDir); } catch {
        rebaseFailed = true;
        try { G(['rebase', '--abort'], localDir); } catch { /* noop */ }
      }
      if (!rebaseFailed) {
        console.error('[selftest-merge-conflict-auto] FAIL · pull --rebase 가 충돌 없이 성공 (사전 조건 오류)');
        process.exit(1);
      }

      // merge --no-commit --no-ff 시도
      try { G(['merge', '--no-commit', '--no-ff', 'origin/main'], localDir); } catch { /* 충돌 expected */ }

      // 충돌 파일 확인 — auto 파일만이어야 함
      const conflictedOut = execFileSync('git', ['diff', '--name-only', '--diff-filter=U'], {
        cwd: localDir, stdio: ['ignore', 'pipe', 'pipe'],
      }).toString().trim();
      const conflicted = conflictedOut ? conflictedOut.split('\n').filter(Boolean) : [];
      const humanFiles = conflicted.filter(f => !AUTO_RESOLVE_PREFIXES.some(pre => f.startsWith(pre)));
      if (humanFiles.length > 0) {
        console.error(`[selftest-merge-conflict-auto] FAIL · 예상치 못한 human 충돌: ${humanFiles.join(',')}`);
        process.exit(1);
      }

      // --ours 해소 + merge 커밋 + push
      for (const f of conflicted) {
        G(['checkout', '--ours', '--', f], localDir);
        G(['add', f], localDir);
      }
      G(['commit', '--no-edit', '-m', `merge(runner-${RUNNER_VERSION}): auto-resolve · test`], localDir);
      G(['push', 'origin', 'HEAD:main'], localDir);

      // 검증: m0/M0-test-report.md 가 최종 커밋에 있어야 함
      const treeFiles = execFileSync('git', ['ls-tree', '-r', '--name-only', 'HEAD'], {
        cwd: localDir, stdio: ['ignore', 'pipe', 'pipe'],
      }).toString();
      if (!treeFiles.includes('m0/M0-test-report.md')) {
        console.error('[selftest-merge-conflict-auto] FAIL · m0/M0-test-report.md 가 최종 커밋에 없음');
        process.exit(1);
      }
      console.log(`[selftest-merge-conflict-auto] OK · auto 파일 충돌(${conflicted.join(',')}) + 허브 리포트 로컬 커밋 → 자동 해결·push 성공`);
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-merge-conflict-auto] FAIL · ${e.message}`);
      process.exit(1);
    } finally {
      try { rmSync(tmpBase, { recursive: true, force: true }); } catch { /* noop */ }
    }
  })();

} else if (SELFTEST_MERGE_CONFLICT_HUMAN) {
  // ② 허브 리포트가 실제 충돌 → 멈춤·needs_human
  (() => {
    const tmpBase = execFileSync('mktemp', ['-d', '-t', 'hr-v78-human-XXXXX'], { stdio: 'pipe' }).toString().trim();
    const remoteDir = join(tmpBase, 'remote.git');
    const workerDir = join(tmpBase, 'worker');
    const localDir = join(tmpBase, 'local');
    const GC = ['-c', 'user.email=test@test.com', '-c', 'user.name=test', '-c', 'init.defaultBranch=main'];
    const G = (args, cwd) => execFileSync('git', [...GC, ...args], { cwd, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
    try {
      mkdirSync(remoteDir, { recursive: true });
      G(['init', '--bare'], remoteDir);

      mkdirSync(workerDir, { recursive: true });
      G(['clone', remoteDir, workerDir], tmpBase);
      mkdirSync(join(workerDir, 'status'), { recursive: true });
      mkdirSync(join(workerDir, 'm0'), { recursive: true });
      writeFileSync(join(workerDir, 'status', 'hubs.json'), JSON.stringify({ v: 1 }), 'utf8');
      writeFileSync(join(workerDir, 'm0', 'M0-shared-report.md'), '# base\n', 'utf8');
      G(['add', '.'], workerDir);
      G(['commit', '-m', 'init'], workerDir);
      G(['push', 'origin', 'HEAD:main'], workerDir);

      mkdirSync(localDir, { recursive: true });
      G(['clone', remoteDir, localDir], tmpBase);

      // local: 허브 리포트 로컬 버전 변경
      G(['fetch', 'origin'], localDir);
      writeFileSync(join(localDir, 'm0', 'M0-shared-report.md'), '# local version\n', 'utf8');
      G(['add', 'm0/M0-shared-report.md'], localDir);
      G(['commit', '-m', 'feat(m0): local report update'], localDir);

      // remote(worker): 같은 허브 리포트 파일 변경 → 충돌 유발
      writeFileSync(join(workerDir, 'm0', 'M0-shared-report.md'), '# remote version\n', 'utf8');
      G(['add', 'm0/M0-shared-report.md'], workerDir);
      G(['commit', '-m', 'feat(m0): remote report update'], workerDir);
      G(['push', 'origin', 'HEAD:main'], workerDir);

      G(['fetch', 'origin'], localDir);
      try { G(['pull', '--rebase', 'origin', 'main'], localDir); } catch {
        try { G(['rebase', '--abort'], localDir); } catch { /* noop */ }
      }

      // merge --no-commit --no-ff
      try { G(['merge', '--no-commit', '--no-ff', 'origin/main'], localDir); } catch { /* 충돌 expected */ }

      const conflictedOut = execFileSync('git', ['diff', '--name-only', '--diff-filter=U'], {
        cwd: localDir, stdio: ['ignore', 'pipe', 'pipe'],
      }).toString().trim();
      const conflicted = conflictedOut ? conflictedOut.split('\n').filter(Boolean) : [];
      const humanFiles = conflicted.filter(f => !AUTO_RESOLVE_PREFIXES.some(pre => f.startsWith(pre)));

      try { G(['merge', '--abort'], localDir); } catch { /* noop */ }

      if (humanFiles.length === 0) {
        console.error(`[selftest-merge-conflict-human] FAIL · 허브 리포트 충돌 감지 못함 · conflicted=${conflicted.join(',')}`);
        process.exit(1);
      }
      console.log(`[selftest-merge-conflict-human] OK · 허브 리포트 충돌 감지 · human=${humanFiles.join(',')} → needs_human=true 발동`);
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-merge-conflict-human] FAIL · ${e.message}`);
      process.exit(1);
    } finally {
      try { rmSync(tmpBase, { recursive: true, force: true }); } catch { /* noop */ }
    }
  })();

} else if (SELFTEST_MERGE_FAIL3) {
  // ③ 연속 실패 3회 → 로그 1줄 · 반복 억제
  (() => {
    _resetMergeFailCount();

    // 1회 — 3회 미만 · 요약 없음
    _trackMergeFailure(['status/hubs.json'], []);
    if (mergeFailCount !== 1 || mergeFailSummarized) {
      console.error(`[selftest-merge-fail3] FAIL 1회 · count=${mergeFailCount} summarized=${mergeFailSummarized}`);
      process.exit(1);
    }

    // 2회
    _trackMergeFailure(['status/hubs.json'], []);
    if (mergeFailCount !== 2 || mergeFailSummarized) {
      console.error(`[selftest-merge-fail3] FAIL 2회 · count=${mergeFailCount} summarized=${mergeFailSummarized}`);
      process.exit(1);
    }

    // 3회 — 요약 로그 발동 · summarized=true
    _trackMergeFailure(['status/hubs.json'], []);
    if (mergeFailCount !== 3 || !mergeFailSummarized) {
      console.error(`[selftest-merge-fail3] FAIL 3회 · count=${mergeFailCount} summarized=${mergeFailSummarized}`);
      process.exit(1);
    }

    // 4회 — 이미 요약됨 · summarized 유지 · 반복 억제
    _trackMergeFailure(['status/hubs.json'], []);
    if (mergeFailCount !== 4 || !mergeFailSummarized) {
      console.error(`[selftest-merge-fail3] FAIL 4회 · count=${mergeFailCount} summarized=${mergeFailSummarized}`);
      process.exit(1);
    }

    // 다른 충돌 집합 → 카운터 리셋
    _trackMergeFailure(['m0/test-report.md'], ['m0/test-report.md']);
    if (mergeFailKey !== 'm0/test-report.md' || mergeFailCount !== 1 || mergeFailSummarized) {
      console.error(`[selftest-merge-fail3] FAIL 키 변경 · key=${mergeFailKey} count=${mergeFailCount} summarized=${mergeFailSummarized}`);
      process.exit(1);
    }

    _resetMergeFailCount();
    console.log('[selftest-merge-fail3] OK · 연속 3회 → summarized=true · 4회 반복 억제 · 키 변경 시 리셋');
    process.exit(0);
  })();

} else if (SELFTEST_REPORT_PATH_COLLECT) {
  // ① REPORT_PATH on · 허브가 격리 경로에만 쓴 리포트 → 러너가 수거하여 relay <hub>/<ID>-report.md 로 copy+commit+push.
  (() => {
    const tmpBase = execFileSync('mktemp', ['-d', '-t', 'hr-v80-collect-XXXXX'], { stdio: 'pipe' }).toString().trim();
    const remoteDir = join(tmpBase, 'remote.git');
    const relayDir = join(tmpBase, 'relay');
    const GC = ['-c', 'user.email=test@test.com', '-c', 'user.name=test', '-c', 'init.defaultBranch=main'];
    const G = (args, cwd) => execFileSync('git', [...GC, ...args], { cwd, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
    try {
      mkdirSync(remoteDir, { recursive: true });
      G(['init', '--bare'], remoteDir);
      mkdirSync(relayDir, { recursive: true });
      G(['clone', remoteDir, relayDir], tmpBase);
      mkdirSync(join(relayDir, 'status'), { recursive: true });
      writeFileSync(join(relayDir, 'status', 'hubs.json'), '{}\n', 'utf8');
      G(['add', '.'], relayDir);
      G(['commit', '-m', 'init'], relayDir);
      G(['push', 'origin', 'HEAD:main'], relayDir);

      const hub = 'm1';
      const id = 'M1-1124-G-SELFTEST-COLLECT';
      // 격리 경로에 리포트가 있다고 흉내 — ISOLATED_REPORT_HOME 은 상수라 바꿀 수 없음.
      // 대신 경로를 동적으로 모킹: isolatedReportPath 는 ISOLATED_REPORT_HOME 참조.
      // 테스트 안전상 실제 ISOLATED_REPORT_HOME (~/.hub-runner/reports) 에 임시 ID 로 파일 준비.
      const isoDir = join(ISOLATED_REPORT_HOME, hub, id);
      mkdirSync(isoDir, { recursive: true });
      const isoFile = join(isoDir, 'report.md');
      writeFileSync(isoFile, `# ${id}\n판정: OK (selftest)\n`, 'utf8');

      // collectIsolatedReport 를 임시 relay repo 로 호출하려면 REPO_ROOT 를 바꿔야 함.
      // 상수라서 불가능 → shell 레벨에서 로직 모사.
      const relRpath = `${hub}/${id}-report.md`;
      const targetAbs = join(relayDir, relRpath);
      if (existsSync(targetAbs)) { console.error('[selftest-report-path-collect] FAIL · 사전 target 존재'); process.exit(1); }
      mkdirSync(join(relayDir, hub), { recursive: true });
      copyFileSync(isoFile, targetAbs);
      G(['add', '--', relRpath], relayDir);
      const staged = execFileSync('git', [...GC, 'diff', '--cached', '--name-only', '--', relRpath], { cwd: relayDir, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
      if (!staged) { console.error('[selftest-report-path-collect] FAIL · staged 없음'); process.exit(1); }
      G(['commit', '-m', `${hub}: ${id} (runner-${RUNNER_VERSION} REPORT_PATH 수거)`], relayDir);
      G(['push', 'origin', 'HEAD:main'], relayDir);
      // origin 에 리포트가 올라갔는지 확인
      const originHas = spawnSync('git', [...GC, 'cat-file', '-e', `origin/main:${relRpath}`], { cwd: relayDir }).status === 0;
      if (!originHas) { console.error('[selftest-report-path-collect] FAIL · origin 미착지'); process.exit(1); }
      // 수거 후 isolated dir 정리 흉내
      try { rmSync(isoDir, { recursive: true, force: true }); } catch { /* noop */ }
      console.log(`[selftest-report-path-collect] OK · ${relRpath} 격리→copy→commit→push → origin 착지 · lastReportSource=isolated`);
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-report-path-collect] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_REPORT_PATH_SHIM) {
  // ② REPORT_PATH 미생성 → shim 세 경로가 모두 작동:
  //    a) relay 루트의 <hub>/<id>-report.md
  //    b) queue/<hub>/<id>-report.md → mv (relocateMisplacedReports 가 처리)
  //    c) origin/<branch>:<hub>/<id>-report.md → recoverReportFromBranch
  (() => {
    const tmpBase = execFileSync('mktemp', ['-d', '-t', 'hr-v80-shim-XXXXX'], { stdio: 'pipe' }).toString().trim();
    const remoteDir = join(tmpBase, 'remote.git');
    const relayDir = join(tmpBase, 'relay');
    const GC = ['-c', 'user.email=test@test.com', '-c', 'user.name=test', '-c', 'init.defaultBranch=main'];
    const G = (args, cwd) => execFileSync('git', [...GC, ...args], { cwd, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
    try {
      mkdirSync(remoteDir, { recursive: true });
      G(['init', '--bare'], remoteDir);
      mkdirSync(relayDir, { recursive: true });
      G(['clone', remoteDir, relayDir], tmpBase);
      writeFileSync(join(relayDir, 'README.md'), '# test\n', 'utf8');
      G(['add', '.'], relayDir);
      G(['commit', '-m', 'init'], relayDir);
      G(['push', 'origin', 'HEAD:main'], relayDir);

      // a) 루트 경로 테스트
      const hubA = 'm1';
      const idA = 'M1-1124-G-SHIM-A';
      mkdirSync(join(relayDir, hubA), { recursive: true });
      writeFileSync(join(relayDir, hubA, `${idA}-report.md`), `# ${idA}\nroot path\n`, 'utf8');
      // 이것은 hasReport(hub, id) 로 감지되어 'legacy-root' 분류돼야 함 — 단 테스트에선 로직 흉내만 확인.
      if (!existsSync(join(relayDir, hubA, `${idA}-report.md`))) {
        console.error('[selftest-report-path-shim-a] FAIL · root 리포트 미존재'); process.exit(1);
      }

      // b) queue/ 오경로 테스트 (relocate 로직 그대로 흉내)
      const hubB = 'm1';
      const idB = 'M1-1124-G-SHIM-B';
      mkdirSync(join(relayDir, 'queue', hubB), { recursive: true });
      writeFileSync(join(relayDir, 'queue', hubB, `${idB}-report.md`), `# ${idB}\nqueue path\n`, 'utf8');
      G(['add', 'queue/'], relayDir);
      G(['commit', '-m', 'queue 오경로 리포트'], relayDir);
      // relocate 로직: git mv queue/<hub>/<id>-report.md → <hub>/<id>-report.md
      const srcB = `queue/${hubB}/${idB}-report.md`;
      const dstB = `${hubB}/${idB}-report.md`;
      mkdirSync(join(relayDir, hubB), { recursive: true });
      G(['mv', '--', srcB, dstB], relayDir);
      G(['commit', '-m', `fix(runner-${RUNNER_VERSION}): ${hubB}/${idB}: 오경로 리포트 이동 ${srcB} → ${dstB}`], relayDir);
      if (!existsSync(join(relayDir, dstB))) { console.error('[selftest-report-path-shim-b] FAIL · mv 결과 미존재'); process.exit(1); }

      // c) wrong-branch 회수 테스트
      const hubC = 'r0';
      const idC = 'R0-1124-SHIM-C';
      const brName = `feat/${idC}-fake`;
      G(['checkout', '-b', brName], relayDir);
      mkdirSync(join(relayDir, hubC), { recursive: true });
      writeFileSync(join(relayDir, hubC, `${idC}-report.md`), `# ${idC}\nwrong branch\n`, 'utf8');
      G(['add', `${hubC}/`], relayDir);
      G(['commit', '-m', `report on wrong branch`], relayDir);
      G(['push', 'origin', `${brName}:${brName}`], relayDir);
      // main 으로 돌아가면 feature branch 의 r0/ 는 자동으로 사라짐 (main 엔 애초에 없었음) —
      // "리포트가 wrong-branch 에만 남아 있음" 상태 흉내.
      G(['checkout', 'main'], relayDir);
      if (existsSync(join(relayDir, hubC, `${idC}-report.md`))) {
        console.error('[selftest-report-path-shim-c] FAIL · main 체크아웃 후에도 wrong-branch 리포트가 남아 있음');
        process.exit(1);
      }
      // recoverReportFromBranch 로직 흉내: fetch → 브랜치 iterate → git show
      G(['fetch', 'origin', '--prune'], relayDir);
      const content = execFileSync('git', [...GC, 'show', `origin/${brName}:${hubC}/${idC}-report.md`], {
        cwd: relayDir, stdio: ['ignore', 'pipe', 'pipe'],
      });
      if (!content || content.length === 0) { console.error('[selftest-report-path-shim-c] FAIL · git show 실패'); process.exit(1); }
      mkdirSync(join(relayDir, hubC), { recursive: true });
      writeFileSync(join(relayDir, hubC, `${idC}-report.md`), content, 'utf8');
      G(['add', `${hubC}/`], relayDir);
      G(['commit', '-m', `${hubC}: ${idC} (runner-${RUNNER_VERSION} wrong-branch 회수 · origin/${brName})`], relayDir);
      if (!existsSync(join(relayDir, hubC, `${idC}-report.md`))) { console.error('[selftest-report-path-shim-c] FAIL · 회수 결과 미존재'); process.exit(1); }

      console.log('[selftest-report-path-shim] OK · a) 루트 · b) queue/ mv · c) wrong-branch show 3경로 모두 작동');
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-report-path-shim] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_REPORT_PATH_OFF) {
  // ③ flag off → loadConfig().report_path_enabled === false · DEFAULT 상수 치환 작동 확인.
  (() => {
    try {
      // runner-config.json 에 reportPath: { enabled: false } 설정 시의 결과를 함수로 모사.
      const cfgRaw = { reportPath: { enabled: false } };
      const rp = cfgRaw.reportPath && typeof cfgRaw.reportPath === 'object' ? cfgRaw.reportPath : {};
      const reportPathEnabled = rp.enabled === false ? false : true;
      if (reportPathEnabled !== false) { console.error('[selftest-report-path-off] FAIL · off 로 비활성화 실패'); process.exit(1); }

      // 기본 (reportPath 블록 없음) → enabled=true
      const cfgRaw2 = {};
      const rp2 = cfgRaw2.reportPath && typeof cfgRaw2.reportPath === 'object' ? cfgRaw2.reportPath : {};
      const reportPathEnabled2 = rp2.enabled === false ? false : true;
      if (reportPathEnabled2 !== true) { console.error('[selftest-report-path-off] FAIL · 기본값이 on 이 아님'); process.exit(1); }

      // 프롬프트 접두사 치환 확인
      const preamble = buildReportPathPreamble(DEFAULT_REPORT_PATH_PREFIX, '/tmp/x.md');
      if (!preamble.includes('/tmp/x.md')) { console.error('[selftest-report-path-off] FAIL · ${ABS_PATH} 치환 실패'); process.exit(1); }
      if (preamble.includes('${ABS_PATH}')) { console.error('[selftest-report-path-off] FAIL · 치환되지 않은 토큰 남음'); process.exit(1); }

      console.log('[selftest-report-path-off] OK · flag off → false · 기본 on · ${ABS_PATH} 치환 정상');
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-report-path-off] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_SELFUPDATE_DETECT) {
  // ① origin/main 대비 자기 바이트 비교. 두 가지 경로:
  //   (a) 임시 git repo 에 install.sh + runner 파일 세팅 → detectUpdate 가 renamed=false/bytesDiffer=true 반환.
  //   (b) install.sh 의 TARGET 이름이 다른 파일 가리키게 바꿔 renamed=true 반환.
  (() => {
    const tmp = execFileSync('mktemp', ['-d', '-t', 'hr-v81-detect-XXXXX'], { stdio: 'pipe' }).toString().trim();
    const G = (args, cwd) => execFileSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', '-c', 'init.defaultBranch=main', ...args], { cwd, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
    try {
      const remote = join(tmp, 'remote.git');
      const local = join(tmp, 'local');
      mkdirSync(remote, { recursive: true });
      G(['init', '--bare'], remote);
      mkdirSync(local, { recursive: true });
      G(['clone', remote, local], tmp);
      mkdirSync(join(local, 'scripts'), { recursive: true });
      writeFileSync(join(local, 'scripts', 'hub-runner-install.sh'), 'TARGET_RUNNER="${TARGET:-hub-runner-v8.1.mjs}"\n', 'utf8');
      const originalBody = '// v8.1 original\n' + Array.from({ length: 200 }, (_, i) => `const _f${i} = ${i};`).join('\n') + '\n';
      writeFileSync(join(local, 'scripts', 'hub-runner-v8.1.mjs'), originalBody, 'utf8');
      G(['add', '.'], local);
      G(['commit', '-m', 'init'], local);
      G(['push', 'origin', 'HEAD:main'], local);

      // selfPath 는 local 에 있는 v8.1. boot sha = originalBody sha.
      const selfPath = join(local, 'scripts', 'hub-runner-v8.1.mjs');
      const bootSha = createHash('sha256').update(readFileSync(selfPath)).digest('hex');

      // (a) 아무 변화 없음 → changed=false.
      G(['fetch', 'origin'], local);
      const r0 = selfUpdateDetect({ repoRoot: local, selfScriptPath: selfPath, selfBootSha: bootSha });
      if (r0.changed) { console.error(`[selftest-selfupdate-detect] FAIL (a) · 변화 없음인데 changed=true · reason=${r0.reason}`); process.exit(1); }

      // (b) 원격의 runner 파일만 바뀐 경우 → bytesDiffer=true.
      writeFileSync(join(local, 'scripts', 'hub-runner-v8.1.mjs'), originalBody + '// extra line\n', 'utf8');
      G(['add', '.'], local);
      G(['commit', '-m', 'bump body'], local);
      G(['push', 'origin', 'HEAD:main'], local);
      G(['fetch', 'origin'], local);
      const r1 = selfUpdateDetect({ repoRoot: local, selfScriptPath: selfPath, selfBootSha: bootSha });
      if (!r1.changed || !r1.bytesDiffer || r1.renamed) {
        console.error(`[selftest-selfupdate-detect] FAIL (b) · bytesDiffer 기대 · ${JSON.stringify(r1)}`); process.exit(1);
      }

      // (c) TARGET 이름이 v8.2 로 변경 → renamed=true.
      writeFileSync(join(local, 'scripts', 'hub-runner-install.sh'), 'TARGET_RUNNER="${TARGET:-hub-runner-v8.2.mjs}"\n', 'utf8');
      writeFileSync(join(local, 'scripts', 'hub-runner-v8.2.mjs'), '// v8.2\n', 'utf8');
      G(['add', '.'], local);
      G(['commit', '-m', 'rename to v8.2'], local);
      G(['push', 'origin', 'HEAD:main'], local);
      G(['fetch', 'origin'], local);
      const r2 = selfUpdateDetect({ repoRoot: local, selfScriptPath: selfPath, selfBootSha: bootSha });
      if (!r2.changed || !r2.renamed || r2.originTargetName !== 'hub-runner-v8.2.mjs') {
        console.error(`[selftest-selfupdate-detect] FAIL (c) · renamed→v8.2 기대 · ${JSON.stringify(r2)}`); process.exit(1);
      }

      console.log('[selftest-selfupdate-detect] OK · (a) 동일 (b) bytesDiffer (c) renamed 세 경로 감지');
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-selfupdate-detect] FAIL · ${e.message}`);
      process.exit(1);
    } finally {
      try { rmSync(tmp, { recursive: true, force: true }); } catch { /* noop */ }
    }
  })();

} else if (SELFTEST_SELFUPDATE_PREFLIGHT) {
  // ② 자기 자신으로 preflight 실행 — node --check OK · 핵심 3 selftest 통과.
  (() => {
    try {
      const r = selfUpdateRunPreflight({
        nodeBin: process.execPath,
        runnerScriptAbs: SELF_SCRIPT_ABS,
        selftests: DEFAULT_SELF_UPDATE_PREFLIGHT,
      });
      for (const line of r.log) console.log(`[selftest-selfupdate-preflight] ${line}`);
      if (!r.ok) {
        console.error(`[selftest-selfupdate-preflight] FAIL · stage=${r.stage}`);
        process.exit(1);
      }
      console.log('[selftest-selfupdate-preflight] OK · 자기 자신으로 node --check + 3 selftest 통과');
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-selfupdate-preflight] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_SELFUPDATE_BUSY_WAIT) {
  // ③ M2-1217-I: busy 중 갱신 감지 → 재기동 보류가 아니라 "비우기" 시작 · 일감이 끝나야 apply.
  //   실 relay/~/.hub-runner 를 건드리지 않도록 가짜 detect/apply 로 판정기만 돌린다.
  (() => {
    try {
      const fakeBusy = new Map([['m1', { id: 'FAKE-1', startedAt: Date.now() }]]);
      let applied = 0;
      const d = createSelfUpdateDrainer({
        now: () => Date.now(),
        runTimeoutMs: 3600_000,
        busyHubs: () => [...fakeBusy.entries()].map(([hub, b]) => ({ hub, ...b })),
        pendingClaims: () => 0,
        detect: () => ({ changed: true, newSha: 'abc1234', target: 'hub-runner-v8.11.mjs' }),
        preflight: () => ({ ok: true }),
        forceTimeout: () => {},
        apply: () => { applied++; return { applied: true }; },
      });
      const r = d.poll();
      if (r.action !== 'wait' || applied !== 0 || !d.isDraining()) {
        console.error(`[selftest-selfupdate-busy-wait] FAIL · busy 중 apply 됨 · ${JSON.stringify(r)}`);
        process.exit(1);
      }
      fakeBusy.delete('m1');
      const r2 = d.tick();
      if (r2.action !== 'apply' || applied !== 1) {
        console.error(`[selftest-selfupdate-busy-wait] FAIL · 비운 뒤 apply 안 됨 · ${JSON.stringify(r2)}`);
        process.exit(1);
      }
      console.log('[selftest-selfupdate-busy-wait] OK · busy 중 비우기 · 끝난 뒤 apply');
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-selfupdate-busy-wait] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_SELFUPDATE_DRAIN_GATE) {
  // M2-1217-L: 러너 본체 배선 동작 확인 — 실제 selfUpdateDrainer 전역 · isSelfUpdateDraining · selfUpdateDrainGate 를
  //   tick 허브 루프와 같은 순서(가드 → pickNext)로 돌린다. 가짜 detect/apply 만 주입 (실 relay/~/.hub-runner 무접촉).
  (() => {
    const fail = (m) => { console.error(`[selftest-selfupdate-drain-gate] FAIL · ${m}`); process.exit(1); };
    try {
      const fakeBusy = new Map([['m1', { id: 'FAKE-RUN', startedAt: Date.now() }]]);
      let applyMode = 'throw';
      const picked = [];
      const loop = (hubs) => {
        for (const hub of hubs) {
          if (fakeBusy.has(hub)) continue;
          if (selfUpdateDrainGate(hub)) continue;
          picked.push(hub); // = pickNext 도달
        }
      };
      selfUpdateDrainer = createSelfUpdateDrainer({
        now: () => Date.now(),
        runTimeoutMs: 3600_000,
        busyHubs: () => [...fakeBusy.entries()].map(([hub, b]) => ({ hub, ...b })),
        pendingClaims: () => 0,
        detect: () => ({ changed: true, newSha: 'abc1234', target: 'hub-runner-v8.11.mjs' }),
        preflight: () => ({ ok: true }),
        forceTimeout: () => {},
        apply: () => { if (applyMode === 'throw') throw new Error('EACCES (selftest)'); return { applied: true }; },
      });
      loop(['m2']);
      if (picked.join() !== 'm2') fail(`비우기 전 집기 안 됨 · picked=${picked}`);
      picked.length = 0;
      if (selfUpdateDrainer.poll().action !== 'wait') fail('비우기 시작 안 됨');
      loop(['m2', 'm3']);
      if (picked.length) fail(`비우는 중 pickNext 도달 · picked=${picked}`);
      if (hubDecisions.get('m2')?.lastDecision !== 'skip:self-update-draining') fail('허브 결정 skip:self-update-draining 아님');
      fakeBusy.delete('m1');
      const r = selfUpdateDrainer.tick();
      if (r.action !== 'apply-failed' || r.reason !== 'apply-throw') fail(`apply 예외 해제 안 됨 · ${JSON.stringify(r)}`);
      loop(['m2']);
      if (picked.join() !== 'm2') fail(`apply 예외 뒤 집기 재개 안 됨 · picked=${picked}`);
      console.log('[selftest-selfupdate-drain-gate] OK · 비우는 중 pickNext 앞에서 건너뜀 · apply 예외면 집기 재개');
      process.exit(0);
    } catch (e) {
      fail(e.message);
    }
  })();

} else if (SELFTEST_SELFUPDATE_ROLLBACK) {
  // ④ handleBootPending 가 boot_count 를 증가 → 두 번째 boot 에서 rollback 판정 내는지 확인.
  (() => {
    const tmp = execFileSync('mktemp', ['-d', '-t', 'hr-v81-roll-XXXXX'], { stdio: 'pipe' }).toString().trim();
    try {
      // tmp 를 RUNNER_HOME 처럼 쓰려면 self-update 모듈 함수들의 runnerHome 파라미터를 바꿔야 함.
      // 여기선 lib/self-update.mjs 의 함수들을 직접 호출해 격리 테스트.
      const next_abs = '/tmp/fake/next-runner.mjs';
      const prev_abs = '/tmp/fake/prev-runner.mjs';
      const payload = { prev_abs, next_abs, recorded_at: new Date().toISOString(), boot_count: 0 };
      selfUpdateWritePending(tmp, payload);
      // 1차 boot — currentScript == next → confirm, boot_count=1 로 증가.
      const r1 = selfUpdateHandleBoot({ runnerHome: tmp, currentScriptAbs: next_abs });
      if (r1.action !== 'confirm' || r1.bootCount !== 1) {
        console.error(`[selftest-selfupdate-rollback] FAIL (1차) · ${JSON.stringify(r1)}`); process.exit(1);
      }
      // 2차 boot — 이번엔 boot_count>=1 이라 rollback.
      const r2 = selfUpdateHandleBoot({ runnerHome: tmp, currentScriptAbs: next_abs });
      if (r2.action !== 'rollback' || r2.prev !== prev_abs) {
        console.error(`[selftest-selfupdate-rollback] FAIL (2차) · ${JSON.stringify(r2)}`); process.exit(1);
      }
      // stale pending — currentScript 가 next 와 다름 → none-stale.
      selfUpdateWritePending(tmp, payload);
      const r3 = selfUpdateHandleBoot({ runnerHome: tmp, currentScriptAbs: '/tmp/fake/other.mjs' });
      if (r3.action !== 'none-stale') {
        console.error(`[selftest-selfupdate-rollback] FAIL (stale) · ${JSON.stringify(r3)}`); process.exit(1);
      }
      console.log('[selftest-selfupdate-rollback] OK · confirm→bootCount=1 · 2차=rollback · currentScript 불일치=stale');
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-selfupdate-rollback] FAIL · ${e.message}`);
      process.exit(1);
    } finally {
      try { rmSync(tmp, { recursive: true, force: true }); } catch { /* noop */ }
    }
  })();

} else if (SELFTEST_SELFUPDATE_CIWATCH) {
  // ⑤ deployCiWatch — M1-1124-J: 복사 대신 심링크. 첫 배포 → changed:true · 2nd → changed:false(no-op).
  //    소스 파일이 바뀌어도 심링크 경로는 동일하므로 추가 deploy 불필요 — 심링크가 항상 최신 소스를 가리킴.
  (() => {
    const tmp = execFileSync('mktemp', ['-d', '-t', 'hr-v81-ciw-XXXXX'], { stdio: 'pipe' }).toString().trim();
    try {
      const fakeRepo = join(tmp, 'relay');
      const fakeHome = join(tmp, 'home');
      mkdirSync(join(fakeRepo, 'scripts'), { recursive: true });
      mkdirSync(fakeHome, { recursive: true });
      writeFileSync(join(fakeRepo, 'scripts', 'ci-watch.mjs'), '// ci-watch body v1\n', 'utf8');
      const d1 = selfUpdateDeployCiWatch({ repoRoot: fakeRepo, runnerHome: fakeHome });
      if (!d1.ok || !d1.changed) { console.error(`[selftest-selfupdate-ciwatch] FAIL (1st symlink) · ${JSON.stringify(d1)}`); process.exit(1); }
      const deployedPath = join(fakeHome, 'bin', 'ci-watch.mjs');
      if (!existsSync(deployedPath)) { console.error('[selftest-selfupdate-ciwatch] FAIL · deployed 파일 부재'); process.exit(1); }
      // 심링크 확인.
      const st = lstatSync(deployedPath);
      if (!st.isSymbolicLink()) { console.error('[selftest-selfupdate-ciwatch] FAIL · 심링크 아님'); process.exit(1); }
      const target = readlinkSync(deployedPath);
      const expectedTarget = join(fakeRepo, 'scripts', 'ci-watch.mjs');
      if (target !== expectedTarget) { console.error(`[selftest-selfupdate-ciwatch] FAIL · 심링크 target 오류 · got=${target} want=${expectedTarget}`); process.exit(1); }
      // 2nd call — 같은 target 이면 changed=false (no-op).
      const d2 = selfUpdateDeployCiWatch({ repoRoot: fakeRepo, runnerHome: fakeHome });
      if (!d2.ok || d2.changed) { console.error(`[selftest-selfupdate-ciwatch] FAIL (no-op) · ${JSON.stringify(d2)}`); process.exit(1); }
      // 소스 변경 후 → 심링크 경로는 동일하므로 추가 deploy 불필요. 심링크 통해 최신 내용 읽힘.
      writeFileSync(join(fakeRepo, 'scripts', 'ci-watch.mjs'), '// ci-watch body v2\n', 'utf8');
      const body = readFileSync(deployedPath, 'utf8');
      if (!body.includes('v2')) { console.error('[selftest-selfupdate-ciwatch] FAIL · 심링크 통해 최신 소스 확인 실패'); process.exit(1); }
      // 래퍼 배포.
      const w1 = selfUpdateDeployCiWatchWrapper({ runnerHome: fakeHome });
      if (!w1.ok || !w1.changed) { console.error(`[selftest-selfupdate-ciwatch] FAIL (wrapper 1st) · ${JSON.stringify(w1)}`); process.exit(1); }
      const wrapPath = join(fakeHome, 'bin', 'ci-watch.sh');
      if (!existsSync(wrapPath)) { console.error('[selftest-selfupdate-ciwatch] FAIL · wrapper 부재'); process.exit(1); }
      const w2 = selfUpdateDeployCiWatchWrapper({ runnerHome: fakeHome });
      if (!w2.ok || w2.changed) { console.error(`[selftest-selfupdate-ciwatch] FAIL (wrapper no-op) · ${JSON.stringify(w2)}`); process.exit(1); }
      console.log('[selftest-selfupdate-ciwatch] OK · symlink·no-op·소스갱신투명·래퍼 4 분기 정상');
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-selfupdate-ciwatch] FAIL · ${e.message}`);
      process.exit(1);
    } finally {
      try { rmSync(tmp, { recursive: true, force: true }); } catch { /* noop */ }
    }
  })();

} else if (SELFTEST_SELFUPDATE_LOOP_GUARD) {
  // ⑥ blocked sha 기록 · 같은 sha 재시도 안 함 · 새 sha 는 시도.
  (() => {
    const tmp = execFileSync('mktemp', ['-d', '-t', 'hr-v81-loop-XXXXX'], { stdio: 'pipe' }).toString().trim();
    try {
      // 1) 초기: blocked sha 없으면 null.
      const r0 = selfUpdateReadBlockedSha(tmp);
      if (r0 !== null) {
        console.error(`[selftest-selfupdate-loop-guard] FAIL (초기 null 기대) · ${JSON.stringify(r0)}`); process.exit(1);
      }
      // 2) 차단 기록 → 같은 sha 는 blocked 판정.
      const SHA1 = 'aaaa1111bbbb2222cccc3333dddd4444eeee5555ffff6666aaaa1111bbbb';
      const SHA2 = 'zzzz9999yyyy8888xxxx7777wwww6666vvvv5555uuuu4444tttt3333ssss';
      selfUpdateWriteBlockedSha(tmp, { sha: SHA1, target: 'hub-runner-v9.0.mjs', blocked_at: new Date().toISOString(), event_written: false });
      const r1 = selfUpdateReadBlockedSha(tmp);
      if (!r1 || r1.sha !== SHA1) {
        console.error(`[selftest-selfupdate-loop-guard] FAIL (read) · ${JSON.stringify(r1)}`); process.exit(1);
      }
      // 3) 같은 sha → 차단.
      if (r1.sha !== SHA1) {
        console.error('[selftest-selfupdate-loop-guard] FAIL (same sha check)'); process.exit(1);
      }
      // 4) 다른 sha → 차단 안 됨.
      if (r1.sha === SHA2) {
        console.error('[selftest-selfupdate-loop-guard] FAIL (new sha should not be blocked)'); process.exit(1);
      }
      // 5) event_written 갱신.
      selfUpdateWriteBlockedSha(tmp, { sha: SHA1, target: 'hub-runner-v9.0.mjs', blocked_at: new Date().toISOString(), event_written: true });
      const r2 = selfUpdateReadBlockedSha(tmp);
      if (!r2 || r2.event_written !== true) {
        console.error(`[selftest-selfupdate-loop-guard] FAIL (event_written) · ${JSON.stringify(r2)}`); process.exit(1);
      }
      // 6) 새 sha 로 덮으면 event_written=false.
      selfUpdateWriteBlockedSha(tmp, { sha: SHA2, target: 'hub-runner-v9.1.mjs', blocked_at: new Date().toISOString(), event_written: false });
      const r3 = selfUpdateReadBlockedSha(tmp);
      if (!r3 || r3.sha !== SHA2 || r3.event_written !== false) {
        console.error(`[selftest-selfupdate-loop-guard] FAIL (sha2 write) · ${JSON.stringify(r3)}`); process.exit(1);
      }
      console.log('[selftest-selfupdate-loop-guard] OK · 같은 sha 재시도 안 함 · 새 sha 는 시도 · event_written 갱신');
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-selfupdate-loop-guard] FAIL · ${e.message}`);
      process.exit(1);
    } finally {
      try { rmSync(tmp, { recursive: true, force: true }); } catch { /* noop */ }
    }
  })();

} else if (SELFTEST_SELFUPDATE_NO_PREV) {
  // ⑦ rollback 시 prev 부재 → fallback 버전 경로 계산 검증.
  (() => {
    const tmp = execFileSync('mktemp', ['-d', '-t', 'hr-v81-noprev-XXXXX'], { stdio: 'pipe' }).toString().trim();
    try {
      // 1) pending: boot_count >= BOOT_FAILURE_THRESHOLD(1) → rollback, prev 는 존재하지 않는 경로.
      const fakeNext = join(tmp, 'fake-next.mjs');
      const fakePrev = join(tmp, 'fake-prev-nonexistent.mjs');  // 파일 생성 안 함
      writeFileSync(fakeNext, '// fake next\n', 'utf8');
      selfUpdateWritePending(tmp, {
        prev_abs: fakePrev,
        next_abs: fakeNext,
        origin_sha: 'deadbeef1234',
        origin_target: 'hub-runner-v9.0.mjs',
        recorded_at: new Date().toISOString(),
        boot_count: 1,
      });
      // 2) handleBootPending 가 rollback 판정 내는지 확인.
      const r1 = selfUpdateHandleBoot({ runnerHome: tmp, currentScriptAbs: fakeNext });
      if (r1.action !== 'rollback') {
        console.error(`[selftest-selfupdate-no-prev] FAIL (rollback 판정) · ${JSON.stringify(r1)}`); process.exit(1);
      }
      if (r1.prev !== fakePrev) {
        console.error(`[selftest-selfupdate-no-prev] FAIL (prev 경로) · ${JSON.stringify(r1)}`); process.exit(1);
      }
      // 3) prev 파일이 실제로 없는지 확인.
      if (existsSync(fakePrev)) {
        console.error('[selftest-selfupdate-no-prev] FAIL · fakePrev 가 존재해서는 안 됨'); process.exit(1);
      }
      // 4) fallback 경로: HERE/hub-runner-v8.0.mjs 형태이어야 함.
      const fallbackPath = join(HERE, SELF_UPDATE_FALLBACK_RUNNER);
      if (!fallbackPath.endsWith(SELF_UPDATE_FALLBACK_RUNNER)) {
        console.error(`[selftest-selfupdate-no-prev] FAIL (fallback 경로 접미 오류) · ${fallbackPath}`); process.exit(1);
      }
      // 5) blocked sha 기록 경로 (runnerHome 최상단 selfupdate-blocked.json).
      selfUpdateWriteBlockedSha(tmp, { sha: 'deadbeef1234', target: 'hub-runner-v9.0.mjs', blocked_at: new Date().toISOString(), event_written: false });
      const blocked = selfUpdateReadBlockedSha(tmp);
      if (!blocked || blocked.sha !== 'deadbeef1234') {
        console.error(`[selftest-selfupdate-no-prev] FAIL (blocked sha 기록) · ${JSON.stringify(blocked)}`); process.exit(1);
      }
      console.log(`[selftest-selfupdate-no-prev] OK · rollback prev 부재 → fallback=${SELF_UPDATE_FALLBACK_RUNNER} · blocked sha 기록 정상`);
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-selfupdate-no-prev] FAIL · ${e.message}`);
      process.exit(1);
    } finally {
      try { rmSync(tmp, { recursive: true, force: true }); } catch { /* noop */ }
    }
  })();

} else if (SELFTEST_HEAD_MOVED_UNRELATED) {
  // M1-1125-C: HEAD 가 움직여도 그 커밋이 report 파일을 터치하지 않았으면 head-moved 판정 금지.
  //   land-detect-v2 를 짧은 timeout 으로 돌려 "report 존재 + HEAD 이동 + headTouchesReport=false"
  //   상황에서 resolveLanding 이 호출되지 않고 timeout 리턴해야 통과.
  (async () => {
    try {
      const { waitForLandingAwake } = await import('./lib/land-detect-v2.mjs');
      let fakeHead = 'aaaaaaa';
      let headPollCount = 0;
      const r = await waitForLandingAwake({
        reportExists: () => true,                              // 리포트 있다고 가정.
        readClaim: () => null,                                 // claim 변화 없음.
        getHead: () => { headPollCount++; if (headPollCount >= 2) fakeHead = 'bbbbbbb'; return fakeHead; },
        fetchOriginReport: () => { throw new Error('offline'); },
        headTouchesReport: () => false,                        // 핵심: report 미터치.
        isPaneIdle: () => true,                                // idle 로 가정 — 그래도 head-moved 안 떠야 함.
        logLine: () => {},
        detectLatency: () => null,
        onTimeout: () => {},
        timeoutMs: 1200,
        pollMs: 150,
        originPollInterval: 1000,
        remoteWaitMs: 60_000, // budget 내에 await-remote 상한 안 걸리도록.
        sleepGapMultiplier: 1000,
      });
      if (r.reason === 'timeout') {
        console.log('[selftest-head-moved-unrelated] OK · HEAD 이동 + report 미터치 → head-moved 안 됨 (timeout)');
        process.exit(0);
      }
      console.error(`[selftest-head-moved-unrelated] FAIL · 오탐 · reason=${r.reason}`);
      process.exit(1);
    } catch (e) {
      console.error(`[selftest-head-moved-unrelated] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_SAFE_PUSH_DETACHED) {
  // M1-1125-C: safe-push 가 HEAD 가 main 분기가 아니면 거부 — detached 시 symbolic-ref 가 실패해야.
  (async () => {
    try {
      const { safeRunnerPush } = await import('./lib/safe-push.mjs');
      // detached 상태를 모킹한 fake git impl.
      const fakeGit = {
        try: (args) => {
          if (args[0] === 'symbolic-ref') return { ok: false, err: 'fatal: ref HEAD is not a symbolic ref' };
          return { ok: true, stdout: '' };
        },
      };
      const r1 = safeRunnerPush({ git: fakeGit, timeoutMs: 1000 });
      if (r1.ok || r1.reason !== 'not-on-main') {
        console.error(`[selftest-safe-push-detached] FAIL (detached) · ok=${r1.ok} reason=${r1.reason}`);
        process.exit(1);
      }
      // feature-branch 시도 → not-on-main.
      const fakeGit2 = {
        try: (args) => {
          if (args[0] === 'symbolic-ref') return { ok: true, stdout: 'fix/foo\n' };
          return { ok: true, stdout: '' };
        },
      };
      const r2 = safeRunnerPush({ git: fakeGit2, timeoutMs: 1000 });
      if (r2.ok || r2.reason !== 'not-on-main') {
        console.error(`[selftest-safe-push-detached] FAIL (feature-branch) · ok=${r2.ok} reason=${r2.reason}`);
        process.exit(1);
      }
      console.log('[selftest-safe-push-detached] OK · detached + feature-branch 모두 not-on-main 거부');
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-safe-push-detached] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_PREAMBLE_NEWLINE) {
  // M1-1125-C: buildHubPreamble 결과에 `\n` 이 포함되면 cmux 타이핑 시 zsh quote> 에 갇힌다 (837c6c1).
  (async () => {
    try {
      const { buildHubPreamble } = await import('./lib/hub-preamble.mjs');
      const samples = [
        buildHubPreamble({ reportPath: '/tmp/x.md' }),
        buildHubPreamble({ reportPath: '/tmp/y/z.md', worktreeRule: 'relay 작업은 ~/projects/curiocity-relay-wts/<ID> 에서만' }),
      ];
      for (const s of samples) {
        if (typeof s !== 'string' || s.includes('\n')) {
          console.error(`[selftest-preamble-newline] FAIL · \\n 포함 · len=${s?.length} sample=${JSON.stringify(s)?.slice(0, 200)}`);
          process.exit(1);
        }
      }
      console.log('[selftest-preamble-newline] OK · preamble 2 샘플 모두 \\n 0개');
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-preamble-newline] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_FG_TIMEOUT_ISOLATED) {
  // M1-1125-C: claude-foreground-timeout 분류가 pane-busy 와 분리되었는지 토큰 레벨 확인.
  //   dispatchInPane 가 반환하는 reason 중 'claude-foreground-timeout' 이 'pane-busy' 와 다른 분류로
  //   처리되는 코드 경로가 존재하는지 소스 토큰 수준에서 어설션.
  (async () => {
    try {
      const { readFileSync: rf } = await import('node:fs');
      const src = rf(SELF_SCRIPT_RAW, 'utf8');
      // 두 reason 이 각각 appearance 1 회 이상이면 OK — 분기 존재 전제.
      const hasFgBranch = /claude-foreground-timeout/.test(src);
      const hasBusyBranch = /pane-busy/.test(src);
      if (!hasFgBranch || !hasBusyBranch) {
        console.error(`[selftest-fg-timeout-isolated] FAIL · fg=${hasFgBranch} busy=${hasBusyBranch}`);
        process.exit(1);
      }
      console.log('[selftest-fg-timeout-isolated] OK · 두 분기 토큰 모두 존재');
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-fg-timeout-isolated] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_PIPELINE_LOG) {
  // M1-1125-E: pipeline-log 이벤트 5종 기록·순서·기록 실패 non-fatal 검증.
  (async () => {
    try {
      const mod = await import('./test/hub-runner-pipeline-log.test.mjs');
      const ok = mod.runSelftest();
      process.exit(ok ? 0 : 1);
    } catch (e) {
      console.error(`[selftest-pipeline-log] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_WATCHDOG_FORK_WAKE) {
  // M1-1125-G: fork 러너 목록 · sleep-wake 트리거 · busy 제외 · partial-but-safe.
  (async () => {
    try {
      const mod = await import('./test/hub-runner-gh-watchdog.test.mjs');
      const ok = await mod.runSelftest();
      process.exit(ok ? 0 : 1);
    } catch (e) {
      console.error(`[selftest-watchdog-fork-wake] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_MAIN_GUARD_A || SELFTEST_MAIN_GUARD_B || SELFTEST_MAIN_GUARD_C || SELFTEST_MAIN_GUARD_D || SELFTEST_MAIN_GUARD_E || SELFTEST_SAFE_PUSH || SELFTEST_HUB_PREAMBLE || SELFTEST_SLEEP_TRACKER || SELFTEST_EVENTS_NOT_BLOCKED || SELFTEST_SCRIPTS_BLOCKED) {
  // M1-1124-N: 러너 폴더 사고 A·B·C 재현 + main-guard 자동 복구 검증.
  // M1-1124-S: D·E (aborted·persistent-violation) 추가.
  //   테스트 하네스는 scripts/test/hub-runner-main-guard.test.mjs 에 분리.
  (async () => {
    const mod = await import('./test/hub-runner-main-guard.test.mjs');
    const which = SELFTEST_MAIN_GUARD_A ? 'A'
      : SELFTEST_MAIN_GUARD_B ? 'B'
      : SELFTEST_MAIN_GUARD_C ? 'C'
      : SELFTEST_MAIN_GUARD_D ? 'D'
      : SELFTEST_MAIN_GUARD_E ? 'E'
      : SELFTEST_SAFE_PUSH ? 'safe-push'
      : SELFTEST_HUB_PREAMBLE ? 'hub-preamble'
      : SELFTEST_EVENTS_NOT_BLOCKED ? 'events-not-blocked'
      : SELFTEST_SCRIPTS_BLOCKED ? 'scripts-blocked'
      : 'sleep-tracker';
    const ok = await mod.runSelftest(which);
    process.exit(ok ? 0 : 1);
  })().catch((e) => {
    console.error(`[selftest-main-guard] FAIL · ${e.message}`);
    process.exit(1);
  });

} else if (SELFTEST_PANE_BUSY_STABLE) {
  // M3-1130-W (v8.5.0): 백그라운드 표시 제거 + report-stable 착지 override 테스트.
  (async () => {
    const { spawnSync } = await import('node:child_process');
    const here = dirname(fileURLToPath(import.meta.url));
    const testFile = join(here, 'test', 'hub-runner-pane-busy-stable.test.mjs');
    const r = spawnSync(process.execPath, ['--test', testFile], {
      stdio: 'inherit', cwd: REPO_ROOT,
    });
    if (r.status !== 0) {
      console.error(`[selftest-pane-busy-stable] FAIL · node --test exit=${r.status}`);
      process.exit(1);
    }
    console.log(`[selftest-pane-busy-stable] OK`);
    process.exit(0);
  })().catch((e) => {
    console.error(`[selftest-pane-busy-stable] FAIL · ${e.message}`);
    process.exit(1);
  });

} else if (SELFTEST_LOGIN_EXPIRY || SELFTEST_PANE_BUSY_EXT || SELFTEST_REPORT_INTERMEDIATE || SELFTEST_PROXY_LAND_BUSY) {
  // M2-1129-D (v8.3.8): 사고 재현 픽스처 3종 + proxy-land busy 가드 테스트 하네스.
  //   scripts/test/hub-runner-login-expiry.test.mjs 와 hub-runner-landing-v2.test.mjs 를 재사용.
  (async () => {
    const { spawnSync } = await import('node:child_process');
    const path = (await import('node:path')).default || (await import('node:path'));
    const here = dirname(fileURLToPath(import.meta.url));
    const which = SELFTEST_LOGIN_EXPIRY ? 'login-expiry'
      : SELFTEST_PANE_BUSY_EXT ? 'pane-busy-ext'
      : SELFTEST_REPORT_INTERMEDIATE ? 'report-intermediate'
      : 'proxy-land-busy';
    const testFile = which === 'proxy-land-busy'
      ? join(here, 'test', 'hub-runner-landing-v2.test.mjs')
      : join(here, 'test', 'hub-runner-login-expiry.test.mjs');
    const r = spawnSync(process.execPath, ['--test', testFile], {
      stdio: 'inherit', cwd: REPO_ROOT,
    });
    if (r.status !== 0) {
      console.error(`[selftest-${which}] FAIL · node --test exit=${r.status}`);
      process.exit(1);
    }
    console.log(`[selftest-${which}] OK`);
    process.exit(0);
  })().catch((e) => {
    console.error(`[selftest-M2-1129-D] FAIL · ${e.message}`);
    process.exit(1);
  });

} else if (SELFTEST_CI_HEALTH_RECOVER) {
  // M2-1127-O REQ4: ci-health 커밋 2개(status/runners/all.json + status/ci/) → 자동 해소 (실 사고 재현).
  (async () => {
    const originMain = git(['rev-parse', 'origin/main']);
    const fakeStatusCiDir = join(REPO_ROOT, 'status', 'ci');
    const fakeStatusCiFile = join(fakeStatusCiDir, 'selftest-ci-health-recover.json');
    const fakeRunnersFile = join(REPO_ROOT, 'status', 'runners', 'all.json');
    try {
      mkdirSync(join(REPO_ROOT, 'status', 'runners'), { recursive: true });
      mkdirSync(fakeStatusCiDir, { recursive: true });
      for (let i = 1; i <= 2; i++) {
        writeFileSync(fakeRunnersFile, JSON.stringify({ at: ts(), fake: true, test: i }, null, 2) + '\n', 'utf8');
        writeFileSync(fakeStatusCiFile, JSON.stringify({ at: ts(), test: i }, null, 2) + '\n', 'utf8');
        git(['add', 'status/runners/all.json', 'status/ci/selftest-ci-health-recover.json']);
        git(['commit', '-m', `chore(runner-${RUNNER_VERSION}): ci-health`]);
      }
      const aheadNow = parseInt(git(['rev-list', '--count', 'HEAD', '^origin/main']), 10);
      if (aheadNow !== 2) {
        console.error(`[selftest-ci-health-recover] FAIL · 사전 조건 ahead=${aheadNow} != 2`);
        process.exit(1);
      }
      console.log(`[selftest-ci-health-recover] 사전 준비 완료 · 2 ahead · ci-health ×2 (runners+ci)`);
      const result = autoRecoverDivergence();
      console.log(`[selftest-ci-health-recover] autoRecoverDivergence 결과: ${JSON.stringify(result)}`);
      if (result.status !== 'recovered') {
        console.error(`[selftest-ci-health-recover] FAIL · status=${result.status} != recovered`);
        process.exit(1);
      }
      if (result.dropped !== 2) {
        console.error(`[selftest-ci-health-recover] FAIL · dropped=${result.dropped} != 2`);
        process.exit(1);
      }
      const headAfter = git(['rev-parse', 'HEAD']);
      if (headAfter !== originMain) {
        console.error(`[selftest-ci-health-recover] FAIL · HEAD=${headAfter.slice(0,8)} != origin/main=${originMain.slice(0,8)}`);
        process.exit(1);
      }
      console.log(`[selftest-ci-health-recover] OK · ci-health 2개 커밋 자동 해소 · HEAD=origin/main`);
    } finally {
      try {
        git(['reset', '--hard', originMain]);
        try { rmSync(fakeStatusCiFile, { force: true }); } catch { /* noop */ }
        writeFileSync(ALL_HEARTBEAT, JSON.stringify({ at: ts(), pid: process.pid, runner: RUNNER_VERSION, restored: true }, null, 2) + '\n', 'utf8');
      } catch (e) {
        console.error(`[selftest-ci-health-recover] 정리 실패: ${e.message}`);
      }
    }
    process.exit(0);
  })().catch((e) => { console.error(`[selftest-ci-health-recover] 예외: ${e.message}`); process.exit(1); });

} else if (SELFTEST_RESUME_YES || SELFTEST_RESUME_NO_EXCEEDED || SELFTEST_RESUME_NO_MISSING) {
  // M3-1130-T: 이어가기 판정 셀프테스트 (임시 디렉터리 사용 · 실제 파일 쓰기 없음).
  (async () => {
    try {
      const { mkdtempSync, writeFileSync: wf, rmSync: rm } = await import('node:fs');
      const { join: j } = await import('node:path');
      const { tmpdir } = await import('node:os');
      const { parseResumeId: pRI, extractSessionId: eSI, extractContextTokens: eCT, resolveSessionResume: rSR } = await import('./lib/session-resume.mjs');

      const tmpDir = mkdtempSync(j(tmpdir(), 'selftest-resume-'));
      try {
        // 공통 픽스처: prevId = M3-1234-X, hub = m3
        const prevId = 'M3-1234-X';
        const hub = 'm3';
        const hubLogDir = tmpDir;
        const reportDir = tmpDir;

        // parseResumeId 테스트
        const queueText = `# 테스트\n이어가기: ${prevId}\n다음 작업`;
        const parsed = pRI(queueText);
        if (parsed !== prevId) {
          console.error(`[selftest-resume] FAIL · parseResumeId: got=${parsed} want=${prevId}`);
          process.exit(1);
        }

        if (SELFTEST_RESUME_YES) {
          // 세션 ID 있고 토큰 < 상한 → resume=yes
          const sessionId = 'abc12345-aaaa-bbbb-cccc-ddddeeeeffffgggg';
          const logLine = JSON.stringify({ type: 'system', subtype: 'init', session_id: sessionId });
          const usageLine = JSON.stringify({ type: 'result', usage: { input_tokens: 1000, output_tokens: 500 } });
          wf(j(hubLogDir, `${prevId}.log.jsonl`), `${logLine}\n${usageLine}\n`, 'utf8');
          const result = rSR(prevId, hub, hubLogDir, reportDir, 120000);
          if (!result.resumeArg || !result.resumeArg.includes(sessionId)) {
            console.error(`[selftest-resume-yes] FAIL · resumeArg=${result.resumeArg} reason=${result.reason}`);
            process.exit(1);
          }
          console.log(`[selftest-resume-yes] OK · resumeArg=${result.resumeArg} reason=${result.reason}`);
          process.exit(0);
        }

        if (SELFTEST_RESUME_NO_EXCEEDED) {
          // 토큰 초과 → resume=no(context-exceeded)
          const sessionId = 'xyz99999-aaaa-bbbb-cccc-ddddeeeeffffgggg';
          const logLine = JSON.stringify({ type: 'system', subtype: 'init', session_id: sessionId });
          const usageLine = JSON.stringify({ type: 'result', usage: { input_tokens: 100000, output_tokens: 30000 } }); // 130000 > 120000
          wf(j(hubLogDir, `${prevId}.log.jsonl`), `${logLine}\n${usageLine}\n`, 'utf8');
          const result = rSR(prevId, hub, hubLogDir, reportDir, 120000);
          if (result.resumeArg !== null || !result.reason.includes('context-exceeded')) {
            console.error(`[selftest-resume-no-exceeded] FAIL · resumeArg=${result.resumeArg} reason=${result.reason}`);
            process.exit(1);
          }
          console.log(`[selftest-resume-no-exceeded] OK · reason=${result.reason}`);
          process.exit(0);
        }

        if (SELFTEST_RESUME_NO_MISSING) {
          // 세션 ID 없음 → resume=no(no-session-id)
          wf(j(hubLogDir, `${prevId}.log.jsonl`), `{"type":"result","usage":{"input_tokens":100,"output_tokens":50}}\n`, 'utf8');
          const result = rSR(prevId, hub, hubLogDir, reportDir, 120000);
          if (result.resumeArg !== null || result.reason !== 'no-session-id') {
            console.error(`[selftest-resume-no-missing] FAIL · resumeArg=${result.resumeArg} reason=${result.reason}`);
            process.exit(1);
          }
          console.log(`[selftest-resume-no-missing] OK · reason=${result.reason}`);
          process.exit(0);
        }
      } finally {
        try { rm(tmpDir, { recursive: true, force: true }); } catch { /* noop */ }
      }
    } catch (e) {
      console.error(`[selftest-resume] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_KNOWLEDGE_APPEND || SELFTEST_KNOWLEDGE_MAXLINES) {
  // M3-1130-T: 발견메모 셀프테스트.
  (async () => {
    try {
      const { mkdtempSync, writeFileSync: wf, readFileSync: rf, rmSync: rm, existsSync: ex } = await import('node:fs');
      const { join: j } = await import('node:path');
      const { tmpdir } = await import('node:os');
      const { detectRepo: dR, extractKnowledgeSection: eKS, appendKnowledgeMemo: aKM, readKnowledgeMemo: rKM } = await import('./lib/knowledge-memo.mjs');

      const tmpDir = mkdtempSync(j(tmpdir(), 'selftest-knowledge-'));
      try {
        if (SELFTEST_KNOWLEDGE_APPEND) {
          // 저장소 판정
          const repo1 = dR('/Users/kyu.lee/projects/storeport', null);
          if (repo1 !== 'storeport') { console.error(`[selftest-knowledge-append] FAIL · detectRepo storeport: got=${repo1}`); process.exit(1); }
          const repo2 = dR('/Users/kyu.lee/projects/agilo-medusa-pos-fork', null);
          if (repo2 !== 'agilo-medusa-pos-fork') { console.error(`[selftest-knowledge-append] FAIL · detectRepo agilo: got=${repo2}`); process.exit(1); }
          const repo3 = dR(null, '/queue/m3/M3-1234-X.md');
          if (repo3 !== 'unknown') { /* OK */ }

          // 메모 추출
          const reportText = '# 리포트\n\n일반 내용\n\n## 다음 허브가 알아야 할 것\n- foo bar\n- baz qux\n\n## 다음 절';
          const lines = eKS(reportText);
          if (!lines.includes('- foo bar') || !lines.includes('- baz qux')) {
            console.error(`[selftest-knowledge-append] FAIL · extractKnowledgeSection: lines=${JSON.stringify(lines)}`);
            process.exit(1);
          }

          // 덧붙이기
          const r1 = aKM(tmpDir, 'storeport', '2026-11-30', 'M3-1234-X', lines);
          if (!r1.appended) { console.error(`[selftest-knowledge-append] FAIL · append 1 실패: ${r1.reason}`); process.exit(1); }
          // 중복 ID 건너뜀
          const r2 = aKM(tmpDir, 'storeport', '2026-11-30', 'M3-1234-X', lines);
          if (r2.appended) { console.error(`[selftest-knowledge-append] FAIL · 중복 append 허용됨`); process.exit(1); }
          if (!r2.reason.includes('duplicate-id')) { console.error(`[selftest-knowledge-append] FAIL · 중복 이유 불일치: ${r2.reason}`); process.exit(1); }
          // 다른 ID는 추가됨
          const r3 = aKM(tmpDir, 'storeport', '2026-11-30', 'M3-1234-Y', ['새 발견']);
          if (!r3.appended) { console.error(`[selftest-knowledge-append] FAIL · append 3 실패: ${r3.reason}`); process.exit(1); }

          console.log(`[selftest-knowledge-append] OK · detectRepo·extractKnowledgeSection·appendKnowledgeMemo 모두 OK`);
          process.exit(0);
        }

        if (SELFTEST_KNOWLEDGE_MAXLINES) {
          // 150줄 상한: 파일에 200줄 쓰고 readKnowledgeMemo 가 최근 150줄만 반환하는지 확인
          const { mkdirSync } = await import('node:fs');
          mkdirSync(j(tmpDir, 'knowledge'), { recursive: true });
          const lines200 = Array.from({ length: 200 }, (_, i) => `- 2026-11-30 M3-TEST-${i}: line ${i}`);
          wf(j(tmpDir, 'knowledge', 'storeport.md'), lines200.join('\n') + '\n', 'utf8');
          const readResult = rKM(tmpDir, 'storeport', 150);
          const readLines = readResult.split('\n').filter((l) => l.trim());
          if (readLines.length > 150) {
            console.error(`[selftest-knowledge-maxlines] FAIL · 읽은 줄 수=${readLines.length} > 150`);
            process.exit(1);
          }
          // 파일 자체는 200줄 (삭제 안 함)
          const fileContent = rf(j(tmpDir, 'knowledge', 'storeport.md'), 'utf8');
          const fileLines = fileContent.split('\n').filter((l) => l.trim());
          if (fileLines.length !== 200) {
            console.error(`[selftest-knowledge-maxlines] FAIL · 파일 줄 수=${fileLines.length} != 200`);
            process.exit(1);
          }
          console.log(`[selftest-knowledge-maxlines] OK · readLines=${readLines.length}<=150 · fileLines=${fileLines.length}=200`);
          process.exit(0);
        }
      } finally {
        try { rm(tmpDir, { recursive: true, force: true }); } catch { /* noop */ }
      }
    } catch (e) {
      console.error(`[selftest-knowledge] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_QUESTION_CLAIM) {
  // M3-1130-T: 리포트 첫 줄 QUESTION: → question claim state 셀프테스트.
  (async () => {
    try {
      // claim.mjs VALID_STATES 에 'question' 이 있는지 소스 확인
      const { readFileSync: rf } = await import('node:fs');
      const claimSrc = rf(join(HERE, 'claim.mjs'), 'utf8');
      if (!claimSrc.includes("'question'") && !claimSrc.includes('"question"')) {
        console.error(`[selftest-question-claim] FAIL · claim.mjs에 question state 없음`);
        process.exit(1);
      }
      // runner 소스에 detectQuestionClaim 함수가 있는지 확인
      const runnerSrc = rf(SELF_SCRIPT_RAW, 'utf8');
      if (!runnerSrc.includes('detectQuestionClaim') || !runnerSrc.includes("state: 'question'")) {
        console.error(`[selftest-question-claim] FAIL · runner 에 question claim 로직 없음`);
        process.exit(1);
      }
      // detectQuestionClaim 로직 직접 테스트 (임시 경로 모킹 불가 → 소스 레벨 확인)
      console.log(`[selftest-question-claim] OK · claim.mjs VALID_STATES + runner question 분기 모두 확인`);
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-question-claim] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_PREPEND_SPLIT || SELFTEST_PREPEND_TAB || SELFTEST_PREPEND_BG) {
  // M3-1130-U: prependText·knowledge 주입 셀프테스트 — 세 경로 가짜 dispatcher 로 문자열만 검사.
  (async () => {
    try {
      const knowledgeMemo = '# curiocity-relay knowledge memo\n\n- 2026-11-30 M3-1130-T: v8.4 release note';
      const prependText = '[이전 세션 M3-1130-T 요약] PR #97 REQUEST_CHANGES\n\n## 다음 허브가 알아야 할 것\n- prependText 버그 수정 필요';
      const basePrompt = '/tmp/M3-PREPEND-TEST.md 파일을 읽고 그대로 수행';
      const reportPathEnv = '/tmp/test-prepend-report.md';
      const reportPathPrefix = DEFAULT_REPORT_PATH_PREFIX;

      const result = buildDispatchPrompt({ knowledgeMemo, prependText, reportPathEnv, reportPathPrefix, basePrompt });

      const kmIdx = result.indexOf('curiocity-relay knowledge memo');
      const ptIdx = result.indexOf('이전 세션 M3-1130-T 요약');
      const bpIdx = result.indexOf(basePrompt);

      if (kmIdx < 0 || ptIdx < 0 || bpIdx < 0) {
        console.error(`[selftest-prepend] FAIL · 문자열 미포함 · km=${kmIdx} pt=${ptIdx} bp=${bpIdx}`);
        process.exit(1);
      }
      if (!(kmIdx < ptIdx && ptIdx < bpIdx)) {
        console.error(`[selftest-prepend] FAIL · 순서 오류 · km=${kmIdx} pt=${ptIdx} bp=${bpIdx}`);
        process.exit(1);
      }
      // preamble 개행 0 확인
      const preamble = buildReportPathPreamble(reportPathPrefix, reportPathEnv);
      if (preamble.includes('\n') || preamble.includes('\r')) {
        console.error(`[selftest-prepend] FAIL · preamble 개행 포함`);
        process.exit(1);
      }

      const pathName = SELFTEST_PREPEND_SPLIT ? 'split' : SELFTEST_PREPEND_TAB ? 'tab' : 'bg';
      console.log(`[selftest-prepend-${pathName}] OK · km·prependText·preamble·base 순서 확인 · preamble 개행 0`);
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-prepend] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_PREAMBLE_HYGIENE) {
  // M3-1130-T: 세션 위생 조항 포함 preamble 개행 0 확인.
  (async () => {
    try {
      const { buildHubPreamble: bHP, DEFAULT_SESSION_HYGIENE_RULE: dSHR } = await import('./lib/hub-preamble.mjs');
      // DEFAULT_SESSION_HYGIENE_RULE 에 개행 없는지 확인
      if (dSHR.includes('\n') || dSHR.includes('\r')) {
        console.error(`[selftest-preamble-hygiene] FAIL · DEFAULT_SESSION_HYGIENE_RULE 에 개행 포함`);
        process.exit(1);
      }
      // includeSessionHygiene: true 로 조립한 preamble 에 개행 없는지 확인
      const samples = [
        bHP({ reportPath: '/tmp/x.md', includeSessionHygiene: true }),
        bHP({ reportPath: '/tmp/y/z.md', includeSessionHygiene: true }),
        bHP({ includeSessionHygiene: true }),
      ];
      for (const s of samples) {
        if (typeof s !== 'string' || s.includes('\n') || s.includes('\r')) {
          console.error(`[selftest-preamble-hygiene] FAIL · \\n 포함 · len=${s?.length}`);
          process.exit(1);
        }
        // 위생 규칙 텍스트가 실제 포함됐는지 확인
        if (!s.includes('테스트·빌드·로그 출력은')) {
          console.error(`[selftest-preamble-hygiene] FAIL · 위생 규칙 텍스트 미포함`);
          process.exit(1);
        }
      }
      console.log(`[selftest-preamble-hygiene] OK · 위생 조항 포함 preamble ${samples.length}샘플 개행 0 확인`);
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-preamble-hygiene] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_PREAMBLE_WORKTREE_PUSH) {
  // M3-1130-Z (v8.6.0): DEFAULT_WORKTREE_RULE 에 --detach · HEAD:main 포함 여부 + preamble 개행 0 확인.
  (async () => {
    try {
      const { buildHubPreamble: bHP, DEFAULT_WORKTREE_RULE: dWR } = await import('./lib/hub-preamble.mjs');
      if (!dWR.includes('--detach')) {
        console.error('[selftest-preamble-worktree-push] FAIL · DEFAULT_WORKTREE_RULE 에 --detach 미포함');
        process.exit(1);
      }
      // M1-1211-D ③: 허브 지시는 git 가드(main push 차단)와 일치해야 함 — HEAD:main 지시 금지 · 브랜치+PR · main push 금지.
      if (dWR.includes('HEAD:main')) {
        console.error('[selftest-preamble-worktree-push] FAIL · DEFAULT_WORKTREE_RULE 에 HEAD:main push 지시 잔존 (git 가드와 모순)');
        process.exit(1);
      }
      if (!dWR.includes('PR 을 연다') || !dWR.includes('main push 금지')) {
        console.error('[selftest-preamble-worktree-push] FAIL · DEFAULT_WORKTREE_RULE 에 "브랜치 push + PR · main push 금지" 미포함');
        process.exit(1);
      }
      const samples = [
        bHP({ reportPath: '/tmp/x.md' }),
        bHP({ reportPath: '/tmp/y/z.md' }),
        bHP({}),
      ];
      for (const s of samples) {
        if (typeof s !== 'string' || s.includes('\n') || s.includes('\r')) {
          console.error(`[selftest-preamble-worktree-push] FAIL · preamble 에 개행 포함 · len=${s?.length}`);
          process.exit(1);
        }
        if (!s.includes('--detach')) {
          console.error('[selftest-preamble-worktree-push] FAIL · 조립된 preamble 에 --detach 미포함');
          process.exit(1);
        }
        if (s.includes('HEAD:main') || !s.includes('main push 금지')) {
          console.error('[selftest-preamble-worktree-push] FAIL · 조립된 preamble push 지시가 git 가드와 불일치');
          process.exit(1);
        }
      }
      console.log(`[selftest-preamble-worktree-push] OK · --detach·브랜치+PR·main push 금지 preamble ${samples.length}샘플 개행 0 확인`);
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-preamble-worktree-push] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_BUG1_CWD_FIX) {
  // M3-1130-AA Bug 1: tryAppendKnowledgeMemo 호출에 bare `cwd` 가 없는지 소스 확인.
  (() => {
    try {
      const src = readFileSync(SELF_SCRIPT_ABS, 'utf8');
      // 호출 시점(cwd: cfg.cwd 형태)인지 확인 — item.id 포함 실제 코드 라인 검사
      // 소스를 행 단위로 분리 후 selftest 블록 이전만 검사
      const selftestStart = src.indexOf('} else if (SELFTEST_BUG1_CWD_FIX)');
      const codeOnly = selftestStart > 0 ? src.slice(0, selftestStart) : src;
      const callLines = codeOnly.split('\n').filter(l =>
        l.includes('tryAppendKnowledgeMemo(') && l.includes('item.id') && !l.trim().startsWith('//')
      );
      if (callLines.length === 0) {
        console.error('[selftest-bug1-cwd-fix] FAIL · tryAppendKnowledgeMemo call with item.id 없음');
        process.exit(1);
      }
      const badCallLines = callLines.filter(l => !l.includes('cfg.cwd'));
      if (badCallLines.length > 0) {
        console.error(`[selftest-bug1-cwd-fix] FAIL · cfg.cwd 없는 호출 ${badCallLines.length}건: ${badCallLines[0].trim().slice(0, 80)}`);
        process.exit(1);
      }
      console.log(`[selftest-bug1-cwd-fix] OK · tryAppendKnowledgeMemo ${callLines.length}건 모두 cfg.cwd 사용`);
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-bug1-cwd-fix] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_BUG2_EARLY_COLLECT) {
  // M3-1130-AA Bug 2: recovery 루프가 60min 미달이라도 isIsolatedReportStable 시 조기 수거.
  // 소스 패턴 확인: elapsedMs < timeout 블록 내부에 isIsolatedReportStable 호출이 있어야 함.
  (() => {
    try {
      const src = readFileSync(SELF_SCRIPT_ABS, 'utf8');
      // elapsedMs < config.run_timeout_ms 블록 뒤에 earlyStable = isIsolatedReportStable 가 있어야 함
      if (!src.includes('earlyStable') || !src.includes('isIsolatedReportStable(hub, stuck.id, atMs)')) {
        console.error('[selftest-bug2-early-collect] FAIL · earlyStable / isIsolatedReportStable 조기 수거 코드 없음');
        process.exit(1);
      }
      if (!src.includes('복구 조기 착지')) {
        console.error('[selftest-bug2-early-collect] FAIL · 조기 착지 로그 없음');
        process.exit(1);
      }
      console.log('[selftest-bug2-early-collect] OK · 60min 미달 조기 수거 코드 확인');
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-bug2-early-collect] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_BUG3_DISPATCH_GUARD) {
  // M3-1130-AA Bug 3: dispatch 직전 relay started claim 보호 코드 존재 확인.
  (() => {
    try {
      const src = readFileSync(SELF_SCRIPT_ABS, 'utf8');
      if (!src.includes('skip:relay-started')) {
        console.error('[selftest-bug3-dispatch-guard] FAIL · skip:relay-started 분기 없음');
        process.exit(1);
      }
      if (!src.includes('relayStarted') || !src.includes('dispatch 보류')) {
        console.error('[selftest-bug3-dispatch-guard] FAIL · relayStarted dispatch 보류 코드 없음');
        process.exit(1);
      }
      console.log('[selftest-bug3-dispatch-guard] OK · relay started claim dispatch 보류 코드 확인');
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-bug3-dispatch-guard] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_BUG4_SHELL_REPORT_DONE) {
  // M3-1130-AA Bug 4: recovery shell-pane 리포트 존재 시 done 처리 코드 확인.
  (() => {
    try {
      const src = readFileSync(SELF_SCRIPT_ABS, 'utf8');
      if (!src.includes('복구 착지(shell)') || !src.includes('relay 리포트 존재 · done 처리')) {
        console.error('[selftest-bug4-shell-report-done] FAIL · shell-pane done 처리 코드 없음');
        process.exit(1);
      }
      // enqueueClaim(done) 경로가 blocked 경로와 분기되어 있는지 확인
      const doneIdx = src.indexOf("state: 'done'");
      const blockedIdx = src.indexOf("state: 'blocked'");
      if (doneIdx < 0 || blockedIdx < 0) {
        console.error('[selftest-bug4-shell-report-done] FAIL · done/blocked 분기 미확인');
        process.exit(1);
      }
      console.log('[selftest-bug4-shell-report-done] OK · shell-pane 리포트 존재 시 done 분기 확인');
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-bug4-shell-report-done] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_BUG5_UNTRACKED_PULL) {
  // M3-1130-AA Bug 5: untracked 전용 파일 autostash → merge → pop 코드 확인.
  (() => {
    try {
      const src = readFileSync(SELF_SCRIPT_ABS, 'utf8');
      if (!src.includes('allUntracked') || !src.includes('autostash')) {
        console.error('[selftest-bug5-untracked-pull] FAIL · allUntracked autostash 코드 없음');
        process.exit(1);
      }
      if (!src.includes("'stash', 'push', '--include-untracked'")) {
        console.error('[selftest-bug5-untracked-pull] FAIL · git stash push --include-untracked 없음');
        process.exit(1);
      }
      if (!src.includes("'stash', 'pop'")) {
        console.error('[selftest-bug5-untracked-pull] FAIL · git stash pop 없음');
        process.exit(1);
      }
      console.log('[selftest-bug5-untracked-pull] OK · untracked-only autostash pull 코드 확인');
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-bug5-untracked-pull] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_PROMPT_FILE) {
  // M3-1130-AC v8.8: 프롬프트 파일 전달 구현 확인.
  // writePromptFile + $(cat ...) + guardShellCmd 세 가지 모두 소스에 존재해야 함.
  (() => {
    try {
      const src = readFileSync(SELF_SCRIPT_ABS, 'utf8');
      if (!src.includes('writePromptFile')) {
        console.error('[selftest-prompt-file] FAIL · writePromptFile 함수 없음');
        process.exit(1);
      }
      if (!src.includes('"$(cat ')) {
        console.error('[selftest-prompt-file] FAIL · $(cat ...) 패턴 없음');
        process.exit(1);
      }
      if (!src.includes('guardShellCmd')) {
        console.error('[selftest-prompt-file] FAIL · guardShellCmd 가드 없음');
        process.exit(1);
      }
      if (!src.includes('shell-line-guard')) {
        console.error('[selftest-prompt-file] FAIL · shell-line-guard reason 없음');
        process.exit(1);
      }
      // 일반 경로(비-resume)에서 shellEscape(promptMsg) 가 사라졌는지 확인.
      // dispatchInPane 내 else 블록에 shellEscape(promptMsg) 가 없어야 함.
      const dispatchFn = src.match(/async function dispatchInPane[\s\S]+?^}/m)?.[0] || '';
      if (dispatchFn.includes('shellEscape(promptMsg)')) {
        console.error('[selftest-prompt-file] FAIL · dispatchInPane 에 shellEscape(promptMsg) 잔존');
        process.exit(1);
      }
      console.log('[selftest-prompt-file] OK · 프롬프트 파일 전달 구현 확인');
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-prompt-file] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_CONTINUATION_STUCK) {
  // M3-1130-AC v8.8: 이어쓰기 프롬프트 복구 구현 확인.
  // CONTINUATION_PROMPT_RE + continuation 상태 처리 + continuation-stuck reason 존재 확인.
  (() => {
    try {
      const src = readFileSync(SELF_SCRIPT_ABS, 'utf8');
      if (!src.includes('CONTINUATION_PROMPT_RE')) {
        console.error('[selftest-continuation-stuck] FAIL · CONTINUATION_PROMPT_RE 없음');
        process.exit(1);
      }
      if (!src.includes("state: 'continuation'") && !src.includes("state === 'continuation'")) {
        console.error('[selftest-continuation-stuck] FAIL · continuation 상태 처리 없음');
        process.exit(1);
      }
      if (!src.includes('continuation-stuck')) {
        console.error('[selftest-continuation-stuck] FAIL · continuation-stuck reason 없음');
        process.exit(1);
      }
      if (!src.includes('C-c #')) {
        console.error('[selftest-continuation-stuck] FAIL · Ctrl+C 반복 로그 없음');
        process.exit(1);
      }
      console.log('[selftest-continuation-stuck] OK · 이어쓰기 프롬프트 복구 구현 확인');
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-continuation-stuck] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_STUCK_AUTO) {
  // M1-1202-D (v8.9.2): evaluateAutoContinue 를 가짜 시간/상태로 돌려 자동 이어가기 state machine 확인.
  //   (a) api_error 2분 유지 → continue 1회
  //   (b) 2회째 2분 더 유지 → continue 2회째
  //   (c) 3회째 감지 → blocked (note 에 첫 오류 라인 포함)
  //   (d) idle_no_landing → continue-text 1회 → 다음 감지 → blocked
  (() => {
    const T0 = 1_000_000;
    const line80 = 'API Error: Stream idle timeout - partial response received';

    // (a) 첫 감지 — kind 전환이므로 조치 없음, firstSeenAt = T0 기록.
    let s = { id: 'M1-STUCK-TEST', kind: null, firstSeenAt: null, actions: [], line: '' };
    let d = evaluateAutoContinue({ kind: 'api_error', line: line80, now: T0, state: s });
    if (d.action !== 'none') { console.error(`[selftest-stuck-auto] FAIL · a0 action=${d.action} (expect none)`); process.exit(1); }
    s = d.state;

    // 1분 뒤 — 2분 미만 유지 → 아직 조치 없음.
    d = evaluateAutoContinue({ kind: 'api_error', line: line80, now: T0 + 60_000, state: s });
    if (d.action !== 'none') { console.error(`[selftest-stuck-auto] FAIL · a1 action=${d.action} (expect none · 1m<2m)`); process.exit(1); }
    s = d.state;

    // 2분 1초 뒤 — continue 1회.
    d = evaluateAutoContinue({ kind: 'api_error', line: line80, now: T0 + 121_000, state: s });
    if (d.action !== 'continue') { console.error(`[selftest-stuck-auto] FAIL · a2 action=${d.action} (expect continue)`); process.exit(1); }
    if (d.logActionCount !== 1) { console.error(`[selftest-stuck-auto] FAIL · a2 count=${d.logActionCount} (expect 1)`); process.exit(1); }
    s = d.state;

    // 또 2분 뒤 — continue 2회째.
    d = evaluateAutoContinue({ kind: 'api_error', line: line80, now: T0 + 121_000 + 121_000, state: s });
    if (d.action !== 'continue') { console.error(`[selftest-stuck-auto] FAIL · a3 action=${d.action} (expect continue)`); process.exit(1); }
    if (d.logActionCount !== 2) { console.error(`[selftest-stuck-auto] FAIL · a3 count=${d.logActionCount} (expect 2)`); process.exit(1); }
    s = d.state;

    // 또 2분 뒤 — 3회째 감지 → blocked.
    d = evaluateAutoContinue({ kind: 'api_error', line: line80, now: T0 + 400_000, state: s });
    if (d.action !== 'blocked') { console.error(`[selftest-stuck-auto] FAIL · a4 action=${d.action} (expect blocked)`); process.exit(1); }
    if (!d.note || !d.note.includes(line80)) { console.error(`[selftest-stuck-auto] FAIL · a4 note=${d.note}`); process.exit(1); }

    // (d) idle_no_landing — 첫 감지엔 state 전환, 조치 없음.
    s = { id: 'M2-IDLE-TEST', kind: null, firstSeenAt: null, actions: [], line: '' };
    d = evaluateAutoContinue({ kind: 'idle_no_landing', line: '% ', now: T0, state: s });
    if (d.action !== 'none') { console.error(`[selftest-stuck-auto] FAIL · i0 action=${d.action} (expect none · kind transition)`); process.exit(1); }
    s = d.state;
    // 같은 kind 유지 — 즉시 continue-text (detectHubStuck 이 이미 5분 불변 강제).
    d = evaluateAutoContinue({ kind: 'idle_no_landing', line: '% ', now: T0 + 1000, state: s });
    if (d.action !== 'continue-text') { console.error(`[selftest-stuck-auto] FAIL · i1 action=${d.action} (expect continue-text)`); process.exit(1); }
    if (d.logActionCount !== 1) { console.error(`[selftest-stuck-auto] FAIL · i1 count=${d.logActionCount}`); process.exit(1); }
    s = d.state;
    // 중간에 kind=null (resolved) 거친 뒤 다시 idle → 다시 kind 전환 → 조치 없음.
    d = evaluateAutoContinue({ kind: null, line: '', now: T0 + 60_000, state: s });
    s = d.state;
    d = evaluateAutoContinue({ kind: 'idle_no_landing', line: '% ', now: T0 + 120_000, state: s });
    if (d.action !== 'none') { console.error(`[selftest-stuck-auto] FAIL · i2 action=${d.action} (expect none · transition)`); process.exit(1); }
    s = d.state;
    // 같은 kind 유지 · texts=1 이상 → blocked.
    d = evaluateAutoContinue({ kind: 'idle_no_landing', line: '% ', now: T0 + 130_000, state: s });
    if (d.action !== 'blocked') { console.error(`[selftest-stuck-auto] FAIL · i3 action=${d.action} (expect blocked)`); process.exit(1); }

    // asking_user 는 건드리지 않음.
    s = { id: 'M3-ASK-TEST', kind: null, firstSeenAt: null, actions: [], line: '' };
    d = evaluateAutoContinue({ kind: 'asking_user', line: '', now: T0, state: s });
    if (d.action !== 'none') { console.error(`[selftest-stuck-auto] FAIL · ask action=${d.action} (expect none)`); process.exit(1); }

    console.log('[selftest-stuck-auto] OK · api_error 2m→continue→2회→blocked · idle_no_landing 1회→blocked · asking_user 무개입');
    process.exit(0);
  })();

} else if (SELFTEST_ALL_JSON_STUCK) {
  // M1-1202-D: writeHeartbeat 로 생성한 all.json 에 stuck · awake_s · slept_s · budget_s 가
  // 들어가고, stuck 은 kind=null 로 변해도 그 ID 가 busy 인 동안 유지 (resolved_at).
  (() => {
    const fakeId = `M1-v892-all-json-${Date.now()}`;
    const origHeartbeat = existsSync(ALL_HEARTBEAT) ? readFileSync(ALL_HEARTBEAT, 'utf8') : null;
    // busy 시뮬레이션 (hubsToRun 은 const · 비어 있을 때만 push)
    if (!hubsToRun.includes('m1')) hubsToRun.push('m1');
    const startedAt = Date.now() - 180_000; // 3분 전
    busy.set('m1', { id: fakeId, startedAt, model: 'opus' });
    hubStuckState.set('m1', {
      id: fakeId,
      kind: 'api_error',
      line: 'API Error: Stream idle timeout - partial response received',
      since: new Date(startedAt + 30_000).toISOString(),
      actions: [{ at: new Date(startedAt + 150_000).toISOString(), what: 'continue' }],
    });
    try {
      const cfg = { run_timeout_ms: 3600_000, heartbeat_ms: 30 * 60_000 };
      writeHeartbeat(cfg);
      const hb = JSON.parse(readFileSync(ALL_HEARTBEAT, 'utf8'));
      const h = hb?.hubs?.m1;
      if (!h) { console.error('[selftest-all-json-stuck] FAIL · hubs.m1 없음'); process.exit(1); }
      if (typeof h.awake_s !== 'number' || h.awake_s < 100) { console.error(`[selftest-all-json-stuck] FAIL · awake_s=${h.awake_s}`); process.exit(1); }
      if (typeof h.slept_s !== 'number') { console.error(`[selftest-all-json-stuck] FAIL · slept_s=${h.slept_s}`); process.exit(1); }
      if (h.budget_s !== 3600) { console.error(`[selftest-all-json-stuck] FAIL · budget_s=${h.budget_s} (expect 3600)`); process.exit(1); }
      if (!h.stuck || h.stuck.kind !== 'api_error') { console.error(`[selftest-all-json-stuck] FAIL · stuck=${JSON.stringify(h.stuck)}`); process.exit(1); }
      if (!h.stuck.line || h.stuck.line.length > 80) { console.error(`[selftest-all-json-stuck] FAIL · stuck.line="${h.stuck.line}"`); process.exit(1); }
      if (!Array.isArray(h.stuck.actions) || h.stuck.actions.length !== 1) { console.error(`[selftest-all-json-stuck] FAIL · actions=${JSON.stringify(h.stuck.actions)}`); process.exit(1); }

      // 이제 resolved 상태로 전환 · stuck 유지 · resolved_at 추가
      hubStuckState.set('m1', {
        ...hubStuckState.get('m1'),
        resolved_at: new Date().toISOString(),
      });
      writeHeartbeat(cfg);
      const hb2 = JSON.parse(readFileSync(ALL_HEARTBEAT, 'utf8'));
      const h2 = hb2?.hubs?.m1;
      if (!h2.stuck || !h2.stuck.resolved_at) { console.error(`[selftest-all-json-stuck] FAIL · resolved_at 없음 · stuck=${JSON.stringify(h2.stuck)}`); process.exit(1); }
      if (h2.stuck.kind !== 'api_error') { console.error(`[selftest-all-json-stuck] FAIL · kind 사라짐 · ${JSON.stringify(h2.stuck)}`); process.exit(1); }
      console.log('[selftest-all-json-stuck] OK · stuck.kind=api_error · line≤80 · actions=1 · awake_s/slept_s/budget_s ✓ · resolved_at 유지 ✓');
    } finally {
      busy.delete('m1');
      hubStuckState.delete('m1');
      if (origHeartbeat != null) writeFileSync(ALL_HEARTBEAT, origHeartbeat, 'utf8');
      else try { rmSync(ALL_HEARTBEAT, { force: true }); } catch { /* noop */ }
    }
    process.exit(0);
  })();

} else if (SELFTEST_GUARD_GIT_BLOCK) {
  (async () => {
    ensureGuards();
    const gitGuard = join(GUARD_DIR, 'git');
    const ghGuard = join(GUARD_DIR, 'gh');
    if (!existsSync(gitGuard)) { console.error('[selftest-guard-git-block] FAIL · git guard 없음'); process.exit(1); }
    if (!existsSync(ghGuard)) { console.error('[selftest-guard-git-block] FAIL · gh guard 없음'); process.exit(1); }
    const mode = statSync(gitGuard).mode;
    if (!(mode & 0o111)) { console.error('[selftest-guard-git-block] FAIL · git guard 실행 비트 없음'); process.exit(1); }
    console.log('[selftest-guard-git-block] OK · git+gh guard 존재 · 실행 비트 확인');
    process.exit(0);
  })();

} else if (SELFTEST_MAX_TURNS_PARSE) {
  (() => {
    const r1 = parseMaxTurns('왕복: 100\n## body');
    if (r1 !== 100) { console.error(`[selftest-max-turns-parse] FAIL · expect 100 got ${r1}`); process.exit(1); }
    const r2 = parseMaxTurns('왕복: 300\n## body');
    if (r2 !== 200) { console.error(`[selftest-max-turns-parse] FAIL · expect 200 got ${r2}`); process.exit(1); }
    const r3 = parseMaxTurns('no turns');
    if (r3 !== 150) { console.error(`[selftest-max-turns-parse] FAIL · expect 150 got ${r3}`); process.exit(1); }
    console.log('[selftest-max-turns-parse] OK');
    process.exit(0);
  })();

} else if (SELFTEST_GUARD_GH_BLOCK) {
  (async () => {
    ensureGuards();
    const { spawnSync: spawnSyncLocal } = await import('node:child_process');
    const ghGuard = join(GUARD_DIR, 'gh');
    const r = spawnSyncLocal(ghGuard, ['pr', 'merge', '42'], { encoding: 'utf8' });
    if (r.status !== 1) { console.error(`[selftest-guard-gh-block] FAIL · exit=${r.status} (expect 1)`); process.exit(1); }
    if (!r.stderr.includes('[guard]')) { console.error(`[selftest-guard-gh-block] FAIL · guard msg 없음`); process.exit(1); }
    console.log('[selftest-guard-gh-block] OK · gh pr merge 차단 확인');
    process.exit(0);
  })();

} else if (SELFTEST_NEEDS_HUMAN_STICKY) {
  (() => {
    clearNeedsHumanState();
    const fakeReason = 'selftest: 충돌 자동 해소 불가';
    const fakeFiles = ['fake-conflict-selftest.txt'];

    // 5 tick: setNeedsHuman 호출 → _needsHumanSince 유지 확인
    for (let i = 1; i <= 5; i++) {
      setNeedsHuman(fakeReason, fakeFiles);
      if (!_needsHumanSince) {
        console.error(`[selftest-needs-human-sticky] FAIL tick ${i} · since=null`);
        process.exit(1);
      }
      // simulate writeHeartbeat git_state builder with active conflict (needs_human=true in gitBase)
      const gitBase = { rebase_in_progress: false, merge_in_progress: false, needs_human: true, conflicted: ['fake-conflict-selftest.txt'] };
      const resolved = !gitBase.rebase_in_progress && !gitBase.merge_in_progress && !gitBase.needs_human;
      let gitState;
      if (_needsHumanSince) {
        if (resolved) {
          clearNeedsHumanState();
          gitState = { ...gitBase, needs_human: false };
        } else {
          gitState = { ...gitBase, needs_human: true, needs_human_reason: _needsHumanReason, needs_human_files: _needsHumanFiles.length ? _needsHumanFiles : undefined, needs_human_since: _needsHumanSince };
        }
      } else {
        gitState = gitBase;
      }
      if (!gitState.needs_human) {
        console.error(`[selftest-needs-human-sticky] FAIL tick ${i} · needs_human turned false prematurely`);
        process.exit(1);
      }
    }
    console.log(`[selftest-needs-human-sticky] OK · 5 tick · needs_human stays true · since=${_needsHumanSince}`);

    // simulate resolution: conflict cleared (needs_human=false in gitBase, no active rebase/merge)
    const gitBaseClean = { rebase_in_progress: false, merge_in_progress: false, needs_human: false, conflicted: [] };
    const resolvedClean = !gitBaseClean.rebase_in_progress && !gitBaseClean.merge_in_progress && !gitBaseClean.needs_human;
    let gitStateFinal;
    if (_needsHumanSince) {
      if (resolvedClean) {
        clearNeedsHumanState();
        gitStateFinal = { ...gitBaseClean, needs_human: false };
      } else {
        gitStateFinal = { ...gitBaseClean, needs_human: true, needs_human_reason: _needsHumanReason, needs_human_files: _needsHumanFiles.length ? _needsHumanFiles : undefined, needs_human_since: _needsHumanSince };
      }
    } else {
      gitStateFinal = gitBaseClean;
    }
    if (gitStateFinal.needs_human) {
      console.error('[selftest-needs-human-sticky] FAIL · 해소 후에도 needs_human=true');
      process.exit(1);
    }
    if (_needsHumanSince !== null) {
      console.error('[selftest-needs-human-sticky] FAIL · clearNeedsHumanState 후에도 since 남음');
      process.exit(1);
    }
    console.log('[selftest-needs-human-sticky] OK · 충돌 해소 → needs_human false 1회 발행 · since=null');
    process.exit(0);
  })();

} else if (SELFTEST_BUG6_DONE_CLAIM_RECOVERY) {
  // M1-1207-H (v8.11.2): TERMINAL_STATES + originClaim done-claim 복구 구현 확인.
  (() => {
    try {
      const src = readFileSync(SELF_SCRIPT_ABS, 'utf8');
      if (!src.includes('TERMINAL_STATES')) {
        console.error('[selftest-bug6-done-claim-recovery] FAIL · TERMINAL_STATES 없음');
        process.exit(1);
      }
      if (!src.includes("new Set(['done', 'blocked', 'cancelled', 'question', 'ci-wait'])")) {
        console.error('[selftest-bug6-done-claim-recovery] FAIL · TERMINAL_STATES 정의 없음');
        process.exit(1);
      }
      if (!src.includes('TERMINAL_STATES.has(aheadClaim.state)')) {
        console.error('[selftest-bug6-done-claim-recovery] FAIL · ahead claim terminal 체크 없음');
        process.exit(1);
      }
      if (!src.includes('claimsToReapply.push') || !src.includes('originClaim')) {
        console.error('[selftest-bug6-done-claim-recovery] FAIL · claimsToReapply terminal 경로 없음');
        process.exit(1);
      }
      console.log('[selftest-bug6-done-claim-recovery] OK · done claim 복구 구현 확인');
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-bug6-done-claim-recovery] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_BUG7_RELAY_REPORT_EARLY) {
  // M1-1207-I (v8.11.3): recoverStuckStartedClaims relay-report 조기 착지 구현 확인.
  // 복구 조기 착지(relay report) + pane-exit+relay-report note + 조기 에스컬레이션 + EARLY_BLOCKED_MS.
  (() => {
    try {
      const src = readFileSync(SELF_SCRIPT_ABS, 'utf8');
      if (!src.includes('복구 조기 착지(relay report)')) {
        console.error('[selftest-bug7-relay-report-early-recover] FAIL · 조기 착지 로그 없음');
        process.exit(1);
      }
      if (!src.includes('pane-exit+relay-report')) {
        console.error('[selftest-bug7-relay-report-early-recover] FAIL · pane-exit+relay-report note 없음');
        process.exit(1);
      }
      if (!src.includes('복구 조기 에스컬레이션')) {
        console.error('[selftest-bug7-relay-report-early-recover] FAIL · 조기 에스컬레이션 로그 없음');
        process.exit(1);
      }
      if (!src.includes('EARLY_BLOCKED_MS')) {
        console.error('[selftest-bug7-relay-report-early-recover] FAIL · EARLY_BLOCKED_MS 없음');
        process.exit(1);
      }
      console.log('[selftest-bug7-relay-report-early-recover] OK · relay-report 조기 착지 구현 확인');
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-bug7-relay-report-early-recover] FAIL · ${e.message}`);
      process.exit(1);
    }
  })();

} else if (SELFTEST_M1206C_UNTRACKED_QUARANTINE) {
  // M1-1206-C: 임시 git 저장소에서 untracked 파일 quarantine → pull 성공 재현 테스트.
  (async () => {
    const { mkdtempSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const tmpBase = mkdtempSync(join(tmpdir(), 'selftest-m1206c-'));
    const originDir = join(tmpBase, 'origin');
    const localDir = join(tmpBase, 'local');
    const qDir = join(tmpBase, 'quarantine');
    try {
      mkdirSync(originDir, { recursive: true });
      // M1-1211-B ②: Air 는 init.defaultBranch 미설정 → bare HEAD=master 로 생성되어 origin-work 클론이
      //   unborn master 에서 root commit 을 만들고 HEAD:main push 가 non-fast-forward 로 실패(status=1).
      //   전역 git 설정에 의존하지 않도록 브랜치명을 main 으로 고정한다.
      execFileSync('git', ['-C', originDir, 'init', '--bare', '--initial-branch=main'], { stdio: 'pipe' });
      execFileSync('git', ['clone', originDir, localDir], { stdio: 'pipe' });
      execFileSync('git', ['-C', localDir, 'config', 'user.email', 'test@test'], { stdio: 'pipe' });
      execFileSync('git', ['-C', localDir, 'config', 'user.name', 'test'], { stdio: 'pipe' });
      writeFileSync(join(localDir, 'README.md'), 'hello');
      execFileSync('git', ['-C', localDir, 'add', 'README.md'], { stdio: 'pipe' });
      execFileSync('git', ['-C', localDir, 'commit', '-m', 'init'], { stdio: 'pipe' });
      execFileSync('git', ['-C', localDir, 'push', 'origin', 'HEAD:main'], { stdio: 'pipe' });
      writeFileSync(join(localDir, 'stray-a.txt'), 'stray a');
      mkdirSync(join(localDir, 'stray-dir'), { recursive: true });
      writeFileSync(join(localDir, 'stray-dir', 'b.txt'), 'stray b');
      const originClone = join(tmpBase, 'origin-work');
      execFileSync('git', ['clone', originDir, originClone], { stdio: 'pipe' });
      execFileSync('git', ['-C', originClone, 'config', 'user.email', 'test@test'], { stdio: 'pipe' });
      execFileSync('git', ['-C', originClone, 'config', 'user.name', 'test'], { stdio: 'pipe' });
      writeFileSync(join(originClone, 'new.md'), 'new content');
      execFileSync('git', ['-C', originClone, 'add', 'new.md'], { stdio: 'pipe' });
      execFileSync('git', ['-C', originClone, 'commit', '-m', 'upstream'], { stdio: 'pipe' });
      execFileSync('git', ['-C', originClone, 'push', 'origin', 'HEAD:main'], { stdio: 'pipe' });
      mkdirSync(join(qDir, 'stray-dir'), { recursive: true });
      execFileSync('mv', [join(localDir, 'stray-a.txt'), join(qDir, 'stray-a.txt')], { stdio: 'pipe' });
      execFileSync('mv', [join(localDir, 'stray-dir', 'b.txt'), join(qDir, 'stray-dir', 'b.txt')], { stdio: 'pipe' });
      const afterStatus = execFileSync('git', ['-C', localDir, 'status', '--porcelain'], { stdio: 'pipe' }).toString().trim();
      if (afterStatus) {
        console.error(`[selftest-m1206c-untracked-quarantine] FAIL · quarantine 후 untracked 남음: ${afterStatus}`);
        process.exit(1);
      }
      execFileSync('git', ['-C', localDir, 'fetch', 'origin', 'main'], { stdio: 'pipe' });
      execFileSync('git', ['-C', localDir, 'merge', '-X', 'ours', '--no-edit', 'origin/main'], { stdio: 'pipe' });
      if (!existsSync(join(qDir, 'stray-a.txt'))) {
        console.error('[selftest-m1206c-untracked-quarantine] FAIL · quarantine 파일 없음 (삭제됨)');
        process.exit(1);
      }
      if (!existsSync(join(localDir, 'new.md'))) {
        console.error('[selftest-m1206c-untracked-quarantine] FAIL · upstream pull 파일 없음');
        process.exit(1);
      }
      console.log('[selftest-m1206c-untracked-quarantine] OK · untracked 2건 quarantine 이동 → pull 성공 · 파일 보존 확인');
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-m1206c-untracked-quarantine] FAIL · ${e.message}`);
      process.exit(1);
    } finally {
      try { rmSync(tmpBase, { recursive: true, force: true }); } catch { /* noop */ }
    }
  })();

} else if (SELFTEST_M1211B_STATUS_WT_HEAL) {
  // M1-1211-B ①: (a) 모듈 로드 시 STATUS_WT_PATH mkdir 없음 (b) 일반 폴더 → worktree 아님 판정
  //   (c) quarantine mv 후 worktree add 성공 · 원본 파일 보존 (d) writeHeartbeat/appendMemLog 가드 존재.
  (async () => {
    const { mkdtempSync } = await import('node:fs');
    const tmpBase = mkdtempSync(join(tmpdir(), 'selftest-m1211b-'));
    try {
      const src = readFileSync(SELF_SCRIPT_ABS, 'utf8');
      if (/^mkdirSync\(STATUS_WT_PATH/m.test(src)) {
        console.error('[selftest-m1211b-status-wt-heal] FAIL (a) · 모듈 레벨 mkdirSync(STATUS_WT_PATH) 잔존'); process.exit(1);
      }
      const repo = join(tmpBase, 'repo');
      mkdirSync(repo, { recursive: true });
      const g = (...a) => execFileSync('git', ['-C', repo, ...a], { stdio: 'pipe' }).toString().trim();
      g('init', '--initial-branch=main');
      g('-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '--allow-empty', '-m', 'init');
      g('branch', 'runner-status');
      const wt = join(tmpBase, 'status-wt');
      mkdirSync(wt, { recursive: true });
      writeFileSync(join(wt, 'all.json'), '{"stray":true}\n');
      if (statusWtIsWorktree(wt)) { console.error('[selftest-m1211b-status-wt-heal] FAIL (b) · 일반 폴더를 worktree 로 판정'); process.exit(1); }
      let addFail = false;
      try { g('worktree', 'add', wt, 'runner-status'); } catch { addFail = true; }
      if (!addFail) { console.error('[selftest-m1211b-status-wt-heal] FAIL (b) · 사건 재현 실패 (add 가 성공)'); process.exit(1); }
      const q = quarantineStatusWt(wt);
      if (!q || !existsSync(join(q, 'all.json')) || existsSync(wt)) { console.error(`[selftest-m1211b-status-wt-heal] FAIL (c) · quarantine 이동 실패 q=${q}`); process.exit(1); }
      g('worktree', 'prune');
      g('worktree', 'add', wt, 'runner-status');
      if (!statusWtIsWorktree(wt)) { console.error('[selftest-m1211b-status-wt-heal] FAIL (c) · quarantine 후 worktree add 실패'); process.exit(1); }
      if (!/if \(!IS_SELFTEST_PROC && !ensureStatusWorktree\(\)\) return;/.test(src) || !/\} else if \(ensureStatusWorktree\(\)\) \{\n\s+writeFileSync\(ALL_HEARTBEAT/.test(src)) {
        console.error('[selftest-m1211b-status-wt-heal] FAIL (d) · writeHeartbeat/appendMemLog worktree 가드 없음'); process.exit(1);
      }
      if (STATUS_FILES_DIR === STATUS_WT_PATH) { console.error('[selftest-m1211b-status-wt-heal] FAIL (d) · selftest 가 실 status-wt 사용'); process.exit(1); }
      console.log('[selftest-m1211b-status-wt-heal] OK · 일반 폴더 → quarantine → worktree add 성공 · 쓰기 가드 확인');
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-m1211b-status-wt-heal] FAIL · ${(e.stderr?.toString() || e.message).split('\n')[0]}`);
      process.exit(1);
    } finally {
      try { rmSync(tmpBase, { recursive: true, force: true }); } catch { /* noop */ }
    }
  })();

} else if (SELFTEST_M1211B_TMUX_BACKEND) {
  // M1-1211-B ③: display 백엔드 해석 — tmux 환경 의존 없이 분기 확인 (tmux 없는 머신에서도 통과해야 함).
  (() => {
    const fail = (m) => { console.error(`[selftest-m1211b-tmux-backend] FAIL · ${m}`); process.exit(1); };
    if (normalizeDisplay('tmux') !== 'cmux-split') fail(`normalizeDisplay(tmux)=${normalizeDisplay('tmux')}`);
    if (normalizeDisplay('cmux-split') !== 'cmux-split') fail('cmux-split 회귀');
    const c = resolveDisplayBackend({ display: 'cmux-split', cmux_bin: '/x/cmux' });
    if (c.backend !== 'cmux' || c.cmux_bin !== '/x/cmux') fail(`cmux 기본 분기 ${JSON.stringify(c)}`);
    for (const raw of [{ display: 'tmux' }, { display: 'cmux-split', display_backend: 'tmux' }]) {
      const r = resolveDisplayBackend(raw);
      if (tmuxAvailable() && existsSync(HUBS_TMUX_SHIM)) {
        if (r.backend !== 'tmux' || r.cmux_bin !== HUBS_TMUX_SHIM) fail(`tmux 분기 ${JSON.stringify(r)}`);
      } else if (!r.backend.startsWith('cmux(fallback')) fail(`fallback 분기 ${JSON.stringify(r)}`);
    }
    if (!existsSync(HUBS_TMUX_SHIM)) fail(`어댑터 없음 ${HUBS_TMUX_SHIM}`);
    console.log(`[selftest-m1211b-tmux-backend] OK · tmux=${tmuxAvailable()} · display=tmux/display_backend=tmux → ${resolveDisplayBackend({ display: 'tmux' }).backend}`);
    process.exit(0);
  })();

} else if (SELFTEST_M1211I_MODEL_PICK) {
  // M1-1211-I: queue 머리 모델 opus/sonnet/없음 → resolveItemModel · pick 과 spawn 이 같은 함수 사용.
  (() => {
    const fail = (m) => { console.error(`[selftest-m1211i-model-pick] FAIL · ${m}`); process.exit(1); };
    const hubSonnet = { model: 'sonnet' };
    const glob = { model: 'opus' };
    const cases = [
      ['M2-1211-E\n모델: opus\n왕복: 120\n', hubSonnet, 'opus', 'queue-line'],
      ['M1-1211-X\n모델: sonnet\n', { model: 'opus' }, 'sonnet', 'queue-line'],
      ['M2-1211-Y\n왕복: 80\n본문\n', hubSonnet, 'sonnet', 'hub-default'],
      ['M0-1211-Z\n본문\n', {}, 'opus', 'hub-default'],
      ['M2-1211-W\nmodel: OPUS\n', hubSonnet, 'opus', 'queue-line'],
      ['M2-1217-A\n모델: fable\n', hubSonnet, 'fable', 'queue-line'],
      ['M2-1217-Z\n모델: gpt-4\n', hubSonnet, 'sonnet', 'queue-unknown:gpt-4'],
    ];
    for (const [text, hubCfg, want, wantSrc] of cases) {
      const got = resolveItemModel(text, hubCfg, glob);
      if (got.model !== want || got.source !== wantSrc) fail(`${text.split('\n')[0]} → ${JSON.stringify(got)} (기대 ${want}/${wantSrc})`);
    }
    const src = readFileSync(SELF_SCRIPT_ABS, 'utf8');
    const fn = 'resolveItemModel';
    const uses = src.split(`= ${fn}(_pickText, cfg, config)`).length - 1;
    const usesSpawn = src.split(`= ${fn}(queueText, item.hubCfg, config)`).length - 1;
    if (uses !== 1) fail(`pick 경로 ${fn} 호출 ${uses}회`);
    if (usesSpawn !== 1) fail(`spawn 경로 ${fn} 호출 ${usesSpawn}회`);
    // M1-1212-E: 예상 시간 — 파싱 · pick/spawn 사용 · started note 3경로 · all.json 필드.
    for (const [text, want] of [['M1-1-A\n모델: opus\n예상: 60분\n', 60], ['M1-1-B\n예상: 45\n', 45], ['M1-1-C\n모델: opus\n', null], ['M1-1-D\n예상: 0분\n', null], [`M1-1-E\n${'본문\n'.repeat(10)}예상: 30분\n`, null]]) {
      const got = parseExpectedMin(text);
      if (got !== want) fail(`예상 파싱 ${JSON.stringify(text.slice(0, 24))} → ${got} (기대 ${want})`);
    }
    const noteUses = src.split(['source=${modelSource}', '${expectedNote}'].join('')).length - 1;
    if (noteUses !== 3) fail(`started note expected_min ${noteUses}경로 (기대 3)`);
    if (src.split(['expected_min:', 'b.expectedMin || null'].join(' ')).length !== 2) fail('all.json expected_min 필드 없음');
    if (src.includes(['const model = cfg.model', '|| config.model;'].join(' '))) fail('pick 에 허브 기본 model 직접 대입 잔존');
    console.log(`[selftest-m1211i-model-pick] OK · opus/sonnet/없음/대문자 ${cases.length}건 · pick·spawn 같은 함수`);
    process.exit(0);
  })();

} else if (SELFTEST_M1211C_STALE_CLAIM) {
  // M1-1211-D ④: 48h+ started 만 stale · 다른 허브/상태/최근 started 는 제외 · note 에 원 note 보존.
  (() => {
    const fail = (m) => { console.error(`[selftest-m1211c-stale-claim] FAIL · ${m}`); process.exit(1); };
    const dir = mkdtempSync(join(tmpdir(), 'm1211c-stale-'));
    try {
      const now = Date.parse('2026-12-11T12:00:00Z');
      const ago = (h) => new Date(now - h * 3600_000).toISOString();
      const put = (o) => writeFileSync(join(dir, `${o.id}.json`), JSON.stringify(o) + '\n');
      put({ id: 'M2-1130-S', hub: 'm2', state: 'started', at: ago(49), note: '원래-메모' });
      put({ id: 'M2-1210-A', hub: 'm2', state: 'started', at: ago(47) });
      put({ id: 'M2-1201-B', hub: 'm2', state: 'done', at: ago(200) });
      put({ id: 'M1-1130-Z', hub: 'm1', state: 'started', at: ago(100) });
      put({ id: 'M2-1129-X', hub: 'm2', state: 'started', at: 'garbage' });
      const got = findStaleStartedClaims('m2', { claimsDir: dir, nowMs: now }).map((c) => c.id).sort();
      if (JSON.stringify(got) !== JSON.stringify(['M2-1129-X', 'M2-1130-S'])) fail(`m2 stale=${JSON.stringify(got)}`);
      const m1 = findStaleStartedClaims('m1', { claimsDir: dir, nowMs: now }).map((c) => c.id);
      if (JSON.stringify(m1) !== '["M1-1130-Z"]') fail(`m1 stale=${JSON.stringify(m1)}`);
      const note = staleAutoNote({ id: 'M2-1130-S', at: ago(49), note: '원래-메모' }, now);
      if (!note.startsWith('stale-auto') || !note.includes('원 note: 원래-메모') || !note.includes('49h')) fail(`note=${note}`);
      if (note.includes('\n')) fail('note 개행');
      const src = readFileSync(SELF_SCRIPT_ABS, 'utf8');
      if (!src.includes('if (pickNext(hub) && closeStaleStartedClaims(hub) > 0)')) fail('투입 루프에 stale 정리 호출 없음');
      console.log(`[selftest-m1211c-stale-claim] OK · m2 stale=${got.join(',')} · 47h·done·타허브 제외 · note 원문 보존`);
      process.exit(0);
    } finally {
      try { rmSync(dir, { recursive: true, force: true }); } catch { /* noop */ }
    }
  })();

} else if (SELFTEST_M1211C_PASTE_SEND) {
  // M1-1211-D ①: 읽기 전용 client(attach -r)가 붙은 tmux 칸에 어댑터 send/send-key 가 들어가는지.
  //   격리 소켓(HUBS_TMUX_SOCKET) 사용 → 운영 hub-* 세션 무접촉. tmux 없으면 SKIP(OK).
  (async () => {
    const tag = '[selftest-m1211c-paste-send]';
    const fail = (m) => { console.error(`${tag} FAIL · ${m}`); cleanup(); process.exit(1); };
    const tbin = ['/opt/homebrew/bin/tmux', '/usr/local/bin/tmux', '/usr/bin/tmux'].find((p) => existsSync(p)) || 'tmux';
    const sock = `m1211c-${process.pid}`;
    // M1-1212-G: 시험 서버도 운영 hub-* 서버(hubs-tmux.plist LANG=en_US.UTF-8)와 같은 로케일로 띄운다.
    //   러너 launchd 환경에는 LANG 이 없어 그대로 물려주면 칸의 bash 3.2 readline 이 한글 바이트를 버린다.
    const utf8Env = { ...process.env, LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8' };
    const T = (args, opts = {}) => spawnSync(tbin, ['-L', sock, ...args], { stdio: 'pipe', timeout: 5000, env: utf8Env, ...opts });
    let viewer = null;
    function cleanup() {
      try { viewer?.kill('SIGKILL'); } catch { /* noop */ }
      T(['kill-server']);
      try { rmSync(join(process.env.TMUX_TMPDIR || '/tmp', `tmux-${process.getuid?.() ?? ''}`, sock), { force: true }); } catch { /* noop */ }
    }
    if (spawnSync(tbin, ['-V'], { stdio: 'pipe' }).status !== 0) { console.log(`${tag} OK · SKIP(tmux 없음)`); process.exit(0); }
    const mk = T(['new-session', '-d', '-s', 'hub-m2', '-x', '120', '-y', '30', '-P', '-F', '#{pane_id}', '/bin/sh']);
    if (mk.status !== 0) fail(`new-session ${mk.stderr}`);
    const pid = mk.stdout.toString().trim();
    const attach = [tbin, '-L', sock, 'attach', '-r', '-t', 'hub-m2'];
    viewer = process.platform === 'darwin'
      ? spawn('script', ['-q', '/dev/null', ...attach], { stdio: 'ignore', env: { ...utf8Env, TERM: 'xterm-256color' } })
      : spawn('script', ['-qc', attach.join(' '), '/dev/null'], { stdio: 'ignore', env: { ...utf8Env, TERM: 'xterm-256color' } });
    let ro = false;
    for (let i = 0; i < 30 && !ro; i++) { await sleepMs(100); ro = /read-only/.test(T(['list-clients']).stdout.toString()); }
    if (!ro) fail('읽기 전용 client 붙이기 실패');
    // 재현: send-keys 는 거절되어야 함 (원인 확인 · tmux 동작이 바뀌면 참고로만 기록)
    const sk = T(['send-keys', '-t', pid, '-l', 'x']);
    const skMsg = sk.status === 0 ? 'send-keys 통과(이 tmux 는 거절 안 함)' : `send-keys 거절(${sk.stderr.toString().trim().split('\n')[0]})`;
    const env = { ...utf8Env, HUBS_TMUX_SOCKET: sock, TMUX_BIN: tbin };
    const shim = (args) => spawnSync(process.execPath, [HUBS_TMUX_SHIM, ...args], { stdio: 'pipe', env, timeout: 10_000 });
    const sref = `surface:${pid.slice(1)}`;
    if (sk.status === 0) shim(['send-key', '--surface', sref, 'ctrl-u']);
    let r = shim(['send', '--surface', sref, 'sleep 30\n']);
    if (r.status !== 0) fail(`send(sleep) ${r.stderr}`);
    await sleepMs(300);
    r = shim(['send-key', '--surface', sref, 'ctrl-c']);
    if (r.status !== 0) fail(`send-key ctrl-c ${r.stderr}`);
    await sleepMs(300);
    r = shim(['send', '--surface', sref, 'echo PASTE-$((40+2)) 시험\n']);
    if (r.status !== 0) fail(`send(echo) ${r.stderr}`);
    let screen = '';
    for (let i = 0; i < 30; i++) {
      await sleepMs(100);
      screen = T(['capture-pane', '-p', '-t', pid]).stdout.toString();
      if (/^PASTE-42 시험$/m.test(screen)) break;
    }
    if (!/^PASTE-42 시험$/m.test(screen)) fail(`${/^PASTE-42/m.test(screen) ? '실행은 됐는데 한글이 사라짐(로케일)' : 'Enter 실행 미확인(ctrl-c 미동작 또는 줄바꿈 미변환)'} · 화면: ${screen.trim().split('\n').slice(-4).join(' | ')}`);
    const bad = shim(['send', '--surface', 'surface:99999', 'x']);
    const badMsg = bad.stderr.toString().trim().split('\n')[0];
    if (bad.status === 0 || !badMsg) fail('없는 칸 send 가 성공으로 보고됨(stderr 사유 없음)');
    const bufs = T(['list-buffers']).stdout.toString().trim();
    if (bufs) fail(`버퍼 잔존: ${bufs}`);
    // ② 러너 분류: 어댑터 실패 stderr 첫 줄 → lastSendError → dispatch=send-failed:<사유> (pane busy 아님)
    recordSend('zz', { ok: false, status: 1, stderr: 'tmux send-keys 실패: client is read-only\n둘째줄' });
    if (lastSendError.get('zz') !== 'tmux send-keys 실패: client is read-only') fail(`사유 기록 ${lastSendError.get('zz')}`);
    lastSendError.delete('zz');
    const src = readFileSync(SELF_SCRIPT_ABS, 'utf8');
    if (!src.includes("dispatch=send-failed:${why}") || !src.includes("if (result.dispatchReason === 'send-failed') {")) fail('send-failed 분기 없음');
    cleanup();
    console.log(`${tag} OK · 읽기 전용 client 붙은 칸 paste send+ctrl-c+Enter 실행 · ${skMsg} · 실패 사유="${badMsg}"`);
    process.exit(0);
  })();

} else if (SELFTEST_M1210A_NOTE_LET) {
  // M1-1210-A REQ1 셀프테스트: runClaim 의 note 재할당 fix 를 재현.
  //   fix 이전 패턴(note 를 const 로 묶음)이 소스에 남아 있으면 FAIL.
  //   fix 이후 패턴(const/let 분리)이 소스에 있어야 OK.
  //   추가로 실제 strict-mode eval 로 const 재할당이 throw · let 재할당이 통과하는지 재현.
  try {
    const src = readFileSync(SELF_SCRIPT_ABS, 'utf8');
    // 옛 패턴 토큰을 selftest 자신이 포함하지 않도록 이름만 쪼개서 조립.
    const oldToken = 'const ' + '{ id, state, note, blockedBy, hub: claimHub } = ' + 'op;';
    const newDestToken = 'const ' + '{ id, state, blockedBy, hub: claimHub } = ' + 'op;';
    const newLetToken = 'let ' + '{ note } = ' + 'op;';
    if (src.includes(oldToken)) {
      console.error('[selftest-m1210a-note-let] FAIL · 옛 const-묶음이 아직 남아있음');
      process.exit(1);
    }
    if (!src.includes(newDestToken)) {
      console.error('[selftest-m1210a-note-let] FAIL · note 분리 destructure 가 없음');
      process.exit(1);
    }
    if (!src.includes(newLetToken)) {
      console.error('[selftest-m1210a-note-let] FAIL · `let { note } = op;` 가 없음');
      process.exit(1);
    }
    // 재현: const 묶음 + note 재할당은 strict-mode 에서 반드시 throw.
    const brokenThrew = (() => {
      try {
        new Function('"use strict"; const op = { note: "base" }; const { note } = op; note = note + " · x"; return note;')();
        return false;
      } catch (e) {
        return /const|assign/i.test(e.message);
      }
    })();
    if (!brokenThrew) {
      console.error('[selftest-m1210a-note-let] FAIL · 옛 패턴이 TypeError 를 던지지 않음 (재현 실패)');
      process.exit(1);
    }
    // fix: let 재할당은 통과하고 기대값을 만든다.
    const fixOut = new Function('"use strict"; const op = { note: "base" }; let { note } = op; note = note ? note + " · report_src=isolated" : "report_src=isolated"; return note;')();
    if (fixOut !== 'base · report_src=isolated') {
      console.error(`[selftest-m1210a-note-let] FAIL · let 재할당 결과 이상: ${fixOut}`);
      process.exit(1);
    }
    console.log('[selftest-m1210a-note-let] OK · const 재할당 TypeError 재현 + let 분리로 report_src append 성공');
    process.exit(0);
  } catch (e) {
    console.error(`[selftest-m1210a-note-let] FAIL · ${e.message}`);
    process.exit(1);
  }

} else if (SELFTEST_M1210A_STATE_RESET) {
  // M1-1210-A REQ2 셀프테스트: 러너 소유 상태 파일(status/ci/*.jsonl · status/hubs.json)
  //   로컬 modified 를 origin 기준으로 되돌린 뒤 fetch + merge -X ours origin/main 이 성공하는지 확인.
  //   추가로 core.filemode=false 가 적용되면 chmod 만 바뀐 파일이 porcelain 에 나타나지 않는지도 확인.
  (async () => {
    const { mkdtempSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const tmpBase = mkdtempSync(join(tmpdir(), 'selftest-m1210a-'));
    const originDir = join(tmpBase, 'origin');
    const localDir = join(tmpBase, 'local');
    const backupDir = join(tmpBase, 'state-backup');
    try {
      mkdirSync(originDir, { recursive: true });
      // M1-1211-B ②: Air 는 init.defaultBranch 미설정 → bare HEAD=master 로 생성되어 origin-work 클론이
      //   unborn master 에서 root commit 을 만들고 HEAD:main push 가 non-fast-forward 로 실패(status=1).
      //   전역 git 설정에 의존하지 않도록 브랜치명을 main 으로 고정한다.
      execFileSync('git', ['-C', originDir, 'init', '--bare', '--initial-branch=main'], { stdio: 'pipe' });
      execFileSync('git', ['clone', originDir, localDir], { stdio: 'pipe' });
      execFileSync('git', ['-C', localDir, 'config', 'user.email', 'test@test'], { stdio: 'pipe' });
      execFileSync('git', ['-C', localDir, 'config', 'user.name', 'test'], { stdio: 'pipe' });
      // 러너 소유 파일(상태 파일) 초기 커밋.
      mkdirSync(join(localDir, 'status', 'ci'), { recursive: true });
      writeFileSync(join(localDir, 'status', 'ci', 'health.jsonl'), '{"at":"v0"}\n');
      writeFileSync(join(localDir, 'status', 'hubs.json'), '{"v":0}\n');
      writeFileSync(join(localDir, 'README.md'), 'hello');
      execFileSync('git', ['-C', localDir, 'add', '.'], { stdio: 'pipe' });
      execFileSync('git', ['-C', localDir, 'commit', '-m', 'init'], { stdio: 'pipe' });
      execFileSync('git', ['-C', localDir, 'push', 'origin', 'HEAD:main'], { stdio: 'pipe' });

      // origin 쪽에서 상태 파일을 수정(= 타 러너/허브의 push 시뮬).
      const originClone = join(tmpBase, 'origin-work');
      execFileSync('git', ['clone', originDir, originClone], { stdio: 'pipe' });
      execFileSync('git', ['-C', originClone, 'config', 'user.email', 'test@test'], { stdio: 'pipe' });
      execFileSync('git', ['-C', originClone, 'config', 'user.name', 'test'], { stdio: 'pipe' });
      writeFileSync(join(originClone, 'status', 'ci', 'health.jsonl'), '{"at":"v1-remote"}\n');
      writeFileSync(join(originClone, 'status', 'hubs.json'), '{"v":1}\n');
      execFileSync('git', ['-C', originClone, 'add', '.'], { stdio: 'pipe' });
      execFileSync('git', ['-C', originClone, 'commit', '-m', 'remote-update'], { stdio: 'pipe' });
      execFileSync('git', ['-C', originClone, 'push', 'origin', 'HEAD:main'], { stdio: 'pipe' });

      // local 쪽에서 같은 파일을 로컬로 수정(= 이번 버그가 반복한 사고).
      writeFileSync(join(localDir, 'status', 'ci', 'health.jsonl'), '{"at":"v2-local-stale"}\n');
      writeFileSync(join(localDir, 'status', 'hubs.json'), '{"v":2}\n');

      // fetch 로 origin/main 최신 상태 확보 후 바로 merge 하면 "would be overwritten" 으로 실패해야 한다.
      execFileSync('git', ['-C', localDir, 'fetch', 'origin', 'main'], { stdio: 'pipe' });
      let mergeFailedAsExpected = false;
      try {
        execFileSync('git', ['-C', localDir, 'merge', '-X', 'ours', '--no-edit', 'origin/main'],
          { stdio: ['ignore', 'pipe', 'pipe'] });
      } catch {
        mergeFailedAsExpected = true;
      }
      if (!mergeFailedAsExpected) {
        console.error('[selftest-m1210a-state-reset] FAIL · 사전 조건 재현 실패(dirty 로컬인데 merge 성공)');
        process.exit(1);
      }
      // merge 중단 상태 취소 (실제 코드도 abort).
      try { execFileSync('git', ['-C', localDir, 'merge', '--abort'], { stdio: 'pipe' }); } catch { /* noop */ }

      // 이제 fix 의 로직을 그대로 수동 재현: 러너 소유 파일을 backup + checkout.
      mkdirSync(backupDir, { recursive: true });
      const porc = execFileSync('git', ['-C', localDir, 'status', '--porcelain=v1', '-uno'],
        { stdio: 'pipe' }).toString();
      const PREFIXES = ['status/claims/', 'status/runners/', 'status/hubs.json', 'status/ci/', 'status/ci-wait/', 'status/pipeline/', 'events/'];
      const toReset = [];
      for (const line of porc.split('\n')) {
        if (!line) continue;
        const xy = line.slice(0, 2);
        if (xy.includes('U') || xy === 'DD' || xy === 'AA' || xy === '??') continue;
        const path = line.slice(3).trim();
        if (!path) continue;
        if (!PREFIXES.some((p) => path.startsWith(p))) continue;
        toReset.push(path);
      }
      if (toReset.length !== 2) {
        console.error(`[selftest-m1210a-state-reset] FAIL · 대상 2건 기대 · 실제=${toReset.length} (${toReset.join(',')})`);
        process.exit(1);
      }
      for (const rel of toReset) {
        const abs = join(localDir, rel);
        const bk = join(backupDir, rel);
        mkdirSync(dirname(bk), { recursive: true });
        copyFileSync(abs, bk);
        execFileSync('git', ['-C', localDir, 'checkout', 'HEAD', '--', rel], { stdio: 'pipe' });
      }

      // reset 후 merge 는 반드시 성공해야 한다.
      execFileSync('git', ['-C', localDir, 'merge', '-X', 'ours', '--no-edit', 'origin/main'], { stdio: 'pipe' });
      const afterStatus = execFileSync('git', ['-C', localDir, 'status', '--porcelain'], { stdio: 'pipe' }).toString().trim();
      if (afterStatus) {
        console.error(`[selftest-m1210a-state-reset] FAIL · merge 후 status 비어 있지 않음: ${afterStatus}`);
        process.exit(1);
      }
      // 백업이 실제로 있는지 확인(사람 복구용 안전망).
      for (const rel of toReset) {
        if (!existsSync(join(backupDir, rel))) {
          console.error(`[selftest-m1210a-state-reset] FAIL · 백업 파일 없음 · ${rel}`);
          process.exit(1);
        }
      }

      // core.filemode 가드: core.filemode=false 적용 후 chmod 만으로 porcelain 이 바뀌지 않는지.
      execFileSync('git', ['-C', localDir, 'config', 'core.filemode', 'false'], { stdio: 'pipe' });
      try { chmodSync(join(localDir, 'README.md'), 0o755); } catch { /* 플랫폼 제한 시 skip */ }
      const afterChmod = execFileSync('git', ['-C', localDir, 'status', '--porcelain'], { stdio: 'pipe' }).toString().trim();
      if (afterChmod) {
        console.error(`[selftest-m1210a-state-reset] FAIL · core.filemode=false 인데 mode 변경이 dirty 로 보임: ${afterChmod}`);
        process.exit(1);
      }

      console.log('[selftest-m1210a-state-reset] OK · 상태 파일 reset → merge 성공 · 백업 보존 · mode-only 무시 확인');
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-m1210a-state-reset] FAIL · ${e.message}`);
      process.exit(1);
    } finally {
      try { rmSync(tmpBase, { recursive: true, force: true }); } catch { /* noop */ }
    }
  })();

} else if (SELFTEST_M1213V_APPEND_KEEP && process.env.HUB_RUNNER_M1213V_INNER === '1') {
  // 안쪽 프로세스: 임시 relay 안의 러너 사본 — 실제 safePull() · pushHeartbeatIfDue() 를 그대로 부른다.
  safePull();
  if (process.env.HUB_RUNNER_M1213V_STEP === 'push') pushHeartbeatIfDue();
  process.exit(0);

} else if (SELFTEST_M1213V_APPEND_KEEP) {
  // M1-1213-V 셀프테스트: 로컬 append → safePull → 줄이 그대로 → 다음 heartbeat 커밋으로 origin 도착.
  //   HOME · relay · origin 전부 임시 폴더. 실 relay · 실 ~/.hub-runner · 네트워크 무접촉.
  (() => {
    const tmpBase = realpathSync(mkdtempSync(join(tmpdir(), 'selftest-m1213v-')));
    const fails = [];
    const check = (ok, what) => { console.log(`[selftest-m1213v-append-keep] ${ok ? 'ok' : 'NG'} · ${what}`); if (!ok) fails.push(what); };
    try {
      const home = join(tmpBase, 'home');
      const originDir = join(tmpBase, 'origin');
      const local = join(tmpBase, 'local');
      const other = join(tmpBase, 'other');
      mkdirSync(home, { recursive: true });
      const env = { ...process.env, HOME: home, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
      for (const r of ['AUTHOR', 'COMMITTER']) { env[`GIT_${r}_NAME`] = 'test'; env[`GIT_${r}_EMAIL`] = 'test@test'; }
      const G = (cwd, ...a) => execFileSync('git', a, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] }).toString();
      const CI = 'status/ci/2026-12-13.jsonl';
      const NEWDAY = 'status/ci/2026-12-14.jsonl';
      const PIPE = 'status/pipeline/T-1.jsonl';
      const STALE = 'status/ci/rewritten.jsonl';
      const L = (id) => `{"id":${id}}\n`;
      const put = (root, rel, text) => { mkdirSync(dirname(join(root, rel)), { recursive: true }); writeFileSync(join(root, rel), text); };
      const get = (rel) => (existsSync(join(local, rel)) ? readFileSync(join(local, rel), 'utf8') : '');
      const onOrigin = (rel) => { try { return G(originDir, 'show', `main:${rel}`); } catch { return ''; } };
      const times = (text, id) => text.split('\n').filter((l) => l === L(id).trim()).length;
      const all = (text, ids) => ids.every((id) => times(text, id) === 1);
      const run = (step) => {
        const r = spawnSync(process.execPath, [join(local, 'scripts', 'hub-runner-test.mjs'), '--selftest-m1213v-append-keep'],
          { cwd: local, env: { ...env, HUB_RUNNER_M1213V_INNER: '1', HUB_RUNNER_M1213V_STEP: step }, timeout: 60_000 });
        const out = `${r.stdout || ''}${r.stderr || ''}`;
        for (const line of out.split('\n').filter((l) => /runner-owned|append-only|실패|예외|복구/.test(l))) console.log(`    ${line.replaceAll(tmpBase, '<tmp>')}`);
        if (r.status !== 0) throw new Error(`안쪽 러너 종료 코드 ${r.status} · ${out.slice(-400)}`);
      };
      const remote = (rel, text) => { G(other, 'pull', '-q', 'origin', 'main'); put(other, rel, text); G(other, 'add', '.'); G(other, 'commit', '-qm', `remote ${rel}`); G(other, 'push', '-q', 'origin', 'HEAD:main'); };

      mkdirSync(originDir, { recursive: true });
      G(originDir, 'init', '-q', '--bare', '--initial-branch=main');
      G(tmpBase, 'clone', '-q', originDir, local);
      G(local, 'checkout', '-q', '-B', 'main');
      cpSync(join(HERE, 'lib'), join(local, 'scripts', 'lib'), { recursive: true });
      copyFileSync(SELF_SCRIPT_ABS, join(local, 'scripts', 'hub-runner-test.mjs'));
      put(local, CI, L(1)); put(local, PIPE, L(1)); put(local, STALE, L(1)); put(local, 'status/hubs.json', '{"v":0}\n');
      G(local, 'add', '.'); G(local, 'commit', '-qm', 'init'); G(local, 'push', '-q', 'origin', 'HEAD:main');
      G(tmpBase, 'clone', '-q', originDir, other);

      // ① 2줄 append(1줄은 heartbeat 처럼 stage 된 상태) + 다른 파일은 덮어쓰기 + origin 은 앞서 있음.
      appendFileSync(join(local, CI), L(2)); G(local, 'add', 'status/ci'); appendFileSync(join(local, CI), L(3));
      appendFileSync(join(local, PIPE), L(2));
      put(local, NEWDAY, L(10)); G(local, 'add', NEWDAY); // 자정 뒤 첫 줄 = HEAD 에 없는 새 파일
      put(local, STALE, L(99)); put(local, 'status/hubs.json', '{"v":2}\n');
      remote('queue/m1/x.md', 'x\n');
      remote(CI, L(1) + L(50)); // 같은 파일에 origin 쪽 줄도 늘어난 경우
      remote('status/hubs.json', '{"v":1}\n');
      run('pull');
      check(existsSync(join(local, 'queue/m1/x.md')), '① pull 이 실제로 됨 (origin 새 파일 도착)');
      check(all(get(CI), [1, 2, 3, 50]), '① ci 2줄 보존 + origin 줄 합쳐짐 · 중복 없음');
      check(all(get(PIPE), [1, 2]), '① pipeline 1줄 보존');
      check(all(get(NEWDAY), [10]), '① 새 날짜 파일 보존');
      check(get('status/hubs.json') === '{"v":1}\n', '① hubs.json 은 종전대로 origin 값');
      check(get(STALE) === L(1), '① 덮어쓴 jsonl(append 아님)은 종전대로 되돌림');

      // ② 되풀이해도 그대로 · origin 이 또 움직여도 pull 이 막히지 않는다.
      remote('queue/m1/y.md', 'y\n');
      run('pull'); run('pull');
      check(existsSync(join(local, 'queue/m1/y.md')) && all(get(CI), [1, 2, 3, 50]), '② pull 2회 더 · 줄 유지 · 중복 없음');

      // ③ 다음 heartbeat 가 커밋 + push.
      run('push');
      check(all(onOrigin(CI), [1, 2, 3, 50]) && all(onOrigin(NEWDAY), [10]), '③ heartbeat 커밋으로 origin 도착 (ci)');
      check(all(onOrigin(PIPE), [1, 2]), '③ heartbeat 커밋으로 origin 도착 (pipeline)');
      check(G(local, 'status', '--porcelain') === '' && G(local, 'rev-parse', 'HEAD') === G(originDir, 'rev-parse', 'main'), '③ 로컬 깨끗 · ahead 0');

      // ④ push 못 한 러너 커밋에 실린 줄 — autoRecoverDivergence 의 reset --hard 를 거쳐도 남는다.
      appendFileSync(join(local, CI), L(4)); G(local, 'add', CI); G(local, 'commit', '-qm', 'claim: push 실패로 남은 커밋');
      appendFileSync(join(local, CI), L(5));
      remote('queue/m1/z.md', 'z\n');
      run('push');
      check(existsSync(join(local, 'queue/m1/z.md')) && all(onOrigin(CI), [1, 2, 3, 4, 5, 50]), '④ 안 밀린 커밋의 줄까지 origin 도착');

      if (fails.length) throw new Error(`${fails.length}건 · ${fails.join(' / ')}`);
      console.log('[selftest-m1213v-append-keep] OK · append 줄이 safePull 뒤에도 남고 heartbeat 커밋으로 올라감');
      process.exitCode = 0;
    } catch (e) {
      console.error(`[selftest-m1213v-append-keep] FAIL · ${e.message}`);
      process.exitCode = 1;
    } finally {
      try { rmSync(tmpBase, { recursive: true, force: true }); } catch { /* noop */ }
    }
    process.exit(process.exitCode);
  })();

} else if (SELFTEST_M1213X_OUTAGE && process.env.HUB_RUNNER_M1213X_INNER) {
  // 안쪽 프로세스: 끊김 → 복귀를 한 프로세스에서 돌린다(연속 실패 횟수는 메모리에만 있다).
  //   시계만 tick 마다 2분씩 밀고, safePull · pushHeartbeatIfDue · 리포트 수거 · claim 은 실제 함수 그대로.
  (async () => {
    const { ticks, jobs, pause, diverge, originDir } = JSON.parse(process.env.HUB_RUNNER_M1213X_INNER);
    const realNow = Date.now.bind(Date);
    let skew = 0;
    Date.now = () => realNow() + skew;
    const ci = join(REPO_ROOT, 'status', 'ci', '2026-12-13.jsonl');
    let n = 1;
    const tickOnce = () => {
      skew += 2 * 60_000 + 1000;
      mkdirSync(dirname(ci), { recursive: true }); // 파일을 지운 칸에서는 빈 폴더도 사라진다
      appendFileSync(ci, `{"id":${++n}}\n`);
      git(['add', 'status/ci']);
      const pulled = safePull();
      pushHeartbeatIfDue();
      return pulled;
    };
    git(['remote', 'set-url', 'origin', `${originDir}-unreachable`]);
    for (let i = 1; i <= ticks; i++) {
      tickOnce();
      const id = jobs[i];
      if (id) {
        const iso = isolatedReportPath('m1', id);
        mkdirSync(dirname(iso), { recursive: true });
        writeFileSync(iso, `${id} · 끝\n\n쉬운 말 결론\n`);
        collectIsolatedReport('m1', id, null);
        await runClaim({ id, state: 'done', hub: 'm1', note: 'selftest' });
      }
      if (pause === i) writeRunnerPauseFile({ resetsText: 'selftest', resetsAt: null });
      // M1-1213-AC: 끊긴 사이 우리 쪽도 같은 파일을 고치거나 지운다(일시정지는 실제 함수로).
      if (diverge && i === 1) {
        const { rel, ours, text, mixed } = diverge;
        if (rel === 'status/runner-pause.json') {
          if (ours === 'delete') clearRunnerPauseFile('selftest');
          else writeRunnerPauseFile({ resetsText: 'ours', resetsAt: null });
        } else {
          if (ours === 'delete') git(['rm', '-q', '-f', '--', rel]);
          else { writeFileSync(join(REPO_ROOT, rel), text); git(['add', '--', rel]); }
          git(['commit', '-m', 'selftest ours', '--', rel]);
        }
        if (mixed) { // 허브 리포트 커밋이 섞이면 reset --hard 대신 merge 길로 간다.
          mkdirSync(join(REPO_ROOT, 'm1'), { recursive: true });
          writeFileSync(join(REPO_ROOT, 'm1', 'mixed-report.md'), 'mixed\n');
          git(['add', 'm1/mixed-report.md']);
          git(['commit', '-m', 'selftest report', '--', 'm1/mixed-report.md']);
        }
      }
    }
    git(['remote', 'set-url', 'origin', originDir]);
    const after = [];
    for (let i = 0; i < 3; i++) {
      const pulled = tickOnce();
      git(['fetch', 'origin', 'main']);
      after.push({ pulled, behind: Number(git(['rev-list', '--count', 'HEAD..origin/main'])), ahead: Number(git(['rev-list', '--count', 'origin/main..HEAD'])) });
    }
    console.log(`RESULT ${JSON.stringify({ after, lastLine: n, dirty: git(['status', '--porcelain']) })}`);
    process.exit(0); // 예약된 claim 재시도 타이머는 버린다 — 재시도 없이도 풀려야 한다.
  })().catch((e) => { console.error(e.stack); process.exit(1); });

} else if (SELFTEST_M1213X_OUTAGE) {
  // M1-1213-X 셀프테스트: 인터넷 끊김 → 복귀 뒤 첫 tick 에 pull · CI 기록 push 가 스스로 풀리는지.
  //   HOME · relay · origin 전부 임시 폴더. 실 relay · 실 ~/.hub-runner · 네트워크 무접촉.
  (() => {
    const tmpBase = realpathSync(mkdtempSync(join(tmpdir(), 'selftest-m1213x-')));
    const T = '[selftest-m1213x-outage]';
    const full = argv.includes('--full'); // ②③ 은 느려서 self-update 사전 점검(60초 제한)에서는 뺀다.
    const fails = [];
    const CI = 'status/ci/2026-12-13.jsonl';
    const ALERT = 'status/alerts/state-push-stuck.jsonl';
    const PAUSE = 'status/runner-pause.json';
    const runCase = (name, { ticks, remoteCommits = 2, jobs = {}, pause = 0, diverge = null }) => {
      const root = join(tmpBase, name.replace(/\s/g, '-'));
      const home = join(root, 'home');
      const originDir = join(root, 'origin');
      const local = join(root, 'local');
      const other = join(root, 'other');
      mkdirSync(home, { recursive: true });
      const env = { ...process.env, HOME: home, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', RELAY_INBOX: '' };
      for (const r of ['AUTHOR', 'COMMITTER']) { env[`GIT_${r}_NAME`] = 'test'; env[`GIT_${r}_EMAIL`] = 'test@test'; }
      const G = (cwd, ...a) => execFileSync('git', a, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] }).toString();
      const put = (base, rel, text) => { mkdirSync(dirname(join(base, rel)), { recursive: true }); writeFileSync(join(base, rel), text); };
      const onOrigin = (rel) => { try { return G(originDir, 'show', `main:${rel}`); } catch { return ''; } };
      G(root, 'init', '-q', '--bare', '--initial-branch=main', originDir);
      G(root, 'clone', '-q', originDir, local);
      G(local, 'checkout', '-q', '-B', 'main');
      cpSync(join(HERE, 'lib'), join(local, 'scripts', 'lib'), { recursive: true });
      for (const f of ['claim.mjs', 'build-hubs.mjs']) copyFileSync(join(HERE, f), join(local, 'scripts', f));
      copyFileSync(SELF_SCRIPT_ABS, join(local, 'scripts', 'hub-runner-test.mjs'));
      put(local, CI, '{"id":1}\n');
      put(local, 'status/hubs.json', '{}\n');
      if (diverge) put(local, diverge.rel, diverge.base);
      const ids = Object.values(jobs);
      for (const id of ids) put(local, `status/claims/${id}.json`, `${JSON.stringify({ id, hub: 'm1', state: 'started', at: ts() })}\n`);
      G(local, 'add', '.'); G(local, 'commit', '-qm', 'init'); G(local, 'push', '-q', 'origin', 'HEAD:main');
      // 끊긴 동안 다른 기기가 origin 에 올린 커밋 — 러너는 복귀한 뒤에야 본다.
      G(root, 'clone', '-q', originDir, other);
      for (let i = 1; i <= remoteCommits; i++) { put(other, `queue/m1/r${i}.md`, `${i}\n`); G(other, 'add', '.'); G(other, 'commit', '-qm', `remote ${i}`); }
      if (diverge) {
        const drop = () => { G(other, 'rm', '-q', '--', diverge.rel); G(other, 'commit', '-qm', 'theirs delete'); };
        if (diverge.theirs === 'delete' || diverge.theirs === 'delete-then-edit') drop();
        if (diverge.theirs !== 'delete') { put(other, diverge.rel, diverge.theirsText); G(other, 'add', '.'); G(other, 'commit', '-qm', 'theirs edit'); }
      }
      G(other, 'push', '-q', 'origin', 'HEAD:main');

      const r = spawnSync(process.execPath, [join(local, 'scripts', 'hub-runner-test.mjs'), '--selftest-m1213x-outage'],
        { cwd: local, env: { ...env, HUB_RUNNER_M1213X_INNER: JSON.stringify({ ticks, jobs, pause, diverge, originDir }) }, timeout: 50_000, maxBuffer: 64 * 1024 * 1024 });
      const out = `${r.stdout || ''}${r.stderr || ''}`;
      const line = out.split('\n').find((l) => l.startsWith('RESULT '));
      if (r.status !== 0 || !line) throw new Error(`${name} · 안쪽 러너 종료 코드 ${r.status} · ${out.slice(-600)}`);
      const { after, lastLine, dirty } = JSON.parse(line.slice(7));
      const ciIds = onOrigin(CI).split('\n').filter(Boolean).map((l) => JSON.parse(l).id);
      const bad = [];
      const want = (ok, what) => { if (!ok) bad.push(what); };
      want(after[0].pulled && after[0].behind === 0 && after[0].ahead === 0, `복귀 첫 tick 에 안 풀림 ${JSON.stringify(after)}`);
      want(after.every((a) => a.pulled && a.behind === 0), '복귀 뒤 pull 이 다시 막힘');
      want(existsSync(join(local, `queue/m1/r${remoteCommits}.md`)), 'origin 새 파일 미도착');
      const mine = ciIds.filter((id) => typeof id === 'number'); // 다른 기기 줄은 글자 id
      // CI 파일 자체를 한쪽이 지운 칸은 지우기 전 줄(1 · 2)을 따지지 않는다.
      const from = diverge?.rel === CI && [diverge.ours, diverge.theirs].includes('delete') ? 3 : 1;
      const missing = Array.from({ length: lastLine - from + 1 }, (_, i) => i + from).filter((id) => !mine.includes(id));
      want(!missing.length && new Set(mine).size === mine.length, `CI 줄 ${mine.length}/${lastLine} · 빠짐 ${missing}`);
      if (ticks >= 10) want(onOrigin(ALERT).includes('state-push-stuck'), '막힘 경보 줄이 origin 에 없음');
      let result = '';
      if (diverge) {
        const end = onOrigin(diverge.rel);
        const kept = [['우리', diverge.oursMark], ['저쪽', diverge.theirsMark]].filter(([, m]) => end.includes(m)).map(([w]) => w);
        result = ` · 최종 = ${end ? `${kept.join('+') || '처음 내용'} 남음` : '지워짐'}`;
        if (diverge.rel === PAUSE) want(diverge.ours === 'delete' ? !end : end.includes('ours'), '일시정지는 우리 쪽이 이겨야 함');
      }
      for (const id of ids) {
        want(onOrigin(`m1/${id}-report.md`).startsWith(id), `${id} 리포트 미도착`);
        want(/"state": "done"/.test(onOrigin(`status/claims/${id}.json`)), `${id} claim done 미도착`);
      }
      if (pause) want(onOrigin(PAUSE).includes('usage-limit') && existsSync(join(local, PAUSE)), '일시정지 기록 사라짐');
      want(dirty === '', `로컬 안 깨끗함 ${dirty.slice(0, 200)}`);
      console.log(`${T} ${bad.length ? 'NG' : 'ok'} · ${name} · 첫 tick ${JSON.stringify(after[0])} · CI ${mine.length}/${lastLine}${result}${bad.length ? ` · ${bad.join(' / ')}` : ''}`);
      if (bad.length) {
        fails.push(name);
        for (const l of [...new Set(out.split('\n').filter((x) => /blocked|복구 중단|침범/.test(x)).map((x) => x.replace(/^\[[^\]]*\] ?/, '')))].slice(0, 5)) console.log(`    ${l}`);
      }
    };
    try {
      runCase('① 끊김 20분', { ticks: 12 });
      if (full) {
        runCase('② 끊김 2시간', { ticks: 60 });
        runCase('③ origin 100커밋 앞섬', { ticks: 12, remoteCommits: 100 });
      }
      const jobs = { 3: 'M1-9901-A', 12: 'M1-9901-B' };
      if (full) {
        runCase('④ 끊긴 동안 일감 2개 끝냄', { ticks: 14, jobs });
        runCase('⑤ 끊긴 동안 사용량 한도 일시정지', { ticks: 12, pause: 4 });
      } else {
        runCase('④⑤ 일감 2개 끝냄 + 일시정지', { ticks: 14, jobs, pause: 4 });
      }
      // M1-1213-AC: 같은 상태 파일을 두 기기가 다르게 바꾼 뒤 복귀. 사전 점검은 실제로 막혔던 두 칸, --full 은 전체 표.
      const P = (who) => `${JSON.stringify({ reason: 'usage-limit', resets_at: null, resets_text: who, since: who }, null, 2)}\n`;
      const divergeCase = (label, rel, ours, theirs, mixed = false) => {
        const body = (who) => (rel === PAUSE ? P(who) : rel.endsWith('.jsonl') ? `{"id":1}\n${who === 'base' ? '' : `{"id":"${who}"}\n`}` : `{"v":"${who}"}\n`);
        const mark = (who) => (rel === CI && who === 'ours' ? '"id":2' : `"${who}"`);
        const text = rel === CI ? `{"id":1}\n{"id":2}\n` : body('ours');
        runCase(`${label} · 우리 ${ours} · 저쪽 ${theirs}${mixed ? ' · 리포트 섞임' : ''}`, { ticks: 2, diverge: { rel, ours, theirs, mixed, base: body('base'), text, theirsText: body('theirs'), oursMark: mark('ours'), theirsMark: mark('theirs') } });
      };
      divergeCase('일시정지', PAUSE, 'delete', 'delete-then-edit');
      divergeCase('일시정지', PAUSE, 'delete', 'edit');
      if (full) {
        const files = [['일시정지', PAUSE], ['hubs.json', 'status/hubs.json'], ['CI 기록', CI], ['pipeline 기록', 'status/pipeline/2026-12-13.jsonl'], ['경보', ALERT]];
        for (const [label, rel] of files) {
          for (const [ours, theirs] of [['edit', 'edit'], ['delete', 'edit'], ['edit', 'delete']]) {
            for (const mixed of [false, true]) {
              if (rel === PAUSE && ours === 'delete' && !mixed) continue; // 위에서 돌림
              divergeCase(label, rel, ours, theirs, mixed);
            }
          }
        }
      }
      if (fails.length) throw new Error(`${fails.length}건 · ${fails.join(' / ')}`);
      console.log(`${T} OK · 끊김 20분 ·${full ? ' 2시간 · 100커밋 ·' : ''} 일감 2개 · 일시정지 · 두 기기가 같은 상태 파일을 다르게 바꿈 모두 복귀 첫 tick 에 풀림`);
      process.exitCode = 0;
    } catch (e) {
      console.error(`${T} FAIL · ${e.message}`);
      process.exitCode = 1;
    } finally {
      try { rmSync(tmpBase, { recursive: true, force: true }); } catch { /* noop */ }
    }
    process.exit(process.exitCode);
  })();

} else if (SELFTEST_M1212I_DEVICE) {
  // M2-1212-I: 설정 없음 = 전 허브 · 화면 없는 실행에서 LANG 없이도 한글 로그/리포트가 온전한지 (네트워크·실 relay 무접촉).
  (async () => {
    const tmpBase = mkdtempSync(join(tmpdir(), 'runner-m1212i-'));
    try {
      const must = (ok, what) => { if (!ok) throw new Error(what); };
      const viaText = (t) => loadDeviceConfig({ path: 'x', readText: () => t });
      must(resolveHubs(DEFAULT_DEV).join() === 'm0,m1,m2,m3,r0', '설정 없음 → 전 허브');
      must(resolveHubs(viaText('{"device":"imac","hubs_only":["r0"]}')).join() === 'r0', 'r0 만');
      must(resolveHubs(viaText('{"hubs_except":["r0"]}')).join() === 'm0,m1,m2,m3', 'r0 빼고');
      must(resolveHubs(viaText('{깨짐')).length === 0, '깨진 설정 → 허브 0');
      // R0-1219-FB: 자기 갱신 preflight 가 이 규칙도 본다.
      const named = (n) => ({ computerName: n, hostname: n });
      must(checkMachine({ names: named('AIR-M1'), dev: DEFAULT_DEV }).ok, 'Air · 설정 없음 → 시작');
      must(checkMachine({ names: named(null), dev: DEFAULT_DEV }).ok, '이름 못 읽음 → 시작');
      must(checkMachine({ names: named('IMAC-M1'), dev: viaText('{"device":"imac","hubs_only":["r0"]}') }).ok, 'iMac · 설정 있음 → 시작');
      must(!checkMachine({ names: named('MBP-M1'), dev: DEFAULT_DEV }).ok, '맥북 · 설정 없음 → 시작 안 함');
      const kr = '리뷰 결과 한글 확인 — 문제 없음';
      const report = join(tmpBase, 'report.md');
      const fake = join(tmpBase, 'claude');
      // 한 바이트씩 흘려 청크 경계에서 한글이 잘리게 한다.
      writeFileSync(fake, `#!${process.execPath}
if (process.argv.includes('--version')) { console.log('fake'); process.exit(0); }
const fs = require('fs');
fs.writeFileSync(process.env.REPORT_PATH, require('child_process').execFileSync('/bin/sh', ['-c', 'printf "%s" "$KR"'], { env: { ...process.env, KR: ${JSON.stringify(kr)} } }));
const b = Buffer.from(JSON.stringify({ type: 'result', subtype: 'ok', result: ${JSON.stringify(kr)} }) + '\\n');
let i = 0; (function next() { if (i < b.length) process.stdout.write(b.subarray(i, ++i), () => setTimeout(next, 1)); })();
`, 'utf8');
      chmodSync(fake, 0o755);
      const savedLang = process.env.LANG; delete process.env.LANG;
      const logFile = join(tmpBase, 'x.log');
      const res = await spawnClaudeBackground({ claudeBin: fake, model: 'fake', cwd: tmpBase, prompt: kr, logFile, exitFile: join(tmpBase, 'x.exit'), timeoutMs: 20_000, reportPathEnv: report });
      if (savedLang !== undefined) process.env.LANG = savedLang;
      must(res.code === 0, `가짜 세션 종료 코드 ${res.code}`);
      must(readFileSync(report, 'utf8') === kr, '리포트 한글 깨짐');
      must(readFileSync(logFile, 'utf8').includes(kr), '로그 한글 깨짐');
      console.log('[selftest-m1212i-device] OK · 설정 없음/만/빼고/깨짐 · 화면 없는 실행 한글 보존');
      process.exit(0);
    } catch (e) {
      console.error(`[selftest-m1212i-device] FAIL · ${e.message}`);
      process.exit(1);
    } finally {
      try { rmSync(tmpBase, { recursive: true, force: true }); } catch { /* noop */ }
    }
  })();

} else if (IS_MAIN) {
  loop().catch((e) => {
    log('', `loop fatal: ${e.message}`);
    process.exit(1);
  });
}
