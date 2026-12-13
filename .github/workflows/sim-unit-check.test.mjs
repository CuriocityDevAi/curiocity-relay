// sim-unit-check.mjs 가 "돌지 않은 시험"을 빨강으로 잡는지 본다. 임시 폴더에 작은 시험을 만들어 실제로 돌린다.
// node --test .github/workflows/sim-unit-check.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CHECK = path.join(path.dirname(fileURLToPath(import.meta.url)), 'sim-unit-check.mjs');
const T = "import test, { describe, before } from 'node:test';\n";
const ok = (n, from = 1) => T + Array.from({ length: n }, (_, i) => `test('t${i + from}', () => {});\n`).join('');
const BAD = "test('bad', () => { throw new Error('x'); });\n";
const FULL = { 'a.test.mjs': ok(2), 'd/b.test.mjs': ok(3) }; // 5개

function run(files, { floor = '5', red = '', skip = '', limit = 60 } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-unit-t-'));
  try {
    const put = (f, s) => { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), s); };
    fs.mkdirSync(path.join(root, 'sim'));
    for (const [f, s] of Object.entries(files)) put(`sim/${f}`, s);
    put('sim-unit-floor.txt', floor); put('sim-unit-known-red.txt', red); put('sim-unit-known-skip.txt', skip);
    const r = spawnSync(process.execPath, [CHECK], { cwd: path.join(root, 'sim'), encoding: 'utf8', timeout: 90_000,
      env: { ...process.env, SIM_UNIT_LISTS: root, SIM_UNIT_LIMIT_SEC: String(limit) } });
    return { code: r.status, out: r.stdout + r.stderr };
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
}
const green = (r, re = /sim-unit 초록/) => { assert.equal(r.code, 0, r.out); assert.match(r.out, re); };
const red = (r, re) => { assert.equal(r.code, 1, r.out); assert.match(r.out, re); };

test('정상 → 초록 · node_modules 안의 시험은 세지 않는다', () => green(run({ ...FULL, 'node_modules/x/z.test.mjs': ok(1) }), /파일 2개 · 돈 시험 5개/));
test('바닥 값보다 많으면 초록 + 올리라는 경고', () => green(run(FULL, { floor: '4' }), /::warning.*5 으로 올려/));
test('시험 파일이 사라짐 → 빨강', () => red(run({ 'a.test.mjs': ok(2) }), /2개 < 바닥 값 5개/));
test('시험 파일이 사라짐 + 알려진 빨강 → 빨강', () => red(run({ 'a.test.mjs': ok(1) + BAD }, { red: 'a.test.mjs :: bad' }), /2개 < 바닥 값 5개/));
test('시험 파일이 하나도 없음 → 빨강', () => red(run({}), /돈 시험이 0개/));
test('파일은 있는데 시험이 0개 → 빨강 (합계가 바닥 값을 넘어도)', () => red(run({ ...FULL, 'c.test.mjs': '' }), /c\.test\.mjs :: 시험이 없거나/));
test('첫 줄에서 process.exit(0) → 빨강 (합계가 바닥 값을 넘어도)', () => red(run({ ...FULL, 'c.test.mjs': `process.exit(0);\n${ok(1)}` }), /c\.test\.mjs :: 시험이 없거나/));
const MID = `${T}const w = () => new Promise((r) => setTimeout(r, 200));\ntest('m1', w);\ntest('m2', async () => { await w(); process.exit(0); });\n${BAD}`;
test('도중 process.exit(0), 뒤에 깨진 시험 → 빨강 (합계가 바닥 값을 넘어도)', () => red(run({ ...FULL, 'c.test.mjs': MID }), /c\.test\.mjs :: 시험이 없거나/));
test('위 + 알려진 빨강 → 빨강', () => red(run({ ...FULL, 'c.test.mjs': MID, 'k.test.mjs': T + BAD }, { red: 'k.test.mjs :: bad' }), /c\.test\.mjs :: 시험이 없거나/));
test('목록에 없는 건너뜀 → 빨강 (test.skip · describe.skip · todo · 전부 건너뜀)', () => {
  red(run({ ...FULL, 'c.test.mjs': `${T}test.skip('s', () => {});` }), /건너뜀.*c\.test\.mjs :: s/);
  red(run({ ...FULL, 'c.test.mjs': `${T}describe.skip('S', () => { test('in', () => {}); });` }), /건너뜀.*c\.test\.mjs :: S/);
  red(run({ ...FULL, 'c.test.mjs': `${T}test.todo('d', () => { throw new Error('x'); });` }), /건너뜀.*c\.test\.mjs :: d/);
  red(run({ 'a.test.mjs': `${T}test.skip('s', () => {});` }, { floor: '1', skip: 'a.test.mjs :: s' }), /돈 시험이 0개/);
});
test('목록에 있는 건너뜀 → 초록 + 경고', () => green(run({ ...FULL, 'c.test.mjs': `${T}test.skip('s', () => {});` }, { skip: 'c.test.mjs :: s' }), /::warning.*알려진 건너뜀/));
test('끝나지 않는 시험 → 시간 상한에서 끊고 빨강 (기다림 · 헛도는 반복)', () => {
  red(run({ ...FULL, 'c.test.mjs': `${T}test('h', () => new Promise(() => setInterval(() => {}, 1e3)));` }, { limit: 3 }), /시간 상한 3초/);
  red(run({ ...FULL, 'c.test.mjs': `${T}test('l', () => { for (;;); });` }, { limit: 3 }), /시간 상한 3초/);
});
test('알려진 빨강 하나뿐 → 초록 + 경고', () => green(run({ ...FULL, 'k.test.mjs': T + BAD }, { red: 'k.test.mjs :: bad' }), /::warning.*알려진 빨강/));
test('목록 밖 빨강 → 빨강 (다른 파일 · 안쪽 시험 · 같은 이름 두 번 · before · 문법 오류 · SIGKILL)', () => {
  const k = { red: 'k.test.mjs :: bad' };
  red(run({ ...FULL, 'c.test.mjs': T + BAD }, k), /빨강 · c\.test\.mjs :: bad/);
  red(run({ ...FULL, 'c.test.mjs': `${T}test('p', async (t) => { await t.test('kid', () => { throw new Error('x'); }); });` }, k), /빨강 · c\.test\.mjs :: kid/);
  red(run({ ...FULL, 'k.test.mjs': T + BAD + BAD }, k), /빨강 · k\.test\.mjs :: bad/);
  red(run({ ...FULL, 'k.test.mjs': `${T}describe('D', () => { before(() => { throw new Error('x'); }); test('bad', () => {}); });` }, k), /빨강 · k\.test\.mjs :: bad/);
  red(run({ ...FULL, 'k.test.mjs': 'const = 1;' }, k), /k\.test\.mjs :: 시험이 없거나/);
  red(run({ ...FULL, 'k.test.mjs': `${T}${BAD}process.kill(process.pid, 'SIGKILL');` }, k), /k\.test\.mjs :: 시험이 없거나/);
});
test('바닥 값을 못 읽으면 빨강', () => { red(run(FULL, { floor: '' }), /바닥 값을 읽지 못했다/); red(run(FULL, { floor: '많이' }), /바닥 값을 읽지 못했다/); });
