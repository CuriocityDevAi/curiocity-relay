// R0-1219-CP — 가게 한 벌(sim/apps/one-shop · 켜는 이름 store): 띄우지 않고 설정만 읽어 본다.  실행: node --test sim/verify/one-shop-adapter.test.mjs
// 칸 이름 · 포트는 시험에 박지 않고 묶은 어댑터의 설정에서 읽는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { backendAddresses, expand, loadAdapter, planBoot } from '../core/replay/adapter-manifest.mjs';
import { checkRecipe } from '../core/boot/run.mjs';
import { validate } from '../../docs/plans/sim-contract-v3/check.mjs';

const APPS = path.resolve(import.meta.dirname, '../apps'), HERE = path.join(APPS, 'one-shop');
const readJson = (f) => JSON.parse(fs.readFileSync(path.join(APPS, f), 'utf8'));
const manifest = readJson('one-shop/manifest.json'), recipe = readJson('one-shop/boot.json');
const rows = (f) => readJson(`one-shop/seed/${f}`).rows;
const step = (name) => recipe.steps.find((s) => s.name === name);
const members = manifest.compose.map((m) => ({ ...m, config: readJson(`${m.adapter}/sim.config.json`), manifest: readJson(`${m.adapter}/manifest.json`) }));
// 앞단(front)이 있는 쪽 = 손님 주문 화면 어댑터 · 다른 쪽 = 계산대 어댑터
const wing = members.find((m) => m.manifest.front), pos = members.find((m) => m !== wing);

test('레시피가 맞고, 묶은 어댑터 둘의 칸이 다 들어오고, 처음 크게 = 계산대 첫 칸 · 손님 주문 화면 첫 칸 (M1-1219-BR layout)', () => {
  assert.deepEqual(checkRecipe(recipe), []);
  const { config, unused } = loadAdapter(HERE);
  const want = members.flatMap((m) => m.config.apps.map((a) => a.id));
  assert.deepEqual(config.apps.map((a) => a.id).sort(), [...want].sort());
  assert.ok(want.length >= 5, `칸 ${want.length}개`);
  const big = [pos.config.apps[0].id, wing.config.apps[0].id];
  assert.deepEqual(config.apps.filter((a) => a.big).map((a) => a.id), big);
  assert.deepEqual(config.apps.slice(0, 2).map((a) => a.id), big, '큰 칸이 맨 앞');
  assert.deepEqual(config.apps.slice(2).map((a) => a.id), want.filter((id) => !big.includes(id)), '나머지는 묶은 차례');
  assert.deepEqual(unused, []);
});

test('가짜 은행 단계는 이 구성의 청구서 두 곳(Wing · POS) 설정으로 갈아 끼우고, Wing 혼자 켤 때는 옛 은행 (M1-1219-BR)', () => {
  const { adapter } = loadAdapter(HERE);
  const swap = Object.keys(wing.steps ?? {});
  assert.deepEqual(swap.length, 1, '갈아 끼우는 단계는 하나');
  const own = wing.manifest.boot.steps.find((s) => s.name === swap[0]);
  const got = adapter.boot.steps.find((s) => s.name === `${wing.adapter}.${swap[0]}`);
  assert.match(got.cmd, /sim\/apps\/one-shop\/fake-pay\.json 8389$/);
  assert.equal(got.ready_signal, own.ready_signal, '적지 않은 칸은 Wing 것');
  assert.match(own.cmd, new RegExp(`sim/apps/${wing.adapter}/fake-pay\\.json 8389$`), 'Wing 파일은 그대로');
  assert.deepEqual(validate(JSON.parse(fs.readFileSync(path.join(APPS, '../../specs/sim/manifest.schema.json'), 'utf8')), manifest), [], '구성 설명(스키마)에 맞음');
  assert.deepEqual(readJson('one-shop/fake-pay.json').bills.map((b) => b.name), ['Wing', 'POS']);
  const others = adapter.boot.steps.filter((s) => s.name.startsWith(`${pos.adapter}.`));
  assert.deepEqual(others, pos.manifest.boot.steps.map((s) => ({ ...s, name: `${pos.adapter}.${s.name}`, ...(s.backend ? { backend: `${pos.adapter}.${s.backend}` } : {}), ...(s.recipe ? { recipe: path.relative(HERE, path.join(APPS, pos.adapter, s.recipe)) } : {}) })), '다른 어댑터 단계는 그대로');
});

test('commerce-core 는 한 번만 띄우고, 묶은 어댑터의 서버 단계는 돌지 않는다', () => {
  const { adapter } = loadAdapter(HERE), { steps, alias } = planBoot(adapter);
  const own = `${manifest.id}.${manifest.backends[0].name}`;
  for (const m of members) for (const mine of Object.keys(m.backend_from)) assert.equal(alias[`${m.adapter}.${mine}`], own);
  assert.equal(steps.filter((s) => s.recipe).length, 1);
  assert.equal(steps.find((s) => s.recipe).backend, own);
  const ports = new Set(backendAddresses(adapter, {}).filter((b) => b.name === own || alias[b.name]).map((b) => b.port));
  assert.deepEqual([...ports], [recipe.ports.commerce]);
});

test('Wing 이 기대하는 자리를 이 구성이 만든다 — 가게 서버 · 화면 서버 포트 · 시작 기록 이름', () => {
  const theirs = wing.manifest.backends.find((b) => b.name === Object.keys(wing.backend_from)[0]);
  assert.equal(manifest.backends[0].port_default, theirs.port_default);
  assert.equal(recipe.ports.commerce, theirs.port_default);
  assert.equal(`http://127.0.0.1:${recipe.ports.wing}`, wing.manifest.front.upstream);
  const fakePay = readJson(`${wing.adapter}/fake-pay.json`).values;
  const at = (tpl) => expand(tpl.replace(/\$\{port(\.commerce)?\}/, String(recipe.ports.commerce)), { HOME: '~', SIM_WING_COMMERCE_PORT: String(recipe.ports.commerce) });
  assert.equal(at(recipe.sidecar.path), at(fakePay));
  assert.equal(at(readJson('one-shop/sim.config.json').bootstrap.sidecar_template), at(recipe.sidecar.path));
  assert.equal(at(manifest.backends[0].auth.token_file_template), at(recipe.sidecar.path));
  assert.equal(at(manifest.boot.steps[0].sidecars[0].path), at(recipe.sidecar.path));
});

test('시작 기록에 POS 칸이 읽는 값 · 관찰 프록시의 token · Wing 은행이 읽는 값이 다 있다', () => {
  const { config } = loadAdapter(HERE), data = recipe.sidecar.data;
  const pick = (o, p) => p.split('.').reduce((v, k) => v?.[k], o);
  const paths = Object.values(config.bootstrap.lanes).flatMap((l) => Object.values(l.keys)).filter((k) => k.from === 'sidecar').map((k) => k.path);
  assert.ok(paths.length >= 5);
  for (const p of paths) assert.match(String(pick(data, p)), /^\$\{\w+\}$/, p);
  assert.equal(data.token, '${token}');
  for (const k of ['backend_url', 'publishable_key', 'webhook']) assert.ok(data[k], k);
});

test('상품 = POS 씨앗(idr-seed.ts)의 이름 · 번호 · 값 · 크기 · 사진 · Wing 견본 상품은 다 뺀다', () => {
  const src = fs.readFileSync(path.join(APPS, pos.adapter, 'seed/idr-seed.ts'), 'utf8');
  const want = src.split(/\n {10}title: /).slice(1).map((s) => ({
    title: /^"([^"]+)"/.exec(s)[1], photo: `${/seedImage\("([^"]+)"\)/.exec(s)[1]}.jpg`, size: /values: \["([^"]+)"\]/.exec(s)[1],
    sku: /sku: "([^"]+)"/.exec(s)[1], price: Number(/amount: (\d+)/.exec(s)[1]),
  }));
  assert.ok(want.length >= 4, `POS 씨앗에서 상품을 못 읽음 (${want.length}개)`);
  assert.deepEqual(rows('products.json').map(({ title, photo, size, sku, price }) => ({ title, photo, size, sku, price })), want);
  const url = step('old-products').http[1].url;
  for (const r of rows('replaced.json')) assert.ok(url.includes(`handle[]=${r.handle}`), r.handle);
  assert.ok(!rows('replaced.json').some((r) => rows('products.json').some((p) => p.handle === r.handle)));
});

test('사진은 POS 폴더의 파일을 가리키고, Wing 앞단의 길 밑에 놓여 다섯 칸이 같은 주소로 읽는다 · 이 폴더에 그림 파일 0', () => {
  const copy = step('wing-copy').copy.find((c) => c.from.endsWith('/seed/img'));
  const dir = path.resolve(HERE, copy.from.replace('${app_dir}/', ''));
  for (const r of rows('products.json')) assert.ok(fs.existsSync(path.join(dir, r.photo)), `${r.photo} 없음`);
  assert.ok(copy.to.endsWith('/public${photos}'));
  const front = wing.manifest.backends.find((b) => b.name === wing.manifest.front.backend);
  assert.ok(front.proxy_prefixes.some((p) => recipe.vars.photos.startsWith(`${p}/`)), recipe.vars.photos);
  const body = step('pos-products').http.find((q) => q.each?.file === 'seed/products.json' && q.method === 'POST').body;
  assert.equal(body.thumbnail, '${photos}/${row.photo}');
  const files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(d, e.name)) : [e.name]));
  assert.deepEqual(files(HERE).filter((f) => /\.(png|jpe?g|webp|gif|svg)$/i.test(f)), []);
});

test('가게 이름: 코어의 Store 이름과 Wing 화면 이름이 같은 값 · 옛 견본 이름은 이 폴더 어디에도 없다', () => {
  assert.equal(recipe.vars.store_name, 'Soopsok Sweets');
  assert.equal(recipe.env['wing-run'].WING_STORE_NAME, '${store_name}');
  const post = step('store-name').http.find((q) => q.method === 'POST');
  assert.deepEqual(post.body, { name: '${store_name}', metadata: { short_name: '${short_name}' } });
  const old = readJson(`${wing.adapter}/boot.json`).vars.shop_name;
  assert.ok(old);
  const all = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? all(path.join(d, e.name)) : [path.join(d, e.name)]));
  for (const f of all(HERE).filter((f) => !f.endsWith('.test.mjs'))) assert.ok(!fs.readFileSync(f, 'utf8').includes(old), `${path.relative(HERE, f)} 에 '${old}'`);
});

test('매장은 둘 · 계산대는 register 인 매장 하나에 연다', () => {
  const stores = rows('stores.json');
  assert.equal(stores.length, 2);
  assert.equal(stores.filter((s) => s.register).length, 1);
  const reg = stores.find((s) => s.register).name;
  const save = step('pos-products').http.find((q) => q.url.includes(`name=${encodeURIComponent(reg)}`))?.save;
  assert.ok(save, `${reg} 를 찾는 요청이 없음`);
  const open = step('register').http.find((q) => q.url.endsWith('/admin/register-sessions'));
  assert.equal(open.body.stock_location_id, `\${${Object.keys(save)[0]}}`);
  assert.ok(step('one-store').http.some((q) => q.expect?.file === 'seed/stores.json'));
});
