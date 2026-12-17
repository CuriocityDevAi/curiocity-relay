// scripts/watch/plan.mjs  M1-1212-E — 오케 계획 파일(ledger/plan.json) 읽기 · 검사 · p/x 요청 합치기
//
// 스키마 정본 = docs/tower.md "plan.json". 오케가 갱신하고 tower 는 읽기만 한다.
//
// 🔴 tower 는 리포 안 plan.json 을 직접 고치지 않는다. Kyu 의 `tower` 명령은 Air 의 러너 폴더에서 도는데,
//    그 폴더에 커밋 안 된 파일이 생기면 러너가 pull 을 멈추고(safePull "정리 안 된 파일") 큐가 선다.
//    p(먼저 꺼내 줘)·x(닫기 제안)는 ~/.hub-runner/tower/plan-requests.jsonl 에 쌓고 화면에서 합쳐 보여 준다.
//    오케는 자기 worktree 에서 `node scripts/tower.mjs --plan-apply` 로 plan.json 에 옮겨 커밋한다.

import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { waitingOnErrors } from './held-conditions.mjs';

export const PLAN_REL = 'ledger/plan.json';
export const PLAN_HUBS = ['m0', 'm1', 'm2', 'm3', 'r0', 'oke', 'unassigned'];
export const HUB_KO = { oke: '오케', unassigned: '미배정' };
export const CHANGE_KINDS = ['new', 'up', 'down', 'dispatch', 'reorder', 'close']; // close = ledger-sync 가 끝난 항목을 닫음(M1-1217-I) · reorder = 읽을 때 from/to 숫자로 up·down 을 정한다
export const MOVE_KINDS = ['up', 'down', 'reorder'];
/** 보유가 기다리는 까닭(held[].wait_kind) — 오케가 적는다. 없거나 모르는 값은 unknown(짐작하지 않는다). */
export const WAIT_KINDS = { kyu: 'Kyu', task: '앞 일감', oke: '오케', free: '바로 가능', later: '나중', unknown: '모름' };
export const waitKindOf = (h) => (h?.wait_kind !== 'unknown' && Object.hasOwn(WAIT_KINDS, h?.wait_kind ?? '') ? h.wait_kind : 'unknown');
export const TRACE_TTL_MS = 60 * 60_000; // 칩 옆 움직임 흔적 1시간

export const hubKo = (hub) => HUB_KO[hub] || hub;

export function emptyPlan() {
  return { updated_at: null, basis: null, held: [], changes: [], kyu_todo: [], next: [], close_proposals: [], applied_requests: [] };
}

const isStr = (v) => typeof v === 'string' && v.trim().length > 0;
const isIso = (v) => isStr(v) && Number.isFinite(Date.parse(v));

/** 스키마 검사 — 문제 문장 배열(빈 배열 = 통과). */
export function validatePlan(p) {
  const errs = [];
  if (!p || typeof p !== 'object' || Array.isArray(p)) return ['plan.json 이 객체가 아님'];
  if (!isIso(p.updated_at)) errs.push('updated_at: ISO 시각 필요');
  if (!isStr(p.basis?.text) || !isStr(p.basis?.kyu_quote) || !isIso(p.basis?.at)) errs.push('basis: text·kyu_quote·at 필요');
  for (const k of ['held', 'changes', 'kyu_todo']) if (!Array.isArray(p[k])) errs.push(`${k}: 배열 필요`);
  (Array.isArray(p.held) ? p.held : []).forEach((h, i) => {
    if (!isStr(h?.title)) errs.push(`held[${i}].title 필요`);
    if (!PLAN_HUBS.includes(h?.hub)) errs.push(`held[${i}].hub 는 ${PLAN_HUBS.join('|')}`);
    if (!Number.isFinite(h?.order)) errs.push(`held[${i}].order 숫자 필요`);
    if (!Array.isArray(h?.req_ids)) errs.push(`held[${i}].req_ids 배열 필요`);
    if (h?.urgent_at != null && !isIso(h.urgent_at)) errs.push(`held[${i}].urgent_at ISO 시각`);
    if (h?.expected_min != null && !(h.expected_min > 0)) errs.push(`held[${i}].expected_min 양수`);
    for (const e of waitingOnErrors(h?.waiting_on)) errs.push(`held[${i}].${e}`);
  });
  (Array.isArray(p.changes) ? p.changes : []).forEach((c, i) => {
    if (!isIso(c?.at)) errs.push(`changes[${i}].at ISO 시각`);
    if (!PLAN_HUBS.includes(c?.hub)) errs.push(`changes[${i}].hub`);
    if (!isStr(c?.item)) errs.push(`changes[${i}].item 필요`);
    if (!CHANGE_KINDS.includes(c?.kind)) errs.push(`changes[${i}].kind 는 ${CHANGE_KINDS.join('|')}`);
  });
  (Array.isArray(p.kyu_todo) ? p.kyu_todo : []).forEach((t, i) => {
    if (!['실기', '결정'].includes(t?.kind)) errs.push(`kyu_todo[${i}].kind 는 실기|결정`);
    if (!isStr(t?.title)) errs.push(`kyu_todo[${i}].title 필요`);
  });
  return errs;
}

// 오케가 손으로 적으면 `"1번째"` · `kind: reorder` 로도 온다 → 숫자와 up/down 으로 맞춘다.
function normalizeChange(c) {
  const num = (v) => (/^\d+번째$/.test(v) ? parseInt(v, 10) : v);
  const out = { ...c, from: num(c.from), to: num(c.to) };
  // 숫자가 아니면 방향을 모른다 → reorder 그대로 둔다(짐작하지 않는다)
  if (c.kind === 'reorder' && Number.isFinite(out.from) && Number.isFinite(out.to) && out.from !== out.to) out.kind = out.to < out.from ? 'up' : 'down';
  return out;
}

function normalize(p) {
  const out = { ...emptyPlan(), ...p };
  for (const k of ['held', 'changes', 'kyu_todo', 'next', 'close_proposals', 'applied_requests']) if (!Array.isArray(out[k])) out[k] = [];
  // 망가진 항목 하나가 화면 전체를 깨지 않게 — 제목/시각이 없는 줄은 버린다(문제는 errors 로 따로 알림).
  out.held = out.held.filter((h) => isStr(h?.title)).map((h) => ({
    ...h, hub: PLAN_HUBS.includes(h.hub) ? h.hub : 'unassigned', req_ids: Array.isArray(h.req_ids) ? h.req_ids : [],
    order: Number.isFinite(h.order) ? h.order : 999,
  }));
  out.changes = out.changes.filter((c) => isStr(c?.item) && isIso(c?.at)).map(normalizeChange);
  out.kyu_todo = out.kyu_todo.filter((t) => isStr(t?.title));
  return out;
}

/** 꼴이 틀린 항목은 화면에서 뺀다(고치지 않고 숨김 · M2-1213-AA). 파일에 다시 쓰는 applyRequests 는 이 길을 타지 않는다. */
function dropInvalid(p, errs) {
  const bad = new Set(errs.map((e) => /^(held|changes|kyu_todo)\[\d+\]/.exec(e)?.[0]).filter(Boolean));
  const out = { ...p, invalidCount: bad.size };
  for (const k of ['held', 'changes', 'kyu_todo']) if (Array.isArray(p?.[k])) out[k] = p[k].filter((_, i) => !bad.has(`${k}[${i}]`));
  if (errs.some((e) => e.startsWith('basis'))) out.basis = null;
  return out;
}

const parse = (text) => { try { return { plan: JSON.parse(text) }; } catch (e) { return { error: `plan.json 읽기 실패: ${e.message}` }; } };

/**
 * plan.json 읽기 — 작업 폴더 사본과 origin/main 사본 중 updated_at 이 최신인 쪽.
 * (r 키 fetch 뒤 작업 폴더가 아직 pull 안 됐어도 새 계획이 보이게)
 */
export function readPlan(repoRoot, { gitShow = defaultGitShow } = {}) {
  const cands = [];
  const errors = [];
  const p = join(repoRoot, PLAN_REL);
  if (existsSync(p)) {
    const r = parse(readFileSync(p, 'utf8'));
    if (r.plan) cands.push(r.plan); else errors.push(r.error);
  }
  const g = gitShow(repoRoot);
  if (g) { const r = parse(g); if (r.plan) cands.push(r.plan); }
  if (!cands.length) return { plan: emptyPlan(), errors: errors.length ? errors : ['plan.json 없음 — 오케 계획 미작성'] };
  cands.sort((a, b) => (Date.parse(b?.updated_at) || 0) - (Date.parse(a?.updated_at) || 0));
  const bad = validatePlan(cands[0]);
  return { plan: normalize(dropInvalid(cands[0], bad)), errors: [...errors, ...bad] };
}

function defaultGitShow(repoRoot) {
  try {
    return execFileSync('git', ['-C', repoRoot, 'show', `origin/main:${PLAN_REL}`], { encoding: 'utf8', timeout: 5000, stdio: ['ignore', 'pipe', 'ignore'] });
  } catch { return null; }
}

// ── 발부 전환 ────────────────────────────────────────────────────────────────

/** ◌ → [ ] 자동 전환: queue 파일이 있는 held 는 빠지고 issuedMeta(id → held) 로 옮겨 간다. */
export function splitIssued(plan, queueIds) {
  const held = [];
  const issuedMeta = new Map();
  for (const h of plan.held) {
    if (h.id && queueIds.has(h.id)) issuedMeta.set(h.id, h);
    else held.push(h);
  }
  held.sort((a, b) => a.order - b.order);
  return { held, issuedMeta };
}

const sameItem = (c, x) => c.item === x.id || c.item === x.title;

/** 1시간 안의 움직임 흔적 — { mark: '+'|'↑'|'↓'|'↕', atMs } 또는 null. */
export function traceOf(changes, x, nowMs) {
  let best = null;
  for (const c of changes) {
    if (!sameItem(c, x)) continue;
    const at = Date.parse(c.at);
    if (nowMs - at >= TRACE_TTL_MS || at > nowMs + 60_000) continue;
    if (!best || at > best.atMs) best = { atMs: at, mark: c.kind === 'up' ? '↑' : c.kind === 'down' ? '↓' : c.kind === 'reorder' ? '↕' : '+' };
  }
  return best;
}

/** `3번째 → 1번째` · `새로 → 바로 발부` */
export function moveText(c) {
  const f = (v, dflt) => (typeof v === 'number' ? `${v}번째` : (v || dflt));
  return `${f(c.from, '새로')} → ${f(c.to, c.kind === 'dispatch' ? '바로 발부' : '?')}`;
}

/**
 * 변경 상세의 허브별 전/후 순서. 지금 순서에서 최신 변경부터 거꾸로 되돌려 계산한다.
 * 같은 시각(at)의 변경은 한 묶음. 지금 목록에 없는 일감(끝남)은 그 변경 시점에 있던 것으로 넣는다.
 * @param {object[]} changes  @param {Record<string,string[]>} orderNow hub → 이름 배열(실행 순서)
 */
export function rebuildOrders(changes, orderNow, nameOf = (c) => c.item) {
  const cur = Object.fromEntries(Object.entries(orderNow).map(([h, l]) => [h, [...l]]));
  const groups = new Map();
  for (const c of changes) { if (!groups.has(c.at)) groups.set(c.at, []); groups.get(c.at).push(c); }
  const out = [];
  for (const [at, list] of [...groups].sort((a, b) => Date.parse(b[0]) - Date.parse(a[0]))) {
    const hubs = [...new Set(list.map((c) => c.hub))];
    const after = {};
    const before = {};
    for (const c of list) {
      const l = (cur[c.hub] ||= []);
      const n = nameOf(c);
      if (!l.includes(n)) l.splice(typeof c.to === 'number' ? c.to - 1 : 0, 0, n);
    }
    for (const h of hubs) after[h] = [...(cur[h] || [])];
    for (const c of [...list].reverse()) {
      const l = cur[c.hub];
      l.splice(l.indexOf(nameOf(c)), 1);
      if (typeof c.from === 'number') l.splice(c.from - 1, 0, nameOf(c));
    }
    for (const h of hubs) before[h] = [...(cur[h] || [])];
    out.push({ at, changes: list, hubs, before, after,
      moved: list.filter((c) => MOVE_KINDS.includes(c.kind)).length,
      added: list.filter((c) => c.kind === 'new' || c.kind === 'dispatch').length });
  }
  return out;
}

// ── p / x 요청 ───────────────────────────────────────────────────────────────

export function requestsPath(env = process.env) {
  return env.TOWER_PLAN_REQUESTS || join(homedir(), '.hub-runner', 'tower', 'plan-requests.jsonl');
}

export function readRequests(path = requestsPath()) {
  if (!existsSync(path)) return [];
  return readFileSync(path, 'utf8').split('\n').filter(Boolean)
    .map((l) => { try { return JSON.parse(l); } catch { return null; } })
    .filter((r) => r?.id && r.req_id && (r.action === 'pull' || r.action === 'close'));
}

/** action: 'pull'(p 먼저 꺼내 줘) | 'close'(x 닫기 제안) */
export function makeRequest(action, req, nowMs = Date.now()) {
  const at = new Date(nowMs).toISOString();
  return { id: `${action}-${req.id}-${nowMs}`, action, req_id: req.id, title: req.title, at };
}

export function appendRequest(r, path = requestsPath()) {
  mkdirSync(dirname(path), { recursive: true });
  appendFileSync(path, JSON.stringify(r) + '\n', 'utf8');
}

/** 요청을 계획에 반영(순수 함수 · 같은 요청은 한 번만). p = 미배정 맨 앞 ◌ + 바뀐 순서 1줄. */
export function applyRequests(plan, requests) {
  const out = normalize(structuredClone(plan));
  for (const r of requests) {
    if (out.applied_requests.includes(r.id)) continue;
    out.applied_requests.push(r.id);
    if (r.action === 'close') {
      if (!out.close_proposals.some((c) => c.req_id === r.req_id)) out.close_proposals.push({ req_id: r.req_id, at: r.at, by: 'kyu' });
      continue;
    }
    if (out.held.some((h) => h.req_ids.includes(r.req_id))) continue; // 이미 오케가 보유 중
    const title = `${r.req_id} ${r.title}`;
    for (const h of out.held) if (h.hub === 'unassigned') h.order += 1;
    out.held.push({ title, hub: 'unassigned', order: 1, waiting_for: '오케가 허브를 정하면', urgent_at: r.at, req_ids: [r.req_id], kyu_quote: 'tower p 키 — 먼저 꺼내 줘' });
    out.changes.push({ at: r.at, hub: 'unassigned', item: title, from: '보관함', to: 1, kind: 'new', kyu_quote: 'tower p 키 — 먼저 꺼내 줘' });
  }
  return out;
}

/** --plan-apply: 쌓인 요청을 plan.json 에 옮긴다(오케 worktree 용). 새로 옮긴 건수를 돌려준다. */
export function applyRequestsToFile(repoRoot, { path = requestsPath(), nowMs = Date.now() } = {}) {
  const file = join(repoRoot, PLAN_REL);
  const raw = JSON.parse(readFileSync(file, 'utf8'));
  const done = new Set(raw.applied_requests || []);
  const fresh = readRequests(path).filter((r) => !done.has(r.id));
  if (!fresh.length) return 0;
  const next = applyRequests(raw, fresh);
  next.updated_at = new Date(nowMs).toISOString();
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, JSON.stringify(next, null, 2) + '\n', 'utf8');
  renameSync(tmp, file);
  return fresh.length;
}

// ── queue 머리 예상 ──────────────────────────────────────────────────────────

/** queue 머리(첫 10줄) `예상: 60분` → 60 · 없으면 null. 러너와 같은 규칙(parse-expected-line.mjs). */
export { parseExpectedMin } from '../lib/parse-expected-line.mjs';
