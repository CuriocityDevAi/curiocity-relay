// M2-1213-AM (D8) — 제안 읽기 · 고르기 저장 · 시안 페이지를 가두는 머리말. 채널은 임시 폴더.
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { lastInboxWrite } from '../../../../scripts/ds-core.mjs';
import { makeTestChannel } from '../../replay/test-channel.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'proposals-')), inbox = path.join(dir, 'inbox');
const channel = makeTestChannel(dir);
Object.assign(process.env, { SIM_CHANNEL_DIR: channel, SIM_CHANNEL: 'on', GIT_AUTHOR_NAME: 'T', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 'T', GIT_COMMITTER_EMAIL: 't@t' });
delete process.env.SIM_CHANNEL_TEST;
const store = await import('../proposals.mjs');
const { handleRoute } = await import('../../build/routes/index.mjs');
const { withBridge } = await import('../../build/routes/proposal.mjs');

const A = 'BB-20261213-1200-aaaa', B = 'BB-20261213-1201-bbbb', NONE = 'BB-20261213-1202-cccc';
const CHANGES = [{ app: 'left', screen: 'checkout', testid: 'pay-btn' }];
const put = (rel, data) => { const f = path.join(channel, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof data === 'string' ? data : JSON.stringify(data)); };
const proposal = (bubble, n) => { put(`proposals/${bubble}/${n}/index.html`, '<!doctype html><html><head><title>t</title></head><body>시안</body></html>'); put(`proposals/${bubble}/${n}/meta.json`, { bubble, n, at: '2026-12-13T06:00:00Z', title: '제목 ' + n, changes: CHANGES }); };
const pickOf = (bubble) => JSON.parse(fs.readFileSync(path.join(channel, 'picks', bubble + '.json'), 'utf8'));
const remote = (rel) => execFileSync('git', ['-C', path.join(dir, 'origin.git'), 'show', 'main:' + rel]).toString();

let sent, page;
const ask = async (method, urlPath, { body, query = {}, ...more } = {}) => {
  sent = null; page = null;
  const res = { req: { headers: { host: 'sim.test:8093' } }, writeHead: (status, headers) => { page = { status, headers }; }, end: (text) => { page.text = text; } };
  const ctx = { inboxDir: inbox, channelOn: true, tokenOk: () => true, reject403: () => { sent = [403]; }, scrub: (b) => b, readBody: async () => body, sendJson: (_r, status, json) => { sent = [status, json]; }, ...more };
  const hit = await handleRoute({ req: {}, res, method, urlPath, query }, ctx);
  return hit ? sent : 'no-route';
};

before(() => {
  fs.mkdirSync(inbox);
  for (const [id, kind] of [[A, 'change'], [B, 'change'], [NONE, 'change']]) put(`bubbles/${id}.json`, { id, at: '2026-12-13T05:00:00Z', kind, text: 'ㄱ' });
  for (const n of [10, 2, 1]) proposal(A, n);
  proposal(B, 1);
  put(`proposals/${B}/2/meta.json`, { bubble: B, n: 2 }); // 시안 파일이 없는 제안
  for (const a of [['add', '-A'], ['commit', '-qm', 'oke'], ['push', '-q', 'origin', 'HEAD:main']]) execFileSync('git', ['-C', channel, ...a]);
});
after(() => fs.rmSync(dir, { recursive: true, force: true }));

describe('제안', () => {
  it('번호 순서로 쌓이고, 바꾸는 화면 · 부품과 "고르는 중"이 같이 온다', async () => {
    const [status, { items }] = await ask('GET', '/sim/proposals');
    assert.equal(status, 200);
    assert.deepEqual(items.map((i) => i.bubble.id).sort(), [A, B]);
    const a = items.find((i) => i.bubble.id === A);
    assert.deepEqual(a.proposals.map((p) => p.n), [1, 2, 10]);
    assert.deepEqual([a.proposals[0].changes, a.state, a.pick], [CHANGES, 'choosing', null]);
    assert.deepEqual(items.find((i) => i.bubble.id === B).proposals.map((p) => p.n), [1]);
  });
  it('채널이 꺼져 있으면 비어 있고, 고르기는 거절된다', async () => {
    assert.deepEqual(await ask('GET', '/sim/proposals', { channelOn: false }), [200, { ok: true, items: [] }]);
    assert.equal((await ask('POST', `/sim/picks/${A}`, { body: { n: 1 }, channelOn: false }))[0], 503);
  });
  it('말풍선마다 따로 고르고, 바꿔 고르면 덮어쓰고, 오케에게 간다', async () => {
    assert.equal((await ask('POST', `/sim/picks/${A}`, { body: { n: 1 } }))[1].pushed, true);
    assert.equal((await ask('POST', `/sim/picks/${B}`, { body: { n: 1 } }))[1].ok, true);
    const first = pickOf(A);
    assert.deepEqual([first.bubble, first.n, first.by], [A, 1, 'kyu']);
    assert.ok(Date.parse(first.at));
    assert.ok(lastInboxWrite(inbox) > 0); // 고르기만 해도 설계심이 안 꺼진다
    await ask('POST', `/sim/picks/${A}`, { body: { n: 10 } });
    assert.equal(JSON.parse(remote(`picks/${A}.json`)).n, 10);
    const again = pickOf(A);
    assert.equal((await ask('POST', `/sim/picks/${A}`, { body: { n: 10 } }))[0], 200);
    assert.deepEqual(pickOf(A), again);
    assert.equal(store.listProposals().find((i) => i.bubble.id === A).state, 'picked');
    assert.equal(pickOf(B).n, 1);
  });
  it('없는 제안 · 이상한 번호 · 토큰 없음은 안 남는다', async () => {
    for (const [id, n, want] of [[A, 3, 409], [NONE, 1, 409], [B, 2, 409], ['x', 1, 409], [A, 0, 400], [A, '1', 400]]) assert.equal((await ask('POST', `/sim/picks/${id}`, { body: { n } }))[0], want, `${id} ${n}`);
    assert.deepEqual(await ask('POST', `/sim/picks/${B}`, { body: { n: 1 }, tokenOk: () => false }), [403]);
    assert.equal(fs.existsSync(path.join(channel, 'picks', NONE + '.json')), false);
  });
});

describe('시안 페이지', () => {
  it('틀은 시안 자신 말고는 아무 데도 못 가게 묶는다', async () => {
    assert.equal(await ask('GET', `/sim/proposals/${A}/1/`, { query: { app: 'left' } }), null);
    assert.equal(page.status, 200);
    const csp = page.headers['Content-Security-Policy'];
    assert.ok(csp.endsWith(`frame-src sim.test:8093/sim/proposals/${A}/1/left/page`), csp);
    assert.match(csp, /^sandbox .*default-src 'none'/);
    assert.doesNotMatch(csp, /allow-same-origin|allow-top-navigation|allow-popups/);
    assert.ok(page.text.includes(`<iframe src="/sim/proposals/${A}/1/left/page?app=left"`));
  });
  it('시안에는 서버에 말을 못 거는 머리말이 붙고, bridge 가 시안의 코드보다 먼저 온다', async () => {
    assert.equal(await ask('GET', `/sim/proposals/${A}/1/left/page`, { query: { app: 'left' } }), null);
    const csp = page.headers['Content-Security-Policy'];
    for (const must of [/connect-src 'none'/, /form-action 'none'/, /^sandbox /]) assert.match(csp, must);
    assert.deepEqual(csp.match(/sim\.test:8093[^\s;]*/g), ['sim.test:8093/bridge.js']); // 설계심에서 받는 것은 이것 하나
    assert.doesNotMatch(csp, /allow-same-origin|allow-top-navigation|allow-popups|https:[ ;]|\*/);
    assert.match(page.text, /<head><script src="\/bridge\.js" data-app="left"><\/script><title>/);
  });
  it('시안이 ?screen=2 로 옮겨 가도 어느 화면 것인지 안 잃는다', async () => {
    assert.equal(await ask('GET', `/sim/proposals/${A}/1/left/page`, { query: { screen: '2' } }), null);
    assert.match(page.text, /data-app="left"/);
  });
  it('없는 제안 · 폴더 밖 · 이상한 앱 이름은 404', async () => {
    for (const [url, query] of [[`/sim/proposals/${A}/3/`], [`/sim/proposals/${B}/2/`], [`/sim/proposals/${A}/1/`, { app: '"><script>' }]]) assert.equal((await ask('GET', url, { query }))[0], 404, url);
    assert.equal(await ask('GET', `/sim/proposals/${A}/../1/`), 'no-route');
  });
  it('<head> 가 없거나 <header> 로 시작해도 doctype 뒤에 들어간다', () => {
    const tag = '<script src="/bridge.js" data-app="cd"></script>';
    assert.equal(withBridge('<!doctype html><header>a</header>', 'cd'), '<!doctype html>' + tag + '<header>a</header>');
    assert.equal(withBridge('<p>a</p>', 'cd'), tag + '<p>a</p>');
  });
});
