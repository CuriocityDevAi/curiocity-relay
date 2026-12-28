// 범용 띄우기(M2-1219-AH): 지어낸 레시피로 문지기 · 차례 · 자료 넣기 · 치우기를 본다. 앱 이름 없음.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { UNKNOWN, checkRecipe, fill, madeUp } from '../run.mjs';
import { bootBackends } from '../../replay/stack.mjs';

const RUN = fileURLToPath(new URL('../run.mjs', import.meta.url)), ROOT = path.resolve(path.dirname(RUN), '../../..');
const born = (pid) => execFileSync('ps', ['-o', 'lstart=', '-p', String(pid)], { encoding: 'utf8', env: { ...process.env, LC_ALL: 'C' } }).trim().replace(/\s+/g, ' ');
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const until = async (what, f, ms = 15_000) => { for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 50))) if (await f()) return; assert.fail(`기다려도 안 됨: ${what}`); };
const listen = () => new Promise((ok) => { const s = net.createServer().listen(0, '127.0.0.1', () => ok(s)); });
const freePort = async () => { const s = await listen(), { port } = s.address(); await new Promise((r) => s.close(r)); return port; };

// 목록을 주고받는 작은 서버. 자기 환경도 보여 준다.
const SERVER = `const items=[{id:'i1',code:'a',title:'?'},{id:'i2',code:'b',title:'?'}];
require('http').createServer((q,s)=>{let b='';q.on('data',d=>b+=d).on('end',()=>{const m=/^\\/items\\/(\\w+)/.exec(q.url);
if(m)items.find(i=>i.id===m[1]).title=JSON.parse(b).title;
s.end(JSON.stringify(q.url==='/env'?process.env:q.url==='/login'?{auth:{token:'t'}}:{items}))})}).listen(process.env.PORT,'127.0.0.1')`;
const serve = { name: 'web', serve: ['node', '${app_dir}/server.cjs'], env: { PORT: '${port.web}' }, ready: { url: 'http://127.0.0.1:${port.web}/', timeout_sec: 10 } };

/** 제 HOME 을 가진 앱 하나. 진짜 ~/.hub-runner 는 건드리지 않는다. */
async function setup(t, more = {}) {
  const home = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'boot-run-'))), dir = path.join(home, 'toy'), run = path.join(home, '.hub-runner/sim-boot/run-toy');
  const web = await freePort(), recipe = { ports: { web }, steps: [serve], ...more };
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, 'server.cjs'), SERVER);
  const write = (r) => fs.writeFileSync(path.join(dir, 'boot.json'), JSON.stringify(r));
  write(recipe);
  const env = { ...process.env, HOME: home, SIM_BOOT_FREE_MB: '9000', SIM_BOOT_ALWAYS_ON: '1' };
  const kids = [];
  const start = (args = [], extra = {}) => {
    const p = spawn('node', [RUN, '--recipe', path.join(dir, 'boot.json'), ...args], { env: { ...env, ...extra }, stdio: ['ignore', 'pipe', 'pipe'] });
    p.out = ''; for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { p.out += d; });
    p.done = new Promise((r) => p.on('close', r));
    kids.push(p);
    return p;
  };
  const call = async (args, extra) => { const p = start(args, extra); return { code: await p.done, out: p.out }; };
  const ready = (p) => until(`READY (${p.out})`, () => { assert.equal(p.exitCode, null, p.out); return /^READY /m.test(p.out); });
  const pids = () => fs.readFileSync(path.join(run, 'pids'), 'utf8').trim().split('\n').map((l) => Number(l.split('|')[0]));
  t.after(async () => { for (const p of kids) if (p.exitCode === null) { p.kill('SIGTERM'); await p.done; } await call(['--clean']); fs.rmSync(home, { recursive: true, force: true }); });
  return { home, dir, run, web, recipe, write, start, call, ready, pids };
}
function sleeper(t) {
  const pid = Number(execFileSync('sh', ['-c', 'sleep 300 >/dev/null 2>&1 & echo $!'], { encoding: 'utf8' }));
  t.after(() => { if (alive(pid)) process.kill(pid, 'SIGKILL'); });
  return pid;
}

test('차례대로 띄우고 · 자료를 넣어 확인하고 · 시작 기록을 적고 · 끄면 남는 것이 없다', async (t) => {
  const url = 'http://127.0.0.1:${port.web}';
  const s = await setup(t, {
    vars: { word: 'hi' },
    steps: [
      { name: 'say', run: ['node', '-e', 'console.log("made=" + process.env.W)'], env: { W: '${word}' }, capture: { made: '^made=(\\w+)$' } },
      serve,
      { name: 'data', http: [
        { method: 'POST', url: `${url}/login`, body: {}, save: { token: 'auth.token' } },
        { url, list: { name: 'have', at: 'items', on: 'code' } },
        { method: 'POST', url: `${url}/items/\${row.id}`, headers: { authorization: '${token}' }, each: { file: 'rows.json', join: 'have' }, body: { title: '${row.label}' } },
        { url, expect: { file: 'rows.json', at: 'items', on: 'code', same: { title: 'label' } } },
      ] },
    ],
    sidecar: { path: '${HOME}/.hub-runner/sim-boot/toy-p${port.web}.json', data: { port: '${port.web}', made: '${made}', at: url } },
  });
  fs.writeFileSync(path.join(s.dir, 'rows.json'), JSON.stringify({ rows: [{ code: 'a', label: '가' }, { code: 'b', label: '나' }] }));
  const p = s.start([], { SECRET_FROM_OUTSIDE: 'x' });
  await s.ready(p);
  const side = path.join(s.home, `.hub-runner/sim-boot/toy-p${s.web}.json`);
  assert.deepEqual(JSON.parse(fs.readFileSync(side, 'utf8')), { port: s.web, made: 'hi', at: `http://127.0.0.1:${s.web}` });
  assert.equal(fs.statSync(side).mode & 0o777, 0o600);
  assert.match(p.out, /확인 items 2개: 가 · 나/);
  // 바깥 환경 값(진짜 열쇠가 있을 수 있다)은 앱에 넘어가지 않는다.
  assert.equal((await fetch(`http://127.0.0.1:${s.web}/env`).then((r) => r.json())).SECRET_FROM_OUTSIDE, undefined);
  // 떠 있는 동안 둘째 실행 · 치우기는 건드리지 않는다.
  assert.deepEqual((await Promise.all([s.call(['--clean']), s.call(['--check-only'])])).map((r) => r.code), [3, 3]);
  const pids = s.pids();
  p.kill('SIGTERM');
  assert.equal(await p.done, 0, p.out);
  assert.deepEqual([pids.filter(alive), fs.existsSync(s.run), fs.existsSync(side)], [[], false, false]);
});

test('강제로 죽으면 --clean 이 남은 서버까지 치운다', async (t) => {
  const s = await setup(t), p = s.start();
  await s.ready(p);
  const pids = s.pids();
  p.kill('SIGKILL'); await p.done;
  assert.ok(pids.some(alive), '서버가 남아 있어야 이 시험이 뜻이 있다');
  assert.equal((await s.call(['--clean'])).code, 0);
  assert.deepEqual([pids.filter(alive), fs.existsSync(s.run)], [[], false]);
});

test('띄우는 중에 끄라고 해도 · 떠 있던 서버가 죽어도 남는 것이 없다', async (t) => {
  const [a, b] = await Promise.all([setup(t, { steps: [{ name: 'slow', run: ['sh', '-c', 'sleep 300 & wait'] }] }), setup(t)]);
  const slow = a.start(), p = b.start();
  await Promise.all([until('slow 시작', () => fs.existsSync(path.join(a.run, 'pids'))), b.ready(p)]);
  const pids = [...a.pids(), ...b.pids()];
  slow.kill('SIGTERM'); process.kill(b.pids()[0], 'SIGKILL');
  assert.deepEqual([await slow.done, await p.done], [0, 1]);
  assert.match(p.out, /web 이 죽음/);
  assert.deepEqual([pids.filter(alive), fs.existsSync(a.run), fs.existsSync(b.run)], [[], false, false]);
});

test('띄우면 안 될 때: 까닭을 말하고 정한 종료 코드로 멈춘다', async (t) => {
  const s = await setup(t, { need_mb: 2500 }), other = await listen(); t.after(() => other.close());
  const taken = String(other.address().port);
  const got = await Promise.all([
    s.call(['--check-only']), s.call(['--check-only'], { SIM_BOOT_FREE_MB: '900' }), s.call(['--check-only'], { SIM_BOOT_ALWAYS_ON: taken }),
    s.call(['--check-only', '--port', taken]), s.call(['--check-only', '--port', 'abc']), s.call(['--check-only', '--port', 'db=48000']), s.call(['--nope']),
    s.call(['--check-only'], { SIM_BOOT_ALWAYS_ON: String(s.web) }),
  ]);
  assert.deepEqual(got.map((r) => r.code), [0, 4, 5, 3, 2, 2, 2, 2], got.map((r) => r.out).join(''));
  assert.match(got[1].out, /900MB.*2500MB/);
  assert.equal(other.listening, true);
  assert.equal(fs.existsSync(s.run), false);
});

test('번호가 남에게 다시 쓰였거나 이 명령이 만들지 않은 폴더면 손대지 않는다', async (t) => {
  const s = await setup(t), other = sleeper(t), left = sleeper(t);
  fs.mkdirSync(s.run, { recursive: true });
  fs.writeFileSync(path.join(s.run, '남의것'), 'x');
  assert.equal((await s.call(['--clean'])).code, 3);
  assert.ok(fs.existsSync(path.join(s.run, '남의것')));
  fs.writeFileSync(path.join(s.run, 'owner'), '999999|없는 때\n');
  fs.writeFileSync(path.join(s.run, 'pids'), `${other}|Mon Jan 1 00:00:00 2001|SIGTERM\n${left}|${born(left)}|SIGTERM\n`);
  assert.equal((await s.call(['--clean'])).code, 0);
  assert.equal(alive(other), true);
});

test('커밋을 꺼내 굽고, 같은 커밋 · 같은 값이면 once 단계를 다시 돌지 않는다', async (t) => {
  const s = await setup(t), repo = path.join(s.home, 'repo'), git = (...a) => execFileSync('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...a], { encoding: 'utf8' }).trim();
  fs.mkdirSync(repo); git('init', '-q', '-b', 'main'); fs.writeFileSync(path.join(repo, 'f'), 'v1'); git('add', '.'); git('commit', '-qm', 'x');
  const bake = (v) => ({ ...s.recipe, source: { repo: '~/repo', ref: 'main' }, steps: [{ name: 'bake', once: true, cwd: '${src}', env: { V: v }, run: ['sh', '-c', 'echo $V >> baked; cat f'] }, serve] });
  const baked = path.join(s.home, '.hub-runner/sim-build/boot-toy', git('rev-parse', 'HEAD').slice(0, 7), 'baked');
  for (const [v, want] of [['1', '1\n'], ['1', '1\n'], ['2', '1\n2\n']]) {
    s.write(bake(v));
    const p = s.start(); await s.ready(p); p.kill('SIGTERM'); await p.done;
    assert.equal(fs.readFileSync(baked, 'utf8'), want);
  }
  assert.equal(git('status', '--porcelain'), '');
  assert.equal((await s.call(['--ref', 'no-such'])).code, 6);
});

test('커밋 후보가 여럿이면 앞에서부터, 있고 needs 가 든 첫 커밋을 쓴다 · 바깥에서 고른 커밋이 이긴다', async (t) => {
  const s = await setup(t), repo = path.join(s.home, 'repo'), git = (...a) => execFileSync('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...a], { encoding: 'utf8' }).trim();
  const commit = (file) => { fs.writeFileSync(path.join(repo, file), 'x'); git('add', '.'); git('commit', '-qm', file); return git('rev-parse', '--short=7', 'HEAD'); };
  fs.mkdirSync(repo); git('init', '-q', '-b', 'main'); const old = commit('f'); git('switch', '-qc', 'side'); const side = commit('screen'); git('switch', '-q', 'main');
  const used = async (args, extra) => { const p = s.start(args, extra); await s.ready(p); p.kill('SIGTERM'); await p.done; return /^READY \d+ (\w+)/m.exec(p.out)[1]; };
  const source = { repo: '~/repo', ref: ['no-such', 'main', 'side'], needs: 'screen' };
  s.write({ ...s.recipe, source });
  assert.equal(await used(), side);
  const none = await s.call([], { SIM_BOOT_REF: old }); // 고른 커밋에 없으면 몰래 다른 커밋을 쓰지 않는다
  assert.equal(none.code, 6); assert.match(none.out, /screen 가 들어 있어야 함/);
  const now = commit('screen');
  assert.equal(await used(), now);
  assert.equal(await used([], { SIM_BOOT_REF: 'side' }), side);
});

test('자료 넣기는 이 컴퓨터의 서버에만 · 서버와 자료가 어긋나면 멈춘다', async (t) => {
  const url = 'http://127.0.0.1:${port.web}', data = (http) => ({ steps: [serve, { name: 'data', http }] });
  const [far, off] = await Promise.all([setup(t, data([{ url: 'https://example.com/' }])), setup(t, data([{ url, list: { name: 'have', at: 'items', on: 'code' } }, { url, each: { file: 'rows.json', join: 'have' } }]))]);
  fs.writeFileSync(path.join(off.dir, 'rows.json'), '{"rows":[{"code":"a"},{"code":"z"}]}');
  const [a, b] = await Promise.all([far.call([]), off.call([])]);
  assert.deepEqual([a.code, b.code], [1, 1]);
  assert.match(a.out, /이 컴퓨터의 서버에만/);
  assert.match(b.out, /어긋남: z · b/);
});

// R0-1219-JZ
test('optional 단계는 안 되어도 띄우기를 멈추지 않는다 · 그 값은 알 수 없음 · 그것을 only_if 로 보는 단계는 아무것도 안 보낸다', async (t) => {
  const url = 'http://127.0.0.1:${port.web}', change = { method: 'POST', url: `${url}/items/i1`, body: { title: 'changed' } };
  const s = await setup(t, {
    steps: [serve,
      { name: 'good', optional: true, http: [{ url, save: { second: 'items.[code=b].id', first: 'items.[title].code' } }] },
      { name: 'bad', optional: true, http: [{ url, text: 'whole' }, { url, save: { early: 'items.0.id', late: 'items.[code=none].id' } }] },
      { name: 'after', optional: true, only_if: '${late}', http: [change, { url, save: { never: 'items.0.id' } }] }],
    sidecar: { path: '${HOME}/.hub-runner/sim-boot/toy.json', data: { got: ['${second}', '${first}', '${early}', '${late}', '${never}', '${whole}'] } },
  });
  const p = s.start(); await s.ready(p);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(s.home, '.hub-runner/sim-boot/toy.json'), 'utf8')).got, ['i2', 'a', UNKNOWN, UNKNOWN, UNKNOWN, UNKNOWN]);
  assert.match(p.out, /이 단계 없이 계속: 답에 items\.\[code=none\]\.id 가 없음/);
  assert.equal((await fetch(`http://127.0.0.1:${s.web}/`).then((r) => r.json())).items[0].title, '?', '건너뛴 단계는 서버를 안 건드린다');
});

test('레시피의 틀린 칸과 모르는 값 이름을 잡는다', () => {
  assert.deepEqual(checkRecipe({ ports: { web: 1 }, steps: [serve] }), []);
  for (const [r, why] of [
    [{ ports: {}, steps: [serve] }, /ports/], [{ ports: { web: 1 }, steps: [{ name: 'x' }] }, /가운데 하나/], [{ ports: { web: 1 }, steps: [serve, serve] }, /겹침/],
    [{ ports: { web: 1 }, steps: [{ ...serve, shell: 'x' }] }, /shell/], [{ ports: { web: 1 }, steps: [{ name: 'x', run: ['a'], env: ['none'] }] }, /none/], [{ ports: { web: 1 }, steps: [{ name: 'x', run: ['a'], once: true }] }, /once/],
    [{ ports: { web: 1 }, steps: [{ name: 'x', run: ['a'], optional: true }] }, /optional 은 http/], [{ ports: { web: 1 }, steps: [{ name: 'x', http: [], only_if: '${a}' }] }, /only_if/],
  ]) assert.match(checkRecipe(r).join('\n'), why);
  assert.throws(() => fill('rm ${nope}/x', {}), /nope/);
  assert.deepEqual(fill({ a: ['${n}', 'p${n}'], b: '${m:-d}' }, { n: 1 }), { a: [1, 'p1'], b: 'd' });
});

test('secrets: 띄울 때마다 다른 값 · 화면 출력에는 없고 0600 시작 기록에만 있다', async (t) => {
  const s = await setup(t, { secrets: ['pw'], sidecar: { path: '${HOME}/.hub-runner/sim-boot/toy.json', data: { show: [{ label: '비밀번호', value: '${pw}' }] } } });
  const got = [];
  for (let i = 0; i < 2; i++) {
    const p = s.start();
    await s.ready(p);
    const [{ value }] = JSON.parse(fs.readFileSync(path.join(s.home, '.hub-runner/sim-boot/toy.json'), 'utf8')).show;
    assert.match(value, /^\w{4}-\w{4}-\w{4}$/); assert.ok(!p.out.includes(value));
    got.push(value);
    p.kill('SIGTERM'); await p.done;
  }
  assert.notEqual(got[0], got[1]);
  assert.equal(new Set(Array.from({ length: 200 }, madeUp)).size, 200);
  assert.match(checkRecipe({ ports: { web: 1 }, steps: [serve], secrets: ['a'], vars: { a: 'x' } }).join(), /vars 와 겹침/);
});

test('어댑터가 둔 레시피는 모두 맞고, 쓰는 자료 파일이 있다', () => {
  const apps = path.join(ROOT, 'sim/apps'), files = fs.readdirSync(apps).map((a) => path.join(apps, a, 'boot.json')).filter((f) => fs.existsSync(f));
  assert.ok(files.length >= 1);
  for (const f of files) {
    const r = JSON.parse(fs.readFileSync(f, 'utf8'));
    assert.deepEqual(checkRecipe(r), [], f);
    for (const q of r.steps.flatMap((s) => s.http ?? [])) for (const d of [q.each, q.expect]) if (d) assert.ok(JSON.parse(fs.readFileSync(path.join(path.dirname(f), d.file), 'utf8')).rows.length, d.file);
  }
});

test('manifest 의 recipe 단계를 bootBackends 가 이 띄우기로 돌린다', async (t) => {
  const s = await setup(t), procs = [];
  const p0 = process.env; process.env = { ...p0, HOME: s.home, SIM_BOOT_FREE_MB: '9000', SIM_BOOT_ALWAYS_ON: '1' }; t.after(() => { process.env = p0; });
  const start = (cmd, args, env, file) => { const fd = fs.openSync(file, 'a'), p = spawn(cmd, args, { env: { ...process.env, ...env }, stdio: ['ignore', fd, fd] }); p.done = new Promise((r) => p.on('close', r)); procs.push(p); return p; };
  const got = await bootBackends({
    adapter: { file: path.join(s.dir, 'manifest.json'), backends: [{ name: 'web', port_env: 'WEB_PORT' }], boot: { steps: [{ name: 'web', backend: 'web', recipe: 'boot.json', ready_signal: 'READY ${port}' }] } },
    dir: s.home, start, hold: async () => s.web, alive: (p) => p.exitCode === null, tail: (f) => fs.readFileSync(f, 'utf8'),
  });
  assert.deepEqual([got.ports, got.env], [{ web: s.web }, { WEB_PORT: String(s.web) }]);
  procs[0].kill('SIGTERM');
  assert.equal(await procs[0].done, 0);
  assert.equal(fs.existsSync(s.run), false);
});

// M0-1219-DM
test('by_hand 묶음은 사람이 켰다고 할 때만 넘어가고 · serve 의 capture 는 시작 기록에 남는다', { timeout: 60_000 }, async (t) => {
  const s = await setup(t), side = path.join(s.home, '.hub-runner/sim-boot/toy-side.json');
  fs.appendFileSync(path.join(s.dir, 'server.cjs'), '\nconsole.log("MODE: " + (process.env.PAID ?? "free"))');
  const r = { ...s.recipe, env: { base: { PORT: '${port.web}' }, paid: { PAID: 'paid' } }, steps: [{ ...serve, env: ['base'], by_hand: ['paid'], capture: { mode: '^MODE: (.+)$', none: '^NOPE (.+)$' } }], sidecar: { path: side, data: { by_hand: '${by_hand}', mode: '${mode}', none: '${none}' } } };
  s.write(r);
  for (const [say, by_hand, mode] of [[undefined, false, 'free'], ['', false, 'free'], ['0', false, 'free'], ['1', true, 'paid']]) {
    const p = s.start([], { SIM_BOOT_BY_HAND: say });
    await s.ready(p);
    assert.deepEqual(JSON.parse(fs.readFileSync(side, 'utf8')), { by_hand, mode, none: '알 수 없음' }, String(say));
    p.kill('SIGTERM'); await p.done;
  }
  assert.match(checkRecipe({ ...r, steps: [{ ...r.steps[0], by_hand: ['nope'] }] }).join(), /env 묶음 'nope' 이 없음/);
});
