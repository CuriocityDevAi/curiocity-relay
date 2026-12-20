// M1-1219-BC: scripts/cmds/app-key.mjs — 열쇠 파일을 지키고 그 서버에만 넘긴다. 임시 HOME · 지어낸 앱 · 표시 글자만 (진짜 열쇠 무접촉)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { fill } from '../run.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..'), KEY = path.join(ROOT, 'scripts/cmds/app-key.mjs');
const MARK = 'sk-MARKER-not-a-real-key-0123456789';
const freePort = () => new Promise((ok) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });

function place(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'app-key-')), apps = path.join(home, 'apps'), file = path.join(home, '.config/curiocity/app-keys/some-app');
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  for (const [id, boot] of [['some-app', 'app-key.mjs'], ['no-key', 'nothing']]) {
    fs.mkdirSync(path.join(apps, id), { recursive: true });
    fs.writeFileSync(path.join(apps, id, 'boot.json'), JSON.stringify({ steps: [boot] }));
    fs.writeFileSync(path.join(apps, id, 'sim.config.json'), JSON.stringify({ id, short: id.slice(0, 4) }));
  }
  const env = { ...process.env, HOME: home, SIM_UP_APPS: apps };
  const sh = (cmd, args, more) => { const r = spawnSync(cmd, args, { env: { ...env, ...more }, encoding: 'utf8', timeout: 20_000 }); return { code: r.status, out: r.stdout + r.stderr }; };
  return {
    file,
    call: (...a) => sh('node', [KEY, ...a]),
    put: (text, mode = 0o600) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); fs.chmodSync(file, mode); },
    /** 그 명령이 받은 환경 값과 인자. 바깥 환경에 같은 이름이 있어도 파일의 것만 쓴다. */
    run: () => sh('node', [KEY, 'run', 'some-app', 'THE_KEY', 'node', '-p', 'JSON.stringify([process.env.THE_KEY ?? null, process.argv.slice(1)])', 'x y'], { THE_KEY: 'from-outside' }),
    /** 진짜 터미널처럼 묻는 말이 나오면 친다. */
    type: (text) => sh('python3', ['-c', `
import os,pty,sys
pid,fd=pty.fork()
if pid==0: os.execvp('node',['node',sys.argv[1],'set','some'])
out=b''; sent=False
while True:
    try: part=os.read(fd,4096)
    except OSError: break
    if not part: break
    out+=part
    if not sent and '보여요): '.encode() in out: os.write(fd,sys.argv[2].encode().decode('unicode_escape').encode()); sent=True
sys.stdout.buffer.write(out); sys.exit(os.waitstatus_to_exitcode(os.waitpid(pid,0)[1]) if hasattr(os,'waitstatus_to_exitcode') else os.waitpid(pid,0)[1]>>8)`, KEY, text]),
  };
}

test('넣기: 친 글자는 화면에 안 나오고 600 파일 하나에만 남는다 · 있음/없음만 말한다 · 지우면 없다', (t) => {
  const p = place(t);
  assert.match(p.call('status', 'some').out, /^열쇠 없음\n$/);
  const set = p.type(`${MARK}\\r`);
  assert.equal(set.code, 0, set.out); assert.match(set.out, /열쇠 있음/); assert.ok(!set.out.includes('MARKER'));
  assert.equal(fs.readFileSync(p.file, 'utf8'), `${MARK}\n`);
  assert.deepEqual([fs.statSync(p.file).mode & 0o777, fs.statSync(path.dirname(p.file)).mode & 0o777, fs.readdirSync(path.dirname(p.file))], [0o600, 0o700, ['some-app']]);
  assert.match(p.call('status', 'some').out, /^열쇠 있음\n$/);
  assert.deepEqual(JSON.parse(p.run().out), [MARK, ['x y']]);
  // 그만두기 · 빈 글 · 잘못 붙여 넣기는 있던 것을 안 바꾼다
  for (const bad of ['sk-OTHER\\x03', '\\r', 'sk OTHER\\r']) { const r = p.type(bad); assert.equal(r.code, 1, r.out); assert.ok(!r.out.includes('OTHER')); assert.equal(fs.readFileSync(p.file, 'utf8'), `${MARK}\n`); }
  assert.equal(p.type('\\x1b[200~sk-NEWER\\x1b[201~\\r').code, 0); assert.equal(fs.readFileSync(p.file, 'utf8'), 'sk-NEWER\n');
  assert.equal(p.call('off', 'some').code, 0); assert.equal(fs.existsSync(p.file), false);
  assert.match(p.call('status', 'some').out, /없음/);
});

test('열쇠 파일: 600 이 아니거나 링크면 거절 · 비었으면 없는 것 · 줄바꿈이 붙어도 된다', (t) => {
  const p = place(t);
  assert.deepEqual(JSON.parse(p.run().out)[0], null); // 없음 = 바깥 환경의 같은 이름도 안 넘긴다
  for (const empty of ['', '\n', ' \r\n']) { p.put(empty); assert.equal(JSON.parse(p.run().out)[0], null); assert.match(p.call('status', 'some').out, /없음/); }
  for (const text of [MARK, `${MARK}\n`, `${MARK}\r\n\n`]) { p.put(text); assert.equal(JSON.parse(p.run().out)[0], MARK); }
  for (const mode of [0o644, 0o640, 0o604, 0o700]) { p.put(MARK, mode); for (const r of [p.run(), p.call('status', 'some')]) { assert.equal(r.code, 1); assert.match(r.out, new RegExp(`600 이 아니라 ${mode.toString(8)}`)); assert.ok(!r.out.includes('MARKER')); } }
  p.put(`${MARK} x`); assert.equal(p.run().code, 1); assert.ok(!p.run().out.includes('MARKER'));
  fs.renameSync(p.file, `${p.file}.real`); fs.symlinkSync(`${p.file}.real`, p.file);
  assert.equal(p.run().code, 1);
});

test('이어 받기 · 모르는 앱 · 열쇠를 안 쓰는 앱 · 이상한 이름은 멈춘다', (t) => {
  const p = place(t);
  assert.match(p.call('set', 'some').out, /직접 쳐야/);
  for (const bad of ['no-key', 'nope', '../some-app', '']) { const r = p.call('status', bad); assert.equal(r.code, 1, bad); assert.match(r.out, /그런 앱이 없거나/); }
  assert.equal(p.call('run', '../x', 'A', 'node').code, 1);
  assert.equal(fs.existsSync(path.dirname(p.file)), false);
});

// 열쇠를 쓰는 어댑터가 늘면 저절로 같이 돈다.
const APPS = path.join(ROOT, 'sim/apps'), recipes = fs.readdirSync(APPS).map((a) => [a, path.join(APPS, a, 'boot.json')]).filter(([, f]) => fs.existsSync(f)).map(([a, f]) => [a, JSON.parse(fs.readFileSync(f, 'utf8'))]).filter(([, r]) => JSON.stringify(r).includes('app-key.mjs'));
test('열쇠를 쓰는 레시피: 한 단계만 열쇠를 받고, 그 단계만 app-key 를 거친다', () => {
  assert.ok(recipes.length);
  for (const [app, r] of recipes) {
    const takes = r.steps.filter((s) => JSON.stringify(s.serve ?? s.run ?? '').includes('app-key.mjs'));
    assert.equal(takes.length, 1, app);
    const i = takes[0].serve.indexOf('run'), name = takes[0].serve[i + 2];
    assert.equal(takes[0].serve[i + 1], '${app}'); // 폴더 이름 = 열쇠 파일 이름
    const { $comment: _, ...rest } = r;
    assert.equal(JSON.stringify(rest).split(name).length - 1, 1, `${app}: ${name} 은 그 자리에만`);
  }
});

test('서버 파일이 있으면 화면도 그 서버에 잇고, 없으면 자리만 지켜 화면은 뜬다', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'app-key-r-')); t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const [app, r] of recipes.filter(([, x]) => x.vars?.with_server)) {
    const there = path.join(dir, 'there.ts'), port = await freePort(); fs.writeFileSync(there, '');
    const sh = (which, server, timeout = 20_000) => spawnSync('sh', ['-c', fill(r.vars[which], { server, 'port.api': port }), 'sh', 'node', '-p', '`got ${process.env.ADMIN_API_PORT}`'], { encoding: 'utf8', timeout, env: { PATH: process.env.PATH } });
    assert.equal(sh('with_server', there).stdout, `got ${port}\n`, app);
    assert.equal(sh('with_server', path.join(dir, 'none.ts')).stdout, 'got undefined\n', app);
    assert.equal(sh('server_or_empty', there).stdout, 'got undefined\n', app);
    const empty = sh('server_or_empty', path.join(dir, 'none.ts'), 2000); // 떠 있다가 시간이 다 되어 끝난다
    assert.match(empty.stdout, /자리만 지킨다/); assert.doesNotMatch(empty.stdout, /got/); assert.equal(empty.error?.code, 'ETIMEDOUT');
  }
});
