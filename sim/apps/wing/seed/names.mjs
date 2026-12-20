// 지어낸 상품에 인니어 · 영어 이름을 넣고, 손님이 실제로 받는 답(/store)으로 확인한다. boot.sh 가 부른다.
import fs from 'node:fs';

const env = process.env;
const base = env.SIM_WING_BACKEND;
if (new URL(base).hostname !== '127.0.0.1') throw new Error('로컬 서버에만 쓴다: ' + base);
const { $comment, ...names } = JSON.parse(fs.readFileSync(new URL('./names.json', import.meta.url), 'utf8'));

async function call(method, path, { body, headers = {} } = {}) {
  const res = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...headers }, body: body && JSON.stringify(body) });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status} ${text.slice(0, 300)}`);
  return JSON.parse(text);
}

const { token } = await call('POST', '/auth/user/emailpass', { body: { email: env.SIM_WING_ADMIN_EMAIL, password: env.SIM_WING_ADMIN_PASSWORD } });
const admin = { authorization: `Bearer ${token}` };
const { products } = await call('GET', '/admin/products?limit=100&fields=id,handle', { headers: admin });
const missing = [...products.filter((p) => !names[p.handle]).map((p) => p.handle), ...Object.keys(names).filter((h) => !products.some((p) => p.handle === h))];
if (missing.length) throw new Error('상품과 names.json 이 어긋남: ' + missing.join(' · '));

// 언어를 아직 안 고른 첫 손님은 번역이 아니라 원래 이름을 받는다. 가게의 첫 언어가 인니어이므로 원래 이름도 인니어로 둔다.
for (const p of products) await call('POST', `/admin/products/${p.id}`, { headers: admin, body: { title: names[p.handle]['id-ID'] } });
await call('POST', '/admin/translations/batch', {
  headers: admin,
  body: { create: products.flatMap((p) => Object.entries(names[p.handle]).map(([locale_code, title]) => ({ reference: 'product', reference_id: p.id, locale_code, translations: { title } }))) },
});

const shop = { 'x-publishable-api-key': env.SIM_WING_PK };
for (const locale of [null, 'id-ID', 'en-US']) {
  const got = (await call('GET', '/store/products?limit=100&fields=handle,title', { headers: locale ? { ...shop, 'x-medusa-locale': locale } : shop })).products;
  const wrong = got.filter((p) => p.title !== names[p.handle]?.[locale ?? 'id-ID']);
  if (got.length !== Object.keys(names).length || wrong.length) throw new Error(`${locale ?? '언어 안 고름'} 상품 ${got.length}개 · 이름이 다른 것: ${wrong.map((p) => p.title).join(' · ')}`);
  console.log(`${locale ?? '언어 안 고름'} 상품 ${got.length}개: ${got.map((p) => p.title).join(' · ')}`);
}
const { regions } = await call('GET', '/store/regions', { headers: shop });
const { stock_locations } = await call('GET', '/admin/stock-locations?fields=name,fulfillment_sets.type,fulfillment_sets.service_zones.shipping_options.name', { headers: admin });
// Medusa 가 처음 만드는 견본 창고는 픽업 방법이 없어 손님에게 안 보인다.
const pickup = stock_locations.filter((s) => s.fulfillment_sets?.some((f) => f.type === 'pickup' && f.service_zones?.some((z) => z.shipping_options?.length)));
if (pickup.length !== 2) throw new Error(`픽업 매장이 2곳이 아님: ${pickup.map((s) => s.name).join(' · ')}`);
const { tax_regions } = await call('GET', '/admin/tax-regions?limit=100&fields=province_code,*tax_rates', { headers: admin });
console.log(`지역 ${regions.map((r) => r.currency_code).join(' · ')} · 픽업 매장 ${pickup.length}곳 ${pickup.map((s) => s.name).join(' · ')} · 세금 ${tax_regions.filter((t) => t.province_code).map((t) => `${t.province_code} ${t.tax_rates[0]?.rate}%`).join(' · ')}`);
