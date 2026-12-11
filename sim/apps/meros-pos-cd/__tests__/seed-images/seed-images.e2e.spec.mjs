// M0-1212-A — POS Sell 화면의 시험 상품 사진 4개가 실제로 로드된다 (naturalWidth > 0).
// 사전: sim-boot-storeport.sh(fallback_seed) + assemble + serve.mjs 가 SIM_PORT 에 떠 있어야 한다.
import { test, expect } from '@playwright/test';

const TITLES = ['Americano', 'Croissant', 'Club Sandwich', 'Air Mineral'];

test('Sell 상품 이미지 4개 naturalWidth > 0', async ({ page }) => {
  await page.goto('/pos/');
  for (const t of TITLES) await expect(page.getByText(t, { exact: true }).first()).toBeVisible();
  const imgs = page.locator('img[src^="data:image/svg+xml"]');
  await expect(imgs).toHaveCount(4);
  await page.waitForFunction(
    () => [...document.images].filter((i) => i.src.startsWith('data:image/svg+xml')).every((i) => i.complete && i.naturalWidth > 0),
    null, { timeout: 15_000 },
  );
  const widths = await page.evaluate(() => [...document.images].map((i) => i.naturalWidth));
  expect(widths.filter((w) => w > 0).length).toBe(4);
});
