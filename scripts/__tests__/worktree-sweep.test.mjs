// M2-1219-EL: 끝난 폴더 치우기 — 지어낸 임시 리포에서만 돈다(진짜 작업 폴더 · 네트워크 · launchd 안 씀).
// 실행: node --test scripts/__tests__/worktree-sweep.test.mjs
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { appendFileSync, chmodSync, existsSync, lutimesSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { noteDisk, sweep } from '../worktree-sweep.mjs';

const SCRIPT = join(import.meta.dirname, '..', 'worktree-sweep.mjs');
const tmps = [];
after(() => { for (const d of tmps) rmSync(d, { recursive: true, force: true }); });

const ENV = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' };
const g = (cwd, ...a) => execFileSync('git', a, { cwd, env: ENV, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();

/** 폴더 전체를 사흘 전 것으로 만든다 (git 기록 포함). */
function age(wt) {
  const old = Date.now() / 1000 - 72 * 3600;
  const walk = (p) => {
    for (const e of readdirSync(p, { withFileTypes: true })) { const c = join(p, e.name); if (e.isDirectory()) walk(c); lutimesSync(c, old, old); }
    lutimesSync(p, old, old);
  };
  walk(wt);
  walk(g(wt, 'rev-parse', '--absolute-git-dir'));
}

function world() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'wt-sweep-'))); tmps.push(dir);
  const root = join(dir, 'root'); const repo = join(root, 'app'); const bin = join(dir, 'bin');
  mkdirSync(root); mkdirSync(bin);
  g(dir, 'init', '-q', '--bare', '-b', 'main', 'acme/app.git');
  g(root, 'clone', '-q', join(dir, 'acme/app.git'), 'app');
  g(repo, 'checkout', '-q', '-b', 'main');
  writeFileSync(join(repo, 'a.txt'), '1\n');
  writeFileSync(join(repo, '.gitignore'), 'node_modules\nshots/\n.next/\n');
  g(repo, 'add', '.'); g(repo, 'commit', '-qm', 'init'); g(repo, 'push', '-q', 'origin', 'main');
  writeFileSync(join(dir, 'prs.json'), '[]');
  writeFileSync(join(bin, 'gh'), `#!/bin/sh\ncat "${join(dir, 'prs.json')}"\n`); chmodSync(join(bin, 'gh'), 0o755);
  let n = 0;
  /** 치워도 되는 폴더 하나. change 로 조건 하나를 어긋낸다. */
  const wt = (change = () => {}, { push = true, old = true } = {}) => {
    const id = `M9-0101-${String.fromCharCode(65 + n++)}`; const path = join(root, 'wts', id);
    g(repo, 'worktree', 'add', '-q', '-b', id, path, 'main');
    writeFileSync(join(path, 'work.txt'), id); g(path, 'add', '.'); g(path, 'commit', '-qm', id);
    if (push) g(path, 'push', '-q', 'origin', id);
    mkdirSync(join(path, 'node_modules')); writeFileSync(join(path, 'node_modules', 'x.js'), '');
    change(path, id);
    if (old) age(path);
    return path;
  };
  const prs = (l) => writeFileSync(join(dir, 'prs.json'), JSON.stringify(l));
  const withPath = async (fn, path = `${bin}:${process.env.PATH}`) => { const p = process.env.PATH; process.env.PATH = path; try { return await fn(); } finally { process.env.PATH = p; } };
  const go = (opt = {}) => withPath(() => sweep({ roots: [root], ...opt }));
  const cli = (...a) => spawnSync(process.execPath, [SCRIPT, '--root', root, ...a], { env: { ...process.env, PATH: `${bin}:${process.env.PATH}` }, encoding: 'utf8' });
  return { dir, root, repo, bin, wt, prs, go, cli, withPath };
}
const whyOf = (r, p) => r.kept.find((k) => k.path === p)?.why;

test('조건이 하나씩 어긋난 폴더는 --apply 로도 모두 남고, 다 맞는 폴더만 지워진다', async () => {
  const w = world();
  const good = w.wt();
  const cases = {
    '고친 파일': [w.wt((p) => writeFileSync(join(p, 'a.txt'), '2\n')), /고친 파일/],
    '안 올린 파일': [w.wt((p) => writeFileSync(join(p, 'new.txt'), 'x')), /안 올린 파일/],
    '숨은 파일': [w.wt((p) => { mkdirSync(join(p, 'shots')); writeFileSync(join(p, 'shots', '1.png'), 'x'); }), /숨은 파일.*shots/],
    'GitHub 에 없는 커밋': [w.wt(undefined, { push: false }), /GitHub 에서 못 찾은 커밋/],
    '열린 PR': [w.wt((p, id) => w.prs([{ number: 7, headRefName: id, headRefOid: g(p, 'rev-parse', 'HEAD') }])), /열린 PR #7/],
    '이틀 안에 씀': [w.wt(undefined, { old: false }), /이틀 안에 씀/],
    '쓰는 프로세스': [w.wt(), /쓰는 프로세스/],
    '빌려주는 폴더': [w.wt(), /빌려주는 폴더/],
    '커밋에 넣다 만 파일': [w.wt((p) => { writeFileSync(join(p, 'a.txt'), '3\n'); g(p, 'add', 'a.txt'); }), /고친 파일/],
    'git 이 안 보게 한 파일': [w.wt((p) => { g(p, 'update-index', '--skip-worktree', 'a.txt'); writeFileSync(join(p, 'a.txt'), '4\n'); }), /안 보게 표시/],
    '잠근 폴더': [w.wt((p) => g(w.repo, 'worktree', 'lock', p)), /잠가 둔/],
  };
  const borrower = w.wt((p) => { rmSync(join(p, 'node_modules'), { recursive: true }); symlinkSync(join(cases['빌려주는 폴더'][0], 'node_modules'), join(p, 'node_modules')); });
  const proc = spawn('sleep', ['120'], { cwd: cases['쓰는 프로세스'][0], stdio: 'ignore' });
  try {
    const count = await w.go();
    assert.deepEqual(count.picked.map((p) => p.path), [good, borrower].sort());
    for (const [name, [p, re]] of Object.entries(cases)) assert.match(whyOf(count, p) ?? '(골라짐)', re, name);
    assert.ok(existsSync(good), '세기는 지우지 않는다');

    const r = await w.go({ apply: true });
    assert.deepEqual(r.removed.map((p) => p.path).sort(), [good, borrower].sort());
    assert.ok(!existsSync(good));
    for (const [name, [p]] of Object.entries(cases)) assert.ok(existsSync(join(p, 'work.txt')), name);
    assert.ok(existsSync(join(cases['빌려주는 폴더'][0], 'node_modules', 'x.js')), '바로가기 폴더를 지워도 가리키던 부품은 남는다');
    assert.ok(existsSync(join(w.repo, 'a.txt')), '본체는 남는다');
  } finally { proc.kill(); }
});

test('부품 폴더 안 · @이름 아래 · 폴더 자체를 가리키는 바로가기도 빌려주는 것으로 본다', async () => {
  const w = world();
  const lenders = [w.wt(), w.wt(), w.wt()];
  const nm = join(w.root, 'other', 'node_modules'); mkdirSync(join(nm, '@s'), { recursive: true });
  symlinkSync(join(lenders[0], 'node_modules'), join(nm, 'pkg'));
  symlinkSync(lenders[1], join(nm, '@s', 'pkg'));
  symlinkSync(lenders[2], join(w.root, 'current'));
  const r = await w.go();
  for (const p of lenders) assert.match(whyOf(r, p) ?? '(골라짐)', /빌려주는 폴더/);
});

test('확인한 뒤 지우기 직전에 생긴 것: 다시 확인에서 걸리고, 그 뒤에 생긴 것은 git 이 거절한다', async () => {
  const w = world();
  const [newFile, hidden, commit, late] = [w.wt(), w.wt(), w.wt(), w.wt()];
  const r = await w.go({ apply: true, hooks: {
    beforeRecheck(p) {
      if (p === newFile) writeFileSync(join(p, 'late.txt'), 'x');
      if (p === hidden) { mkdirSync(join(p, 'shots')); writeFileSync(join(p, 'shots', 'a.png'), 'x'); }
      if (p === commit) { writeFileSync(join(p, 'work.txt'), 'more'); g(p, 'commit', '-qam', 'late'); }
    },
    beforeRemove(p) { if (p === late) writeFileSync(join(p, 'late.txt'), 'x'); },
  } });
  assert.deepEqual(r.removed, []);
  for (const p of [newFile, hidden, commit]) assert.match(whyOf(r, p), /지우기 직전에 바뀜/);
  assert.match(whyOf(r, late), /git 이 거절/);
  assert.equal(readFileSync(join(late, 'late.txt'), 'utf8'), 'x');
  assert.ok(existsSync(join(hidden, 'shots', 'a.png')));
});

test('숨은 파일이 git 설정으로 가려져 있어도 찾는다', async () => {
  const w = world();
  g(w.repo, 'config', 'status.showUntrackedFiles', 'no');
  const p = w.wt((d) => writeFileSync(join(d, 'new.txt'), 'x'));
  assert.match(whyOf(await w.go({ apply: true }), p), /안 올린 파일/);
});

test('확인하지 못하면 남긴다: GitHub · 프로세스 목록 · 못 읽는 폴더', async () => {
  const w = world();
  const p = w.wt();
  writeFileSync(join(w.bin, 'gh'), '#!/bin/sh\nexit 1\n');
  const noGh = await w.go({ apply: true });
  assert.match(whyOf(noGh, p), /GitHub 에 못 물어봄/); assert.equal(noGh.problems.length, 1);
  w.prs([]); writeFileSync(join(w.bin, 'gh'), '#!/bin/sh\necho "[]"\n');
  writeFileSync(join(w.bin, 'lsof'), '#!/bin/sh\nexit 1\n'); chmodSync(join(w.bin, 'lsof'), 0o755);
  assert.match(whyOf(await w.go({ apply: true }), p), /프로세스를 못 읽음/);
  rmSync(join(w.bin, 'lsof'));
  const shut = join(w.root, 'shut'); mkdirSync(shut); chmodSync(shut, 0);
  try { assert.match(whyOf(await w.go({ apply: true }), p), /바로가기를 다 못 봄/); } finally { chmodSync(shut, 0o755); }
  assert.deepEqual((await w.go()).picked.map((x) => x.path), [p]);
});

test('일감 이름이 아닌 상주 폴더는 고르지 않는다', async () => {
  const w = world();
  const p = join(w.root, 'wts', 'hub-m9');
  g(w.repo, 'worktree', 'add', '-q', '--detach', p, 'main'); age(p);
  assert.match(whyOf(await w.go({ apply: true }), p), /일감 폴더가 아님/);
});

test('명령줄: 기본은 세기만 · 모르는 인자는 멈춤 · --apply 만 지움', () => {
  const w = world();
  const p = w.wt();
  const count = w.cli();
  assert.equal(count.status, 0, count.stderr);
  assert.match(count.stdout, /세기만 함 · 치울 수 있는 폴더 1개.*지운 것 0/); assert.ok(existsSync(p));
  assert.equal(w.cli('--aply').status, 1); assert.equal(w.cli('--disk', '--apply').status, 1); assert.ok(existsSync(p));
  const apply = w.cli('--apply');
  assert.equal(apply.status, 0, apply.stdout + apply.stderr); assert.match(apply.stdout, /지움 1개/); assert.ok(!existsSync(p));
});

test('지우는 길은 git worktree remove 하나뿐이고 --force 가 없다 · 하루 한 번 틀은 세기만', () => {
  const src = readFileSync(SCRIPT, 'utf8');
  assert.ok(!/--force|'-f'|\brm(Sync|dir|dirSync)?\b|unlink|rename(Sync)?\(/.test(src), '다른 지우기 길이 있음');
  assert.equal(src.match(/'worktree', 'remove'/g).length, 1);
  const plist = (n) => readFileSync(join(SCRIPT, '..', 'launchd', `com.curiocity.${n}.plist`), 'utf8');
  assert.doesNotMatch(plist('worktree-sweep'), /--apply/); assert.doesNotMatch(plist('disk-watch'), /--apply/);
  assert.match(plist('disk-watch'), /<string>--disk<\/string>/);
});

test('설치 스크립트: 인자 없이는 아무것도 안 함 · apply 를 골라야만 --apply 가 붙음', () => {
  const home = realpathSync(mkdtempSync(join(tmpdir(), 'wt-sweep-home-'))); tmps.push(home);
  const bin = join(home, 'bin'); mkdirSync(bin);
  writeFileSync(join(bin, 'launchctl'), `#!/bin/sh\necho "$@" >> "${home}/calls"\n`); chmodSync(join(bin, 'launchctl'), 0o755);
  mkdirSync(join(home, '.peer-watch-relay/scripts'), { recursive: true }); writeFileSync(join(home, '.peer-watch-relay/scripts/worktree-sweep.mjs'), '');
  const sh = (...a) => spawnSync('bash', [join(SCRIPT, '..', 'worktree-sweep-install.sh'), ...a], { env: { HOME: home, PATH: `${bin}:/usr/bin:/bin` }, encoding: 'utf8' });
  const plist = join(home, 'Library/LaunchAgents/com.curiocity.worktree-sweep.plist');
  assert.equal(sh().status, 1); assert.ok(!existsSync(join(home, 'calls'))); assert.ok(!existsSync(plist));
  assert.equal(sh('count').status, 0); assert.doesNotMatch(readFileSync(plist, 'utf8'), /--apply|__HOME__/);
  assert.equal(sh('apply').status, 0); assert.match(readFileSync(plist, 'utf8'), /<string>--apply<\/string>/);
  assert.equal(sh('disk').status, 0);
  assert.equal(sh('off').status, 0); assert.ok(!existsSync(plist)); assert.ok(!existsSync(plist.replace('worktree-sweep', 'disk-watch')));
});

test('디스크 여유: 15GB 아래일 때만 한 줄, 돌아오면 한 번 고쳐 씀, 다른 파일은 안 건드림', async () => {
  const w = world();
  const file = join(w.repo, 'disk-low.json'); const read = () => JSON.parse(readFileSync(file, 'utf8'));
  assert.equal(await noteDisk({ statusWt: w.repo, free: 15 }), 'ok'); assert.ok(!existsSync(file));
  appendFileSync(join(w.repo, 'a.txt'), 'runner\n');
  assert.equal(await noteDisk({ statusWt: w.repo, free: 14.96 }), 'low');
  assert.equal(readFileSync(file, 'utf8').trim().split('\n').length, 1); assert.equal(read().low, true);
  assert.equal(g(w.repo, 'diff', '--cached', '--name-only'), 'disk-low.json');
  assert.equal(await noteDisk({ statusWt: w.repo, free: 40 }), 'recovered'); assert.equal(read().low, false);
  assert.equal(await noteDisk({ statusWt: w.repo, free: 40 }), 'ok');
  await assert.rejects(noteDisk({ statusWt: join(w.dir, 'none'), free: 1 }), /허브 상태 폴더 없음/);
});
