// M2-1213-AK (D6) — ✓ 로 올린 정답지를 재생기가 실제 앱에서 그대로 걷는지: 초록(0) · 화면을 망가뜨리면 빨강(1) · 되돌리면 걸을 길이 없음(4) · 이미 있는 정답지에 ✓ 해도 앞 단계는 그대로라 초록(0).
// 실행: node scripts/__tests__/sim-flow2-promote/promote-replay.e2e.mjs  (임시 채널 · 재생기는 다른 재생이 끝날 때까지 기다린다 · 약 5분)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { makeTestChannel } from '../../../sim/core/replay/test-channel.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'promote-replay-')), channel = makeTestChannel(dir);
Object.assign(process.env, { SIM_CHANNEL_DIR: channel, GIT_AUTHOR_NAME: 'T', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 'T', GIT_COMMITTER_EMAIL: 't@t' });
delete process.env.SIM_CHANNEL_TEST;
const { approveReply, undoApproval } = await import('../../../sim/core/store/promote.mjs');
const FC = 'FC-example-change', BB = 'BB-example-change-1';
const put = (rel, data) => { fs.mkdirSync(path.dirname(path.join(channel, rel)), { recursive: true }); fs.writeFileSync(path.join(channel, rel), JSON.stringify(data)); };
const replay = (name, ...args) => {
  const r = spawnSync('bash', ['scripts/sim-replay.sh', '--channel', channel, '--out', path.join(process.env.OUT_DIR ?? dir, name), ...args], { cwd: ROOT, encoding: 'utf8' });
  console.log(`── ${name} · 종료 코드 ${r.status}\n${(r.stdout + r.stderr).split('\n').filter((l) => /^\||결과:|오류|지키는 길/.test(l)).join('\n')}`);
  return r.status;
};
try {
  fs.cpSync(path.join(ROOT, 'scripts/__tests__/sim-flow2-fail-case/examples/fails', FC), path.join(channel, 'fails', FC), { recursive: true });
  put(`bubbles/${BB}.json`, { id: BB, at: '2026-12-13T05:00:00Z', kind: 'wrong' });
  put(`replies/${BB}/1.json`, { bubble: BB, n: 1, cause: '원인', case_id: FC, step: 8, steps: 9, color: 'green', compare: 'same', expected: 'Rp 18.000', seen: 'IDR 18,000', why: null, outcome: 'fixed', before: null, after: null, code: null });
  for (const a of [['add', '-A'], ['commit', '-qm', 'oke'], ['push', '-q', 'origin', 'HEAD:main']]) execFileSync('git', ['-C', channel, ...a]);
  const done = await approveReply({ bubble: BB, n: 1 });
  assert.ok(done.path_id, JSON.stringify(done));
  assert.equal(replay('promoted'), 0, '올린 길은 초록');
  assert.equal(replay('broken', '--break', 'change'), 1, '거스름돈을 망가뜨리면 빨강');
  assert.equal((await undoApproval({ bubble: BB, n: 1 })).ok, true);
  assert.equal(replay('undone'), 4, '되돌린 길은 걷지 않는다');

  // M2-1213-AN: 거스름돈 자리가 7단계 31,500(맞음) · 8단계 31,500(틀림)인 정답지에 ✓ — 7단계를 건드리면 같은 코드인데 빨강이 된다.
  const at = (...f) => path.join(channel, ...f), read = (...f) => JSON.parse(fs.readFileSync(at(...f), 'utf8'));
  const sheet = read('paths', done.path_id, 'expected.json'), [old] = sheet.steps[0].values, was = { ...old, expected: 'IDR 31,500' };
  put(`paths/${done.path_id}/path.json`, { ...read('paths', done.path_id, 'path.json'), status: 'approved' });
  put(`paths/${done.path_id}/expected.json`, { ...sheet, void: undefined, steps: [{ n: 7, values: [was] }, { n: 8, values: [was] }] });
  const c = read('fails', FC, 'case.json');
  put(`fails/${FC}/case.json`, { ...c, bubbles: [{ ...c.bubbles[0], now: 'IDR 31,500' }] });
  for (const a of [['add', '-A'], ['commit', '-qm', 'oke'], ['push', '-q', 'origin', 'HEAD:main']]) execFileSync('git', ['-C', channel, ...a]);
  assert.equal((await approveReply({ bubble: BB, n: 1 })).path_id, done.path_id);
  console.log('✓ 뒤 정답:', read('paths', done.path_id, 'expected.json').steps.map((s) => `${s.n}단계 ${s.values.map((v) => v.expected)}`).join(' · '));
  assert.equal(replay('merged'), 0, '앞 단계의 맞는 값을 안 건드렸으니 초록');
  console.log('모두 맞음');
} finally { fs.rmSync(dir, { recursive: true, force: true }); }
