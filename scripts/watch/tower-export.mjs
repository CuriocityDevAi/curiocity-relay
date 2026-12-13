// scripts/watch/tower-export.mjs  M2-1213-AE — tower 가 화면에 쓰는 계산 결과를 JSON 하나로 (폰 웹 화면용)
//
// 화면과 같은 모델(buildV4Model)과 같은 숫자(headCounts)를 쓴다 — 여기서 다시 계산하지 않는다.
// 모르는 것은 0 이 아니라 unknown: [이유] 로 나간다. unknown 이 비어 있지 않으면 text("?" · "7+?")를 그대로 보일 것.

import { renameSync, writeFileSync } from 'node:fs';
import { headCounts, todoName, waitOf } from './tower-v4.mjs';

export const EXPORT_SCHEMA = 'tower-export/1';
export const EXPORT_MAX_BYTES = 50_000;

// relay 는 공개 저장소다 — 글에 섞여 들어온 연락처 · 토큰은 싣지 않는다.
const SECRETS = [
  /\b(?:gh[pousr]_|github_pat_|sk-|xox[a-z]-|xnd_)[\w-]{8,}/g, /\beyJ[\w-]{10,}\.[\w-]+(?:\.[\w-]+)?/g, /\b\d{8,10}:[\w-]{30,}/g, /\bBearer\s+\S+/gi,
  /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, /(?<![\w#])(?:\+?62|0)[\s-]?8\d[\d\s-]{6,12}\d/g,
];
export const scrub = (s) => SECRETS.reduce((t, re) => t.replace(re, '[가림]'), s);

const clean = (v, max) => {
  if (typeof v === 'string') {
    const s = scrub(v.replace(/\x1b\[[0-9;]*m/g, '')).trim();
    return s.length > max ? `${s.slice(0, max - 1)}…` : s;
  }
  if (Array.isArray(v)) return v.map((x) => clean(x, max));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x, max)]));
  return v === undefined ? null : v;
};

const HELD_GROUP = { met: 'released', human: 'human' }; // 나머지(기다림 · 확인 불가 · 글 조건)는 waiting

/** 4판 화면 모델 → 내보낼 객체. */
export function buildExport(m) {
  const iso = (ms) => (Number.isFinite(ms) ? new Date(ms).toISOString() : null);
  const src = (source, atMs, unknown = []) => ({ source, at: iso(atMs), age_min: Number.isFinite(atMs) ? Math.max(0, Math.floor((m.nowMs - atMs) / 60_000)) : null, unknown: unknown.filter(Boolean) });
  const n = headCounts(m);
  const handAt = m.hand?.ageMin == null ? NaN : m.nowMs - m.hand.ageMin * 60_000;
  const held = { released: [], waiting: [], human: [] };
  for (const h of m.hubs) for (const x of h.held) {
    const state = x.met ? 'met' : x.cond?.state || 'none';
    held[HELD_GROUP[state] || 'waiting'].push({ id: x.id || null, title: x.title, hub: h.hub, state, why: waitOf(x), written: x.waiting_for || null, estimated: !!x.cond?.estimated, urgent_at: x.urgent_at || null });
  }
  const todo = (t) => ({ kind: t.kind, title: todoName(t), how: t.how || null, what: t.what || null, status: t.status || null, waiting_for: t.wait || null, source: t.src || null, prs: t.prs || [] });
  const data = {
    head: { running: n.running, held: n.held, kyu_now: n.todoNow, kyu_waiting: n.todoWait, problems: n.problems, runner: m.runnerStr, basis: m.hand?.hidden ? null : m.plan.basis?.text || null },
    hubs: m.hubs.map((h) => ({
      hub: h.hub, held: h.held.length, issued: h.issued.map((x) => ({ id: x.id, title: x.title, wait_min: x.ageSec == null ? null : Math.floor(x.ageSec / 60) })),
      running: h.running && { id: h.running.id, title: h.running.title, elapsed_min: h.running.elapsedMin, expected_min: h.running.expectedMin, model: h.running.model, state: h.running.state, level: h.running.level || null, reason: h.running.reason || null },
    })),
    held,
    kyu_todo: { now: m.plan.kyu_todo.filter((t) => !t.wait).map(todo), waiting: m.plan.kyu_todo.filter((t) => t.wait).map(todo) },
    problems: m.problems.map((p) => ({ msg: p.msg, where: p.where || null, at: iso(p.atMs), who: p.who || '오케', level: p.level })),
    sources: {
      hubs: src(m.localAir ? 'Air 러너 로컬' : 'GitHub runner-status', m.localAir ? m.nowMs : m.runnerAtMs, [m.runUnknown]),
      held: src('ledger/plan.json (손 기록) + PR · claim · 리포트로 계산', handAt, n.held.unknown),
      kyu_todo_hand: src('ledger/plan.json (손 기록)', handAt, n.held.unknown),
      kyu_todo_prs: src('GitHub 머지된 PR 본문', m.prAtMs ?? NaN, [m.todoPrUnknown]),
      kyu_events: src('ledger/kyu-events.jsonl', m.relayAtMs ?? NaN, [m.todoEventsUnknown]),
      problems: src('GitHub + Air 러너', m.ghUnknown ? NaN : m.relayAtMs ?? NaN, n.problems.unknown),
    },
  };
  const unknown = [...new Set(Object.values(data.sources).flatMap((s) => s.unknown))];
  const head = { schema: EXPORT_SCHEMA, generated_at: iso(m.nowMs), tower_version: m.version, unknown, shortened: false };
  // 50KB 안쪽 — 넘치면 항목은 지우지 않고 글만 짧게 자른다
  for (const max of [400, 200, 100, 50, 25]) {
    const out = { ...clean(head, 400), shortened: max < 400, ...clean(data, max) };
    if (Buffer.byteLength(JSON.stringify(out, null, 1)) <= EXPORT_MAX_BYTES) return out;
  }
  throw new Error(`내보내기가 ${EXPORT_MAX_BYTES}바이트를 넘음`);
}

/** 반쯤 쓴 파일을 읽히지 않게 옆에 쓰고 바꿔치기. 쓴 바이트 수를 돌려준다. */
export function writeExport(file, data) {
  const text = `${JSON.stringify(data, null, 1)}\n`;
  const tmp = `${file}.tmp-${process.pid}`;
  writeFileSync(tmp, text);
  renameSync(tmp, file);
  return Buffer.byteLength(text);
}
