// M0-1219-A — 상품을 담은 채 길을 끝내면(통과 → 새 길 시작 · 버리기 · 실패로 종료) 앱이 정말 처음 화면으로 돌아가는가.
//   Kyu 12-19 실기: [새 길 시작]을 눌렀는데 장바구니와 손님 화면이 그대로 → 앞 길의 찌꺼기가 다음 길의 정답에 섞인다.
// 실행: npx playwright test -c scripts/__tests__/sim-start-over   (스스로 새 DB 로 한 벌 띄운다)
import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const SHOTS = process.env.SHOT_DIR;
const CONFIG = JSON.parse(fs.readFileSync(new URL('../../../sim/apps/meros-pos-cd/sim.config.json', import.meta.url), 'utf8'));
const LANES = CONFIG.apps.map((a) => a.id);
// 레인마다 "처음 화면" — 설정이 적어 둔 것. 선언이 사라지면 시험할 것이 없으니 빨강이다.
const START = Object.fromEntries((CONFIG.replay.start_over?.start ?? [
  { lane: 'pos', shown: 'product-list', absent: ['cart-pay', 'receipt-card'] }, { lane: 'cd', shown: 'brand-mark', absent: ['order-list'] },
]).map((s) => [s.lane, s]));

const tid = (page, name, value) => page.locator(value === undefined ? `[data-testid-${name}]` : `[data-testid-${name}="${value}"]`);
const lane = (page, id) => page.frameLocator('#frame-' + id);
const card = (page) => lane(page, 'pos').locator('[data-testid^="product-handle_"][data-testid$="_card"]').filter({ hasText: /croissant/i }).first();
const shell = (page, key) => page.evaluate((k) => window.__shell_state__[k], key);
const shot = (page, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png` }) : null);

async function atStart(page) {
  for (const id of LANES) {
    await expect(lane(page, id).getByTestId(START[id].shown).first(), id + ' 처음 화면').toBeVisible({ timeout: 45_000 });
    for (const t of START[id].absent) await expect(lane(page, id).getByTestId(t), `${id} 에 ${t} 가 남음`).toHaveCount(0);
  }
}
// 상품을 담아 손님 화면에 주문이 뜬 데까지 — 결제는 하지 않는다 (Kyu 가 한 그대로).
async function addOne(page) {
  await card(page).click();
  await lane(page, 'pos').getByTestId('product-detail-add-to-cart').click();
  await expect(lane(page, 'pos').getByTestId('cart-pay')).toBeVisible();
  await expect(lane(page, 'cd').getByTestId(START.cd.shown)).toHaveCount(0);
  await page.waitForTimeout(2000);
}
async function approve(page) {
  await tid(page, 'end-path').first().click();
  await expect(tid(page, 'ap-backdrop')).toBeVisible();
  await expect(page.locator('.ap-loading')).toHaveCount(0);
  for (const ok of await page.locator('[data-testid-ap-ex-ok]').all()) await ok.click();
  const saved = page.waitForResponse((r) => r.url().endsWith('/sim/approvals') && r.request().method() === 'POST');
  await tid(page, 'ap-approve').click();
  const reply = await (await saved).json();
  expect(reply.ok, JSON.stringify(reply)).toBe(true);
}
async function bubble(page) {
  await lane(page, 'pos').getByTestId('cart-pay').click({ modifiers: ['Shift'] });
  await tid(page, 'bubble-kind', 'wrong').click();
  await page.locator('#draft-popover').fill('틀림');
  await tid(page, 'bubble-popover-save').click();
}
const ENDS = {
  '통과로 종료 → 새 길 시작': async (page) => { await approve(page); await tid(page, 'new-path').click(); },
  '버리기': async (page) => { await page.locator('.end-btn', { hasText: '버리기' }).click(); },
  '실패로 종료': async (page) => { await bubble(page); await tid(page, 'end-fail').click(); await tid(page, 'fp-save').click(); await expect(tid(page, 'fail-panel')).toHaveCount(0, { timeout: 30_000 }); },
};

test.beforeEach(async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await card(page).waitFor({ timeout: 60_000 });
  await page.waitForTimeout(1500);
});

for (const [name, end] of Object.entries(ENDS)) {
  test(`상품 담고 ${name} → 모든 레인이 처음 화면`, async ({ page }) => {
    await addOne(page);
    const slug = ['pass', 'discard', 'fail'][Object.keys(ENDS).indexOf(name)];
    await shot(page, slug + '-1-walked');
    await end(page);
    await page.waitForTimeout(6000);
    await shot(page, slug + '-2-after');
    await atStart(page);
  });
}
