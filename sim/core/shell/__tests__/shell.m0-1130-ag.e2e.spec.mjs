// sim/core/shell/__tests__/shell.m0-1130-ag.e2e.spec.mjs
// M0-1130-AG: Kyu 경로 — 손잡이 크기 조절 · 화면을 프레임에 맞춤(scale) · 손님 화면 시작.
//
// 사전: node sim/core/build/assemble.mjs apps/meros-pos-cd && node sim/core/build/serve.mjs &
// 포트 8095 재사용.

import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const SCREENSHOT_DIR = process.env.SIM_SCREENSHOT_DIR
  ?? path.resolve(process.env.HOME ?? '', '.hub-runner/reports/m0/M0-1130-AG');

test.beforeAll(() => { fs.mkdirSync(SCREENSHOT_DIR, { recursive: true }); });

async function waitShellReady(page) {
  await expect(page.locator('#root header.hdr')).toBeVisible();
  await page.waitForFunction(() => window.__shell_state__?.config != null, null, { timeout: 15_000 });
  await page.waitForFunction(() => Object.keys(window.__shell_state__?.device ?? {}).length > 0, null, { timeout: 15_000 });
}

test.describe('M0-1130-AG — 손잡이 · scale · CD 시작', () => {
  test('(a) 두 번 연속 열기 · CD Welcome 10초 유지 (stale 토큰 초기화 포함)', async ({ browser }, testInfo) => {
    const context = await browser.newContext({
      baseURL: 'http://127.0.0.1:8095',
      viewport: { width: 1440, height: 900 },
    });

    // 1 회차: 셸 열기 전에 Kyu 브라우저와 동일하게 stale 토큰을 심어 둔다.
    // 셸 부팅 때 자동 초기화 (SHELL_BOOT_VER mismatch) → Welcome 복귀를 검증.
    const page1 = await context.newPage();
    await page1.addInitScript(() => {
      localStorage.setItem('cd_device_token', 'stale-m0-ag-token');
      localStorage.setItem('cd_snap_mock', JSON.stringify({ stale: true }));
      localStorage.setItem('__shell_boot_ver__', 'OLD-VER');
    });
    await page1.goto('/');
    await waitShellReady(page1);
    // 셸이 토큰을 비웠는지 확인
    const boot1 = await page1.evaluate(() => window.__shell_boot__);
    expect(boot1.reset, '첫 open: shell 부팅 때 stale 토큰 초기화').toBe(true);
    expect(boot1.cleared, '첫 open: cd_device_token 비움').toContain('cd_device_token');
    // CD iframe 요소가 ≥ 5 개 뜰 때까지 (스플래시 → Welcome 진입 신호)
    const cdFrame1 = page1.frameLocator('iframe#frame-cd');
    await expect(async () => {
      const n = await cdFrame1.locator('*').count();
      if (n < 5) throw new Error('CD 요소 수 ' + n);
    }).toPass({ timeout: 30_000 });
    // 10 초 유지 — reload 없음 · 요소 수 ≥ 5
    await page1.waitForTimeout(10_000);
    const cnt1 = await cdFrame1.locator('*').count();
    expect(cnt1, 'CD 10 초 후에도 요소 유지').toBeGreaterThanOrEqual(5);
    await page1.screenshot({ path: path.join(SCREENSHOT_DIR, 'ag-open1-cd-welcome.png'), fullPage: true });
    await page1.close();

    // 2 회차: 같은 컨텍스트(같은 Chrome 프로필) 에서 다시 열기 — CD Welcome 그대로.
    const page2 = await context.newPage();
    await page2.goto('/');
    await waitShellReady(page2);
    const cdFrame2 = page2.frameLocator('iframe#frame-cd');
    await expect(async () => {
      const n = await cdFrame2.locator('*').count();
      if (n < 5) throw new Error('CD 요소 수 ' + n);
    }).toPass({ timeout: 30_000 });
    await page2.waitForTimeout(10_000);
    const cnt2 = await cdFrame2.locator('*').count();
    expect(cnt2, '2 회차 open 후 CD 10 초 유지').toBeGreaterThanOrEqual(5);
    await page2.screenshot({ path: path.join(SCREENSHOT_DIR, 'ag-open2-cd-welcome.png'), fullPage: true });

    await context.close();
  });

  test('(b) 손잡이 드래그 → 프레임 크기 변경 · POS 통째 가시 (scale fit)', async ({ page }, testInfo) => {
    await page.goto('/');
    await waitShellReady(page);

    const section = page.locator('section.frame[data-app="pos"]');
    await expect(section).toBeVisible();
    const before = await section.boundingBox();
    expect(before, 'POS frame 측정 전').toBeTruthy();

    // 손잡이 좌표 = frame 의 오른쪽-아래 (−8, −8) 안쪽
    const sx = before.x + before.width - 8;
    const sy = before.y + before.height - 8;
    await page.mouse.move(sx, sy);
    await page.mouse.down();
    await page.mouse.move(sx + 120, sy + 90, { steps: 8 });
    await page.mouse.up();

    const after = await section.boundingBox();
    expect(after.width, '드래그로 width 증가').toBeGreaterThan(before.width + 50);
    expect(after.height, '드래그로 height 증가').toBeGreaterThan(before.height + 40);

    // scale fit — stage 는 frame body 안에 완전히 들어감 (잘림 없음)
    const body = page.locator('section.frame[data-app="pos"] .frame-body');
    const stage = page.locator('section.frame[data-app="pos"] .frame-stage');
    const bb = await body.boundingBox();
    const sb = await stage.boundingBox();
    expect(sb.x, 'stage left ⊂ body').toBeGreaterThanOrEqual(bb.x - 1);
    expect(sb.y, 'stage top ⊂ body').toBeGreaterThanOrEqual(bb.y - 1);
    expect(sb.x + sb.width,  'stage right ⊂ body').toBeLessThanOrEqual(bb.x + bb.width + 1);
    expect(sb.y + sb.height, 'stage bottom ⊂ body').toBeLessThanOrEqual(bb.y + bb.height + 1);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'ag-handle-pos-large.png'), fullPage: true });

    // 작게 줄이기 — 다시 드래그로 축소
    const b2 = await section.boundingBox();
    const sx2 = b2.x + b2.width - 8;
    const sy2 = b2.y + b2.height - 8;
    await page.mouse.move(sx2, sy2);
    await page.mouse.down();
    await page.mouse.move(sx2 - 180, sy2 - 120, { steps: 8 });
    await page.mouse.up();

    const b3 = await section.boundingBox();
    expect(b3.width, '드래그로 width 감소').toBeLessThan(b2.width - 80);
    expect(b3.height, '드래그로 height 감소').toBeLessThan(b2.height - 50);

    // 작아져도 scale fit — stage ⊂ body 유지
    const bb3 = await body.boundingBox();
    const sb3 = await stage.boundingBox();
    expect(sb3.x,              'stage left ⊂ body (small)').toBeGreaterThanOrEqual(bb3.x - 1);
    expect(sb3.y,              'stage top ⊂ body (small)').toBeGreaterThanOrEqual(bb3.y - 1);
    expect(sb3.x + sb3.width,  'stage right ⊂ body (small)').toBeLessThanOrEqual(bb3.x + bb3.width + 1);
    expect(sb3.y + sb3.height, 'stage bottom ⊂ body (small)').toBeLessThanOrEqual(bb3.y + bb3.height + 1);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'ag-handle-pos-small.png'), fullPage: true });
  });

  test('(c) stage 가 device 원본 크기로 렌더 · scale 비율 유지', async ({ page }) => {
    await page.goto('/');
    await waitShellReady(page);
    const stageSize = await page.evaluate(() => {
      const st = window.__shell_state__;
      return {
        device: st.device,
        frame: st.frame,
      };
    });
    // POS 1194×834 · CD 820×1180 · state.device 에 그대로
    expect(stageSize.device.pos.w, 'POS device width 원본').toBe(1194);
    expect(stageSize.device.pos.h, 'POS device height 원본').toBe(834);
    expect(stageSize.device.cd.w,  'CD device width 원본').toBe(820);
    expect(stageSize.device.cd.h,  'CD device height 원본').toBe(1180);
    // stage DOM 의 실제 크기도 device 크기와 같음
    const stagePosW = await page.locator('section.frame[data-app="pos"] .frame-stage').evaluate((el) => el.offsetWidth);
    const stagePosH = await page.locator('section.frame[data-app="pos"] .frame-stage').evaluate((el) => el.offsetHeight);
    expect(stagePosW).toBe(1194);
    expect(stagePosH).toBe(834);
  });
});
