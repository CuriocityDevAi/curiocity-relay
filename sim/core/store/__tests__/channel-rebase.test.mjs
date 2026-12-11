// M2-1211-F (계획 S4): 두 작성자(Air 상시 서버 · MBP 로컬)가 같은 채널에 쓸 때
// push 전 pull --rebase 로 non-fast-forward 없이 저장되는지.
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';

const tmp = s => fs.mkdtempSync(path.join(os.tmpdir(), 'ch-rebase-' + s + '-'));
// 테스트 쪽 git 은 GIT_AUTHOR_* env 를 빼고 실행(다른 작성자 흉내 · repo-local user.name 사용).
const cleanEnv = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
const git = (args, cwd) => execFileSync('git', ['-c', 'init.defaultBranch=main', ...args], { cwd, stdio: 'pipe', env: cleanEnv() }).toString().trim();

let remote, mine, other, saveBubble;

before(async () => {
  remote = tmp('remote'); mine = tmp('mine'); other = tmp('other');
  git(['init', '--bare'], remote);
  // 원격에 초기 커밋 1개
  git(['clone', remote, other], os.tmpdir());
  for (const d of [other]) { git(['config', 'user.email', 'o@t'], d); git(['config', 'user.name', 'Other'], d); }
  fs.writeFileSync(path.join(other, 'README.md'), 'channel\n');
  git(['add', '.'], other); git(['commit', '-m', 'init'], other); git(['push', 'origin', 'HEAD:main'], other);
  git(['clone', remote, mine], os.tmpdir());
  // 작성자는 env 로 (Air launchd 와 같은 방식 · repo-local user.name 없음)
  process.env.GIT_AUTHOR_NAME = 'sim-air-bot'; process.env.GIT_AUTHOR_EMAIL = 'sim-air-bot@curiocity.local';
  process.env.GIT_COMMITTER_NAME = 'sim-air-bot'; process.env.GIT_COMMITTER_EMAIL = 'sim-air-bot@curiocity.local';
  process.env.SIM_CHANNEL_DIR = mine;
  process.env.SIM_CHANNEL_TEST = '1';
  ({ saveBubble } = await import('../channel.mjs'));
});

after(() => {
  for (const d of [remote, mine, other]) fs.rmSync(d, { recursive: true, force: true });
  for (const k of ['GIT_AUTHOR_NAME', 'GIT_AUTHOR_EMAIL', 'GIT_COMMITTER_NAME', 'GIT_COMMITTER_EMAIL', 'SIM_CHANNEL_DIR', 'SIM_CHANNEL_TEST']) delete process.env[k];
});

describe('channel push 전 pull --rebase', () => {
  it('다른 작성자가 먼저 push 해도 내 말풍선이 pushed:true', async () => {
    // other(=MBP) 가 먼저 말풍선 1건 push → mine 은 뒤처짐
    fs.mkdirSync(path.join(other, 'bubbles', '_test'), { recursive: true });
    fs.writeFileSync(path.join(other, 'bubbles', '_test', 'BB-other.json'), '{"text":"mbp"}\n');
    git(['add', '.'], other); git(['commit', '-m', 'bubble: BB-other'], other); git(['push', 'origin', 'HEAD:main'], other);

    const r = await saveBubble({ screen: 'Sell', text: 'air' });
    assert.equal(r.pushed, true, `push 실패: ${r.error ?? ''}`);
    const log = git(['log', '--format=%an|%s', 'main'], remote).split('\n');
    assert.ok(log.some(l => l.startsWith('Other|bubble: BB-other')), '다른 작성자 커밋 보존');
    assert.ok(log.some(l => l.startsWith('sim-air-bot|')), 'env 작성자(sim-air-bot) 로 커밋');
    assert.equal(log.length, 3, '선형 이력 (merge 커밋 없음)');
  });

  it('원격이 같으면 pull 은 아무 것도 안 하고 push 성공', async () => {
    const r = await saveBubble({ screen: 'Sell', text: 'air-2' });
    assert.equal(r.pushed, true);
  });
});
