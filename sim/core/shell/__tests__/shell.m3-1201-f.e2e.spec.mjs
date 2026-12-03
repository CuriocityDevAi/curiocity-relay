// sim/core/shell/__tests__/shell.m3-1201-f.e2e.spec.mjs
// M3-1201-F R2 / M1-1203-R R-β1 — 액션 지도(화면 박스 + 액션 줄) 렌더 어설션.

import { test, expect } from '@playwright/test';

async function waitShellReady(page) {
  await expect(page.locator('#root header.hdr')).toBeVisible({ timeout: 20_000 });
  await page.waitForFunction(() => window.__shell_state__?.config != null, null, { timeout: 15_000 });
  await page.waitForFunction(
    () => Object.keys(window.__shell_state__?.device ?? {}).length > 0,
    null,
    { timeout: 15_000 }
  );
}

test('R-β1 map-title — 지도 제목이 "시나리오"', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);
  await expect(page.locator('.map-title')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('.map-title')).toHaveText('시나리오');
});

test('R-β1 lanes — POS · 손님 화면 레인 2개', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);
  await expect(page.locator('section.map-wrap')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('[data-testid-map-lane="pos"]')).toBeVisible();
  await expect(page.locator('[data-testid-map-lane="cd"]')).toBeVisible();
});

test('R-β1 screen-box — 화면 박스 1개 이상 · 박스 머리 "<번호> <이름>"', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);
  const boxes = page.locator('[data-testid-map-screen]');
  const count = await boxes.count();
  expect(count, '화면 박스가 1개 이상이어야 함').toBeGreaterThan(0);
  // 첫 박스 머리에 번호 + 이름이 모두 보인다.
  await expect(page.locator('[data-testid-map-screen="1"] .map-screen-num')).toHaveText(/^1\s*$/);
  await expect(page.locator('[data-testid-map-screen="1"] .map-screen-name')).toHaveText(/\S+/);
});

test('R-β1 action-line — 액션 줄 3단 들여쓰기 (depth 1=16px, depth 2=32px)', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);
  // 1.1 Choose Sell — depth 1
  const a11 = page.locator('[data-testid-map-action="1.1"]');
  await expect(a11).toBeVisible();
  const p11 = await a11.evaluate((el) => el.style.paddingLeft);
  expect(p11, '최상위 액션은 16px 왼쪽 들여쓰기').toBe('16px');
  // 3.3.1 Adjust product count — depth 2 (자식)
  const a331 = page.locator('[data-testid-map-action="3.3.1"]');
  await expect(a331).toBeVisible();
  const p331 = await a331.evaluate((el) => el.style.paddingLeft);
  expect(p331, '자식 액션은 32px 왼쪽 들여쓰기').toBe('32px');
});

test('R-β1 goes_to — goes_to 가 다음 화면 번호(→ N) 로 보인다', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);
  // 1.1 Choose Sell → pos.sell(번호 2)
  const a11 = page.locator('[data-testid-map-action="1.1"]');
  await expect(a11.locator('.map-action-arrow')).toHaveText(/→\s*2/);
  // 3.5 Checkout → pos.checkout(번호 4)
  const a35 = page.locator('[data-testid-map-action="3.5"]');
  await expect(a35.locator('.map-action-arrow')).toHaveText(/→\s*4/);
});

test('R-β1 toggle-removed — 단계/화면 토글(data-testid-map-mode) 0개', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);
  const toggle = page.locator('[data-testid-map-mode]');
  await expect.poll(() => toggle.count()).toBe(0);
});
