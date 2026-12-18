// M3-1218-C · U10 · 새는 길 막기 — node 의 길마다(별도 프로세스 · guard-preload) + workerd outbound + 선언한 실행기마다 장치가 붙었는지 판정.
// 탐침 호스트는 .invalid(절대 풀리지 않음): 막기가 빠지면 ENOTFOUND 로 드러나고 진짜로는 나가지 않는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startFakes } from '../hub.mjs';
import { workerdOutbound } from '../guard.mjs';
import { matchesHostName, processName } from '../config.mjs';
import { channelOf, isTestNumber } from '../whatsapp.mjs';
import { manifest, lanes } from './fixtures/manifest.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROBE = path.join(HERE, 'fixtures/leak-probe.mjs');
const PRELOAD = path.join(HERE, '../guard-preload.mjs');
const HOST = 'wa-probe.sim-real.invalid';

function run(env) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['--import', PRELOAD, PROBE], { env: { PATH: process.env.PATH, PROBE_HOST: HOST, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    const t = setTimeout(() => { child.kill('SIGKILL'); reject(new Error(`탐침이 끝나지 않았다\n${err}`)); }, 30000);
    child.stdout.on('data', (c) => { out += c; });
    child.stderr.on('data', (c) => { err += c; });
    child.once('exit', (code) => { clearTimeout(t); try { resolve({ code, err, out: JSON.parse(out.trim().split('\n').at(-1)) }); } catch (e) { reject(new Error(`탐침 출력을 못 읽었다 code=${code}\n${out}\n${err}`)); } });
  });
}

// 길 → 막혔을 때 기록될 via. 막기 한 길을 빼면 바닥(net.Socket.connect)이 대신 잡거나 ENOTFOUND 가 되어 그 줄이 빨강.
const EXPECT = {
  fetch: 'fetch',
  'http.request': 'http.request',
  'http.get': 'http.get',
  'https.request': 'https.request',
  'https.get': 'https.get',
  'net.connect': 'net.connect',
  'net.createConnection': 'net.createConnection',
  'tls.connect': 'tls.connect',
  'named http.request': 'http.request',
  'named tls.connect': 'tls.connect',
  'cjs https.get': 'https.get',
  'cjs net.createConnection': 'net.createConnection',
  'net.Socket.connect': 'net.Socket.connect',
  'agent.createConnection': 'http.request',
  http2: 'tls.connect',
  undici: 'tls.connect',
  WebSocket: 'tls.connect',
};
// 막혀도 오류 이름이 LeakBlocked 로 보이지 않는 길(기록이 증거)
const OTHER_ERROR = { http2: 'failed', WebSocket: 'failed' };

test('새는 길: node 의 길마다 막히고 기록된다(별도 프로세스 · 이름 import 포함)', async (t) => {
  const hub = await startFakes({ manifest: { ...manifest, fake_runtimes: [{ runtime: 'node', process: 'leak-probe.mjs' }] } });
  let r;
  try { r = await run(hub.env); } finally { await hub.close(); }
  assert.equal(r.code, 0, r.err);
  const leaks = hub.leaks();
  const ways = Object.keys(EXPECT);
  for (const [i, way] of ways.entries()) {
    await t.test(`${way} → 막힘 · via ${EXPECT[way]}`, () => {
      assert.equal(r.out[way], OTHER_ERROR[way] || 'LeakBlocked', `${way} 가 막히지 않았다: ${r.out[way]}`);
      assert.equal(leaks[i]?.via, EXPECT[way], `${way} 기록 via`);
      assert.equal(leaks[i]?.host, HOST);
    });
  }
  await t.test('막을 호스트가 아니면 그대로 나간다', () => assert.equal(r.out['local passthrough'], 'response 200'));
  await t.test('기록 수 = 길 수 · 판정 빨강 · 장치 붙음(실행기 · 프로세스 · pid)', () => {
    assert.equal(leaks.length, ways.length);
    const v = hub.verdict();
    assert.equal(v.red, true);
    assert.equal(v.unguarded, false);
    const [g, ...more] = hub.guards();
    assert.equal(more.length, 0);
    assert.deepEqual([g.runtime, g.process], ['node', 'leak-probe.mjs']);
    assert.ok(g.pid > 0 && g.pid !== process.pid);
  });
});

test('기록 주소가 없으면 막되 stderr 에 경고한다(nit 3)', async () => {
  const r = await run({ SIM_FAKES_BLOCK: HOST });
  assert.equal(r.code, 0, r.err);
  assert.equal(r.out.fetch, 'LeakBlocked');
  assert.equal(r.out['http.request'], 'LeakBlocked');
  assert.match(r.err, /SIM_FAKES_LEAK_URL 이 없다/);
});

const NODE_APP = { runtime: 'node', process: 'server.mjs' };
const WORKER = { runtime: 'workerd', process: 'agent' };
const WRANGLER_CLI = { runtime: 'node', process: 'wrangler/bin/wrangler.js' };

/** 선언 · 붙은 장치 → 판정 */
async function judge(fake_runtimes, attached) {
  const hub = await startFakes({ manifest: { ...manifest, fake_runtimes } });
  try {
    for (const g of attached) { if (g.runtime === 'workerd') hub.workerdOutbound({ process: g.process }); else hub.attachGuard(g); }
    return hub.verdict();
  } finally { await hub.close(); }
}

test('판정: 선언한 실행기마다 장치가 붙어야 초록(개수로 세지 않는다)', async (t) => {
  const cases = [
    ['workerd 선언 + 장치 0', [WORKER], [], [WORKER]],
    ['workerd 선언 + wrangler CLI(node) 장치 3개', [WORKER], [WRANGLER_CLI, WRANGLER_CLI, WRANGLER_CLI], [WORKER]],
    ['workerd 선언 + 이름까지 같은 node 장치', [WORKER], [{ ...WORKER, runtime: 'node' }], [WORKER]],
    ['node + workerd 선언 + node 만', [NODE_APP, WORKER], [NODE_APP], [WORKER]],
    ['node + workerd 선언 + workerd 만', [NODE_APP, WORKER], [WORKER], [NODE_APP]],
    ['node + workerd 선언 + workerd · wrangler CLI(앱 node 는 빠짐)', [NODE_APP, WORKER], [WORKER, WRANGLER_CLI], [NODE_APP]],
    ['워커 둘 선언 + 하나만', [WORKER, { ...WORKER, process: 'b' }], [WORKER], [{ ...WORKER, process: 'b' }]],
    ['이름 없는 장치는 세지 않는다', [NODE_APP], [{ runtime: 'node' }], [NODE_APP]],
    ['둘 다 붙음', [NODE_APP, WORKER], [NODE_APP, WORKER], []],
  ];
  for (const [name, declared, attached, missing] of cases) {
    await t.test(`${name} → ${missing.length ? '빨강' : '초록'}`, async () => {
      const v = await judge(declared, attached);
      assert.equal(v.red, missing.length > 0);
      assert.equal(v.unguarded, missing.length > 0);
      assert.deepEqual(v.missing, missing);
      if (missing.length) assert.match(v.reasons.join(), /막는 장치 없음/); else assert.deepEqual(v.reasons, []);
    });
  }
  for (const none of [undefined, []]) {
    await t.test(`선언 없음(${JSON.stringify(none)}) → 장치가 붙어도 빨강`, async () => {
      const v = await judge(none, [NODE_APP, WORKER]);
      assert.equal(v.red, true);
      assert.deepEqual(v.reasons, ['어느 실행기인지 모름(fake_runtimes 선언 없음)']);
    });
  }
});

test('선언 모양이 틀리면 띄우지 않는다 · wrangler 를 node 앱으로 적을 수 없다', async () => {
  for (const [bad, why] of [
    [['workerd'], /runtime\(undefined\) 를 모른다/],
    [[{ runtime: 'deno', process: 'x' }], /를 모른다/],
    [[{ runtime: 'node' }], /이름이 없다/],
    [[{ runtime: 'workerd', process: 'TODO(Kyu)' }], /이름이 없다/],
    [[WRANGLER_CLI], /workerd 를 띄우는 도구/],
    [[WORKER, WORKER], /두 번/],
    ['workerd', /배열이 아니다/],
  ]) {
    // 잘못 떠 버리면 닫아서 시험이 멈추지 않고 빨강으로 끝나게
    const started = startFakes({ manifest: { ...manifest, fake_runtimes: bad } }).then((hub) => hub.close());
    await assert.rejects(started, why);
  }
});

test('프로세스 이름: 앱 파일은 이름만 · 설치된 도구는 묶음 이름부터', () => {
  assert.equal(processName('/x/app/server.mjs'), 'server.mjs');
  assert.equal(processName('/x/node_modules/.pnpm/wrangler@3/node_modules/wrangler/wrangler-dist/cli.js'), 'wrangler/wrangler-dist/cli.js');
  assert.equal(processName('C:\\app\\node_modules\\wrangler\\bin\\wrangler.js'), 'wrangler/bin/wrangler.js');
  assert.equal(processName(undefined), '(이름 없음)');
});

test('workerd: outboundService 함수가 막을 호스트면 599 · 기록 · 아니면 넘긴다', async () => {
  const hub = await startFakes({ manifest: { ...manifest, fake_runtimes: [WORKER] } });
  try {
    const passed = [];
    const out = hub.workerdOutbound({ process: 'agent', forward: async (req) => { passed.push(req.url); return new Response('ok'); } });
    const blocked = await out(new Request(`https://${HOST}/v21.0/1/messages`, { method: 'POST', body: '{}' }));
    assert.equal(blocked.status, 599);
    assert.deepEqual(hub.leaks().map((l) => [l.host, l.method, l.via]), [[HOST, 'POST', 'workerd.outbound']]);
    assert.equal(await (await out(new Request('http://127.0.0.1:1/ok'))).text(), 'ok');
    assert.deepEqual(passed, ['http://127.0.0.1:1/ok']);
    assert.equal(hub.verdict().unguarded, false);
    assert.equal(hub.guards()[0].runtime, 'workerd');
  } finally { await hub.close(); }
  const solo = workerdOutbound({ hosts: ['x.invalid'], forward: () => { throw new Error('나가면 안 된다'); } });
  assert.equal((await solo(new Request('https://a.x.invalid/'))).status, 599);
});

test('호스트 이름 맞춤: 아래 호스트 · 끝 점 · 대소문자 / IP 는 못 잡음(한계 문서화)', () => {
  assert.equal(matchesHostName('Graph.Facebook.com.', ['graph.facebook.com']), 'graph.facebook.com');
  assert.equal(matchesHostName('a.graph.facebook.com', ['graph.facebook.com']), 'graph.facebook.com');
  assert.equal(matchesHostName('notgraph.facebook.com', ['graph.facebook.com']), null);
  assert.equal(matchesHostName('157.240.0.1', ['graph.facebook.com']), null);
});

test('시험 번호: 표시만 붙인 실번호는 띄우지 않는다(nit 1)', () => {
  assert.equal(isTestNumber('+62 000 0000 0001 (시험 번호)'), true);
  assert.equal(isTestNumber('+62 812 3456 7890 (test)'), false);
  assert.equal(isTestNumber('+62 000 0000 0001'), false);
  for (const mark of ['+62 812 3456 7890 (sim)', '+62 812 3456 7890 test', '+1 415 555 0100 (시험 번호)']) {
    const l = structuredClone(lanes);
    l[0].chat.participants[0].address = mark;
    assert.throws(() => channelOf(l, 'wa'), /실번호 의심/, mark);
  }
});
