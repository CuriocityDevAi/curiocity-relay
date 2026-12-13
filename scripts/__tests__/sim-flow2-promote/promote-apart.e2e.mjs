// M3-1214-A (R0-1213-BE 의 재현) — 처음 온 손님의 정답지가 있을 때, 누른 순서가 같은 "다시 온 손님" 실패 케이스에 ✓ 하면:
//   처음 온 손님의 정답지 파일은 한 글자도 안 바뀌고, 다시 온 손님의 길은 따로 올라가고, 실제 앱에서 둘 다 초록.
// 실행: node scripts/__tests__/sim-flow2-promote/promote-apart.e2e.mjs  (임시 채널 · 재생기는 다른 재생이 끝날 때까지 기다린다 · 약 4분)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { makeTestChannel } from '../../../sim/core/replay/test-channel.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'promote-apart-')), channel = makeTestChannel(dir), OUT = process.env.OUT_DIR ?? dir;
Object.assign(process.env, { SIM_CHANNEL_DIR: channel, GIT_AUTHOR_NAME: 'T', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 'T', GIT_COMMITTER_EMAIL: 't@t' });
delete process.env.SIM_CHANNEL_TEST;
const { approveReply } = await import('../../../sim/core/store/promote.mjs');
const { savePath, saveExpected } = await import('../../../sim/core/store/channel.mjs');
const { walkPathId, buildCheckedScript } = await import('../../sim-trace-to-playwright.mjs');

const at = (...f) => path.join(channel, ...f);
const put = (rel, d) => { fs.mkdirSync(path.dirname(at(rel)), { recursive: true }); fs.writeFileSync(at(rel), typeof d === 'string' ? d : JSON.stringify(d)); };
const push = () => { for (const a of [['add', '-A'], ['commit', '-qm', 'oke', '--allow-empty'], ['push', '-q', 'origin', 'HEAD:main']]) execFileSync('git', ['-C', channel, ...a]); };
const replay = (name, ...args) => {
  const r = spawnSync('bash', ['scripts/sim-replay.sh', '--wait', '1200', '--channel', channel, '--out', path.join(OUT, name), ...args], { cwd: ROOT, encoding: 'utf8' });
  console.log(`── ${name} · 종료 코드 ${r.status}\n${(r.stdout + r.stderr).split('\n').filter((l) => /^\||결과:|오류/.test(l)).join('\n')}`);
  assert.ok([0, 1].includes(r.status), `재생기가 판정을 못 냄 (종료 코드 ${r.status}) — 다시 돌릴 것`);
  return { code: r.status, rows: JSON.parse(fs.readFileSync(path.join(OUT, name, 'result.json'), 'utf8')).rows };
};
const files = (id) => Object.fromEntries(fs.readdirSync(at('paths', id)).sort().map((f) => [f, fs.readFileSync(at('paths', id, f), 'utf8')]));

const FC = 'FC-returning', BB = 'BB-returning-1', EX = path.join(ROOT, 'scripts/__tests__/sim-flow2-fail-case/examples/fails/FC-example-qris'), when = '2026-12-12T01:00:00Z';
const c = JSON.parse(fs.readFileSync(path.join(EX, 'case.json'), 'utf8'));
const walk = (panel) => fs.readFileSync(path.join(EX, 'trace.jsonl'), 'utf8').trim().split('\n').slice(0, 17).map((l) => JSON.parse(l)).map((s) => (s.n === 17 ? { ...s, wait_for: [{ app: 'cd', testid: panel }] } : s));
try {
  // 처음 온 손님의 정답지 (1차 [승인])
  const first = walk('first-visit-panel'), id = walkPathId(first), v = (testid, more) => ({ key: testid, app: 'cd', testid, label_ko: testid, visible: true, ...more });
  const expected = { version: 1, path_id: id, payment_mode: 'sandbox', steps: [{ n: 5, values: [v('qris-amount', { assert_type: 'exact', value_type: 'amount', expected: 'Rp 32.000' })] }, { n: 17, values: [v('first-visit-panel', { assert_type: 'visible', expected: '' })] }] };
  const { text } = buildCheckedScript({ walked: 17, pathId: id, approvedAt: when, steps: first, expected, replay: c.replay });
  await savePath({ pathId: id, pathJson: { id, name: '처음 온 손님', status: 'approved', approved_at: when, step_count: 17, replay: c.replay }, traceSteps: first, specContent: text, approvalEntry: { at: when, kind: 'final' } });
  await saveExpected({ pathId: id, expected });
  // 다시 온 손님의 실패 케이스 — 시험 손님의 잔액은 Rp 0
  put(`fails/${FC}/trace.jsonl`, walk('confirm-panel').map((x) => JSON.stringify(x) + '\n').join(''));
  put(`fails/${FC}/case.json`, { ...c, id: FC, step_count: 17, replay: { ...c.replay, customer: { state: 'returning', by: 'screen' } }, bubbles: [{ ...c.bubbles[0], id: BB, step: 17, where: '번호 확인 · Current balance', now: 'Rp 999.999', expected: 'Rp 0', targets: [{ app: 'cd', testid: 'confirm-balance' }] }] });
  put(`bubbles/${BB}.json`, { id: BB, at: when, kind: 'wrong' });
  push();
  assert.equal(replay('0-case', '--case', FC).code, 0, '다시 온 손님 케이스는 초록');
  put(`replies/${BB}/1.json`, { bubble: BB, n: 1, cause: '원인', case_id: FC, step: 17, steps: 17, color: 'green', compare: 'same', expected: 'Rp 0', seen: 'Rp 0', outcome: 'fixed', why: null, before: null, after: null, code: null });
  push();

  const before = files(id), done = await approveReply({ bubble: BB, n: 1 });
  console.log('✓', JSON.stringify(done));
  assert.ok(done.path_id?.startsWith(id + '-c'), '따로 올라감');
  assert.deepEqual(done.apart, [{ what: '손님', was: '처음 온 손님', is: '다시 온 손님' }]);
  assert.deepEqual(files(id), before, '처음 온 손님의 정답지 파일은 한 글자도 안 바뀐다');
  const after = replay('1-both');
  assert.deepEqual([after.code, after.rows.map((r) => [r.id, r.color]).sort()], [0, [[id, 'green'], [done.path_id, 'green']]], '둘 다 초록');
  console.log('모두 맞음');
} finally { fs.rmSync(dir, { recursive: true, force: true }); }
