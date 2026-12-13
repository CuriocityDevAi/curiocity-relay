// M3-1212-C — 말풍선 첨부가 채널 저장소에 저장되고, 저장소 밖 파일은 못 읽는다.
// 실행: node --test sim/core/build/__tests__/bubble-attachments.test.mjs
import { it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-att-'));
const bare = path.join(tmp, 'bare.git');
const git = (cwd, ...a) => execFileSync('git', a, { cwd, encoding: 'utf8' });
let channel;

before(async () => {
  Object.assign(process.env, {
    SIM_CHANNEL_REPO: bare, SIM_CHANNEL_DIR: path.join(tmp, 'clone'),
    GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t',
  });
  delete process.env.SIM_CHANNEL_TEST;
  git(tmp, 'init', '-q', '--bare', '-b', 'main', bare);
  const seed = path.join(tmp, 'seed');
  git(tmp, 'clone', '-q', bare, seed);
  git(seed, 'commit', '-q', '--allow-empty', '-m', 'init');
  git(seed, 'push', '-q', 'origin', 'HEAD:main');
  channel = await import('../../store/channel.mjs');
});
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

it('첨부와 함께 저장 → 원격까지 올라가고 목록에서 다시 읽힌다 · 폴더 밖은 거부', async () => {
  const up = path.join(tmp, 'up');
  fs.writeFileSync(up, 'PIC');
  const r = await channel.saveBubble({ at: '2026-12-12T00:00:00Z', text: '첨부' }, [
    { name: '../../사진 1.png', type: 'image/png', path: up }, { name: '../../사진 1.png', type: 'image/png', path: up },
  ]);
  assert.equal(r.pushed, true);
  const [b] = channel.listBubbles();
  assert.deepEqual(b.attachments.map((a) => a.file), ['1-사진_1.png', '2-사진_1.png']);
  assert.equal(fs.readFileSync(channel.bubbleFilePath(b.id, b.attachments[0].file), 'utf8'), 'PIC');
  const pushed = git(bare, '-c', 'core.quotepath=off', 'ls-tree', '-r', '--name-only', 'main');
  assert.match(pushed, new RegExp(`bubbles/files/${b.id}/1-사진_1\\.png`));

  assert.equal(channel.bubbleFilePath(b.id, '../../' + b.id + '.json'), null);
  assert.equal(channel.bubbleFilePath('../files', 'x'), null);
  assert.equal(channel.bubbleFilePath(b.id, '없음.png'), null);
});
