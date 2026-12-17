// M2-1213-AF (D7a) · M3-1213-X (D7b) — 경로 · 말풍선 지우기 · "취소됨" · 실제 상태 · 찾을 글.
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
const TRACE = [{ n: 1, app: 'a', testid: 'pay', label: 'Buy now' }, { n: 2, app: 'b', label: '7', private: 'phone' }];
let channel, lib, selectPaths, routes;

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
  routes = (await import('../../build/routes/library.mjs')).default;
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
  assert.deepEqual(row(id).words.split('\n'), ['포인트가 안 나와', 'Rp 10', 'Buy now']);
});

it('이상한 번호로는 아무것도 안 지운다', async () => {
  const head = git(clone, 'rev-parse', 'HEAD');
  for (const bad of ['_test', '..', '', 'a/b', 'nope']) for (const kind of ['case', 'path', 'x']) assert.equal((await lib.deletePath(kind, bad)).ok, false);
  for (const bad of ['BB-', '..', 'FC-1', 'BB-nope']) assert.equal((await lib.deleteBubble(bad)).ok, false);
  assert.equal(git(clone, 'rev-parse', 'HEAD'), head);
  assert.ok(has('paths', 'KEEP', 'path.json'));
});

// ─────────────────── M3-1213-X (D7b) ───────────────────
const REPLAY = { seed: { source: 'seed', data_sha256: 'd', files_sha256: 'f' }, start: { region: 'R', currency: 'idr', register: 'open', login: { a: 'in' } }, customer: { state: 'none' }, fake_phone: {} };
const WALK = ['sell', 'cart', 'pay'].map((testid, i) => ({ n: i + 1, app: 'a', kind: 'click', testid, label: testid, screen: testid, wait_for: [{ app: 'a', testid: 'x' }] }));
const SUM = { key: 'sum', app: 'a', testid: 'sum', label_ko: '합계', assert_type: 'exact', value_type: 'amount', visible: true, expected: 'Rp 32.000' };
const QR = { key: 'qr', app: 'b', testid: 'qr', label_ko: 'QR 그림', assert_type: 'visible', visible: true, expected: '' };
const PAIRS = [{ with: { app: 'a', testid: 'sum' }, see: { app: 'b', testid: 'qr' } }];
async function answers(id, steps, more = {}) {
  await channel.savePath({ pathId: id, pathJson: { id, name: id, status: 'approved', approved_at: '2026-12-12T01:00:00Z', step_count: 3, replay: REPLAY }, traceSteps: WALK, specContent: '// v1', approvalEntry: { at: '2026-12-12T01:00:00Z', kind: 'final' } });
  await channel.saveExpected({ pathId: id, expected: { version: 1, payment_mode: 'sandbox', steps, ...more } });
}
const call = (url, { body = {}, inboxDir = path.join(tmp, 'inbox') } = {}) => {
  for (const r of routes) { const m = r.method === 'POST' && r.path.exec?.(url); if (m) return r.handle({ params: m.slice(1), body, ctx: { channelOn: true, inboxDir, appId: 'app-x' } }); }
  throw new Error('주소 없음 ' + url);
};

it('정답 값을 고치면 이어진 단계가 함께 바뀌고 옛 판이 남는다 · 대본도 새 값', async () => {
  await answers('EDIT', [{ n: 1, values: [SUM] }, { n: 2, values: [SUM] }, { n: 3, values: [{ ...SUM, expected: 'Rp 0' }] }]);
  const seen = lib.pathAnswers('EDIT');
  assert.deepEqual(seen.values.map((v) => [v.from, v.to, v.value]), [[1, 2, 'Rp 32.000'], [3, 3, 'Rp 0']]);
  assert.equal((await lib.changeAnswer({ id: 'EDIT', version: 1, row: 0, was: 'Rp 32.000', value: ' Rp 35.000 ' })).ok, true);
  assert.deepEqual(json('paths', 'EDIT', 'expected.json').steps.map((s) => s.values[0].expected), ['Rp 35.000', 'Rp 35.000', 'Rp 0']);
  assert.deepEqual(json('paths', 'EDIT', 'expected.v1.json').steps.map((s) => s.values[0].expected), ['Rp 32.000', 'Rp 32.000', 'Rp 0']);
  const spec = git(bare, 'show', 'main:paths/EDIT/spec.mjs');
  assert.ok(spec.includes('35') && !/32\[/.test(spec));
  const now = lib.pathAnswers('EDIT');
  assert.equal(now.version, 2);
  const { type, from, to, what, was, now: next, steps } = now.history[0];
  assert.deepEqual([type, from, to, what, was, next, steps], ['expected_edit', 1, 2, 'edit', 'Rp 32.000', 'Rp 35.000', [1, 2]]);
  // 다시 승인해 expected.json 이 통째로 바뀌어도 기록은 남는다
  await answers('EDIT', [{ n: 1, values: [SUM] }]);
  assert.ok(lib.pathAnswers('EDIT').history.some((e) => e.type === 'expected_edit'));
});

it('고치기를 거절: 옛 화면 · 빈 값 · 같은 값 · 금액이 아님 · 번호 · 무효 — 아무것도 안 바뀐다', async () => {
  await answers('NO', [{ n: 1, values: [SUM, QR] }]);
  await answers('VOID', [{ n: 1, values: [SUM] }], { void: true });
  const head = git(clone, 'rev-parse', 'HEAD'), base = { id: 'NO', version: 1, row: 0, was: 'Rp 32.000' };
  for (const bad of [{ version: 2 }, { was: 'Rp 1' }, { row: 9 }, { value: ' ' }, { value: 'Rp 32.000' }, { value: '많이' }, { value: '+62 812 3456 7890' }, { row: 1, was: '', value: '보임' }, { id: 'VOID' }, { id: '..' }, { id: 'nope' }]) {
    const r = await lib.changeAnswer({ ...base, value: 'Rp 1.000', ...bad });
    assert.equal(r.ok, false, JSON.stringify(bad));
    assert.ok(r.error);
  }
  assert.equal(git(clone, 'rev-parse', 'HEAD'), head);
  assert.equal(git(clone, 'status', '--porcelain'), '');
});

it('뺀 값은 재생 대본의 검사에서 빠진다 · 마지막 값은 거절 · 저절로 채우는 짝은 먼저 뺄 수 없다', async () => {
  await answers('CUT', [{ n: 2, values: [SUM, QR] }]);
  const checks = () => selectPaths(clone, { ids: ['CUT'], rules: { also_see: PAIRS } })[0];
  const before = checks();
  assert.equal(before.state, 'ready', before.reason);
  assert.match((await lib.changeAnswer({ id: 'CUT', version: 1, row: 1, was: '', pairs: PAIRS })).error, /합계/);
  assert.equal((await lib.changeAnswer({ id: 'CUT', version: 1, row: 0, was: 'Rp 32.000', pairs: PAIRS })).ok, true);
  const after = checks();
  assert.equal(after.checks, before.checks - 1);
  assert.ok(before.spec.includes('data-testid="sum"') && !after.spec.includes('data-testid="sum"'));
  assert.match((await lib.changeAnswer({ id: 'CUT', version: 2, row: 0, was: '', pairs: PAIRS })).error, /마지막/);
  assert.equal(lib.pathAnswers('CUT').values.length, 1);
  assert.equal(checks().state, 'ready');
});

it('after 가 붙은 짝: 버튼을 누르기 전 단계의 짝 항목은 뺄 수 있고 · 누른 단계부터는 먼저 뺄 수 없다', async () => {
  // WALK = 1 sell · 2 cart · 3 pay — 짝은 3단계(pay)를 누른 때부터만 저절로 채워진다
  const LATER = [{ ...PAIRS[0], after: { app: 'a', testid: 'pay' } }];
  await answers('EARLY', [{ n: 2, values: [SUM, QR] }]);
  await answers('LATE', [{ n: 3, values: [SUM, QR] }]);
  // after 없는 짝이면 2단계라도 거절 — after 짝이면 2단계에는 다시 채우지 않으니 뺄 수 있다
  assert.match((await lib.changeAnswer({ id: 'EARLY', version: 1, row: 1, was: '', pairs: PAIRS })).error, /합계/);
  assert.equal((await lib.changeAnswer({ id: 'EARLY', version: 1, row: 1, was: '', pairs: LATER })).ok, true);
  assert.deepEqual(lib.pathAnswers('EARLY').values.map((v) => v.testid), ['sum']);
  // 누른 단계(3)에서는 after 짝도 다시 채우므로 거절
  assert.match((await lib.changeAnswer({ id: 'LATE', version: 1, row: 1, was: '', pairs: LATER })).error, /합계/);
  assert.equal(lib.pathAnswers('LATE').values.length, 2);
});

it('M3-1217-H · 실제 앱 설정의 QRIS 짝: Generate QR 을 누른 길은 QR 그림만 먼저 못 빼고 · 안 누른 길은 뺄 수 있다', async () => {
  // 경로 목록 "값 빼기" e2e 가 #318 뒤 빨강이던 까닭 — 시험 길이 Generate QR 을 안 눌러 짝이 안 붙었다. 설정 모양이 바뀌어 이 거절이 사라지면 여기서 먼저 빨강.
  const config = JSON.parse(fs.readFileSync(new URL('../../../apps/meros-pos-cd/sim.config.json', import.meta.url), 'utf8'));
  const pairs = config.replay.also_see;
  const AMT = { key: 'amt', app: 'cd', testid: 'qris-amount', label_ko: '손님 화면 QRIS', assert_type: 'exact', value_type: 'amount', visible: true, expected: 'Rp 32.000' };
  const SVG = { key: 'svg', app: 'cd', testid: 'qris-qr-svg', label_ko: 'QR 그림', assert_type: 'visible', visible: true, expected: '' };
  const walk = (last) => ['product-card', 'cart-pay', last].map((testid, i) => ({ n: i + 1, app: 'pos', kind: 'click', testid, label: testid, screen: 'pos', wait_for: [{ app: 'pos', testid }] }));
  for (const [id, last] of [['QRIS-PRESSED', 'qris-generate-btn'], ['QRIS-NOT-YET', 'tender-qris']]) {
    await channel.savePath({ pathId: id, pathJson: { id, name: id, status: 'approved', approved_at: '2026-12-12T01:00:00Z', step_count: 3, replay: REPLAY }, traceSteps: walk(last), specContent: '// v1', approvalEntry: { at: '2026-12-12T01:00:00Z', kind: 'final' } });
    await channel.saveExpected({ pathId: id, expected: { version: 1, payment_mode: 'sandbox', steps: [{ n: 3, values: [AMT, SVG] }] } });
  }
  assert.match((await lib.changeAnswer({ id: 'QRIS-PRESSED', version: 1, row: 1, was: '', pairs })).error, /늘 같이 보는 항목/);
  assert.equal(lib.pathAnswers('QRIS-PRESSED').values.length, 2);
  assert.equal((await lib.changeAnswer({ id: 'QRIS-NOT-YET', version: 1, row: 1, was: '', pairs })).ok, true);
  assert.deepEqual(lib.pathAnswers('QRIS-NOT-YET').values.map((v) => v.testid), ['qris-amount']);
});

it('마지막 실행: 가장 새것 · 망가뜨린 것과 따로 남긴 것은 안 센다 · 고치기 전 실행은 표시', async () => {
  await answers('RUN', [{ n: 1, values: [SUM] }]);
  const dir = path.join(tmp, 'runs');
  const run = (name, at, color, more = {}) => { fs.mkdirSync(path.join(dir, name), { recursive: true }); fs.writeFileSync(path.join(dir, name, 'result.json'), JSON.stringify({ at, boot_ms: 1000, rows: [{ id: 'RUN', color, at: '1단계', want: 'Rp 1', got: 'Rp 2', total_ms: 1000 }], ...more })); };
  process.env.SIM_REPLAY_DIR = dir;
  assert.equal(row('RUN').last_run, null);
  assert.equal(row('RUN').tested, true);
  run('2026-12-12T02-00-00-000Z', '2026-12-12T02:00:00Z', 'green');
  run('2026-12-12T03-00-00-000Z', '2026-12-12T03:00:00Z', 'red');
  run('2026-12-12T04-00-00-000Z', '2026-12-12T04:00:00Z', 'green', { broken: 'x' });
  run('M9-task', '2026-12-12T05:00:00Z', 'green');
  const { result, at: when, before_change, why } = row('RUN').last_run;
  assert.deepEqual([result, when, before_change], ['fail', '2026-12-12T03:00:00Z', false]);
  assert.match(why, /정답 Rp 1 · 나온 값 Rp 2/);
  await lib.changeAnswer({ id: 'RUN', version: 1, row: 0, was: 'Rp 32.000', value: 'Rp 1.000' });
  assert.equal(row('RUN').last_run.before_change, true);
  delete process.env.SIM_REPLAY_DIR;
});

it('지운 길은 비교 기준에서도 빠진다 — 실패로 되돌린 길도 · 승인 기록은 옮겨 두고 다른 길 것은 그대로', async () => {
  const dir = path.join(tmp, 'inbox', 'approvals');
  fs.mkdirSync(dir, { recursive: true });
  const entry = (f, d) => fs.writeFileSync(path.join(dir, f), JSON.stringify(d));
  await approve('A1'); await approve('A2');
  put('paths/A2/path.json', { ...json('paths', 'A2', 'path.json'), status: 'failed' });
  git(clone, 'add', '-A'); git(clone, 'commit', '-qm', 'setup');
  entry('1.json', { pathId: 'cash', walkId: 'A1' });
  entry('2.json', { pathId: 'qris', walkId: 'A2' });
  entry('3.json', { pathId: 'A1', walkId: 'OTHER' });
  entry('4.json', { pathId: 'A2' }); // walkId 가 없던 옛 기록
  for (const id of ['A1', 'A2']) assert.equal((await call(`/sim/paths/path/${id}/delete`)).ok, true);
  assert.deepEqual(fs.readdirSync(dir).sort(), ['3.json', 'removed']);
  assert.deepEqual(fs.readdirSync(path.join(dir, 'removed')).sort(), ['1.json', '2.json', '4.json']);
  const again = await call('/sim/paths/path/A1/delete'); // 다른 탭에서 한 번 더
  assert.deepEqual([again.status, again.ok, again.gone], [409, false, true]);
});

it('✓ 받은 말풍선을 고쳐 다시 보내면 해결됨이 아니다', async () => {
  const { id, bubbles: [b] } = await fail('고칠 것');
  put(`acks/${b}.json`, {});
  put(`replies/${b}/1.json`, { n: 1 });
  put(`verdicts/${b}-1.json`, { ok: true, at: new Date().toISOString() });
  git(clone, 'add', '-A'); git(clone, 'commit', '-qm', 'setup');
  assert.equal(row(id).state, 'solved');
  await new Promise((r) => setTimeout(r, 5));
  assert.equal((await lib.editBubble({ id: b, text: '고칠 것', expected: 'Rp 20', kind: 'wrong', revision: 1 })).ok, true);
  assert.equal(row(id).state, 'sent');
  put(`acks/${b}.v2.json`, {});
  assert.equal(row(id).state, 'fixing');
  put(`replies/${b}/2.json`, { n: 2 });
  assert.equal(row(id).state, 'check');
  put(`verdicts/${b}-2.json`, { ok: true, at: new Date().toISOString() });
  assert.equal(row(id).state, 'solved');
  git(clone, 'add', '-A'); git(clone, 'commit', '-qm', 'setup');
});

it('말풍선 고치기: 새 판이 생기고 옛 판은 남는다 · 케이스의 정답도 바뀐다 · 같이 쓰는 수를 안다', async () => {
  const [a, b] = [await fail('원래 글'), await fail('다른 것')], [one] = a.bubbles;
  const c = json('fails', b.id, 'case.json');
  put(`fails/${b.id}/case.json`, { ...c, bubbles: [...c.bubbles, { id: one, kind: 'wrong', text: '원래 글' }] });
  git(clone, 'add', '-A'); git(clone, 'commit', '-qm', 'setup');
  assert.deepEqual([row(a.id).shared, row(b.id).shared], [{ [one]: 1 }, { [one]: 1 }]);
  const edit = { id: one, text: '고친 글', expected: 'Rp 2.800', kind: 'wrong', revision: 1 };
  assert.equal((await lib.editBubble(edit)).ok, true);
  assert.equal((await lib.editBubble(edit)).ok, false); // 옛 화면에서 또 누름
  for (const id of [a.id, b.id]) assert.equal(json('fails', id, 'case.json').bubbles.find((x) => x.id === one).expected, 'Rp 2.800');
  assert.equal(json('bubbles', one + '.json').text, '원래 글');
  assert.deepEqual(lib.bubbleHistory([one])[one].map((x) => [x.revision, x.text]), [[2, '고친 글'], [1, '원래 글']]);
  for (const bad of [{ text: '', expected: '' }, { kind: 'x' }, { id: 'BB-nope' }]) assert.equal((await lib.editBubble({ ...edit, revision: 2, text: '또', ...bad })).ok, false);
});

it('주소로 열 때: 지워진 번호와 처음부터 없는 번호를 구분한다 (M3-1213-Y)', async () => {
  const { id } = await fail('지울 케이스');
  await approve('GONE-path');
  assert.equal(await lib.deletedAt(id), null); // 아직 있다
  await lib.deletePath('case', id);
  await lib.deletePath('path', 'GONE-path');
  for (const x of [id, 'GONE-path']) assert.ok(Math.abs(Date.parse(await lib.deletedAt(x)) - Date.now()) < 60_000, x);
  for (const x of ['FC-20990101-0000-zzzz', '../x', '_test']) assert.equal(await lib.deletedAt(x), null);
});

// ─────────────────── M3-1213-Z (D7b 뒤처리) ───────────────────
const TOTALS = { key: 'totals', app: 'a', testid: 'totals', label_ko: '여러 줄 값', assert_type: 'exact', visible: true, expected: 'Subtotal\nIDR 32,000\nTOTAL\nIDR 32,000' };

it('여러 줄 값: 한 글자만 고쳐도 줄바꿈이 저장 · 다시 읽기 · 대본에 그대로', async () => {
  await answers('LINES', [{ n: 1, values: [TOTALS] }]);
  const value = 'Subtotal\nIDR 32,000\nTOTAL\nIDR 35,000';
  const url = '/sim/paths/path/LINES/answers/edit';
  assert.equal((await call(url, { body: { version: 1, row: 0, was: TOTALS.expected, value } })).ok, true);
  assert.equal(json('paths', 'LINES', 'expected.json').steps[0].values[0].expected, value);
  assert.equal(lib.pathAnswers('LINES').values[0].value, value);
  assert.ok(selectPaths(clone, { ids: ['LINES'], rules: {} })[0].spec.includes(value.replaceAll('\n', '\\n')));
});

it('잘못 친 금액은 저장하지 않는다 · 제대로 친 금액은 된다', async () => {
  await answers('TYPO', [{ n: 1, values: [SUM] }]);
  const save = (was, value) => lib.changeAnswer({ id: 'TYPO', version: lib.pathAnswers('TYPO').version, row: 0, was, value });
  for (const bad of ['35rb', 'Rp 35 rb', 'Rp 35.00', 'Rp 35,0', 'Rp 35.0000', 'Rp 3.50.000', 'Rp']) assert.match((await save('Rp 32.000', bad)).error ?? '저장됨', /금액으로 읽을 수 없어요/, bad);
  let was = 'Rp 32.000';
  for (const good of ['Rp 35000', 'Rp 1.250.000', 'Rp 0', '-Rp 5.000', '#10 · IDR 35,000']) { assert.equal((await save(was, good)).error, undefined, good); was = good; }
  await answers('CENTS', [{ n: 1, values: [{ ...SUM, expected: 'IDR 32,000.00' }] }]);
  const cents = (value) => lib.changeAnswer({ id: 'CENTS', version: 1, row: 0, was: 'IDR 32,000.00', value });
  assert.equal((await cents('IDR 35,00')).ok, false);
  assert.equal((await cents('IDR 35,000.50')).ok, true);
});

it('실패 이유에는 정규식이 아니라 그때 정답지에 적혀 있던 값', async () => {
  await answers('WHY', [{ n: 1, values: [SUM] }, { n: 3, values: [{ ...SUM, expected: 'Rp 0' }] }]);
  const dir = process.env.SIM_REPLAY_DIR = path.join(tmp, 'runs-why');
  const run = (day, at, want) => { const d = path.join(dir, `${day}T02-00-00-000Z`); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'result.json'), JSON.stringify({ at: `${day}T02:00:00Z`, boot_ms: 0, rows: [{ id: 'WHY', color: 'red', at, want, got: '"Rp 9"' }] })); };
  const why = () => row('WHY').last_run.why;
  run('2026-12-12', '1단계 · a sum', '/(?<![\\p{L}\\d.,]|[-−]\\s*)Rp\\s*32[.,]?000/u');
  assert.equal(why(), '1단계 · a sum · 정답 Rp 32.000 · 나온 값 "Rp 9"');
  assert.equal((await lib.changeAnswer({ id: 'WHY', version: 1, row: 0, was: 'Rp 32.000', value: 'Rp 35.000' })).ok, true);
  assert.match(why(), /정답 Rp 32\.000 ·/); // 고치기 전 실행은 고치기 전 값
  run('2099-01-01', '2단계 · a sum', '/…/u'); // 누르기 직전에 다시 본 앞 단계 값
  assert.match(why(), /정답 Rp 35\.000 ·/);
  run('2099-01-02', '3단계 · a sum', '/…/u');
  assert.match(why(), /정답 Rp 0 ·/);
  run('2099-01-03', '3단계 · a nope', '/…/u'); // 못 찾으면 식을 보이느니 뺀다
  assert.equal(why(), '3단계 · a nope · 나온 값 "Rp 9"');
  delete process.env.SIM_REPLAY_DIR;
});

it('말풍선만 지워도 그 단계 사진이 같이 지워진다 · 다른 말풍선 사진은 남는다', async () => {
  const { id, bubbles: [one, two] } = await fail('사진 있는 것', '남는 것');
  for (const b of [one, two]) put(`fails/${id}/${b}.webp`, 'x');
  git(clone, 'add', '-A'); git(clone, 'commit', '-qm', 'setup');
  assert.equal((await lib.deleteBubble(one)).ok, true);
  assert.deepEqual(remote().filter((f) => f.startsWith(`fails/${id}/`) && f.endsWith('.webp')), [`fails/${id}/${two}.webp`]);
  assert.equal(git(clone, 'status', '--porcelain'), '');
});
