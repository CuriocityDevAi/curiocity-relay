// scripts/ci-watch-web/tests/ui.spec.mjs  M2-1129-G
// Playwright — TUI 기본 · 3종 디자인 순환 · 선택 유지 · 폰 상세 왕복(버튼·goBack·스와이프) · 스샷
import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';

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
  test('TUI 기본 + 3종 토글 순환 (tui→new→요약→tui)', async ({ page }) => {
    await loadFresh(page);
    // 기본: TUI
    await expect(page.locator('body')).toHaveClass(/cw-design-tui/);
    await expect(page.locator('#cw-design-toggle')).toContainText('터미널');
    // 1번 클릭 → 새(카드)
    await page.locator('#cw-design-toggle').click();
    await expect(page.locator('body')).toHaveClass(/cw-design-new/);
    await expect(page.locator('#cw-design-toggle')).toContainText('새');
    // 2번 클릭 → 요약(기존 터미널 텍스트)
    await page.locator('#cw-design-toggle').click();
    await expect(page.locator('body')).toHaveClass(/cw-design-terminal/);
    await expect(page.locator('.cw-term-pre')).toBeVisible();
    await expect(page.locator('#cw-design-toggle')).toContainText('요약');
    // 3번 클릭 → TUI 복귀
    await page.locator('#cw-design-toggle').click();
    await expect(page.locator('body')).toHaveClass(/cw-design-tui/);
  });

  test('선택 유지 — 요약 선택 후 새로고침', async ({ page }) => {
    await loadFresh(page);
    await page.locator('#cw-design-toggle').click(); // tui → new
    await page.locator('#cw-design-toggle').click(); // new → summary
    await expect(page.locator('body')).toHaveClass(/cw-design-terminal/);
    const stored = await page.evaluate(() => localStorage.getItem('cw-design'));
    expect(stored).toBe('summary');
    await page.reload();
    await waitRender(page);
    await expect(page.locator('body')).toHaveClass(/cw-design-terminal/);
    await expect(page.locator('.cw-term-pre')).toBeVisible();
  });

  test('localStorage 하위 호환 — terminal 값 → 요약으로 로드', async ({ page }) => {
    await page.goto('/');
    await waitRender(page);
    await page.evaluate(() => { try { localStorage.setItem('cw-design', 'terminal'); } catch {} });
    await page.reload();
    await waitRender(page);
    await expect(page.locator('body')).toHaveClass(/cw-design-terminal/);
    await expect(page.locator('.cw-term-pre')).toBeVisible();
  });
});

test.describe('데스크톱 스샷', () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 900, '데스크톱 뷰포트에서만');
  test('TUI + 새 + 요약', async ({ page }) => {
    await loadFresh(page);
    await page.screenshot({ path: shotPath('desktop-tui'), fullPage: true });
    await page.locator('#cw-design-toggle').click(); // → new
    await page.waitForTimeout(150);
    await page.screenshot({ path: shotPath('desktop-new'), fullPage: true });
    await page.locator('#cw-design-toggle').click(); // → summary
    await page.waitForTimeout(150);
    await page.screenshot({ path: shotPath('desktop-terminal'), fullPage: true });
  });
});

test.describe('폰 상세 왕복 + 스샷', () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) >= 900, '폰 뷰포트에서만');

  async function switchToNew(page) {
    await page.locator('#cw-design-toggle').click(); // tui → new
    await page.waitForTimeout(100);
  }

  test('새 디자인 — 전체 + 상세 (뒤로 버튼으로 복귀) + 스샷', async ({ page }) => {
    await loadFresh(page);
    await switchToNew(page);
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
    await switchToNew(page);
    await page.locator('.cw-hub-mini-item').first().click();
    await expect(page.locator('.cw-detail-panel')).toBeVisible();
    await page.goBack();
    await page.waitForTimeout(260);
    await expect(page.locator('.cw-detail-panel')).toHaveCount(0);
  });

  test('폰 — 왼쪽 가장자리 스와이프로 상세 복귀', async ({ page }) => {
    await loadFresh(page);
    await switchToNew(page);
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

  test('TUI 디자인 — 폰 스샷 (SSE 프레임 수신 대기)', async ({ page }) => {
    await loadFresh(page);
    // 기본이 TUI — SSE 프레임 수신 대기
    await page.waitForFunction(
      () => { const p = document.getElementById('cw-tui-pre'); return p && p.textContent !== '로딩 중…'; },
      null, { timeout: 5000 },
    );
    await page.screenshot({ path: shotPath('phone-tui-full'), fullPage: true });
  });

  test('요약 디자인 — 폰 전체 + 상세 스샷', async ({ page }) => {
    await page.goto('/');
    await waitRender(page);
    await page.evaluate(() => { try { localStorage.setItem('cw-design', 'summary'); } catch {} });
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
