// M3-1212-E — 실패 케이스 저장 · 정답지 무효 표시 · 경로 목록. 기록은 어떤 경우에도 사라지지 않는다.
// 실행: node --test sim/core/store/__tests__/channel-failure.test.mjs
import { it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-fail-'));
const bare = path.join(tmp, 'bare.git');
const clone = path.join(tmp, 'clone');
const git = (cwd, ...a) => execFileSync('git', a, { cwd, encoding: 'utf8' }).trim();
const commits = () => Number(git(bare, 'rev-list', '--count', 'main'));
const file = (...p) => path.join(clone, ...p);
const json = (...p) => JSON.parse(fs.readFileSync(file(...p), 'utf8'));
const TRACE = [{ n: 1, app: 'anchor', testid: 'pay' }, { n: 2, app: 'follower', testid: 'ok' }];
let channel;

before(async () => {
  Object.assign(process.env, {
    SIM_CHANNEL_REPO: bare, SIM_CHANNEL_DIR: clone,
    GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t',
  });
  delete process.env.SIM_CHANNEL_TEST;
  git(tmp, 'init', '-q', '--bare', '-b', 'main', bare);
  const seed = path.join(tmp, 'seed');
  git(tmp, 'clone', '-q', bare, seed);
  git(seed, 'commit', '-q', '--allow-empty', '-m', 'init');
  git(seed, 'push', '-q', 'origin', 'HEAD:main');
  channel = await import('../channel.mjs');
  const pathJson = { id: 'P1', name: 'a → b', status: 'approved', approved_at: '2026-12-12T01:00:00Z', step_count: 2, flow: '판매 → 결제' };
  await channel.savePath({ pathId: 'P1', pathJson, traceSteps: TRACE, specContent: '// v1', approvalEntry: { at: 1 } });
  await channel.saveExpected({ pathId: 'P1', expected: { version: 1, steps: ['old'] } });
});
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

it('실패 저장: 커밋 1건에 케이스 + 새 말풍선 · 보낸 말풍선은 다시 안 만든다 · 도구 문제는 케이스 밖 · 정답지 그대로', async () => {
  const sent = await channel.saveBubble({ at: '2026-12-12T02:00:00Z', text: '이미 보냄' });
  const [n, paths] = [commits(), git(bare, 'ls-tree', '-r', 'main', 'paths/')];
  const r = await channel.saveFailure({
    caseJson: { status: 'failed', state: 'sent', at: '2026-12-12T03:00:00Z', step_count: 2 }, traceSteps: TRACE,
    bubbles: [
      { entry: { id: sent.bubble_id ?? channel.listBubbles()[0].id, kind: 'wrong', text: '이미 보냄' } },
      { entry: { id: null, kind: 'wrong', text: '새것', expected: 'Rp 10' }, record: { at: '2026-12-12T03:00:00Z', kind: 'wrong', text: '새것', expected: 'Rp 10' } },
      { entry: { id: null, kind: 'tool', text: '도구' }, record: { at: '2026-12-12T03:00:01Z', kind: 'tool', text: '도구' } },
    ],
  });
  assert.equal(r.pushed, true);
  assert.equal(commits(), n + 1);
  assert.equal(git(bare, 'ls-tree', '-r', 'main', 'paths/'), paths);
  const saved = json('fails', r.case_id, 'case.json');
  assert.deepEqual(saved.bubbles.map((b) => b.text), ['이미 보냄', '새것']);
  assert.equal(json('bubbles', saved.bubbles[1].id + '.json').fail_case_id, r.case_id);
  const tool = channel.listBubbles(Infinity).find((b) => b.kind === 'tool');
  assert.equal(tool.fail_case_id, undefined);
  assert.equal(channel.listBubbles(Infinity).length, 3);

  const list = channel.listPaths();
  assert.deepEqual(list.approved.map((p) => p.id), ['P1']);
  assert.deepEqual(list.failed.map((p) => [p.id, p.bubbles, p.state]), [[r.case_id, 2, 'sent']]);
  assert.equal(channel.loadPathRecord('case', r.case_id).trace.length, 2);
  assert.equal(channel.loadPathRecord('case', '../paths'), null);
});

it('되돌린 정답지: 오답지에 보이고 비교 기준·대본에서 빠진다 → 새로 승인해도 실패 기록과 v1 이 남는다', async () => {
  const p = json('paths', 'P1', 'path.json');
  const e = json('paths', 'P1', 'expected.json');
  fs.writeFileSync(file('paths', 'P1', 'path.json'), JSON.stringify({ ...p, status: 'failed', failed_at: '2026-12-12T04:00:00Z', fail_state: 'sent' }));
  fs.writeFileSync(file('paths', 'P1', 'expected.json'), JSON.stringify({ ...e, void: { note: '무효' } }));
  git(clone, 'commit', '-qam', 'mark');
  assert.equal(channel.isFailedPath('P1'), true);
  assert.equal(channel.loadExpected('P1'), null);
  assert.equal((await channel.loadApprovedSpecs(path.join(tmp, 'specs'))).count, 0);
  assert.ok(channel.listPaths().failed.some((x) => x.id === 'P1' && x.kind === 'path'));
  assert.deepEqual(channel.listPaths().approved, []);

  const before = channel.listPaths().failed.length;
  await channel.savePath({ pathId: 'P1', pathJson: { ...p, approved_at: '2026-12-12T05:00:00Z' }, traceSteps: TRACE, specContent: '// v2', approvalEntry: { at: 2 } });
  await channel.saveExpected({ pathId: 'P1', expected: { version: 1, steps: ['new'] } });
  assert.deepEqual(channel.listPaths().approved.map((x) => x.id), ['P1']);
  assert.equal(channel.listPaths().failed.length, before); // 실패 기록은 fails/ 로 옮겨 적혀 그대로 보인다
  assert.deepEqual([channel.loadExpected('P1').version, channel.loadExpected('P1').steps], [2, ['new']]);
  assert.deepEqual([json('paths', 'P1', 'expected.v1.json').steps, json('paths', 'P1', 'expected.v1.json').void.note], [['old'], '무효']);
  assert.equal(git(bare, 'log', '--diff-filter=D', '--oneline', 'main'), '');
});

it('같은 번호로 다시 저장 = 새 판 (M3-1212-H) · 옛 파일 보존 · 읽을 때는 1개 · 옛 확인은 물려받지 않음', async () => {
  const first = await channel.saveBubble({ at: '2026-12-12T04:00:00Z', text: '처음' });
  const id = first.bubble_id;
  const old = fs.readFileSync(file('bubbles', id + '.json'), 'utf8');
  fs.mkdirSync(file('acks'), { recursive: true });
  fs.writeFileSync(file('acks', id + '.json'), '{}');
  assert.deepEqual(channel.checkAcks([id]).acked, [id]);
  const again = await channel.saveBubble({ id, at: '2026-12-12T05:00:00Z', text: '고침' });
  assert.deepEqual([again.bubble_id, again.pushed], [id, true]);
  assert.equal(fs.readFileSync(file('bubbles', id + '.json'), 'utf8'), old);
  const v2 = json('bubbles', id + '.v2.json');
  assert.deepEqual([v2.id, v2.revision, v2.at, v2.edited_at], [id, 2, '2026-12-12T04:00:00Z', '2026-12-12T05:00:00Z']);
  assert.deepEqual(channel.listBubbles(Infinity).filter((b) => b.id === id).map((b) => b.text), ['고침']);
  assert.deepEqual(channel.checkAcks([id]).acked, []);
  fs.writeFileSync(file('acks', id + '.v2.json'), '{}');
  assert.deepEqual(channel.checkAcks([id]).acked, [id]);
});
