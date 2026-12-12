// 설계심 대본 생성기 단위 시험 (M0-1207-K · M3-1212-J).
// 실행: node --test scripts/__tests__/sim-trace-to-playwright.test.mjs
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  GENERATOR_VERSION, buildCheckedScript, buildScript, checkSaved, countExpected, generate, inspectScript, loadExpected,
  readFailConditions, regenerateStale, scanPaths, walkPathId,
} from '../sim-trace-to-playwright.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES = path.join(here, 'fixtures', 'sim-expected-r3');
const fixture = (f) => path.join(FIXTURES, f);
const json = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const TRACE = fs.readFileSync(fixture('trace.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const EXPECTED = json(fixture('expected-sandbox.json'));
const tmpDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'sim-script-'));
const put = (file, body) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, typeof body === 'string' ? body : JSON.stringify(body)); };
const script = (over = {}) => buildScript({ pathId: 'p', steps: TRACE, expected: EXPECTED, ...over });
const oneValue = (v) => script({ expected: { steps: [{ n: 1, values: [{ testid: 'x', app: 'pos', ...v }] }] } }).text;

describe('payment_mode 가드', () => {
  test('sandbox 는 허용됨', () => assert.equal(loadExpected(fixture('expected-sandbox.json')).paymentMode, 'sandbox'));
  test('live 는 오류를 던진다', () => assert.throws(() => loadExpected(fixture('expected-live.json')), /payment_mode="live"/));
  test('경로가 없으면 null', () => assert.equal(loadExpected(undefined), null));
});

describe('실패를 삼키지 않는다', () => {
  test('만든 대본에 catch · try · soft · skip · if 가 없다', () => assert.deepEqual(inspectScript(script().text).swallows, []));
  test('삼키는 코드가 섞이면 잡아낸다 (글자값 안의 낱말은 세지 않는다)', () => {
    const { text } = script();
    for (const bad of ['await x.click().catch(() => {});', 'try { await x(); } catch {}', 'expect.soft(x).toBe(1);', 'test.skip();', 'if (ok) await x();']) {
      assert.equal(inspectScript(text + '\n' + bad).swallows.length, 1, bad);
    }
    assert.deepEqual(inspectScript(oneValue({ assert_type: 'exact', expected: "it's .catch( try { if (" })).swallows, []);
  });
  test('옮기지 못하는 것은 주석으로 넘기지 않고 오류', () => {
    const cases = [
      [{ steps: [] }, /걸은 단계가 없음/],
      [{ steps: [{ app: 'pos', kind: 'click' }], expected: null }, /다시 찾을 방법/],
      [{ steps: [{ app: 'pos', kind: 'swipe', testid: 'a' }], expected: null }, /"swipe" 을 모름/],
      [{ steps: [{ n: 1, app: 'pos', testid: 'a' }, { n: 3, app: 'pos', testid: 'b' }], expected: null }, /순서가 끊김/],
      [{ expected: { steps: [{ n: 1, values: [{ testid: 'x', assert_type: 'sparkle' }] }] } }, /"sparkle" 을 모름/],
      [{ expected: { steps: [{ n: 1, values: [{ assert_type: 'exact' }] }] } }, /testid/],
      [{ expected: json(fixture('expected-missing-step.json')) }, /걷지 않은 단계.*99단계/],
      [{ expected: { steps: [], absent_asserts: [{ targets: [{ app: 'pos', testid: '(screen)' }] }] } }, /화면 전체는 검사할 수 없음/],
    ];
    for (const [over, why] of cases) assert.throws(() => script(over), why);
  });
  test('걸은 기록의 깨진 줄을 건너뛰지 않는다', async () => {
    const dir = tmpDir();
    put(path.join(dir, 't.jsonl'), '{"app":"pos","testid":"a"}\n{깨짐\n');
    await assert.rejects(generate({ pathId: 'p', tracePath: path.join(dir, 't.jsonl'), outDir: dir }), /2번째 줄/);
    assert.deepEqual(fs.readdirSync(dir), ['t.jsonl']);
  });
});

describe('검사 줄', () => {
  const cases = [
    ['exact', { assert_type: 'exact', expected: 'Rp 25.000' }, "toHaveText('Rp 25.000', { useInnerText: true })"],
    ['regex', { assert_type: 'regex', expected: '^Rp' }, "toHaveText(new RegExp('^Rp', 'u')"],
    ['visible', { assert_type: 'visible', visible: true }, '.toBeVisible()'],
    ['truthy', { assert_type: 'truthy' }, '.toBeVisible()'],
    ['absent', { assert_type: 'absent' }, '.toHaveCount(0, { timeout: GONE_MS })'],
    ['visible:false 는 형식과 무관하게 "안 보여야 함"', { assert_type: 'exact', expected: 'A', visible: false }, '.toHaveCount(0, { timeout: GONE_MS })'],
  ];
  for (const [name, v, want] of cases) test(name, () => assert.ok(oneValue(v).includes(want), oneValue(v)));
  const patternOf = (v) => new RegExp(/new RegExp\('(.*?)', 'u'\)/.exec(oneValue(v))[1].replaceAll('\\\\', '\\'), 'u');
  test('numeric_fuzzy 는 숫자 모양만 — 자릿수는 달라도 되고 글자는 같아야 한다', () => {
    const re = patternOf({ assert_type: 'numeric_fuzzy', expected: 'Order #0012 - A' });
    assert.ok(re.test('Order #3456 - A'));
    assert.ok(!re.test('Order # - A') && !re.test('Refund #0012 - A'));
  });
  test('금액 칸은 금액만 견준다 — 표기 차이는 같고, 금액 · 통화 · 부호가 다르면 다르다', () => {
    const amount = (expected) => patternOf({ assert_type: 'exact', value_type: 'amount', expected });
    for (const expected of ['IDR 32,000', '#10 · IDR 32,000.00', 'Total 2 · IDR 32.000']) {
      for (const same of ['IDR 32,000', 'IDR 32.000', 'IDR32,000.00', '#7 · IDR 32,000']) assert.ok(amount(expected).test(same), `${expected} = ${same}`);
      for (const other of ['IDR 35,000', 'IDR 132,000', 'IDR 32,0000', 'IDR 32,000,000', 'IDR 32,000.50', 'IDR 3,200', 'IDR 0', 'Rp 32.000', '-IDR 32,000', '- IDR 32,000', '32,000', '', '#32,000']) {
        assert.ok(!amount(expected).test(other), `${expected} ≠ ${other}`);
      }
    }
    assert.ok(amount('Rp 0').test('Rp 0') && !amount('Rp 0').test('Rp 1.500') && !amount('Rp 0').test('Rp 0.500'));
    assert.ok(amount('-Rp 5.000').test('-Rp 5.000') && !amount('-Rp 5.000').test('Rp 5.000'));
    assert.ok(amount('Rp 12,50').test('Rp 12.50') && !amount('Rp 12,50').test('Rp 12'));
    assert.throws(() => oneValue({ assert_type: 'exact', value_type: 'amount', expected: '—' }), /금액이 없음/);
  });
  test('앞 단계에서 이어지다 사라진 값은 누르기 전에 검사 · 계속 보이는 값은 누른 뒤에 검사 · 수는 그대로', () => {
    const v = { testid: 'amount', app: 'pos', assert_type: 'exact', expected: 'Rp 1' };
    const { text, counts } = script({ expected: { steps: [1, 2, 3].map((n) => ({ n, values: [v] })) } });
    const blocks = text.split('await test.step(').slice(1, 4).map((b) => b.indexOf("toHaveText('Rp 1'") < b.indexOf('.click('));
    assert.deepEqual(blocks, [false, false, true]);
    assert.equal(text.match(/^ +notChanged\(/gm).length, 1);
    assert.deepEqual([counts.checks, inspectScript(text).checks], [3, 3]);
  });
  test('testid 가 없는 단계는 기록된 selector 로 누른다', () => {
    const step = (selector) => script({ steps: [{ app: 'cd', kind: 'click', selector }], expected: null }).text;
    assert.ok(step('[role="button"]:contains("Yes, that\'s me")').includes(`{ hasText: 'Yes, that\\'s me' }).first().click(`));
    assert.ok(step('div > button:nth-of-type(2)').includes("locator('body > div > button:nth-of-type(2)').first().click("));
  });
});

describe('조건이 빠짐없이 남는지 (걸은 단계 = 동작 · 정답 값 = 검사)', () => {
  const expected = { ...EXPECTED, absent_asserts: [{ targets: [{ app: 'pos', testid: 'old-error' }] }] };
  const { text, counts } = buildScript({ pathId: 'p', steps: TRACE, expected });
  const check = (over) => checkSaved({ walked: 5, steps: TRACE, expected, spec: text, ...over });

  test('센 수가 같다', () => {
    assert.deepEqual(counts, { steps: 5, checks: 5 });
    assert.equal(countExpected(expected), 5);
    const got = inspectScript(text);
    assert.deepEqual([got.steps, got.screens, got.checks, got.version], [5, 5, 5, GENERATOR_VERSION]);
    assert.deepEqual(check(), []);
  });
  test('단계마다 앱 · 요소 · 화면 · 기대 글자가 그 단계 안에 있다', () => {
    const blocks = text.split('await test.step(').slice(1);
    TRACE.forEach((s, i) => {
      assert.ok(blocks[i].includes(`iframe#frame-${s.app}`) && blocks[i].includes(`[data-testid="${s.testid}"]`), `${i + 1}단계 요소`);
      assert.ok(blocks[i].includes(`await onScreen(page, ${i + 1}, '${s.app}', '${s.testid}', '${s.screen}');`), `${i + 1}단계 화면`);
    });
    for (const s of EXPECTED.steps) for (const v of s.values) assert.ok(blocks[s.n - 1].includes(`[data-testid="${v.testid}"]`), v.key);
  });
  test('하나라도 빠지면 이유를 말한다', () => {
    const drop = (re) => text.replace(re, '');
    assert.match(check({ walked: 6 }).join(), /걸은 단계 6 ≠ 저장할 단계 5/);
    assert.match(check({ spec: drop(/^.*\.click\(.*\n/m) }).join(), /걸은 단계 5 ≠ 대본의 동작 4/);
    assert.match(check({ spec: drop(/^.*await onScreen\(page, 2.*\n/m) }).join(), /화면 확인 4/);
    assert.match(check({ spec: drop(/^ +expect\(page\.frame.*\n/m) }).join(), /정답 값 5 ≠ 대본의 검사 4/);
    assert.match(check({ spec: text.replace(/^( +)(expect\(page\.frame)/m, '$1// $2') }).join(), /대본의 검사 4/, '주석으로 바꾼 검사는 세지 않는다');
    assert.throws(() => buildCheckedScript({ walked: 6, pathId: 'p', steps: TRACE, expected }), /걸은 단계 6/);
  });
  test('명령으로 만들면 파일이 바로 읽히는 코드다', () => {
    const dir = tmpDir();
    const out = execFileSync(process.execPath, [path.join(here, '..', 'sim-trace-to-playwright.mjs'), '--path-id', 'p', '--trace', fixture('trace.jsonl'), '--expected', fixture('expected-sandbox.json'), '--out', dir]).toString();
    assert.match(out, /단계 5 · 검사 4/);
    execFileSync(process.execPath, ['--check', path.join(dir, 'p.spec.mjs')]);
  });
});

test('경로 id 는 걸은 내용에서 정해진다 — 같은 길 = 같은 id · 다른 길 = 다른 id', () => {
  const id = walkPathId(TRACE);
  assert.match(id, /^[0-9a-f]{10}$/);
  assert.equal(walkPathId(TRACE.map((s) => ({ ...s, t: 1, value: '9', name: '다른 이름' }))), id);
  assert.notEqual(walkPathId([...TRACE].reverse()), id);
  assert.notEqual(walkPathId(TRACE.slice(1)), id);
  assert.notEqual(walkPathId(TRACE.map((s, i) => (i ? s : { ...s, app: 'cd' }))), id);
});

describe('대본 버전 — 낡은 대본 찾기 · 다시 만들기', () => {
  const OLD_SPEC = "// GENERATED\n  await page.frameLocator('iframe#frame-pos').locator('x').first().click({ timeout: 5000 }).catch((e) => {});\n";
  const channel = () => {
    const root = tmpDir();
    const add = (id, meta, expected, spec) => {
      put(path.join(root, id, 'path.json'), { id, status: 'approved', approved_at: 'T', step_count: 5, ...meta });
      put(path.join(root, id, 'trace.jsonl'), fs.readFileSync(fixture('trace.jsonl'), 'utf8'));
      put(path.join(root, id, 'expected.json'), expected);
      put(path.join(root, id, 'spec.mjs'), spec);
    };
    add('old', {}, EXPECTED, OLD_SPEC);
    add('fresh', {}, EXPECTED, script().text);
    add('changed', {}, { ...EXPECTED, steps: EXPECTED.steps.slice(1) }, script().text);
    add('broken', { step_count: 9 }, json(fixture('expected-missing-step.json')), OLD_SPEC);
    add('failed', { status: 'failed' }, EXPECTED, OLD_SPEC);
    add('voided', {}, { ...EXPECTED, void: { at: 'T' } }, OLD_SPEC);
    return root;
  };
  test('옛 생성기 · 정답 값과 어긋난 대본을 낡음으로 잡고, 실패로 되돌린 경로는 뺀다', () => {
    const rows = Object.fromEntries(scanPaths(channel()).map((r) => [r.id, r]));
    assert.deepEqual([rows.old.version, rows.old.checks, rows.old.want], [1, 0, 4]);
    assert.deepEqual(Object.keys(rows).filter((id) => rows[id].stale.length).sort(), ['broken', 'changed', 'old']);
    assert.deepEqual([rows.failed.status, rows.voided.status], ['failed', 'failed']);
  });
  test('--scan 명령은 낡은 대본이 있으면 종료 코드 2 · 모두 최신이면 0', () => {
    const tool = fileURLToPath(new URL('../sim-trace-to-playwright.mjs', import.meta.url));
    const scan = (root) => spawnSync(process.execPath, [tool, '--scan', root], { encoding: 'utf8' }).status;
    const root = channel();
    assert.equal(scan(root), 2);
    for (const id of ['old', 'changed', 'broken']) fs.rmSync(path.join(root, id), { recursive: true });
    assert.equal(scan(root), 0);
  });
  test('다른 폴더로 다시 만들면 원본은 그대로 · 못 만드는 것은 이유와 함께 남는다 · 제자리로 만들면 최신이 된다', () => {
    const root = channel(), out = tmpDir();
    const done = Object.fromEntries(regenerateStale(root, { outDir: out }).map((d) => [d.id, d]));
    assert.deepEqual([done.old.checks, done.changed.checks], [4, 3]);
    assert.match(done.broken.error, /걷지 않은 단계/);
    assert.equal(fs.readFileSync(path.join(root, 'old', 'spec.mjs'), 'utf8'), OLD_SPEC);
    assert.deepEqual(fs.readdirSync(out).sort(), ['changed.spec.mjs', 'old.spec.mjs']);
    regenerateStale(root);
    assert.deepEqual(scanPaths(root).filter((r) => r.stale.length).map((r) => r.id), ['broken']);
    assert.equal(fs.readFileSync(path.join(root, 'failed', 'spec.mjs'), 'utf8'), OLD_SPEC);
  });
});

test('마지막에 지켜보는 검사가 빠지면 저장할 수 없는 대본이다 · 한계가 대본 머리에 적힌다', () => {
  const { text } = script();
  const saved = (spec) => checkSaved({ steps: TRACE, expected: EXPECTED, spec });
  assert.deepEqual(saved(text), []);
  assert.match(text, /^\/\/ 한계: 마지막 단계 뒤 3초 동안만/m);
  assert.match(saved(text.replace('await staysRight(page, END_WATCH_MS', 'void (page, END_WATCH_MS')).join(), /마지막에 지켜보는 검사가 0개/);
});

test('오답지의 기대값 = "이 값이 나와야 고쳐진 것" · 가장 높은 판을 읽는다', () => {
  const root = tmpDir();
  put(path.join(root, 'fails/FC-1/case.json'), { id: 'FC-1', status: 'failed', bubbles: [
    { id: 'BB-1', kind: 'wrong', expected: '처음', step: 3, screen_id: 'cd.confirm', targets: [{ app: 'cd', testid: 'balance' }], now: 'Rp 0' },
    { id: 'BB-2', kind: 'wrong', expected: 'Rp 5.000', step: 4 }, // 말풍선 파일이 없으면 케이스에 적힌 값
    { id: 'BB-3', kind: 'wrong', expected: null },
    { id: 'BB-4', kind: 'tool', expected: '도구' },
  ] });
  put(path.join(root, 'bubbles/BB-1.json'), { id: 'BB-1', kind: 'wrong', expected: '처음' });
  put(path.join(root, 'bubbles/BB-1.v2.json'), { id: 'BB-1', kind: 'wrong', expected: '둘째', revision: 2 });
  put(path.join(root, 'bubbles/BB-1.v10.json'), { id: 'BB-1', kind: 'wrong', expected: 'Rp 1.000', revision: 10 });
  put(path.join(root, 'bubbles/BB-10.json'), { id: 'BB-10', kind: 'wrong', expected: '남의 것', revision: 99 });
  const got = readFailConditions(root, 'FC-1');
  assert.deepEqual(got.map((c) => [c.bubble_id, c.step, c.expected]), [['BB-1', 3, 'Rp 1.000'], ['BB-2', 4, 'Rp 5.000']]);
  assert.deepEqual([got[0].case_id, got[0].targets, got[0].now], ['FC-1', [{ app: 'cd', testid: 'balance' }], 'Rp 0']);
});

test('기다리는 시간만 45초 — 제품을 재는 시간과 "보이면 안 되는 것"은 그대로', () => {
  const { text } = script({ expected: { steps: [{ n: 1, values: [{ testid: 'x', app: 'pos', visible: false }] }], target_absent: [] } });
  const times = Object.fromEntries([...text.matchAll(/^const (\w+_MS) = (\d+);$/gm)].map((m) => [m[1], Number(m[2])]));
  assert.deepEqual(times, { FIRST_STEP_MS: 60_000, STEP_MS: 45_000, GONE_MS: 10_000, WATCH_MS: 1_000, END_WATCH_MS: 3_000 });
  assert.doesNotMatch(text, /toHaveCount\(0\)/); // 시간을 안 적으면 설정의 45초를 따라가 느슨해진다
  assert.match(text, /^\/\/ 나타나기를 45초까지 기다린다.*진짜 빨강이 그만큼 늦게/m);
  const config = fs.readFileSync(path.join(here, '../../sim/verify/approved/playwright.config.mjs'), 'utf8');
  assert.match(config, /expect: \{ timeout: 45_000 \}/);
});
