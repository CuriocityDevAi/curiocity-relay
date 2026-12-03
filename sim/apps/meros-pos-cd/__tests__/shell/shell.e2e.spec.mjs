// sim/core/shell/__tests__/shell.e2e.spec.mjs
// 설계심 셸 자체 E2E — M0-1130-AA 요구 §8 · M0-1130-AD · M0-1130-AF
//
// 사전: node sim/core/build/assemble.mjs apps/meros-pos-cd && node sim/core/build/serve.mjs &

import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const INBOX_DIR = process.env.SIM_INBOX ?? path.resolve(process.env.HOME ?? '', 'curiocity-live/sim-inbox');
const SCREENSHOT_DIR = process.env.SIM_SCREENSHOT_DIR
  ?? path.resolve(process.env.HOME ?? '', '.hub-runner/reports/m0/M0-1130-AA');

test.beforeAll(() => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
});

async function postSimUi(page, { app, kind, selector, testid, name, value, screen }) {
  await page.evaluate((msg) => window.postMessage(msg, '*'), {
    type: 'sim:ui', app, kind, selector, testid, name, value, screen, t: Date.now(),
  });
}

async function postSimSelect(page, { app, items }) {
  await page.evaluate((msg) => window.postMessage(msg, '*'), {
    type: 'sim:select', app, items,
  });
}

test.describe('Kyu 실사용 경로 (M0-1130-AD)', () => {
  test('POS 로그인 없이 · CD main · 제안 1+ · POS 클릭 → 스텝 ≥ 3', async ({ page }, testInfo) => {
    await page.goto('/');
    await expect(page.locator('#root header.hdr')).toBeVisible();
    await page.waitForFunction(() => window.__shell_state__?.config != null);

    await page.waitForFunction(() => (window.__shell_state__?.proposals?.length ?? 0) >= 1);
    await expect(page.locator('#btn-prop')).toContainText(/제안\s*\d+개/);

    const posFrame = page.frameLocator('iframe#frame-pos');
    const cdFrame = page.frameLocator('iframe#frame-cd');

    await expect(async () => {
      const bodyText = await posFrame.locator('body').textContent({ timeout: 2_000 });
      if (bodyText && /sign\s*in|log\s*in|이메일.*비밀번호/i.test(bodyText)) {
        throw new Error('POS 로그인 화면: ' + (bodyText || '').slice(0, 160));
      }
    }).toPass({ timeout: 30_000 });

    await expect(async () => {
      const n = await cdFrame.locator('*').count();
      if (n < 5) throw new Error('CD 스플래시 상태 (요소 수 ' + n + ')');
    }).toPass({ timeout: 30_000 });

    for (let i = 0; i < 6 && (await page.evaluate(() => window.__shell_state__?.steps?.length ?? 0)) < 3; i++) {
      const el = await page.waitForSelector('iframe#frame-pos');
      const frame = await el.contentFrame();
      try {
        await frame.evaluate((idx) => {
          const list = Array.from(document.querySelectorAll('[data-testid]'))
            .filter(e => !e.closest('iframe'));
          const t = list[idx % list.length];
          if (t) t.click();
        }, i);
      } catch (_) {}
      await page.waitForTimeout(400);
    }

    await page.waitForFunction(() => (window.__shell_state__?.steps?.length ?? 0) >= 3, null, { timeout: 15_000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'kyu-path.png'), fullPage: true });
  });
});

// M0-1130-AF: iframe 재사용 · POS 초기화 없음 · CD Welcome · 경로 UI overflow 없음
test.describe('Kyu 경로 (M0-1130-AF) — iframe 재사용·경로 UI', () => {
  test('render() 반복 후에도 iframe load == 1 · CD Welcome 10초 유지 · 경로 UI overflow 없음', async ({ page }, testInfo) => {
    await page.goto('/');
    await expect(page.locator('#root header.hdr')).toBeVisible();
    await page.waitForFunction(() => window.__shell_state__?.config != null);

    await page.waitForFunction(
      () => (window.__sim_iframe_loads__?.pos ?? 0) >= 1 && (window.__sim_iframe_loads__?.cd ?? 0) >= 1,
      null, { timeout: 15_000 },
    );
    const baseline = await page.evaluate(() => ({ ...window.__sim_iframe_loads__ }));

    // 3 번의 sim:ui 주입 = 3 번 render() + 3 번 fetchServerState 콜백 render() = 6 번 render().
    // M0-1130-AF 전에는 render() 마다 iframe 이 재-attach 돼 load 가 6 번 올라갔다.
    for (let i = 0; i < 3; i++) {
      await postSimUi(page, { app: 'pos', kind: 'click', selector: '[data-testid="product-' + i + '"]', testid: 'product-' + i, name: '상품' + i, screen: '/sell' });
      await page.waitForTimeout(400);
    }
    await page.waitForFunction(() => (window.__shell_state__?.steps?.length ?? 0) >= 3, null, { timeout: 15_000 });

    // iframe 재로드 금지 — baseline 그대로 유지 (M0-1130-AF 의 핵심 단언)
    const after = await page.evaluate(() => ({ ...window.__sim_iframe_loads__ }));
    expect(after.pos, 'POS iframe reload 금지 (M0-1130-AF)').toBe(baseline.pos);
    expect(after.cd,  'CD iframe reload 금지 (M0-1130-AF)').toBe(baseline.cd);

    // CD iframe 이 로드된 상태 유지 (요소 수 ≥ 5) · 10 초 뒤에도 reload 안 됨
    const cdFrame = page.frameLocator('iframe#frame-cd');
    await expect(async () => {
      const n = await cdFrame.locator('*').count();
      if (n < 5) throw new Error('CD 요소 수 ' + n);
    }).toPass({ timeout: 30_000 });
    await page.waitForTimeout(10_000);
    const cdCountEnd = await cdFrame.locator('*').count();
    expect(cdCountEnd).toBeGreaterThanOrEqual(5);
    const afterHold = await page.evaluate(() => ({ ...window.__sim_iframe_loads__ }));
    expect(afterHold.cd, 'CD iframe 10초 유지 중 reload 금지').toBe(baseline.cd);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'af-after-3clicks.png'), fullPage: true });

    // 경로 상자: 넘침 없음
    const pathToggle = page.locator('#btn-path-toggle');
    await expect(pathToggle).toBeVisible();
    const toggleDim = await pathToggle.evaluate((el) => ({ sh: el.scrollHeight, ch: el.clientHeight, sw: el.scrollWidth, cw: el.clientWidth }));
    expect(toggleDim.sh, 'path toggle scrollHeight ≤ clientHeight').toBeLessThanOrEqual(toggleDim.ch + 1);
    expect(toggleDim.sw, 'path toggle scrollWidth ≤ clientWidth').toBeLessThanOrEqual(toggleDim.cw + 1);

    // 경로 드롭다운: 폭 넓게 · 각 행 overflow 없음
    await pathToggle.click();
    const popover = page.locator('.popover.paths');
    await expect(popover).toBeVisible();
    const rows = popover.locator('.path-row');
    const cnt = await rows.count();
    expect(cnt).toBeGreaterThan(0);
    for (let i = 0; i < Math.min(cnt, 25); i++) {
      const r = rows.nth(i);
      const dim = await r.evaluate((el) => ({ sh: el.scrollHeight, ch: el.clientHeight, sw: el.scrollWidth, cw: el.clientWidth }));
      expect(dim.sh, 'path row[' + i + '] overflow-y 없음').toBeLessThanOrEqual(dim.ch + 1);
      expect(dim.sw, 'path row[' + i + '] overflow-x 없음').toBeLessThanOrEqual(dim.cw + 1);
    }
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'af-path-popover.png'), fullPage: true });
  });
});

test.describe('설계심 셸 자체 E2E', () => {
  test('(a) 3+ 스텝 기록 → 2번 스텝 클릭 → 현재 단계 복원', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#root header.hdr')).toBeVisible();
    await expect(page.locator('#btn-send')).toBeVisible();
    await expect(page.locator('#btn-approve')).toBeVisible();

    await page.waitForFunction(() => window.__shell_state__ && window.__shell_state__.config != null);

    await postSimUi(page, { app: 'pos', kind: 'click', selector: '[data-testid="product-croissant"]', testid: 'product-croissant', name: 'Croissant', screen: '/sell' });
    await postSimUi(page, { app: 'pos', kind: 'click', selector: '[data-testid="product-brownie"]', testid: 'product-brownie', name: 'Brownie', screen: '/sell' });
    await postSimUi(page, { app: 'pos', kind: 'click', selector: '[data-testid="checkout-button"]', testid: 'checkout-button', name: 'Checkout', screen: '/sell' });

    await expect(page.locator('[data-step="1"]')).toBeVisible();
    await expect(page.locator('[data-step="2"]')).toBeVisible();
    await expect(page.locator('[data-step="3"]')).toBeVisible();

    await page.locator('[data-step="2"]').click();
    await page.waitForFunction(() => window.__shell_state__.currentStep === 2);
    await expect(page.locator('[data-step="2"]')).toHaveClass(/cur/);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'shell-e2e-a.png'), fullPage: true });
  });

  test('(b) Shift+클릭(sim:select) → 이름 표시 → 말풍선 → ⌘O Enter → 인박스 파일', async ({ page }, testInfo) => {
    const before = fs.existsSync(INBOX_DIR) ? fs.readdirSync(INBOX_DIR).filter(f => f.endsWith('.json')) : [];

    await page.goto('/');
    await expect(page.locator('#root header.hdr')).toBeVisible();
    await page.waitForFunction(() => window.__shell_state__ && window.__shell_state__.config != null);

    await postSimUi(page, { app: 'pos', kind: 'click', selector: '[data-testid="product-croissant"]', testid: 'product-croissant', name: 'Croissant', screen: '/sell' });

    await postSimSelect(page, {
      app: 'pos',
      items: [{ testid: 'product-list', name: null, rect: { x: 0, y: 0, w: 100, h: 100 } }],
    });

    const selBar = page.locator('.sel-bar');
    await expect(selBar).toBeVisible();
    await expect(selBar).toContainText('상품 목록 패널');
    await expect(selBar).toContainText('ProductList');

    const draft = page.locator('#draft');
    await draft.fill('이 상품 목록에 품절 표시가 있어야 해');
    await page.locator('#btn-save-bubble').click();

    await expect(page.locator('#btn-send')).toContainText('(1)');

    const isMac = process.platform === 'darwin';
    await page.locator('#root').focus();
    await page.keyboard.down(isMac ? 'Meta' : 'Control');
    await page.keyboard.press('KeyO');
    await page.keyboard.up(isMac ? 'Meta' : 'Control');

    await page.waitForFunction(() => window.__shell_state__.armed === 'send');
    await expect(page.locator('div.armed')).toContainText('오케에게 보내기');

    await page.keyboard.press('Enter');

    await expect.poll(() => {
      if (!fs.existsSync(INBOX_DIR)) return 0;
      const files = fs.readdirSync(INBOX_DIR).filter(f => f.endsWith('.json'));
      return files.filter(f => !before.includes(f)).length;
    }, { timeout: 5000 }).toBeGreaterThan(0);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'shell-e2e-b.png'), fullPage: true });
  });
});

// M3-1203-P · CD 최신 빌드 배지 어설션 (통합: 별도 파일 제거 → A5 위반 감소)
test.describe('CD build badge (M3-1203-P)', () => {
  async function waitShellReady(page) {
    await expect(page.locator('#root header.hdr')).toBeVisible({ timeout: 20_000 });
    await page.waitForFunction(() => window.__shell_state__?.config != null, null, { timeout: 15_000 });
  }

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

  test('B-pos-build-badge — POS 배지는 여전히 POS fork@<sha7>', async ({ page }) => {
    await page.goto('/');
    await waitShellReady(page);

    const badge = page.locator('[data-testid="shell-build-badge-pos"]');
    await expect(badge).toBeVisible({ timeout: 10_000 });

    const text = await badge.innerText();
    expect(text, 'POS 배지 텍스트가 "POS fork@" 로 시작해야 함').toMatch(/^POS fork@[0-9a-f]{7}/i);
  });

  test('C-build-sources-cd — config.build_sources.cd 선언 확인', async ({ page }) => {
    await page.goto('/');
    await waitShellReady(page);

    const cfg = await page.evaluate(() => window.__shell_state__?.config);
    expect(cfg?.build_sources?.cd, 'build_sources.cd 가 없음').toBeTruthy();
    expect(cfg.build_sources.cd.badge_label, 'cd badge_label 이 storeport 가 아님').toBe('storeport');
    expect(cfg.build_sources.cd.ref, 'cd ref 가 origin/main 이 아님').toBe('origin/main');
  });
});
