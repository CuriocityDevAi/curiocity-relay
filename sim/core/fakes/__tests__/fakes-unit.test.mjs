// M3-1218-A · U10 · 가짜 통로 단위 시험 (프로세스 안).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFakes, blockedHosts, hostOf, matchesHost } from '../config.mjs';
import { guardFetch, LeakBlocked } from '../guard.mjs';
import { messageFromSend, channelOf, threadKey, digitsOf } from '../whatsapp.mjs';
import { startFakes } from '../hub.mjs';
import { chatRows, rowText } from '../../shell/lanes/chat/model.mjs';
import { lanes, fakes, manifest, root } from './fixtures/manifest.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../../../..');
const post = (url, body) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

test('config: 호스트 읽기 · 아래 호스트까지 맞춤', () => {
  assert.equal(hostOf('graph.facebook.com/*/messages'), 'graph.facebook.com');
  assert.equal(hostOf('https://api.example.com:443/v1'), 'api.example.com');
  assert.equal(hostOf('TODO'), null);
  assert.equal(matchesHost('https://graph.facebook.com/v21.0/1/messages', ['graph.facebook.com']), 'graph.facebook.com');
  assert.equal(matchesHost('https://a.graph.facebook.com/x', ['graph.facebook.com']), 'graph.facebook.com');
  assert.equal(matchesHost('https://notgraph.facebook.com.evil.test/x', ['graph.facebook.com']), null);
  assert.equal(matchesHost('http://127.0.0.1:9/x', ['graph.facebook.com']), null);
});

test('config: 시험 설정은 통과 · 막을 호스트 목록', () => {
  const { fakes: list, problems } = readFakes({ fakes });
  assert.deepEqual(problems, []);
  assert.deepEqual(list.map((f) => f.name), ['wa', 'llm']);
  assert.deepEqual(blockedHosts(list), ['graph.facebook.com', 'llm-probe.sim-real.invalid', 'wa-probe.sim-real.invalid']);
});

test('config: TODO · 빈칸 · 모르는 inject · 겹친 env 는 조용히 넘기지 않는다', () => {
  const { fakes: list, problems } = readFakes([
    { name: 'a', kind: 'msw', intercepts: ['x.example.com'], inject: 'env_base_url', env: 'TODO(Kyu)' },
    { name: 'b', kind: 'http', intercepts: ['TODO(Kyu) — 호스트'], inject: 'env_base_url', env: 'B_BASE' },
    { name: 'c', kind: 'http', intercepts: ['c.example.com'], inject: 'proxy', env: 'C_BASE' },
    { name: 'd', kind: 'http', intercepts: [], inject: 'env_base_url', env: 'D_BASE' },
    { name: 'e', kind: 'http', intercepts: ['e.example.com'], inject: 'env_base_url', env: 'E_BASE' },
    { name: 'f', kind: 'http', intercepts: ['f.example.com'], inject: 'env_base_url', env: 'E_BASE' },
  ]);
  assert.deepEqual(list.map((f) => f.name), ['e']);
  assert.equal(problems.length, 5, problems.join('\n'));
});

test('config: 계약 v3 견본의 fakes 는 TODO 가 남아 있어 아직 못 띄운다(빨강으로 알림)', () => {
  const ex = path.join(REPO, 'docs/plans/sim-contract-v3/careagent.example.json');
  if (!fs.existsSync(ex)) return; // 견본이 옮겨지면 이 시험은 할 일이 없다
  const { manifest: m } = JSON.parse(fs.readFileSync(ex, 'utf8'));
  const { problems } = readFakes(m);
  assert.ok(problems.some((p) => /env/.test(p)), problems.join('\n'));
});

test('guard: 막을 호스트면 안쪽 fetch 를 부르지 않고 막고 알린다', async () => {
  const calls = [];
  const leaks = [];
  const inner = async (u) => { calls.push(String(u)); return new Response('{}'); };
  const f = guardFetch(inner, { hosts: ['graph.facebook.com'], onLeak: (l) => leaks.push(l) });
  await assert.rejects(f('https://graph.facebook.com/v21.0/1/messages', { method: 'post' }), LeakBlocked);
  await assert.rejects(f(new Request('https://graph.facebook.com/x')), LeakBlocked);
  assert.deepEqual(calls, [], '진짜 호스트로 나간 요청이 있다 — 새는 길');
  assert.deepEqual(leaks.map((l) => [l.host, l.method]), [['graph.facebook.com', 'POST'], ['graph.facebook.com', 'GET']]);
  await f('http://127.0.0.1:1/ok');
  assert.deepEqual(calls, ['http://127.0.0.1:1/ok']);
});

test('whatsapp: 보내기 몸통 → 글 · 버튼 · 목록', () => {
  assert.deepEqual(messageFromSend({ type: 'text', text: { body: 'hi' } }), { kind: 'text', text: 'hi' });
  assert.deepEqual(messageFromSend({ type: 'interactive', interactive: { type: 'button', body: { text: 'q' }, action: { buttons: [{ type: 'reply', reply: { id: 'a', title: 'A' } }] } } }),
    { kind: 'button', text: 'q', buttons: [{ id: 'a', title: 'A' }] });
  const l = messageFromSend({ type: 'interactive', interactive: { type: 'list', body: { text: 'm' }, action: { button: 'See', sections: [{ title: 'S', rows: [{ id: 'r', title: 'R', description: 'd' }] }] } } });
  assert.deepEqual(l, { kind: 'list', text: 'm', list: { button: 'See', sections: [{ title: 'S', rows: [{ id: 'r', title: 'R', description: 'd' }] }] } });
  assert.equal(messageFromSend({ type: 'sticker' }), null);
  assert.equal(digitsOf('+62 000 0000 0001 (시험 번호)'), '6200000000001');
});

test('whatsapp: 줄기는 짝마다 · 실번호 표시 없는 번호면 띄우지 않는다', () => {
  assert.equal(threadKey('per_pair', 'agent', 'customer'), threadKey('per_pair', 'customer', 'agent'));
  assert.notEqual(threadKey('per_pair', 'agent', 'customer'), threadKey('per_pair', 'agent', 'staff'));
  const ch = channelOf(lanes, 'wa');
  assert.equal(ch.appId, 'agent');
  assert.deepEqual([...ch.byNumber.values()], ['customer', 'staff']);
  const real = structuredClone(lanes);
  real[0].chat.participants[0].address = '+62 812 3456 7890';
  assert.throws(() => channelOf(real, 'wa'), /실번호 의심/);
});

test('hub: 이 프로세스 안에서 글 왕복 · 시험 번호 아님은 빨강 · 끝나면 포트 닫힘', async (t) => {
  const hub = await startFakes({ manifest, root });
  t.after(() => hub.close());
  const wa = hub.env.TOY_WA_BASE;
  const ok = await (await post(`${wa}/v21.0/SIM/messages`, { messaging_product: 'whatsapp', to: '6200000000001', type: 'text', text: { body: 'yo' } })).json();
  assert.equal(ok.messages[0].id, 'wamid.SIM-0001');
  const bad = await post(`${wa}/v21.0/SIM/messages`, { to: '6281234567890', type: 'text', text: { body: 'x' } });
  assert.equal(bad.status, 400);
  const nowhere = await post(`${wa}/nowhere`, {});
  assert.equal(nowhere.status, 404);
  assert.deepEqual(hub.problems().map((p) => p.reason), ['시험 번호 아님', '모르는 길']);
  assert.equal(hub.verdict().red, true);
  // U9 대화 레인이 이 말 목록을 그대로 그린다
  const rows = chatRows(lanes[0], hub.fakes.wa.messages());
  assert.equal(rows.rows.map(rowText).join('\n'), '[00:00] 봇: yo');
  await hub.close();
  await assert.rejects(fetch(`${wa}/v21.0/SIM/messages`), /fetch failed/);
});

test('hub: serves 를 모르면 띄우지 않는다', async () => {
  await assert.rejects(startFakes({ fakes: [{ name: 'x', kind: 'http', intercepts: ['x.example.com'], inject: 'env_base_url', env: 'X_BASE' }], lanes }), /serves/);
  const hub = await startFakes({ fakes: [{ name: 'x', kind: 'http', intercepts: ['x.example.com'], inject: 'env_base_url', env: 'X_BASE', options: { table: [{ match: { contains: 'a' }, reply: {} }] } }], lanes, servesByName: { x: 'llm_table' } });
  assert.ok(hub.env.X_BASE.startsWith('http://127.0.0.1:'));
  await hub.close();
});
