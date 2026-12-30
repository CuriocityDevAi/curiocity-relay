// M1-1219-IY: 켜기 글의 "Wing" 주소를 열면 가게만, "설계심" 주소를 열면 설계심만 나온다.
// 진짜 설정 · 진짜 조립 · 진짜 설계심 서버 · 진짜 앞단을 띄우고, Wing 자리에만 지어낸 가게를 둔다.
// 실행: node --test sim/verify/wing-address.test.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createFront, resolveFront } from '../core/front/front.mjs';
import { loadAdapterManifest } from '../core/replay/adapter-manifest.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..'), APP = path.join(ROOT, 'sim/apps/wing');
const show = JSON.parse(fs.readFileSync(path.join(APP, 'boot.json'), 'utf8')).sidecar.data.show;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wing-address-')), closers = [];
after(() => { for (const c of closers) c(); fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 }); });
const listen = async (s) => { await new Promise((r) => s.listen(0, '127.0.0.1', r)); closers.push(() => { s.closeAllConnections?.(); s.close(); }); return s.address().port; };
const freePort = () => new Promise((ok) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });

const SHOP = 'Toko Uji · halaman pertama';
const SIM = /설계심|shell-root/;
const PHONE = { 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile Safari', accept: 'text/html' }, LAPTOP = { 'user-agent': 'Mozilla/5.0 (Macintosh)', accept: 'text/html' };

test('Wing 주소 = 가게 첫 화면만 · 설계심 주소 = 설계심 (폰 · 노트북 · 쿠키 없음)', { timeout: 60_000 }, async () => {
  // 진짜 Wing 처럼 /id 가 첫 화면이고 뿌리는 거기로 보낸다
  const shop = await listen(http.createServer((q, s) => (q.url === '/id' ? s.writeHead(200, { 'content-type': 'text/html' }).end(`<html><head><title>Toko Uji</title></head><body>${SHOP}</body></html>`) : s.writeHead(q.url === '/' ? 307 : 404, { location: '/id' }).end())));
  const { manifest } = loadAdapterManifest(APP);
  const front = await listen(createFront({ ...resolveFront(manifest), upstream: `http://127.0.0.1:${shop}` }));
  const port = await freePort(), url = `http://127.0.0.1:${port}/`;
  const env = { PATH: process.env.PATH, HOME: tmp, SIM_APP_DIR: APP, SIM_OUT: path.join(tmp, 'out'), SIM_INBOX: path.join(tmp, 'inbox'), SIM_STORE_DIR: path.join(tmp, 'store'), SIM_HOST: '127.0.0.1', SIM_PORT: String(port), SIM_CHANNEL: 'off', SIM_WING_PORT: String(front) };
  const built = spawnSync(process.execPath, ['sim/core/build/assemble.mjs', APP], { cwd: ROOT, env, encoding: 'utf8' });
  assert.equal(built.status, 0, built.stderr);
  const serve = spawn(process.execPath, ['sim/core/build/serve.mjs'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
  closers.push(() => serve.kill('SIGKILL'));
  let log = ''; for (const s of [serve.stdout, serve.stderr]) s.on('data', (d) => { log += d; });
  for (let i = 0; !(await fetch(url).then(() => true, () => false)); i++) { assert.ok(i < 150, `안 뜸: ${log}`); await new Promise((r) => setTimeout(r, 100)); }

  const of = (re) => show.filter((s) => re.test(s.label) && s.path), [wing, ...more] = of(/^Wing/), [sim] = of(/^설계심/);
  assert.equal(more.length, 0); assert.deepEqual(show.filter((s) => s.open), [wing], '켜짐 줄의 주소도 가게');
  for (const headers of [PHONE, LAPTOP]) {
    const open = async ({ path: at }) => { const r = await fetch(new URL(at, url), { headers }); assert.equal(r.status, 200, at); return r.text(); };
    const store = await open(wing), shell = await open(sim);
    assert.ok(store.includes(SHOP)); assert.doesNotMatch(store, SIM);
    assert.match(shell, SIM); assert.ok(!shell.includes(SHOP));
  }
});
