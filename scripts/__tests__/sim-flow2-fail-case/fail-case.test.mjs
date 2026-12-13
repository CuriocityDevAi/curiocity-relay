// M0-1213-X (D3) — 실패 케이스: 금액 비교가 짐작으로 초록을 내지 않는지 · 재료가 모자라면 이유를 대는지.  실행: node --test scripts/__tests__/sim-flow2-fail-case/fail-case.test.mjs
//   예시 케이스(examples/)는 D1 · D2 가 맞출 모양의 본보기다. 실제 앱으로 걷는 시험 = 옆의 fail-case.e2e.spec.mjs
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { addLooks, caseTable, checkOf, compareAmount, hideTyped, judgeCase, outcomeTable, readingOf, selectCases, wantedAmount, withBefore } from '../../../sim/core/replay/fail-case.mjs';
import { beforeShas, exitCodeOf, parseArgs, table, walkPaths } from '../../../sim/core/replay/run.mjs';
import { ROOT } from '../../../sim/core/replay/stack.mjs';

const EXAMPLES = path.join(path.dirname(fileURLToPath(import.meta.url)), 'examples');
const RULES = JSON.parse(fs.readFileSync(path.join(ROOT, 'sim/apps/meros-pos-cd/sim.config.json'), 'utf8')).replay;
const verdict = (want, ...texts) => compareAmount(wantedAmount(want), texts).verdict;
const made = [];
const tmp = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'fail-case-test-')); made.push(d); return d; };
after(() => { for (const d of made) fs.rmSync(d, { recursive: true, force: true }); });

/** 예시 케이스를 고쳐 쓴 채널. */
function channel(change, id = 'FC-example-change') {
  const dir = tmp(), file = path.join(dir, 'fails', id, 'case.json');
  fs.cpSync(EXAMPLES, dir, { recursive: true });
  const meta = JSON.parse(fs.readFileSync(file, 'utf8'));
  change(meta);
  fs.writeFileSync(file, JSON.stringify(meta));
  return selectCases(dir, { ids: [id], rules: RULES })[0];
}

test('금액 하나뿐인 정답만 기계가 견준다 — 글이 섞이면 규칙 글', () => {
  for (const t of ['Rp 32.000', '32.000', '32000', 'IDR 32,000.00', '-Rp 5.000', 'Rp 0', 'Rp32.000', 'Rp. 32.000']) assert.ok(wantedAmount(t), t);
  for (const t of ['할인 뒤 32.000', '32.000 또는 35.000', '합계와 같아야 함', '5', '', null, '32rb']) assert.equal(wantedAmount(t), null, String(t));
});

test('금액 비교: 표기가 달라도 같은 금액은 일치 · 다른 금액과 없는 값은 다름', () => {
  for (const [want, seen] of [['Rp 32.000', 'IDR 32,000'], ['32.000', '#1023 · IDR 32,000.00'], ['32000', 'Rp32.000'], ['Rp 0', 'IDR 0'], ['-Rp 5.000', '- Rp 5.000']]) assert.equal(verdict(want, seen), 'same', `${want} ↔ ${seen}`);
  for (const [want, seen] of [['Rp 32.000', 'Rp 35.000'], ['Rp 32.000', 'Rp 132.000'], ['Rp 32.000', 'Rp 32.0000'], ['Rp 32.000', 'Rp 32.000,50'], ['Rp 32.000', 'USD 32.000'], ['Rp 32.000', '']]) assert.equal(verdict(want, seen), 'different', `${want} ↔ ${seen}`);
  assert.equal(verdict('Rp 32.000'), 'different');
});

test('어느 금액이 정답 자리인지 모르면 초록이 아니라 사람이 본다', () => {
  assert.equal(verdict('Rp 32.000', 'Subtotal Rp 32.000 TOTAL Rp 35.000'), 'human');
  assert.equal(verdict('Rp 32.000', 'Subtotal Rp 32.000 TOTAL Rp 32.000'), 'same');
  assert.equal(verdict('Rp 5.000', '-Rp 5.000'), 'human');
});

test('견줄 수 없는 말풍선은 이유를 댄다', () => {
  const b = { kind: 'wrong', step: 2, expected: 'Rp 32.000', now: 'Rp 35.000', targets: [{ app: 'pos', testid: 'sum' }] };
  const why = (o) => checkOf({ ...b, ...o }, 3).why;
  assert.equal(why({}), undefined);
  assert.match(why({ expected: '합계가 커야 함' }), /규칙 글/);
  assert.match(why({ expected: null }), /아직 안 적음/);
  assert.match(why({ kind: 'change' }), /바꾸고 싶다/);
  assert.match(why({ step: null }), /몇 단계/);
  assert.match(why({ step: 9 }), /몇 단계/);
  assert.match(why({ targets: [] }), /위치가 기록에 없음/);
  assert.match(why({ targets: [{ app: 'pos', testid: null }] }), /위치가 기록에 없음/);
  for (const expected of ['Rp 32.000', '32000']) assert.match(why({ expected, now: '', targets: [{ app: 'pos', testid: '(screen)' }] }), /화면 전체/);
  assert.match(why({ targets: [...b.targets, { app: 'cd', testid: 'sum' }] }), /여러 개/);
  assert.match(why({ now: 'IDR 32,000' }), /글자 모양/);
});

test('예시 케이스: 다시 걸을 수 있고 말풍선 단계에서 찍는다 · 재료가 없으면 재생 불가와 이유', () => {
  const [change, qris, old] = selectCases(EXAMPLES, { ids: ['FC-example-change', 'FC-example-qris', 'FC-example-old'], rules: RULES });
  assert.equal(change.state, 'ready', change.reason);
  assert.match(change.spec, /test\.step\('#8 · [\s\S]*?await look\(page, sending, \{"key":"bubble-1","app":"pos","testid":"cash-change"[^\n]*\n  \}\);\n\n  await test\.step\('#9 /);
  assert.equal(qris.state, 'ready', qris.reason);
  assert.equal(qris.spec.match(/await look\(/g).length, 2);
  assert.deepEqual([old.state, /시작 상태를 저장하지 않은/.test(old.reason)], ['unreplayable', true]);
  assert.match(channel((m) => { delete m.replay.seed; }).reason, /시드/);
  assert.match(channel((m) => { m.step_count = 4; }).reason, /걸은 단계 4/);
  assert.match(channel((m) => { m.bubbles = []; }).reason, /말풍선이 없음/);
  assert.throws(() => selectCases(EXAMPLES, { ids: ['FC-typo'], rules: RULES }), /채널에 없는 실패 케이스: FC-typo/);
  assert.throws(() => selectCases(EXAMPLES, { ids: ['../fails'], rules: RULES }), /채널에 없는/);
  const dir = tmp();
  for (const [id, status] of [['was', 'failed'], ['ok', 'approved']]) { fs.mkdirSync(path.join(dir, 'paths', id), { recursive: true }); fs.writeFileSync(path.join(dir, 'paths', id, 'path.json'), JSON.stringify({ status })); }
  assert.deepEqual(selectCases(dir, { ids: ['was', 'ok'], rules: RULES }).map((c) => c.reason.slice(0, 8)), ['승인했다가 실패', '실패 케이스가 ']);
  assert.throws(() => addLooks(change.spec, [{ looks: true, step: 99 }]), /99단계의 끝을 못 찾음/);
});

const B = { id: 'B', key: 'bubble-1', looks: true, step: 2, app: 'pos', testid: 'sum', expected: 'Rp 32.000', now: 'IDR 35,000', want: wantedAmount('Rp 32.000') };
const OK = { color: 'green', ms: 1 }, CUT = { color: 'red', at: '1단계', want: 'x', got: '화면에 없음', ms: 1 };
/** 말풍선들 · 걸은 결과 · 말풍선마다 화면에서 읽은 것({ texts, picture?, held, still? }) → 판정. */
function judge(bubbles, walked, seen) {
  const dir = tmp();
  seen.forEach((s, i) => s && fs.writeFileSync(path.join(dir, `bubble-${i + 1}.json`), JSON.stringify(readingOf(bubbles[i], s, { held: s.held, still: s.still ?? true }))));
  return judgeCase(bubbles, walked, dir);
}

test('꾸밈없는 숫자와 꾸민 금액이 같이 있으면 버리지 않고 사람이 본다 · 주문 번호(#)는 금액이 아니다', () => {
  assert.equal(verdict('Rp 18.000', '17000 Rp 18.000'), 'human');
  assert.equal(verdict('Rp 18.000', '17000', 'Rp 18.000'), 'human');
  assert.equal(verdict('Rp 18.000', '18000 Rp 18.000'), 'same');
  assert.equal(verdict('Rp 18.000', '17000 Rp 17.000'), 'different');
  assert.equal(verdict('Rp 18.000', '#1023 Rp 18.000'), 'same');
});

test('그림을 짚은 말풍선: 던지지 않고 사람이 본다 — 값이 맞아 보여도 초록도 빨강도 아니다', () => {
  for (const texts of [[''], ['Rp 32.000'], ['Rp 35.000']]) {
    const r = judge([B], OK, [{ texts, picture: true, held: true }]);
    assert.deepEqual([r.color, r.bubbles[0].compare], ['human', 'human']);
    assert.match(r.bubbles[0].why, /그림/);
  }
  assert.equal(judge([B], CUT, [{ texts: [''], picture: true, held: true }]).color, 'red');
});

test('파일에 남는 글: 번호는 치는 중간 것까지 가리고 금액은 남긴다 · 비교는 가리기 전 글로 한다', () => {
  for (const t of ['0812-9876-5432', '+62 812 9876 5432', '98765432', '+62 812 9876', '812987', '0857 1111 2222']) assert.doesNotMatch(hideTyped(t, '081298765432'), /\d{3}/, t);
  for (const t of ['Rp 85.000.000', 'IDR 18,000', '#1023', '12,987']) assert.equal(hideTyped(t, '081298765432'), t);
  const kept = readingOf({ want: wantedAmount('1000000'), now: null }, { texts: ['1000000'] }, { held: true, still: true });
  assert.equal(kept.result.verdict, 'same');
});

test('전 · 후: 전 빨강 → 후 초록만 고쳐짐 · 둘 다 초록은 재현 안 됨 · 후 빨강은 안 고쳐짐', () => {
  const good = { texts: ['IDR 32,000'], held: true }, bad = { texts: ['IDR 35,000'], held: false };
  const both = (was, now, bubbles = [B]) => withBefore({ id: 'C', state: 'ready', ...judge(bubbles, ...now) }, { id: 'C', state: 'ready', ...judge(bubbles, ...was) });
  const fixed = both([OK, [bad]], [OK, [good]]);
  assert.deepEqual([fixed.outcome, fixed.outcome_why, exitCodeOf([fixed])], ['fixed', null, 0]);
  assert.deepEqual([fixed.before_run.color, fixed.bubbles[0].before_run.compare, fixed.bubbles[0].before_run.seen, fixed.bubbles[0].seen], ['red', 'different', 'IDR 35,000', 'IDR 32,000']);

  const never = both([OK, [good]], [OK, [good]]);
  assert.deepEqual([never.color, never.outcome, never.bubbles[0].outcome, exitCodeOf([never])], ['green', 'not_reproduced', 'not_reproduced', 3]);
  assert.match(never.outcome_why, /고쳐졌다고 볼 수 없음/);

  assert.deepEqual([both([OK, [bad]], [OK, [bad]])].map((r) => [r.outcome, exitCodeOf([r])]), [['not_fixed', 1]]);
  assert.match(both([OK, [good]], [OK, [bad]]).outcome_why, /고친 코드에서 틀어짐/);
  assert.equal(both([OK, [bad]], [CUT, [good]]).bubbles[0].outcome, 'not_fixed', '자리는 맞아도 고친 코드에서 길이 끊기면 안 고쳐짐');

  // 전이 빨강이어도 같은 버그를 본 것이 아니면 고쳐짐이라고 하지 않는다
  assert.equal(both([CUT, []], [OK, [good]]).outcome, 'human');
  assert.equal(both([CUT, [good]], [OK, [good]]).outcome, 'not_reproduced');
  assert.equal(both([OK, [{ texts: [], held: false }]], [OK, [good]]).outcome, 'human');
  assert.equal(both([OK, [{ texts: [], held: false }]], [OK, [good]], [{ ...B, now: null }]).outcome, 'fixed', '원래 안 나오던 값이면 화면에 없는 것이 그 버그다');
  assert.equal(both([OK, [{ texts: ['Rp 32.000 Rp 35.000'], held: true }]], [OK, [good]]).outcome, 'human');

  const two = both([OK, [bad, good]], [OK, [good, good]], [B, { ...B, id: 'B2', key: 'bubble-2' }]);
  assert.deepEqual([two.outcome, ...two.bubbles.map((b) => b.outcome)], ['not_reproduced', 'fixed', 'not_reproduced']);
  assert.match(outcomeTable([fixed, never]), /다름 · IDR 35,000 \| 일치 · IDR 32,000 \| 고쳐짐[\s\S]*\| 재현 안 됨 \|/);
});

test('전에도 정답이 떠 있었는데 화면이 늦게 안정된 것은 고쳐짐이 아니라 사람이 본다 (M0-1213-AC blocker)', () => {
  const good = { texts: ['IDR 32,000'], held: true };
  const from = (was, b = B) => withBefore({ id: 'C', state: 'ready', ...judge([b], OK, [good]) }, { id: 'C', state: 'ready', ...judge([b], OK, [was]) });
  const late = from({ texts: ['IDR 32,000'], held: false, still: false });
  assert.deepEqual([late.color, late.outcome, late.bubbles[0].outcome, late.before_run.color, exitCodeOf([late])], ['green', 'human', 'human', 'red', 3]);
  assert.match(late.outcome_why, /전 화면에도 정답 금액이 떠 있었음/);
  assert.equal(from({ texts: ['IDR 32,000'], held: false, still: true }).outcome, 'human');
  // 틀린 값을 봤어도 화면이 아직 바뀌는 중이었으면 모른다 — 원래 안 나오던 값이 아직 안 뜬 것도 같다
  assert.equal(from({ texts: ['IDR 35,000'], held: false, still: false }).outcome, 'human');
  assert.equal(from({ texts: [], held: false, still: false }, { ...B, now: null }).outcome, 'human');
});

test('전에 본 금액이 말풍선에 적힌 틀린 값과 같을 때만 고쳐짐', () => {
  const from = (text, now = B.now) => withBefore({ id: 'C', state: 'ready', ...judge([{ ...B, now }], OK, [{ texts: ['IDR 32,000'], held: true }]) }, { id: 'C', state: 'ready', ...judge([{ ...B, now }], OK, [{ texts: [text], held: false }]) }).outcome;
  for (const t of ['', '—', 'IDR 0', 'IDR 20,000', '-IDR 35,000']) assert.equal(from(t), 'human', t);
  for (const t of ['IDR 35,000', 'Rp 35.000', '35000', 'Change IDR 35,000']) assert.equal(from(t), 'fixed', t);
  assert.equal(from('IDR 35,000', ''), 'human', '틀린 값을 안 적었으면 전에 본 금액이 그 버그인지 모른다');
  assert.equal(from('—', '—'), 'fixed');
});

test('걷는 도중 취소돼도 기록에 번호가 남지 않는다', async () => {
  const dir = tmp(), modules = path.join(tmp(), 'node_modules'), cli = path.join(modules, '@playwright/test/cli.js'), phone = '081298765432';
  fs.mkdirSync(path.dirname(cli), { recursive: true });
  // 걷는 도구 흉내: 번호가 든 글 · 사진을 남기고, 멈추라는 말을 들은 뒤에도 한 줄 더 쓰고, 자식은 그보다 오래 살아 사진 폴더를 다시 만든다
  fs.writeFileSync(cli, `const fs = require('fs'); const n = process.env.SIM_REPLAY_PHONE; fs.mkdirSync('../shots/C', { recursive: true }); fs.writeFileSync('../shots/C/a.txt', n);
    fs.writeFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_NAME, '{"half": "' + n); require('child_process').spawn(process.execPath, ['-e', "setTimeout(() => { const fs = require('fs'); fs.mkdirSync('../shots/C', { recursive: true }); fs.writeFileSync('../shots/C/late.md', 'x'); }, 900)"], { stdio: 'ignore' }); process.on('SIGTERM', () => setTimeout(() => { console.log('late ' + n); process.exit(1); }, 200)); console.log('typed ' + n); setInterval(() => {}, 1000);`);
  const stop = new AbortController(), log = path.join(dir, 'C.log');
  const walking = walkPaths({ stack: { reset: async () => ({}) }, paths: [{ id: 'C', spec: '', steps: 1, env: { SIM_REPLAY_PHONE: phone }, bubbles: [B] }], dir, modules, port: 1, signal: stop.signal });
  const poll = setInterval(() => { if (fs.existsSync(log) && /typed/.test(fs.readFileSync(log, 'utf8'))) stop.abort(new Error('취소됨')); }, 20);
  await assert.rejects(walking, /취소됨/).finally(() => clearInterval(poll));
  await new Promise((r) => setTimeout(r, 1200));
  assert.equal(fs.existsSync(path.join(dir, 'shots/C')), false);
  assert.match(fs.readFileSync(log, 'utf8'), /typed 0?•+\nlate 0?•+\n/);
  assert.doesNotMatch(fs.readFileSync(path.join(dir, 'C.json'), 'utf8'), /\d{3}/);
});

test('--before: 이름을 적거나 SHA 만 적는다 · 안 적은 앱은 고친 뒤와 같다 · --case 없이는 못 쓴다', () => {
  const config = { build_sources: { pos: {}, cd: {} } }, now = { pos: 'p2', cd: 'c2' };
  const pin = (c, given) => { const [[lane, sha]] = Object.entries(given); if (!(sha[0] === lane[0] || sha === 'both')) throw new Error('없음'); return { [lane]: sha }; };
  assert.deepEqual(beforeShas(config, now, ['p1'], pin), { pos: 'p1', cd: 'c2' });
  assert.deepEqual(beforeShas(config, now, ['pos=p1', 'cd=c1'], pin), { pos: 'p1', cd: 'c1' });
  assert.throws(() => beforeShas(config, now, ['both'], pin), /여러 저장소에 있음/);
  assert.throws(() => beforeShas(config, now, ['x1'], pin), /어느 저장소에도 없음/);
  assert.throws(() => beforeShas(config, now, ['web=p1'], pin), /모름/);
  assert.deepEqual(parseArgs(['--app', 'x', '--case', 'a', '--before', 'pos=1,cd=2']).before, ['pos=1', 'cd=2']);
  assert.throws(() => parseArgs(['--app', 'x', '--before', 'abc']), /--case 와 같이/);
  assert.throws(() => parseArgs(['--app', 'x', '--case', 'a', '--before', 'abc,def']), /--before 는/);
  assert.throws(() => parseArgs(['--app', 'x', '--case', 'a', '--break-before', 'change']), /--before 와 같이/);
});

test('판정: 다르면 빨강 · 길이 끊겨도 빨강 · 떴다 바뀌어도 빨강 · 규칙 글은 사람 · 다 맞을 때만 초록', () => {
  const b = B, ok = OK, cut = CUT;
  const eye = { ...b, id: 'E', key: 'bubble-2', want: null, why: '정답이 금액이 아니라 규칙 글' };
  const good = { texts: ['IDR 32,000'], held: true };
  assert.equal(judge([b], ok, [good]).color, 'green');
  assert.equal(judge([b], ok, [{ texts: ['IDR 35,000'], held: false }]).color, 'red');
  assert.equal(judge([b], ok, [{ ...good, held: false }]).bubbles[0].why, '정답이 떴다가 바뀜');
  assert.equal(judge([b], cut, [good]).color, 'red');
  assert.deepEqual([judge([b], cut, []).color, judge([b], cut, []).bubbles[0].compare], ['red', 'lost']);
  assert.equal(judge([b], ok, []).color, 'red', '찍은 것이 없으면 초록이 아니다');
  assert.equal(judge([b, eye], ok, [good, good]).color, 'human');
  assert.equal(judge([b, eye], ok, [{ texts: [], held: false }, good]).color, 'red');
  assert.match(caseTable([{ id: 'C', ...judge([b, eye], ok, [good, good]) }]), /\| 일치 \|[\s\S]*\| 사람이 봐야 함 \| 정답이 금액이 아니라 규칙 글 \|/);
});

test('종료 코드: 초록 0 · 빨강 1 · 사람이 봐야 함 3 — 빨강이 먼저', () => {
  const row = (color) => ({ state: 'ready', color });
  assert.deepEqual([exitCodeOf([row('green')]), exitCodeOf([row('human'), row('green')]), exitCodeOf([row('human'), row('red')]), exitCodeOf([row(undefined)])], [0, 3, 1, 1]);
  assert.match(table([{ id: 'C', name: 'n', state: 'ready', color: 'human' }]), /사람이 봐야 함/);
  assert.deepEqual(parseArgs(['--app', 'x', '--case', 'a,b,a']).cases, ['a', 'b']);
  assert.throws(() => parseArgs(['--app', 'x', '--case', 'a', '--paths', 'b']), /같이 쓸 수 없음/);
  assert.throws(() => parseArgs(['--app', 'x', '--case', ',']), /케이스가 없음/);
});
