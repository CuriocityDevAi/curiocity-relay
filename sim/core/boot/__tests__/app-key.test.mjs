// M1-1219-BC: scripts/cmds/app-key.mjs — 열쇠 파일을 지키고, 레시피는 그 자리만 서버에 넘긴다(M1-1219-BF). 임시 HOME · 지어낸 앱 · 표시 글자만 (진짜 열쇠 무접촉)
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
  for (const [id, boot] of [['some-app', '${HOME}/.config/curiocity/app-keys/${app}'], ['no-key', 'nothing']]) {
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
  // 그만두기 · 빈 글 · 잘못 붙여 넣기는 있던 것을 안 바꾼다
  for (const bad of ['sk-OTHER\\x03', '\\r', 'sk OTHER\\r']) { const r = p.type(bad); assert.equal(r.code, 1, r.out); assert.ok(!r.out.includes('OTHER')); assert.equal(fs.readFileSync(p.file, 'utf8'), `${MARK}\n`); }
  assert.equal(p.type('\\x1b[200~sk-NEWER\\x1b[201~\\r').code, 0); assert.equal(fs.readFileSync(p.file, 'utf8'), 'sk-NEWER\n');
  assert.equal(p.call('off', 'some').code, 0); assert.equal(fs.existsSync(p.file), false);
  assert.match(p.call('status', 'some').out, /없음/);
});

test('열쇠 파일: 600 이 아니거나 링크면 거절 · 비었으면 없는 것 · 줄바꿈이 붙어도 된다', (t) => {
  const p = place(t);
  for (const empty of ['', '\n', ' \r\n']) { p.put(empty); assert.match(p.call('status', 'some').out, /없음/); }
  for (const text of [MARK, `${MARK}\n`, `${MARK}\r\n\n`]) { p.put(text); assert.match(p.call('status', 'some').out, /^열쇠 있음\n$/); }
  for (const mode of [0o644, 0o640, 0o604, 0o700]) { p.put(MARK, mode); const r = p.call('status', 'some'); assert.equal(r.code, 1); assert.match(r.out, new RegExp(`600 이 아니라 ${mode.toString(8)}`)); assert.ok(!r.out.includes('MARKER')); }
  p.put(`${MARK} x`); const two = p.call('status', 'some'); assert.equal(two.code, 1); assert.ok(!two.out.includes('MARKER'));
  fs.renameSync(p.file, `${p.file}.real`); fs.symlinkSync(`${p.file}.real`, p.file);
  assert.equal(p.call('status', 'some').code, 1);
});

test('이어 받기 · 모르는 앱 · 열쇠를 안 쓰는 앱 · 이상한 이름은 멈춘다', (t) => {
  const p = place(t);
  assert.match(p.call('set', 'some').out, /직접 쳐야/);
  for (const bad of ['no-key', 'nope', '../some-app', '']) { const r = p.call('status', bad); assert.equal(r.code, 1, bad); assert.match(r.out, /그런 앱이 없거나/); }
  assert.equal(p.call('run', 'some-app', 'A', 'node').code, 1); // 열쇠를 환경에 넣어 주는 동작은 없다
  assert.equal(fs.existsSync(path.dirname(p.file)), false);
});

// 열쇠를 쓰는 어댑터가 늘면 저절로 같이 돈다.
const APPS = path.join(ROOT, 'sim/apps'), recipes = fs.readdirSync(APPS).map((a) => [a, path.join(APPS, a, 'boot.json')]).filter(([, f]) => fs.existsSync(f)).map(([a, f]) => [a, JSON.parse(fs.readFileSync(f, 'utf8'))]).filter(([, r]) => JSON.stringify(r).includes('app-keys'));
// 열쇠 파일은 앱마다 제 이름의 것 하나만 쓴다. 남의 것을 같이 쓰는 앱은 표에 이름을 적은 하나뿐이고, 단계 · 칸 이름 · 자리가 모두 표대로여야 한다(M0-1219-DL).
const SHARED = JSON.parse(fs.readFileSync(path.join(ROOT, 'sim/verify/shared-keys.json'), 'utf8')).apps;
/** 한 단계의 환경에 파일의 자리만 넘기고, 열쇠는 안 넘기는지. 아니면 던진다. */
function checkKeyPlace(app, r) {
  const { $comment: _, ...rest } = r, all = JSON.stringify(rest), shared = Object.hasOwn(SHARED, app) ? SHARED[app] : null;
  const setOf = (s) => (s.by_hand ?? []).flatMap((n) => Object.entries(r.env[n])); // 사람이 켤 때만 주는 묶음
  const envOf = (s) => (Array.isArray(s.env) ? s.env.flatMap((n) => Object.entries(r.env[n])) : Object.entries(s.env ?? {})); // 이름 붙인 묶음도 푼다
  const takes = r.steps.flatMap((s) => envOf(s).filter(([, v]) => String(v).includes('app-keys')).map(([k, v]) => ({ k, v, s, hand: false })).concat(setOf(s).filter(([, v]) => String(v).includes('app-keys')).map(([k, v]) => ({ k, v, s, hand: true }))));
  assert.equal(takes.length, 1, `${app}: 한 단계만 받는다`);
  assert.ok(takes[0].s.serve, `${app}: 떠 있는 서버만 받는다`);
  assert.match(takes[0].k, /_KEY_FILE$/);
  assert.equal(takes[0].v, `\${HOME}/.config/curiocity/app-keys/${shared?.owner ?? '${app}'}`, `${app}: 남의 열쇠 자리`); // app-key.mjs 가 쓰는 자리
  assert.ok(takes[0].hand, `${app}: 사람이 켤 때만`);
  if (shared) assert.deepEqual([takes[0].s.name, takes[0].k], [shared.step, shared.name], `${app}: 표에 적은 단계와 칸`);
  assert.equal(all.split('app-keys').length - 1, 1, `${app}: 자리는 그 칸에만`);
  assert.deepEqual([...new Set(all.match(/\w*_KEY\b/g))].filter((k) => !shared?.made_up.includes(k)), [], `${app}: 열쇠 값을 넘기는 칸`);
  assert.doesNotMatch(all, /app-key\.mjs/);
}
test('열쇠를 쓰는 레시피: 한 단계의 환경에 파일의 자리만 넘기고, 열쇠는 안 넘긴다', () => {
  assert.ok(recipes.length);
  for (const [app, r] of recipes) checkKeyPlace(app, r);
  for (const [app, { owner }] of Object.entries(SHARED)) for (const id of [app, owner]) assert.ok(recipes.some(([a]) => a === id), `${id}: 안 쓰는 허락은 지운다`);
});

test('남의 열쇠 자리는 표에 적은 앱의 그 단계 · 그 칸만 된다', () => {
  assert.equal(Object.keys(SHARED).length, 1, '허락은 하나뿐');
  const [[app, { owner, group, step, name }]] = Object.entries(SHARED), recipe = recipes.find(([a]) => a === app)[1];
  const DIR = '${HOME}/.config/curiocity/app-keys/', place = DIR + owner;
  const own = (v, k = 'SOME_KEY_FILE') => ({ env: { key: { [k]: v } }, steps: [{ name: step, by_hand: ['key'], serve: ['x'] }] });
  const no = (id, r, why) => assert.throws(() => checkKeyPlace(id, r), { name: 'AssertionError' }, why);
  const change = (edit) => { const r = structuredClone(recipe); edit(r, r.env[group]); return r; };
  checkKeyPlace('some-app', own(DIR + '${app}'));
  no('some-app', own(place), '다른 앱');
  no('some-app', own(place, name), '다른 앱 · 같은 단계와 칸 이름');
  no('some-app', recipe, '같은 레시피를 다른 앱이');
  no(owner, recipe, '주인 이름으로도 이 레시피는 안 된다');
  no('toString', own(place), '표에 없는 이름');
  no(app, change((r, env) => { env[name] = `${DIR}some-app`; }), '또 다른 앱의 자리');
  no(app, change((r, env) => { delete env[name]; r.steps.find((s) => s.serve && s.name !== step).env.push('moved'); r.env.moved = { [name]: place }; }), '다른 단계');
  no(app, change((r) => { r.steps.find((s) => s.serve && s.name !== step).env.push(group); }), '같은 묶음을 다른 단계도');
  no(app, change((r) => { r.env.spare = { [name]: place }; }), '두 군데');
  no(app, change((r) => { const s = r.steps.find((x) => x.name === step); s.env.push(group); delete s.by_hand; }), '사람이 안 켜도 넘어감');
  no(app, change((r, env) => { delete env[name]; env.OTHER_KEY_FILE = place; }), '다른 칸');
  no(app, change((r, env) => { env.SOME_AI_KEY = 'x'; }), '열쇠 값');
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
