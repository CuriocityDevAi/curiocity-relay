// M3-1213-G — 시험용 승인 3개를 만드는 걸음: 현금 · QRIS+번호 · 손님 찾기. 설계심 셸에서 사람처럼 누르고 [통과로 종료] → [승인].
import { expect } from '@playwright/test';
import fs from 'node:fs';

const tid = (page, name) => page.locator(`[data-testid-${name}]`);
export const GUEST = JSON.parse(fs.readFileSync(new URL('../../../sim/apps/meros-pos-cd/sim.config.json', import.meta.url), 'utf8')).replay.fixtures.test_customer;

async function addCroissant(pos, { byName } = {}) {
  const card = pos.locator('[data-testid^="product-handle_"][data-testid$="_card"]').filter({ hasText: /croissant/i }).first();
  await (byName ? card.getByText(/croissant/i).first() : card).click();
  await pos.getByTestId('product-detail-add-to-cart').click();
}
async function payExact(pos) {
  await pos.getByTestId('cart-pay').click();
  await pos.getByTestId('checkout-pay-cash').click();
  await pos.getByTestId('cash-quick-exact').click();
  await pos.getByTestId('cash-process').click();
  await expect(pos.getByTestId('receipt-card')).toBeVisible();
}

export const WALKS = {
  async cash(page, { pos }) {
    await addCroissant(pos);
    await pos.getByTestId('cart-pay').click();
    await pos.getByTestId('checkout-pay-cash').click();
    await pos.getByTestId('cash-other-amount').click();
    for (const k of ['5', '00', '00']) await pos.getByTestId('numpad-key-' + k).click();
    await expect(pos.getByTestId('cash-received-amount')).toContainText(/50[.,]000/);
    await page.waitForTimeout(1500); // 사람처럼 거스름돈을 보고 누른다 — 바로 누르면 설계심이 그 값을 읽지 못해 정답지에 안 남는다
    await pos.getByTestId('cash-process').click();
    await expect(pos.getByTestId('receipt-card')).toBeVisible();
  },
  // 사진이 아니라 이름을 누른 길 — 기록에는 상품 카드로 남는다.
  async cashByName(page, { pos }) {
    await addCroissant(pos, { byName: true });
    await payExact(pos);
  },
  // 전에 온 손님: 시드에 심어 둔 손님의 번호를 손님 화면에 넣는다.
  returning: (page, screens) => WALKS.qrisPhone(page, screens, '12' + GUEST.phone_tail),
  async qrisPhone(page, { pos, cd }, digits = '12' + String(Math.floor(Math.random() * 1e8)).padStart(8, '0')) {
    await addCroissant(pos);
    await pos.getByTestId('cart-pay').click();
    await pos.getByTestId('checkout-pay-qris').click();
    await pos.getByTestId('qris-generate-btn').click();
    await expect(cd.getByTestId('qris-amount')).toBeVisible();
    await page.waitForTimeout(3500);
    await cd.getByTestId('qris-enter-phone-button').click();
    for (const d of digits) await cd.getByTestId('key-' + d).click();
    await cd.getByTestId('ok-button').click();
    // 처음 온 손님은 [계속] · 전에 온 손님은 "Is this you?" 에서 [네]
    const seen = cd.getByTestId('continue-button').or(cd.getByTestId('confirm-yes-button')).first();
    await seen.click();
    await page.waitForTimeout(1500);
    await pos.getByTestId('qris-simulate-btn').click();
    await expect(pos.getByTestId('receipt-card')).toBeVisible();
    if (digits.slice(2) !== GUEST.phone_tail) await cd.getByTestId('confirm-yes-button').click();
    await expect(cd.getByTestId('earned-panel')).toBeVisible();
  },
  async lookup(page, { pos }) {
    await addCroissant(pos);
    // 이름표는 fork #357 부터 있다 — 글자로 찾아야 앞뒤 버전 모두에서 걸을 수 있다.
    await pos.getByText('Add Customer', { exact: true }).click();
    await pos.getByPlaceholder('Search customers...').pressSequentially(GUEST.phone_tail, { delay: 60 });
    await pos.getByText(GUEST.name, { exact: true }).first().click();
    await pos.getByText('Select Customer', { exact: true }).click();
    await page.waitForTimeout(1500); // 장바구니에 손님 이름이 뜬 것을 보고 넘어간다
    await payExact(pos);
  },
};

export async function walkAndApprove(page, url, how, { shot } = {}) {
  await page.goto(url + '/');
  const pos = page.frameLocator('#frame-pos'), cd = page.frameLocator('#frame-cd');
  await pos.locator('[data-testid^="product-handle_"][data-testid$="_card"]').first().waitFor({ timeout: 60_000 });
  await page.waitForTimeout(3000);
  await WALKS[how](page, { pos, cd });
  await page.waitForTimeout(4500);
  const steps = await page.evaluate(() => JSON.parse(JSON.stringify(window.__shell_state__.steps)));
  await tid(page, 'end-path').first().click();
  await expect(tid(page, 'ap-backdrop')).toBeVisible();
  await expect(page.locator('.ap-loading')).toHaveCount(0);
  const asked = await tid(page, 'ap-ex').allInnerTexts();
  for (const ok of await page.locator('[data-testid-ap-ex-ok]').all()) await ok.click();
  const saved = page.waitForResponse((r) => r.url().endsWith('/sim/approvals') && r.request().method() === 'POST');
  await tid(page, 'ap-approve').click();
  const reply = await (await saved).json();
  if (shot) await page.screenshot({ path: shot });
  return { asked, reply, steps };
}
