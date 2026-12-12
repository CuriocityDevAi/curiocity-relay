// M0-1207-P §D + §A: 승인·bump 토큰 게이트, 그리고 /sim-config.json 이
// expected_candidates + session_token 을 내보내는지 확인.
//
// 실행: node --test sim/core/build/__tests__/serve-approval-token.test.mjs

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
const TEST_PORT = 18100;
// 대본을 만들 수 있는 가장 작은 걸음 — 빈 걸음은 승인되지 않는다 (M3-1212-J).
const WALK = { trace: [{ n: 1, app: 'main', kind: 'click', testid: 'start' }], expectedValues: { steps: [] } };
const FIXED_TOKEN = 'test-token-m0-1207-p-fixed-0001';

function request(port, method, urlPath, { headers, body } = {}) {
  return new Promise((resolve, reject) => {
    const opts = {
      hostname: '127.0.0.1', port, path: urlPath, method,
      headers: { 'Content-Type': 'application/json', ...(headers || {}) },
    };
    const req = http.request(opts, (res) => {
      const chunks = [];
      res.on('data', (d) => chunks.push(d));
      res.on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString() }));
    });
    req.on('error', reject);
    if (body) req.write(typeof body === 'string' ? body : JSON.stringify(body));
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

describe('serve.mjs · approval + bump token gate (M0-1207-P)', () => {
  let proc, tmpDir;

  before(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'serve-token-'));
    const appDir = path.join(tmpDir, 'app');
    fs.mkdirSync(appDir, { recursive: true });
    fs.writeFileSync(path.join(appDir, 'sim.config.json'), JSON.stringify({
      id: 'test-app',
      apps: [{ id: 'main' }],
      forwards: { host_default: '127.0.0.1', port_default: 9999 },
      private_inputs: { keep_inputs: { fields: ['qty'] } },
    }));
    // §A: 후보 목록 파일.
    fs.writeFileSync(path.join(appDir, 'expected-candidates.json'), JSON.stringify({
      _meta: { version: 'test' },
      candidates: [
        { key: 'x_total', testid: 'total-id', app: 'main', label_ko: '합계', assert_type: 'exact' },
      ],
    }));
    const outDir = path.join(tmpDir, 'out');
    fs.mkdirSync(path.join(outDir, 'shell'), { recursive: true });
    fs.writeFileSync(path.join(outDir, 'shell', 'index.html'),
      '<!doctype html><html><head><title>t</title></head><body>s</body></html>');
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
        SIM_SESSION_TOKEN: FIXED_TOKEN,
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

  it('① /sim-config.json 응답에 expected_candidates + session_token 포함', async () => {
    const r = await request(TEST_PORT, 'GET', '/sim-config.json');
    assert.equal(r.status, 200);
    const body = JSON.parse(r.body);
    assert.ok(body.expected_candidates, 'expected_candidates 있어야');
    assert.ok(Array.isArray(body.expected_candidates.candidates));
    assert.equal(body.expected_candidates.candidates[0].testid, 'total-id');
    assert.equal(body.session_token, FIXED_TOKEN, '세션 토큰이 응답에');
  });

  it('② GET / (셸 HTML) 에 window.__sim_session_token__ 주입', async () => {
    const r = await request(TEST_PORT, 'GET', '/');
    assert.equal(r.status, 200);
    assert.match(r.body, /window\.__sim_session_token__\s*=\s*"test-token-m0-1207-p-fixed-0001"/);
  });

  it('③ POST /sim/approvals 토큰 없음 → 403', async () => {
    const r = await request(TEST_PORT, 'POST', '/sim/approvals', {
      body: { at: new Date().toISOString(), pathId: 'P-x', version: 'code', trace: [] },
    });
    assert.equal(r.status, 403);
    const body = JSON.parse(r.body);
    assert.equal(body.ok, false);
    assert.equal(body.error, 'session_token_required');
  });

  it('④ POST /sim/approvals 틀린 토큰 → 403', async () => {
    const r = await request(TEST_PORT, 'POST', '/sim/approvals', {
      headers: { 'x-sim-token': 'nope-wrong-token-same-length-000' },
      body: { at: new Date().toISOString(), pathId: 'P-x', version: 'code', trace: [] },
    });
    assert.equal(r.status, 403);
  });

  it('⑤ POST /sim/approvals 정답 토큰 → 200 (SIM_CHANNEL=off 이므로 저장 생략됨)', async () => {
    const r = await request(TEST_PORT, 'POST', '/sim/approvals', {
      headers: { 'x-sim-token': FIXED_TOKEN },
      body: { at: new Date().toISOString(), pathId: 'P-ok', version: 'code', ...WALK },
    });
    assert.equal(r.status, 200);
    const body = JSON.parse(r.body);
    assert.equal(body.ok, true);
  });

  it('실패 저장(M3-1212-E): 토큰 없음 403 · 짚은 말풍선 없음 400 · 입력값은 남기되 개인정보는 가린다', async () => {
    const trace = [
      { n: 1, app: 'main', kind: 'input', testid: 'qty', value: '12' },
      { n: 2, app: 'main', kind: 'input', testid: 'customer-phone', value: '0812' },
      { n: 3, app: 'main', kind: 'input', testid: 'memo', value: '081234567890' },
      { n: 4, app: 'main', kind: 'input', testid: null, selector: 'body > input', label: 'Find...', value: '55500001' }, // 뒤 8자리만
    ];
    const send = (body, token = FIXED_TOKEN) => request(TEST_PORT, 'POST', '/sim/failures', { headers: { 'x-sim-token': token }, body });
    const wrong = { id: 1, step: 2, text: '틀림', targets: [] }; // kind 없는 옛 말풍선 = 틀림
    assert.equal((await send({ trace, bubbles: [wrong] }, 'nope')).status, 403);
    assert.equal((await send({ trace, bubbles: [{ ...wrong, kind: 'tool' }] })).status, 400);
    const r = await send({ trace, flow: 'x 5550-0001', bubbles: [{ ...wrong, text: '틀림 55500001', now: '+62 812-5550-0001', targets: [{ testid: 't', text: '5550 0001' }], expected: '  ' }] });
    assert.equal(r.status, 200);
    const saved = JSON.parse(fs.readFileSync(JSON.parse(r.body).file, 'utf8'));
    assert.deepEqual(saved.trace.map((s) => s.value), ['12', '••••', '••••••••••••', '••••••••']);
    assert.ok(!/5550.?0001/.test(JSON.stringify(saved)), '흐름 글 · 말풍선 글 · 짚은 요소에도 안 남는다');
    assert.deepEqual([saved.bubbles[0].kind, saved.bubbles[0].expected, saved.bubbles[0].want_proposal], ['wrong', null, false]);
  });

  it('틀림 말풍선은 보냈든 안 보냈든 승인 거절 (M3-1212-H) · 보낸 바꾸기·도구는 통과', async () => {
    const approve = (b) => request(TEST_PORT, 'POST', '/sim/approvals', {
      headers: { 'x-sim-token': FIXED_TOKEN }, body: { pathId: 'P-wrong', ...WALK, bubbles: [{ id: 1, text: 't', targets: [], ...b }] },
    });
    for (const b of [{ kind: 'wrong', sent: true }, { kind: 'wrong', sent: false }, { sent: true }, { kind: 'change', sent: false }]) {
      const r = await approve(b);
      assert.deepEqual([r.status, JSON.parse(r.body).error], [400, 'bubbles_present'], JSON.stringify(b));
    }
    for (const b of [{ kind: 'change', sent: true }, { kind: 'tool', sent: false }]) assert.equal((await approve(b)).status, 200, JSON.stringify(b));
  });

  it('⑥ POST /sim/expected/:pathId/bump 토큰 없음 → 403', async () => {
    const r = await request(TEST_PORT, 'POST', '/sim/expected/P-x/bump', {
      body: { steps: [] },
    });
    assert.equal(r.status, 403);
  });

  it('⑦ expectedValues 가 본문에 있어도 토큰 없으면 403', async () => {
    const r = await request(TEST_PORT, 'POST', '/sim/approvals', {
      body: {
        at: new Date().toISOString(), pathId: 'P-ev', version: 'code', trace: [],
        expectedValues: { version: 1, steps: [] },
      },
    });
    assert.equal(r.status, 403);
  });
});
