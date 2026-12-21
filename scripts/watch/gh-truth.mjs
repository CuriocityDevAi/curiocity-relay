// scripts/watch/gh-truth.mjs  M1-1211-I — tower 상태 판정을 GitHub 1차 출처로.
//
// 배경 (12-11 tower 감사 불일치): MBP 에서 tower 를 열면 MBP 에 남은 옛 파일
// (~/.hub-runner/status-wt/all.json · status/runners/all.json · 로컬 claims · 로컬 imac.json)
// 과 fetch 안 된 origin/runner-status 를 읽어 "러너 v8.11.5 · heartbeat 1076분 · 러너 응답 없음"
// "iMac storeport 러너 OFF" 같은 틀린 경보를 띄웠다. maybeGitFetch 가 `main` 만 fetch 해서
// origin/runner-status 가 갱신되지 않은 것이 뿌리.
//
// 규칙:
//   1. Air 러너 상태 = GitHub `runner-status` 브랜치 all.json (ci-watch-state 스냅샷 allJson 중 at 최신).
//      fetch 실패 시 "확인 불가(시각)" — "응답 없음" 으로 단정하지 않는다.
//   2. iMac CI 러너 = main `status/ci-box/imac.json` (iMac 이 `chore(ci-box): heartbeat` 로 올림).
//      MBP 로컬 launchctl/러너 폴더로 판정하지 않는다. MBP CI 러너 꺼짐 = 정상(12-11 20:46 Kyu 가 끔).
//   3. ■주의 에 blocked claim — 48h 넘은 옛 claim(stale-auto · orphan 장기) 은 숨김.
//   4. 머리 한 줄 "데이터 출처: GitHub · 기준 HH:MM WIB".
//   5. (M1-1211-J) 화면 새로고침은 로컬 사본만 · heartbeat 나이는 "사본을 받은 시각" 기준.
//   6. (M1-1212-D) fetch = tower 기동 직후 1회 + r 키(10초 중복 무시)뿐 · 자동 주기 기본 끔(TOWER_GH_FETCH_SEC 로 켬)
//      (M1-1212-I) 단, 마지막 fetch 가 실패했으면 60초 간격으로 성공할 때까지 재시도.
//      헤드리스 ci-watch-web 은 r 키가 없으므로 기본 60초 주기(applyServerFetchDefault).
//      Air(러너 호스트)에서는 Air 러너 상태 1차 출처 = 로컬 ~/.hub-runner/status-wt/all.json(실시간).
//
// 순수 함수(judge*/compute*/render*)는 단위 테스트 대상 · IO 는 refreshGhTruth 하나에 모음.

import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFileSync } from 'node:fs';
import { homedir, hostname as osHostname } from 'node:os';
import { join } from 'node:path';
import { classifyMachine, isAlwaysOn } from './ci-runners.mjs';

const execFileAsync = promisify(execFile);

export const STATUS_REFS = ['main', 'runner-status', 'ci-watch-state'];
// 두 임계의 나이 = 사본 받은 시각(fetch.okAt) − heartbeat 시각 → fetch 간격(5분)이 나이에 안 섞여 오판 없음 (감지만 최대 5분 늦음).
export const AIR_HB_STALE_MIN = 10;      // runner-status push 주기 2분 · 10분 = 5회 연속 누락
export const IMAC_HB_STALE_MIN = 12;     // ci-box heartbeat ~5분 × 2 + pull 여유 (tower 기존 HB_STALE_MIN 과 같음)
export const BLOCKED_CLAIM_MAX_H = 48;   // 러너 stale-auto(STALE_STARTED_MS) 와 같은 48h

const WIB_OFFSET_MS = 7 * 3600_000;

export function fmtWib(ms) {
  if (ms == null || !Number.isFinite(ms)) return '--:--';
  return new Date(ms + WIB_OFFSET_MS).toISOString().slice(11, 16);
}

function toMs(iso) {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  return Number.isFinite(t) ? t : null;
}

// ── 순수 판정 ────────────────────────────────────────────────────────────

/**
 * runner-status all.json 과 ci-watch-state 스냅샷 allJson 중 `at` 최신 선택.
 * @returns {object|null} allJson (+ _source: 'gh:runner-status' | 'gh:ci-watch-state')
 */
export function pickGhAllJson(runnerStatusJson, ciWatchStateJson) {
  const a = runnerStatusJson && typeof runnerStatusJson === 'object' ? runnerStatusJson : null;
  const b = ciWatchStateJson?.allJson && typeof ciWatchStateJson.allJson === 'object' ? ciWatchStateJson.allJson : null;
  if (!a && !b) return null;
  if (!b) return { ...a, _source: 'gh:runner-status' };
  if (!a) return { ...b, _source: 'gh:ci-watch-state' };
  return (toMs(b.at) ?? 0) > (toMs(a.at) ?? 0)
    ? { ...b, _source: 'gh:ci-watch-state' }
    : { ...a, _source: 'gh:runner-status' };
}

/**
 * Air 러너 상태 판정.
 * @param {object} p
 * @param {object|null} p.ghAllJson  pickGhAllJson 결과
 * @param {{ok:boolean|null, okAt:number|null, attemptAt:number|null}} p.fetch  마지막 GitHub fetch 결과
 * @param {number} p.nowMs
 * @returns {{ state:'ok'|'stale'|'unknown', version:string|null, hbAgeMin:number|null, atMs:number|null, label:string }}
 *   - unknown: fetch 한 번도 성공 못 함 · 또는 마지막 fetch 실패 · 또는 GitHub 에 all.json 없음 → "확인 불가(시각)"
 *   - stale:   fetch 성공(최신) 인데 all.json at 이 10분+ → 진짜 응답 없음
 */
export function judgeAirRunner({ ghAllJson, fetch, nowMs }) {
  const version = ghAllJson?.runner || null;
  const atMs = toMs(ghAllJson?.at);
  const fetchOk = fetch?.ok === true;
  const refMs = fetchOk && fetch.okAt ? fetch.okAt : nowMs;
  const hbAgeMin = atMs != null ? Math.max(0, Math.round((refMs - atMs) / 60_000)) : null;
  if (!fetchOk || atMs == null) {
    const lastOk = fetch?.okAt ? fmtWib(fetch.okAt) : null;
    const when = lastOk ? `마지막 성공 ${lastOk}` : (fetch?.attemptAt ? `시도 ${fmtWib(fetch.attemptAt)}` : '미조회');
    return { state: 'unknown', version, hbAgeMin, atMs, label: `러너 확인 불가(${when})` };
  }
  if (hbAgeMin >= AIR_HB_STALE_MIN) {
    return { state: 'stale', version, hbAgeMin, atMs, label: `runner ${version || '?'}  heartbeat ${hbAgeMin}분전` };
  }
  return { state: 'ok', version, hbAgeMin, atMs, label: `runner ${version || '?'}  heartbeat ${hbAgeMin}분전` };
}

/**
 * iMac CI 러너 상태 판정 — main status/ci-box/imac.json (iMac heartbeat) 만 근거.
 * @returns {{ state:'online'|'stale'|'unknown', hbAgeMin:number|null, listeners:number|null, tsMs:number|null }}
 */
export function judgeImacCi({ imacJson, fetch, nowMs, thresholdMin = IMAC_HB_STALE_MIN }) {
  const tsMs = toMs(imacJson?.ts);
  const listeners = typeof imacJson?.runners?.listener_count === 'number' ? imacJson.runners.listener_count : null;
  if (tsMs == null || fetch?.ok !== true) {
    return { state: 'unknown', hbAgeMin: tsMs != null ? Math.round((nowMs - tsMs) / 60_000) : null, listeners, tsMs };
  }
  const hbAgeMin = Math.max(0, Math.round(((fetch.okAt || nowMs) - tsMs) / 60_000));
  if (hbAgeMin >= thresholdMin) return { state: 'stale', hbAgeMin, listeners, tsMs };
  if (listeners === 0) return { state: 'stale', hbAgeMin, listeners, tsMs };
  return { state: 'online', hbAgeMin, listeners, tsMs };
}

/**
 * ci_runners 상태를 1차 출처로 덮어쓴다.
 *   - iMac 러너: imac.json 판정이 online → 'online' · stale → 'offline' · unknown → 원래 값 유지
 *   - MBP 러너: online 아니면 상시 러너(runner-config always_on_runners)는 'offline' · 나머지는 'off_expected'(정상)
 * @returns {Array} 새 배열 (입력 불변)
 */
export const IMAC_RUNNER_NAMES = [
  'ci-box-storeport-heavy-imac', 'ci-box-storeport-light-imac',
  'ci-box-fork-heavy-imac', 'ci-box-fork-light-imac',
];

export function applyMachineTruth(ciRunners, imacJudge, alwaysOn = null) {
  if (!Array.isArray(ciRunners)) return ciRunners;
  // 12-11 실측: Air 러너 all.json ci_runners 가 가끔 라벨 이름(mac-heavy ×3 · mac-light)만 담아
  // iMac 항목이 빠진다 → tower 가 iMac 칸을 OFF 로 오표시. iMac heartbeat 가 리스너 4개 이상
  // 살아 있다고 하면 빠진 iMac 풀 항목을 online 으로 채운다 (iMac 1차 출처 우선).
  const extra = [];
  if (imacJudge?.state === 'online' && (imacJudge.listeners ?? 0) >= IMAC_RUNNER_NAMES.length) {
    const have = new Set(ciRunners.map(r => r?.name));
    for (const n of IMAC_RUNNER_NAMES) if (!have.has(n)) extra.push({ name: n, status: 'online', busy: false, _from: 'imac-heartbeat' });
  }
  return [...ciRunners, ...extra].map(r => {
    const kind = classifyMachine(r?.name);
    if (kind === 'imac') {
      if (imacJudge?.state === 'online') return { ...r, status: 'online' };
      if (imacJudge?.state === 'stale') return { ...r, status: 'offline', busy: false };
      return r;
    }
    if (kind === 'mbp' && r?.status !== 'online') {
      const role = /light/i.test(r.name) ? 'light' : 'heavy';
      const must = isAlwaysOn(alwaysOn, kind, /fork/i.test(r.name) ? 'fork' : 'storeport', role);
      return { ...r, status: must ? 'offline' : 'off_expected', busy: false };
    }
    return r;
  });
}

/**
 * claim 이 "처음 시작된" 추정 시각(ms). 48h 판정에 쓴다.
 *   - stale-auto note 의 "원 at=..." (러너가 48h+ started 를 blocked 로 닫을 때 남김)
 *   - note 의 elapsed=Nm (orphan-recover 등) → at - N분
 *   - 프롬프트 ID 의 MMDD 날짜 끝 (M2-1130-S → 11-30 23:59 WIB)
 *   - 후보 중 가장 이른 값
 */
export function idDateEndMs(id, nowMs) {
  // 프롬프트 ID 의 MMDD → 그날 23:59:59 WIB (ms). 미래 날짜면 작년.
  const m = String(id || '').match(/^[A-Z]\d-(\d{2})(\d{2})-/);
  if (!m) return null;
  const mm = Number(m[1]); const dd = Number(m[2]);
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
  const nowWib = new Date(nowMs + WIB_OFFSET_MS);
  let y = nowWib.getUTCFullYear();
  const endOf = (yy) => Date.UTC(yy, mm - 1, dd, 23, 59, 59) - WIB_OFFSET_MS;
  if (endOf(y) - nowMs > 24 * 3600_000) y -= 1;
  return endOf(y);
}

export function claimOriginMs(claim, nowMs = Date.now()) {
  const atMs = toMs(claim?.at);
  const note = String(claim?.note || '');
  const cands = [];
  if (atMs != null) cands.push(atMs);
  // 프롬프트 ID 날짜 (예: M2-1130-S → 11-30 끝) — 오늘 수동 종결된 옛 claim 도 옛것으로.
  const idEnd = idDateEndMs(claim?.id, nowMs);
  if (idEnd != null) cands.push(idEnd);
  const orig = note.match(/원 at=(\d{4}-\d{2}-\d{2}T[0-9:.]+Z)/);
  if (orig) { const t = toMs(orig[1]); if (t != null) cands.push(t); }
  const el = note.match(/elapsed=(\d+)m/);
  if (el && atMs != null) cands.push(atMs - Number(el[1]) * 60_000);
  return cands.length ? Math.min(...cands) : null;
}

/**
 * blocked claim → ■주의 경보. 48h 넘은 옛 claim 은 숨김(stale-auto 와 일치).
 * @returns {Array<{type:'claim_blocked', id:string, msg:string, atMs:number}>}  at 최신 순
 */
export function computeBlockedClaimAlerts(claims, nowMs, { maxAgeH = BLOCKED_CLAIM_MAX_H } = {}) {
  const out = [];
  for (const c of claims || []) {
    if (!c || c.state !== 'blocked' || !c.id) continue;
    const note = String(c.note || '');
    if (note.startsWith('stale-auto')) continue;
    const originMs = claimOriginMs(c, nowMs);
    if (originMs == null) continue;
    if (nowMs - originMs > maxAgeH * 3600_000) continue;
    const atMs = toMs(c.at) ?? originMs;
    // 러너 버전 조각은 이유가 아니고, 괄호 안 ' · ' 에서는 자르지 않는다("pane busy (2nd · 재시도 소진)").
    const parts = note.replace(/\s+/g, ' ').split(/ · (?![^(]*\))/);
    const why = (parts.find((p) => !/^runner-v[\d.]+/.test(p)) || parts[0]).slice(0, 60);
    out.push({ type: 'claim_blocked', id: c.id, atMs, hub: c.hub || null, who: c.blocked_by || null, why, msg: `${c.id} blocked · ${fmtWib(atMs)} WIB · ${why}` });
  }
  return out.sort((a, b) => b.atMs - a.atMs);
}

/**
 * 머리 한 줄 — `데이터: GitHub 12초 전 (r=새로) · Air 러너 로컬 실시간`.
 *   - 나이는 매 화면 tick 마다 현재 시각으로 다시 계산 (사본을 받은 시각 기준)
 *   - fetch 실패: `데이터: GitHub 확인 불가(마지막 성공 HH:MM) (r=새로)`
 *   - Air 에서 실행 중(localAir) → `Air 러너 로컬 실시간` · 아니면 GitHub 사본의 `Air 러너 갱신 HH:MM WIB`
 * 60초 넘으면 렌더러가 노랑으로 칠함 (sourceLineIsWarn).
 */
export function fmtAge(sec) {
  const s = Math.max(0, Math.round(sec));
  return s < 120 ? `${s}초 전` : `${Math.round(s / 60)}분 전`;
}

export function renderSourceLine({ fetch, airJudge, nowMs, localAir = false }) {
  const ok = fetch?.ok === true;
  const parts = [];
  if (ok && fetch.okAt) {
    parts.push(`데이터: GitHub ${fmtAge((nowMs - fetch.okAt) / 1000)} (r=새로)`);
  } else {
    const last = fetch?.okAt ? `마지막 성공 ${fmtWib(fetch.okAt)}` : '성공 기록 없음';
    parts.push(`데이터: GitHub 확인 불가(${last}) (r=새로)`);
  }
  if (localAir) parts.push('Air 러너 로컬 실시간');
  else if (airJudge?.atMs) parts.push(`Air 러너 갱신 ${fmtWib(airJudge.atMs)} WIB`);
  return parts.join(' · ');
}

/** 머리 줄을 노랑으로 칠할지 — 확인 불가 · 60초 넘은 사본. */
export function sourceLineIsWarn({ fetch, nowMs }) {
  if (fetch?.ok !== true || !fetch.okAt) return true;
  return (nowMs - fetch.okAt) > STALE_WARN_SEC * 1000;
}
export const STALE_WARN_SEC = 60;

// ── Air(러너 호스트) 판별 · 로컬 실시간 출처 ─────────────────────────────

export const LOCAL_ALL_JSON = join(homedir(), '.hub-runner', 'status-wt', 'all.json');

function defaultPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; } catch (e) { return e?.code === 'EPERM'; }
}

/**
 * 이 기기가 Air(러너 호스트)인지 판별하고, 맞으면 로컬 all.json 을 돌려준다.
 * 판정: 호스트명이 AIR 로 시작  또는  로컬 all.json 의 러너 pid 가 살아 있고 `at` 이 10분 안.
 * @returns {{isAir:true, allJson:object, by:'hostname'|'pid'} | {isAir:false}}
 */
export function readLocalAir({
  nowMs = Date.now(), hostname = osHostname(), path = LOCAL_ALL_JSON,
  readText = (p) => readFileSync(p, 'utf8'), pidAlive = defaultPidAlive,
} = {}) {
  let allJson = null;
  try { allJson = JSON.parse(readText(path)); } catch { allJson = null; }
  if (!allJson || typeof allJson !== 'object') return { isAir: false };
  const byHost = /^air/i.test(String(hostname || ''));
  const atMs = toMs(allJson.at);
  const fresh = atMs != null && nowMs - atMs < AIR_HB_STALE_MIN * 60_000;
  const byPid = fresh && pidAlive(allJson.pid);
  if (!byHost && !byPid) return { isAir: false };
  return { isAir: true, allJson: { ...allJson, _source: 'local:status-wt' }, by: byHost ? 'hostname' : 'pid' };
}

// ── IO: GitHub ref fetch + 읽기 (기본 5분 간격) ───────────────────────────

const _st = {
  fetch: { ok: null, okAt: null, attemptAt: null },
  runnerStatus: null,
  ciWatchState: null,
  imacJson: null,
  claims: [],
  inflight: null,
  retrying: false,
};

export const DEFAULT_FETCH_SEC = 0;     // 자동 주기 fetch 기본 끔 — 기동 1회 + r 키만
export const MIN_FETCH_SEC = 60;       // 환경변수로 켜도 이보다 자주 받지 않는다.
export const MANUAL_DEDUPE_MS = 10_000; // r 키: 마지막 fetch 10초 안이면 무시.
export const BOOT_WAIT_MS = 5_000;      // 기동 fetch 최대 대기 — 넘으면 "확인 불가" 로 그림.
export const SERVER_FETCH_SEC = 60;     // ci-watch-web(헤드리스) 기본 자동 주기.
// 60초 타이머로 부르는 서버는 호출 간격이 몇 초씩 흔들린다 — 59.9초에 온 호출을 건너뛰면 실제 주기가 120초가 된다.
export const TICK_SLACK_MS = 5_000;

/** 서버 전용: TOWER_GH_FETCH_SEC 가 비어 있을 때만 60 으로 채운다 ('0' = 명시적 끔은 존중). */
export function applyServerFetchDefault(env = process.env) {
  if (!String(env.TOWER_GH_FETCH_SEC ?? '').trim()) env.TOWER_GH_FETCH_SEC = String(SERVER_FETCH_SEC);
  return env.TOWER_GH_FETCH_SEC;
}

/** 다음 자동 fetch 까지의 간격(ms) · 0 = 자동 없음. 마지막 fetch 가 실패면 주기 설정과 무관하게 60초. */
export function nextAutoFetchMs(lastOk, env = process.env) {
  return lastOk === false ? MIN_FETCH_SEC * 1000 : fetchIntervalMs(env);
}

/** 진행 중 fetch 를 최대 ms 만 기다린다 — 넘으면 지금 사본을 돌려주고 fetch 는 뒤에서 계속. */
function waitAtMost(promise, ms) {
  let timer;
  const cap = new Promise((res) => { timer = setTimeout(() => res(getGhTruth()), ms); });
  return Promise.race([promise, cap]).finally(() => clearTimeout(timer));
}

/** TOWER_GH_FETCH_SEC → 자동 fetch 간격(ms). 없거나 숫자가 아니거나 0 이하면 0(끔) · 켜면 하한 60초. */
export function fetchIntervalMs(env = process.env) {
  const sec = Number(env.TOWER_GH_FETCH_SEC);
  if (!Number.isFinite(sec) || sec <= 0) return DEFAULT_FETCH_SEC * 1000;
  return Math.max(MIN_FETCH_SEC, sec) * 1000;
}

async function gitFetchRefs(repoRoot, { timeoutMs = 20_000 } = {}) {
  const refspecs = STATUS_REFS.map(b => `+refs/heads/${b}:refs/remotes/origin/${b}`);
  refspecs.push('+refs/heads/runner-status-*:refs/remotes/origin/runner-status-*'); // M2-1212-I: 다른 기기 러너 (없어도 오류 아님)
  await execFileAsync('git', ['-C', repoRoot, 'fetch', '--quiet', 'origin', ...refspecs], { timeout: timeoutMs });
}

async function gitShowJsonAsync(repoRoot, ref, path) {
  try {
    const { stdout } = await execFileAsync('git', ['-C', repoRoot, 'show', `${ref}:${path}`], {
      timeout: 10_000, maxBuffer: 16 * 1024 * 1024,
    });
    return JSON.parse(stdout);
  } catch { return null; }
}

// ── M2-1212-I: Air 말고 다른 기기에서 도는 러너 (runner-status-<기기> 브랜치) ──
async function readDeviceStatusesAsync(repoRoot) {
  try {
    const { stdout } = await execFileAsync('git', ['-C', repoRoot, 'for-each-ref', '--format=%(refname:short)', 'refs/remotes/origin/runner-status-*'], { timeout: 10_000 });
    const all = await Promise.all(stdout.split('\n').filter(Boolean).map((ref) => gitShowJsonAsync(repoRoot, ref, 'all.json')));
    return all.filter((j) => j?.device && j.hubs);
  } catch { return []; }
}

const DEVICE_LABEL = { imac: 'iMac', mbp: 'MBP', air: 'Air' };

/**
 * 다른 기기가 맡은 허브를 Air all.json 에 얹고, 머리줄용 표시를 만든다.
 * - 응답이 살아 있으면(10분 안) 그 기기가 도는 허브, 또는 Air 가 안 맡는 허브를 그 기기 값으로 바꾼다.
 * - 응답이 끊겼으면: Air 가 그 허브를 다시 맡았을 때는 감추고(되돌리기 뒤 남은 옛 보고), 아무도 안 맡으면 빨강.
 * @returns {{allJson:object|null, lines:{text:string, stale:boolean}[]}}
 */
export function mergeDeviceHubs(allJson, devices, nowMs) {
  const hubs = { ...(allJson?.hubs || {}) };
  const airHubs = new Set(Object.keys(hubs));
  const lines = [];
  for (const d of devices || []) {
    const label = DEVICE_LABEL[d.device] || d.device;
    const atMs = toMs(d.at);
    const ageMin = atMs == null ? null : Math.max(0, Math.floor((nowMs - atMs) / 60_000));
    const stale = ageMin == null || ageMin >= AIR_HB_STALE_MIN;
    const names = Object.keys(d.hubs).filter((h) => !stale || !airHubs.has(h));
    if (!names.length) continue;
    const who = `${names.map((h) => h.toUpperCase()).join('·')} = ${label}`;
    if (stale) { lines.push({ text: `${who} 응답 없음 ${ageMin ?? '?'}분`, stale }); continue; }
    for (const h of names) {
      if (!airHubs.has(h) || (d.hubs[h]?.current && !hubs[h]?.current)) hubs[h] = { ...d.hubs[h], device: d.device };
    }
    const m = d.mem;
    const mem = Number.isFinite(m?.used_gb) && m.total_gb ? ` · 메모리 ${m.used_gb.toFixed(1)}/${Math.round(m.total_gb)}GB` : '';
    lines.push({ text: `${who} ${ageMin}분 전${mem}`, stale });
  }
  return { allJson: lines.length && allJson ? { ...allJson, hubs } : allJson, lines };
}

export async function readClaimsAsync(repoRoot) {
  try {
    const { stdout } = await execFileAsync('git', ['-C', repoRoot, 'ls-tree', '--name-only', 'origin/main', 'status/claims/'], {
      timeout: 10_000, maxBuffer: 8 * 1024 * 1024,
    });
    const paths = stdout.split('\n').filter(p => p.endsWith('.json'));
    if (!paths.length) return [];
    const { stdout: raw } = await new Promise((resolve, reject) => {
      const child = execFile('git', ['-C', repoRoot, 'cat-file', '--batch'], {
        timeout: 15_000, maxBuffer: 64 * 1024 * 1024, encoding: 'buffer',
      }, (err, so) => (err ? reject(err) : resolve({ stdout: so })));
      child.stdin.end(paths.map(p => `origin/main:${p}`).join('\n') + '\n');
    });
    const out = [];
    let off = 0;
    while (off < raw.length) {
      const nl = raw.indexOf(0x0a, off);
      if (nl < 0) break;
      const header = raw.slice(off, nl).toString('utf8');
      off = nl + 1;
      const m = header.match(/^\S+ blob (\d+)$/);
      if (!m) continue;
      const size = Number(m[1]);
      try { out.push(JSON.parse(raw.slice(off, off + size).toString('utf8'))); } catch { /* skip */ }
      off += size + 1;
    }
    return out;
  } catch { return []; }
}

/**
 * GitHub 에서 main · runner-status · ci-watch-state 를 한 번의 fetch 로 받고 1차 출처를 다시 읽는다.
 * tower 의 유일한 git fetch 지점. 타이머 없음 — tower tick 이 부를 때만(= 실행 중일 때만).
 * 첫 호출(기동) = 무조건 1회 · 최대 5초 기다림(넘기면 ok=false → "확인 불가"로 첫 화면).
 * 그 뒤에는 자동 fetch 없음(TOWER_GH_FETCH_SEC 로 켠 경우만 그 간격) — 메모리 사본만 돌려준다.
 * 예외(M1-1212-I): 마지막 fetch 가 실패면 60초마다 재시도. 화면이 멈추지 않게 5초만 기다리고 나머지는 뒤에서.
 * manual(r 키)=true 면 마지막 시도로부터 10초만 지나면 즉시 1회.
 * 실패해도 throw 하지 않음 (fetch.ok=false 로 기록 → 화면 "확인 불가").
 */
export async function refreshGhTruth(repoRoot, { nowMs = Date.now(), manual = false, fetchRefs = gitFetchRefs } = {}) {
  if (_st.inflight) return _st.retrying && !manual ? waitAtMost(_st.inflight, BOOT_WAIT_MS) : _st.inflight;
  const boot = !_st.fetch.attemptAt;
  if (!boot) {
    const autoMs = nextAutoFetchMs(_st.fetch.ok);
    const gap = nowMs - _st.fetch.attemptAt;
    if (manual ? gap < MANUAL_DEDUPE_MS : (autoMs <= 0 || gap < autoMs - TICK_SLACK_MS)) return getGhTruth();
  }
  _st.retrying = !boot && !manual && _st.fetch.ok === false;
  _st.fetch.attemptAt = nowMs;
  _st.inflight = (async () => {
    let ok = false;
    try {
      if (boot) {
        let timer;
        const timeout = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('boot-timeout')), BOOT_WAIT_MS); });
        try { await Promise.race([fetchRefs(repoRoot, { timeoutMs: BOOT_WAIT_MS }), timeout]); } finally { clearTimeout(timer); }
      } else {
        await fetchRefs(repoRoot);
      }
      ok = true;
    } catch { ok = false; }
    _st.fetch.ok = ok;
    if (ok) _st.fetch.okAt = nowMs;
    const [rs, cws, imac, claims, drift, devices] = await Promise.all([
      gitShowJsonAsync(repoRoot, 'origin/runner-status', 'all.json'),
      gitShowJsonAsync(repoRoot, 'origin/ci-watch-state', 'state.json'),
      gitShowJsonAsync(repoRoot, 'origin/main', 'status/ci-box/imac.json'),
      readClaimsAsync(repoRoot),
      gitShowJsonAsync(repoRoot, 'origin/runner-status', 'plan-drift.json'), // M1-1212-H: 같은 fetch 에서 읽기만
      readDeviceStatusesAsync(repoRoot),
    ]);
    _st.planDrift = drift;
    _st.devices = devices;
    _st.runnerStatus = rs;
    _st.ciWatchState = cws;
    _st.imacJson = imac;
    _st.claims = claims;
    return getGhTruth();
  })().finally(() => { _st.inflight = null; });
  return _st.retrying ? waitAtMost(_st.inflight, BOOT_WAIT_MS) : _st.inflight;
}

/** 마지막 refresh 결과 (동기 · IO 없음). */
export function getGhTruth() {
  return {
    fetch: { ..._st.fetch },
    allJson: pickGhAllJson(_st.runnerStatus, _st.ciWatchState),
    imacJson: _st.imacJson,
    claims: _st.claims,
    planDrift: _st.planDrift ?? null,
    devices: _st.devices || [],
  };
}

/** 테스트용 상태 주입/초기화. */
export function _setGhTruthForTest(partial) {
  Object.assign(_st, { fetch: { ok: null, okAt: null, attemptAt: null }, runnerStatus: null, ciWatchState: null, imacJson: null, claims: [], planDrift: null, devices: [] }, partial || {});
}
