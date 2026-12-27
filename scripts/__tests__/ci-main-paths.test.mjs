// M1-1219-HA — relay 자동 검사가 "코드가 바뀔 때만" 도는 설정이 어긋나지 않는지.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseStrict } from '../sim-e2e-guard-check.mjs';
import { MAIN_CI_WORKFLOWS } from '../tower.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (f) => fs.readFileSync(path.join(ROOT, '.github/workflows', f), 'utf8');
const pushPaths = (f) => {
  const block = /\n  push:\n([\s\S]*?)\n(?=  \w|\w)/.exec(read(f))[1];
  return [...block.matchAll(/^ {6}- '([^']+)'$/gm)].map((m) => m[1]);
};

test('charter · unit · tower 의 경로 목록이 같다', () => {
  const list = pushPaths('sim-charter.yml');
  assert.ok(list.length > 0);
  assert.deepEqual(pushPaths('sim-unit.yml'), list);
  assert.deepEqual(MAIN_CI_WORKFLOWS['CuriocityDevAi/curiocity-relay'].paths_only, list);
});

test('시험이 읽는 폴더는 들어 있고 기록 폴더는 없다', () => {
  const list = pushPaths('sim-unit.yml');
  for (const p of ['sim/**', 'scripts/**', 'examples/**', '.github/**', 'specs/sim/**', 'docs/plans/sim-contract-v3/**']) assert.ok(list.includes(p), p);
  for (const p of list) assert.doesNotMatch(p, /^(status|queue|ledger|[mkr]\d|\*\*)\//);
});

test('PR 에는 경로 조건이 없다 — 검사가 "기다리는 중"으로 남지 않는다', () => {
  for (const f of ['sim-charter.yml', 'sim-unit.yml']) {
    const pr = /\n  pull_request:\n((?: {4}.*\n)*)/.exec(read(f));
    assert.ok(pr, f);
    assert.doesNotMatch(pr[1], /paths/, f);
  }
});

test('build-index: 한 시간에 한 번 · 밀림 알림은 월요일 예약에서만', () => {
  const y = read('build-index.yml');
  assert.match(y, /- cron: '17 \* \* \* \*'/);
  assert.match(y, /- cron: '0 2 \* \* 1'/);
  assert.match(y, /github\.event\.schedule == '0 2 \* \* 1'/);
  assert.doesNotMatch(y, /event_name == 'schedule'/);
});

test('index 저장: 만드는 사이 main 이 앞서가도 다시 해서 올라간다', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'index-push-'));
  const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' };
  const git = (dir, ...a) => execFileSync('git', ['-C', dir, ...a], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    const [origin, a, b] = ['origin.git', 'a', 'b'].map((d) => path.join(tmp, d));
    git(tmp, 'init', '-q', '--bare', '--initial-branch=main', origin);
    git(tmp, 'clone', '-q', origin, a); git(a, 'switch', '-qC', 'main');
    fs.writeFileSync(path.join(a, 'index.json'), '{}\n'); git(a, 'add', '.'); git(a, 'commit', '-qm', '1'); git(a, 'push', '-q', 'origin', 'main');
    git(tmp, 'clone', '-q', origin, b);
    fs.writeFileSync(path.join(b, 'status.txt'), 'x'); git(b, 'add', '.'); git(b, 'commit', '-qm', 'other'); git(b, 'push', '-q', 'origin', 'HEAD:main');
    fs.writeFileSync(path.join(a, 'index.json'), '{"new":1}\n');

    const doc = parseStrict(read('build-index.yml').replace(/^on:\n[\s\S]*?(?=^permissions:)/m, ''));
    const step = doc.jobs.build.steps.find((s) => s.name?.startsWith('Commit index.json'));
    const r = spawnSync('bash', ['-e', '-c', step.run], { cwd: a, env, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /다시 해 보기 1/);
    assert.equal(git(origin, 'show', 'main:index.json'), '{"new":1}\n');
    assert.equal(git(origin, 'show', 'main:status.txt'), 'x');
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});
