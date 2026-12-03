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

// R-β2 테스트 유틸 — iframe 없이 sim:ui 메시지로 step 주입. onUi 가 state.steps 로 push.
//   M1-1203-T · plans/sim-action-map-20261203.md §5.2 (색 4단계) · §5.3 (안 가본 길).
async function injectStep(page, { app, testid, screen, kind = 'click', value = null, name = '' }) {
  await page.evaluate(({ app, testid, screen, kind, value, name }) => {
    window.postMessage({
      type: 'sim:ui',
      app, testid, screen, kind, value, name,
      selector: '[data-testid="' + testid + '"]',
      t: Date.now(),
    }, '*');
  }, { app, testid, screen, kind, value, name });
}

// M1-1203-T · 초록 · ✓<step#>: 자유 모드에서 sell-top-bar 누르면 1.1 Choose Sell 액션 walked.
test('M1-1203-T walked — 자유 모드 클릭 시 액션 초록 + ✓<step#>', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);
  await expect(page.locator('[data-testid-map-action-badge="1.1"]')).toHaveText('○');
  await injectStep(page, { app: 'pos', testid: 'sell-top-bar', screen: 'POS · Sell' });
  await expect(page.locator('[data-testid-map-action="1.1"]'))
    .toHaveAttribute('data-action-color', 'walked');
  await expect(page.locator('[data-testid-map-action-badge="1.1"]'))
    .toHaveAttribute('data-badge-kind', 'walked');
  await expect(page.locator('[data-testid-map-action-badge="1.1"]')).toHaveText('✓1');
  await expect(page.locator('[data-testid-map-screen-unvisited="1"]')).toHaveCount(0);
});

// M1-1203-T · 복수 step#: 같은 액션 두 번 밟으면 ✓1 ✓2 복수 표기.
test('M1-1203-T walked-multi — 같은 액션 두 번 밟으면 ✓1 ✓2', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);
  await injectStep(page, { app: 'pos', testid: 'sell-top-bar', screen: 'POS · Sell' });
  await injectStep(page, { app: 'pos', testid: 'sell-top-bar', screen: 'POS · Sell' });
  await expect(page.locator('[data-testid-map-action-badge="1.1"]')).toHaveText(/✓1\s+✓2/);
});

// M1-1203-T · 빨강 · 미매핑: 지도에도 non_action_testids 에도 없는 testid → 맵 아래 빨강 섹션.
test('M1-1203-T unmapped — 미매핑 testid 누름 → 맵 아래 빨강 섹션', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);
  await expect(page.locator('[data-testid-map-unmapped]')).toHaveCount(0);
  await injectStep(page, { app: 'pos', testid: 'unknown-ghost-button-xyz', screen: 'POS · Sell' });
  const section = page.locator('[data-testid-map-unmapped="section"]');
  await expect(section).toBeVisible();
  await expect(section).toHaveAttribute('data-unmapped-count', '1');
  await expect(page.locator('[data-testid-map-unmapped-row="pos:unknown-ghost-button-xyz"]'))
    .toBeVisible();
});

// M1-1203-T · non_action_testids 는 미매핑 아님: pos.initial 의 meros-logo-wordmark (ambient 로고).
test('M1-1203-T non-action-ignored — non_action_testids 는 미매핑 아님', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);
  await injectStep(page, { app: 'pos', testid: 'meros-logo-wordmark', screen: 'POS · Initial' });
  await expect(page.locator('[data-testid-map-unmapped]')).toHaveCount(0);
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
