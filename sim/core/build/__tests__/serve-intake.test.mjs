// M0-1217-PA — GET /sim/intake?ids= : 60초 캐시 · 없는 id 빈값 · 옛 확인(acked) 같이.
// 실행: node --test sim/core/build/__tests__/serve-intake.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';

process.env.SIM_CHANNEL_DIR = path.join(os.tmpdir(), 'no-such-channel-' + process.pid); // 실제 채널을 절대 열지 않는다
const { makeIntakeRoutes, parseIds, INTAKE_CACHE_MS } = await import('../routes/intake.mjs');
const { handleRoute } = await import('../routes/index.mjs');

function rig({ channelOn = true } = {}) {
  let t = 1_000_000;
  const calls = { pull: 0, read: [] };
  const routes = makeIntakeRoutes({
    pull: async () => { calls.pull++; return { ok: true }; },
    read: (ids) => { calls.read.push(ids); return { items: Object.fromEntries(ids.map((id) => [id, id === 'BB-1' ? { state: 'received' } : null])), watch: null }; },
    acks: (ids) => ({ acked: ids.filter((id) => id === 'BB-2') }),
    now: () => t,
  });
  const sent = [];
  const ctx = { inboxDir: os.tmpdir(), channelOn, tokenOk: () => true, sendJson: (_r, status, json) => sent.push([status, json]) };
  const ask = async (ids) => { await handleRoute({ req: {}, res: {}, method: 'GET', urlPath: '/sim/intake', query: { ids } }, ctx, routes); return sent.at(-1); };
  return { ask, calls, tick: (ms) => { t += ms; } };
}

describe('/sim/intake', () => {
  it('없는 id 는 null · 있는 것은 그대로 · 옛 확인은 acked 로', async () => {
    const { ask } = rig();
    const [status, json] = await ask('BB-1,BB-2,BB-9');
    assert.equal(status, 200);
    assert.deepEqual(json.items, { 'BB-1': { state: 'received' }, 'BB-2': null, 'BB-9': null });
    assert.deepEqual(json.acked, ['BB-2']);
    assert.equal(json.watch, null);
  });
  it('채널 받아 오기는 60초에 한 번 — 그 사이엔 읽기만', async () => {
    const { ask, calls, tick } = rig();
    assert.equal(INTAKE_CACHE_MS, 60_000);
    assert.equal((await ask('BB-1'))[1].pulled, true);
    tick(30_000);
    assert.equal((await ask('BB-1'))[1].pulled, false);
    tick(29_999);
    await ask('BB-1');
    assert.equal(calls.pull, 1);
    tick(1);
    assert.equal((await ask('BB-1'))[1].pulled, true);
    assert.equal(calls.pull, 2);
    assert.equal(calls.read.length, 4); // 읽기는 매번 (파일 읽기만 · 싸다)
  });
  it('채널이 꺼져 있으면 받아 오지 않는다 · ids 가 비어도 답한다', async () => {
    const { ask, calls } = rig({ channelOn: false });
    const [, json] = await ask('');
    assert.equal(calls.pull, 0);
    assert.deepEqual(json.items, {});
    assert.deepEqual(json.acked, []);
  });
  it('ids 고르기 — 이상한 것 · _watch · 겹침 빼고 50개까지', () => {
    assert.deepEqual(parseIds('BB-1, ../x,_watch,BB-1,,FC-2'), ['BB-1', 'FC-2']);
    assert.deepEqual(parseIds(undefined), []);
    assert.equal(parseIds(Array.from({ length: 80 }, (_, i) => 'BB-' + i).join(',')).length, 50);
  });
  it('주소표(routes/index.mjs)에 올라 있다', async () => {
    const sent = [];
    const ctx = { inboxDir: os.tmpdir(), channelOn: false, tokenOk: () => true, sendJson: (_r, s, j) => sent.push([s, j]) };
    assert.equal(await handleRoute({ req: {}, res: {}, method: 'GET', urlPath: '/sim/intake', query: { ids: 'BB-1' } }, ctx), true);
    assert.equal(sent[0][0], 200);
    assert.deepEqual(sent[0][1].items, { 'BB-1': null });
  });
});
