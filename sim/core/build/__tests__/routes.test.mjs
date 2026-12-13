// M3-1213-T — 화면별 주소표: 토큰 · 사용 기록 · 받아 오기는 사용이 아님.
import { describe, it, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { lastInboxWrite } from '../../../../scripts/ds-core.mjs';

process.env.SIM_CHANNEL_DIR = path.join(os.tmpdir(), 'no-such-channel-' + process.pid); // 실제 채널을 절대 열지 않는다
const { handleRoute } = await import('../routes/index.mjs');

const inbox = fs.mkdtempSync(path.join(os.tmpdir(), 'routes-'));
after(() => fs.rmSync(inbox, { recursive: true, force: true }));
let sent;
const ctx = (more = {}) => ({
  inboxDir: inbox, channelOn: true, tokenOk: () => true, reject403: () => { sent.push([403]); }, scrub: (b) => b, readBody: async () => ({ a: 1 }),
  sendJson: (_res, status, json) => { sent.push([status, json]); }, ...more,
});
const ask = (method, urlPath, c, routes) => handleRoute({ req: {}, res: {}, method, urlPath, query: {} }, c, routes);
beforeEach(() => { sent = []; for (const f of fs.readdirSync(inbox)) fs.rmSync(path.join(inbox, f)); });

const ROUTES = [
  { method: 'POST', path: '/sim/x', handle: ({ body }) => ({ ok: true, got: body }) },
  { method: 'POST', path: '/sim/refused', handle: () => ({ status: 409, ok: false, error: '이미 있음' }) },
  { method: 'POST', path: '/sim/quiet', use: false, handle: () => ({ ok: true }) },
  { method: 'POST', path: '/sim/boom', handle: () => { throw new Error('고장'); } },
  { method: 'GET', path: /^\/sim\/y\/([^/]+)$/, handle: ({ params }) => ({ ok: true, params }) },
];

describe('화면별 주소표', () => {
  it('누른 것(쓰기 성공)은 ds 가 보는 "사용"으로 남는다', async () => {
    assert.equal(await ask('POST', '/sim/x', ctx(), ROUTES), true);
    assert.deepEqual(sent, [[200, { ok: true, got: { a: 1 } }]]);
    assert.ok(Math.abs(lastInboxWrite(inbox) - Date.now() / 1000) < 5);
  });
  it('읽기 · 거절 · 고장 · use:false 는 사용이 아니다', async () => {
    for (const [m, p] of [['GET', '/sim/y/1'], ['POST', '/sim/refused'], ['POST', '/sim/boom'], ['POST', '/sim/quiet']]) await ask(m, p, ctx(), ROUTES);
    assert.deepEqual(sent.map(([s]) => s), [200, 409, 500, 200]);
    assert.equal(lastInboxWrite(inbox), 0);
  });
  it('토큰 없는 쓰기는 403 · 처리하지 않는다', async () => {
    await ask('POST', '/sim/x', ctx({ tokenOk: () => false }), ROUTES);
    assert.deepEqual(sent, [[403]]);
    assert.equal(lastInboxWrite(inbox), 0);
  });
  it('주소 조각은 풀어서 준다 · 깨진 주소와 없는 주소는 넘긴다', async () => {
    await ask('GET', '/sim/y/%EA%B0%80', ctx(), ROUTES);
    assert.deepEqual(sent[0][1].params, ['가']);
    assert.equal(await ask('GET', '/sim/y/%E0', ctx(), ROUTES), false);
    assert.equal(await ask('GET', '/sim/none', ctx(), ROUTES), false);
  });
  it('받아 오기(/sim/updates)는 사용으로 세지 않는다 · 채널이 꺼져 있으면 조용히 끝난다', async () => {
    await ask('GET', '/sim/updates', ctx());
    await ask('GET', '/sim/updates', ctx({ channelOn: false }));
    assert.deepEqual(sent, [[200, { ok: false, head: null, error: 'no clone' }], [200, { ok: true, head: null }]]);
    assert.deepEqual(fs.readdirSync(inbox), []);
  });
});
