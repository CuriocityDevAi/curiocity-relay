// scripts/watch/mem-watch.mjs  M1-1212-H · M0-1212-H — 기기 메모리: tower 한 줄 + 텔레그램 경보 판정 (순수 함수 · 네트워크 없음)
//
// 입력 mem = all.json `mem` ({ total_gb, used_gb, swap_used_gb, pressure: normal|warn|critical|null }) — 러너가 2분마다 갱신.
// 한 줄(tower) 과 경보(peer-watch) 가 같은 등급 함수 memLevel() 을 쓴다 → 화면 색과 폰 알림이 어긋나지 않는다.
//   warn     = 커널 압박 warn 또는 스왑 0.5GB+   (노랑)
//   critical = 커널 압박 critical                (빨강)
// 🔴 사용량(used_gb)은 판정에 쓰지 않는다: macOS 는 남는 메모리를 파일 캐시로 채워 사용량이 늘 높다
//   (2026-12-12 Air: 하루의 75% 가 14.4GB+ 인데 압박 normal · 스왑 0 → 옛 "90%+" 기준이 종일 문자를 보냄).
// 압축 메모리 급증도 쓰지 않는다: 같은 날 35초 만에 +1.5GB 가 있었지만 압박·스왑은 그대로 정상이었다.
// 어느 기기의 값인지는 호출부가 device 로 넘긴다(판정은 기기와 무관).

import { execFileSync } from 'node:child_process';

// mem-log 실측(2026-11-27~12-12 · 325줄): 지나간 일의 잔여 스왑은 0.48GB 이하, 실제로 밀려난 때는 1.63GB 이상 · 그 사이 값 없음.
export const SWAP_WARN_GB = 0.5;
export const SUSTAIN_MS = 10 * 60_000;      // warn 은 이 시간 넘게 이어져야 알린다 (critical 은 바로)
export const RECOVER_QUIET_MS = 10 * 60_000; // 정상이 이만큼 이어져야 풀림 알림(깜빡임 내성)
export const SAMPLE_STALE_MS = 10 * 60_000; // 샘플이 all.json 보다 이만큼 낡았으면 러너가 메모리를 못 읽는 중
const STATE_RULE = 2;                       // 판정 기준 버전 — 옛 기준으로 쌓인 상태는 버린다(옛 경보의 "풀림" 문자 방지)

/** 'normal' | 'warn' | 'critical' — 위험 신호를 못 읽었으면 null(모름). 하나만 읽혀도 그것이 위험이면 그 등급. */
export function memLevel(mem) {
  if (!mem) return null;
  if (mem.pressure === 'critical') return 'critical';
  if (mem.pressure === 'warn' || mem.swap_used_gb >= SWAP_WARN_GB) return 'warn';
  return mem.pressure === 'normal' && Number.isFinite(mem.swap_used_gb) ? 'normal' : null;
}

const g1 = (n) => (Number.isFinite(n) ? (Math.round(n * 10) / 10).toString() : '?');
const PRESSURE_KO = { normal: '정상', warn: '주의', critical: '위험' };

/**
 * tower 머리 아래 한 줄. parts = [{ name, mb }] (설계심·허브별 RSS · 없으면 생략) · refMs = all.json 기록 시각(샘플 낡음 판단)
 * 못 읽었으면 줄을 숨기지 않고 "메모리 읽기 실패"(노랑).
 * @returns {{ text: string, level: 'normal'|'warn'|'critical' }}
 */
export function memLine(mem, { device = 'Air', peak = null, parts = [], refMs = null } = {}) {
  const level = memLevel(mem);
  const stale = !!mem && refMs != null && refMs - Date.parse(mem.at) > SAMPLE_STALE_MS;
  if (!level || stale) {
    const why = !mem ? '값 없음'
      : stale ? `마지막 값 ${Math.round((refMs - Date.parse(mem.at)) / 60_000)}분 전`
        : [!PRESSURE_KO[mem.pressure] && '압박', !Number.isFinite(mem.swap_used_gb) && '스왑'].filter(Boolean).join('·') + ' 값 없음';
    return { text: `${device} 메모리 읽기 실패 — ${why}`, level: 'warn' };
  }
  const bits = [
    `${device} 메모리 ${g1(mem.used_gb)}/${g1(mem.total_gb)}GB`,
    `압박 ${mem.pressure || '?'}`,
    `스왑 ${g1(mem.swap_used_gb)}GB`,
  ];
  if (Number.isFinite(peak?.used_gb)) bits.push(`오늘 최고 ${g1(peak.used_gb)}GB`);
  const top = parts.filter((p) => p.mb > 0).slice(0, 4).map((p) => `${p.name} ${g1(p.mb / 1024)}G`);
  if (top.length) bits.push(top.join(' '));
  return { text: bits.join(' · '), level };
}

const factLine = (mem) => `압박 ${PRESSURE_KO[mem.pressure] || '못 읽음'} · 스왑 ${g1(mem.swap_used_gb)}GB · 사용 ${g1(mem.used_gb)}/${g1(mem.total_gb)}GB`;

/** running = { hubs: ['m0',…]|null(모름), sim: true|false|null } */
export function runningText({ hubs = null, sim = null } = {}) {
  const h = !hubs ? '허브 확인 안 됨' : hubs.length ? `허브 ${hubs.length}개(${hubs.join(' ')})` : '허브 없음';
  return `${h} · 설계심 ${sim == null ? '확인 안 됨' : sim ? '켜짐' : '꺼짐'}`;
}

/** 경보 문구 — 무엇이 얼마인지 · 지금 도는 것 · 할 수 있는 것. */
export function memAlertMessage(mem, { device, running } = {}) {
  const critical = memLevel(mem) === 'critical';
  return [
    `[${device}] 메모리 ${critical ? '위험 — 곧 멈출 수 있음' : '부족 — 느려지기 시작'}`,
    factLine(mem),
    `지금 도는 것: ${runningText(running)}`,
    `할 수 있는 것: 오케에게 "${device} ${critical ? '허브 하나 멈춰' : '새 일감 잠시 멈춰'}" 라고 보내기`,
  ].join('\n');
}
export function memRecoverMessage(mem, { device } = {}) {
  return `[${device}] 메모리 풀림 — ${factLine(mem)} · 할 일 없음`;
}

const RANK = { warn: 1, critical: 2 };
const FRESH = { rule: STATE_RULE, since: null, alerted: null, calmSince: null };

/**
 * 경보 상태 기계. 상태(state)는 호출 사이에 파일로 이어진다(peer-watch 가 5분마다 부름).
 * state = { rule, since: ms|null (warn 이상이 시작된 때), alerted: null|'warn'|'critical' (이번 일에서 알린 가장 나쁜 등급), calmSince: ms|null }
 * 한 번의 일에서 등급별 최대 1통 + 풀림 1통. 되풀이 알림 없음.
 * @returns {{ action: 'none'|'alert'|'recover', state }}  — 보낸 뒤에 commit 하라고 state 를 돌려준다(보내기 실패 시 이전 state 유지).
 */
export function decideMemAlert(state, level, nowMs) {
  const s = { ...FRESH, ...(state?.rule === STATE_RULE ? state : {}) };
  if (!level) return { action: 'none', state: s };               // 읽기 실패 — 판단 보류(상태 유지)
  if (level === 'normal') {
    s.since = null;
    if (!s.alerted) return { action: 'none', state: { ...FRESH } };
    s.calmSince = s.calmSince ?? nowMs;
    return nowMs - s.calmSince >= RECOVER_QUIET_MS ? { action: 'recover', state: { ...FRESH } } : { action: 'none', state: s };
  }
  s.calmSince = null;
  s.since = s.since ?? nowMs;
  if (RANK[level] <= (RANK[s.alerted] || 0)) return { action: 'none', state: s };
  if (level === 'warn' && nowMs - s.since < SUSTAIN_MS) return { action: 'none', state: s };
  return { action: 'alert', state: { ...s, alerted: level } };
}

// ── 설계심·허브별 대략 사용량 (Air 에서만 · 실패하면 빈 배열) ─────────────────────
/**
 * ps 출력("pid ppid rss command") + tmux pane pid 목록 → 그룹별 RSS(MB).
 * 허브 = tmux 세션 hub-<hub> 의 pane 프로세스 하위 전체 · 설계심 = 명령줄에 sim-always-on / curiocity-live 가 들어간 프로세스(허브 하위 제외).
 */
export function groupRss(psOut, panes) {
  const proc = new Map();
  for (const line of String(psOut).split('\n')) {
    const m = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/.exec(line);
    if (m) proc.set(+m[1], { ppid: +m[2], rssKb: +m[3], cmd: m[4] });
  }
  const owner = new Map(); // pid → group
  const rootOf = (pid) => { for (let p = pid, n = 0; proc.has(p) && n < 50; p = proc.get(p).ppid, n++) if (owner.has(p)) return owner.get(p); return null; };
  for (const { hub, pid } of panes) owner.set(pid, hub);
  const sum = {};
  for (const [pid, p] of proc) {
    let grp = rootOf(pid);
    if (!grp && /sim-always-on|curiocity-live/.test(p.cmd)) grp = '설계심';
    if (grp) sum[grp] = (sum[grp] || 0) + p.rssKb / 1024;
  }
  return Object.entries(sum).map(([name, mb]) => ({ name, mb: Math.round(mb) })).sort((a, b) => b.mb - a.mb);
}

/** Air 에서만 의미 있음(tmux hub-* 세션이 없으면 []) — tower 가 렌더 때마다 부르지 않고 30초 캐시. */
let _cache = { at: 0, v: [] };
export function sampleGroupRss({ now = Date.now(), ttlMs = 30_000 } = {}) {
  if (now - _cache.at < ttlMs) return _cache.v;
  let v = [];
  try {
    const tmuxOut = execFileSync('tmux', ['list-panes', '-a', '-F', '#{session_name} #{pane_pid}'], { encoding: 'utf8', timeout: 2000, stdio: ['ignore', 'pipe', 'ignore'] });
    const panes = tmuxOut.split('\n').map((l) => /^hub-(\S+) (\d+)$/.exec(l.trim())).filter(Boolean).map((m) => ({ hub: m[1], pid: +m[2] }));
    if (panes.length) {
      const ps = execFileSync('ps', ['-axo', 'pid=,ppid=,rss=,command='], { encoding: 'utf8', timeout: 3000, maxBuffer: 8 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
      v = groupRss(ps, panes);
    }
  } catch { v = []; }
  _cache = { at: now, v };
  return v;
}
