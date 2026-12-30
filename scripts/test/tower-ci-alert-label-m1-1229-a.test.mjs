// M1-1229-A: tower CI 경보 글 — main push 잡 이름 · 대기 분 숫자 하나. 값은 2026-12-29 04:41Z 스냅샷 그대로.
import test from 'node:test';
import assert from 'node:assert/strict';
import { imacJobDisplay, computeCiAlerts, computeCiSummaryAlerts } from '../tower.mjs';

const pushJob = { repo: 'CuriocityDevAi/storeport', job: 'heavy-mac-pos-shard (1)', workflow: 'ci', head_ref: '', event_name: 'push' };
const allJson = { ci: { data: { heavy: { queued: 1, oldest_queued_min: 82 }, light: { queued: 0 } } } };
const runState = {
  heavy: {
    inProgress: [{ display: imacJobDisplay(pushJob), running_min: 39, source: 'imac' }],
    queued: [{ display: 'storeport#1002', queued_min: 91 }],
  },
  light: { inProgress: [], queued: [] },
};
const stallMsg = (opts) => computeCiSummaryAlerts(allJson, [], '1999-01-01', { running: true, ...opts })
  .find((a) => a.type === 'ci_stall_queue')?.msg;

test('push 잡(가지 빈칸)은 저장소:기본가지', () => {
  assert.equal(imacJobDisplay(pushJob), 'storeport:main');
  assert.equal(imacJobDisplay({ ...pushJob, repo: 'CuriocityDevAi/agilo-medusa-pos-fork' }), 'fork:master');
  assert.equal(imacJobDisplay({ ...pushJob, repo: 'someone/unknown' }), 'unknown:push');
  assert.equal(computeCiAlerts(runState).find((a) => a.type === 'long_running').detail, '잡 39분 경과 (storeport:main)');
});

test('PR 잡은 GitHub 대기열과 같은 꼴', () => {
  const prJob = { ...pushJob, event_name: 'pull_request', head_ref: 'OKE-1226-Y-bundle', pr: '1002' };
  assert.equal(imacJobDisplay(prJob), 'storeport#1002');
});

test('같은 대기 잡은 두 경보가 같은 숫자 (GitHub 대기열 우선)', () => {
  const wait = computeCiAlerts(runState).find((a) => a.type === 'queue_wait').detail;
  assert.equal(wait, 'heavy 대기 91분 (storeport#1002)');
  assert.match(stallMsg({ runState }), /가장 오래 기다린 것 91분/);
});

test('GitHub 대기열이 비었을 때만 all.json 값', () => {
  const empty = { heavy: { inProgress: [], queued: [] }, light: { inProgress: [], queued: [] } };
  assert.match(stallMsg({ runState: empty }), /가장 오래 기다린 것 82분/);
  assert.match(stallMsg({}), /가장 오래 기다린 것 82분/);
});
