// M2-1219-KH — 가게의 실제 이름 · 매장 주소는 비공개 저장소의 가게 설정에서, 사람이 켰을 때만 온다.  실행: node --test sim/verify/shop-settings.test.mjs
// 진짜 레시피의 shop 단계를 그대로 돌린다. 넣는 스크립트는 비공개 쪽에 있어(그 시험도 거기) 여기서는 지어낸 것이 받은 값을 되돌려 준다.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fill, stepEnv } from '../core/boot/run.mjs';

const APP = path.resolve(import.meta.dirname, '../apps/wing'), recipe = JSON.parse(fs.readFileSync(path.join(APP, 'boot.json'), 'utf8'));
const at = (name) => recipe.steps.findIndex((s) => s.name === name), step = recipe.steps[at('shop')];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'shop-'));
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

/** 지어낸 비공개 커밋. script: false = 넣는 스크립트가 없는 옛 커밋 */
function commit({ script = true } = {}) {
  const src = fs.mkdtempSync(path.join(tmp, 's-')), vars = { src, backend: 'http://127.0.0.1:1', admin_email: 'x', admin_password: 'x' };
  for (const k of ['core', 'wing', 'shop_name', 'shop_said']) vars[k] = fill(recipe.vars[k], vars);
  const file = fill(recipe.env['shop-file'].SHOP_FILE, vars);
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify({ store_name: 'Kedai Karangan' }));
  fs.mkdirSync(path.join(vars.wing, 'e2e'), { recursive: true });
  if (script) fs.writeFileSync(path.join(vars.wing, 'e2e/setup-shop.mjs'), `import fs from 'node:fs'; const f = process.env.SHOP_FILE;
console.log('가게 이름: ' + (f ? JSON.parse(fs.readFileSync(f)).store_name : process.argv[2]) + '\\n가게 설정: ' + (f ? '실림' : '안 실림(시험 값)'));`);
  return vars;
}
/** run.mjs 처럼 그 단계를 돌리고 출력에서 값을 얻는다. 준 값 = 켜기 글의 줄 · Wing 이 받는 가게 이름 */
function run(vars, byHand) {
  const [cmd, ...args] = fill(step.run, vars), p = spawnSync(cmd, args, { encoding: 'utf8', env: { PATH: process.env.PATH, ...fill(stepEnv(recipe, step, byHand), vars) } });
  assert.equal(p.status, 0, p.stderr);
  for (const [k, re] of Object.entries(step.capture)) { const m = new RegExp(re, 'm').exec(p.stdout); assert.ok(m, `${k}: ${p.stdout}`); vars[k] = m[1]; }
  const line = recipe.sidecar.data.show.find((s) => s.label === '가게 설정');
  return [fill(line.value, vars), fill(recipe.env['wing-run'].WING_STORE_NAME, vars)];
}

test('사람이 켜면 실림 · 걷기 · CI · 허브가 켜면 설정이 있어도 시험 값 · 옛 커밋이면 시험 값으로 그냥 뜬다', () => {
  assert.deepEqual(run(commit(), true), ['실림', 'Kedai Karangan']);
  assert.deepEqual(run(commit(), false), ['안 실림(시험 값)', 'Toko Uji']);
  for (const byHand of [true, false]) assert.deepEqual(run(commit({ script: false }), byHand), ['안 실림(시험 값 · 이 커밋에는 넣는 법이 없음)', 'Toko Uji']);
});

test('매장이 생긴 뒤 · Wing 이 뜨기 전에 넣는다', () => assert.ok(at('stores') < at('shop') && at('shop') < at('wing')));

test('이 공개 저장소의 Wing 시험 폴더에 실제 가게 값을 적는 칸이 없다', () => {
  assert.equal(recipe.vars.shop_name, 'Toko Uji');
  assert.deepEqual(step.by_hand, ['shop-file']); assert.deepEqual(step.env, ['stores']);
  for (const [k, set] of Object.entries(recipe.env)) for (const [name, v] of Object.entries(set)) if (/STORE_NAME|ADDRESS/.test(name)) assert.equal(v, '${shop_name}', `${k}.${name}`);
  assert.match(recipe.env['shop-file'].SHOP_FILE, /^\$\{core\}\//, '값은 꺼낸 비공개 커밋에서만 온다');
  const files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(d, e.name)) : [path.join(d, e.name)]));
  for (const f of files(APP)) assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /"(store_name|address_[12])"\s*:/, path.relative(APP, f));
});
