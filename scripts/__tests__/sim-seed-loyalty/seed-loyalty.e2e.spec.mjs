// M0-1212-D — 설계심 시험 DB 에서 포인트가 실제로 쌓인다 (seed 가 적립을 켬).
//
// 주문·결제는 POS 앱이 쓰는 같은 API, 번호 입력·확인은 실제 손님 화면 UI.
// 손님 2명: 현금→시험용 QR, 시험용 QR→현금 (두 수단 모두 적립·잔액 확인).
//
// 사전(🔴 상시 서버 8094~8098 금지 · 이 테스트는 주문을 만든다 · 리포 루트에서):
//   npm install --no-save --no-package-lock @playwright/test && npx playwright install chromium
//   SIM_APP_ID=meros-pos-cd bash scripts/sim-boot-storeport.sh --port 8093 &    (fallback_seed · READY 까지 대기)
//     ~/.curiocity/dev-db.env 가 있는 기기는 개발 DB 복사 모드가 돼 seed 를 타지 않는다.
//   export SIM_CD_DIST="$HOME/.hub-runner/sim-build/storeport-cd-dist/meros-pos-cd/cd/<sha7>"   (손님 화면 빌드 · index.html 있는 폴더)
//   export SIM_PORT=8190 SIM_STOREPORT_PORT=8093 SIM_CHANNEL=off SIM_INBOX="$(mktemp -d)" SIM_OUT="$(mktemp -d)/out"
//   node sim/core/build/assemble.mjs apps/meros-pos-cd
//   node sim/core/build/serve.mjs &
// 실행: npx playwright test -c scripts/__tests__/sim-seed-loyalty/playwright.config.mjs  (SHOT_DIR=<dir> 선택)
//
// ⚠ 알려진 제품 결함(진단 M1-1212-K): 번호를 확인해도 적립이 전화 손님에게 안 옮겨질 때가 있다.
//   그때는 "[제품 결함 후보]" 메시지로 실패한다. 재시도로 덮지 않는다 (retries: 0).
import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const SP_PORT = Number(process.env.SIM_STOREPORT_PORT);
const SIM_PORT = Number(process.env.SIM_PORT);
for (const p of [SP_PORT, SIM_PORT]) {
  if (!p || (p >= 8094 && p <= 8098)) throw new Error('SIM_PORT·SIM_STOREPORT_PORT 를 상시 서버(8094~8098) 밖으로 지정');
}
test.use({ baseURL: `http://127.0.0.1:${SIM_PORT}`, viewport: { width: 1194, height: 834 } });

const boot = JSON.parse(fs.readFileSync(`${process.env.HOME}/.hub-runner/sim-boot/p${SP_PORT}-bootstrap.json`, 'utf8'));
const headers = { authorization: `Bearer ${boot.admin.token}` };

async function api(request, method, path, data) {
  const res = await request.fetch(path, { method, headers, data });
  const json = await res.json();
  expect(res.ok(), `${method} ${path} → ${res.status()} ${JSON.stringify(json).slice(0, 300)}`).toBeTruthy();
  return json;
}

// POS 앱과 같은 손님: 번호를 받기 전 주문은 POS 게스트 고객에 붙는다.
async function posGuestId(request) {
  const email = 'noreply+pos-guest@agilo.com';
  const { customers } = await api(request, 'GET', `/admin/customers?email=${encodeURIComponent(email)}&fields=id&limit=1`);
  if (customers.length) return customers[0].id;
  return (await api(request, 'POST', '/admin/customers', { email })).customer.id;
}

async function pay(request, tender) {
  const { products } = await api(request, 'GET', '/admin/products?q=Croissant&fields=*variants');
  const { draft_order } = await api(request, 'POST', '/admin/draft-orders', {
    region_id: boot.seed.region_id,
    sales_channel_id: boot.seed.sales_channel_id,
    customer_id: await posGuestId(request),
    metadata: { stock_location_id: boot.seed.stock_location_id },
    items: [{ variant_id: products[0].variants[0].id, quantity: 1 }],
  });
  const orderId = draft_order.id;
  const body = { order_type: 'takeaway', register_session_id: boot.seed.register_session_id };
  // POS 는 결제 화면에 들어갈 때 손님 화면 snapshot 을 먼저 만든다 (번호 미확인 상태).
  await api(request, 'POST', `/admin/pos/orders/${orderId}/checkout-snapshot`,
    { register_session_id: boot.seed.register_session_id });
  if (tender === 'cash') {
    await api(request, 'POST', `/admin/pos/orders/${orderId}/tenders`,
      { ...body, provider_id: 'pp_cash_default', input: { received_amount: 32000 } });
  } else {
    const qr = await api(request, 'POST', `/admin/pos/orders/${orderId}/tenders`,
      { ...body, provider_id: 'pp_xendit_qris_default', input: {} });
    expect(qr.test_mode, '시험용 QR 대역이어야 한다').toBe(true);
    const ref = qr.payment_request_id;
    await api(request, 'POST', `/admin/pos/orders/${orderId}/qris-simulate`, { payment_request_id: ref });
    const st = await api(request, 'GET', `/admin/pos/orders/${orderId}/qris-status?payment_request_id=${ref}`);
    expect(st.status).toBe('captured');
  }
  return orderId;
}

// 장부 확인: 방금 결제한 "그 주문"의 적립 거래(reference_id=earn:<주문 id>)가 이 전화 손님 계좌에 있어야 한다.
// 화면 금액만 보면 옛 미확인 주문이 남은 DB 에서 거짓 통과할 수 있다.
async function expectOrderEarnedByPhone(request, orderId, phone) {
  const e164 = `+62${phone.slice(1)}`;
  const { order } = await api(request, 'GET', `/admin/orders/${orderId}?fields=id,customer_id,metadata`);
  const { customer } = await api(request, 'GET', `/admin/customers/${order.customer_id}?fields=id,metadata`);
  let entries = [];
  if (customer.metadata?.phone_e164 === e164) {
    const { store_credit_accounts: accounts } = await api(request, 'GET',
      `/admin/store-credit-accounts?customer_id=${customer.id}`);
    for (const account of accounts) {
      const { transactions } = await api(request, 'GET',
        `/admin/store-credit-accounts/${account.id}/transactions?limit=100`);
      entries.push(...transactions.filter((t) => t.reference_id === `earn:${orderId}`));
    }
  }
  if (entries.length === 1 && Number(entries[0].amount) === 320) return;
  const detail = JSON.stringify({
    order_id: orderId,
    order_on_phone_customer: customer.metadata?.phone_e164 === e164,
    receipt_no: order.metadata?.receipt_no ?? null,
    loyalty_earn: order.metadata?.loyalty_earn ?? null,
    ledger_entries: entries.map((t) => Number(t.amount)),
  });
  const kind = order.metadata?.receipt_no
    ? '[적립 누락 · 원인 미상]'
    : '[제품 결함 후보 M1-1212-K · receipt_no 유실]';
  throw new Error(`${kind} 이 주문의 적립 +320 이 전화 손님 장부에 없음: ${detail}`);
}

// 손님 화면: 번호 입력 → 확인 화면 → Yes → 적립 화면. 확인·적립 화면의 값을 돌려준다.
async function enterPhone(page, phone, shot) {
  await expect(page.getByTestId('keypad-panel')).toBeVisible();
  for (const d of phone.slice(2)) await page.getByTestId(`key-${d}`).click(); // '08' 은 미리 채워짐
  await page.getByTestId('ok-button').click();
  const seen = {};
  const next = page.locator(
    '[data-testid="confirm-yes-button"],[data-testid="continue-button"],[data-testid="agree-button"],[data-testid="earned-panel"]',
  ).first();
  for (let i = 0; i < 5; i += 1) {
    await next.waitFor();
    const id = await next.getAttribute('data-testid');
    await page.waitForTimeout(400);
    await shot(id);
    if (id === 'earned-panel') {
      seen.earned = await page.getByTestId('earned-amount').innerText();
      return seen;
    }
    if (id === 'confirm-yes-button') seen.balance = await page.getByTestId('confirm-balance').innerText();
    await next.click();
    await expect(page.locator(`[data-testid="${id}"]`)).toHaveCount(0);
  }
  throw new Error('적립 화면에 닿지 못함');
}

test('seed 가 적립을 켰다 (1% · floor)', async ({ request }) => {
  const r = await api(request, 'GET', '/admin/pos/loyalty/settings');
  const s = r.settings?.settings ?? r.settings ?? r.current;
  expect(s).toMatchObject({ enabled: true, earn_rate_pct: 1, round_mode: 'floor' });
});

for (const [name, first, second] of [['cash-then-qr', 'cash', 'qr'], ['qr-then-cash', 'qr', 'cash']]) {
  test(`${name}: #1 +Rp 320 → #2 확인 화면 Current balance Rp 320`, async ({ page, request }) => {
    test.setTimeout(150_000);
    const phone = `0813${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`;
    await page.addInitScript((t) => localStorage.setItem('cd_device_token', t), boot.cd.device_token);
    const orders = [];
    const results = [];
    for (const [n, tender] of [[1, first], [2, second]]) {
      orders.push(await pay(request, tender));
      await page.goto('/customer-display-web/');
      results.push(await enterPhone(page, phone, async (id) => {
        if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/${name}-order${n}-${id}.png` });
      }));
      await expectOrderEarnedByPhone(request, orders.at(-1), phone);
    }
    console.log(JSON.stringify({ name, phone_last4: phone.slice(-4), orders, results }));
    expect(results[0].earned).toContain('Rp 320');
    expect(results[1].balance).toBe('Rp 320');
    expect(results[1].earned).toContain('Rp 320');
  });
}
