// M0-1213-AA (D5) — 오케의 답 읽기 · ✓/✕ 저장 · 그 주소. 채널은 임시 폴더.
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { lastInboxWrite } from '../../../../scripts/ds-core.mjs';
import { makeTestChannel } from '../../replay/test-channel.mjs';
import { execFileSync } from 'node:child_process';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'replies-')), inbox = path.join(dir, 'inbox');
const channel = makeTestChannel(dir);
Object.assign(process.env, { SIM_CHANNEL_DIR: channel, SIM_CHANNEL: 'on', GIT_AUTHOR_NAME: 'T', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 'T', GIT_COMMITTER_EMAIL: 't@t' });
delete process.env.SIM_CHANNEL_TEST;
const store = await import('../replies.mjs');
const { handleRoute } = await import('../../build/routes/index.mjs');

const A = 'BB-20261213-1200-aaaa', B = 'BB-20261213-1201-bbbb', TOOL = 'BB-20261213-1202-cccc';
const put = (rel, data) => { const f = path.join(channel, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof data === 'string' ? data : JSON.stringify(data)); };
const reply = (bubble, n, color = 'green', outcome) => put(`replies/${bubble}/${n}.json`, { bubble, n, cause: '원인', color, outcome, compare: color === 'green' ? 'same' : 'different', before: null, after: `${n}-after.png` });
// 실제 채널처럼 오케의 파일은 이미 커밋돼 있다 (안 된 채로 두면 "또 보내기"의 빈 커밋이 실패로 보인다)
const settle = () => { for (const a of [['add', '-A'], ['commit', '-qm', 'oke'], ['push', '-q', 'origin', 'HEAD:main']]) execFileSync('git', ['-C', channel, ...a]); };
const verdictFile = (name) => JSON.parse(fs.readFileSync(path.join(channel, 'verdicts', name), 'utf8'));
const remote = () => execFileSync('git', ['-C', path.join(dir, 'origin.git'), 'ls-tree', '-r', '--name-only', 'main']).toString();

let sent, piped;
const ask = async (method, urlPath, body, more = {}) => {
  sent = null; piped = null;
  const ctx = { inboxDir: inbox, channelOn: true, tokenOk: () => true, reject403: () => { sent = [403]; }, scrub: (b) => b, readBody: async () => body, sendJson: (_r, status, json) => { sent = [status, json]; }, sendFile: (_r, f) => { piped = f; }, ...more };
  assert.equal(await handleRoute({ req: {}, res: {}, method, urlPath, query: {} }, ctx), true);
  return sent;
};

before(() => {
  fs.mkdirSync(inbox);
  put(`bubbles/${A}.json`, { id: A, at: '2026-12-13T05:00:00Z', kind: 'wrong', text: 'ㄱ' });
  put(`bubbles/${B}.json`, { id: B, at: '2026-12-13T05:01:00Z', kind: 'wrong', text: 'ㄴ' });
  put(`bubbles/${TOOL}.json`, { id: TOOL, at: '2026-12-13T05:02:00Z', kind: 'tool', text: 'ㄷ' });
});
after(() => fs.rmSync(dir, { recursive: true, force: true }));

describe('답 읽기', () => {
  it('답 0개인 제품 말풍선은 안 나온다 · 도구 말풍선은 나온다 · 10번이 9번 뒤 · 깨진 파일은 건너뛴다', async () => {
    for (const n of [10, 9, 1]) reply(A, n);
    put(`replies/${A}/11.json`, '{깨짐');
    const items = store.listReplied();
    assert.deepEqual(items.map((i) => [i.bubble.id, i.replies.map((r) => r.n), i.acked]), [[TOOL, [], false], [A, [1, 9, 10], false]]);
    for (const n of [9, 10, 11]) fs.rmSync(path.join(channel, `replies/${A}/${n}.json`));
    assert.deepEqual((await ask('GET', '/sim/replies', null, { channelOn: false }))[1], { ok: true, items: [] });
  });
  it('사진은 답 폴더의 사진 이름만 준다', async () => {
    put(`replies/${A}/1-after.png`, 'png');
    await ask('GET', `/sim/reply-photos/${A}/1-after.png`);
    assert.equal(piped, path.join(channel, `replies/${A}/1-after.png`));
    for (const bad of ['1.json', '..%2F..%2FREADME.md', '2-after.png']) assert.equal((await ask('GET', `/sim/reply-photos/${A}/${bad}`).catch(() => [404]))[0], 404, bad);
  });
});

describe('✓ / ✕', () => {
  it('거절은 "사용"도 커밋도 아니다: 글 없는 ✕ · 없는 응답 · ✓/✕ 없음 · 빨강에 ✓ · 채널 꺼짐 · 토큰 없음', async () => {
    reply(B, 1, 'red');
    settle();
    assert.equal((await ask('POST', `/sim/verdicts/${A}/1`, { ok: false, text: '  ' }))[0], 400);
    assert.equal((await ask('POST', `/sim/verdicts/${A}/1`, {}))[0], 400);
    assert.equal((await ask('POST', `/sim/verdicts/${A}/2`, { ok: true }))[0], 409);
    assert.equal((await ask('POST', `/sim/verdicts/${B}/1`, { ok: true }))[0], 409);
    assert.equal((await ask('POST', `/sim/verdicts/${A}/1`, { ok: true }, { channelOn: false }))[0], 503);
    assert.equal((await ask('POST', `/sim/verdicts/${A}/1`, { ok: true }, { tokenOk: () => false }))[0], 403);
    assert.equal(fs.existsSync(path.join(channel, 'verdicts')), false);
    assert.equal(lastInboxWrite(inbox), 0);
  });
  it('✕ 는 verdicts/<BB>-<n>.json 으로 올라가고 "사용"으로 센다 · 같은 것을 또 보내면 성공 · 다른 답은 거절', async () => {
    const [status, done] = await ask('POST', `/sim/verdicts/${A}/1`, { ok: false, text: ' 아직 Rp 0 ' });
    assert.deepEqual([status, done.ok, done.pushed], [200, true, true]);
    const { at, ...rest } = verdictFile(`${A}-1.json`);
    assert.deepEqual(rest, { bubble: A, n: 1, ok: false, text: '아직 Rp 0' });
    assert.ok(Date.parse(at));
    assert.match(remote(), new RegExp(`verdicts/${A}-1.json`));
    assert.ok(lastInboxWrite(inbox) > 0);
    assert.equal((await ask('POST', `/sim/verdicts/${A}/1`, { ok: false, text: '아직 Rp 0' }))[0], 200);
    assert.equal((await ask('POST', `/sim/verdicts/${A}/1`, { ok: true }))[0], 409);
    assert.equal(verdictFile(`${A}-1.json`).at, at);
  });
  it('새 응답이 오면 앞 응답에는 답할 수 없고, 새 응답에 ✓ 를 남긴다', async () => {
    reply(B, 2);
    settle();
    assert.match((await ask('POST', `/sim/verdicts/${B}/1`, { ok: false, text: 'x' }))[1].error, /새 응답 2/);
    // 판정(outcome)이 없는 답 = 고치기 전과 견주지 않음 → 한 번 더 묻고, 묻는 동안은 아무것도 안 남는다 (계약 5절)
    const [status, asked] = await ask('POST', `/sim/verdicts/${B}/2`, { ok: true });
    assert.deepEqual([status, asked.ask], [409, true]);
    assert.equal(fs.existsSync(path.join(channel, 'verdicts', `${B}-2.json`)), false);
    assert.equal((await ask('POST', `/sim/verdicts/${B}/2`, { ok: true, confirmed: true }))[0], 200);
    assert.deepEqual([verdictFile(`${B}-2.json`).text, verdictFile(`${B}-2.json`).confirmed], [null, true]);
    assert.deepEqual(store.repliesOf(B).map((r) => r.verdict?.ok ?? null), [null, true]);
  });
  it('고쳐짐 판정이 실린 새 응답은 묻지 않고 바로 ✓ 가 남는다', async () => {
    reply(B, 3, 'green', 'fixed');
    settle();
    assert.equal((await ask('POST', `/sim/verdicts/${B}/3`, { ok: true }))[0], 200);
    assert.deepEqual([verdictFile(`${B}-3.json`).ok, 'confirmed' in verdictFile(`${B}-3.json`)], [true, false]);
  });
});
