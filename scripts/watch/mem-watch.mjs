// scripts/watch/mem-watch.mjs  M1-1212-H — Air 메모리: tower 한 줄 + 텔레그램 경보 판정 (순수 함수 · 네트워크 없음)
//
// 입력 mem = all.json `mem` ({ total_gb, used_gb, swap_used_gb, pressure: normal|warn|critical }) — 러너가 2분마다 갱신.
// 한 줄(tower) 과 경보(peer-watch) 가 같은 등급 함수 memLevel() 을 쓴다 → 화면 색과 폰 알림이 어긋나지 않는다.
//   warn     = 압박 warn 또는 사용 90%+          (노랑)
//   critical = 압박 critical 또는 스왑 1GB+       (빨강)

import { execFileSync } from 'node:child_process';

export const SWAP_RED_GB = 1;
export const USED_WARN_RATIO = 0.9;
export const SUSTAIN_MS = 10 * 60_000;     // 이 시간 넘게 이어져야 알린다
export const REPEAT_MS = 60 * 60_000;      // 같은 수준은 1시간에 1번
export const RECOVER_QUIET_MS = 5 * 60_000; // 정상이 이만큼 이어져야 회복 알림(깜빡임 내성)

/** 'normal' | 'warn' | 'critical' — mem 이 없으면 null(모름). */
export function memLevel(mem) {
  if (!mem || !Number.isFinite(mem.used_gb) || !Number.isFinite(mem.total_gb) || mem.total_gb <= 0) return null;
  if (mem.pressure === 'critical' || (mem.swap_used_gb ?? 0) >= SWAP_RED_GB) return 'critical';
  if (mem.pressure === 'warn' || mem.used_gb / mem.total_gb >= USED_WARN_RATIO) return 'warn';
  return 'normal';
}

const g1 = (n) => (Math.round(n * 10) / 10).toString();
const PRESSURE_KO = { normal: 'normal', warn: 'warn', critical: 'critical' };

/**
 * tower 머리 아래 한 줄. parts = [{ name, mb }] (설계심·허브별 RSS · 없으면 생략)
 * @returns {{ text: string, level: 'normal'|'warn'|'critical' }|null}
 */
export function memLine(mem, { peak = null, parts = [] } = {}) {
  const level = memLevel(mem);
  if (!level) return null;
  const bits = [
    `Air 메모리 ${g1(mem.used_gb)}/${g1(mem.total_gb)}GB`,
    `압박 ${PRESSURE_KO[mem.pressure] || mem.pressure || '?'}`,
    `스왑 ${g1(mem.swap_used_gb ?? 0)}GB`,
  ];
  if (Number.isFinite(peak?.used_gb)) bits.push(`오늘 최고 ${g1(peak.used_gb)}GB`);
  const top = parts.filter((p) => p.mb > 0).slice(0, 4).map((p) => `${p.name} ${g1(p.mb / 1024)}G`);
  if (top.length) bits.push(top.join(' '));
  return { text: bits.join(' · '), level };
}

/** 경보 문구 — 요구 문구 그대로. */
export function memAlertMessage(mem) {
  return `[Air] 메모리 빠듯 — ${g1(mem.used_gb)}/${g1(mem.total_gb)}GB · 스왑 ${g1(mem.swap_used_gb ?? 0)}GB · 설계심 재배포·허브 실행이 느려질 수 있음`;
}
export function memRecoverMessage(mem) {
  return `[Air] 메모리 회복 — ${g1(mem.used_gb)}/${g1(mem.total_gb)}GB · 스왑 ${g1(mem.swap_used_gb ?? 0)}GB`;
}

/**
 * 경보 상태 기계. 상태(state)는 호출 사이에 파일로 이어진다(peer-watch 가 5분마다 부름).
 * state = { since: ms|null (warn 이상이 시작된 때), alerted: bool, sent: {warn: ms, critical: ms}, calmSince: ms|null }
 * @returns {{ action: 'none'|'alert'|'recover', state }}  — 보낸 뒤에 commit 하라고 state 를 돌려준다(보내기 실패 시 이전 state 유지).
 */
export function decideMemAlert(state, level, nowMs) {
  const s = { since: null, alerted: false, sent: {}, calmSince: null, ...state, sent: { ...(state?.sent || {}) } };
  if (!level) return { action: 'none', state: s };               // 샘플 실패 — 판단 보류
  if (level === 'normal') {
    s.since = null;
    if (!s.alerted) { s.calmSince = null; return { action: 'none', state: s }; }
    s.calmSince = s.calmSince ?? nowMs;
    if (nowMs - s.calmSince >= RECOVER_QUIET_MS) return { action: 'recover', state: { since: null, alerted: false, sent: {}, calmSince: null } };
    return { action: 'none', state: s };
  }
  s.calmSince = null;
  s.since = s.since ?? nowMs;
  if (nowMs - s.since < SUSTAIN_MS) return { action: 'none', state: s };
  const last = s.sent[level];
  if (last != null && nowMs - last < REPEAT_MS) return { action: 'none', state: s };
  return { action: 'alert', state: { ...s, alerted: true, sent: { ...s.sent, [level]: nowMs } } };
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
