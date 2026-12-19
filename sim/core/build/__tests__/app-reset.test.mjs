// M0-1219-A — 앱 비우기 주소(POST /sim/app-reset)와 비우기 명령의 안전 확인.
import { it, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import routes from '../routes/app-reset.mjs';

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'app-reset-'));
after(() => fs.rmSync(dir, { recursive: true, force: true }));
const write = (name, text) => { fs.writeFileSync(path.join(dir, name), text); return name; };
const ask = (rules, more = {}) => routes[0].handle({ ctx: { appReset: { rules, sidecar: 'side.json', port: 1234, root: dir, ...more } } });
const decl = { app_reset: { start: [] } };

it('선언이 없는 앱은 404 · 비우기 명령이 없는 앱은 할 일 없이 ok', async () => {
  assert.deepEqual(await ask(undefined), { ok: false, status: 404, error: 'not_declared' });
  assert.deepEqual(await ask({ reset: 'x.mjs' }), { ok: false, status: 404, error: 'not_declared' });
  assert.deepEqual(await ask(decl), { ok: true });
});

it('명령 끝 번호 → 답: 0 = ok · 3 = 시험용 자료 아님 · 그 밖 = 실패', async () => {
  for (const [code, want] of [[0, { ok: true }], [3, { ok: false, status: 409, error: 'not_test_data' }], [1, { ok: false, status: 502, error: 'reset_failed' }]]) {
    assert.deepEqual(await ask({ ...decl, reset: write(`exit${code}.mjs`, `process.exit(${code})`) }), want);
  }
});

it('사이드카와 포트를 넘기고 · 동시에 물어도 한 번만 돈다', async () => {
  const reset = write('log.mjs', `import fs from 'node:fs'; fs.appendFileSync(${JSON.stringify(path.join(dir, 'log'))}, process.argv[2] + ' ' + process.env.SIM_RESET_PORT + '\\n'); setTimeout(() => {}, 200);`);
  await Promise.all([ask({ ...decl, reset }), ask({ ...decl, reset })]);
  assert.equal(fs.readFileSync(path.join(dir, 'log'), 'utf8'), 'side.json 1234\n');
  await ask({ ...decl, reset });
  assert.equal(fs.readFileSync(path.join(dir, 'log'), 'utf8').split('\n').length, 3);
});

it('비우기를 선언한 앱의 명령은 시험용 시드가 아니면 서버를 부르지 않고 3 으로 끝난다', async () => {
  let calls = 0;
  const server = http.createServer((_q, r) => { calls += 1; r.writeHead(500); r.end('{}'); });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const scripts = new Set(fs.readdirSync(path.join(ROOT, 'sim/apps')).map((a) => path.join(ROOT, 'sim/apps', a, 'sim.config.json')).filter((f) => fs.existsSync(f))
    .map((f) => JSON.parse(fs.readFileSync(f, 'utf8')).replay).filter((r) => r?.app_reset && r.reset).map((r) => r.reset));
  assert.ok(scripts.size > 0);
  const good = { port, admin: { email: 'a@sim.local', token: 't' }, data_source: { mode: 'fallback_seed' }, seed: {}, cd: {} };
  const run = (script, boot, resetPort = port) => {
    const file = path.join(dir, write('boot.json', JSON.stringify(boot)));
    return new Promise((r) => { spawn('node', [path.join(ROOT, script), file], { stdio: 'ignore', env: { ...process.env, SIM_RESET_PORT: String(resetPort) } }).on('close', r); });
  };
  try {
    for (const script of scripts) {
      assert.equal(await run(script, { ...good, data_source: { mode: 'dev_copy' } }), 3);
      assert.equal(await run(script, { ...good, admin: { email: 'a@example.com', token: 't' } }), 3);
      assert.equal(await run(script, good, port + 1), 3); // 사이드카가 다른 서버를 가리킨다
      assert.equal(calls, 0);
      assert.notEqual(await run(script, good), 3);
      assert.ok(calls > 0);
      calls = 0;
    }
  } finally { server.close(); }
});
