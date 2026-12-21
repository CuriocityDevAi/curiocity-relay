// scripts/watch/ci-runners.mjs · R0-1219-BY · GitHub 가 알려 주는 CI 러너 목록 → 화면용 판정 (순수 함수)
//
// 12-21 Kyu: 맥북이 검사를 도는데 tower 에는 "꺼짐". 허브 러너가 all.json 에 이름을 버리고
// `mac-heavy` 같은 종류 이름만 올려서(hub-runner collectCiRunnersSync) 어느 기계인지 알 수 없었다.
// 그래서 러너 이름 · 켜짐 · 라벨은 tower 가 자기 주기에 GitHub 목록에서 직접 받는다.

import { displayWidth } from './text-width.mjs';

const JOB_TRUST_MS = 10 * 60_000; // 잡 기록이 러너 목록보다 이만큼 넘게 낡으면 그 잡이라고 하지 않는다

/** 러너 이름 → 'mbp' | 'imac' | 'cloud' | 'unknown'. 이름 없음(미배정)은 cloud 가 아니다. */
export function classifyMachine(name) {
  if (!name) return 'unknown';
  const n = String(name);
  if (/^ci-box-.*-imac$/i.test(n)) return 'imac';
  if (/^curiocity-mac-|macbook/i.test(n)) return 'mbp';
  if (/^(GitHub Actions|ubuntu-|windows-|macos-)/i.test(n)) return 'cloud';
  return 'unknown';
}

/** all.json 이 이름 대신 올리는 종류 이름 — 어느 기계인지 알 수 없다. */
export const isKindOnlyName = (name) => /^mac-(heavy|light)$/.test(String(name || ''));

// 우리가 지은 이름(ci-box-…-imac · curiocity-mac-…)에는 사람 이름이 없고, 떼면 어느 기계인지 잃는다.
const OUR_NAME = /^(ci-box|curiocity)-/i;

/** macOS 기본 이름("아무개s-MacBook-Pro")에서 사람 이름을 뗀다. 두 번 떼도 같다. */
export const shortRunnerName = (name) => (OUR_NAME.test(name || '') ? String(name)
  : String(name || '?').replace(/^.*?(?=(MacBook|iMac|Mac-?mini|Mac-?Studio|Mac-?Pro))/i, ''));

const RUNNER_KEYS = new Set(['runner', 'runner_name', 'runnerName']);

/**
 * 밖에서 받은 러너 자료(all.json 등)에서 사람 이름을 뗀다 — 받은 자리에서 한 번. 이 뒤의 자료는 공개 브랜치에 올라간다.
 * 러너 이름 칸은 통째로, 그 밖의 글(오류 꼬리 등)은 "…-MacBook" 앞 낱말만.
 */
export function stripOwnerNames(v, key = '') {
  if (typeof v === 'string') return RUNNER_KEYS.has(key) && v ? shortRunnerName(v) : v.replace(/[^\s"'`/.:,()]+-(?=MacBook)/g, '');
  if (Array.isArray(v)) return v.map((x) => (key === 'ci_runners' && x?.name ? { ...stripOwnerNames(x), name: shortRunnerName(x.name) } : stripOwnerNames(x, key)));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, stripOwnerNames(x, k)]));
  return v;
}

const MACHINE_LABEL = { imac: 'iMac', mbp: '맥북' };
export const machineLabel = (name) => MACHINE_LABEL[classifyMachine(name)] || shortRunnerName(name);

// GitHub 이 모든 러너에 붙이는 라벨. 이것만 남았으면 우리 검사가 그 러너를 고를 수 없다.
const DEFAULT_LABELS = new Set(['self-hosted', 'macos', 'linux', 'windows', 'x64', 'arm64', 'arm']);

const repoName = (repo) => {
  const last = String(repo || '').split('/').pop();
  return last.endsWith('-fork') ? 'fork' : last.replace(/^curiocity-/, '');
};

// 설정이 없을 때의 값 = 설정이 생기기 전과 같음 (iMac 만 상시)
const DEFAULT_ALWAYS_ON = { imac: ['storeport-heavy', 'storeport-light', 'fork-heavy', 'fork-light'] };

/**
 * 이 기계의 이 풀이 늘 켜져 있어야 하는가 — 꺼지면 빨강 + 경보. 아니면 꺼져도 정상(회색).
 * 정하는 곳은 status/runner-config.json `ci_watch.always_on_runners` 하나: { 기계: ['<리포>-<역할>', …] }
 */
export const isAlwaysOn = (cfg, machine, repo, role) => {
  const pools = (cfg || DEFAULT_ALWAYS_ON)[machine];
  return Array.isArray(pools) && pools.includes(`${repo}-${role}`);
};

/** GitHub `actions/runners` 응답 → 러너 배열. 응답이 이상하면 null(모름) — 빈 목록 [] 과 다르다. */
export function parseGhRunners(repo, data, atMs, alwaysOn = null) {
  if (!Array.isArray(data?.runners)) return null;
  return data.runners.filter((r) => r?.name).map((r) => {
    const labels = (r.labels || []).map((l) => String(l?.name ?? l).toLowerCase());
    const own = labels.filter((l) => !DEFAULT_LABELS.has(l));
    const light = own.length ? own.some((l) => l.includes('light')) : /light/i.test(r.name);
    const online = r.status === 'online';
    const pool = { repo: repoName(repo), role: light ? 'light' : 'heavy' };
    return {
      name: shortRunnerName(r.name), ...pool, busy: online && !!r.busy, takesWork: own.length > 0, atMs,
      status: online ? 'online' : isAlwaysOn(alwaysOn, classifyMachine(r.name), pool.repo, pool.role) ? 'offline' : 'off_expected',
    };
  });
}

/**
 * GitHub 목록을 받은 리포는 그것으로, 못 받은 리포는 전부터 쓰던 ci_runners 로.
 * 종류 이름만 있는 항목은 목록을 하나라도 받았으면 버린다(어느 리포 것인지 모름).
 * @param {{byRepo: Object<string, Array|null>}|null} gh  null = 아직 조회 안 함
 */
export function mergeRunners(oldRunners, gh) {
  const got = Object.entries(gh?.byRepo || {}).filter(([, list]) => list);
  if (!got.length) return oldRunners;
  const covered = new Set(got.map(([repo]) => repoName(repo)));
  const rest = (oldRunners || []).filter((r) => !isKindOnlyName(r?.name) && !covered.has(/fork/i.test(r?.name) ? 'fork' : 'storeport'));
  return [...got.flatMap(([, list]) => list), ...rest];
}

/** 이 러너가 도는 잡. GitHub 목록이 더 새것인데 안 바쁘다고 하면 낡은 잡 기록을 버린다. */
export function trustedJob(r, job, jobsAtMs) {
  if (!job || r.atMs == null || !Number.isFinite(jobsAtMs) || jobsAtMs >= r.atMs) return job || null;
  return r.busy && r.atMs - jobsAtMs < JOB_TRUST_MS ? job : null;
}

/** 상시 러너를 GitHub 이 꺼졌다고 할 때의 경보 — 기계마다 하나. 꺼도 되는 러너(off_expected)는 경보 없음. */
export function runnerOfflineAlerts(gh) {
  const off = Object.values(gh?.byRepo || {}).flatMap((l) => l || []).filter((r) => r.status === 'offline');
  return [...new Set(off.map((r) => classifyMachine(r.name)))].map((machine) => {
    const list = off.filter((r) => classifyMachine(r.name) === machine);
    return { type: `${machine}_runner_offline`, msg: `${machineLabel(list[0].name)} CI 러너 ${list.length}개 꺼짐 (GitHub 기준) · ${list.map((r) => `${r.repo}-${r.role}`).join(' · ')}` };
  });
}

function stateText(r, job) {
  if (r.status === 'offline') return ['꺼짐', 'red'];
  if (r.status === 'off_expected') return ['꺼짐', 'dim'];
  if (job || r.busy) {
    const what = job ? [job.pr && job.pr !== '-' ? job.pr : job.head_branch, job.job || job.check].filter(Boolean).join(' ') : '';
    return [`도는 중 ${what || '(무엇인지 아직 모름)'}`, 'yellow'];
  }
  return r.takesWork ? ['쉬는 중', 'green'] : ['일 안 받음', 'dim'];
}

/**
 * 러너 줄 — 기계마다 한 줄(넘치면 이어서). 상태 조각은 자르지 않고 다음 줄로 넘긴다.
 * @param {(text:string,color:string)=>string} paint
 * @param {(r:object)=>object|null} jobOf
 */
export function renderRunnerLines(gh, { W = 120, jobOf = () => null, paint = (t) => t } = {}) {
  if (!gh) return [];
  const repos = Object.entries(gh.byRepo);
  const missed = repos.filter(([, l]) => !l).map(([r]) => repoName(r));
  const groups = new Map();
  for (const r of repos.flatMap(([, l]) => l || [])) {
    const k = machineLabel(r.name);
    groups.set(k, [...(groups.get(k) || []), r]);
  }
  const lines = [];
  const add = (head, parts) => {
    let cur = `  ${head} `;
    parts.forEach(([plain, shown], i) => {
      const sep = i ? ' · ' : ' ';
      if (i && displayWidth(cur.replace(/\x1b\[[0-9;]*m/g, '')) + displayWidth(sep + plain) >= W - 1) { lines.push(cur); cur = `      ${shown}`; }
      else cur += sep + shown;
    });
    lines.push(cur);
  };
  for (const [label, list] of groups) {
    add(`러너 ${label}`, list.map((r) => {
      const [text, color] = stateText(r, jobOf(r));
      const pool = `${r.repo}-${r.role}`;
      return [`${pool} ${text}`, `${pool} ${paint(text, color)}`];
    }));
  }
  if (missed.length) lines.push(paint(`  러너 목록 모름 (GitHub 조회 실패: ${missed.join(' · ')})`, 'yellow'));
  else if (!groups.size) lines.push(paint('  GitHub 에 등록된 러너 없음', 'yellow'));
  return lines;
}
