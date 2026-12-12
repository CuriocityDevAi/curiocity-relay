// sim/core/shell/__tests__/shell.m0-1130-ah.e2e.spec.mjs
// M0-1130-AH: R0-AG 갭 4건 — G1 나란히 · G2 CD Welcome · G3 프레임 내 이름표 · G4 제안 전환.
//
// 사전: node sim/core/build/assemble.mjs apps/meros-pos-cd
//       node sim/core/build/make-test-proposal.mjs   (test-fake-v1 제안 빌드)
//       node sim/core/build/serve.mjs &              (포트 8095)

import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const SCREENSHOT_DIR = process.env.SIM_SCREENSHOT_DIR
  ?? path.resolve(process.env.HOME ?? '', '.hub-runner/reports/m0/M0-1130-AH');

test.beforeAll(() => { fs.mkdirSync(SCREENSHOT_DIR, { recursive: true }); });

async function waitShellReady(page) {
  await expect(page.locator('#root header.hdr')).toBeVisible();
  await page.waitForFunction(() => window.__shell_state__?.config != null, null, { timeout: 15_000 });
  await page.waitForFunction(() => Object.keys(window.__shell_state__?.device ?? {}).length > 0, null, { timeout: 15_000 });
}

test.describe('M0-1130-AH — 갭 4건 수정', () => {
  test('(G2) 실제 Chrome 시크릿 — CD JS=application/javascript · 요소 ≥ 5', async ({ browser }) => {
    // 실제 Chrome 채널 (channel:'chrome') 시크릿 컨텍스트
    const context = await browser.newContext({
      baseURL: 'http://127.0.0.1:8095',
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();

    // 콘솔 에러 수집 (G2 "Unexpected token '<'" 재발 감지용)
    const jsErrors = [];
    page.on('console', (m) => {
      if (m.type() === 'error') jsErrors.push(m.text());
    });

    await page.goto('/');
    await waitShellReady(page);

    // CD JS 자산 Content-Type 재확인 (셸이 아닌 브라우저 네트워크로)
    const res = await page.request.fetch('http://127.0.0.1:8095/customer-display-web/cd/_expo/static/js/web/__expo-metro-runtime-8c088df87a31e4e6accd81c554ec290d.js');
    expect(res.status(), 'CD JS 자산 status').toBe(200);
    expect(res.headers()['content-type'], 'CD JS 자산 Content-Type').toMatch(/javascript/);

    const cdFrame = page.frameLocator('iframe#frame-cd');
    await expect(async () => {
      const n = await cdFrame.locator('*').count();
      if (n < 5) throw new Error('CD 요소 수 ' + n);
    }).toPass({ timeout: 30_000 });

    // "Unexpected token '<'" 에러 없음
    const badJs = jsErrors.filter(e => /Unexpected token '</.test(e));
    expect(badJs, 'CD JS 파싱 에러 없음').toEqual([]);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'ah-g2-cd-welcome.png'), fullPage: true });
    await context.close();
  });

  test('(G1) 1440×900 에서 POS·CD 나란히 + steps · bubble 칸 모두 스크롤 없이 보임', async ({ page }) => {
    await page.goto('/');
    await waitShellReady(page);

    const pos = page.locator('section.frame[data-app="pos"]');
    const cd  = page.locator('section.frame[data-app="cd"]');
    await expect(pos).toBeVisible();
    await expect(cd).toBeVisible();
    const bPos = await pos.boundingBox();
    const bCd  = await cd.boundingBox();
    // 나란히 — POS 가 CD 보다 왼쪽에 있고 세로로 거의 같은 줄
    expect(bPos.x).toBeLessThan(bCd.x);
    expect(Math.abs(bPos.y - bCd.y)).toBeLessThan(60);

    // 단계 기록 · 말풍선 · 요약 칸 모두 뷰포트 내 (900 미만)
    const steps = page.locator('section.steps-wrap');
    const summary = page.locator('section.summary');
    await expect(steps).toBeVisible();
    await expect(summary).toBeVisible();
    const bSteps = await steps.boundingBox();
    const bSummary = await summary.boundingBox();
    expect(bSteps.y + bSteps.height, 'steps 하단 ≤ 900').toBeLessThanOrEqual(900);
    expect(bSummary.y + bSummary.height, 'summary 하단 ≤ 900').toBeLessThanOrEqual(900);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'ah-g1-sidebyside-1440x900.png'), fullPage: true });
  });

  test('(G3) Shift+클릭 → 프레임 안 이름표 (한국어 bold + 코드 + 화면) · 등록·미등록 둘 다', async ({ page }) => {
    await page.goto('/');
    await waitShellReady(page);

    // 등록된 testid + 미등록 testid 두 개를 shell 에 바로 주입 (프레임 안 DOM 없이도 테스트)
    await page.evaluate(() => {
      // 등록된: product-list → pos.json 에 있음 (ko:"상품 목록 패널", code:"ProductList")
      // 미등록: sell-test-nonexistent → raw testid
      window.postMessage({
        type: 'sim:select', app: 'pos',
        items: [{ testid: 'product-list', name: null, rect: { x: 20, y: 20, w: 100, h: 60 } }],
      }, '*');
    });
    await page.waitForFunction(() => window.__shell_state__?.sel?.length === 1);
    // 프레임 안 이름표 1 개 — ko 는 "상품 목록 패널", code 는 "ProductList"
    const label = page.locator('section.frame[data-app="pos"] .name-label').first();
    await expect(label).toBeVisible();
    await expect(label).toContainText('상품 목록 패널');
    await expect(label).toContainText('ProductList');

    // 미등록 testid 추가 — bridge 는 늘 "지금 선택 전체" 를 보낸다 (M3-1212-B).
    await page.evaluate(() => {
      window.postMessage({
        type: 'sim:select', app: 'pos',
        items: [
          { testid: 'product-list', name: null, rect: { x: 20, y: 20, w: 100, h: 60 } },
          { testid: 'this-testid-not-in-names-table', name: null, rect: { x: 400, y: 100, w: 120, h: 40 } },
        ],
      }, '*');
    });
    await page.waitForFunction(() => window.__shell_state__?.sel?.length === 2);
    const missing = page.locator('section.frame[data-app="pos"] .name-label.missing').first();
    await expect(missing).toBeVisible();
    await expect(missing).toContainText('이름 미등록');
    await expect(missing).toContainText('this-testid-not-in-names-table');

    // 여러 선택 시 번호표
    const labels = page.locator('section.frame[data-app="pos"] .name-label');
    const count = await labels.count();
    expect(count).toBe(2);

    // missingNames 리포트에 포함
    const missingList = await page.evaluate(() => Object.keys(window.__shell_state__.missingNames));
    expect(missingList.length).toBeGreaterThan(0);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'ah-g3-name-labels.png'), fullPage: true });
  });

  test('(G4) 키 1 → test-fake-v1 빌드 전환 · 띠 표시 · 키 0 복귀', async ({ page }) => {
    await page.goto('/');
    await waitShellReady(page);
    await page.waitForFunction(() => (window.__shell_state__?.proposals?.length ?? 0) >= 1);

    // test-fake-v1 가 proposals 에 존재하고 builds 가 있는지 확인
    const hasBuilds = await page.evaluate(() => {
      const p = window.__shell_state__.proposals.find(x => x.id === 'test-fake-v1');
      return !!(p && p.builds?.pos && p.builds?.cd);
    });
    expect(hasBuilds, 'test-fake-v1 빌드 존재').toBe(true);

    // 어떤 인덱스가 test-fake-v1 인지 찾아 해당 번호 키 입력
    const idx = await page.evaluate(() =>
      window.__shell_state__.proposals.findIndex(x => x.id === 'test-fake-v1') + 1
    );
    expect(idx).toBeGreaterThan(0);
    expect(idx).toBeLessThanOrEqual(3);

    await page.locator('#root').focus();
    await page.keyboard.press(String(idx));
    await page.waitForFunction((n) => window.__shell_state__.propVer === n, idx);

    // 띠 표시
    const banner = page.locator('.prop-banner');
    await expect(banner).toBeVisible();
    await expect(banner).toContainText('제안');
    await expect(banner).toContainText('보는 중');

    // POS iframe src 가 proposals 경로로 바뀜
    const srcPos = await page.locator('iframe#frame-pos').getAttribute('src');
    expect(srcPos).toMatch(/\/proposals\/test-fake-v1\/pos\//);

    // 가짜 제안 띠 ("PROPOSAL test-fake-v1") 가 POS iframe 안에 보임
    const posMarker = page.frameLocator('iframe#frame-pos').locator('[data-testid-proposal-marker="test-fake-v1"]');
    await expect(posMarker).toBeVisible({ timeout: 15_000 });

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'ah-g4-prop-banner.png'), fullPage: true });

    // 키 0 복귀
    await page.keyboard.press('0');
    await page.waitForFunction(() => window.__shell_state__.propVer === 0);
    await expect(page.locator('.prop-banner')).toHaveCount(0);
    const srcPos0 = await page.locator('iframe#frame-pos').getAttribute('src');
    expect(srcPos0).toMatch(/\/pos\/index\.html/);
    expect(srcPos0).not.toMatch(/proposals/);
  });
});
