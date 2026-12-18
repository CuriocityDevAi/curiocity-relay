// M3-1212-C — 자동 판정 규칙. 실행: node --test sim/core/shell/__tests__/judge.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// 셸 스크립트는 모듈이 아니라 전역 함수 — 실제 파일을 그대로 올려 검사한다.
const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync(new URL('../judge.js', import.meta.url), 'utf8'), ctx);
const plain = (x) => JSON.parse(JSON.stringify(x));
const judge = (a) => plain(ctx.judgeWalk(a));

const A = { key: 'a_total', testid: 'a-total', app: 'a', label_ko: 'A 합계', assert_type: 'exact', value_type: 'amount', headline: true };
const B = { key: 'b_total', testid: 'b-total', app: 'b', label_ko: 'B 합계', assert_type: 'exact', value_type: 'amount' };
const PIC = { key: 'a_pic', testid: 'a-pic', app: 'a', label_ko: '그림', assert_type: 'visible', visible_with: 'a_total' };
const NUM = { key: 'a_num', testid: 'a-num', app: 'a', label_ko: '번호', assert_type: 'numeric_fuzzy' };
const spec = { candidates: [A, B, PIC, NUM], match_groups: [{ label: '합계', keys: ['a_total', 'b_total'] }] };
const steps = (n) => Array.from({ length: n }, (_, i) => ({ n: i + 1, app: 'a', testid: 't' + (i + 1), screen: 's' }));
const val = (text, since = 0, last = 5000) => ({ text, visible: true, since, last });
const pic = { 'a:a-pic': val('') };

describe('금액 읽기', () => {
  for (const [text, want] of [
    ['Rp 32,000.00', 32000], ['32.000', 32000], ['IDR 32,000', 32000], ['Rp 1.250.000', 1250000],
    ['Rp 1,250,000.50', 1250000.5], ['Rp 0', 0], ['-Rp 500', 500], ['합계', null], ['', null],
    ['#10 · IDR 32,000', 32000], ['IDR 32,000 · #10', 32000], ['#10', null],
  ]) it(JSON.stringify(text) + ' → ' + want, () => assert.equal(ctx.parseAmount(text), want));
});

describe('자동 판정', () => {
  it('표기만 다른 같은 금액 · 여러 단계 반복 → 한 줄 · 예외 0', () => {
    const v = { 'a:a-total': val('Rp 32,000.00'), 'b:b-total': val('32.000'), ...pic };
    const r = judge({ steps: steps(3), values: { 1: v, 2: v, 3: v }, spec });
    assert.deepEqual(r.exceptions, []);
    const line = r.auto.find((x) => x.label.startsWith('합계'));
    assert.deepEqual([line.from, line.to, line.count], [1, 3, 3]);
    assert.equal(r.auto.length, 2); // 합계 · 그림
  });

  it('오래 다르면 불일치 1건 · 여러 단계여도 한 번만', () => {
    const v = { 'a:a-total': val('Rp 32,000'), 'b:b-total': val('Rp 35.000'), ...pic };
    const r = judge({ steps: steps(2), values: { 1: v, 2: v }, spec });
    assert.equal(r.exceptions.length, 1);
    assert.equal(r.exceptions[0].kind, 'mismatch');
    assert.deepEqual([r.exceptions[0].stepN, r.exceptions[0].to], [1, 2]);
    assert.deepEqual(r.exceptions[0].apps, ['a', 'b']);
  });

  it('잠깐 다르다 다음 단계에서 맞으면 예외 아님 · 그 값은 정답지에서 빠진다', () => {
    const lag = { 'a:a-total': val('Rp 64,000', 0, 900), 'b:b-total': val('Rp 32.000', 0, 900), ...pic };
    const ok = { 'a:a-total': val('Rp 64,000'), 'b:b-total': val('Rp 64.000'), ...pic };
    const r = judge({ steps: steps(2), values: { 1: lag, 2: ok }, spec });
    assert.deepEqual(r.exceptions, []);
    assert.deepEqual(r.notes.map((x) => [x.from, x.to, x.text]), [[1, 1, 'A 합계 Rp 64,000 ↔ B 합계 Rp 32.000']]); // nit1: 흔적은 남는다
    assert.equal(r.rows.some((x) => x.stepN === 1 && x.candidate.key === 'b_total'), false);
  });

  it('잠깐 다른 채로 끝나면 넘기지 않고 묻는다', () => {
    const lag = { 'a:a-total': val('Rp 64,000', 0, 900), 'b:b-total': val('Rp 32.000', 0, 900), ...pic };
    assert.equal(judge({ steps: steps(1), values: { 1: lag }, spec }).exceptions[0].kind, 'mismatch');
  });

  it('B1: 두 값이 동시에 떠 있던 적이 없으면 통과가 아니라 "비교 못 함" 으로 묻는다', () => {
    const v = { 'a:a-total': { ...val('Rp 32,000', 0, 1000), gone: true }, 'b:b-total': val('Rp 3,200', 2000, 6000), ...pic };
    for (const gone of [true, false]) {
      const r = judge({ steps: steps(1), values: { 1: { ...v, 'a:a-total': { ...v['a:a-total'], gone } } }, spec });
      assert.deepEqual(r.exceptions.map((e) => [e.kind, e.apps]), [['uncompared', ['a', 'b']]]);
      assert.match(r.exceptions[0].detail, /32,000.*3,200/);
      assert.equal(r.auto.some((x) => /합계/.test(x.label)), false);
    }
    // 뒤에서 맞더라도 이 예외는 사라지지 않는다.
    const ok = { 'a:a-total': val('Rp 32,000'), 'b:b-total': val('Rp 32.000'), ...pic };
    assert.equal(judge({ steps: steps(2), values: { 1: v, 2: ok }, spec }).exceptions.length, 1);
    // 동시에 떠 있진 않았어도 같은 값이면 묻지 않는다.
    const same = { ...v, 'b:b-total': val('Rp 32.000', 2000, 6000) };
    assert.deepEqual(judge({ steps: steps(1), values: { 1: same }, spec }).exceptions, []);
  });

  it('B1: 짝이 다음 화면으로 넘어간 뒤의 단계에서 다른 값이 떠도 묻는다', () => {
    const one = { 'a:a-total': val('Rp 32,000'), ...pic }, two = { 'b:b-total': val('Rp 3,200') };
    const r = judge({ steps: steps(2), values: { 1: one, 2: two }, spec });
    assert.deepEqual(r.exceptions.map((e) => [e.kind, e.stepN, e.to, e.at, e.covers]), [['uncompared', 1, 2, { a: 1, b: 2 }, ['2#b_total']]]);
    assert.deepEqual(judge({ steps: steps(2), values: { 1: one, 2: { 'b:b-total': val('32.000') } }, spec }).exceptions, []);
    // 장바구니로 돌아가 더 담은 경우 — 뒤에서 두 화면이 맞으면 참고로만 남는다.
    const grown = { 'a:a-total': val('Rp 64,000'), 'b:b-total': val('Rp 64.000'), ...pic };
    const back = judge({ steps: steps(3), values: { 1: one, 2: { 'b:b-total': val('Rp 64.000') }, 3: grown }, spec });
    assert.deepEqual([back.exceptions.length, back.notes.length], [0, 1]);
  });

  it('읽은 순서가 조금 어긋난 것은 "동시에 없었음" 이 아니다', () => {
    const v = { 'a:a-total': val('Rp 64,000', 0, 0), 'b:b-total': val('Rp 32.000', 50, 50), ...pic };
    const ok = { 'a:a-total': val('Rp 64,000'), 'b:b-total': val('Rp 64.000'), ...pic };
    const r = judge({ steps: steps(2), values: { 1: v, 2: ok }, spec });
    assert.deepEqual([r.exceptions.length, r.notes.length], [0, 1]);
  });

  it('B2: 비교 기준이 없으면 짝 없는 정확값만 "눈으로 볼 값" · 기준이 있으면 없음', () => {
    const PAY = { key: 'b_pay', testid: 'b-pay', app: 'b', label_ko: '결제 수단', assert_type: 'exact' };
    const sp = { ...spec, candidates: [...spec.candidates, PAY] };
    const s = steps(1);
    const values = { 1: { 'a:a-total': val('Rp 32,000'), 'b:b-total': val('32.000'), 'a:a-num': val('A-12'), 'b:b-pay': val('Cash'), ...pic } };
    const eyes = (prior) => judge({ steps: s, values, spec: sp, prior }).auto.filter((x) => x.eye).map((x) => x.label + '=' + x.text);
    const sheet = { steps: [{ n: 1, values: [{ key: 'a_total', expected: 'Rp 32,000' }, { key: 'b_pay', expected: 'Cash' }] }] };
    assert.deepEqual(eyes(null), ['결제 수단=Cash']);
    assert.deepEqual(eyes({ ...sheet, walk: '다른 길' }), ['결제 수단=Cash']);
    assert.deepEqual(eyes({ ...sheet, walk: ctx.walkKeyOf(s) }), []);
  });

  it('오류 문구 · 못 읽은 값 · 안 보인 것', () => {
    const r = judge({
      steps: steps(1), spec,
      values: { 1: { 'a:a-total': val('Rp 1.000'), 'b:b-total': val(''), 'a:a-num': val('—') } },
      alerts: { 1: [{ app: 'a', text: 'pay_not_configured' }] },
    });
    assert.deepEqual(r.exceptions.map((e) => e.id).sort(), ['error:a:pay_not_configured', 'missing:a_pic', 'unread:a_num', 'unread:b_total']);
  });

  it('이전 정답지: 같은 경로면 처음 보는 값만 묻고, 다른 경로면 비교 안 한다', () => {
    const s = steps(1), values = { 1: { 'a:a-total': val('Rp 35.000'), ...pic } };
    const sheet = (walk, expected) => ({ walk, steps: [{ n: 1, values: [{ key: 'a_total', expected }] }] });
    const same = ctx.walkKeyOf(s);
    assert.equal(judge({ steps: s, values, spec, prior: sheet(same, 'Rp 32,000') }).exceptions[0].kind, 'new');
    assert.deepEqual(judge({ steps: s, values, spec, prior: sheet(same, '35.000') }).exceptions, []);
    // 저번엔 빨리 지나가 B 만 기록됐어도, 같은 금액이면 묻지 않는다.
    const onlyB = { walk: same, steps: [{ n: 1, values: [{ key: 'b_total', expected: 'Rp 35.000' }] }] };
    assert.deepEqual(judge({ steps: s, values, spec, prior: onlyB }).exceptions, []);
    // 보여야 할 것이 사라지면 묻는다.
    const hadPic = { walk: same, steps: [{ n: 1, values: [{ key: 'a_pic', expected: '' }, { key: 'a_total', expected: 'Rp 35.000' }] }] };
    const gone = judge({ steps: s, values: { 1: { 'a:a-total': val('Rp 35.000', 0, 900) } }, spec, prior: hadPic });
    assert.deepEqual(gone.exceptions.map((e) => e.id), ['missing:a_pic']);
    const other = judge({ steps: s, values, spec, prior: sheet('다른 길', 'Rp 32,000') });
    assert.deepEqual([other.exceptions.length, other.priorComparable], [0, false]);
  });
});

describe('값 모으기', () => {
  it('이전 화면 값이 잠깐 읽힌 것은 버리고, 오래 보인 값은 화면이 넘어가도 남는다', () => {
    let v = ctx.mergeSample(null, { text: 'x', visible: true }, 0);
    v = ctx.mergeSample(v, { text: '', visible: false }, 300);
    assert.equal(v.visible, false);
    v = ctx.mergeSample(null, { text: 'x', visible: true }, 0);
    v = ctx.mergeSample(v, { text: 'x', visible: true }, 1000);
    v = ctx.mergeSample(v, { text: '', visible: false }, 1500);
    assert.deepEqual([v.visible, v.gone, v.last], [true, true, 1000]);
  });

  it('한 단계 안에서 잠깐 달랐다 맞은 것은 참고 · 3초 넘게 달랐으면 묻는다', () => {
    const run = (wrongUntil) => {
      let a = null, b = null;
      for (let t = 0; t <= 9000; t += 500) {
        a = ctx.mergeSample(a, { text: 'Rp 32,000', visible: true }, t);
        b = ctx.mergeSample(b, { text: t <= wrongUntil ? 'Rp 3,200' : 'Rp 32.000', visible: true }, t);
      }
      return judge({ steps: steps(1), values: { 1: { 'a:a-total': a, 'b:b-total': b, ...pic } }, spec });
    };
    const short = run(1500), long = run(4000);
    assert.deepEqual([short.exceptions.length, short.notes.length], [0, 1]);
    assert.deepEqual([long.exceptions.map((e) => e.kind), long.notes.length], [['mismatch'], 0]);
  });

  it('바뀐 값 · 흐름 요약', () => {
    const values = { 1: { 'a:a-total': val('Rp 32.000') }, 2: { 'a:a-total': val('Rp 32,000') }, 3: { 'a:a-total': val('Rp 64.000') } };
    const ch = plain(ctx.valueChanges({ steps: steps(3), values, spec }));
    assert.deepEqual(Object.keys(ch), ['1', '3']);
    assert.deepEqual([ch[3][0].from, ch[3][0].to], ['Rp 32,000', 'Rp 64.000']);
    assert.equal(ctx.flowSummary({ screens: ['판매', '판매', null, '완료'], values, steps: steps(3), spec }), '판매 → 완료 · 합계 Rp 64.000');
  });
});

describe('정답지에 남을 값 (M2-1219-A)', () => {
  const kept = (values, checks, n = 2) => { const v = ctx.judgeWalk({ steps: steps(n), values, spec }); return { v: plain(v), rows: plain(ctx.keptRows(v, checks)) }; };
  it('확인할 값이 안 떠 있던 길 = 0개', () => assert.equal(kept({ 1: {}, 2: { 'a:a-total': { text: '', visible: false } } }).rows.length, 0));
  it('값이 떠 있던 길 = 그 수만큼', () => assert.equal(kept({ 1: { 'a:a-total': val('Rp 10') }, 2: { 'a:a-total': val('Rp 10') } }).rows.length, 2));
  it('보이기만 하면 되는 것도 값이다', () => assert.equal(kept({ 1: pic }, {}, 1).rows.length, 1));
  it('"틀렸어요" 한 값은 빠진다 — 모두 빠지면 0개', () => {
    const values = { 1: { 'a:a-total': val('Rp 10'), 'b:b-total': val('Rp 20') } };
    const { v, rows } = kept(values, {}, 1);
    assert.equal(rows.length, 2);
    assert.equal(kept(values, Object.fromEntries(v.exceptions.map((e) => [e.id, '✕'])), 1).rows.length, 0);
  });
});

describe('끝 화면에 닿았나 (M2-1219-A · 레인 3개)', () => {
  const screens = [{ id: 'a.home', app: 'a' }, { id: 'b.mid', app: 'b' }, { id: 'c.end', app: 'c', paths: ['/end'], non_action_testids: ['c-done'] }];
  const screenOf = (s) => screens.find((x) => x.app === s.app && (x.paths ?? []).some((p) => String(s.screen).startsWith(p)))?.id ?? null;
  const at = (evidence, more = {}) => ctx.reachedEnd({ steps: steps(2), evidence, screens, ends: ['c.end'], screenOf, ...more });
  it('선언이 없으면 묻지 않는다', () => { assert.equal(at({}, { ends: [] }), null); assert.equal(at({}, { ends: undefined }), null); });
  it('중간에서 끝남', () => assert.equal(at({ lanes: { 1: { b: 'b.mid' }, 2: { a: 'a.home' } }, screens: { 2: { c: '/wait' } } }), false));
  it('셋째 레인의 화면 · 주소 · 읽힌 값 · 누른 화면 어느 것으로든 닿은 것을 안다', () => {
    assert.equal(at({ lanes: { 2: { c: 'c.end' } } }), true);
    assert.equal(at({ screens: { 2: { c: '/end/123' } } }), true);
    assert.equal(at({ values: { 1: { 'c:c-done': { ...val('x'), gone: true } } } }), true, '끝 화면이 스스로 넘어가 버린 뒤');
    assert.equal(at({}, { steps: [{ n: 1, app: 'c', screen: 'c.end' }] }), true);
  });
  it('값이 안 보였던 표식은 닿은 것이 아니다', () => assert.equal(at({ values: { 1: { 'c:c-done': { text: '', visible: false } } } }), false));
});

describe('앱 설정의 끝 화면 (end_path.done)', () => {
  const apps = new URL('../../../apps/', import.meta.url);
  const cfgs = fs.readdirSync(apps).filter((d) => fs.existsSync(new URL(d + '/sim.config.json', apps))).map((d) => [d, JSON.parse(fs.readFileSync(new URL(d + '/sim.config.json', apps), 'utf8'))]);
  for (const [id, cfg] of cfgs) it(id + ' — 선언했으면 이름과 화면이 있고 화면은 지도에 있다', () => {
    const done = cfg.end_path?.done;
    if (!done) return;
    assert.ok(done.label && done.screens.length);
    const maps = fs.readdirSync(new URL(id + '/action-map/', apps)).map((f) => fs.readFileSync(new URL(id + '/action-map/' + f, apps), 'utf8')).join('\n');
    for (const s of done.screens) assert.ok(maps.includes('- id: ' + s + '\n'), s);
  });
});
