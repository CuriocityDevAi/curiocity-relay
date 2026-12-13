// scripts/__tests__/tower-origin.test.mjs  M1-1213-AL — 일감의 출처(정규: 사용자 요구 · 리뷰 / 파생: 재작업 · 오케 판단)
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { emptyPlan } from '../watch/plan.mjs';
import { parseQueueText } from '../watch/export-category.mjs';
import { toLatinKeys } from '../watch/hangul-keys.mjs';
import { guessOrigin, normOrigin, originFor, originOfChange, tagOf } from '../watch/origin.mjs';
import { buildPrQuery, parsePrResponse } from '../watch/pr-truth.mjs';
import { SECTIONS, applyKey, buildHubs, buildRunning, initialState, renderDetail, renderMain } from '../watch/tower-v4.mjs';
import { buildDetail, buildExport } from '../watch/tower-export.mjs';
import { displayWidth, stripAnsi } from '../watch/text-width.mjs';

const NOW = Date.parse('2026-12-13T23:10:00+07:00');
const iso = (min) => new Date(NOW - min * 60_000).toISOString();
const held = (title, over = {}) => ({ title, hub: 'm1', order: 1, req_ids: [], waiting_for: '', kyu_quote: '', ...over });
const change = (item, over = {}) => ({ at: iso(5), hub: 'm1', item, from: '새로', to: '바로 발부', kind: 'dispatch', kyu_quote: '', ...over });

// 사용자 요구 1(머리 줄) · 리뷰 1(추정) · 재작업 1(머리 줄 · 2번) · 오케 판단 1(plan.json) · 모름 1
function model(over = {}) {
  const plan = { ...emptyPlan(), held: [held('오케가 낸 조사'), held('아무 표시 없는 일')],
    changes: [change('오케가 낸 조사', { origin: 'oke', at: iso(3) }), change('M0-1213-A', { hub: 'm0' }), change('M2-1213-B', { hub: 'm2', kind: 'up', from: 2, to: 1 }), change('아무 표시 없는 일')] };
  const running = { m0: buildRunning({ fb: { id: 'M0-1213-A', startedAt: iso(5) }, queue: { title: 'relay #284 세 번째 리뷰 — 판정' }, nowMs: NOW }) };
  const issued = { m1: [{ id: 'M1-1213-C', title: '새 칸 넣기', ageSec: 5 }], m2: [{ id: 'M2-1213-B', title: 'relay #291 리뷰 — D8', ageSec: 5 }] };
  return { nowMs: NOW, timeHM: '23:10', version: '1.55', runnerStr: 'runner', sourceLine: '자료', plan, hubs: buildHubs({ plan, issued, running, nowMs: NOW }), problems: [], promptsByReqId: new Map(),
    titles: new Map([['M0-1213-A', 'relay #284 세 번째 리뷰 — 판정'], ['M2-1213-B', 'relay #291 리뷰 — D8']]), originDecl: new Map([['M1-1213-C', 'kyu'], ['M0-1213-A', 'rework']]), returned: new Map([['relay#284', { returned: 2, at_least: false }]]),
    hand: { ageMin: 5, hidden: false }, planAt: iso(5), archive: { rows: [], cats: [] }, ciUnknown: '조회 안 함', ciData: {}, ...over };
}
const main = (m, o = {}) => renderMain(m, { W: 160, ...o }).map(stripAnsi).join('\n');

describe('출처 읽기', () => {
  it('머리의 출처 줄 네 가지 · 없거나 채우지 않은 틀은 null · 본문의 글은 읽지 않는다', () => {
    const q = (l) => parseQueueText(`M1-1213-X\n모델: opus\n${l}\n\n# 제목`).origin;
    assert.deepEqual(['출처: 사용자 요구', '출처: 리뷰', '출처: 재작업 (2번째)', '출처: **오케 판단**'].map(q), ['kyu', 'review', 'rework', 'oke']);
    assert.deepEqual(['예상: 3분', '출처: 사용자 요구 | 리뷰 | 재작업 | 오케 판단', '출처: GitHub'].map(q), [null, null, null]);
    assert.equal(parseQueueText(`M1\n${'\n'.repeat(15)}출처: 리뷰`).origin, null);
    assert.equal(normOrigin('toString'), null);
  });
  it('제목 추정 규칙 — 실제 제목', () => {
    const rows = [['relay #291 리뷰 — 설계심 D8 제안 쌓기', 'review'], ['relay #286 리뷰 — 설계심 D7b + D7a 뒤처리', 'review'], ['QR 주문 두 번째 반품 리뷰 — 나머지 돈', 'review'], ['relay #284 세 번째 리뷰 — 판정', 'rework'], ['relay #274 재리뷰 — tower', 'rework'],
      ['relay #271 — 재리뷰 blocker 닫기', 'rework'], ['#259 리뷰 수정 — 말풍선', 'rework'], ['#566 마무리 2 — 갇힌 주문', 'rework'], ['storeport #582 무거운 검사 실패 진단 — 손님 화면만 고친 PR', 'oke'], ['손님 화면 글자 크기', null], ['', null]];
    for (const [t, want] of rows) assert.equal(guessOrigin(t), want, t);
  });
  it('순서: 머리 줄 → plan.json → 추정 → 모름 · 바뀐 순서 줄은 그 줄의 값이 먼저', () => {
    const m = model({ plan: { ...emptyPlan(), changes: [change('M1-1213-C · 제목', { origin: 'oke' }), change('M1-1213-D · 제목', { origin: 'review' })] } });
    assert.equal(originFor(m, { id: 'M1-1213-C', title: 'x 재리뷰' }).origin, 'kyu');
    assert.deepEqual([originFor(m, { id: 'M1-1213-D', title: 'x 재리뷰' }).origin, originFor(m, { id: 'M1-1213-D' }).guess], ['review', false]);
    assert.deepEqual([originFor(m, { id: 'M1-1213-E', title: 'x 재리뷰' }).origin, originFor(m, { id: 'M1-1213-E', title: 'x 재리뷰' }).guess], ['rework', true]);
    assert.equal(originOfChange(m, m.plan.changes[0]).origin, 'oke');
    assert.equal(originFor(m, { title: '모르는 일' }).origin, 'unknown');
  });
});

describe('되돌아온 횟수', () => {
  const body = (t) => ({ createdAt: iso(1), body: t });
  const answer = (comments) => ({ data: { m_storeport: { pullRequests: { nodes: [] } }, m_fork: { pullRequests: { nodes: [] } }, p0: { pullRequest: { state: 'OPEN', comments } }, p1: { pullRequest: { state: 'OPEN' } } } });
  it('재작업 PR 만 리뷰 글까지 묻고 CHANGES 판정만 센다 · 묻지 않은 PR 은 0 이 아니라 없음', () => {
    const q = buildPrQuery(['relay#284', 'relay#1'], ['relay#284']);
    assert.equal(q.match(/comments\(/g).length, 1);
    const r = parsePrResponse(answer({ totalCount: 60, nodes: [body('CHANGES · 이유'), body('APPROVE'), body('그냥 글'), body('CHANGES')] }), ['relay#284', 'relay#1']);
    assert.deepEqual([...r.returned], [['relay#284', { returned: 2, at_least: true }]]);
  });
  it('딱지: 숫자 · 모름이면 숫자 없음 · 추정이면 ? · 5칸 안', () => {
    const tag = (returned, guess = false) => tagOf({ origin: 'rework', guess, rework: { returned, at_least: false } });
    assert.deepEqual([tag(2), tag(null), tag(3, true), tag(12, true), tagOf({ origin: 'unknown', guess: false })], ['재2', '재', '재3?', '재9+?', '?']);
    assert.ok(displayWidth(tag(12, true)) <= 5);
    assert.equal(originFor(model({ returned: undefined }), { id: 'M0-1213-A', title: 'relay #284 재리뷰' }).rework.returned, null);
  });
});

describe('화면 ↔ 파일', () => {
  it('맨 위 요약의 건수 = 파일의 건수 = 줄을 하나씩 센 것', () => {
    const m = model(); const d = buildExport(m); const t = d.head.origins.tasks;
    assert.match(main(m), /일감 5 = 정규 2\(사용자 요구 1 · 리뷰 1\) · 파생 2\(재작업 1 · 오케 판단 1\) · 모름 1 · 추정 1건 포함/);
    assert.deepEqual(t, { total: 5, regular: 2, derived: 2, kyu: 1, review: 1, rework: 1, oke: 1, unknown: 1, guessed: 1 });
    const rows = [...d.hubs.flatMap((h) => [h.running, ...h.issued].filter(Boolean)), ...Object.values(d.held).flat()];
    for (const k of ['kyu', 'review', 'rework', 'oke', 'unknown']) assert.equal(rows.filter((r) => r.origin === k).length, t[k], k);
    for (const k of Object.keys(t)) assert.equal(d.hubs.reduce((s, h) => s + h.by_origin[k], 0), t[k], k);
  });
  it('일감 · 바뀐 순서 · 일감 상세의 칸 · 판 번호는 그대로', () => {
    const m = model(); const d = buildExport(m); const t = buildDetail(m);
    assert.deepEqual([d.schema, t.schema], ['tower-export/2', 'tower-export-detail/2']);
    const run = d.hubs.find((h) => h.hub === 'm0').running;
    assert.deepEqual([run.origin, run.origin_guess, run.origin_group, run.rework], ['rework', false, 'derived', { pr: 'relay#284', returned: 2, at_least: false }]);
    assert.deepEqual([t.tasks['M0-1213-A'].origin, t.tasks['M2-1213-B'].origin, t.tasks['M2-1213-B'].origin_guess], ['rework', 'review', true]);
    const c = Object.fromEntries(d.changes.rows.map((r) => [r.title, r.origin]));
    assert.deepEqual([c['오케가 낸 조사'], c['아무 표시 없는 일'], d.changes.by_origin.total, t.changes.groups.flatMap((g) => g.rows).every((r) => r.origin)], ['oke', 'unknown', 4, true]);
    const s = renderDetail(m, { view: 'detail', sec: 'changes' }, { W: 160 }).lines.map(stripAnsi).join('\n');
    const b = d.changes.by_origin; assert.ok(s.includes(`정규 ${b.regular}(사용자 요구 ${b.kyu} · 리뷰 ${b.review}) · 파생 ${b.derived}(재작업 ${b.rework} · 오케 판단 ${b.oke})`), s);
  });
  it('손 기록을 숨겼으면 보유의 출처를 0 으로 단정하지 않는다', () => {
    const m = model({ hand: { ageMin: 90, hidden: true } });
    assert.match(main(m), /일감 5\+\? = .*오케 보유 모름/); assert.match(buildExport(m).head.origins.unknown.join(), /낡아서/);
  });
});

describe('거르기 (o)', () => {
  const press = (st, key, m) => applyKey(st, toLatinKeys(key), m).state;
  it('전체 → 정규 → 파생 → 전체 · 한글 자판(ㅐ)도 같다 · 다른 상세에서는 안 먹는다', () => {
    const m = model();
    for (const key of ['o', 'O', 'ㅐ', 'ㅒ']) {
      const seen = []; let st = initialState();
      for (let i = 0; i < 3; i++) { st = press(st, key, m); seen.push(st.origin); }
      assert.deepEqual(seen, ['regular', 'derived', null], key);
    }
    assert.equal(press({ ...initialState(), view: 'detail', sec: 'archive' }, 'o', m).origin, null);
    assert.equal(press({ ...initialState(), view: 'detail', sec: 'hubs' }, 'o', m).origin, 'regular');
  });
  it('그 묶음만 보이고, 가린 것은 몇 개인지 · 허브가 쉬는 것처럼 보이지 않게', () => {
    const m = model();
    const reg = main(m, { origin: 'regular' }); const der = main(m, { origin: 'derived' });
    assert.match(reg, /정규만 보는 중/); assert.match(reg, /M1-1213-C/); assert.match(reg, /M2-1213-B/); assert.match(reg, /└ 지금 M0-1213-A 하는 중 — 거르기로 가림/); assert.match(reg, /가림 2/);
    assert.match(reg, /바뀐 순서 \(1\/4\)/); assert.match(reg, /허브 큐 \(m0 0 · m1 1 · m2 1/);
    assert.match(der, /파생만 보는 중/); assert.match(der, /재2 +M0-1213-A/); assert.match(der, /┊◌ 판 오케가 낸 조사/); assert.doesNotMatch(der, /\[요 M1-1213-C/);
    const hubs = renderDetail(m, { view: 'detail', sec: 'hubs', origin: 'regular' }, { W: 160 }).lines.map(stripAnsi).join('\n');
    assert.match(hubs, /정규 · 리뷰 \(추정\)/); assert.match(hubs, /거르기로 가림 2/); assert.doesNotMatch(hubs, /오케가 낸 조사/);
    assert.equal(renderDetail(m, { view: 'detail', sec: 'changes', origin: 'derived' }, { W: 160 }).lines.map(stripAnsi).filter((l) => /\[(정규|모름)/.test(l)).length, 0);
  });
  it('좁은 터미널(80 · 112)에서도 어느 줄도 폭을 넘지 않고 일감 번호가 남는다', () => {
    const m = model();
    for (const W of [80, 112, 160]) for (const origin of [null, 'regular', 'derived']) {
      const all = [...renderMain(m, { W, origin }), ...SECTIONS.flatMap((sec) => renderDetail(m, { ...initialState(), view: 'detail', sec, origin }, { W }).lines)].map(stripAnsi);
      for (const l of all) assert.ok(displayWidth(l) < W, `${W} ${l}`);
      if (!origin) for (const id of ['M0-1213-A', 'M1-1213-C', 'M2-1213-B']) assert.ok(all.some((l) => l.includes(id)), `${W} ${id}`);
    }
  });
});
