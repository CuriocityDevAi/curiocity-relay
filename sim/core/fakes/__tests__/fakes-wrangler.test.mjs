// M3-1219-E · U10 · 진짜 `wrangler dev` 로 띄운 워커가 실제로 받은 값으로 확인: 진짜 모양 값이 닿은 경우 0.
// wrangler 는 이 리포에 없어 임시 폴더에 받아 쓰고 지운다(설치 스크립트는 안 돌림). 이미 있으면 SIM_WRANGLER_DIR=<node_modules 가 든 폴더>.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { startFakes } from '../hub.mjs';
import { manifest } from './fixtures/manifest.mjs';
import { boxes, poisonParent, reached, real, snapshot, tempDir, write } from './fixtures/real-values.mjs';

const WORKER = 'export default { fetch: (req, env) => Response.json({ ...env, ...(env.HD && { HD: env.HD.connectionString }) }) };';
const base = 'compatibility_date = "2025-01-01"\n';
const V = (tag) => `TOY_WA_TOKEN="${real(tag)}"\nOTHER="${real(tag)}"\n`;
const TOML = (name, main = 'index.js') => `name="${name}"\nmain="${main}"\n${base}`;
const DATE = ['--compatibility-date', '2025-01-01'];
const HD = `name="l"\nmain="../index.js"\n[[hyperdrive]]\nbinding="HD"\nid="1"\nlocalConnectionString="postgres://u:${real('pg')}@db.invalid:5432/x"\n`;
const JSONC = (main) => JSON.stringify({ name: 'n', main, compatibility_date: '2025-01-01', vars: { B: real('pkgvars') } });
const DEV = (args) => JSON.stringify({ private: true, scripts: { dev: `wrangler dev ${args}`.trim() } });
/** [이름, 파일들, wrangler dev 인자(OUT = 리포 밖 폴더), 워커 시작 파일, 그냥 띄우면 닿는 꼬리표, 띄우는 자리, { stop: launch 가 멈추는 까닭, extra: 더 받는 것, nested: 리포 뿌리가 node_modules 안, npm: npm run dev 로 띄움, v3: wrangler 3 만 설정으로 읽음 }] */
const CASES = [
  ['같은 폴더', { 'wrangler.toml': `name="a"\nmain="index.js"\n${base}`, '.dev.vars': V('devvars') }, [], 'index.js', ['devvars']],
  ['main 이 다른 폴더', { 'x/y/wrangler.toml': `name="b"\nmain="../../lib/index.js"\n${base}`, 'x/y/.dev.vars': V('devvars') }, [], 'lib/index.js', ['devvars'], 'x/y'],
  ['[vars] 와 환경별 vars', { 'wrangler.toml': `name="c"\nmain="index.js"\n${base}[vars]\n${V('vars')}[env.dev.vars]\n${V('envvars')}` }, ['--env', 'dev'], 'index.js', ['envvars']],
  ['[vars] 다르게 적은 모양', { 'wrangler.toml': `name="d"\nmain="index.js"\n${base}"v\\u0061rs"."TOY_WA_TOKEN" = """${real('vars')}"""\nvars.OTHER.deep = ["${real('vars')}"]\n` }, [], 'index.js', ['vars']],
  ['설정 파일이 다른 폴더', { 'conf/my.toml': `name="e"\nmain="../index.js"\n${base}[vars]\nB="${real('vars')}"\n`, 'conf/.dev.vars': V('devvars') }, ['--config', 'conf/my.toml'], 'index.js', ['devvars', 'vars']],
  ['json 설정 · 환경별 값 파일', { 'wrangler.jsonc': `{ // 주석\n"name":"f","main":"index.js","compatibility_date":"2025-01-01","vars":{"B":"${real('vars')}"},"env":{"dev":{}}}`, '.dev.vars.dev': V('devvarsdev') }, ['--env', 'dev'], 'index.js', ['devvarsdev']],
  ['hyperdrive localConnectionString', { 'wrangler.toml': `${TOML('g')}[[hyperdrive]]\nbinding="HD"\nid="1"\nlocalConnectionString="postgres://u:${real('pg')}@db.invalid:5432/x"\n` }, [], 'index.js', ['pg'], '.', { stop: /wrangler\.toml: hyperdrive 칸/ }],
  ['설정이 리포 밖', {}, ['--config', 'OUT/my.toml'], 'index.js', ['outdevvars', 'outvars'], '.', { stop: /리포 밖/ }],
  ['설정이 node_modules 안', { 'node_modules/cfg/my.toml': `${TOML('i', '../../index.js')}[vars]\n${V('pkgvars')}` }, ['--config', 'node_modules/cfg/my.toml'], 'index.js', ['pkgvars']],
  ['리포 뿌리가 node_modules 안', { 'wrangler.toml': `${TOML('j')}[vars]\n${V('rootvars')}` }, [], 'index.js', ['rootvars'], '.', { nested: true }],
  ['남는 바인딩 · 빠지는 칸', { 'wrangler.toml': `${TOML('k')}account_id="${real('acc')}"\n[vars]\n${V('vars')}[[kv_namespaces]]\nbinding="KV"\nid="1"\n` }, [], 'index.js', ['vars'], '.', { extra: { KV: {} } }],
  // R0-1219-N 의 다섯 길
  ['--cwd + --config · 날짜 글자가 없는 hyperdrive', { 'conf/my.toml': HD }, ['--cwd', 'conf', '--config', 'my.toml', ...DATE], 'index.js', ['pg'], '.', { stop: /my\.toml: hyperdrive 칸/ }],
  ['npm run · 같은 hyperdrive 설정', { 'conf/my.toml': HD, 'package.json': DEV('--config conf/my.toml') }, DATE, 'index.js', ['pg'], '.', { npm: true, stop: /스크립트 dev 안에 인자/ }],
  ['--cwd 패키지 + --config app.json', { 'node_modules/cfg/app.json': JSONC('../../index.js') }, ['--cwd', 'node_modules/cfg', '--config', 'app.json'], 'index.js', ['pkgvars']],
  ['npm run · 패키지 안 app.json', { 'node_modules/cfg/app.json': JSONC('../../index.js'), 'package.json': DEV('--config node_modules/cfg/app.json') }, [], 'index.js', ['pkgvars'], '.', { npm: true, stop: /스크립트 dev 안에 인자/ }],
  ['점 없는 prod-toml', { 'conf/prod-toml': `${TOML('p', '../index.js')}[vars]\n${V('vars')}` }, ['--config', 'conf/prod-toml'], 'index.js', ['vars'], '.', { v3: true }],
  // 지나치게 막지 않는지
  ['npm run · 인자 없는 스크립트', { 'wrangler.toml': `${TOML('q')}[vars]\n${V('vars')}`, 'package.json': DEV('') }, [], 'index.js', ['vars'], '.', { npm: true }],
  ['안 쓰는 환경에만 define', { 'wrangler.toml': `${TOML('r')}[vars]\n${V('vars')}[env.production.define]\nK="1"\n` }, [], 'index.js', ['vars']],
];

const freePort = () => new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });
const ended = (c) => new Promise((r) => { if (c.exitCode != null || c.signalCode) r(); else c.once('exit', r); });

/** 워커가 답할 때까지 물어 받은 값 글을 준다 */
async function ask(child, port) {
  let log = '';
  for (const s of [child.stdout, child.stderr]) s.on('data', (c) => { log += c; });
  for (const until = Date.now() + 60000; Date.now() < until; await new Promise((r) => setTimeout(r, 150))) {
    if (child.exitCode != null) break;
    try { const r = await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(5000) }); if (r.ok) return await r.text(); } catch { /* 아직 */ }
  }
  throw new Error(`워커가 뜨지 않았다\n${log.slice(-1500)}`);
}

test('진짜 wrangler dev: 그냥 띄우면 닿고 · launch 로 띄우면 진짜 모양 값 0', { timeout: 280000 }, async (t) => {
  const root = tempDir('sim-fakes-test-');
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  let tool = process.env.SIM_WRANGLER_DIR;
  if (!tool) {
    tool = path.join(root, 'tool');
    write(tool, { 'package.json': '{"private":true}' });
    execFileSync('npm', ['install', 'wrangler@3.114.17', '--ignore-scripts', '--no-audit', '--no-fund', '--loglevel=error'], { cwd: tool, timeout: 150000, stdio: 'ignore' });
  }
  const v3 = JSON.parse(fs.readFileSync(path.join(tool, 'node_modules/wrangler/package.json'), 'utf8')).version.startsWith('3.');
  const restore = poisonParent(); // npm 이 끝난 뒤에(받을 때는 원래 홈을 쓴다)
  t.after(restore);
  const app = path.join(root, 'repo');
  const nested = path.join(root, 'outer/node_modules/app'); // 뿌리 자체가 node_modules 안인 리포
  const out = path.join(root, 'out');
  const repoOf = (i) => (CASES[i][6]?.nested ? nested : app);
  CASES.forEach(([, files, , main], i) => write(repoOf(i), Object.fromEntries(Object.entries({ ...files, [main]: WORKER }).map(([k, v]) => [`apps/c${i}/${k}`, v]))));
  write(out, { 'my.toml': `name="h"\nmain="${app}/apps/c${CASES.findIndex((c) => c[2].includes('OUT/my.toml'))}/index.js"\n${base}[vars]\nB="${real('outvars')}"\n`, '.dev.vars': V('outdevvars') });
  for (const r of [app, nested]) fs.symlinkSync(path.join(tool, 'node_modules'), path.join(r, 'node_modules'));
  const now = () => [path.join(app, 'apps'), path.join(nested, 'apps'), out].flatMap(snapshot);
  const was = now();
  const bin = path.join(app, 'node_modules/wrangler/bin/wrangler.js');
  const before = boxes().length;

  const hubs = new Map();
  for (const r of [app, nested]) hubs.set(r, await startFakes({ manifest: { ...manifest, fake_runtimes: CASES.flatMap((c, i) => (repoOf(i) === r ? [{ runtime: 'workerd', process: `apps/c${i}/${c[3]}` }] : [])) }, root: r }));
  try {
    const run = async (i, isolated, tries = 3) => {
      const [, , extra, , , cwd = '.', { stop: why, npm, v3: only3 } = {}] = CASES[i];
      const stop = why || (only3 && !v3);
      if (only3 && !v3 && !isolated) return '';
      const hub = hubs.get(repoOf(i));
      const port = await freePort();
      const command = npm ? 'npm' : process.execPath;
      const args = [...(npm ? ['run', 'dev', '--'] : [bin, 'dev']), '--port', String(port), '--inspector-port', String(await freePort()), '--ip', '127.0.0.1', ...extra.map((a) => a.replace('OUT', out))];
      const at = path.join('apps', `c${i}`, cwd);
      if (isolated && stop) {
        try { const c = hub.launch(command, args, { cwd: at }); try { return await ask(c, port); } finally { process.kill(-c.pid, 'SIGKILL'); } } catch (e) { return { stopped: e.message }; }
      }
      const child = isolated ? hub.launch(command, args, { cwd: at })
        : spawn(command, args, { cwd: path.join(repoOf(i), at), env: { ...process.env, WRANGLER_SEND_METRICS: 'false' }, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
      try { return await ask(child, port); } catch (e) { if (tries <= 1) throw e; } finally { try { process.kill(-child.pid, 'SIGKILL'); } catch { /* 이미 끝남 */ } await ended(child); }
      return run(i, isolated, tries - 1); // 고른 포트를 그 사이 다른 프로그램이 가져간 경우
    };
    let next = 0;
    const jobs = CASES.flatMap((_, i) => [[i, false], [i, true]]);
    const got = new Map();
    await Promise.all([1, 2, 3].map(async () => { while (next < jobs.length) { const [i, iso] = jobs[next++]; got.set(`${i}${iso}`, await run(i, iso)); } }));
    for (const [i, [name, , , , open, , { stop: why, extra, v3: only3 } = {}]] of CASES.entries()) {
      const old = only3 && !v3; // wrangler 4 는 이 이름을 설정으로 읽지 않는다: 멈추면 된다
      const stop = why || (old && /prod-toml/);
      await t.test(name, () => {
        assert.deepEqual(reached(got.get(`${i}false`)), old ? [] : open, '그냥 띄웠을 때(시험이 눈먼 것이 아님)');
        const hub = hubs.get(repoOf(i));
        const mine = got.get(`${i}true`);
        assert.deepEqual(reached(mine.stopped ?? mine), []);
        if (stop) return assert.match(mine.stopped ?? '(떴다)', stop);
        assert.deepEqual(JSON.parse(mine), { ...extra, TOY_WA_BASE: hub.env.TOY_WA_BASE, TOY_WA_TOKEN: 'sim-fake-token', TOY_WA_PHONE_ID: '000000000000009', TOY_LLM_BASE: hub.env.TOY_LLM_BASE });
      });
    }
  } finally { for (const h of hubs.values()) await h.close(); }
  assert.equal(boxes().length, before);
  assert.deepEqual(now(), was);
});
