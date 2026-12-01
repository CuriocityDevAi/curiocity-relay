// sim/core/shell/__tests__/shell.m1-1201-f.e2e.spec.mjs
// M1-1201-F R0.5 — 자동 스펙 없던 항목 E · F 추가
// E: [화면 전체] 클릭 → sel 에 kind='screen' 아이템이 추가되는지
// F: 제안 키 2 상태에서 키 1 로 뒤로 갈 수 있는지 (propVer 역방향 전환)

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

// E: [화면 전체] 버튼 클릭 → sel 에 kind='screen' 추가
test('E-screen-select — [화면 전체] 클릭 → sel 에 kind=screen 아이템 추가', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);

  // 초기 sel 비어 있음 확인
  const initSel = await page.evaluate(() => window.__shell_state__?.sel ?? []);
  const hadScreen = initSel.some((x) => x.kind === 'screen' && x.app === 'pos');

  // POS [화면 전체] 버튼 (id="btn-screen-pos")
  const btn = page.locator('#btn-screen-pos');
  await expect(btn).toBeVisible({ timeout: 5_000 });
  await btn.click();

  // sel 에 kind='screen' 아이템이 들어와야 함
  await page.waitForFunction(
    () => (window.__shell_state__?.sel ?? []).some((x) => x.kind === 'screen'),
    null,
    { timeout: 3_000 }
  );

  const sel = await page.evaluate(() => window.__shell_state__?.sel ?? []);
  const screenItem = sel.find((x) => x.kind === 'screen' && x.app === 'pos');
  expect(screenItem, 'sel 에 kind=screen, app=pos 아이템이 없음').toBeTruthy();
  expect(screenItem.testid).toBe('(screen)');

  // 한 번 더 클릭하면 토글(제거)되어야 함
  await btn.click();
  await page.waitForTimeout(300);
  const selAfter = await page.evaluate(() => window.__shell_state__?.sel ?? []);
  const stillScreen = selAfter.some((x) => x.kind === 'screen' && x.app === 'pos');
  expect(stillScreen, '[화면 전체] 두 번 클릭 후 토글 제거 안 됨').toBe(hadScreen);
});

// F: 제안 키 2 상태에서 키 1 로 역방향 전환 가능
test('F-prop-ver-back — 키 2 상태에서 키 1 로 뒤로 전환 가능 (propVer 역방향)', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);
  await page.waitForFunction(
    () => Array.isArray(window.__shell_state__?.proposals),
    null,
    { timeout: 10_000 }
  ).catch(() => {});

  const propCount = await page.evaluate(() => window.__shell_state__?.proposals?.length ?? 0);
  if (propCount < 2) {
    test.skip(true, `제안 ${propCount}개 — 키 2 가 없어 건너뜀 (제안 2개 이상 필요)`);
    return;
  }

  // 키 2 → propVer 2
  await page.locator('#root').click({ position: { x: 10, y: 10 } });
  await page.keyboard.press('2');
  await page.waitForFunction(
    () => window.__shell_state__?.propVer === 2,
    null,
    { timeout: 5_000 }
  );
  const ver2 = await page.evaluate(() => window.__shell_state__?.propVer);
  expect(ver2, '키 2 후 propVer 가 2 여야 함').toBe(2);

  // 키 1 → propVer 1 (역방향 · 최신 강제 아님)
  await page.keyboard.press('1');
  await page.waitForFunction(
    () => window.__shell_state__?.propVer === 1,
    null,
    { timeout: 5_000 }
  );
  const ver1 = await page.evaluate(() => window.__shell_state__?.propVer);
  expect(ver1, '키 1 후 propVer 가 1 여야 함 — 역방향 전환 가능').toBe(1);
});
