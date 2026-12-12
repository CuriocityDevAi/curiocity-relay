// M3-1212-C — 외부 결제 대역. 실행: node --test sim/core/build/__tests__/standin.test.mjs
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createStandin, checkTestDb } from '../standin.mjs';

const decl = {
  label: '시험용', expires_min: 15, ref_prefix: 't_', qr_prefix: 'TEST',
  trigger: { method: 'POST', path: '/o/:id/pay', body: { provider: 'ext' }, error: 'ext_not_configured' },
  amount: { body_field: 'amount', path: '/o/:id/quote', field: 'total' },
  created: { ref: '${ref}', qr: '${qr}', amount: '${amount}' },
  routes: [
    { role: 'status', method: 'GET', path: '/o/:id/status', ref_field: 'ref', reply: { status: '${state}', receipt: '${receipt_id}' } },
    { role: 'pending', method: 'GET', path: '/o/:id/pending', reply: { status: 'pending' } },
    { role: 'settle', method: 'POST', path: '/o/:id/simulate', ref_field: 'ref', reply: { ok: true } },
    { role: 'cancel', method: 'POST', path: '/o/:id/cancel', reply: { ok: true } },
  ],
  settle_as: { provider: 'manual', input: { bank: 'MARK' } },
  rewrite: { marker: 'MARK', set: { method: 'ext' }, drop: ['bank'], order_id_fields: ['id'], order_fields: { pm: { from: 'card', to: 'ext' } } },
};
const PAY = { method: 'POST', path: '/o/A/pay', headers: {}, body: { provider: 'ext', amount: 32000 } };
const refused = { ...PAY, status: 400, json: { message: 'ext_not_configured' } };

describe('외부 결제 대역', () => {
  let sent, clock, s;
  beforeEach(() => {
    sent = []; clock = 1_000;
    s = createStandin({ decl, now: () => clock, upstream: async (r) => { sent.push(r); return { status: 200, json: { receipt_id: 'R1' } }; } });
  });
  const statusOf = async (ref) => (await s.before({ method: 'GET', path: '/o/A/status', query: { ref }, headers: {} }))?.json.status;

  it('"키 없음" 오류일 때만 끼어든다', async () => {
    assert.equal(await s.after({ ...PAY, status: 200, json: { ref: 'real' } }), null);
    assert.equal(await s.after({ ...PAY, status: 400, json: { message: 'other' } }), null);
    assert.equal(await s.after({ ...refused, body: { provider: 'cash' } }), null);
    const r = await s.after(refused);
    assert.equal(r.status, 200);
    assert.equal(r.json.amount, 32000);
    assert.equal(s.status().active, true);
  });

  it('결제 신호 → 다른 수단으로 한 번만 정산 · 상태 captured', async () => {
    const { ref } = (await s.after(refused)).json;
    assert.equal(await statusOf(ref), 'pending');
    const simulate = { method: 'POST', path: '/o/A/simulate', headers: {}, body: { ref } };
    await Promise.all([s.before(simulate), s.before(simulate)]);
    assert.equal(sent.length, 1);
    assert.equal(sent[0].body.provider, 'manual');
    assert.equal(await statusOf(ref), 'captured');
  });

  it('정산 흔적은 원래 수단으로 보이고, 다른 주문은 건드리지 않는다', async () => {
    const { ref } = (await s.after(refused)).json;
    await s.before({ method: 'POST', path: '/o/A/simulate', headers: {}, body: { ref } });
    const read = (json) => s.after({ method: 'GET', path: '/o', headers: {}, status: 200, json });
    const mine = await read({ id: 'A', pm: 'card', tenders: [{ method: 'card', bank: 'MARK' }] });
    assert.deepEqual(mine.json, { id: 'A', pm: 'ext', tenders: [{ method: 'ext', bank: null }] });
    assert.equal(await read({ id: 'B', pm: 'card', tenders: [{ method: 'card', bank: 'BCA' }] }), null);
  });

  it('모르는 건 · 시간 지난 건 · 취소한 건', async () => {
    assert.equal(await s.before({ method: 'GET', path: '/o/A/status', query: { ref: 'real' }, headers: {} }), null);
    const a = (await s.after(refused)).json.ref;
    clock += 16 * 60_000;
    assert.equal(await statusOf(a), 'expired');
    assert.equal((await s.before({ method: 'POST', path: '/o/A/simulate', headers: {}, body: { ref: a } })).status, 409);
    assert.equal(await s.before({ method: 'GET', path: '/o/A/pending', headers: {} }), null);
    const b = (await s.after(refused)).json.ref;
    await s.before({ method: 'POST', path: '/o/A/cancel', headers: {}, body: {} });
    assert.equal(await statusOf(b), 'failed');
    assert.equal(sent.length, 0);
  });
});

describe('시험 DB 확인', () => {
  const guarded = { ...decl, test_db: { path: '/me', field: 'user.email', suffix: '@test.local' } };
  const check = (upstream, d = guarded) => checkTestDb({ decl: d, upstream, timeoutMs: 30 }).then((r) => r.ok);
  const me = (email, status = 200) => async () => ({ status, json: { user: { email } } });

  it('시험 관리자가 있는 DB 만 통과 · 나머지는 전부 거절', async () => {
    assert.equal(await check(me('admin+1@test.local')), true);
    assert.equal(await check(me('owner@shop.com')), false);
    assert.equal(await check(me('admin+1@test.local', 401)), false);
    assert.equal(await check(async () => ({ status: 200, json: null })), false);
    assert.equal(await check(async () => { throw new Error('끊김'); }), false);
    assert.equal(await check(() => new Promise(() => {})), false);
    assert.equal(await check(me('admin+1@test.local'), decl), false); // 선언이 없으면 안 켠다
  });
});
