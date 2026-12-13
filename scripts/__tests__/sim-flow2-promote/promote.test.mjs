// M2-1213-AK (D6) — ✓ → 정답지 · 거절 · 되돌리기. 채널은 임시 폴더. 실제 앱으로 다시 걷기 = 옆의 promote-replay.e2e.mjs
import { after, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { makeTestChannel } from '../../../sim/core/replay/test-channel.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'promote-')), channel = makeTestChannel(dir);
Object.assign(process.env, { SIM_CHANNEL_DIR: channel, SIM_CHANNEL: 'on', GIT_AUTHOR_NAME: 'T', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 'T', GIT_COMMITTER_EMAIL: 't@t' });
delete process.env.SIM_CHANNEL_TEST;
const { approveReply, gateOf, promotedReplies, undoApproval } = await import('../../../sim/core/store/promote.mjs');
const { repliesOf, saveVerdict } = await import('../../../sim/core/store/replies.mjs');
const { listPaths, loadExpected, saveExpected, savePath } = await import('../../../sim/core/store/channel.mjs');
const { listLibrary } = await import('../../../sim/core/store/library.mjs');
const { selectPaths } = await import('../../../sim/core/replay/select.mjs');
const { scanPaths } = await import('../../sim-trace-to-playwright.mjs');

const RULES = JSON.parse(fs.readFileSync(path.join(ROOT, 'sim/apps/meros-pos-cd/sim.config.json'), 'utf8')).replay;
const EXAMPLE = path.join(ROOT, 'scripts/__tests__/sim-flow2-fail-case/examples/fails/FC-example-change');
const FC = 'FC-example-change', BB = 'BB-example-change-1', B2 = 'BB-example-change-2', PATH = '7b19865b94';
const git = (...a) => execFileSync('git', ['-C', channel, ...a], { stdio: 'pipe' }).toString().trim();
const file = (...p) => path.join(channel, ...p);
const json = (...p) => JSON.parse(fs.readFileSync(file(...p), 'utf8'));
const put = (rel, data) => { fs.mkdirSync(path.dirname(file(rel)), { recursive: true }); fs.writeFileSync(file(rel), JSON.stringify(data)); };
const settle = () => { git('add', '-A'); git('commit', '-qm', 'oke', '--allow-empty'); git('push', '-q', 'origin', 'HEAD:main'); };
const commits = () => Number(git('rev-list', '--count', 'HEAD'));
const reply = (bubble, n, more = {}) => put(`replies/${bubble}/${n}.json`, { bubble, n, cause: '원인', case_id: FC, step: 8, steps: 9, color: 'green', compare: 'same', expected: 'Rp 18.000', seen: 'IDR 18,000', why: null, outcome: 'fixed', before: null, after: `${n}-after.png`, code: { pos: 'abcdef1234', cd: 'abcdef1234', server: 'fedcba4321' }, ...more });
const ready = () => selectPaths(channel, { rules: RULES });
const twoBubbles = () => { const c = json('fails', FC, 'case.json'); put(`fails/${FC}/case.json`, { ...c, bubbles: [...c.bubbles, { ...c.bubbles[0], id: B2, step: 9, targets: [{ app: 'pos', testid: 'receipt-change' }] }] }); put(`bubbles/${B2}.json`, { id: B2, at: '2026-12-13T05:00:00Z', kind: 'wrong' }); };

beforeEach(() => {
  for (const d of ['paths', 'fails', 'replies', 'verdicts', 'bubbles']) fs.rmSync(file(d), { recursive: true, force: true });
  fs.cpSync(EXAMPLE, file('fails', FC), { recursive: true });
  put(`bubbles/${BB}.json`, { id: BB, at: '2026-12-13T05:00:00Z', kind: 'wrong', text: '50,000 받았으면 18,000 이지' });
  settle();
});
after(() => fs.rmSync(dir, { recursive: true, force: true }));

describe('✓ → 정답지', () => {
  it('커밋 1개로 1차 [승인]과 같은 다섯 파일 · 재생기가 걸을 수 있다 · 누가 언제 어느 답을 보고 · 오답지는 해결됨', async () => {
    reply(BB, 1); settle();
    const n = commits(), done = await approveReply({ bubble: BB, n: 1 });
    assert.deepEqual([done.ok, done.pushed, done.path_id, commits() - n], [true, true, PATH, 1]);
    assert.deepEqual(fs.readdirSync(file('paths', PATH)).sort(), ['approvals.jsonl', 'expected.json', 'path.json', 'spec.mjs', 'trace.jsonl']);
    const [p] = ready();
    assert.deepEqual([p.id, p.state, p.steps, p.checks, p.reason], [PATH, 'ready', 9, 1, undefined]);
    assert.deepEqual(json('paths', PATH, 'expected.json').steps.map((s) => [s.n, s.values.map((v) => [v.app, v.testid, v.assert_type, v.expected])]), [[8, [['pos', 'cash-change', 'exact', 'IDR 18,000']]]]);
    const [mine] = json('paths', PATH, 'path.json').promoted;
    assert.deepEqual([mine.by, mine.case_id, mine.replies], ['kyu', FC, [{ bubble: BB, n: 1, step: 8, seen: 'IDR 18,000' }]]);
    assert.ok(Date.parse(mine.at));
    const { approved, failed } = listLibrary();
    assert.deepEqual([approved.map((r) => [r.id, r.state, r.replay_gaps]), failed.map((r) => [r.id, r.state])], [[[PATH, 'approved', []]], [[FC, 'solved']]]);
    assert.deepEqual(scanPaths(file('paths')).map((r) => [r.id, r.status, r.stale]), [[PATH, 'approved', []]]);
  });
  it('두 번 눌러도 하나 · 같은 길의 다른 케이스도 같은 정답지에', async () => {
    reply(BB, 1); settle();
    const both = await Promise.all([approveReply({ bubble: BB, n: 1 }), approveReply({ bubble: BB, n: 1 })]);
    assert.deepEqual(both.map((r) => r.ok), [true, true]);
    assert.equal(json('paths', PATH, 'expected.json').version, 1);
    fs.cpSync(EXAMPLE, file('fails', 'FC-again'), { recursive: true });
    const c = json('fails', FC, 'case.json');
    put('fails/FC-again/case.json', { ...c, id: 'FC-again', bubbles: [{ ...c.bubbles[0], id: B2 }] });
    put(`bubbles/${B2}.json`, { id: B2, at: '2026-12-13T05:00:00Z', kind: 'wrong' });
    reply(B2, 1, { case_id: 'FC-again' }); settle();
    assert.equal((await approveReply({ bubble: B2, n: 1 })).path_id, PATH);
    assert.deepEqual([listPaths().approved.length, json('paths', PATH, 'expected.json').version, ready()[0].checks], [1, 2, 1]);
  });
  // 1차 [승인]으로 만든 정답지. steps = { 단계: [[자리, 값], …] }
  const v = ([testid, expected]) => ({ key: testid, app: 'pos', testid, label_ko: testid, assert_type: 'exact', value_type: 'amount', visible: true, expected });
  const approvedBefore = async (steps) => {
    const trace = fs.readFileSync(file('fails', FC, 'trace.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)), c = json('fails', FC, 'case.json');
    await savePath({ pathId: PATH, pathJson: { id: PATH, name: 'x', status: 'approved', approved_at: '2026-12-12T01:00:00Z', step_count: 9, replay: c.replay }, traceSteps: trace, specContent: '// v1', approvalEntry: { at: '2026-12-12T01:00:00Z', kind: 'final' } });
    await saveExpected({ pathId: PATH, expected: { version: 1, path_id: PATH, payment_mode: 'sandbox', steps: Object.entries(steps).map(([n, list]) => ({ n: Number(n), values: list.map(v) })) } });
    return json('paths', PATH, 'expected.json');
  };
  const sheet = () => json('paths', PATH, 'expected.json');
  // 판 번호와 잠근 때를 뺀 정답지 전체
  const body = ({ version, locked_at, ...rest }) => rest;
  const wrongNow = (now) => { const c = json('fails', FC, 'case.json'); put(`fails/${FC}/case.json`, { ...c, bubbles: [{ ...c.bubbles[0], now }] }); };

  it('이미 있는 정답지: 짚은 단계의 값 하나만 바뀌고 나머지는 한 글자도 안 바뀐다 (앞 단계에 "틀렸다고 한 값"이 맞는 값으로 있어도) · 되돌리면 통째로 옛것', async () => {
    const before = await approvedBefore({ 3: [['cash-change', 'IDR 32,000']], 4: [['cash-change', 'IDR 32,000'], ['cash-total', 'IDR 32,000']], 7: [['cash-change', 'IDR 28,000']], 8: [['cash-total', 'IDR 32,000'], ['cash-change', 'IDR 28,000'], ['cash-paid', 'IDR 50,000']], 9: [['cash-change', 'IDR 32,000']] });
    wrongNow('IDR 32,000'); reply(BB, 1); settle();
    const done = await approveReply({ bubble: BB, n: 1 });
    assert.equal(done.path_id, PATH);
    const want = structuredClone(before);
    want.steps[3].values[1].expected = 'IDR 18,000';
    assert.deepEqual(body(sheet()), body(want));
    assert.deepEqual(done.old_after, [9]); // 뒤 단계에 남은 옛 값은 바꾸지 않고 알린다
    assert.deepEqual(json('verdicts', `${BB}-1.json`).old_after, [9]);
    assert.equal(json('paths', PATH, 'path.json').approved_at, '2026-12-12T01:00:00Z');
    assert.equal((await undoApproval({ bubble: BB, n: 1 })).ok, true);
    assert.deepEqual(body(sheet()), body(before));
    assert.deepEqual([loadExpected(PATH).version, listPaths().approved.length, ready()[0].state, scanPaths(file('paths'))[0].stale], [3, 1, 'ready', []]);
  });
  it('이미 있는 정답지: 이미 맞는 값이면 그대로 · 그 단계에 값이 없었으면 그 값만 더해진다', async () => {
    const before = await approvedBefore({ 7: [['cash-change', 'IDR 17,000']], 8: [['cash-change', 'IDR 18,000']] });
    wrongNow('IDR 17,000'); reply(BB, 1); settle();
    const done = await approveReply({ bubble: BB, n: 1 });
    assert.deepEqual([done.path_id, done.old_after, body(sheet())], [PATH, undefined, body(before)]);
    fs.rmSync(file('paths', PATH), { recursive: true }); fs.rmSync(file('verdicts'), { recursive: true }); settle();
    const bare = await approvedBefore({ 7: [['cash-change', 'IDR 17,000']], 9: [['cash-total', 'IDR 32,000']] });
    assert.equal((await approveReply({ bubble: BB, n: 1 })).path_id, PATH);
    const now = sheet();
    assert.deepEqual(now.steps.filter((s) => s.n !== 8), bare.steps);
    assert.deepEqual(now.steps.map((s) => s.n), [7, 8, 9]);
    assert.deepEqual(now.steps[1].values.map((x) => x.testid + ' ' + x.expected), ['cash-change IDR 18,000']);
  });
  it('같은 자리에 정답이 여러 개(여러 줄)면 틀렸다고 한 줄만 · 어느 줄인지 모르면 안 올리고 까닭을 남긴다', async () => {
    const before = await approvedBefore({ 8: [['cash-change', 'IDR 5,000'], ['cash-change', 'IDR 17,000']] });
    wrongNow('IDR 17,000'); reply(BB, 1); settle();
    assert.equal((await approveReply({ bubble: BB, n: 1 })).path_id, PATH);
    assert.deepEqual(sheet().steps[0].values.map((x) => x.expected), ['IDR 5,000', 'IDR 18,000']);
    assert.equal((await undoApproval({ bubble: BB, n: 1 })).ok, true);
    wrongNow('IDR 9,000'); settle();
    const done = await approveReply({ bubble: BB, n: 1 });
    assert.match(done.not_promoted, /정답이 여러 개/);
    assert.deepEqual(body(sheet()), body(before));
  });
  it('케이스 둘을 차례로 ✓ 했으면 뒤의 것부터 되돌린다 — 앞의 것을 먼저 누르면 사실대로 말하고, 뒤를 되돌리면 앞도 된다', async () => {
    reply(BB, 1);
    fs.cpSync(EXAMPLE, file('fails', 'FC-again'), { recursive: true });
    const c = json('fails', FC, 'case.json');
    put('fails/FC-again/case.json', { ...c, id: 'FC-again', bubbles: [{ ...c.bubbles[0], id: B2, step: 9, targets: [{ app: 'pos', testid: 'receipt-change' }] }] });
    put(`bubbles/${B2}.json`, { id: B2, at: '2026-12-13T05:00:00Z', kind: 'wrong' });
    reply(B2, 1, { case_id: 'FC-again', step: 9 }); settle();
    await approveReply({ bubble: BB, n: 1 });
    const one = sheet();
    await approveReply({ bubble: B2, n: 1 });
    assert.deepEqual(sheet().steps[0], one.steps[0]); // 다른 말풍선의 값은 그대로
    assert.match((await undoApproval({ bubble: BB, n: 1 })).error, /뒤에 다른 ✓/);
    assert.equal((await undoApproval({ bubble: B2, n: 1 })).ok, true);
    assert.deepEqual(body(sheet()), body(one));
    assert.equal((await undoApproval({ bubble: BB, n: 1 })).ok, true);
    assert.equal(listPaths().approved.length, 0);
  });
  it('말풍선이 둘이면 둘 다 ✓ 한 뒤에 올라간다', async () => {
    twoBubbles(); reply(BB, 1); reply(B2, 1, { step: 9 }); settle();
    const first = await approveReply({ bubble: BB, n: 1 });
    assert.match(first.not_promoted, /말풍선 1개가 아직/);
    assert.equal(ready().length, 0);
    assert.equal((await approveReply({ bubble: B2, n: 1 })).path_id, PATH);
    assert.deepEqual([ready()[0].checks, [...promotedReplies().keys()].sort()], [2, [`${BB}-1`, `${B2}-1`]]);
  });
  it('실패로 되돌린 옛 기록이 같은 자리에 있으면 오답지로 옮겨 남긴다', async () => {
    put(`paths/${PATH}/path.json`, { id: PATH, name: '옛것', status: 'failed', failed_at: '2026-12-11T01:00:00Z', step_count: 9 });
    reply(BB, 1); settle();
    await approveReply({ bubble: BB, n: 1 });
    assert.deepEqual([listPaths().approved.map((r) => r.id), listPaths().failed.map((r) => r.name).includes('옛것')], [[PATH], true]);
  });
});

describe('올리지 않는 것', () => {
  it('✓ 문: 고쳐짐은 바로 · 안 고쳐짐은 못 누름 · 재현 안 됨 · 사람이 봐야 함 · 견주지 않음은 한 번 더', () => {
    const is = (color, outcome) => Object.keys(gateOf({ color, outcome }) ?? {})[0] ?? null;
    assert.deepEqual([is('green', 'fixed'), is('human', 'fixed')], [null, null]);
    assert.deepEqual([is('red'), is('red', 'not_fixed'), is('red', 'fixed')], ['refuse', 'refuse', 'refuse']);
    assert.deepEqual([is('green', 'not_reproduced'), is('human', 'not_reproduced'), is('human'), is('green', 'human'), is('green', '모르는 값'), is('green'), is(null)], Array(7).fill('ask'));
    assert.match(gateOf({ color: 'green', outcome: 'not_reproduced' }).ask, /고치기 전 코드에서도/);
    assert.match(gateOf({ color: 'green' }).ask, /견주지 않아서/);
  });
  it('거절은 아무것도 안 남긴다', async () => {
    reply(BB, 1, { color: 'red', compare: 'different' }); settle();
    assert.equal((await approveReply({ bubble: BB, n: 1 })).ok, false);
    assert.equal((await approveReply({ bubble: BB, n: 1, confirmed: true })).ok, false);
    reply(BB, 1, { outcome: 'not_reproduced' }); settle();
    assert.match((await approveReply({ bubble: BB, n: 1 })).error, /고치기 전/);
    assert.deepEqual([fs.existsSync(file('verdicts')), fs.existsSync(file('paths')), git('status', '--porcelain')], [false, false, '']);
  });
  it('사람이 봐야 함: 확인 없이는 거절 · 확인하면 ✓ 는 남고, 정답지는 초록(고쳐졌는지만 모름)일 때만', async () => {
    reply(BB, 1, { color: 'human', compare: 'human', why: '규칙 글', outcome: null }); settle();
    assert.deepEqual([(await approveReply({ bubble: BB, n: 1 })).ask, repliesOf(BB)[0].verdict], [true, null]);
    const done = await approveReply({ bubble: BB, n: 1, confirmed: true });
    assert.deepEqual([done.ok, done.path_id, fs.existsSync(file('paths'))], [true, undefined, false]);
    await undoApproval({ bubble: BB, n: 1 });
    reply(BB, 1, { outcome: 'human' }); settle();
    assert.equal((await approveReply({ bubble: BB, n: 1 })).ask, true);
    assert.equal((await approveReply({ bubble: BB, n: 1, confirmed: true })).path_id, PATH);
  });
  it('✓ 는 남지만 안 올라가는 것: 답이 온 뒤 정답이 바뀜 · 재생 재료가 없음 · 케이스가 지워짐', async () => {
    const c = json('fails', FC, 'case.json');
    for (const [change, why] of [[{ bubbles: [{ ...c.bubbles[0], expected: 'Rp 19.000' }] }, /정답이 바뀌었/], [{ replay: null }, /재료가 모자라/], [{ bubbles: [c.bubbles[0], { ...c.bubbles[0], id: B2, kind: 'change' }] }, /"화면 바꾸기" 말풍선이 같이/], [null, /찾을 수 없/]]) {
      fs.rmSync(file('verdicts'), { recursive: true, force: true });
      if (change) put(`fails/${FC}/case.json`, { ...c, ...change }); else fs.rmSync(file('fails', FC), { recursive: true });
      reply(BB, 1); settle();
      const done = await approveReply({ bubble: BB, n: 1 });
      assert.equal(done.ok, true);
      assert.match(done.not_promoted, why);
      assert.equal(fs.existsSync(file('paths')), false);
    }
  });
});

describe('✓ 되돌리기', () => {
  it('정답지에서 내려가고 재생기도 안 걷는다 · 파일은 남는다 · 다시 "확인해줘" · 다시 ✓ 하면 v2 로 돌아온다 · 옛 커밋은 그대로', async () => {
    reply(BB, 1); settle();
    await approveReply({ bubble: BB, n: 1 });
    const head = git('rev-parse', 'HEAD');
    assert.equal((await undoApproval({ bubble: BB, n: 1 })).ok, true);
    assert.deepEqual([ready(), listPaths().approved, promotedReplies().size], [[], [], 0]);
    assert.deepEqual(listLibrary().failed.map((r) => [r.id, r.state]), [[FC, 'check']]);
    assert.ok(fs.existsSync(file('paths', PATH, 'spec.mjs')));
    assert.equal(json('paths', PATH, 'path.json').promotions_undone.length, 1);
    assert.equal(fs.readdirSync(file('verdicts', 'undone')).length, 1);
    assert.match((await undoApproval({ bubble: BB, n: 1 })).error, /누른 응답이 아니/);
    assert.equal((await approveReply({ bubble: BB, n: 1 })).path_id, PATH);
    assert.deepEqual([ready()[0].state, json('paths', PATH, 'expected.json').version, listPaths().failed.length], ['ready', 2, 1]);
    assert.doesNotThrow(() => git('merge-base', '--is-ancestor', head, 'HEAD'));
    assert.equal(git('rev-parse', 'origin/main'), git('rev-parse', 'HEAD'));
  });
  it('✓ 뒤에 새 응답이 와서 ✕ 를 눌러도, 먼저 올린 ✓ 를 되돌릴 수 있다 · 정답지에 없는 지난 ✓ 는 그대로 거절', async () => {
    reply(BB, 1); settle();
    await approveReply({ bubble: BB, n: 1 });
    reply(BB, 2); settle();
    await saveVerdict({ bubble: BB, n: 2, ok: false, text: '아직' });
    assert.equal((await undoApproval({ bubble: BB, n: 1 })).path_id, PATH);
    assert.deepEqual([listPaths().approved.length, repliesOf(BB).map((r) => r.verdict?.ok)], [0, [undefined, false]]);
    assert.match((await undoApproval({ bubble: BB, n: 1 })).error, /새 응답 2/);
    assert.match((await undoApproval({ bubble: BB, n: 7 })).error, /없는 응답/);
  });
  it('✕ 나 이미 값을 고친 정답지는 되돌리지 않는다', async () => {
    reply(BB, 1); settle();
    await saveVerdict({ bubble: BB, n: 1, ok: false, text: 'x' });
    assert.equal((await undoApproval({ bubble: BB, n: 1 })).ok, false);
    reply(BB, 2); settle();
    await approveReply({ bubble: BB, n: 2 });
    put(`paths/${PATH}/expected.json`, { ...json('paths', PATH, 'expected.json'), version: 5 }); settle();
    assert.match((await undoApproval({ bubble: BB, n: 2 })).error, /경로 목록에서/);
    assert.equal(repliesOf(BB)[1].verdict.ok, true);
  });
});
