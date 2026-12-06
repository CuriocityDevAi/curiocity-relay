// M0-1207-D: flushPending — 시작 시 대기 기록 재전송 단위 테스트
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';

function tmpDir(suffix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'ch-flush-' + suffix + '-'));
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

const TRACE = [
  { n: 1, app: 'anchor', kind: 'click', testid: 'btn-new-order', screen: 'Sell', name: '새 주문' },
];
const SPEC_CONTENT = '// test spec\n';
const APPROVAL_ENTRY = { at: '2026-12-07T00:00:00Z', kind: 'final', code: {} };

let flushPending;
let savePath;
let remoteDir;
let channelDir;

before(async () => {
  remoteDir = tmpDir('remote');
  channelDir = tmpDir('channel');

  git(['init', '--bare'], remoteDir);
  execFileSync('git', ['-c', 'init.defaultBranch=main', 'clone', remoteDir, channelDir], { stdio: 'pipe' });
  git(['config', 'user.email', 'test@test.com'], channelDir);
  git(['config', 'user.name', 'Test'], channelDir);

  process.env.SIM_CHANNEL_DIR = channelDir;
  process.env.SIM_CHANNEL = 'on';
  process.env.SIM_CHANNEL_TEST = '1';

  ({ flushPending, savePath } = await import('../channel.mjs'));
});

after(() => {
  fs.rmSync(remoteDir, { recursive: true, force: true });
  fs.rmSync(channelDir, { recursive: true, force: true });
  delete process.env.SIM_CHANNEL_DIR;
  delete process.env.SIM_CHANNEL;
  delete process.env.SIM_CHANNEL_TEST;
});

// ── 1. 대기열 없을 때 ────────────────────────────────────────────────────────
describe('flushPending — 대기열 없음', () => {
  it('flushed:0 · pending:0 반환', async () => {
    const r = await flushPending();
    assert.equal(r.flushed, 0);
    assert.equal(r.pending, 0);
  });
});

// ── 2. 대기열 1건 → 재전송 성공 ─────────────────────────────────────────────
describe('flushPending — 대기 1건 재전송 성공', () => {
  before(() => {
    gitSafe(['remote', 'set-url', 'origin', '/nonexistent/broken'], channelDir);
  });
  after(() => {
    gitSafe(['remote', 'set-url', 'origin', remoteDir], channelDir);
  });

  it('push 실패 → 로컬 커밋 1건 대기', async () => {
    const r = await savePath({
      pathId: 'PF-01',
      pathJson: { id: 'PF-01', status: 'approved' },
      traceSteps: TRACE,
      specContent: SPEC_CONTENT,
      approvalEntry: APPROVAL_ENTRY,
    });
    assert.equal(r.pushed, false, `pushed:false 여야 함 (got: ${JSON.stringify(r)})`);
    assert.ok(r.error, 'error 메시지 있어야 함');
    const base = path.join(channelDir, 'paths', '_test', 'PF-01');
    assert.ok(fs.existsSync(path.join(base, 'path.json')), '로컬 파일 없음');
  });
});

describe('flushPending — 재시작 후 재전송', () => {
  it('flushed>=1 · pending:0 · pushed:true · 원격 반영', async () => {
    const r = await flushPending();
    assert.ok(r.flushed >= 1, `flushed >= 1 여야 함 (got: ${JSON.stringify(r)})`);
    assert.equal(r.pending, 0, `pending:0 여야 함 (got: ${JSON.stringify(r)})`);
    assert.equal(r.pushed, true, 'pushed:true 여야 함');

    const verifyDir = tmpDir('verify');
    try {
      execFileSync('git', ['clone', remoteDir, verifyDir], { stdio: 'pipe' });
      const base = path.join(verifyDir, 'paths', '_test', 'PF-01');
      assert.ok(fs.existsSync(path.join(base, 'path.json')), '원격에 path.json 없음 — 재전송 실패');
    } finally {
      fs.rmSync(verifyDir, { recursive: true, force: true });
    }
  });
});

// ── 3. 재전송 실패 → 대기 유지 ──────────────────────────────────────────────
describe('flushPending — 재전송 실패 시 대기 유지', () => {
  before(async () => {
    // 새 대기 커밋 생성 (push 실패 조건)
    gitSafe(['remote', 'set-url', 'origin', '/nonexistent/broken'], channelDir);
    await savePath({
      pathId: 'PF-02',
      pathJson: { id: 'PF-02', status: 'approved' },
      traceSteps: TRACE,
      specContent: SPEC_CONTENT,
      approvalEntry: { at: new Date().toISOString(), kind: 'final', code: {} },
    });
  });
  after(() => {
    gitSafe(['remote', 'set-url', 'origin', remoteDir], channelDir);
  });

  it('pushed:false · pending>=1 · error 존재 · 로컬 파일 유지', async () => {
    const r = await flushPending();
    assert.equal(r.pushed, false, 'push 실패해야 함');
    assert.ok(r.pending >= 1, `pending >= 1 여야 함 (got: ${JSON.stringify(r)})`);
    assert.ok(r.error, 'error 메시지 있어야 함');
    const base = path.join(channelDir, 'paths', '_test', 'PF-02');
    assert.ok(fs.existsSync(path.join(base, 'path.json')), '로컬 커밋 사라지면 안 됨');
  });
});
