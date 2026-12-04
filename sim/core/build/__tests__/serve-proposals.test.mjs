// sim/core/build/__tests__/serve-proposals.test.mjs
// M3-1204-D: 시제품 제안 서빙 통합 테스트
//   ① sim-config.json 목록에 시제품 뜨는지
//   ② GET /proposals/<app>/<id>/ → 200
//   ③ `..` 경로 탈출 → 404
// 실행: node --test sim/core/build/__tests__/serve-proposals.test.mjs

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
const TEST_PORT = 18099;

function request(port, urlPath) {
  return new Promise((resolve, reject) => {
    const opts = { hostname: '127.0.0.1', port, path: urlPath, method: 'GET' };
    const req = http.request(opts, (res) => {
      let body = '';
      res.on('data', (d) => { body += d; });
      res.on('end', () => resolve({ status: res.statusCode, body }));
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

describe('serve.mjs · 시제품 제안 (M3-1204-D)', () => {
  let proc;
  let tmpDir;

  before(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'serve-proto-'));

    const appDir = path.join(tmpDir, 'app');
    fs.mkdirSync(appDir, { recursive: true });
    fs.writeFileSync(path.join(appDir, 'sim.config.json'), JSON.stringify({
      id: 'test-app',
      apps: [{ id: 'main' }],
      forwards: { host_default: '127.0.0.1', port_default: 9999 },
    }));

    const propDir = path.join(appDir, 'proposals', 'P-test-1');
    fs.mkdirSync(propDir, { recursive: true });
    fs.writeFileSync(path.join(propDir, 'meta.json'), JSON.stringify({
      title: '테스트 시제품',
      source_bubble: 'B-001',
      created_at: '2026-12-04T00:00:00Z',
      status: '안 봄',
      screens: ['screen-a'],
    }));
    fs.writeFileSync(path.join(propDir, 'index.html'), '<html><body>테스트 시제품</body></html>');

    // _archive 하위 디렉토리는 무시돼야 함
    const archiveDir = path.join(appDir, 'proposals', '_archive', 'P-old');
    fs.mkdirSync(archiveDir, { recursive: true });
    fs.writeFileSync(path.join(archiveDir, 'meta.json'), JSON.stringify({ title: '구버전' }));
    fs.writeFileSync(path.join(archiveDir, 'index.html'), '<html>old</html>');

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
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
  });

  it('① sim-config.json 목록에 시제품 뜬다', async () => {
    const r = await request(TEST_PORT, '/sim-config.json');
    assert.equal(r.status, 200, 'sim-config.json 상태코드');
    const data = JSON.parse(r.body);
    const proto = (data.proposals ?? []).find((p) => p.id === 'P-test-1');
    assert.ok(proto, '시제품이 proposals 목록에 없음');
    assert.equal(proto.prototype, true, 'prototype 플래그 없음');
    assert.ok(proto.protoUrl?.includes('P-test-1'), 'protoUrl 에 id 없음');
  });

  it('② _archive 하위는 목록에 뜨지 않는다', async () => {
    const r = await request(TEST_PORT, '/sim-config.json');
    const data = JSON.parse(r.body);
    const archive = (data.proposals ?? []).find((p) => p.id === '_archive');
    assert.equal(archive, undefined, '_archive 가 목록에 올라옴');
  });

  it('③ GET /proposals/test-app/P-test-1/ → 200', async () => {
    const r = await request(TEST_PORT, '/proposals/test-app/P-test-1/');
    assert.equal(r.status, 200, '시제품 서빙 상태코드');
    assert.ok(r.body.includes('테스트 시제품'), 'HTML 본문 없음');
  });

  it('④ GET /proposals/test-app/없는ID/ → 404', async () => {
    const r = await request(TEST_PORT, '/proposals/test-app/not-exist/');
    assert.equal(r.status, 404, '없는 제안은 404 여야 함');
  });

  it('⑤ 경로 탈출(`..`) → 404', async () => {
    // `..` 을 ID 로 사용 — safeJoin 이 proposals 디렉토리 밖을 차단
    const r = await request(TEST_PORT, '/proposals/test-app/../');
    assert.equal(r.status, 404, '경로 탈출이 차단되지 않음');
  });
});
