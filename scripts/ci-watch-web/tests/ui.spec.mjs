// scripts/ci-watch-web/tests/ui.spec.mjs  M2-1129-C
// Playwright — 디자인 전환 왕복 · 유지 · 폰 상세 왕복(버튼·goBack·스와이프) · 스샷
import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const SHOT_DIR = './screenshots';

function shotPath(name) {
  mkdirSync(SHOT_DIR, { recursive: true });
  return `${SHOT_DIR}/${name}.png`;
}

async function waitRender(page) {
  await page.waitForFunction(() => window.CIWatch && document.querySelector('.cw-head') !== null, null, { timeout: 5000 });
}

async function loadFresh(page) {
  await page.goto('/');
  await waitRender(page);
  await page.evaluate(() => { try { localStorage.clear(); } catch {} });
  await page.reload();
  await waitRender(page);
}

test.describe('ci-watch 웹 — 디자인 전환 + 폰 조작감', () => {
  test('새 디자인 기본 + 토글 → 터미널 → 새 (왕복)', async ({ page }) => {
    await loadFresh(page);
    await expect(page.locator('body')).toHaveClass(/cw-design-new/);
    await expect(page.locator('#cw-design-toggle')).toContainText('새');
    await page.locator('#cw-design-toggle').click();
    await expect(page.locator('body')).toHaveClass(/cw-design-terminal/);
    await expect(page.locator('.cw-term-pre')).toBeVisible();
    await expect(page.locator('#cw-design-toggle')).toContainText('터미널');
    await page.locator('#cw-design-toggle').click();
    await expect(page.locator('body')).toHaveClass(/cw-design-new/);
  });

  test('선택 유지 — 터미널 선택 후 새로고침', async ({ page }) => {
    await loadFresh(page);
    await page.locator('#cw-design-toggle').click();
    await expect(page.locator('body')).toHaveClass(/cw-design-terminal/);
    const stored = await page.evaluate(() => localStorage.getItem('cw-design'));
    expect(stored).toBe('terminal');
    await page.reload();
    await waitRender(page);
    await expect(page.locator('body')).toHaveClass(/cw-design-terminal/);
    await expect(page.locator('.cw-term-pre')).toBeVisible();
  });
});

test.describe('데스크톱 스샷', () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 900, '데스크톱 뷰포트에서만');
  test('새 + 터미널', async ({ page }) => {
    await loadFresh(page);
    await page.screenshot({ path: shotPath('desktop-new'), fullPage: true });
    await page.locator('#cw-design-toggle').click();
    await page.waitForTimeout(150);
    await page.screenshot({ path: shotPath('desktop-terminal'), fullPage: true });
  });
});

test.describe('폰 상세 왕복 + 스샷', () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) >= 900, '폰 뷰포트에서만');

  test('새 디자인 — 전체 + 상세 (뒤로 버튼으로 복귀) + 스샷', async ({ page }) => {
    await loadFresh(page);
    await page.screenshot({ path: shotPath('phone-new-full'), fullPage: true });
    await page.locator('.cw-hub-mini-item').first().click();
    await expect(page.locator('.cw-detail-panel')).toBeVisible();
    await expect(page.locator('.cw-ios-back')).toBeVisible();
    await page.waitForTimeout(260);
    await page.screenshot({ path: shotPath('phone-new-detail'), fullPage: true });
    await page.locator('#cw-back-btn').click();
    await page.waitForTimeout(260);
    await expect(page.locator('.cw-detail-panel')).toHaveCount(0);
  });

  test('폰 — page.goBack() 으로도 상세 복귀', async ({ page }) => {
    await loadFresh(page);
    await page.locator('.cw-hub-mini-item').first().click();
    await expect(page.locator('.cw-detail-panel')).toBeVisible();
    await page.goBack();
    await page.waitForTimeout(260);
    await expect(page.locator('.cw-detail-panel')).toHaveCount(0);
  });

  test('폰 — 왼쪽 가장자리 스와이프로 상세 복귀', async ({ page }) => {
    await loadFresh(page);
    await page.locator('.cw-hub-mini-item').first().click();
    await expect(page.locator('.cw-detail-panel')).toBeVisible();
    const bb = await page.locator('.cw-detail-panel').boundingBox();
    const y = (bb?.y ?? 400) + 100;
    await page.evaluate(({ y }) => {
      function dispatch(type, x, yy) {
        const t = new Touch({ identifier: 1, target: document.body, clientX: x, clientY: yy });
        const ev = new TouchEvent(type, {
          touches: type === 'touchend' ? [] : [t],
          targetTouches: type === 'touchend' ? [] : [t],
          changedTouches: [t],
          bubbles: true, cancelable: true,
        });
        document.dispatchEvent(ev);
      }
      dispatch('touchstart', 10, y);
      dispatch('touchend', 200, y);
    }, { y });
    await page.waitForTimeout(260);
    await expect(page.locator('.cw-detail-panel')).toHaveCount(0);
  });

  test('터미널 디자인 — 폰 전체 + 상세 스샷', async ({ page }) => {
    await page.goto('/');
    await waitRender(page);
    await page.evaluate(() => { try { localStorage.setItem('cw-design', 'terminal'); } catch {} });
    await page.reload();
    await waitRender(page);
    await expect(page.locator('body')).toHaveClass(/cw-design-terminal/);
    await page.screenshot({ path: shotPath('phone-terminal-full'), fullPage: true });
    await page.locator('.cw-badge-prog').first().click();
    await expect(page.locator('.cw-detail-panel')).toBeVisible();
    await page.waitForTimeout(260);
    await page.screenshot({ path: shotPath('phone-terminal-detail'), fullPage: true });
  });
});
