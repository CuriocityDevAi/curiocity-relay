// M3-1212-J — 승인 한 번에 저장되는 것(path · expected · trace · spec)이 서로 맞는지, 안 맞으면 아무것도 저장하지 않는지.
// 실행: node --test sim/core/build/__tests__/serve-approval-script.test.mjs   (빈 시험 채널을 만들어 쓴다)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkSaved, inspectScript } from '../../../../scripts/sim-trace-to-playwright.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = 18117, BASE = `http://127.0.0.1:${PORT}`, TOKEN = 'test-token-m3-1212-j';
const SPECS = path.resolve(here, '../../../verify/approved');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'serve-script-'));
const bare = path.join(tmp, 'bare.git'), clone = path.join(tmp, 'clone'), inbox = path.join(tmp, 'inbox');
const git = (cwd, ...a) => execFileSync('git', a, { cwd, encoding: 'utf8' }).trim();
const read = (id, f) => fs.readFileSync(path.join(clone, 'paths', id, f), 'utf8');
const json = (id, f) => JSON.parse(read(id, f));
const paths = () => (fs.existsSync(path.join(clone, 'paths')) ? fs.readdirSync(path.join(clone, 'paths')).sort() : []);
const approvals = () => fs.readdirSync(path.join(inbox, 'approvals')).length;
const made = new Set();

const step = (n, testid, extra = {}) => ({ n, app: 'main', kind: 'click', testid, screen: 'main.' + testid, ...extra });
const WALK = [step(1, 'start'), step(2, 'pay'), step(3, null, { selector: '[role="button"]:contains("Yes")' })];
const value = (expected, more = {}) => ({ key: 'total', testid: 'total', app: 'main', label_ko: '합계', assert_type: 'exact', expected, visible: true, ...more });
const answers = (amount = 'Rp 10', more = {}) => ({
  version: 1, path_id: 'MODEL-1', payment_mode: 'sandbox', locked_at: new Date().toISOString(),
  steps: [{ n: 2, values: [value(amount)] }, { n: 3, values: [value(amount), value('', { testid: 'receipt', assert_type: 'visible' })] }], ...more,
});
async function post(url, body) {
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-sim-token': TOKEN }, body: JSON.stringify(body) });
  const reply = await r.json();
  if (reply.path_id) made.add(reply.path_id);
  return { status: r.status, ...reply };
}
const approve = (trace = WALK, expectedValues = answers(), more = {}) => post('/sim/approvals', { at: new Date().toISOString(), pathId: 'MODEL-1', version: 'code', trace, expectedValues, ...more });
const asked = async (id) => (await (await fetch(`${BASE}/sim/expected/${id}`)).json()).expected;

let proc;
async function boot() {
  proc = spawn(process.execPath, [path.join(here, '..', 'serve.mjs')], {
    env: {
      ...process.env, SIM_APP_DIR: path.join(tmp, 'app'), SIM_OUT: path.join(tmp, 'out'), SIM_PORT: String(PORT), SIM_INBOX: inbox, SIM_STORE_DIR: path.join(tmp, 'store'),
      SIM_SESSION_TOKEN: TOKEN, SIM_CHANNEL: 'on', SIM_CHANNEL_TEST: '', SIM_CHANNEL_REPO: bare, SIM_CHANNEL_DIR: clone,
      GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t',
    }, stdio: 'ignore',
  });
  for (let i = 0; i < 80; i++) {
    if (await fetch(BASE + '/sim-config.json').then((r) => r.ok, () => false)) return;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('serve 가 안 뜸');
}
const stop = () => new Promise((r) => { proc.once('exit', r); proc.kill('SIGKILL'); });

before(async () => {
  git(tmp, 'init', '-q', '--bare', '-b', 'main', bare);
  git(tmp, 'clone', '-q', bare, clone);
  git(clone, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--allow-empty', '-m', 'init');
  git(clone, 'push', '-q', 'origin', 'HEAD:main');
  for (const d of ['app', 'out/shell', 'inbox']) fs.mkdirSync(path.join(tmp, d), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'app/sim.config.json'), JSON.stringify({ id: 'test-app', apps: [{ id: 'main' }], forwards: { host_default: '127.0.0.1', port_default: 9999 } }));
  fs.writeFileSync(path.join(tmp, 'app/expected-candidates.json'), JSON.stringify({ candidates: [{ key: 'due', testid: 'due', app: 'main', assert_type: 'exact', value_type: 'amount' }] }));
  fs.writeFileSync(path.join(tmp, 'out/shell/index.html'), '<!doctype html><html><head></head><body></body></html>');
  await boot();
});
after(async () => {
  if (proc) await stop();
  for (const id of made) fs.rmSync(path.join(SPECS, id + '.spec.mjs'), { force: true });
  fs.rmSync(tmp, { recursive: true, force: true });
});

let first;
test('승인 → 네 파일의 단계 수와 검사 수가 모두 같고, 대본에 정답 값이 들어 있다', async () => {
  first = await approve();
  assert.equal(first.status, 200, JSON.stringify(first));
  assert.deepEqual(first.script, { steps: 3, checks: 3 });
  const id = first.path_id;
  const trace = read(id, 'trace.jsonl').trim().split('\n').map((l) => JSON.parse(l));
  const spec = read(id, 'spec.mjs'), expected = json(id, 'expected.json'), meta = json(id, 'path.json');
  assert.deepEqual(checkSaved({ walked: meta.step_count, steps: trace, expected, spec }), []);
  assert.deepEqual([meta.step_count, trace.length, inspectScript(spec).steps, inspectScript(spec).checks], [3, 3, 3, 3]);
  assert.ok(spec.includes("toHaveText('Rp 10'"));
  assert.equal(git(bare, 'show', `main:paths/${id}/spec.mjs`), spec.trim(), '원격에도 같은 대본');
  assert.equal(fs.readFileSync(first.spec_path, 'utf8'), spec);
  assert.deepEqual([meta.id, meta.model_path_id, expected.path_id], [id, 'MODEL-1', id]);
  // 재생 재료가 없는 기록(옛 기록 · 재료 선언이 없는 앱)은 목록에서 깨지지 않고 "재생 불가"로 읽힌다.
  const row = (await (await fetch(BASE + '/sim/paths')).json()).approved.find((x) => x.id === id);
  assert.deepEqual([row.steps, row.replay_gaps], [3, ['재생 재료가 없는 옛 기록']]);
});

test('어긋나면 승인 자체가 실패하고 이유가 화면용 글(note)로 온다 · 아무것도 저장하지 않는다', async () => {
  const before = [paths(), approvals(), git(bare, 'rev-parse', 'main'), fs.readdirSync(SPECS).length];
  const other = [step(1, 'other')];
  for (const [trace, expected, why] of [
    [[], answers(), /걸은 단계가 없음/],
    [other, null, /정답 값이 같이 오지 않음/],
    [other, answers(), /걷지 않은 단계에 붙어 있음 — 2, 3단계/],
    [other, answers('x', { steps: [{ n: 1, values: [value('1', { assert_type: 'sparkle' })] }] }), /검사 방식 "sparkle" 을 모름/],
    [[step(1, null)], answers('x', { steps: [] }), /1단계에서 누른 것을 다시 찾을 방법/],
  ]) {
    const r = await approve(trace, expected);
    assert.deepEqual([r.status, r.ok, r.error], [400, false, 'script_mismatch']);
    assert.match(r.note, why);
  }
  assert.deepEqual([paths(), approvals(), git(bare, 'rev-parse', 'main'), fs.readdirSync(SPECS).length], before);
});

test('금액 칸은 후보 목록의 규칙(value_type)이 정답 값과 대본에 같이 남는다', async () => {
  const r = await approve([step(1, 'amount')], answers('x', { steps: [{ n: 1, values: [value('#10 · IDR 32,000', { key: 'due', testid: 'due' }), value('IDR 1')] }] }));
  assert.deepEqual(json(r.path_id, 'expected.json').steps[0].values.map((v) => v.value_type), ['amount', undefined]);
  const spec = read(r.path_id, 'spec.mjs');
  assert.ok(spec.includes('IDR\\\\s*32[.,]?000') && spec.includes("toHaveText('IDR 1'"), spec);
  git(clone, 'rm', '-rqf', 'paths/' + r.path_id);
  git(clone, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'clean');
});

test('같은 길 = 같은 id · 다른 길 = 다른 id (앞 정답지를 덮지 않는다) · 셸이 모델 id 로 물으면 최근 정답지', async () => {
  const kept = read(first.path_id, 'expected.json');
  const other = await approve([WALK[0], WALK[2], WALK[1]].map((s, i) => ({ ...s, n: i + 1 })), answers('Rp 20'));
  assert.notEqual(other.path_id, first.path_id);
  assert.deepEqual(paths(), [first.path_id, other.path_id].sort());
  assert.equal(read(first.path_id, 'expected.json'), kept);
  assert.equal((await asked('MODEL-1')).path_id, other.path_id);

  const again = await approve(WALK, answers('Rp 11'));
  assert.equal(again.path_id, first.path_id);
  assert.equal((await asked('MODEL-1')).steps[0].values[0].expected, 'Rp 11');
  assert.ok(read(first.path_id, 'spec.mjs').includes("toHaveText('Rp 11'"));
});

test('같은 길을 다시 승인할 때 확인하는 값이 줄면 한 번 묻고, 그 수를 확인해 주면 저장한다 · 이어진 같은 값이 덜 찍힌 것은 묻지 않는다', async () => {
  const kept = read(first.path_id, 'expected.json');
  const fewer = () => answers('Rp 11', { steps: [{ n: 2, values: [value('Rp 11')] }] });
  for (const more of [{}, { confirm_values: 2 }]) {
    const r = await approve(WALK, fewer(), more);
    assert.deepEqual([r.status, r.ok, r.error, r.values], [409, false, 'fewer_values', 1]);
    assert.match(r.note, /2가지 → 1가지/);
    assert.equal(read(first.path_id, 'expected.json'), kept);
  }
  assert.deepEqual((await approve(WALK, fewer(), { confirm_values: 1 })).script, { steps: 3, checks: 1 });
  const carried = answers('Rp 11');
  assert.deepEqual((await approve(WALK, carried)).script, { steps: 3, checks: 3 });
  carried.steps[1].values.shift(); // 2단계와 같은 'Rp 11' 이 3단계에는 안 찍혔다
  assert.deepEqual((await approve(WALK, carried)).script, { steps: 3, checks: 2 });
  assert.equal((await approve(WALK, answers('Rp 11'))).ok, true);
});

test('정답 값 판을 올리면 대본도 새 값으로 바뀐다 · 못 만들 값이면 올리지 않는다', async () => {
  const id = first.path_id;
  const bad = await post(`/sim/expected/${id}/bump`, answers('x', { steps: [{ n: 9, values: [value('1')] }] }));
  assert.equal(bad.status, 400);
  assert.ok(read(id, 'spec.mjs').includes("toHaveText('Rp 11'"));
  assert.equal((await post(`/sim/expected/${id}/bump`, answers('Rp 12'))).ok, true);
  assert.ok(read(id, 'spec.mjs').includes("toHaveText('Rp 12'"));
  assert.deepEqual(checkSaved({ steps: read(id, 'trace.jsonl').trim().split('\n'), expected: json(id, 'expected.json'), spec: read(id, 'spec.mjs') }), []);
});

test('오답지는 대본이 되지 않는다 — 실패 저장은 대본을 안 만들고, 실패로 되돌린 경로의 대본은 다시 켤 때 치운다', async () => {
  const specs = fs.readdirSync(SPECS);
  const r = await post('/sim/failures', { trace: WALK, pathId: 'MODEL-1', bubbles: [{ id: 1, kind: 'wrong', step: 2, text: '틀림', expected: 'Rp 1', targets: [] }] });
  assert.equal(r.ok, true);
  assert.deepEqual(fs.readdirSync(path.join(clone, 'fails', r.case_id)).sort(), ['case.json', 'trace.jsonl']);
  assert.deepEqual(fs.readdirSync(SPECS), specs);

  const meta = json(first.path_id, 'path.json');
  fs.writeFileSync(path.join(clone, 'paths', first.path_id, 'path.json'), JSON.stringify({ ...meta, status: 'failed' }));
  git(clone, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qam', 'failed');
  git(clone, 'push', '-q', 'origin', 'HEAD:main');
  await stop();
  await boot();
  const spec = path.join(SPECS, first.path_id + '.spec.mjs');
  for (let i = 0; i < 50 && fs.existsSync(spec); i++) await new Promise((r) => setTimeout(r, 100));
  assert.equal(fs.existsSync(spec), false);
  assert.ok(fs.existsSync(path.join(SPECS, [...made].find((id) => id !== first.path_id) + '.spec.mjs')), '정답지 대본은 남는다');
});

test('단계 뒤 레인 화면은 남고(고른 레인 · 화면 id 만) · 값 없이 넣은 까닭도 정답지에 남는다 (M2-1219-A)', async () => {
  const lane_screens = { 1: { main: 'main.home', ghost: 'x.y' }, 2: { main: '081234567890' }, 9: { main: 'main.home' } };
  const r = await approve([step(1, 'order-only'), step(2, 'order-next')], answers('x', { steps: [], no_values_reason: '화면 순서만 본다' }), { replay: { lane_screens } });
  assert.equal(r.status, 200, JSON.stringify(r));
  assert.deepEqual(json(r.path_id, 'path.json').lane_screens, { 1: { main: 'main.home' } });
  assert.equal(json(r.path_id, 'expected.json').no_values_reason, '화면 순서만 본다');
  const listed = (await (await fetch(BASE + '/sim/paths')).json()).approved.find((x) => x.id === r.path_id);
  assert.equal(listed.values, 0);
});

test('저장소에 못 적으면 "승인됨"이라고 하지 않는다', async () => {
  const n = approvals();
  const lock = path.join(clone, '.git/index.lock'); // git add·commit 이 실패한다
  fs.writeFileSync(lock, '');
  fs.chmodSync(path.join(clone, 'paths'), 0o555);
  const r = await approve([step(1, 'late')], answers('x', { steps: [] }));
  fs.chmodSync(path.join(clone, 'paths'), 0o755);
  fs.rmSync(lock, { force: true });
  assert.deepEqual([r.status, r.error], [500, 'save_incomplete']);
  assert.match(r.note, /다 적히지 않았어요/);
  assert.equal(approvals(), n);
});
