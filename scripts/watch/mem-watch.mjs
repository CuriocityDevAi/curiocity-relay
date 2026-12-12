// scripts/watch/mem-watch.mjs  M1-1212-H · M0-1212-H — 기기 메모리: tower 한 줄 + 텔레그램 경보 판정 (순수 함수 · 네트워크 없음)
//
// 입력 mem = all.json `mem` ({ total_gb, used_gb(캐시 뺀 실제 사용), used_with_cache_gb, swap_used_gb, pressure: normal|warn|critical|null }) — 러너가 2분마다 갱신.
// 한 줄(tower) 과 경보(peer-watch) 가 같은 등급 함수 memLevel() 을 쓴다 → 화면 색과 폰 알림이 어긋나지 않는다.
//   warn     = 커널 압박 warn 또는 스왑 0.5GB+   (노랑)
//   critical = 커널 압박 critical                (빨강)
// 🔴 사용량은 판정에 쓰지 않는다: macOS 는 남는 메모리를 파일 캐시로 채워 사용량이 늘 높다
//   (2026-12-12 Air: 하루의 75% 가 14.4GB+ 인데 압박 normal · 스왑 0 → 옛 "90%+" 기준이 종일 문자를 보냄).
// 압축 메모리 급증도 쓰지 않는다: 같은 날 35초 만에 +1.5GB 가 있었지만 압박·스왑은 그대로 정상이었다.
// 어느 기기의 값인지는 호출부가 device 로 넘긴다(판정은 기기와 무관).

import { execFileSync } from 'node:child_process';

// 0.5GB 의 근거 = mem-log 325줄(2026-11-27~12-12): 지나간 일의 잔여 스왑은 0.48GB 이하, 실제로 밀려난 때는 1.63GB 이상 · 그 사이 값 없음.
// ⚠ 이 기록의 스왑은 전부 러너가 MBP 에 있던 시절 것이다(ledger/ci-watch-audit-20261204.md). Air(12-11~)는 스왑이 계속 0 이라
//   Air 에서 맞는 문턱인지는 검증되지 않았다 — Air 에서 스왑이 생긴 기록이 쌓이면 다시 본다.
export const SWAP_WARN_GB = 0.5;
export const SWAP_MORE_GB = 4;              // 마지막 문자 뒤 최저 스왑보다 이만큼 늘면 1통 더 (같은 15일 기록: 2GB 면 20통 · 4GB 9통 · 6GB 5통)
export const SUSTAIN_MS = 10 * 60_000;      // warn 은 이 시간 넘게 이어져야 알린다 (critical 은 바로)
export const RECOVER_QUIET_MS = 10 * 60_000; // 정상이 이만큼 이어지고 + 최근 1시간의 위험 비율이 RECOVER_SHARE 이하여야 풀림
export const READ_FAIL_MS = 30 * 60_000;    // 읽기 실패가 이만큼 이어지면 1통
export const SAMPLE_STALE_MS = 10 * 60_000; // 값이 이만큼 낡았으면 읽기 실패로 친다
// 오락가락: 최근 1시간에 압박 주의가 6번(5분 간격 = 30분어치) 이상이고 절반 이상이면 1통.
//   Air 기록에는 압박 주의가 한 번도 없어 실측으로 좁힐 수 없다 → "1시간의 절반" 을 그대로 쓴다. 5분마다 번갈아 오면 약 55분째에 걸리고,
//   잠깐씩 한두 번 튀는 것(1시간에 5번 이하)은 안 걸린다.
export const WINDOW_MS = 60 * 60_000;
export const FLAP_MIN_BAD = 6;
export const FLAP_SHARE = 0.5;
export const RECOVER_SHARE = 0.25;          // 알림(1/2)보다 낮게 — 오락가락 중에 "풀림 → 다시 주의" 문자가 되풀이되지 않게
const STATE_RULE = 3;                       // 판정 기준 버전 — 옛 기준으로 쌓인 상태는 버린다(옛 경보의 "풀림" 문자 방지)

/** 'normal' | 'warn' | 'critical' — 위험 신호를 못 읽었으면 null(모름). 하나만 읽혀도 그것이 위험이면 그 등급. */
export function memLevel(mem) {
  if (!mem) return null;
  if (mem.pressure === 'critical') return 'critical';
  if (mem.pressure === 'warn' || mem.swap_used_gb >= SWAP_WARN_GB) return 'warn';
  return mem.pressure === 'normal' && Number.isFinite(mem.swap_used_gb) ? 'normal' : null;
}

const g1 = (n) => (Number.isFinite(n) ? (Math.round(n * 10) / 10).toString() : '?');
const PRESSURE_KO = { normal: '정상', warn: '주의', critical: '위험' };
const isStale = (mem, refMs) => !!mem && refMs != null && refMs - Date.parse(mem.at) > SAMPLE_STALE_MS;

/** 위험 판단에 필요한 값 중 못 읽은 것의 이름. 빈 배열 = 다 읽힘. */
export function unreadParts(mem, refMs = null) {
  if (!mem) return ['메모리 값 전부'];
  if (isStale(mem, refMs)) return [`새 값(마지막 값이 ${Math.round((refMs - Date.parse(mem.at)) / 60_000)}분 전 것)`];
  return [!PRESSURE_KO[mem.pressure] && '압박', !Number.isFinite(mem.swap_used_gb) && '스왑'].filter(Boolean);
}

/**
 * tower 머리 아래 한 줄. parts = [{ name, mb }] (설계심·허브별 RSS · 없으면 생략) · refMs = all.json 기록 시각(샘플 낡음 판단)
 * 못 읽었으면 줄을 숨기지 않고 "메모리 읽기 실패"(노랑).
 * @returns {{ text: string, level: 'normal'|'warn'|'critical' }}
 */
export function memLine(mem, { device = 'Air', peak = null, parts = [], refMs = null } = {}) {
  const level = memLevel(mem);
  const stale = isStale(mem, refMs);
  if (!level || stale) {
    const why = !mem ? '값 없음'
      : stale ? `마지막 값 ${Math.round((refMs - Date.parse(mem.at)) / 60_000)}분 전`
        : unreadParts(mem).join('·') + ' 값 없음';
    return { text: `${device} 메모리 읽기 실패 — ${why}`, level: 'warn' };
  }
  const bits = [
    // 새 필드가 없는 기록 = 옛 러너가 쓴 값 = used_gb 에 캐시가 들어 있다(러너가 새 버전으로 바뀔 때까지)
    Number.isFinite(mem.used_with_cache_gb)
      ? `${device} 메모리 실사용 ${g1(mem.used_gb)}/${g1(mem.total_gb)}GB (캐시 포함 ${g1(mem.used_with_cache_gb)})`
      : `${device} 메모리 캐시 포함 ${g1(mem.used_gb)}/${g1(mem.total_gb)}GB`,
    `압박 ${mem.pressure || '?'}`,
    `스왑 ${g1(mem.swap_used_gb)}GB`,
  ];
  if (Number.isFinite(peak?.used_gb)) bits.push(`오늘 최고 ${g1(peak.used_gb)}GB`);
  const top = parts.filter((p) => p.mb > 0).slice(0, 4).map((p) => `${p.name} ${g1(p.mb / 1024)}G`);
  if (top.length) bits.push(top.join(' '));
  return { text: bits.join(' · '), level };
}

// ── 문자 ─────────────────────────────────────────────────────────────────
// 모든 문자 = 5줄: 무슨 일 · 숫자와 변화 · 급한 정도 · 지금 도는 것 · 할 일. 받는 사람은 휴대폰에서 이 문자만 본다.
const PRESSURE_STEP = { normal: '정상', warn: '주의(정상→주의→위험 중 가운데)', critical: '위험(가장 높은 단계)' };
const swapText = (n) => (Number.isFinite(n) ? `${g1(n)}GB` : '못 읽음');
const spanText = (ms) => {
  const m = Math.max(1, Math.round(ms / 60_000));
  return m < 90 ? `${m}분` : m < 48 * 60 ? `${Math.round(m / 60)}시간` : `${Math.round(m / 1440)}일`;
};
const clock = (ms) => { const d = new Date(ms + 7 * 3600_000).toISOString(); return `${d.slice(5, 10)} ${d.slice(11, 16)} WIB`; };
const usedText = (mem) => `실제 사용 ${Number.isFinite(mem.used_gb) ? `${g1(mem.used_gb)}/${g1(mem.total_gb)}GB` : '못 읽음'}`;

/** "스왑 0.6GB → 4.9GB · 40분 사이" — 비교할 값이 없거나 그대로면 지금 값만 */
function swapChange(mem, from, nowMs) {
  const now = swapText(mem.swap_used_gb);
  if (!from || !Number.isFinite(mem.swap_used_gb) || swapText(from.gb) === now) return `스왑(디스크를 빌려 쓴 양) ${now}`;
  return `스왑(디스크를 빌려 쓴 양) ${swapText(from.gb)} → ${now} · ${spanText(nowMs - from.at)} 사이`;
}

/** running = { hubs: [{ hub:'m0', id:'M0-1212-J' }…]|null(모름), sim: true|false|null } */
export function runningText({ hubs = null, sim = null } = {}) {
  const h = !hubs ? '허브 확인 안 됨' : hubs.length ? `허브 ${hubs.length}개(${hubs.map((x) => `${x.hub} ${x.id}`).join(', ')})` : '허브 없음';
  return `${h} · 설계심 ${sim == null ? '확인 안 됨' : sim ? '켜짐' : '꺼짐'}`;
}

const ASK = (line) => `이 봇에 답장하거나 오케 창에 "${line}"`;

/**
 * 문자 문구. kind = swap-start | swap-more | pressure-warn | pressure-critical | pressure-flap | recover | read-fail | read-recover
 * info = decide* 가 돌려준 값(변화 전 값 · 시작 시각 등) · device 예: 'Air'
 */
export function memMessage(kind, mem, { device, running, info = {}, nowMs }) {
  const change = () => swapChange(mem, info.from, nowMs);
  const press = () => `압박 ${PRESSURE_STEP[mem.pressure] || '못 읽음'}`;
  const pause = ASK(`${device} 새 일감 잠시 멈춰`);
  const stop = ASK(`${device} 허브 하나 멈춰`);
  const T = {
    'swap-start': () => {
      const big = mem.swap_used_gb >= SWAP_MORE_GB;
      return [
        `${device} 가 메모리가 모자라 디스크를 빌려 쓰기 시작했어요`,
        [change(), press(), usedText(mem)],
        big ? '곧 느려짐 — 빌려 쓴 양이 이미 커요' : `지켜보면 됨 — 아직 조금이에요. ${SWAP_MORE_GB}GB 더 늘면 다시 알려 드려요`,
        big ? pause : `지금은 없음. 미리 줄이려면 ${pause}`,
      ];
    },
    'swap-more': () => [
      `${device} 가 디스크를 빌려 쓰는 양이 크게 늘었어요`,
      [change(), press(), usedText(mem)],
      `곧 느려짐 — 일이 더 들어오면 멈칫거릴 수 있어요. 또 ${SWAP_MORE_GB}GB 늘면 다시 알려 드려요`,
      pause,
    ],
    'pressure-warn': () => [
      `${device} 메모리가 모자라 macOS 가 앱들에 "메모리를 줄여라"고 요청하는 중이에요`,
      [`${press()} ${spanText(nowMs - (info.pressureSince ?? nowMs))}째`, change(), usedText(mem)],
      '곧 느려짐 — 더 나빠지면 바로 다시 알려 드려요',
      pause,
    ],
    'pressure-critical': () => [
      `${device} 메모리가 거의 바닥났어요 — 허브나 설계심이 멈추거나 꺼질 수 있어요`,
      [press(), change(), usedText(mem)],
      '지금 조치 — 그냥 두면 하던 일이 끊길 수 있어요',
      stop,
    ],
    'pressure-flap': () => [
      `${device} 메모리가 모자랐다 괜찮았다를 되풀이하고 있어요`,
      [`최근 ${spanText(info.flap?.spanMs ?? WINDOW_MS)} 동안 ${info.flap?.n ?? '?'}번 재서 ${info.flap?.bad ?? '?'}번이 압박 주의 이상`, `지금 압박 ${PRESSURE_KO[mem.pressure] || '못 읽음'}`, change(), usedText(mem)],
      '지켜보면 됨 — 일이 더 들어오면 느려질 수 있어요',
      `지금은 없음. 미리 줄이려면 ${pause}`,
    ],
    recover: () => [
      `${device} 메모리가 다시 넉넉해졌어요`,
      [`스왑 ${Number.isFinite(info.high) && swapText(info.high) !== swapText(mem.swap_used_gb) ? `최고 ${swapText(info.high)} → ` : ''}${swapText(mem.swap_used_gb)}`, press(), usedText(mem), `시작부터 ${spanText(nowMs - (info.openedAt ?? nowMs))} 걸림`],
      '끝난 일 — 지켜볼 것 없음',
      `없음. 일감을 멈춰 뒀다면 ${ASK(`${device} 일감 다시 시작`)}`,
    ],
    'read-fail': () => [
      `${device} 경보 장치가 메모리를 못 읽고 있어요 — 위험해도 문자가 안 갈 수 있어요`,
      [`${spanText(nowMs - (info.since ?? nowMs))}째 못 읽음: ${(info.missing || []).join('·') || '이유 모름'}`,
        info.last ? `마지막으로 읽은 값(${clock(info.last.at)}) 스왑 ${swapText(info.last.swap_used_gb)} · 압박 ${PRESSURE_KO[info.last.pressure]} · ${usedText(info.last)}` : '이전에 읽은 값 없음'],
      '지금 조치 — 메모리가 위험한지 알 수 없는 상태예요. 다시 읽히면 알려 드려요',
      ASK(`${device} 메모리 경보가 값을 못 읽어, 고쳐줘`),
    ],
    'read-recover': () => [
      `${device} 경보 장치가 메모리를 다시 읽기 시작했어요 — 위험하면 다시 문자가 가요`,
      [`${spanText(nowMs - (info.since ?? nowMs))} 동안 못 읽었음`, `지금 스왑 ${swapText(mem.swap_used_gb)}`, press(), usedText(mem)],
      memLevel(mem) === 'normal' ? '끝난 일 — 지금 메모리는 정상' : '지켜보면 됨 — 지금 값이 정상이 아니라서, 이어지면 따로 알려 드려요',
      '없음',
    ],
  };
  const [what, facts, urgency, todo] = T[kind]();
  return [what, `숫자: ${facts.join(' · ')}`, `급한 정도: ${urgency}`, `지금 도는 것: ${runningText(running)}`, `할 일: ${todo}`].join('\n');
}

// ── 판정 (상태는 호출 사이에 파일로 이어진다 — peer-watch 가 5분마다 새 프로세스로 부름) ─────────
const RANK = { warn: 1, critical: 2 };
const FRESH = {
  rule: STATE_RULE,
  since: null,        // 등급이 warn 이상으로 이어진 시작
  pressureSince: null, // 그중 커널 압박이 warn 이상으로 이어진 시작
  calmSince: null,
  openedAt: null,     // 문자를 보낸 "한 번의 일" 의 시작 (null = 열린 일 없음)
  told: null,         // 이번에 이미 알린 압박 등급 null|warn|critical — 1시간 동안 그 등급이 없으면 한 단계 내려가 다시 알릴 수 있다
  warnAt: null, critAt: null,
  low: null,          // { gb, at } 마지막 문자 뒤 최저 스왑(열린 일이 없으면 마지막 정상 때의 스왑)
  high: null,
  hist: [],           // 최근 1시간 [ms, 등급 나쁨 0|1, 압박 나쁨 0|1|null(못 읽음)]
};

/**
 * 압박·스왑 경보. mem 이 null 이거나 등급을 모르면 판단 보류(읽기 실패 문자는 decideReadAlert 담당).
 * @returns {{ kind: null|string, state, observed, info }} 보낸 뒤에 state 를 저장, 보내기 실패면 observed(관측만 반영 · 알린 표시 없음)를 저장 → 다음에 다시 시도.
 */
export function decideMemAlert(prev, mem, nowMs) {
  const s = { ...FRESH, ...(prev?.rule === STATE_RULE ? prev : {}) };
  const level = memLevel(mem);
  if (!level) return { kind: null, state: s, observed: s, info: {} };
  const bad = level !== 'normal';
  const p = RANK[mem.pressure] || 0;
  const open = s.openedAt != null;
  const pKnown = !!PRESSURE_KO[mem.pressure];
  const swap = Number.isFinite(mem.swap_used_gb) ? mem.swap_used_gb : null;

  s.hist = [...s.hist.filter(([t]) => nowMs - t <= WINDOW_MS), [nowMs, +bad, pKnown ? +(p > 0) : null]];
  if (p >= 1) s.warnAt = nowMs;
  if (p === 2) s.critAt = nowMs;
  if (s.told === 'critical' && nowMs - s.critAt >= WINDOW_MS) s.told = 'warn';
  if (s.told === 'warn' && nowMs - s.warnAt >= WINDOW_MS) s.told = null;
  s.since = bad ? s.since ?? nowMs : null;
  s.calmSince = bad ? null : s.calmSince ?? nowMs;
  if (pKnown) s.pressureSince = p ? s.pressureSince ?? nowMs : null;
  if (swap != null) {
    if (!s.low || swap <= s.low.gb || (!open && !bad)) s.low = { gb: swap, at: nowMs };
    if (open) s.high = Math.max(s.high ?? 0, swap);
  }

  const seen = s.hist.filter((h) => h[2] != null);
  const nBad = seen.filter((h) => h[2]).length;
  const held = (t) => t != null && nowMs - t >= SUSTAIN_MS;
  let kind = null;
  if (p === 2 && s.told !== 'critical') kind = 'pressure-critical';
  else if (open && swap != null && Math.round((swap - s.low.gb) * 100) / 100 >= SWAP_MORE_GB) kind = 'swap-more';
  else if (!s.told && held(s.pressureSince)) kind = 'pressure-warn';
  else if (!open && held(s.since)) kind = swap >= SWAP_WARN_GB ? 'swap-start' : 'pressure-warn';
  else if (!s.told && nBad >= FLAP_MIN_BAD && nBad / seen.length >= FLAP_SHARE) kind = 'pressure-flap';
  else if (open && held(s.calmSince) && s.hist.filter((h) => h[1]).length / s.hist.length <= RECOVER_SHARE) kind = 'recover';

  const info = { from: s.low, high: s.high, pressureSince: s.pressureSince, openedAt: s.openedAt };
  if (!kind) return { kind, state: s, observed: s, info };
  if (kind === 'pressure-flap') info.flap = { n: seen.length, bad: nBad, spanMs: nowMs - seen[0][0] };
  if (kind === 'recover') return { kind, observed: s, info, state: { ...FRESH, hist: s.hist, low: s.low } };
  const told = p === 2 ? 'critical' : s.told ?? (p === 1 || kind === 'pressure-flap' ? 'warn' : null);
  return {
    kind, observed: s, info,
    state: { ...s, told, openedAt: s.openedAt ?? s.since ?? nowMs, low: swap != null ? { gb: swap, at: nowMs } : s.low, high: Math.max(s.high ?? 0, swap ?? 0) },
  };
}

/**
 * 읽기 실패 경보 — 압박·스왑 중 하나라도 30분 이어서 못 읽으면 1통, 다시 다 읽히면 1통 뒤 초기화.
 * state = { since: ms|null, alerted: bool, last: 마지막으로 다 읽힌 값 }
 */
export function decideReadAlert(prev, mem, nowMs) {
  const s = { since: null, alerted: false, last: null, ...prev };
  const missing = unreadParts(mem, nowMs);
  if (!missing.length) {
    const ok = { since: null, alerted: false, last: { at: nowMs, swap_used_gb: mem.swap_used_gb, pressure: mem.pressure, used_gb: mem.used_gb, total_gb: mem.total_gb } };
    return { kind: s.alerted ? 'read-recover' : null, state: ok, observed: s.alerted ? s : ok, info: { since: s.since } };
  }
  s.since = s.since ?? nowMs;
  const kind = !s.alerted && nowMs - s.since >= READ_FAIL_MS ? 'read-fail' : null;
  return { kind, state: kind ? { ...s, alerted: true } : s, observed: s, info: { since: s.since, last: s.last, missing } };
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
