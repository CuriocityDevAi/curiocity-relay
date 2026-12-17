// M0-1217-N — 경로 목록: 조건이 달라 따로 올라간 정답지(`<길>-c<조건 8자>`)를 원래 것과 구분해 내준다.
// 실행: node --test sim/core/store/__tests__/library-apart.test.mjs
import { before, after, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-lib-apart-'));
const put = (rel, data) => { const abs = path.join(tmp, 'clone', rel); fs.mkdirSync(path.dirname(abs), { recursive: true }); fs.writeFileSync(abs, typeof data === 'string' ? data : JSON.stringify(data)); };
const TRACE = [{ n: 1, app: 'a', testid: 'go', label: 'Go' }].map((s) => JSON.stringify(s) + '\n').join('');
const path_ = (id, name, extra = {}) => {
  put(`paths/${id}/path.json`, { id, name, status: 'approved', approved_at: '2026-12-14T01:00:00Z', flow: 'A → B', step_count: 1, bubble_ids: [], ...extra });
  put(`paths/${id}/trace.jsonl`, TRACE);
  put(`paths/${id}/expected.json`, { version: 1, steps: [] });
};
let lib;

before(async () => {
  Object.assign(process.env, { SIM_CHANNEL_DIR: path.join(tmp, 'clone'), SIM_REPLAY_DIR: path.join(tmp, 'runs') });
  fs.mkdirSync(path.join(tmp, 'clone'), { recursive: true });
  lib = await import('../library.mjs');
});
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

it('apartOf: 번호 끝 -c<8자> + 이름 끝의 "<무엇>: <값>" 만 차이로 읽는다', () => {
  assert.deepEqual(lib.apartOf({ id: '29148e290b-c8ba219db', name: 'a.x → b.y · 손님: 다시 온 손님' }), { of: '29148e290b', diffs: ['손님: 다시 온 손님'] });
  assert.deepEqual(lib.apartOf({ id: 'w1-c0123abcd', name: 'n · 손님: 다시 · 3단계에 친 값: 7' }).diffs, ['손님: 다시', '3단계에 친 값: 7']);
  assert.equal(lib.apartOf({ id: 'w1-c0123abcd', name: 'w1-c0123abcd' }), null, '이름에 차이가 안 적힌 옛 기록');
  assert.equal(lib.apartOf({ id: 'w1', name: 'n · 손님: 다시' }), null, '번호 끝이 -c<8자> 가 아니면 따로 올라간 것이 아니다');
  assert.equal(lib.apartOf({ id: 'w1-cZZZZZZZZ', name: 'n · 손님: 다시' }), null);
  assert.equal(lib.apartOf({ id: 'w1-c0123abcd' }), null, '이름이 없어도 깨지지 않는다');
});

it('listLibrary: 따로 올라간 줄에 apart · 원래 줄에 same_order · 나머지는 그대로', () => {
  path_('w1', '처음 온 손님');
  path_('w1-c0123abcd', 'a → b · 손님: 다시 온 손님');
  path_('w1-c9999ffff', 'a → b · 데이터: 시드');
  path_('w2', 'w2');
  path_('w3-c00000000', 'w3-c00000000'); // 옛 기록
  const rows = Object.fromEntries(lib.listLibrary().approved.map((r) => [r.id, r]));
  assert.deepEqual(rows['w1-c0123abcd'].apart, { of: 'w1', diffs: ['손님: 다시 온 손님'] });
  assert.deepEqual(rows['w1-c9999ffff'].apart, { of: 'w1', diffs: ['데이터: 시드'] });
  assert.equal(rows.w1.same_order, 2);
  assert.equal(rows.w1.apart, undefined);
  for (const id of ['w2', 'w3-c00000000']) {
    assert.equal(rows[id].apart, undefined, id);
    assert.equal(rows[id].same_order, undefined, id);
  }
});

// M3-1217-K — #324 리뷰 nit 1~3
it('nit 1: 친 값 안의 " · " · ": " 는 값의 일부 — 차이 글이 끝까지 나오고 다른 차이에 붙지 않는다', () => {
  assert.deepEqual(lib.apartOf({ id: 'w1-c0123abcd', name: 'n · 3단계에 친 값: x · y' }).diffs, ['3단계에 친 값: x · y']);
  assert.deepEqual(lib.apartOf({ id: 'w1-c0123abcd', name: 'n · 3단계에 친 값: a: b · c · 손님: 다시 온 손님' }).diffs,
    ['3단계에 친 값: a: b · c', '손님: 다시 온 손님']);
  assert.deepEqual(lib.apartOf({ id: 'w1-c0123abcd', name: 'n · 손님: 다시 · 2단계에 친 값: p · q · r · 데이터: 시드' }).diffs,
    ['손님: 다시', '2단계에 친 값: p · q · r', '데이터: 시드']);
});

it('nit 2: 빈 값 차이도 버리지 않고 "(빈 값)" — 그 하나뿐이어도 따로 올라감이다', () => {
  assert.deepEqual(lib.apartOf({ id: 'w1-c0123abcd', name: 'n · 3단계에 친 값: ' }), { of: 'w1', diffs: [`3단계에 친 값: ${lib.EMPTY_VALUE}`] });
  assert.deepEqual(lib.apartOf({ id: 'w1-c0123abcd', name: 'n · 3단계에 친 값:' }).diffs, ['3단계에 친 값: (빈 값)']);
  assert.deepEqual(lib.apartOf({ id: 'w1-c0123abcd', name: 'n · 3단계에 친 값:  · 손님: 다시' }).diffs, ['3단계에 친 값: (빈 값)', '손님: 다시']);
});

it('차이의 이름표는 promote.mjs 가 쓰는 <무엇> 과 같다 (어긋나면 표시가 빠진다)', () => {
  const src = fs.readFileSync(new URL('../promote.mjs', import.meta.url), 'utf8');
  const written = new Set([
    ...[...src.matchAll(/what: '([^']+)'/g)].map((m) => m[1]),
    ...[...src.matchAll(/what: `\$\{s\.n\}([^`]+)`/g)].map((m) => 'N' + m[1]),
    ...Object.values(JSON.parse(/const START = (\{[^}]+\})/.exec(src)[1].replace(/(\w+):/g, '"$1":').replace(/'/g, '"'))),
  ]);
  assert.deepEqual([...written].sort(), [...lib.APART_WHAT].sort());
});

it('nit 3: 원래 정답지를 지운 뒤에도 따로 올라간 줄은 오류 없이 차이를 보인다 · 원래 줄의 same_order 는 없다', () => {
  path_('w5', '처음 온 손님');
  path_('w5-c0123abcd', 'a → b · 3단계에 친 값: x · y');
  path_('w5-c9999ffff', 'a → b · 3단계에 친 값: ');
  assert.equal(Object.fromEntries(lib.listLibrary().approved.map((r) => [r.id, r])).w5.same_order, 2);
  fs.rmSync(path.join(tmp, 'clone', 'paths', 'w5'), { recursive: true }); // 지운 뒤의 채널 모양 (화면에서 지우기는 e2e 가 본다)
  const rows = Object.fromEntries(lib.listLibrary().approved.map((r) => [r.id, r]));
  assert.equal(rows.w5, undefined);
  assert.deepEqual(rows['w5-c0123abcd'].apart, { of: 'w5', diffs: ['3단계에 친 값: x · y'] });
  assert.deepEqual(rows['w5-c9999ffff'].apart, { of: 'w5', diffs: ['3단계에 친 값: (빈 값)'] });
});
