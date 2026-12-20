// R0-1219-AV: scripts/sim-up.mjs — 이름만 받아 켜고 · 보고 · 끈다. 임시 자리 · 빈 포트 · 채널 꺼짐 (상시 설계심 · 문 · 진짜 기록 무접촉)
import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { doorClosed, doorOf, fullName, lastUseIn, startable } from '../../../../scripts/sim-up.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..'), UP = path.join(ROOT, 'scripts/sim-up.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-up-'));
const homes = [];
after(async () => { await Promise.all(homes.map(async (h) => { for (const a of fs.readdirSync(h.env.SIM_UP_APPS)) await h.run(a, 'off'); })); fs.rmSync(tmp, { recursive: true, force: true }); });
// 백엔드 포트는 짝 포트(+20000)까지 잡으므로 그 아래에서 고른다.
const freePort = async () => { for (;;) { const p = 20000 + Math.floor(Math.random() * 12000); if (await new Promise((r) => { const s = net.createServer(); s.once('error', () => r(false)); s.listen(p, '127.0.0.1', () => s.close(() => r(true))); })) return p; } };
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

// 저마다 제 자리 · 제 포트라 같이 돌린다.
describe('sim-up', { concurrency: 4 }, () => {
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

test('안 쓰면 저절로 꺼지고 까닭이 상태에 남는다', { timeout: 60_000 }, async () => {
  const h = await place({ SIM_UP_IDLE_SEC: '2' });
  assert.equal((await h.run('app-a', 'on')).code, 0);
  assert.ok(await until(() => !fs.existsSync(path.join(h.env.SIM_UP_HOME, 'current.json'))));
  assert.ok(await gone(h.port));
  assert.match((await h.run('app-a', 'status')).out, /안 써서 저절로 꺼짐/);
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
});
