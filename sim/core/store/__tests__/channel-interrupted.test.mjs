// M2-1211-G B5: 채널 clone 에 중단된 rebase 가 남아 있어도 말풍선이 사라지지 않는다 ·
// 남의(이전 프로세스) 커밋을 버리지 않는다 · 프로세스 간 잠금으로 직렬화.
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync, spawn } from 'child_process';

const tmp = s => fs.mkdtempSync(path.join(os.tmpdir(), 'ch-intr-' + s + '-'));
const cleanEnv = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
const git = (args, cwd, ok = false) => {
  try { return execFileSync('git', ['-c', 'init.defaultBranch=main', '-c', 'user.name=T', '-c', 'user.email=t@t', ...args], { cwd, stdio: 'pipe', env: cleanEnv() }).toString().trim(); }
  catch (e) { if (ok) return null; throw e; }
};
const inRebase = d => fs.existsSync(path.join(d, '.git', 'rebase-merge')) || fs.existsSync(path.join(d, '.git', 'rebase-apply'));

let remote, mine, other, ch;

before(async () => {
  remote = tmp('remote'); mine = tmp('mine'); other = tmp('other');
  git(['init', '--bare'], remote);
  git(['clone', remote, other], os.tmpdir());
  fs.writeFileSync(path.join(other, 'README.md'), 'channel\n');
  git(['add', '.'], other); git(['commit', '-m', 'init'], other); git(['push', 'origin', 'HEAD:main'], other);
  git(['clone', remote, mine], os.tmpdir());
  git(['config', 'user.name', 'sim-air-bot'], mine); git(['config', 'user.email', 'b@t'], mine);
  process.env.SIM_CHANNEL_DIR = mine;
  process.env.SIM_CHANNEL_TEST = '1';
  process.env.SIM_CHANNEL_LOCK_WAIT_MS = '10000';
  ch = await import('../channel.mjs');
});

after(() => {
  for (const d of [remote, mine, other]) fs.rmSync(d, { recursive: true, force: true });
  for (const k of ['SIM_CHANNEL_DIR', 'SIM_CHANNEL_TEST', 'SIM_CHANNEL_LOCK_WAIT_MS']) delete process.env[k];
});

describe('B5 · 중단된 rebase 정리 후 커밋', () => {
  it('충돌로 멈춘 rebase 가 남아 있어도 말풍선·기존 커밋 보존 (리뷰 재현: 디스크 0 · 커밋 0 → 보존)', async () => {
    // mine: 미전송 커밋 X (README 수정) · other: 같은 줄 다른 수정 push → mine pull --rebase 충돌로 멈춤
    fs.writeFileSync(path.join(mine, 'README.md'), 'mine-X\n'); git(['commit', '-am', 'X: mine'], mine);
    fs.writeFileSync(path.join(other, 'README.md'), 'other-Y\n'); git(['commit', '-am', 'Y: other'], other); git(['push', 'origin', 'HEAD:main'], other);
    assert.equal(git(['pull', '--rebase', 'origin', 'main'], mine, true), null, 'rebase 충돌로 멈춰야 재현');
    assert.ok(inRebase(mine), '중단된 rebase 상태');

    const r = await ch.saveBubble({ screen: 'Sell', text: 'after-crash' });
    assert.ok(r.bubble_id, JSON.stringify(r));
    assert.equal(inRebase(mine), false, 'rebase 정리됨');
    const branch = git(['rev-parse', '--abbrev-ref', 'HEAD'], mine);
    assert.equal(branch, 'main', 'detached HEAD 아님');
    const log = git(['log', '--format=%s', 'main'], mine);
    assert.match(log, /X: mine/, '기존 미전송 커밋 X 보존');
    assert.match(log, new RegExp(`bubble: ${r.bubble_id}`), '말풍선 커밋이 브랜치에 있음');
    assert.ok(fs.existsSync(path.join(mine, 'bubbles', '_test', `${r.bubble_id}.json`)), '말풍선 파일 디스크에 존재');
    // push 는 X 충돌로 실패할 수 있음 — 실패면 pending 으로 남아야(로컬 보존)
    if (!r.pushed) assert.ok(Number(git(['rev-list', '--count', 'origin/main..main'], mine)) >= 2);
    assert.equal(inRebase(mine), false, 'push 시도 뒤에도 rebase 잔재 없음');
    // 이후 시험을 위해 X 를 정리 (원격과 맞춤)
    git(['fetch', 'origin'], mine); git(['reset', '-q', '--hard', 'origin/main'], mine);
  });

  it('중단된 rebase 중 detached HEAD 에 생긴 남의 커밋도 브랜치로 되살림 (--abort 로 버리지 않음)', async () => {
    // rebase --exec false → 첫 커밋 적용 후 멈춤(충돌 없는 중단) → detached HEAD 에 커밋 Z 추가
    fs.writeFileSync(path.join(mine, 'a.txt'), 'a\n'); git(['add', '.'], mine); git(['commit', '-m', 'A: local'], mine);
    git(['rebase', '--exec', 'false', 'HEAD~1'], mine, true);
    assert.ok(inRebase(mine), '중단된 rebase 상태');
    fs.mkdirSync(path.join(mine, 'bubbles', '_test'), { recursive: true });
    fs.writeFileSync(path.join(mine, 'bubbles', '_test', 'BB-orphan.json'), '{"text":"z"}\n');
    git(['add', '.'], mine); git(['commit', '-m', 'Z: orphan bubble'], mine);

    const r = await ch.saveBubble({ screen: 'Sell', text: 'next' });
    assert.ok(r.bubble_id);
    assert.equal(inRebase(mine), false);
    const log = git(['log', '--format=%s', 'main'], mine);
    assert.match(log, /Z: orphan bubble/, 'detached 커밋 Z 브랜치로 복원');
    assert.match(log, /A: local/);
    assert.ok(fs.existsSync(path.join(mine, 'bubbles', '_test', 'BB-orphan.json')));
    assert.equal(r.pushed, true, r.error);
    assert.match(git(['log', '--format=%s', 'main'], remote), /Z: orphan bubble/, '원격까지 전송');
  });
});

describe('B5 · 프로세스 간 잠금', () => {
  it('다른 살아 있는 프로세스가 잠금을 쥐면 풀릴 때까지 기다림', async () => {
    const lock = path.join(mine, '.git', 'sim-channel.lock');
    const holder = spawn('sleep', ['30']);
    fs.mkdirSync(lock); fs.writeFileSync(path.join(lock, 'pid'), String(holder.pid));
    setTimeout(() => fs.rmSync(lock, { recursive: true, force: true }), 800);
    const t0 = Date.now();
    let inside = 0;
    await ch.withChannelLock(async () => { inside = Date.now(); });
    holder.kill();
    assert.ok(inside - t0 >= 700, `대기해야 함 (${inside - t0}ms)`);
    assert.equal(fs.existsSync(lock), false, '끝나면 잠금 해제');
  });
  it('주인이 죽은 잠금은 회수', async () => {
    const lock = path.join(mine, '.git', 'sim-channel.lock');
    const dead = spawn('true'); await new Promise(r => dead.on('exit', r));
    fs.mkdirSync(lock); fs.writeFileSync(path.join(lock, 'pid'), String(dead.pid));
    const t0 = Date.now();
    await ch.withChannelLock(async () => {});
    assert.ok(Date.now() - t0 < 2000);
  });
  it('두 프로세스가 동시에 말풍선 저장 → 둘 다 브랜치에 · 잔재 없음', async () => {
    const mod = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'channel.mjs');
    const child = () => new Promise(res => {
      const p = spawn(process.execPath, ['-e', `import(${JSON.stringify(mod)}).then(async m=>{const r=await m.saveBubble({screen:'S',text:'p'});console.log(JSON.stringify(r))})`],
        { env: { ...cleanEnv(), SIM_CHANNEL_DIR: mine, SIM_CHANNEL_TEST: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
      let out = ''; p.stdout.on('data', d => out += d); p.on('close', () => res(JSON.parse(out.trim().split('\n').pop())));
    });
    const [a, b] = await Promise.all([child(), child()]);
    const log = git(['log', '--format=%s', 'main'], mine);
    assert.match(log, new RegExp(a.bubble_id)); assert.match(log, new RegExp(b.bubble_id));
    assert.equal(inRebase(mine), false);
    assert.equal(git(['status', '--porcelain'], mine), '');
  });
});
