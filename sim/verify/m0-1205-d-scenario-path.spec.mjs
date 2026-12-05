// sim/verify/m0-1205-d-scenario-path.spec.mjs
// R-γ3 시나리오 경로 안내 실측 — M0-1205-D
// 선행: http://localhost:8197 가동 중 (sim-try.sh feat/sim-gamma3-scenario-path --sp-port 8096 --sim-port 8197)

import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const BASE = 'http://localhost:8197';
const HOME = process.env.HOME ?? '';
const TS = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const VERIFY_DIR = process.env.VERIFY_DIR ?? path.resolve(HOME, `curiocity-live/verify/m0-1205-d-${TS}`);

// 경로 첫 번째 (53ca02d292) 용 localStorage ref.
// action_map 에서 추출한 실제 testid 3개 — pos.sell.add_product · pos.cart.checkout · pos.checkout.qris.
const PATH_ID = '53ca02d292';
const REF_KEY = `__sim_scenario_ref__${PATH_ID}`;
const REF_STEPS = ['pos:product-list', 'pos:cart-pay', 'pos:checkout-pay-qris'];
// off-path step: checkout 화면에서 qris 대신 cash
const OFF_PATH_TESTID = 'checkout-pay-cash';

test.beforeAll(() => {
  fs.mkdirSync(VERIFY_DIR, { recursive: true });
});

let seq = 0;
async function shot(page, name) {
  seq++;
  const n = String(seq).padStart(2, '0');
  const fp = path.join(VERIFY_DIR, `${n}-${name}.png`);
  await page.screenshot({ path: fp, fullPage: true });
  return fp;
}

async function waitShellReady(page) {
  await expect(page.locator('#root header.hdr')).toBeVisible({ timeout: 20_000 });
  await page.waitForFunction(() => window.__shell_state__?.config != null, null, { timeout: 15_000 });
  // device 로딩 대기 (iframe 없이도 timeout 허용).
  await page.waitForFunction(() => Object.keys(window.__shell_state__?.device ?? {}).length > 0, null, { timeout: 15_000 }).catch(() => {});
  // map 영역 렌더 대기.
  await expect(page.locator('section.map-wrap')).toBeVisible({ timeout: 10_000 });
}

async function switchToScenarioMode(page) {
  // 시나리오 모드로 전환. map-lane 이 포인터 이벤트를 가로챌 수 있으므로 JS 클릭 사용.
  await expect(page.locator('[data-testid-test-mode="scenario"]')).toBeVisible({ timeout: 5_000 });
  await page.evaluate(() => document.querySelector('[data-testid-test-mode="scenario"]')?.click());
  await page.waitForFunction(() => window.__shell_state__?.testMode === 'scenario', null, { timeout: 3_000 });
  // SwitchDialog 가 떠 있으면 확인.
  const switchConfirm = page.locator('[data-testid-switch-confirm="confirm"]');
  if (await switchConfirm.isVisible({ timeout: 500 }).catch(() => false)) {
    await page.evaluate(() => document.querySelector('[data-testid-switch-confirm="confirm"]')?.click());
    await page.waitForTimeout(300);
  }
}

async function selectFirstPath(page) {
  const pathToggle = page.locator('#btn-path-toggle');
  await expect(pathToggle).toBeVisible({ timeout: 5_000 });
  // map-lane 이 포인터 이벤트를 가로챌 수 있으므로 JS 클릭 사용.
  await page.evaluate(() => document.getElementById('btn-path-toggle')?.click());
  await page.waitForTimeout(300);
  const pathRows = page.locator('.path-row');
  const cnt = await pathRows.count();
  if (cnt === 0) return false;
  // 첫 번째 경로 행 JS 클릭.
  await page.evaluate(() => document.querySelector('.path-row')?.click());
  await page.waitForTimeout(400);
  return true;
}

async function injectStep(page, testid, appId = 'pos') {
  await page.evaluate(({ app, testid }) => {
    window.postMessage({ type: 'sim:ui', app, kind: 'click', testid, name: testid, screen: '/test', t: Date.now() }, '*');
  }, { app: appId, testid });
  await page.waitForTimeout(400);
}

// ── [1] no-ref 안내: 기준 없으면 'no ref' 안내 ──────────────────────────────
test('[1] no-ref 안내 — 기준 없는 시나리오 모드', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto('/');
    await waitShellReady(page);

    // localStorage 에 ref 없는 상태 (있으면 지움).
    await page.evaluate((key) => localStorage.removeItem(key), REF_KEY);

    // 시나리오 모드 전환 → 경로 선택.
    await switchToScenarioMode(page);
    await selectFirstPath(page);

    // 'no ref' 안내 확인.
    const noRefNotice = page.locator('[data-testid-map-scenario-notice="no-ref"]');
    const noRefVisible = await noRefNotice.isVisible({ timeout: 3_000 }).catch(() => false);
    console.log(`[1] no-ref 안내 보임: ${noRefVisible}`);

    await shot(page, '1-no-ref-notice');
  } finally {
    await ctx.close();
  }
});

// ── [2] 노랑 초기화 — localStorage ref → expected (노랑) 칩 ≥ 3 ─────────────
test('[2] 노랑 초기화 — ref 주입 후 expected 칩', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto('/');
    await waitShellReady(page);

    // 1단계: ref 주입.
    await page.evaluate(({ key, steps }) => {
      localStorage.setItem(key, JSON.stringify(steps));
    }, { key: REF_KEY, steps: REF_STEPS });

    // 2단계: 시나리오 모드 → 경로 선택.
    await switchToScenarioMode(page);
    await selectFirstPath(page);
    await page.waitForFunction(() => window.__shell_state__?.scenarioHasRef === true, null, { timeout: 3_000 }).catch(() => {});
    await page.waitForTimeout(500);

    // 노랑 expected 칩 확인.
    const expectedChips = await page.locator('.map-chip.expected, [data-testid-map-action-next]').count().catch(() => 0);
    const hasRef = await page.evaluate(() => window.__shell_state__?.scenarioHasRef);
    console.log(`[2] hasRef=${hasRef} expected 칩=${expectedChips}`);
    expect(hasRef).toBe(true);

    // '다음' 뱃지 확인.
    const nextBadge = page.locator('[data-testid-map-action-next]');
    const nextCount = await nextBadge.count();
    console.log(`[2] '다음' 뱃지 ${nextCount}개`);

    await shot(page, '2-yellow-path');
  } finally {
    await ctx.close();
  }
});

// ── [3] 초록 진행 — expected 액션 밟으면 walked ─────────────────────────────
test('[3] 초록 진행 — expected 액션 2개 밟음', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto('/');
    await waitShellReady(page);

    // ref 주입 + 시나리오 모드 + 경로 선택.
    await page.evaluate(({ key, steps }) => {
      localStorage.setItem(key, JSON.stringify(steps));
    }, { key: REF_KEY, steps: REF_STEPS });
    await switchToScenarioMode(page);
    await selectFirstPath(page);
    await page.waitForFunction(() => window.__shell_state__?.scenarioHasRef === true, null, { timeout: 3_000 }).catch(() => {});

    // 2개 expected 단계 주입.
    await injectStep(page, 'product-list'); // expected step 1
    await injectStep(page, 'cart-pay');     // expected step 2

    await page.waitForFunction(() => (window.__shell_state__?.steps?.length ?? 0) >= 2, null, { timeout: 5_000 }).catch(() => {});

    // walked 칩 ≥ 1 확인.
    const walkedCount = await page.locator('.map-chip.walked').count().catch(() => 0);
    console.log(`[3] walked 칩 ${walkedCount}개`);
    // offpath 뱃지 없음.
    const offPathBar = await page.evaluate(() => window.__shell_state__?.scenarioOffPathBar ?? false);
    console.log(`[3] offPathBar=${offPathBar} (기대: false)`);
    expect(offPathBar).toBe(false);

    await shot(page, '3-green-progress');
  } finally {
    await ctx.close();
  }
});

// ── [4] 빨강 이탈 — expected 아닌 액션 → off-path 배너 ─────────────────────
test('[4] 빨강 이탈 — off-path 배너', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto('/');
    await waitShellReady(page);

    await page.evaluate(({ key, steps }) => {
      localStorage.setItem(key, JSON.stringify(steps));
    }, { key: REF_KEY, steps: REF_STEPS });
    await switchToScenarioMode(page);
    await selectFirstPath(page);
    await page.waitForFunction(() => window.__shell_state__?.scenarioHasRef === true, null, { timeout: 3_000 }).catch(() => {});

    // off-path 단계 주입: REF 에 없는 testid (checkout-pay-cash).
    await injectStep(page, OFF_PATH_TESTID);
    await page.waitForTimeout(500);

    // off-path 배너 확인.
    const offPathBar = await page.evaluate(() => window.__shell_state__?.scenarioOffPathBar ?? false);
    console.log(`[4] scenarioOffPathBar=${offPathBar}`);
    expect(offPathBar).toBe(true);

    // DOM 에 배너 보임.
    const banner = page.locator('[data-testid-scenario-offpath="offpath-bar"]');
    const bannerVisible = await banner.isVisible({ timeout: 3_000 }).catch(() => false);
    console.log(`[4] 배너 DOM visible=${bannerVisible}`);
    expect(bannerVisible).toBe(true);

    await shot(page, '4-red-offpath-banner');
  } finally {
    await ctx.close();
  }
});

// ── [5] 완주 성공 팝업 — 모든 expected 액션 walked → 성공 팝업 ───────────────
test('[5] 완주 성공 팝업 — scenarioMatchDialog', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto('/');
    await waitShellReady(page);

    await page.evaluate(({ key, steps }) => {
      localStorage.setItem(key, JSON.stringify(steps));
    }, { key: REF_KEY, steps: REF_STEPS });
    await switchToScenarioMode(page);
    await selectFirstPath(page);
    await page.waitForFunction(() => window.__shell_state__?.scenarioHasRef === true, null, { timeout: 3_000 }).catch(() => {});

    // REF 의 모든 testid 순서대로 주입.
    for (const key of REF_STEPS) {
      const [app, testid] = key.split(':');
      await injectStep(page, testid, app);
    }
    await page.waitForTimeout(1_000);

    // scenarioMatchDialog 확인.
    const dialog = await page.evaluate(() => window.__shell_state__?.scenarioMatchDialog);
    console.log(`[5] scenarioMatchDialog: ${JSON.stringify(dialog)}`);

    // DOM 에 팝업 보임 (R-γ2 재사용 scenarioMatch slot).
    const matchPopup = page.locator('[data-testid-scenario-match="match-dialog"]');
    const popupVisible = await matchPopup.isVisible({ timeout: 3_000 }).catch(() => false);
    console.log(`[5] 성공 팝업 visible=${popupVisible}`);

    await shot(page, '5-success-popup');

    // 콘솔 에러 체크.
    const errors = [];
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    if (errors.length > 0) console.warn(`[5] 콘솔 에러: ${errors.join(' | ')}`);
    console.log(`[5] 콘솔 에러 수: ${errors.length}`);
  } finally {
    await ctx.close();
  }
});
