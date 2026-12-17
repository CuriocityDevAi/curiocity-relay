// scripts/__tests__/tower-export-waits.test.mjs  M2-1213-AJ — 설계심 케이스 · 기다리는 까닭 · 바뀐 순서 집계 · #274 nit
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { emptyPlan, readPlan, validatePlan } from '../watch/plan.mjs';
import { mergeQueueAdds, trustChangeTimes } from '../watch/plan-freshness.mjs';
import { buildHubs, buildRunning, renderDetail, renderMain } from '../watch/tower-v4.mjs';
import { buildDetail, buildExport, contentHash } from '../watch/tower-export.mjs';
import { parseQueueText } from '../watch/export-category.mjs';
import { buildDetailLines } from '../watch/detail-view.mjs';
import { stripAnsi } from '../watch/text-width.mjs';

const NOW = Date.parse('2026-12-13T20:30:00+07:00');
const iso = (min) => new Date(NOW - min * 60_000).toISOString();
const QUEUE = 'M2-1213-Q\n분류: 도구\n설계심 케이스: `TC-12`\n\n# 쉬운 제목\n';
const change = (i, over = {}) => ({ at: iso(i % 600), hub: 'm2', item: `일감 ${i}`, from: '새로', to: '바로 발부', kind: 'dispatch', kyu_quote: '', ...over });
const raw = (over = {}) => ({ updated_at: iso(5), basis: { text: '기준', kyu_quote: '원문', at: iso(60) }, held: [], changes: [], kyu_todo: [], ...over });
const read = (p) => readPlan(mkdtempSync(join(tmpdir(), 'waits-')), { gitShow: () => JSON.stringify(p) });
const held = (title, over = {}) => ({ title, hub: 'm1', order: 1, req_ids: [], waiting_for: '', kyu_quote: '', ...over });

function model(plan = emptyPlan(), over = {}) {
  const issued = { m2: [{ id: 'M2-1213-R', title: '다음 일', ageSec: 30, simCase: 'TC-7' }] };
  const running = { m2: buildRunning({ fb: { id: 'M2-1213-Q', startedAt: iso(3) }, queue: { title: '도는 일', simCase: 'TC-12' }, nowMs: NOW }) };
  return { nowMs: NOW, timeHM: '20:30', version: '1.54', runnerStr: 'runner', sourceLine: '자료', plan, hubs: buildHubs({ plan, issued, running, nowMs: NOW }), problems: [], titles: new Map(), promptsByReqId: new Map(),
    hand: { ageMin: 5, hidden: false }, planAt: iso(5), archive: { rows: [], cats: [] }, ciUnknown: '조회 안 함', ciData: {}, ...over };
}
const screen = (m, sec) => renderDetail(m, { view: 'detail', sec }, { W: 160 }).lines.map(stripAnsi).join('\n');

describe('설계심 케이스', () => {
  it('큐 파일 머리에서 읽고, 없음 · 빈 자리표시는 null', () => {
    assert.equal(parseQueueText(QUEUE).simCase, 'TC-12');
    for (const v of ['없음', '-', '<ID>', '` `']) assert.equal(parseQueueText(`M2\n설계심 케이스: ${v}\n`).simCase, null, v);
    assert.equal(parseQueueText('M2\n글').simCase, null);
  });
  it('허브의 도는 일 · 발부 · 일감 상세에 나오고, 없는 줄은 null', () => {
    const m = model({ ...emptyPlan(), held: [held('보유')] });
    const x = { queue: new Map([['M2-1213-Q', parseQueueText(QUEUE)]]) };
    const d = buildExport(m, x); const t = buildDetail(m, x);
    const m2 = d.hubs.find((h) => h.hub === 'm2');
    assert.deepEqual([m2.running.sim_case, m2.issued[0].sim_case, d.held.waiting[0].sim_case, t.tasks['M2-1213-Q'].sim_case], ['TC-12', 'TC-7', null, 'TC-12']);
  });
  it('tower 상세 화면 두 곳에 한 줄', () => {
    const s = screen(model(), 'hubs');
    assert.match(s, /설계심\s+케이스 TC-12/); assert.match(s, /설계심\s+케이스 TC-7/);
    const f = join(mkdtempSync(join(tmpdir(), 'sim-')), 'q.md'); writeFileSync(f, QUEUE);
    const lines = (path) => buildDetailLines({ type: 'prompt', data: { id: 'M2-1213-Q' } }, { findQueueFilePath: () => path }).lines.join('\n');
    assert.match(lines(f), /설계심 케이스: TC-12/); assert.doesNotMatch(lines(null), /설계심 케이스/);
  });
});

describe('보유가 기다리는 까닭', () => {
  const rows = [held('a', { wait_kind: 'task', after: '#1 머지' }), held('b', { wait_kind: 'oke', after: '#1 머지' }), held('c', { wait_kind: 'kyu', after: '답' }), held('d'), held('e', { wait_kind: '모르는 값' }), held('f', { wait_kind: 'toString' })];
  it('적힌 그대로 · 없거나 모르는 값은 unknown · 줄은 숨기지 않음 · 같은 after 끼리 묶음', () => {
    const { plan, errors } = read(raw({ held: rows }));
    assert.deepEqual([errors, plan.held.length], [[], 6]);
    const d = buildExport(model(plan));
    assert.deepEqual(d.held.waiting.map((h) => [h.title, h.wait_kind, h.after]), [['a', 'task', '#1 머지'], ['b', 'oke', '#1 머지'], ['c', 'kyu', '답'], ['d', 'unknown', null], ['e', 'unknown', null], ['f', 'unknown', null]]);
    assert.deepEqual(d.held_waits.by_kind, { kyu: 1, task: 1, oke: 1, free: 0, later: 0, unknown: 3 });
    assert.deepEqual(d.held_waits.by_after, [{ after: '#1 머지', count: 2, wait_kinds: ['task', 'oke'] }, { after: '답', count: 1, wait_kinds: ['kyu'] }, { after: null, count: 3, wait_kinds: ['unknown'] }]);
    assert.equal(d.held_waits.kinds.unknown, '모름');
  });
  it('손 기록을 숨겼으면 0 이 아니라 모름', () => {
    const w = buildExport(model(emptyPlan(), { hand: { ageMin: 90, hidden: true } })).held_waits;
    assert.deepEqual([w.by_kind, w.by_after], [null, null]); assert.match(w.unknown, /낡아서/);
  });
});

describe('바뀐 순서', () => {
  it('40줄이 넘어도 읽기 · 검사 · 화면 · 파일이 모두 전부를 센다', () => {
    const changes = [...Array.from({ length: 120 }, (_, i) => change(i)), change(1, { item: 'A', kind: 'up', from: 3, to: 1, kyu_quote: '먼저' }), change(2, { item: 'A', kind: 'down', from: 1, to: 2, kyu_quote: '먼저' }),
      change(3, { item: 'B', kind: 'new', kyu_quote: '먼저' }), change(4, { item: 'C', kind: 'reorder', from: '앞', to: '뒤', kyu_quote: '나중에' }), change(5, { item: 'D', kind: 'reorder', from: '3번째', to: '1번째', kyu_quote: '나중에' })];
    assert.deepEqual(validatePlan(raw({ changes })), []);
    const { plan } = read(raw({ changes })); const m = model(plan);
    const { changes: c } = buildExport(m); const t = buildDetail(m);
    assert.deepEqual([plan.changes.length, c.count, c.rows.length + c.more, t.changes.groups.reduce((n, g) => n + g.rows.length, 0)], [125, 125, 125, 125]);
    assert.match(renderMain(m, { W: 160 }).map(stripAnsi).join('\n'), /바뀐 순서 \(125\)/);
    assert.deepEqual(c.by_kind, { new: 1, up: 2, down: 1, dispatch: 120, reorder: 1, close: 0 }); assert.equal(c.no_quote, 120);
    assert.deepEqual(c.by_quote.map((q) => [q.kyu_quote, q.items, q.moved]), [['먼저', 2, 1], ['나중에', 2, 2]]);
  });
  it('원문이 많으면 첫 파일은 10개 + 나머지 수, 둘째 파일은 전부', () => {
    const m = model(read(raw({ changes: Array.from({ length: 25 }, (_, i) => change(i, { kyu_quote: `원문 ${i}` })) })).plan);
    const c = buildExport(m).changes;
    assert.deepEqual([c.by_quote.length, c.more_quotes, buildDetail(m).changes.by_quote.length], [10, 15, 25]);
  });
});

describe('#274 nit', () => {
  const adds = [{ id: 'M1-1213-AF', hub: 'm1', at: iso(25), quote: '' }];
  it('"번호 · 제목" 으로 적은 발부는 한 줄이고 시각은 커밋 시각', () => {
    const plan = { ...emptyPlan(), changes: [change(0, { item: 'M1-1213-AF · 재리뷰', at: iso(-5) })] };
    const out = trustChangeTimes(mergeQueueAdds(plan, adds), adds, NOW, iso(10));
    assert.deepEqual(out.changes.map((c) => [c.item, c.at]), [['M1-1213-AF', iso(25)]]);
    const same = { ...plan, held: [held('M1-1213-AF · 재리뷰')] };
    assert.equal(mergeQueueAdds(same, adds).changes[0].item, 'M1-1213-AF · 재리뷰');
  });
  it('미래 시각은 계획 커밋 시각으로 — 지금이 흘러도 해시가 같다', () => {
    const plan = { ...emptyPlan(), changes: [change(0, { at: iso(-5), kind: 'up', from: 2, to: 1 })] };
    const hash = (now) => buildExport(model(trustChangeTimes(plan, [], now, iso(10)), { nowMs: now })).content_hash;
    assert.equal(trustChangeTimes(plan, [], NOW, iso(10)).changes[0].at, iso(10)); assert.equal(trustChangeTimes(plan, [], NOW).changes[0].at, iso(0));
    assert.equal(hash(NOW), hash(NOW + 60_000));
  });
  it('움직임 표시(trace)는 파일에 있고 해시에는 없다 · PR updated_at 도 해시에 없다', () => {
    const plan = { ...emptyPlan(), changes: [change(5, { item: 'M2-1213-R' })] };
    assert.deepEqual(buildExport(model(plan)).hubs.find((h) => h.hub === 'm2').issued[0].trace, { mark: '+', at: iso(5) });
    assert.equal(contentHash({ a: 1, trace: { mark: '+' }, updated_at: iso(1) }), contentHash({ a: 1, trace: null, updated_at: iso(9) }));
  });
  it('계획 갱신 시각은 화면과 파일이 같은 커밋 시각 · "r 로 새로" 는 파일에 없다', () => {
    const plan = { ...emptyPlan(), updated_at: iso(-30), basis: { text: '기준', kyu_quote: '원문', at: iso(60) } };
    const m = model(plan, { todoPrUnknown: 'GitHub 확인 불가(끊김) — r 로 새로' });
    assert.equal(buildExport(m).head.plan_updated_at, iso(5)); assert.match(screen(m, 'head'), /오케 계획 갱신 12-13 20:25/);
    const s = JSON.stringify([buildExport(m), buildDetail(m)]); assert.match(s, /확인 불가\(끊김\)/); assert.doesNotMatch(s, /r 로 새로/);
  });
});
