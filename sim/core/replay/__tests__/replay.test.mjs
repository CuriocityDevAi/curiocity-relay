// M3-1213-G (L3) — 재생기가 초록을 함부로 내지 않는지 · 재생 불가를 숨기지 않는지.  실행: node --test sim/core/replay/__tests__/replay.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { scrubStep } from '../material.mjs';
import { addAlsoSee, holdsAt, INTERACTIVE, phoneFor, pressOf, sameButton, selectPaths } from '../select.mjs';
import { exitCodeOf, parseArgs, readResult, table } from '../run.mjs';
import { ROOT } from '../stack.mjs';

const RULES = { clean: { app: 'b', idle: 'home', absent: ['old-qr'] }, test_customer: { name: 'Guest A', phone_tail: '00001234' }, also_see: [{ with: { app: 'b', testid: 'sum' }, see: { app: 'b', testid: 'qr' } }] };
const step = (n, o = {}) => ({ n, app: 'a', kind: 'click', selector: `[data-testid="t${n}"]`, testid: `t${n}`, name: null, label: null, value: null, screen: 's', wait_for: [{ app: 'a', testid: 'x' }], ...o });
const REPLAY = { schema: 1, seed: { source: 'fallback_seed', dev_db_copy: false, files_sha256: 'f', data_sha256: 'd' }, start: { region: 'R', currency: 'idr', register: 'open', login: { a: 'signed_in' } }, customer: { state: 'none' }, fake_phone: { a: '0812', b: '12' } };
const SUM = { app: 'b', testid: 'sum', assert_type: 'exact', expected: 'Rp 1', visible: true };

function channel(paths) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'replay-test-'));
  for (const [id, { meta = {}, steps = [step(1)], values = [SUM] }] of Object.entries(paths)) {
    const d = path.join(dir, 'paths', id);
    fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, 'path.json'), JSON.stringify({ id, name: id, status: 'approved', step_count: steps.length, replay: REPLAY, ...meta }));
    fs.writeFileSync(path.join(d, 'trace.jsonl'), steps.map((s) => JSON.stringify(s) + '\n').join(''));
    fs.writeFileSync(path.join(d, 'expected.json'), JSON.stringify({ steps: [{ n: 1, values }], alerts: [] }));
  }
  return dir;
}

test('승인된 길만 고르고 재생 불가는 이유와 함께 남긴다 · 실패로 저장한 길은 정답이 아니다', () => {
  const dir = channel({ good: {}, old: { meta: { replay: undefined } }, failed: { meta: { status: 'failed' } }, copy: { meta: { replay: { ...REPLAY, seed: { ...REPLAY.seed, dev_db_copy: true } } } }, empty: { values: [] }, short: { meta: { step_count: 2 } } });
  const got = Object.fromEntries(selectPaths(dir, { rules: RULES }).map((p) => [p.id, p.reason ?? p.state]));
  assert.deepEqual(Object.keys(got).sort(), ['copy', 'empty', 'good', 'old', 'short']);
  assert.equal(got.good, 'ready');
  assert.match(got.old, /다시 승인 필요/);
  assert.match(got.copy, /개발 DB 복사본/);
  assert.match(got.empty, /확인하는 값이 하나도 없음/);
  assert.match(got.short, /걸은 단계 2 ≠/);
  assert.throws(() => selectPaths(dir, { ids: ['good', 'typo'], rules: RULES }), /채널에 없는 길: typo/);
  assert.deepEqual(selectPaths(fs.mkdtempSync(path.join(os.tmpdir(), 'replay-test-')), { rules: RULES }), []);
});

test('대본: 시작 때 앞 손님 화면을 보고 · 금액이 보이면 그 옆의 QR 도 본다', () => {
  const [p] = selectPaths(channel({ good: {} }), { rules: RULES });
  assert.match(p.spec, /시작 · 앞 손님 화면이 비었는지[\s\S]*home[\s\S]*old-qr[^\n]*toHaveCount\(0/);
  assert.match(p.spec, /\[data-testid="qr"\]:visible'\)\.first\(\)\)\.toBeVisible\(\)/);
  assert.equal(p.checks, 2);
  const both = { steps: [{ n: 1, values: [SUM, { app: 'b', testid: 'qr', visible: true, assert_type: 'visible' }] }] };
  assert.deepEqual(addAlsoSee(both, RULES.also_see), both);
  assert.equal(addAlsoSee({ steps: [{ n: 1, values: [{ ...SUM, visible: false }] }] }, RULES.also_see).steps[0].values.length, 1);
});

test('M2-1217-G · after 가 붙은 짝: Generate QR 전 단계에는 QR 을 요구하지 않고 · 누른 단계부터는 요구한다', () => {
  const AMT = { app: 'cd', testid: 'qris-amount', assert_type: 'exact', expected: 'Rp 32.000', visible: true };
  const PAIRS = [{ with: { app: 'cd', testid: 'qris-amount' }, see: { app: 'cd', testid: 'qris-qr-svg' }, after: { app: 'pos', testid: 'qris-generate-btn' } }];
  const walked = [step(1, { app: 'pos', testid: 'checkout-pay-qris' }), step(2, { app: 'pos', testid: 'qris-generate-btn' }), step(3, { app: 'pos', testid: 'qris-simulate-btn' })];
  const exp = { steps: [{ n: 1, values: [AMT] }, { n: 2, values: [AMT] }, { n: 3, values: [AMT] }] };
  const qr = (out) => out.steps.map((s) => s.values.some((v) => v.testid === 'qris-qr-svg' && v.assert_type === 'visible'));
  // 전 단계(1) = 금액만 보이고 QR 은 아직 — 요구 안 함 · 누른 단계(2) 와 그 뒤(3) = 요구함
  assert.deepEqual(qr(addAlsoSee(exp, PAIRS, walked)), [false, true, true]);
  // 누른 적이 없는 길 · 걸은 기록을 모를 때 = after 짝은 채우지 않음
  assert.deepEqual(qr(addAlsoSee(exp, PAIRS, walked.filter((t) => t.testid !== 'qris-generate-btn'))), [false, false, false]);
  assert.deepEqual(qr(addAlsoSee(exp, PAIRS)), [false, false, false]);
  // after 가 없는 짝은 예전처럼 모든 단계에서 요구 (다른 항목의 보호는 그대로)
  const plain = PAIRS.map(({ after, ...p }) => p);
  assert.deepEqual(qr(addAlsoSee(exp, plain, walked)), [true, true, true]);
  // 다른 앱의 같은 이름 버튼은 누른 것으로 치지 않음
  assert.deepEqual(qr(addAlsoSee(exp, PAIRS, walked.map((t) => ({ ...t, app: 'cd' })))), [false, false, false]);
});

test('M2-1217-G · 대본: QRIS 길 모양(4단계 금액만 · 5단계 Generate QR)에서 4단계에는 QR 을 요구하지 않는다', () => {
  const rules = { ...RULES, also_see: [{ with: { app: 'b', testid: 'sum' }, see: { app: 'b', testid: 'qr' }, after: { app: 'a', testid: 't2' } }] };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'replay-test-'));
  const d = path.join(dir, 'paths', 'qris');
  fs.mkdirSync(d, { recursive: true });
  const steps = [step(1), step(2), step(3)];
  fs.writeFileSync(path.join(d, 'path.json'), JSON.stringify({ id: 'qris', name: 'qris', status: 'approved', step_count: 3, replay: REPLAY }));
  fs.writeFileSync(path.join(d, 'trace.jsonl'), steps.map((s) => JSON.stringify(s) + '\n').join(''));
  fs.writeFileSync(path.join(d, 'expected.json'), JSON.stringify({ steps: [{ n: 1, values: [SUM] }, { n: 2, values: [SUM] }], alerts: [] }));
  const [p] = selectPaths(dir, { rules });
  assert.equal(p.state, 'ready', p.reason);
  const qrIn = (n) => /\[data-testid="qr"\]/.test(p.spec.split("await test.step('#")[n] ?? '');
  assert.equal(qrIn(1), false, '1단계(누르기 전)에 QR 요구가 붙음');
  assert.equal(qrIn(2), true, '2단계(누른 단계)에 QR 요구가 없음');
  assert.equal(p.checks, 3);
});

test('손님 찾기: 시험 손님을 고른 길은 안내 글과 이름으로 누르고, 다른 손님을 고른 길은 재생 불가', () => {
  const find = step(1, { testid: null, selector: 'div > input', kind: 'input', label: 'Find...', value: '•••', private: 'phone', lookup: true });
  const row = (label, pick) => step(2, { testid: null, selector: `[role="dialog"]:contains("${label}")`, label, ...(pick ? { pick } : {}) });
  const [a, b] = selectPaths(channel({ a: { steps: [find, row('Guest A', true)] }, b: { steps: [find, row('Guest B')] } }), { rules: RULES });
  assert.equal(a.state, 'ready', a.reason);
  assert.deepEqual(a.env, { SIM_REPLAY_PHONE: '00001234' });
  assert.match(a.spec, /getByPlaceholder\('Find\.\.\.', \{ exact: true \}\)\.first\(\)\.fill\(/);
  assert.match(a.spec, /locator\('\[role="dialog"\]:visible'\)\.getByText\('Guest A', \{ exact: true \}\)\.first\(\)\.click\(/);
  assert.match(b.reason, /시험 손님을 고르지 않아/);
  const [direct] = selectPaths(channel({ c: { steps: [step(1), row('Guest B')] } }), { rules: RULES });
  assert.match(direct.reason, /2단계에서 누른 자리가 팝업 전체로 적혀/);
});

test('번호: 처음 온 손님은 매번 새 번호 · 전에 온 손님은 심어 둔 번호 · 자릿수가 다르면 재생 불가', () => {
  const keys = (n, app = 'b') => Array.from({ length: n }, (_, i) => step(i + 1, { app, testid: 'key-•', private: 'phone' }));
  const ask = (state, steps) => phoneFor({ replay: { ...REPLAY, customer: { state } }, steps, customer: RULES.test_customer });
  const first = new Set(Array.from({ length: 20 }, () => ask('first_visit', keys(10)).phone));
  assert.ok(first.size > 15 && [...first].every((p) => /^12\d{8}$/.test(p)));
  assert.equal(ask('returning', keys(10)).phone, '1200001234');
  assert.equal(ask('returning', keys(12, 'a')).phone, '081200001234');
  assert.equal(ask('returning', [...keys(11), step(12, { app: 'b', testid: 'del', erases: true })]).phone, '1200001234');
  assert.match(ask('returning', keys(9)).gap, /9자리/);
  assert.match(ask('first_visit', [...keys(1), ...keys(1, 'a')]).gap, /두 화면/);
});

const result = (o = {}, t = {}) => ({ suites: [{ specs: [{ tests: [{ status: 'expected', results: [{ status: 'passed', duration: 5, steps: [{ title: '#1 · a' }, { title: '#2 · a' }, { title: '끝 · 지켜보기' }], attachments: [], ...o }], ...t }] }] }] });
test('초록의 조건을 하나라도 못 채우면 빨강', () => {
  assert.equal(readResult(result(), 2, 0).color, 'green');
  const reds = {
    '종료 코드': [result(), 2, 1], '결과 파일 없음': [null, 2, 0], '시험 0개': [{ suites: [] }, 2, 0], '건너뜀': [result({ status: 'skipped' }, { status: 'skipped' }), 2, 0],
    '덜 걸음': [result(), 3, 0], '다시 해서 통과': [result({}, { status: 'flaky' }), 2, 0], '불러오기 오류': [{ ...result(), errors: [{ message: 'boom' }] }, 2, 0],
  };
  for (const [why, args] of Object.entries(reds)) assert.equal(readResult(...args).color, 'red', why);
  const bad = { title: '#2 · a', error: { message: 'x' } };
  const red = readResult(result({ status: 'failed', steps: [{ title: '#1 · a' }, bad], errors: [{ message: "Error: expect(locator).toHaveText(expected) failed\n\nLocator: locator('iframe#frame-b').contentFrame().locator('[data-testid=\"sum\"]:visible').first()\nExpected: \"Rp 1\"\nReceived: \"Rp 2\"\n" }] }, { status: 'unexpected' }), 2, 1);
  assert.deepEqual([red.at, red.want, red.got], ['2단계 · b sum', '"Rp 1"', '"Rp 2"']);
});

test('종료 코드: 빨강이면 1 · 재생 불가는 --strict 일 때만 1 · 표에는 둘 다 보인다', () => {
  const green = { id: 'g', state: 'ready', color: 'green' }, red = { id: 'r', state: 'ready', color: 'red' }, no = { id: 'n', state: 'unreplayable', reason: '이유' };
  assert.deepEqual([[green], [green, red], [green, no], []].map((r) => [exitCodeOf(r, false), exitCodeOf(r, true)]), [[0, 0], [1, 1], [0, 1], [0, 0]]);
  assert.equal(exitCodeOf([{ id: 'x', state: 'ready' }], false), 1, '걷지 못한 길을 초록으로 세지 않는다');
  assert.match(table([red, no]), /빨강[\s\S]*재생 불가[\s\S]*이유/);
});

test('옵션을 잘못 적으면 조용히 넘어가지 않고 오류(2)', () => {
  for (const argv of [['--path', 'x'], ['--paths'], ['--paths', ''], ['--paths', ','], ['--sha', '--strict']]) assert.throws(() => parseArgs(['--app', 'x', ...argv]), undefined, argv.join(' '));
  const run = (...a) => spawnSync('bash', [path.join(ROOT, 'scripts/sim-replay.sh'), ...a], { encoding: 'utf8' });
  assert.equal(run('--nope', 'x').status, 2);
  assert.deepEqual([run('--fork-sha').status, run('--fork-sha', '--strict', 'x').status], [2, 2]);
  const gone = run('--channel', '/no/such/dir');
  assert.equal(gone.status, 2);
  assert.match(gone.stderr, /초록도 빨강도 아님/);
});

test('손님 줄: 이름표가 있으면 손님 id 를 지우고 남겨 이름표로 누른다 · 시험 손님이 아니면 재생 불가', () => {
  const rules = { customers: ['Guest A'], customer_row: 'row_' };
  const tap = (label, ...testids) => scrubStep({ app: 'a', kind: 'click', testid: testids[0] ?? null, testids, selector: 'x', label, screen: 's' }, 1, rules);
  const row = tap('Guest A', 'row-name_c1', 'row_c1');
  assert.deepEqual([row.pick, row.testid], [true, null]);
  assert.doesNotMatch(JSON.stringify(row), /c1/);
  assert.equal(tap('Guest A').pick, true, '이름표가 없는 앱');
  assert.equal(tap('Guest A', 'other').pick, undefined);
  assert.equal(tap('Guest B', 'row_c2').stranger, true);

  const wait = { wait_for: [{ app: 'a', testid: 'x' }] };
  const [a, b] = selectPaths(channel({ a: { steps: [{ ...row, ...wait }] }, b: { steps: [{ ...tap('Guest B', 'row_c2'), ...wait }] } }), { rules: { ...RULES, customer_row: 'row_' } });
  assert.equal(a.state, 'ready', a.reason);
  assert.match(a.spec, /\[data-testid="row_' \+ process\.env\.SIM_REPLAY_GUEST \+ '"\], ' \+ ':not\(.*:text-is\("Guest A"\)'\)\.first\(\)\.click\(/);
  assert.match(b.reason, /시험 손님이 아니라/);
});

test('스스로 사라지지 않는 것은 마지막에 떠 있었을 때만 끝까지 지켜본다 · PIN 을 누른 길은 재생 불가', () => {
  const rules = { ...RULES, stays: [{ app: 'b', testid: 'sum' }] };
  const [a, pin] = selectPaths(channel({ a: {}, pin: { steps: [step(1, { testid: 'key-•', private: 'pin' })] } }), { rules });
  assert.match(a.spec, /계속 떠 있는지[\s\S]*"sum"[\s\S]*toBe\('보임'\)/);
  assert.match(pin.reason, /PIN 을 누른 길/);
  const [gone] = selectPaths(channel({ a: { values: [SUM, { ...SUM, testid: 'z' }].slice(1) } }), { rules });
  assert.doesNotMatch(gone.spec, /계속 떠 있는지/);
});

test('표: 이름이 같은 길은 무엇이 다른지 붙인다', () => {
  const row = (id, name, hint) => ({ id, name, hint, color: 'green' });
  const text = table([row('1', '판매', '7단계'), row('2', '판매', '9단계 · 손님 찾기'), row('3', '환불', '3단계')]);
  assert.match(text, /판매 \(7단계\)[\s\S]*판매 \(9단계 · 손님 찾기\)[\s\S]*\| 환불 \|/);
});

test('누른 것이 기록된 버튼의 안쪽이면 같은 버튼 · 옆 카드나 카드 안의 다른 버튼이면 아니다', () => {
  // 화면 조각 흉내: testid · 버튼인지 · 부모
  const el = (id, button, parent) => ({ id, button, parentElement: parent ?? null, getAttribute: () => id,
    closest(sel) { for (let c = this; c; c = c.parentElement) if (sel === 'BTN' ? c.button : c.id) return c; return null; } });
  const list = el('list', false), card = el('a_card', true, list), image = el('a_image', false, card), badge = el(null, false, image), heart = el('heart', true, image), next = el('b_image', false, el('b_card', true, list));
  const judge = (hit, want) => { const p = pressOf(hit, 'BTN'); return sameButton(p.at, want, p) === want; };
  assert.equal(judge(image, 'a_card'), true);
  assert.equal(judge(badge, 'a_card'), true, '이름표 없는 안쪽');
  assert.equal(judge(card, 'a_card'), true);
  assert.equal(judge(next, 'a_card'), false, '옆 카드');
  assert.equal(judge(heart, 'a_card'), false, '카드 안의 다른 버튼');
  assert.equal(judge(image, 'list'), false, '버튼이 아닌 바깥 묶음');
  assert.equal(judge(card, 'a_image'), false, '기록된 것의 바깥을 누름');
  assert.equal(sameButton('a_image', 'a_card', pressOf(next, 'BTN')), 'a_image', '다른 누름의 정보는 쓰지 않는다');
  assert.equal(sameButton('a_image', 'a_card', undefined), 'a_image');
  const bridge = fs.readFileSync(path.join(ROOT, 'sim/core/bridge/bridge.js'), 'utf8');
  assert.equal(new Function(/const INTERACTIVE = [\s\S]*?;/.exec(bridge)[0] + ' return INTERACTIVE;')(), INTERACTIVE);
});

test('고른 손님의 이름은 처음 나온 단계에서 계속 보이는지 본다 · 늦게 읽혔으면 손님을 정한 단계로 당긴다', () => {
  const name = { app: 'a', testid: 'who', assert_type: 'exact', expected: 'Guest (A)', visible: true }, at = (...ns) => ({ steps: ns.map((n) => ({ n, values: [name] })) });
  const steps = [step(1), step(2, { pick: true }), step(3), step(4), step(5)], holds = [{ app: 'a', testid: 'who', after_pick: true }];
  const when = (e, s = steps) => [...holdsAt(e, s, holds).keys()];
  assert.deepEqual([when(at(3)), when(at(3, 4)), when(at(4)), when(at()), when(at(4), steps.map((s) => ({ ...s, pick: undefined })))], [[3], [3], [3], [], [4]]);
  const [p] = selectPaths(channel({ a: { values: [name, SUM] } }), { rules: { ...RULES, holds } });
  assert.equal(p.state, 'ready', p.reason);
  const line = /await holds\(page, .*"who".*, new RegExp\((.*), 'u'\), 'iframe#frame-a .*'\);/.exec(p.spec);
  assert.ok(new RegExp(new Function('return ' + line[1])(), 'u').test(' Guest (A) '));
  assert.equal(p.checks, 3);
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'replay-test-')), 's.mjs');
  fs.writeFileSync(file, p.spec);
  assert.equal(spawnSync(process.execPath, ['--check', file]).status, 0, '만든 대본의 문법');
});

test('앞 손님 화면에서 누른 것으로 시작한 길은 재생 불가', () => {
  const [p] = selectPaths(channel({ a: { steps: [step(1, { app: 'b', testid: 'skip' }), step(2)] } }), { rules: RULES });
  assert.match(p.reason, /앞 손님 화면에서 누른 것/);
});
