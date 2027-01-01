// M2-1219-KH: 사람이 켠 시험 서버에 가게의 실제 이름과 매장 주소를 넣는다.
// 값은 이 저장소(공개)에 적지 않는다. SHOP_FILE = storeport(비공개)의 가게 설정이고, 그 자리는 사람이 켤 때만 온다(boot.json 의 by_hand).
//   읽는 칸: store_name · stores[].location_names(시험 매장을 찾는 이름들) · stores[].address { address_1, address_2?, city? }
// 이름과 주소는 모두 들어가거나 하나도 안 들어간다. 자리가 안 왔거나 · 칸이 비었거나 · 넣다가 막히면 시험 값 그대로 뜬다.
// 마지막 두 줄을 레시피가 읽는다. 까닭에는 가게의 값을 적지 않는다.
import fs from 'node:fs';

const { SHOP_FILE: file, WING_E2E_BACKEND: base, WING_E2E_ADMIN_EMAIL: email, WING_E2E_ADMIN_PASSWORD: password } = process.env;
const text = (v) => typeof v === 'string' && v.trim() !== '';
const done = (said, name = process.argv[2]) => console.log(`가게 이름: ${name}\n가게 설정: ${said}`);

let token;
async function call(method, at, body) {
  const res = await fetch(base + at, { method, redirect: 'error', signal: AbortSignal.timeout(30_000), headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
  if (!res.ok) throw new Error(`${method} ${at.split('?')[0]} → ${res.status}`);
  return res.json();
}

function read() {
  let shop;
  try { shop = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { throw new Error('파일을 못 읽음'); }
  if (!text(shop?.store_name) || /[\r\n]/.test(shop.store_name)) throw new Error('이 커밋의 설정에 가게 이름이 없음');
  if (!Array.isArray(shop.stores) || !shop.stores.length || !shop.stores.every((s) => Array.isArray(s?.location_names) && text(s.address?.address_1))) throw new Error('이 커밋의 설정에 매장 주소가 없음');
  return { name: shop.store_name.trim(), stores: shop.stores };
}

async function put({ name, stores }) {
  if (!['127.0.0.1', 'localhost'].includes(new URL(base).hostname)) throw new Error('이 컴퓨터의 서버에만 넣는다');
  ({ token } = await call('POST', '/auth/user/emailpass', { email, password }));
  const { stores: [store] } = await call('GET', '/admin/stores');
  const { stock_locations } = await call('GET', '/admin/stock-locations?limit=100&fields=id,name,*address,fulfillment_sets.id');
  // 손님에게 보이는 매장(픽업을 받는 곳)은 빠짐없이 짝이 있어야 한다. 하나라도 남으면 진짜와 가짜 주소가 섞인다.
  const open = stock_locations.filter((l) => l.fulfillment_sets?.length);
  const pairs = open.map((l) => [l, stores.filter((s) => s.location_names.includes(l.name))]);
  if (!store || !open.length || open.length !== stores.length || pairs.some(([, s]) => s.length !== 1)) throw new Error('설정의 매장과 시험 매장이 안 맞음');
  const undo = [];
  const write = async (at, now, before) => { undo.unshift([at, before]); await call('POST', at, now); };
  const addressOf = (a) => ({ address_1: a.address_1, address_2: a.address_2 || null, city: a.city || null, country_code: a.country_code ?? 'id' });
  try {
    for (const [l, [s]] of pairs) await write(`/admin/stock-locations/${l.id}`, { address: addressOf(s.address) }, { address: addressOf(l.address) });
    await write(`/admin/stores/${store.id}`, { name }, { name: store.name });
  } catch (e) {
    for (const [at, before] of undo) await call('POST', at, before);
    throw e;
  }
  return name;
}

if (!file) done('안 실림(시험 값 · 사람이 켤 때만 실림)');
else try { done('실림', await put(read())); } catch (e) { done(`안 실림(시험 값 · ${e.message})`); }
