// scripts/watch/kyu-todo.mjs  M2-1213-AA — "Kyu 할 일" 을 사실에서 계산 (순수 함수 · IO 없음)
//
// ① 머지된 제품 PR 본문의 실기 절(`## … Kyu 실기`) 중 "봤다" 기록이 없는 것
// ② ledger/kyu-events.jsonl — 덧붙이기만 하는 기록. 한 줄 = 물음 · 답 · 실기 요청 · 실기 끝. 짝이 없는(열린) 것만 남긴다.
// plan.json 의 kyu_todo 는 옮겨 가는 동안만 읽고, 같은 PR 을 계산 쪽이 알면 계산 쪽만 보인다.

import { evalHeld, normPr, prRefsIn } from './held-conditions.mjs';

export const KYU_EVENTS_REL = 'ledger/kyu-events.jsonl';
export const CHECK_WINDOW_MS = 7 * 86_400_000; // 머지된 지 7일 안의 PR 만
const TYPES = ['ask', 'answer', 'check_request', 'checked'];
const isStr = (v) => typeof v === 'string' && v.trim().length > 0;

/** jsonl → { events, bad } · bad = 못 읽은 줄 번호. */
export function parseKyuEvents(text) {
  const events = [];
  const bad = [];
  String(text || '').split('\n').forEach((l, i) => {
    if (!l.trim()) return;
    let e = null;
    try { e = JSON.parse(l); } catch { /* 아래에서 bad */ }
    const prs = e?.prs == null ? [] : Array.isArray(e.prs) ? e.prs.map(normPr) : [null];
    const ok = e && TYPES.includes(e.type) && Number.isFinite(Date.parse(e.at)) && !prs.includes(null) &&
      (isStr(e.id) || (e.type === 'checked' && prs.length)) && (!['ask', 'check_request'].includes(e.type) || isStr(e.title));
    if (ok) events.push({ ...e, prs }); else bad.push(i + 1);
  });
  return { events, bad };
}

/** 짝 맞추기 — 적힌 순서대로. 같은 id 를 다시 물으면 다시 열린다. */
export function pairKyuEvents(events) {
  const open = new Map();
  const seen = new Set(); // "봤다" 기록이 있는 PR
  for (const e of events) {
    if (e.type === 'ask' || e.type === 'check_request') {
      open.set(e.id, e);
      for (const p of e.prs) seen.delete(p);
      continue;
    }
    const o = open.get(e.id);
    if (o) { open.delete(e.id); if (e.type === 'checked') for (const p of o.prs) seen.add(p); }
    if (e.type !== 'checked') continue;
    for (const p of e.prs) seen.add(p);
    for (const [id, x] of open) if (x.type === 'check_request' && x.prs.length && x.prs.every((p) => seen.has(p))) open.delete(id);
  }
  return { open: [...open.values()], seen };
}

/** PR 본문의 실기 절 → 확인 항목 글 배열. 절이 없거나 "실기 없음" 이면 []. */
export function kyuCheckItems(body) {
  const out = [];
  let on = false;
  let fence = false;
  for (const l of String(body || '').split(/\r?\n/)) {
    if (/^\s*```/.test(l)) { fence = !fence; continue; }
    if (fence) continue;
    const h = /^#{1,6}\s+(.*)$/.exec(l);
    if (h) { on = (/실기/.test(h[1]) || /Kyu\s*확인(\s*항목)?\s*$/.test(h[1])) && !/없음|없습니다|필요 없|불필요/.test(h[1]); continue; }
    const m = on && /^(?:[-*]|\d+[.)])\s+(?:\[([ xX])\]\s+)?(.+)$/.exec(l);
    if (m && !/^x$/i.test(m[1] || '') && !/^(없음|해당 없음)/.test(m[2])) out.push(m[2].replace(/\*\*|`/g, '').trim());
  }
  return out;
}

export const DEPLOY_WAIT = '개발 서버 배포 확인 — 오케가 확인하면 알림';

/** 글 속 "17:53 WIB 이후" → 그 시각(ms). 날짜가 없으므로 지금에서 가장 가까운 그 시각으로 본다. */
function afterMs(text, nowMs) {
  const m = /(?:^|\s)(\d{1,2}):(\d{2})\s*(?:WIB\s*)?(?:이후|뒤|부터)/.exec(text);
  if (!m) return null;
  const DAY = 86_400_000;
  const base = Math.floor((nowMs + 7 * 3600_000) / DAY) * DAY - 7 * 3600_000 + (Number(m[1]) * 60 + Number(m[2])) * 60_000;
  return [base - DAY, base, base + DAY].sort((a, b) => Math.abs(a - nowMs) - Math.abs(b - nowMs))[0];
}

/** 손 기록 할 일이 기다리는 것 — null = 지금 할 수 있음. 적힌 글로 알 수 없으면 "지금" 이라 하지 않는다. */
export function handWait(t, nowMs) {
  const tag = /^\s*\[대기\s*[·:]?\s*([^\]]*)\]/.exec(t.title);
  if (tag) return tag[1].trim() || '무엇을 기다리는지 안 적힘';
  const s = String(t.status || '').trim();
  if (/^지금\s*(가능|할 수 있)/.test(s)) return null;
  const at = afterMs(s, nowMs);
  if (at != null) return at <= nowMs ? null : s;
  if (t.kind === '결정' && !/(뒤|이후|되면|나면|대기)/.test(s)) return null; // 물은 것은 답만 하면 된다
  return s || '지금 할 수 있는지 안 적힘 — 오케에게 물어볼 것';
}

const MD = (iso) => new Date(Date.parse(iso) + 7 * 3600_000).toISOString().slice(5, 16).replace('T', ' ');

/**
 * @param {object} a
 * @param {object[]} a.events   parseKyuEvents().events
 * @param {object[]|null} a.merged  머지된 제품 PR [{ref,title,body,mergedAt}] · null = 못 받음
 * @param {object[]} a.handTodo  plan.json kyu_todo (낡았으면 [])
 * @param {object} a.facts  evalHeld 의 사실들 — 기록의 waiting_for · waiting_on 을 보유와 같은 규칙으로 푼다
 * @returns {object[]} 열린 할 일(지금 할 수 있는 것이 위). src = '계산' | '손 기록' · wait = null(지금) | 기다리는 것
 */
export function computeKyuTodo({ events = [], merged = null, handTodo = [], nowMs, facts = { nowMs } }) {
  const { open, seen } = pairKyuEvents(events);
  const eventWait = (e) => {
    const c = evalHeld(e, facts);
    return c.state === 'none' || c.state === 'met' ? null : e.waiting_for || (e.waiting_on || []).map((x) => x?.human).filter(Boolean).join(' · ') || c.label;
  };
  const hands = handTodo.map((t) => ({ ...t, src: '손 기록', wait: handWait(t, nowMs), refs: prRefsIn(`${t.title} · ${t.what || ''}`).prs }));
  // 오케가 "지금 가능" 이라고 적은 실기는 배포를 확인한 것 → 같은 PR 의 자동 줄(배포를 모름)보다 앞선다
  const requested = new Set([...open.filter((e) => e.type === 'check_request').flatMap((e) => e.prs), ...hands.filter((t) => !t.wait).flatMap((t) => t.refs)]);
  const fromEvents = open.map((e) => ({
    kind: e.type === 'ask' ? '결정' : '실기', title: e.title, what: e.what || (e.prs.length ? `${e.prs.join(' · ')}` : ''),
    how: e.how || (e.type === 'ask' ? '답 한 줄' : ''), req_ids: Array.isArray(e.req_ids) ? e.req_ids : [], kyu_quote: e.kyu_quote || '',
    status: `${e.type === 'ask' ? '물은' : '요청한'} 때 ${MD(e.at)}`, prs: e.prs, src: '계산', wait: eventWait(e),
  })).sort((a, b) => (a.kind === '결정' ? 0 : 1) - (b.kind === '결정' ? 0 : 1));
  const fromPrs = (merged || [])
    .filter((p) => nowMs - Date.parse(p.mergedAt) < CHECK_WINDOW_MS && !seen.has(p.ref) && !requested.has(p.ref))
    .map((p) => ({ p, items: kyuCheckItems(p.body) })).filter((x) => x.items.length)
    .sort((a, b) => Date.parse(b.p.mergedAt) - Date.parse(a.p.mergedAt))
    .map(({ p, items }) => ({
      kind: '실기', title: `${p.ref.replace('#', ' #')} ${p.title}`, what: items.map((t, i) => `${i + 1}) ${t}`).join('  '), how: items[0],
      req_ids: [], kyu_quote: '', status: `머지 ${MD(p.mergedAt)} · 확인 항목 ${items.length}개 · "봤다" 기록 없음`, prs: [p.ref], src: '계산', wait: DEPLOY_WAIT,
    }));
  const inEvents = new Set(open.filter((e) => e.type === 'check_request').flatMap((e) => e.prs));
  const known = new Set([...seen, ...inEvents, ...fromPrs.flatMap((t) => t.prs)]);
  const titles = new Set(fromEvents.map((t) => t.title));
  // 손 기록이 가리키는 PR 이 모두 계산 쪽에 있을 때만 뺀다 — 하나라도 계산이 모르면 잃지 않게 남긴다
  const hand = hands.filter((t) => !titles.has(t.title) && !(t.refs.length && t.refs.every((p) => known.has(p)))).map(({ refs, ...t }) => t);
  const all = [...fromEvents, ...hand, ...fromPrs];
  return [...all.filter((t) => !t.wait), ...all.filter((t) => t.wait)];
}
