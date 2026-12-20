// M0-1217-AA (U3): 기동 · 서버 N 개를 어댑터 선언(boot.steps · backends)으로.  실행: node --test sim/core/replay/__tests__/boot-manifest.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { backendAddress, expand, fromV2, loadAdapterManifest, planBoot, readyPattern, routeBackend } from '../adapter-manifest.mjs';
import { bootBackends, EnvError } from '../stack.mjs';
import { validate } from '../../../../docs/plans/sim-contract-v3/check.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const APPS = path.join(ROOT, 'sim/apps');
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const SCHEMA = readJson(path.join(ROOT, 'specs/sim/manifest.schema.json'));

// v3 로 옮긴 어댑터 전부 (이름을 코어 시험에 박지 않는다 — 폴더를 돈다).
const ADAPTERS = fs.readdirSync(APPS).filter((a) => fs.existsSync(path.join(APPS, a, 'sim.config.json')));
const V3 = ADAPTERS.filter((a) => fs.existsSync(path.join(APPS, a, 'manifest.json')));

test('v3 manifest.json 이 있으면 v3 · 없으면 v2(manifest.yaml + sim.config.json)', () => {
  assert.ok(V3.length >= 1, 'v3 로 옮긴 어댑터가 하나 이상');
  for (const app of ADAPTERS) {
    const got = loadAdapterManifest(path.join(APPS, app));
    assert.equal(got.contract, V3.includes(app) ? 'v3' : 'v2', app);
  }
  let compared = 0;
  for (const app of V3) {
    const v3 = loadAdapterManifest(path.join(APPS, app));
    const cfg = readJson(path.join(APPS, app, 'sim.config.json'));
    // 옛 forwards 가 env 이름을 선언한 어댑터(상시 서버가 그 env 로 포트를 받는 곳)만 — 견본 앱은 옛 칸 모양이 달라 비교하지 않는다.
    if (!cfg.forwards?.port_env || !fs.existsSync(path.join(APPS, app, 'manifest.yaml'))) continue;
    compared++;
    // 같은 어댑터의 v2 길로 읽은 값과 백엔드 주소 · 접두 · 재생 포트 · ref 레인이 같다 — 상시 서버가 옮겨 가도 같은 곳으로 간다.
    const v2 = fromV2(cfg, fs.readFileSync(path.join(APPS, app, 'manifest.yaml'), 'utf8'));
    assert.deepEqual(backendAddress(v3.backends[0], {}, { HOME: '/h' }), backendAddress(v2.backends[0], {}, { HOME: '/h' }), app);
    assert.deepEqual(v3.backends[0].replay_ports, v2.backends[0].replay_ports, app);
    assert.equal(v3.boot.steps[0].ref_from, v2.boot.steps[0].ref_from, app);
    // v2 길의 기동 줄(db_tag 기본)과 v3 기동 줄은 같은 명령으로 펼쳐지고, 재생은 db_tag 만 바꾼다.
    const vars = { port: 9001, ref: 'abc1234' };
    assert.equal(expand(v3.boot.steps[0].cmd, vars), expand(v2.boot.steps[0].cmd, vars), app);
    assert.match(expand(v3.boot.steps[0].cmd, { ...vars, db_tag: 'replay' }), /--db-tag replay\b/, app);
  }
  assert.ok(compared >= 1, 'v2 와 맞대 본 어댑터가 하나 이상');
});

test('정본 스키마(specs/sim/manifest.schema.json)가 v3 manifest.json 과 v2 를 둘 다 받는다', () => {
  for (const app of fs.readdirSync(APPS)) {
    const f = path.join(APPS, app, 'manifest.json');
    if (!fs.existsSync(f)) continue;
    assert.deepEqual(validate(SCHEMA, readJson(f)), [], app);
  }
  const broken = readJson(path.join(APPS, V3[0], 'manifest.json'));
  delete broken.boot;
  assert.ok(validate(SCHEMA, broken).length > 0, 'boot 없는 v3 는 빨강');
  // v2 모양(옛 version 칸)은 v3 칸 없이도 통과해야 한다 — contract 가 없으면 v2 규칙.
  assert.deepEqual(validate(SCHEMA, { id: 'x', title: 'x', version: '1', lanes: [{ id: 'a', kind: 'web' }], boot: { cmd: 'true', ready_signal: 'R' }, flows: [], external_callbacks: [] }).filter((e) => !/lanes|boot/.test(e)), []);
});

test('ready_signal — 아는 자리표시는 그대로, 모르는 것(부트가 정하는 sha7)은 아무 글자', () => {
  const re = readyPattern('READY ${port} ${sha7}', { port: 9001 });
  assert.ok(re.test('x\nREADY 9001 abc1234\n'));
  assert.ok(!re.test('READY 9002 abc1234'));
  assert.equal(expand('--ref ${ref:-origin/main}', {}), '--ref origin/main');
  assert.equal(expand('--ref ${ref:-origin/main}', { ref: 'deadbee' }), '--ref deadbee');
});

test('백엔드 N 개 — 요청 경로마다 선언 순서대로 첫 번째로 맞는 백엔드', () => {
  const addrs = [{ name: 'api', prefixes: ['/api'] }, { name: 'admin', prefixes: ['/admin', '/auth'] }];
  assert.equal(routeBackend(addrs, '/api/x')?.name, 'api');
  assert.equal(routeBackend(addrs, '/auth')?.name, 'admin');
  assert.equal(routeBackend(addrs, '/apix'), null);
  assert.equal(routeBackend(addrs, '/'), null);
  // env 이름이 선언에 없으면 SIM_BACKEND_<NAME>_* — 코어에 앱 이름 없음
  const a = backendAddress({ name: 'core-api', port_default: 7000 }, { SIM_BACKEND_CORE_API_PORT: '7100' });
  assert.equal(a.port, 7100);
});

test('같은 shared_id 백엔드는 한 번만 띄운다 (Q1 · backend_from 자리)', () => {
  const plan = planBoot({
    backends: [{ name: 'commerce', shared_id: 'commerce-core' }, { name: 'shop', shared_id: 'commerce-core' }, { name: 'bot' }],
    boot: { steps: [{ name: 'c', backend: 'commerce', cmd: 'x', ready_signal: 'R' }, { name: 's', backend: 'shop', cmd: 'x', ready_signal: 'R' }, { name: 'b', backend: 'bot', cmd: 'x', ready_signal: 'R' }] },
  });
  assert.deepEqual(plan.steps.map((s) => s.name), ['c', 'b']);
  assert.deepEqual(plan.alias, { shop: 'commerce' });
});

test('망가뜨리기 — boot 단계 하나를 지우면 띄우기 전에 그 백엔드 이름을 대며 빨강', () => {
  const m = loadAdapterManifest(path.join(APPS, V3[0]));
  assert.doesNotThrow(() => planBoot(m));
  const cut = { ...m, boot: { ...m.boot, steps: m.boot.steps.slice(1) } };
  assert.throws(() => planBoot(cut), (e) => e.message.includes(`'${m.backends[0].name}'`) || e.message.includes(m.backends[0].name));
});

// ── 진짜로 띄워 보기: 작은 node 서버 2개 ─────────────────────────────────────
const openable = (port) => new Promise((r) => { const s = net.createServer().once('error', () => r(false)).listen(port, '127.0.0.1', () => s.close(() => r(true))); });
async function spare(n) {
  const out = [];
  for (let p = 12_500 + (process.pid % 2_000); out.length < n; p++) if (await openable(p) && await openable(p + 20_000)) out.push(p);
  return out;
}
function harness(dir) {
  const procs = [], held = [];
  return {
    procs, held,
    start: (cmd, args, env, file) => {
      const fd = fs.openSync(file, 'a');
      const p = spawn(cmd, args, { detached: true, stdio: ['ignore', fd, fd], env: { ...process.env, ...env } });
      fs.closeSync(fd);
      p.gone = new Promise((r) => { p.on('exit', r); p.on('error', r); });
      procs.push(p);
      return p;
    },
    hold: async (list) => { const port = list.find((p) => !held.includes(p)); held.push(port); return port; },
    alive: (p) => p.exitCode === null && p.signalCode === null,
    tail: (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim().split('\n').slice(-3).join('\n') : ''),
    stop: async () => { for (const p of procs) { try { process.kill(-p.pid, 'SIGKILL'); } catch { /* 끝남 */ } } await Promise.all(procs.map((p) => p.gone)); fs.rmSync(dir, { recursive: true, force: true }); },
  };
}
const fakeServer = (dir) => {
  const f = path.join(dir, 'fake-backend.mjs');
  fs.writeFileSync(f, `import http from 'node:http';
const port = Number(process.argv[2]);
if (process.argv[3] === 'die') { console.log('부팅 실패'); process.exit(3); }
http.createServer((q, s) => { s.writeHead(q.url === '/health' ? 200 : 404); s.end('ok'); }).listen(port, '127.0.0.1', () => console.log('READY ' + port + ' fake123'));
`);
  return f;
};
const twoBackends = (f, [p1, p2], second = '') => ({
  backends: [
    { name: 'api', port_env: 'SIM_T_API_PORT', host_default: '127.0.0.1', port_default: 1, health: { path: '/health' }, replay_ports: [p1] },
    { name: 'web', port_env: 'SIM_T_WEB_PORT', host_default: '127.0.0.1', port_default: 1, health: { path: '/health' }, replay_ports: [p2] },
  ],
  boot: { steps: [
    { name: 'api', backend: 'api', cmd: `${process.execPath} ${f} \${port}`, ready_signal: 'READY ${port} ${sha7}', ready_timeout_sec: 20 },
    { name: 'web', backend: 'web', cmd: `${process.execPath} ${f} \${port} ${second}`, ready_signal: 'READY ${port} ${sha7}', ready_timeout_sec: 20 },
  ] },
});

test('백엔드 2개를 선언 순서대로 띄우고 포트를 각자의 env 이름으로 넘긴다', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'u3-boot-')), h = harness(dir);
  try {
    const ports = await spare(2);
    const given = [], start = (cmd, args, env, file) => { given.push(env); return h.start(cmd, args, env, file); };
    const got = await bootBackends({ adapter: twoBackends(fakeServer(dir), ports), dir, db_tag: 'replay', start, hold: h.hold, alive: h.alive, tail: h.tail });
    assert.deepEqual(got.ports, { api: ports[0], web: ports[1] });
    assert.deepEqual(got.env, { SIM_T_API_PORT: String(ports[0]), SIM_T_WEB_PORT: String(ports[1]) });
    assert.deepEqual(given, [{}, { SIM_T_API_PORT: String(ports[0]) }], '뒤 단계는 먼저 뜬 백엔드의 포트를 안다');
    assert.ok(fs.existsSync(path.join(dir, 'boot.log')) && fs.existsSync(path.join(dir, 'boot-web.log')));
  } finally { await h.stop(); }
});

test('망가뜨리기 — 백엔드 2개 중 하나가 안 뜨면 어느 백엔드인지 한 줄로', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'u3-boot-')), h = harness(dir);
  try {
    const ports = await spare(2);
    await assert.rejects(
      bootBackends({ adapter: twoBackends(fakeServer(dir), ports, 'die'), dir, db_tag: 'replay', start: h.start, hold: h.hold, alive: h.alive, tail: h.tail }),
      (e) => e instanceof EnvError && /^백엔드 'web' 가 뜨지 않음 \(단계 web/.test(e.message.split('\n')[0]),
    );
  } finally { await h.stop(); }
});
