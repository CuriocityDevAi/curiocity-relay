// M3-1213-C — 입력값은 남기고 번호만 가리는지 · 재료가 빠지면 이유를 말하는지.  실행: node --test sim/core/replay/__tests__/material.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { dataFingerprint, filesFingerprint, hasPhone, hidePhones, replayGaps, scrubExpected, scrubJson, scrubSteps, waitsFor } from '../material.mjs';
import { buildCheckedScript, walkPathId } from '../../../../scripts/sim-trace-to-playwright.mjs';

const APPS = new URL('../../../apps/', import.meta.url);
const RULES = { digit_key: '^(?:pad-)?key-(\\d+)$', delete_key: '^del$', keep_under: ['money'], slots: [{ kind: 'phone', under: ['guest-pad'], fields: ['tel-box'] }, { kind: 'pin', under: ['plain-pad'] }] };
const tap = (testid, ...testids) => ({ app: 'a', kind: 'click', testid, testids: [testid, ...testids], selector: `[data-testid="${testid}"]`, label: testid.replace(/\D/g, ''), screen: 's' });
const typed = (testid, value) => ({ app: 'a', kind: 'input', testid, selector: `[data-testid="${testid}"]`, value, screen: 's' });

test('같은 이름의 숫자 버튼이라도 금액 숫자판은 남기고 번호 · PIN 숫자판은 가린다 · 모르는 숫자판도 가린다', () => {
  const out = scrubSteps([tap('pad-key-7', 'money'), tap('pad-key-00', 'money'), tap('pad-key-7', 'plain-pad', 'guest-pad'), tap('key-3', 'guest-pad'), tap('pad-key-7', 'plain-pad'), tap('pad-key-7', 'new-pad'), { ...tap('key-3'), testids: undefined }], RULES);
  assert.deepEqual(out.map((s) => [s.testid, s.private]), [['pad-key-7', undefined], ['pad-key-00', undefined], ['pad-key-•', 'phone'], ['key-•', 'phone'], ['pad-key-•', 'pin'], ['pad-key-•', 'unknown'], ['key-•', 'unknown']]);
  assert.ok(!/\d/.test(JSON.stringify(out.slice(2).map(({ n, ...s }) => s))), '가린 단계에는 숫자가 하나도 없다');
});

test('친 값: 금액 · 수량은 그대로 · 번호는 자리 수만', () => {
  const out = scrubSteps([typed('qty', '12'), typed('float', '1500000'), typed('tel-box', '0812 5550 0001'), typed('memo', '+62 812-5550-0001'), typed('mail', 'x@y.zz')], RULES);
  assert.deepEqual(out.map((s) => [s.value, s.private]), [['12', undefined], ['1500000', undefined], ['•••• •••• ••••', 'phone'], ['+•• •••-••••-••••', 'phone'], ['••••••', 'email']]);
});

test('글 속의 번호만 가리고 금액 · 시각 · 지문은 건드리지 않는다', () => {
  for (const t of ['0812-5550-0001', '+6281255500001', '(+62) 812-5550-0001', '081255500001', '81255500001']) assert.equal(hasPhone(`손님 ${t} 님`), true, t);
  for (const t of ['Rp 32.000', 'Rp 8.125.550', '2026-12-13T04:08:12.345Z', 'ab0812555000123', '1500000', '80000000']) assert.equal(hidePhones(t), t, t);
  assert.deepEqual(scrubJson({ phone_partial: '0812', a: [{ text: 'call 081255500001' }], amount: 32000 }), { phone_partial: '••••', a: [{ text: 'call ••••••••••••' }], amount: 32000 });
});

test('정답지: 경로 지문에서 누른 숫자를 지우고 · 보이기만 하면 되는 칸의 글자는 남기지 않는다', () => {
  const e = scrubExpected({ walk: 'cd:key-1>cd:key-2>pos:pay', steps: [{ n: 1, values: [{ assert_type: 'visible', expected: '영수증 통째 글' }, { assert_type: 'exact', expected: 'Rp 1' }] }] });
  assert.equal(e.walk, 'cd:key-•>cd:key-•>pos:pay');
  assert.deepEqual(e.steps[0].values.map((v) => v.expected), ['', 'Rp 1']);
});

const replay = () => ({
  seed: { source: 'fallback_seed', dev_db_copy: false, files_sha256: 'f', data_sha256: 'd' },
  start: { region: 'R', currency: 'idr', register: 'open', login: { a: 'signed_in' } }, customer: { state: 'first_visit' }, fake_phone: { a: '12' },
});
const steps = () => {
  const s = scrubSteps([tap('go'), tap('key-1', 'guest-pad'), tap('key-2', 'guest-pad'), tap('del', 'guest-pad'), tap('key-3', 'guest-pad'), typed('qty', '12')], RULES);
  s.forEach((x, i) => { x.wait_for = waitsFor(s, i, { paths: { 2: '/o/1a' }, after: { 6: { a: '/done/9' } } }); });
  return s;
};

test('재료가 다 있으면 빈 목록 · 하나라도 지우면 그 이유', () => {
  assert.deepEqual(replayGaps({ replay: replay(), steps: steps() }), []);
  assert.deepEqual(steps()[0].wait_for, [{ app: 'a', path: '/o/*', testid: 'key-•' }]);
  assert.deepEqual(steps()[5].wait_for, [{ app: 'a', path: '/done/*' }]);
  const without = (f) => { const r = replay(), s = steps(); f(r, s); return replayGaps({ replay: r, steps: s }).join(); };
  for (const [f, why] of [
    [(r) => { delete r.seed; }, /시드\) 모름/], [(r) => { r.seed.data_sha256 = null; }, /데이터의 지문/], [(r) => { r.seed.files_sha256 = null; }, /시드 파일의 지문/],
    [(r) => { r.start.currency = null; }, /지역 · 통화/], [(r) => { r.start.register = null; }, /계산대/], [(r) => { r.start.login = {}; }, /로그인/],
    [(r) => { r.customer.state = null; }, /처음 온 사람인지/], [(r) => { r.customer.state = 'none'; }, /손님 상태가 없음/],
    [(_, s) => { s[5].wait_for = []; }, /6단계 뒤에 무엇이/], [(_, s) => { s[5].value = null; }, /6단계에 입력한 값/], [(_, s) => { s[1].private = 'unknown'; }, /2단계는 처음 보는 숫자판/],
  ]) assert.match(without(f), why);
  assert.equal(without((r) => { r.seed.files_sha256 = null; r.seed.dev_db_copy = true; }), '', '개발 DB 복사본은 시드 파일이 없다');
  assert.match(replayGaps({ steps: [] })[0], /옛 기록/);
});

test('대본: 번호 자리에는 가짜 번호 · 지우면 그 자리부터 다시 · 화면이 뜰 때까지 기다린다', () => {
  const { text } = buildCheckedScript({ walked: 6, pathId: 'p', steps: steps(), expected: null, replay: replay() });
  const at = [...text.matchAll(/^ *await page.*fake\('phone', 'a', (\d+)\)/gm)].map((m) => m[1]);
  assert.deepEqual(at, ['0', '1', '1']);
  assert.ok(text.includes("fill('12'") && text.includes("onPath(page, 'a', '/done/*')"));
  assert.ok(!/(click|fill)\(.*•|onScreen\(.*•/.test(text), '가린 글자를 그대로 누르려 하지 않는다');
  assert.equal(walkPathId(steps()), walkPathId(scrubSteps([tap('go'), tap('key-9', 'guest-pad'), tap('key-8', 'guest-pad'), tap('del', 'guest-pad'), tap('key-7', 'guest-pad'), typed('qty', '3')], RULES)), '번호 · 금액이 달라도 같은 길');
});

test('시드 지문: 내용이 바뀌면 바뀌고 매번 달라지는 id 에는 안 흔들린다', () => {
  const rows = (amount, id) => [{ id, title: 'A', variants: [{ id, sku: 'S', prices: [{ id, amount }] }] }, { id, title: 'B', variants: [] }];
  const fp = (r) => dataFingerprint(r, ['title', 'variants[].sku', 'variants[].prices[].amount']);
  assert.equal(fp(rows(1, 'x')), fp(rows(1, 'y').reverse()));
  assert.notEqual(fp(rows(1, 'x')), fp(rows(2, 'x')));
  assert.equal(fp([]), null);
  assert.equal(filesFingerprint('/no/such', ['a']), null);
});

test('실제 앱 설정: 재료 선언이 있고 시드 파일이 실제로 있다 · 손님 화면과 POS 의 번호 숫자판을 안다', () => {
  const dir = new URL('meros-pos-cd/', APPS);
  const cfg = JSON.parse(fs.readFileSync(new URL('sim.config.json', dir), 'utf8'));
  assert.match(filesFingerprint(dir.pathname, cfg.replay.seed_files), /^[0-9a-f]{64}$/);
  const kind = (testid, ...around) => scrubSteps([tap(testid, ...around)], cfg.private_inputs)[0].private;
  assert.equal(kind('key-1', 'keypad-panel'), 'phone');
  assert.equal(kind('key-1', 'keypad-screen'), 'phone');
  for (const pad of ['add-customer-phone-numpad', 'link-customer-numpad', 'customer-link-numpad']) assert.equal(kind('numpad-key-1', pad), 'phone');
  assert.equal(kind('numpad-key-1', 'numeric-keypad', 'late-link-phone'), 'phone');
  assert.equal(kind('numpad-key-1', 'numeric-keypad'), 'pin');
  for (const pad of cfg.private_inputs.keep_under) assert.equal(kind('numpad-key-1', pad), undefined);
});
