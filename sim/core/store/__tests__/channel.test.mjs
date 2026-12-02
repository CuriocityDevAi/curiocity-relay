// REQ 2 (M1-1202-I): fail-closed — push 실패 시 pushed:false+error · 재시도 성공 → pushed:true · 유실 0
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';

// ── 헬퍼 ──────────────────────────────────────────────────────────────────
function tmpDir(suffix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'ch-test-' + suffix + '-'));
}

function git(args, cwd) {
  return execFileSync('git', ['-c', 'init.defaultBranch=main', ...args], {
    cwd,
    stdio: ['pipe', 'pipe', 'pipe'],
  }).toString().trim();
}

function gitSafe(args, cwd) {
  try { return git(args, cwd); } catch { return ''; }
}

const RECORD = { text: '테스트 말풍선', step_id: '1', path_id: 'p1' };

// ── 단일 모듈 로드 (ESM 캐시 우회 없이 한 번만 임포트) ───────────────────
let saveBubble;
let remoteDir;
let channelDir;

before(async () => {
  remoteDir = tmpDir('remote');
  channelDir = tmpDir('channel');

  // bare 원격 생성 · clone
  fs.mkdirSync(remoteDir, { recursive: true });
  git(['init', '--bare'], remoteDir);
  execFileSync('git', ['-c', 'init.defaultBranch=main', 'clone', remoteDir, channelDir], { stdio: 'pipe' });
  git(['config', 'user.email', 'test@test.com'], channelDir);
  git(['config', 'user.name', 'Test'], channelDir);

  process.env.SIM_CHANNEL_DIR = channelDir;
  process.env.SIM_CHANNEL = 'on';
  process.env.SIM_CHANNEL_TEST = '1';

  ({ saveBubble } = await import('../channel.mjs'));
});

after(() => {
  fs.rmSync(remoteDir, { recursive: true, force: true });
  fs.rmSync(channelDir, { recursive: true, force: true });
  delete process.env.SIM_CHANNEL_DIR;
  delete process.env.SIM_CHANNEL;
  delete process.env.SIM_CHANNEL_TEST;
});

// ── 1. push 성공 ─────────────────────────────────────────────────────────
describe('push 성공', () => {
  it('pushed:true + bubble_id 반환', async () => {
    const r = await saveBubble(RECORD);
    assert.ok(r.pushed, `pushed:true 여야 함 (got: ${JSON.stringify(r)})`);
    assert.ok(r.bubble_id, 'bubble_id 있어야 함');
    assert.equal(r.error, undefined, 'error 없어야 함');
  });

  it('버블 파일이 채널 저장소에 존재 (유실 0)', async () => {
    const r = await saveBubble({ ...RECORD, text: '두 번째 버블' });
    const bubbleFile = path.join(channelDir, 'bubbles', '_test', r.bubble_id + '.json');
    assert.ok(fs.existsSync(bubbleFile), '버블 파일 존재해야 함');
    const data = JSON.parse(fs.readFileSync(bubbleFile, 'utf8'));
    assert.equal(data.text, '두 번째 버블');
  });
});

// ── 2. push 실패 (fail-closed) ────────────────────────────────────────────
describe('push 실패 (fail-closed)', () => {
  before(() => {
    git(['remote', 'set-url', 'origin', '/nonexistent/broken'], channelDir);
  });

  after(() => {
    git(['remote', 'set-url', 'origin', remoteDir], channelDir);
  });

  it('pushed:false + error 반환', async () => {
    const r = await saveBubble({ ...RECORD, text: '실패 버블' });
    assert.equal(r.pushed, false, `pushed:false 여야 함 (got: ${JSON.stringify(r)})`);
    assert.ok(r.error, 'error 메시지 있어야 함');
  });

  it('push 실패해도 버블 파일 로컬에 존재 (유실 0)', async () => {
    const r = await saveBubble({ ...RECORD, text: '실패 버블 2' });
    assert.equal(r.pushed, false);
    const bubbleFile = path.join(channelDir, 'bubbles', '_test', r.bubble_id + '.json');
    assert.ok(fs.existsSync(bubbleFile), '로컬 버블 파일 존재해야 함 (유실 0)');
  });
});

// ── 3. 재시도: push 실패 후 복구 → 성공 ──────────────────────────────────
describe('재시도: push 실패 후 복구', () => {
  it('복구 후 pushed:true, 이전 커밋도 함께 push', async () => {
    // 실패 유도
    git(['remote', 'set-url', 'origin', '/nonexistent/broken'], channelDir);
    const r1 = await saveBubble({ ...RECORD, text: '재시도 첫 번째 (실패)' });
    assert.equal(r1.pushed, false, '첫 시도 실패해야 함');

    // 복구
    git(['remote', 'set-url', 'origin', remoteDir], channelDir);
    const r2 = await saveBubble({ ...RECORD, text: '재시도 두 번째 (성공)' });
    assert.ok(r2.pushed, `재시도 성공해야 함 (got: ${JSON.stringify(r2)})`);
    assert.equal(r2.error, undefined);

    // 원격에 두 버블 모두 존재 확인
    const verifyDir = tmpDir('verify');
    execFileSync('git', ['clone', remoteDir, verifyDir], { stdio: 'pipe' });
    const files = fs.readdirSync(path.join(verifyDir, 'bubbles', '_test')).filter(f => f.endsWith('.json'));
    assert.ok(files.length >= 2, `원격에 버블 2개 이상 있어야 함 (got: ${files.length})`);
    fs.rmSync(verifyDir, { recursive: true, force: true });
  });
});
