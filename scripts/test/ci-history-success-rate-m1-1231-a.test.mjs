// M1-1231-A — "오늘 성공률" 분모에서 건너뛴 잡을 뺀다.
//   재현: 2026-12-31 mac-heavy 4줄 (success 2 · skipped 2 · 실패 0) 이 50% 로 빨갛게 보였다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { appendJobs, summarizeToday } from '../lib/ci-history.mjs';
import { recomputeSuccessRate } from '../watch/thresholds.mjs';

const DATE = '2026-12-31';

function heavyToday(t, jobs) {
  const root = mkdtempSync(join(tmpdir(), 'ci-rate-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  appendJobs(root, jobs.map((j, i) => ({
    id: i + 1, runner_kind: 'mac-heavy', wait_min: 0, run_min: 0, ...j,
  })), DATE);
  return summarizeToday(root, DATE)['mac-heavy'];
}

const of = (...conclusions) => conclusions.map((conclusion) => ({ conclusion }));

test('재현 12-31 mac-heavy 4줄 (success 2 · skipped 2) → 100', (t) => {
  // status/ci/2026-12-31.jsonl 에서 그대로 옮긴 값
  const s = heavyToday(t, [
    { id: 163733695098, job: 'nightly-decide', run_min: 0.4, conclusion: 'success' },
    { id: 163733697663, job: 'e2e · case 1 (실서버)', run_min: 0, conclusion: 'skipped' },
    { id: 163733847035, job: 'e2e · case 1 (실서버)', run_min: 6.3, conclusion: 'success' },
    { id: 163733849789, job: 'nightly-decide', run_min: 0, conclusion: 'skipped' },
  ]);
  assert.equal(s.success_rate, 100);
  assert.equal(s.jobs, 4);
  assert.equal(s.skipped, 2);
});

test('skipped 만 있으면 null', (t) => {
  const s = heavyToday(t, of('skipped', 'skipped'));
  assert.equal(s.success_rate, null);
  assert.equal(s.jobs, 2);
  assert.equal(s.skipped, 2);
});

test('success 1 · failure 1 · skipped 2 → 50', (t) => {
  const s = heavyToday(t, of('success', 'failure', 'skipped', 'skipped'));
  assert.equal(s.success_rate, 50);
  assert.equal(s.skipped, 2);
});

test('빈 목록 → null', (t) => {
  const s = heavyToday(t, []);
  assert.equal(s.success_rate, null);
  assert.equal(s.jobs, 0);
  assert.equal(s.skipped, 0);
});

test('neutral · 결과 없음도 분모에서 빠지지만 skipped 로 세지 않는다', (t) => {
  const s = heavyToday(t, of('success', 'neutral', null));
  assert.equal(s.success_rate, 100);
  assert.equal(s.jobs, 3);
  assert.equal(s.skipped, 0);
});

test('진짜 나쁜 결과는 그대로 분모에 남는다', (t) => {
  for (const bad of ['failure', 'timed_out', 'startup_failure']) {
    assert.equal(heavyToday(t, of('success', bad)).success_rate, 50, bad);
  }
});

// M1-0101-A: Kyu 규칙 "취소·건너뜀 제외" 에 맞춰 돌다 끊긴 cancelled 도 분모에서 뺀다(전에는 50 을 기대).
test('cancelled 는 돌다 끊긴 것도 분모에서 빠지고 개수로 보인다', (t) => {
  const ok = { conclusion: 'success' };
  const cut = { conclusion: 'cancelled', runner_name: 'GitHub Actions 1', run_min: 7.1 };
  const neverRan = { conclusion: 'cancelled', runner_name: null, run_min: 0 };
  assert.equal(heavyToday(t, [ok, cut]).success_rate, 100);
  assert.equal(heavyToday(t, [ok, neverRan]).success_rate, 100);
  assert.equal(heavyToday(t, [cut, neverRan]).success_rate, null);
  const s = heavyToday(t, [ok, cut, neverRan, { conclusion: 'failure' }]);
  assert.equal(s.success_rate, 50);
  assert.equal(s.cancelled, 2);
  assert.equal(s.jobs, 4);
});

test('재현 2027-01-01 mac-heavy 79줄 → 85.7 · recomputeSuccessRate 와 같은 값', (t) => {
  const jobs = Object.entries({ success: 42, failure: 7, cancelled: 25, skipped: 5 })
    .flatMap(([conclusion, n]) => Array.from({ length: n }, () => ({
      conclusion, runner_name: 'mac-heavy-1', run_min: 1,
    })));
  const s = heavyToday(t, jobs);
  assert.equal(s.jobs, 79);
  assert.equal(s.cancelled, 25);
  assert.equal(s.skipped, 5);
  assert.equal(s.success_rate, 85.7);
  assert.deepEqual(recomputeSuccessRate(jobs), { successRate: 85.7, failCount: 7, total: 49 });
});
