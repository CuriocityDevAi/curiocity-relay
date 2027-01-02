// M1-0102-A — 제한 시간을 넘겨 죽은 잡은 timed_out(실패) · 사람이나 새 커밋이 끊은 잡은 cancelled 그대로.
// 주석 문구는 storeport 잡 164407546572(시간 초과) · 156981126389(밀림)의 실제 값.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { fetchCiHealth, _resetCiHealthCache } from '../lib/ci-health.mjs';
import { appendJobs, getJsonlPath, readJsonlFile, summarizeToday } from '../lib/ci-history.mjs';

const REPO = 'CuriocityDevAi/storeport';
const ago = (min) => new Date(Date.now() - min * 60_000).toISOString();
const DONE_AT = ago(1);

const KOREAN_BOTH = { annotation_level: 'failure', message: '취소 또는 시간 초과로 끝까지 못 돌림 — 시험 실패가 아님' };
const CANCELED = { annotation_level: 'failure', message: 'The operation was canceled.' };
const TIMEOUT = [{ annotation_level: 'failure', message: 'The job has exceeded the maximum execution time of 35m0s' }, KOREAN_BOTH, CANCELED];
const SUPERSEDED = [{ annotation_level: 'failure', message: 'Canceling since a higher priority waiting request for ci-refs/heads/main exists' }, KOREAN_BOTH, CANCELED];

const RUN = { id: 900, name: 'ci', status: 'completed', run_attempt: 1, head_branch: 'x', created_at: ago(50), updated_at: DONE_AT, pull_requests: [{ number: 1 }], repository: { full_name: REPO } };
const job = (id, over = {}) => ({
  id, name: 'heavy-cloud', status: 'completed', conclusion: 'cancelled', labels: ['ubuntu-latest'],
  runner_name: `GitHub Actions ${id}`, created_at: ago(37), started_at: ago(36.3), completed_at: DONE_AT, ...over,
});

async function collect(jobs, annotations, { apiBudget = 40, ticks = 1, before = [] } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'm1-0102-a-'));
  const asked = [];
  let data;
  try {
    appendJobs(root, before);
    for (let i = 0; i < ticks; i++) {
      _resetCiHealthCache(); // 러너 재시작과 같은 상태
      data = await fetchCiHealth({
        repos: [REPO], repoRoot: root, apiBudget, warn: () => {},
        execFn: async (endpoint) => {
          const m = endpoint.match(/check-runs\/(\d+)\/annotations/);
          if (m) {
            asked.push(Number(m[1]));
            const a = annotations[m[1]];
            if (a instanceof Error) throw a;
            return a;
          }
          if (endpoint.includes('status=completed')) return { workflow_runs: [RUN] };
          if (endpoint.includes(`/runs/${RUN.id}/jobs`)) return { jobs };
          if (endpoint.includes('/actions/runners')) return { runners: [] };
          return { workflow_runs: [] };
        },
      });
    }
    const rows = readJsonlFile(getJsonlPath(root, wibDate(DONE_AT)));
    return { data, asked, rows, written: Object.fromEntries(rows.map((r) => [r.id, r.conclusion])) };
  } finally {
    _resetCiHealthCache();
    rmSync(root, { recursive: true, force: true });
  }
}

const wibDate = (iso) => new Date(new Date(iso).getTime() + 7 * 3600_000).toISOString().slice(0, 10);

test('시간 초과 주석 → timed_out', async () => {
  const { written, asked } = await collect([job(1)], { 1: TIMEOUT });
  assert.deepEqual(written, { 1: 'timed_out' });
  assert.deepEqual(asked, [1]);
});

test('새 커밋에 밀린 취소 → cancelled ("시간 초과" 가 든 한글 주석에 속지 않는다)', async () => {
  const { written, asked } = await collect([job(1)], { 1: SUPERSEDED });
  assert.deepEqual(written, { 1: 'cancelled' });
  assert.deepEqual(asked, [1]);
});

test('0분 취소 · 러너를 못 받은 취소 · 취소가 아닌 잡 → API 안 부름', async () => {
  const { written, asked } = await collect([
    job(1, { runner_name: null, started_at: DONE_AT }),
    job(2, { name: 'b', runner_name: null }),
    job(3, { name: 'c', started_at: DONE_AT }),
    job(4, { name: 'd', conclusion: 'success' }),
    job(5, { name: 'e', conclusion: 'failure' }),
  ], {});
  assert.deepEqual(asked, []);
  assert.deepEqual(written, { 1: 'cancelled', 2: 'cancelled', 3: 'cancelled', 4: 'success', 5: 'failure' });
});

test('예산 초과 → 남은 만큼만 오래 돈 잡부터 보고 · 나머지는 cancelled · 다음 바퀴에 다시 안 봄', async () => {
  const jobs = [job(1, { started_at: ago(10) }), job(2, { name: 'b' })];
  const plain = await collect(jobs.map((j) => ({ ...j, conclusion: 'success' })), {});
  const apiBudget = plain.data.api_calls + 1;
  const { data, written, asked } = await collect(jobs, { 1: TIMEOUT, 2: TIMEOUT }, { apiBudget, ticks: 2 });
  assert.deepEqual(asked, [2]);
  assert.deepEqual(written, { 1: 'cancelled', 2: 'timed_out' });
  assert.ok(data.api_calls <= apiBudget);
});

test('이미 적은 잡은 재시작 뒤에도 다시 묻지 않고 옛 줄도 그대로', async () => {
  const twice = await collect([job(1)], { 1: TIMEOUT }, { ticks: 2 });
  assert.deepEqual(twice.asked, [1]);
  assert.equal(twice.rows.length, 1);

  const old = { id: 1, job: 'heavy-cloud', runner_kind: 'cloud', conclusion: 'cancelled', run_min: 35.3, completed_at: DONE_AT };
  const kept = await collect([job(1)], { 1: TIMEOUT }, { before: [old] });
  assert.deepEqual(kept.asked, []);
  assert.deepEqual(kept.rows, [old]);
});

test('주석 조회가 실패해도 기록은 cancelled 로 남고 다음 잡은 본다 · 한도 초과면 멈춘다', async () => {
  const jobs = [job(1), job(2, { name: 'b', started_at: ago(10) })];
  const failed = await collect(jobs, { 1: new Error('HTTP 502'), 2: TIMEOUT });
  assert.deepEqual(failed.written, { 1: 'cancelled', 2: 'timed_out' });

  const limited = await collect(jobs, { 1: Object.assign(new Error('limit'), { code: 'GH_RATE_LIMIT' }), 2: TIMEOUT });
  assert.deepEqual(limited.asked, [1]);
  assert.deepEqual(limited.written, { 1: 'cancelled', 2: 'cancelled' });
});

test('summarizeToday 는 timed_out 을 실패로 센다', () => {
  const root = mkdtempSync(join(tmpdir(), 'm1-0102-a-'));
  try {
    const row = (id, conclusion) => ({ id, runner_kind: 'cloud', conclusion, run_min: 35, completed_at: DONE_AT });
    appendJobs(root, [row(1, 'success'), row(2, 'timed_out'), row(3, 'cancelled')]);
    assert.equal(summarizeToday(root, wibDate(DONE_AT)).cloud.success_rate, 50);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
