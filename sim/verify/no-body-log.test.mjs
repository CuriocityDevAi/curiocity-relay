// M2-1219-DR: 상담 글은 설계심 기록 파일에 남지 않는다 — 진짜 앱 선언(sim/apps)을 그대로 읽고, 서버 자리에는 받은 글을 되돌려 주는 가짜를 둔다.
// 실행: node --test sim/verify/no-body-log.test.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';

const SERVE = path.resolve(import.meta.dirname, '../core/build/serve.mjs'), APPS = path.resolve(import.meta.dirname, '../apps');
const WORD = 'kucing-Ungu'; // 지어낸 글 (숫자는 다른 규칙이 가리므로 넣지 않는다)
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'serve-nobody-')), closers = [];
after(() => { for (const c of closers) c(); fs.rmSync(tmp, { recursive: true, force: true }); });
const listen = (s) => new Promise((r) => s.listen(0, '127.0.0.1', () => r(s.address().port)));
const freePort = async () => { const s = net.createServer(), p = await listen(s); await new Promise((r) => s.close(r)); return p; };

// 답의 모양은 주소 끝이 정한다. WORD 를 받았으면 어느 모양이든 답에 WORD 가 들어 있다(켤 때 서버가 스스로 하는 확인에는 없다).
const SHAPES = { ok: [200, 'application/json'], fail: [500, 'application/json'], broken: [200, 'application/json'], text: [400, 'text/plain'], page: [502, 'text/html'], stream: [200, 'text/event-stream'] };
let got = 0;
const door = http.createServer((req, res) => {
  let body = '';
  req.on('data', (d) => { body += d; }).on('end', () => {
    const word = (req.url + body).includes(WORD) ? WORD : '';
    if (word) got++;
    const shape = req.url.split('?')[0].split('/').pop();
    if (shape === 'cut') return req.socket.destroy();
    const [status, type] = SHAPES[shape] ?? SHAPES.ok;
    res.writeHead(status, { 'content-type': type }).end(type.includes('json') && shape !== 'broken' ? JSON.stringify({ answer: word }) : `{"answer": ${word}`);
  });
});
const doorPort = await listen(door);
closers.push(() => { door.closeAllConnections(); door.close(); });

/** 앱 하나를 띄우고 주소마다 글을 보낸 뒤, 기록 줄과 남은 파일 전부를 돌려준다. */
async function run(name, appDir, env, paths, sent = { type: 'application/json', body: JSON.stringify({ text: WORD }) }) {
  const home = path.join(tmp, name), inbox = path.join(home, 'inbox'), out = path.join(home, 'out'), port = await freePort();
  fs.mkdirSync(path.join(out, 'shell'), { recursive: true });
  fs.writeFileSync(path.join(out, 'shell/index.html'), '<html><head></head><body></body></html>');
  const proc = spawn(process.execPath, [SERVE], { stdio: ['ignore', 'pipe', 'pipe'], env: {
    PATH: process.env.PATH, HOME: home, SIM_HOST: '127.0.0.1', SIM_PORT: String(port), SIM_CHANNEL: 'off', SIM_APP_DIR: appDir, SIM_OUT: out, SIM_INBOX: inbox, SIM_STORE_DIR: path.join(home, 'store'), ...env,
  } });
  closers.push(() => proc.kill('SIGKILL'));
  let log = '';
  for (const s of [proc.stdout, proc.stderr]) s.on('data', (d) => { log += d; });
  const url = `http://127.0.0.1:${port}`;
  for (let i = 0; ; i++) { try { await fetch(url); break; } catch (e) { if (i > 80) throw new Error(`안 뜸: ${log}`, { cause: e }); await new Promise((r) => setTimeout(r, 100)); } }
  const before = got;
  await Promise.all(paths.map((p) => fetch(`${url}${p}?q=${WORD}`, { method: 'POST', headers: { 'content-type': sent.type }, body: sent.body }).then((r) => r.text())));
  assert.equal(got - before, paths.length, '서버가 글을 그대로 받는다');
  const file = path.join(inbox, 'observer/http-proxy.jsonl');
  const read = () => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((r) => paths.includes(r.path)) : []);
  for (let i = 0; i < 100 && read().length < paths.length; i++) await new Promise((r) => setTimeout(r, 20)); // 기록은 응답 뒤에 쓴다
  const rows = Object.fromEntries(read().map((r) => [r.path, r]));
  assert.deepEqual(Object.keys(rows).sort(), [...paths].sort(), '모든 요청이 한 줄씩 남는다');
  const files = fs.readdirSync(home, { recursive: true }).map((f) => path.join(home, f)).filter((f) => fs.statSync(f).isFile());
  return { rows, log, leaks: files.flatMap((f) => fs.readFileSync(f, 'utf8').split('\n')).filter((l) => l.includes(WORD)).length };
}
const shapes = (p) => [...Object.keys(SHAPES), 'cut'].map((s) => `${p}/${s}`);
const app = (id) => path.join(APPS, id);
const sizes = (r) => {
  assert.ok(Date.parse(r.at) && r.method === 'POST' && r.requestMs >= 0);
  assert.deepEqual(Object.keys(r).filter((k) => !['at', 'method', 'path', 'status', 'requestMs', 'error', 'queryBytes', 'reqBytes', 'respBytes'].includes(k)), [], r.path);
};

test('Wing: 상담 주소와 아직 없는 주소의 글은 0줄 · 상품 서버는 전과 같이 적는다', async () => {
  const env = { SIM_WING_PORT: String(doorPort), SIM_WING_COMMERCE_PORT: String(doorPort) };
  const quiet = await run('wing', app('wing'), env, ['/api/ask', ...shapes('/api/ask'), '/id/new-chat']);
  assert.equal(quiet.leaks, 0); assert.ok(!quiet.log.includes(WORD));
  Object.values(quiet.rows).forEach(sizes);
  const r = quiet.rows['/api/ask'];
  assert.deepEqual([r.status, r.queryBytes, r.reqBytes, r.respBytes], [200, JSON.stringify({ q: WORD }).length, JSON.stringify({ text: WORD }).length, JSON.stringify({ answer: WORD }).length]);
  assert.equal(quiet.rows['/api/ask/fail'].status, 500);
  assert.match(quiet.rows['/api/ask/cut'].error, /upstream/);
  const plain = `${WORD} 0812-0000-0000 ✓`; // 글 그대로 보내도 · 가려질 번호가 있어도 보낸 크기 그대로
  const text = await run('wing-text', app('wing'), env, ['/api/ask'], { type: 'text/plain', body: plain });
  assert.equal(text.leaks, 0); assert.equal(text.rows['/api/ask'].reqBytes, Buffer.byteLength(plain));
  const shop = await run('wing-shop', app('wing'), env, ['/store/ok']);
  const { query, reqBody, respBody } = shop.rows['/store/ok'];
  assert.deepEqual({ query, reqBody, respBody }, { query: { q: WORD }, reqBody: { text: WORD }, respBody: { answer: WORD } });
});

test('상담봇 관리자: 지식 · 시험해 보기 · 기록 · 아직 없는 주소의 글은 0줄', async () => {
  const at = '/admin-api/apps/a';
  const { rows, leaks, log } = await run('care', app('careagent-admin'), { SIM_CARE_PORT: String(doorPort), SIM_CARE_PAGES_PORT: String(doorPort) },
    [...shapes(`${at}/knowledge`), ...['trial', 'trial-batch', 'history', 'knowledge-questions', 'brand-new'].map((p) => `${at}/${p}`)]);
  assert.equal(leaks, 0); assert.ok(!log.includes(WORD));
  Object.values(rows).forEach(sizes);
});

test('구성(한 벌)으로 묶어도 Wing 의 선언을 물려받는다', async () => {
  const { rows, leaks, log } = await run('one-shop', app('one-shop'), { SIM_WING_PORT: String(doorPort), SIM_STORE_PORT: String(doorPort) }, shapes('/api/ask'));
  assert.equal(leaks, 0); assert.ok(!log.includes(WORD));
  Object.values(rows).forEach(sizes);
});

test('주소를 골라 적으면 그 주소와 아래만 · 이름이 비슷한 주소는 전과 같이', async () => {
  const dir = path.join(tmp, 'picked-app');
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, 'sim.config.json'), JSON.stringify({ id: 'picked', apps: [{ id: 'main' }] }));
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify({ contract: 'sim-adapter/3', id: 'picked', backends: [{ name: 'app', port_default: doorPort, proxy_prefixes: ['/api'], no_body_log: ['/api/talk'] }], boot: { steps: [] } }));
  const { rows, leaks } = await run('picked', dir, {}, ['/api/talk', '/api/talk/ok', '/api/talking']);
  assert.equal(leaks, 1);
  sizes(rows['/api/talk']); sizes(rows['/api/talk/ok']);
  assert.deepEqual(rows['/api/talking'].respBody, { answer: WORD });
});

test('글이 오가는 앱의 서버는 모두 본문 기록을 끈다 — 켜 두는 것은 상품 서버 하나', () => {
  const on = ['wing', 'careagent-admin'].flatMap((id) => JSON.parse(fs.readFileSync(path.join(app(id), 'manifest.json'), 'utf8')).backends.filter((b) => !b.no_body_log?.includes('/')).map((b) => `${id}.${b.name}`));
  assert.deepEqual(on, ['wing.commerce']);
});
