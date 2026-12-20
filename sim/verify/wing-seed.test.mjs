// M0-1219-AU — Wing 설계심과 POS 설계심의 상품 · 사진이 같은가 (띄우지 않고 씨앗 자료만 견준다).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const APPS = path.resolve(import.meta.dirname, '../apps');
const read = (f) => fs.readFileSync(path.join(APPS, f), 'utf8');
const rows = (f) => JSON.parse(read(`wing/seed/${f}`)).rows;
const recipe = JSON.parse(read('wing/boot.json'));

test('이름 · 번호 · 값 · 크기 · 사진이 POS 씨앗과 한 개도 안 다르다', () => {
  const pos = read('meros-pos-cd/seed/idr-seed.ts').split(/\n {10}title: /).slice(1).map((s) => ({
    title: /^"([^"]+)"/.exec(s)[1], photo: `${/seedImage\("([^"]+)"\)/.exec(s)[1]}.jpg`, size: /values: \["([^"]+)"\]/.exec(s)[1],
    sku: /sku: "([^"]+)"/.exec(s)[1], price: Number(/amount: (\d+)/.exec(s)[1]),
  }));
  assert.ok(pos.length >= 4, `POS 씨앗에서 상품을 못 읽음 (${pos.length}개)`);
  assert.deepEqual(rows('products.json').map(({ title, photo, size, sku, price }) => ({ title, photo, size, sku, price })), pos);
});

test('사진은 POS 폴더의 파일을 그대로 쓴다 — 파일이 있고, 상품이 가리키는 길에 놓인다', () => {
  const photo = recipe.steps.find((s) => s.name === 'wing-copy').copy.find((c) => c.from.endsWith('/seed/img'));
  const dir = path.resolve(APPS, 'wing', photo.from.replace('${app_dir}/', ''));
  for (const r of rows('products.json')) assert.ok(fs.existsSync(path.join(dir, r.photo)), `${r.photo} 없음`);
  assert.ok(photo.to.endsWith('/public${photos}'));
  // 앞단이 Wing 으로 넘겨 주는 길 밑이어야 브라우저에 닿는다.
  const { proxy_prefixes } = JSON.parse(read('wing/manifest.json')).backends.find((b) => b.name === 'storefront');
  assert.ok(proxy_prefixes.some((p) => recipe.vars.photos.startsWith(`${p}/`)), recipe.vars.photos);
});

test('두 언어 이름표 = POS 상품 + custom-cake · 인니어 이름은 POS 이름 그대로 · 빼는 상품과 안 겹친다', () => {
  const names = rows('names.json'), products = rows('products.json');
  assert.deepEqual(names.map((r) => r.handle).sort(), [...products.map((r) => r.handle), 'custom-cake'].sort());
  for (const p of products) assert.equal(names.find((r) => r.handle === p.handle).name_id, p.title);
  for (const r of rows('replaced.json')) assert.ok(!names.some((n) => n.handle === r.handle), r.handle);
});
