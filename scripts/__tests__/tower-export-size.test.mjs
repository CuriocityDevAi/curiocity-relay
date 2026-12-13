// scripts/__tests__/tower-export-size.test.mjs  M0-1214-E — 일감이 2배 · 4배여도 첫 파일은 상한 안쪽 · 줄과 건수 보존 · 잘림은 보이게
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildHubs } from '../watch/tower-v4.mjs';
import { EXPORT_MAX_BYTES, buildDetail, buildExport, countCut, searchText, shrinkMain } from '../watch/tower-export.mjs';
import { model } from './tower-export-v2.test.mjs';

const NOW = Date.parse('2026-12-13T19:30:00+07:00');
const iso = (min) => new Date(NOW - min * 60_000).toISOString();
const LISTS = ['problems', 'kyu_todo.now', 'kyu_todo.waiting', 'held.released', 'held.waiting', 'held.human', 'prs.open', 'archive.rows'];
const at = (d, path) => path.split('.').reduce((v, k) => v[k], d);
const say = (what, i, len) => `${what} ${i} ${'가나다 '.repeat(Math.ceil(len / 4))}`.slice(0, len);

/** 12-14 02:20 실제 파일의 줄 수(보유 29 · 할 일 25 · PR 31 · 보관함 13)와 줄당 바이트(671 · 716 · 1063 · 523)를 본뜬 자료의 n 배. */
function scaled(n) {
  const m = model();
  m.plan.held = Array.from({ length: 29 * n }, (_, i) => ({ title: say('보유', i, 35), hub: 'm1', req_ids: ['R001'], waiting_for: say('까닭', i, 25), after: say('앞일', i, 14), wait_kind: 'task', kyu_quote: i % 7 ? `원문 ${i}` : say('긴 원문', i, 200), cond: { state: i % 5 < 2 ? 'human' : 'none', label: '' } }));
  m.plan.kyu_todo = Array.from({ length: 25 * n }, (_, i) => ({ kind: '실기', title: say('할 일', i, 40), what: say('무엇', i, 72), how: say('방법', i, 42), status: say('상태', i, 24), req_ids: [], kyu_quote: say('말', i, 18), src: '손 기록', wait: i % 4 ? say('조건', i, 26) : null }));
  m.hubs = buildHubs({ plan: m.plan, nowMs: NOW });
  m.archive.rows = Array.from({ length: 13 * n }, (_, i) => ({ ...m.archive.rows[0], id: `R${100 + i}`, title: say('보관', i, 35), star: i + 1, req: { text_versions: [{ at: iso(99), text: say('보관 원문', i, 90) }] } }));
  const id = (i) => `M1-${1000 + i}-A`;
  const open = Array.from({ length: 31 * n }, (_, i) => ({ ref: `relay#${i + 1}`, repo: 'relay', number: i + 1, title: say('feat', i, 45), branch: id(i), draft: false, createdAt: iso(9000), updatedAt: iso((i * 37) % 997), mergedAt: null, paths: ['scripts/tower.mjs'], ci: 'SUCCESS', headAt: iso(90), commentsCut: false, reviews: [{ verdict: 'CHANGES', at: iso(20), who: 'R0-1213-A', reason: say('되돌림', i, 30) }] }));
  const queue = new Map(open.map((p, i) => [id(i), { title: say('쉬운 제목', i, 35), quote: say('원장', i, 160) }]));
  return [m, { queue, facts: { prs: { open, openTotal: open.length, merged: [], cloudLimit: 8 }, prsError: null, runs: [], runsError: null, cloudUsed: 0, atMs: NOW } }];
}

describe('첫 파일 크기 (M0-1214-E)', () => {
  for (const n of [1, 2, 4]) {
    it(`일감 ${n}배: 상한 안쪽 · 줄과 건수 보존 · 잘린 칸마다 표시`, (t) => {
      const [m, x] = scaled(n);
      const d = buildExport(m, x); const { full } = buildDetail(m, x);
      const size = Buffer.byteLength(`${JSON.stringify(d)}\n`);
      t.diagnostic(`${n}배 ${size}바이트 · 잘린 칸 ${d.shortened_fields} · 넘긴 줄 ${LISTS.reduce((s, k) => s + d.rows[k].total - d.rows[k].here, 0)}`);
      assert.ok(size <= EXPORT_MAX_BYTES, `${size}`); assert.equal(d.oversize, undefined);

      // 줄 수 · 건수
      const want = { 'held.waiting': null, 'kyu_todo.now': m.plan.kyu_todo.filter((k) => !k.wait).length, 'kyu_todo.waiting': m.plan.kyu_todo.filter((k) => k.wait).length, 'prs.open': 31 * n, 'archive.rows': 13 * n, problems: 1 };
      for (const k of LISTS) {
        assert.deepEqual(d.rows[k], { total: at(full, k).length, here: at(d, k).length }, k);
        if (want[k] != null) assert.equal(d.rows[k].total, want[k], k);
      }
      assert.equal(['released', 'waiting', 'human'].reduce((s, k) => s + d.rows[`held.${k}`].total, 0), 29 * n);
      assert.deepEqual([d.prs.count, d.archive.count], [31 * n, 13 * n]);
      assert.deepEqual(['problems', 'kyu_todo.now', 'held.human'].map((k) => d.rows[k].total - d.rows[k].here), [0, 0, 0], '지금 볼 줄은 넘기지 않는다');

      // 잘림: 글 끝의 표시 · full_length = 온전한 글의 길이 · 자르지 않은 글은 온전한 글과 같음
      let marked = 0;
      const same = (a, b, where) => {
        if (typeof a === 'string') return assert.equal(a, b, where);
        if (!a || typeof a !== 'object') return undefined;
        for (const [k, v] of Object.entries(a)) {
          if (k === 'truncated' || k === 'full_length') continue;
          const orig = a.full_length?.[k];
          if (orig == null) { same(v, b[k], `${where}.${k}`); continue; }
          marked += 1;
          assert.equal(orig, b[k].length, `${where}.${k}`); assert.ok(v.endsWith(`…(잘림 · 원래 ${orig}자)`), v); assert.equal(a.truncated, true);
        }
        return undefined;
      };
      for (const k of LISTS) {
        const key = (r) => r.ref || (k === 'archive.rows' ? r.id : r.title);
        const byKey = k === 'prs.open' ? new Map(at(full, k).map((r) => [key(r), r])) : null;
        at(d, k).forEach((r, i) => same(r, byKey ? byKey.get(key(r)) : at(full, k)[i], `${k}[${i}]`));
      }
      assert.equal(d.shortened, marked > 0); assert.ok(d.shortened_fields >= marked);
      if (n <= 2) assert.equal(d.shortened_fields, 0);
      if (n === 4) assert.ok(marked > 0, '4배 자료는 자르기까지 가야 이 시험이 뜻이 있다');
    });
  }
  it('넘기는 PR 은 가장 오래 안 움직인 것부터 · 남은 줄의 순서는 그대로', () => {
    const [m, x] = scaled(2); const d = buildExport(m, x); const all = buildDetail(m, x).full.prs.open;
    const here = new Set(d.prs.open.map((p) => p.ref)); const gone = all.filter((p) => !here.has(p.ref));
    assert.ok(gone.length > 0);
    assert.ok(Math.max(...gone.map((p) => Date.parse(p.updated_at))) <= Math.min(...d.prs.open.map((p) => Date.parse(p.updated_at))));
    assert.deepEqual(d.prs.open.map((p) => p.ref), all.filter((p) => here.has(p.ref)).map((p) => p.ref));
  });
  it('찾기 글은 한 번만 싣고, 이어 붙이면 빠진 낱말이 없다', () => {
    const [m, x] = scaled(1); const d = buildExport(m, x);
    assert.deepEqual(d.search_fields, ['id', 'title', 'pr_title', 'msg', 'kyu_quote', 'search']);
    const h = d.held.human[0]; assert.equal(h.search, ''); assert.ok(searchText(h).includes(h.title) && searchText(h).includes(h.kyu_quote));
    const p = d.prs.open[3]; assert.ok(!p.search.includes(p.title)); for (const w of ['M1-1003-A', 'relay #4', '쉬운 제목 3', '원장 3']) assert.ok(searchText(p).includes(w), w);
    const r = d.archive.rows[0]; for (const w of ['R100', '보관 0', '보관 원문 0']) assert.ok(searchText(r).includes(w), w);
  });
  it('줄일 수 없을 만큼 크면 조용히 넘기지 않고 oversize 로 알린다', () => {
    const [m, x] = scaled(1); const d = shrinkMain(buildExport(m, x), 5_000);
    assert.equal(d.oversize, true); assert.equal(d.shortened_fields, countCut(d));
  });
});
