// M2-1219-KH — 가게의 실제 이름 · 매장 주소는 비공개 가게 설정에서, 사람이 켰을 때만 온다.  실행: node --test sim/verify/shop-settings.test.mjs
// 진짜 레시피의 shop 단계를 그대로 돌린다. 주문 서버와 가게 설정은 지어낸 것이다.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fill, stepEnv } from '../core/boot/run.mjs';

const APP = path.resolve(import.meta.dirname, '../apps/wing'), recipe = JSON.parse(fs.readFileSync(path.join(APP, 'boot.json'), 'utf8'));
const at = (name) => recipe.steps.findIndex((s) => s.name === name), step = recipe.steps[at('shop')];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'shop-')), closers = [];
after(() => { for (const c of closers) c(); fs.rmSync(tmp, { recursive: true, force: true }); });

const MADE_UP = { store_name: 'Kedai Karangan', stores: [
  { label: 'A', location_names: ['Cabang A'], address: { address_1: 'Jl. Rekaan 7', address_2: 'lantai 9', city: 'Kota Rekaan' } },
  { label: 'B', location_names: ['B', 'Cabang B'], address: { address_1: 'Jl. Rekaan 8' } },
] };
const pickup = { fulfillment_sets: [{ id: 'f' }] };
const SEED = { name: 'Medusa Store', a: { address_1: 'Jl. Contoh 1', address_2: null, city: 'Jakarta', country_code: 'id' }, b: { address_1: 'Jl. Contoh 2', address_2: null, city: 'Jakarta', country_code: 'id' } };

/** 지어낸 주문 서버. breaks = 이 주소의 첫 쓰기가 실패한다. */
async function server(breaks) {
  const db = structuredClone(SEED), writes = [];
  const s = http.createServer(async (q, a) => {
    let raw = ''; for await (const d of q) raw += d;
    const url = q.url.split('?')[0], body = raw && JSON.parse(raw), say = (v, code = 200) => { a.statusCode = code; a.end(JSON.stringify(v)); };
    if (url === '/auth/user/emailpass') return say({ token: 't' });
    if (q.headers.authorization !== 'Bearer t') return say({}, 401);
    if (q.method === 'POST') {
      writes.push(url);
      if (url === breaks) { breaks = null; return say({}, 500); }
      if (url === '/admin/stores/s') db.name = body.name; else db[url.at(-1)] = body.address;
      return say({});
    }
    if (url === '/admin/stores') return say({ stores: [{ id: 's', name: db.name }] });
    return say({ stock_locations: [{ id: 'a', name: 'Cabang A', address: db.a, ...pickup }, { id: 'b', name: 'Cabang B', address: db.b, ...pickup }, { id: 'm', name: 'Gudang', fulfillment_sets: [] }] });
  });
  await new Promise((r) => s.listen(0, '127.0.0.1', r)); closers.push(() => s.close());
  return { db, writes, url: `http://127.0.0.1:${s.address().port}` };
}

let n = 0;
/** run.mjs 처럼 값을 채워 그 단계를 돌리고, 출력에서 얻은 값과 Wing 이 받을 이름을 준다. settings 가 없으면 파일도 없다. */
async function run({ byHand = true, settings, breaks }) {
  const shop = await server(breaks), core = path.join(tmp, String(++n)), file = fill(recipe.env['shop-file'].SHOP_FILE, { core });
  if (settings !== undefined) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, typeof settings === 'string' ? settings : JSON.stringify(settings)); }
  const vars = { app_dir: APP, core, backend: shop.url, admin_email: 'x@example.com', admin_password: 'x', shop_name: recipe.vars.shop_name };
  const [cmd, ...args] = fill(step.run, vars), env = fill(stepEnv(recipe, step, byHand), vars);
  const out = await new Promise((ok) => { const p = spawn(cmd, args, { env: { PATH: process.env.PATH, ...env } }); let t = ''; for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { t += d; }); p.on('close', (code) => { assert.equal(code, 0, t); ok(t); }); });
  for (const [k, re] of Object.entries(step.capture)) { const m = new RegExp(re, 'm').exec(out); assert.ok(m, `${k}: ${out}`); vars[k] = m[1]; }
  return { ...shop, said: vars.shop_said, wing: fill(recipe.env['wing-run'].WING_STORE_NAME, vars) };
}
const untouched = (r, why) => { assert.match(r.said, /^안 실림\(시험 값 · /, why); assert.deepEqual(r.db, SEED, why); assert.equal(r.wing, 'Toko Uji', why); };

test('사람이 켰고 설정이 있으면: 주문 서버의 가게 이름 · Wing 의 가게 이름 · 두 매장의 주소가 그 값이다', async () => {
  const r = await run({ settings: MADE_UP });
  assert.equal(r.said, '실림');
  assert.deepEqual([r.db.name, r.wing], ['Kedai Karangan', 'Kedai Karangan']);
  assert.deepEqual(r.db.a, { address_1: 'Jl. Rekaan 7', address_2: 'lantai 9', city: 'Kota Rekaan', country_code: 'id' });
  assert.deepEqual(r.db.b, { address_1: 'Jl. Rekaan 8', address_2: null, city: null, country_code: 'id' }, '시험 도시가 남지 않는다');
});

test('걷기 · CI · 허브: 설정 파일이 있어도 아무것도 안 쓰고 시험 값', async () => {
  const r = await run({ byHand: false, settings: MADE_UP });
  untouched(r); assert.deepEqual(r.writes, []);
});

test('설정이 없거나 · 깨졌거나 · 칸이 비었거나 · 매장이 안 맞으면 하나도 안 바꾼다', async () => {
  const [a, b] = MADE_UP.stores;
  for (const [why, settings] of Object.entries({
    '파일 없음': undefined, '깨진 파일': '{', '이름 없음(옛 커밋)': { stores: MADE_UP.stores }, '주소 없음': { ...MADE_UP, stores: [a, { ...b, address: undefined }] },
    '매장이 모자람': { ...MADE_UP, stores: [a] }, '모르는 매장': { ...MADE_UP, stores: [a, { ...b, location_names: ['Z'] }] },
  })) { const r = await run({ settings }); untouched(r, why); assert.deepEqual(r.writes, [], why); }
});

test('넣다가 막히면 앞에 넣은 것도 되돌린다 — 이름과 주소가 섞이지 않는다', async () => {
  for (const breaks of ['/admin/stock-locations/b', '/admin/stores/s']) untouched(await run({ settings: MADE_UP, breaks }), breaks);
});

test('차례와 켜기 글: 매장이 생긴 뒤 · Wing 이 뜨기 전에 넣고, 실렸는지 한 줄로 말한다', () => {
  assert.ok(at('stores') < at('shop') && at('shop') < at('wing'));
  assert.deepEqual(recipe.sidecar.data.show.filter((s) => s.label === '가게 설정'), [{ label: '가게 설정', value: '${shop_said}' }]);
});

test('이 공개 저장소의 Wing 시험 폴더에 실제 가게 값을 적는 칸이 없다', () => {
  assert.equal(recipe.vars.shop_name, 'Toko Uji');
  assert.deepEqual(step.by_hand, ['shop-file']); assert.deepEqual(step.env, ['stores']);
  for (const [k, set] of Object.entries(recipe.env)) for (const [name, v] of Object.entries(set)) if (/STORE_NAME|ADDRESS/.test(name)) assert.equal(v, '${shop_name}', `${k}.${name}`);
  assert.match(recipe.env['shop-file'].SHOP_FILE, /^\$\{core\}\//, '값은 꺼낸 비공개 커밋에서만 온다');
  const files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(d, e.name)) : [path.join(d, e.name)]));
  for (const f of files(APP)) assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /"(store_name|address_[12])"\s*:/, path.relative(APP, f));
});
