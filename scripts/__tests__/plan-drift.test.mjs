// M1-1212-H: 계획·사실 대조 판정 · first_seen · 30분 알림 1번 · tower 문제 줄
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { carryFirstSeen, decideDriftNotify, detectDrift, driftProblem, NOTIFY_AFTER_MS } from '../watch/plan-drift-core.mjs';
import { closedReqIdsFrom } from '../plan-drift.mjs';

const MIN = 60_000;
const NOW = Date.parse('2026-12-12T12:00:00Z');
const iso = (minAgo) => new Date(NOW - minAgo * MIN).toISOString();
const plan = (o = {}) => ({ updated_at: iso(60), held: [], changes: [], kyu_todo: [], next: [], ...o });
const base = { queueAdds: [], queueAt: null, mergedIds: new Set(), isDone: () => false, closedReqIds: new Set(), nowMs: NOW };

describe('detectDrift', () => {
  test('깨끗하면 0건', () => assert.deepEqual(detectDrift({ ...base, plan: plan() }), []));

  test('계획 고친 뒤 발부됐는데 줄 없음 → queue_no_plan', () => {
    const r = detectDrift({ ...base, plan: plan(), queueAdds: [{ id: 'M1-1299-A', hub: 'm1', at: iso(30) }] });
    assert.deepEqual(r.map((x) => [x.kind, x.id]), [['queue_no_plan', 'M1-1299-A']]);
  });
  test('같은 발부가 changes 에 있으면 정상 · 계획 고치기 전 발부도 정상', () => {
    const p = plan({ changes: [{ kind: 'dispatch', item: 'M1-1299-A' }] });
    assert.equal(detectDrift({ ...base, plan: p, queueAdds: [{ id: 'M1-1299-A', hub: 'm1', at: iso(30) }] }).length, 0);
    assert.equal(detectDrift({ ...base, plan: plan(), queueAdds: [{ id: 'M1-1299-B', hub: 'm1', at: iso(90) }] }).length, 0);
  });
  test('보유 줄 기다림이 끝남(claim done) → held_met · 아직이면 정상', () => {
    const p = plan({ held: [{ title: 'T', hub: 'm1', order: 1, waiting_for: 'M1-1299-A 끝나면' }] });
    assert.equal(detectDrift({ ...base, plan: p }).length, 0);
    const r = detectDrift({ ...base, plan: p, isDone: (id) => id === 'M1-1299-A' });
    assert.deepEqual(r.map((x) => x.kind), ['held_met']);
  });
  test('"머지" 를 기다리면 머지된 것만 인정', () => {
    const p = plan({ held: [{ title: 'T', hub: 'm1', order: 1, waiting_for: 'M1-1299-A 머지되면' }] });
    assert.equal(detectDrift({ ...base, plan: p, isDone: () => true }).length, 0);
    assert.equal(detectDrift({ ...base, plan: p, mergedIds: new Set(['M1-1299-A']) }).length, 1);
  });
  test('Kyu 가 같이 기다리는 줄은 건드리지 않음', () => {
    const p = plan({ held: [{ title: 'T', hub: 'm1', order: 1, waiting_for: 'M1-1299-A 끝나고 Kyu 실기 뒤' }] });
    assert.equal(detectDrift({ ...base, plan: p, isDone: () => true }).length, 0);
  });
  test('다음 줄 기다림 끝남 → next_met', () => {
    const p = plan({ next: [{ order: 1, title: 'N', waiting_for: 'M3-1299-C · M1-1299-G 끝나면' }] });
    assert.deepEqual(detectDrift({ ...base, plan: p, isDone: () => true }).map((x) => x.kind), ['next_met']);
    assert.equal(detectDrift({ ...base, plan: p, isDone: (id) => id === 'M3-1299-C' }).length, 0);
  });
  test('Kyu 할 일 요구가 전부 닫힘 → todo_closed · 하나라도 열려 있거나 req 없음이면 정상', () => {
    const p = plan({ kyu_todo: [{ title: 'A', req_ids: ['R1', 'R2'] }, { title: 'B', req_ids: [] }] });
    assert.equal(detectDrift({ ...base, plan: p, closedReqIds: new Set(['R1']) }).length, 0);
    assert.deepEqual(detectDrift({ ...base, plan: p, closedReqIds: new Set(['R1', 'R2']) }).map((x) => x.kind), ['todo_closed']);
  });
  test('마지막 queue 커밋보다 plan 이 오래됨 → plan_stale N분', () => {
    const r = detectDrift({ ...base, plan: plan({ updated_at: iso(45) }), queueAt: iso(10) });
    assert.equal(r[0].kind, 'plan_stale'); assert.match(r[0].msg, /45분/);
    assert.equal(detectDrift({ ...base, plan: plan({ updated_at: iso(5) }), queueAt: iso(10) }).length, 0);
  });
});

describe('carryFirstSeen · decideDriftNotify — 30분 넘게 그대로면 1번', () => {
  const item = (key) => ({ key, kind: 'k', id: key, msg: `m-${key}` });
  test('first_seen 이어붙이기 · 사라진 건 버림', () => {
    const prev = { items: [{ key: 'a', first_seen: iso(40) }, { key: 'gone', first_seen: iso(50) }] };
    const r = carryFirstSeen(prev, [item('a'), item('b')], iso(0));
    assert.deepEqual(r.map((x) => [x.key, x.first_seen]), [['a', iso(40)], ['b', iso(0)]]);
  });
  test('30분 전엔 안 보내고, 넘으면 1번, 그 뒤 같은 건 안 보냄', () => {
    const young = [{ ...item('a'), first_seen: iso(29) }];
    assert.equal(decideDriftNotify(young, {}, NOW).send, false);
    const old = [{ ...item('a'), first_seen: iso(31) }, { ...item('b'), first_seen: iso(1) }];
    const r1 = decideDriftNotify(old, {}, NOW);
    assert.equal(r1.send, true); assert.match(r1.text, /1건/); assert.match(r1.text, /m-a/); assert.doesNotMatch(r1.text, /m-b/);
    assert.equal(decideDriftNotify(old, r1.memo, NOW + 5 * MIN).send, false);
  });
  test('고쳐졌다가 다시 생기면 또 30분 뒤 알림 (memo 에서 빠짐)', () => {
    const old = [{ ...item('a'), first_seen: iso(31) }];
    const r1 = decideDriftNotify(old, {}, NOW);
    const r2 = decideDriftNotify([], r1.memo, NOW + 5 * MIN);
    assert.deepEqual(r2.memo.notified, {});
    assert.equal(decideDriftNotify([{ ...item('a'), first_seen: new Date(NOW + 6 * MIN).toISOString() }], r2.memo, NOW + 6 * MIN + NOTIFY_AFTER_MS).send, true);
  });
  test('6건 이상은 5줄 + 외 N건', () => {
    const many = Array.from({ length: 7 }, (_, i) => ({ ...item(`k${i}`), first_seen: iso(40) }));
    assert.match(decideDriftNotify(many, {}, NOW).text, /외 2건/);
  });
});

describe('driftProblem (tower 문제 섹션)', () => {
  const d = (min, n) => ({ at: iso(min), items: Array.from({ length: n }, (_, i) => ({ msg: `x${i}` })) });
  test('표시 · 숨김 조건', () => {
    assert.equal(driftProblem(null, NOW), null);
    assert.equal(driftProblem(d(1, 0), NOW), null);
    assert.equal(driftProblem(d(25, 2), NOW), null);  // 스크립트 멈춤 → 거짓 경보 안 냄
    const p = driftProblem(d(3, 2), NOW);
    assert.equal(p.level, 'yellow'); assert.match(p.msg, /^계획 어긋남 2 — x0 외$/);
  });
});

describe('closedReqIdsFrom', () => {
  test('마지막 줄 기준 · 깨진 줄 무시', () => {
    const t = [JSON.stringify({ id: 'R1', state_manual: '동결' }), 'garbage', JSON.stringify({ id: 'R2', state_manual: '진행' })].join('\n');
    const closed = closedReqIdsFrom(t);
    assert.equal(closed.has('R2'), false);
  });
});
