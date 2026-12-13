// M2-1213-AF (D7a) — 경로 · 말풍선 지우기 · "취소됨" · 실제 상태 · 찾을 글.
// 실행: node --test sim/core/store/__tests__/library.test.mjs
import { before, after, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-lib-'));
const bare = path.join(tmp, 'bare.git'), clone = path.join(tmp, 'clone');
const git = (cwd, ...a) => execFileSync('git', a, { cwd, encoding: 'utf8', stdio: 'pipe' }).trim();
const at = (...p) => path.join(clone, ...p);
const has = (...p) => fs.existsSync(at(...p));
const put = (rel, data) => { fs.mkdirSync(path.dirname(at(rel)), { recursive: true }); fs.writeFileSync(at(rel), JSON.stringify(data)); };
const json = (...p) => JSON.parse(fs.readFileSync(at(...p), 'utf8'));
const remote = () => git(bare, 'ls-tree', '-r', '--name-only', 'main').split('\n');
const TRACE = [{ n: 1, app: 'pos', testid: 'pay', label: 'Checkout' }, { n: 2, app: 'cd', label: '7', private: 'phone' }];
let channel, lib, selectPaths;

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
  lib = await import('../library.mjs');
  ({ selectPaths } = await import('../../replay/select.mjs'));
});
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

async function approve(id, bubble_ids = []) {
  await channel.savePath({ pathId: id, pathJson: { id, name: id, status: 'approved', approved_at: '2026-12-12T01:00:00Z', step_count: 2, flow: '판매 → 결제', bubble_ids }, traceSteps: TRACE, specContent: '// v1', approvalEntry: { at: 1 } });
  await channel.saveExpected({ pathId: id, expected: { version: 1, steps: [] } });
}
async function fail(...texts) {
  const r = await channel.saveFailure({
    caseJson: { status: 'failed', state: 'sent', at: '2026-12-12T09:43:00Z', step_count: 2, flow: '판매 → 본인 확인' }, traceSteps: TRACE,
    bubbles: texts.map((text) => ({ entry: { id: null, kind: 'wrong', text, expected: 'Rp 10' }, record: { at: '2026-12-12T09:43:00Z', kind: 'wrong', text, expected: 'Rp 10' } })),
  });
  return { id: r.case_id, bubbles: json('fails', r.case_id, 'case.json').bubbles.map((b) => b.id) };
}
const row = (id) => { const l = lib.listLibrary(); return [...l.approved, ...l.failed].find((r) => r.id === id); };

it('정답지를 지우면 목록 · 무인 재생 목록 · 원격에서 빠진다 · 말풍선과 옛 커밋은 남는다', async () => {
  const { bubble_id } = await channel.saveBubble({ at: '2026-12-12T00:00:00Z', kind: 'change', text: '버튼 크게' });
  await approve('KEEP');
  await approve('GONE', [bubble_id]);
  const old = git(bare, 'rev-parse', 'main');
  assert.deepEqual(selectPaths(clone).map((p) => p.id), ['GONE', 'KEEP']);
  assert.deepEqual(await lib.deletePath('path', 'GONE'), { ok: true, pushed: true });
  assert.deepEqual(selectPaths(clone).map((p) => p.id), ['KEEP']);
  assert.equal(row('GONE'), undefined);
  assert.ok(!remote().some((f) => f.startsWith('paths/GONE/')));
  assert.ok(remote().includes(`bubbles/${bubble_id}.json`));
  assert.match(git(bare, 'show', `${old}:paths/GONE/path.json`), /GONE/); // 이력은 다시 쓰지 않는다
  assert.equal(git(bare, 'merge-base', old, 'main'), old);
  assert.ok(!has('cancels'));
});

it('오답지를 지우면 그 말풍선 · 첨부 · 답도 같이 · 다른 경로가 쓰는 말풍선은 남는다', async () => {
  const [a, b] = [await fail('하나', '같이 씀'), await fail('둘')];
  const [own, shared] = a.bubbles;
  const c = json('fails', b.id, 'case.json');
  put(`fails/${b.id}/case.json`, { ...c, bubbles: [...c.bubbles, { id: shared, kind: 'wrong', text: '같이 씀' }] });
  put(`bubbles/${own}.v2.json`, { id: own, revision: 2, text: '하나 고침' });
  put(`bubbles/files/${own}/1-a.json`, {});
  put(`replies/${own}/1.json`, { n: 1 });
  put(`verdicts/${own}-1.json`, { ok: true });
  git(clone, 'add', '-Af'); git(clone, 'commit', '-qm', 'setup');
  assert.equal((await lib.deletePath('case', a.id)).ok, true);
  assert.equal(remote().filter((f) => f.includes(own)).length, 0);
  assert.ok(has('bubbles', shared + '.json') && has('fails', b.id, 'case.json'));
  assert.equal(git(clone, 'status', '--porcelain'), '');
  assert.equal((await lib.deletePath('case', a.id)).ok, false); // 두 번 눌러도 조용히 거절
});

it('고치는 중 · 확인해줘 인 것을 지우면 "취소됨" · 보냄 · 해결됨은 안 남긴다', async () => {
  const cases = { sent: await fail('a'), fixing: await fail('b'), check: await fail('c'), solved: await fail('d'), again: await fail('e') };
  put(`acks/${cases.fixing.bubbles[0]}.json`, {});
  for (const k of ['check', 'solved', 'again']) put(`replies/${cases[k].bubbles[0]}/1.json`, { n: 1 });
  put(`verdicts/${cases.solved.bubbles[0]}-1.json`, { ok: true });
  put(`verdicts/${cases.again.bubbles[0]}-1.json`, { ok: false }); // ✕ = 다시 고치는 중
  git(clone, 'add', '-A'); git(clone, 'commit', '-qm', 'setup');
  const want = { sent: 'sent', fixing: 'fixing', check: 'check', solved: 'solved', again: 'fixing' };
  for (const [k, c] of Object.entries(cases)) assert.equal(row(c.id).state, want[k], k);
  for (const c of Object.values(cases)) assert.equal((await lib.deletePath('case', c.id)).ok, true);
  for (const k of ['sent', 'solved']) assert.ok(!has('cancels', cases[k].id + '.json'), k);
  for (const k of ['fixing', 'check', 'again']) {
    const { at: when, ...c } = json('cancels', cases[k].id + '.json');
    assert.ok(Date.parse(when));
    assert.deepEqual(c, { id: cases[k].id, kind: 'case', was: want[k], bubbles: cases[k].bubbles });
  }
});

it('말풍선 하나만 지우면 경로는 남고 그 말풍선만 빠진다 · 고치는 중이면 취소됨', async () => {
  const { id, bubbles: [one, two] } = await fail('지울 것', '남길 것');
  put(`acks/${one}.json`, {});
  git(clone, 'add', '-A'); git(clone, 'commit', '-qm', 'setup');
  assert.equal((await lib.deleteBubble(one)).ok, true);
  assert.deepEqual(json('fails', id, 'case.json').bubbles.map((b) => b.id), [two]);
  assert.ok(!has('bubbles', one + '.json'));
  assert.equal(json('cancels', one + '.json').kind, 'bubble');
  assert.deepEqual([row(id).bubbles, row(id).wrong, row(id).state], [1, 1, 'sent']);
  assert.equal((await lib.deleteBubble(two)).ok, true); // 마지막 하나도 된다
  assert.equal(row(id).bubbles, 0);
});

it('찾을 글 = 말풍선 · 정답 · 버튼. 가린 번호 자리는 안 들어간다', async () => {
  const { id } = await fail('포인트가 안 나와');
  assert.deepEqual(row(id).words.split('\n'), ['포인트가 안 나와', 'Rp 10', 'Checkout']);
});

it('이상한 번호로는 아무것도 안 지운다', async () => {
  const head = git(clone, 'rev-parse', 'HEAD');
  for (const bad of ['_test', '..', '', 'a/b', 'nope']) for (const kind of ['case', 'path', 'x']) assert.equal((await lib.deletePath(kind, bad)).ok, false);
  for (const bad of ['BB-', '..', 'FC-1', 'BB-nope']) assert.equal((await lib.deleteBubble(bad)).ok, false);
  assert.equal(git(clone, 'rev-parse', 'HEAD'), head);
  assert.ok(has('paths', 'KEEP', 'path.json'));
});
