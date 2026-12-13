// M1-1213-Y (D4) — 오케가 답 · 제안 · 합본을 올리는 명령.  실행: node --test scripts/__tests__/sim-flow2-outbox/outbox.test.mjs
// 시험용 채널 = 임시 폴더의 빈 git 저장소. 실제 채널은 열지 않는다 (SIM_CHANNEL_REPO 를 늘 임시 폴더로 준다).
// 사진 속 번호 읽기는 맥에만 있어 그 줄만 다른 컴퓨터에서 건너뛴다. phone.png 의 번호는 지어낸 것이다.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { makeMerge, makeProposal, makeReply, publish, Refusal, replayOf } from '../../../sim/core/store/outbox.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), CLI = path.resolve(HERE, '../../sim-reply.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-outbox-test-')), bare = path.join(tmp, 'channel.git');
const ident = { GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' };
Object.assign(process.env, ident, { SIM_CHANNEL_REPO: bare });
delete process.env.SIM_CHANNEL_TEST;
const git = (cwd, ...a) => execFileSync('git', a, { cwd, encoding: 'utf8' }).trim();
const commits = () => Number(git(bare, 'rev-list', '--count', 'main'));
const show = (f) => execFileSync('git', ['show', `main:${f}`], { cwd: bare, stdio: ['ignore', 'pipe', 'pipe'] });
const json = (f) => JSON.parse(show(f));
const mac = process.platform === 'darwin';

const B1 = 'BB-20261213-1200-aaaa', B2 = 'BB-20261213-1201-bbbb', B3 = 'BB-20261213-1202-cccc', FC = 'FC-20261213-1203-dddd';
const SHA = 'a1b2c3d'.padEnd(40, '0'), AT = '2026-12-13T10:00:00Z', PHONE = '0812-3456-7890';
const ok = path.join(HERE, 'ok.png'), phone = path.join(HERE, 'phone.png');
const rules = { lanes: ['pos', 'cd', 'server'], apps: ['pos', 'cd'], readPhoto: async () => [] };
const file = (name, body) => { const f = path.join(tmp, name); fs.writeFileSync(f, body); return f; };
const html = (body) => file(`h${Math.random()}.html`, `<!doctype html><html><body>${body}</body></html>`);
/** 다른 쪽(설계심 · 다른 오케)이 채널에 올린 것처럼 넣는다. */
function put(files) {
  const dir = fs.mkdtempSync(path.join(tmp, 'other-'));
  git(tmp, 'clone', '-q', bare, dir);
  for (const [f, body] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), typeof body === 'string' ? body : JSON.stringify(body)); }
  git(dir, 'add', '-A'); git(dir, 'commit', '-q', '-m', 'other'); git(dir, 'push', '-q', 'origin', 'HEAD:main');
}
/** D3(M0-1213-X)의 result.json 과 같은 모양. */
const resultOf = (over = {}, b = {}) => ({
  at: AT, shas: { pos: SHA, cd: SHA }, broken: null, boot_ms: 1,
  rows: [{ id: FC, name: '판매', state: 'ready', steps: 17, color: 'green', shot: ok, ms: 1, total_ms: 2, ...over,
    bubbles: [{ id: B1, step: 17, app: 'pos', testid: 'total', where: null, text: '틀림', expected: 'Rp 2.800', now: 'Rp 28', seen: 'Rp 2.800', shot: ok, compare: 'same', why: null, ...b }] }],
});
const reply = (over = {}) => ({ bubble: B1, n: 1, cause: '반올림을 두 번 함', after: ok, replay: replayOf(resultOf(), B1).replay, ...over });
const proposal = (over = {}) => ({ bubble: B2, n: 1, title: '버튼을 아래로', html: html('<b>시안</b>'), base: { code: { pos: SHA }, at: AT }, changes: [{ app: 'pos', screen: '결제', testid: 'pay' }], ...over });
const merge = (over = {}) => ({ id: 'MG-1', html: html('합본'), base: { code: { pos: SHA }, at: AT }, from: [{ bubble: B2, n: 1 }], ...over });
const MAKE = { reply: [makeReply, reply], proposal: [makeProposal, proposal], merge: [makeMerge, merge] };
const send = async (kind, over, opts = {}) => publish(await MAKE[kind][0](MAKE[kind][1](over), rules), { repo: bare, ...opts });
/** 거절되고, 채널이 그대로이고, 온전한 번호를 되뇌지 않는다. */
async function refused(kind, over, why) {
  const n = commits();
  await assert.rejects(send(kind, over), (e) => { assert.ok(e instanceof Refusal, e.stack); assert.match(e.message, why); assert.doesNotMatch(e.message, /\n|3456/); return true; });
  assert.equal(commits(), n);
}

before(() => {
  git(tmp, 'init', '-q', '--bare', '-b', 'main', bare);
  put({
    [`bubbles/${B1}.json`]: { id: B1 }, [`bubbles/${B2}.json`]: { id: B2 }, [`bubbles/${B3}.json`]: { id: B3 }, [`bubbles/_test/${B1}.json`]: { id: B1 },
    [`fails/${FC}/case.json`]: { id: FC, bubbles: [{ id: B1 }] }, [`fails/FC-other/case.json`]: { id: 'FC-other', bubbles: [{ id: B2 }] },
  });
});
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

test('답: 약속한 모양 그대로 올라간다 · 커밋 1개 · 같은 번호와 건너뛴 번호는 거절', async () => {
  const n = commits(), r = await send('reply', { before: ok });
  assert.equal(r.pushed, true);
  assert.equal(commits(), n + 1);
  const { at, ...rest } = json(`replies/${B1}/1.json`);
  assert.match(at, /^\d{4}-.*Z$/);
  assert.deepEqual(rest, { bubble: B1, n: 1, cause: '반올림을 두 번 함', case_id: FC, step: 17, steps: 17, color: 'green', compare: 'same', expected: 'Rp 2.800', seen: 'Rp 2.800', why: null, before: '1-before.png', after: '1-after.png', code: { pos: SHA, cd: SHA } });
  assert.deepEqual(show(`replies/${B1}/1-after.png`), fs.readFileSync(ok));
  await refused('reply', {}, /답 1 은\(는\) 이미 있음.*다음 번호는 2/);
  await refused('reply', { n: 3 }, /건너뜀.*2/);
  await send('reply', { n: 2, after: null, replay: { color: null, why: '도구 문제라 걸을 길이 없음' } });
  assert.deepEqual([json(`replies/${B1}/2.json`).after, json(`replies/${B1}/2.json`).color], [null, null]);
  assert.equal(json(`replies/${B1}/1.json`).color, 'green', '답 2 가 답 1 을 건드리지 않는다');
});

test('재생 결과 읽기: 색은 길 전체 · 이 자리만 맞으면 왜 빨강인지 적는다 · 못 쓰는 결과는 거절', async () => {
  const red = replayOf(resultOf({ color: 'red', at: '9단계 · pos change', got: 'Rp 5' }), B1);
  assert.deepEqual([red.replay.color, red.replay.compare, red.shot], ['red', 'same', ok]);
  assert.match(red.replay.why, /9단계/);
  await makeReply(reply({ replay: red.replay }), rules);
  for (const [row, b] of [[{ color: 'red' }, { compare: 'different', seen: 'Rp 28' }], [{ color: 'red' }, { compare: 'lost', seen: null, why: '끊김' }], [{ color: 'human' }, { compare: 'human', step: null, seen: null, why: '규칙 글' }]]) {
    await makeReply(reply({ replay: replayOf(resultOf(row, b), B1).replay }), rules);
  }
  assert.throws(() => replayOf({ ...resultOf(), broken: 'amount' }, B1), /망가뜨린/);
  assert.throws(() => replayOf(resultOf(), B2), /없음/);
  assert.throws(() => replayOf({ rows: [] }, B1), /모양이 아님/);
});

test('답: 모양이 틀리면 거절', async () => {
  const r = reply().replay, with_ = (over) => ({ bubble: B1, n: 3, replay: { ...r, ...over } });
  for (const [over, why] of [
    [{ bubble: '../x' }, /말풍선 번호 모양/], [{ bubble: 'BB-none' }, /채널에 없는 말풍선/], [{ n: 0 }, /1 이상/], [{ n: NaN }, /1 이상/],
    [{ cause: '' }, /원인.*비었음/], [{ cause: 'a\nb' }, /한 줄/], [{ cause: 'x'.repeat(301) }, /너무 김/],
    [{ after: null }, /고친 뒤 사진/], [{ after: '/no/such.png' }, /파일이 없음/], [{ after: file('a.png', 'not png') }, /png 나 webp/],
    [with_({ color: 'blue' }), /모르는 색/], [with_({ compare: 'different' }), /안 맞음/], [with_({ color: 'human', compare: 'human' }), /이유가/],
    [with_({ step: 18 }), /길 밖/], [with_({ seen: null }), /본 값/], [with_({ case_id: null }), /케이스 번호/], [with_({ case_id: 'FC-none' }), /없는 실패 케이스/], [with_({ case_id: 'FC-other' }), /에는 .* 없음/],
    [with_({ code: {} }), /기준 코드/], [with_({ code: { pos: 'main' } }), /SHA/], [with_({ code: { x: SHA } }), /모르는 코드/], [{ replay: { color: null } }, /이유가 있어야/],
  ]) await refused('reply', over, why);
});

test('제안 · 합본: 올라간다 · 같은 번호 거절 · 안 고른 제안과 다른 번호는 합본에 못 넣는다', async () => {
  await send('proposal');
  const { at: _, ...meta } = json(`proposals/${B2}/1/meta.json`);
  assert.deepEqual(meta, { bubble: B2, n: 1, title: '버튼을 아래로', base: { code: { pos: SHA }, at: '2026-12-13T10:00:00.000Z' }, changes: [{ app: 'pos', screen: '결제', testid: 'pay' }], on_top_of: null });
  assert.match(String(show(`proposals/${B2}/1/index.html`)), /시안/);
  await refused('proposal', {}, /이미 있음.*2/);
  await send('proposal', { n: 2, onTopOf: { bubble: B2, n: 1 } });
  await send('proposal', { bubble: B3 });

  await refused('merge', {}, /아직 제안을 고르지 않음/);
  put({ [`picks/${B2}.json`]: { bubble: B2, n: 2, at: AT }, [`picks/${B3}.json`]: { bubble: B3, n: 1, at: AT }, 'merges/MG-1/answers.json': { at: AT, answers: [] } });
  await refused('merge', {}, /고른 것은 제안 2/);
  const from = [{ bubble: B2, n: 2 }, { bubble: B3, n: 1 }];
  await send('merge', { from });
  assert.deepEqual(json('merges/MG-1/meta.json').from, from);
  assert.ok(json('merges/MG-1/answers.json'), 'Kyu 의 답은 그대로');
  await refused('merge', { from }, /이미 있음/);
});

test('제안 · 합본: 모양이 틀리면 거절', async () => {
  const c = { app: 'pos', screen: '결제', testid: 'pay' };
  for (const [over, why] of [
    [{ title: ' ' }, /제목/], [{ html: '/no.html' }, /파일이 없음/], [{ html: file('x.html', '그냥 글') }, /html 문서가 아님/], [{ html: html('<script src="./a.js"></script>') }, /옆 파일/],
    [{ changes: [] }, /부품이 없음/], [{ changes: [{ ...c, app: 'web' }] }, /모르는 앱/], [{ changes: [{ ...c, testid: '' }] }, /부품.*비었음/], [{ changes: [c, c] }, /두 번/],
    [{ base: { code: {}, at: AT } }, /기준 코드/], [{ base: { code: { pos: SHA }, at: '어제' } }, /시각/], [{ n: 3, onTopOf: { bubble: B2, n: 3 } }, /자기 자신/], [{ n: 3, onTopOf: { bubble: B1, n: 1 } }, /없는 제안/],
  ]) await refused('proposal', over, why);
  for (const [over, why] of [[{ id: '../x' }, /합본 번호/], [{ id: '_test' }, /합본 번호/], [{ id: 'MG-2', from: [] }, /없음/], [{ id: 'MG-2', from: [{ bubble: B2, n: 1 }, { bubble: B2, n: 2 }] }, /둘 이상/], [{ id: 'MG-2', from: [{ bubble: B1, n: 1 }] }, /없는 제안/]]) await refused('merge', over, why);
});

test('온전한 전화번호: 글 · 시안 어디에 있어도 거절 · 가린 번호 · 금액 · 그림 좌표 · 숫자판은 통과', async () => {
  for (const over of [{ cause: `손님 ${PHONE} 가 안 나옴` }, { replay: { ...reply().replay, seen: '+62 812 3456 7890' } }, { replay: { color: null, why: PHONE } }]) await refused('reply', over, /전화번호/);
  for (const over of [{ title: PHONE }, { changes: [{ app: 'pos', screen: PHONE, testid: 'x' }] }, { html: html(PHONE) }, { html: html('0812<b>3456</b>7890') }, { html: html(`<i data-p="081234567890"></i>`) },
    { html: html(`<img src="data:image/svg+xml;base64,${Buffer.from(`<svg><text>${PHONE}</text></svg>`).toString('base64')}">`) }, { html: html(`<img src="data:image/svg+xml,%3Csvg%3E0812%2D3456%2D7890">`) }]) await refused('proposal', over, /전화번호/);
  await refused('merge', { id: 'MG-9', html: html(PHONE) }, /전화번호/);
  await makeProposal(proposal({ html: html(`0812-••••-•••• Rp 85.000.000 <svg viewBox="0 8 12 34 56 78 90"><path d="M0 8 12 34 56 78 90 12"/></svg>${[7, 8, 9, 4, 5, 6, 1, 2, 3, 0].map((k) => `<button>${k}</button>`).join('\n')}`) }), rules);
});

test('사진 속 번호: 읽은 줄에 번호가 있거나 사진을 못 읽으면 거절 · 시안 안에 박힌 사진도 본다', async () => {
  const lines = (readPhoto) => ({ ...rules, readPhoto });
  await assert.rejects(makeReply(reply(), lines(async () => ['HP', PHONE])), /고친 뒤 사진에 온전한 전화번호/);
  await assert.rejects(makeReply(reply({ before: ok }), lines(async () => { throw new Error('x'); })), /고치기 전 사진에 전화번호가 있는지 확인하지 못함/);
  await makeReply(reply(), lines(async () => ['7 8 9', '4 5 6', '1 2 3', '0']));
  const withImg = html(`<img src="data:image/png;base64,${fs.readFileSync(phone).toString('base64')}">`);
  await assert.rejects(makeProposal(proposal({ html: withImg }), lines(async (f) => (fs.readFileSync(f).equals(fs.readFileSync(phone)) ? [PHONE] : []))), /안의 사진 1에 온전한 전화번호/);
});

test('사진 속 번호: 진짜로 읽는다', { skip: !mac && '맥에서만' }, async () => {
  const { readPhoto: _, ...real } = rules;
  await assert.rejects(makeReply(reply({ after: phone }), real), /온전한 전화번호/);
  await makeReply(reply(), real); // 가린 번호 · 금액 · 숫자판이 있는 사진
});

test('동시에: 검사한 뒤 누가 같은 번호를 먼저 올리면 덮지 않고 거절 · 다른 파일이면 다시 받아 올린다', async () => {
  const none = { color: null, why: '재생 안 함' };
  await send('reply', { bubble: B3, after: null, replay: none }, { beforePush: (t) => t === 1 && put({ 'acks/x.json': {} }) });
  assert.equal(json(`replies/${B3}/1.json`).n, 1);
  await assert.rejects(send('reply', { bubble: B3, n: 2, after: null, replay: none }, { beforePush: () => put({ [`replies/${B3}/2.json`]: { mine: true } }) }), /이미 있음/);
  assert.deepEqual(json(`replies/${B3}/2.json`), { mine: true });
});

test('검사만(dryRun)은 안 올린다 · 시험 표시면 _test/ 밑 · 채널에 못 닿으면 거절이 아니라 오류', async () => {
  const n = commits();
  assert.equal((await send('reply', { n: 3 }, { dryRun: true })).pushed, false);
  assert.equal(commits(), n);
  await send('reply', { after: null, replay: { color: null, why: '시험' } }, { test: true });
  assert.equal(json(`replies/_test/${B1}/1.json`).why, '시험');
  await assert.rejects(send('reply', {}, { repo: path.join(tmp, 'none.git') }), (e) => !(e instanceof Refusal) && /못 받음/.test(e.message));
  await assert.rejects(send('reply', {}, { repo: '' }), /채널 주소가 없음/);
});

test('명령: 올림 0 · 거절 1(한 줄) · 못 닿음 2 · 잘못 씀 3', () => {
  const cli = (args, env = {}) => { const r = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env: { ...process.env, ...env } }); return [r.status, r.stdout + r.stderr]; };
  const none = ['reply', '--bubble', B2, '--n', '1', '--cause', '도구가 멈춤', '--no-replay', '도구 문제'];
  assert.equal(cli([...none, '--dry-run'])[0], 0);
  assert.equal(cli(none)[0], 0);
  const again = cli(none);
  assert.equal(again[0], 1);
  assert.match(again[1], /^거절: .*이미 있음.*\n$/);
  assert.equal(cli(none, { SIM_CHANNEL_REPO: path.join(tmp, 'none.git') })[0], 2);
  for (const bad of [[], ['x'], ['reply'], [...none, '--what'], [...none, '--result', 'x.json'], ['merge', '--id', 'a', '--html', 'a', '--code', 'pos=1', '--base-at', AT, '--from', 'zz']]) assert.equal(cli(bad)[0], 3, bad.join(' '));
  assert.equal(cli(['proposal', '--bubble', B1, '--n', '1', '--title', '제목', '--html', html('시안'), '--code', `pos=${SHA}`, '--base-at', '2026-12-13T17:00:00+07:00', '--change', 'pos,결제,pay', '--change', 'cd,QR,qr', '--on-top-of', `${B2}/2`])[0], 0);
  assert.deepEqual([json(`proposals/${B1}/1/meta.json`).on_top_of, json(`proposals/${B1}/1/meta.json`).base.at], [{ bubble: B2, n: 2 }, '2026-12-13T10:00:00.000Z']);
  if (mac) {
    const out = cli(['reply', '--bubble', B1, '--n', '3', '--cause', '반올림을 두 번 함', '--before', ok, '--result', file('result.json', JSON.stringify(resultOf()))]);
    assert.equal(out[0], 0, out[1]);
    assert.equal(json(`replies/${B1}/3.json`).color, 'green');
  }
});
