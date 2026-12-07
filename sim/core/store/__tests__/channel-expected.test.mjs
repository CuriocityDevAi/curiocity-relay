// M0-1207-I: saveExpected · loadExpected · bumpExpected 단위 테스트
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';

function tmpDir(suffix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'ch-exp-' + suffix + '-'));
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

const BASE_EXPECTED = {
  version: 1,
  path_id: 'P-exp1',
  app_id: 'demo-app',
  locked_at: '2026-12-07T10:00:00Z',
  payment_mode: 'sandbox',
  db: 'dev-copy@2026-12-07T09:00:00Z',
  steps: [
    {
      n: 4,
      screen: 'POS · Checkout',
      values: [
        {
          key: 'grand_total',
          testid: 'checkout-grand-total',
          app: 'anchor',
          label_ko: '합계',
          assert_type: 'exact',
          expected: 'Rp 50.000',
        },
      ],
    },
  ],
};

let saveExpected;
let loadExpected;
let bumpExpected;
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

  ({ saveExpected, loadExpected, bumpExpected } = await import('../channel.mjs'));
});

after(() => {
  fs.rmSync(remoteDir, { recursive: true, force: true });
  fs.rmSync(channelDir, { recursive: true, force: true });
  delete process.env.SIM_CHANNEL_DIR;
  delete process.env.SIM_CHANNEL;
  delete process.env.SIM_CHANNEL_TEST;
});

// ── 1. saveExpected + loadExpected ───────────────────────────────────────────
describe('saveExpected + loadExpected', () => {
  it('pushed:true + path_id 반환', async () => {
    const r = await saveExpected({ pathId: 'P-exp1', expected: { ...BASE_EXPECTED } });
    assert.ok(r.pushed, `pushed:true 여야 함 (got: ${JSON.stringify(r)})`);
    assert.equal(r.path_id, 'P-exp1');
    assert.equal(r.error, undefined);
  });

  it('expected.json 채널 저장소에 존재', () => {
    const fp = path.join(channelDir, 'paths', '_test', 'P-exp1', 'expected.json');
    assert.ok(fs.existsSync(fp), 'expected.json 없음');
  });

  it('loadExpected 로 읽어서 version·path_id 확인', () => {
    const data = loadExpected('P-exp1');
    assert.ok(data !== null, 'loadExpected null 반환');
    assert.equal(data.version, 1);
    assert.equal(data.path_id, 'P-exp1');
    assert.equal(data.payment_mode, 'sandbox');
    assert.ok(typeof data.db === 'string', 'db 필드 있어야 함');
  });

  it('존재하지 않는 pathId → null 반환', () => {
    const data = loadExpected('P-does-not-exist-xyz');
    assert.equal(data, null);
  });

  it('원격에 push 완료', () => {
    const verifyDir = tmpDir('verify-exp1');
    try {
      execFileSync('git', ['clone', remoteDir, verifyDir], { stdio: 'pipe' });
      const fp = path.join(verifyDir, 'paths', '_test', 'P-exp1', 'expected.json');
      assert.ok(fs.existsSync(fp), '원격에 expected.json 없음');
    } finally {
      fs.rmSync(verifyDir, { recursive: true, force: true });
    }
  });
});

// ── 2. bumpExpected — v1 보관 + approvals 1줄 ────────────────────────────────
describe('bumpExpected', () => {
  const PATH_ID = 'P-bump1';

  before(async () => {
    // 초기 버전 1 저장
    await saveExpected({ pathId: PATH_ID, expected: { ...BASE_EXPECTED, path_id: PATH_ID } });
  });

  it('bump 후 pushed:true · from:1 · to:2', async () => {
    const r = await bumpExpected(PATH_ID, { ...BASE_EXPECTED, path_id: PATH_ID, steps: [] });
    assert.ok(r.pushed, `pushed:true 여야 함 (got: ${JSON.stringify(r)})`);
    assert.equal(r.from, 1);
    assert.equal(r.to, 2);
  });

  it('expected.v1.json 보관 파일 존재', () => {
    const fp = path.join(channelDir, 'paths', '_test', PATH_ID, 'expected.v1.json');
    assert.ok(fs.existsSync(fp), 'expected.v1.json 보관 파일 없음');
  });

  it('expected.json version = 2 로 갱신', () => {
    const fp = path.join(channelDir, 'paths', '_test', PATH_ID, 'expected.json');
    const data = JSON.parse(fs.readFileSync(fp, 'utf8'));
    assert.equal(data.version, 2);
  });

  it('approvals.jsonl 에 expected_bump 1줄 존재', () => {
    const fp = path.join(channelDir, 'paths', '_test', PATH_ID, 'approvals.jsonl');
    assert.ok(fs.existsSync(fp), 'approvals.jsonl 없음');
    const lines = fs.readFileSync(fp, 'utf8').split('\n').filter(Boolean);
    const bumpLines = lines.filter(l => {
      try { return JSON.parse(l).type === 'expected_bump'; } catch { return false; }
    });
    assert.ok(bumpLines.length >= 1, `expected_bump 항목 없음 (lines: ${JSON.stringify(lines)})`);
    const entry = JSON.parse(bumpLines[0]);
    assert.equal(entry.from, 1);
    assert.equal(entry.to, 2);
    assert.ok(typeof entry.at === 'string', 'at 필드 있어야 함');
  });

  it('bump 두 번 → expected.v2.json 도 보관', async () => {
    const r2 = await bumpExpected(PATH_ID, { ...BASE_EXPECTED, path_id: PATH_ID });
    assert.ok(r2.pushed, `2번째 bump pushed:true 여야 함`);
    assert.equal(r2.from, 2);
    assert.equal(r2.to, 3);
    const fp = path.join(channelDir, 'paths', '_test', PATH_ID, 'expected.v2.json');
    assert.ok(fs.existsSync(fp), 'expected.v2.json 보관 파일 없음');
  });
});

// ── 3. absent 항목 형식 저장 허용 ─────────────────────────────────────────────
describe('absent 항목 저장', () => {
  it('assert_type: "absent" 항목 포함 expected.json 저장 가능', async () => {
    const withAbsent = {
      ...BASE_EXPECTED,
      path_id: 'P-absent1',
      steps: [
        {
          n: 5,
          screen: 'checkout · qr-pending',
          values: [
            {
              key: 'no_success_screen',
              testid: 'checkout-success-screen',
              app: 'anchor',
              assert_type: 'absent',
              added_by: 'kyu',
              from_bubble: 'BB-20261207-1000-ab12',
            },
          ],
        },
      ],
    };
    const r = await saveExpected({ pathId: 'P-absent1', expected: withAbsent });
    assert.ok(r.pushed, `pushed:true 여야 함 (got: ${JSON.stringify(r)})`);

    const data = loadExpected('P-absent1');
    assert.ok(data !== null, 'loadExpected null');
    const absentItem = data.steps[0].values[0];
    assert.equal(absentItem.assert_type, 'absent');
    assert.equal(absentItem.added_by, 'kyu');
    assert.ok(absentItem.from_bubble, 'from_bubble 있어야 함');
  });
});

// ── 4. push 실패 → 로컬 파일 보존 (대기열 재사용 패턴) ─────────────────────────
describe('saveExpected push 실패 — 로컬 보존', () => {
  before(() => {
    gitSafe(['remote', 'set-url', 'origin', '/nonexistent/broken'], channelDir);
  });
  after(() => {
    gitSafe(['remote', 'set-url', 'origin', remoteDir], channelDir);
  });

  it('pushed:false + error · 로컬 파일 존재 (유실 0)', async () => {
    const r = await saveExpected({
      pathId: 'P-pushfail',
      expected: { ...BASE_EXPECTED, path_id: 'P-pushfail' },
    });
    assert.equal(r.pushed, false, `pushed:false 여야 함 (got: ${JSON.stringify(r)})`);
    assert.ok(r.error, 'error 메시지 있어야 함');

    const fp = path.join(channelDir, 'paths', '_test', 'P-pushfail', 'expected.json');
    assert.ok(fs.existsSync(fp), '로컬 expected.json 존재해야 함 (유실 0)');
  });
});
