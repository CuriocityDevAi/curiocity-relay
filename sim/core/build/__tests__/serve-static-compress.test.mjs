// M2-1212-B: 정적 파일 압축(br/gzip) + 캐시 헤더 + ETag 304.
// 실행: node --test sim/core/build/__tests__/serve-static-compress.test.mjs

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVE_MJS = path.join(__dirname, '..', 'serve.mjs');
const TEST_PORT = 18101;
const BIG_JS = 'console.log("hello");\n'.repeat(5000);

function get(urlPath, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port: TEST_PORT, path: urlPath, method: 'GET', headers }, (res) => {
      const chunks = [];
      res.on('data', (d) => chunks.push(d));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
    req.end();
  });
}

function waitReady(timeout = 8000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const try_ = () => {
      const req = http.request({ hostname: '127.0.0.1', port: TEST_PORT, path: '/sim-config.json' }, (res) => { res.resume(); resolve(); });
      req.on('error', () => (Date.now() - start > timeout ? reject(new Error('serve timeout')) : setTimeout(try_, 150)));
      req.end();
    };
    try_();
  });
}

describe('serve.mjs · 정적 파일 압축·캐시 (M2-1212-B)', () => {
  let proc, tmpDir;

  before(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'serve-zip-'));
    const appDir = path.join(tmpDir, 'app');
    fs.mkdirSync(appDir, { recursive: true });
    fs.writeFileSync(path.join(appDir, 'sim.config.json'), JSON.stringify({
      id: 'test-app', apps: [{ id: 'main' }], forwards: { host_default: '127.0.0.1', port_default: 9999 },
    }));
    const outDir = path.join(tmpDir, 'out');
    fs.mkdirSync(path.join(outDir, 'shell', '_expo', 'static', 'js'), { recursive: true });
    fs.writeFileSync(path.join(outDir, 'shell', 'index.html'), '<!doctype html><html><head></head><body>s</body></html>');
    fs.writeFileSync(path.join(outDir, 'shell', 'plain.js'), BIG_JS);
    fs.writeFileSync(path.join(outDir, 'shell', 'tiny.js'), 'a=1');
    fs.writeFileSync(path.join(outDir, 'shell', 'pic.png'), Buffer.alloc(4000, 7));
    fs.writeFileSync(path.join(outDir, 'shell', '_expo', 'static', 'js', 'entry-abc123.js'), BIG_JS);
    const inboxDir = path.join(tmpDir, 'inbox');
    fs.mkdirSync(inboxDir, { recursive: true });
    proc = spawn(process.execPath, [SERVE_MJS], {
      env: { ...process.env, SIM_APP_DIR: appDir, SIM_OUT: outDir, SIM_PORT: String(TEST_PORT), SIM_CHANNEL: 'off', SIM_INBOX: inboxDir },
      stdio: 'pipe',
    });
    proc.stderr.on('data', () => {});
    await waitReady();
  });

  after(() => {
    proc?.kill('SIGTERM');
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
  });

  it('① br 요청 → brotli 압축 + 본문 복원 일치', async () => {
    const r = await get('/shell/plain.js', { 'Accept-Encoding': 'gzip, br' });
    assert.equal(r.status, 200);
    assert.equal(r.headers['content-encoding'], 'br');
    assert.match(r.headers['vary'] ?? '', /Accept-Encoding/i);
    assert.ok(r.body.length < BIG_JS.length / 10, `압축 후 ${r.body.length}B`);
    assert.equal(zlib.brotliDecompressSync(r.body).toString(), BIG_JS);
  });

  it('② gzip 만 지원 → gzip', async () => {
    const r = await get('/shell/plain.js', { 'Accept-Encoding': 'gzip' });
    assert.equal(r.headers['content-encoding'], 'gzip');
    assert.equal(zlib.gunzipSync(r.body).toString(), BIG_JS);
  });

  it('③ Accept-Encoding 없음 → 무압축 원본', async () => {
    const r = await get('/shell/plain.js', { 'Accept-Encoding': 'identity' });
    assert.equal(r.headers['content-encoding'], undefined);
    assert.equal(r.body.toString(), BIG_JS);
  });

  it('④ 작은 파일(<1KB) · 이미지는 압축 안 함', async () => {
    const t = await get('/shell/tiny.js', { 'Accept-Encoding': 'br' });
    assert.equal(t.headers['content-encoding'], undefined);
    assert.equal(t.body.toString(), 'a=1');
    const p = await get('/shell/pic.png', { 'Accept-Encoding': 'br' });
    assert.equal(p.headers['content-encoding'], undefined);
  });

  it('⑤ _expo/static 해시 파일 = immutable 장기 캐시', async () => {
    const r = await get('/shell/_expo/static/js/entry-abc123.js', { 'Accept-Encoding': 'br' });
    assert.match(r.headers['cache-control'], /max-age=31536000/);
    assert.match(r.headers['cache-control'], /immutable/);
  });

  it('⑥ 해시 없는 파일 = no-cache + ETag · If-None-Match → 304', async () => {
    const r = await get('/shell/plain.js', { 'Accept-Encoding': 'br' });
    assert.equal(r.headers['cache-control'], 'no-cache');
    assert.ok(r.headers['etag']);
    const r2 = await get('/shell/plain.js', { 'Accept-Encoding': 'br', 'If-None-Match': r.headers['etag'] });
    assert.equal(r2.status, 304);
    assert.equal(r2.body.length, 0);
  });
});
