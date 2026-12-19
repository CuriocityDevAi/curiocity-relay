// M3-1219-E · U10 · node 앱이 실제로 받은 값으로 확인: 진짜 모양 값이 닿은 경우 0. 같은 앱을 그냥 띄우면 닿는 것도 본다(시험이 눈먼 것이 아님).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { startFakes } from '../hub.mjs';
import { fakeVarsConfig } from '../isolate.mjs';
import { manifest } from './fixtures/manifest.mjs';
import { boxes, poisonParent, reached, real, snapshot, tempDir, write } from './fixtures/real-values.mjs';

// 받은 환경 변수 전부 + 흔한 값 읽기 도구처럼 찾은 값 파일(뜬 자리 · 제 자리에서 위로 · 홈 · 패키지 제 자리 기준)을 보고한다
const APP = `import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import pkg from 'self-env';
const seen = [pkg];
const up = (d) => { for (;;) { for (const n of fs.readdirSync(d)) if (/^\\.(env|dev\\.vars)|^settings$/.test(n)) seen.push(fs.readFileSync(path.join(d, n), 'utf8')); if (d === path.dirname(d)) return; d = path.dirname(d); } };
up(process.cwd()); up(import.meta.dirname); up(os.homedir());
console.log(JSON.stringify({ env: process.env, seen }));`;
// 제 자리(node_modules) 기준으로 앱의 .env 를 읽는 패키지
const PKG = `const fs = require('fs'), p = require('path').join(__dirname, '../../.env'); module.exports = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';`;

let restore;
before(() => { restore = poisonParent(); });
after(() => restore());

function repo(t) {
  const root = tempDir('sim-fakes-test-');
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  write(root, {
    'apps/a/server.mjs': APP, 'apps/a/.env': `A=${real('appenv')}\n`, 'apps/a/.env.local': `A=${real('appenvlocal')}\n`, 'apps/a/.dev.vars': `A=${real('appdevvars')}\n`,
    '.env': `TOY_WA_TOKEN=${real('rootenv')}\n`, 'node_modules/self-env/index.js': PKG, 'lib/x.mjs': 'export default 1;',
  });
  fs.symlinkSync('.env', path.join(root, 'apps/a/settings')); // 다른 이름으로 값 파일을 가리키는 링크
  return root;
}
const start = (root, more = {}) => startFakes({ manifest: { ...manifest, fake_runtimes: [{ runtime: 'node', process: 'apps/a/server.mjs' }], ...more }, root });
const output = (child) => new Promise((resolve, reject) => { let s = ''; let e = ''; child.stdout.on('data', (c) => { s += c; }); child.stderr.on('data', (c) => { e += c; }); child.once('error', reject); child.once('close', (code) => (code === 0 ? resolve(s) : reject(new Error(`code ${code} ${e}`)))); });

test('node 앱: 그냥 띄우면 모든 자리의 값이 닿고 · launch 로 띄우면 0 · 원래 폴더 그대로 · 임시 자리 0', async (t) => {
  const root = repo(t);
  const was = snapshot(root);
  const open = await output(spawn(process.execPath, ['server.mjs'], { cwd: path.join(root, 'apps/a'), stdio: ['ignore', 'pipe', 'pipe'] }));
  assert.deepEqual(reached(open), ['appdevvars', 'appenv', 'appenvlocal', 'home', 'parent', 'rootenv']);

  const mine = boxes().length;
  const hub = await start(root, { fake_env: { MODE: 'dev' } });
  try {
    for (const [file, cwd] of [['server.mjs', 'apps/a'], ['apps/a/server.mjs', '.'], [path.join(root, 'apps/a/server.mjs'), 'lib']]) {
      const text = await output(hub.launch(process.execPath, [file], { cwd }));
      assert.deepEqual(reached(text), [], `${file} @ ${cwd}`);
      const { env } = JSON.parse(text);
      assert.deepEqual([env.TOY_WA_TOKEN, env.TOY_WA_PHONE_ID, env.MODE, env.TOY_WA_BASE], ['sim-fake-token', '000000000000009', 'dev', hub.env.TOY_WA_BASE]);
      // 받은 이름 전부가 허용 목록 + 설정(__CF… = macOS 가 스스로 넣는 글자 방식 값)
      const ok = /^(PATH|LANG|LC_ALL|LC_CTYPE|TZ|HOME|TMPDIR|TMP|TEMP|WRANGLER_SEND_METRICS|MODE|SIM_FAKES_(BLOCK|LEAK_URL|GUARD_URL)|TOY_(WA_BASE|WA_TOKEN|WA_PHONE_ID|LLM_BASE)|__CF_USER_TEXT_ENCODING)$/;
      assert.deepEqual(Object.keys(env).filter((k) => !ok.test(k)), []);
    }
    assert.equal(boxes().length, mine + 1);
  } finally { await hub.close(); }
  assert.equal(boxes().length, mine);
  assert.deepEqual(snapshot(root), was);
});

test('리포 경로를 링크로 적거나 · 뿌리 그대로 · = 뒤 · file:// 로 넘겨도 원래 자리가 아니라 복사본이다', async (t) => {
  const root = repo(t);
  const alias = path.join(tempDir('sim-fakes-test-'), 'link');
  t.after(() => fs.rmSync(path.dirname(alias), { recursive: true, force: true }));
  fs.symlinkSync(root, alias);
  const other = `${alias}2`; // 설정에 준 적 없는 또 다른 링크
  fs.symlinkSync(root, other);
  write(root, { 'apps/a/args.mjs': 'import fs from "node:fs"; console.log(JSON.stringify([import.meta.filename, ...process.argv.slice(2)]));' });
  const hub = await startFakes({ manifest: { ...manifest, fake_runtimes: [{ runtime: 'node', process: 'apps/a/server.mjs' }] }, root: alias });
  try {
    for (const r of [root, alias, other]) {
      assert.deepEqual(reached(await output(hub.launch(process.execPath, [`${r}/apps/a/server.mjs`]))), [], r);
      const seen = JSON.parse(await output(hub.launch(process.execPath, [`${r}/apps/a/args.mjs`, r, `--dir=${r}`, `--u=file://${r}/lib/x.mjs`, `${root}-else/x`])));
      for (const s of seen.slice(0, 3)) assert.match(s, /sim-fakes-box-/);
      if (r !== other) assert.match(seen[3], /sim-fakes-box-/);
      assert.equal(seen[4], `${root}-else/x`, '이름만 비슷한 다른 폴더는 그대로');
    }
  } finally { await hub.close(); }
});

test('판정은 복사본에서 뜬 앱을 선언한 파일로 본다 · 장치 없이 launch 하면 빨강 · close 가 앱과 그 자식까지 끝낸다', async (t) => {
  const root = repo(t);
  write(root, { 'apps/a/server.mjs': `import { spawn } from 'node:child_process'; const c = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' }); console.log('PID ' + c.pid); setInterval(() => {}, 1000);` });
  const PRELOAD = path.join(import.meta.dirname, '../guard-preload.mjs');
  for (const [args, unguarded] of [[['--import', PRELOAD], false], [[], true]]) {
    const hub = await start(root);
    const child = hub.launch(process.execPath, [...args, 'apps/a/server.mjs']);
    const pid = await new Promise((r) => child.stdout.on('data', (c) => r(Number(/PID (\d+)/.exec(c)[1]))));
    const v = hub.verdict();
    await hub.close();
    assert.equal(v.unguarded, unguarded, JSON.stringify(v));
    if (unguarded) assert.deepEqual(v.missing[0].pids, [child.pid]);
    // 끝낸 프로세스가 목록에서 사라지기까지 바쁜 컴퓨터에서는 잠깐 걸린다
    const alive = () => [child.pid, pid].filter((p) => { try { process.kill(p, 0); return true; } catch { return false; } });
    for (const until = Date.now() + 5000; alive().length && Date.now() < until;) await new Promise((r) => setTimeout(r, 20));
    assert.deepEqual(alive(), []);
  }
});

test('빈 자리를 못 만들거나 값을 직접 넘기려 하면 앱 코드 전에 멈추고 임시 자리를 남기지 않는다', async (t) => {
  const root = repo(t);
  const mine = boxes().length;
  const tries = async (args, opts, why, prepare = () => {}) => {
    prepare();
    const hub = await start(root);
    try { assert.throws(() => hub.launch(process.execPath, args, opts), (e) => { assert.match(e.message, why); assert.deepEqual(reached(e.message), []); return true; }); } finally { await hub.close(); }
  };
  await tries([`--env-file=${root}/.env`, 'apps/a/server.mjs'], {}, /--env-file/);
  await tries(['x.js', '--var', `A:${real('arg')}`], {}, /값을 직접 넘기는/);
  await tries(['x.js', 'apps/a/.env'], {}, /값 파일 경로/);
  await tries(['x.js'], { cwd: '..' }, /cwd/);
  // wrangler 설정이 있는데 vars 를 바꿀 길이 없다 · 이름이 달라도
  await tries(['apps/a/server.mjs'], { cwd: 'apps/a' }, /wrangler\.toml: wrangler 를 찾지 못해/, () => write(root, { 'apps/a/wrangler.toml': `[vars]\nA = "${real('vars')}"\n` }));
  await tries(['node_modules/wrangler/bin/wrangler.js', 'dev', '--config', 'lib/my.toml'], {}, /my\.toml: wrangler 를 찾지 못해/, () => write(root, { 'lib/my.toml': `[vars]\nA = "${real('vars')}"\n` }));
  await tries(['x.js'], {}, /너무 넓은 폴더/, () => fs.symlinkSync(path.dirname(root), path.join(root, 'node_modules/wide')));
  assert.equal(boxes().length, mine);
});

test('링크 · pnpm 모양: 패키지와 작업 폴더는 복사본끼리 이어지고 원래 자리로 나가지 않는다', async (t) => {
  const root = repo(t);
  const store = 'node_modules/.pnpm/dep@1/node_modules';
  write(root, { [`${store}/dep/index.js`]: 'module.exports = __filename + "|" + require("sub");', 'node_modules/.pnpm/sub@1/node_modules/sub/index.js': 'module.exports = __filename;', 'packages/ws/index.js': 'module.exports = __filename;', 'packages/ws/.env': real('ws'), 'apps/a/server.mjs': 'import a from "dep"; import b from "ws"; console.log(a + "|" + b);' });
  fs.mkdirSync(path.join(root, 'apps/a/node_modules'));
  fs.symlinkSync(`../../../${store}/dep`, path.join(root, 'apps/a/node_modules/dep'));
  fs.symlinkSync('../../sub@1/node_modules/sub', path.join(root, store, 'sub'));
  fs.symlinkSync(path.join(root, 'packages/ws'), path.join(root, 'apps/a/node_modules/ws'));
  const hub = await start(root);
  try {
    const at = (await output(hub.launch(process.execPath, ['apps/a/server.mjs']))).trim().split('|');
    assert.equal(at.length, 3);
    for (const p of at) { assert.match(p, /sim-fakes-box-/); assert.ok(!fs.existsSync(path.join(path.dirname(p), '.env'))); }
  } finally { await hub.close(); }
});

test('설정: 남길 칸만 남고 vars 는 가짜 값만 · 목록에 없는 칸은 빠진다', () => {
  const raw = { name: 'w', main: 'a.js', vars: { A: real('v') }, kv_namespaces: [{ binding: 'K', id: '1', token: real('kv') }], account_id: real('acc'), some_new_key: { deep: real('new') }, env: { dev: { vars: { B: real('e') }, routes: ['x'], triggers: { crons: ['* * * * *'], x: real('cron') } } } };
  const json = JSON.parse(fakeVarsConfig(raw, { T: 'sim-fake-1' }, 'wrangler.jsonc'));
  assert.deepEqual(json, { name: 'w', main: 'a.js', vars: { T: 'sim-fake-1' }, kv_namespaces: [{ binding: 'K', id: '1' }], env: { dev: { vars: { T: 'sim-fake-1' }, triggers: { crons: ['* * * * *'] } } } });
  assert.equal(fakeVarsConfig(raw, { T: 'sim-fake-1' }, 'w.toml'), '"name" = "w"\n"main" = "a.js"\n"kv_namespaces" = [{ "binding" = "K", "id" = "1" }]\n"vars" = { "T" = "sim-fake-1" }\n"env" = { "dev" = { "triggers" = { "crons" = ["* * * * *"] }, "vars" = { "T" = "sim-fake-1" } } }\n');
});

test('설정: 앱이 받아 쓰는 칸이 목록에 없으면 까닭과 함께 던지고 글에 값이 없다(환경별 포함 · 모르는 이름도)', () => {
  const bad = { hyperdrive: [{ binding: 'HD', id: '1', localConnectionString: `postgres://u:${real('pg')}@db.invalid/x` }], define: { K: `"${real('def')}"` }, build: { command: `K=${real('b')} x` }, unsafe: { bindings: [{ name: 'U', text: real('u') }] }, brand_new: [{ binding: 'N', secret: real('n') }] };
  for (const [k, v] of Object.entries(bad)) for (const raw of [{ name: 'w', [k]: v }, { name: 'w', env: { dev: { [k]: v } } }]) {
    assert.throws(() => fakeVarsConfig(raw, {}, 'w.toml'), (e) => { assert.match(e.message, new RegExp(`^${k} 칸`)); assert.deepEqual(reached(e.message), []); return true; });
  }
  assert.doesNotThrow(() => fakeVarsConfig({ name: 'w', define: {}, hyperdrive: [] }, {}, 'w.toml'));
});

test('설정: 안 쓰는 환경에만 있는 칸은 그 환경만 빼고 까닭을 적는다 · 맨 위 칸이면 그대로 던진다', () => {
  const dropped = {};
  const text = fakeVarsConfig({ name: 'w', env: { production: { define: { K: real('def') } }, dev: {} } }, { T: 'sim-fake-1' }, 'w.json', undefined, dropped);
  assert.deepEqual(JSON.parse(text).env, { dev: { vars: { T: 'sim-fake-1' } } });
  assert.match(dropped.production, /^define 칸/);
  assert.throws(() => fakeVarsConfig({ name: 'w', define: { K: '1' } }, {}, 'w.json', undefined, {}), /^Error: define 칸/);
});

test('허락한 종류만 복사한다: 이름이 무엇이든 toml · json · 확장자 없는 파일은 빠지고 · fake_files 에 적은 것만 들어간다', async (t) => {
  const root = repo(t);
  write(root, { 'apps/a/server.mjs': 'import fs from "node:fs"; console.log(JSON.stringify(fs.readdirSync(".", { recursive: true }).sort()) + fs.readFileSync("package.json", "utf8"));',
    'apps/a/secrets.json': real('json'), 'apps/a/prod.env': real('env'), 'apps/a/token': real('noext'), 'apps/a/x/prod-toml': real('toml'), 'apps/a/note.txt': real('txt'), 'apps/a/state/db.sqlite': real('db'), 'apps/a/run.sh': real('sh'),
    'apps/a/src/i.ts': '', 'apps/a/pub/i.html': '', 'apps/a/pub/i.PNG': '', 'apps/a/tsconfig.json': '{}', 'apps/a/db/1.sql': '', 'apps/a/db/2.sql': '', 'apps/a/db/x.txt': '',
    'apps/a/package.json': JSON.stringify({ name: 'a', type: 'module', config: { t: real('pkgconfig') }, scripts: { dev: 'wrangler dev', bad: `wrangler dev --var A:${real('script')}`, env: `A=${real('script')} node x.js` } }) });
  fs.symlinkSync('secrets.json', path.join(root, 'apps/a/looks.js'));
  fs.symlinkSync('../../node_modules/self-env/index.js', path.join(root, 'apps/a/conf.json'));
  const hub = await start(root, { fake_files: ['apps/a/tsconfig.json', './apps/a/db/*.sql'] });
  try {
    const text = await output(hub.launch(process.execPath, ['server.mjs'], { cwd: 'apps/a' }));
    assert.deepEqual(reached(text), []);
    const [, list, pkg] = /^(\[.*?\])(\{.*)$/s.exec(text);
    assert.deepEqual(JSON.parse(list), ['db', 'db/1.sql', 'db/2.sql', 'package.json', 'pub', 'pub/i.PNG', 'pub/i.html', 'server.mjs', 'src', 'src/i.ts', 'state', 'tsconfig.json', 'x']);
    assert.deepEqual(JSON.parse(pkg), { name: 'a', type: 'module', scripts: { dev: 'wrangler dev' } });
    assert.deepEqual(hub.skipped(), ['conf.json', 'db/x.txt', 'looks.js', 'note.txt', 'prod.env', 'run.sh', 'secrets.json', 'state/db.sqlite', 'token', 'x/prod-toml'].map((n) => `apps/a/${n}`));
  } finally { await hub.close(); }
});

test('fake_files: 값 파일 · wrangler 설정 · 밖 · 넓은 별표는 못 적고, 없는 파일이면 앱 코드 전에 멈춘다', async (t) => {
  const root = repo(t);
  for (const bad of ['.env', 'apps/a/.dev.vars', 'apps/a/wrangler.toml', '../x.json', '/x.json', 'apps/**/*.sql', 'apps/a/*', 'conf/*.json', 'node_modules/x/y.json', 'package.json', 7]) await assert.rejects(start(root, { fake_files: [bad] }).then((h) => h.close()), /fake_files\[0\]/, String(bad));
  const hub = await start(root, { fake_files: ['apps/a/none.json'] });
  try { assert.throws(() => hub.launch(process.execPath, ['apps/a/server.mjs']), /none\.json 를 앱 리포에서 찾지 못했다/); } finally { await hub.close(); }
});

test('인자: 설정 · 폴더 · 값을 가리키는 것은 적는 모양과 상관없이 가짜로 잇거나 앱 코드 전에 멈춘다', async (t) => {
  const root = repo(t);
  const out = tempDir('sim-fakes-test-');
  t.after(() => fs.rmSync(out, { recursive: true, force: true }));
  write(out, { 'my.toml': `[vars]\nA = "${real('out')}"\n`, 'state/x': real('out') });
  write(root, { 'apps/a/ok.mjs': 'console.log("ok");', 'apps/b/x.mjs': '', 'apps/b/my.toml': real('b'), 'node_modules/cfg/my.json': `{"name":"x","vars":{"A":"${real('pkg')}"}}`, 'node_modules/wrangler/bin/wrangler.js': '',
    'apps/s/package.json': JSON.stringify({ scripts: { a: 'wrangler dev --config ../b/my.toml', b: 'wrangler dev -c=../b/my.toml', c: `T=${real('s')} wrangler dev`, d: 'wrangler dev && x', e: 'wrangler dev "x"', f: 'wrangler dev', pref: 'sh x.sh -x', g: 'wrangler dev $X' } }) });
  fs.symlinkSync(path.join(out, 'my.toml'), path.join(root, 'apps/b/wrangler.toml'));
  const abs = path.join(out, 'my.toml');
  const rel = path.relative(path.join(root, 'apps/a'), abs);
  const hub = await start(root);
  const refuse = (cmd, args, why, cwd = 'apps/a') => assert.throws(() => hub.launch(cmd, args, { cwd }), (e) => { assert.match(e.message, why); assert.deepEqual(reached(e.message), []); return true; }, args.join(' '));
  const W = '../../node_modules/wrangler/bin/wrangler.js';
  const wr = (args, why, cwd) => { refuse(process.execPath, [W, 'dev', ...args], why, cwd); refuse('wrangler', ['dev', ...args], why, cwd); };
  try {
    for (const p of [abs, rel]) {
      for (const args of [['--config', p], [`--config=${p}`], ['-c', p], [`-c=${p}`]]) wr(args, /리포 밖/);
      for (const args of [['--config', p], [`--config=${p}`], ['-c', p], [`-c=${p}`], [`-c${p}`], ['--x', p], [`--x=${p}`]]) refuse(process.execPath, ['ok.mjs', ...args], /리포 밖/);
    }
    wr(['--config', path.join(out, 'none.toml')], /리포 밖/);
    wr(['--cwd', out], /리포 밖/);
    wr(['--config', 'none.toml'], /찾지 못했다/);
    wr(['--cwd', '../b', '--config', 'none.toml'], /찾지 못했다/);
    wr(['--config', 'ok.mjs'], /설정으로 읽는 이름/);
    wr(['--config', '../b/wrangler.toml'], /링크로 된 설정/);
    wr([], /링크로 된 설정/, 'apps/b');
    // --cwd 는 어디에 적혀 있든 --config 의 기준이다 · 찾았으니 바꾸려 하고, 이 리포의 wrangler 는 빈 껍데기라 거기서 멈춘다
    for (const args of [['--cwd', '../b', '--config', 'my.toml'], ['-c', 'my.toml', '--cwd=../b']]) wr(args, /my\.toml: wrangler 를 찾지 못해/);
    wr(['--cwd', '../../node_modules/cfg', '--config', 'my.json'], /my\.json: wrangler 를 찾지 못해/);
    for (const a of ['--persist-to', '--persistTo', '--define', '--var', '--env-file', '--envFile']) { wr([a, 'x:1'], /값을 직접 넘기는/); refuse('npm', ['run', 'f', '--', `${a}=x:1`], /값을 직접 넘기는|pref/, 'apps/s'); }
    for (const a of ['--remote', '--assets', '--alias', '--script-path', '-cx.toml', '--config.x', '--unknown']) wr([a, 'x'], /허락 목록에 없다/);
    for (const c of ['sh', 'bash', '/bin/sh', 'env', 'npx', 'x']) refuse(c, ['-c', 'wrangler dev --persist x'], /쓸 수 없다|리포 밖/);
    refuse(process.execPath, ['ok.mjs', '--config', '../b/my.toml'], /복사본에 없는 파일/);
    refuse(process.execPath, ['ok.mjs', '--cwd', '../../node_modules/cfg', '--config', 'my.json'], /--cwd/);
    refuse(process.execPath, ['ok.mjs', '../../node_modules/cfg/my.json'], /패키지 안 설정/);
    for (const n of ['a', 'b', 'c', 'd', 'e', 'g']) refuse('npm', ['run', n], /스크립트 . 안에 인자/, 'apps/s');
    refuse('npm', ['run', 'f'], /스크립트 pref 안에/, 'apps/s');
    refuse('npm', ['run', 'none'], /그 스크립트가 없다/, 'apps/s');
    refuse('npm', ['exec', 'wrangler'], /로만 쓸 수 있다/, 'apps/s');
    refuse('npm', ['--prefix', out, 'run', 'f'], /로만 쓸 수 있다/, 'apps/s');
    assert.equal((await output(hub.launch(process.execPath, ['ok.mjs', '--config', 'ok.mjs', `${root}/lib`], { cwd: 'apps/a' }))).trim(), 'ok');
  } finally { await hub.close(); }
});
