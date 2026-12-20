// M3-1219-AV: 구성(kind "composition") — 어댑터 여럿의 칸을 하나로 · 같은 서버는 한 번만.  실행: node --test sim/core/replay/__tests__/compose.test.mjs
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { backendAddresses, layoutLanes, loadAdapter, loadAdapterManifest, mergeParts, planBoot, swapSteps } from '../adapter-manifest.mjs';
import { bootBackends } from '../stack.mjs';
import { readPartBook } from '../../store/parts.mjs';
import { validate } from '../../../../docs/plans/sim-contract-v3/check.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..'), APPS = path.join(ROOT, 'sim/apps');
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'compose-'));
after(() => fs.rmSync(tmp, { recursive: true, force: true }));
const put = (f, v) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof v === 'string' ? v : JSON.stringify(v)); };
const free = () => new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });

let n = 0;
/** 폴더 하나에 어댑터들과 구성을 적는다. adapters = { id: { config, manifest } } */
function world(adapters, compose, own = {}) {
  const root = path.join(tmp, `w${n += 1}`);
  for (const [id, { config, manifest, files = {} }] of Object.entries(adapters)) {
    put(path.join(root, id, 'sim.config.json'), { id, title: id, ...config });
    put(path.join(root, id, 'manifest.json'), { contract: 'sim-adapter/3', kind: 'adapter', id, title: id, lanes: [], flows: [], external_callbacks: [], backends: [], boot: { steps: [] }, ...manifest });
    for (const [f, v] of Object.entries(files)) put(path.join(root, id, f), v);
  }
  const dir = path.join(root, 'mix');
  put(path.join(dir, 'sim.config.json'), { id: 'mix', title: '묶음', ...own.config });
  put(path.join(dir, 'manifest.json'), { contract: 'sim-adapter/3', kind: 'composition', id: 'mix', title: '묶음', compose, lanes: [], boot: { steps: [] }, flows: [], external_callbacks: [], ...own.manifest });
  return dir;
}
const server = (name, env, prefixes = [], more = {}) => ({ name, host_env: `SIM_${env}_HOST`, host_default: '127.0.0.1', port_env: `SIM_${env}_PORT`, port_default: 7000 + env.length, health: { path: '/' }, proxy_prefixes: prefixes, ...more });
const step = (name, backend = name) => ({ name, backend, cmd: 'x', ready_signal: 'READY ${port}' });
const app = (lanes, servers, config = {}, files) => ({ config: { apps: lanes.map((id) => ({ id, label: `칸 ${id}` })), ...config }, manifest: { backends: servers, boot: { steps: servers.map((s) => step(s.name)) } }, files });
const pair = () => ({ one: app(['a1', 'a2'], [server('core', 'ONE', ['/api/'])]), two: app(['b1'], [server('core', 'TWO', ['/api']), server('web', 'WEB', ['/web'])]) });
const SHARED = [{ adapter: 'one' }, { adapter: 'two', backend_from: { core: 'one.core' } }];

test('칸은 적은 순서대로 다 들어오고 같은 서버는 한 번만 띄운다', () => {
  const dir = world(pair(), SHARED, { manifest: { primary: 'one.core' } }), { config, adapter, laneFrom, dirs } = loadAdapter(dir);
  assert.deepEqual(config.apps.map((a) => a.id), ['a1', 'a2', 'b1']);
  assert.equal(laneFrom.b1.dir, path.join(dir, '../two'));
  assert.equal(dirs.length, 3);
  const plan = planBoot(adapter);
  assert.deepEqual(plan.steps.map((s) => s.name), ['one.core', 'two.web']);
  assert.deepEqual(plan.alias, { 'two.core': 'one.core' });
  const at = Object.fromEntries(backendAddresses(adapter, { SIM_ONE_PORT: '7101' }).map((b) => [b.name, b.port]));
  assert.deepEqual(at, { 'one.core': 7101, 'two.core': 7101, 'two.web': 7003 });
  assert.deepEqual(validate(readJson(path.join(ROOT, 'specs/sim/manifest.schema.json')), adapter.manifest), []);
});

test('주인이 뒤에 적혀 있어도 주인 서버가 먼저 뜨고, 칸의 순서는 그대로', () => {
  const dir = world(pair(), [...SHARED].reverse(), { manifest: { primary: 'one.core' } }), { config, adapter } = loadAdapter(dir);
  assert.deepEqual(config.apps.map((a) => a.id), ['b1', 'a1', 'a2']);
  assert.deepEqual(planBoot(adapter).steps.map((s) => s.name), ['one.core', 'two.web']);
});

test('구성이 직접 띄우는 서버 하나를 둘이 나눠 쓴다 · 레시피 자리는 구성 폴더 기준으로 바뀐다', () => {
  const apps = pair();
  apps.two.manifest.boot.steps[1] = { name: 'web', backend: 'web', recipe: 'boot.json', ready_signal: 'R' };
  const dir = world(apps, [{ adapter: 'one', backend_from: { core: 'mix.db' } }, { adapter: 'two', backend_from: { core: 'mix.db' } }],
    { manifest: { primary: 'mix.db', backends: [server('db', 'MIX')], boot: { steps: [{ name: 'db', backend: 'db', recipe: 'boot.json', ready_signal: 'R' }] } } });
  const { steps } = planBoot(loadAdapterManifest(dir));
  assert.deepEqual(steps.map((s) => [s.name, path.resolve(dir, s.recipe)]), [['mix.db', path.join(dir, 'boot.json')], ['two.web', path.join(dir, '../two/boot.json')]]);
});

test('틀린 묶음은 까닭을 대며 멈춘다', () => {
  const stops = (apps, compose, manifest, re) => assert.throws(() => loadAdapter(world(apps, compose, { manifest })), re);
  const ok = { primary: 'one.core' }, same = pair();
  same.two.config.apps[0].id = 'a2';
  stops(same, SHARED, ok, /칸 이름 'a2' 이 겹침 \(one · two\)/);
  stops(pair(), SHARED, {}, /primary\(첫째 서버\) 를 적어야 함/);
  stops(pair(), SHARED, { primary: 'one.nope' }, /'one\.nope' 가 없음/);
  stops(pair(), [{ adapter: 'one' }, { adapter: 'two' }], ok, /같은 경로를 받음 \(\/api\)/);
  stops(pair(), [SHARED[0], { adapter: 'two', backend_from: { core: 'one.gone' } }], ok, /'one\.gone' 가 없음/);
  stops(pair(), [SHARED[0], { adapter: 'two', backend_from: { gone: 'one.core' } }], ok, /'two' 에 서버 'gone' 이 없음/);
  stops(pair(), [{ adapter: 'one', backend_from: { core: 'two.core' } }, SHARED[1]], ok, /돌고 돎/);
  stops(pair(), [SHARED[0], SHARED[0]], ok, /두 번 적음/);
  stops(pair(), [{ adapter: 'none' }], ok, /'none' 가 없음/);
  stops(pair(), [SHARED[0], { ...SHARED[1], lanes: ['zz'] }], ok, /칸 'zz' 이 없음/);
  const env = pair();
  env.two.manifest.backends[1].port_env = 'SIM_ONE_PORT';
  stops(env, SHARED, ok, /포트 env 이름이 같음/);
  const value = pair();
  value.one.config.cell_labels = { X: '가' }; value.two.config.cell_labels = { X: '나' };
  stops(value, SHARED, ok, /cell_labels\.X 가 one 와 two 에서 다름/);
});

test('첫째 서버를 쓰는 어댑터의 한 벌짜리 설정만 쓰고, 구성의 신분과 길은 물려받지 않는다', () => {
  const apps = pair();
  Object.assign(apps.one.config, { channel: { legacy_flat: true }, paths: [{ id: 'P' }], bootstrap: { sidecar_env: 'ONE' }, intercept: ['/x'] });
  Object.assign(apps.two.config, { bootstrap: { sidecar_env: 'TWO' }, replay: { seed_files: ['seed/a.json'], ports: { sim: [1] } }, intercept: ['/x', '/y'] });
  const own = { config: { replay: { ports: { sim: [2] } } } };
  const web = loadAdapter(world(apps, SHARED, { ...own, manifest: { primary: 'two.web' } }));
  assert.equal(web.config.bootstrap.sidecar_env, 'TWO');
  assert.deepEqual(web.config.replay, { seed_files: ['../two/seed/a.json'], ports: { sim: [2] } });
  assert.deepEqual(web.config.intercept, ['/x', '/y']);
  assert.deepEqual(web.unused, ['one.bootstrap']);
  assert.equal(web.config.channel, undefined);
  assert.equal(web.config.paths, undefined);
  assert.equal(loadAdapter(world(apps, SHARED, { manifest: { primary: 'one.core' } })).config.bootstrap.sidecar_env, 'ONE');
});

test('구성의 부품 목록은 묶인 앱 전부의 이름표와 화면을 안다', () => {
  const apps = pair(), map = (lane, id) => ({ screens: [{ id: `${lane}.s`, app: lane, actions: [{ testids: [id] }] }] });
  apps.one.files = { 'names/a1.json': { pay: '결제' }, 'build/action-map.json': map('a1', 'pay') };
  apps.two.files = { 'names/b1.json': { cart: '바구니' }, 'build/action-map.json': map('b1', 'cart') };
  const before = process.env.SIM_APP_DIR;
  process.env.SIM_APP_DIR = world(apps, SHARED, { manifest: { primary: 'one.core' } });
  try {
    const book = readPartBook('mix');
    const of = (lane, word) => { const { testid, listed, screen } = book.part({ app: lane, testid: word, screen: `${lane}.s` }); return [testid, listed, screen]; };
    assert.deepEqual(of('a1', '결제'), ['pay', true, 'a1.s']);
    assert.deepEqual(of('b1', '바구니'), ['cart', true, 'b1.s']);
  } finally { if (before === undefined) delete process.env.SIM_APP_DIR; else process.env.SIM_APP_DIR = before; }
});

test('묶음이 아닌 앱은 파일 그대로', () => {
  for (const id of fs.readdirSync(APPS).filter((a) => fs.existsSync(path.join(APPS, a, 'sim.config.json')) && readJson(path.join(APPS, a, 'manifest.json')).kind !== 'composition')) {
    const dir = path.join(APPS, id), got = loadAdapter(dir), config = readJson(path.join(dir, 'sim.config.json'));
    assert.deepEqual(got.config, config, id);
    assert.deepEqual(got.dirs, [dir], id);
    assert.equal(got.adapter.primary, undefined, id);
    if (fs.existsSync(path.join(dir, 'manifest.json'))) assert.deepEqual(got.adapter.backends, readJson(path.join(dir, 'manifest.json')).backends, id);
  }
  assert.equal(mergeParts([null, undefined]), null);
  const only = { a: [1], b: null };
  assert.equal(mergeParts([only]), only);
});

// 두 앱을 한 서버 코드로 띄운다: 한 앱이 "남겨도 되는 칸" 으로 적은 이름이 다른 앱의 같은 이름 칸을 열어 주면 안 된다.
test('기록의 개인정보는 칸마다 그 칸을 가져온 앱의 규칙으로 가린다 · 틀린 구성은 서버도 까닭을 대며 멈춘다', async () => {
  const apps = pair(), root = path.join(tmp, 'mask');
  apps.one.config.private_inputs = { slots: [], keep_inputs: { fields: ['amount'] } };
  apps.two.config.private_inputs = { slots: [{ kind: 'phone', fields: ['amount'] }] };
  put(path.join(root, 'out/shell/index.html'), '<html><head></head></html>');
  const boot = async (dir) => {
    const port = await free(), env = { PATH: process.env.PATH, HOME: root, SIM_APP_DIR: dir, SIM_OUT: path.join(root, 'out'), SIM_PORT: String(port), SIM_CHANNEL: 'off', SIM_INBOX: path.join(root, 'inbox'), SIM_STORE_DIR: path.join(root, 'store'), SIM_SESSION_TOKEN: 'tok' };
    const p = spawn(process.execPath, [path.join(ROOT, 'sim/core/build/serve.mjs')], { env, stdio: ['ignore', 'ignore', 'pipe'] });
    p.err = ''; p.stderr.on('data', (d) => { p.err += d; }); p.gone = new Promise((r) => { p.on('close', r); });
    return { p, url: `http://127.0.0.1:${port}` };
  };
  const wrong = await boot(world(apps, SHARED));
  assert.equal(await wrong.p.gone, 1);
  assert.match(wrong.p.err, /구성 mix: primary\(첫째 서버\) 를 적어야 함/);

  const { p, url } = await boot(world(apps, SHARED, { manifest: { primary: 'one.core' } }));
  try {
    for (let i = 0; !(await fetch(url).then((r) => r.ok, () => false)); i++) { assert.ok(p.exitCode === null && i < 80, p.err); await new Promise((r) => setTimeout(r, 100)); }
    const typed = (lane, value) => ({ app: lane, kind: 'input', testid: 'amount', value });
    const r = await fetch(`${url}/sim/inbox`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-sim-token': 'tok' }, body: JSON.stringify({ trace: [typed('a1', '50000'), typed('b1', '62811112222')] }) });
    assert.equal(r.status, 200);
    const dir = path.join(root, 'inbox'), saved = fs.readdirSync(dir, { recursive: true }).map((f) => path.join(dir, f)).filter((f) => fs.statSync(f).isFile()).map((f) => fs.readFileSync(f, 'utf8')).join();
    assert.match(saved, /50000/);
    assert.doesNotMatch(saved, /62811112222/);
  } finally { p.kill('SIGKILL'); await p.gone; }
});

// ── 저장소의 견본 앱 둘을 진짜로 묶어 띄운다 ─────────────────────────────────
const toys = fs.readdirSync(APPS).filter((a) => fs.existsSync(path.join(APPS, a, 'manifest.json')) && JSON.stringify(readJson(path.join(APPS, a, 'manifest.json')).boot).includes('examples/'));
test('견본 앱 둘을 그대로 묶으면 칸 이름이 겹쳐 멈춘다', () => {
  assert.equal(toys.length, 2, '견본 앱 둘');
  const root = path.join(tmp, 'clash');
  for (const id of toys) fs.cpSync(path.join(APPS, id), path.join(root, id), { recursive: true, filter: (f) => !f.includes('node_modules') });
  put(path.join(root, 'mix/sim.config.json'), { id: 'mix', title: '묶음' });
  put(path.join(root, 'mix/manifest.json'), { contract: 'sim-adapter/3', kind: 'composition', id: 'mix', title: '묶음', primary: `${toys[0]}.app`, compose: [{ adapter: toys[0] }, { adapter: toys[1], backend_from: { app: `${toys[0]}.app` } }] });
  const r = spawnSync(process.execPath, [path.join(ROOT, 'sim/core/build/assemble.mjs'), path.join(root, 'mix'), '--out', path.join(root, 'out')], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /칸 이름 '\w+' 이 겹침/);
});

test('견본 앱 둘을 묶어 띄운다 — 칸이 다 있고 · 서버는 하나 · 한 칸에서 누른 것이 그 서버에 남는다', async () => {
  const root = path.join(tmp, 'live'), [first, second] = toys, procs = [];
  for (const id of toys) fs.cpSync(path.join(APPS, id), path.join(root, id), { recursive: true, filter: (f) => !f.includes('node_modules') });
  const lanes = toys.map((id) => readJson(path.join(root, id, 'sim.config.json')).apps.map((a) => a.id)), mix = path.join(root, 'mix');
  const compose = [{ adapter: first, lanes: [lanes[0][1]] }, { adapter: second, lanes: [lanes[1][0]], backend_from: { app: `${first}.app` } }];
  put(path.join(mix, 'sim.config.json'), { id: 'mix', title: '묶음' });
  put(path.join(mix, 'manifest.json'), { contract: 'sim-adapter/3', kind: 'composition', id: 'mix', title: '묶음', primary: `${first}.app`, compose, lanes: [], boot: { steps: [] }, flows: [], external_callbacks: [] });
  const start = (cmd, args, env, file) => {
    const fd = fs.openSync(file, 'a'), p = spawn(cmd, args, { cwd: ROOT, stdio: ['ignore', fd, fd], env: { ...process.env, ...env } });
    fs.closeSync(fd); p.gone = new Promise((r) => { p.on('exit', r); p.on('error', r); }); procs.push(p);
    return p;
  };
  const tail = (f) => fs.readFileSync(f, 'utf8').trim().split('\n').slice(-5).join('\n');
  try {
    const back = await bootBackends({ adapter: loadAdapterManifest(mix), dir: root, start, hold: free, alive: (p) => p.exitCode === null, tail });
    assert.equal(back.procs.length, 1, '서버는 하나');
    assert.equal(back.ports[`${first}.app`], back.ports[`${second}.app`]);
    const port = await free(), log = path.join(root, 'serve.log');
    const env = { ...back.env, HOME: root, SIM_APP_DIR: mix, SIM_PORT: String(port), SIM_OUT: path.join(root, 'out'), SIM_INBOX: path.join(root, 'inbox'), SIM_STORE_DIR: path.join(root, 'store'), SIM_CHANNEL: 'off' };
    assert.equal(await start(process.execPath, ['sim/core/build/assemble.mjs', mix], env, log).gone, 0);
    const serve = start(process.execPath, ['sim/core/build/serve.mjs'], env, log), url = `http://127.0.0.1:${port}`;
    for (let i = 0; !(await fetch(url).then((r) => r.ok, () => false)); i++) { assert.ok(serve.exitCode === null && i < 80, tail(log)); await new Promise((r) => setTimeout(r, 100)); }
    const shown = await fetch(`${url}/sim-config.json`).then((r) => r.json());
    assert.deepEqual(shown.config.apps.map((a) => a.id), [lanes[0][1], lanes[1][0]]);
    assert.deepEqual(shown.selected_lanes, [lanes[0][1], lanes[1][0]]);
    assert.match(fs.readFileSync(log, 'utf8'), new RegExp(`첫째 서버 ${first}\\.app`));
    const state = (at) => fetch(`${at}/bulb/state`).then((r) => r.json()).then((s) => s.state);
    assert.equal(await state(url), 'off');
    await fetch(`${url}/bulb/toggle`, { method: 'POST' });
    assert.equal(await state(`http://127.0.0.1:${back.ports[`${first}.app`]}`), 'on', '첫 앱의 서버에 그대로 남는다');
  } finally { for (const p of procs) p.kill('SIGKILL'); await Promise.all(procs.map((p) => p.gone)); }
});

// M1-1219-BR: 구성이 칸 차례 · 처음 크게 보일 칸(layout)과 묶은 어댑터의 단계(compose[].steps)를 정한다.
const three = () => ({ one: app(['a1', 'a2'], [server('core', 'ONE', ['/api/'])]), two: app(['b1', 'b2', 'b3'], [server('core', 'TWO', ['/api']), server('web', 'WEB', ['/web'])]) });

test('구성의 layout: 큰 칸이 맨 앞 · 그다음 order · 나머지는 원래 차례 — 레인 셋 이상 · 안 적으면 전과 같다', () => {
  const plain = loadAdapter(world(three(), SHARED, { manifest: { primary: 'one.core' } })).config.apps;
  assert.deepEqual(plain.map((a) => a.id), ['a1', 'a2', 'b1', 'b2', 'b3']);
  assert.ok(plain.every((a) => !('big' in a)), 'layout 이 없으면 big 도 없다');
  const dir = world(three(), SHARED, { manifest: { primary: 'one.core', layout: { big: ['a1', 'b1'], order: ['b3'] } } });
  const { config } = loadAdapter(dir);
  assert.deepEqual(config.apps.map((a) => a.id + (a.big ? '*' : '')), ['a1*', 'b1*', 'b3', 'a2', 'b2']);
  assert.equal(config.apps.find((a) => a.id === 'b1').label, '칸 b1', '칸의 다른 값은 그대로');
  // 레인 수를 가정하지 않는다: 칸 7개 · 큰 칸 3개
  const many = Array.from({ length: 7 }, (_, i) => ({ id: `l${i}` }));
  assert.deepEqual(layoutLanes(many, { big: ['l6', 'l3', 'l0'] }).map((a) => a.id + (a.big ? '*' : '')), ['l6*', 'l3*', 'l0*', 'l1', 'l2', 'l4', 'l5']);
  assert.equal(layoutLanes(many, undefined), many);
});

test('layout 에 없는 칸 · 두 번 적은 칸 · 틀린 모양은 까닭을 대며 멈춘다', () => {
  const bad = (layout, re) => assert.throws(() => loadAdapter(world(three(), SHARED, { manifest: { primary: 'one.core', layout } })), re);
  bad({ big: ['nope'] }, /layout\.big 의 칸 'nope' 이 구성에 없음 — a1 · a2 · b1 · b2 · b3 가운데 하나/);
  bad({ order: ['a1', 'zz'] }, /layout\.order 의 칸 'zz' 이 구성에 없음/);
  bad({ big: ['a1', 'a1'] }, /layout\.big 에 칸 'a1' 을 두 번 적음/);
  bad({ big: 'a1' }, /layout\.big 는 칸 id 목록이어야 함/);
  bad(['a1'], /layout 은 \{ order, big \} 모양이어야 함/);
  // lanes 로 고르지 않은 칸도 "없는 칸" 이다
  assert.throws(() => loadAdapter(world(three(), [{ adapter: 'one' }, { adapter: 'two', lanes: ['b1'], backend_from: { core: 'one.core' } }], { manifest: { primary: 'one.core', layout: { big: ['b2'] } } })), /칸 'b2' 이 구성에 없음/);
});

test('compose[].steps: 그 어댑터의 그 단계만 적은 칸만 바뀐다 — 다른 어댑터 단계 · 어댑터 파일은 그대로', () => {
  const both = { one: { ...app(['a1'], [server('core', 'ONE', ['/api/'])]) }, two: app(['b1'], [server('core', 'TWO', ['/api']), server('web', 'WEB', ['/web'])]) };
  both.one.manifest.boot.steps.push({ name: 'bank', cmd: 'one-bank', ready_signal: 'READY 1' });
  both.two.manifest.boot.steps.push({ name: 'bank', cmd: 'two-bank', ready_signal: 'READY 2', ready_timeout_sec: 20 });
  const compose = [{ adapter: 'one' }, { adapter: 'two', backend_from: { core: 'one.core' }, steps: { bank: { cmd: 'mine-bank' } } }];
  const dir = world(both, compose, { manifest: { primary: 'one.core' } });
  const before = fs.readFileSync(path.join(dir, '../two/manifest.json'), 'utf8');
  const steps = Object.fromEntries(loadAdapter(dir).adapter.boot.steps.map((s) => [s.name, s]));
  assert.deepEqual(steps['two.bank'], { name: 'two.bank', cmd: 'mine-bank', ready_signal: 'READY 2', ready_timeout_sec: 20 });
  assert.equal(steps['one.bank'].cmd, 'one-bank', '같은 이름의 다른 어댑터 단계는 그대로');
  assert.equal(steps['two.web'].cmd, 'x', '같은 어댑터의 다른 단계도 그대로');
  assert.equal(fs.readFileSync(path.join(dir, '../two/manifest.json'), 'utf8'), before);
  assert.equal(loadAdapterManifest(path.join(dir, '../two')).boot.steps.find((s) => s.name === 'bank').cmd, 'two-bank', '그 어댑터를 혼자 켜면 옛 단계');
  const bad = (steps, re) => assert.throws(() => loadAdapter(world(both, [{ adapter: 'one' }, { adapter: 'two', backend_from: { core: 'one.core' }, steps }], { manifest: { primary: 'one.core' } })), re);
  bad({ bnak: { cmd: 'y' } }, /구성 mix: 어댑터 'two' 에 단계 'bnak' 이 없음 — core · web · bank 가운데 하나/);
  bad({ bank: 'y' }, /단계 'bank' 을 바꿀 값이 \{ 칸: 값 \} 모양이 아님/);
  bad({ bank: { name: 'other' } }, /단계 'bank' 의 이름은 바꾸지 않는다/);
  bad(['bank'], /steps 는 \{ 단계 이름: \{ 바꿀 칸 \} \} 모양이어야 함/);
  const own = [{ name: 's' }];
  assert.equal(swapSteps(own, { id: 'x' }), own, 'steps 를 안 적으면 그대로');
});
