// M1-1217-AB (v1.57) — ci-summary/post · neutral 을 CI 잡 집계에서 뺌 · 실서버 e2e 빨강 → 주의.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = mkdtempSync(join(tmpdir(), 'ci-watch-w157-'));
for (const d of ['status/ci', 'status/claims', 'status/pipeline', 'queue/m1', 'ledger', 'home']) mkdirSync(join(root, d), { recursive: true });
process.env.CI_WATCH_RELAY_DIR = root;
process.env.HOME = join(root, 'home');

const { collectData, computeCloudPathAlert, computeE2eRedAlert, readLastCiFromJsonl } = await import('../tower.mjs');
const { isMarkerRecord, isMarkerJob, isCountableJob } = await import('../watch/ci-watch-render.mjs');
const { getWibDateStr } = await import('../lib/ci-history.mjs');

const today = getWibDateStr();
const yesterday = getWibDateStr(new Date(Date.now() - 86_400_000));
const FORK = 'CuriocityDevAi/agilo-medusa-pos-fork';
const SHOP = 'CuriocityDevAi/storeport';
const at = (minAgo) => new Date(Date.now() - minAgo * 60_000).toISOString();

const rec = (o = {}) => ({
  repo: SHOP, pr: 602, workflow: 'ci', job: 'test', runner_kind: 'cloud', runner_name: 'GitHub Actions 1',
  completed_at: at(10), wait_min: 1, run_min: 1, conclusion: 'success', ...o,
});
const summary = (o = {}) => rec({ workflow: 'ci-summary', job: 'post', ...o });
const e2e = (conclusion, minAgo, o = {}) => rec({
  repo: FORK, pr: 366, workflow: 'e2e-cd-pos · storeport/fork', job: 'e2e · case 1 (실서버)', conclusion, completed_at: at(minAgo), ...o,
});
function write(day, records) {
  const p = join(root, 'status', 'ci', `${day}.jsonl`);
  if (records === null) rmSync(p, { force: true });
  else writeFileSync(p, records.map((r) => JSON.stringify(r)).join('\n') + '\n');
}
const collect = () => collectData({ offline: true, skipNotify: true });
const red = () => computeE2eRedAlert(today);

test('판정: ci-summary 워크플로는 마커 · 잡 이름만의 isMarkerJob 결과는 그대로', () => {
  assert.equal(isMarkerRecord(summary()), true);
  assert.equal(isMarkerJob('post', SHOP), false);
  assert.equal(isMarkerRecord(rec({ job: 'post' })), false);
  assert.equal(isCountableJob(rec({ conclusion: 'neutral' })), false);
});

test('ci-summary/post 만 있는 날 = 0', async () => {
  write(today, [summary(), summary({ runner_kind: 'mac-heavy', runner_name: 'ci-box-storeport-heavy-imac', pr: 603 })]);
  const d = await collect();
  assert.equal(d.summaryJobs, 0);
  assert.equal(d.summaryPR, 0);
  assert.equal(d.cloudPR, 0);
  assert.equal(d.imacPR, 0);
  assert.equal(d.todayMachineStats.imac.jobs, 0);
  assert.equal(d.todayPoolMachineStats['storeport-heavy'].cloud, 0);
  assert.deepEqual(d.machineRecentStats, {});
  assert.deepEqual(d.poolWaitStats, {});
});

test('섞인 날: 진짜 잡만 센다 (summary · neutral · skipped · cancelled 제외)', async () => {
  write(today, [rec(), rec({ conclusion: 'failure' }), summary({ pr: 700 }), rec({ conclusion: 'neutral', pr: 701 }),
    rec({ conclusion: 'skipped' }), rec({ conclusion: 'cancelled' })]);
  const d = await collect();
  assert.equal(d.summaryJobs, 2);
  assert.equal(d.cloudPR, 1);
  assert.equal(d.todayPoolMachineStats['storeport-heavy'].cloud, 2);
});

test('마지막 CI 가 ci-summary 면 그 앞 진짜 잡이 나온다', () => {
  write(today, [rec({ completed_at: at(30), job: 'playwright' }), summary({ completed_at: at(1) })]);
  assert.equal(readLastCiFromJsonl(today)[SHOP].job, 'playwright');
});

test('e2e 빨강 → 경보 (collectData 에도 실림)', async () => {
  write(today, [e2e('failure', 12)]);
  const [a] = red();
  assert.equal(a.msg, '실서버 e2e 빨강 · #366 · 12분 전 — 손님 화면 PR 머지 전 확인');
  const d = await collect();
  assert.equal(d.runnerAlerts.filter((x) => x.type === 'e2e_red').length, 1);
});

test('빨강 뒤 초록 → 경보 없음 (파일 순서가 아니라 끝난 시각)', () => {
  write(today, [e2e('success', 5), e2e('failure', 20)]);
  assert.deepEqual(red(), []);
});

test('초록 뒤 빨강 → 경보 · 뒤의 취소·건너뜀은 판정에서 뺀다 · sha 7자리', () => {
  write(today, [e2e('success', 30), e2e('timed_out', 20, { pr: null, workflow: 'e2e-cd-pos · storeport/28c86050dfe8836f9c1b273cedca00878a7147d0' }),
    e2e('cancelled', 2), e2e('skipped', 1)]);
  assert.match(red()[0].msg, /^실서버 e2e 빨강 · 28c8605 · 20분 전/);
});

test('오늘 없음 + 어제 빨강 → 경보 · 오늘 초록이 있으면 어제 빨강은 안 본다', () => {
  write(yesterday, [e2e('failure', 600)]);
  write(today, [rec()]);
  assert.equal(red().length, 1);
  write(today, null);
  assert.equal(red().length, 1);
  write(today, [e2e('success', 3)]);
  assert.deepEqual(red(), []);
});

// R0-1219-MM: 클라우드 길 닫힘
const path = (conclusion, minAgo, o = {}) => rec({ pr: null, workflow: 'runner-watch', job: 'cloud-path', runner_kind: 'mac-light', conclusion, completed_at: at(minAgo), ...o });
test('cloud-path 빨강 → 노랑 경보 1줄 (collectData 에도 실림) · 그 뒤 초록이면 없음', async () => {
  write(yesterday, [path('failure', 600)]);
  write(today, null);
  assert.equal(computeCloudPathAlert(today).length, 1);
  write(today, [path('failure', 30), path('cancelled', 5)]);
  assert.equal(computeCloudPathAlert(today)[0].severity, 'yellow');
  const d = await collect();
  assert.equal(d.runnerAlerts.filter((x) => x.type === 'cloud_path_closed').length, 1);
  write(today, [path('success', 3), path('failure', 30)]);
  assert.deepEqual(computeCloudPathAlert(today), []);
});
test('cloud-path 기록 없음 · runner-watch 의 다른 잡 빨강 → 경보 없음', () => {
  write(yesterday, null);
  write(today, [path('failure', 5, { job: 'runner-watch' })]);
  assert.deepEqual(computeCloudPathAlert(today), []);
});

test.after(() => rmSync(root, { recursive: true, force: true }));
