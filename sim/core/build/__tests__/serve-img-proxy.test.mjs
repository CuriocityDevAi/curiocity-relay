// sim/core/build/__tests__/serve-img-proxy.test.mjs
// GET /img-proxy?url= 테스트
//   ① 허용 호스트 → 200 (업스트림 mock)
//   ② 비허용 호스트 → 403
//   ③ 비 https URL → 400
// 실행: node --test sim/core/build/__tests__/serve-img-proxy.test.mjs

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVE_MJS = path.join(__dirname, '..', 'serve.mjs');
const TEST_PORT = 18098;
const MOCK_PORT = 18097; // 허용 호스트 흉내 내는 로컬 서버
const REDIR_PORT = 18096; // 사설IP 리다이렉트 서버 (SSRF 차단 테스트용)

function request(port, urlPath) {
  return new Promise((resolve, reject) => {
    const opts = { hostname: '127.0.0.1', port, path: urlPath, method: 'GET' };
    const req = http.request(opts, (res) => {
      const chunks = [];
      res.on('data', (d) => chunks.push(d));
      res.on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString() }));
    });
    req.on('error', reject);
    req.end();
  });
}

function waitReady(port, timeout = 8000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    function try_() {
      const req = http.request(
        { hostname: '127.0.0.1', port, path: '/sim-config.json', method: 'GET' },
        (res) => { res.resume(); resolve(); },
      );
      req.on('error', () => {
        if (Date.now() - start > timeout) return reject(new Error('serve timeout'));
        setTimeout(try_, 150);
      });
      req.end();
    }
    try_();
  });
}

describe('serve.mjs · img-proxy', () => {
  let proc;
  let tmpDir;
  let mockServer;
  let redirServer;

  before(async () => {
    // 허용 호스트 흉내 — 작은 PNG 반환
    const fakeImg = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64',
    );
    await new Promise((resolve) => {
      mockServer = http.createServer((req, res) => {
        res.writeHead(200, { 'Content-Type': 'image/png' });
        res.end(fakeImg);
      });
      mockServer.listen(MOCK_PORT, '127.0.0.1', resolve);
    });

    // 사설IP(127.0.0.1) 로 301 리다이렉트하는 서버 — SSRF 차단 테스트용
    await new Promise((resolve) => {
      redirServer = http.createServer((req, res) => {
        res.writeHead(301, { Location: `http://127.0.0.1:${MOCK_PORT}/img.png` });
        res.end();
      });
      redirServer.listen(REDIR_PORT, '127.0.0.1', resolve);
    });

    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'serve-proxy-'));

    const appDir = path.join(tmpDir, 'app');
    fs.mkdirSync(appDir, { recursive: true });
    fs.writeFileSync(path.join(appDir, 'sim.config.json'), JSON.stringify({
      id: 'test-proxy',
      apps: [{ id: 'main' }],
      forwards: { host_default: '127.0.0.1', port_default: 9999 },
      // 허용 호스트를 127.0.0.1 로 지정 (실제 테스트에서는 URL 에 포트 포함)
      proxy_hosts: ['127.0.0.1'],
    }));

    const outDir = path.join(tmpDir, 'out');
    fs.mkdirSync(path.join(outDir, 'shell'), { recursive: true });
    fs.writeFileSync(path.join(outDir, 'shell', 'index.html'), '<html>shell</html>');

    const inboxDir = path.join(tmpDir, 'inbox');
    fs.mkdirSync(inboxDir, { recursive: true });

    proc = spawn(process.execPath, [SERVE_MJS], {
      env: {
        ...process.env,
        SIM_APP_DIR: appDir,
        SIM_OUT: outDir,
        SIM_PORT: String(TEST_PORT),
        SIM_CHANNEL: 'off',
        SIM_INBOX: inboxDir,
      },
      stdio: 'pipe',
    });
    proc.stderr.on('data', () => {});

    await waitReady(TEST_PORT);
  });

  after(() => {
    proc?.kill('SIGTERM');
    mockServer?.close();
    redirServer?.close();
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
  });

  it('① 허용 호스트 → 200', async () => {
    const target = encodeURIComponent(`http://127.0.0.1:${MOCK_PORT}/img.png`);
    const r = await request(TEST_PORT, `/img-proxy?url=${target}`);
    assert.equal(r.status, 200, `허용 호스트 200 기대, 실제: ${r.status} ${r.body}`);
  });

  it('② 비허용 호스트 → 403', async () => {
    const target = encodeURIComponent('https://evil.example.com/image.png');
    const r = await request(TEST_PORT, `/img-proxy?url=${target}`);
    assert.equal(r.status, 403, `비허용 호스트 403 기대, 실제: ${r.status}`);
  });

  it('③ 비 https URL (ftp://) → 400', async () => {
    const target = encodeURIComponent('ftp://127.0.0.1/file.bin');
    const r = await request(TEST_PORT, `/img-proxy?url=${target}`);
    assert.equal(r.status, 400, `비 http(s) 400 기대, 실제: ${r.status}`);
  });

  it('④ 허용 호스트 → 사설IP 301 → 403 (SSRF 차단)', async () => {
    // 허용된 127.0.0.1 이 같은 사설IP 로 301 리다이렉트 → isPrivateHost 차단
    const target = encodeURIComponent(`http://127.0.0.1:${REDIR_PORT}/`);
    const r = await request(TEST_PORT, `/img-proxy?url=${target}`);
    assert.equal(r.status, 403, `사설IP 리다이렉트 403 기대, 실제: ${r.status} ${r.body}`);
  });
});
