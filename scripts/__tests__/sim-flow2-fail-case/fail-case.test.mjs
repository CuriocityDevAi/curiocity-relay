// M0-1213-X (D3) — 실패 케이스: 금액 비교가 짐작으로 초록을 내지 않는지 · 재료가 모자라면 이유를 대는지.  실행: node --test scripts/__tests__/sim-flow2-fail-case/fail-case.test.mjs
//   예시 케이스(examples/)는 D1 · D2 가 맞출 모양의 본보기다. 실제 앱으로 걷는 시험 = 옆의 fail-case.e2e.spec.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { addLooks, caseTable, checkOf, compareAmount, judgeCase, selectCases, wantedAmount } from '../../../sim/core/replay/fail-case.mjs';
import { exitCodeOf, parseArgs, table } from '../../../sim/core/replay/run.mjs';
import { ROOT } from '../../../sim/core/replay/stack.mjs';

const EXAMPLES = path.join(path.dirname(fileURLToPath(import.meta.url)), 'examples');
const RULES = JSON.parse(fs.readFileSync(path.join(ROOT, 'sim/apps/meros-pos-cd/sim.config.json'), 'utf8')).replay;
const verdict = (want, ...texts) => compareAmount(wantedAmount(want), texts).verdict;
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'fail-case-test-'));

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

test('판정: 다르면 빨강 · 길이 끊겨도 빨강 · 떴다 바뀌어도 빨강 · 규칙 글은 사람 · 다 맞을 때만 초록', () => {
  const b = { id: 'B', key: 'bubble-1', looks: true, step: 2, app: 'pos', testid: 'sum', expected: 'Rp 32.000', want: wantedAmount('Rp 32.000') };
  const eye = { ...b, id: 'E', key: 'bubble-2', want: null, why: '정답이 금액이 아니라 규칙 글' };
  const ok = { color: 'green', ms: 1 }, cut = { color: 'red', at: '1단계', want: 'x', got: '화면에 없음', ms: 1 };
  const judge = (bubbles, walked, seen) => {
    const dir = tmp();
    seen.forEach((s, i) => s && fs.writeFileSync(path.join(dir, `bubble-${i + 1}.json`), JSON.stringify(s)));
    return judgeCase(bubbles, walked, dir);
  };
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
