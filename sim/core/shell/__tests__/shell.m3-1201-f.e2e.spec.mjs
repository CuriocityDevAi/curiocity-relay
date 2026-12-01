// sim/core/shell/__tests__/shell.m3-1201-f.e2e.spec.mjs
// M3-1201-F R2 — 지도 칸 한국어 라벨 · "경로 지도" → "시나리오"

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

// R2-1: 지도 칩 보이는 글자에 영문 약자(^[A-Z][A-Z0-9_-]+$ 패턴) 없음
test('R2-map-ko — 지도 칩 보이는 텍스트에 영문 약자 0개', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);

  await expect(page.locator('section.map-wrap')).toBeVisible({ timeout: 10_000 });

  const chips = page.locator('[data-testid-map-chip^="chip-"]');
  const count = await chips.count();
  expect(count, '지도 칩이 1개 이상 있어야 함').toBeGreaterThan(0);

  const abbrevPattern = /^[A-Z][A-Z0-9_-]+$/;
  for (let i = 0; i < count; i++) {
    const text = (await chips.nth(i).textContent() ?? '').trim();
    expect(
      abbrevPattern.test(text),
      `칩 ${i} 텍스트 "${text}" 가 영문 약자 패턴과 일치함`
    ).toBe(false);
  }
});

// R2-2: 지도 제목이 "시나리오"
test('R2-map-title — 지도 제목이 "시나리오"', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);

  await expect(page.locator('.map-title')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('.map-title')).toHaveText('시나리오');
});

// R2-3: data-cell 속성에 원문 식별자 보존
test('R2-data-cell — 칩 data-cell 속성에 원문 식별자 존재', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);

  await expect(page.locator('section.map-wrap')).toBeVisible({ timeout: 10_000 });

  const firstChip = page.locator('[data-testid-map-chip="chip-0"]');
  await expect(firstChip).toBeVisible({ timeout: 5_000 });

  const dataCellVal = await firstChip.getAttribute('data-cell');
  expect(dataCellVal, 'chip-0 의 data-cell 속성이 비어있음').toBeTruthy();
});
