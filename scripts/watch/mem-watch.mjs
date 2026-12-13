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
// ⚠ 이 기록의 스왑은 전부 러너가 MBP 에 있던 시절 것이다(ledger/ci-watch-audit-20261204.md). Air 에서는 2026-12-12 23:30 WIB 무렵 처음 1.3GB 가 생겼고
//   메모리가 넉넉해진 뒤에도 1.1GB 가 남았다 — "잔여는 0.48GB 이하" 는 Air 에 안 맞는다. 그래서 처음 켜질 때 이미 있던 양은 기준선으로 뺀다(base).
export const SWAP_WARN_GB = 0.5;
export const SWAP_MORE_GB = 4;              // 마지막 문자 뒤 최저 스왑보다 이만큼 늘면 1통 더 (같은 15일 기록: 2GB 면 20통 · 4GB 9통 · 6GB 5통)
export const SUSTAIN_MS = 10 * 60_000;      // warn 은 이 시간 넘게 이어져야 알린다 (critical 은 바로)
export const RECOVER_QUIET_MS = 30 * 60_000; // 정상이 이만큼 이어지고 + 최근 1시간의 위험 비율이 RECOVER_SHARE 이하여야 풀림
// 되풀이 규칙(M0-1213-A). 받는 사람이 여행 중이라 "하루 종일 위험한데 1통" 이 가장 나쁘고, 그다음이 하루 수십 통이다.
export const CRIT_REPEAT_MS = 2 * 3600_000;  // 위험이 이어지면 이 간격으로 다시 (첫 문자를 놓쳐도 2시간 안에 또 온다)
export const WARN_REPEAT_MS = 6 * 3600_000;  // 주의가 이어지면 이 간격으로 다시
export const CLEAR_MS = 30 * 60_000;         // 그 단계가 이만큼 없었으면 "풀린 것" → 다시 오면 새로 알린다
export const SAME_GAP_MS = 60 * 60_000;      // 새로 온 것이라도 같은 단계 문자 사이는 최소 이만큼 (짧게 되풀이될 때 문자 폭탄 방지)
export const DAY_CAP = 8;                    // 24시간에 이만큼(못 읽음 문자 포함) 보냈으면 그 뒤는 "위험" 만, CRIT_REPEAT_MS 간격으로 (위험은 상한 때문에 조용해지지 않는다)
export const BLIND_REPEAT_MS = 12 * 3600_000; // 경보 장치 고장(못 읽음 · 멈춤)이 이어지면 이 간격으로 다시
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
const SIGNAL = { normal: '메모리 부족 신호 없음', warn: '메모리 부족 신호: 주의(3단계 중 2)', critical: '메모리 부족 신호: 위험(3단계 중 3)' };
export const signalText = (mem) => SIGNAL[mem?.pressure] || '메모리 부족 신호 못 읽음';
const PART_KO = { 압박: '메모리 부족 신호', 스왑: '스왑(디스크를 빌려 쓴 양)' };
export const swapText = (n) => (Number.isFinite(n) ? `${g1(n)}GB` : '못 읽음');
export const spanText = (ms) => {
  const m = Math.max(1, Math.round(ms / 60_000));
  return m < 90 ? `${m}분` : m < 48 * 60 ? `${Math.round(m / 60)}시간` : `${Math.round(m / 1440)}일`;
};
export const clock = (ms) => { const d = new Date(ms + 7 * 3600_000).toISOString(); return `${d.slice(5, 10)} ${d.slice(11, 16)} WIB`; };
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

export const ASK = (line) => `이 봇에 답장하거나 오케 창에 "${line}"`;
export const fiveLines = ([what, facts, urgency, todo], running) => [what, `숫자: ${facts.join(' · ')}`, `급한 정도: ${urgency}`, `지금 도는 것: ${runningText(running)}`, `할 일: ${todo}`].join('\n');

export const UNSAVED_NOTE = '참고: 상태를 저장하지 못해 같은 문자가 반복될 수 있어요(디스크가 가득 찼을 수 있어요)';
/** 발송이 막혀 있던 동안 지나간 위험 — 보내려던 문자를 그대로 붙여 늦게라도 보낸다 */
export const lateMessage = (unsent, mem, sent = []) => `늦게 도착한 문자예요 — ${clock(unsent.at)} 에 보내려다 실패했어요. ${sent.length >= DAY_CAP - 1 ? '오늘은 문자가 많아 이제 "위험" 만 보내요 — 문자가 없어도 괜찮다는 뜻이 아니에요' : `지금은 ${signalText(mem)}`}\n${unsent.text}`;

/**
 * 문자 문구. kind = swap-start | swap-more | pressure-warn | pressure-critical | pressure-flap | recover | read-fail | read-recover
 * info = decide* 가 돌려준 값(변화 전 값 · 시작 시각 등) · device 예: 'Air'
 */
export function memMessage(kind, mem, { device, running, info = {}, nowMs }) {
  const change = () => swapChange(mem, info.from, nowMs);
  const press = () => signalText(mem);
  const pause = ASK(`${device} 새 일감 잠시 멈춰`);
  const stop = ASK(`${device} 허브 하나 멈춰`);
  const noNeed = `아무것도 안 해도 돼요. 미리 줄이려면 ${pause}`;
  const T = {
    'swap-start': () => {
      const big = mem.swap_used_gb >= SWAP_MORE_GB;
      return [
        info.already ? `${device} 가 지금 디스크를 ${swapText(mem.swap_used_gb)} 빌려 쓴 상태예요(언제부터인지는 몰라요)`
          : big ? `${device} 가 메모리가 모자라 디스크를 빌려 쓰기 시작했어요`
            : `${device} 가 메모리가 잠깐 모자라 디스크를 조금 빌려 썼어요 — 급하지 않아요`,
        [change(), press(), usedText(mem)],
        big ? '곧 느려짐 — 빌려 쓴 양이 이미 커요' : `지켜보면 됨 — 아직 조금이에요. ${SWAP_MORE_GB}GB 더 늘면 다시 알려 드려요`,
        big ? pause : noNeed,
      ];
    },
    'swap-more': () => [
      `${device} 가 디스크를 빌려 쓰는 양이 크게 늘었어요`,
      [change(), press(), usedText(mem)],
      `곧 느려짐 — 일이 더 들어오면 멈칫거릴 수 있어요. 또 ${SWAP_MORE_GB}GB 늘면 다시 알려 드려요`,
      pause,
    ],
    'pressure-warn': () => [
      info.again ? `${device} 메모리가 계속 모자라요 — 느려질 수 있어요` : `${device} 메모리가 모자라기 시작했어요 — 곧 느려질 수 있어요`,
      [`${press()} ${spanText(nowMs - (info.pressureSince ?? nowMs))}째`, change(), usedText(mem)],
      '곧 느려짐 — 더 나빠지면 바로 다시 알려 드려요',
      pause,
    ],
    'pressure-critical': () => [
      `${device} 메모리가 ${info.again ? '아직도 ' : ''}거의 바닥났어요 — 허브나 설계심이 멈추거나 꺼질 수 있어요`,
      [info.again ? `${press()} · 첫 문자 뒤 ${spanText(nowMs - info.critFirst)}` : press(), change(), usedText(mem)],
      '지금 조치 — 그냥 두면 하던 일이 끊길 수 있어요',
      stop,
    ],
    'pressure-flap': () => {
      const { n = 0, bad = 0, spanMs = WINDOW_MS } = info.flap || {};
      return [
        `${device} 메모리가 모자랐다 괜찮았다를 되풀이하고 있어요`,
        [`최근 ${spanText(spanMs)} 중 ${bad / n >= 0.7 ? '대부분' : '절반쯤'} 메모리가 모자랐어요(${n}번 확인 중 ${bad}번)`, `지금 ${press()}`, change(), usedText(mem)],
        '지켜보면 됨 — 일이 더 들어오면 느려질 수 있어요',
        noNeed,
      ];
    },
    recover: () => [
      `${device} 메모리가 다시 넉넉해졌어요`,
      [`스왑(디스크를 빌려 쓴 양) ${Number.isFinite(info.high) && swapText(info.high) !== swapText(mem.swap_used_gb) ? `최고 ${swapText(info.high)} → ` : ''}${swapText(mem.swap_used_gb)}`, press(), usedText(mem), `시작부터 ${spanText(nowMs - (info.openedAt ?? nowMs))} 걸림`],
      '끝난 일 — 지켜볼 것 없음',
      `없음. 일감을 멈춰 뒀다면 ${ASK(`${device} 일감 다시 시작`)}`,
    ],
    'read-fail': () => {
      const names = (info.missing || []).map((m) => PART_KO[m] || m).join('·') || '이유 모름';
      const last = info.last && (info.last.pressure === 'normal' && info.last.swap_used_gb < SWAP_WARN_GB ? '정상' : `${signalText(info.last)} · 스왑 ${swapText(info.last.swap_used_gb)}`);
      return [
        `${device} 경보 장치가 메모리를 못 읽고 있어요 — 위험해도 문자가 안 갈 수 있어요`,
        [info.flap ? `최근 ${spanText(info.flap.spanMs)} 동안 ${info.flap.n}번 중 ${info.flap.bad}번 확인 실패: ${names}` : `${spanText(nowMs - (info.since ?? nowMs))}째 확인 못 하는 값: ${names}`,
          last ? `마지막 확인(${clock(info.last.at)})에는 ${last}` : '이전에 확인한 값 없음'],
        '지금 조치 — 메모리가 위험한지 알 수 없는 상태예요. 다시 읽히면 알려 드려요',
        ASK(`${device} 메모리 경보가 값을 못 읽어, 고쳐줘`),
      ];
    },
    'read-recover': () => [
      `${device} 경보 장치가 메모리를 다시 읽기 시작했어요 — 위험하면 다시 문자가 가요`,
      [`${spanText(nowMs - (info.since ?? nowMs))} 동안 못 읽었음`, `지금 스왑(디스크를 빌려 쓴 양) ${swapText(mem.swap_used_gb)}`, press(), usedText(mem)],
      memLevel(mem) === 'normal' ? '끝난 일 — 지금 메모리는 정상' : '지켜보면 됨 — 지금 값이 정상이 아니라서, 이어지면 따로 알려 드려요',
      '아무것도 안 해도 돼요',
    ],
  };
  return fiveLines(T[kind](), running);
}

// 텔레그램 한 통의 한도. JS length(UTF-16)로 재면 이모지를 2 로 세므로 늘 한도 안쪽이다.
export const TEXT_MAX = 4096;
export const CUT_NOTE = '(글이 길어 뒷부분을 잘랐어요)';
const cutTo = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/[\uD800-\uDBFF]$/, '')}…`);
/** 한도를 넘으면: 무슨 일 · 지금 도는 것(허브/ID) · 할 일을 앞으로 모으고, 나머지 세부를 뒤에서 자른 뒤 표시 한 줄. 5줄 모양이 아니면 앞을 남긴다. */
export function clampText(text, max = TEXT_MAX) {
  if (text.length <= max) return text;
  const lines = text.split('\n');
  const facts = lines.findIndex((l) => l.startsWith('숫자: '));
  const first = facts === 1 || facts === 2 ? lines.map((l, i) => i < facts || /^(지금 도는 것|할 일): /.test(l)) : lines.map(() => false);
  const head = lines.filter((_, i) => first[i]).map((l) => cutTo(l, 1000)).join('\n');
  const room = max - CUT_NOTE.length - 1 - (head ? head.length + 1 : 0);
  return [head, cutTo(lines.filter((_, i) => !first[i]).join('\n'), room), CUT_NOTE].filter(Boolean).join('\n');
}

// ── 판정 (상태는 호출 사이에 파일로 이어진다 — peer-watch 가 5분마다 새 프로세스로 부름) ─────────
const RANK = { warn: 1, critical: 2 };
const FRESH = {
  rule: STATE_RULE,
  since: null,        // 나쁨(압박 주의 이상 또는 기준선 위의 스왑)이 이어진 시작
  pressureSince: null, // 그중 커널 압박이 warn 이상으로 이어진 시작
  calmSince: null,
  openedAt: null,     // 문자를 보낸 "한 번의 일" 의 시작 (null = 열린 일 없음)
  told: null,         // 이번에 이미 알린 압박 등급 null|warn|critical — CLEAR_MS 동안 그 등급이 없으면 한 단계 내려간다
  warnAt: null, critAt: null,       // 그 등급을 마지막으로 본 때
  warnSent: null, critSent: null,   // 그 등급 문자를 마지막으로 보낸 때
  critFirst: null,    // 이어지는 위험의 첫 문자
  low: null,          // { gb, at } 마지막 문자 뒤 최저 스왑(열린 일이 없으면 마지막 정상 때의 스왑)
  high: null,
  base: 0,            // 장치가 처음 켜질 때 이미 있던 스왑 — 이만큼은 "새로 빌려 썼다" 로 안 친다. 줄면 따라 내려간다
  already: false,     // 처음 켜질 때 스왑이 이미 컸다(언제부터인지 모름)
  hist: [],           // 최근 1시간 [ms, 나쁨 0|1, 압박 나쁨 0|1|null(못 읽음)]
  sent: [],           // 최근 24시간에 보낸 때
};
const r2 = (n) => Math.round(n * 100) / 100;
const DAY_MS = 24 * 3600_000;

/** 저장된 시각이 지금보다 미래면(시계가 앞섰다 돌아옴) 지금으로 — 아니면 그 시각이 올 때까지 조용해진다 */
const clampTimes = (s, keys, nowMs) => { for (const k of keys) if (s[k] != null) s[k] = Number.isFinite(s[k]) ? Math.min(s[k], nowMs) : null; return s; };

/**
 * 압박·스왑 경보. mem 이 null 이거나 등급을 모르면 판단 보류(읽기 실패 문자는 decideReadAlert 담당).
 * canSave=false(상태를 저장할 수 없음): 이어진 시간을 잴 수 없으므로 주의·스왑을 기다리지 않고 판정하고, 처음 보는 스왑도 기준선으로 넘기지 않는다.
 * @returns {{ kind: null|string, state, observed, info }} 보낸 뒤에 state 를 저장, 보내기 실패면 observed(관측만 반영 · 알린 표시 없음)를 저장 → 다음에 다시 시도.
 */
export function decideMemAlert(prev, mem, nowMs, { canSave = true } = {}) {
  const first = prev?.rule !== STATE_RULE;
  const s = clampTimes({ ...FRESH, ...(first ? { sent: Array.isArray(prev?.sent) ? prev.sent : [] } : prev) }, ['since', 'pressureSince', 'calmSince', 'openedAt', 'warnAt', 'critAt', 'warnSent', 'critSent', 'critFirst'], nowMs);
  const level = memLevel(mem);
  if (!level) return { kind: null, state: first ? prev : s, observed: first ? prev : s, info: {} };
  const p = RANK[mem.pressure] || 0;
  const open = s.openedAt != null;
  const pKnown = !!PRESSURE_KO[mem.pressure];
  const swap = Number.isFinite(mem.swap_used_gb) ? mem.swap_used_gb : null;

  if (first && swap >= SWAP_WARN_GB) {
    if (canSave && swap < SWAP_MORE_GB) s.base = swap; else s.already = true;
  }
  if (swap != null) s.base = swap < SWAP_WARN_GB ? 0 : Math.min(s.base, swap);
  const swapBad = swap != null && swap >= SWAP_WARN_GB && r2(swap - s.base) >= SWAP_WARN_GB;
  if (swap != null && !swapBad) s.already = false;
  const bad = p > 0 || swapBad;

  s.sent = s.sent.filter((t) => t <= nowMs && nowMs - t < DAY_MS);
  s.hist = [...s.hist.filter(([t]) => t <= nowMs && nowMs - t <= WINDOW_MS), [nowMs, +bad, pKnown ? +(p > 0) : null]];
  if (p >= 1) s.warnAt = nowMs;
  if (p === 2) s.critAt = nowMs;
  if (s.told === 'critical' && nowMs - s.critAt >= CLEAR_MS) s.told = 'warn';
  if (s.told === 'warn' && nowMs - s.warnAt >= CLEAR_MS) s.told = null;
  s.since = bad ? s.since ?? nowMs : null;
  s.calmSince = bad ? null : s.calmSince ?? nowMs;
  if (pKnown) s.pressureSince = p ? s.pressureSince ?? nowMs : null;
  if (swap != null) {
    if (!s.low || swap <= s.low.gb || (!open && !bad)) s.low = { gb: swap, at: nowMs };
    if (open) s.high = Math.max(s.high ?? 0, swap);
  }

  const seen = s.hist.filter((h) => h[2] != null);
  const nBad = seen.filter((h) => h[2]).length;
  const held = (t, ms = canSave ? SUSTAIN_MS : 0) => t != null && nowMs - t >= ms;
  const passed = (t, ms) => t == null || nowMs - t >= ms;
  const capped = s.sent.length >= DAY_CAP;
  const critDue = p === 2 && passed(s.critSent, s.told === 'critical' || capped ? CRIT_REPEAT_MS : SAME_GAP_MS);
  const warnDue = s.told === 'critical' ? false : passed(s.warnSent, s.told ? WARN_REPEAT_MS : SAME_GAP_MS);
  let kind = null;
  if (critDue) kind = 'pressure-critical';
  else if (open && swap != null && r2(swap - s.low.gb) >= SWAP_MORE_GB) kind = 'swap-more';
  else if (p && warnDue && held(s.pressureSince)) kind = 'pressure-warn';
  else if (!open && swapBad && held(s.since)) kind = 'swap-start';
  else if (p && warnDue && nBad >= FLAP_MIN_BAD && nBad / seen.length >= FLAP_SHARE) kind = 'pressure-flap';
  else if (open && held(s.calmSince, RECOVER_QUIET_MS) && s.hist.filter((h) => h[1]).length / s.hist.length <= RECOVER_SHARE) kind = 'recover';

  const info = { from: s.low, high: s.high, pressureSince: s.pressureSince, openedAt: s.openedAt, already: s.already };
  if (kind === 'recover') {
    const { hist, low, base, warnSent, critSent, sent } = s;
    const closed = { ...FRESH, hist, low, base, warnSent, critSent, sent };
    // "풀림" 도 상한 한 통 전부터 생략 — 8번째로 나가면 그 뒤 "주의" 가 상한에 막혀 마지막 문자가 "넉넉" 이 된다
    return s.sent.length >= DAY_CAP - 1 ? { kind: null, state: closed, observed: closed, info } : { kind, observed: s, info, state: { ...closed, sent: [...sent, nowMs] } };
  }
  if (!kind || (capped && kind !== 'pressure-critical')) return { kind: null, state: s, observed: s, info };
  if (kind === 'pressure-flap') info.flap = { n: seen.length, bad: nBad, spanMs: nowMs - seen[0][0] };
  const told = p === 2 && kind === 'pressure-critical' ? 'critical' : s.told ?? (kind === 'pressure-warn' || kind === 'pressure-flap' ? 'warn' : null);
  const state = { ...s, told, openedAt: s.openedAt ?? s.since ?? nowMs, low: swap != null ? { gb: swap, at: nowMs } : s.low, high: Math.max(s.high ?? 0, swap ?? 0), sent: [...s.sent, nowMs] };
  if (kind === 'pressure-critical') {
    info.again = s.told === 'critical';
    state.critSent = state.warnSent = nowMs;
    state.critFirst = info.again ? s.critFirst ?? s.critSent : nowMs;
    info.critFirst = state.critFirst;
  } else if (kind === 'pressure-warn' || kind === 'pressure-flap') {
    info.again = s.told === 'warn';
    state.warnSent = nowMs;
  }
  return { kind, observed: s, info, state };
}

/**
 * 읽기 실패 경보 — 압박·스왑 중 하나라도 30분 이어서 못 읽거나, 읽혔다 안 읽혔다 하며 최근 1시간의 절반 이상 못 읽으면 1통(이어지면 12시간마다).
 * 10분 이어서 다 읽히면 1통 뒤 초기화.
 * 하루 상한(DAY_CAP)은 압박·스왑 문자와 같이 센다(sent = 최근에 보낸 때). 상한 뒤 "못 읽음" 은 12시간 간격만, "다시 읽힘" 은 상한 한 통 전부터 생략
 *   (상한에 걸려 마지막으로 받은 문자가 "정상" 이 되지 않게).
 * state = { since: ms|null, okSince, sentAt: ms|null(알린 때), failSentAt: 마지막 "못 읽음"(초기화해도 남김), last: 마지막으로 다 읽힌 값, hist: [[ms, 못 읽음 0|1]…] }
 */
export function decideReadAlert(prev, mem, nowMs, { sent = [] } = {}) {
  const s = clampTimes({ since: null, okSince: null, sentAt: null, failSentAt: null, last: null, hist: [], ...prev }, ['since', 'okSince', 'sentAt', 'failSentAt'], nowMs);
  const recent = sent.filter((t) => t <= nowMs && nowMs - t < DAY_MS).length;
  const missing = unreadParts(mem, nowMs);
  s.hist = [...s.hist.filter(([t]) => t <= nowMs && nowMs - t <= WINDOW_MS), [nowMs, +!!missing.length]];
  if (!missing.length) {
    s.last = { at: nowMs, swap_used_gb: mem.swap_used_gb, pressure: mem.pressure, used_gb: mem.used_gb, total_gb: mem.total_gb };
    s.okSince = s.okSince ?? nowMs;
    const info = { since: s.since };
    if (s.sentAt == null) { const ok = { ...s, since: null }; return { kind: null, state: ok, observed: ok, info }; }
    if (nowMs - s.okSince < SUSTAIN_MS) return { kind: null, state: s, observed: s, info };
    const done = { ...s, since: null, sentAt: null, hist: [] };
    if (recent >= DAY_CAP - 1) return { kind: null, state: done, observed: done, info };
    return { kind: 'read-recover', state: done, observed: s, info };
  }
  s.okSince = null;
  s.since = s.since ?? nowMs;
  const i = s.hist.findIndex((h) => h[1]);
  const broken = s.hist.slice(i).some((h) => !h[1]);       // 중간에 읽힌 적이 있다 = 이어진 실패가 아님
  const bad = s.hist.filter((h) => h[1]).length;
  const flapping = broken && bad >= FLAP_MIN_BAD && bad / s.hist.length >= FLAP_SHARE;
  const due = (s.sentAt == null ? nowMs - s.since >= READ_FAIL_MS || flapping : nowMs - s.sentAt >= BLIND_REPEAT_MS)
    && (recent < DAY_CAP || s.failSentAt == null || nowMs - s.failSentAt >= BLIND_REPEAT_MS);
  const info = { since: s.since, last: s.last, missing };
  if (due && flapping) info.flap = { n: s.hist.length, bad, spanMs: nowMs - s.hist[0][0] };
  return { kind: due ? 'read-fail' : null, state: due ? { ...s, sentAt: nowMs, failSentAt: nowMs } : s, observed: s, info };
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
