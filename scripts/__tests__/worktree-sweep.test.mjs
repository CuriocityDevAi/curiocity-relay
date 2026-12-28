// M2-1219-EL: 끝난 폴더 치우기 — 지어낸 임시 리포에서만 돈다(진짜 작업 폴더 · 네트워크 · launchd 안 씀).
// 실행: node --test scripts/__tests__/worktree-sweep.test.mjs
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { appendFileSync, chmodSync, existsSync, lutimesSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { MAX_PER_DAY, noteDisk, removedLog, sweep } from '../worktree-sweep.mjs';

const SCRIPT = join(import.meta.dirname, '..', 'worktree-sweep.mjs');
const tmps = [];
after(() => { for (const d of tmps) rmSync(d, { recursive: true, force: true }); });

const ENV = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' };
const g = (cwd, ...a) => execFileSync('git', a, { cwd, env: ENV, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();

/** 폴더 전체를 hours 시간 전(기본 사흘) 것으로 만든다 (git 기록 포함). */
function age(wt, hours = 72) {
  const old = Date.now() / 1000 - hours * 3600;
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
  writeFileSync(join(repo, '.gitignore'), 'node_modules\nshots/\n.next/\nsim/verify/approved/*.spec.mjs\n');
  mkdirSync(join(repo, 'sim/verify/approved'), { recursive: true }); writeFileSync(join(repo, 'sim/verify/approved/.gitkeep'), '');
  g(repo, 'add', '.'); g(repo, 'commit', '-qm', 'init'); g(repo, 'push', '-q', 'origin', 'main');
  writeFileSync(join(dir, 'prs.json'), '[]');
  writeFileSync(join(bin, 'gh'), `#!/bin/sh\ncase "$*" in *"--state closed"*) cat "${join(dir, 'closed.json')}";; *) cat "${join(dir, 'prs.json')}";; esac\n`); chmodSync(join(bin, 'gh'), 0o755);
  writeFileSync(join(dir, 'closed.json'), '[]');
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
  const claims = join(dir, 'claims'); mkdirSync(claims);
  const claim = (id, state) => writeFileSync(join(claims, `${id}.json`), JSON.stringify({ id, state }));
  const go = (opt = {}) => withPath(() => sweep({ roots: [root], claimsDir: claims, ...opt }));
  const home = join(dir, 'home'); mkdirSync(home); // 지운 목록 · 허브 상태가 진짜 홈에 쓰이지 않게
  const cli = (...a) => spawnSync(process.execPath, [SCRIPT, '--root', root, ...a], { env: { ...process.env, HOME: home, PATH: `${bin}:${process.env.PATH}` }, encoding: 'utf8' });
  return { dir, home, root, repo, bin, wt, prs, claims, claim, go, cli, withPath };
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

test('바로가기 훑기는 작은 덩어리로 나뉘고, 나뉘어도 깊은 바로가기를 찾는다', async () => {
  const w = world(); const lender = w.wt(); for (let i = 0; i < 14; i++) w.wt();
  const deep = join(w.root, 'pile', 'one', 'a', 'b'); mkdirSync(deep, { recursive: true }); symlinkSync(lender, join(deep, 'to'));
  const seen = join(w.dir, 'finds');
  writeFileSync(join(w.bin, 'find'), `#!/bin/sh\ncase "$*" in *"-type l"*) echo "$*" >> "${seen}";; esac\nexec /usr/bin/find "$@"\n`); chmodSync(join(w.bin, 'find'), 0o755);
  assert.match(whyOf(await w.go(), lender) ?? '(골라짐)', /빌려주는 폴더/);
  const most = Math.max(...readFileSync(seen, 'utf8').trim().split('\n').map((l) => l.split(' -type l')[0].split(' ').length));
  assert.ok(most <= 10, `한 번에 ${most}곳`);
  assert.ok(!readFileSync(seen, 'utf8').split(/\s/).includes(join(w.root, 'wts')), '일감 폴더 모음을 통째로 훑음');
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

test('PR 이 끝난 폴더는 두 시간만 조용하면 치운다 · 그 밖은 그대로 이틀', async () => {
  const w = world(); const closed = []; const open = [];
  const at = (hours, { pr = true, state = 'MERGED', claim = 'done', more = false, reopened = false, bundled = false } = {}) => {
    const p = w.wt((d, id) => {
      if (claim) w.claim(id, claim);
      const entry = { number: 9, state, headRefName: id, headRefOid: g(d, 'rev-parse', 'HEAD') };
      if (pr) closed.push(entry);
      if (reopened) open.push(entry);
      if (bundled) { // 이 커밋 위에 쌓인 묶음 PR 이 아직 열려 있다
        const top = g(d, 'commit-tree', 'HEAD^{tree}', '-p', 'HEAD', '-m', 'bundle'); g(d, 'push', '-q', 'origin', `${top}:refs/heads/bundle-${id.slice(-1)}`);
        open.push({ number: 10, headRefName: `bundle-${id.slice(-1)}`, headRefOid: top });
      }
      if (more) { writeFileSync(join(d, 'work.txt'), 'more'); g(d, 'commit', '-qam', 'more'); g(d, 'push', '-q', 'origin', id); }
    }, { old: false });
    age(p, hours); return p;
  };
  const done = at(3); const bundled = at(3, { bundled: true }); const bundledNoPr = at(72, { pr: false, bundled: true }); const fresh = at(1); const noPr = at(3, { pr: false }); const more = at(3, { more: true }); const reopened = at(3, { reopened: true });
  // 도는 허브의 폴더 · 닫혔지만 묶음에 안 들어간 가지 (#441 리뷰: 고치기 전에는 지워졌다)
  const running = at(3, { claim: 'started' }); const runningBundled = at(3, { claim: 'started', bundled: true }); const blocked = at(3, { claim: 'blocked' });
  const noClaim = at(3, { claim: null }); const badClaim = at(3); writeFileSync(join(w.claims, `${basename(badClaim)}.json`), '{"state":"do');
  const shut = at(3, { state: 'CLOSED' }); const shutBundled = at(3, { state: 'CLOSED', bundled: true }); const restarted = at(3);
  w.prs(open); writeFileSync(join(w.dir, 'closed.json'), JSON.stringify(closed));
  const gh = readFileSync(join(w.bin, 'gh'), 'utf8');
  writeFileSync(join(w.bin, 'gh'), gh.replace('case', 'case "$*" in *"--state closed"*) exit 1;; esac\ncase'));
  const blind = await w.go();
  assert.match(whyOf(blind, done) ?? '(골라짐)', /이틀 안에 씀/, '끝난 PR 을 못 물어보면 이틀');
  assert.match(whyOf(blind, bundled) ?? '(골라짐)', /열린 PR 의 커밋/);
  assert.match(blind.problems.join(), /끝난 PR 목록을 못 받음/); assert.equal(blind.problems.length, 1);
  writeFileSync(join(w.bin, 'gh'), gh.replace('case', `echo "$*" >> "${join(w.dir, 'asked')}"\ncase`));
  const r = await w.go({ apply: true, hooks: { beforeRecheck(p) { if (p === restarted) w.claim(basename(p), 'started'); } } });
  for (const [name, p, re] of [['도는 허브', running, /이틀 안에 씀/], ['도는 허브 · 열린 묶음', runningBundled, /열린 PR 의 커밋/], ['막힌 일감', blocked, /이틀 안에 씀/], ['기록 없음', noClaim, /이틀 안에 씀/], ['깨진 기록', badClaim, /이틀 안에 씀/],
    ['닫힘 · 묶음에 없음', shut, /이틀 안에 씀/], ['지우기 직전에 다시 돎', restarted, /직전에 바뀜: 이틀 안에 씀/]]) { assert.match(whyOf(r, p) ?? '(지워짐)', re, name); assert.ok(existsSync(p), name); }
  assert.equal(readFileSync(join(w.dir, 'asked'), 'utf8').split('--state closed').length - 1, 1, '끝난 PR 목록은 한 번만 받는다');
  assert.deepEqual(r.removed.map((p) => p.path), [done, bundled, shutBundled], '자기 PR 이 끝났으면 묶음 PR 이 열려 있어도 끝난 폴더');
  assert.match(whyOf(r, bundledNoPr), /열린 PR 의 커밋/);
  assert.match(whyOf(r, fresh), /두 시간 안에 씀/);
  assert.match(whyOf(r, noPr), /이틀 안에 씀/);
  assert.match(whyOf(r, more), /이틀 안에 씀/, 'PR 이 끝난 뒤 커밋을 더 올린 폴더');
  assert.match(whyOf(r, reopened), /열린 PR/);
});

test('명령줄: 일감 기록은 러너 폴더의 status/claims 에서 읽는다', () => {
  const w = world(); const p = w.wt(undefined, { old: false }); age(p, 3);
  writeFileSync(join(w.dir, 'closed.json'), JSON.stringify([{ state: 'MERGED', headRefOid: g(p, 'rev-parse', 'HEAD') }]));
  const dir = join(w.home, 'projects', 'curiocity-relay', 'status', 'claims'); mkdirSync(dir, { recursive: true });
  for (const [state, n] of [['started', 0], ['done', 1]]) {
    writeFileSync(join(dir, `${basename(p)}.json`), JSON.stringify({ state }));
    assert.match(w.cli().stdout, new RegExp(`치울 수 있는 폴더 ${n}개`), state);
  }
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

// 고치기 전에는 세 경우 모두 폴더가 지워졌다 (#423 리뷰)
for (const [cmd, partial, re] of [
  ['find', 'echo "find: x: No such file or directory" >&2', /바로가기를 다 못 봄/],
  ['lsof', 'printf "p$PPID\\nn/\\n"', /프로세스를 못 읽음/],
]) test(`확인이 중간에 끊기면 남긴다: ${cmd}`, async () => {
  const w = world(); const p = w.wt();
  // 바로가기 훑기(-type l)와 lsof 만 끊는다. 다른 find 는 그대로 돈다
  writeFileSync(join(w.bin, cmd), `#!/bin/sh\ncase "$*" in *"-type l"*|*-Fpn*) ${partial}; kill -TERM $$;; esac\nexec /usr/bin/${cmd} "$@"\n`); chmodSync(join(w.bin, cmd), 0o755);
  const r = await w.go({ apply: true });
  assert.match(whyOf(r, p) ?? '(지워짐)', re); assert.ok(existsSync(p));
});

test('자동 실행 파일을 하나라도 못 읽으면 남긴다', async () => {
  const w = world(); const p = w.wt();
  const agents = join(w.dir, 'home/Library/LaunchAgents'); mkdirSync(agents, { recursive: true });
  const plist = join(agents, 'x.plist'); writeFileSync(plist, `<string>${p}/run.sh</string>`); chmodSync(plist, 0);
  const home = process.env.HOME; process.env.HOME = join(w.dir, 'home');
  try {
    assert.match(whyOf(await w.go({ apply: true }), p) ?? '(지워짐)', /자동 실행 목록을 못 읽음/); assert.ok(existsSync(p));
    chmodSync(plist, 0o644);
    assert.match(whyOf(await w.go({ apply: true }), p), /자동 실행이 이 폴더를 씀/);
  } finally { process.env.HOME = home; }
});

test('가지 없이 만든 커밋이 폴더 기록에만 있으면 남긴다 · 로컬 가지 기록에 남는 것은 괜찮다', async () => {
  const w = world();
  const commit = (p, m) => { writeFileSync(join(p, 'work.txt'), m); g(p, 'commit', '-qam', m); };
  const lone = w.wt((p, id) => { g(p, 'checkout', '-q', '--detach'); commit(p, 'lone'); g(p, 'checkout', '-q', id); });
  const amended = w.wt((p) => { commit(p, 'again'); g(p, 'reset', '-q', '--hard', 'HEAD~1'); });
  const r = await w.go({ apply: true });
  assert.match(whyOf(r, lone) ?? '(지워짐)', /가지 없는 커밋/);
  assert.deepEqual(r.removed.map((x) => x.path), [amended]);
});

const spec = (p, name = 'a', text = `// ${name}`) => writeFileSync(join(p, `sim/verify/approved/${name}.spec.mjs`), text);
const keptFile = (keepRoot, p, name = 'a') => join(keepRoot, basename(p), `${name}.spec.mjs`);

test('승인 대본: 기본은 남김 · 고르면 담고 확인한 뒤에만 지움 · 세기는 담지 않음', async () => {
  const w = world(); const keepRoot = join(w.dir, 'kept');
  const p = w.wt((d) => { spec(d, 'a'); spec(d, 'b'); });
  const other = w.wt((d) => { spec(d); mkdirSync(join(d, 'shots')); writeFileSync(join(d, 'shots/1.png'), 'x'); });
  assert.match(whyOf(await w.go({ apply: true }), p), /숨은 파일.*approved/);
  const count = await w.go({ keepRoot });
  assert.deepEqual(count.picked.map((x) => [x.path, x.approved]), [[p, 2]]); assert.ok(!existsSync(keepRoot));
  const r = await w.go({ apply: true, keepRoot });
  assert.deepEqual(r.removed.map((x) => x.path), [p]); assert.ok(!existsSync(p));
  for (const n of ['a', 'b']) assert.equal(readFileSync(keptFile(keepRoot, p, n), 'utf8'), `// ${n}`);
  assert.match(whyOf(r, other), /숨은 파일.*shots/, '대본 말고 다른 숨은 파일이 있으면 남는다');
});

test('승인 대본: 담기가 반만 되거나 확인이 안 맞으면 남기고, 있던 것은 덮어쓰지 않는다', async () => {
  const w = world(); const keepRoot = join(w.dir, 'kept');
  const mk = () => w.wt((d) => { spec(d, 'a', 'whole script'); spec(d, 'b'); });
  const [half, shut, changed, added, linked, self] = [mk(), mk(), mk(), mk(), mk(), mk()];
  for (const p of [half, shut, linked]) mkdirSync(join(keepRoot, basename(p)), { recursive: true });
  writeFileSync(keptFile(keepRoot, half), 'whole');                                    // 지난번에 반만 담김
  chmodSync(join(keepRoot, basename(shut)), 0o555);                                    // 담을 수 없음
  symlinkSync(join(linked, 'sim/verify/approved/a.spec.mjs'), keptFile(keepRoot, linked)); // 보관본이 원본을 가리킴
  symlinkSync(join(self, 'sim/verify/approved'), join(keepRoot, basename(self)));      // 보관 자리가 그 폴더 자신
  try {
    const r = await w.go({ apply: true, keepRoot, hooks: { afterKeep(p) {
      if (p === changed) spec(p, 'a', 'changed after copy');
      if (p === added) spec(p, 'late');
      age(p);                                                                          // '이틀 안에 씀' 이 먼저 걸리지 않게 — 해시 비교만 본다
    } } });
    assert.deepEqual(r.removed, []);
    for (const p of [half, shut, changed, added, linked, self]) assert.equal(existsSync(join(p, 'sim/verify/approved/a.spec.mjs')), true);
    assert.match(whyOf(r, half), /다른 내용/); assert.equal(readFileSync(keptFile(keepRoot, half), 'utf8'), 'whole');
    assert.match(whyOf(r, shut), /EACCES/);
    assert.match(whyOf(r, changed), /다른 내용/); assert.match(whyOf(r, added), /보관되지 않음.*late/);
    assert.match(whyOf(r, linked), /보통 파일이 아님/); assert.match(whyOf(r, self), /보관 자리가 작업 폴더 안/);
  } finally { chmodSync(join(keepRoot, basename(shut)), 0o755); }
});

test('명령줄 --keep-approved: 보관 자리는 ~/.hub-runner/kept-approved', () => {
  const w = world(); const p = w.wt((d) => spec(d));
  const { home } = w; const cli = (...a) => w.cli('--keep-approved', ...a);
  assert.match(cli().stdout, /승인 대본을 담는 폴더 1개.*대본 1개/); assert.ok(existsSync(p)); assert.ok(!existsSync(join(home, '.hub-runner')));
  assert.match(cli('--apply').stdout, /지움 1개/); assert.ok(!existsSync(p));
  assert.equal(readFileSync(keptFile(join(home, '.hub-runner/kept-approved'), p), 'utf8'), '// a');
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
  const args = (p) => JSON.parse(execFileSync('plutil', ['-extract', 'ProgramArguments', 'json', '-o', '-', p]).toString()).slice(2);
  assert.deepEqual(args(plist), ['--apply', '--keep-approved', '--report']);
  assert.match(sh('status').stdout, /worktree-sweep: 켜짐 \(지우기 · 승인 대본 보관\)/);
  assert.equal(sh('count').status, 0); assert.deepEqual(args(plist), []); assert.match(sh('status').stdout, /worktree-sweep: 켜짐 \(지우지 않음\)/);
  assert.equal(sh('disk').status, 0); assert.deepEqual(args(plist.replace('worktree-sweep', 'disk-watch')), ['--disk']);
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

const readLog = (file) => readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l));

test('하루 한도: 넘는 것은 남기고 다음 날 지움 · 같은 날 다시 돌려도 합쳐서 센다', async () => {
  const w = world(); const ps = [w.wt(), w.wt(), w.wt()];
  const r = await w.go({ apply: true, max: 2 });
  assert.equal(r.removed.length, 2); assert.deepEqual(r.left.map((p) => p.path), [ps[2]]); assert.ok(existsSync(ps[2]));
  const file = join(w.home, '.hub-runner/worktree-sweep-removed.ndjson');
  const fill = (now) => { const l = removedLog(file, now); for (let i = 0; i < MAX_PER_DAY; i++) l.record({ state: 'removing', path: `/x/${i}` }); };
  fill(() => new Date());
  assert.match(w.cli('--apply').stdout, /지움 0개.*다음 날로 1개/); assert.ok(existsSync(ps[2]));
  removedLog(file).record({ state: 'kept', path: '/x/0' }); // git 이 거절한 것은 지운 수에서 뺀다
  assert.equal(await removedLog(file).today(), MAX_PER_DAY - 1);
  assert.equal(await removedLog(file, () => new Date(Date.now() + 26 * 3600_000)).today(), 0, '날이 바뀌면 다시 0');
  assert.match(w.cli('--apply').stdout, /지움 1개/); assert.ok(!existsSync(ps[2]));
});

test('지운 목록: 지우기 전에 적고, 그 줄로 되살릴 수 있다 · 못 적으면 남긴다', async () => {
  const w = world(); const [p, late] = [w.wt(), w.wt()]; const file = join(w.dir, 'removed.ndjson');
  const [head, lateHead] = [g(p, 'rev-parse', 'HEAD'), g(late, 'rev-parse', 'HEAD')];
  const none = await w.go({ apply: true, record: () => { throw new Error('자리 없음'); } });
  assert.equal(none.removed.length, 0); assert.match(whyOf(none, p), /지운 목록에 못 적음/); assert.ok(existsSync(p) && existsSync(late));
  await w.go({ apply: true, record: removedLog(file).record, hooks: { beforeRemove(x) {
    assert.ok(readLog(file).some((l) => l.path === x), '지우기 전에 이미 적혀 있다');
    if (x === late) writeFileSync(join(x, 'late.txt'), 'x');
  } } });
  const log = readLog(file);
  assert.deepEqual(log.map((l) => [l.state, l.path, l.head, l.branch]), [['removing', p, head, basename(p)], ['removing', late, lateHead, basename(late)], ['kept', late, lateHead, basename(late)]]);
  assert.ok(!existsSync(p) && existsSync(late)); assert.equal(await removedLog(file).today(), 1);
  g(log[0].repo, 'worktree', 'add', '-q', log[0].path, log[0].branch); assert.equal(g(p, 'rev-parse', 'HEAD'), head);
});

test('지운 목록을 못 읽으면 아무것도 안 지우고, 멈췄다는 한 줄을 남긴다', () => {
  const w = world(); const p = w.wt();
  mkdirSync(join(w.home, '.hub-runner/worktree-sweep-removed.ndjson'), { recursive: true }); // 폴더라서 못 읽는다
  const r = w.cli('--apply', '--report', '--status-wt', w.repo);
  assert.notEqual(r.status, 0); assert.ok(existsSync(p));
  const s = JSON.parse(readFileSync(join(w.repo, 'worktree-sweep.json'), 'utf8')); assert.equal(s.ok, false); assert.match(s.msg, /도중에 멈춤/);
});

test('날마다의 결과 한 줄: 치운 수 · GB · 까닭을 허브 상태에 싣고 경로는 넣지 않는다', () => {
  const w = world(); const p = w.wt(); w.wt((x) => writeFileSync(join(x, 'new.txt'), 'x'));
  assert.equal(w.cli('--apply').status, 0); assert.ok(!existsSync(join(w.repo, 'worktree-sweep.json')), '--report 없이는 안 쓴다');
  const p2 = w.wt((x) => { mkdirSync(join(x, 'sim/verify/approved'), { recursive: true }); writeFileSync(join(x, 'sim/verify/approved/a.spec.mjs'), '// a'); });
  const r = w.cli('--apply', '--keep-approved', '--report', '--status-wt', w.repo);
  assert.equal(r.status, 0, r.stdout + r.stderr); assert.ok(!existsSync(p) && !existsSync(p2));
  assert.equal(readFileSync(join(w.home, '.hub-runner/kept-approved', basename(p2), 'a.spec.mjs'), 'utf8'), '// a');
  const text = readFileSync(join(w.repo, 'worktree-sweep.json'), 'utf8'); const s = JSON.parse(text);
  assert.equal(text.trim().split('\n').length, 1); assert.equal(s.ok, true); assert.equal(s.removed, 1);
  assert.match(s.msg, /지움 1개 · 어림 .*GB.*남긴 까닭: 안 올린 파일 있음 1/); assert.ok(!text.includes(w.dir));
  assert.equal(g(w.repo, 'diff', '--cached', '--name-only'), 'worktree-sweep.json');
});
