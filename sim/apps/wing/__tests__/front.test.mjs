// M3-1219-AD · 앞단 네 가지(다리 · noindex · 주소 바꾸기 · /sim-pay) + 설정 두 장의 맞물림 + 진짜 설계심 코어 뒤에서 한 번.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { crossCheck, validate } from '../../../../docs/plans/sim-contract-v3/check.mjs';
import { expand, loadAdapterManifest, planBoot } from '../../../core/replay/adapter-manifest.mjs';
import { addBridge, createFront, laneOf, localRedirect, useCurrentAddress } from '../front.mjs';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = path.resolve(APP, '../../..');
const read = (f) => JSON.parse(fs.readFileSync(path.join(APP, f), 'utf8'));
const manifest = read('manifest.json'), config = read('sim.config.json');
const lanes = config.apps;
const BACKEND = 'http://127.0.0.1:8386';
const run = (code, origin) => new Function('globalThis', `return ${code}`)({ location: { origin } });

test('다리는 head 맨 앞에 레인 이름을 달고 들어간다', () => {
  const out = addBridge('<html><head lang="x"><script src="/app.js"></script></head><body></body></html>', 'abc');
  assert.match(out, /<head lang="x"><script src="\/vendor\/html-to-image\.js"><\/script><script src="\/bridge\.js" data-app="abc"><\/script><script src="\/app\.js">/);
  assert.equal(out.split('/bridge.js').length, 2);
});
test('<header> 를 head 로 잘못 보지 않는다', () => assert.match(addBridge('<header>x</header>', 'abc'), /^<script.*<header>x<\/header>$/));

test('코드 속 서버 주소는 브라우저가 연 주소가 된다 — localhost · 127.0.0.1 · 세 따옴표', () => {
  const now = 'https://sim.example:8443';
  for (const host of ['localhost', '127.0.0.1']) for (const q of ['"', "'", '`']) {
    assert.equal(run(useCurrentAddress(`${q}http://${host}:8386${q}`, BACKEND), now), now);
    assert.equal(run(useCurrentAddress(`${q}http://${host}:8386/store/x${q}.length`, BACKEND), now), `${now}/store/x`.length);
  }
  assert.equal(run(useCurrentAddress('`http://localhost:8386/store/${1 + 1}?a=${"b"}`', BACKEND), now), `${now}/store/2?a=b`);
});
test('다른 포트 · 다른 서버 주소는 건드리지 않는다', () => {
  const js = 'a("http://localhost:83860/x","http://localhost:9000","https://api.example.com:8386")';
  assert.equal(useCurrentAddress(js, BACKEND), js);
});

test('Wing 안쪽 주소로 가는 이동만 경로로 바꾼다', () => {
  const up = 'http://127.0.0.1:8387';
  assert.equal(localRedirect('http://localhost:8387/id/cart?a=1#b', up), '/id/cart?a=1#b');
  assert.equal(localRedirect('https://wa.me/62', up), 'https://wa.me/62');
  assert.equal(localRedirect('/id', up), '/id');
});

test('레인은 설정의 주소로 찾는다 — 설정의 모든 레인', () => {
  for (const l of lanes) for (const p of [l.externalUrl, `${l.externalUrl}/more`]) assert.equal(laneOf(p, lanes), l.id);
  assert.equal(laneOf('/sim-payment', lanes), lanes[0].id);
});

test('설정 두 장: v3 약속을 지키고 레인이 서로 같다', () => {
  const schema = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/plans/sim-contract-v3/manifest.v3.schema.json'), 'utf8'));
  assert.deepEqual(validate(schema, manifest), []);
  // 셸은 아직 v2 모양(apps[])을 읽는다. 교차 확인에는 레인 이름만 v3 자리에 놓아 준다.
  assert.deepEqual(crossCheck({ manifest, config: { ...config, lanes: Object.fromEntries(lanes.map((l) => [l.id, {}])) } }), []);
  assert.deepEqual(manifest.lanes.map((l) => [l.id, l.label, l.web.url, l.web.viewport.w, l.web.viewport.h]), lanes.map((l) => [l.id, l.label, l.externalUrl, l.size.w, l.size.h]));
  const yaml = fs.readFileSync(path.join(APP, 'manifest.yaml'), 'utf8');
  assert.deepEqual([...yaml.matchAll(/^  - id: (\S+)\n.*\n    label: "(.+)"$/gm)].map((m) => [m[1], m[2]]), lanes.map((l) => [l.id, l.label]));
  assert.ok(yaml.includes(manifest.boot.steps[0].cmd));
});

test('시작 순서 · 포트: 서버 먼저 · 앞단 env 의 주소가 다른 단계의 포트와 같다', () => {
  const { steps } = planBoot(loadAdapterManifest(APP));
  assert.deepEqual(steps.map((s) => s.backend), ['commerce', 'storefront']);
  const port = Object.fromEntries(manifest.backends.map((b) => { assert.deepEqual(b.replay_ports, [b.port_default]); return [b.name, b.port_default]; }));
  const [commerce, front] = steps;
  assert.equal(new URL(front.env.WING_BACKEND_URL).port, String(port.commerce));
  assert.equal(new URL(front.env.WING_UPSTREAM).port, /--wing-port (\d+)/.exec(commerce.cmd)[1]);
  assert.equal(expand(front.env.WING_BOOT_FILE, { HOME: '/h' }), expand(commerce.sidecars[0].path, { HOME: '/h', port: port.commerce }));
});

// ── 가짜 Wing 뒤에서 ─────────────────────────────────────────────────────────
const asked = [];
const fakeWing = http.createServer(async (req, res) => {
  let body = '';
  for await (const c of req) body += c;
  asked.push({ method: req.method, url: req.url, headers: req.headers, body });
  if (req.url === '/id/go') { res.writeHead(307, { location: `http://localhost:${fakeWing.address().port}/id/cart` }); return res.end(); }
  if (req.url.startsWith('/_next/app.js')) { res.writeHead(200, { 'content-type': 'application/javascript; charset=UTF-8' }); return res.end(`sdk({baseUrl:"${BACKEND}"})`); }
  if (req.url === '/_next/a.woff2') { res.writeHead(200, { 'content-type': 'font/woff2' }); return res.end(Buffer.from([0, 255, 128, 10])); }
  if (req.method === 'POST') { res.writeHead(200, { 'content-type': 'text/x-component', 'set-cookie': ['a=1; Path=/', 'b=2; Path=/'] }); return res.end('0:{"ok":true}'); }
  const html = '<html><head><title>W</title></head><body>가나다</body></html>';
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': Buffer.byteLength(html) });
  res.end(html);
});
const listen = (s) => new Promise((ok) => { s.listen(0, '127.0.0.1', () => ok(s.address().port)); });
const servers = [fakeWing], children = [], dirs = [];
const bankSeen = [];
const bank = async (r) => { bankSeen.push(r); return { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' }, body: '<html><head></head><body>bank</body></html>' }; };
let wing, front, noBank;
before(async () => {
  wing = `http://127.0.0.1:${await listen(fakeWing)}`;
  const open = async (o) => { const s = createFront({ upstream: wing, backendUrl: BACKEND, lanes, ...o }); servers.push(s); return `http://127.0.0.1:${await listen(s)}`; };
  front = await open({ bank });
  noBank = await open({});
});
after(() => {
  for (const c of children) c.kill('SIGKILL');
  for (const s of servers) { s.closeAllConnections(); s.close(); }
  for (const d of dirs) fs.rmSync(d, { recursive: true, force: true });
});
const get = async (url, o) => { const r = await fetch(url, { redirect: 'manual', ...o }); return { status: r.status, headers: r.headers, text: await r.text() }; };

test('모든 답에 noindex — 화면 · 코드 · 글꼴 · 이동 · 은행 · 오류', async () => {
  for (const p of ['/id', '/_next/app.js', '/_next/a.woff2', '/id/go', '/sim-pay']) {
    const r = await get(front + p);
    assert.ok(r.status < 400, p);
    assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow', p);
  }
  assert.equal((await get(`${noBank}/sim-pay`)).headers.get('x-robots-tag'), 'noindex, nofollow');
});

test('설정의 모든 레인이 자기 이름을 단 다리를 받는다 · 길이 표시가 어긋나지 않는다', async () => {
  for (const l of lanes) {
    const r = await get(front + l.externalUrl);
    assert.equal(r.status, 200);
    assert.ok(r.text.includes(`data-app="${l.id}"`), l.id);
    assert.ok(r.text.endsWith('</html>'), l.id);
  }
});

test('코드는 주소만 바뀌고 글꼴은 한 바이트도 안 바뀐다', async () => {
  assert.equal((await get(`${front}/_next/app.js?v=1`)).text, 'sdk({baseUrl:(globalThis.location.origin)})');
  assert.deepEqual([...new Uint8Array(await (await fetch(`${front}/_next/a.woff2`)).arrayBuffer())], [0, 255, 128, 10]);
});

test('담기(POST): 본문 · 쿠키 둘 · 연 주소가 그대로 간다', async () => {
  const r = await get(`${front}/id/cart?x=1`, { method: 'POST', body: '["v1",2]', headers: { origin: 'https://sim.example:8443', cookie: 'c=1' } });
  const last = asked.at(-1);
  assert.deepEqual([last.url, last.body, last.headers.cookie, last.headers['x-forwarded-host']], ['/id/cart?x=1', '["v1",2]', 'c=1', 'sim.example:8443']);
  assert.deepEqual([r.text, r.headers.getSetCookie()], ['0:{"ok":true}', ['a=1; Path=/', 'b=2; Path=/']]);
});
test('앞에서 이미 적어 준 x-forwarded-host 는 덮지 않는다', async () => {
  await get(`${front}/id`, { headers: { origin: 'https://other.example', 'x-forwarded-host': 'sim.example' } });
  assert.equal(asked.at(-1).headers['x-forwarded-host'], 'sim.example');
});

test('/sim-pay 는 은행으로만 간다 · 은행이 없으면 없다고 말한다', async () => {
  const before = asked.length;
  await get(`${front}/sim-pay/paid?order=7`, { method: 'POST', body: 'amount=1', headers: { cookie: 'c=1' } });
  const r = bankSeen.at(-1);
  assert.deepEqual([r.method, r.path, r.query.get('order'), r.body, r.headers.cookie], ['POST', '/sim-pay/paid', '7', 'amount=1', 'c=1']);
  const none = await get(`${noBank}/sim-pay`);
  assert.equal(none.status, 502);
  assert.match(none.text, /아직 없습니다/);
  assert.equal(asked.length, before);
});

test('Wing 이 죽어 있거나 주소가 이상해도 앞단은 살아 있다', async () => {
  const s = createFront({ upstream: 'http://127.0.0.1:1', backendUrl: BACKEND, lanes });
  servers.push(s);
  const url = `http://127.0.0.1:${await listen(s)}`;
  assert.equal((await get(`${url}/id`)).status, 502);
  assert.equal((await get(`${url}//`)).status, 502);
  assert.equal((await get(`${url}/id`)).status, 502);
});

test('진짜 설계심 코어 뒤에서: 모든 레인이 같은 주소로 열리고 다리가 실제로 있다', { timeout: 60_000 }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wing-front-'));
  dirs.push(dir);
  const spare = http.createServer();
  const simPort = await listen(spare);
  await new Promise((ok) => { spare.close(ok); });
  const [storefront, commerce] = manifest.backends;
  const env = {
    ...process.env, SIM_APP_DIR: APP, SIM_PORT: String(simPort), SIM_CHANNEL: 'off', HOME: dir,
    SIM_OUT: path.join(dir, 'out'), SIM_INBOX: path.join(dir, 'inbox'), SIM_STORE_DIR: path.join(dir, 'store'),
    [storefront.port_env]: new URL(front).port, [commerce.port_env]: new URL(wing).port,
  };
  execFileSync('node', ['sim/core/build/assemble.mjs', APP], { cwd: ROOT, env, stdio: 'pipe' });
  const sim = spawn('node', ['sim/core/build/serve.mjs'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'inherit'] });
  children.push(sim);
  await new Promise((ok, no) => { let log = ''; sim.stdout.on('data', (d) => { log += d; if (log.includes('[serve] shell:')) ok(); }); sim.on('exit', () => no(new Error(log))); });
  const url = `http://127.0.0.1:${simPort}`;
  for (const l of lanes) {
    const r = await get(url + l.externalUrl);
    assert.equal(r.status, 200, l.id);
    assert.ok(r.text.includes(`data-app="${l.id}"`), l.id);
    assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');
  }
  for (const f of ['/bridge.js', '/vendor/html-to-image.js', '/_next/app.js']) assert.equal((await get(url + f)).status, 200, f);
  assert.equal((await get(`${url}/id/go`)).headers.get('location'), '/id/cart');
  await get(`${url}/store/regions`);
  assert.equal(asked.at(-1).url, '/store/regions'); // 앞단이 아니라 서버 쪽으로 바로 간다
});
