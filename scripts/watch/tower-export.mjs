// scripts/watch/tower-export.mjs  M2-1213-AE · AH — tower 가 화면에 쓰는 계산 결과를 JSON 으로 (폰 웹 화면용)
//
// 파일 둘: tower-export.json(첫 화면 · 화면의 모든 구역) + tower-export-detail.json(눌렀을 때 · 바뀐 순서 전/후 · 일감별 상세).
// 화면과 같은 모델(buildV4Model)과 같은 숫자(headCounts)를 쓴다. 화면에 없는 칸(분류 · 머지까지 온 길 …)은 x(1차 출처)에서 계산한다.
// 모르는 것은 0 이 아니다: 숫자는 null, 고르는 값은 "unknown", 구역은 unknown: 이유.

import { createHash } from 'node:crypto';
import { renameSync, writeFileSync } from 'node:fs';
import { buildMachineState } from './ci-watch-render.mjs';
import { CATEGORY, UNKNOWN, categorize, toneOf } from './export-category.mjs';
import { ciToday } from './export-facts.mjs';
import { PR_REPOS, prRefsIn } from './held-conditions.mjs';
import { GROUPS, ORIGINS, countOrigins, hubTasks, idOf, originFor, originOfChange, taskOrigins } from './origin.mjs';
import { returnsOf } from './pr-reviews.mjs';
import { CHANGE_KINDS, MOVE_KINDS, WAIT_KINDS, moveText, waitKindOf } from './plan.mjs';
import { HUBS, LABEL, changeGroups, changesTag, headCounts, planAtOf, recentChanges, todoName, waitOf } from './tower-v4.mjs';

export const EXPORT_SCHEMA = 'tower-export/2';
export const DETAIL_SCHEMA = 'tower-export-detail/2';
export const EXPORT_MAX_BYTES = 130_000; // 100KB 에서는 평소 글도 80자로 잘렸다 (M2-1213-AJ)
export const DETAIL_MAX_BYTES = 1_500_000;
const CHANGES_FIRST = 10; // 첫 파일에 싣는 바뀐 순서 줄 수 · Kyu 원문 수 — 나머지는 둘째 파일
const GH = 'https://github.com/CuriocityDevAi';

// relay 는 공개 저장소다 — 글에 섞여 들어온 연락처 · 토큰은 싣지 않는다.
const SECRETS = [
  /\b(?:gh[pousr]_|github_pat_|sk-|xox[a-z]-|xnd_)[\w-]{8,}/g, /\beyJ[\w-]{10,}\.[\w-]+(?:\.[\w-]+)?/g, /\b\d{8,10}:[\w-]{30,}/g, /\bBearer\s+\S+/gi,
  /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, /(?<![\w#])(?:\+?62|0)[\s-]?8\d[\d\s-]{6,12}\d/g,
];
export const scrub = (s) => SECRETS.reduce((t, re) => t.replace(re, '[가림]'), s);

const clean = (v) => {
  if (typeof v === 'string') return scrub(v.replace(/\x1b\[[0-9;]*m/g, '').replace(/\s*—\s*r 로 새로/g, '')).trim(); // 폰에는 r 키가 없다
  if (Array.isArray(v)) return v.map(clean);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)]));
  return v === undefined ? null : v;
};

/** 찾기는 이 칸들을 이어서 본다. `search` 에는 앞 칸들에 이미 있는 글을 다시 싣지 않는다 (M0-1214-E). */
export const SEARCH_FIELDS = ['id', 'title', 'pr_title', 'msg', 'kyu_quote', 'search'];
export const searchText = (row) => SEARCH_FIELDS.map((k) => row[k]).filter(Boolean).join(' · ');

/** 같은 줄의 다른 칸에 그대로 있는 글을 `search` 에서 뺀다. */
function dedupeSearch(v) {
  if (Array.isArray(v)) return v.map(dedupeSearch);
  if (!v || typeof v !== 'object') return v;
  const out = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, dedupeSearch(x)]));
  if (typeof out.search !== 'string') return out;
  const own = SEARCH_FIELDS.filter((k) => k !== 'search').map((k) => out[k]).filter((x) => typeof x === 'string' && x).sort((a, b) => b.length - a.length);
  const left = own.reduce((s, x) => s.replace(` · ${x} · `, () => ' · '), ` · ${out.search} · `);
  return { ...out, search: left.replace(/^ · /, '').replace(/ · $/, '') };
}

const cutMark = (n) => `…(잘림 · 원래 ${n}자)`;
/** 긴 글을 자른다. 잘린 글 끝에 "잘림 · 원래 N자", 그 항목에 truncated: true 와 full_length: {칸: 원래 길이}. */
function cut(v, max) {
  if (Array.isArray(v)) return v.map((x) => cut(x, max));
  if (!v || typeof v !== 'object') return v;
  const full = {};
  const out = Object.fromEntries(Object.entries(v).map(([k, x]) => {
    if (typeof x !== 'string' || x.length <= max) return [k, cut(x, max)];
    full[k] = x.length;
    const mark = cutMark(x.length);
    return [k, `${x.slice(0, max - mark.length)}${mark}`];
  }));
  return Object.keys(full).length ? { ...out, truncated: true, full_length: full } : out;
}

/** 잘린 칸 수. */
export function countCut(v) {
  if (!v || typeof v !== 'object') return 0;
  const own = v.truncated === true && v.full_length ? Object.keys(v.full_length).length : 0;
  return own + Object.entries(v).reduce((s, [k, x]) => s + (k === 'full_length' ? 0 : countCut(x)), 0);
}

const bytes = (v) => Buffer.byteLength(JSON.stringify(v));

/** 상한에 들 때까지 글만 자른다. 항목은 빼지 않는다 — 그래도 넘으면 oversize: true 로 알리고 그대로 낸다. */
function fit(data, maxBytes, steps) {
  let out = null;
  for (const max of [Infinity, ...steps]) {
    out = max === Infinity ? data : { ...cut(data, max), shortened: true };
    if (max !== Infinity) out.shortened_fields = countCut(out);
    if (bytes(out) < maxBytes) return out;
  }
  return { ...out, oversize: true };
}

const LISTS = ['problems', 'kyu_todo.now', 'kyu_todo.waiting', 'held.released', 'held.waiting', 'held.human', 'prs.open', 'archive.rows'];
const KEEP = 10; // 넘겨도 첫 파일에 남기는 줄 수 (바뀐 순서의 CHANGES_FIRST 와 같은 규칙)
const at = (d, path) => path.split('.').reduce((v, k) => v?.[k], d);
const put = (d, path, rows) => { const [a, b] = path.split('.'); return { ...d, [a]: { ...d[a], [b]: rows } }; };
const stamp = (p) => Date.parse(p.updated_at) || 0;

/** 넘칠 때 둘째 파일로 넘길 줄을 하나 뺀다. 열린 PR 은 가장 오래 안 움직인 것, 나머지는 맨 뒤. 남길 만큼만 남았으면 null. */
function moveOne(d, path) {
  const rows = at(d, path);
  if (!rows || rows.length <= KEEP) return null;
  const drop = path === 'prs.open' ? rows.reduce((o, p, i) => (stamp(p) < stamp(rows[o]) ? i : o), 0) : rows.length - 1;
  return put(d, path, rows.filter((_, i) => i !== drop));
}

/**
 * 첫 파일을 상한 안으로: 줄 넘기기(열린 PR → 보관함) → 글 자르기(150자까지) → 줄 넘기기(기다리는 보유 · 할 일) → 80자까지.
 * 넘긴 줄은 둘째 파일 full 에 그대로 있고, rows[목록] = { total, here } 로 몇 줄이 어디 있는지 남긴다. 지금 할 일 · 문제 · 허브는 넘기지 않는다.
 */
export function shrinkMain(all, maxBytes = EXPORT_MAX_BYTES) {
  const total = Object.fromEntries(LISTS.map((k) => [k, at(all, k)?.length ?? null]));
  const finish = (d, max) => {
    const { head, ...rest } = d;
    const body = max === Infinity ? rest : cut(rest, max); // 머리(기준 글 · Kyu 원문)는 자르지 않는다
    const n = countCut(body);
    const { schema, ...more } = body;
    return { schema, head, ...more, shortened: n > 0, shortened_fields: n, rows: Object.fromEntries(LISTS.map((k) => [k, { total: total[k], here: at(d, k)?.length ?? null }])) };
  };
  let d = all;
  let out = null;
  const fits = (max) => { out = finish(d, max); return bytes(out) < maxBytes - 1; }; // 1 = 파일 끝 줄바꿈
  const move = (paths, max) => {
    for (const path of paths) for (let next = moveOne(d, path); next; next = moveOne(d, path)) { d = next; if (fits(max)) return true; }
    return false;
  };
  if (fits(Infinity) || move(['prs.open', 'archive.rows'], Infinity)) return out;
  if ([1000, 800, 600, 500, 400, 300, 250, 200, 150].some(fits)) return out;
  if (move(['held.waiting', 'kyu_todo.waiting'], 150)) return out;
  if ([120, 100, 80].some(fits)) return out;
  return { ...out, oversize: true };
}

// updated_at = 코멘트 하나에도 바뀜 · trace = 1시간 지나면 저절로 사라짐
const VOLATILE = /^(generated_at|updated_at|trace|sources|source_line|memory|runner|devices|content_hash|.*_min|.*ago.*)$/;
/** 시각 · 나이 · 경과를 뺀 내용의 해시 — 이 값이 달라졌을 때만 올린다 (Kyu 12-13 18:13 "바뀔 때만"). */
export function contentHash(data) {
  const s = JSON.stringify(data, (k, v) => (VOLATILE.test(k) ? undefined : typeof v === 'string' ? v.replace(/\d+(\.\d+)?\s*(분|초|시간)/g, 'N$2') : v));
  return createHash('sha256').update(s).digest('hex').slice(0, 16);
}

const round1 = (n) => (Number.isFinite(n) ? Math.round(n * 10) / 10 : null);
const iso = (ms) => (Number.isFinite(ms) ? new Date(ms).toISOString() : null);
const HELD_GROUP = { met: 'released', human: 'human' }; // 나머지(기다림 · 확인 불가 · 글 조건)는 waiting
const hubOf = (id) => id.slice(0, 2).toLowerCase();
const ID = /[A-Z]\d-\d{4}-[A-Z]+/;

/**
 * 일감 번호 → 큐 파일 · PR · 분류 · 제목. 화면 모델에 없는 사실은 모두 여기서 찾는다.
 * @param x { facts: fetchExportFacts() | null, queue: Map<id,parseQueueText()>, events: Map<id,object[]>, reports: Set<id>, claims: object[], typical: Map, cloudExtra: number }
 */
function lookup(m, x) {
  const prs = [...(x.facts?.prs?.open || []), ...(x.facts?.prs?.merged || [])];
  const byRef = new Map(prs.map((p) => [p.ref, p]));
  const repoKey = Object.fromEntries(Object.entries(PR_REPOS).map(([k, v]) => [`CuriocityDevAi/${v}`, k]));
  const queue = (id) => x.queue?.get(id) || null;
  const events = (id) => x.events?.get(id) || [];
  /** 그 일감이 만든 PR — 브랜치 · 제목의 번호, 또는 러너가 적은 결과 기록. */
  const prsOf = (id) => {
    if (!id) return [];
    const has = (s) => new RegExp(`(^|[^A-Z0-9-])${id}(?![A-Z0-9])`).test(s || '');
    const art = new Set(events(id).filter((e) => e.event === 'artifact' && e.pr_number).map((e) => `${repoKey[e.repo]}#${e.pr_number}`));
    return prs.filter((p) => has(p.branch) || has(p.title) || art.has(p.ref));
  };
  const titleOf = (id, given) => queue(id)?.title || given || m.titles?.get(id) || prsOf(id)[0]?.title || null;
  const line = ({ id = null, title, refs = [], quote = '', texts = [] }) => {
    const q = queue(id);
    const name = titleOf(id, title) || '';
    const asked = [...refs, ...prRefsIn(`${title || ''} · ${name}`).prs];
    const own = prsOf(id);
    const all = [...new Set([...own.map((p) => p.ref), ...asked])];
    return {
      title: name, ...categorize({ declared: q?.declared, prs: all.map((r) => byRef.get(r) || { repo: r.split('#')[0] }), texts: [name, q?.repoLine, ...texts, quote] }),
      search: [id, ...all.map((r) => r.replace('#', ' #')), name, quote].map((t) => t?.trim()).filter(Boolean).join(' · '),
    };
  };
  return { prs, byRef, queue, events, prsOf, titleOf, line, simOf: (id, given) => queue(id)?.simCase || given || null, quoteOf: (id, given) => given || queue(id)?.quote || '' };
}

// ── CI ───────────────────────────────────────────────────────────────────────

const machine = (s) => s && { state: s.partial ? UNKNOWN : s.status, job: s.job && { id: s.job.promptId, pr: s.job.pr, branch: s.job.branch, name: s.job.jobName, running_min: s.job.min } };
const repoOfPool = (pool) => `CuriocityDevAi/${PR_REPOS[pool.split('-')[0]]}`;

function ciSection(m, x) {
  const d = m.ciData;
  const head = { unknown: m.ciUnknown || null, log_unknown: m.ciLogLeak ? '오늘 CI 기록이 빠짐 — 오늘 처리 · 평균대기를 숨김' : null };
  const f = x.facts;
  const runs = f?.runs ? ciToday(f.runs) : null;
  const limit = f?.prs?.cloudLimit;
  const summary = {
    passed_today: runs?.passed ?? null, total_today: runs?.total ?? null, last_done_at: runs?.last_done_at || null,
    last_done_ago_min: runs?.last_done_at ? Math.max(0, Math.floor((m.nowMs - Date.parse(runs.last_done_at)) / 60_000)) : null,
    cloud_used_today: f?.cloudUsed ?? null, cloud_limit: limit ? limit + (x.cloudExtra || 0) : null, counted: 'storeport · POS 앱 리포의 ci.yml 실행 (취소 · 건너뜀 제외)',
    unknown: [!f ? 'GitHub 조회 안 함' : f.runsError && `CI 실행 목록: ${f.runsError}`, f?.runs && f.cloudUsed == null && '오늘 클라우드 사용: 조회 실패', f && !limit && '하루 한도: 조회 실패'].filter(Boolean),
  };
  if (m.ciUnknown) return { ...head, pools: null, running: null, unknown_runners: null, today: null, summary };
  const queued = [...(d.runState?.heavy?.queued || []).map((q) => ({ ...q, role: 'heavy' })), ...(d.runState?.light?.queued || []).map((q) => ({ ...q, role: 'light' }))];
  const state = buildMachineState(d.allJson, d.runState);
  const pools = [...state].map(([pool, s]) => ({
    pool, mbp: machine(s.mbp), imac: machine(s.imac),
    cloud: { running: s.cloud?.count ?? 0, jobs: (s.cloud?.jobs || []).map((j) => ({ id: j.promptId || j.prompt_id || null, pr: j.pr || null, name: j.jobName || j.job || j.check || null, running_min: j.min ?? j.running_min ?? null })) },
    queued: queued.filter((q) => q.repo === repoOfPool(pool) && pool.endsWith(q.role)).map((q) => ({ pr: q.pr, id: q.prompt_id || null, check: q.check, queued_at: q.created_at || null, waiting_min: q.queued_min ?? null })),
    avg_wait_min: round1(d.poolWaitStats?.[pool]?.avgWait),
  }));
  const running = pools.flatMap((p) => [['MBP', p.mbp?.job], ['iMac', p.imac?.job], ...p.cloud.jobs.map((j) => ['클라우드', j])].filter(([, j]) => j)
    .map(([where, j]) => ({ pool: p.pool, where, ...j, typical_min: x.typical?.get(`${repoOfPool(p.pool)}|${j.name}`) ?? null })));
  const today = m.ciLogLeak ? null : {
    jobs: d.summaryJobs ?? null, machines: [['MBP', d.mbpPR, d.mbpPT, d.todayMachineStats?.mbp?.jobs], ['iMac', d.imacPR, d.imacPT, d.todayMachineStats?.imac?.jobs], ['클라우드', d.cloudPR, d.cloudPT, d.cloudData?.realCount]].map(([name, pr, pt, jobs]) => ({ name, pr: pr ?? 0, pt: pt ?? 0, jobs: jobs ?? 0 })),
    last_by_repo: (d.lastCiByRepo || []).map((r) => ({ repo: r.repo, at: r.completed_at || null, result: r.conclusion || null, workflow: r.workflow || null })),
  };
  return { ...head, pools, running, unknown_runners: [...new Set([...state.values()].flatMap((s) => s.unknownRunners || []))], today, summary };
}

// ── 머지까지 온 길 ───────────────────────────────────────────────────────────

export const STEPS = ['올림', '리뷰', 'CI', '머지'];

/** 열린 PR 하나가 지금 어디인가. live = 돌고 있는 일감 [{id,title}] */
export function prStage(p, live) {
  const mine = live.filter((t) => (p.branch || '').includes(t.id) || prRefsIn(t.title).prs.includes(p.ref));
  const reviewer = mine.find((t) => /리뷰/.test(t.title) && !(p.branch || '').includes(t.id));
  const maker = mine.find((t) => t !== reviewer);
  const last = p.reviews.at(-1);
  const moved = last && Date.parse(p.headAt) > Date.parse(last.at); // 판정 뒤에 새 커밋
  const at = (stage, text, who = null) => ({ stage, status: text, who: who && { id: who.id, hub: hubOf(who.id) } });
  if (reviewer) return at('리뷰', '리뷰 중', reviewer);
  if (maker) return at(last ? '리뷰' : '올림', last ? '고치는 중' : '만드는 중', maker);
  if (p.draft) return at('올림', '초안');
  if (!last) return at('리뷰', '리뷰 기다림');
  if (last.verdict === 'CHANGES') return at('리뷰', moved ? '고침 · 재리뷰 기다림' : '고칠 차례');
  if (moved) return at('리뷰', '승인 뒤 새 커밋 있음 · 다시 볼 차례');
  if (p.ci === 'PENDING' || p.ci === 'EXPECTED') return at('CI', 'CI 도는 중');
  if (p.ci === 'FAILURE' || p.ci === 'ERROR') return at('CI', 'CI 실패');
  return p.ci === 'SUCCESS' ? at('머지', '머지 기다림') : at('CI', 'CI 기록 없음');
}

function prLine(p, L, live, nowMs) {
  const back = returnsOf(p.reviews);
  const id = ID.exec(p.branch || '')?.[0] || ID.exec(p.title)?.[0] || null;
  const { title, ...rest } = L.line({ id, title: p.title, refs: [p.ref], quote: L.quoteOf(id) });
  return { ref: p.ref, id, sim_case: L.simOf(id), title: title || p.title, pr_title: p.title, url: `${GH}/${PR_REPOS[p.repo]}/pull/${p.number}`, ...prStage(p, live), ci: p.ci || UNKNOWN, created_at: p.createdAt, updated_at: p.updatedAt,
    old: nowMs - Date.parse(p.updatedAt) > 7 * 86_400_000, returned: back.length, returned_at_least: p.commentsCut, returns: back.map((r) => ({ at: r.at, who: r.who, reason: r.reason })), ...rest };
}

/** 일감 줄의 출처 칸. origin_guess = 제목으로 추정(폰 화면은 딱지 뒤에 `?`) · origin_note = 모르는 까닭 · 적힌 값과 제목이 다름. rework = 재작업일 때만 { pr, returned(되돌아온 횟수 · 모르면 null), at_least }. */
const originOut = (o) => ({ origin: o.origin, origin_guess: o.guess, origin_group: o.group, origin_note: o.note, rework: o.rework });

// ── 첫 파일 ──────────────────────────────────────────────────────────────────

const traceOut = (t) => (t ? { mark: t.mark, at: iso(t.atMs) } : null);

/** 보유를 까닭별 · 풀 것별로 센다. 숨긴 손 기록이면 0 이 아니라 모름. */
function heldWaits(m) {
  if (m.hand?.hidden) return { kinds: WAIT_KINDS, unknown: '손 기록이 낡아서 숨김', by_kind: null, by_after: null };
  const held = m.hubs.flatMap((h) => h.held);
  const by_kind = Object.fromEntries(Object.keys(WAIT_KINDS).map((k) => [k, held.filter((h) => waitKindOf(h) === k).length]));
  const groups = new Map();
  for (const h of held) {
    const after = h.after || null;
    const g = groups.get(after) || { after, count: 0, wait_kinds: [] };
    g.count += 1;
    if (!g.wait_kinds.includes(waitKindOf(h))) g.wait_kinds.push(waitKindOf(h));
    groups.set(after, g);
  }
  return { kinds: WAIT_KINDS, unknown: null, by_kind, by_after: [...groups.values()].sort((a, b) => (a.after == null) - (b.after == null) || b.count - a.count) };
}

/** 하루 안의 변경 전부를 kind 별 · Kyu 원문별로 센다. items = 서로 다른 일감 수, moved = 그중 순서가 움직인 일감 수. */
function changeCounts(changes) {
  const items = (list) => new Set(list.map((c) => c.item)).size;
  const byQuote = new Map();
  for (const c of changes) if (c.kyu_quote) byQuote.set(c.kyu_quote, [...(byQuote.get(c.kyu_quote) || []), c]);
  return {
    by_kind: Object.fromEntries(CHANGE_KINDS.map((k) => [k, changes.filter((c) => c.kind === k).length])),
    no_quote: items(changes.filter((c) => !c.kyu_quote)),
    by_quote: [...byQuote].map(([kyu_quote, list]) => ({ kyu_quote, items: items(list), moved: items(list.filter((c) => MOVE_KINDS.includes(c.kind))), last_at: list[0].at })).sort((a, b) => b.items - a.items),
  };
}

const liveTasks = (m, L) => m.hubs.filter((h) => h.running).map((h) => ({ id: h.running.id, title: L.titleOf(h.running.id, h.running.title) || '' }));

function changeLine(m, c, L) {
  const id = idOf(c.item); // 중간에 나온 번호의 제목을 쓰면 그 일감에 이 줄의 출처가 붙는다
  const mentions = [...new Set(c.item.match(new RegExp(ID, 'g')) || [])].filter((x) => x !== id);
  return { at: c.at, hub: c.hub, id, mentions, ...L.line({ id, title: (id && m.titles?.get(id)) || c.item, quote: c.kyu_quote }), ...originOut(originOfChange(m, c)), move: moveText(c), kind: c.kind, kyu_quote: c.kyu_quote || null, by: c.auto ? '계산' : '손 기록' };
}

/** 화면의 구역 이름(SECTIONS) → 파일의 키. 시험이 빠짐을 잡는다. */
export const SECTION_KEYS = { head: 'head', problems: 'problems', todo: 'kyu_todo', hubs: 'hubs', changes: 'changes', ci: 'ci', archive: 'archive' };

/** 4판 화면 모델 + 1차 출처(x) → 첫 화면용 객체. 상한을 넘으면 shrinkMain 이 줄인다(온전한 줄은 둘째 파일의 full). */
export const buildExport = (m, x = {}) => shrinkMain(buildMain(m, x));

function buildMain(m, x) {
  const L = lookup(m, x);
  const n = headCounts(m);
  const src = (source, atMs, unknown = []) => ({ source, at: iso(atMs), age_min: Number.isFinite(atMs) ? Math.max(0, Math.floor((m.nowMs - atMs) / 60_000)) : null, unknown: unknown.filter(Boolean) });
  const handAt = m.hand?.ageMin == null ? NaN : Date.parse(m.planAt || '') || m.nowMs - m.hand.ageMin * 60_000;
  const held = { released: [], waiting: [], human: [] };
  for (const h of m.hubs) for (const k of h.held) {
    const state = k.met ? 'met' : k.cond?.state || 'none';
    held[HELD_GROUP[state] || 'waiting'].push({ id: k.id || null, ...originOut(originFor(m, k)), hub: h.hub, state, why: waitOf(k), written: k.waiting_for || null, estimated: !!k.cond?.estimated, wait_kind: waitKindOf(k), after: k.after || null, sim_case: L.simOf(k.id), trace: traceOut(k.trace), urgent_at: k.urgent_at || null, expected_min: k.expected_min || null,
      req_ids: k.req_ids || [], kyu_quote: k.kyu_quote || null, ...L.line({ id: k.id, title: k.title, quote: k.kyu_quote, texts: [k.waiting_for] }) });
  }
  const todo = (t) => ({ kind: t.kind, how: t.how || null, what: t.what || null, status: t.status || null, waiting_for: t.wait || null, source: t.src || null, prs: t.prs || [], req_ids: t.req_ids || [], kyu_quote: t.kyu_quote || null,
    ...L.line({ title: todoName(t), refs: t.prs || [], quote: t.kyu_quote, texts: [t.what, t.how] }) });
  const lastDone = (hub) => {
    const c = (x.claims || []).filter((k) => k.state === 'done' && k.id && hubOf(k.id) === hub && Number.isFinite(Date.parse(k.at))).sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0];
    return c ? { id: c.id, title: L.titleOf(c.id), ...originOut(originFor(m, { id: c.id, title: L.titleOf(c.id) || '', declared: L.queue(c.id)?.origin })), at: c.at, ago_min: Math.max(0, Math.floor((m.nowMs - Date.parse(c.at)) / 60_000)) } : null;
  };
  const running = (r, h) => {
    const q = L.queue(r.id);
    const budget = m.ciData?.allJson?.hubs?.[h.hub]?.budget_s;
    const limit = q?.limitMin || (budget ? Math.round(budget / 60) : null);
    const expected = r.expectedMin || q?.expectedMin || null;
    return { id: r.id, ...originOut(originFor(m, r)), sim_case: L.simOf(r.id, r.simCase), trace: traceOut(r.trace), started_at: iso(r.startMs ?? NaN), elapsed_min: r.elapsedMin, expected_min: expected, limit_min: limit, tone: toneOf(r.elapsedMin, expected, limit), model: r.model, state: r.state, level: r.level || null, reason: r.reason || null,
      kyu_quote: L.quoteOf(r.id) || null, ...L.line({ id: r.id, title: r.title, quote: L.quoteOf(r.id) }) };
  };
  const changes = recentChanges(m);
  const counts = changeCounts(changes);
  const f = x.facts;
  const basis = m.hand?.hidden ? null : m.plan.basis;
  const data = {
    head: {
      running: n.running, held: n.held, kyu_now: n.todoNow, kyu_waiting: n.todoWait, problems: n.problems, runner: m.runnerStr,
      origins: { names: { ...Object.fromEntries(Object.entries(ORIGINS).map(([k, v]) => [k, v.name])), unknown: '모름' }, groups: GROUPS, tasks: countOrigins(taskOrigins(m)), unknown: [...n.running.unknown, ...n.held.unknown] },
      basis: basis && { text: basis.text, at: basis.at, kyu_quote: basis.kyu_quote || null }, basis_unknown: basis ? null : m.hand?.hidden ? '손 기록이 낡아서 숨김 — 오케에게 물어볼 것' : '오케 계획 없음',
      memory: m.mem ? { text: m.mem.text, level: m.mem.level || 'ok' } : null, source_line: { text: m.sourceLine, warn: !!m.sourceWarn }, version_note: m.versionNote || null, devices: m.deviceLines || [], plan_not_updated_min: m.planStaleMin ?? null, plan_updated_at: iso(Date.parse(planAtOf(m) || '')),
    },
    problems: m.problems.map((p) => {
      const { title, ...tag } = L.line({ title: p.msg });
      return { msg: title, where: p.where || null, at: iso(p.atMs), who: p.who || '오케', level: p.level, ...tag };
    }),
    kyu_todo: { now: m.plan.kyu_todo.filter((t) => !t.wait).map(todo), waiting: m.plan.kyu_todo.filter((t) => t.wait).map(todo) },
    hubs: m.hubs.map((h) => ({
      hub: h.hub, label: LABEL[h.hub] || h.hub, state: !HUBS.includes(h.hub) ? null : h.running ? '일하는 중' : m.runUnknown ? UNKNOWN : '쉬는 중', held_count: h.held.length, queue_count: h.issued.length, avg_wait_min: round1(h.avgMin), by_origin: countOrigins(hubTasks(h).map((k) => originFor(m, k))),
      running: h.running && running(h.running, h), last_done: HUBS.includes(h.hub) ? lastDone(h.hub) : null,
      issued: h.issued.map((k) => ({ id: k.id, ...originOut(originFor(m, k)), sim_case: L.simOf(k.id, k.simCase), trace: traceOut(k.trace), wait_min: k.ageSec == null ? null : Math.floor(k.ageSec / 60), expected_min: k.expectedMin || null, urgent_at: k.urgentAt || null, not_picked_up: !!k.stuck, kyu_quote: L.quoteOf(k.id, k.quote) || null, ...L.line({ id: k.id, title: k.title, quote: L.quoteOf(k.id, k.quote) }) })),
    })),
    held, held_waits: heldWaits(m),
    prs: { steps: STEPS, unknown: !f ? 'GitHub 조회 안 함' : f.prsError || null, count: f?.prs?.openTotal ?? null, open: f?.prs ? f.prs.open.map((p) => prLine(p, L, liveTasks(m, L), m.nowMs)) : null },
    changes: { count: changes.length, note: changesTag(m).replace(/^ · /, '') || null, by_origin: countOrigins(changes.map((c) => originOfChange(m, c))), rows: changes.slice(0, CHANGES_FIRST).map((c) => changeLine(m, c, L)), more: Math.max(0, changes.length - CHANGES_FIRST), ...counts, by_quote: counts.by_quote.slice(0, CHANGES_FIRST), more_quotes: Math.max(0, counts.by_quote.length - CHANGES_FIRST) },
    ci: ciSection(m, x),
    archive: { count: m.archive.rows.length, next: m.archive.rows.find((r) => r.star != null)?.id || null, groups: m.archive.cats,
      rows: m.archive.rows.map((r) => ({ ...L.line({ title: r.title, quote: r.req?.text_versions?.at(-1)?.text, texts: [r.cat] }), id: r.id, star: r.star, priority: r.priority, again: r.redot, days: r.days, size: r.size, verdict: r.verdict, closing: r.closing, group: r.cat, waiting_for: r.waiting || null })).map((r) => ({ ...r, search: `${r.id} · ${r.search}` })) },
    sources: {
      hubs: src(m.localAir ? 'Air 러너 로컬' : 'GitHub runner-status', m.localAir ? m.nowMs : m.runnerAtMs, [m.runUnknown]),
      held: src('ledger/plan.json (손 기록) + PR · claim · 리포트로 계산', handAt, n.held.unknown),
      kyu_todo_hand: src('ledger/plan.json (손 기록)', handAt, n.held.unknown),
      kyu_todo_prs: src('GitHub 머지된 PR 본문', m.prAtMs ?? NaN, [m.todoPrUnknown]),
      kyu_events: src('ledger/kyu-events.jsonl', m.relayAtMs ?? NaN, [m.todoEventsUnknown]),
      problems: src('GitHub + Air 러너', m.ghUnknown ? NaN : m.relayAtMs ?? NaN, n.problems.unknown),
      ci: src('GitHub 대기열 + Air · iMac 러너', m.ciUnknown ? NaN : m.relayAtMs ?? NaN, [m.ciUnknown && `CI 큐: ${m.ciUnknown}`]),
      prs: src('GitHub 열린 PR · 리뷰 코멘트', f?.prs ? f.atMs : NaN, [f?.prsError && `열린 PR: ${f.prsError}`]),
    },
  };
  const unknown = [...new Set(Object.values(data.sources).flatMap((s) => s.unknown))];
  const head = { schema: EXPORT_SCHEMA, generated_at: iso(m.nowMs), tower_version: m.version, content_hash: null, unknown, shortened: false, search_fields: SEARCH_FIELDS, categories: Object.values(CATEGORY),
    detail: { file: 'tower-export-detail.json', schema: DETAIL_SCHEMA, changes: changes.length, archive: m.archive.rows.length, tasks: detailIds(m, x).length } };
  const all = dedupeSearch(clean({ ...head, ...data }));
  all.content_hash = contentHash(all);
  return all;
}

// ── 둘째 파일 ────────────────────────────────────────────────────────────────

/** 상세를 실을 일감 — 화면과 첫 파일에 번호가 나오는 것 전부. */
export function detailIds(m, x = {}) {
  const last = HUBS.flatMap((hub) => (x.claims || []).filter((c) => c.state === 'done' && c.id && hubOf(c.id) === hub).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 1).map((c) => c.id));
  const prs = (x.facts?.prs?.open || []).flatMap((p) => [ID.exec(p.branch || '')?.[0] || ID.exec(p.title)?.[0], ...p.reviews.map((r) => r.who)]);
  return [...new Set([...m.hubs.flatMap((h) => [h.running?.id, ...h.issued.map((k) => k.id), ...h.held.map((k) => k.id)]), ...last, ...prs, ...recentChanges(m).map((c) => ID.exec(c.item)?.[0])].filter(Boolean))];
}

/** 허브 줄에 있는 일감이면 그 줄 그대로 — 첫 파일 · 화면과 출처가 갈리지 않게. */
const taskOf = (m, id) => m.hubs.flatMap(hubTasks).find((k) => k.id === id);

function taskDetail(id, m, x, L) {
  const q = L.queue(id);
  const ev = L.events(id);
  const when = (name) => ev.find((e) => e.event === name)?.ts || null;
  const claim = (x.claims || []).find((c) => c.id === id);
  const own = L.prsOf(id);
  const pr = own[0] || null;
  const run = pr && (x.facts?.runs || []).filter((r) => r.repo === pr.repo && r.branch === pr.branch && r.status === 'completed').sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at))[0];
  const prKnown = !!x.facts?.prs;
  const step = (name, at, more = {}) => ({ step: name, at: at || null, state: at ? '지남' : UNKNOWN, ...more });
  const none = { state: prKnown && !pr ? '이 일감의 PR 못 찾음' : UNKNOWN };
  const reviews = pr?.reviews || null; // 머지된 PR 의 리뷰 글은 받지 않는다 → 모름
  const hub = m.hubs.find((h) => h.hub === hubOf(id));
  return {
    id, hub: hubOf(id), ...L.line({ id, quote: q?.quote }), ...originOut(originFor(m, taskOf(m, id) || { id, title: L.titleOf(id) || '', declared: q?.origin })), sim_case: L.simOf(id), purpose: q?.purpose || null, kyu_quote: q?.quote || null, expected_min: q?.expectedMin ?? null, limit_min: q?.limitMin ?? null, state: claim?.state || UNKNOWN,
    path: [
      step('발부', when('queued') || m.plan.changes.find((c) => c.item === id && c.kind === 'dispatch')?.at),
      step('시작', when('started') || (claim?.state === 'started' ? claim.at : null)),
      step('PR', pr?.createdAt, pr ? { ref: pr.ref } : none),
      ...(reviews?.length ? reviews.map((r) => step('리뷰', r.at, { result: r.verdict, who: r.who, reason: r.reason })) : [step('리뷰', null, reviews ? { state: '아직' } : none)]),
      step('CI', run?.updated_at, run ? { result: run.conclusion } : pr?.ci ? { state: '시각 모름', result: pr.ci } : none),
      step('머지', pr?.mergedAt, pr && !pr.mergedAt ? { state: '아직' } : pr ? {} : none),
    ],
    links: { prs: own.map((p) => `${GH}/${PR_REPOS[p.repo]}/pull/${p.number}`), queue: q ? `${GH}/curiocity-relay/blob/main/queue/${hubOf(id)}/${id}.md` : null, report: x.reports?.has(id) ? `${GH}/curiocity-relay/blob/main/${hubOf(id)}/${id}-report.md` : null },
    next: (hub?.issued || []).filter((k) => k.id !== id).map((k) => ({ id: k.id, title: L.titleOf(k.id, k.title) })),
  };
}

/** 눌렀을 때만 읽는 파일. */
export function buildDetail(m, x = {}) {
  const L = lookup(m, x);
  const { groups } = changeGroups(m);
  const { held, kyu_todo, problems, hubs, prs, archive } = buildMain(m, x);
  const all = dedupeSearch(clean({
    schema: DETAIL_SCHEMA, generated_at: iso(m.nowMs), tower_version: m.version, content_hash: null, shortened: false,
    tasks: Object.fromEntries(detailIds(m, x).map((id) => [id, taskDetail(id, m, x, L)])),
    changes: { count: recentChanges(m).length, by_quote: changeCounts(recentChanges(m)).by_quote, groups: groups.map((g) => ({ at: g.at, moved: g.moved, added: g.added, rows: g.changes.map((c) => { const { search, ...row } = changeLine(m, c, L); return row.id ? row : { ...row, search }; }), before: g.before, after: g.after })) },
    titles: Object.fromEntries(m.titles || []),
    full: { held, kyu_todo, problems, hubs, prs, archive: { rows: archive.rows } }, // 첫 파일에서 글이 잘렸거나(truncated) 넘어온 줄(rows 의 total > here)의 온전한 글. 순서는 넘기기 전 그대로
    archive: Object.fromEntries(m.archive.rows.map((r) => [r.id, {
      id: r.id, title: r.title, evidence: r.audit ? `${r.audit.evidence} (${r.audit.file}:${r.audit.line})` : r.req?.source || null, bundle: r.audit?.bundle || null, note: r.audit?.note || null,
      kyu_quotes: (r.req?.text_versions || []).map((v) => ({ at: v.at, text: v.text })), prompts: (m.promptsByReqId?.get(r.id) || []).map((p) => ({ id: p.id, done: !!p.isDone, prs: (p.prs || []).map((k) => `${k.abbr || ''}#${k.number}`) })), bubbles: r.req?.bubble_ids || [],
    }])),
  }));
  all.content_hash = contentHash(all);
  return fit(all, DETAIL_MAX_BYTES, [3000, 1500, 800, 400, 200]);
}

/** 반쯤 쓴 파일을 읽히지 않게 옆에 쓰고 바꿔치기. 쓴 바이트 수를 돌려준다. */
export function writeExport(file, data) {
  const text = `${JSON.stringify(data)}\n`;
  const tmp = `${file}.tmp-${process.pid}`;
  writeFileSync(tmp, text);
  renameSync(tmp, file);
  return Buffer.byteLength(text);
}
