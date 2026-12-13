// M2-1214-E (D10) — 고른 시안 모으기 · 부딪힘 · 낡음 · 답 저장. 채널은 임시 폴더.
import { describe, it, beforeEach, after } from 'node:test';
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
  it('화면이 보낸 코드 번호로 낡음을 본다', async () => {
    two();
    const got = async (query) => (await ask('GET', '/sim/merges', { query }))[1].items[0].stale;
    assert.deepEqual([await got({ left: 'abcdef1' }), await got({ left: 'fffffff' }), await got({ left: '<x>' })], [[], ['code'], []]);
  });
});
