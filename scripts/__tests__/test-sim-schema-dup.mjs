// scripts/__tests__/test-sim-schema-dup.mjs — P-6 · M2-1204-F
// 앱 등록 중복 차단 검사 — 빨강/초록 검증
// 실행: node --test scripts/__tests__/test-sim-schema-dup.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const SCRIPT = path.join(REPO_ROOT, 'scripts', 'sim-schema-check.sh');
const REAL_APPS = path.join(REPO_ROOT, 'sim', 'apps');
const FIXTURE = path.join(__dirname, 'fixtures', 'dup-conflict-app', 'manifest.yaml');

function runCheck(appsDir, mode = 'enforce') {
  return spawnSync('bash', [SCRIPT, '--mode', mode, '--apps-dir', appsDir], {
    encoding: 'utf8',
    cwd: REPO_ROOT,
  });
}

test('현 상태 초록 — 실제 sim/apps 에 중복 없음', () => {
  const r = runCheck(REAL_APPS);
  assert.equal(r.status, 0, `exit ${r.status}\n${r.stdout}\n${r.stderr}`);
  assert.match(r.stdout, /P-6 중복 없음/);
});

test('가짜 겹침 빨강 — id 충돌 → exit 1', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-dup-test-'));
  try {
    // 실제 meros-pos-cd 복사
    const srcApp = path.join(REAL_APPS, 'meros-pos-cd');
    const dstApp = path.join(tmpDir, 'meros-pos-cd');
    fs.mkdirSync(dstApp);
    fs.copyFileSync(path.join(srcApp, 'manifest.yaml'), path.join(dstApp, 'manifest.yaml'));
    // 충돌 앱 추가 (같은 id: meros-pos-cd)
    const conflictApp = path.join(tmpDir, 'conflict-app');
    fs.mkdirSync(conflictApp);
    fs.copyFileSync(FIXTURE, path.join(conflictApp, 'manifest.yaml'));

    const r = runCheck(tmpDir);
    assert.equal(r.status, 1, `충돌을 감지하지 못했음 — exit ${r.status}\n${r.stdout}\n${r.stderr}`);
    const out = r.stdout + r.stderr;
    assert.match(out, /겹침.*\[id\]|겹침.*\[boot\.cmd\]|겹침.*\[lanes\.label\]/,
      `예상 오류 메시지 없음:\n${out}`);
    console.log('[P-6 빨강 확인] 중복 감지 메시지:', out.split('\n').filter(l => l.includes('겹침')).join('\n'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('코어 이름 금지 — id=shell → exit 1', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-core-test-'));
  try {
    const coreApp = path.join(tmpDir, 'shell');
    fs.mkdirSync(coreApp);
    fs.writeFileSync(path.join(coreApp, 'manifest.yaml'), [
      'id: shell',
      'title: "코어 이름 테스트"',
      'version: "1"',
      'lanes:',
      '  - id: a',
      '    kind: web',
      '    label: "테스트 레인"',
      '    mount:',
      '      url: "http://127.0.0.1:${port}/"',
      'boot:',
      '  cmd: "bash scripts/unique-boot.sh --port ${port}"',
      '  ready_signal: "READY ${port}"',
      '  cold_time_sec: 5',
      'teardown:',
      '  on: ["SIGINT"]',
      'external_callbacks: []',
    ].join('\n'));

    const r = runCheck(tmpDir);
    assert.equal(r.status, 1, `코어 이름을 감지하지 못했음 — exit ${r.status}\n${r.stdout}\n${r.stderr}`);
    assert.match(r.stdout + r.stderr, /코어 모듈 이름 금지/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
