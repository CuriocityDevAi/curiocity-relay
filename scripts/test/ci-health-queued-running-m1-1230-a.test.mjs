// M1-1230-A — run 은 queued 인데 그 안의 잡 하나는 돌고 있을 때 · tower 대기 줄 이름.
// 잡 이름 · labels · 시각 간격은 storeport #1029 run 52711033441 의 실제 값.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { fetchCiHealth, _resetCiHealthCache } from '../lib/ci-health.mjs';
import { judgeStuck } from '../lib/gh-runner-watchdog.mjs';
import { queuedDisplay } from '../tower.mjs';

const REPO = 'CuriocityDevAi/storeport';
const HEAVY = 'ci-box-storeport-heavy-imac';
const LABELS = ['self-hosted', 'curiocity-mac-imac'];
const minsAgo = (n) => new Date(Date.now() - n * 60_000).toISOString();

const RUN = { id: 1029, name: 'ci', status: 'queued', head_branch: 'OKE-1226-AC-bundle', created_at: minsAgo(74), pull_requests: [{ number: 1029 }] };
const shard2Done = { id: 2, name: 'heavy-mac-pos-shard (2)', status: 'completed', conclusion: 'success', labels: LABELS, runner_name: HEAVY, created_at: minsAgo(71), started_at: minsAgo(71), completed_at: minsAgo(36) };
const shard1Running = { id: 1, name: 'heavy-mac-pos-shard (1)', status: 'in_progress', labels: LABELS, runner_name: HEAVY, created_at: minsAgo(71), started_at: minsAgo(35), steps: [{ name: 'setup', status: 'completed' }, { name: 'pos e2e', status: 'in_progress' }] };
const waitingJob = (over = {}) => ({ id: 3, name: 'heavy-mac-cd', status: 'queued', labels: LABELS, runner_name: null, created_at: minsAgo(20), started_at: null, ...over });

async function run(jobs, { inProgressRuns = [] } = {}) {
  _resetCiHealthCache();
  const root = mkdtempSync(join(tmpdir(), 'm1-1230-a-'));
  const calls = [];
  try {
    const data = await fetchCiHealth({
      repos: [REPO],
      repoRoot: root,
      warn: () => {},
      execFn: async (endpoint) => {
        calls.push(endpoint);
        if (endpoint.includes('status=queued')) return { workflow_runs: [RUN] };
        if (endpoint.includes('status=in_progress')) return { workflow_runs: inProgressRuns };
        if (endpoint.includes(`/runs/${RUN.id}/jobs`)) return { jobs };
        if (endpoint.includes('/actions/runners')) return { runners: [{ name: HEAVY, status: 'online', busy: true, labels: LABELS.map((name) => ({ name })) }] };
        return { workflow_runs: [] };
      },
    });
    return { data, calls };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('queued run 안의 도는 잡은 in_progress · 대기는 진짜 기다리는 잡만', async () => {
  const { data, calls } = await run([shard2Done, shard1Running, waitingJob()]);
  assert.equal(data.heavy.in_progress.length, 1);
  const [j] = data.heavy.in_progress;
  assert.deepEqual([j.job, j.pr_display, j.runner, j.step, j.running_min], ['heavy-mac-pos-shard (1)', 'storeport:#1029', HEAVY, 'pos e2e', 35]);
  assert.equal(data.heavy.queued, 1);
  assert.equal(data.heavy.oldest_queued_min, 20, '도는 잡의 created_at(71분 전)부터 세지 않는다');
  assert.equal(data.heavy.oldest_queued_pr, 'storeport:#1029');
  assert.ok(!data.alerts.some((a) => a.type === 'runner_idle'));
  assert.deepEqual(judgeStuck(data, 'mac-heavy'), { stuck: false, reason: 'job-running' });
  assert.equal(calls.filter((c) => c.includes('/jobs')).length, 1, 'jobs 조회는 run 하나에 한 번 그대로');
});

test('기다리는 잡도 71분째면 대기 71분이 맞지만 runner_idle · stuck 은 아니다', async () => {
  const { data } = await run([shard2Done, shard1Running, waitingJob({ created_at: minsAgo(71) })]);
  assert.equal(data.heavy.oldest_queued_min, 71);
  assert.equal(data.heavy.in_progress.length, 1);
  assert.ok(!data.alerts.some((a) => a.type === 'runner_idle'));
  assert.equal(judgeStuck(data, 'mac-heavy').reason, 'job-running');
});

test('대기 kind 도 기다리는 잡으로만 정한다', async () => {
  const { data } = await run([shard1Running, waitingJob({ labels: ['self-hosted', 'curiocity-mac-light'] })]);
  assert.deepEqual([data.heavy.queued, data.light.queued, data.heavy.in_progress.length], [0, 1, 1]);
});

test('기다리는 잡이 없으면 대기 0', async () => {
  const { data } = await run([shard2Done, shard1Running]);
  assert.deepEqual([data.heavy.queued, data.heavy.oldest_queued_min, data.heavy.in_progress.length], [0, null, 1]);
});

for (const status of ['waiting', 'pending']) {
  test(`${status} 잡도 대기로 센다`, async () => {
    const { data } = await run([shard1Running, waitingJob({ status })]);
    assert.deepEqual([data.heavy.queued, data.heavy.oldest_queued_min], [1, 20]);
  });
}

test('같은 run 이 두 목록에 다 나와도 도는 잡은 한 번만', async () => {
  const { data } = await run([shard1Running, waitingJob()], { inProgressRuns: [{ ...RUN, status: 'in_progress' }] });
  assert.equal(data.heavy.in_progress.length, 1);
});

test('정말 아무 잡도 안 돌면 runner_idle · stuck 은 그대로 나온다', async () => {
  const { data } = await run([shard2Done, waitingJob()]);
  assert.ok(data.alerts.some((a) => a.type === 'runner_idle'));
  assert.equal(judgeStuck(data, 'mac-heavy').stuck, true);
});

test('tower 대기 줄 이름: PR 없으면 저장소:가지 · PR 이면 저장소#번호', () => {
  assert.equal(queuedDisplay(REPO, null, 'main'), 'storeport:main');
  assert.equal(queuedDisplay(REPO, 1029, 'OKE-1226-AC-bundle'), 'storeport#1029');
});
