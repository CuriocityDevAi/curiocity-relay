// M0-1207-C: savePath · loadApprovedSpecs 단위 테스트
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';

function tmpDir(suffix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'ch-path-' + suffix + '-'));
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
  { n: 2, app: 'anchor', kind: 'click', testid: 'btn-pay-cash', screen: 'Payment', name: '현금' },
];
const SPEC_CONTENT = "// test spec\nimport { test } from '@playwright/test';\ntest('p1', async ({ page }) => {});\n";
const APPROVAL_ENTRY = { at: '2026-12-07T00:00:00Z', kind: 'final', code: { fork: 'abc1234', storeport: 'def5678', relay: 'ghi9012' } };

let savePath;
let loadApprovedSpecs;
let remoteDir;
let channelDir;

before(async () => {
  remoteDir = tmpDir('remote');
  channelDir = tmpDir('channel');

  fs.mkdirSync(remoteDir, { recursive: true });
  git(['init', '--bare'], remoteDir);
  execFileSync('git', ['-c', 'init.defaultBranch=main', 'clone', remoteDir, channelDir], { stdio: 'pipe' });
  git(['config', 'user.email', 'test@test.com'], channelDir);
  git(['config', 'user.name', 'Test'], channelDir);

  process.env.SIM_CHANNEL_DIR = channelDir;
  process.env.SIM_CHANNEL = 'on';
  process.env.SIM_CHANNEL_TEST = '1';

  ({ savePath, loadApprovedSpecs } = await import('../channel.mjs'));
});

after(() => {
  fs.rmSync(remoteDir, { recursive: true, force: true });
  fs.rmSync(channelDir, { recursive: true, force: true });
  delete process.env.SIM_CHANNEL_DIR;
  delete process.env.SIM_CHANNEL;
  delete process.env.SIM_CHANNEL_TEST;
});

// ── 1. savePath 성공 ───────────────────────────────────────────────────────
describe('savePath 성공', () => {
  it('pushed:true + path_id 반환', async () => {
    const r = await savePath({
      pathId: 'P-ck1',
      pathJson: { id: 'P-ck1', name: 'channel-store save test', status: 'approved' },
      traceSteps: TRACE,
      specContent: SPEC_CONTENT,
      approvalEntry: APPROVAL_ENTRY,
    });
    assert.ok(r.pushed, `pushed:true 여야 함 (got: ${JSON.stringify(r)})`);
    assert.equal(r.path_id, 'P-ck1');
    assert.equal(r.error, undefined);
  });

  it('4개 파일 모두 채널 저장소에 존재', async () => {
    const base = path.join(channelDir, 'paths', '_test', 'P-ck1');
    assert.ok(fs.existsSync(path.join(base, 'path.json')), 'path.json 없음');
    assert.ok(fs.existsSync(path.join(base, 'trace.jsonl')), 'trace.jsonl 없음');
    assert.ok(fs.existsSync(path.join(base, 'spec.mjs')), 'spec.mjs 없음');
    assert.ok(fs.existsSync(path.join(base, 'approvals.jsonl')), 'approvals.jsonl 없음');
  });

  it('path.json 내용 정합성', () => {
    const p = JSON.parse(fs.readFileSync(path.join(channelDir, 'paths', '_test', 'P-ck1', 'path.json'), 'utf8'));
    assert.equal(p.id, 'P-ck1');
    assert.equal(p.status, 'approved');
    assert.ok(typeof p.name === 'string' && p.name.length > 0, 'name 있어야 함');
  });

  it('trace.jsonl 각 줄이 JSON 파싱 가능', () => {
    const lines = fs.readFileSync(path.join(channelDir, 'paths', '_test', 'P-ck1', 'trace.jsonl'), 'utf8')
      .split('\n').filter(Boolean);
    assert.equal(lines.length, TRACE.length);
    for (const l of lines) assert.doesNotThrow(() => JSON.parse(l));
  });

  it('approvals.jsonl 에 항목 존재', () => {
    const lines = fs.readFileSync(path.join(channelDir, 'paths', '_test', 'P-ck1', 'approvals.jsonl'), 'utf8')
      .split('\n').filter(Boolean);
    assert.ok(lines.length >= 1, 'approvals.jsonl 항목 1건 이상');
    const entry = JSON.parse(lines[lines.length - 1]);
    assert.equal(entry.kind, 'final');
  });

  it('원격에 push 완료 (유실 0)', async () => {
    const verifyDir = tmpDir('verify-ck1');
    try {
      execFileSync('git', ['clone', remoteDir, verifyDir], { stdio: 'pipe' });
      const base = path.join(verifyDir, 'paths', '_test', 'P-ck1');
      assert.ok(fs.existsSync(path.join(base, 'path.json')), '원격에 path.json 없음');
      assert.ok(fs.existsSync(path.join(base, 'spec.mjs')), '원격에 spec.mjs 없음');
    } finally {
      fs.rmSync(verifyDir, { recursive: true, force: true });
    }
  });
});

// ── 2. approvals.jsonl 누적 (재승인 시 append) ──────────────────────────────
describe('approvals.jsonl 누적', () => {
  it('동일 경로 재승인 시 항목이 추가됨', async () => {
    await savePath({
      pathId: 'P-ck2',
      pathJson: { id: 'P-ck2', status: 'approved' },
      traceSteps: TRACE,
      specContent: SPEC_CONTENT,
      approvalEntry: { at: '2026-12-07T01:00:00Z', kind: 'final', code: {} },
    });
    await savePath({
      pathId: 'P-ck2',
      pathJson: { id: 'P-ck2', status: 'approved' },
      traceSteps: TRACE,
      specContent: SPEC_CONTENT,
      approvalEntry: { at: '2026-12-07T02:00:00Z', kind: 'final', code: {} },
    });
    const lines = fs.readFileSync(path.join(channelDir, 'paths', '_test', 'P-ck2', 'approvals.jsonl'), 'utf8')
      .split('\n').filter(Boolean);
    assert.ok(lines.length >= 2, `approvals.jsonl 2건 이상이어야 함 (got ${lines.length})`);
  });
});

// ── 3. push 실패 (fail-closed) ────────────────────────────────────────────
describe('savePath push 실패', () => {
  before(() => {
    gitSafe(['remote', 'set-url', 'origin', '/nonexistent/broken'], channelDir);
  });
  after(() => {
    gitSafe(['remote', 'set-url', 'origin', remoteDir], channelDir);
  });

  it('pushed:false + error, 로컬 파일은 존재 (유실 0)', async () => {
    const r = await savePath({
      pathId: 'P-ck-fail',
      pathJson: { id: 'P-ck-fail', status: 'approved' },
      traceSteps: TRACE,
      specContent: SPEC_CONTENT,
      approvalEntry: { at: new Date().toISOString(), kind: 'final', code: {} },
    });
    assert.equal(r.pushed, false, `pushed:false 여야 함 (got: ${JSON.stringify(r)})`);
    assert.ok(r.error, 'error 메시지 있어야 함');
    // 로컬 파일은 살아있어야 함 (유실 0)
    const base = path.join(channelDir, 'paths', '_test', 'P-ck-fail');
    assert.ok(fs.existsSync(path.join(base, 'path.json')), '로컬 path.json 존재해야 함');
  });
});

// ── 4. 이미지 확장자 거부 ─────────────────────────────────────────────────
describe('이미지 확장자 거부', () => {
  it('spec 내용에 .png 포함돼도 specContent 는 텍스트 — 파일 자체는 .mjs 로 OK', async () => {
    // 이미지는 파일 확장자로 거부 — 텍스트 내용에 "png" 단어 있어도 OK.
    const r = await savePath({
      pathId: 'P-imgok',
      pathJson: { id: 'P-imgok', status: 'approved' },
      traceSteps: [],
      specContent: '// screenshot.png 경로 언급만\n',
      approvalEntry: { at: new Date().toISOString(), kind: 'final', code: {} },
    });
    assert.ok(r.pushed || r.note === 'nothing to commit' || !r.error?.includes('image'), '이미지 단어 포함 텍스트는 허용');
  });
});

// ── 5. loadApprovedSpecs ──────────────────────────────────────────────────
describe('loadApprovedSpecs', () => {
  let outDir;

  before(() => {
    outDir = tmpDir('out-approved');
    // 테스트용 spec 파일을 _test 가 아닌 paths/P-load 에 직접 작성
    // (SIM_CHANNEL_TEST=1 이므로 savePath 는 _test 에 씀 — loadApprovedSpecs 는 _test 제외)
    // 직접 채널 디렉토리에 경로를 만들어 non-test spec 준비
    const fakeDir = path.join(channelDir, 'paths', 'P-load');
    fs.mkdirSync(fakeDir, { recursive: true });
    fs.writeFileSync(path.join(fakeDir, 'spec.mjs'), "// fake spec for P-load\n");
    git(['add', 'paths/P-load/spec.mjs'], channelDir);
    git(['commit', '-m', 'test: add P-load spec'], channelDir);
    git(['push', 'origin', 'HEAD'], channelDir);
  });

  after(() => {
    fs.rmSync(outDir, { recursive: true, force: true });
  });

  it('paths/*/spec.mjs 를 outDir 에 복원', async () => {
    const r = await loadApprovedSpecs(outDir);
    assert.ok(r.count >= 1, `count >= 1 여야 함 (got ${r.count})`);
    assert.ok(fs.existsSync(path.join(outDir, 'P-load.spec.mjs')), 'P-load.spec.mjs 복원 없음');
  });

  it('_test 경로는 복원하지 않음', async () => {
    const restored = fs.readdirSync(outDir).filter(f => f.endsWith('.spec.mjs'));
    const hasTest = restored.some(f => f.includes('_test'));
    assert.ok(!hasTest, '_test 경로가 복원되면 안 됨');
  });
});
