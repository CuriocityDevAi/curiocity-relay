// sim/apps/meros-pos-cd/__tests__/shell/shell.m3-1203-p.e2e.spec.mjs
// M3-1203-P — CD 자동 최신 빌드 배지 어설션
//
// 사전: sim-build-fork.mjs 가 실행된 뒤 (SIM_CD_DIST 주입) 셸 기동.
//   node scripts/sim-build-fork.mjs meros-pos-cd --port $PORT
//   node sim/core/build/serve.mjs &

import { test, expect } from '@playwright/test';

async function waitShellReady(page) {
  await expect(page.locator('#root header.hdr')).toBeVisible({ timeout: 20_000 });
  await page.waitForFunction(() => window.__shell_state__?.config != null, null, { timeout: 15_000 });
}

// A: CD 빌드 배지가 헤더에 나타나며 "CD storeport@<sha7>" 형식인지 확인.
test('A-cd-build-badge — 헤더에 CD storeport@<sha7> 배지 표시', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);

  const badge = page.locator('[data-testid="shell-build-badge-cd"]');
  await expect(badge).toBeVisible({ timeout: 10_000 });

  const text = await badge.innerText();
  expect(text, 'CD 배지 텍스트가 "손님 화면 storeport@" 로 시작해야 함').toMatch(/^손님 화면 storeport@[0-9a-f]{7}/);

  const stale = await badge.getAttribute('data-stale');
  expect(stale, 'CD 배지가 stale=false 여야 함').toBe('false');
});

// B: POS 빌드 배지도 여전히 "POS fork@<sha7>" 형식인지 확인 (회귀 방지).
test('B-pos-build-badge — POS 배지는 여전히 POS fork@<sha7>', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);

  const badge = page.locator('[data-testid="shell-build-badge-pos"]');
  await expect(badge).toBeVisible({ timeout: 10_000 });

  const text = await badge.innerText();
  expect(text, 'POS 배지 텍스트가 "POS fork@" 로 시작해야 함').toMatch(/^POS fork@[0-9a-f]{7}/i);
});

// C: build_sources 에 cd 레인이 선언되어 있는지 config 에서 확인.
test('C-build-sources-cd — config.build_sources.cd 선언 확인', async ({ page }) => {
  await page.goto('/');
  await waitShellReady(page);

  const cfg = await page.evaluate(() => window.__shell_state__?.config);
  expect(cfg?.build_sources?.cd, 'build_sources.cd 가 없음').toBeTruthy();
  expect(cfg.build_sources.cd.badge_label, 'cd badge_label 이 storeport 가 아님').toBe('storeport');
  expect(cfg.build_sources.cd.ref, 'cd ref 가 origin/main 이 아님').toBe('origin/main');
});
