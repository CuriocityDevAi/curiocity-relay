// M0-1217-RA — 제안(시안) 위에 단 말풍선은 채널 json 맨 위에 on_proposal · chain_from_bubble_id 를 들고 간다 (계획서 4절 (e) · 8절).
// 두 길 모두: 말풍선 보내기(/sim/inbox) · 실패 저장(/sim/failures). 대상에 proposal 이 없으면 둘 다 null (예전 모양).
// 감시 장치(scripts/sim-channel-watch.mjs proposalOf · reProposalVars)가 읽는 모양과 같은지도 같이 본다.
// 실행: node --test sim/core/build/__tests__/serve-chain.test.mjs
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { makeTestChannel } from '../../replay/test-channel.mjs';
import { bubbleChain } from '../bubble-chain.mjs';
import { proposalOf } from '../../../../scripts/sim-channel-watch.mjs';

const PARENT = 'BB-20261217-0231-5e5e';
const onProp = (n) => [{ app: 'left', testid: 'x', name: '제안 ' + n + ' · 단추', proposal: { bubble: PARENT, n } }];
const plain = [{ app: 'left', testid: 'x', name: '단추' }];

describe('bubbleChain (순수 함수)', () => {
  it('대상 하나라도 proposal 이 있으면 on_proposal · chain 을 채운다', () => {
    assert.deepEqual(bubbleChain([...plain, ...onProp(2)]), { on_proposal: { bubble: PARENT, n: 2 }, chain_from_bubble_id: PARENT });
  });
  it('없거나 모양이 틀리면 둘 다 null', () => {
    for (const t of [undefined, null, [], plain, [{ proposal: { n: 2 } }], [{ proposal: { bubble: PARENT, n: '2' } }], [{ proposal: { bubble: '', n: 1 } }]]) {
      assert.deepEqual(bubbleChain(t), { on_proposal: null, chain_from_bubble_id: null }, JSON.stringify(t));
    }
  });
  it('감시 장치 proposalOf 가 같은 값을 읽는다 (새 모양 = on_proposal)', () => {
    const rec = { ...bubbleChain(onProp(2)), testid: [] };
    assert.deepEqual(proposalOf(rec), { bubble: PARENT, n: 2 });
    assert.equal(proposalOf({ ...bubbleChain(plain), testid: plain }), null);
  });
});

const PORT = await new Promise((done) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => done(port)); }); });
const URL_ = `http://127.0.0.1:${PORT}`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'serve-chain-')), channel = makeTestChannel(dir);
let proc, token;
const post = async (p, body) => {
  const r = await fetch(URL_ + p, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Sim-Token': token }, body: JSON.stringify(body) });
  return { status: r.status, ...(await r.json()) };
};
// 채널에 저장된 말풍선 json 전부 (글로 찾는다).
const saved = (text) => {
  const out = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name === '.git') continue;
    const f = path.join(d, e.name);
    if (e.isDirectory()) walk(f); else if (/\/bubbles\//.test(f) && f.endsWith('.json')) out.push(JSON.parse(fs.readFileSync(f, 'utf8')));
  } };
  walk(channel);
  return out.filter((b) => b.text === text);
};

before(async () => {
  const app = path.join(dir, 'app'), out = path.join(dir, 'out');
  fs.mkdirSync(app); fs.mkdirSync(path.join(out, 'shell'), { recursive: true }); fs.mkdirSync(path.join(dir, 'inbox'));
  fs.writeFileSync(path.join(app, 'sim.config.json'), JSON.stringify({ id: 'test-app', apps: [{ id: 'left' }, { id: 'right' }], forwards: { host_default: '127.0.0.1', port_default: 9999 } }));
  fs.writeFileSync(path.join(out, 'shell', 'index.html'), '<html>shell</html>');
  const env = { ...process.env, HOME: path.join(dir, 'home'), SIM_APP_DIR: app, SIM_OUT: out, SIM_PORT: String(PORT), SIM_INBOX: path.join(dir, 'inbox'), SIM_CHANNEL: 'on', SIM_CHANNEL_DIR: channel, SIM_CHANNEL_REPO: path.join(dir, 'origin.git'), GIT_AUTHOR_NAME: 'T', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 'T', GIT_COMMITTER_EMAIL: 't@t' };
  delete env.SIM_CHANNEL_TEST;
  proc = spawn(process.execPath, [path.join(import.meta.dirname, '..', 'serve.mjs')], { env, stdio: 'ignore' });
  for (let i = 0; !token; i++) {
    token = await fetch(URL_ + '/sim-config.json').then(async (r) => (await r.json()).session_token, () => null);
    if (!token && i > 150) throw new Error('서버가 안 뜸');
    if (!token) await new Promise((r) => setTimeout(r, 100));
  }
});
after(() => { proc?.kill('SIGKILL'); fs.rmSync(dir, { recursive: true, force: true }); });

describe('보내기 길 1 — /sim/inbox', () => {
  it('제안 2 위 말풍선 → on_proposal.n=2 · chain = 부모 말풍선', async () => {
    const r = await post('/sim/inbox', { bubbles: [{ id: 1, text: 'inbox-위', kind: 'change', want_proposal: true, targets: onProp(2) }] });
    assert.equal(r.ok, true);
    const [b] = saved('inbox-위');
    assert.deepEqual([b.on_proposal, b.chain_from_bubble_id, b.kind, b.want_proposal], [{ bubble: PARENT, n: 2 }, PARENT, 'change', true]);
    assert.equal(Object.keys(b)[0], 'on_proposal'); // 맨 위
    assert.deepEqual(proposalOf(b), { bubble: PARENT, n: 2 });
  });
  it('보통 말풍선 → 둘 다 null', async () => {
    await post('/sim/inbox', { bubbles: [{ id: 2, text: 'inbox-보통', kind: 'wrong', targets: plain }] });
    const [b] = saved('inbox-보통');
    assert.deepEqual([b.on_proposal, b.chain_from_bubble_id], [null, null]);
  });
});

describe('보내기 길 2 — /sim/failures', () => {
  const trace = [{ seq: 1, kind: 'click', app: 'left', testid: 'x', ts: '2026-12-17T08:00:00.000Z' }];
  it('제안 1 위 말풍선 → on_proposal.n=1 · 보통 말풍선은 null', async () => {
    const r = await post('/sim/failures', { trace, bubbles: [
      { id: 1, text: 'fail-위', kind: 'change', want_proposal: true, step: 1, targets: onProp(1) },
      { id: 2, text: 'fail-보통', kind: 'wrong', step: 1, targets: plain },
    ] });
    assert.equal(r.ok, true, JSON.stringify(r));
    const [a] = saved('fail-위'), [b] = saved('fail-보통');
    assert.deepEqual([a.on_proposal, a.chain_from_bubble_id], [{ bubble: PARENT, n: 1 }, PARENT]);
    assert.equal(Object.keys(a)[0], 'on_proposal');
    assert.deepEqual([b.on_proposal, b.chain_from_bubble_id], [null, null]);
  });
});
