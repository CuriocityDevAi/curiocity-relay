// M3-1214-K (D11) — 합본 보내기: 보낸 묶음에 빠진 것이 없는지 · 하나라도 없거나 낡았으면 거절 · 합본을 가두는 규칙. 채널은 임시 폴더.
import { describe, it, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { lastInboxWrite } from '../../../../scripts/ds-core.mjs';
import { makeTestChannel } from '../../replay/test-channel.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'merge-send-')), inbox = path.join(dir, 'inbox');
const channel = makeTestChannel(dir);
Object.assign(process.env, { SIM_CHANNEL_DIR: channel, SIM_CHANNEL: 'on', GIT_AUTHOR_NAME: 'T', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 'T', GIT_COMMITTER_EMAIL: 't@t' });
delete process.env.SIM_CHANNEL_TEST;
const { mergeBoard } = await import('../merges.mjs');
const { handleRoute } = await import('../../build/routes/index.mjs');

const [A, B, C] = ['aaaa', 'bbbb', 'cccc'].map((x, i) => `BB-20261213-120${i}-${x}`);
const NOW = { left: 'abcdef1', right: '1234567' }, ID = 'MG-20261213-1500-test';
const PAY = { app: 'left', screen: 'checkout', testid: 'pay-btn' }, LOGO = { app: 'right', screen: 'home', testid: 'logo' };
const WORDS = { [A]: '버튼을 더 크게\n  그리고 "굵게" 😀', [B]: '아래로 내려줘', [C]: '로고를 작게' };
const at = (hhmm) => `2026-12-13T${hhmm}:00.000Z`;
const file = (rel) => path.join(channel, rel), read = (rel) => JSON.parse(fs.readFileSync(file(rel), 'utf8'));
const put = (rel, data) => { fs.mkdirSync(path.dirname(file(rel)), { recursive: true }); fs.writeFileSync(file(rel), typeof data === 'string' ? data : JSON.stringify(data)); };
const bubble = (id, more = {}) => put(`bubbles/${id}.json`, { id, at: at(`05:0${[A, B, C].indexOf(id)}`), kind: 'change', text: WORDS[id], expected: null, ...more });
const propose = (id, n, changes, more = {}) => {
  put(`proposals/${id}/${n}/index.html`, '<!doctype html><p>시안');
  put(`proposals/${id}/${n}/meta.json`, { bubble: id, n, at: at('06:00'), title: '제목', base: { code: { left: 'abcdef1', right: '1234567' }, at: at('05:30') }, changes, on_top_of: null, ...more });
};
const pick = (id, n, when = '07:00') => put(`picks/${id}.json`, { bubble: id, n, at: at(when), by: 'kyu' });
const draw = (from, { id = ID, ...more } = {}) => {
  put(`merges/${id}/index.html`, '<!doctype html><html><head><title>합본</title></head><body>합본</body></html>');
  put(`merges/${id}/meta.json`, { id, at: '2099-01-01T00:00:00.000Z', base: { code: NOW, at: at('05:40') }, from: from.map(([bubble, n]) => ({ bubble, n })), ...more });
};
const commit = () => { for (const a of [['add', '-A'], ['commit', '-qm', 'oke', '--allow-empty'], ['push', '-q', 'origin', 'HEAD:main']]) execFileSync('git', ['-C', channel, ...a]); };
let page;
const ask = async (method, urlPath, { body, query = {}, ...more } = {}) => {
  let sent = null;
  page = {};
  const res = { req: { headers: { host: 'sim.test:8093' } }, writeHead: (status, headers) => Object.assign(page, { status, headers }), end: (text) => { page.text = text; } };
  const ctx = { inboxDir: inbox, channelOn: true, tokenOk: () => true, reject403: () => { sent = [403]; }, scrub: (b) => b, readBody: async () => body, sendJson: (_r, status, json) => { sent = [status, json]; }, ...more };
  await handleRoute({ req: {}, res, method, urlPath, query }, ctx);
  return sent;
};
const send = (id = ID, more = {}) => ask('POST', `/sim/merges/${id}/send`, { body: {}, query: NOW, ...more });
const answer = (side) => ask('POST', '/sim/merges/answers', { body: { asked: mergeBoard(NOW).conflicts.find((c) => !c.sent).asked, side } });
const why = (running = NOW) => mergeBoard(running).blocked.map((b) => b.why);
const sentFile = (id = ID) => `merges/${id}/sent.json`;

/** A · B 는 같은 버튼(B 쪽으로 답함) · C 는 아직 고르는 중 · 합본까지 그려졌다 */
async function ready() {
  propose(A, 2, [PAY]); propose(A, 1, [PAY]); propose(B, 1, [PAY]); propose(C, 1, [LOGO]);
  pick(A, 2); pick(B, 1); commit();
  assert.equal((await answer(1))[0], 200);
  draw([[A, 2], [B, 1]]); commit();
}

beforeEach(() => {
  for (const d of ['bubbles', 'proposals', 'picks', 'merges', 'replies', 'verdicts']) fs.rmSync(file(d), { recursive: true, force: true });
  fs.rmSync(inbox, { recursive: true, force: true });
  fs.mkdirSync(inbox);
  for (const id of [A, B, C]) bubble(id);
});
after(() => fs.rmSync(dir, { recursive: true, force: true }));

describe('보낸 묶음', () => {
  it('합본 1 · 말풍선 원문 전부 · 고른 답 · 기준 시각이 다 있다 · 고르는 중인 것은 따로 · 사용으로 센다', async () => {
    await ready();
    put(`replies/${A}/1.json`, { bubble: A, n: 1 });
    put(`verdicts/${A}-1.json`, { bubble: A, n: 1, at: at('04:00'), ok: false, text: '아직 작아요' });
    fs.rmSync(path.join(inbox, 'last-use.json'), { force: true });
    assert.deepEqual(why(), []);
    const [status, done] = await send();
    assert.deepEqual([status, done.ok, done.pushed], [200, true, true]);
    assert.ok(lastInboxWrite(inbox) > 0);
    const got = JSON.parse(execFileSync('git', ['-C', path.join(dir, 'origin.git'), 'show', `main:${sentFile()}`]).toString()); // 오케가 보는 곳까지 갔다
    assert.ok(fs.existsSync(file(`merges/${ID}/${got.page}`)));
    assert.deepEqual([got.id, got.base], [ID, { code: NOW, at: at('05:40') }]);
    assert.deepEqual(got.bubbles.map((b) => [b.bubble, b.n, b.text]), [[A, 2, WORDS[A]], [B, 1, WORDS[B]]]);
    assert.deepEqual(got.bubbles[0].added.map((x) => x.text), ['아직 작아요']);
    assert.deepEqual(got.answers.map((a) => [a.app, a.testid, a.overlap, a.choice, a.between.map((s) => s.bubble)]), [['left', 'pay-btn', 'same', { bubble: B, n: 1 }, [A, B]]]);
    assert.deepEqual(got.waiting.map((w) => w.bubble), [C]);
  });
  it('"틀림" 말풍선은 정답 칸만 있어도 원문이다', async () => {
    await ready();
    bubble(A, { text: '', expected: 'Rp 2.800' });
    assert.equal((await send())[0], 200);
    assert.equal(read(sentFile()).bubbles[0].expected, 'Rp 2.800');
  });
  it('"둘 다 살려서"로 답하고 새 제안을 골랐으면 그 답도 실린다', async () => {
    propose(A, 1, [PAY]); propose(B, 1, [PAY]); pick(A, 1); pick(B, 1); commit();
    await answer('both');
    draw([[A, 1], [B, 1]]);
    assert.deepEqual(why(), ['redraw']); // 새 제안이 오기 전에는 못 보낸다
    propose(B, 2, [PAY], { on_top_of: { bubble: A, n: 1 } }); pick(B, 2);
    draw([[A, 1], [B, 2]]); commit();
    assert.equal((await send())[0], 200);
    assert.deepEqual(read(sentFile()).answers.map((a) => [a.choice, a.redrawn]), [['both', true]]);
  });
});

describe('거절', () => {
  for (const [name, want, spoil] of [
    ['합본 파일이 없음', 'page', () => fs.rmSync(file(`merges/${ID}/index.html`))],
    ['말풍선 원문이 비었음', 'words', () => bubble(B, { text: '  ' })],
    ['고른 답이 없음', 'answer', () => fs.globSync('merges/*/answers.json', { cwd: channel }).forEach((f) => fs.rmSync(file(f)))],
    ['기준 시각이 없음', 'base', () => draw([[A, 2], [B, 1]], { base: { code: NOW } })],
    ['기준 코드가 없음', 'base', () => draw([[A, 2], [B, 1]], { base: { at: at('05:40') } })],
    ['고른 뒤 시안이 바뀜', 'stale', () => propose(B, 1, [PAY], { at: at('08:00') })],
    ['시안을 그린 뒤 코드가 바뀜', 'stale', () => propose(A, 2, [PAY], { base: { code: { left: 'fffffff' }, at: at('05:00') } })],
    ['합본을 그린 뒤 코드가 바뀜', 'code', () => draw([[A, 2], [B, 1]], { base: { code: { left: 'fffffff' }, at: at('05:00') } })],
    ['합본을 그린 뒤 다른 제안을 고름', 'old', () => pick(A, 1)],
    ['합본을 그린 뒤 답이 바뀜', 'old', () => draw([[A, 2], [B, 1]], { at: at('09:00') })],
    ['합본을 그린 뒤 하나 더 고름', 'left', () => pick(C, 1)],
  ]) it(`${name} → 안 보내고 무엇이 없는지 말한다`, async () => {
    await ready(); spoil(); commit();
    assert.ok(why().includes(want), why().join(' '));
    const [status, done] = await send();
    assert.deepEqual([status, done.ok], [409, false]);
    assert.ok(done.error.includes(mergeBoard(NOW).blocked.find((b) => b.why === want).text), done.error);
    assert.equal(fs.existsSync(file(sentFile())), false);
  });
  it('합본을 하나도 안 그렸거나 · 없는 번호 · 밀려난 합본 · 토큰 없음 · 채널 꺼짐', async () => {
    propose(A, 1, [PAY]); pick(A, 1); commit();
    assert.deepEqual(why(), ['page']);
    assert.equal((await send())[0], 409);
    draw([[A, 1]], { at: at('08:00') }); draw([[A, 1]], { id: 'MG-new', at: at('09:00') }); commit();
    assert.equal(mergeBoard(NOW).merge.id, 'MG-new');
    assert.equal((await send(ID))[0], 409);
    assert.deepEqual(await send('MG-new', { tokenOk: () => false }), [403]);
    assert.equal((await send('MG-new', { channelOn: false }))[0], 503);
    assert.deepEqual([fs.globSync('merges/*/sent.json', { cwd: channel }), lastInboxWrite(inbox)], [[], 0]);
  });
});

describe('보낸 뒤', () => {
  it('"보냄"이 되고 · 또 눌러도 처음 것 · 다시 안 묻고 · 구현으로 코드가 바뀌어도 낡음이 아니다', async () => {
    await ready(); await send();
    const first = read(sentFile());
    assert.equal((await send())[0], 200);
    assert.deepEqual(read(sentFile()), first);
    const after = mergeBoard({ left: 'fffffff', right: 'fffffff' });
    assert.deepEqual([after.merge, after.sent.id, after.items.map((i) => [i.sent?.id ?? null, i.stale])], [null, ID, [[ID, []], [ID, []], [null, []]]]);
    assert.deepEqual(after.conflicts.map((c) => [c.sent, c.choice]), [[true, { bubble: B, n: 1 }]]);
    assert.equal((await ask('POST', '/sim/merges/answers', { body: { asked: after.conflicts[0].asked, side: 0 } }))[0], 409);
  });
  it('그 뒤에 고른 것은 다음 합본으로 보낸다 — 앞에 보낸 것은 빠져 있어도 된다', async () => {
    await ready(); await send();
    pick(C, 1);
    assert.deepEqual(why(), ['page']);
    draw([[C, 1]], { id: 'MG-next', at: '2099-01-02T00:00:00.000Z' }); commit();
    assert.deepEqual(why(), []);
    assert.equal((await send('MG-next'))[0], 200);
    assert.deepEqual([read(sentFile('MG-next')).bubbles.map((b) => b.bubble), read(sentFile('MG-next')).answers], [[C], []]);
  });
});

describe('합본 눌러보기', () => {
  it('시안과 똑같이 가둔다 — 규칙이 proposal.mjs 와 달라지면 빨강', async () => {
    await ready();
    for (const last of ['', 'page']) {
      assert.equal(await ask('GET', `/sim/proposals/${A}/2/${last}`, { query: { app: 'left' } }), null);
      const want = JSON.stringify(page.headers).replaceAll(`/sim/proposals/${A}/2/`, '/X/');
      assert.equal(await ask('GET', `/sim/merges/${ID}/${last}`, { query: { app: 'left' } }), null);
      assert.equal(JSON.stringify(page.headers).replaceAll(`/sim/merges/${ID}/`, '/X/'), want);
    }
    assert.match(page.text, /<script src="\/bridge\.js" data-app="left"><\/script><title>합본/);
  });
  it('없는 합본 · 이상한 앱 이름 · 폴더 밖은 안 준다', async () => {
    await ready();
    assert.equal((await ask('GET', '/sim/merges/MG-none/'))[0], 404);
    assert.equal((await ask('GET', `/sim/merges/${ID}/`, { query: { app: '"><script>' } }))[0], 404);
    assert.equal((await ask('GET', `/sim/merges/${ID}/`, { channelOn: false }))[0], 404);
  });
});
