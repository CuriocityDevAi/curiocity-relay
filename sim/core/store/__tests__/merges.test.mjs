// M2-1214-E (D10) — 고른 시안 모으기 · 부딪힘 · 낡음 · 답 저장. 채널은 임시 폴더.
import { describe, it, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { lastInboxWrite } from '../../../../scripts/ds-core.mjs';
import { makeTestChannel } from '../../replay/test-channel.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'merges-')), inbox = path.join(dir, 'inbox');
const channel = makeTestChannel(dir);
Object.assign(process.env, { SIM_CHANNEL_DIR: channel, SIM_CHANNEL: 'on', GIT_AUTHOR_NAME: 'T', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 'T', GIT_COMMITTER_EMAIL: 't@t' });
delete process.env.SIM_CHANNEL_TEST;
const { mergeBoard } = await import('../merges.mjs');
const { makeMerge } = await import('../outbox.mjs');
const { handleRoute } = await import('../../build/routes/index.mjs');

const [A, B, C] = ['aaaa', 'bbbb', 'cccc'].map((x, i) => `BB-20261213-120${i}-${x}`);
const NOW = { left: 'abcdef1', right: '1234567' };
const PAY = { app: 'left', screen: 'checkout', testid: 'pay-btn' }, LOGO = { app: 'right', screen: 'home', testid: 'logo' }, MEMO = { app: 'left', screen: 'checkout', testid: 'memo' };
const put = (rel, data) => { const f = path.join(channel, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof data === 'string' ? data : JSON.stringify(data)); };
// 다른 말풍선들이 화면에서 짚어 온 자리 — 결제 버튼과 메모가 서로 밖에 있는 것을 안다
const seen = (...targets) => put('bubbles/BB-20261213-1300-seen.json', { id: 'BB-20261213-1300-seen', at: '2026-12-13T04:00:00.000Z', text: 'ㄱ', targets });
const bubble = (id) => put(`bubbles/${id}.json`, { id, at: `2026-12-13T05:0${[A, B, C].indexOf(id)}:00.000Z`, kind: 'change', text: 'ㄱ' });
const propose = (id, n, changes, more = {}) => {
  put(`proposals/${id}/${n}/index.html`, '<!doctype html><p>시안');
  put(`proposals/${id}/${n}/meta.json`, { bubble: id, n, at: '2026-12-13T06:00:00.000Z', title: '제목', base: { code: { left: 'abcdef1' + '0'.repeat(33), right: '1234567' }, at: '2026-12-13T05:30:00.000Z' }, changes, on_top_of: null, ...more });
};
const pick = (id, n, at = '2026-12-13T07:00:00.000Z') => put(`picks/${id}.json`, { bubble: id, n, at, by: 'kyu' });
const commit = () => { for (const a of [['add', '-A'], ['commit', '-qm', 'oke', '--allow-empty'], ['push', '-q', 'origin', 'HEAD:main']]) execFileSync('git', ['-C', channel, ...a]); };
const merges = () => { try { return fs.readdirSync(path.join(channel, 'merges')); } catch { return []; } };
const saved = () => JSON.parse(fs.readFileSync(path.join(channel, 'merges', merges()[0], 'answers.json'), 'utf8'));
const stale = (id, running = NOW) => mergeBoard(running).items.find((i) => i.bubble.id === id).stale;
const ask = async (method, urlPath, { body, query = {}, ...more } = {}) => {
  let sent;
  const ctx = { inboxDir: inbox, channelOn: true, tokenOk: () => true, reject403: () => { sent = [403]; }, scrub: (b) => b, readBody: async () => body, sendJson: (_r, status, json) => { sent = [status, json]; }, ...more };
  await handleRoute({ req: {}, res: {}, method, urlPath, query }, ctx);
  return sent;
};
const answer = (asked, side, more) => ask('POST', '/sim/merges/answers', { body: { asked, side }, ...more });

beforeEach(() => {
  for (const d of ['bubbles', 'proposals', 'picks', 'merges', 'replies', 'verdicts']) fs.rmSync(path.join(channel, d), { recursive: true, force: true });
  fs.rmSync(inbox, { recursive: true, force: true });
  fs.mkdirSync(inbox);
  for (const id of [A, B, C]) bubble(id);
  seen({ app: 'left', testid: 'pay-btn', within: ['root'] }, { app: 'left', testid: 'memo', within: ['root'] });
});
after(() => fs.rmSync(dir, { recursive: true, force: true }));

describe('부딪힘', () => {
  it('다른 화면 · 같은 화면의 다른 부품이면 안 묻는다', () => {
    propose(A, 1, [PAY]); propose(B, 1, [LOGO]); propose(C, 1, [MEMO]);
    for (const id of [A, B, C]) pick(id, 1);
    const { items, conflicts } = mergeBoard(NOW);
    assert.deepEqual([items.length, conflicts], [3, []]);
    assert.deepEqual(items.map((i) => [i.no, i.group, i.stale, i.unsure]), [[1, null, [], []], [2, null, [], []], [3, null, [], []]]);
  });
  it('같은 부품이면 꼭 묻는다 — 다른 것도 같이 바꿔도, 화면 이름이 달라도', () => {
    propose(A, 1, [LOGO, PAY]); propose(B, 1, [MEMO]); propose(C, 1, [{ ...PAY, screen: 'cart' }]);
    for (const id of [A, B, C]) pick(id, 1);
    const { items, conflicts } = mergeBoard(NOW);
    assert.deepEqual(conflicts.map((c) => [c.app, c.testid, c.choice, c.sides.map((s) => s.bubble)]), [['left', 'pay-btn', null, [A, C]]]);
    assert.deepEqual(items.map((i) => [i.no, i.bubble.id, i.group]), [[1, A, 1], [2, C, 1], [3, B, null]]); // 부딪히는 것끼리 붙는다
  });
  it('이름이 같아도 앱이 다르면 다른 부품이다', () => {
    propose(A, 1, [PAY]); propose(B, 1, [{ ...PAY, app: 'right' }]); pick(A, 1); pick(B, 1);
    assert.deepEqual(mergeBoard(NOW).conflicts, []);
  });
  it('셋이 같은 부품이면 한 번에 셋을 묻고, 부품이 둘이면 두 번 묻는다', () => {
    propose(A, 1, [PAY, MEMO]); propose(B, 1, [PAY]); propose(C, 1, [MEMO, PAY]);
    for (const id of [A, B, C]) pick(id, 1);
    assert.deepEqual(mergeBoard(NOW).conflicts.map((c) => [c.testid, c.sides.length]), [['pay-btn', 3], ['memo', 2]]);
  });
  it('아직 안 고른 제안은 "고르는 중"으로만 있고 안 부딪힌다', () => {
    propose(A, 1, [PAY]); propose(B, 1, [PAY]); propose(B, 2, [PAY]); pick(A, 1);
    const { items, conflicts } = mergeBoard(NOW);
    assert.deepEqual([items.map((i) => i.state), conflicts], [['picked', 'choosing'], []]);
  });
  it('고른 시안을 밑에 깔고 그린 것은 안 묻는다 — 밑의 것을 바꿔 고르면 다시 묻고 낡음', () => {
    propose(A, 1, [PAY]); propose(A, 2, [PAY]); propose(B, 1, [PAY], { on_top_of: { bubble: A, n: 1 } }); pick(A, 1); pick(B, 1);
    assert.deepEqual([mergeBoard(NOW).conflicts, stale(B)], [[], []]);
    propose(C, 1, [PAY]); pick(C, 1); // B 가 A 를 품으므로 B 와 C 만 묻는다
    assert.deepEqual(mergeBoard(NOW).conflicts[0].sides.map((s) => s.bubble), [B, C]);
    fs.rmSync(path.join(channel, 'picks', C + '.json'));
    pick(A, 2);
    assert.equal(mergeBoard(NOW).conflicts.length, 1);
    assert.deepEqual([stale(A), stale(B)], [[], ['under']]);
  });
  it('서로를 밑에 깔았다고 적혀 있으면 믿지 않고 묻는다', () => {
    propose(A, 1, [PAY], { on_top_of: { bubble: B, n: 1 } }); propose(B, 1, [PAY], { on_top_of: { bubble: A, n: 1 } }); pick(A, 1); pick(B, 1);
    assert.equal(mergeBoard(NOW).conflicts.length, 1);
  });
  it('해결됨(✓)이 된 말풍선은 빠지고, ✕ 면 남는다', () => {
    propose(A, 1, [PAY]); propose(B, 1, [PAY]); pick(A, 1); pick(B, 1);
    put(`replies/${A}/1.json`, { bubble: A, n: 1 });
    put(`verdicts/${A}-1.json`, { ok: false });
    assert.equal(mergeBoard(NOW).conflicts.length, 1);
    put(`verdicts/${A}-1.json`, { ok: true });
    assert.deepEqual(mergeBoard(NOW).items.map((i) => i.bubble.id), [B]);
  });
});

// M1-1214-I — 겹치는데 이름이 다른 것 (relay #300 리뷰 blocker 1 · 2). 지어낸 앱의 부품 목록 · 화면 지도로 본다. 진짜 앱으로 보는 것은 scripts/__tests__/sim-flow2-merge/parts.test.mjs.
describe('꼭 물어야 하는 것', () => {
  const APP = 'toy', home = path.join(dir, 'toy');
  before(() => {
    const save = (rel, data) => { fs.mkdirSync(path.dirname(path.join(home, rel)), { recursive: true }); fs.writeFileSync(path.join(home, rel), JSON.stringify(data)); };
    const on = (id, name, ...testids) => ({ id, name, app: id.split('.')[0], non_action_testids: testids.slice(0, 1), actions: [{ id: 'x', testids: [], children: [{ id: 'y', testids: testids.slice(1) }] }] });
    save('names/left.json', { _meta: {}, 'cart-sheet': { ko: '장바구니 칸' }, 'cart-pay': { ko: '결제 버튼' }, 'qris-screen': {}, 'product-list': {} });
    save('names/right.json', { 'order-list-screen': {}, 'order-list-total': { ko: '합친 값' }, 'qris-screen': {} });
    save('build/action-map.json', { screens: [on('left.sell', '판매', 'product-list'), on('left.cart', '장바구니', 'cart-items', 'cart-bottom-bar', 'cart-sheet', 'cart-pay'), on('left.checkout', '결제 수단', 'checkout-title'), on('left.qris', 'QR', 'qris-screen'),
      on('right.welcome', '대기', 'main-screen'), on('right.order_list', '목록', 'order-list-screen', 'order-list-total'), on('right.qris', 'QR', 'qris-screen')] });
    process.env.SIM_APP_DIR = home;
  });
  after(() => { delete process.env.SIM_APP_DIR; });
  const of = (text) => { const [app, screen, testid] = text.split('|'); return { app, screen, testid }; };
  /** 시안 A · B 가 이것들을 바꿀 때 묻는 까닭들 */
  const why = (a, b, app = APP) => {
    propose(A, 1, [a].flat().map(of)); propose(B, 1, [b].flat().map(of)); pick(A, 1); pick(B, 1);
    return mergeBoard(NOW, app).conflicts.map((c) => c.overlap);
  };
  const LIST = { app: 'right', testid: 'order-list-total', within: ['order-list-screen'] }, PAY_IN = { app: 'left', testid: 'cart-pay', within: ['cart-bottom-bar', 'cart-sheet'] };
  for (const [name, a, b, want] of [
    ['화면 뿌리와 그 안의 부품', 'right|right.order_list|order-list-screen', 'right|right.order_list|order-list-total', 'inside'],
    ['장바구니 칸 빼기와 그 안의 결제 버튼 크게', 'left|left.cart|cart-sheet', 'left|left.cart|cart-pay', 'inside'],
    ['순서를 바꿔 골라도', 'left|left.cart|cart-pay', 'left|left.cart|cart-sheet', 'inside'],
    ['안팎이면 화면 이름이 달라도', 'left|left.sell|cart-sheet', 'left|left.cart|cart-pay', 'inside'],
    ['화면 전체와 같은 화면의 부품', 'left|left.cart|(screen)', 'left|left.cart|cart-pay', 'screen'],
    ['화면 전체 — 화면을 이름으로 적어도', 'left|장바구니|(screen)', 'left|cart|cart-pay', 'screen'],
    ['화면 전체 — 어느 화면인지 모르면', 'left|몰라|(screen)', 'left|left.cart|cart-pay', 'screen'],
    ['화면 전체 둘이 같은 화면', 'left|left.cart|(screen)', 'left|장바구니|화면 전체', 'same'],
    ['같은 화면인데 안팎을 모름', 'left|left.cart|cart-items', 'left|left.cart|cart-bottom-bar', 'unsure'],
    ['선택자로 적음', 'left|left.cart|cart-pay', 'left|left.sell|[data-testid="cart-pay"]', 'same'],
    ['대소문자가 다름', 'left|left.cart|cart-pay', 'left|left.sell|Cart-Pay', 'same'],
    ['이름표의 한글 이름으로 적음', 'right|right.order_list|order-list-total', 'right|right.welcome|합친 값', 'same'],
    ['무슨 부품인지 모를 글은 화면이 달라도', 'left|left.cart|cart-pay', 'left|left.sell|그 큰 버튼', 'unsure'],
    ['목록에 없는 이름 · 같은 화면(오타)', 'left|left.cart|cart-pay', 'left|left.cart|cart-pya', 'unsure'],
    ['목록의 한 줄과 다른 줄', 'left|left.sell|product-handle_a', 'left|left.sell|product-handle_b', 'unsure'],
  ]) it(`묻는다: ${name}`, () => {
    seen(LIST, PAY_IN, { app: 'left', testid: 'product-handle_a', within: ['product-list'] }, { app: 'left', testid: 'product-handle_b', within: ['product-list'] });
    assert.deepEqual(why(a, b), [want]);
  });
  for (const [name, a, b] of [
    ['다른 화면의 다른 부품', 'left|left.cart|cart-pay', 'left|left.checkout|checkout-title'],
    ['화면 전체와 다른 화면의 부품', 'left|left.cart|(screen)', 'left|left.checkout|checkout-title'],
    ['다른 화면의 화면 전체 둘', 'left|left.cart|(screen)', 'left|left.checkout|(screen)'],
    ['다른 앱의 같은 이름', 'left|left.qris|qris-screen', 'right|right.qris|qris-screen'],
    ['다른 앱의 화면 전체', 'left|left.cart|(screen)', 'right|right.order_list|order-list-total'],
    ['같은 화면인데 서로 밖에 있는 것을 앎', 'left|left.cart|cart-pay', 'left|left.cart|cart-items'],
  ]) it(`안 묻는다: ${name}`, () => {
    seen(PAY_IN, { app: 'left', testid: 'cart-items', within: ['cart-sheet'] });
    assert.deepEqual(why(a, b), []);
    assert.deepEqual(mergeBoard(NOW, APP).items.flatMap((i) => i.unsure.filter((k) => k !== 'code')), []);
  });
  it('부품 목록이 없는 앱도 같은 화면이면 묻고 다른 화면이면 안 묻는다', () => {
    delete process.env.SIM_APP_DIR;
    assert.deepEqual([why('x|a|one', 'x|a|two', null), why('x|a|one', 'x|b|two', null)], [['unsure'], []]);
    process.env.SIM_APP_DIR = home;
  });
  it('목록에 없는 이름은 안 묻더라도 "다 보지 못했어요"로 알린다', () => {
    assert.deepEqual(why('left|left.cart|cart-pay', 'left|left.checkout|cart-pya'), []);
    assert.deepEqual(mergeBoard(NOW, APP).items.map((i) => i.unsure.includes('names')), [false, true]);
  });
  it('같은 부품 물음과 안팎 물음을 따로 묻는다 — 칸까지 바꾼 쪽이 있으면 버튼만 답해서는 모자라다', () => {
    seen(PAY_IN);
    assert.deepEqual(why(['left|left.cart|cart-sheet', 'left|left.cart|cart-pay'], 'left|left.cart|cart-pay'), ['same', 'inside']);
    assert.deepEqual(mergeBoard(NOW, APP).conflicts[1].sides.map((s) => s.parts), [['cart-sheet'], ['cart-pay']]);
  });
  it('바깥 칸 하나와 안의 부품 둘이면 둘씩 따로 묻고 · 답은 서로 안 덮고 · 밑에 깔면 안 묻는다', async () => {
    seen(PAY_IN, { app: 'left', testid: 'cart-items', within: ['cart-sheet'] });
    propose(C, 1, [of('left|left.cart|cart-items')]); pick(C, 1);
    assert.deepEqual(why('left|left.cart|cart-sheet', 'left|left.cart|cart-pay'), ['inside', 'inside']);
    commit();
    const pairs = () => mergeBoard(NOW, APP).conflicts.map((c) => [c.sides.map((s) => s.bubble), c.choice && c.choice.bubble]);
    const [one, two] = mergeBoard(NOW, APP).conflicts;
    assert.equal((await answer(one.asked, 0, { appId: APP }))[0], 200);
    assert.equal((await answer(two.asked, 1, { appId: APP }))[0], 200);
    assert.deepEqual(pairs(), [[[A, B], A], [[A, C], C]]);
    assert.equal((await answer(one.asked, 1, { appId: APP }))[0], 200);
    assert.deepEqual([pairs(), saved().answers.length], [[[[A, B], B], [[A, C], C]], 2]);
    propose(B, 1, [of('left|left.cart|cart-pay')], { on_top_of: { bubble: A, n: 1 } });
    assert.deepEqual(pairs().map(([s]) => s), [[A, C]]);
  });
});

describe('낡음', () => {
  it('코드가 바뀌면 · 시안이 바뀌면 · 거둬지면 낡음이다', () => {
    propose(A, 1, [PAY]); propose(A, 2, [PAY]); pick(A, 1);
    assert.deepEqual(stale(A), []);
    assert.deepEqual(stale(A, { ...NOW, left: 'fffffff' }), ['code']);
    assert.deepEqual(stale(A, { ...NOW, right: 'fffffff' }), []); // 안 바꾸는 화면의 코드
    propose(A, 1, [PAY], { at: '2026-12-13T08:00:00.000Z' });
    assert.deepEqual(stale(A), ['proposal']);
    fs.rmSync(path.join(channel, 'proposals', A, '1'), { recursive: true });
    assert.deepEqual(stale(A), ['gone']);
  });
  it('제안이 하나뿐이던 말풍선에서 거둬져도 카드는 남고 거둬졌다고 한다', () => {
    propose(A, 1, [PAY]); propose(B, 1, [PAY]); pick(A, 1); pick(B, 1);
    fs.rmSync(path.join(channel, 'proposals', A), { recursive: true });
    const { items, conflicts } = mergeBoard(NOW);
    assert.deepEqual([items.map((i) => [i.bubble.id, i.state, i.picked, i.stale]), conflicts], [[[A, 'picked', null, ['gone']], [B, 'picked', items[1].picked, []]], []]);
  });
  it('견줄 수 없으면 괜찮다고 하지 않고 모른다고 한다', () => {
    propose(A, 1, [PAY], { base: { code: { right: '1234567' } } }); propose(B, 1, []); pick(A, 1); pick(B, 1);
    assert.deepEqual(mergeBoard(NOW).items.map((i) => [i.stale, i.unsure]), [[[], ['code']], [[], ['parts']]]);
    assert.deepEqual(mergeBoard().items[0].unsure, ['code']);
  });
  it('고른 뒤 바뀐 시안을 다시 고르면 낡음이 풀린다', async () => {
    propose(A, 1, [PAY], { at: '2026-12-13T08:00:00.000Z' }); pick(A, 1); commit();
    assert.deepEqual(stale(A), ['proposal']);
    assert.equal((await ask('POST', `/sim/picks/${A}`, { body: { n: 1 } }))[0], 200);
    assert.deepEqual(stale(A), []);
  });
});

describe('답', () => {
  const two = () => { propose(A, 1, [PAY]); propose(B, 1, [PAY]); pick(A, 1); pick(B, 1); commit(); return mergeBoard(NOW).conflicts[0]; };
  it('한쪽 → 둘 다로 바꿔 골라도 파일은 하나 · 오케에게 가고 · 사용으로 센다', async () => {
    const c = two();
    assert.equal(lastInboxWrite(inbox), 0);
    const [status, done] = await answer(c.asked, 1);
    assert.deepEqual([status, done.ok, done.pushed], [200, true, true]);
    assert.ok(lastInboxWrite(inbox) > 0); // 답만 눌러도 설계심이 안 꺼진다
    assert.deepEqual(mergeBoard(NOW).conflicts[0].choice, { bubble: B, n: 1 });
    const first = saved();
    assert.equal((await answer(c.asked, 1))[0], 200);
    assert.deepEqual(saved(), first); // 같은 것을 또 누르면 그대로
    await answer(c.asked, 'both');
    const id = merges()[0], now = JSON.parse(execFileSync('git', ['-C', path.join(dir, 'origin.git'), 'show', `main:merges/${id}/answers.json`]).toString());
    assert.deepEqual([merges().length, now.answers.length, now.answers[0].choice, now.answers[0].between.map((s) => s.bubble)], [1, 1, 'both', [A, B]]);
    await makeMerge({ id, html: path.join(channel, 'proposals', A, '1', 'index.html'), base: { code: { left: 'abcdef1' }, at: '2026-12-13T05:30:00Z' }, from: [{ bubble: A, n: 1 }] }, { lanes: ['left'] }); // 오케가 이 번호로 합본을 올릴 수 있다
  });
  it('답한 뒤 시안이 바뀌면 답은 낡고 다시 묻는다', async () => {
    const c = two();
    await answer(c.asked, 0);
    propose(B, 2, [PAY]); pick(B, 2); commit();
    const again = mergeBoard(NOW).conflicts[0];
    assert.deepEqual([again.choice, again.reask], [null, true]);
    assert.equal((await answer(c.asked, 0))[0], 409); // 옛 화면에서 누른 답
    assert.equal((await answer(again.asked, 0))[0], 200);
    assert.deepEqual([mergeBoard(NOW).conflicts[0].reask, saved().answers.length], [false, 1]);
  });
  it('보낸 합본의 답은 안 쓴다', async () => {
    const c = two();
    await answer(c.asked, 0);
    put(`merges/${merges()[0]}/sent.json`, { at: '2026-12-14T00:00:00.000Z' }); commit();
    assert.equal(mergeBoard(NOW).conflicts[0].choice, null);
    await answer(c.asked, 1);
    assert.equal(merges().length, 2);
  });
  it('이상한 답 · 토큰 없음 · 채널 꺼짐은 안 남는다', async () => {
    const c = two();
    for (const [asked, side, want] of [[c.asked, 2, 409], [c.asked, -1, 400], [c.asked, '0', 400], ['x', 0, 400], ['a'.repeat(24), 0, 409]]) assert.equal((await answer(asked, side))[0], want, `${asked} ${side}`);
    assert.deepEqual(await answer(c.asked, 0, { tokenOk: () => false }), [403]);
    assert.equal((await answer(c.asked, 0, { channelOn: false }))[0], 503);
    assert.deepEqual([merges(), lastInboxWrite(inbox)], [[], 0]);
    assert.deepEqual(await ask('GET', '/sim/merges', { channelOn: false }), [200, { ok: true, items: [], conflicts: [] }]);
  });
  it('서버가 읽은 코드로 낡음을 본다 — 주소에 적힌 번호는 안 본다', async () => {
    two();
    const got = async (left, query) => (await ask('GET', '/sim/merges', { query, runningCode: () => ({ left }) }))[1].items[0].stale;
    assert.deepEqual([await got('abcdef1', { left: 'fffffff' }), await got('fffffff', { left: 'abcdef1' }), await got('fffffff')], [[], ['code'], ['code']]);
  });
});
