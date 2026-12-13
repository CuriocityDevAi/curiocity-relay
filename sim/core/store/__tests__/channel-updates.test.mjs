// M3-1213-T — 채널에 새로 올라온 것 받아 오기(pullLatest) · 화면별 저장(changeChannel).
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ch-updates-'));
const remote = path.join(dir, 'remote'), mine = path.join(dir, 'mine'), oke = path.join(dir, 'oke');
const git = (cwd, ...args) => execFileSync('git', ['-c', 'init.defaultBranch=main', '-c', 'user.name=T', '-c', 'user.email=t@t', ...args], { cwd, stdio: 'pipe' }).toString().trim();
const okeAdds = (rel, text) => {
  git(oke, 'pull', '-q', '--rebase', 'origin', 'main');
  fs.mkdirSync(path.dirname(path.join(oke, rel)), { recursive: true });
  fs.writeFileSync(path.join(oke, rel), text);
  git(oke, 'add', '-A'); git(oke, 'commit', '-qm', rel); git(oke, 'push', '-q', 'origin', 'HEAD:main');
};
const remoteFiles = () => git(remote, 'ls-tree', '-r', '--name-only', 'main').split('\n');
let ch;

before(async () => {
  fs.mkdirSync(remote); git(remote, 'init', '-q', '--bare');
  for (const d of [oke, mine]) git(dir, 'clone', '-q', remote, d);
  fs.writeFileSync(path.join(oke, 'README.md'), 'x'); git(oke, 'add', '-A'); git(oke, 'commit', '-qm', 'first'); git(oke, 'push', '-q', 'origin', 'HEAD:main');
  git(mine, 'pull', '-q', 'origin', 'main');
  git(mine, 'config', 'user.name', 'T'); git(mine, 'config', 'user.email', 't@t');
  Object.assign(process.env, { SIM_CHANNEL_DIR: mine, SIM_CHANNEL: 'on' });
  delete process.env.SIM_CHANNEL_TEST;
  ch = await import('../channel.mjs');
});
after(() => fs.rmSync(dir, { recursive: true, force: true }));

describe('pullLatest', () => {
  it('저장하지 않아도 오케가 올린 파일이 온다 · 판(head)이 바뀐다 · 새것이 없으면 그대로', async () => {
    const a = await ch.pullLatest();
    okeAdds('replies/BB-1/1.json', '{"n":1}');
    const b = await ch.pullLatest(), c = await ch.pullLatest();
    assert.equal(a.ok && b.ok && c.ok, true);
    assert.notEqual(a.head, b.head);
    assert.equal(b.head, c.head);
    assert.deepEqual(ch.readJson(ch.channelFile('replies', 'BB-1', '1.json')), { n: 1 });
  });

  it('받은 커밋을 "못 올린 기록"으로 세지 않는다', async () => {
    okeAdds('replies/BB-1/2.json', '{"n":2}');
    await ch.pullLatest();
    assert.deepEqual(await ch.flushPending(), { flushed: 0, pending: 0, pushed: false });
  });

  it('저장하는 중에 여러 번 받아 와도 양쪽 다 남고 저장은 한 번에 올라간다', async () => {
    const jobs = [];
    for (let i = 0; i < 6; i++) {
      okeAdds(`replies/BB-2/${i}.json`, String(i));
      jobs.push(ch.saveBubble({ text: 'b' + i, at: new Date().toISOString() }), ch.pullLatest(), ch.pullLatest());
    }
    const done = await Promise.all(jobs);
    const saved = done.filter((r) => 'bubble_id' in r);
    assert.deepEqual(saved.map((r) => r.pushed), saved.map(() => true), JSON.stringify(saved));
    const files = remoteFiles();
    for (const s of saved) assert.ok(files.includes(`bubbles/${s.bubble_id}.json`));
    await ch.pullLatest();
    for (let i = 0; i < 6; i++) assert.ok(fs.existsSync(path.join(mine, `replies/BB-2/${i}.json`)));
    assert.equal(git(mine, 'status', '--porcelain'), '');
  });

  it('못 올린 우리 기록이 있어도 받아 오고, 우리 기록은 남아 다음에 올라간다', async () => {
    git(mine, 'remote', 'set-url', '--push', 'origin', path.join(dir, 'nowhere'));
    const s = await ch.saveBubble({ text: '못 올림', at: new Date().toISOString() });
    assert.equal(s.pushed, false);
    okeAdds('replies/BB-3/1.json', '1');
    assert.equal((await ch.pullLatest()).ok, true);
    assert.ok(fs.existsSync(path.join(mine, 'replies/BB-3/1.json')));
    assert.ok(fs.existsSync(path.join(mine, `bubbles/${s.bubble_id}.json`)));
    git(mine, 'remote', 'set-url', '--push', 'origin', remote);
    assert.equal((await ch.flushPending()).flushed, 1);
    assert.ok(remoteFiles().includes(`bubbles/${s.bubble_id}.json`));
  });

  it('네트워크가 막히면 실패라고만 하고, 지금 있는 것은 그대로', async () => {
    const was = (await ch.pullLatest()).head;
    git(mine, 'remote', 'set-url', 'origin', path.join(dir, 'nowhere'));
    const r = await ch.pullLatest();
    git(mine, 'remote', 'set-url', 'origin', remote);
    assert.equal(r.ok, false);
    assert.equal(r.head, was);
  });

  it('같은 파일이 부딪히면 우리 기록을 버리지 않고 원래대로 돌아온다', async () => {
    git(mine, 'remote', 'set-url', '--push', 'origin', path.join(dir, 'nowhere'));
    await ch.changeChannel('mine', () => { fs.mkdirSync(ch.channelFile('picks'), { recursive: true }); fs.writeFileSync(ch.channelFile('picks', 'x.json'), 'mine'); return [ch.channelRel('picks', 'x.json')]; });
    okeAdds('picks/x.json', 'oke');
    const r = await ch.pullLatest();
    git(mine, 'remote', 'set-url', '--push', 'origin', remote);
    assert.equal(r.ok, false);
    assert.equal(fs.readFileSync(path.join(mine, 'picks/x.json'), 'utf8'), 'mine');
    assert.equal(fs.existsSync(path.join(mine, '.git/rebase-merge')), false);
    git(mine, 'reset', '-q', '--hard', 'origin/main');
  });
});

describe('changeChannel', () => {
  it('쓰기 · 지우기가 커밋 1개씩으로 올라가고, 안 하기로 하면 아무것도 안 남는다', async () => {
    const rel = ch.channelRel('verdicts', 'BB-1-1.json'), abs = ch.channelFile('verdicts', 'BB-1-1.json');
    const w = await ch.changeChannel('verdict', () => { fs.mkdirSync(path.dirname(abs), { recursive: true }); fs.writeFileSync(abs, '{}'); return [rel]; });
    assert.deepEqual(w, { ok: true, pushed: true });
    assert.ok(remoteFiles().includes('verdicts/BB-1-1.json'));
    const d = await ch.changeChannel('지움', () => { fs.rmSync(abs); return [rel]; });
    assert.equal(d.ok && d.pushed, true);
    assert.ok(!remoteFiles().includes('verdicts/BB-1-1.json'));
    const was = git(mine, 'rev-parse', 'HEAD');
    assert.deepEqual(await ch.changeChannel('안 함', () => ({ refuse: '이미 있음' })), { ok: false, pushed: false, error: '이미 있음' });
    assert.equal(git(mine, 'rev-parse', 'HEAD'), was);
  });
});
