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
  assert.deepEqual(rest, { bubble: B1, n: 1, cause: '반올림을 두 번 함', case_id: FC, step: 17, steps: 17, color: 'green', compare: 'same', expected: 'Rp 2.800', seen: 'Rp 2.800', why: null, outcome: null, outcome_why: null, before_run: null, before: '1-before.png', after: '1-after.png', code: { pos: SHA, cd: SHA } });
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
  await makeReply(reply({ replay: red.replay, notFixedOk: true }), rules);
  for (const [row, b] of [[{ color: 'red' }, { compare: 'different', seen: 'Rp 28' }], [{ color: 'red' }, { compare: 'lost', seen: null, why: '끊김' }], [{ color: 'human' }, { compare: 'human', step: null, seen: null, why: '규칙 글' }]]) {
    await makeReply(reply({ replay: replayOf(resultOf(row, b), B1).replay, notFixedOk: true }), rules);
  }
  assert.throws(() => replayOf({ ...resultOf(), broken: 'amount' }, B1), /망가뜨린/);
  assert.throws(() => replayOf(resultOf(), B2), /없음/);
  assert.throws(() => replayOf({ rows: [] }, B1), /모양이 아님/);
});

// 재생기의 --before 결과 — 말풍선마다 [길의 색, 말풍선 칸, 고치기 전 실행]
const OLD = path.join(HERE, 'phone.png');
const WITH_BEFORE = {
  fixed: [{}, { outcome: 'fixed', outcome_why: null }, { compare: 'different', seen: 'Rp 28' }],
  not_reproduced: [{}, { outcome: 'not_reproduced', outcome_why: '고치기 전 코드에서도 정답이 나옴' }, { compare: 'same', seen: 'Rp 2.800' }],
  not_fixed: [{ color: 'red' }, { compare: 'different', seen: 'Rp 28', outcome: 'not_fixed', outcome_why: null }, { compare: 'different', seen: 'Rp 28' }],
  human: [{}, { outcome: 'human', outcome_why: '고치기 전 코드로는 그 단계까지 못 감' }, { compare: 'lost', seen: null, why: '끊김' }],
};
const withBefore = ([row, b, was]) => resultOf({ outcome: 'fixed', outcome_why: '길 전체의 것', ...row }, { ...b, before_run: { seen: null, why: null, shot: OLD, ...was } });

test('판정: 네 가지가 고치기 전 값 · 사진과 함께 답에 남는다 · 안 고쳐짐은 거절하고 까닭을 한 줄로', async () => {
  for (const [outcome, parts] of Object.entries(WITH_BEFORE)) {
    const { replay, shot, beforeShot } = replayOf(withBefore(parts), B1);
    assert.deepEqual([shot, beforeShot], [ok, OLD]);
    const made = (more) => makeReply(reply({ replay, before: ok, ...more }), rules);
    if (outcome === 'not_fixed') await assert.rejects(made(), (e) => e instanceof Refusal && /안 고쳐졌으므로.*Rp 2\.800 · 본 값 Rp 28.*--post-not-fixed/.test(e.message) && !/\n/.test(e.message));
    const json = JSON.parse((await made({ notFixedOk: outcome === 'not_fixed' })).files[0][1]);
    assert.deepEqual([json.outcome, json.outcome_why, json.before_run, json.before], [outcome, parts[1].outcome_why, { compare: parts[2].compare, seen: parts[2].seen, why: parts[2].why ?? null }, '1-before.png']);
  }
  // 같은 길의 다른 자리를 기계가 못 견줬으면 길은 "사람이 봐야 함"이어도 이 자리는 고쳐짐이다
  const beside = replayOf(withBefore([{ color: 'human', at: '9단계', got: '그림' }, ...WITH_BEFORE.fixed.slice(1)]), B1).replay;
  assert.equal(JSON.parse((await makeReply(reply({ replay: beside }), rules)).files[0][1]).outcome, 'fixed');
  // 못 견준 자리에 "맞지만"이라고 적지 않는다
  const unread = replayOf(withBefore([{ color: 'red' }, { compare: 'human', why: '규칙 글', outcome: 'not_fixed', outcome_why: '이 자리는 맞지만 고친 코드에서 같은 길의 다른 곳에 걸림: 9단계' }, { compare: 'human', why: '규칙 글' }]), B1).replay;
  assert.match(unread.outcome_why, /^이 자리는 기계가 견주지 못했고, 고친 코드에서/);
});

test('판정: 모르는 값 · 전 · 후 비교와 안 맞는 판정 · 번호가 든 이유와 값은 거절', async () => {
  const good = replayOf(withBefore(WITH_BEFORE.fixed), B1).replay, was = good.before_run;
  for (const [over, why] of [
    [{ outcome: 'constructor' }, /모르는 판정/], [{ before_run: null }, /고치기 전 실행/], [{ outcome: null }, /판정이 없는데/],
    [{ before_run: { ...was, compare: 'same' } }, /안 맞음: fixed 인데/], [{ before_run: { ...was, compare: 'lost' } }, /안 맞음/], [{ outcome: 'not_fixed' }, /안 맞음/], [{ outcome: 'human' }, /판정 이유가/],
    [{ color: 'red', why: '다른 곳' }, /안 맞음/], [{ color: 'human', compare: 'human', why: '규칙 글' }, /안 맞음/],
    [{ outcome_why: `손님 ${PHONE}` }, /전화번호/], [{ before_run: { ...was, seen: PHONE } }, /전화번호/], [{ before_run: { ...was, why: PHONE } }, /전화번호/],
  ]) await assert.rejects(makeReply(reply({ replay: { ...good, ...over }, notFixedOk: true }), rules), (e) => { assert.ok(e instanceof Refusal, e.stack); assert.match(e.message, why); assert.doesNotMatch(e.message, /3456/); return true; });
  await assert.rejects(makeReply(reply({ replay: { color: null, why: '도구', outcome: 'fixed' } }), rules), /재생을 안 했는데 판정/);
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
    [{ changes: [] }, /부품이 없음/], [{ changes: [{ ...c, app: 'web' }] }, /모르는 앱/], [{ changes: [{ ...c, testid: '' }] }, /부품.*비었음/], [{ changes: [c, c] }, /두 번/], [{ changes: [c, { ...c, testid: `[data-testid="${c.testid.toUpperCase()}"]` }] }, /두 번/], [{ changes: [{ ...c, testid: '결제 버튼' }] }, /testid 로 적어야/], [{ changes: [{ ...c, testid: '.pay > button' }] }, /testid 로 적어야/],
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

// M1-1213-AB — 번호 검사의 구멍. 번호는 지어낸 것(위 PHONE 과 같은 숫자)이다. [이름, 글] · where 가 html 이면 시안 글로만 넣는다.
const P = '081234567890', WIDE = P.replace(/\d/g, (d) => String.fromCharCode(0xff10 + Number(d)));
const LEAKS = [
  ['뒤에 한글', `손님 ${P}이 안 나옴`], ['뒤에 한글 (나눠 씀)', `손님 ${PHONE}님`], ['앞에 한글', `번호${P} 확인`], ['앞뒤에 한글', `손님${P}님`],
  ['앞에 영문', `WA${P}`], ['앞에 영문 · 앞자리 없이', `WA812-3456-7890`], ['뒤에 영문', `${P}wa`], ['괄호 · 따옴표', `("${P}")`], ['쉼표로 붙은 두 번호', `${P},${P}`], ['뒤에 쉼표와 숫자', `${P},2번`], ['앞에 순번', `1.${P}`], ['마침표로 끝남', `${P}.`],
  ['전각 숫자', `손님 ${WIDE}`], ['전각 숫자 + 한글', `${WIDE}님`], ['폭 없는 공백', '0812\u200b3456\u200b7890'], ['숨은 하이픈', '0812\u00ad3456\u00ad7890'],
  ['띄어쓰기', '0812 3456 7890'], ['점', '0812.3456.7890'], ['빼기 기호', '0812\u22123456\u22127890'], ['빗금', '0812/3456/7890'], ['밑줄', '0812_3456_7890'], ['가운뎃점', '0812·3456·7890'],
  ['+62', `+62${P.slice(1)}님`], ['62', `62${P.slice(1)}님`], ['0062', `0062${P.slice(1)}`], ['+62 (0)', `+62 (0)${P.slice(1)}`], ['앞자리 없이 8', `${P.slice(1)}님`],
  ['9자리', `${P.slice(0, 9)}님`], ['10자리', `${P.slice(0, 10)}님`], ['11자리', `${P.slice(0, 11)}님`], ['13자리', `${P}1님`],
  // M0-1213-AB — 순번 · 쉼표에 딱 붙은 나눠 쓴 번호
  ['순번 + 하이픈', `1.${PHONE}`], ['순번 + 띄어쓰기', '1.0812 3456 7890'], ['순번 + 점', '1.0812.3456.7890'], ['순번 + 62', '1.62812-3456-7890'], ['순번 + 앞자리 없이', '1.812-3456-7890'], ['이름,수량,번호', `Budi,2,${PHONE}`],
  ['주소 글자 %20 뒤', `wa.me/?text=HP%20${P}`], ['주소 글자로 나눔', '0812%203456%207890'], ['%2B62', `phone=%2B62${P.slice(1)}`],
  // 금액 · 시각 · 날짜 꼴로 적은 번호
  ['금액 범위 꼴', 'Rp 812.345 - 678.901'], ['금액 범위 꼴 · 한쪽만 00', 'Rp 812.345 - 678.900'], ['금액 꼴 · 0 으로 시작', 'Rp 0812.345.600'], ['금액 범위 꼴 · 62', '62.812 - 345.678'], ['금액 범위 꼴 · +62', '+62.812.300 - 456.700'], ['+62 뒤 금액 범위 꼴', '+62 812.300 - 45.600'],
  ['시각 꼴 · 없는 시각', '08.12 - 34.56 - 78.90'], ['시각 꼴 · 셋', '08.12 - 13.45 - 17.50'], ['시각 범위 꼴 + 네 자리', '08.12 - 13.45 - 1756'], ['시각 범위 꼴 + 두 자리', '08.12 - 13.45 (17)'], ['날짜 꼴', '08-12-3456 14.00'], ['날짜 꼴 + 네 자리', '08-12-2026 3456'],
  ['금액 범위 뒤의 번호', `Rp 8.000 - 12.000 ${PHONE}`], ['금액 범위 뒤의 두 자리씩 쓴 번호', 'Rp 8.000 - 12.000 81 23 45 67 890'], ['시각 범위 뒤의 두 자리씩 쓴 번호', '08.00 - 21.00 08 12 34 56 78 90'], ['시각 범위 뒤의 번호', `08.00 - 21.00 ${P}`], ['시각 범위 앞의 번호', `${PHONE} 08.00 - 21.00`], ['날짜 뒤의 번호', `2026-12-08 ${PHONE}`],
];
const HTML_LEAKS = [
  ['줄바꿈', `손님\n${P}\n님`], ['번호 속 줄바꿈', '0812\n3456\n7890'], ['&nbsp;', '0812&nbsp;3456&nbsp;7890'], ['&#45;', '0812&#45;3456&#45;7890'], ['&#x2d;', '0812&#x2d;3456&#x2d;7890'], ['&ndash;', '0812&ndash;3456&ndash;7890'],
  ['숫자를 글자표로', '&#48;812&#51;4567890'], ['주석으로 쪼갬', '0812<!-- -->3456<!-- -->7890'], ['<wbr>', '0812<wbr>3456<wbr>7890'], ['스크립트 속 \\n', `<script>const t = "손님\\n${P}"</script>`],
];
const FINE = [
  ['가린 번호 ●', '손님 0812-●●●●-7890님'], ['가린 번호 *', '0812-****-7890이'], ['가린 번호 •', '0812••••7890님'], ['가린 번호 +62', '+62 812-••••-7890'],
  ['금액', 'Rp 18,000'], ['금액 + 원', 'Rp 85.000.000원'], ['붙은 금액', 'Rp812.345.678원'], ['주문 번호', 'PIM-26C1042 주문'], ['대기 번호', '대기 #7번'], ['말풍선 번호', `${B1}에서`], ['케이스 번호', `${FC}의 3단계`],
  ['날짜', '2026-12-13에'], ['날짜와 시각', '2026.08.12 12:00'], ['붙은 날짜 시각', '2026.08.12 1200'], ['시각', '2026-08-12T08:12:00Z'], ['한글 날짜', '2026년08월12일 0812'], ['포트 목록', '포트 8093·8094·8292·8295'], ['판 이름', 'runner-v8-20261213에서'], ['커밋', 'a0812345678901b2c3d4e5f60718293a4b5c6d7e 에서'],
  // M0-1213-AB — 나란히 쓴 금액 · 시각 · 날짜
  ...['Rp 8.000 - 12.000', '8.000~12.000', 'IDR 17,000 → 18,000', '8.000 (12.000)', 'Rp 85.000 - 120.000', 'Rp 8.000-12.000원', 'Rp 8.000 – 12.000', 'Rp 85,000 - 120,000', 'Rp 62.800 - 85.000', 'Rp 8.500.000 - 12.000.000', 'Rp 8.000 - 12.000 (2 pcs)', '8.000 - 12.000 - 85.000 - 90.000', 'Rp 8.000.000 (10개)',
    '고치기 전 Rp 85.000 (고친 뒤 Rp 8.500)', '전 85.000 - 후 120.000', 'Rp 82.325 (82.300) 로 반올림', 'Rp 82.950 → 83.125', '1. Rp 8.000 - 12.000',
    '08.00 - 21.00', '08:00-21:00', '08.00-21.00에 엶', '08.15 - 21.45', '08.00 - 21.00 (13 jam)', '08.00-12.00 13.00-17.00', '08:00 - 21:00 WIB',
    '2026-12-13', '08-12-2026', '08.12.2026', '08/12/2026', '08-12-2026 14:00', '08-12-2026 - 13-12-2026', '2026-12-08 - 2026-12-13', '2026-12-08 08.00 - 21.00', 'Rp 8.000 2026-12-13'].map((t) => [`나란히 · ${t}`, t]),
];
/** 거절 글에 번호 조각이 없다. */
const noEcho = (why) => (e) => { assert.ok(e instanceof Refusal, e.stack); assert.match(e.message, why); assert.doesNotMatch(e.message.normalize('NFKC'), /\d{3}|\n/); return true; };
for (const [name, text] of LEAKS) test(`번호 거절 · ${name}`, async () => {
  await assert.rejects(makeReply(reply({ cause: text }), rules), noEcho(/전화번호/));
  await assert.rejects(makeProposal(proposal({ html: html(text) }), rules), noEcho(/전화번호/));
  await assert.rejects(makeReply(reply(), { ...rules, readPhoto: async () => [text] }), noEcho(/전화번호/));
});
for (const [name, text] of HTML_LEAKS) test(`번호 거절 · 시안 글 · ${name}`, () => assert.rejects(makeProposal(proposal({ html: html(text) }), rules), noEcho(/전화번호/)));
for (const [name, text] of FINE) test(`번호 통과 · ${name}`, async () => {
  assert.equal(JSON.parse((await makeReply(reply({ cause: text }), rules)).files[0][1]).cause, text, '글은 고치지 않고 그대로 올린다');
  await makeProposal(proposal({ html: html(text) }), rules);
});
test('번호 거절 · 합본 번호와 기준 코드 칸', async () => {
  for (const id of [P, `MG-${P}`, `MG${P}`, 'MG_0812_3456_7890']) await assert.rejects(makeMerge(merge({ id }), rules), noEcho(/합본 번호에 온전한 전화번호/));
  await makeMerge(merge({ id: 'MG-20261213-1200' }), rules);
  await assert.rejects(makeProposal(proposal({ base: { code: { pos: P }, at: AT } }), rules), noEcho(/전화번호/));
});
test('거절 · 명령 오류 글이 번호를 되뇌지 않는다', async () => {
  for (const over of [{ bubble: `${P}님` }, { after: `/no/${P}님.png` }, { replay: { ...reply().replay, color: `${P}님` } }]) await assert.rejects(makeReply(reply(over), rules), noEcho(/./));
  for (const args of [[`${P}님`], ['reply', `--${P}`], ['reply', '--bubble', B1, '--n', '9', '--cause', `${P}님`, '--no-replay', '이유']]) {
    const r = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8' });
    assert.ok([1, 3].includes(r.status)); assert.doesNotMatch(r.stdout + r.stderr, /3456|7890/);
  }
});
test('모르는 색 이름이 자바스크립트 낱말이어도 거절로 끝난다', () => assert.rejects(makeReply(reply({ replay: { ...reply().replay, color: 'constructor' } }), rules), (e) => e instanceof Refusal && /모르는 색/.test(e.message)));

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
    assert.match(out[1], /견주지 않음/);
    const result = withBefore(WITH_BEFORE.not_fixed);
    result.rows[0].bubbles[0].before_run.shot = ok;
    const red = ['reply', '--bubble', B1, '--n', '4', '--cause', '반올림을 두 번 함', '--result', file('red.json', JSON.stringify(result))], no = cli(red);
    assert.equal(no[0], 1);
    assert.match(no[1], /^거절: 안 고쳐졌으므로.*\n$/);
    const forced = cli([...red, '--post-not-fixed']);
    assert.equal(forced[0], 0, forced[1]);
    assert.deepEqual([json(`replies/${B1}/4.json`).outcome, json(`replies/${B1}/4.json`).before], ['not_fixed', '4-before.png'], '고치기 전 사진은 재생 결과에서 저절로');
  }
});

test('부품 이름은 testid 만 남긴다 · 화면 전체는 화면이 다르면 둘 다 적을 수 있다 (M1-1214-I)', async () => {
  const at = (screen, testid) => ({ app: 'pos', screen, testid });
  const item = await makeProposal(proposal({ changes: [at('a', ' [data-testid="pay-btn"] '), at('a', '(screen)'), at('b', '(screen)')] }), rules);
  assert.deepEqual(JSON.parse(item.files[1][1]).changes.map((c) => c.testid), ['pay-btn', '(screen)', '(screen)']);
});
