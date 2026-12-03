// sim/core/shell/__tests__/shell.m3-1201-f.e2e.spec.mjs
// M3-1201-F R2 / M1-1203-R R-β1 / M1-1203-T R-β2 — 액션 지도 렌더 어설션 (앱 무관 · A4).
//   앱 step 주입 어설션(walked · unmapped · scenario) 은
//   sim/apps/<어댑터>/__tests__/shell/shell.m1-1203-t.e2e.spec.mjs 로.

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

test('R-β1 lanes — 레인 2개 (매니페스트 기준)', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);
  await expect(page.locator('section.map-wrap')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('[data-testid-map-lane]')).toHaveCount(2);
});

test('R-β1 screen-box — 화면 박스 1개 이상 · 박스 머리 "<번호> <이름>"', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);
  const boxes = page.locator('[data-testid-map-screen]');
  const count = await boxes.count();
  expect(count, '화면 박스가 1개 이상이어야 함').toBeGreaterThan(0);
  await expect(page.locator('[data-testid-map-screen="1"] .map-screen-num')).toHaveText(/^1\s*$/);
  await expect(page.locator('[data-testid-map-screen="1"] .map-screen-name')).toHaveText(/\S+/);
});

test('R-β1 action-line — 액션 줄 3단 들여쓰기 (depth 1=16px, depth 2=32px)', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);
  const a11 = page.locator('[data-testid-map-action="1.1"]');
  await expect(a11).toBeVisible();
  const p11 = await a11.evaluate((el) => el.style.paddingLeft);
  expect(p11, '최상위 액션은 16px 왼쪽 들여쓰기').toBe('16px');
  const a331 = page.locator('[data-testid-map-action="3.3.1"]');
  await expect(a331).toBeVisible();
  const p331 = await a331.evaluate((el) => el.style.paddingLeft);
  expect(p331, '자식 액션은 32px 왼쪽 들여쓰기').toBe('32px');
});

test('R-β1 goes_to — goes_to 가 다음 화면 번호(→ N) 로 보인다', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);
  const a11 = page.locator('[data-testid-map-action="1.1"]');
  await expect(a11.locator('.map-action-arrow')).toHaveText(/→\s*2/);
  const a35 = page.locator('[data-testid-map-action="3.5"]');
  await expect(a35.locator('.map-action-arrow')).toHaveText(/→\s*4/);
});

test('R-β1 toggle-removed — 단계/화면 토글(data-testid-map-mode) 0개', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);
  const toggle = page.locator('[data-testid-map-mode]');
  await expect.poll(() => toggle.count()).toBe(0);
});

// R-β2 어설션 (앱 무관 · 렌더만): 초기 상태 모든 액션에 ○ 뱃지.
test('R-β2 initial — 초기 상태 1.1 액션 ○ · 화면 1 머리 ○', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);
  const b11 = page.locator('[data-testid-map-action-badge="1.1"]');
  await expect(b11).toHaveAttribute('data-badge-kind', 'unvisited');
  await expect(b11).toHaveText('○');
  await expect(page.locator('[data-testid-map-screen-unvisited="1"]')).toBeVisible();
});

// R-β2 어설션 (앱 무관 · 렌더만): 시나리오 모드 "변환 전" 안내.
test('R-β2 scenario-notice — 시나리오 모드 전환 시 "변환 전" 안내', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);
  await page.locator('[data-testid-test-mode="scenario"]').click();
  await expect(page.locator('[data-testid-map-scenario-notice="pre-convert"]')).toBeVisible();
  await expect(page.locator('[data-testid-map-action-badge][data-badge-kind="expected"]')).toHaveCount(0);
});
