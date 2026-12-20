// M3-1213-C — 입력값은 남기고 번호만 가리는지 · 재료가 빠지면 이유를 말하는지.  실행: node --test sim/core/replay/__tests__/material.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bodyForLog, dataFingerprint, filesFingerprint, hasPhone, hideLongNumbers, hidePhones, hideTyped, replayGaps, scrubExpected, scrubJson, scrubSteps, typedSecrets, waitsFor } from '../material.mjs';
import { buildCheckedScript, walkPathId } from '../../../../scripts/sim-trace-to-playwright.mjs';

const RULES = { digit_key: '^(?:pad-)?key-(\\d+)$', delete_key: '^del$', keep_under: ['money'], keep_inputs: { fields: ['qty', 'float'], labels: ['Counted amount'] }, slots: [{ kind: 'phone', under: ['guest-pad'], fields: ['tel-box'], labels: ['Find guest...'], lookup_labels: ['Find guest...'] }, { kind: 'pin', under: ['plain-pad'] }] };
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

const bare = (label, value) => ({ app: 'a', kind: 'input', testid: null, testids: [], selector: 'body > input', label, value, screen: 's' });
test('글자 칸: 숫자가 든 값은 금액 · 수량 칸 목록에 있을 때만 남고 모르는 칸은 가리고 거절한다', () => {
  const out = scrubSteps([bare('Counted amount', '95000'), bare('Find guest...', '55500001'), bare('Find guest...', 'Lina'), bare('Counted amount 2', '95000'), bare(null, '3'), typed('new-box', 'Lina 5550 0001'), typed('new-box', 'Lina')], RULES);
  assert.deepEqual(out.map((s) => [s.value, s.private, s.lookup]), [
    ['95000', undefined, undefined], ['••••••••', 'phone', true], ['••••', 'phone', true], ['•••••', 'unknown', undefined], ['•', 'unknown', undefined], ['•••• •••• ••••', 'unknown', undefined], ['Lina', undefined, undefined],
  ]);
  const gaps = (s) => { s.wait_for = [{}]; return replayGaps({ replay: replay(), steps: [s] }).join(); };
  assert.equal(gaps(out[0]), '');
  assert.match(gaps(out[1]), /재생 불가 — 2단계에서 손님을 찾았는데/);
  assert.match(gaps(out[4]), /5단계는 금액 · 수량 칸 목록에 없는 칸/);
});

test('번호 꼴: 앞 0 을 뺀 꼴 · 점 · 괄호 · 섞어 나눈 꼴 · 국가번호 · 뒤 8자리만', () => {
  for (const t of ['812-5550-0001', '812 5550 0001', '812.5550.0001', '0812.5550.0001', '(0812) 5550-0001', '(0812)55500001', '(812) 5550 0001', '0812 5550-0001', '0812 - 5550 - 0001',
    '+6281255500001', '6281255500001', '62 812 5550 0001', '+62.812.5550.0001', '+62 (812) 5550-0001', '(62) 812-5550-0001', '+62 (0)812 5550 0001', '0812–5550–0001']) {
    assert.ok(!/\d/.test(hidePhones(`손님 ${t} 님`)), t);
  }
  for (const t of ['55500001', '5550 0001', '5550-0001', 'Budi081255500001']) assert.ok(!/\d/.test(hideLongNumbers(t)), t);
  for (const t of ['Rp 12.500.000', 'IDR 812,555,000', '2026-12-13', 'Order #1024', 'Rp 32.000']) assert.equal(hideLongNumbers(t), t, t);
});

test('가린 칸에 친 숫자는 화면 글 · 메모 · 정답 값에서도 지운다 · 번호가 가려진 값은 보이는지만 본다', () => {
  const walked = [bare('Find guest...', '55500001'), tap('key-1', 'guest-pad'), tap('key-2', 'guest-pad'), tap('del', 'guest-pad'), tap('key-3', 'guest-pad'), tap('key-4', 'guest-pad'), tap('pad-key-7', 'money')];
  const secrets = typedSecrets(walked, RULES);
  assert.deepEqual(secrets, ['55500001', '1234']);
  assert.deepEqual(hideTyped({ t: '끝 5550-0001 · 1234', n: 7, at: '12345' }, secrets), { t: '끝 ••••-•••• · ••••', n: 7, at: '12345' });
  const e = scrubExpected({ steps: [{ n: 1, values: [{ assert_type: 'exact', expected: 'guest 5550 0001' }, { assert_type: 'exact', expected: 'Rp 95.000' }] }] }, secrets);
  assert.deepEqual(e.steps[0].values, [{ assert_type: 'visible', expected: '' }, { assert_type: 'exact', expected: 'Rp 95.000' }]);
});

test('글 속의 번호만 가리고 금액 · 시각 · 지문은 건드리지 않는다', () => {
  for (const t of ['0812-5550-0001', '+6281255500001', '(+62) 812-5550-0001', '081255500001', '81255500001']) assert.equal(hasPhone(`손님 ${t} 님`), true, t);
  for (const t of ['Rp 32.000', 'Rp 8.125.550', '2026-12-13T04:08:12.345Z', 'ab0812555000123', '1500000', '80000000']) assert.equal(hidePhones(t), t, t);
  assert.deepEqual(scrubJson({ phone_partial: '0812', a: [{ text: 'call 081255500001' }], amount: 32000 }), { phone_partial: '••••', a: [{ text: 'call ••••••••••••' }], amount: 32000 });
});

test('비밀번호는 글자까지 다 가린다 · 다리가 가려 보낸 칸은 이름이 무엇이든 비밀번호 칸이다', () => {
  assert.deepEqual(scrubJson({ reqBody: { email: 'a@b.c', password: 'abcd-ef2h' }, client_secret: 'xyz' }), { reqBody: { email: '•••', password: '•••' }, client_secret: '•••' });
  const [s] = scrubSteps([{ n: 1, app: 'a', kind: 'input', selector: 'form > input', label: 'Kata sandi', value: '•••' }]);
  assert.equal(s.private, 'pin');
  assert.equal(s.value, '•••');
});

test('요청 본문: 칸 이름이 있는 JSON 만 내용을 남기고 나머지는 종류와 길이만', () => {
  assert.deepEqual(bodyForLog({ a: 1, password: 'x' }, 'application/json; charset=utf-8'), { a: 1, password: '•••' });
  assert.deepEqual(bodyForLog({ a: 1 }, undefined), { a: 1 });
  assert.equal(bodyForLog(null, 'text/plain'), null);
  for (const [body, type, want] of [
    ['password=가', 'application/x-www-form-urlencoded', { type: 'application/x-www-form-urlencoded', bytes: 12 }],
    ['--b', 'Multipart/Form-Data; boundary=b', { type: 'multipart/form-data', bytes: 3 }],
    [['a', 'b'], 'text/plain;charset=UTF-8', { type: 'text/plain', bytes: 9 }], // 서버 액션: 이름 없는 값의 목록
    ['{"password":"x', 'application/json', { type: 'application/json', bytes: 14 }],
    ['x', undefined, { type: 'unknown', bytes: 1 }],
  ]) assert.deepEqual(bodyForLog(body, type), want);
});

test('정답지: 경로 지문에서 누른 숫자를 지우고 · 보이기만 하면 되는 칸의 글자는 남기지 않는다', () => {
  const e = scrubExpected({ walk: 'b:key-1>b:key-2>a:go', steps: [{ n: 1, values: [{ assert_type: 'visible', expected: '긴 글 전체' }, { assert_type: 'exact', expected: 'Rp 1' }] }] });
  assert.equal(e.walk, 'b:key-•>b:key-•>a:go');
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
