// R0-1219-AV: scripts/sim-up.mjs — 이름만 받아 켜고 · 보고 · 끈다. 임시 자리 · 빈 포트 · 채널 꺼짐 (상시 설계심 · 문 · 진짜 기록 무접촉)
import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { UNKNOWN } from '../run.mjs';
import { portsOf } from './free-port.mjs';
import { byHand, doorClosed, doorOf, fullName, laneUrl, lastUseIn, runningNow, startable, watchUse } from '../../../../scripts/sim-up.mjs';

const freePort = portsOf(0);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..'), UP = path.join(ROOT, 'scripts/sim-up.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-up-'));
const homes = [];
after(async () => { await Promise.all(homes.map(async (h) => { for (const a of fs.readdirSync(h.env.SIM_UP_APPS)) await h.run(a, 'off'); })); fs.rmSync(tmp, { recursive: true, force: true }); });
const until = async (f, ms = 20_000) => { for (const t = Date.now(); Date.now() - t < ms; await new Promise((r) => setTimeout(r, 100))) if (await f()) return true; return false; };
const gone = (port) => until(() => fetch(`http://127.0.0.1:${port}/`).then(() => false, () => true));

/** 지어낸 앱 하나(레인 3개)를 둔 임시 자리. 앱 서버는 어느 길에나 답한다. */
async function place({ apps = ['app-a'], screen = 200, sick = path.join(tmp, 'none'), show = null, ...more } = {}) {
  const home = fs.mkdtempSync(path.join(tmp, 'h-')), dir = path.join(home, 'apps'), port = await freePort();
  for (const id of apps) {
    const back = await freePort(), lanes = ['one', 'two', 'three'], side = path.join(home, `${id}-side.json`);
    fs.mkdirSync(path.join(dir, id), { recursive: true });
    if (show) fs.writeFileSync(side, JSON.stringify({ show }));
    fs.writeFileSync(path.join(dir, id, 'server.mjs'), `import http from 'node:http'; import fs from 'node:fs'; http.createServer((q, s) => { s.writeHead(q.url === '/health' && fs.existsSync(${JSON.stringify(sick)}) ? 500 : q.url.startsWith('/three') ? ${screen} : 200, { 'content-type': 'text/html' }); s.end('<p>hi</p>'); }).listen(process.env.PORT, '127.0.0.1', () => console.log('READY ' + process.env.PORT));`);
    fs.writeFileSync(path.join(dir, id, 'sim.config.json'), JSON.stringify({ id, title: `지어낸 ${id}`, apps: lanes.map((l) => ({ id: l, label: l, externalUrl: `/${l}`, size: { w: 300, h: 300 }, presets: [] })), intercept: [] }));
    fs.writeFileSync(path.join(dir, id, 'manifest.json'), JSON.stringify({
      contract: 'sim-adapter/3', id, lanes: [], backends: [{ name: 'web', port_default: back, health: { path: '/health' }, proxy_prefixes: lanes.map((l) => `/${l}`) }],
      boot: { steps: [{ name: 'web', backend: 'web', cmd: `node ${path.join(dir, id, 'server.mjs')}`, env: { PORT: '${port}' }, ready_signal: 'READY ${port}', ready_timeout_sec: 20, ...(show ? { sidecars: [{ name: 'side', path: side }] } : {}) }] },
    }));
  }
  const env = { ...process.env, SIM_UP_HOME: path.join(home, 'up'), SIM_UP_APPS: dir, SIM_UP_PORT: String(port), SIM_AO_STATE: path.join(home, 'ao'), SIM_AO_HOME: home, SIM_BOOT_ALWAYS_ON: '', SIM_CHANNEL: 'off', SIM_UP_TICK_SEC: '0.3', ...more };
  const run = (...args) => new Promise((r) => { const p = spawn('node', [UP, ...args], { env }); let out = ''; for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { out += d; }); p.on('close', (code) => r({ code, out })); });
  const h = { env, run, port, dir, now: () => JSON.parse(fs.readFileSync(path.join(env.SIM_UP_HOME, 'current.json'), 'utf8')) };
  homes.push(h);
  return h;
}

const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const edit = (f, change) => { const v = JSON.parse(fs.readFileSync(f, 'utf8')); change(v); fs.writeFileSync(f, JSON.stringify(v)); };
/** app-a 의 첫 칸을 미리 구워야 하는 화면으로 바꾼다. 앱 저장소 · 구운 자리 · HOME 까지 전부 임시. cmd 는 굽는 동안 더 할 일. */
async function bakery({ cmd = 'true', ...more } = {}) {
  const h = await place(more), home = path.dirname(h.dir), src = path.join(home, 'src'), mirror = path.join(home, 'mirror'), count = path.join(home, 'count'), tmpdir = path.join(home, 't');
  const git = (dir, ...a) => execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  fs.mkdirSync(src); fs.mkdirSync(tmpdir); fs.writeFileSync(count, '');
  Object.assign(h.env, { HOME: home, TMPDIR: tmpdir });
  git(src, 'init', '-q', '-b', 'main');
  const commit = (text) => { fs.writeFileSync(path.join(src, 'index.html'), `<html><head></head>${text}</html>`); git(src, 'add', '.'); git(src, 'commit', '-qm', text); return git(src, 'rev-parse', 'HEAD').slice(0, 7); };
  const sha = commit('first');
  git(home, 'clone', '-q', src, mirror);
  const file = path.join(h.dir, 'app-a/sim.config.json');
  edit(file, (c) => {
    delete c.apps[0].externalUrl; c.apps[0].dist_env = 'SIM_T_DIST';
    c.build_sources = { one: { repo: src, local_mirror: '~/mirror', ref: 'origin/main', worktree: '~/shared-wt', dist_cache: '~/shared', build_cmd: `echo $$ >> ${count} && mkdir -p out/bundles && cp index.html out/ && ${cmd}`, output: 'out', dist_env: 'SIM_T_DIST', sha_env: 'SIM_T_SHA' } };
  });
  edit(path.join(h.dir, 'app-a/manifest.json'), (m) => { m.backends[0].proxy_prefixes = ['/two', '/three']; }); // 첫 칸은 앱 서버가 아니라 구운 것이 답한다
  const store = path.join(h.env.SIM_UP_HOME, '.baked/app-a/one'), ls = (d) => (fs.existsSync(d) ? fs.readdirSync(d) : []);
  const pids = () => fs.readFileSync(count, 'utf8').trim().split('\n').filter(Boolean).map(Number);
  return Object.assign(h, {
    home, sha, commit, store, pids, file, baked: () => ls(store), page: () => fetch(`http://127.0.0.1:${h.port}/one/index.html`).then((r) => r.text()),
    baking: () => until(() => pids().length > 0),
    /** 굽느라 생긴 것이 하나도 안 남았는지: 작업 폴더 · 고정한 이름 · 임시 폴더 · 반만 구운 것 · 굽던 명령 · 시작 기록 */
    async clean() {
      assert.equal(git(mirror, 'worktree', 'list').split('\n').length, 1, '작업 폴더');
      assert.equal(git(mirror, 'for-each-ref', '--format=%(refname)', 'refs/remotes/origin/sim-up-*'), '', '고정한 이름');
      assert.deepEqual(ls(tmpdir).filter((f) => f.startsWith('sim-')), [], '임시 폴더');
      assert.deepEqual(ls(store).filter((f) => f.endsWith('.tmp')), [], '반만 구운 것');
      assert.ok(await until(() => !pids().some(alive), 5000), '굽던 명령');
      assert.equal(fs.existsSync(path.join(h.env.SIM_UP_HOME, 'current.json')), false, '시작 기록');
    },
  });
}

// 저마다 제 자리 · 제 포트라 같이 돌린다.
describe('sim-up', { concurrency: 4 }, () => {
test('켜짐 줄의 주소 = show 의 open 화면 · 켜기 · 또 켜기 · 상태가 같다 · 뿌리는 제 이름의 줄에만', { timeout: 90_000 }, async () => {
  const h = await place({ show: [{ label: '손님', path: '/two', open: true }, { label: '틀', path: '/' }] }), at = `http://127.0.0.1:${h.port}`;
  for (const [verb, re] of [['on', /^떴음 · (\S+)$/m], ['on', /^이미 켜져 있음 · .* · (\S+)$/m], ['status', / 켜짐 · .* · (\S+)$/m]]) {
    const { out } = await h.run('app-a', verb);
    assert.equal(re.exec(out)?.[1], `${at}/two`, out); assert.ok(out.includes(`\n손님: ${at}/two\n틀: ${at}/`), out);
  }
});
test('켜기 → 첫 화면 200 → 상태 → 또 켜기 → 다른 앱은 멈춤 → 끄기 → 남은 것 0', { timeout: 90_000 }, async () => {
  const h = await place({ apps: ['app-a', 'app-b'] });
  const on = await h.run('app-a', 'on');
  assert.equal(on.code, 0, on.out); assert.match(on.out, new RegExp(`떴음 · http://127.0.0.1:${h.port}/`));
  for (const p of ['/', '/one', '/two', '/three']) assert.equal((await fetch(`http://127.0.0.1:${h.port}${p}`)).status, 200, p);
  const { ports, procs, pid } = h.now();
  assert.equal(ports.length, 2);
  assert.match((await h.run('app-a', 'status')).out, /지어낸 app-a 켜짐[\s\S]*저절로 꺼짐/);
  assert.match((await h.run('status')).out, /지어낸 app-a 켜짐/);
  assert.match((await h.run('app-a', 'on')).out, /이미 켜져 있음/); assert.equal(h.now().pid, pid);
  const other = await h.run('app-b', 'on');
  assert.equal(other.code, 5); assert.match(other.out, /지금 지어낸 app-a 이\(가\) 켜져 있어요[\s\S]*ds app-a off/);
  assert.match((await h.run('app-b', 'off')).out, /이미 꺼져 있음 · 지금 켜져 있는 것은 지어낸 app-a/);
  const off = await h.run('app-a', 'off');
  assert.equal(off.code, 0, off.out); assert.match(off.out, /남은 프로세스 0 · 남은 포트 0/);
  for (const p of ports) assert.ok(await gone(p), `포트 ${p}`);
  for (const p of procs) assert.throws(() => process.kill(p.pid, 0), { code: 'ESRCH' });
  assert.equal(fs.existsSync(path.join(h.env.SIM_UP_HOME, 'current.json')), false);
  assert.match((await h.run('app-a', 'status')).out, /^꺼짐[\s\S]*ds app-a on/);
});

test('시작 기록의 show 는 켠 사람의 화면에 · 기록 파일에는 안 남는다', { timeout: 60_000 }, async () => {
  const h = await place({ show: [{ label: '비밀번호', value: 'made-up-pw' }] });
  for (const what of ['on', 'on', 'status']) assert.match((await h.run('app-a', what)).out, /\n비밀번호: made-up-pw/, what);
  for (const f of ['current.json', 'app-a/up.log']) assert.ok(!fs.readFileSync(path.join(h.env.SIM_UP_HOME, f), 'utf8').includes('made-up-pw'), f);
});

test('show 의 path 는 연 문의 주소로 · needs 를 못 얻은 줄은 안 나온다 (M2-1219-DU)', { timeout: 60_000 }, async () => {
  const h = await place({ show: [{ label: '가게', path: '/' }, { label: '폰', path: '/two/', needs: '8384' }, { label: '없는 폰', path: '/three/', needs: UNKNOWN }] });
  for (const what of ['on', 'on', 'status']) {
    const { out } = await h.run('app-a', what);
    assert.ok(out.includes(`\n가게: http://127.0.0.1:${h.port}/\n폰: http://127.0.0.1:${h.port}/two/`), out); assert.doesNotMatch(out, /없는 폰/);
  }
});

test('안 쓰면 저절로 꺼지고 까닭이 상태에 남는다', { timeout: 60_000 }, async () => {
  const h = await place({ SIM_UP_IDLE_SEC: '2' });
  assert.equal((await h.run('app-a', 'on')).code, 0);
  assert.ok(await until(() => !fs.existsSync(path.join(h.env.SIM_UP_HOME, 'current.json'))));
  assert.ok(await gone(h.port));
  assert.match((await h.run('app-a', 'status')).out, /안 써서 저절로 꺼짐/);
});

/** 앱 서버를 바로 부르는 바깥 프로그램 흉내: 실행 기록을 적고, 명령줄이 제 이름(id)으로 끝난다. */
function outsider(file, more = {}) {
  const id = randomBytes(8).toString('hex'), p = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)', '돌보기', id], { stdio: 'ignore' });
  const write = (change = {}) => fs.writeFileSync(file, JSON.stringify({ id, pid: p.pid, until: Date.now() + 3600e3, ...more, ...change }));
  write();
  return { id, pid: p.pid, write, kill: () => new Promise((r) => { if (p.exitCode !== null || p.signalCode) return r(); p.on('exit', r); p.kill('SIGKILL'); }) };
}

test('바깥 프로그램이 도는 동안은 쓰는 중 · 죽으면 그때부터 한 시간 (가짜 시계 · M2-1219-GL)', { timeout: 30_000 }, async () => {
  const dir = fs.mkdtempSync(path.join(tmp, 'use-')), file = path.join(dir, 'run.json'), t0 = 2e9;
  let now = t0;
  const use = watchUse(dir, [file], () => now), log = path.join(dir, 'observer/http-proxy.jsonl');
  fs.mkdirSync(path.dirname(log)); // 관찰 기록에는 저절로 되풀이되는 요청만 흐른다
  const step = () => { now += 60; fs.appendFileSync(log, `${JSON.stringify({ at: new Date(now * 1000).toISOString(), method: 'GET', path: '/poll' })}\n`); return use(); };
  assert.equal(step(), t0 + 60, '처음 한 번은 화면을 연 것');
  for (let i = 0; i < 5; i++) assert.equal(step(), t0 + 60, '되풀이되는 요청은 안 센다');
  const p = outsider(file, { until: (t0 + 3 * 3600) * 1000 });
  try {
    for (let i = 0; i < 90; i++) assert.equal(step(), now, '한 시간 반 내내 쓰는 중');
    const seen = now;
    await p.kill(); // 실행 기록은 그대로 남는다
    assert.ok(fs.existsSync(file));
    for (let i = 0; i < 60; i++) assert.equal(step(), seen, '죽은 뒤로는 안 센다');
    assert.equal(now - use(), 3600);
  } finally { await p.kill(); }
});

test('바깥 프로그램의 실행 기록: 끝날 때가 지났거나 · 번호를 남이 쓰거나 · 깨졌거나 · 없으면 도는 것이 아니다', { timeout: 30_000 }, async () => {
  const dir = fs.mkdtempSync(path.join(tmp, 'run-')), file = path.join(dir, 'run.json');
  assert.equal(runningNow(file), false, '없음');
  const p = outsider(file);
  try {
    assert.equal(runningNow(file), true);
    for (const change of [{ until: Date.now() - 2000 }, { until: undefined }, { pid: process.pid }, { pid: undefined }, { pid: '1 2' }, { id: '' }, { id: undefined }, { id: 'f'.repeat(16) }]) { p.write(change); assert.equal(runningNow(file), false, JSON.stringify(change)); }
    fs.writeFileSync(file, '{"pid":'); assert.equal(runningNow(file), false, '깨짐');
  } finally { await p.kill(); }
});

test('설정의 in_use_by: 그 프로그램이 도는 동안 안 꺼지고 · 죽으면 저절로 꺼진다', { timeout: 60_000 }, async () => {
  const h = await place({ SIM_UP_IDLE_SEC: '3' }), file = path.join(path.dirname(h.dir), 'run.json'), p = outsider(file);
  try {
    edit(path.join(h.dir, 'app-a/sim.config.json'), (c) => { c.in_use_by = [file]; });
    assert.equal((await h.run('app-a', 'on')).code, 0);
    await new Promise((r) => setTimeout(r, 9000));
    assert.equal(h.now().state, 'up', '안 쓰는 시간의 세 배가 지나도 켜져 있음');
    await p.kill();
    assert.ok(await until(() => !fs.existsSync(path.join(h.env.SIM_UP_HOME, 'current.json'))));
    assert.match((await h.run('app-a', 'status')).out, /안 써서 저절로 꺼짐/);
  } finally { await p.kill(); }
});

test('지키는 프로세스가 갑자기 죽어도 다음 명령이 남은 것을 치운다', { timeout: 60_000 }, async () => {
  const h = await place();
  assert.equal((await h.run('app-a', 'on')).code, 0);
  const { pid, ports } = h.now();
  process.kill(pid, 'SIGKILL');
  assert.match((await h.run('app-a', 'status')).out, /^꺼짐/);
  for (const p of ports) assert.ok(await gone(p), `포트 ${p}`);
});

test('레인 하나라도 화면이 안 나오면 떴다고 하지 않고 다 내린다', { timeout: 60_000 }, async () => {
  const h = await place({ screen: 500 }), on = await h.run('app-a', 'on');
  assert.equal(on.code, 1); assert.match(on.out, /못 켰음 · 'three' 화면이 답하지 않음 \(\/three → 500\)/);
  assert.ok(await gone(h.port));
});

test('상시 설계심이 켜져 있거나 켜는 중이면 · 포트가 남의 것이면 멈춘다', { timeout: 60_000 }, async () => {
  const busy = net.createServer().listen(0, '127.0.0.1'); await new Promise((r) => busy.once('listening', r));
  const { port } = busy.address();
  try {
    const a = await place({ SIM_BOOT_ALWAYS_ON: String(port) }), r = await a.run('app-a', 'on');
    assert.equal(r.code, 5); assert.match(r.out, new RegExp(`상시 설계심 \\(포트 ${port}\\)[\\s\\S]*ds off`));
    const b = await place(); fs.mkdirSync(path.join(b.env.SIM_AO_STATE, 'ds'), { recursive: true });
    fs.writeFileSync(path.join(b.env.SIM_AO_STATE, 'ds/want'), 'on 1 1 unknown kyu');
    assert.match((await b.run('app-a', 'on')).out, /상시 설계심 \(켜는 중\)/);
    const c = await place({ SIM_UP_PORT: String(port) });
    assert.match((await c.run('app-a', 'on')).out, /다른 프로그램이 쓰고 있어요/);
    assert.ok(busy.listening);
  } finally { busy.close(); }
});

test('모르는 Host 로 부르면 껍데기도 앱 화면도 403 · 연 주소는 200', { timeout: 60_000 }, async () => {
  const h = await place();
  assert.equal((await h.run('app-a', 'on')).code, 0);
  const ask = (host, p) => new Promise((ok, no) => http.get({ host: '127.0.0.1', port: h.port, path: p, headers: { host } }, (r) => { r.resume(); ok(r.statusCode); }).on('error', no));
  for (const p of ['/', '/one/']) {
    for (const host of ['evil.example', `evil.example:${h.port}`, '127.0.0.1']) assert.equal(await ask(host, p), 403, `${host} ${p}`);
    for (const host of [`127.0.0.1:${h.port}`, `LOCALHOST:${h.port}`]) assert.equal(await ask(host, p), 200, `${host} ${p}`);
  }
});

test('화면은 답해도 건강 확인이 실패하면 상태가 켜짐이라고 하지 않는다', { timeout: 60_000 }, async () => {
  const sick = path.join(tmp, 'sick'), h = await place({ sick });
  assert.equal((await h.run('app-a', 'on')).code, 0);
  assert.match((await h.run('app-a', 'status')).out, /지어낸 app-a 켜짐/);
  fs.writeFileSync(sick, '');
  assert.equal((await fetch(`http://127.0.0.1:${h.port}/one`)).status, 200);
  assert.match((await h.run('app-a', 'status')).out, /응답이 없음/);
});

const served = { Web: { 'air.example.ts.net:443': { Handlers: { '/': { Proxy: 'http://127.0.0.1:8095' } } } } };
test('문: 지금 열린 문의 주소와 포트를 읽는다 · 없으면 null · 인터넷에 열린 문은 안 쓴다', () => {
  assert.deepEqual(doorOf(served, 443), { url: 'https://air.example.ts.net/', port: 8095 });
  assert.equal(doorOf(served, 8443), null); assert.equal(doorOf({}, 443), null);
  assert.throws(() => doorOf({ ...served, AllowFunnel: { 'air.example.ts.net:443': true } }, 443), /인터넷/);
  assert.match(doorClosed(8443), /문이 아직 안 열렸어요 — 이 명령을 Kyu 가 허락하면[\s\S]*--https=8443 http[\s\S]*--https=8443 off/);
});

test('문이 없으면 안내만 하고 멈춘다 — 문을 바꾸는 명령은 부르지 않는다', { timeout: 30_000 }, async () => {
  const bin = path.join(tmp, 'ts'), log = path.join(tmp, 'ts.log');
  fs.writeFileSync(bin, `#!/bin/sh\necho "$@" >> "${log}"\necho '${JSON.stringify(served)}'\n`, { mode: 0o755 });
  const h = await place({ SIM_UP_TS_BIN: bin, SIM_UP_PORT: '' }), r = await h.run('app-a', 'on', '8443');
  assert.equal(r.code, 7); assert.match(r.out, /문이 아직 안 열렸어요/);
  assert.equal(fs.readFileSync(log, 'utf8'), 'serve status --json\n');
});

// M0-1219-DM: 지어낸 600 파일이 있어도 걷기로 띄우면 가짜, 사람이 문으로 켜면 진짜. 진짜 AI 는 없다 — 지어낸 서버가 받은 자리만 말한다.
/** 돈이 드는 열쇠 자리가 있는 지어낸 앱 하나. 문(Tailscale)도 지어낸 것. */
async function paidPlace(id = 'app-a') {
  const h = await place({ apps: [id], SIM_BOOT_FREE_MB: '9000', SIM_BOOT_ALWAYS_ON: '1', SIM_BOOT_BY_HAND: '1' }), home = path.dirname(h.dir), app = path.join(h.dir, id), key = path.join(home, 'made-up-key'), bin = path.join(home, 'ts');
  fs.writeFileSync(key, 'made-up', { mode: 0o600 });
  fs.writeFileSync(bin, `#!/bin/sh\necho '${JSON.stringify({ Web: { 'air.example.ts.net:443': { Handlers: { '/': { Proxy: `http://127.0.0.1:${h.port}` } } } } })}'\n`, { mode: 0o755 });
  Object.assign(h.env, { HOME: home, SIM_UP_TS_BIN: bin });
  for (const k of ['HUB_RUNNER_HUB', 'SIM_UP_HUB', 'CI']) delete h.env[k];
  fs.appendFileSync(path.join(app, 'server.mjs'), `\nconsole.log('AI: ' + (process.env.KEY_FILE && fs.existsSync(process.env.KEY_FILE) ? '진짜' : '가짜'));`);
  const side = `\${HOME}/.hub-runner/sim-boot/${id}.json`;
  edit(path.join(app, 'manifest.json'), (m) => { const s = m.boot.steps[0]; delete s.cmd; delete s.env; s.recipe = 'boot.json'; s.sidecars = [{ name: 'side', path: side }]; });
  const { port_default } = JSON.parse(fs.readFileSync(path.join(app, 'manifest.json'), 'utf8')).backends[0];
  fs.writeFileSync(path.join(app, 'boot.json'), JSON.stringify({
    ports: { web: port_default }, env: { web: { PORT: '${port.web}' }, paid: { KEY_FILE: key } },
    steps: [{ name: 'web', env: ['web'], by_hand: ['paid'], capture: { ai: '^AI: (.+)$' }, serve: ['node', '${app_dir}/server.mjs'], ready: { url: 'http://127.0.0.1:${port.web}/health' } }],
    sidecar: { path: side, data: { by_hand: '${by_hand}', show: [{ label: 'AI', value: '${ai}' }] } },
  }));
  return { ...h, home, byHandNow: () => JSON.parse(fs.readFileSync(path.join(home, '.hub-runner/sim-boot', `${id}.json`), 'utf8')).by_hand };
}
/** 자리가 서로 다른 일들을 넷씩 동시에. 하나라도 빨강이면 다 끝난 뒤 까닭을 모아 던진다. */
const four = async (jobs) => { const left = [...jobs], bad = []; await Promise.all([1, 2, 3, 4].map(async () => { while (left.length) try { await left.shift()(); } catch (e) { bad.push(e); } })); if (bad.length) throw bad.length === 1 ? bad[0] : new Error(bad.map((e) => e.message).join('\n---\n')); };
test('돈이 드는 열쇠 자리는 사람이 켤 때만 넘어간다', { timeout: 90_000 }, async () => {
  await four([['걷기용 포트', false], ['허브', false], ['CI', false], ['사람', true]].map(([how, person]) => async () => {
    const h = await paidPlace();
    if (how !== '걷기용 포트') h.env.SIM_UP_PORT = '';
    if (how === '허브') h.env.HUB_RUNNER_HUB = 'm0';
    if (how === 'CI') h.env.CI = 'true';
    for (const what of ['on', 'status']) {
      const r = await h.run('app-a', what); assert.equal(r.code, 0, `${how}: ${r.out}`); assert.match(r.out, person ? /\nAI: 진짜/ : /\nAI: 가짜/, how);
      assert.equal(/^허브가 켬 · 가짜 AI$/m.test(r.out), how === '허브', `${how} ${what}`);
    }
    assert.equal(h.byHandNow(), person, how);
    assert.equal((await h.run('app-a', 'off')).code, 0);
  }));
  assert.equal(byHand({}), true); assert.equal(byHand({ SIM_UP_HUB: '' }), true); assert.equal(byHand({ SIM_UP_HUB: '1' }), false);
});

// R0-1219-FG: 진짜 ds.sh → 진짜 sim-up → 지어낸 앱. 지어낸 앱의 폴더 이름은 ds.sh 가 `ds <이름> on` 으로 sim-up 에 넘기는 그 이름을 읽어 쓴다.
test('ds 로 켜기: 허브 4가지는 가짜 · 터미널과 텔레그램은 진짜 · 허브가 켜 둔 것은 사람이 켜면 진짜로 다시 뜬다', { timeout: 240_000 }, async () => {
  const UNIT = /\b[A-Z]+_APP=([a-z-]+) MEM_SHORT/.exec(fs.readFileSync(path.join(ROOT, 'scripts/ds.sh'), 'utf8'))[1];
  const tg = (t) => ['tg', '--from', '111', t], HUB = { HUB_RUNNER_HUB: 'm0' };
  const dsPlace = async () => {
    const h = await paidPlace(UNIT), access = path.join(h.home, 'access.json');
    fs.writeFileSync(access, JSON.stringify({ allowFrom: ['111'] }));
    Object.assign(h.env, { SIM_UP_PORT: '', SIM_AO_TAILSCALE: 'off', SIM_DS_ACCESS: access, SIM_DS_NOTIFY: 'off', SIM_DS_APP_SOON: '30' });
    const ds = (mark, ...a) => new Promise((r) => { const p = spawn('bash', [path.join(ROOT, 'scripts/ds.sh'), ...a], { env: { ...h.env, ...mark } }); let out = ''; for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { out += d; }); p.on('close', (code) => r({ code, out })); });
    const waits = () => { try { return fs.readdirSync(path.join(h.env.SIM_AO_STATE, 'ds')).some((n) => n.endsWith('.wait')); } catch { return false; } };
    const text = (...p) => { try { return fs.readFileSync(path.join(...p), 'utf8').trim(); } catch { return '없음'; } }, state = () => { try { return h.now().state; } catch { return null; } };
    // 텔레그램은 바로 답하고 뒤에서 뜬다 — 기다리는 자리가 빌 때까지 본다. 비었는데 켜진 것이 없으면 못 뜬 것이라 더 기다리지 않고 까닭을 말한다 (R0-1219-FX)
    const up = async (mark, ...a) => {
      const o = await ds(mark, ...a); assert.equal(o.code, 0, o.out);
      let was; await until(() => !waits() && ((was = state()) === 'up' || was === null), 120_000);
      if (was !== 'up') assert.fail(`${o.out}\n상태 ${was} · 기다리는 자리 ${waits()}\n문자: ${text(h.env.SIM_AO_STATE, 'ds/notify.log')}\n끝난 까닭: ${text(h.env.SIM_UP_HOME, UNIT, 'last.json')}\n기록: ${text(h.env.SIM_UP_HOME, UNIT, 'up.log').slice(-1500)}`);
      return o;
    };
    return { ...h, ds, up };
  };
  const ways = [['허브 ds <이름> on', HUB, [UNIT, 'on']], ['허브 ds <앱> on', HUB, ['app', 'on', UNIT]], ['허브 텔레그램 길', HUB, tg(`ds ${UNIT} on`)], ['ssh 를 건너온 허브', { SIM_UP_HUB: '1' }, [UNIT, 'on']], ['터미널', {}, [UNIT, 'on']], ['텔레그램', {}, tg(`ds ${UNIT} on`)]];
  await four([...ways.map(([how, mark, args]) => async () => {
    const h = await dsPlace(), person = !Object.keys(mark).length;
    await h.up(mark, ...args); assert.equal(h.byHandNow(), person, how);
    for (const [where, r] of [['터미널 상태', await h.run(UNIT, 'status')], ['텔레그램 상태', await h.ds({}, ...tg(`ds ${UNIT} status`))]]) assert.equal(/^허브가 켬 · 가짜 AI$/m.test(r.out), !person, `${how} · ${where}: ${r.out}`);
    assert.equal((await h.ds(mark, UNIT, 'off')).code, 0, how);
  }), ...[[UNIT, 'on'], tg(`ds ${UNIT} on`)].map((args) => async () => {
    const h = await dsPlace();
    await h.up(HUB, UNIT, 'on'); assert.equal(h.byHandNow(), false);
    const o = await h.up({}, ...args); assert.equal(h.byHandNow(), true, o.out);
    const { pid } = h.now();
    await h.up({}, ...args); await h.up(HUB, UNIT, 'on'); // 사람이 켠 것은 누가 또 켜도 다시 띄우지 않는다
    assert.equal(h.now().pid, pid); assert.equal(h.byHandNow(), true);
    // R0-1219-FI: 허브의 끄는 길 전부 — 거절하고 그대로
    for (const a of [['on'], ['off'], [UNIT, 'off'], ['app', 'off', UNIT], tg('ds on'), tg('ds off'), tg(`ds ${UNIT} off`)]) {
      const no = await h.ds(HUB, ...a); assert.equal(no.code, 5, `${a}: ${no.out}`); assert.match(no.out, /^✗ 사람이 켠 것이라 허브는/); assert.equal(h.now().pid, pid);
    }
    assert.equal((await h.ds({}, UNIT, 'off')).code, 0);
  }), ...[['터미널', '터미널'], ['텔레그램', '텔레그램'], ['터미널', '텔레그램'], ['텔레그램', '터미널']].map(([a, b]) => async () => { // 1초 안에 같이 켜기 — 어느 길이든 사람 것(진짜)으로 끝난다
    const h = await dsPlace(), way = (w) => (w === '터미널' ? [UNIT, 'on'] : tg(`ds ${UNIT} on`));
    for (const late of [0, 200, 500, 800]) {
      const hub = h.ds(HUB, ...way(a)); await new Promise((r) => setTimeout(r, late));
      const o = await h.up({}, ...way(b)), what = `허브 ${a} · 사람 ${b} · ${late}ms: ${o.out}`; await hub;
      assert.ok(await until(() => { try { return h.now().state === 'up' && !h.now().hub; } catch { return false; } }), what); assert.equal(h.byHandNow(), true, what);
      assert.equal((await h.ds({}, UNIT, 'off')).code, 0);
    }
  }), async () => { // R0-1219-FX: 이미 있는 폴더에도 성공이라 하는 mkdir(리눅스 uutils 가 동시에 부르면 그런다) — 그래도 허브와 사람이 한 자리를 같이 쓰지 않는다
    const h = await dsPlace(), bin = path.join(h.home, 'bin'), seat = path.join(h.env.SIM_AO_STATE, 'ds', `app-${UNIT}.wait`);
    fs.mkdirSync(bin); fs.writeFileSync(path.join(bin, 'mkdir'), '#!/bin/sh\n/bin/mkdir "$@" 2>/dev/null; for d; do :; done; [ -d "$d" ]\n', { mode: 0o755 });
    h.env.PATH = `${bin}:${h.env.PATH}`; h.env.SIM_AO_NO_PATH_AUGMENT = '1';
    assert.equal((await h.ds(HUB, ...tg(`ds ${UNIT} on`))).code, 0); assert.ok(fs.existsSync(path.join(seat, 'hub')), '허브의 자리');
    const o = await h.ds({}, ...tg(`ds ${UNIT} on`)); assert.equal(o.code, 0, o.out);
    const sent = () => { try { return fs.readFileSync(path.join(h.env.SIM_AO_STATE, 'ds/notify.log'), 'utf8'); } catch { return ''; } };
    assert.ok(await until(() => /^떴음 · /m.test(sent())), `사람에게 "떴음" 문자가 안 감: ${o.out}\n문자: ${sent()}`); assert.equal(h.byHandNow(), true);
    assert.equal((await h.ds({}, UNIT, 'off')).code, 0);
  }]);
});

test('허브는 사람이 켠 앱을 못 끈다 · 열쇠 없는 앱도 사람이 또 켜면 사람 것 · 안 쓰면 저절로 꺼진다', { timeout: 90_000 }, async () => {
  const h = await place({ SIM_BOOT_FREE_MB: '9000', SIM_UP_IDLE_SEC: '6', SIM_UP_TICK_SEC: '1' });
  for (const k of ['HUB_RUNNER_HUB', 'SIM_UP_HUB', 'CI']) delete h.env[k];
  const as = async (hub, ...a) => { if (hub) h.env.HUB_RUNNER_HUB = 'm0'; try { return await h.run(...a); } finally { delete h.env.HUB_RUNNER_HUB; } };
  await as(true, 'app-a', 'on'); assert.equal((await as(true, 'app-a', 'off')).code, 0, '허브 것은 허브가 끈다');
  await as(true, 'app-a', 'on'); const { pid } = h.now();
  assert.match((await as(false, 'app-a', 'on')).out, /이미 켜져 있음/); assert.equal(h.now().pid, pid);
  const no = await as(true, 'app-a', 'off'); assert.equal(no.code, 5, no.out); assert.match(no.out, /사람이 켠 것이라/); assert.equal(h.now().pid, pid);
  assert.ok(await until(() => { try { h.now(); return false; } catch { return true; } }, 30_000), '자동 끄기');
  assert.match((await h.run('app-a', 'status')).out, /저절로 꺼짐/);
});

test('마지막 사용: 저절로 되풀이되는 요청은 안 센다', () => {
  const at = (s) => new Date(1e12 + s * 1000).toISOString(), line = (s, p, method = 'GET') => JSON.stringify({ at: at(s), method, path: p }), seen = new Map();
  assert.equal(lastUseIn([line(0, '/pay'), line(3, '/pay?x=1'), line(60, '/pay'), '깨진 줄'], seen), 1e9);
  assert.equal(lastUseIn([line(100, '/pay')], seen), 0);
  assert.equal(lastUseIn([line(105, '/cart', 'POST'), line(110, '/pay')], seen), 1e9 + 105);
  assert.equal(lastUseIn([line(400, '/pay')], seen), 1e9 + 400);
});

test('짧은 이름(설정의 short)으로도 켜는 앱을 찾는다 · 폴더 이름이 먼저 · 진짜 앱들의 이름은 서로 안 겹친다', async () => {
  const h = await place({ apps: ['app-a', 'app-b'] });
  const file = path.join(h.dir, 'app-b/sim.config.json'), short = (v) => fs.writeFileSync(file, JSON.stringify({ ...JSON.parse(fs.readFileSync(file, 'utf8')), short: v }));
  short('b');
  assert.match((await h.run('b', 'status')).out, /ds app-b on/);
  short('app-a');
  assert.equal(fullName('app-a', h.dir), 'app-a'); assert.equal(fullName('nope', h.dir), 'nope');
  const apps = path.join(ROOT, 'sim/apps'), ids = fs.readdirSync(apps);
  const shorts = ids.map((id) => { try { return JSON.parse(fs.readFileSync(path.join(apps, id, 'sim.config.json'), 'utf8')).short; } catch { return null; } }).filter(Boolean);
  const words = ['app', 'watch', 'sync', 'status', 'on', 'off']; // ds 가 이미 쓰는 말
  assert.equal(new Set([...ids, ...shorts, ...words]).size, ids.length + shorts.length + words.length);
});

test('켤 수 있는 앱: 띄우는 법을 적은 어댑터만 · 모르는 이름과 이상한 이름은 멈춘다', async () => {
  const real = startable(path.join(ROOT, 'sim/apps'));
  assert.ok(real.length >= 2); for (const id of real) assert.ok(JSON.parse(fs.readFileSync(path.join(ROOT, 'sim/apps', id, 'manifest.json'), 'utf8')).boot.steps.length);
  const h = await place();
  for (const bad of ['nope', '../apps', 'A B']) { const r = await h.run(bad, 'on'); assert.equal(r.code, 2, bad); assert.match(r.out, /켤 수 있는 앱: app-a/); }
  assert.equal((await h.run('app-a', 'fly')).code, 2);
});

test('미리 굽는 화면: 구워서 켠다 → 같은 커밋이면 다시 안 굽는다 → 새 커밋이면 굽고 옛것을 지운다 · 남는 것 0', { timeout: 120_000 }, async () => {
  const h = await bakery({ cmd: 'sleep 2' }), side = path.join(h.home, '.hub-runner/sim-build', `p${h.port}-fork.json`);
  const on = await h.run('app-a', 'on');
  assert.equal(on.code, 0, on.out); assert.match(on.out, new RegExp(`화면 굽는 중 · one \\(${h.sha}\\) · \\d초 지남[\\s\\S]*떴음`));
  assert.match(await h.page(), /first/);
  assert.equal(JSON.parse(fs.readFileSync(side, 'utf8')).lanes.one.sha7, h.sha);
  const { procs } = h.now();
  const off = await h.run('app-a', 'off');
  assert.equal(off.code, 0, off.out); assert.match(off.out, /남은 프로세스 0 · 남은 포트 0/);
  assert.ok(!procs.some((p) => alive(p.pid))); assert.equal(fs.existsSync(side), false);
  await h.clean(); assert.deepEqual(h.baked(), [h.sha]);

  const again = await h.run('app-a', 'on');
  assert.equal(again.code, 0, again.out); assert.doesNotMatch(again.out, /굽는 중/); assert.equal(h.pids().length, 1);
  const next = h.commit('second'); // 켜져 있는 동안 새 커밋 — 지금 화면은 그대로
  assert.match((await h.run('app-a', 'on')).out, /이미 켜져 있음/); assert.match(await h.page(), /first/); assert.deepEqual(h.baked(), [h.sha]);
  await h.run('app-a', 'off');
  assert.equal((await h.run('app-a', 'on')).code, 0);
  assert.match(await h.page(), /second/); assert.deepEqual(h.baked(), [next]); assert.equal(h.pids().length, 2);
  await h.run('app-a', 'off'); await h.clean();
});

test('남이 같은 커밋으로 구워 둔 것은 그대로 쓰고 하나도 안 지운다', { timeout: 60_000 }, async () => {
  const h = await bakery(), shared = path.join(h.home, 'shared/app-a/one');
  for (const name of [h.sha, 'old0000']) { fs.mkdirSync(path.join(shared, name, 'bundles'), { recursive: true }); fs.writeFileSync(path.join(shared, name, 'index.html'), '<html><head></head>shared</html>'); }
  const on = await h.run('app-a', 'on');
  assert.equal(on.code, 0, on.out); assert.match(await h.page(), /shared/);
  assert.equal(h.pids().length, 0); assert.deepEqual(fs.readdirSync(shared).sort(), [h.sha, 'old0000'].sort());
  await h.run('app-a', 'off'); await h.clean();
});

test('굽는 도중: 두 번 켜도 한 번만 굽고 · 상태에 보이고 · 끄면 남는 것 0', { timeout: 60_000 }, async () => {
  const h = await bakery({ cmd: '(sleep 60; true)' }), both = [h.run('app-a', 'on'), h.run('app-a', 'on')];
  assert.ok(await h.baking());
  assert.ok(await until(async () => /켜는 중[\s\S]*화면 굽는 중 · one/.test((await h.run('app-a', 'status')).out)));
  const off = await h.run('app-a', 'off');
  assert.equal(off.code, 0, off.out); assert.match(off.out, /남은 프로세스 0/);
  for (const r of await Promise.all(both)) assert.equal(r.code, 1, r.out);
  assert.equal(h.pids().length, 1); await h.clean(); assert.deepEqual(h.baked(), []);
});

test('굽다 실패하거나 굽는 프로세스가 강제로 끝나면 까닭과 기록 자리를 말하고 남김없이 치운다', { timeout: 90_000 }, async () => {
  const bad = await bakery({ cmd: '(echo made-up-reason >&2; exit 3)' }), r = await bad.run('app-a', 'on');
  assert.equal(r.code, 1); assert.match(r.out, /못 켰음 · 화면을 못 구웠어요 · 'one' 화면\(\w{7}\)[\s\S]*굽는 기록: \S+bake\.log/);
  assert.match(fs.readFileSync(/굽는 기록: (\S+)/.exec(r.out)[1], 'utf8'), /made-up-reason/);
  await bad.clean(); assert.deepEqual(bad.baked(), []);

  const h = await bakery({ cmd: '(sleep 60; true)' }), on = h.run('app-a', 'on');
  assert.ok(await h.baking()); assert.ok(await until(() => h.now().bake?.pid));
  process.kill(h.now().bake.pid, 'SIGKILL'); // 메모리가 모자라면 시스템이 이렇게 끝낸다
  assert.match((await on).out, /강제로 끝남 \(SIGKILL · 메모리/);
  await h.clean(); assert.deepEqual(h.baked(), []);
  const slow = await bakery({ cmd: '(sleep 60; true)', SIM_UP_BAKE_SEC: '2' });
  assert.match((await slow.run('app-a', 'on')).out, /2초 안에 못 구웠어요/); await slow.clean();
});

test('굽는 도중 지키는 프로세스가 죽어도 다음 명령이 다 치운다', { timeout: 60_000 }, async () => {
  const h = await bakery({ cmd: '(sleep 60; true)' }), on = h.run('app-a', 'on');
  assert.ok(await h.baking()); assert.ok(await until(() => h.now().baking));
  process.kill(h.now().pid, 'SIGKILL'); await on;
  assert.match((await h.run('app-a', 'status')).out, /^꺼짐/);
  await h.clean();
});

/** app-a(구운 칸)와 app-b 를 묶은 mix. 칸 이름은 겹치지 않게 app-b 쪽을 바꾼다. */
async function mixed({ broken = false, ...more } = {}) {
  const h = await bakery({ apps: ['app-a', 'app-b'], ...more }), b = path.join(h.dir, 'app-b');
  edit(path.join(b, 'sim.config.json'), (c) => { c.apps = c.apps.slice(0, 1).map((a) => ({ ...a, id: 'four', label: '넷째', externalUrl: broken ? '/three-b' : '/four' })); });
  edit(path.join(b, 'manifest.json'), (m) => { Object.assign(m.backends[0], { proxy_prefixes: ['/four', '/three-b'], port_env: 'SIM_T_B_PORT' }); if (broken) m.boot.steps[0].cmd = m.boot.steps[0].cmd.replace('server.mjs', 'bad.mjs'); });
  if (broken) fs.writeFileSync(path.join(b, 'bad.mjs'), fs.readFileSync(path.join(b, 'server.mjs'), 'utf8').replace("startsWith('/three') ? 200", "startsWith('/three') ? 503"));
  fs.mkdirSync(path.join(h.dir, 'mix'));
  fs.writeFileSync(path.join(h.dir, 'mix/sim.config.json'), JSON.stringify({ id: 'mix', title: '묶음' }));
  fs.writeFileSync(path.join(h.dir, 'mix/manifest.json'), JSON.stringify({ contract: 'sim-adapter/3', kind: 'composition', id: 'mix', title: '묶음', primary: 'app-a.web', compose: [{ adapter: 'app-a' }, { adapter: 'app-b' }], lanes: [], boot: { steps: [] }, flows: [], external_callbacks: [] }));
  return h;
}
test('묶은 앱: 묶인 앱의 화면까지 구워 칸 넷이 다 200 · 혼자 켤 때와 구운 것을 같이 쓴다 · 설정이 틀려져도 끌 수 있다', { timeout: 120_000 }, async () => {
  const h = await mixed(), on = await h.run('mix', 'on');
  assert.equal(on.code, 0, on.out);
  const { config } = await fetch(`http://127.0.0.1:${h.port}/sim-config.json`).then((r) => r.json());
  assert.equal(config.apps.length, 4);
  for (const a of config.apps) assert.equal((await fetch(new URL(laneUrl(a), `http://127.0.0.1:${h.port}`))).status, 200, a.id);
  assert.match(await h.page(), /first/);
  const { procs, ports } = h.now(), file = path.join(h.dir, 'mix/manifest.json');
  assert.equal(ports.length, 3);
  edit(file, (m) => { m.primary = 'nope'; });
  const off = await h.run('mix', 'off');
  assert.equal(off.code, 0, off.out); assert.ok(!procs.some((p) => alive(p.pid))); for (const p of ports) assert.ok(await gone(p));
  const wrong = await h.run('mix', 'on');
  assert.equal(wrong.code, 2); assert.match(wrong.out, /mix 의 설정이 틀렸어요 — 구성 mix: primary/);
  assert.equal((await h.run('app-a', 'on')).code, 0); assert.equal(h.pids().length, 1);
  await h.run('app-a', 'off'); await h.clean();
});

test('묶인 앱의 칸이 안 나와도 떴다고 하지 않는다', { timeout: 60_000 }, async () => {
  const h = await mixed({ broken: true }), on = await h.run('mix', 'on');
  assert.equal(on.code, 1); assert.match(on.out, /'넷째' 화면이 답하지 않음 \(\/three-b → 503\)/);
  assert.ok(await gone(h.port)); await h.clean();
});
});
