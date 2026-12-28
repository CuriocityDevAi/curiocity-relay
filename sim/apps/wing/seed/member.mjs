// R0-1219-JZ — 시험 Wing 이 뜰 때 시험 회원 하나와 가짜 결제로 끝난 주문 한 건을 넣는다 (../boot.json 의 member 단계).
// 손님 화면이 부르는 주소를 같은 차례로 부른다. DB 에 직접 쓰지 않는다.
// 못 만들어도 켜기는 멈추지 않는다: 늘 0 으로 끝나고, 회원이 없으면 켜기 글에서 그 줄이 빠진다.
//
// 손님이 쓰는 곳에는 만들지 않는다 — 하나라도 어긋나면 아무것도 보내지 않거나 만들기 전에 멈춘다:
//   회원 로그인이 켜진 시험 Wing · 이 컴퓨터의 서버 · example.com 이메일 · 가짜 결제와 가짜 코드 발송기가 끼워진 상품 서버
const { MEMBER_BACKEND: base, MEMBER_PK: pk, MEMBER_EMAIL: email, MEMBER_PASSWORD: password, MEMBER_PHONE: phone, MEMBER_HOOK_TOKEN: hook, MEMBER_LOGIN: login } = process.env;
const MISSING = '알 수 없음', until = AbortSignal.timeout(45_000); // 서버가 답을 안 해도 켜기가 이보다 늦어지지 않는다
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let token;

async function call(path, body, headers = {}) {
  const res = await fetch(base + path, {
    method: body ? 'POST' : 'GET', redirect: 'error', signal: AbortSignal.any([until, AbortSignal.timeout(15_000)]), body: body && JSON.stringify(body),
    headers: { 'content-type': 'application/json', 'x-publishable-api-key': pk, ...(token && { authorization: `Bearer ${token}` }), ...headers },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${path.split('?')[0]} → ${res.status} ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : null;
}

async function onlyHere() {
  if (login !== '켜짐(시험)') throw new Error('회원 로그인이 켜진 시험 Wing 이 아님');
  if (!['127.0.0.1', 'localhost'].includes(new URL(base).hostname)) throw new Error('이 컴퓨터의 서버가 아님');
  if (!email.endsWith('@example.com')) throw new Error('example.com 이메일이 아님');
  // 두 주소는 가짜를 끼운 서버에만 있다. 진짜 서버는 404 다.
  if (!Array.isArray(await call('/__e2e/complete-calls'))) throw new Error('가짜 결제가 없는 서버');
  await call(`/__e2e/phone-code/62${phone.slice(1)}`);
}

async function signUp() {
  ({ token } = await call('/auth/customer/emailpass/register', { email, password }));
  await call('/store/customers', { email, first_name: 'Tamu', last_name: 'Uji', phone });
  token = undefined;
  const got = await call('/auth/customer/emailpass', { email, password });
  if (typeof got.token !== 'string' || got.verification_required) throw new Error('가입했지만 로그인이 안 됨');
  ({ token } = got);
}

/** 담기 → 매장 → 픽업 날 → QR → 가짜 결제 알림. 주문 번호를 준다. */
async function buy() {
  const { regions } = await call('/store/regions'), { products } = await call('/store/products?handle=iced-tea&fields=id,*variants');
  const { cart: { id } } = await call('/store/carts', { region_id: regions.find((r) => r.currency_code === 'idr').id });
  await call(`/store/carts/${id}/line-items`, { variant_id: products[0].variants[0].id, quantity: 1 });
  const { shipping_options } = await call(`/store/shipping-options?cart_id=${id}`);
  const option = shipping_options.find((o) => o.service_zone?.fulfillment_set?.type === 'pickup' && o.data?.tax_area), store = option.service_zone.fulfillment_set.location.id;
  await call(`/store/carts/${id}`, { shipping_address: { first_name: 'Tamu', phone, country_code: 'id', province: option.data.tax_area } });
  const { windows, days } = await call(`/store/pickup/availability?stock_location_id=${store}&cart_id=${id}`);
  await call(`/store/pickup/carts/${id}`, { stock_location_id: store, date: days.find((d) => d.available).date, window: windows[0] });
  const { payment_collection } = await call(`/store/pickup/carts/${id}/payment`, {}), [session] = payment_collection.payment_sessions;
  if (!session.data.payment_request_id.startsWith('pr_fake_')) throw new Error('가짜 결제의 QR 이 아님');
  await call('/hooks/payment/xendit', { event: 'payment.capture', data: { payment_request_id: session.data.payment_request_id, status: 'SUCCEEDED', request_amount: session.amount } }, { 'x-callback-token': hook });
  for (;; await sleep(300)) {
    until.throwIfAborted();
    const { orders } = await call('/store/orders?fields=id,custom_display_id');
    if (orders[0]?.custom_display_id) return orders[0].custom_display_id;
  }
}

let member = MISSING, order = MISSING;
try {
  await onlyHere();
  await signUp();
  member = '됨';
  order = await buy();
} catch (e) { console.log(`멈춘 까닭: ${e.message}`); }
console.log(`시험 회원: ${member}\n시험 주문: ${order}`);
