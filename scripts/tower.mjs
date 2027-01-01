#!/usr/bin/env node
// scripts/tower.mjs  터미널 감시 대시보드 (M1-1123-K · 구 ci-watch.mjs)
// Usage: node ~/projects/curiocity-relay/scripts/tower.mjs [--full]
//
// 화면 전용 · 읽기 전용 — relay git 쓰기 없음.
// 로컬 캐시는 ~/.hub-runner/ci-watch/ 에만 쓴다.
//
// !! tower 를 바꾸는 모든 프롬프트는 CI_WATCH_VERSION 을 올릴 것.
// 버전 이력: 1.0 최초 · 1.1 M2-1124-A · 1.2 M2-1124-C~F · 1.3 M2-1124-H+I · 1.4 M2-1124-K · 1.5 M2-1125-S · 1.6 M2-1126-A · 1.7 M2-1126-A(machines) · 1.8 M2-1126-C(table+ghost) · 1.9 M1-1126-K(renderDiff write 주입) · 1.10 M2-1126-F(W1~W4) · 1.11 M2-1126-G(W5~W9) · 1.12 M2-1126-I(W9경로·W2보완·W10) · 1.13 M2-1126-L(cancel-on-close마커·OFF표시·4줄기계별집계) · 1.14 M2-1126-N(heavy-cloud fork-only 마커) · 1.15 M2-1126-Q(전체=세줄합·클라우드 top/bottom 단일 소스·iMAC 쉼 판정·⚠집계불일치 가드) · 1.16 M2-1126-S(넘김 폐지 · 클라우드 >0 빨간 경고 · iMac heartbeat 끊김 상단 경보) · 1.17 번호는 예약만 되고 미사용 · 1.18 M0-1127-A(진행 중 9단계 띠 복구 · err_tail [build-hubs] 필터 · 주의 섹션을 countdown 위로) · 1.19 M0-1127-B(미등록 리포 거짓 경보 · 줄 제목 첫 줄 괄호 요지) · 1.20 M2-1126-T/M0-1127-D(all.json·mem-log → status-wt) · 1.21 M2-1127-F(iMac HB 문턱 12분·origin ts 보정·WIB 경보 시각) · 1.22 M3-1127-F(all.json 두 위치 폴백 · 최신 at 선택) · 1.23 M0-1127-F(리포별 main 최신 CI 실패·시작실패·미실행 경보 · 주 워크플로: storeport ci.yml · fork CI·Lint · 기존 GH 캐시 주기에 얹음) · 1.24 M0-1127-H(fork 리포 owner CuriocityDevAi · 브랜치 master · runner-config.json 오버라이드 · docs-only paths_ignore 커밋 no_run 거짓 경보 억제) · 1.25 M0-1127-I(본체 readAllJson 도 sources-local 의 두 위치 폴백 재사용 — 러너 v8.2 legacy / v8.3 status-wt 혼재 대응 · 머리 runner·heartbeat / 허브 큐 / CI 큐 복구) · 1.26 M0-1127-K(CW-HEAD 진행/주의/오늘 세 숫자가 대응 섹션과 같은 출처임을 보존 테스트로 못박음 · 코드 변경 없음 · ci-watch-w126.test.mjs) · 1.27 M2-1128-B(collectData() 추출 export — 웹 서버와 터미널 양쪽에서 같은 함수 호출 · 화면 변경 없음) · 1.29 M2-1129-K(/ 검색 · 진행 줄 PR 표시 · # 제목) · 1.30 M2-1129-N(ci_stall 오경보 수정 — getLastCiByRepo JSONL+GH 중 최신 선택 · computeCiSummaryAlerts export · heavy-mac-pos/cd 레이블 추가) · 1.31 M1-1130-AF(진행 숫자 불일치 수정 — collectData allJson 을 buildExtendedView 에 전달해 git 재읽기로 인한 stale 불일치 제거 · PR 없는 started claim 도 진행에 포함) · 1.32 M0-1202-C(「요구」 구역 R3 — ledger/reqs.jsonl 머리 집계·오케 줄·8줄 기본·⚠놀고 있는 허브·CW-REQS) · 1.34 M0-1202-F(「요구」 구역 안 보임 수정 — spinnerTickRender/exitSearchMode 에 reqs splice 누락 · R4 computeReqAnomalies·renderHeader) · 1.35 M0-1202-G(R6 단축키 — f 분류 · d 상세 · ↑↓/j/k 커서 · Esc 닫기) · 1.36 M0-1202-J(ci-watch → tower 이름 변경 · 옛 명령 호환 wrapper 유지) · 1.37 M2-1203-E(/ 검색 개편 — 섞임 버그 수정·요구 검색·REQ/PRMPT/STEP/PR#/DESC 컬럼·어제이후 완료·진행 중 전부·요약줄·Tab/↑↓/Enter) · 1.38 M2-1203-F(메인 ↑↓ 전체 행 선택·반전·끝 멈춤 · Enter/d 전체화면 상세 · Esc 복귀 · 갱신 덧칠 차단 · 검색 Enter 연동 · 폭 112/130 테스트) · 1.39 M2-1203-H(범례 1줄 · 경고 한글화 · 거짓 경고 줄이기 — 큐 프롬프트 R-ref+source 경로 발부 인정·events reason PR# linkedPrIds · filterCat 항상 표시 전체/N/9) · 1.40 M1-1206-D(숫자 수리 — ✔완료=claim done·CI잡=JSONL·타임라인 done_at우선·blocked 종료처리·PR CI 마커워크플로 제외·relay 스캔추가) · 1.41 M2-1207-D(칸 8개 통합 행 · 완료/대체됨 첫 화면 숨김 · 검색 같은 포맷 · 한글 다글자 입력·NFD→NFC·q 입력 가능) · 1.42 M2-1207-E(연결 근거 원장 대사 줄만 · 스피너 모든 진행 단계·SPINNER_WAIT_STEPS · 재언급 N! · 단계 1~9) · 1.43 M2-1207-F(대표 폴백 — 없으면 가장 최근 발부 · prompt_ids union · mergePromptIdRefs export) · 1.44 M2-1207-G(PR# 출처 — 카드→리포트 첫 줄 (본문 #N 제외)) · 1.45 M2-1207-H(AlertNotifier — 의미 있는 5종 경보만 · 5분 지속·60분 재알림·깜빡임 내성 · 임시방편/근본 해결 · terminal-notifier) · 1.46 M3-1207-G(상세화면 블록선택·제자리펼침·연결버그수정·스피너초록) · 1.47 M3-1207-H(자동 상태 판정 — 실기 대기 auto·집계·그룹 정렬 · f=실기 대기만 토글) · 1.48 M3-1207-M(STEP 실기 대기 표기 · 머리 손/자동 나눔 · f 화면 최근 끝난 것 먼저) · 1.49 M1-1211-I(상태 판정 1차 출처 GitHub — runner-status·ci-watch-state fetch · iMac=main ci-box heartbeat · MBP 러너 꺼짐=정상 · blocked claim ■주의(48h) · 머리 데이터 출처 줄 · 확인 불가 시 응답 없음 단정 금지) · 1.50 M1-1212-E(개편 4판 — 머리+기준 · Kyu 할 일 · 허브 큐(발부/오케 보유/미배정) · 바뀐 순서 · CI 큐 · 보관함 · 섹션 커서+상세 · ledger/plan.json · 열 고정 출력. 예전 요구 목록·주의 구역·끝난 옛 일감 줄 삭제) · 1.57 M1-1217-AB(ci-summary 워크플로·neutral 을 CI 잡 집계에서 뺌 · 실서버 e2e 최근 1건 빨강 → 주의 한 줄) · 1.58 M1-1218-D(CI 기록 빠짐 · 멈춤 의심 판정에서 relay 를 뺌 — 기록 파일이 적는 저장소만 센다) · 1.59 M1-1219-D(iMac 이 스스로 이상 있다고 적으면 까닭을 쉬운 말로 문제 한 줄) · 1.60 M1-1219-F(main CI 실행을 커밋으로 직접 찾음 — 예약 실행이 쌓여도 "실행 없음" 거짓 경보 없음 · 조회 실패는 "확인 못 함"으로 따로 표시)

import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  readFileSync,
  readdirSync,
  realpathSync,
  statSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { getWibDateStr, readJsonlFile } from './lib/ci-history.mjs';
import { DEFAULT_REPOS as CI_RECORDED_REPOS } from './lib/ci-health.mjs';
import { readAllLocalRunnerStates } from './lib/local-ci.mjs';
import { computeRunnerAlerts, computeHubAlerts } from './watch/runner-alerts.mjs';
// v1.45 (M2-1207-H): AlertNotifier — 의미 있는 경보만 · 5분 지속 · 임시방편/근본 해결
// v1.46 (M3-1207-G): 상세화면 블록선택·제자리펼침·연결버그수정·스피너초록
// v1.47 (M3-1207-I): 상세화면 순수 함수 분리 → detail-view.mjs
import {
  buildDetailLines as _buildDetailLinesFromModule,
  readPromptSummary as _readPromptSummaryFromModule,
  fmtPromptStatusShort as _fmtPromptStatusShortFromModule,
  applyDetailKey as _applyDetailKey,
  exitDetailState as _exitDetailState,
  STAGE_COLS as _STAGE_COLS_FROM_MODULE,
  STAGE_NAMES as _STAGE_NAMES_FROM_MODULE,
} from './watch/detail-view.mjs';
import { AlertNotifier } from './watch/alert-notify.mjs';
import { pinColumns, truncateAnsiWidth, stripAnsi } from './watch/text-width.mjs';
import {
  isMarkerJob, isMarkerRecord,
  isCountableJob, countQuotaOn,
  filterFreshUnclaimed,
  buildRunnerRows,
  classifyMachine,
  classifyRunner,
} from './watch/ci-watch-render.mjs';
// v1.18(M0-1127-A): 진행 중 구역 = buildExtendedView().inProgress (프롬프트 카드 · 9단계 띠)
import { buildExtendedView } from './watch/collect-view.mjs';
// v1.25(M0-1127-I): 본체 readAllJson 도 sources-local 의 두 위치 폴백을 그대로 재사용.
import { readAllJson as readAllJsonFromSources, readCiWatchConfig, readQueueTitle, QUEUE_HUBS as _QUEUE_HUBS } from './watch/sources-local.mjs';
// v1.32 (M0-1202-C): 「요구」 구역 — plans/ci-watch-reqs-20261202.md §7 + 승인 시안.
// v1.35 (M0-1202-G): R6 단축키 — f 분류 · d 상세 · ↑↓/j/k 커서 · Esc 닫기.
// v1.38 (M2-1203-F): computeShownReqsCount · sortReqs 추가 — 전체 커서 범위 계산.
// v1.41 (M2-1207-D): renderUnifiedReqRow — 검색 결과 같은 형식으로 통합.
// v1.42 (M2-1207-E): SPINNER_WAIT_STEPS import — _spinnerActive 판정 표.
// v1.47 (M3-1207-H): computeAutoReqState import — 자동 상태 판정 · f=실기 대기만.
import { collectReqsData, renderUnifiedReqRow, SPINNER_WAIT_STEPS } from './watch/reqs-view.mjs';
// v1.50 (M1-1212-E): 개편 4판 — 계획 파일 · 보관함 · 화면.
import { appendRequest, applyRequests, applyRequestsToFile, makeRequest, parseExpectedMin, readPlan, readRequests } from './watch/plan.mjs';
import { memLine, sampleGroupRss } from './watch/mem-watch.mjs';
import { driftProblem } from './watch/plan-drift-core.mjs';
import { handAgeMin, hideClosedTodos, hideStaleHand, mergeQueueAdds, planStaleMin, readRelayFacts, runnerUpdateNote, trustChangeTimes } from './watch/plan-freshness.mjs';
// v1.54 (M2-1213-AA): 보유 조건 · Kyu 할 일을 계산 · 낡은 손 기록 숨김.
import { PR_TRUST_MIN, prRefsIn, heldPrRefs, heldTaskIds, resolveHeld, reviewsByPr } from './watch/held-conditions.mjs';
import { computeKyuTodo } from './watch/kyu-todo.mjs';
import { getPrTruth, refreshPrTruth } from './watch/pr-truth.mjs';
import { gitCatFileBatch, scanClaimsDirGitFast, gitAddedSince } from './watch/sources-git.mjs';
import { recentSinceMs, realTimeMs } from './watch/pipeline-view.mjs';
import { buildDetail, buildExport, detailIds, writeExport } from './watch/tower-export.mjs';
import { ROUTE_ENDPOINT, fetchExportFacts, parseRouteResponse, readTypical, resolveCloudLimit, saveCloudLimit } from './watch/export-facts.mjs';
import { parseQueueText } from './watch/export-category.mjs';
import { buildArchive, readAudit } from './watch/archive.mjs';
import { toLatinKeys } from './watch/hangul-keys.mjs';
// v1.55 (M1-1213-AL): 일감의 출처(정규 · 파생) 딱지 · 요약 · 거르기(o).
import { guessOrigin, normOrigin } from './watch/origin.mjs';
import { applyKey, buildHubs, buildRunning, fmtHM, initialState, renderScreen, splitKeys } from './watch/tower-v4.mjs';
// v1.49 (M1-1211-I): 상태 판정 1차 출처 = GitHub (runner-status · main ci-box heartbeat · claims).
import { mergeRunners, parseGhRunners, runnerOfflineAlerts, shortRunnerName, stripOwnerNames } from './watch/ci-runners.mjs';
import {
  refreshGhTruth, getGhTruth, readLocalAir, fetchIntervalMs, sourceLineIsWarn, judgeAirRunner, judgeImacCi, applyMachineTruth,
  computeBlockedClaimAlerts, renderSourceLine, mergeDeviceHubs,
} from './watch/gh-truth.mjs';

// v1.69 (M1-1230-A): PR 없는 대기 줄 이름을 "storeport:main" 으로 (구분자 빠짐).
// v1.56 (M1-1215-A): 클라우드 칸 = 쓴 건수/한도(storeport CLOUD_DAILY_LIMIT) · 넘었을 때만 빨강.
// v1.65 (M1-1225-A): 문제 칸에 "claim push 실패 N분 전 · id".
// v1.64 (M1-1222-B): 막힘 경보 · 오늘 타임라인 · 진행 중 수를 번호 속 날짜가 아니라 실제 시각으로 고름.
// v1.63 (M3-1219-CJ): 상시 CI 러너를 runner-config.json always_on_runners 에서 정함 — storeport 맥북 러너도 꺼지면 빨강 + 경보.
// v1.62 (M1-1221-A): 오늘 완료 · 카드 · 검색을 번호 속 날짜가 아니라 실제 시각으로 고름 · 한도는 만들어진 날로 셈 · 실서버 e2e 공백 표시.
// v1.61 (R0-1219-BY): CI 러너를 GitHub 목록으로 그림 — 맥북이 도는데 "꺼짐" 으로 보이던 것.
// v1.60 (M1-1219-F): main CI 실행을 커밋으로 직접 찾음 · 조회 실패는 "실행 없음"으로 단정하지 않음.
// v1.59 (M1-1219-D): imac.json 의 health 가 ok 가 아니면 까닭을 쉬운 말로 문제 한 줄.
// v1.58 (M1-1218-D): CI 기록 빠짐 · 멈춤 의심은 기록 저장소(storeport · fork)만 비교.
// v1.57 (M1-1217-AB): ci-summary 글쓰기·neutral 을 CI 잡 집계에서 뺌 · 실서버 e2e 빨강 = 주의.
const CI_WATCH_VERSION = '1.70'; // 1.70 R0-1219-MM: 클라우드 길 닫힘 경보

const execFileAsync = promisify(execFile);
const HERE = dirname(fileURLToPath(import.meta.url));
// M1-1124-H: ci-watch 는 `~/.hub-runner/bin/ci-watch.mjs` 로 배포돼 실행될 수 있다.
// 그 경우 REPO_ROOT 는 ~/.hub-runner 가 아니라 실제 clone (~/projects/curiocity-relay) 이어야 한다.
// 배포 경로 식별 규칙: HERE 가 `.hub-runner/bin` 와 같으면 배포본으로 간주.
const CI_WATCH_DEPLOY_HOME_BIN = join(homedir(), '.hub-runner', 'bin');
// M1-1124-L F1: import.meta.url 은 심링크를 resolve → HERE 는 항상 scripts/.
// 배포 판정은 process.argv[1](심링크 경로 그대로) 의 dirname 으로 한다.
const CI_WATCH_IS_DEPLOYED = process.argv[1]
  ? dirname(resolve(process.argv[1])) === CI_WATCH_DEPLOY_HOME_BIN
  : false;
// M2-1128-C: CI_WATCH_RELAY_DIR 환경변수가 설정되면 그것을 REPO_ROOT로 사용.
// 아이맥 웹 서버가 heartbeat clone(~/projects/curiocity-relay-heartbeat)을 가리키도록.
const REPO_ROOT = process.env.CI_WATCH_RELAY_DIR
  ? resolve(process.env.CI_WATCH_RELAY_DIR)
  : CI_WATCH_IS_DEPLOYED
    ? join(homedir(), 'projects', 'curiocity-relay')
    : resolve(HERE, '..');
const THIS_FILE = fileURLToPath(import.meta.url);
// M1-1126-A: 해시 기준을 realpath 로 통일 — 심링크 경로/실제 경로 혼재 시 불일치 방지.
const THIS_FILE_REAL = (() => { try { return realpathSync(THIS_FILE); } catch { return THIS_FILE; } })();

const LOCAL_REFRESH_MS = 3_000;              // 화면 갱신 · 로컬 전용 · GitHub 호출 없음
const GH_QUEUE_REFRESH_MS = 30_000;          // GitHub 대기열+클라우드 조회 간격
const GH_IDLE_REFRESH_MS = 5 * 60_000;       // (M1-1212-D 이후 자동 주기를 켠 경우에만 쓰임)
const RATE_LIMIT_SLOW_THRESHOLD = 500;        // rate_limit 잔여 < 500 → GH_IDLE_REFRESH_MS
const CI_LAST_CACHE_MS = 120_000;             // gh run list 캐시 — 자동 끔이면 r 키 전까지 유지 (ghCacheMs)
// M1-1212-D: GitHub 호출은 기동 1회 + r 키뿐. TOWER_GH_FETCH_SEC 를 켠 경우만 자동 주기.
const ghCacheMs = (baseMs) => (fetchIntervalMs() > 0 ? baseMs : Infinity);
// heartbeat 주기 ~5분의 2배 + git pull 지연 여유 → 12분
export const HB_STALE_MIN = 12;

// 리포별 main 최신 push 뒤 CI 미실행 경보 문턱 (분)
// 뿌리: storeport#468 이 ci.yml 0초 실패 중에 머지됨 — 아무 화면에도 안 보였음.
export const MAIN_CI_NO_RUN_MIN = 15;

// 주 워크플로 매핑 — path(`.github/workflows/<file>`) 또는 name 으로 매칭.
// - storeport: ci.yml (단일) · 기본 브랜치 main · paths-ignore=(md·docs/)
// - fork(agilo-medusa-pos-fork): CI · Lint (둘 다 통과해야 머지 가능) · 기본 브랜치 master
// M0-1127-H 수정 (R0-1127-J 필수-1/2):
//   - owner `narisolutions` → `CuriocityDevAi` (실제 fork 소유자)
//   - branch 필드 추가 (fork 기본 브랜치는 master · main 이 아님)
//   - paths_ignore 필드 추가 (storeport ci.yml paths-ignore 와 동일 — docs-only 커밋 no_run 거짓 경보 억제)
//   - runner-config.json `ci_watch.main_ci_workflows` 로 오버라이드 가능 (loadMainCiWorkflows 참조)
export const MAIN_CI_WORKFLOWS = {
  'CuriocityDevAi/storeport': {
    branch: 'main',
    paths: ['.github/workflows/ci.yml'],
    names: [],
    paths_ignore: ['**/*.md', 'docs/**'],
  },
  'CuriocityDevAi/agilo-medusa-pos-fork': {
    branch: 'master',
    paths: ['.github/workflows/ci.yml', '.github/workflows/lint.yml'],
    names: ['CI', 'Lint'],
    paths_ignore: [],
  },
  'CuriocityDevAi/curiocity-relay': {
    branch: 'main',
    paths: ['.github/workflows/sim-charter.yml'],
    names: ['sim-charter-check'],
    // M1-1219-HA: 이 경로가 바뀐 push 에서만 돈다. sim-charter.yml 의 push.paths 와 같아야 한다.
    paths_only: ['sim/**', 'scripts/**', 'examples/**', '.github/**', 'specs/sim/**',
      'docs/plans/sim-contract-v3/**', 'package.json', 'package-lock.json'],
  },
};

// runner-config.json → ci_watch.main_ci_workflows 오버라이드 1회 로드 (캐시)
let _mainCiWorkflowsCached = null;
export function loadMainCiWorkflows({ force = false } = {}) {
  if (_mainCiWorkflowsCached && !force) return _mainCiWorkflowsCached;
  const base = { ...MAIN_CI_WORKFLOWS };
  try {
    const cfgPath = join(REPO_ROOT, 'status', 'runner-config.json');
    if (existsSync(cfgPath)) {
      const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
      const override = cfg?.ci_watch?.main_ci_workflows;
      if (override && typeof override === 'object') {
        // 리포별 merge — override 가 특정 리포만 지정하면 그 리포만 바뀌고 나머지는 기본값 유지.
        for (const [repo, entry] of Object.entries(override)) {
          base[repo] = { ...(base[repo] || {}), ...(entry || {}) };
        }
      }
    }
  } catch {
    // config 읽기 실패 → 기본값 그대로
  }
  _mainCiWorkflowsCached = base;
  return base;
}

/**
 * 커밋의 변경 파일 전부가 paths_ignore 패턴에 해당하는지 판정 (pure 함수).
 *   - 지원 패턴: `**​/*.md` · `docs/**` · 평문 접미사·접두사
 *   - files 비어있거나 undefined 면 false (판정 보류)
 *   - paths_ignore 비어있으면 false
 * @param {string[]}  files        변경 파일 경로 배열
 * @param {string[]}  pathsIgnore  paths_ignore 패턴
 * @returns {boolean} 전부 무시 대상이면 true
 */
export function isCommitFullyPathsIgnored(files, pathsIgnore) {
  if (!Array.isArray(files) || files.length === 0) return false;
  if (!Array.isArray(pathsIgnore) || pathsIgnore.length === 0) return false;
  const matchers = pathsIgnore.map(pat => {
    // `**/*.ext` → endsWith `.ext`
    const m1 = String(pat).match(/^\*\*\/\*(\.[A-Za-z0-9]+)$/);
    if (m1) return (f) => f.toLowerCase().endsWith(m1[1].toLowerCase());
    // `dir/**` → startsWith `dir/`
    const m2 = String(pat).match(/^([^*?]+)\/\*\*$/);
    if (m2) return (f) => f.toLowerCase().startsWith(m2[1].toLowerCase() + '/');
    // 평문 (정확 일치)
    return (f) => f === pat;
  });
  return files.every(f => matchers.some(m => m(f)));
}

// --- err_tail 오류 허용 목록 판정 (M2-1124-A) ---
// 이 목록에 매칭되는 줄만 ⚠. 나머지는 정상 정보 줄.
const ERR_PATTERNS = [
  /실패/,
  /\bfatal\b/i,
  /\bError\b/,
  /\berror:/i,
  /\bblocked\b/i,
  /침범/,
  /\btimeout\b/i,
  /\bconflict\b/i,
  /\bneeds_human\b/,
  /Could not resolve host/i,
];

function isErrLine(line) {
  return ERR_PATTERNS.some(p => p.test(line));
}

/**
 * err_tail 에서 허용 목록 패턴에 해당하는 줄만 집계.
 * resolved=true 이면 경보 카운트 제외 · err_tail 표시 영역에 "[해소됨]" 으로 표기.
 */
function computeErrTailAlerts(allJson) {
  if (!allJson?.err_tail) return [];
  const lines = allJson.err_tail.split('\n').filter(Boolean);
  const errLines = lines.filter(isErrLine);
  if (!errLines.length) return [];

  const counts = new Map();
  for (const l of errLines) counts.set(l, (counts.get(l) || 0) + 1);

  const gs = allJson.git_state;
  const gitClean = gs && !gs.needs_human && !(gs.conflicted?.length) && (gs.ahead || 0) === 0;
  const lastLine = lines[lines.length - 1];
  const recoveredByLog = !!(lastLine && !isErrLine(lastLine));
  const resolved = gitClean && recoveredByLog;

  const alerts = [];
  for (const [line, count] of counts) {
    if (count >= 3) {
      const summary = line.length > 80 ? line.slice(0, 80) + '…' : line;
      alerts.push({ type: resolved ? 'err_repeat_resolved' : 'err_repeat', msg: `오류 ${count}회 반복: ${summary}`, resolved });
    }
  }
  return alerts;
}

const PROMPT_ID_RE = /([MRTNK]\d-\d{4}-[A-Z]+)/;

const PATHS = {
  cloudQuota: join(REPO_ROOT, 'ci', 'cloud-quota'),
  ciJsonl: join(REPO_ROOT, 'status', 'ci'),
  // v1.25(M0-1127-I): all.json 두 위치 폴백 — 러너 버전 혼재 (v8.2 legacy · v8.3 status-wt) 대응.
  runnersAll:       join(homedir(), '.hub-runner', 'status-wt', 'all.json'), // M2-1126-T: status-wt
  runnersAllLegacy: join(REPO_ROOT, 'status', 'runners', 'all.json'),         // M3-1127-F: 구버전 러너 폴백
  ciBoxImac: join(REPO_ROOT, 'status', 'ci-box', 'imac.json'),
  queueRoot: join(REPO_ROOT, 'queue'),
  claims: join(REPO_ROOT, 'status', 'claims'),
};

const REPOS = [
  'CuriocityDevAi/storeport',
  'CuriocityDevAi/agilo-medusa-pos-fork',
  'CuriocityDevAi/curiocity-relay',
];

export function extractPromptId(str) {
  if (!str) return null;
  const m = String(str).match(PROMPT_ID_RE);
  return m ? m[1] : null;
}

function repoShort(repo) {
  if (!repo) return '';
  const last = String(repo).split('/').pop();
  return last.endsWith('-fork') ? 'fork' : last;
}

// M1-1229-A: iMac 진행 잡의 경보 이름. PR 잡 = "storeport#1002"(GitHub 대기열과 같은 꼴) · push 잡은 head_ref 가 빈칸이라 "저장소:기본가지"
export function imacJobDisplay(job, fallbackRepo = '') {
  const short = repoShort(job?.repo) || fallbackRepo;
  if (job?.pr) return `${short}#${job.pr}`;
  const branch = job?.head_ref || job?.branch
    || (job?.event_name === 'push' && loadMainCiWorkflows()[job.repo]?.branch)
    || job?.event_name || '-';
  return short ? `${short}:${branch}` : branch;
}

// REQ 2 (M2-1124-F): 프롬프트 ID에서 허브 코드 추출 ("M2-1124-F" → "m2")
function extractHubFromId(id) {
  const m = String(id || '').match(/^([A-Za-z])(\d)/);
  if (!m) return null;
  return m[1].toLowerCase() + m[2];
}

function minSince(iso) {
  if (!iso) return null;
  const ms = Date.now() - new Date(iso).getTime();
  return Math.round(ms / 60_000);
}

function isLightWorkflow(name) {
  if (!name) return false;
  const n = String(name).toLowerCase();
  return n.includes('feature-map') || n.includes('light') || n.includes('check');
}

async function ghApi(endpoint) {
  const { stdout } = await execFileAsync(
    'gh', ['api', endpoint, '-H', 'Accept: application/vnd.github+json'],
    { timeout: 10_000, maxBuffer: 4 * 1024 * 1024 },
  );
  return JSON.parse(stdout);
}

function getCloudExtra(dateStr) {
  const p = join(PATHS.cloudQuota, `${dateStr}.json`);
  if (!existsSync(p)) return 0;
  try { return JSON.parse(readFileSync(p, 'utf8')).extra || 0; }
  catch { return 0; }
}

const prPromptCache = new Map();

function cachePrPrompt(repo, prNum, headBranch) {
  if (!prNum) return;
  const key = `${repo}:${prNum}`;
  if (!prPromptCache.has(key)) {
    const pid = extractPromptId(headBranch);
    prPromptCache.set(key, pid);
  }
}

function lookupPrPrompt(repo, prNum) {
  if (!prNum) return null;
  return prPromptCache.get(`${repo}:${prNum}`) || null;
}

// --- REQ 1 (M2-1124-F): BUSY 러너 실행 중 잡 표시 ---

const busyPrPromptCache = new Map(); // "repo:prNum" → { promptId, fetchedAt }
const BUSY_CACHE_MS = 120_000;

async function fetchBusyPromptId(repo, prNum) {
  if (!repo || !prNum) return null;
  const key = `${repo}:${prNum}`;
  const cached = busyPrPromptCache.get(key);
  if (cached && Date.now() - cached.fetchedAt < ghCacheMs(BUSY_CACHE_MS)) return cached.promptId;

  // prPromptCache 에 이미 있으면 기본값으로 사용
  let promptId = lookupPrPrompt(repo, String(prNum)) || null;

  try {
    // 마지막 커밋 메시지 ID 우선 (stacked PR 대응)
    const commits = await ghApi(`repos/${repo}/pulls/${prNum}/commits?per_page=100`);
    if (Array.isArray(commits) && commits.length > 0) {
      const lastMsg = commits[commits.length - 1].commit?.message || '';
      const commitId = extractPromptId(lastMsg);
      if (commitId) promptId = commitId;
    }
  } catch {}

  busyPrPromptCache.set(key, { promptId, fetchedAt: Date.now() });
  return promptId;
}

async function buildBusyJobMap(allJson, localStates) {
  const result = new Map(); // runnerName → { pr, promptId, jobName, runningMin }
  const fromAllJson = [
    ...(allJson?.ci?.data?.heavy?.in_progress || []),
    ...(allJson?.ci?.data?.light?.in_progress || []),
  ];
  // 로컬 상태로 보완: allJson 미반영 러너가 local 에서 running 이면 추가
  const coveredRunners = new Set(fromAllJson.filter(j => j.runner).map(j => j.runner));
  const localExtra = (localStates || [])
    .filter(s => s.running && !coveredRunners.has(s.name))
    .map(s => ({ runner: s.name, repo: s.repo, pr: '-', job: s.jobName || '', running_min: s.runningMin ?? null }));
  const inProgressAll = [...fromAllJson, ...localExtra];

  await Promise.all(inProgressAll.filter(j => j.runner).map(async j => {
    const prNum = (j.pr || '').replace('#', '');
    const promptId = await fetchBusyPromptId(j.repo, prNum || null);
    result.set(j.runner, {
      pr: j.pr || '-',
      promptId,
      jobName: j.job || '',
      runningMin: j.running_min ?? null,
    });
  }));
  return result;
}

const BUSY_MARKER = '\x1b[33m●BUSY\x1b[0m';

function enhanceBusyLines(lines, busyJobMap) {
  if (!busyJobMap || !busyJobMap.size) return lines;
  return lines.map(line => {
    const busyIdx = line.indexOf(BUSY_MARKER);
    if (busyIdx === -1) return line;

    // prefix 에서 러너 이름 추출 (ANSI 제거 후 두 번째 토큰)
    const prefix = line.slice(0, busyIdx);
    const plainPrefix = prefix.replace(/\x1b\[[0-9;]*m/g, '');
    const tokens = plainPrefix.trim().split(/\s+/);
    // tokens[0] = "fork-heavy", tokens[1] = "curiocity-mac-fork"
    const runnerName = tokens[1];
    if (!runnerName) return line;

    const details = busyJobMap.get(runnerName);
    if (!details) return line;

    const { pr, promptId, jobName, runningMin } = details;
    const parts = [pr || '-'];
    if (promptId) parts.push(promptId);
    if (jobName) parts.push(jobName);
    if (runningMin != null) parts.push(`${runningMin}분째`);

    const jobStr = parts.join(' · ');
    const colorCode = typeof runningMin === 'number' && runningMin >= 25 ? '\x1b[31m'
      : typeof runningMin === 'number' && runningMin >= 15 ? '\x1b[33m' : '';
    return prefix + BUSY_MARKER + '  ' + colorCode + jobStr + '\x1b[0m';
  });
}

// 늘 켜져 있어야 하는 러너 — runner-config.json 한 곳에서 정한다 (없으면 null = iMac 만)
const alwaysOnRunners = () => readCiWatchConfig(REPO_ROOT)?.always_on_runners || null;

// 대기 줄 이름: PR 이면 storeport#1029 · 없으면 storeport:main
export function queuedDisplay(repo, prNum, headBranch) {
  return prNum ? `${repoShort(repo)}#${prNum}` : `${repoShort(repo)}:${headBranch || '-'}`;
}

// GitHub 에서 대기열(queued) + 러너 목록만 조회.
// 로컬 self-hosted 실행 중인 잡은 local-ci.mjs 에서 직접 읽음 → GitHub 호출 불필요.
async function fetchQueuedForRepo(repo) {
  const [qData, runnerData] = await Promise.all([
    ghApi(`repos/${repo}/actions/runs?status=queued&per_page=20`).catch(() => null),
    // R0-1219-BY: 전에는 runs?status=in_progress 를 불렀는데 그 응답에는 runner 칸이 없어 늘 빈 결과였다 → 러너 목록으로 맞바꿈(호출 수 그대로)
    ghApi(`repos/${repo}/actions/runners?per_page=100`).catch(() => null),
  ]);

  const queued = [];
  for (const run of ((qData && qData.workflow_runs) || [])) {
    if (isMarkerJob(run.name)) continue;
    const prNum = run.pull_requests?.[0]?.number || null;
    const prStr = prNum ? `#${prNum}` : (run.head_branch || '-');
    const promptId = extractPromptId(run.head_branch) || extractPromptId(run.name) || null;
    if (prNum) cachePrPrompt(repo, String(prNum), run.head_branch);
    queued.push({
      repo, prNum, pr: prStr,
      display: queuedDisplay(repo, prNum, run.head_branch),
      prompt_id: promptId,
      check: run.name || '',
      queued_min: minSince(run.created_at),
      head_branch: run.head_branch,
      run_id: run.id,
      created_at: run.created_at,
      light: isLightWorkflow(run.name),
    });
  }

  return { queued, runners: parseGhRunners(repo, runnerData, Date.now(), alwaysOnRunners()), ok: !!qData };
}

async function fetchGhQueueAndCloud() {
  const results = await Promise.all(REPOS.map(r => fetchQueuedForRepo(r).catch(() => ({ queued: [], runners: null, ok: false }))));
  const heavy = { queued: [] };
  const light = { queued: [] };

  for (const { queued } of results) {
    for (const q of queued) (q.light ? light : heavy).queued.push(q);
  }
  const ghRunners = { byRepo: Object.fromEntries(REPOS.map((r, i) => [r, results[i].runners])) };

  heavy.queued.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  light.queued.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

  // M0-1127-F: 리포별 main 최신 CI 상태 (실패·시작실패·미실행 경보용) — 같은 주기에 얹음
  const mainCiStatus = await fetchMainCiStatusAll().catch(() => ({}));
  return { heavy, light, ghRunners, mainCiStatus, ok: results.every(r => r.ok) };
}

/**
 * MAIN_CI_WORKFLOWS 에 정의된 각 리포에 대해 main 최신 커밋 + 그 커밋의 주 워크플로 run 을 반환.
 * 반환: { [fullRepo]: { commit, commitAtMs, latestRun | null } | null }
 *
 * API 호출: 리포당 2회 (branches/<가지> + actions/runs?head_sha=<커밋>)
 *   - 실행 없음이면 커밋 파일 조회 +1 · 실패면 jobs 조회 +1 · 한 커밋에 실행이 100개를 넘으면 +1
 */
async function fetchMainCiStatusAll() {
  const workflows = loadMainCiWorkflows();
  const repos = Object.keys(workflows);
  const pairs = await Promise.all(
    repos.map(r => fetchMainCiStatusForRepo(r).catch(() => null).then(v => [r, v])),
  );
  return Object.fromEntries(pairs);
}

export async function fetchMainCiStatusForRepo(fullRepo, { api = ghApi } = {}) {
  const workflows = loadMainCiWorkflows();
  const cfg = workflows[fullRepo];
  if (!cfg) return null;

  const branchName = cfg.branch || 'main';
  const branch = await api(`repos/${fullRepo}/branches/${branchName}`).catch(() => null);
  if (!branch?.commit?.sha) return null;
  const commit = branch.commit.sha;
  const commitDateIso = branch.commit.commit?.committer?.date
    || branch.commit.commit?.author?.date
    || null;
  const commitAtMs = commitDateIso ? Date.parse(commitDateIso) : null;

  // M1-1219-F: 커밋으로 직접 찾는다. 예약 실행도 같은 커밋에 달리므로(하루 10여 개) 한 번에 100건을 받는다.
  const runsUrl = `repos/${fullRepo}/actions/runs?head_sha=${commit}&branch=${encodeURIComponent(branchName)}&per_page=100`;
  const runsData = await api(runsUrl).catch(() => null);
  let lookupFailed = !Array.isArray(runsData?.workflow_runs);
  let runs = lookupFailed ? [] : runsData.workflow_runs;
  // 한 커밋에 100건이 넘게 쌓이면 맨 처음의 push 실행이 잘린다 → push 실행만 한 번 더 받는다.
  if (runsData?.total_count > runs.length) {
    const pushData = await api(`${runsUrl}&event=push`).catch(() => null);
    if (Array.isArray(pushData?.workflow_runs)) runs = [...runs, ...pushData.workflow_runs];
    else lookupFailed = true;
  }

  // 주 워크플로 run 필터
  const wfPathSet = new Set((cfg.paths || []).map(p => p.toLowerCase()));
  const wfNameSet = new Set((cfg.names || []).map(n => n.toLowerCase()));
  const matches = runs.filter(r => {
    const p = String(r.path || '').toLowerCase();
    const n = String(r.name || '').toLowerCase();
    return (p && wfPathSet.has(p)) || (n && wfNameSet.has(n));
  });

  // commit 매칭 run 선택 — 없으면 null (= 미실행 · N분 문턱으로 경보 판정)
  // fork 처럼 복수 워크플로가 있을 때는 그중 "가장 나쁜" run 하나로 대표.
  const commitRuns = matches.filter(r => r.head_sha === commit);
  const chosen = chooseWorstRun(commitRuns);

  // M0-1127-H 권고-1: run 없음 + paths_ignore 있을 때 "docs-only 커밋 여부" 확인.
  // 커밋의 변경 파일 전부가 paths_ignore 에 해당하면 commitIsPathsIgnored=true →
  // computeMainCiAlerts 가 no_run 경보를 억제한다 ("실행 없음" 거짓 경보 억제).
  // M1-1219-HA: paths_only 는 반대 — 하나도 해당하지 않으면 안 도는 것이 정상.
  let commitIsPathsIgnored = false;
  const only = cfg.paths_only || [];
  if (!chosen && !lookupFailed && ((cfg.paths_ignore || []).length > 0 || only.length > 0)) {
    const commitData = await api(`repos/${fullRepo}/commits/${commit}`).catch(() => null);
    if (!commitData) lookupFailed = true; // docs 만 바뀐 커밋인지 알 수 없음
    const files = Array.isArray(commitData?.files)
      ? commitData.files.map(f => String(f.filename || ''))
      : null;
    if (files && files.length > 0) {
      commitIsPathsIgnored = isCommitFullyPathsIgnored(files, cfg.paths_ignore)
        || (only.length > 0 && !files.some(f => isCommitFullyPathsIgnored([f], only)));
    }
  }

  // 기록 커밋이 뒤에 쌓여도 마지막 코드 커밋의 빨강이 가려지지 않게, 그 실행을 대신 본다.
  let lastCodeRun = null;
  if (commitIsPathsIgnored && only.length > 0) {
    const file = cfg.paths[0].split('/').pop();
    const d = await api(`repos/${fullRepo}/actions/workflows/${file}/runs?branch=${encodeURIComponent(branchName)}&event=push&per_page=1`).catch(() => null);
    lastCodeRun = d?.workflow_runs?.[0] || null;
    if (!d) { lookupFailed = true; commitIsPathsIgnored = false; } // 빨강인지 모르는데 조용히 넘기지 않는다
  }

  const shown = chosen || lastCodeRun;
  let latestRun = shown ? normalizeRun(shown) : null;

  // M0-1202-E REQ2: 실패 run 이면 jobs API 로 "env 실패(체크아웃 취소·러너 오프라인)" vs "code 실패" 구분.
  if (latestRun && _isFailingConclusion(latestRun.conclusion)) {
    try {
      const jobsData = await api(`repos/${fullRepo}/actions/runs/${latestRun.runId}/jobs?per_page=100`);
      const jobs = Array.isArray(jobsData?.jobs) ? jobsData.jobs : [];
      latestRun = { ...latestRun, failureKind: classifyMainCiFailure({ jobs }), jobsCount: jobs.length };
    } catch {
      // jobs API 실패 시 failureKind 미설정 → 기존처럼 코드 실패로 처리.
    }
  }

  return {
    commit: lastCodeRun?.head_sha || commit,
    commitAtMs,
    latestRun,
    commitIsPathsIgnored,
    lookupFailed,
  };
}

function _isFailingConclusion(c) {
  const s = String(c || '').toLowerCase();
  return s === 'failure' || s === 'cancelled' || s === 'timed_out';
}

/**
 * main CI run 의 실패 원인 분류 (M0-1202-E REQ2).
 * - 'env'  = 전부 체크아웃 취소 / 러너 오프라인류 → 재실행으로 복구 가능
 * - 'code' = 실제 테스트·빌드 실패 → 다음 PR 머지 금지
 *
 * 입력: { jobs: Array<{ conclusion, name, steps: [{name, conclusion}]}> }
 * jobs 없음/비었음 → 보수적으로 'code'.
 */
export function classifyMainCiFailure({ jobs }) {
  if (!Array.isArray(jobs) || jobs.length === 0) return 'code';
  const failing = jobs.filter(j => _isFailingConclusion(j.conclusion));
  if (failing.length === 0) return 'code';
  return failing.every(j => _jobLooksLikeEnv(j)) ? 'env' : 'code';
}

function _jobLooksLikeEnv(job) {
  const c = String(job.conclusion || '').toLowerCase();
  const steps = Array.isArray(job.steps) ? job.steps : [];
  const badStep = steps.find(s => {
    const sc = String(s.conclusion || '').toLowerCase();
    const n  = String(s.name || '').toLowerCase();
    if (!(sc === 'cancelled' || sc === 'failure')) return false;
    return n.includes('checkout')
      || n.includes('set up job')
      || n.includes('set up runner')
      || n.includes('complete job');
  });
  if (c === 'cancelled') {
    // cancelled 는 대체로 setup/checkout 에서 끊김 → env.
    // steps 정보가 아예 없으면 cancelled 를 env 로 보수적 분류.
    if (steps.length === 0) return true;
    return !!badStep;
  }
  if (c === 'failure') {
    // failure 는 테스트 실패 가능성이 큼 → Checkout/Set up runner 단계가 실패/취소일 때만 env.
    return !!badStep;
  }
  // timed_out 등은 env 로 보기 애매 → code 로 분류.
  return false;
}

function chooseWorstRun(runs) {
  if (!runs?.length) return null;
  // 우선순위: startup_failure > failure > timed_out > cancelled > in_progress/queued > success > neutral/skipped
  const rank = {
    startup_failure: 100,
    action_required: 95,
    failure: 90,
    timed_out: 85,
    cancelled: 80,
    '': 50,
    success: 10,
    neutral: 5,
    skipped: 1,
    stale: 1,
  };
  let best = runs[0];
  for (const r of runs) {
    const rc = (r.conclusion || '').toLowerCase();
    const bc = (best.conclusion || '').toLowerCase();
    if ((rank[rc] ?? 50) > (rank[bc] ?? 50)) best = r;
  }
  return best;
}

function normalizeRun(run) {
  const createdAtMs = run.created_at ? Date.parse(run.created_at) : null;
  const startedAtMs = run.run_started_at ? Date.parse(run.run_started_at) : createdAtMs;
  const updatedAtMs = run.updated_at ? Date.parse(run.updated_at) : null;
  const durationMs = (updatedAtMs && startedAtMs) ? Math.max(0, updatedAtMs - startedAtMs) : null;
  return {
    name: run.name || '',
    path: run.path || '',
    status: run.status || '',
    conclusion: run.conclusion || '',
    createdAtMs,
    startedAtMs,
    updatedAtMs,
    durationMs,
    // jobs_count 는 /actions/runs 응답에 없음 — 사이즈가 0초/0잡 판단은 duration 으로 대체.
    jobsCount: null,
    runId: run.id || null,
  };
}

// rate_limit 잔여량 확인 (1분 캐시)
// M1-1215-A: `rate_limit` 호출 1번을 route-heavy.sh 읽기 1번으로 바꿈 — 남은 호출 수는 응답 머리글에 있다(호출 수 그대로).
let cloudLimitReadOk = false;
async function checkRateLimit() {
  if (Date.now() - rateLimitCheckedAt < 60_000) return;
  let out = '';
  try {
    ({ stdout: out } = await execFileAsync(
      'gh', ['api', '-i', ROUTE_ENDPOINT, '-H', 'Accept: application/vnd.github.raw'],
      { timeout: 10_000, maxBuffer: 4 * 1024 * 1024 },
    ));
  } catch (e) { out = e?.stdout || ''; } // 404 · 403 에도 머리글은 온다
  const { remaining, limit } = parseRouteResponse(out);
  cloudLimitReadOk = limit != null;
  saveCloudLimit(limit);
  if (remaining != null) { rateLimitRemaining = remaining; rateLimitCheckedAt = Date.now(); }
}

// v1.25(M0-1127-I): sources-local.readAllJson 를 그대로 재사용 — 두 위치 중 at 최신 선택.
// PATHS 를 테스트에서 override 하기 위해 getter 함수로 포장.
export function readAllJson(pathsOverride) {
  const p = pathsOverride || PATHS;
  return readAllJsonFromSources({ runnersAll: p.runnersAll, runnersAllLegacy: p.runnersAllLegacy });
}

// v1.49 (M1-1211-I): 로컬 imac.json · origin ts 보정 읽기 제거 — gh-truth.refreshGhTruth 가 origin/main 을 fetch 후 읽음.

// v1.59 (M1-1219-D): scripts/ci-box/health.sh 가 적는 까닭 → 쉬운 말.
const IMAC_REASON_TEXT = [
  [/^tmp_cleanup_overdue_(\d+)h_gt_\d+$/, n => `청소가 ${n}시간 밀림`],
  [/^root_disk_(\d+)gb_lt_\d+$/, n => `남은 자리 ${n}GB`],
  [/^runner_disk_(\d+)gb_lt_\d+$/, n => `시험 폴더 남은 자리 ${n}GB`],
  [/^memory_free_(\d+)pct_lt_\d+$/, n => `남은 메모리 ${n}%`],
  [/^runners_(\d+)_lt_(\d+)$/, (n, want) => `러너 ${want}개 중 ${n}개만 켜짐`],
  [/^github_latency_(\d+)ms_gt_\d+$/, n => `GitHub 응답이 느림(${(n / 1000).toFixed(1)}초)`],
  [/^unknown_runners$/, () => '러너 수를 못 셈'],
  [/^unknown_netspeed$/, () => '인터넷 속도를 못 잼'],
  [/^unknown_tailscale$/, () => '원격 접속(tailscale) 상태를 못 읽음'],
];

/** 까닭 하나 → 쉬운 말. 모르는 까닭은 원문 그대로. */
export function imacReasonText(reason) {
  const raw = String(reason);
  for (const [re, toText] of IMAC_REASON_TEXT) {
    const m = raw.match(re);
    if (m) return toText(...m.slice(1));
  }
  return raw;
}

/**
 * iMac 이 스스로 적은 health 가 ok 가 아니면 경보 한 줄. 칸이 없으면(옛 형식) 경보 없음.
 * 표시 전용 — iMac 생사 판정(judgeImacCi)과 배차에는 쓰지 않는다.
 */
function imacHealthAlerts(imacJson, { stale = false } = {}) {
  const health = imacJson?.health;
  if (health == null || health === 'ok') return [];
  const reasons = Array.isArray(imacJson.reasons) ? imacJson.reasons : [];
  // 못 잰 것(unknown_*)은 health 를 바꾼 까닭이 아니라서 뒤로 보낸다.
  const isUnknown = x => /^unknown_/.test(String(x));
  const sorted = [...reasons.filter(x => !isUnknown(x)), ...reasons.filter(isUnknown)];
  const text = sorted.length ? sorted.map(imacReasonText).join(' · ') : `이상 있음 · 까닭은 안 적힘(health=${health})`;
  return [{
    type: 'imac_health',
    severity: health === 'warn' ? 'yellow' : 'red',
    msg: `iMac ${text}${stale ? ' (끊기기 전 마지막 보고)' : ''}`,
  }];
}

/**
 * iMac heartbeat 경보 판정 — pure 함수 (단위 테스트 가능).
 * @param {object|null} imacJson   status/ci-box/imac.json (파일 없으면 null)
 * @param {number}      nowMs      판정 기준 시각 (Date.now())
 * @param {object}      opts
 * @param {number}      [opts.thresholdMin]  경보 발동 문턱(분) — 기본 HB_STALE_MIN
 * @param {string|null} [opts.bestTsIso]     로컬+origin 중 최신 ts (null 이면 imacJson.ts 사용)
 */
export function computeImacHbAlerts(imacJson, nowMs, { thresholdMin = HB_STALE_MIN, bestTsIso = null } = {}) {
  const tsIso = bestTsIso || imacJson?.ts || null;
  if (!tsIso) {
    return [{
      type: 'imac_heartbeat_missing',
      msg: 'iMac CI 러너 heartbeat 파일 없음 (status/ci-box/imac.json) · 모든 CI 가 iMac 전용',
    }];
  }
  const hbAgeMin = Math.round((nowMs - new Date(tsIso).getTime()) / 60_000);
  // WIB(UTC+7) HH:MM — Kyu 가 진짜 끊김 여부를 즉시 판단할 수 있도록
  const lastHbWib = new Date(new Date(tsIso).getTime() + 7 * 3600_000).toISOString().slice(11, 16);
  if (hbAgeMin >= thresholdMin) {
    return [{
      type: 'imac_heartbeat_stale',
      msg: `iMac CI 러너 heartbeat 끊김 · ${hbAgeMin}분 · 마지막 ${lastHbWib} WIB (모든 CI 가 iMac 전용 — 즉시 복구 필요)`,
    }, ...imacHealthAlerts(imacJson, { stale: true })];
  }
  return imacHealthAlerts(imacJson);
}

/**
 * 리포별 main 최신 push 커밋의 주 워크플로 상태 → 경보 판정 (pure 함수).
 *
 * 입력 statusMap: { [fullRepo]: { commit, commitAtMs, latestRun | null } }
 *   latestRun: { conclusion, status, createdAtMs, startedAtMs, updatedAtMs, durationMs, jobsCount }
 *
 * 경보 조건 (M0-1127-F · ledger/decision-storeport-ci-dead-20261127.md):
 *   1) 실패              — conclusion ∈ {failure, cancelled, timed_out}
 *   2) 시작 실패          — conclusion === 'startup_failure' OR
 *                          (conclusion === 'failure' AND (jobs_count === 0 OR duration < 5s))
 *                          → "워크플로 파일 오류 의심"
 *   3) 미실행             — latestRun === null AND push 뒤 noRunThresholdMin 경과
 *   4) 확인 못 함         — 3) 과 같지만 GitHub 조회가 실패(lookupFailed) → 노랑 · 머지 금지로 단정하지 않음
 *
 * 성공(success · neutral · skipped) · 현재 실행 중(status === 'in_progress'/'queued') → 경보 없음.
 *
 * @param {Object}  statusMap            리포별 상태
 * @param {number}  nowMs                판정 기준 시각 (Date.now())
 * @param {Object}  opts
 * @param {number}  [opts.noRunThresholdMin]  push 뒤 CI 미실행 경보 문턱 (기본 15분)
 * @param {boolean} [opts.detectStartFailure] 시작 실패 감지 on/off (기본 true · 테스트 검증의 검증용)
 * @returns {Array<{type:string, msg:string}>}
 */
export function computeMainCiAlerts(statusMap, nowMs, {
  noRunThresholdMin = MAIN_CI_NO_RUN_MIN,
  detectStartFailure = true,
} = {}) {
  const alerts = [];
  const entries = Object.entries(statusMap || {});
  for (const [fullRepo, info] of entries) {
    if (!info) continue;
    const { commit, commitAtMs, latestRun } = info;
    if (!commit) continue;
    const commit7 = String(commit).slice(0, 7);
    const repoShortName = String(fullRepo).split('/').pop();
    const commitAgeMin = commitAtMs != null
      ? Math.max(0, Math.round((nowMs - commitAtMs) / 60_000))
      : null;
    const ageText = commitAgeMin != null ? `${commitAgeMin}분 전` : '시각 모름';

    if (!latestRun) {
      // M0-1127-H 권고-1: 커밋의 변경 파일 전부가 paths_ignore 에 해당하면
      // 애초에 run 이 생성되지 않는 것이 정상 — "실행 없음" 거짓 경보 억제.
      if (info.commitIsPathsIgnored === true) continue;
      if (commitAgeMin != null && commitAgeMin >= noRunThresholdMin) {
        if (info.lookupFailed === true) {
          alerts.push({
            type: 'main_ci_unknown',
            severity: 'yellow',
            msg: `${repoShortName} main CI 확인 못 함 · ${commit7} · GitHub 조회 실패 — 다음 조회 때 다시 확인`,
          });
          continue;
        }
        alerts.push({
          type: 'main_ci_no_run',
          msg: `${repoShortName} main CI 실행 없음 · ${commit7} · ${ageText} — 다음 PR 머지 금지`,
        });
      }
      continue;
    }

    const status = String(latestRun.status || '').toLowerCase();
    if (status === 'in_progress' || status === 'queued' || status === 'waiting' || status === 'pending') {
      // 아직 실행 중 → 판정 보류
      continue;
    }

    const conclusion = String(latestRun.conclusion || '').toLowerCase();
    const durationMs = latestRun.durationMs != null ? Number(latestRun.durationMs) : null;
    const jobsCount = latestRun.jobsCount != null ? Number(latestRun.jobsCount) : null;

    const isStartFailure = detectStartFailure && (
      conclusion === 'startup_failure'
      || conclusion === 'action_required'
      || (conclusion === 'failure' && (
        jobsCount === 0
        || (durationMs != null && durationMs >= 0 && durationMs < 5000)
      ))
    );

    if (isStartFailure) {
      alerts.push({
        type: 'main_ci_start_failure',
        msg: `${repoShortName} main CI 실패 · ${commit7} · ${ageText} · 워크플로 파일 오류 의심 — 다음 PR 머지 금지`,
      });
      continue;
    }

    if (conclusion === 'failure' || conclusion === 'cancelled' || conclusion === 'timed_out') {
      // M0-1202-E REQ2: env 실패(체크아웃 취소·러너 오프라인) 와 code 실패 구분.
      if (latestRun.failureKind === 'env') {
        alerts.push({
          type: 'main_ci_env_failure',
          severity: 'yellow',
          msg: `${repoShortName} main CI 환경 실패(체크아웃 취소 · MBP) · ${commit7} · ${ageText} · 재실행 필요`,
        });
      } else {
        alerts.push({
          type: 'main_ci_failure',
          severity: 'red',
          msg: `${repoShortName} main CI 실패 · ${commit7} · ${ageText} — 다음 PR 머지 금지`,
        });
      }
      continue;
    }
    // success · neutral · skipped · stale · '' → 경보 없음
  }
  return alerts;
}

// W9: actions-runner dir basename → { repo, role }
function classifyRunnerDir(dirName) {
  const n = String(dirName || '').toLowerCase();
  return {
    repo: n.includes('fork') ? 'fork' : 'storeport',
    role: n.includes('light') ? 'light' : 'heavy',
  };
}

// W7: 오늘 CI PR 수 (storeport+fork · marker 제외)
function computeTodayPRCount(dateStr) {
  const p = join(PATHS.ciJsonl, `${dateStr}.jsonl`);
  if (!existsSync(p)) return 0;
  try {
    const records = readJsonlFile(p);
    const prSet = new Set();
    for (const r of records) {
      if (isMarkerRecord(r)) continue;
      const pr = String(r.pr || '');
      if (!pr || pr === '-' || pr === '0') continue;
      prSet.add(`${r.repo}:${pr}`);
    }
    return prSet.size;
  } catch { return 0; }
}

// W7: 오늘 claim started/done 프롬프트 수 (WIB 날짜 기준)
function computeTodayPTCount(dateStr) {
  if (!existsSync(PATHS.claims)) return 0;
  try {
    const files = readdirSync(PATHS.claims);
    let count = 0;
    for (const f of files) {
      if (!f.endsWith('.json')) continue;
      try {
        const d = JSON.parse(readFileSync(join(PATHS.claims, f), 'utf8'));
        if (d.state !== 'started' && d.state !== 'done') continue;
        if (!d.at) continue;
        // WIB = UTC+7
        const wibDate = new Date(new Date(d.at).getTime() + 7 * 3600_000)
          .toISOString().slice(0, 10);
        if (wibDate === dateStr) count++;
      } catch {}
    }
    return count;
  } catch { return 0; }
}

// W7: 오늘 잡 수 (isCountableJob — marker·skipped·cancelled·neutral 제외)
function computeTodayJobCount(dateStr) {
  const p = join(PATHS.ciJsonl, `${dateStr}.jsonl`);
  if (!existsSync(p)) return 0;
  try {
    return readJsonlFile(p).filter(isCountableJob).length;
  } catch { return 0; }
}

// W8: pool×machine 최근 완료 시각 (분 ago) · 10분 내만 의미있음
function buildMachineRecentStats(dateStr) {
  const p = join(PATHS.ciJsonl, `${dateStr}.jsonl`);
  if (!existsSync(p)) return {};
  try {
    const records = readJsonlFile(p);
    const latest = {};
    for (const r of records) {
      if (!isCountableJob(r)) continue;
      if (!r.completed_at) continue;
      const kind = classifyMachine(r.runner_name);
      if (kind !== 'mbp' && kind !== 'imac') continue;
      const { repo, role } = classifyRunner(r.runner_name);
      const key = `${repo}-${role}-${kind}`;
      if (!latest[key] || r.completed_at > latest[key]) latest[key] = r.completed_at;
    }
    const now = Date.now();
    const result = {};
    for (const [k, ts] of Object.entries(latest)) {
      result[k] = Math.round((now - new Date(ts).getTime()) / 60_000);
    }
    return result;
  } catch { return {}; }
}

// W10: 오늘 클라우드 PR 고유 Set + 카운트 (isCountableJob 기준)
export function computeCloudTodayPRStats(dateStr) {
  const p = join(PATHS.ciJsonl, `${dateStr}.jsonl`);
  if (!existsSync(p)) return { count: 0, prSet: new Set() };
  try {
    const records = readJsonlFile(p);
    const prSet = new Set();
    for (const r of records) {
      if (r.runner_kind !== 'cloud') continue;
      if (!isCountableJob(r)) continue;
      const pr = r.pr;
      if (!pr || pr === '-' || pr === 0 || pr === '0') continue;
      prSet.add(`${r.repo}:${pr}`);
    }
    return { count: prSet.size, prSet };
  } catch { return { count: 0, prSet: new Set() }; }
}

// W10: 오늘 클라우드 연결 PT 수 (pipeline artifact.pr_number × cloudPrSet 교집합)
export function computeCloudTodayPT(dateStr, cloudPrSet) {
  if (!cloudPrSet || cloudPrSet.size === 0) return 0;
  const pipelineDir = join(REPO_ROOT, 'status', 'pipeline');
  if (!existsSync(pipelineDir)) return 0;
  try {
    const monthDay = dateStr.slice(5, 7) + dateStr.slice(8, 10);
    let files;
    try { files = readdirSync(pipelineDir); } catch { return 0; }
    const todayFiles = files.filter(f => f.includes(`-${monthDay}-`) && f.endsWith('.jsonl'));
    let count = 0;
    for (const f of todayFiles) {
      try {
        const events = readFileSync(join(pipelineDir, f), 'utf8').trim().split('\n').filter(Boolean)
          .map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
        const artifact = events.find(e => e.event === 'artifact' && e.pr_number != null);
        if (!artifact) continue;
        const prKey = `${artifact.repo}:${artifact.pr_number}`;
        if (cloudPrSet.has(prKey)) count++;
      } catch {}
    }
    return count;
  } catch { return 0; }
}

// W10(기계별): pipeline artifact 에서 prSet 교집합으로 PT 카운트 (범용 · cloud/mbp/imac 공유)
export function computePTForPRSet(dateStr, prSet) {
  if (!prSet || prSet.size === 0) return 0;
  const pipelineDir = join(REPO_ROOT, 'status', 'pipeline');
  if (!existsSync(pipelineDir)) return 0;
  try {
    const monthDay = dateStr.slice(5, 7) + dateStr.slice(8, 10);
    let files;
    try { files = readdirSync(pipelineDir); } catch { return 0; }
    const todayFiles = files.filter(f => f.includes(`-${monthDay}-`) && f.endsWith('.jsonl'));
    let count = 0;
    for (const f of todayFiles) {
      try {
        const events = readFileSync(join(pipelineDir, f), 'utf8').trim().split('\n').filter(Boolean)
          .map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
        const artifact = events.find(e => e.event === 'artifact' && e.pr_number != null);
        if (!artifact) continue;
        const prKey = `${artifact.repo}:${artifact.pr_number}`;
        if (prSet.has(prKey)) count++;
      } catch {}
    }
    return count;
  } catch { return 0; }
}

// W10(기계별): JSONL 에서 machineKind(mbp/imac) 기준 오늘 고유 PR 집계
// isCountableJob 과 같은 필터 기준 사용 (단일 집계 함수 원칙)
export function computeMachineTodayPRStats(dateStr, machineKind) {
  const p = join(PATHS.ciJsonl, `${dateStr}.jsonl`);
  if (!existsSync(p)) return { count: 0, prSet: new Set() };
  try {
    const records = readJsonlFile(p);
    const prSet = new Set();
    for (const r of records) {
      if (!isCountableJob(r)) continue;
      if (classifyMachine(r.runner_name) !== machineKind) continue;
      const pr = String(r.pr || '');
      if (!pr || pr === '-' || pr === '0') continue;
      prSet.add(`${r.repo}:${pr}`);
    }
    return { count: prSet.size, prSet };
  } catch { return { count: 0, prSet: new Set() }; }
}

// --- 마지막 완료 CI (JSONL + gh run list 폴백) ---

const lastCiGhCache = new Map(); // repo → { data, fetchedAt }

export function readLastCiFromJsonl(dateStr) {
  const jsonlPath = join(PATHS.ciJsonl, `${dateStr}.jsonl`);
  if (!existsSync(jsonlPath)) return {};
  try {
    const records = readJsonlFile(jsonlPath);
    const byRepo = {};
    for (const r of records) {
      if (!r.completed_at || !r.repo || isMarkerRecord(r)) continue;
      if (!byRepo[r.repo] || r.completed_at > byRepo[r.repo].completed_at) {
        byRepo[r.repo] = r;
      }
    }
    return byRepo;
  } catch { return {}; }
}

const _MARKER_WORKFLOW_NAMES = new Set([
  'ci-summary', 'cancel-on-close', 'route', 'feature-map-route',
  'changes-filter', 'markers-and-forbidden', 'build-index', 'workflow-lint',
]);
function _isMarkerWorkflow(run) {
  if (!run) return false;
  const n = String(run.workflowName || run.name || '').toLowerCase().trim();
  return _MARKER_WORKFLOW_NAMES.has(n) || n.startsWith('ci-summary');
}

async function fetchLastCiGh(repo) {
  const cached = lastCiGhCache.get(repo);
  if (cached && Date.now() - cached.fetchedAt < ghCacheMs(CI_LAST_CACHE_MS)) return cached.data;
  try {
    const { stdout } = await execFileAsync(
      'gh', ['run', 'list', '--repo', repo, '--status', 'completed', '--limit', '10',
             '--json', 'databaseId,name,conclusion,updatedAt,headBranch,event,workflowName,number'],
      { timeout: 10_000, maxBuffer: 512 * 1024 },
    );
    const runs = JSON.parse(stdout);
    const data = runs.find(r => !_isMarkerWorkflow(r)) || null;
    lastCiGhCache.set(repo, { data, fetchedAt: Date.now() });
    return data;
  } catch {
    if (cached) return cached.data;
    lastCiGhCache.set(repo, { data: null, fetchedAt: Date.now() });
    return null;
  }
}

async function getLastCiByRepo(dateStr) {
  const jsonlData = readLastCiFromJsonl(dateStr);
  // v1.30(M2-1129-N): JSONL 에 레코드가 있어도 항상 GH API 를 조회해 더 최신을 선택.
  // 뿌리: 허브 러너가 JSONL 에 쓰기를 멈춰도 GH 가 실제 최신 run 을 반환하므로
  //       stale JSONL 단독 의존 → 오경보(ci_stall) 발생이 차단됨.
  return Promise.all(REPOS.map(async repo => {
    const r = jsonlData[repo];
    const run = await fetchLastCiGh(repo).catch(() => null);
    const jsonlTime = r?.completed_at || null;
    const ghTime = run?.updatedAt || null;
    // 둘 다 없으면 완료 없음
    if (!jsonlTime && !ghTime) {
      return { repo, completed_at: null, conclusion: null, workflow: null, job: null, pr: null };
    }
    // GH 가 더 최신이면 GH 사용
    if (ghTime && (!jsonlTime || ghTime > jsonlTime)) {
      return { repo, completed_at: ghTime, conclusion: run.conclusion, workflow: run.workflowName || run.name, job: null, pr: null, as_of_ms: lastCiGhCache.get(repo)?.fetchedAt };
    }
    // JSONL 이 더 최신이거나 동일
    return { repo, completed_at: jsonlTime, conclusion: r.conclusion, workflow: r.workflow, job: r.job, pr: r.pr };
  }));
}

// M1-1218-D: 기록 빠짐 · 멈춤 의심 판정은 기록 파일이 적는 저장소만 센다. relay 는 heartbeat 커밋마다 CI 가 돌아 "방금 끝남" 이 늘 있다.
export function ciRecordedOnly(allJson, lastCiByRepo) {
  const scanned = allJson?.ci?.data?.repos_scanned;
  const repos = scanned?.length ? scanned : CI_RECORDED_REPOS;
  return lastCiByRepo.filter((x) => !x.repo || repos.includes(x.repo));
}

/**
 * 오늘 CI 기록 파일(status/ci/<날짜>.jsonl)이 빠졌나 — GitHub 가 아는 오늘 마지막 완료가 파일의 마지막보다 30분 넘게 새것이면 true.
 * 12-13: 러너가 pull 하며 기록 줄을 되돌려 "오늘 처리 2건 · 평균대기 0s" 로 보였다(감사 #5). 그런 숫자는 보이지 않는다.
 */
export function ciLogLeaking(jsonlLastIsos, ghLastIsos, dateStr) {
  const last = (l) => Math.max(0, ...l.map((t) => Date.parse(t) || 0));
  const gh = last(ghLastIsos.filter((t) => t && getWibDateStr(new Date(t)) === dateStr));
  return gh > 0 && gh - last(jsonlLastIsos) > 30 * 60_000;
}

// --- CI 요약 경보: 멈춤 의심 · playwright 건너뜀 ---

// M2-1213-AA: ① "마지막 완료 N분 전" 의 N 은 GitHub 를 조회한 시각까지만 센다 — 켜 두기만 한 화면에서 조회는 안 하고 분만 늘던 거짓 경보.
//             ② 러너가 지금 잡을 돌리고 있으면(running) 멈춤이 아니라 줄이 밀린 것 — 12-13 감사 #10.
export function computeCiSummaryAlerts(allJson, lastCiByRepo, dateStr, { running = false, runState = null } = {}) {
  const alerts = [];
  const heavyQueued = allJson?.ci?.data?.heavy?.queued || 0;
  const lightQueued = allJson?.ci?.data?.light?.queued || 0;
  // M1-1229-A: queue_wait 경보와 같은 숫자 — GitHub 대기열(runState)을 먼저, 없을 때만 all.json
  const oldestMin = (side) => runState?.[side]?.queued?.[0]?.queued_min ?? allJson?.ci?.data?.[side]?.oldest_queued_min ?? 0;
  const worstQueueMin = Math.max(oldestMin('heavy'), oldestMin('light'));
  const anyActive = heavyQueued > 0 || lightQueued > 0 ||
    (allJson?.ci?.data?.heavy?.in_progress?.length || 0) > 0 ||
    (allJson?.ci?.data?.cloud_in_progress?.length || 0) > 0;

  // CI 멈춤: 활성 잡이 있는데 마지막 완료가 30분+ 이상 전
  if (!running && anyActive) {
    const completedMins = ciRecordedOnly(allJson, lastCiByRepo)
      .filter(x => x.completed_at)
      .map(x => Math.round(((x.as_of_ms ?? Date.now()) - new Date(x.completed_at).getTime()) / 60_000));
    const minSinceCompleted = completedMins.length ? Math.min(...completedMins) : null;
    if (minSinceCompleted !== null && minSinceCompleted > 30) {
      alerts.push({ type: 'ci_stall', msg: `CI 멈춤 의심 (마지막 완료 ${minSinceCompleted}분 전)`, detail: `CI 멈춤 의심 (마지막 완료 ${minSinceCompleted}분 전)` });
    }
  }
  // CI 멈춤: 큐 대기 30분+
  if (worstQueueMin >= 30) {
    const msg = running ? `CI 줄 밀림 — 러너는 도는 중 (가장 오래 기다린 것 ${worstQueueMin}분)` : `CI 멈춤 의심 (대기 ${worstQueueMin}분)`;
    alerts.push({ type: 'ci_stall_queue', msg, detail: msg, ...(running ? { severity: 'yellow' } : {}) });
  }

  // playwright 건너뜀 → dim 안내
  const jsonlPath = join(PATHS.ciJsonl, `${dateStr}.jsonl`);
  if (existsSync(jsonlPath)) {
    try {
      const records = readJsonlFile(jsonlPath);
      const playwrightJobs = records.filter(r => r.job === 'playwright');
      const lastPlaywright = playwrightJobs[playwrightJobs.length - 1];
      if (lastPlaywright?.conclusion === 'skipped') {
        alerts.push({ type: 'playwright_skip', msg: 'heavy 미실행(선행 실패)', dim: true });
      }
    } catch {}
  }

  return alerts;
}

// --- M1-1217-AB: 실서버 e2e 빨강 경보 ---

const E2E_JOB = 'e2e · case 1 (실서버)';

const shiftDay = (dateStr, n) => new Date(Date.parse(`${dateStr}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const readCiDay = (day) => { try { return readJsonlFile(join(PATHS.ciJsonl, `${day}.jsonl`)); } catch { return []; } };

/** dateStr 부터 거꾸로 days 일치 기록에서 가장 최근에 끝난 실서버 e2e 1건. 취소·건너뜀·neutral 은 뺀다. 없으면 null. */
function lastE2eRun(dateStr, days) {
  for (let d = 0; d < days; d++) {
    const runs = readCiDay(shiftDay(dateStr, -d)).filter(r => r.job === E2E_JOB && String(r.workflow || '').startsWith('e2e-cd-pos')
      && r.completed_at && !['cancelled', 'skipped', 'neutral'].includes(r.conclusion));
    if (runs.length > 0) return runs.reduce((a, b) => (b.completed_at > a.completed_at ? b : a));
  }
  return null;
}

const E2E_STALE_HOURS = 36;
const E2E_LOOKBACK_DAYS = 7;

/** M1-1221-A: 실서버 e2e 의 마지막 실제 실행이 36시간을 넘었으면 1줄. 기록이 없으면 안 돌았다고 단정하지 않는다. */
export function computeE2eStaleAlert(dateStr, nowMs = Date.now()) {
  const last = lastE2eRun(dateStr, E2E_LOOKBACK_DAYS);
  const hours = last ? (nowMs - Date.parse(last.completed_at)) / 3_600_000 : null;
  if (hours != null && hours <= E2E_STALE_HOURS) return [];
  const msg = last
    ? `실서버 e2e 마지막 실행 ${Math.floor(hours)}시간 전 — ${E2E_STALE_HOURS}시간 넘음 · 밤 실행 확인`
    : `실서버 e2e 기록 없음 (최근 ${E2E_LOOKBACK_DAYS}일) — 돌았는지 모름`;
  return [{ type: 'e2e_stale', msg, detail: msg }];
}

/** 오늘(없으면 어제) 가장 최근에 끝난 실서버 e2e 1건이 빨강이면 경보 1개. */
export function computeE2eRedAlert(dateStr, nowMs = Date.now()) {
  const last = lastE2eRun(dateStr, 2);
  if (!last || (last.conclusion !== 'failure' && last.conclusion !== 'timed_out')) return [];
  const ref = String(last.workflow).split('storeport/')[1] || '';
  const sha = /^[0-9a-f]{40}$/.test(ref) ? ref.slice(0, 7) : null;
  const who = last.pr ? `#${last.pr}` : (sha || ref || 'PR 모름');
  const ago = Math.max(0, Math.round((nowMs - Date.parse(last.completed_at)) / 60_000));
  const msg = `실서버 e2e 빨강 · ${who} · ${ago}분 전 — 손님 화면 PR 머지 전 확인`;
  return [{ type: 'e2e_red', msg, detail: msg }];
}

/**
 * R0-1219-MM: storeport runner-watch 의 cloud-path 잡이 빨강 = 무거운 검사를 클라우드로 넘기는 길이 닫힘 · 곧 닫힘.
 * 2026-12-30 에 닫혔는데 아무 화면에도 안 보였다. 오늘 · 어제 기록에서 가장 최근에 끝난 1건만 본다.
 */
export function computeCloudPathAlert(dateStr) {
  const last = [dateStr, shiftDay(dateStr, -1)].flatMap(readCiDay)
    .filter(r => r.job === 'cloud-path' && r.workflow === 'runner-watch' && r.completed_at && ['success', 'failure'].includes(r.conclusion))
    .reduce((a, b) => (!a || b.completed_at > a.completed_at ? b : a), null);
  if (last?.conclusion !== 'failure') return [];
  const msg = '무거운 검사의 클라우드 길 닫힘(또는 곧 닫힘) — storeport runner-watch 의 cloud-path 잡에 까닭';
  return [{ type: 'cloud_path_closed', severity: 'yellow', msg, detail: msg }];
}

/**
 * status/ci/<date>.jsonl 에서 실제 검사 잡(마커 제외)만 집계
 */
export function readRealCloudData(dateStr, limit, limitState = 'unknown') {
  // isCountableJob: 마커·skipped·cancelled·neutral 모두 제외 (W2 단일 집계 함수)
  const all = readCiDay(dateStr);
  const records = all.filter(r => r.runner_kind === 'cloud' && isCountableJob(r));
  // M1-1215-A: 한도에 세는 것은 따로 (route-heavy.sh 규칙) · M1-1221-A: 만들어진 날 기준 — 앞뒤 날짜 파일까지 본다
  const quotaCount = countQuotaOn([...readCiDay(shiftDay(dateStr, -1)), ...all, ...readCiDay(shiftDay(dateStr, 1))], dateStr);

  const totalMin = records.reduce((s, r) => s + (r.run_min || 0), 0);
  const last3 = records.slice(-3).reverse().map(r => ({
    job: r.job,
    conclusion: r.conclusion,
    run_min: r.run_min || 0,
  }));

  return { realCount: records.length, quotaCount, limit, limitState, totalMin, last3 };
}

/** CI 풀별 오늘 평균대기 (JSONL wait_min 집계) */
function buildPoolWaitStats(dateStr) {
  const jsonlPath = join(PATHS.ciJsonl, `${dateStr}.jsonl`);
  if (!existsSync(jsonlPath)) return {};
  try {
    const records = readJsonlFile(jsonlPath);
    const pools = {};
    for (const r of records) {
      if (isMarkerRecord(r)) continue;
      const repo = (r.repo || '').includes('fork') ? 'fork' : 'storeport';
      const wf = (r.workflow || '').toLowerCase();
      const role = (wf.includes('light') || wf.includes('feature-map') || wf.includes('check')) ? 'light' : 'heavy';
      const poolKey = `${repo}-${role}`;
      if (!pools[poolKey]) pools[poolKey] = { sum: 0, count: 0 };
      if (r.wait_min != null) { pools[poolKey].sum += r.wait_min; pools[poolKey].count++; }
    }
    const result = {};
    for (const [k, v] of Object.entries(pools)) {
      result[k] = { avgWait: v.count > 0 ? v.sum / v.count : null };
    }
    return result;
  } catch { return {}; }
}

/** 허브별 오늘 평균대기 (pipeline events queued→started) */
function buildHubWaitStats(dateStr) {
  const pipelineDir = join(REPO_ROOT, 'status', 'pipeline');
  if (!existsSync(pipelineDir)) return {};
  try {
    const monthDay = dateStr.slice(5, 7) + dateStr.slice(8, 10); // "1126" from "2026-11-26"
    let files;
    try { files = readdirSync(pipelineDir); } catch { return {}; }
    const todayFiles = files.filter(f => f.includes(`-${monthDay}-`) && f.endsWith('.jsonl'));
    const hubStats = {};
    for (const f of todayFiles) {
      try {
        const lines = readFileSync(join(pipelineDir, f), 'utf8').trim().split('\n').filter(Boolean);
        const events = lines.map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
        const queued = events.find(e => e.event === 'queued');
        const started = events.find(e => e.event === 'started');
        if (!queued || !started) continue;
        const waitMin = (new Date(started.ts) - new Date(queued.ts)) / 60000;
        const hub = queued.hub;
        if (!hub) continue;
        if (!hubStats[hub]) hubStats[hub] = { sum: 0, count: 0 };
        hubStats[hub].sum += waitMin;
        hubStats[hub].count++;
      } catch {}
    }
    const result = {};
    for (const [h, v] of Object.entries(hubStats)) {
      result[h] = { avgMin: v.count > 0 ? v.sum / v.count : null, count: v.count };
    }
    return result;
  } catch { return {}; }
}

/** MBP/iMAC별 오늘 처리 통계 (JSONL runner_name 분류 · W2: 마커+skipped/cancelled 제외) */
function buildTodayMachineStats(dateStr) {
  const jsonlPath = join(PATHS.ciJsonl, `${dateStr}.jsonl`);
  if (!existsSync(jsonlPath)) return null;
  try {
    const records = readJsonlFile(jsonlPath);
    const stats = { mbp: { count: 0, totalRun: 0 }, imac: { count: 0, totalRun: 0 } };
    for (const r of records) {
      if (!isCountableJob(r)) continue;
      const kind = classifyMachine(r.runner_name);
      if (kind === 'mbp' || kind === 'imac') {
        stats[kind].count++;
        stats[kind].totalRun += (r.run_min || 0);
      }
    }
    return {
      mbp: { jobs: stats.mbp.count, avgRun: stats.mbp.count > 0 ? stats.mbp.totalRun / stats.mbp.count : null },
      imac: { jobs: stats.imac.count, avgRun: stats.imac.count > 0 ? stats.imac.totalRun / stats.imac.count : null },
    };
  } catch { return null; }
}

/** 풀×기계별 오늘 처리 잡 수 (W4 · W2: 마커+skipped/cancelled 제외) */
function buildTodayPoolMachineStats(dateStr) {
  const jsonlPath = join(PATHS.ciJsonl, `${dateStr}.jsonl`);
  if (!existsSync(jsonlPath)) return {};
  try {
    const records = readJsonlFile(jsonlPath);
    const stats = {
      'storeport-heavy': { mbp: 0, imac: 0, cloud: 0 },
      'storeport-light': { mbp: 0, imac: 0, cloud: 0 },
      'fork-heavy':      { mbp: 0, imac: 0, cloud: 0 },
      'fork-light':      { mbp: 0, imac: 0, cloud: 0 },
    };
    for (const r of records) {
      if (!isCountableJob(r)) continue;
      const machineKind = classifyMachine(r.runner_name);
      if (machineKind === 'mbp' || machineKind === 'imac') {
        const { repo, role } = classifyRunner(r.runner_name);
        const poolKey = `${repo}-${role}`;
        if (stats[poolKey]) stats[poolKey][machineKind]++;
      } else if (machineKind === 'cloud') {
        const repo = (r.repo || '').includes('fork') ? 'fork' : 'storeport';
        const role = isLightWorkflow(r.workflow || '') ? 'light' : 'heavy';
        const poolKey = `${repo}-${role}`;
        if (stats[poolKey]) stats[poolKey].cloud++;
      }
    }
    return stats;
  } catch { return {}; }
}

const QUEUE_HUBS = ['m0', 'm1', 'm2', 'm3', 'r0'];

function scanUnclaimedIds() {
  const result = [];
  const nowMs = Date.now();
  for (const hub of QUEUE_HUBS) {
    const hubDir = join(PATHS.queueRoot, hub);
    if (!existsSync(hubDir)) continue;
    let files;
    try { files = readdirSync(hubDir); } catch { continue; }
    for (const f of files) {
      if (!f.endsWith('.md')) continue;
      const id = f.replace(/\.md$/, '');
      const claimPath = join(PATHS.claims, `${id}.json`);
      let claimed = false;
      if (existsSync(claimPath)) {
        try {
          const c = JSON.parse(readFileSync(claimPath, 'utf8'));
          if (c.state && c.state !== 'issued') claimed = true;
        } catch {}
      }
      if (!claimed) {
        try {
          const st = statSync(join(hubDir, f));
          const ageMin = Math.round((nowMs - st.mtimeMs) / 60000);
          result.push({ id, ageMin });
        } catch {}
      }
    }
  }
  return result;
}

// --- 허브 대기 큐 판정 (M2-1124-D) ---
// hub-runner-v7.8 의 listQueue + pickNext 규칙을 읽기 전용으로 복제.
// 러너 규칙과 다르면 표시가 틀릴 수 있음.

function fileContentHash(filePath) {
  try {
    return createHash('md5').update(readFileSync(filePath)).digest('hex').slice(0, 8);
  } catch { return ''; }
}

function readClaimState(id) {
  const p = join(PATHS.claims, `${id}.json`);
  if (!existsSync(p)) return null;
  try { return JSON.parse(readFileSync(p, 'utf8')).state || null; }
  catch { return null; }
}

// Returns { ids: string[], hashes: Map<id, string> } for a hub's pending queue.
function listHubPendingState(hub) {
  const hubDir = join(PATHS.queueRoot, hub);
  if (!existsSync(hubDir)) return { ids: [], hashes: new Map() };
  let files;
  try { files = readdirSync(hubDir); } catch { return { ids: [], hashes: new Map() }; }

  const sorted = files
    .filter(f => f.endsWith('.md') && !f.endsWith('-report.md') && !f.endsWith('-selftest.md'))
    .map(f => f.replace(/\.md$/, ''))
    .sort((a, b) => a.localeCompare(b));

  const ids = [];
  const hashes = new Map();
  for (const id of sorted) {
    const state = readClaimState(id);
    if (state !== null && state !== 'issued') continue;
    ids.push(id);
    hashes.set(id, fileContentHash(join(hubDir, `${id}.md`)));
  }
  return { ids, hashes };
}

function listHubPendingIds(hub) {
  return listHubPendingState(hub).ids;
}

// --- 대기 큐 변경 알림 (M2-1124-E) ---
// 직전 갱신 대비 추가·삭제·수정·순서 변경을 30초간 표시.

const prevHubQueue = new Map(); // hub → { ids: string[], hashes: Map }
const activeQueueNotifs = [];   // { hub, label, detectedAt }

function diffHubQueue(hub, prev, curr) {
  const labels = [];
  const prevSet = new Set(prev.ids);
  const currSet = new Set(curr.ids);

  for (const id of curr.ids) {
    if (!prevSet.has(id)) labels.push(`\x1b[32m+\x1b[0m ${id} 추가`);
  }

  for (const id of prev.ids) {
    if (!currSet.has(id)) {
      const st = readClaimState(id);
      if (st === 'started' || st === 'done') {
        labels.push(`\x1b[36m▶\x1b[0m ${id} 시작`);
      } else {
        labels.push(`\x1b[31m✕\x1b[0m ${id} 삭제`);
      }
    }
  }

  for (const id of curr.ids) {
    if (prevSet.has(id) && prev.hashes.get(id) !== curr.hashes.get(id)) {
      labels.push(`\x1b[33m✎\x1b[0m ${id} 내용 수정`);
    }
  }

  // 순서 변경: 공통 항목의 상대 순서 비교
  const commonPrev = prev.ids.filter(id => currSet.has(id));
  const commonCurr = curr.ids.filter(id => prevSet.has(id));
  if (commonPrev.length > 1 && commonPrev.join(',') !== commonCurr.join(',')) {
    labels.push(`\x1b[35m↕\x1b[0m 순서 변경: ${commonPrev.join(',')} → ${commonCurr.join(',')}`);
  }

  return labels;
}

function tickQueueDiff() {
  const now = Date.now();
  const NOTIF_TTL = 30_000;

  // 만료 제거
  let i = activeQueueNotifs.length;
  while (i--) {
    if (now - activeQueueNotifs[i].detectedAt >= NOTIF_TTL) activeQueueNotifs.splice(i, 1);
  }

  for (const hub of QUEUE_HUBS) {
    const curr = listHubPendingState(hub);
    const prev = prevHubQueue.get(hub);
    if (prev !== undefined) {
      for (const label of diffHubQueue(hub, prev, curr)) {
        activeQueueNotifs.push({ hub, label, detectedAt: now });
      }
    }
    prevHubQueue.set(hub, curr);
  }

  // hub별 현재 알림 목록 반환
  const byHub = {};
  for (const n of activeQueueNotifs) {
    if (!byHub[n.hub]) byHub[n.hub] = [];
    byHub[n.hub].push(n.label);
  }
  return byHub;
}

const ANSI_RE = /\x1b\[[0-9;]*m/g;
const HUB_LINE_RE = /^  ([a-z][0-9])  /;
const HUB_LINE_SET = new Set(['m0', 'm1', 'm2', 'm3', 'r0']);

function appendHubPending(lines, hubPending, hubNotifs) {
  const result = [];
  for (const line of lines) {
    const stripped = line.replace(ANSI_RE, '');
    const m = stripped.match(HUB_LINE_RE);
    if (!m || !HUB_LINE_SET.has(m[1])) { result.push(line); continue; }
    const hub = m[1];
    const pending = hubPending[hub];
    result.push(pending && pending.length
      ? line + `  \x1b[2m[${pending.join(', ')}]\x1b[0m`
      : line);
    for (const label of (hubNotifs[hub] || [])) {
      result.push(`       \x1b[2m${label}\x1b[0m`);
    }
  }
  return result;
}

// v1.45 (M2-1207-H): AlertNotifier 싱글턴 — 의미 있는 5종 경보만 · 5분 지속 후 첫 알림
const _alertNotifier = new AlertNotifier();

function readRunnerLogLines() {
  const logPath = join(homedir(), '.hub-runner', 'launchd.err.log');
  if (!existsSync(logPath)) return [];
  try {
    const text = readFileSync(logPath, 'utf8');
    return text.split('\n').filter(Boolean).slice(-20);
  } catch { return []; }
}

function scanQuestionClaims() {
  const claimsDir = PATHS.claims;
  if (!existsSync(claimsDir)) return [];
  try {
    const files = readdirSync(claimsDir);
    const claims = [];
    for (const f of files) {
      if (!f.endsWith('.json')) continue;
      try {
        const d = JSON.parse(readFileSync(join(claimsDir, f), 'utf8'));
        claims.push(d);
      } catch {}
    }
    return claims;
  } catch { return []; }
}

export function computeCiAlerts(runState) {
  const alerts = [];
  const HEAVY_WARN_MIN = 25;

  for (const j of runState.heavy.inProgress) {
    if ((j.running_min || 0) >= HEAVY_WARN_MIN) {
      alerts.push({ type: 'long_running', detail: `잡 ${j.running_min}분 경과 (${j.display})` });
    }
  }

  for (const side of ['heavy', 'light']) {
    const q = runState[side].queued;
    if (q.length > 0) {
      const oldest = q[0];
      if ((oldest.queued_min || 0) >= 10) {
        alerts.push({ type: 'queue_wait', detail: `${side} 대기 ${oldest.queued_min}분 (${oldest.display})` });
      }
    }
  }

  // light 잡이 heavy 뒤 5분+ 대기
  const lightOldest = runState.light.queued[0];
  if (lightOldest && (lightOldest.queued_min || 0) >= 5 && runState.heavy.inProgress.length > 0) {
    alerts.push({ type: 'light_blocked', detail: `light 대기 ${lightOldest.queued_min}분 (heavy 뒤)` });
  }

  return alerts;
}

// GitHub 에서 가져온 대기열+클라우드 캐시 (30s or 5min 간격 갱신)
let cachedGhData = { heavy: { queued: [] }, light: { queued: [] }, fetchedAt: 0 };
let ghDataFetchedAt = 0;
let ghIgnoreCache = false;      // r 키로 GitHub 캐시 무시
let rateLimitRemaining = Infinity;
let rateLimitCheckedAt = 0;
let aheadSinceMs = null;

// --- M2-1124-I: 버전 표시 · 최신 아님 경고 · 파일 갱신 경고 ---

function isNewerVersion(v1, v2) {
  const p1 = v1.split('.').map(Number);
  const p2 = v2.split('.').map(Number);
  for (let i = 0; i < Math.max(p1.length, p2.length); i++) {
    const a = p1[i] ?? 0;
    const b = p2[i] ?? 0;
    if (a > b) return true;
    if (a < b) return false;
  }
  return false;
}

// 기동 시 1회 · git commit date (WIB) · 없으면 mtime
let fileCommitDate = '';
async function initFileCommitDate() {
  try {
    const { stdout } = await execFileAsync(
      'git', ['log', '-1', '--format=%cd', '--date=format-local:%Y%m%d', '--', 'scripts/ci-watch.mjs'],
      { cwd: REPO_ROOT, timeout: 5000, env: { ...process.env, TZ: 'Asia/Jakarta' } },
    );
    const d = stdout.trim();
    if (/^\d{8}$/.test(d)) { fileCommitDate = d; return; }
  } catch {}
  try {
    const st = statSync(THIS_FILE);
    const wibMs = st.mtimeMs + 7 * 3600 * 1000;
    const wd = new Date(wibMs);
    fileCommitDate = `${wd.getUTCFullYear()}${String(wd.getUTCMonth() + 1).padStart(2, '0')}${String(wd.getUTCDate()).padStart(2, '0')}`;
  } catch {}
}

// origin/main 버전 확인 · 5분 캐시 · fetch 금지
let originVersionCache = { version: null, different: false, checkedAt: 0 };
const ORIGIN_VERSION_CACHE_MS = 5 * 60 * 1000;

async function checkOriginVersion() {
  if (Date.now() - originVersionCache.checkedAt < ORIGIN_VERSION_CACHE_MS) {
    return originVersionCache;
  }
  try {
    const { stdout } = await execFileAsync(
      'git', ['show', 'origin/main:scripts/tower.mjs'],
      { cwd: REPO_ROOT, timeout: 5000, maxBuffer: 1024 * 1024 },
    );
    const m = stdout.match(/\bCI_WATCH_VERSION\s*=\s*['"]([^'"]+)['"]/);
    const originVersion = m ? m[1] : null;
    let thisContent = '';
    try { thisContent = readFileSync(THIS_FILE, 'utf8'); } catch {}
    originVersionCache = { version: originVersion, different: stdout !== thisContent, checkedAt: Date.now() };
  } catch {
    originVersionCache = { ...originVersionCache, checkedAt: Date.now() };
  }
  return originVersionCache;
}

// 기동 시 실행 중 코드 해시 1회 고정 — 이후 디스크 변경 감지용.
// M1-1126-A: realpath 기준으로 통일해 심링크 경로 오탐 방지.
let runningCodeHash = '';
try { runningCodeHash = createHash('md5').update(readFileSync(THIS_FILE_REAL)).digest('hex'); } catch {}

function getDiskFileHash() {
  try { return createHash('md5').update(readFileSync(THIS_FILE_REAL)).digest('hex'); } catch { return ''; }
}

// M1-1124-H: 자기 파일 변화 감지 시 exit(0) → ci-watch.sh 래퍼가 재기동.
// 배포본일 때만 자동 재기동(원본 실행은 Kyu 가 Ctrl+C 로 결정하도록 v1.4 경고 유지).
function exitIfSelfChanged(tag = 'tick') {
  if (!runningCodeHash) return;
  const now = getDiskFileHash();
  if (!now || now === runningCodeHash) return;
  if (!CI_WATCH_IS_DEPLOYED) return;
  process.stdout.write('\x1b[?25h\n');
  process.stderr.write(`[ci-watch:self-update] 파일 변화 감지(${tag}) · exit(0) · 래퍼가 재기동\n`);
  process.exit(0);
}

// --- M2-1126-A: 터미널 폭 · 차분 렌더 · 스피너 타이머 ---

function detectTerminalWidth() {
  return process.stdout.columns || 120;
}

// §6: 차분 렌더 — 모든 줄 EAW 절단 · 마지막 줄 뒤 \x1b[J · 바뀐 줄만 덮어쓰기
let _prevLines = [];

// SIGWINCH 등에서 prevLines 초기화 — 테스트에서 직접 호출 가능
export function resetRenderPrevLines() { _prevLines = []; }

/**
 * 화면 높이에 맞게 줄 목록을 클리핑한다 (M0-1203-J).
 *
 * 절대 제거 불가 앵커 줄:
 *   · 첫 줄 (tower 헤더)
 *   · ─ 로 시작하는 줄 (구역 머리줄)
 *   · 범례: 를 포함하는 줄
 *   · 마지막 줄 (카운트다운)
 *
 * 넘치면 각 구역 목록 끝에서 줄이고 `… +n` 추가.
 * 카운트다운 `\x1b[1A` 트릭이 작동하려면 maxRows = process.stdout.rows - 1 로 호출.
 */
export function fitLinesToHeight(lines, maxRows) {
  if (maxRows <= 0 || lines.length <= maxRows) return lines;

  const bare = lines.map(l => stripAnsi(l));

  const isAnchor = (i) => {
    if (i === 0 || i === lines.length - 1) return true;
    const t = bare[i].trimEnd();
    if (t.startsWith('─')) return true;
    if (t.includes('범례:')) return true;
    return false;
  };

  // 구역 파악: 앵커로 구분되는 헤더 + 아래 비앵커 목록
  const sections = [];
  let cur = null;
  for (let i = 0; i < lines.length; i++) {
    if (isAnchor(i)) {
      if (cur) sections.push(cur);
      cur = { header: i, items: [] };
    } else {
      if (!cur) cur = { header: null, items: [] };
      cur.items.push(i);
    }
  }
  if (cur) sections.push(cur);

  let excess = lines.length - maxRows;
  const deleted = new Set();
  const nTrimmed = new Map(); // si → 삭제된 아이템 수

  // 아래 구역부터 올라가며 비앵커 아이템 뒤에서 삭제
  for (let si = sections.length - 1; si >= 0 && excess > 0; si--) {
    const sec = sections[si];
    if (!sec.items.length) continue;

    const avail = sec.items.length;
    if (avail === 1) {
      // 아이템 1개: 삭제해도 ellipsis 없이 1줄 절약
      deleted.add(sec.items[0]);
      excess -= 1;
    } else {
      // avail ≥ 2: toDel 개 삭제 + ellipsis 1줄 추가 → toDel-1 절약
      // toDel ≥ 2 이어야 순 절약 ≥ 1
      const needed = excess + 1; // ellipsis 비용 선반영
      const toDel = Math.min(avail, needed);
      if (toDel >= 2) {
        for (const idx of sec.items.slice(-toDel)) deleted.add(idx);
        nTrimmed.set(si, toDel);
        excess -= toDel - 1;
      } else {
        // toDel = 1 → ellipsis 추가 시 순 절약 0 → 그냥 삭제만 (ellipsis 없이)
        deleted.add(sec.items[avail - 1]);
        excess -= 1;
      }
    }
  }

  // ellipsis 위치 계산: 각 구역에서 마지막으로 남은 아이템 뒤 (또는 헤더 뒤)
  const ellipsisAfter = new Map(); // lineIdx → n (그 줄 직후에 `… +n` 삽입)
  for (const [si, n] of nTrimmed) {
    const sec = sections[si];
    const remaining = sec.items.filter(x => !deleted.has(x));
    const afterIdx = remaining.length > 0
      ? remaining[remaining.length - 1]
      : sec.header;
    if (afterIdx !== null) ellipsisAfter.set(afterIdx, (ellipsisAfter.get(afterIdx) || 0) + n);
  }

  const result = [];
  for (let i = 0; i < lines.length; i++) {
    if (deleted.has(i)) continue;
    result.push(lines[i]);
    if (ellipsisAfter.has(i)) {
      result.push(`\x1b[2m  … +${ellipsisAfter.get(i)}\x1b[0m`);
    }
  }

  return result;
}

// write: 출력 대상 함수(기본값 process.stdout.write) · termWidth: 폭 주입(기본값 detectTerminalWidth())
export function renderDiff(lines, { write, termWidth } = {}) {
  const tw = termWidth ?? detectTerminalWidth();
  const writeFn = write ?? (s => process.stdout.write(s));
  // EAW 기준으로 각 줄을 터미널 폭에 절단 (줄바꿈→잔상 방지)
  const truncated = lines.map(l => truncateAnsiWidth(l, tw));

  if (_prevLines.length === 0) {
    // 첫 렌더: 전체 지우고 출력
    writeFn('\x1b[2J\x1b[H');
    for (const line of truncated) {
      writeFn(pinColumns(line, tw) + '\n');
    }
  } else {
    const maxLen = Math.max(truncated.length, _prevLines.length);
    for (let i = 0; i < maxLen; i++) {
      const nl = truncated[i] || '';
      const ol = _prevLines[i] || '';
      if (nl !== ol) {
        writeFn(`\x1b[${i + 1};1H\x1b[2K${pinColumns(nl, tw)}`);
      }
    }
    writeFn(`\x1b[${truncated.length + 1};1H`);
  }
  // 마지막 줄 뒤 화면 끝까지 지움 → 러너 로그 잔상 제거 (§6)
  writeFn('\x1b[J');
  _prevLines = truncated.slice();
}

// REQ 6: 스피너 — 120ms 간격으로 별도 업데이트
let spinnerFrame = 0;
let spinnerTimer = null;
let _lastRenderData = null; // last data for spinner-only re-render

function spinnerTickRender() {
  if (!_lastRenderData || isRendering || _searchModeActive || _mainDetailActive) return;
  spinnerFrame = (spinnerFrame + 1) % 10;
  drawMain();
}

function startSpinnerTimer() {
  if (spinnerTimer) return;
  spinnerTimer = setInterval(spinnerTickRender, 120);
}

function stopSpinnerTimer() {
  if (spinnerTimer) { clearInterval(spinnerTimer); spinnerTimer = null; }
}

// --- M2-1124-H: 카운트다운 + 키 입력 ---

let nextGhRefreshMs = 0;        // GH 큐 다음 갱신 시각 (카운트다운 표시용)
let refreshTimer = null;
let isRendering = false;
let lastForceRefreshMs = 0;
let ghFetchManual = false; // r 키 → 다음 tick 의 refreshGhTruth 1회만 manual
// M2-1203-E: 검색 오버레이 열림 여부 — spinnerTickRender / tick / countdown 에서 메인 화면 그리기 차단
let _searchModeActive = false;

// v1.50 (M1-1212-E): 4판 화면 상태 — 섹션 커서 · 상세 · 보관함 행/탭 (전이 = tower-v4.mjs applyKey)
let _ui = initialState();
// 검색(/) 결과 상세 화면 — 4판 상세와 별개
let _mainDetailActive = false; // true = 검색 상세 화면 활성 → 갱신 덧칠 차단
let _mainDetailScroll = 0;    // 상세 화면 스크롤 오프셋
let _mainDetailItem = null;   // { type:'req'|'prompt', data } — 검색에서 고른 항목
// M3-1207-G: 상세 화면 블록 선택·연결버그수정·펼침·스피너초록
let _lastPromptsByReqId = new Map(); // reqId → PromptEntry[]
let _lastReqsData = null;            // 마지막 reqsData
let _reqIdsByPromptId = new Map();   // promptId → Set<reqId>
let _detailBlockCursor = -1;         // 현재 선택 블록 인덱스
let _detailBlockExpanded = new Map(); // block index → boolean
let _detailStack = [];               // [{item, blockCursor, scroll}]
let _detailCurrentItem = null;       // push 로 덮어쓴 항목 (null = _mainDetailItem)
const KEY_REFRESH_COOLDOWN_MS = 10_000;

function fmtCountdownLine(remainSec, ghAgeStr, rateLimitWarn) {
  const keys = '↑↓ 섹션 · Enter/f 상세 · o 정규/파생 · / 찾기 · q 종료';
  if (remainSec === null) {
    const ghPart0 = ghAgeStr ? `  \x1b[2m${ghAgeStr}\x1b[0m` : '';
    return `\x1b[2m  ${keys} · r 지금 GitHub 에서 새로\x1b[0m${ghPart0}`;
  }
  const ghPart = ghAgeStr ? `  \x1b[2m${ghAgeStr}\x1b[0m` : '';
  const rlPart = rateLimitWarn ? `  \x1b[33m${rateLimitWarn}\x1b[0m` : '';
  return `\x1b[2m  ${keys} · r 지금 새로 (자동 ${remainSec}초 뒤)\x1b[0m${ghPart}${rlPart}`;
}

function cleanupTerminal() {
  if (refreshTimer) { clearTimeout(refreshTimer); refreshTimer = null; }
  stopSpinnerTimer();
  try {
    if (process.stdin.isTTY && process.stdin.isRaw) process.stdin.setRawMode(false);
  } catch {}
  process.stdout.write('\x1b[?25h\n');
}

// ended_at 이 all.json 에 기록된 경우에만 작업시간·착지대기 분리 (M2-1124-H REQ 3)
function computeHubReportStatus(allJson) {
  const result = {};
  for (const hub of QUEUE_HUBS) {
    const h = allJson?.hubs?.[hub];
    if (!h?.current || !h?.ended_at) continue;
    const startMs = new Date(h.started_at).getTime();
    const endMs = new Date(h.ended_at).getTime();
    const workMin = Math.round((endMs - startMs) / 60000);
    const waitMin = Math.round((Date.now() - endMs) / 60000);
    const reportExists = existsSync(join(REPO_ROOT, hub, `${h.current}-report.md`));
    result[hub] = { workMin, waitMin, reportExists };
  }
  return result;
}

// M3-1207-L: status/claims 에서 state=started 클레임을 허브별로 로드.
// all.json hubs[hub].current 가 null 일 때 허브 큐 줄 폴백 데이터로 사용.
// Returns { [hub]: { id, startedAt, extraCount, isStale } }
//   isStale: 리포트 파일이 이미 존재하지만 claim 이 아직 started 인 "잔존" 케이스.
export function loadStartedClaimsPerHub() {
  const claimsDir = PATHS.claims;
  if (!existsSync(claimsDir)) return {};
  const result = {};
  try {
    const files = readdirSync(claimsDir);
    const byHub = {};
    for (const f of files) {
      if (!f.endsWith('.json')) continue;
      try {
        const d = JSON.parse(readFileSync(join(claimsDir, f), 'utf8'));
        if (d.state !== 'started') continue;
        const hub = d.hub || extractHubFromId(d.id);
        if (!hub) continue;
        if (!byHub[hub]) byHub[hub] = [];
        byHub[hub].push(d);
      } catch {}
    }
    for (const [hub, claims] of Object.entries(byHub)) {
      claims.sort((a, b) => new Date(b.at) - new Date(a.at));
      const latest = claims[0];
      const reportExists = existsSync(join(REPO_ROOT, hub, `${latest.id}-report.md`));
      result[hub] = {
        id: latest.id,
        startedAt: latest.at,
        extraCount: claims.length - 1,
        isStale: reportExists,
        claim: latest, // M1-1212-E: note 의 model=·expected_min= 을 화면이 읽는다
      };
    }
  } catch {}
  return result;
}

// v1.27(M2-1128-B): 데이터 수집 → collectData() 추출 — 웹 서버와 터미널 양쪽에서 같은 함수 호출.
// skipNotify=true 시 macOS 알림(updateRunnerAlertNotifications) 를 건너뜀 — 웹 서버 전용.
// offline=true(--once 기본): 네트워크·git fetch 없이 디스크에 있는 사본만 읽는다.
export async function collectData({ fullMode = false, skipNotify = false, offline = false, withPrTruth = false } = {}) {
  const dateStr = getWibDateStr();

  // === 1. 로컬 러너 상태 (3초마다 · GitHub 호출 없음) ===
  // R0-1219-CD: 러너 이름의 사람 이름은 받은 자리 3곳(여기 · all.json · parseGhRunners)에서 뗀다. 이 함수의 결과는 공개 브랜치에 올라간다.
  const localStates = readAllLocalRunnerStates().map(s => ({ ...s, name: shortRunnerName(s.name) }));
  const allRunnersIdle = localStates.every(s => !s.running);

  // === 2. GitHub 대기열+클라우드 (30초 or idle 시 5분) ===
  // M1-1212-D: 자동 주기 기본 끔(ghInterval=0) — 기동 첫 조회 + r 키(ghIgnoreCache)만 GitHub 호출.
  const autoMs = fetchIntervalMs();
  const ghInterval = autoMs > 0
    ? (rateLimitRemaining < RATE_LIMIT_SLOW_THRESHOLD
      ? GH_IDLE_REFRESH_MS
      : (allRunnersIdle ? GH_IDLE_REFRESH_MS : GH_QUEUE_REFRESH_MS))
    : 0;

  let prRefresh = null; // M2-1213-AA: 보유 PR · 머지된 제품 PR — 같은 때에 조회 1번
  if (!offline && (ghIgnoreCache || ghDataFetchedAt === 0 || (ghInterval > 0 && Date.now() - ghDataFetchedAt > ghInterval))) {
    if (ghIgnoreCache) { lastCiGhCache.clear(); busyPrPromptCache.clear(); }
    ghIgnoreCache = false;
    try {
      const [freshData] = await Promise.all([fetchGhQueueAndCloud(), checkRateLimit().catch(() => {})]);
      cachedGhData = { ...freshData, fetchedAt: Date.now() };
      ghDataFetchedAt = Date.now();
    } catch {}
    if (withPrTruth) prRefresh = refreshPrTruth(heldPrRefs(readPlan(REPO_ROOT).plan), { reviewRefs: reworkPrRefs() });
  }

  // GH 캐시 나이 문자열 (회색 표시용)
  const ghAgeSec = ghDataFetchedAt > 0 ? Math.round((Date.now() - ghDataFetchedAt) / 1000) : null;
  const ghAgeStr = ghAgeSec !== null
    ? (ghAgeSec > 600 ? `\x1b[33mGH ${ghAgeSec}초 전\x1b[0m\x1b[2m` : `GH ${ghAgeSec}초 전`)
    : 'GH 미조회';
  const rateLimitWarn = rateLimitRemaining < RATE_LIMIT_SLOW_THRESHOLD
    ? `rate_limit ${rateLimitRemaining} → 5분 간격` : null;

  // v1.49 (M1-1211-I): Air 러너 · iMac CI · claims 는 GitHub 1차 출처로 판정.
  //   MBP 에 남은 옛 로컬 all.json 으로 "러너 응답 없음"/"iMac 러너 OFF" 를 단정하던 문제 제거.
  //   GitHub 에 all.json 이 아예 없을 때만 로컬 폴백(내용 표시용) · 판정은 airJudge 가 "확인 불가".
  const manualFetch = ghFetchManual;
  ghFetchManual = false;
  const gh = await refreshGhTruth(REPO_ROOT, {
    manual: manualFetch,
    ...(offline ? { fetchRefs: async () => { throw new Error('offline'); } } : {}),
  }).catch(() => getGhTruth());
  const truthNowMs = Date.now();
  const airJudge = judgeAirRunner({ ghAllJson: gh.allJson, fetch: gh.fetch, nowMs: truthNowMs });
  const imacJudge = judgeImacCi({ imacJson: gh.imacJson, fetch: gh.fetch, nowMs: truthNowMs });
  // M1-1212-D: Air(러너 호스트)면 Air 러너 상태 1차 출처 = 로컬 status-wt/all.json (실시간)
  const localAir = readLocalAir({ nowMs: truthNowMs });
  const airJudgeFinal = localAir.isAir
    ? judgeAirRunner({ ghAllJson: localAir.allJson, fetch: { ok: true, okAt: truthNowMs, attemptAt: truthNowMs }, nowMs: truthNowMs })
    : airJudge;
  const sourceLine = renderSourceLine({ fetch: gh.fetch, airJudge: airJudgeFinal, nowMs: truthNowMs, localAir: localAir.isAir });
  const sourceLineWarn = sourceLineIsWarn({ fetch: gh.fetch, nowMs: truthNowMs });
  // M2-1212-I: 다른 기기(iMac 등)가 맡은 허브를 얹는다.
  const deviceView = mergeDeviceHubs((localAir.isAir ? localAir.allJson : gh.allJson) || readAllJson(), gh.devices, truthNowMs);
  const allJsonBase = stripOwnerNames(deviceView.allJson);
  const ghRunners = cachedGhData.ghRunners || null; // 5분 주기에 받은 것 — 여기서 새로 부르지 않는다
  const alwaysOn = alwaysOnRunners();
  const allJson = allJsonBase
    ? { ...allJsonBase, always_on_runners: alwaysOn, ci_runners: mergeRunners(applyMachineTruth(allJsonBase.ci_runners, imacJudge, alwaysOn), ghRunners) }
    : allJsonBase;
  const { limit: cloudLimit, limitState } = resolveCloudLimit({ readOk: cloudLimitReadOk, extra: getCloudExtra(dateStr) });
  const cloudData = readRealCloudData(dateStr, cloudLimit, limitState);
  const rawUnclaimed = scanUnclaimedIds();
  const freshUnclaimed = filterFreshUnclaimed(rawUnclaimed);

  // REQ 2 (M2-1124-F): 허브 BUSY 중이면 대기 큐 항목은 정상 대기 — idle 허브만 미투입 판정
  const idleUnclaimed = freshUnclaimed.filter(({ id }) => {
    const hub = extractHubFromId(id);
    return hub ? !allJson?.hubs?.[hub]?.current : true;
  });

  // err_tail 은 허용 목록 방식으로 직접 판정 → computeRunnerAlerts 에는 넘기지 않음
  // M1-1211-I: heartbeat_timeout("러너 응답 없음") 은 GitHub 로 확인된 stale 일 때만 — 확인 불가면 at 제거.
  const allJsonNoErr = allJson
    ? { ...allJson, err_tail: '', ...(airJudgeFinal.state === 'stale' ? {} : { at: null }) }
    : allJson;
  const { alerts: rawRunnerAlerts, aheadSinceMs: newAheadSinceMs } = computeRunnerAlerts(allJsonNoErr, {
    aheadSinceMs,
    unclaimedIds: idleUnclaimed,
  });
  aheadSinceMs = newAheadSinceMs;

  const errAlerts = computeErrTailAlerts(allJson);

  // M2-1126-S + M2-1127-F: iMac heartbeat 끊김 시 큐 적체 → 상단 빨간 경보로.
  // v1.49 (M1-1211-I): iMac heartbeat = GitHub main status/ci-box/imac.json 만 (MBP 로컬 파일 미사용).
  //   GitHub 확인 불가면 "끊김" 단정 대신 경보 없음 (머리 출처 줄이 확인 불가 표시).
  const imacHbAlerts = imacJudge.state === 'unknown'
    ? []
    : computeImacHbAlerts(gh.imacJson, gh.fetch.okAt, { bestTsIso: gh.imacJson?.ts || null }); // 나이 = 사본 받은 시각 기준
  // v1.49 (M1-1211-I): ■주의 에 blocked claim (48h 넘은 옛 claim · stale-auto 숨김).
  const blockedClaimAlerts = computeBlockedClaimAlerts(gh.claims, truthNowMs);

  // M0-1127-F: 리포별 main 최신 CI 실패·시작실패·미실행 경보
  const mainCiAlerts = computeMainCiAlerts(cachedGhData.mainCiStatus || {}, Date.now());

  // v1.45 (M2-1207-H): hub_question 경보 — claims 중 state=question 허브
  const questionClaims = skipNotify ? [] : scanQuestionClaims();
  const hubAlerts = computeHubAlerts(questionClaims);

  const runnerAlerts = [...mainCiAlerts, ...imacHbAlerts, ...rawRunnerAlerts, ...errAlerts.filter(a => !a.resolved), ...blockedClaimAlerts];
  if (!skipNotify) {
    _alertNotifier.update([...runnerAlerts, ...hubAlerts], {
      allJson,
      runnerLogLines: readRunnerLogLines(),
    });
  }

  // === 3. 로컬 inProgress → runState (로컬 우선) ===
  const localInProgress = localStates
    .filter(s => s.running)
    .map(s => ({
      repo: s.repo,
      pr: '-',
      display: `${repoShort(s.repo)}(로컬)`,
      prompt_id: null,
      check: s.jobName || '',
      running_min: s.runningMin ?? 0,
      head_branch: null,
      run_id: null,
      light: s.name.includes('light'),
      runner: s.name,
      job: s.jobName || '',
      source: 'local',
    }));

  const runState = {
    heavy: {
      inProgress: localInProgress.filter(j => !j.light),
      queued: cachedGhData.heavy?.queued || [],
    },
    light: {
      inProgress: localInProgress.filter(j => j.light),
      queued: cachedGhData.light?.queued || [],
    },
  };

  // === W9: imac.json runners.current[] → runState 에 주입 (우선순위 1) ===
  const imacJson = gh.imacJson || null;
  const imacCurrentJobs = (imacJson?.runners?.current || []);
  if (imacCurrentJobs.length > 0) {
    const imacInProgress = imacCurrentJobs.map(j => {
      const { repo: jRepo, role: jRole } = classifyRunnerDir(j.runner_name || '');
      const prStr = j.pr ? `#${j.pr}` : (j.head_ref || '-');
      const promptId = extractPromptId(j.head_ref || j.branch || '') || null;
      // iMac runner name: ci-box-{repo}-{role}-imac
      const runnerName = (allJson?.ci_runners || []).find(r => {
        if (classifyMachine(r.name) !== 'imac') return false;
        const c = classifyRunner(r.name);
        return c.repo === jRepo && c.role === jRole;
      })?.name || `ci-box-${jRepo}-${jRole}-imac`;
      const startedAt = j.started_at ? new Date(j.started_at).getTime() : null;
      const runningMin = startedAt ? Math.round((Date.now() - startedAt) / 60_000) : null;
      return {
        repo: j.repo || '',
        pr: prStr,
        display: imacJobDisplay(j, jRepo),
        prompt_id: promptId,
        job: j.job || '',
        check: j.workflow || '',
        running_min: runningMin,
        head_branch: j.head_ref || j.branch || null,
        runner: runnerName,
        light: jRole === 'light',
        source: 'imac',
      };
    });
    // imac 잡을 runState 에 추가 (로컬/클라우드 중복 방지)
    const existingRunners = new Set([
      ...runState.heavy.inProgress.map(j => j.runner),
      ...runState.light.inProgress.map(j => j.runner),
    ]);
    for (const j of imacInProgress) {
      if (j.runner && existingRunners.has(j.runner)) continue;
      if (j.light) runState.light.inProgress.push(j);
      else runState.heavy.inProgress.push(j);
    }
  }

  // === 4. ci_runners 충돌 해소: 로컬 running → busy=true 강제 ===
  const localStateByRunner = new Map(localStates.map(s => [s.name, s]));
  const mergedCiRunners = (allJson?.ci_runners || []).map(r => {
    const ls = localStateByRunner.get(r.name);
    if (ls?.running && !r.busy) return { ...r, busy: true, status: 'online' };
    return r;
  });

  const ciAlerts = computeCiAlerts(runState);

  const lastCiByRepo = offline ? [] : await getLastCiByRepo(dateStr).catch(() => []);
  // 60분 넘게 같은 잡이면 그것이 멈춘 것일 수 있으므로 '도는 중' 으로 치지 않는다
  const ciRunning = [...runState.heavy.inProgress, ...runState.light.inProgress].some(j => j.source && (j.running_min ?? 0) < 60);
  const ciSummaryAlerts = computeCiSummaryAlerts(allJson, lastCiByRepo, dateStr, { running: ciRunning, runState });
  const todayStats = allJson?.ci?.data?.today || null;
  const cloudTodayCount = allJson?.ci?.data?.cloud_today ?? null;
  const poolWaitStats = buildPoolWaitStats(dateStr);
  const hubWaitStats = buildHubWaitStats(dateStr);
  const todayMachineStats = buildTodayMachineStats(dateStr);
  const todayPoolMachineStats = buildTodayPoolMachineStats(dateStr);
  // W7: 합계 통계
  const summaryPR = computeTodayPRCount(dateStr);
  const summaryPT = computeTodayPTCount(dateStr);
  const summaryJobs = computeTodayJobCount(dateStr);
  // W8: 풀×기계 최근 완료 통계
  const machineRecentStats = buildMachineRecentStats(dateStr);
  // W10: 클라우드 오늘 PR/PT 통계
  const { count: cloudPRCount, prSet: cloudPrSet } = computeCloudTodayPRStats(dateStr);
  const cloudPTCount = computePTForPRSet(dateStr, cloudPrSet);
  // W10(기계별): MBP/iMAC 오늘 PR/PT 통계
  const { count: mbpPRCount, prSet: mbpPrSet } = computeMachineTodayPRStats(dateStr, 'mbp');
  const mbpPTCount = computePTForPRSet(dateStr, mbpPrSet);
  const { count: imacPRCount, prSet: imacPrSet } = computeMachineTodayPRStats(dateStr, 'imac');
  const imacPTCount = computePTForPRSet(dateStr, imacPrSet);

  // 해소됨 오류 → err_tail 표시 영역(회색 줄)에 추가 · 경보 카운트 제외
  const resolvedErrAlerts = errAlerts.filter(a => a.resolved);
  let renderAllJson = allJson;
  if (resolvedErrAlerts.length > 0) {
    const tail = allJson?.err_tail?.split('\n').filter(Boolean).slice(-1).join('\n') || '';
    const resolvedNote = resolvedErrAlerts.map(a => `[해소됨] ${a.msg}`).join('\n');
    renderAllJson = { ...allJson, err_tail: (tail ? tail + '\n' : '') + resolvedNote };
  }
  // ci_runners 충돌 해소 적용
  if (mergedCiRunners.length > 0 && mergedCiRunners !== allJson?.ci_runners) {
    renderAllJson = { ...(renderAllJson || allJson), ci_runners: mergedCiRunners };
  }

  const nowStr = new Date().toLocaleString('en', {
    timeZone: 'Asia/Jakarta', hour12: false,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).replace(',', '');

  // hubPending: { id, ageMin }[] per hub — W3: 현재 실행 중인 프롬프트(hubs[hub].current) 제외
  const hubPending = {};
  for (const hub of QUEUE_HUBS) {
    const currentId = allJson?.hubs?.[hub]?.current || null;
    hubPending[hub] = rawUnclaimed
      .filter(item => {
        if (extractHubFromId(item.id) !== hub) return false;
        if (currentId && item.id === currentId) return false;
        return true;
      })
      .slice(0, 5);
  }
  const hubNotifs = tickQueueDiff();
  // M3-1207-L: claim 폴백 — all.json current null 시 started claim 으로 허브 큐 줄 채움
  const hubClaimFallback = loadStartedClaimsPerHub();

  // BUSY 러너 잡 상세 조회 (2분 캐시) · 로컬 상태 보완 포함
  const busyJobMap = offline ? new Map() : await buildBusyJobMap(allJson, localStates);

  // 타이틀 줄: 버전 · 날짜 · 최신 아님 경고 · 파일 갱신 경고
  const originInfo = await checkOriginVersion();
  const fileChanged = runningCodeHash && getDiskFileHash() !== runningCodeHash;
  let versionNote = '';
  if (originInfo.version && isNewerVersion(originInfo.version, CI_WATCH_VERSION)) {
    versionNote = `  \x1b[33m⚠ 최신 v${originInfo.version} 있음 — Ctrl+C 후 재시작\x1b[0m`;
  } else if (originInfo.different) {
    versionNote = `  \x1b[33m⚠ 최신 내용 다름 — Ctrl+C 후 재시작\x1b[0m`;
  }
  if (fileChanged) {
    versionNote += `  \x1b[33m⚠ 파일 갱신됨 — 재시작 필요\x1b[0m`;
  }

  const termWidth = detectTerminalWidth();

  // v1.18(M0-1127-A): CW-PROG — 진행 중 섹션 데이터. buildExtendedView 는 relay 저장소에서
  // 큐·작업·리포트·PR·CI·리뷰·머지 단계의 프롬프트 카드를 읽는다. skipFetch=true 로 기존
  // git fetch 사이클과 분리 (ci-watch 틱마다 fetch 하지 않음). skipGh=true 로 gh 호출 차단
  // (화면이 blocking 되지 않게; PR 번호 보강은 다음 틱에 반영됨).
  // v1.31(M1-1130-AF): allJson 을 직접 전달 — buildExtendedView 가 내부에서 readAllJsonGit()
  // 를 재호출하면 허브 작업 직후(git push 전) 로컬 최신본과 어긋나 진행 수 불일치 발생.
  let pipelinePrompts = [];
  let claimsDoneToday = 0;
  try {
    const extView = buildExtendedView({
      repoRoot: REPO_ROOT,
      now: new Date(),
      skipFetch: true,
      skipGh: true,
      allJson,
    });
    pipelinePrompts = extView?.inProgress || [];
    claimsDoneToday = extView?.doneToday ?? 0;
  } catch { /* 실패 시 빈 배열 → 진행 중 "—" 로 표시 */ }

  // v1.32 (M0-1202-C): CW-REQS — 「요구」 구역 데이터. 원장(ledger/reqs.jsonl +
  // reqs-events.jsonl) 에서만 읽음. 네트워크 호출 없음. 실패 시 { ok: false, reason }
  // → renderReqsSection 이 "요구 (원장 미생성/오류)" 한 줄만 출력.
  let reqsData = null;
  try { reqsData = collectReqsData({ repoRoot: REPO_ROOT, nowMs: Date.now() }); } catch { reqsData = { ok: false, reason: '원장 오류' }; }

  // v1.41 (M2-1207-D): req→prompt 맵 — 로컬 파일만 읽음 · 네트워크 호출 없음.
  // v1.43 (M2-1207-F): prompt_ids union — reqs.jsonl의 prompt_ids 도 합산.
  let promptsByReqId = new Map();
  let allPromptEntries = [];
  try {
    const idx = buildSearchIndex(REPO_ROOT, { pipelineCards: pipelinePrompts, nowMs: Date.now() });
    const promptEntryById = new Map();
    for (const e of idx) {
      if (e.type !== 'prompt') continue;
      promptEntryById.set(e.id, e);
      allPromptEntries.push(e);
      for (const rId of (e.reqRefs || [])) {
        if (!promptsByReqId.has(rId)) promptsByReqId.set(rId, []);
        promptsByReqId.get(rId).push(e);
      }
    }
    // M2-1207-F: prompt_ids union — reqs.jsonl에서 직접 연결된 프롬프트 보충
    const reqsLedgerPath = join(REPO_ROOT, 'ledger', 'reqs.jsonl');
    if (existsSync(reqsLedgerPath)) {
      const ledgerReqs = [];
      for (const line of readFileSync(reqsLedgerPath, 'utf8').split('\n')) {
        try { const r = JSON.parse(line.trim()); if (r.id) ledgerReqs.push(r); } catch {}
      }
      // 인덱스에 없는 프롬프트 → stub 으로 보충
      for (const req of ledgerReqs) {
        for (const pid of (req.prompt_ids || [])) {
          if (!promptEntryById.has(pid)) promptEntryById.set(pid, _makeStubPromptEntry(pid, REPO_ROOT));
        }
      }
      mergePromptIdRefs(promptsByReqId, ledgerReqs, promptEntryById);
    }
  } catch { promptsByReqId = new Map(); allPromptEntries = []; }

  if (prRefresh) await prRefresh;

  return {
    allJson: renderAllJson,
    runState,
    ghRunners,
    pipelinePrompts,
    claimsDoneToday,
    cloudData,
    // e2e 경보는 알림(_alertNotifier) 뒤에 붙인다 — 화면 표시만. 웹 주의 칸은 runnerAlerts 만 읽는다.
    // iMac 꺼짐은 맨 앞 — 첫 화면은 문제를 3줄만 보인다.
    runnerAlerts: [...runnerOfflineAlerts(ghRunners), ...runnerAlerts, ...computeE2eRedAlert(dateStr), ...computeE2eStaleAlert(dateStr), ...computeCloudPathAlert(dateStr)],
    ciAlerts: [...ciAlerts, ...ciSummaryAlerts.filter(a => !a.dim)],
    ciDimAlerts: ciSummaryAlerts.filter(a => a.dim),
    reqsData,
    promptsByReqId,
    allPromptEntries,
    timeStr: nowStr,
    fullMode,
    todayStats,
    cloudTodayCount,
    cloudLimit,
    lastCiByRepo,
    ghQueueOk: ghDataFetchedAt > 0 ? cachedGhData.ok !== false : null, // null = 아직 조회 안 함 · false = 하나라도 실패(대기열 0 을 믿을 수 없음)
    ciLogLeak: ciLogLeaking(Object.values(readLastCiFromJsonl(dateStr)).map(r => r.completed_at), ciRecordedOnly(allJson, lastCiByRepo).map(r => r.completed_at), dateStr),
    countdownSec: Math.round(ghInterval / 1000),
    hubReportStatus: computeHubReportStatus(allJson),
    hubPending,
    hubClaimFallback,
    terminalWidth: termWidth,
    version: CI_WATCH_VERSION,
    versionNote,
    fileCommitDate: fileCommitDate || '',
    busyJobMap,
    hubNotifs,
    poolWaitStats,
    hubWaitStats,
    todayMachineStats,
    todayPoolMachineStats,
    machineRecentStats,
    summaryPR,
    summaryPT,
    summaryJobs,
    cloudPR: cloudPRCount,
    cloudPT: cloudPTCount,
    mbpPR: mbpPRCount,
    mbpPT: mbpPTCount,
    imacPR: imacPRCount,
    imacPT: imacPTCount,
    airJudge: airJudgeFinal,
    imacJudge,
    deviceLines: deviceView.lines,
    sourceLine,
    sourceLineWarn,
    planDrift: gh.planDrift ?? null, // M1-1212-H: runner-status plan-drift.json (plan-drift.mjs 가 5분마다 기록)
    localAir: localAir.isAir,        // M1-1212-H: Air 에서만 허브별 메모리 합산(ps) 의미 있음
    _ghInterval: ghInterval,
    _ghAgeStr: ghAgeStr,
    _rateLimitWarn: rateLimitWarn,
  };
}

// ── v1.50 (M1-1212-E): 4판 화면 ─────────────────────────────────────────────

/** 큐 파일 머리의 `출처:` 값(키). 파일 · 줄이 없으면 null. */
function readQueueOrigin(id) {
  try { return parseQueueText(readFileSync(join(PATHS.queueRoot, id.slice(0, 2).toLowerCase(), `${id}.md`), 'utf8'))?.origin || null; } catch { return null; }
}

/** 되돌아온 횟수를 조회할 PR — 허브에 있는 일감과 하루 안에 바뀐 일감 · 보유 중 재작업인 것의 제목에서. */
function reworkPrRefs() {
  const { plan } = readPlan(REPO_ROOT);
  const ids = new Set([...QUEUE_HUBS.flatMap(h => listHubPendingIds(h)), ...Object.values(loadStartedClaimsPerHub()).map(c => c?.id), ...readRelayFacts(REPO_ROOT).queueAdds.map(q => q.id)].filter(Boolean));
  const titled = [...[...ids].map(id => ({ title: readQueueTitle(join(PATHS.queueRoot, id.slice(0, 2).toLowerCase(), `${id}.md`)) || '', origin: readQueueOrigin(id) })), ...plan.held, ...plan.changes.map(c => ({ title: c.item, origin: c.origin }))];
  return [...new Set(titled.filter(t => (normOrigin(t.origin) || guessOrigin(t.title)) === 'rework').flatMap(t => prRefsIn(t.title).prs))].slice(0, 30);
}

/** 허브 큐에서 러너가 집을 순서(listQueue 와 같은 이름순)의 발부된 일감. */
function readIssued(hub, currentId, nowMs) {
  return listHubPendingIds(hub).filter(id => id !== currentId).map(id => {
    const file = join(PATHS.queueRoot, hub, `${id}.md`);
    let ageSec = null;
    let expectedMin = null;
    let simCase = null;
    try {
      ageSec = Math.max(0, Math.round((nowMs - statSync(file).mtimeMs) / 1000));
      const text = readFileSync(file, 'utf8');
      expectedMin = parseExpectedMin(text);
      simCase = parseQueueText(text)?.simCase || null;
    } catch {}
    return { id, title: readQueueTitle(file) || '', ageSec, expectedMin, simCase };
  });
}

function readClaimFile(id) {
  try { return JSON.parse(readFileSync(join(PATHS.claims, `${id}.json`), 'utf8')); } catch { return null; }
}

// 경보 종류 → 문제 표의 "어디"
const PROBLEM_WHERE = [
  [/^main_ci/, 'main CI'], [/^imac/, 'iMac CI'], [/^mbp/, '맥북 CI'], [/^(ci|pr|lint|e2e)/, 'CI'],
  [/^(heartbeat|needs_human|git_|err_|unclaimed)/, 'Air 러너'],
];
const BLOCKED_WHO = { kyu: 'Kyu', oke: '오케' };

function toProblem(a) {
  const level = a.severity === 'yellow' ? 'yellow' : 'red';
  if (a.type === 'claim_blocked') return { msg: `${a.id} 막힘 — ${a.why}`, where: `${a.hub || '?'} 허브`, atMs: a.atMs, who: BLOCKED_WHO[a.who] || a.who, level };
  return { msg: a.msg || a.detail || '', where: PROBLEM_WHERE.find(([re]) => re.test(a.type || ''))?.[1], level };
}

/** collectData() 결과 + 계획·감사 파일 → 4판 화면 모델. p/x 뒤에도 다시 부른다(네트워크 없음). */
function buildV4Model(data) {
  const nowMs = Date.now();
  const { plan: basePlan, errors } = readPlan(REPO_ROOT);
  const facts = readRelayFacts(REPO_ROOT);
  const claims = new Map((getGhTruth().claims || []).map(c => [c.id, c]));
  const isDone = id => (claims.get(id) || readClaimFile(id))?.state === 'done';
  // 손 기록(plan.json)이 낡았으면 내용을 비운 뒤, Kyu 의 p·x 요청과 queue 에서 계산한 줄을 얹는다.
  const handAge = handAgeMin(basePlan, facts.planAt, nowMs);
  const { plan: handPlan, hidden: handHidden } = hideStaleHand(basePlan, handAge);
  let plan = trustChangeTimes(mergeQueueAdds(applyRequests(handPlan, readRequests()), facts.queueAdds), facts.queueAdds, nowMs, facts.planAt);
  plan = hideClosedTodos(plan, data.reqsData?.reqs || []);
  const pr = getPrTruth();
  const prAgeMin = pr.atMs ? Math.floor((nowMs - pr.atMs) / 60_000) : null;
  const prFresh = prAgeMin != null && prAgeMin <= PR_TRUST_MIN;

  const queueIds = new Set();
  const running = {};
  const issued = {};
  for (const hub of QUEUE_HUBS) {
    try { for (const f of readdirSync(join(PATHS.queueRoot, hub))) if (f.endsWith('.md')) queueIds.add(f.slice(0, -3)); } catch {}
    const h = data.allJson?.hubs?.[hub] || null;
    const fb = h?.current ? null : data.hubClaimFallback?.[hub] || null;
    const id = h?.current || fb?.id || null;
    if (id) {
      const file = join(PATHS.queueRoot, hub, `${id}.md`);
      let expectedMin = null;
      let simCase = null;
      try { const text = readFileSync(file, 'utf8'); expectedMin = parseExpectedMin(text); simCase = parseQueueText(text)?.simCase || null; } catch {}
      running[hub] = buildRunning({
        h, fb, nowMs, claim: fb?.claim || readClaimFile(id),
        queue: { title: readQueueTitle(file) || '', expectedMin, simCase },
        report: data.hubReportStatus?.[hub] || null,
      });
    }
    issued[hub] = readIssued(hub, id, nowMs);
  }
  const mergedIds = new Set([...facts.mergedIds, ...(pr.merged || []).flatMap(p => p.title.match(/[A-Z]\d-\d{4}-[A-Z]+/g) || [])]);
  const live = [...QUEUE_HUBS.flatMap(h => (running[h] ? [{ ...running[h], running: true }] : [])), ...QUEUE_HUBS.flatMap(h => issued[h])];
  // M2-1213-AE: 일감이 끝났어도 리포트 첫 줄이 APPROVE·착지일 때만 풀림. 리포트는 origin/main 에서 읽는다.
  const reportLines = new Map();
  const readReports = ids => {
    const want = ids.filter(id => isDone(id) && !reportLines.has(id));
    const path = id => `${id.slice(0, 2).toLowerCase()}/${id}-report.md`;
    const texts = gitCatFileBatch(REPO_ROOT, want.map(path));
    for (const id of want) reportLines.set(id, (texts.get(path(id)) || '').split('\n').find(l => l.trim()) || null);
  };
  const ghFetch = getGhTruth().fetch;
  const relayFresh = !!ghFetch.okAt && nowMs - ghFetch.okAt <= PR_TRUST_MIN * 60_000;
  const heldFacts = {
    nowMs, prAtMs: pr.atMs, prError: pr.error, prs: pr.prs, mergedIds, reviews: reviewsByPr(live), mergedKnown: relayFresh && prFresh, tasksKnown: relayFresh || !!data.localAir,
    taskState: id => (isDone(id) ? 'done' : (claims.get(id) || readClaimFile(id))?.state || (queueIds.has(id) ? 'queued' : null)),
    reportLine: id => { readReports([id]); return reportLines.get(id) ?? null; },
  };
  readReports(heldTaskIds([...plan.held, ...basePlan.next])); // 한 번에 읽는다
  plan = resolveHeld(plan, heldFacts);
  plan.kyu_todo = computeKyuTodo({ events: facts.kyuEvents.events, merged: pr.merged, handTodo: plan.kyu_todo, nowMs, facts: heldFacts });
  // plan-drift.mjs 는 리포트 판정을 안 읽어 CHANGES 로 끝난 일감도 "끝남" 이라 한다 → 여기서 안 풀린 것은 뺀다
  const reallyMet = new Set(resolveHeld({ held: [...basePlan.held, ...basePlan.next] }, heldFacts).held.filter(h => h.met).map(h => h.title));
  const drift = data.planDrift?.items ? { ...data.planDrift, items: data.planDrift.items.filter(i => !/^(held|next)_met$/.test(i.kind) || [...reallyMet].some(t => i.key.endsWith(`:${t}`))) } : data.planDrift;
  const ghUnknown = data.ghQueueOk === true ? null : data.ghQueueOk === false ? (pr.error || '조회 실패') : '아직 조회 안 함';
  const hubs = buildHubs({ plan, running, issued, queueIds, waitStats: data.hubWaitStats || {}, nowMs });

  const promptsByReqId = data.promptsByReqId instanceof Map ? data.promptsByReqId : new Map();
  const inProgressReqIds = new Set([...promptsByReqId].filter(([, ps]) => ps.some(p => p.claimState === 'started' && !p.isDone)).map(([id]) => id));
  const archive = buildArchive({ reqs: data.reqsData?.reqs || [], audit: readAudit(REPO_ROOT), plan: { ...plan, held: [...plan.held, ...basePlan.held] }, inProgressReqIds, nowMs });

  // 주의 구역을 없앤 대신 문제는 머리 ■문제 N → 상세 화면에 모은다.
  const update = runnerUpdateNote(data.airJudge?.version, facts, Object.keys(running).length > 0);
  const problems = [
    ...(update?.blocked ? [{ msg: `러너 새 버전 ${facts.runner.version} 설치가 시험 실패로 막힘 — ${update.blocked.test}`, where: 'Air 러너', atMs: update.blocked.atMs, level: 'red' }] : []),
    ...[...(data.runnerAlerts || []), ...(data.ciAlerts || [])].map(toProblem),
    ...hubs.filter(h => h.issued.some(x => x.stuck)).map(h => ({ msg: `${h.hub} 비어 있는데 발부된 일감을 안 가져감 — 러너 확인`, where: `${h.hub} 허브`, level: 'red' })),
    // 꼴 오류는 몇 건이든 한 줄 — 해당 항목은 readPlan 이 이미 화면에서 뺐다
    ...(errors.length ? [{ msg: `오케 계획 파일 꼴 오류 ${errors.length}건${basePlan.invalidCount ? ` · 항목 ${basePlan.invalidCount}개 숨김` : ''} — ${errors[0]}`, where: 'plan.json', level: 'yellow' }] : []),
    ...(facts.kyuEvents.bad.length ? [{ msg: `kyu-events.jsonl 못 읽은 줄 ${facts.kyuEvents.bad.length}개 — ${facts.kyuEvents.bad.slice(0, 5).join(', ')}번째 줄`, where: 'kyu-events', level: 'yellow' }] : []),
    ...(driftProblem(drift, nowMs) ? [driftProblem(drift, nowMs)] : []), // 계획 어긋남 N (M1-1212-H)
    ...(ghUnknown ? [{ msg: `GitHub 확인 불가(${ghUnknown}) — CI 대기열과 main CI 문제는 모름`, where: 'GitHub', level: 'yellow' }] : []),
    ...(data.ciLogLeak ? [{ msg: '오늘 CI 기록이 빠짐(GitHub 보다 30분 넘게 뒤처짐) — 오늘 처리 · 평균대기 숫자를 숨김', where: 'CI', level: 'yellow' }] : []),
    ...(data.reqsData?.ok === false ? [{ msg: `요구 ${data.reqsData.reason}`, where: '요구 원장', level: 'yellow' }] : []),
    ...[...new Set((data.pipelinePrompts || []).map(c => c.unregisteredRepo).filter(Boolean))].map(n => ({ msg: `미등록 리포 ${n} — runner-config.json ci_watch.search_repos 에 추가 필요`, where: 'runner-config', level: 'yellow' })),
  ];

  // 바뀐 순서 화면용 — 일감 ID → 쉬운 이름 (끝나서 허브 큐에 없는 것도)
  const titles = new Map();
  const originDecl = new Map(); // 일감 ID → 큐 파일 머리에 적힌 출처
  for (const id of new Set([...plan.changes.map(c => c.item), ...hubs.flatMap(h => [h.running?.id, ...h.issued.map(x => x.id)])])) {
    const hub = queueIds.has(id) ? extractHubFromId(id) : null;
    const t = hub && readQueueTitle(join(PATHS.queueRoot, hub, `${id}.md`));
    if (t) titles.set(id, t);
    const o = hub && readQueueOrigin(id);
    if (o) originDecl.set(id, o);
  }

  const j = data.airJudge;
  const hb = j?.hbAgeMin != null ? `${j.hbAgeMin}분 전` : '?';
  const ver = `${j?.version || '?'}${update ? ` ${update.level === 'red' ? '\x1b[31m' : '\x1b[33m'}${update.text}\x1b[0m ·` : ''}`;
  const runnerStr = !j || j.state === 'unknown'
    ? `runner ${ver} \x1b[33m${j?.label || '확인 불가'}\x1b[0m`
    : `runner ${ver} ${j.state === 'stale' ? `\x1b[31m응답 ${hb}\x1b[0m` : hb}`;

  return {
    nowMs, timeHM: fmtHM(nowMs), version: data.version, versionNote: data.versionNote, runnerStr, deviceLines: data.deviceLines || [],
    sourceLine: data.sourceLine, sourceWarn: data.sourceLineWarn,
    hand: { ageMin: handAge, hidden: handHidden },
    prAtMs: pr.atMs, planAt: facts.planAt || basePlan.updated_at || null, relayAtMs: ghFetch.okAt, localAir: !!data.localAir, runnerAtMs: data.airJudge?.atMs ?? null,
    ghUnknown, ciUnknown: ghUnknown, runUnknown: data.airJudge?.state === 'unknown' ? data.airJudge.label : null,
    todoEventsUnknown: facts.kyuEvents.bad.length ? `kyu-events.jsonl 에 못 읽은 줄 ${facts.kyuEvents.bad.length}개 — 빠진 할 일이 있을 수 있음` : null,
    todoPrUnknown: !pr.merged ? `GitHub 확인 불가(${pr.error || '아직 조회 안 함'}) — r 로 새로` : prAgeMin > PR_TRUST_MIN ? `${prAgeMin}분 전 조회 — r 로 새로` : null,
    planStaleMin: planStaleMin({ updated_at: facts.planAt || basePlan.updated_at }, facts.queueAt, nowMs), queueAt: facts.queueAt,
    // all.json 자체가 없으면 줄 없음(다른 줄이 알림) · 있는데 메모리 값이 없거나 낡았으면 "메모리 읽기 실패"
    mem: data.allJson ? memLine(data.allJson.mem, {
      peak: data.allJson.mem_peak_today, parts: data.localAir ? sampleGroupRss() : [], refMs: Date.parse(data.allJson.at) || null,
    }) : null,
    plan, hubs, archive, problems, titles, promptsByReqId, originDecl, returned: pr.returned,
    ciLogLeak: data.ciLogLeak, ciData: data.ciLogLeak ? { ...data, poolWaitStats: {}, todayStats: null, todayMachineStats: null } : data,
  };
}

/** 내보내기에만 필요한 1차 출처 — GitHub PR · CI 실행 목록 + origin/main 의 큐 · 파이프라인 · 리포트 파일. */
async function readExportSources(m, { offline = false } = {}) {
  const dateStr = getWibDateStr();
  const facts = offline ? null : await fetchExportFacts({ sinceMs: Date.parse(`${dateStr}T00:00:00+07:00`) });
  saveCloudLimit(facts?.prs?.cloudLimit);
  const base = { facts, claims: getGhTruth().claims || [], typical: readTypical(PATHS.ciJsonl), cloudExtra: getCloudExtra(dateStr) };
  const ids = detailIds(m, base);
  const path = { queue: id => `queue/${id.slice(0, 2).toLowerCase()}/${id}.md`, events: id => `status/pipeline/${id}.jsonl`, report: id => `${id.slice(0, 2).toLowerCase()}/${id}-report.md` };
  const texts = gitCatFileBatch(REPO_ROOT, ids.flatMap(id => [path.queue(id), path.events(id), path.report(id)]));
  const jsonl = t => (t || '').split('\n').flatMap(l => { try { return l.trim() ? [JSON.parse(l)] : []; } catch { return []; } });
  return {
    ...base, queue: new Map(ids.map(id => [id, parseQueueText(texts.get(path.queue(id)))])), events: new Map(ids.map(id => [id, jsonl(texts.get(path.events(id)))])),
    reports: new Set(ids.filter(id => texts.get(path.report(id)))),
  };
}

function buildFinalLines(data, { W = detectTerminalWidth(), H = (process.stdout.rows || 0) - 1 } = {}) {
  // 검색 상세(_buildDetailLines)가 쓰는 연결 맵 갱신 (M3-1207-G)
  _lastPromptsByReqId = data.v4.promptsByReqId;
  _lastReqsData = data.reqsData || null;
  _reqIdsByPromptId = new Map();
  for (const [reqId, prompts] of _lastPromptsByReqId) {
    for (const p of (prompts || [])) {
      if (!p?.id) continue;
      if (!_reqIdsByPromptId.has(p.id)) _reqIdsByPromptId.set(p.id, new Set());
      _reqIdsByPromptId.get(p.id).add(reqId);
    }
  }
  const remain = Number.isFinite(nextGhRefreshMs) && data._ghInterval > 0 ? Math.max(0, Math.round((nextGhRefreshMs - Date.now()) / 1000)) : null;
  const footer = fmtCountdownLine(remain, data._ghAgeStr, data._rateLimitWarn);
  const lines = renderScreen(data.v4, _ui, { W, H, frame: spinnerFrame, footer });
  return H > 2 ? fitLinesToHeight(lines, H) : lines;
}

/** 지금 상태로 화면을 다시 그린다. 그리기 오류가 화면을 조용히 멈추게 하지 않고 한 줄로 드러낸다. */
function drawMain() {
  if (!_lastRenderData || _searchModeActive || _mainDetailActive) return;
  try { renderDiff(buildFinalLines(_lastRenderData)); }
  catch (e) { renderDiff([`\x1b[31mtower 그리기 오류: ${e?.message ?? e}\x1b[0m`, '  q 종료']); }
}

async function tick(fullMode) {
  isRendering = true;
  try {
    const data = await collectData({ fullMode, withPrTruth: true });
    nextGhRefreshMs = ghDataFetchedAt + data._ghInterval;
    data.v4 = buildV4Model(data);
    _lastRenderData = data;
    drawMain();
  } catch (e) {
    // 첫 화면도 못 만들었으면 빈 화면 대신 이유를 보인다 (M0-1213-N). 이미 뜬 화면은 그대로 둔다.
    if (!_lastRenderData) renderDiff([`\x1b[31mtower 자료 읽기 오류: ${e?.message ?? e}\x1b[0m`, '  잠시 뒤 다시 읽습니다 · q 종료']);
    throw e;
  } finally { isRendering = false; }
}

// ── 검색 인덱스 ─────────────────────────────────────────────────────────────
// 진행 중 전부 + 어제 00:00 WIB 이후 완료 프롬프트 · 요구(ledger/reqs.jsonl) 검색.
// 새 네트워크 호출 금지 — relay 파일(queue · claims · reports)에서만 읽음.

// M2-1203-E: 9단계 이름 (M3-1207-I: detail-view.mjs 로 이전, 여기서는 별칭)
const _STAGE_COLS  = _STAGE_COLS_FROM_MODULE;
const _STAGE_NAMES = _STAGE_NAMES_FROM_MODULE;

/** 경과 시간 포맷: ms → '16m' | '2h5m' */
function _fmtElapsed(ms) {
  if (ms < 0) return '0m';
  const mins = Math.round(ms / 60_000);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hrs}h${remMins}m` : `${hrs}h`;
}

/**
 * PR 번호 정규화: '313' | '#313' | 'fork#313' | 'pull/313' → 313
 * 반환: null if not a PR number
 */
export function normalizePrNumber(str) {
  if (!str) return null;
  const s = String(str)
    .replace(/^(fork|sp|relay|storeport|fk|rl)#?/i, '')
    .replace(/^#/, '')
    .replace(/.*\/pull\//, '')
    .replace(/^pull\//, '');
  const n = parseInt(s, 10);
  return (!isNaN(n) && n > 0) ? n : null;
}

/**
 * 검색어에서 repo prefix 추출
 * 'fork#313' → 'fk' | 'sp#497' → 'sp' | 'relay#89' → 'rl' | null (prefix 없으면)
 */
export function extractRepoPrefix(str) {
  if (!str) return null;
  const s = String(str).toLowerCase();
  if (/^(fork|fk)#/.test(s)) return 'fk';
  if (/^(relay|rl|curiocity-relay)#/.test(s)) return 'rl';
  if (/^(sp|storeport)#/.test(s)) return 'sp';
  return null;
}

/**
 * 프롬프트 파일 본문에서 PR URL/번호 추출 (최대 5개).
 */
function _extractPrsFromFile(body) {
  const prs = [];
  const seen = new Set();
  // GitHub URL
  for (const m of body.matchAll(/https:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)\/pull\/(\d+)/g)) {
    const number = Number(m[3]);
    const owner = m[1]; const repo = m[2];
    const abbr = repo === 'curiocity-relay' ? 'rl'
      : (owner === 'narisolutions' || repo.includes('fork') || repo.includes('agilo')) ? 'fk' : 'sp';
    const key = `${abbr}:${number}`;
    if (!seen.has(key)) { seen.add(key); prs.push({ abbr, number }); }
  }
  // "fork#313" / "sp#497" / "relay#89" / "storeport#497" 패턴
  for (const m of body.matchAll(/\b(fork|sp|relay|storeport|rl|fk)#(\d+)\b/gi)) {
    const rawPfx = m[1].toLowerCase();
    const abbr = (rawPfx === 'fork' || rawPfx === 'fk') ? 'fk'
      : (rawPfx === 'relay' || rawPfx === 'rl') ? 'rl' : 'sp';
    const number = Number(m[2]);
    const key = `${abbr}:${number}`;
    if (!seen.has(key)) { seen.add(key); prs.push({ abbr, number }); }
  }
  // "#N" 단독 (PR 번호만, repo 모름 → null)
  for (const m of body.matchAll(/(?<![a-zA-Z0-9])#(\d{2,5})\b/g)) {
    const number = Number(m[1]);
    const key = `null:${number}`;
    if (!seen.has(key)) { seen.add(key); prs.push({ abbr: null, number }); }
  }
  return prs.slice(0, 5);
}

/** 역할 판정: hub · 첫줄 내용 기반 */
function _inferRole(hub, body) {
  if (!hub) return '만듦';
  if (hub === 'r0') return '리뷰';
  const low = body.slice(0, 300).toLowerCase();
  if (low.includes('재작업') || low.includes('수정') || low.includes('changes')) return '재작업';
  return '만듦';
}

/** 큐 파일 본문에서 R\d{3} 참조 추출 (범위 R001~R034 포함) */
// M2-1207-E: 연결 근거 = 첫 10줄의 '원장 대사:' 줄 R번호만 (본문 예시·표 무시)
function _extractReqRefs(body) {
  const refs = new Set();
  const lines = String(body).split(/\r?\n/).slice(0, 10);
  const ledgerLine = lines.find(l => /^원장 대사:/.test(l.trim()));
  if (!ledgerLine) return [];
  for (const m of ledgerLine.matchAll(/R(\d{3})~R(\d{3})/g)) {
    const start = parseInt(m[1], 10);
    const end   = parseInt(m[2], 10);
    for (let i = start; i <= Math.min(end, start + 50); i++) {
      refs.add('R' + String(i).padStart(3, '0'));
    }
  }
  for (const m of ledgerLine.matchAll(/\bR(\d{3})\b/g)) {
    refs.add('R' + m[1]);
  }
  return [...refs];
}

// M2-1207-F: prompt_ids 에서만 연결된 (인덱스 밖) 프롬프트 최소 stub
function _makeStubPromptEntry(id, repoRoot) {
  const claimsDir = join(repoRoot, 'status', 'claims');
  let claimState = null, doneAt = null;
  try {
    const cl = JSON.parse(readFileSync(join(claimsDir, `${id}.json`), 'utf8'));
    claimState = cl.state || null;
    if (cl.state === 'done') doneAt = cl.done_at || cl.at || null;
    else if (cl.state === 'blocked') doneAt = cl.at || null;
  } catch {}
  return {
    type: 'prompt', id,
    claimState, isDone: claimState === 'done',
    doneAt, stepNum: null, stepLabel: null, stepMins: null,
    prs: [], reqRefs: [], title: '',
  };
}

// M2-1207-F: reqs의 prompt_ids를 promptsByReqId에 합산. 중복 제거.
export function mergePromptIdRefs(promptsByReqId, reqs, promptEntryById) {
  for (const req of (reqs || [])) {
    if (!req.id || !Array.isArray(req.prompt_ids)) continue;
    for (const pid of req.prompt_ids) {
      const entry = promptEntryById.get(pid);
      if (!entry) continue;
      if (!promptsByReqId.has(req.id)) promptsByReqId.set(req.id, []);
      const list = promptsByReqId.get(req.id);
      if (!list.some(e => e.id === pid)) list.push(entry);
    }
  }
}

/**
 * 검색 인덱스 구축.
 * - 진행 중: pipelineCards 전부 (날짜 무관)
 * - 완료: 실제로 끝난 시각이 어제 00:00 WIB 이후 (번호 속 날짜는 보지 않는다)
 * - 요구: ledger/reqs.jsonl 전체
 * @param {string} repoRoot
 * @param {{ pipelineCards?: object[], nowMs?: number }} [opts]
 * @returns {SearchEntry[]}
 */
export function computeUnlinkedPrompts(allPromptEntries, promptsByReqId) {
  const pByR = promptsByReqId instanceof Map ? promptsByReqId : new Map(Object.entries(promptsByReqId || {}));
  const linkedIds = new Set();
  for (const prompts of pByR.values()) {
    for (const p of (prompts || [])) {
      if (p?.id) linkedIds.add(p.id);
    }
  }
  return (allPromptEntries || []).filter(p => !p.isDone && !linkedIds.has(p.id));
}

/** 검색 요약 줄의 "오늘 끝 · 어제 끝" — 끝난 시각의 WIB 날짜로 센다. */
export function countDoneByDay(index, nowMs = Date.now()) {
  const today = getWibDateStr(new Date(nowMs));
  const yesterday = shiftDay(today, -1);
  const days = index.filter(e => e.type === 'prompt' && e.isDone && e.doneAt).map(e => getWibDateStr(new Date(e.doneAt)));
  return { today: days.filter(d => d === today).length, yesterday: days.filter(d => d === yesterday).length };
}

export function buildSearchIndex(repoRoot, { pipelineCards = [], nowMs = Date.now() } = {}) {
  const queueRoot   = join(repoRoot, 'queue');
  const claimsDir   = join(repoRoot, 'status', 'claims');
  const reportsHome = join(homedir(), '.hub-runner', 'reports');
  const sinceMs     = recentSinceMs(new Date(nowMs));
  const claimsById  = new Map(scanClaimsDirGitFast(repoRoot).map(c => [c.id, c]));
  const added       = gitAddedSince(repoRoot, sinceMs);

  // pipelineCards → step lookup (id → { stepNum, stepLabel, stepMins, prs })
  const stepMap = new Map();
  for (const c of pipelineCards) {
    const idx = _STAGE_COLS.indexOf(c.column);
    const pr  = c.extra?.pr;
    let prItem = null;
    if (pr?.number) {
      const repo = pr.repo || '';
      const abbr = (repo === 'curiocity-relay') ? 'rl'
        : (repo.includes('fork') || repo.includes('agilo')) ? 'fk' : 'sp';
      prItem = { abbr, number: pr.number };
    }
    stepMap.set(c.id, {
      stepNum:   idx >= 0 ? idx + 1 : null,
      stepLabel: _STAGE_NAMES[idx] ?? c.column,
      stepMins:  typeof c.ageMin === 'number' ? c.ageMin : null,
      prFromCard: prItem,
    });
  }

  const entries = [];
  const seenIds = new Set();
  // req id → prompt ids (for sub-row display)
  const reqToPrompts = new Map();

  // ── 1. 큐 파일 스캔 ──────────────────────────────────────────────────────
  for (const hub of _QUEUE_HUBS) {
    const hubDir = join(queueRoot, hub);
    if (!existsSync(hubDir)) continue;
    let files;
    try { files = readdirSync(hubDir); } catch { continue; }
    for (const f of files) {
      if (!f.endsWith('.md') || f.endsWith('-report.md') || f.endsWith('-selftest.md')) continue;
      const id = f.replace(/\.md$/, '');
      if (!/^[MRTNK]\d-\d{4}-[A-Z]+$/.test(id)) continue;

      const filePath = join(hubDir, f);
      let cl = claimsById.get(id) || null;
      if (!cl) { try { cl = JSON.parse(readFileSync(join(claimsDir, `${id}.json`), 'utf8')); } catch {} }
      // 진행 중이거나, 실제 시각(claim 이 움직인 때 · 없으면 큐에 들어온 때)이 오늘+어제인 항목만 포함
      if (!stepMap.has(id)) {
        let atMs = Date.parse(cl?.at);
        if (!Number.isFinite(atMs)) {
          try { atMs = realTimeMs({ repoRoot, claim: cl, added, file: filePath, mtimeMs: statSync(filePath).mtimeMs }); } catch { continue; }
        }
        if (atMs < sinceMs) continue;
      }

      let body = '';
      try { body = readFileSync(filePath, 'utf8'); } catch { continue; }

      const reqRefs = _extractReqRefs(body);
      for (const rr of reqRefs) {
        if (!reqToPrompts.has(rr)) reqToPrompts.set(rr, []);
        reqToPrompts.get(rr).push(id);
      }

      const title = readQueueTitle(filePath) || '';
      const claimState = cl?.state || null;
      const doneAt     = claimState === 'done' || claimState === 'blocked' ? cl.at || cl.done_at || null : null;
      let reportFirstLine = null;
      try {
        for (const rp of [join(reportsHome, hub, id, 'report.md'), join(repoRoot, hub, `${id}-report.md`)]) {
          if (existsSync(rp)) {
            const rptBody = readFileSync(rp, 'utf8');
            reportFirstLine = rptBody.split('\n')[0]?.trim() || null;
            break;
          }
        }
      } catch {}

      // M2-1207-G: PR# 칸 우선순위 ① prFromCard ② 리포트 첫 줄 PR #N ③ —
      // 큐 본문 #N 은 PR# 칸 제외 (entry.body keyword 검색에는 여전히 사용됨)
      const stepInfo = stepMap.get(id);
      const prs = [];
      if (stepInfo?.prFromCard) {
        prs.push(stepInfo.prFromCard);
      } else if (reportFirstLine) {
        const rptPrs = _extractPrsFromFile(reportFirstLine);
        if (rptPrs.length > 0) prs.push(rptPrs[0]);
      }

      const isDone = claimState === 'done';
      entries.push({
        type: 'prompt',
        id, hub,
        role:            _inferRole(hub, body),
        prs:             prs.slice(0, 3),
        title,
        reportFirstLine,
        claimState,
        doneAt,
        body:            body.slice(0, 500),
        reqRefs,
        stepNum:         stepInfo?.stepNum   ?? null,
        stepLabel:       stepInfo?.stepLabel ?? null,
        stepMins:        stepInfo?.stepMins  ?? null,
        isDone,
      });
      seenIds.add(id);
    }
  }

  // ── 2. 진행 중 카드 중 큐 파일로 못 찾은 항목 추가 ───────────────────
  for (const c of pipelineCards) {
    if (seenIds.has(c.id)) continue;
    const idx = _STAGE_COLS.indexOf(c.column);
    const stepInfo = stepMap.get(c.id);
    const prs = stepInfo?.prFromCard ? [stepInfo.prFromCard] : [];
    entries.push({
      type:            'prompt',
      id:              c.id,
      hub:             c.hub || '',
      role:            _inferRole(c.hub || '', ''),
      prs,
      title:           c.title || '',
      reportFirstLine: null,
      claimState:      'started',
      doneAt:          null,
      body:            '',
      reqRefs:         [],
      stepNum:         idx >= 0 ? idx + 1 : null,
      stepLabel:       _STAGE_NAMES[idx] ?? c.column,
      stepMins:        typeof c.ageMin === 'number' ? c.ageMin : null,
      isDone:          false,
    });
    seenIds.add(c.id);
  }

  // ── 3. 요구 (ledger/reqs.jsonl) ──────────────────────────────────────────
  // M2-1207-D: prompt 항목을 ID 맵으로 먼저 구축 → linkedPrompts 에 full entry 삽입
  const promptEntriesById = new Map();
  for (const e of entries) {
    if (e.type === 'prompt') promptEntriesById.set(e.id, e);
  }

  const reqsPath = join(repoRoot, 'ledger', 'reqs.jsonl');
  if (existsSync(reqsPath)) {
    try {
      const lines = readFileSync(reqsPath, 'utf8').split('\n').filter(l => l.trim());
      for (const line of lines) {
        try {
          const req = JSON.parse(line);
          if (!req.id) continue;
          const linkedIds = reqToPrompts.get(req.id) || [];
          const linkedFull = linkedIds.map(id => promptEntriesById.get(id)).filter(Boolean);
          entries.push({
            type:          'req',
            id:            req.id,
            cat:           req.cat        || '',
            title:         req.title      || '',
            state:         req.state_manual || (req.wait_reason ? '보류' : '미발부'),
            priority:      req.priority   || '',
            asked_at:      req.asked_at   || null,
            redot_count:   req.redot_count || 0,
            linkedPrompts: linkedFull,
          });
        } catch {}
      }
    } catch {}
  }

  // ── 정렬: 진행 중(오래 머문 순) → 완료(최신 순) → 요구(ID 순) ─────────────
  entries.sort((a, b) => {
    if (a.type === 'req' && b.type !== 'req') return 1;
    if (a.type !== 'req' && b.type === 'req') return -1;
    if (a.type === 'req') return a.id.localeCompare(b.id);
    const aInProg = !a.isDone;
    const bInProg = !b.isDone;
    if (aInProg && !bInProg) return -1;
    if (!aInProg && bInProg) return 1;
    if (aInProg) return (b.stepMins ?? 0) - (a.stepMins ?? 0);
    const aAt = a.doneAt ? new Date(a.doneAt).getTime() : 0;
    const bAt = b.doneAt ? new Date(b.doneAt).getTime() : 0;
    return bAt - aAt;
  });

  return entries;
}

/**
 * 검색 실행.
 * @param {string} query  검색어
 * @param {Array}  index  buildSearchIndex() 반환값
 * @returns {Array} 최대 20개 결과 { entry, matchType: 'exact'|'req'|'pr'|'keyword' }
 */
export function searchIndex(query, index) {
  if (!query || !query.trim()) return [];
  // M2-1207-D: NFC 정규화 — NFD 입력(한글 자모 분리) 도 매칭되게
  const q  = query.trim().normalize('NFC');
  const ql = q.toLowerCase();
  const prNum     = normalizePrNumber(q);
  const repoPrefix = extractRepoPrefix(q);
  // R\d{3} 형식이면 req ID 검색 우선
  const isReqQuery = /^R\d{1,3}$/i.test(q);

  const results = [];

  for (const entry of index) {
    // 요구 항목
    if (entry.type === 'req') {
      const idMatch  = entry.id.toLowerCase().includes(ql);
      const kwMatch  = `${entry.id} ${entry.title} ${entry.cat}`.normalize('NFC').toLowerCase().includes(ql);
      if (idMatch || kwMatch) {
        results.push({ entry, matchType: idMatch ? 'req' : 'keyword' });
      }
      continue;
    }

    // 1. 정확 ID 매칭
    if (entry.id.toLowerCase().includes(ql)) {
      results.push({ entry, matchType: 'exact' }); continue;
    }
    // 2. R-ref 매칭 (R001 등으로 프롬프트 검색 — 연결된 요구 번호 포함)
    if (isReqQuery && (entry.reqRefs || []).some(r => r.toLowerCase().includes(ql.toLowerCase()))) {
      results.push({ entry, matchType: 'keyword' }); continue;
    }
    // 3. PR 번호 매칭
    if (prNum) {
      const prMatch = (entry.prs || []).some(p => {
        if (p.number !== prNum) return false;
        if (repoPrefix && p.abbr && p.abbr !== repoPrefix) return false;
        return true;
      });
      if (prMatch) { results.push({ entry, matchType: 'pr' }); continue; }
    }
    // 4. 키워드 매칭 (제목·본문) — NFC 정규화
    const searchable = `${entry.title} ${entry.body || ''} ${entry.reportFirstLine || ''} ${(entry.prs || []).map(p => p.abbr ? `${p.abbr === 'fk' ? 'fork' : p.abbr === 'rl' ? 'relay' : 'sp'}#${p.number}` : `#${p.number}`).join(' ')}`.normalize('NFC').toLowerCase();
    if (searchable.includes(ql)) {
      results.push({ entry, matchType: 'keyword' }); continue;
    }
  }

  return results.slice(0, 20);
}

/** STEP 컬럼 문자열: `2(작업-16m)` | `10(Done-2h5m)` | `—` */
export function fmtStepCol(entry, nowMs = Date.now()) {
  if (entry.type === 'req') return '—';
  const isDone = entry.isDone ?? (entry.claimState === 'done');
  if (isDone && entry.doneAt) {
    const elapsed = nowMs - new Date(entry.doneAt).getTime();
    return `10(Done-${_fmtElapsed(elapsed)})`;
  }
  if (entry.stepNum != null) {
    const mins = entry.stepMins ?? 0;
    return `${entry.stepNum}(${entry.stepLabel}-${mins}m)`;
  }
  if (entry.claimState === 'started') return '?(진행중)';
  return '—';
}

/**
 * 검색 결과 한 줄 렌더 (M2-1207-D: renderUnifiedReqRow 로 통합 — 요구 구역과 같은 칸 순서).
 * entry.type === 'req'    → req 행 (REQ/PX/MT/PRMPT/CTGR/STEP/PR#/DESC)
 * entry.type === 'prompt' → prompt-only 행 (REQ·PX·MT·CTGR = —)
 */
export function renderSearchResult(result, W = 120, { nowMs = Date.now(), cursor = false, spinnerFrame = 0 } = {}) {
  const { entry } = result;

  let rowSpec;
  if (entry.type === 'req') {
    rowSpec = {
      type: 'req',
      req: {
        id:          entry.id,
        asked_at:    entry.asked_at   || null,
        priority:    entry.priority   || '',
        redot_count: entry.redot_count || 0,
        cat:         entry.cat        || '',
        title:       entry.title      || '',
        state_manual: entry.state     || null,
      },
      linkedPrompts: entry.linkedPrompts || [],
    };
  } else {
    rowSpec = { type: 'prompt', ...entry };
  }

  const line = renderUnifiedReqRow(rowSpec, { W, nowMs, spinnerFrame });
  if (cursor) return '\x1b[7m' + line.replace(/\x1b\[[0-9;]*m/g, '') + '\x1b[0m';
  return line;
}

// M1-1124-L F2: --once / CI_WATCH_ONCE=1 — import 연결 스모크 테스트용.
// 최상위에서 처리해 심링크/직접 실행 양쪽에서 동작하도록 유지.
// ERR_MODULE_NOT_FOUND 가 있으면 여기 오기 전에 프로세스가 비정상 종료한다.
// v1.50 (M1-1212-E): 4판 화면 1회 출력 — PR 캡처용. 기본은 네트워크 없음(디스크 사본), --live 면 GitHub 1회 조회.
//   --width=N 폭 · --detail=head|todo|hubs|changes|ci|archive 상세 화면 · --req=R018 요구 상세
const _argVal = (name) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
if (process.argv.includes('--plan-apply')) {
  // 오케 worktree 에서 실행: p/x 요청을 ledger/plan.json 에 옮긴다 (커밋은 오케가).
  const n = applyRequestsToFile(REPO_ROOT);
  process.stdout.write(`plan.json 반영 ${n}건 · ${join(REPO_ROOT, 'ledger', 'plan.json')}\n`);
  process.exit(0);
}
// v1.54 (M2-1213-AE): 화면 없이 1회 계산 → JSON 하나. 실패하면 파일을 안 바꾸고 종료 코드 1.
if (process.argv.includes('--export')) {
  const file = process.argv[process.argv.indexOf('--export') + 1];
  try {
    if (!file || file.startsWith('--')) throw new Error('쓸 파일이 없음 — node scripts/tower.mjs --export <파일> [--offline]');
    const offline = process.argv.includes('--offline');
    const data = await collectData({ skipNotify: true, withPrTruth: true, offline });
    const m = buildV4Model(data);
    const x = await readExportSources(m, { offline });
    const detailFile = join(dirname(resolve(file)), 'tower-export-detail.json');
    const [main, detail] = [buildExport(m, x), buildDetail(m, x)];
    // 첫 파일이 둘째 파일을 가리키므로 둘째를 먼저 쓴다
    const detailBytes = writeExport(detailFile, detail);
    const bytes = writeExport(resolve(file), main);
    process.stdout.write(`tower 내보내기 ${bytes}바이트 · ${resolve(file)}\ntower 상세 ${detailBytes}바이트 · ${detailFile}\n`);
  } catch (e) {
    process.stderr.write(`[tower:export] 실패: ${e.message}\n`);
    process.exit(1);
  }
  process.exit(0);
}
if (process.argv.includes('--once') || process.env.CI_WATCH_ONCE === '1') {
  process.stderr.write('[ci-watch:once] imports ok\n');
  try {
    const data = await collectData({ skipNotify: true, withPrTruth: true, offline: !process.argv.includes('--live') });
    data.v4 = buildV4Model(data);
    const detail = _argVal('detail');
    const reqId = _argVal('req');
    if (detail) _ui = { ..._ui, view: 'detail', sec: detail };
    if (reqId) _ui = { ..._ui, view: 'req', sec: 'archive', reqId };
    const W = Number(_argVal('width')) || detectTerminalWidth();
    const lines = buildFinalLines(data, { W, H: 0 });
    const out = process.stdout.isTTY ? lines.map(l => pinColumns(l, W)) : lines;
    await new Promise(res => process.stdout.write(out.join('\n') + '\n', res));
  } catch (e) {
    process.stderr.write(`[ci-watch:once] render failed: ${e.stack || e.message}\n`);
  }
  process.exit(0);
}

// M1-1126-A: 심링크 배포 시 import.meta.url(resolve 완료) 과 argv[1](심링크 경로) 가 불일치해
// main 블록에 진입 못 하는 버그 수정 — argv[1] realpath 도 함께 비교한다.
const _argv1 = process.argv[1] || '';
const _argv1Real = (() => { try { return realpathSync(_argv1); } catch { return _argv1; } })();

if (_argv1 && (
  import.meta.url === pathToFileURL(_argv1).href ||
  import.meta.url === pathToFileURL(_argv1Real).href
)) {
  const fullMode = process.argv.includes('--full');

  process.on('SIGINT', () => { cleanupTerminal(); process.exit(0); });
  process.on('SIGTERM', () => { cleanupTerminal(); process.exit(0); });
  // §6: SIGWINCH 시 전체 1회 재그림 (창 크기 변경)
  process.on('SIGWINCH', () => {
    _prevLines = []; // force full redraw on next render
    if (!isRendering) {
      clearTimeout(refreshTimer);
      tick(fullMode).catch(() => {}).finally(scheduleNext);
    }
  });
  process.stdout.write('\x1b[?25l');

  // M1-1124-H: boot 로그 — 배포본 여부 · boot hash.
  process.stderr.write(`[ci-watch:boot] deployed=${CI_WATCH_IS_DEPLOYED} · real=${THIS_FILE_REAL} · hash=${(runningCodeHash || '').slice(0, 12)}\n`);

  function scheduleNext() {
    if (refreshTimer) clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
      if (isRendering) { scheduleNext(); return; }
      // M1-1124-H: tick 호출 전 자기 파일 변화 체크 → 배포본이면 exit(0) → 래퍼 재기동.
      exitIfSelfChanged('tick');
      tick(fullMode).catch(() => {}).finally(scheduleNext);
    }, LOCAL_REFRESH_MS);
  }

  function forceRefresh() {
    if (isRendering) return;
    if (refreshTimer) clearTimeout(refreshTimer);
    // r 키: GitHub 캐시 무시 + git fetch 즉시 1회 (마지막 fetch 60초 안이면 refreshGhTruth 가 무시).
    ghIgnoreCache = true;
    ghFetchManual = true;
    tick(fullMode).catch(() => {}).finally(scheduleNext);
  }

  // --- 상세 화면 (M2-1203-F · M3-1207-G) ---

  /** 큐 파일 경로 반환 (없으면 null) */
  function _findQueueFilePath(id) {
    const m = (id || '').match(/^([A-Z]\d)/i);
    if (!m) return null;
    const hub = m[1].toLowerCase();
    const p = join(REPO_ROOT, 'queue', hub, `${id}.md`);
    return existsSync(p) ? p : null;
  }

  /** M3-1207-I: detail-view.mjs 로 이전, 여기서는 래퍼 */
  function _readPromptSummary(id) {
    return _readPromptSummaryFromModule(id, _findQueueFilePath);
  }

  /** M3-1207-I: detail-view.mjs 로 이전, 여기서는 래퍼 */
  function _fmtPromptStatusShort(prompt) {
    return _fmtPromptStatusShortFromModule(prompt);
  }

  /** M3-1207-I: detail-view.mjs 로 이전, 현재 모듈 상태를 주입해 호출하는 래퍼 */
  function _buildDetailLines(item, { W = 120, nowMs = Date.now() } = {}) {
    return _buildDetailLinesFromModule(item, {
      W,
      nowMs,
      blockExpanded:    _detailBlockExpanded,
      promptsByReqId:   _lastPromptsByReqId,
      reqIdsByPromptId: _reqIdsByPromptId,
      reqs:             _lastReqsData?.reqs || [],
      stageCols:        _STAGE_COLS,
      stageNames:       _STAGE_NAMES,
      findQueueFilePath: _findQueueFilePath,
    });
  }

  function _renderDetailScreen() {
    const tw   = detectTerminalWidth();
    const th   = process.stdout.rows || 30;
    // M3-1207-G: _detailCurrentItem 우선 (스택 push 후 덮어씀), 없으면 검색에서 고른 항목
    const item = _detailCurrentItem || _mainDetailItem;
    const { lines: allLines, blocks } = _buildDetailLines(item, { W: tw, nowMs: Date.now() });

    // M3-1207-G: 블록 선택 하이라이트 적용
    const displayLines = allLines.slice();
    if (_detailBlockCursor >= 0 && _detailBlockCursor < blocks.length) {
      const b = blocks[_detailBlockCursor];
      if (b && b.lineIdx >= 0 && b.lineIdx < displayLines.length) {
        displayLines[b.lineIdx] = '\x1b[7m' + stripAnsi(displayLines[b.lineIdx]) + '\x1b[0m';
      }
    }

    const viewH    = Math.max(1, th - 1);
    const maxScroll = Math.max(0, displayLines.length - viewH);
    if (_mainDetailScroll > maxScroll) _mainDetailScroll = maxScroll;
    const visible  = displayLines.slice(_mainDetailScroll, _mainDetailScroll + viewH);
    process.stdout.write('\x1b[2J\x1b[H');
    for (const l of visible) process.stdout.write(pinColumns(truncateAnsiWidth(l, tw), tw) + '\n');
    process.stdout.write('\x1b[J');
  }

  function enterDetailScreen(item) {
    _mainDetailItem       = item;
    _mainDetailActive     = true;
    _mainDetailScroll     = 0;
    _detailBlockCursor    = -1;
    _detailBlockExpanded  = new Map();
    _detailStack          = [];
    _detailCurrentItem    = null;
    _prevLines = []; // 메인으로 복귀 시 전체 재그림
    _renderDetailScreen();
  }

  function exitDetailScreen() {
    // M3-1207-I: _exitDetailState (detail-view.mjs) 사용
    const curState = {
      active: _mainDetailActive,
      scroll: _mainDetailScroll,
      blockCursor: _detailBlockCursor,
      blockExpanded: _detailBlockExpanded,
      stack: _detailStack,
      currentItem: _detailCurrentItem,
    };
    const { state: ns, popped } = _exitDetailState(curState);
    _detailCurrentItem   = ns.currentItem;
    _detailBlockCursor   = ns.blockCursor;
    _mainDetailScroll    = ns.scroll;
    _detailBlockExpanded = ns.blockExpanded;
    _detailStack         = ns.stack;
    if (popped) {
      _renderDetailScreen();
      return;
    }
    _mainDetailActive = false;
    _prevLines = [];
    if (!isRendering) drawMain();
  }

  // --- 검색 모드 상태 (M2-1203-E: 개편 — 섞임 수정 · 요구 검색 · 컬럼 · 범위 · 요약) ---
  let _searchMode    = false;
  let _searchQuery   = '';
  let _searchResults = [];
  let _searchIndex   = [];
  let _searchCursor  = -1;
  let _searchTabInProgOnly = false;

  function enterSearchMode() {
    _searchMode         = true;
    _searchModeActive   = true;
    _searchQuery        = '';
    _searchResults      = [];
    _searchCursor       = -1;
    _searchTabInProgOnly = false;
    try {
      const pipelineCards = _lastRenderData?.pipelinePrompts || [];
      _searchIndex = buildSearchIndex(REPO_ROOT, { pipelineCards, nowMs: Date.now() });
    } catch { _searchIndex = []; }
    _renderSearchScreen();
  }

  function exitSearchMode() {
    _searchMode       = false;
    _searchModeActive = false;
    _searchQuery      = '';
    _searchResults    = [];
    _searchCursor     = -1;
    _prevLines        = [];
    if (!isRendering) drawMain();
  }

  function _renderSearchScreen() {
    const tw    = detectTerminalWidth();
    const nowMs = Date.now();
    const lines = [];
    const HR    = '─'.repeat(Math.min(tw - 1, 80));

    lines.push(`\x1b[1mtower 검색\x1b[0m  / 검색어 입력 \xb7 Esc 닫기  ${_searchTabInProgOnly ? '\x1b[33m[Tab: 진행 중만]\x1b[0m' : '\x1b[2m[Tab: 전부]\x1b[0m'}`);
    lines.push(HR);
    lines.push(`  > ${_searchQuery}\x1b[33m_\x1b[0m`);

    // 요약 줄 (전체 인덱스 기준)
    const totalInProg = _searchIndex.filter(e => e.type === 'prompt' && !e.isDone).length;
    const { today: totalTodayDone, yesterday: totalYestDone } = countDoneByDay(_searchIndex, nowMs);
    lines.push(`  \x1b[2m진행 ${totalInProg} \xb7 오늘 끝 ${totalTodayDone} \xb7 어제 끝 ${totalYestDone}  |  ↑↓ 커서 \xb7 Enter 상세 \xb7 Tab 필터\x1b[0m`);
    lines.push(HR);

    // M2-1207-D: 통합 행 헤더 (renderUnifiedReqHeader 를 직접 쓸 수 없어 간소화)
    lines.push(`  \x1b[2m${'REQ(요청일)'.padEnd(13)}${'PX'.padEnd(4)}${'MT'.padEnd(4)}${'PRMPT'.padEnd(15)}${'CTGR'.padEnd(11)}${'STEP'.padEnd(20)}${'PR#'.padEnd(9)}DESC\x1b[0m`);

    let displayResults = _searchResults;
    if (_searchTabInProgOnly) {
      displayResults = displayResults.filter(r => r.entry.type !== 'prompt' || !r.entry.isDone);
    }

    if (!_searchQuery.trim()) {
      lines.push(`  \x1b[2m검색 대상: 진행 중 \xb7 어제이후 완료 프롬프트 \xb7 요구(R001)\x1b[0m`);
      lines.push(`  \x1b[2m예: R  R002  313  fork#313  M3-1129-K  투명  리뷰\x1b[0m`);
    } else if (displayResults.length === 0) {
      lines.push(`  \x1b[31m없음\x1b[0m  ("${_searchQuery}" 에 해당하는 항목 없음)`);
    } else {
      lines.push(`  \x1b[2m${displayResults.length}건 \xb7 ◎정확/요구 ◈PR ◇키워드\x1b[0m`);
      for (let i = 0; i < displayResults.length; i++) {
        const isCursor = _searchCursor === i;
        lines.push(renderSearchResult(displayResults[i], tw, { nowMs, cursor: isCursor }));
        if (isCursor && displayResults[i].entry.type === 'req') {
          const linked = displayResults[i].entry.linkedPrompts || [];
          for (const lp of linked.slice(0, 5)) {
            const lid = typeof lp === 'string' ? lp : (lp?.id || '?');
            lines.push(`    \x1b[2m└ ${lid}\x1b[0m`);
          }
          if (linked.length > 5) lines.push(`    \x1b[2m└ … (+${linked.length - 5})\x1b[0m`);
        }
        if (isCursor && displayResults[i].entry.type !== 'req') {
          const e = displayResults[i].entry;
          if (e.reportFirstLine) lines.push(`    \x1b[2m└ 리포트: ${e.reportFirstLine.slice(0, 60)}\x1b[0m`);
          if (e.reqRefs?.length) lines.push(`    \x1b[2m└ 연결 요구: ${e.reqRefs.join(' ')}\x1b[0m`);
        }
      }
    }

    lines.push(HR);
    lines.push(`  \x1b[2m/ 검색 | Tab 필터 | ↑↓ 커서 | Enter 상세 | Esc\xb7q 닫기\x1b[0m`);

    process.stdout.write('\x1b[2J\x1b[H');
    for (const line of lines) {
      process.stdout.write(pinColumns(truncateAnsiWidth(line, tw), tw) + '\n');
    }
    process.stdout.write('\x1b[J');
  }

  /** 4판 화면 키 하나 처리. false = 나머지 입력을 버린다(새로고침·검색으로 넘어감). */
  function handleV4Key(key) {
    if (!_lastRenderData) {
      if (key === 'q' || key === '\x03') { cleanupTerminal(); process.exit(0); }
      return true;
    }
    const { state, action, req } = applyKey(_ui, key, _lastRenderData.v4);
    _ui = state;
    if (action === 'quit') { cleanupTerminal(); process.exit(0); }
    if (action === 'refresh') {
      const now = Date.now();
      if (now - lastForceRefreshMs >= KEY_REFRESH_COOLDOWN_MS) {
        lastForceRefreshMs = now;
        forceRefresh();
      }
      return false;
    }
    if (action === 'search') { enterSearchMode(); return false; }
    if (action === 'pull' || action === 'close') {
      try {
        appendRequest(makeRequest(action, req));
        _ui.notice = action === 'pull'
          ? `${req.id} 먼저 꺼내 달라고 적었습니다 — 허브 큐 미배정 맨 앞 ◌ · 바뀐 순서 1줄`
          : `${req.id} 닫기 제안을 적었습니다 — 오케가 확인 뒤 원장에 반영`;
        _lastRenderData.v4 = buildV4Model(_lastRenderData);
      } catch (e) { _ui.notice = `기록 실패: ${e.message}`; }
    }
    if (action) drawMain();
    return true;
  }

  // stdin raw mode — r: GitHub 캐시무시+즉시갱신 · q/Ctrl+C: 종료 · /: 검색 모드 (M2-1124-H REQ 1 + M2-1129-K)
  // M2-1203-F: ↑↓/j/k/\x1bOA/\x1bOB 전체 행 선택 · Enter/d 상세 · Esc 복귀
  if (process.stdin.isTTY) {
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', key => {
      // M2-1213-AB: 한글 자판 상태의 단축키 — 검색 입력 칸에서는 변환하지 않는다
      if (!_searchMode) key = toLatinKeys(key);
      // ── 상세 화면 모드 ─────────────────────────────────────────────────
      // M3-1207-I: applyDetailKey (detail-view.mjs) 를 통해 순수 함수로 처리
      if (_mainDetailActive) {
        const item4key = _detailCurrentItem || _mainDetailItem;
        const { blocks: blocks4key } = item4key ? _buildDetailLines(item4key, { W: detectTerminalWidth(), nowMs: Date.now() }) : { blocks: [] };
        const curState = {
          active: _mainDetailActive,
          scroll: _mainDetailScroll,
          blockCursor: _detailBlockCursor,
          blockExpanded: _detailBlockExpanded,
          stack: _detailStack,
          currentItem: _detailCurrentItem,
        };
        const { state: ns, action } = _applyDetailKey(curState, key, {
          blocks: blocks4key,
          mainItem: _mainDetailItem,
          stageCols: _STAGE_COLS,
          stageNames: _STAGE_NAMES,
        });
        if (action === 'quit') { cleanupTerminal(); process.exit(0); }
        if (action === 'exit') { exitDetailScreen(); return; }
        if (action === 'render') {
          _mainDetailScroll    = ns.scroll;
          _detailBlockCursor   = ns.blockCursor;
          _detailBlockExpanded = ns.blockExpanded;
          _detailStack         = ns.stack;
          _detailCurrentItem   = ns.currentItem;
          _renderDetailScreen();
        }
        return;
      }
      // ── 검색 모드 ──────────────────────────────────────────────────────
      // M2-1207-D: q/Q 는 검색 종료로 쓰지 않음 (영문 'queue' 등 입력 가능하게)
      if (_searchMode) {
        if (key === '\x1b' || key === '\x03') {
          exitSearchMode(); return;
        }
        if (key === '\x1b[A' || key === '\x1bOA') {
          _searchCursor = Math.max(0, _searchCursor <= 0 ? 0 : _searchCursor - 1);
          _renderSearchScreen(); return;
        }
        if (key === '\x1b[B' || key === '\x1bOB') {
          const max = _searchResults.length - 1;
          _searchCursor = Math.min(max, _searchCursor < 0 ? 0 : _searchCursor + 1);
          _renderSearchScreen(); return;
        }
        // Enter: 검색 결과 상세 화면 (M2-1203-F)
        if (key === '\r' || key === '\n') {
          if (_searchCursor < 0 && _searchResults.length > 0) _searchCursor = 0;
          if (_searchCursor >= 0 && _searchResults[_searchCursor]) {
            const e = _searchResults[_searchCursor].entry;
            const tmpType = e.type === 'req' ? 'req' : 'prompt';
            const tmpData = e.type === 'req'
              ? { id: e.id, cat: e.cat, title: e.title, state_manual: e.state, priority: e.priority,
                  text_versions: e.text_versions, wait_reason: e.wait_reason }
              : { id: e.id, hub: e.hub,
                  column: (e.stepNum != null ? _STAGE_COLS[e.stepNum - 1] : '') ?? '',
                  ageMin: e.stepMins, title: e.title,
                  extra: { pr: e.prs?.[0] ? { number: e.prs[0].number, repo: e.prs[0].abbr } : null },
                  level: 'green', reason: null };
            exitSearchMode();
            enterDetailScreen({ type: tmpType, data: tmpData });
          } else {
            _renderSearchScreen();
          }
          return;
        }
        if (key === '\t') {
          _searchTabInProgOnly = !_searchTabInProgOnly;
          _searchCursor = -1;
          _renderSearchScreen(); return;
        }
        if (key === '\x7f' || key === '\b') {
          // Backspace: Unicode-aware last grapheme cluster 삭제
          const q = _searchQuery;
          if (q.length === 0) return;
          const segs = [...new Intl.Segmenter().segment(q)];
          _searchQuery  = segs.slice(0, -1).map(s => s.segment).join('');
          _searchCursor = -1;
        } else if (!/^[\x00-\x1f\x7f]/.test(key)) {
          // M2-1207-D: 제어문자가 아닌 입력은 길이 무관 모두 수락 (한글 IME 다글자 포함)
          // NFC 정규화: 한글 NFD(자모 분리) 입력 → NFC(완성형)으로 맞춤
          _searchQuery  += key.normalize('NFC');
          _searchCursor  = -1;
        } else { return; }
        _searchResults = searchIndex(_searchQuery.normalize('NFC'), _searchIndex);
        _renderSearchScreen();
        return;
      }
      // ── 4판 화면 (섹션 커서 · 상세 · 보관함 p/x) ─────────────────────────
      for (const k of splitKeys(key)) if (!handleV4Key(k)) break;
    });
  }

  (async () => {
    exitIfSelfChanged('boot');
    renderDiff(['tower 자료 읽는 중 … (보통 10초 안 · q 종료)']);
    await initFileCommitDate();
    await tick(fullMode).catch(() => {});
    startSpinnerTimer();
    scheduleNext();
  })();
}
