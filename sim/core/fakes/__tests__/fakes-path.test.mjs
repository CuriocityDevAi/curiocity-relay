// M3-1219-B · U10 · 장치 판정 = 실제 파일 경로 × 지금 떠 있는 프로세스. 진짜 node 프로세스를 띄워 본다(호스트는 .invalid).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startFakes } from '../hub.mjs';
import { etimeSec, listProcesses, judgeRuntimes, realScript, unguardedRuntimes } from '../processes.mjs';
import { manifest } from './fixtures/manifest.mjs';

const PRELOAD = fileURLToPath(new URL('../guard-preload.mjs', import.meta.url));
const HOST = 'wa-probe.sim-real.invalid';
// 뜨면 막을 호스트로 한 번 나가 보고 결과를 찍은 뒤 살아 있는다. 인자: title=제목 바꾸기 · worker=장치 없는 일꾼을 하나 더 띄움
const APP = `import { fork } from 'node:child_process';
const a = process.argv.slice(2);
if (a.includes('title')) process.title = 'my app';
if (a.includes('worker')) await new Promise((r) => fork(process.argv[1], [], { execArgv: [], env: { PATH: process.env.PATH }, stdio: ['ignore', 'ignore', 'ignore', 'ipc'] }).once('message', r));
let out; try { await fetch('https://${HOST}/x'); out = 'sent'; } catch (e) { out = e.name === 'LeakBlocked' ? 'blocked' : 'open'; }
process.on('disconnect', () => process.exit(0));
process.send?.('up'); console.log('READY ' + out); setInterval(() => {}, 1000);`;

function makeRoot(t, files = ['app/server.mjs', 'other/server.mjs']) {
  const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'sim fakes-'))); // 빈칸 든 경로
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const f of files) { fs.mkdirSync(path.join(root, path.dirname(f)), { recursive: true }); fs.writeFileSync(path.join(root, f), APP); }
  return root;
}
const node = (process_) => ({ runtime: 'node', process: process_ });
const withRuntimes = (fake_runtimes) => ({ ...manifest, fake_runtimes });

/** 앱들을 진짜로 띄운 채 판정. apps = [{ file, guard, args, cwd }] · 결과 { v, outs } */
async function live(t, root, declared, apps) {
  const hub = await startFakes({ manifest: withRuntimes(declared), root });
  const children = [];
  try {
    const outs = [];
    for (const a of apps) {
      const child = spawn(process.execPath, [...(a.guard ? ['--import', PRELOAD] : []), a.file, ...(a.args || [])], { cwd: path.join(root, a.cwd || '.'), env: { PATH: process.env.PATH, ...(a.guard ? hub.env : {}) }, stdio: ['ignore', 'pipe', 'pipe'] });
      children.push(child);
      outs.push(await new Promise((resolve, reject) => {
        let s = '';
        let err = '';
        const timer = setTimeout(() => reject(new Error(`앱이 뜨지 않았다 ${err}`)), 20000);
        child.stderr.on('data', (c) => { err += c; });
        child.stdout.on('data', (c) => { s += c; const m = /READY (\w+)/.exec(s); if (m) { clearTimeout(timer); resolve(m[1]); } });
        child.once('exit', (code) => { clearTimeout(timer); reject(new Error(`앱이 끝났다 ${code} ${err}`)); });
      }));
    }
    return { v: hub.verdict(), outs, pids: children.map((c) => c.pid) };
  } finally {
    await Promise.all(children.map((c) => new Promise((r) => { if (c.exitCode != null || c.signalCode) return r(); c.removeAllListeners('exit'); c.once('exit', r); c.kill('SIGKILL'); })));
    await hub.close();
  }
}
const gaps = (v) => v.missing.map((m) => `${m.process}: ${m.why.split(':')[0]}`);

test('리뷰 재현: 이름만 같은 other/server.mjs 에 붙은 장치로 app/server.mjs 가 초록이 되지 않는다', async (t) => {
  const { v, outs, pids } = await live(t, makeRoot(t), [node('app/server.mjs')], [{ file: 'app/server.mjs' }, { file: 'other/server.mjs', guard: true }]);
  assert.deepEqual(outs, ['open', 'blocked']);
  assert.equal(v.unguarded, true);
  assert.deepEqual(v.missing.map((m) => [m.process, m.why, m.pids]), [['app/server.mjs', '장치 없이 떠 있다', [pids[0]]]]);
});

test('폴더만 다른 같은 이름 둘 선언: 둘 다 붙어야 빠진 것 0', async (t) => {
  const root = makeRoot(t);
  const both = [node('app/server.mjs'), node('other/server.mjs')];
  const ok = await live(t, root, both, [{ file: 'app/server.mjs', guard: true }, { file: 'server.mjs', cwd: 'other', guard: true }]);
  assert.deepEqual([ok.outs, ok.v.unguarded, ok.v.missing], [['blocked', 'blocked'], false, []]);
  const one = await live(t, root, both, [{ file: 'app/server.mjs', guard: true }, { file: 'server.mjs', cwd: 'other' }]);
  assert.deepEqual(gaps(one.v), ['other/server.mjs: 장치 없이 떠 있다']);
  const off = await live(t, root, both, [{ file: 'app/server.mjs', guard: true }]);
  assert.deepEqual(gaps(off.v), ['other/server.mjs: 장치가 붙어 떠 있는 프로세스가 없다']);
});

test('심볼릭 링크로 띄워도 · 링크로 선언해도 같은 파일로 본다', async (t) => {
  const root = makeRoot(t);
  fs.symlinkSync('app/server.mjs', path.join(root, 'run.mjs'));
  const ok = await live(t, root, [node('app/server.mjs')], [{ file: 'run.mjs', guard: true }]);
  assert.deepEqual([ok.v.unguarded, ok.v.missing], [false, []]);
  const bare = await live(t, root, [node('./run.mjs')], [{ file: 'app/server.mjs', guard: true }, { file: 'run.mjs' }]);
  assert.deepEqual(bare.v.missing.map((m) => m.pids), [[bare.pids[1]]]);
  // 링크가 다른 프로그램을 가리키면 이름이 같아도 다르다
  fs.mkdirSync(path.join(root, 'ln'));
  fs.symlinkSync('../other/server.mjs', path.join(root, 'ln/server.mjs'));
  const wrong = await live(t, root, [node('app/server.mjs')], [{ file: 'ln/server.mjs', guard: true }]);
  assert.deepEqual(gaps(wrong.v), ['app/server.mjs: 장치가 붙어 떠 있는 프로세스가 없다']);
});

test('일꾼 둘 중 하나만 · 부모만 붙고 자식 일꾼은 안 붙음 → 빨강 / 둘 다 붙으면 초록', async (t) => {
  const root = makeRoot(t);
  const d = [node('app/server.mjs')];
  const half = await live(t, root, d, [{ file: 'app/server.mjs', guard: true }, { file: 'app/server.mjs' }]);
  assert.deepEqual(half.v.missing.map((m) => m.pids), [[half.pids[1]]]);
  const child = await live(t, root, d, [{ file: 'app/server.mjs', guard: true, args: ['worker'] }]);
  assert.deepEqual([gaps(child.v), child.v.missing[0]?.pids.length], [['app/server.mjs: 장치 없이 떠 있다'], 1]);
  const all = await live(t, root, d, [{ file: 'app/server.mjs', guard: true }, { file: 'app/server.mjs', guard: true, args: ['title'] }]);
  assert.deepEqual([all.v.unguarded, all.v.missing], [false, []]);
});

test('제목을 바꿔 무엇을 돌리는지 안 보이면 초록이 아니라 모름', async (t) => {
  const r = await live(t, makeRoot(t), [node('app/server.mjs')], [{ file: 'app/server.mjs', guard: true }, { file: 'app/server.mjs', args: ['title'] }]);
  assert.deepEqual(r.v.missing.map((m) => [m.why.split(':')[0], m.pids]), [['모름', [r.pids[1]]]]);
});

test('떠 있는 목록을 못 읽으면 모름(빨강)', async (t) => {
  const root = makeRoot(t);
  const hub = await startFakes({ manifest: withRuntimes([node('app/server.mjs')]), root, listProcesses: () => null });
  try {
    hub.attachGuard(node('app/server.mjs'));
    const v = hub.verdict();
    assert.equal(v.red, true);
    assert.match(v.reasons.join(), /모름: 떠 있는 프로세스 목록/);
  } finally { await hub.close(); }
});

test('선언 없음 → 장치가 붙어도 빨강', async (t) => {
  for (const none of [undefined, []]) {
    // 토큰이 필요 없는 가짜만 있을 때(토큰이 필요하면 아예 안 뜬다 · fakes-credentials)
    const hub = await startFakes({ manifest: { ...withRuntimes(none), fakes: manifest.fakes.slice(1) } });
    try { assert.deepEqual(hub.verdict().reasons, ['어느 실행기인지 모름(fake_runtimes 선언 없음)']); } finally { await hub.close(); }
  }
});

test('선언 모양: 이름만 · 전체 경로 · .. · 없는 파일 · 링크로 겹침 · wrangler 를 node 앱으로 → 띄우지 않는다', async (t) => {
  const root = makeRoot(t, ['app/server.mjs', 'server.mjs', 'node_modules/wrangler/bin/wrangler.js', 'node_modules/.pnpm/wrangler@3/node_modules/wrangler/wrangler-dist/cli.js']);
  fs.mkdirSync(path.join(root, 'node_modules/.bin'));
  fs.writeFileSync(path.join(root, 'node_modules/.bin/wrangler'), '#!/bin/sh\n');
  fs.symlinkSync('../node_modules/wrangler/bin/wrangler.js', path.join(root, 'app/tool.js'));
  fs.symlinkSync('server.mjs', path.join(root, 'app/link.mjs'));
  const tool = /workerd 를 띄우는 도구/;
  for (const [bad, why] of [
    [[node('server.mjs')], /경로로 적을 것/],
    [[{ runtime: 'workerd', process: 'agent' }], /경로로 적을 것/],
    [[node(path.join(root, 'app/server.mjs'))], /상대 경로/],
    [[node('app/../app/server.mjs')], /상대 경로/],
    [[node('app/none.mjs')], /아래에 없다/],
    [[node('app/server.mjs'), node('app/link.mjs')], /두 번/],
    [[node('node_modules/wrangler/bin/wrangler.js')], tool],
    [[node('node_modules/.bin/wrangler')], tool],
    [[node('app/tool.js')], tool],
    [[node('node_modules/.pnpm/wrangler@3/node_modules/wrangler/wrangler-dist/cli.js')], tool],
    [['workerd'], /runtime\(undefined\) 를 모른다/],
    [[{ runtime: 'deno', process: 'app/server.mjs' }], /를 모른다/],
    [[{ runtime: 'node' }], /가 없다/],
    ['workerd', /배열이 아니다/],
  ]) {
    await assert.rejects(startFakes({ manifest: withRuntimes(bad), root }).then((hub) => hub.close()), why, JSON.stringify(bad));
  }
  await assert.rejects(startFakes({ manifest: withRuntimes([node('app/server.mjs')]) }).then((hub) => hub.close()), /리포 뿌리/);
  await (await startFakes({ manifest: withRuntimes([node('./server.mjs')]), root })).close();
});

test('workerd: 장치를 만든 프로세스가 바로 띄운 것만 막힌 것 · wrangler 아래 것 · 모르는 것은 빨강(목록 흉내)', () => {
  const root = '/r';
  const W = { runtime: 'workerd', process: 'w/index.ts', file: '/r/w/index.ts' };
  const N = { runtime: 'node', process: 'app/server.mjs', file: '/r/app/server.mjs' };
  const proc = (pid, ppid, exe, argText, cwd = '/r') => ({ pid, ppid, startedAt: 0, exe, cwd, args: null, argText });
  const ME = process.pid;
  const me = proc(ME, 1, '/bin/node', 'node /x/hub.mjs', '/x');
  const wrangler = proc(50, ME, '/bin/node', 'node /r/node_modules/wrangler/bin/wrangler.js dev');
  const wd = (pid, ppid, cwd) => proc(pid, ppid, '/r/node_modules/workerd/bin/workerd', 'workerd serve -', cwd);
  const g = (o, pid) => ({ runtime: o.runtime, process: o.file, pid, at: 1e12 });
  const why = (runtimes, guards, list) => unguardedRuntimes({ runtimes, guards, list, roots: [root] }).map((m) => [m.process, m.why.split(':')[0], m.pids]);
  const BARE = '장치 없이 떠 있다';
  const NONE = '장치가 붙어 떠 있는 프로세스가 없다';
  assert.deepEqual(why([W], [g(W, ME)], [me, wd(60, ME)]), []);
  assert.deepEqual(why([W], [g(W, ME)], [me]), [[W.process, NONE, []]], '장치만 만들고 workerd 를 안 띄움');
  assert.deepEqual(why([W], [{ ...g(W, 50), runtime: 'node' }], [me, wrangler, wd(60, 50)]), [[W.process, BARE, [60]]], 'wrangler dev + preload');
  assert.deepEqual(why([W], [g(W, ME)], [me, wd(60, ME), wrangler, wd(61, 50, '/else')]), [[W.process, BARE, [61]]], 'Miniflare 와 wrangler dev 같이');
  assert.deepEqual(why([W], [g(W, ME)], [me, wd(60, ME), wd(61, ME)]), [[W.process, BARE, [61]]], '장치 하나에 workerd 둘');
  assert.deepEqual(why([W], [g(W, ME)], [me, wd(60, ME), wd(61, 1, '/else')]), [], '다른 리포의 workerd 는 상관없다');
  assert.deepEqual(why([W], [g(W, ME)], [me, wd(60, ME), wd(61, 1, null)]), [[W.process, '모름', [61]]]);
  assert.deepEqual(why([W], [{ ...g(W, ME), process: '/r/other/index.ts' }], [me, wd(60, ME)]), [[W.process, NONE, []]], '다른 워커의 장치');
  const app = proc(70, 1, '/bin/node', 'node app/server.mjs');
  assert.deepEqual(why([N, W], [g(N, 70), g(W, ME)], [me, app, wd(60, ME)]), []);
  assert.deepEqual(why([N, W], [g(N, 70)], [me, app]), [[W.process, NONE, []]]);
  // 알림을 낸 프로세스가 끝나고 같은 pid 를 나중에 뜬 프로세스가 물려받음
  assert.deepEqual(why([N], [{ ...g(N, 70), at: 1000 }], [me, { ...app, startedAt: 60000, argText: 'node /none/x.mjs' }]), [[N.process, '모름', [70]]]);
  assert.deepEqual(why([N], [g(N, 70)], [me, app, proc(71, 1, '/bin/node', 'npm run dev')]), [], 'npm 은 앱이 아니다');
});

test('막 끝나는 중이라 잠깐 안 읽힌 프로세스는 다시 읽어 가린다 · 계속 안 읽히면 모름', () => {
  const N = { runtime: 'node', process: 'app/server.mjs', file: '/r/app/server.mjs' };
  const p = (pid, argText, cwd = '/r') => ({ pid, ppid: 1, startedAt: 0, exe: '/bin/node', cwd, args: null, argText });
  const app = p(70, 'node app/server.mjs');
  const gone = p(71, '(node)', null);
  const judge = (...lists) => { let n = 0; const out = judgeRuntimes({ runtimes: [N], guards: [{ runtime: 'node', process: N.file, pid: 70, at: 1 }], roots: ['/r'], waitMs: 1, read: () => lists[Math.min(n++, lists.length - 1)] }); return [out.map((m) => [m.why.split(':')[0], m.pids]), n]; };
  assert.deepEqual(judge([app, gone], [app]), [[], 2]);
  assert.deepEqual(judge([app, gone]), [[['모름', [71]]], 2]);
  assert.deepEqual(judge([app, gone], [app, p(72, 'node app/server.mjs')]), [[['장치 없이 떠 있다', [72]]], 2]);
  let pid = 100;
  assert.equal(judgeRuntimes({ runtimes: [N], guards: [], roots: ['/r'], waitMs: 1, read: () => [p(pid++, '(node)', null)] })[0].unread, true);
});

test('목록 읽기: 나 자신이 실제 실행 파일 · 자리와 함께 보인다 · etime', () => {
  const me = listProcesses().find((p) => p.pid === process.pid);
  assert.equal(me.exe, fs.realpathSync(process.execPath));
  assert.equal(me.cwd, fs.realpathSync(process.cwd()));
  assert.ok(Math.abs(me.startedAt - (Date.now() - process.uptime() * 1000)) < 3000);
  assert.deepEqual(['00:02', '01:02:03', '05-19:09:15', 'x'].map(etimeSec), [2, 3723, 500955, null]);
  assert.equal(realScript('../fakes-path.test', path.dirname(fileURLToPath(import.meta.url)) + '/fixtures'), null);
});
