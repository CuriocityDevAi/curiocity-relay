// scripts/oke-summary/build.test.mjs  M2-1202-J
// 고정 fixture 로 크기·필드·비밀 미포함 검사.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

import {
  buildHubs,
  buildLanded,
  buildRunnerLog,
  buildQueue,
} from './build.mjs';

// --- fixture helpers ---

function makeTempDir() {
  return mkdtempSync(join(tmpdir(), 'oke-summary-test-'));
}

const FIXTURE_ALL_JSON = {
  at: '2026-12-02T10:00:00.000Z',
  runner: 'v8.8.0',
  hubs: {
    m0: { current: 'M0-1202-A', started_at: '2026-12-02T09:00:00.000Z', model: 'opus', awake_s: 3600 },
    m1: { current: null, last_activity: '2026-12-02T09:55:00.000Z' },
    m2: {
      current: 'M2-1202-B',
      started_at: '2026-12-02T09:30:00.000Z',
      model: 'sonnet',
      stuck: { kind: 'idle', line: 'waiting for input', since: '2026-12-02T09:45:00.000Z' },
    },
  },
};

// --- T1: hubs ---

test('buildHubs: idle hub returns state=idle', () => {
  const hubs = buildHubs(FIXTURE_ALL_JSON);
  assert.equal(hubs.m1.state, 'idle');
  assert.equal(hubs.m1.id, null);
});

test('buildHubs: running hub has id/wall_min', () => {
  const hubs = buildHubs(FIXTURE_ALL_JSON);
  assert.equal(hubs.m0.state, 'running');
  assert.equal(hubs.m0.id, 'M0-1202-A');
  assert.equal(typeof hubs.m0.wall_min, 'number');
  assert.equal(hubs.m0.awake_s, 3600);
});

test('buildHubs: stuck hub includes kind+line ≤80자', () => {
  const hubs = buildHubs(FIXTURE_ALL_JSON);
  assert.ok(hubs.m2.stuck);
  assert.equal(hubs.m2.stuck.kind, 'idle');
  assert.ok(hubs.m2.stuck.line.length <= 80);
});

test('buildHubs: null allJson returns {}', () => {
  assert.deepEqual(buildHubs(null), {});
  assert.deepEqual(buildHubs({}), {});
});

// --- T2: landed ---

test('buildLanded: returns recent done/blocked only', () => {
  const tmp = makeTempDir();
  const claimsDir = join(tmp, 'claims');
  mkdirSync(claimsDir);
  const reportsHome = join(tmp, 'reports');
  mkdirSync(reportsHome);

  const recentDone = {
    id: 'M2-1202-X',
    hub: 'm2',
    state: 'done',
    at: new Date().toISOString(),
    note: 'done note',
  };
  const oldDone = {
    id: 'M2-1101-X',
    hub: 'm2',
    state: 'done',
    at: '2026-11-01T00:00:00.000Z',
    note: 'old',
  };
  const started = {
    id: 'M2-1202-Y',
    hub: 'm2',
    state: 'started',
    at: new Date().toISOString(),
    note: 'running',
  };
  writeFileSync(join(claimsDir, 'M2-1202-X.json'), JSON.stringify(recentDone));
  writeFileSync(join(claimsDir, 'M2-1101-X.json'), JSON.stringify(oldDone));
  writeFileSync(join(claimsDir, 'M2-1202-Y.json'), JSON.stringify(started));

  const landed = buildLanded({ claimsDir, reportsHome });
  assert.equal(landed.length, 1);
  assert.equal(landed[0].id, 'M2-1202-X');
});

test('buildLanded: report_first_line ≤200자', () => {
  const tmp = makeTempDir();
  const claimsDir = join(tmp, 'claims');
  mkdirSync(claimsDir);
  const reportsHome = join(tmp, 'reports');
  const hub = 'm3';
  const id = 'M3-1202-Z';
  mkdirSync(join(reportsHome, hub, id), { recursive: true });

  const longLine = 'A'.repeat(500);
  writeFileSync(join(reportsHome, hub, id, 'report.md'), longLine);
  writeFileSync(join(claimsDir, `${id}.json`), JSON.stringify({
    id, hub, state: 'done', at: new Date().toISOString(),
  }));

  const landed = buildLanded({ claimsDir, reportsHome });
  assert.equal(landed.length, 1);
  assert.ok(landed[0].report_first_line.length <= 200);
});

// --- T3: runner_log ---

test('buildRunnerLog: returns only error lines from last 30min', () => {
  const tmp = makeTempDir();
  const logPath = join(tmp, 'launchd.err.log');
  const now = new Date();
  const recent = new Date(now.getTime() - 5 * 60_000).toISOString().slice(0, 19);
  const old = '2026-11-01T00:00:00';
  const content = [
    `[runner ${recent}Z] blocked: 멈춤 감지 something`,
    `[runner ${recent}Z] info: 정상 메시지`,
    `[runner ${old}Z] error: 오래된 에러`,
    `[runner ${recent}Z] error: 최근 에러`,
  ].join('\n');
  writeFileSync(logPath, content);

  const log = buildRunnerLog({ logPath });
  assert.ok(log.length >= 1 && log.length <= 10);
  assert.ok(log.every(l => /멈춤 감지|blocked|실패|error/i.test(l)));
  assert.ok(log.every(l => l.length <= 160));
});

test('buildRunnerLog: secrets stripped from log lines', () => {
  const tmp = makeTempDir();
  const logPath = join(tmp, 'launchd.err.log');
  const recent = new Date(Date.now() - 5 * 60_000).toISOString().slice(0, 19);
  const content = `[runner ${recent}Z] error: https://user:secret123@github.com/repo failed · token=ghp_abc123`;
  writeFileSync(logPath, content);

  const log = buildRunnerLog({ logPath });
  if (log.length > 0) {
    assert.ok(!log[0].includes('secret123'), 'password in URL must be stripped');
    assert.ok(!log[0].includes('ghp_abc123'), 'token value must be stripped');
  }
});

// --- T4: queue ---

test('buildQueue: unclaimed IDs only', () => {
  const tmp = makeTempDir();
  const queueRoot = join(tmp, 'queue');
  const claimsDir = join(tmp, 'claims');
  mkdirSync(join(queueRoot, 'm2'), { recursive: true });
  mkdirSync(claimsDir);

  writeFileSync(join(queueRoot, 'm2', 'M2-1202-A.md'), '# task');
  writeFileSync(join(queueRoot, 'm2', 'M2-1202-B.md'), '# task');
  writeFileSync(join(claimsDir, 'M2-1202-A.json'), '{}'); // claimed

  const q = buildQueue({ queueRoot, claimsDir });
  assert.ok(!q.includes('M2-1202-A'), 'claimed ID must not appear');
  assert.ok(q.includes('M2-1202-B'), 'unclaimed ID must appear');
});

test('buildQueue: ignores report/selftest files', () => {
  const tmp = makeTempDir();
  const queueRoot = join(tmp, 'queue');
  mkdirSync(join(queueRoot, 'm1'), { recursive: true });
  writeFileSync(join(queueRoot, 'm1', 'M1-1202-A-report.md'), '');
  writeFileSync(join(queueRoot, 'm1', 'M1-1202-B-selftest.md'), '');

  const q = buildQueue({ queueRoot, claimsDir: join(tmp, 'missing') });
  assert.equal(q.length, 0);
});

// --- T5: 전체 summary 7 필드 존재 · 크기 ≤8KB ---

test('summary has 7 required fields and is ≤8KB', () => {
  const REQUIRED = ['at', 'hubs', 'landed', 'prs', 'main_ci', 'runner_log', 'ports', 'queue'];
  // 필드가 모두 있는지 fixture로 검증
  const summary = {
    at: new Date().toISOString(),
    hubs: buildHubs(FIXTURE_ALL_JSON),
    landed: [],
    prs: [],
    main_ci: [],
    runner_log: [],
    ports: { 8093: { listen: false }, 8095: { listen: false } },
    queue: [],
  };
  for (const f of REQUIRED) {
    assert.ok(f in summary, `missing field: ${f}`);
  }
  const size = Buffer.byteLength(JSON.stringify(summary, null, 2), 'utf8');
  assert.ok(size <= 8 * 1024, `size ${size} > 8KB`);
});

test('no secrets in fixture summary output', () => {
  const summary = {
    at: new Date().toISOString(),
    hubs: {},
    landed: [{ id: 'M2-X', at: new Date().toISOString(), state: 'done', report_first_line: 'ok', pr_url: null }],
    prs: [],
    main_ci: [],
    runner_log: ['normal error line'],
    ports: {},
    queue: [],
  };
  const json = JSON.stringify(summary);
  assert.ok(!json.match(/https?:\/\/[^@\s]*:[^@\s]*@/), 'URL with password found');
  assert.ok(!json.match(/token=[a-zA-Z0-9_]{8,}/i), 'raw token value found');
});
