// scripts/watch/tower-v4.mjs  M1-1212-E — tower 개편 4판 화면 (순수 함수 · IO 없음)
// 정본 = ledger/decision-tower-v4-20261212.md · 화면 명세 = specs/screens/tower.md "4판"
//
// 섹션: 머리(기준) · 문제(있을 때만) · Kyu 할 일 · 허브 큐 · 바뀐 순서 · CI 큐 · 보관함
// 모든 표 줄은 row() 를 거친다 — 한글 2칸 · 고정 폭 열 · 넘치면 … · 숫자 오른쪽 정렬.

import { displayWidth, padEndWidth, padStartWidth, truncateAnsiWidth, truncateWidth, wrapWidth } from './text-width.mjs';
import { fmtDuration, renderCiQueueLines, renderCiTodayLines, spinnerChar } from './ci-watch-render.mjs';
import { formatHubStuckReason } from './pipeline-view.mjs';
import { hubKo, moveText, rebuildOrders, splitIssued, traceOf } from './plan.mjs';
import { FILTERS, GROUPS, TAG_LEGEND, countOrigins, countsText, filterByOrigin, originFor, originOfChange, originText, tagOf, taskOrigins } from './origin.mjs';
import { OLD_DAYS } from './archive.mjs';

export const SECTIONS = ['head', 'problems', 'todo', 'hubs', 'changes', 'ci', 'archive'];
/** 문제가 0 이면 문제 섹션은 화면에도 커서 이동에도 없다. */
export const visibleSections = (m) => SECTIONS.filter((s) => s !== 'problems' || m.problems.length);
export const HUBS = ['m0', 'm1', 'm2', 'm3', 'r0'];
export const PICKUP_RED_SEC = 60;  // 허브가 비었는데 발부된 칩이 이보다 오래 남으면 빨강 (11-25 규칙)
export const HELD_MAX = 2;         // 오케 보유 칩은 허브당 2개 + `+N`
const TODO_MAX = 5;
const TODO_WAIT_MAX = 3;           // 조건 대기는 첫 화면에 3줄까지
const PROBLEMS_MAX = 3;
const CHANGES_MAX = 3;
const CHANGES_WINDOW_MS = 24 * 60 * 60_000;

const C = { reset: '\x1b[0m', bold: '\x1b[1m', dim: '\x1b[2m', red: '\x1b[31m', green: '\x1b[32m', yellow: '\x1b[33m', magenta: '\x1b[35m', cyan: '\x1b[36m' };
const BAND = '\x1b[44;97;1m';
const paint = (t, ...c) => { const codes = c.filter(Boolean).join(''); return codes ? codes + t + C.reset : t; };

export function fmtHM(iso) {
  const ms = typeof iso === 'number' ? iso : Date.parse(iso);
  if (!Number.isFinite(ms)) return '--:--';
  return new Date(ms).toLocaleTimeString('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' });
}
const fmtMD = (iso) => (Number.isFinite(Date.parse(iso)) ? new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' }).slice(5) : '--');

// ── 표 ───────────────────────────────────────────────────────────────────────

/** cells: [글, 폭, { right, c }] — 칸 사이 2칸. 열 시작 위치는 글 내용과 무관하게 항상 같다. */
export function row(cells, indent = 2) {
  return ' '.repeat(indent) + cells.map(([t, w, o = {}]) => {
    const s = truncateWidth(String(t ?? ''), w);
    return paint(o.right ? padStartWidth(s, w) : padEndWidth(s, w), o.c);
  }).join('  ');
}

function title(text, W, selected, right = '') {
  const r = right ? ` ${right} ─` : '';
  const left = truncateWidth(`─ ${text} `, W - 1 - displayWidth(r));
  const line = left + '─'.repeat(Math.max(0, W - 1 - displayWidth(left) - displayWidth(r))) + r;
  return paint(line, selected ? BAND : C.bold);
}

/** 출처 딱지 한 칸(요 · 리 · 재2 · 판 · ?). */
const TAG_W = 5;
const TAG_C = { kyu: C.cyan, review: C.green, rework: C.yellow, oke: C.magenta, unknown: C.dim };
const tagCell = (o) => [tagOf(o), TAG_W, { c: TAG_C[o.origin] }];

const para = (text, W, indent, ...c) => wrapWidth(text, Math.max(10, W - indent - 1)).map((l) => ' '.repeat(indent) + paint(l, ...c));

// ── 허브 모델 ────────────────────────────────────────────────────────────────

/** 예상 대비 색: 예상 넘으면 노랑 · 2배면 빨강. 예상이 없으면 러너 한도 60분 기준. */
export function elapsedLevel(elapsedMin, expectedMin) {
  if (elapsedMin == null) return '';
  if (expectedMin) return elapsedMin >= expectedMin * 2 ? 'red' : elapsedMin > expectedMin ? 'yellow' : '';
  return elapsedMin >= 60 ? 'red' : '';
}

/** 실제 모델 = claim note(`model=opus`) 우선 — all.json 은 허브 기본값을 싣던 버전이 있다. */
export const modelFromNote = (note) => note?.match(/\bmodel=([a-z0-9.-]+)/i)?.[1] || null;
export const expectedFromNote = (note) => Number(note?.match(/\bexpected_min=(\d+)/)?.[1]) || null;

/** 허브 하나의 └ 지금 줄 데이터. 실행 중이 아니면 null. */
export function buildRunning({ h = null, fb = null, claim = null, queue = null, report = null, nowMs }) {
  const id = h?.current || fb?.id;
  if (!id) return null;
  const note = claim?.note || '';
  const startMs = Date.parse((h?.current && h.started_at) || claim?.at || fb?.startedAt);
  const elapsedMin = Number.isFinite(startMs) ? Math.max(0, Math.floor((nowMs - startMs) / 60_000)) : null;
  const expectedMin = (h?.current && h.expected_min) || expectedFromNote(note) || queue?.expectedMin || null;
  let state = '작업 중';
  let level = '';
  let reason = '';
  const stuck = h?.current ? formatHubStuckReason({ stuck: h.stuck || null, awake_s: h.awake_s ?? null, slept_s: h.slept_s ?? null, totalMin: elapsedMin }) : null;
  if (stuck?.kind === 'stuck_unresolved') { state = '멈춤 — 확인 필요'; level = 'red'; reason = stuck.text; }
  else if (stuck?.kind === 'stuck_resolved') { state = '멈췄다 이어가는 중'; level = 'yellow'; reason = stuck.text; }
  else if (claim?.state === 'question') { state = '질문 있음'; level = 'yellow'; }
  else if (!h?.current && fb?.isStale) { state = '끝남 · 정리 기다림'; level = 'yellow'; }
  else if (report && !report.reportExists) { state = `리포트 기다림 ${report.waitMin}분`; level = report.waitMin >= 5 ? 'red' : 'yellow'; }
  else if (stuck?.kind === 'sleep_only') reason = stuck.text;
  return { id, title: queue?.title || '', simCase: queue?.simCase || null, startMs: Number.isFinite(startMs) ? startMs : null, elapsedMin, expectedMin, model: modelFromNote(note) || h?.model || '?', state, level, reason, extra: fb?.extraCount || 0 };
}

/**
 * plan + 큐 → 허브별 실행 순서.
 * @param running  { [hub]: buildRunning() }   @param issued { [hub]: [{id,title,ageSec,expectedMin}] } 러너가 집는 순서
 * @param queueIds Set  queue/ 에 파일이 있는 모든 ID (끝난 것 포함 — held 자동 전환용)
 */
export function buildHubs({ plan, running = {}, issued = {}, queueIds = new Set(), waitStats = {}, nowMs }) {
  const { held, issuedMeta } = splitIssued(plan, queueIds);
  const mk = (hub) => {
    const run = running[hub] || null;
    if (run) { run.trace = traceOf(plan.changes, run, nowMs); run.origin = issuedMeta.get(run.id)?.origin ?? null; }
    const iss = (issued[hub] || []).map((x) => {
      const m = issuedMeta.get(x.id);
      const it = { ...x, title: m?.title || x.title || '', urgentAt: m?.urgent_at || null, expectedMin: x.expectedMin || m?.expected_min || null, quote: m?.kyu_quote || '', origin: m?.origin ?? null };
      it.trace = traceOf(plan.changes, it, nowMs);
      it.stuck = !run && x.ageSec > PICKUP_RED_SEC;
      return it;
    });
    const hd = held.filter((h) => h.hub === hub).map((h) => ({ ...h, isHeld: true, trace: traceOf(plan.changes, h, nowMs) }));
    return { hub, running: run, issued: iss, held: hd, avgMin: waitStats[hub]?.avgMin ?? null };
  };
  return [...HUBS, 'oke', 'unassigned'].map(mk);
}

// `n번째` = 대기 줄에서의 순서 (└ 지금 은 세지 않음)
const orderNames = (h) => [...h.issued.map((x) => x.id), ...h.held.map((x) => x.title)].filter(Boolean);

// ── 칩 ───────────────────────────────────────────────────────────────────────

const traceTxt = (t) => (t ? ` ${t.mark}${fmtHM(t.atMs)}` : '');
const urgentTxt = (iso) => (iso ? ` !${fmtHM(iso)}` : '');
const waitTxt = (w) => (w ? ` ⟵ ${w}` : '');

function issuedChip(x, maxW, o) {
  const tag = tagOf(o);
  const tail = `${x.ageSec != null ? ` ${Math.floor(x.ageSec / 60)}분` : ''}${urgentTxt(x.urgentAt)}${traceTxt(x.trace)}`;
  const room = Math.min(24, maxW - displayWidth(x.id + tail + tag) - 4);
  const name = room >= 6 && x.title ? ` ${truncateWidth(x.title, room)}` : '';
  return { pre: '[', tag, tagC: TAG_C[o.origin], t: `[${tag} ${x.id}${name}${tail}]`, c: x.stuck || x.urgentAt ? C.red : C.yellow };
}

const MET_TXT = '풀림 — 발부할 차례';

// ── 손 기록 표시 (M2-1213-AA) ────────────────────────────────────────────────
// m.hand = { ageMin, hidden } — 오케가 손으로 적은 plan.json 의 나이. 낡으면 내용은 이미 비어 있고 한 줄만 보인다.
const handTag = (m) => (m.hand ? (m.hand.ageMin == null ? '손 기록 · 나이 모름' : `손 기록 · ${m.hand.ageMin}분 전`) : '');
const staleLine = (m, what, indent = 2) => paint(`${' '.repeat(indent)}${what}: 낡아서 숨김 — 오케에게 물어볼 것 (${handTag(m)})`, C.yellow);

const KIND_TXT = { human: '사람 조건', text: '글 조건' };
/** 보유가 기다리는 것 — 기계가 푼 상태가 있으면 그 상태, 사람·글 조건은 적힌 글 그대로. */
export function waitOf(x) {
  if (!x.cond || x.cond.state === 'none') return x.waiting_for || '';
  const { state, label, estimated } = x.cond;
  if (KIND_TXT[state] && /^(사람|글) 조건$/.test(label)) return `${KIND_TXT[state]}: ${x.waiting_for || (x.waiting_on || []).map((c) => c.human).filter(Boolean).join(' · ')}`;
  return `${label}${estimated ? ' (추정)' : ''}`;
}
const metTxt = (x) => (x.cond?.estimated ? '풀림(추정) — 발부할 차례' : MET_TXT);

/** 추정으로 푼 것은 원래 글도 같이 — 추정이 틀렸는지 읽는 사람이 알 수 있게. */
const metWhy = (x) => [x.cond?.label, (!x.cond?.label || x.cond.estimated) && x.waiting_for && (x.cond?.label ? `원래 글: ${x.waiting_for}` : x.waiting_for)].filter(Boolean).join(' · ');

/** 기다리던 것이 끝난 보유 — 허브 칩에서 빼서 맨 위에 따로. */
function metLines(m, W) {
  const met = m.hubs.flatMap((h) => h.held.filter((x) => x.met).map((x) => ({ hub: h.hub, x })));
  if (!met.length) return [];
  const flex = W - 1 - 2 - 9 - 24 - 4;
  const tw = Math.floor(flex * 0.55);
  return met.map(({ hub, x }) => row([[LABEL[hub] || hub, 9, { c: C.bold }], [metTxt(x), 24, { c: C.green }], [x.title, tw], [metWhy(x), flex - tw, { c: C.dim }]]));
}

/** 보유 N = 풀림 a · 기다림 b · 확인 불가 c · 사람 조건 d · 글 조건 e */
function heldSummary(m) {
  const held = m.hubs.flatMap((h) => h.held);
  const n = (s) => held.filter((x) => (s === 'met' ? x.met : !x.met && (x.cond?.state || 'none') === s)).length;
  const parts = [['met', '풀림'], ['pending', '기다림'], ['unknown', '확인 불가'], ['human', '사람 조건'], ['text', '글 조건'], ['none', '조건 없음']].map(([s, t]) => [t, n(s)]).filter(([, c]) => c);
  return paint(`  보유 ${held.length}${parts.length ? ` = ${parts.map(([t, c]) => `${t} ${c}`).join(' · ')}` : ''}  (${handTag(m)})`, C.dim);
}

/** 오케 보유(발부 전) — 점선 테두리 ┊◌ … ┊. 기다리는 것은 줄이지 않는다. */
function heldChip(x, maxW, o) {
  const tag = tagOf(o);
  const tail = `${urgentTxt(x.urgent_at)}${traceTxt(x.trace)}`;
  const wait = waitTxt(waitOf(x));
  const room = Math.max(12, Math.min(34, maxW - displayWidth(wait + tail + tag) - 6));
  return { pre: '┊◌ ', tag, tagC: TAG_C[o.origin], t: `┊◌ ${tag} ${truncateWidth(x.title, room)}${tail}${wait}┊`, c: x.urgent_at ? C.red : C.dim };
}

/** 칩을 폭 w 안에서 이어 붙이고 넘치면 다음 줄. 칩 하나가 한 줄보다 길면 그 칩만 줄바꿈. */
function flow(chips, w) {
  const lines = [];
  let cur = '';
  let curW = 0;
  // 딱지만 제 색으로 — 폭은 글 그대로라 줄바꿈 계산에 영향이 없다
  const draw = ({ t, c, pre, tag, tagC }) => (tag ? paint(pre, c) + paint(tag, tagC) + paint(t.slice(pre.length + tag.length), c) : paint(t, c));
  for (const chip of chips) {
    const { t, c } = chip;
    const cw = displayWidth(t);
    if (curW && curW + 1 + cw > w) { lines.push(cur); cur = ''; curW = 0; }
    if (cw > w) { lines.push(...wrapWidth(t, w).map((l) => paint(l, c))); continue; }
    cur += (curW ? ' ' : '') + draw(chip);
    curW += (curW ? 1 : 0) + cw;
  }
  if (curW) lines.push(cur);
  return lines;
}

const LABEL_W = 9;                 // '오케 직접'
const BODY_X = 2 + LABEL_W + 2;    // 허브 줄 본문 시작 열
const AVG_W = 8;                   // '평균대기'
export const LABEL = { oke: '오케 직접', unassigned: '미배정' };

function runCells(r, W, frame, o) {
  const fixed = BODY_X + 6 + 1 + TAG_W + 10 + 13 + 6 + 18 + 2 * 7; // 칸 폭 합 + 칸 사이 2칸 × 7
  const lv = elapsedLevel(r.elapsedMin, r.expectedMin);
  const time = `${padStartWidth(String(r.elapsedMin ?? '?'), 3)} / ${padStartWidth(String(r.expectedMin ?? '?'), 3)}분`;
  const tw = Math.max(10, W - 1 - fixed);
  const tr = traceTxt(r.trace);
  return row([
    ['└ 지금', 6, { c: C.green }], [spinnerChar(frame), 1, { c: C.green }], tagCell(o), [r.id, 10, { c: C.bold }],
    [`${truncateWidth(r.title, tw - displayWidth(tr))}${tr}`, tw],
    [time, 13, { right: true, c: lv && C[lv] }], [r.model, 6], [r.state, 18, { c: r.level && C[r.level] }],
  ], BODY_X);
}

function hubLines(m, h, W, frame, { full = false } = {}) {
  const bodyW = W - 1 - BODY_X - 2 - AVG_W;
  const label = row([[LABEL[h.hub] || h.hub, LABEL_W, { c: C.bold }]]);
  const waiting = h.held.filter((x) => !x.met); // 풀린 것은 metLines 가 맨 위에 따로 보인다
  const held = full ? waiting : waiting.slice(0, HELD_MAX);
  const chips = [...h.issued.map((x) => issuedChip(x, bodyW, originFor(m, x))), ...held.map((x) => heldChip(x, bodyW, originFor(m, x)))];
  if (waiting.length > held.length) chips.push({ t: `+${waiting.length - held.length}`, c: C.dim });
  if (h.hiddenN) chips.push({ t: `가림 ${h.hiddenN}`, c: C.dim });
  const body = chips.length ? flow(chips, bodyW) : [paint('—', C.dim)];
  const avg = HUBS.includes(h.hub) ? padStartWidth(h.avgMin != null ? fmtDuration(h.avgMin) : '-', AVG_W) : '';
  const out = body.map((b, i) => (i === 0
    ? `${label}  ${padEndWidth(b, bodyW)}  ${paint(avg, C.dim)}`
    : ' '.repeat(BODY_X) + b));
  if (h.runHidden) out.push(`${' '.repeat(BODY_X)}${paint(`└ 지금 ${h.running.id} 하는 중 — 거르기로 가림`, C.dim)}`);
  else if (h.running) {
    out.push(runCells(h.running, W, frame, originFor(m, h.running)));
    if (h.running.reason) out.push(...para(`이유: ${h.running.reason}`, W, BODY_X + 2, h.running.level ? C[h.running.level] : C.dim));
  }
  if (h.issued.some((x) => x.stuck)) out.push(' '.repeat(BODY_X) + paint(`■ ${h.hub} 비어 있는데 ${PICKUP_RED_SEC}초 넘게 안 가져감 — 러너 확인`, C.red));
  return out;
}

// ── 섹션(첫 화면) ────────────────────────────────────────────────────────────

const todoIcon = (t) => `${t.wait ? '◇' : '◆'}${t.kind}`;
/** `[대기 · …]` 꼬리표는 "⟵" 칸으로 옮겨 보이므로 제목에서 뺀다. */
export const todoName = (t) => (t.wait ? t.title.replace(/^\s*\[대기[^\]]*\]\s*/, '') : t.title);

/** 아는 수 + 모르는 이유들 → `7` · `7+?` · `?`. 모르는 것을 0 이라고 쓰지 않는다. */
const countTxt = (n, unknown) => (unknown.length ? (n ? `${n}+?` : '?') : String(n));

/** 머리 숫자 — 화면과 내보내기(tower-export.mjs)가 함께 쓰는 하나. { n, unknown: 이유[], text } */
export function headCounts(m) {
  const mk = (n, ...why) => { const unknown = why.filter(Boolean); return { n, unknown, text: countTxt(n, unknown) }; };
  const hidden = m.hand?.hidden ? `손 기록이 낡아서 숨김(${handTag(m)})` : null;
  const todo = m.plan.kyu_todo;
  return {
    running: mk(m.hubs.filter((h) => h.running).length, m.runUnknown),
    held: mk(m.hubs.reduce((s, h) => s + h.held.length, 0), hidden),
    todoNow: mk(todo.filter((t) => !t.wait).length, m.todoPrUnknown && `머지된 PR 의 확인 항목: ${m.todoPrUnknown}`, hidden, m.todoEventsUnknown),
    todoWait: mk(todo.filter((t) => t.wait).length, m.todoPrUnknown && `머지된 PR 의 확인 항목: ${m.todoPrUnknown}`, hidden),
    problems: mk(m.problems.length, m.ghUnknown && `CI · main CI 문제: GitHub 확인 불가(${m.ghUnknown})`),
  };
}

/** 거르기 상태 한 줄 — 꺼져 있으면 null. */
const filterText = (f) => (f ? `${GROUPS[f]}만 보는 중 (출처를 모르는 것도 가림) — o 로 바꾸기` : null);

/** 일감 N = 정규 a(…) · 파생 b(…). 못 센 것이 있으면 그것도 적는다. */
function originLines(m, W, f) {
  const n = headCounts(m);
  const miss = [n.running.unknown.length && '도는 일감 모름', n.held.unknown.length && '오케 보유 모름'].filter(Boolean);
  const c = countOrigins(taskOrigins(m));
  return [...para(`일감 ${c.total}${miss.length ? '+?' : ''} = ${countsText(c)}${miss.length ? ` · ${miss.join(' · ')}` : ''}${f ? '' : ' — o 로 거르기'}`, W, 2),
    ...(f ? para(filterText(f), W, 2, C.yellow) : [])];
}

function headLines(m, W, f = null) {
  const n = headCounts(m);
  const num = (x, c) => (x.unknown.length ? C.yellow : x.n ? c : C.dim);
  const parts = [
    paint(`tower v${m.version}`, C.bold), m.timeHM,
    paint(`●진행 ${n.running.text}`, num(n.running, C.green)), paint(`◌오케 보유 ${n.held.text}`, num(n.held, C.cyan)),
    paint(`◆Kyu 할 일 ${n.todoNow.text}`, num(n.todoNow, C.yellow)), paint(`■문제 ${n.problems.text}`, m.problems.length ? C.red : num(n.problems)), m.runnerStr,
  ];
  for (const d of m.deviceLines || []) parts.push(paint(d.text, d.stale ? C.red : C.dim)); // M2-1212-I: "R0 = iMac 1분 전 · 메모리 …"
  if (m.planStaleMin != null) parts.push(paint(`계획 갱신 안 됨 ${m.planStaleMin}분`, C.yellow));
  const src = paint(m.sourceLine, m.sourceWarn ? C.yellow : C.dim);
  // 넘치는 조각은 자르지 않고 다음 줄로 — 막힘·계획 낡음 표시가 좁은 화면에서 사라지지 않게
  const lines = [];
  for (const p of [...parts, src]) {
    const last = lines.length - 1;
    if (last >= 0 && displayWidth(`${lines[last]}  ${p}`) < W) lines[last] += `  ${p}`;
    else lines.push(last >= 0 ? `  ${p}` : p);
  }
  if (m.versionNote) lines.push(`  ${m.versionNote.trim()}`);
  // M1-1212-H: Air 메모리 한 줄 — 노랑 = 압박 warn · 스왑 0.5GB+ · 읽기 실패 / 빨강 = 압박 critical (사용량은 색에 영향 없음)
  if (m.mem) lines.push(paint(`  ${m.mem.text}`, m.mem.level === 'critical' ? C.red : m.mem.level === 'warn' ? C.yellow : C.dim));
  return [...lines, ...originLines(m, W, f)];
}

function basisLine(m) {
  const b = m.plan.basis;
  if (m.hand?.hidden) return `  기준: 낡아서 숨김 — 오케에게 물어볼 것 (${handTag(m)})`;
  if (!b) return `  기준: (오케 계획 없음 — ledger/plan.json)`;
  return `  기준${m.hand ? `(${handTag(m)})` : ''}: ${b.text} — Kyu ${fmtMD(b.at)} ${fmtHM(b.at)} "${b.kyu_quote}"`;
}

const problemWhatW = (W) => W - 1 - 2 - 2 - 14 - 11 - 7 - 2 * 4;

/** 문제 표 한 줄 — 무엇 · 어디 · 언제 · 풀 사람. 상세(wrap)는 긴 "무엇" 을 아랫줄로 잇는다. */
function problemRows(p, W, { wrap = false } = {}) {
  const ww = problemWhatW(W);
  const what = wrap ? wrapWidth(p.msg, ww) : [p.msg];
  const when = p.atMs ? `${fmtMD(new Date(p.atMs).toISOString())} ${fmtHM(p.atMs)}` : '지금';
  const c = p.level === 'yellow' ? C.yellow : C.red;
  return what.map((t, i) => row(i ? [['', 2], [t, ww]] : [['■', 2, { c }], [t, ww], [p.where || '-', 14], [when, 11], [p.who || '오케', 7]]));
}

function problemLines(m, W) {
  const out = m.problems.slice(0, PROBLEMS_MAX).flatMap((p) => problemRows(p, W));
  if (m.problems.length > PROBLEMS_MAX) out.push(paint(`  +${m.problems.length - PROBLEMS_MAX}  (Enter 로 모두 보기)`, C.dim));
  return out;
}

/** 계산이 못 본 부분을 "없음" 으로 보이지 않게. */
function todoNotes(m) {
  return [
    ...(m.todoPrUnknown ? [paint(`  머지된 PR 의 확인 항목: ${m.todoPrUnknown}`, C.yellow)] : []),
    ...(m.todoEventsUnknown ? [paint(`  ${m.todoEventsUnknown}`, C.yellow)] : []),
    ...(m.hand?.hidden ? [staleLine(m, '오케가 손으로 적은 할 일')] : []),
  ];
}

/** 제목 옆 — (지금 할 수 있는 것) · 조건 대기 N · 계산 a · 손 기록 b(N분 전) */
function todoTitle(m) {
  const hand = m.plan.kyu_todo.filter((t) => t.src === '손 기록').length;
  const calc = m.plan.kyu_todo.filter((t) => t.src === '계산').length;
  const n = headCounts(m);
  const wait = n.todoWait.n || n.todoWait.unknown.length ? ` · 조건 대기 ${n.todoWait.text}` : '';
  return `Kyu 할 일 (${n.todoNow.text})${wait}${m.hand ? ` · 계산 ${countTxt(calc, m.todoPrUnknown ? [1] : [])}${hand ? ` · ${handTag(m).replace('손 기록', `손 기록 ${hand}`)}` : ''}` : ''}`;
}

function todoLines(m, W) {
  const list = m.plan.kyu_todo;
  const notes = todoNotes(m);
  if (!list.length) return notes.length ? [paint('  지금 할 수 있는 일: 모름', C.yellow), ...notes] : [paint('  없음 — Kyu 가 막고 있는 일 없음', C.dim)];
  const now = list.filter((t) => !t.wait);
  const wait = list.filter((t) => t.wait);
  const flex = W - 1 - 2 - 6 - 4;
  const tw = Math.floor(flex * 0.45);
  const line = (t) => row([[todoIcon(t), 6, { c: t.wait ? C.dim : C.yellow }], [`${t.src === '손 기록' ? '(손 기록) ' : ''}${todoName(t)}`, tw], [t.wait ? `⟵ ${t.wait}` : t.how || t.what || '', flex - tw, { c: C.dim }]]);
  const more = (n) => (n > 0 ? [paint(`  +${n}  (Enter 로 모두 보기)`, C.dim)] : []);
  const out = [...now.slice(0, TODO_MAX).map(line), ...more(now.length - TODO_MAX)];
  if (!now.length) out.push(paint(`  지금 할 수 있는 일: ${headCounts(m).todoNow.unknown.length ? '모름' : '없음'}`, headCounts(m).todoNow.unknown.length ? C.yellow : C.dim));
  if (wait.length) out.push(paint(`  조건 대기 ${headCounts(m).todoWait.text} — 아직 안 해도 됨 (맨 위 숫자에 안 셈)`, C.dim), ...wait.slice(0, TODO_WAIT_MAX).map(line), ...more(wait.length - TODO_WAIT_MAX));
  return [...out, ...notes];
}

/** 변경의 일감 이름 — ID 면 쉬운 이름을 붙인다. */
const itemName = (m, item) => (m.titles?.get(item) ? `${item} ${m.titles.get(item)}` : item);

export const recentChanges = (m) => m.plan.changes.filter((c) => m.nowMs - Date.parse(c.at) < CHANGES_WINDOW_MS)
  .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

/** 손으로 적은 줄이 몇 개 섞였나 — 나머지는 queue 커밋에서 계산. */
export function changesTag(m) {
  if (!m.hand) return '';
  if (m.hand.hidden) return ' · 발부만 계산 · 손으로 적은 순서 이동은 낡아서 숨김';
  const hand = recentChanges(m).filter((c) => !c.auto).length;
  return hand ? ` · ${handTag(m).replace('손 기록', `손 기록 ${hand}`)}` : '';
}

function changeLines(m, W) {
  const list = recentChanges(m);
  const flex = W - 1 - 2 - 5 - 6 - TAG_W - 20 - 10;
  const iw = Math.floor(flex * 0.5);
  const out = list.slice(0, CHANGES_MAX).map((c) => row([
    [fmtHM(c.at), 5, { c: C.dim }], [hubKo(c.hub), 6, { c: C.bold }], tagCell(originOfChange(m, c)), [itemName(m, c.item), iw], [moveText(c), 20, { c: C.cyan }],
    [c.kyu_quote ? `"${c.kyu_quote}"` : '', flex - iw, { c: C.dim }],
  ]));
  if (list.length > CHANGES_MAX) out.push(paint(`  +${list.length - CHANGES_MAX}  (Enter 로 모두 보기)`, C.dim));
  return out;
}

const hubTitle = (m) => `허브 큐 (${m.hubs.filter((h) => HUBS.includes(h.hub)).map((h) => `${h.hub} ${h.issued.length}`).join(' · ')})`;

function archiveTitle(m) {
  const by = {};
  for (const r of m.archive.rows) by[r.priority] = (by[r.priority] || 0) + 1;
  const star = m.archive.rows.find((r) => r.star != null);
  const p = Object.entries(by).sort().map(([k, v]) => `${k} ${v}`).join(' · ');
  return `보관함 — 오케가 아직 안 꺼낸 요구 ${m.archive.rows.length}건${p ? ` (${p})` : ''}${star ? ` · ★다음 후보 ${star.id}` : ''}`;
}

/** 첫 화면. sel = 선택한 섹션 key. H = 화면 높이(0 = 제한 없음) — 넘치면 CI 큐를 1줄로 접는다. */
export function renderMain(m, { W = 120, H = 0, sel = null, frame = 0, footer = '', notice = '', origin = null } = {}) {
  const v = filterByOrigin(m, origin); // 허브 줄 · 바뀐 순서만 거른다. 건수는 언제나 전체(m)
  const build = (ciFolded, runnerLines = true) => {
    const ci = renderCiQueueLines({ ...m.ciData, spinnerFrame: frame, terminalWidth: W, runnerLines });
    if (m.ciUnknown) ci.splice(0, ci.length, '─ CI 큐 (모름) ', paint(`  GitHub 조회 실패로 대기열을 모름(${m.ciUnknown}) — r 로 새로`, C.yellow));
    const ciTitle = ci[0].replace(/\x1b\[[0-9;]*m/g, '').replace(/^─ /, '').replace(/ ─+$/, '');
    const ch = changeLines(v, W);
    const all = recentChanges(m).length;
    const lines = [...headLines(m, W, origin)];
    const basis = padEndWidth(truncateWidth(basisLine(m), W - 1), W - 1);
    lines.push(sel === 'head' ? paint(basis, BAND) : paint(basis, C.dim));
    if (m.problems.length) lines.push(title(`문제 (${m.problems.length})`, W, sel === 'problems'), ...problemLines(m, W));
    lines.push(title(todoTitle(m), W, sel === 'todo'), ...todoLines(m, W));
    lines.push(title(hubTitle(m), W, sel === 'hubs', '평균대기'), ...(m.hand ? [m.hand.hidden ? staleLine(m, '오케 보유') : heldSummary(m)] : []), ...metLines(v, W), ...v.hubs.flatMap((h) => hubLines(v, h, W, frame)));
    lines.push(title(all ? `바뀐 순서 (${origin ? `${recentChanges(v).length}/` : ''}${all})${changesTag(m)}` : '바뀐 순서 (하루 안에 움직인 일감 없음)', W, sel === 'changes'), ...ch);
    lines.push(title(ciTitle, W, sel === 'ci'), ...(ciFolded ? [] : ci.slice(1)));
    lines.push(title(archiveTitle(m), W, sel === 'archive'));
    if (notice) lines.push(paint(`  ${notice}`, C.green));
    if (footer) lines.push(footer);
    return lines.map((l) => truncateAnsiWidth(l, W - 1));
  };
  const full = build(false);
  if (!(H > 0 && full.length > H)) return full;
  const noRunners = build(false, false); // 좁으면 러너 줄부터 뺀다 — 표의 기계 칸은 남는다
  return noRunners.length > H ? build(true) : noRunners;
}

// ── 상세 화면 ────────────────────────────────────────────────────────────────

const field = (name, text, W, c = '') => {
  const ls = wrapWidth(text || '—', W - 1 - 18);
  return ls.map((l, i) => `      ${paint(padEndWidth(i ? '' : name, 10), C.dim)}  ${paint(l, c)}`);
};

/** 오케 계획을 올린 시각 = 커밋 시각. 손으로 적은 updated_at 은 미래일 수 있어 커밋을 모를 때만 쓴다. */
export const planAtOf = (m) => m.planAt || m.plan.updated_at || null;

function headDetail(m, W) {
  const b = m.plan.basis;
  const out = [title(`지금 기준${m.hand ? ` (${handTag(m)})` : ''}`, W, true)];
  if (m.hand?.hidden) out.push(staleLine(m, '기준'));
  else if (b) out.push(...para(b.text, W, 2), ...para(`Kyu ${fmtMD(b.at)} ${fmtHM(b.at)} "${b.kyu_quote}"`, W, 2, C.dim), paint(`  오케 계획 갱신 ${fmtMD(planAtOf(m))} ${fmtHM(planAtOf(m))}`, C.dim));
  else out.push('  오케 계획 없음 (ledger/plan.json)');
  if (m.planStaleMin != null) out.push(paint(`  마지막 발부(${fmtMD(m.queueAt)} ${fmtHM(m.queueAt)}) 뒤로 계획을 안 고침 — ${m.planStaleMin}분째`, C.yellow));
  return out;
}

function problemsDetail(m, W) {
  const out = [title(`문제 (${m.problems.length})`, W, true)];
  if (!m.problems.length) return [...out, paint('  없음', C.dim)];
  const ww = problemWhatW(W);
  out.push(row([['', 2], ['무엇', ww, { c: C.dim }], ['어디', 14, { c: C.dim }], ['언제(WIB)', 11, { c: C.dim }], ['풀 사람', 7, { c: C.dim }]]));
  return [...out, ...m.problems.flatMap((p) => problemRows(p, W, { wrap: true }))];
}

function todoDetail(m, W) {
  const out = [title(`${todoTitle(m)} — 지금 할 수 있는 것부터`, W, true), ...todoNotes(m)];
  m.plan.kyu_todo.forEach((t, i) => {
    out.push('', row([[String(i + 1), 2, { right: true }], [todoIcon(t), 6, { c: t.wait ? C.dim : C.yellow }], [todoName(t), W - 1 - 2 - 12, { c: C.bold }]]));
    out.push(...field('언제', t.wait ? `조건 대기 ⟵ ${t.wait}` : '지금 할 수 있음', W, t.wait ? '' : C.green));
    if (t.src) out.push(...field('출처', t.src === '손 기록' ? handTag(m) || t.src : '계산 (PR 본문 · kyu-events.jsonl)', W));
    out.push(...field('무엇을', t.what, W));
    if (t.status) out.push(...field('결과·상태', t.status, W));
    out.push(...field('할 일', t.how, W));
    if (t.req_ids?.length) out.push(...field('요구', t.req_ids.join(' '), W));
    out.push(...field('Kyu 원문', t.kyu_quote ? `"${t.kyu_quote}"` : '—', W));
  });
  if (!m.plan.kyu_todo.length && !todoNotes(m).length) out.push('  없음');
  return out;
}

function hubsDetail(all, W, frame, f) {
  const m = filterByOrigin(all, f);
  const from = (x) => field('출처', originText(originFor(m, x)), W);
  const out = [title(`${hubTitle(all)} — 실행 순서 전부`, W, true), ...originLines(all, W, f), ...para(TAG_LEGEND, W, 2, C.dim), ...(m.hand ? [m.hand.hidden ? staleLine(all, '오케 보유') : heldSummary(all)] : [])];
  const flex = W - 1 - 2 - 2 - 9 - 12 - 8 - 8;
  for (const h of m.hubs) {
    out.push('', paint(`  ${LABEL[h.hub] || h.hub}`, C.bold));
    if (h.hiddenN) out.push(paint(`      거르기로 가림 ${h.hiddenN}`, C.dim));
    if (h.runHidden) out.push(paint(`      └ 지금 ${h.running.id} 하는 중 — 거르기로 가림`, C.dim));
    else if (!h.running && !h.issued.length && !h.held.length && !h.hiddenN) { out.push(paint('      비어 있음', C.dim)); continue; }
    if (h.running && !h.runHidden) out.push(runCells(h.running, W, frame, originFor(m, h.running)), ...from(h.running));
    if (h.running?.simCase && !h.runHidden) out.push(...field('설계심', `케이스 ${h.running.simCase}`, W));
    let n = 0;
    const line = (mark, id, name, exp, c) => row([[String(++n), 2, { right: true }], [mark, 9, { c }], [id, 12], [name, flex], [exp ? `${exp}분` : '?분', 8, { right: true, c: C.dim }]]);
    for (const x of h.issued) {
      out.push(line('[ ]발부', x.id, `${x.title}${urgentTxt(x.urgentAt)}${traceTxt(x.trace)}`, x.expectedMin, x.stuck ? C.red : C.yellow), ...from(x));
      if (x.simCase) out.push(...field('설계심', `케이스 ${x.simCase}`, W));
      if (x.quote) out.push(...field('Kyu 원문', `"${x.quote}"`, W));
    }
    for (const x of h.held) {
      out.push(line('◌ 보유', x.id || '—', `${x.title}${urgentTxt(x.urgent_at)}${traceTxt(x.trace)}`, x.expected_min, C.cyan), ...from(x));
      if (x.waiting_for) out.push(...field('기다림', `⟵ ${x.waiting_for}`, W));
      if (x.cond && x.cond.state !== 'none') out.push(...field('지금', `${x.met ? `${metTxt(x)} · ` : ''}${x.cond.label}${x.cond.estimated ? ' (글에서 추정)' : ''}`, W, x.met ? C.green : ''));
      else if (x.met) out.push(...field('', MET_TXT, W, C.green));
      if (x.req_ids.length) out.push(...field('요구', x.req_ids.join(' '), W));
      if (x.kyu_quote) out.push(...field('Kyu 원문', `"${x.kyu_quote}"`, W));
    }
  }
  return out;
}

/** 바뀐 순서의 묶음별 전/후 — 상세 화면과 내보내기가 함께 쓴다. */
export function changeGroups(m) {
  const now = Object.fromEntries(m.hubs.map((h) => [h.hub, orderNames(h)]));
  // 제목으로 적힌 변경도 발부된 뒤에는 허브 줄에 ID 로 있으므로 같은 일감으로 잇는다.
  const ids = new Map(m.plan.held.filter((h) => h.id && now[h.hub]?.includes(h.id)).map((h) => [h.title, h.id]));
  const nameOf = (c) => ids.get(c.item) || c.item;
  return { nameOf, groups: rebuildOrders(recentChanges(m), now, nameOf) };
}

function changesDetail(m, W, frame, f) {
  const list = recentChanges(m);
  const out = [title(`바뀐 순서 (${list.length}) — 변경마다 전 / 후`, W, true), ...para(countsText(countOrigins(list.map((c) => originOfChange(m, c)))), W, 2), ...(f ? para(filterText(f), W, 2, C.yellow) : [])];
  if (!list.length) out.push('  하루 안에 움직인 일감 없음');
  const half = Math.floor((W - 1 - 2 - 6 - 3 - 8) / 2);
  const { nameOf, groups } = changeGroups(m);
  for (const g of groups) {
    const shown = g.changes.filter((c) => !f || originOfChange(m, c).group === f);
    if (!shown.length) continue;
    out.push('', paint(`  ${fmtHM(g.at)}`, C.bold));
    const quotes = [...new Set(shown.map((c) => c.kyu_quote).filter(Boolean))];
    for (const q of quotes) out.push(...para(`Kyu "${q}"`, W, 4, C.dim));
    for (const c of shown) out.push(...para(`${hubKo(c.hub)} · [${originText(originOfChange(m, c))}] · ${itemName(m, c.item)} · ${moveText(c)}`, W, 4, C.cyan));
    out.push(row([['', 6], ['', 3], ['전 순서', half, { c: C.dim }], ['후 순서', half, { c: C.dim }]]));
    const moved = new Set(g.changes.map(nameOf));
    for (const h of g.hubs) {
      const len = Math.max(g.before[h].length, g.after[h].length);
      for (let i = 0; i < len; i++) {
        const b = g.before[h][i]; const a = g.after[h][i];
        out.push(row([[i ? '' : hubKo(h), 6, { c: C.bold }], [String(i + 1), 3, { right: true }], [b ? itemName(m, b) : '', half, { c: moved.has(b) && C.yellow }], [a ? itemName(m, a) : '', half, { c: moved.has(a) && C.green }]]));
      }
    }
    out.push(paint(`    결과: 움직인 칩 ${g.moved} · 새 칩 ${g.added}`, C.dim));
  }
  return out;
}

const ciDetail = (m, W, frame) => {
  const d = { ...m.ciData, spinnerFrame: frame, terminalWidth: W };
  if (m.ciUnknown) return [title('CI 큐 (모름)', W, true), paint(`  GitHub 조회 실패로 대기열과 오늘 통계를 모름(${m.ciUnknown}) — r 로 새로`, C.yellow)];
  if (m.ciLogLeak) return [...renderCiQueueLines(d), paint('  오늘 통계: CI 기록이 빠져서 숨김', C.yellow)];
  return [...renderCiQueueLines(d), ...renderCiTodayLines(d)];
};

// 보관함 -----------------------------------------------------------------------

export function archiveTabs(m) { return ['전체', ...m.archive.cats.map((c) => c.name)]; }

export function archiveRows(m, tab = 0) {
  const name = archiveTabs(m)[tab];
  return tab > 0 && name ? m.archive.rows.filter((r) => r.cat === name) : m.archive.rows;
}

/** 보관함 표 열 폭 — 폭 112/130/160 에서 줄마다 열 시작이 같다. */
function archiveCells(r, W) {
  const flex = W - 1 - 2 - (3 + 5 + 3 + 5 + 5 + 4 + 9 + 9) - 2 * 9;
  const tw = Math.floor(flex * 0.65);
  const head = !r;
  return [
    [head ? '★' : r.star != null ? `★${r.star}` : '', 3, { c: head ? '' : C.yellow }],
    [head ? '요구' : r.id, 5], [head ? 'P' : r.priority, 3, { c: !head && r.priority === 'P0' ? C.red : '' }],
    [head ? '●재' : r.redot ? `●${r.redot}` : '', 5, { c: head ? '' : C.red }],
    [head ? '묵음' : r.days != null ? `${r.days}일` : '-', 5, { right: true, c: !head && r.days >= OLD_DAYS ? C.yellow : '' }],
    [head ? '크기' : r.size || '-', 4], [head ? '감사' : r.closing ? '닫기 제안' : r.verdict, 9], [head ? '분류' : r.cat, 9],
    [head ? '제목' : r.title, tw], [head ? '기다리는 것' : r.waiting, flex - tw, { c: C.dim }],
  ];
}

function archiveDetail(m, W, st) {
  const tabs = archiveTabs(m);
  const rows = archiveRows(m, st.tab);
  const out = [title(`보관함 — 오케가 아직 안 꺼낸 요구 ${m.archive.rows.length}건`, W, true)];
  const counts = [m.archive.rows.length, ...m.archive.cats.map((c) => c.count)];
  out.push('  ' + tabs.map((t, i) => (i === st.tab ? paint(`[${t} ${counts[i]}]`, C.bold, C.cyan) : paint(` ${t} ${counts[i]} `, C.dim))).join(' '));
  out.push(paint(row(archiveCells(null, W)).replace(/\x1b\[[0-9;]*m/g, ''), C.dim));
  let group = null;
  let cursorLine = 0;
  rows.forEach((r, i) => {
    const g = r.star != null ? '★ 다음 꺼낼 후보 (순서대로)' : r.priority;
    if (g !== group) {
      group = g;
      out.push(paint(`  ${g}${r.star != null ? '' : ` (${rows.filter((x) => x.star == null && x.priority === g).length})`}`, C.bold));
    }
    const l = row(archiveCells(r, W));
    if (i === st.row) { cursorLine = out.length; out.push(paint(l.replace(/\x1b\[[0-9;]*m/g, ''), BAND)); } else out.push(l);
  });
  if (!rows.length) out.push('  비어 있음');
  return { lines: out, cursorLine };
}

/** 요구 상세 — 분류·요청·판정·근거 파일:줄·묶음·오케 판단·Kyu 원문 이력·연결 프롬프트/PR/말풍선. */
export function reqDetail(m, id, W) {
  const r = m.archive.rows.find((x) => x.id === id);
  if (!r) return [title(`요구 ${id}`, W, true), '  보관함에서 빠졌습니다 (오케가 꺼냄) — Esc'];
  const q = r.req;
  const linked = m.promptsByReqId?.get(id) || [];
  const prs = [...new Set(linked.flatMap((p) => (p.prs || []).map((x) => `${x.abbr || ''}#${x.number}`)))];
  const out = [title(`요구 ${id} — ${r.title}`, W, true), ''];
  out.push(...field('분류', `${r.cat} · ${r.priority} · 크기 ${r.size || '-'} · ${r.days ?? '?'}일 묵음 · 재언급 ${r.redot}번`, W));
  out.push(...field('요청', r.title, W));
  out.push(...field('판정', r.verdict + (r.audit ? '' : ' (감사 파일에 없음)'), W));
  out.push(...field('근거', r.audit ? `${r.audit.evidence} (${r.audit.file}:${r.audit.line})` : q.source, W));
  out.push(...field('묶음', r.audit?.bundle, W));
  out.push(...field('오케 판단', [r.star != null && `★${r.star} 다음 후보`, r.waiting && `⟵ ${r.waiting}`, r.audit?.note, r.closing && '닫기 제안됨'].filter(Boolean).join(' · '), W));
  for (const v of q.text_versions || []) out.push(...field(v === q.text_versions[0] ? 'Kyu 원문' : '', `${fmtMD(v.at)} ${fmtHM(v.at)}  ${v.text}`, W));
  out.push(...field('프롬프트', linked.map((p) => `${p.id}${p.isDone ? ' 끝' : ''}`).join(' · '), W));
  out.push(...field('PR', prs.join(' · '), W));
  out.push(...field('말풍선', (q.bubble_ids || []).join(' · '), W));
  return out;
}

/** 상세 화면 전체 줄 + 커서 줄. 스크롤은 viewport() 가 자른다. */
export function renderDetail(m, st, { W = 120, frame = 0 } = {}) {
  let lines;
  let cursorLine = null;
  if (st.view === 'req') lines = reqDetail(m, st.reqId, W);
  else if (st.sec === 'archive') ({ lines, cursorLine } = archiveDetail(m, W, st));
  else lines = { head: headDetail, problems: problemsDetail, todo: todoDetail, hubs: hubsDetail, changes: changesDetail, ci: ciDetail }[st.sec](m, W, frame, st.origin);
  return { lines: lines.map((l) => truncateAnsiWidth(l, W - 1)), cursorLine };
}

const ORIGIN_SECS = new Set(['hubs', 'changes']); // 거르기가 먹는 상세 화면

function detailHelp(st) {
  if (st.view === 'req') return 'p 먼저 꺼내 줘 · x 닫기 제안 · ↑↓ 넘기기 · Esc 뒤로 · q 종료';
  if (st.sec === 'archive') return '↑↓ 고르기 · ←→ 분류 · Enter 요구 상세 · p 먼저 꺼내 줘 · x 닫기 제안 · Esc 뒤로 · q 종료';
  return `${ORIGIN_SECS.has(st.sec) ? 'o 정규/파생 거르기 · ' : ''}↑↓ 넘기기 · Esc 뒤로 · r 새로 · q 종료`;
}

/** 상태에 맞는 화면 줄. H>0 이면 높이에 맞춤(제목 줄은 고정 · 상세는 스크롤). */
export function renderScreen(m, st, { W = 120, H = 0, frame = 0, footer = '' } = {}) {
  if (st.view === 'main') return renderMain(m, { W, H, sel: st.sec, frame, footer, notice: st.notice, origin: st.origin });
  const { lines, cursorLine } = renderDetail(m, st, { W, frame });
  const tail = [...(st.notice ? [paint(`  ${st.notice}`, C.green)] : []), paint(`  ${detailHelp(st)}`, C.dim)];
  if (!(H > 0)) return [...lines, ...tail];
  const room = Math.max(1, H - 1 - tail.length);
  const body = lines.slice(1);
  let top = Math.min(st.scroll, Math.max(0, body.length - room));
  if (cursorLine != null) top = Math.min(Math.max(0, cursorLine - 1 - Math.floor(room / 2)), Math.max(0, body.length - room));
  st.scroll = top; // 끝을 넘긴 스크롤을 되돌려 ↑ 가 바로 먹게
  return [lines[0], ...body.slice(top, top + room), ...tail];
}

// ── 키 ───────────────────────────────────────────────────────────────────────

export const initialState = () => ({ view: 'main', sec: 'todo', scroll: 0, row: 0, tab: 0, reqId: null, notice: '', origin: null });

const UP = new Set(['\x1b[A', '\x1bOA', 'k']);
const DOWN = new Set(['\x1b[B', '\x1bOB', 'j']);
const LEFT = new Set(['\x1b[D', '\x1bOD']);
const RIGHT = new Set(['\x1b[C', '\x1bOC', '\t']);
const ENTER = new Set(['\r', '\n', 'f', 'F']);

/** 한 번에 뭉쳐 들어온 입력(ssh·꾹 누르기)을 키 하나씩으로 나눈다. */
export const splitKeys = (chunk) => chunk.match(/\x1b\[[0-9;]*[A-Za-z~]|\x1bO[A-Z]|[\s\S]/gu) || [];

/**
 * 키 → 다음 상태 + 할 일. 순수 함수.
 * action: 'quit' | 'refresh' | 'search' | 'pull' | 'close' | 'render' | null  (pull/close 는 req 포함)
 */
export function applyKey(st, key, m) {
  const go = (patch, action = 'render', extra = {}) => ({ state: { ...st, notice: '', ...patch }, action, ...extra });
  if (key === 'q' || key === 'Q' || key === '\x03') return go({}, 'quit');
  if (key === 'r' || key === 'R') return go({}, 'refresh');
  if ((key === 'o' || key === 'O') && (st.view === 'main' || (st.view === 'detail' && ORIGIN_SECS.has(st.sec)))) return go({ origin: FILTERS[(FILTERS.indexOf(st.origin ?? null) + 1) % FILTERS.length], scroll: 0 });

  if (st.view === 'main') {
    const secs = visibleSections(m);
    const i = secs.indexOf(st.sec); // 고른 문제 섹션이 사라지면 -1 → 맨 위로
    if (UP.has(key)) return go({ sec: secs[Math.max(0, i - 1)] });
    if (DOWN.has(key)) return go({ sec: secs[Math.min(secs.length - 1, i + 1)] });
    if (ENTER.has(key)) return go({ view: 'detail', scroll: 0, row: 0, tab: 0 });
    if (key === '/') return go({}, 'search');
    return { state: st, action: null };
  }

  if (key === '\x1b') return go(st.view === 'req' ? { view: 'detail', reqId: null, scroll: 0 } : { view: 'main', scroll: 0 });

  const inArchive = st.sec === 'archive';
  const rows = inArchive ? archiveRows(m, st.tab) : [];
  const cur = st.view === 'req' ? m.archive.rows.find((r) => r.id === st.reqId) : rows[st.row];
  if (inArchive && cur && (key === 'p' || key === 'P')) return go({ row: Math.max(0, Math.min(st.row, rows.length - 2)) }, 'pull', { req: cur });
  if (inArchive && cur && (key === 'x' || key === 'X')) return go({}, 'close', { req: cur });

  if (inArchive && st.view === 'detail') {
    const tabs = archiveTabs(m).length;
    if (UP.has(key)) return go({ row: Math.max(0, st.row - 1) });
    if (DOWN.has(key)) return go({ row: Math.max(0, Math.min(rows.length - 1, st.row + 1)) });
    if (LEFT.has(key)) return go({ tab: (st.tab + tabs - 1) % tabs, row: 0 });
    if (RIGHT.has(key)) return go({ tab: (st.tab + 1) % tabs, row: 0 });
    if (ENTER.has(key) && cur) return go({ view: 'req', reqId: cur.id, scroll: 0 });
    return { state: st, action: null };
  }
  if (UP.has(key)) return go({ scroll: Math.max(0, st.scroll - 1) });
  if (DOWN.has(key)) return go({ scroll: st.scroll + 1 });
  if (key === '\x1b[5~') return go({ scroll: Math.max(0, st.scroll - 10) });
  if (key === '\x1b[6~') return go({ scroll: st.scroll + 10 });
  return { state: st, action: null };
}
