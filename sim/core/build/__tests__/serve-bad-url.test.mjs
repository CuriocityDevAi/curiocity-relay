// M1-1213-AK: 이상한 주소 · 요청 하나에 설계심 서버가 꺼지지 않는다.
// 실행: node --test sim/core/build/__tests__/serve-bad-url.test.mjs
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SERVE_MJS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'serve.mjs');
const freePort = () => new Promise((resolve) => {
  const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); });
});

describe('serve.mjs · 깨진 주소 (M1-1213-AK)', () => {
  let proc, tmp, port, log = '';
  const send = (urlPath, { method = 'GET', headers = {}, body } = {}) => new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: urlPath, method, headers, timeout: 3000 }, (res) => {
      let text = '';
      res.on('data', (d) => { text += d; });
      res.on('end', () => resolve({ status: res.statusCode, type: res.headers['content-type'], text }));
    });
    req.on('timeout', () => req.destroy(new Error('응답 없음')));
    req.on('error', reject);
    req.end(body);
  });
  // 로그는 다른 길(stderr 파이프)로 와서 500 응답보다 늦을 수 있다. 올 때까지 기다리고, 끝내 안 오면 빨강.
  const logged = async (re) => {
    for (const until = Date.now() + 5000; !re.test(log) && Date.now() < until;) await new Promise((r) => setTimeout(r, 10));
    assert.match(log, re);
  };
  const stillUp = async () => assert.equal((await send('/')).status, 200);

  before(async () => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'serve-badurl-'));
    const app = path.join(tmp, 'app');
    const out = path.join(tmp, 'out');
    fs.mkdirSync(app);
    fs.mkdirSync(path.join(out, 'shell'), { recursive: true });
    fs.writeFileSync(path.join(app, 'sim.config.json'), JSON.stringify({
      id: 'test-app', apps: [{ id: 'main' }], forwards: { host_default: '127.0.0.1', port_default: await freePort() },
    }));
    fs.writeFileSync(path.join(out, 'shell', 'index.html'), '<html><head></head><body>shell</body></html>');
    fs.writeFileSync(path.join(out, '6135550123.txt'), 'x');
    fs.chmodSync(path.join(out, '6135550123.txt'), 0);
    port = await freePort();
    proc = spawn(process.execPath, [SERVE_MJS], {
      env: {
        PATH: process.env.PATH, HOME: tmp, SIM_APP_DIR: app, SIM_OUT: out, SIM_PORT: String(port), SIM_CHANNEL: 'off',
        SIM_INBOX: path.join(tmp, 'inbox'), SIM_STORE_DIR: path.join(tmp, 'store'),
      },
      stdio: ['ignore', 'ignore', 'pipe'],
    });
    proc.stderr.on('data', (d) => { log += d; });
    for (let i = 0; ; i++) {
      try { await send('/'); break; } catch (e) { if (i > 80) throw e; await new Promise((r) => setTimeout(r, 100)); }
    }
  });

  after(() => {
    proc?.kill('SIGTERM');
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  for (const bad of ['/?x=%E0%A4%A', '/?case=%', '/?%=1', '/sim/bubbles?ids=%C0%AF', '/main/?q=%ED%A0%80', '/%E0%A4%A']) {
    it(`${bad} → 400, 다음 요청 200`, async () => {
      assert.equal((await send(bad)).status, 400);
      await stillUp();
    });
  }

  it('화면을 연 요청은 쉬운 말 + 처음으로 링크', async () => {
    for (const r of [await send('/?case=%'), await send('/main/?q=%', { headers: { accept: 'text/html' } })]) {
      assert.match(r.type, /text\/html/);
      assert.match(r.text, /주소가 잘못됐어요/);
      assert.match(r.text, /<a href="\/"[^>]*>처음으로 가기/);
    }
  });

  it('화면이 아닌 요청은 JSON 한 줄', async () => {
    const r = await send('/sim/bubbles?ids=%');
    assert.deepEqual(JSON.parse(r.text), { ok: false, error: 'bad_url', note: '주소가 잘못됐어요' });
  });

  it('처리 중 못 잡은 오류 → 그 요청만 500', async () => {
    const r = await send('/captures', { method: 'POST', body: '{"dataUrl":"data:,AAAA","testid":{"toString":1},"note":"본문표시"}' });
    assert.equal(r.status, 500);
    await logged(/POST \/captures · TypeError @ sim\/core\/build\/serve\.mjs:\d+:\d+/); // 다시 찾을 단서는 남는다
    await stillUp();
  });

  it('못 읽는 파일 → 500, 로그에 번호가 남지 않음', { skip: process.getuid?.() === 0 }, async () => {
    assert.equal((await send('/6135550123.txt?phone=6135550123')).status, 500);
    await stillUp();
    await logged(/처리 못 한 오류/);
    await logged(/GET \/# · Error EACCES open 파일 ##########\.txt/);
    assert.doesNotMatch(log, /6135550123/);
  });

  // 앞 시험들이 낸 로그까지 전부 본다. 숫자만 가린 경로도 경로다 — 가린 꼴로도 비교한다.
  it('로그에 폴더 경로 · 요청 본문이 남지 않음', { skip: process.getuid?.() === 0 }, async () => {
    const shell = path.join(tmp, 'out', 'shell', 'index.html');
    fs.chmodSync(shell, 0); // 서버 코드 안에서 바로 던지는 오류(자리가 file:// 로 찍히는 꼴)
    try { assert.equal((await send('/')).status, 500); } finally { fs.chmodSync(shell, 0o644); }
    await stillUp();
    await logged(/GET \/ · Error EACCES open 파일 index\.html @ sim\/core\/build\/serve\.mjs:\d+:\d+/);
    for (const dir of [tmp, fs.realpathSync(tmp), os.homedir(), path.resolve(path.dirname(SERVE_MJS), '../../..')]) {
      for (const d of [dir, dir.replace(/\d/g, '#')]) assert.ok(!log.includes(d), '로그에 폴더 경로가 있음');
    }
    assert.doesNotMatch(log, /file:\/\/|\/Users\/|\/home\/|본문표시/);
  });
});
