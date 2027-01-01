// R0-1219-LT — 설계심의 문(serve.mjs)이 Wing 화면이 부르는 주소를 지나가게 하고, 모르는 주소는 막되 로그에 남긴다.
// R0-1219-MU — 같은 문으로 폰에서 관리 화면에 로그인한다.
// 실행: node --test sim/verify/wing-door.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { waitLog } from '../core/build/__tests__/wait-log.mjs';

const SERVE = path.resolve(import.meta.dirname, '../core/build/serve.mjs'), WING = path.resolve(import.meta.dirname, '../apps/wing');
const PHOTO = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x80, 0xfe, 0x0a, 0xff, 0xd9]); // 글로 읽으면 깨지는 바이트
const listen = (s) => new Promise((r) => s.listen(0, '127.0.0.1', () => r(s.address().port)));
const freePort = async () => { const s = net.createServer(), p = await listen(s); await new Promise((r) => s.close(r)); return p; };

const DOOR = 'phone-door.example.ts.net', COOKIE = 'connect.sid=made-up; Path=/; HttpOnly; Secure; SameSite=Lax';
let tmp, back, proc, port, url, log = '';
const seen = [];
before(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wing-door-'));
  // Wing 대신: 받은 것을 적고, 받은 바이트를 그대로 돌려준다
  back = http.createServer((req, res) => {
    const parts = [];
    req.on('data', (d) => parts.push(d)).on('end', () => {
      const body = Buffer.concat(parts);
      seen.push({ method: req.method, url: req.url, length: req.headers['content-length'], body, proto: req.headers['x-forwarded-proto'], cookie: req.headers.cookie });
      // 관리 화면의 서버처럼: https 로 온 줄 알 때만 로그인 쿠키를 준다
      const login = req.url === '/auth/session' && req.headers['x-forwarded-proto'] === 'https' ? { 'set-cookie': COOKIE } : {};
      if (req.url === '/id/no-such-page') return res.writeHead(404, { 'content-type': 'text/html' }).end('Page not found');
      res.writeHead(200, { 'content-type': req.headers['content-type'] ?? 'text/plain', ...login }).end(body);
    });
  });
  const backPort = String(await listen(back)), out = path.join(tmp, 'out');
  port = await freePort();
  fs.mkdirSync(path.join(out, 'shell'), { recursive: true });
  fs.writeFileSync(path.join(out, 'shell/index.html'), '<html><head></head><body></body></html>');
  proc = spawn(process.execPath, [SERVE], { stdio: ['ignore', 'pipe', 'pipe'], env: {
    PATH: process.env.PATH, HOME: tmp, SIM_HOST: '127.0.0.1', SIM_PORT: String(port), SIM_HOSTS: `${DOOR} 127.0.0.1:${port}`, SIM_CHANNEL: 'off', SIM_APP_DIR: WING, SIM_OUT: out,
    SIM_INBOX: path.join(tmp, 'inbox'), SIM_STORE_DIR: path.join(tmp, 'store'), SIM_WING_PORT: backPort, SIM_WING_COMMERCE_PORT: backPort,
  } });
  for (const s of [proc.stdout, proc.stderr]) s.on('data', (d) => { log += d; });
  url = `http://127.0.0.1:${port}`;
  for (let i = 0; ; i++) { try { await fetch(url); break; } catch (e) { if (i > 80) throw new Error(`안 뜸: ${log}`, { cause: e }); await new Promise((r) => setTimeout(r, 100)); } }
  seen.length = 0;
});
after(() => { proc?.kill('SIGKILL'); back?.closeAllConnections(); back?.close(); fs.rmSync(tmp, { recursive: true, force: true }); });

test('묻기 · 장바구니 수량 · 사진의 부름이 Wing 까지 간다', async () => {
  for (const [method, at] of [['GET', '/api/ask'], ['GET', '/api/bag'], ['POST', '/api/bag'], ['GET', '/api/photos/abc'], ['DELETE', '/api/photos/abc']]) {
    const body = method === 'POST' ? '{"line":"l","quantity":3}' : undefined;
    assert.equal((await fetch(url + at, { method, body })).status, 200, `${method} ${at}`);
    const last = seen.at(-1);
    assert.deepEqual([last.method, last.url, last.body.toString()], [method, at, body ?? '']);
  }
});

// M2-1219-KI
test('나라 주소(/id) 밖의 화면과 파일도 Wing 까지 간다 · 없는 화면은 Wing 이 답한다', async () => {
  for (const at of ['/privacy', '/privacy?lang=ko', '/icon.svg', '/robots.txt', '/sitemap.xml']) {
    assert.equal((await phone('GET', at)).statusCode, 200, at);
    assert.equal(seen.at(-1).url, at);
  }
  const none = await fetch(`${url}/id/no-such-page`);
  assert.deepEqual([none.status, await none.text()], [404, 'Page not found']);
  const before = seen.length;
  for (const at of ['/privacy-all', '/icon.svg.map']) assert.equal((await fetch(url + at)).status, 404, at);
  assert.equal(seen.length, before, '이름이 비슷할 뿐인 주소는 안 지나간다');
});

test('사진은 올릴 때도 볼 때도 바이트가 그대로다 · 기록에는 사진이 남지 않는다', async () => {
  for (const at of ['/api/photos?line=l1', '/store/photos']) { // 둘째 = 본문을 기록하는 서버
    const res = await fetch(url + at, { method: 'POST', headers: { 'content-type': 'image/jpeg' }, body: PHOTO });
    assert.equal(seen.at(-1).length, String(PHOTO.length));
    assert.ok(seen.at(-1).body.equals(PHOTO), at);
    assert.ok(Buffer.from(await res.arrayBuffer()).equals(PHOTO), at);
  }
  const file = path.join(tmp, 'inbox/observer/http-proxy.jsonl');
  await waitLog(() => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''), /"path":"\/store\/photos".*"reqBody":\{"bytes":11\}/);
});

test('모르는 주소는 Wing 에 닿지 않고, 무엇을 막았는지 로그에 한 번 남는다', async () => {
  const before = seen.length;
  for (const at of ['/api/brand-new?phone=555', '/api/brand-new', '/api', '/api/bagel', '/api/photos-all']) assert.equal((await fetch(url + at, { method: 'POST', body: 'x' })).status, 404, at);
  assert.equal(seen.length, before);
  await waitLog(() => log, /막음 \(404\) — POST \/api\/photos-all /);
  assert.equal(log.split('POST /api/brand-new ').length, 2);
  assert.ok(!log.includes('555'));
});

/** tailscale serve 가 넘기는 모양: 안쪽 포트로 오지만 Host 는 폰이 연 이름이고, https 로 왔다고 적혀 있다. */
const phone = (method, at, { host = DOOR, headers = {} } = {}) => new Promise((ok, no) => {
  http.request({ host: '127.0.0.1', port, method, path: at, headers: { host, 'x-forwarded-proto': 'https', ...headers } }, (r) => { r.resume(); r.on('end', () => ok(r)); }).on('error', no).end();
});

test('폰의 문으로 관리 화면: 화면 · 로그인 · 판매 분석이 서버까지 가고 로그인 쿠키가 폰까지 온다', async () => {
  const { path: at } = JSON.parse(fs.readFileSync(path.join(WING, 'boot.json'), 'utf8')).sidecar.data.show.find((s) => s.label === '관리 화면(폰)');
  assert.ok(at.startsWith('/app/'));
  for (const [method, to] of [['GET', at], ['POST', '/auth/user/emailpass'], ['POST', '/auth/session'], ['GET', '/admin/users/me'], ['GET', '/admin/pos/analytics?from=2027-01-01&to=2027-01-01&store=all']]) {
    const r = await phone(method, to, { headers: { cookie: 'connect.sid=made-up' } }), last = seen.at(-1);
    assert.equal(r.statusCode, 200, to);
    assert.deepEqual([last.method, last.url, last.proto, last.cookie], [method, to, 'https', 'connect.sid=made-up']);
    if (to === '/auth/session') assert.deepEqual(r.headers['set-cookie'], [COOKIE]);
  }
});

test('관리 화면도 이 컴퓨터 밖에서는 안 닿는다: 남의 이름은 403 · 바깥 주소로는 포트가 안 열려 있다', async () => {
  const before = seen.length;
  for (const to of ['/app', '/app/analytics', '/auth/user/emailpass', '/admin/users/me']) assert.equal((await phone('GET', to, { host: 'evil.example' })).statusCode, 403, to);
  assert.equal(seen.length, before);
  const mine = Object.values(os.networkInterfaces()).flat().filter((i) => !i.internal && i.family === 'IPv4').map((i) => i.address);
  for (const host of mine) assert.equal(await new Promise((ok) => { const s = net.connect({ host, port, timeout: 3000 }); s.on('connect', () => { s.destroy(); ok('열림'); }).on('error', () => ok('닫힘')).on('timeout', () => { s.destroy(); ok('닫힘'); }); }), '닫힘');
});
