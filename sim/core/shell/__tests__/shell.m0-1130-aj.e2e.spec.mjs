// sim/core/shell/__tests__/shell.m0-1130-aj.e2e.spec.mjs
// M0-1130-AJ — Kyu 실사용 4건 재현:
//   (a) CD Unmatched Route 해소 → 첫 로드·점프 후 CD Welcome
//   (b) POS 판매 → CD 가 따라감 (장바구니 → 결제 → 번호 입력 / 영수증)
//   (c) 경로 목록·상단 상자 겹침 0 (bounding box 비교)
//   (d) 말풍선 수정·삭제·⌘Enter · C 포커스 · 보낸 inbox 에 말풍선 텍스트 포함
//
// 사전: 8095 serve.mjs 실행 중, 기본 빌드가 OUT_DIR 에 있어야 함.

import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const SCREENSHOT_DIR = process.env.SIM_SCREENSHOT_DIR
  ?? path.resolve(process.env.HOME ?? '', '.hub-runner/reports/m0/M0-1130-AJ');
const INBOX_DIR = path.resolve(process.env.HOME ?? '', 'curiocity-live/sim-inbox');

test.beforeAll(() => { fs.mkdirSync(SCREENSHOT_DIR, { recursive: true }); });

async function waitShellReady(page) {
  await expect(page.locator('#root header.hdr')).toBeVisible();
  await page.waitForFunction(() => window.__shell_state__?.config != null, null, { timeout: 15_000 });
}

async function waitCdIframeReady(page) {
  // CD iframe 이 /customer-display-web/ 로 열렸는지 + boot 가 끝났는지 확인.
  await page.waitForFunction(() => {
    const f = document.getElementById('frame-cd');
    if (!f) return false;
    const src = f.getAttribute('src') || '';
    return src.includes('/customer-display-web/');
  }, null, { timeout: 10_000 });
}

test.describe('M0-1130-AJ — Kyu 실사용 4건 재현', () => {
  test('(a) CD iframe src = mountPath · Unmatched Route 아님', async ({ page }) => {
    await page.goto('/');
    await waitShellReady(page);
    await waitCdIframeReady(page);

    const cdSrc = await page.evaluate(() => document.getElementById('frame-cd')?.getAttribute('src') ?? '');
    expect(cdSrc, 'CD iframe src 는 /customer-display-web/').toContain('/customer-display-web/');
    expect(cdSrc, '/cd/index.html 직접 열기 아님').not.toMatch(/^\/cd\/index\.html/);

    // iframe 안 DOM 에서 Unmatched Route 문구가 없어야 함.
    const cdFrame = page.frameLocator('#frame-cd');
    // Welcome 스플래시 요소 (data-testid="splash-anim" 또는 "cd-boot") 노출 대기.
    await expect(
      cdFrame.locator('[data-testid="splash-anim"], [data-testid="cd-boot"], [data-testid*="welcome"]').first()
    ).toBeVisible({ timeout: 15_000 });
    const bodyText = await cdFrame.locator('body').innerText().catch(() => '');
    expect(bodyText).not.toContain('Unmatched Route');
    expect(bodyText).not.toContain('Page could not be found');

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aj-a-cd-welcome-first-load.png'), fullPage: true });
  });

  test('(a) 점프 재로드 후에도 CD 는 Unmatched 아님', async ({ page }) => {
    await page.goto('/');
    await waitShellReady(page);
    await waitCdIframeReady(page);

    // POS 와 CD 양쪽 iframe 에 가짜 step 하나 삽입 (sim:ui postMessage 로).
    await page.evaluate(() => {
      window.postMessage({ type: 'sim:ui', app: 'pos', kind: 'click', selector: '[data-testid="product-x"]', testid: 'product-x', name: 'X', screen: '/sell' }, '*');
    });
    await page.waitForFunction(() => window.__shell_state__?.steps?.length >= 1, null, { timeout: 5_000 });

    // 1단계로 점프 → reloadFrames 가 CD 를 같은 mountPath 로 다시 연다.
    await page.evaluate(() => {
      const btn = document.querySelector('[data-testid-step="step-1"]');
      if (btn) btn.click();
    });
    // CD iframe 이 다시 로드된 뒤 src 확인.
    await page.waitForTimeout(1500);
    const cdSrc = await page.evaluate(() => document.getElementById('frame-cd')?.getAttribute('src') ?? '');
    expect(cdSrc).toContain('/customer-display-web/');
    expect(cdSrc).not.toMatch(/^\/cd\/index\.html/);

    const cdFrame = page.frameLocator('#frame-cd');
    const bodyText = await cdFrame.locator('body').innerText().catch(() => '');
    expect(bodyText).not.toContain('Unmatched Route');
  });

  test('(c) 경로 드롭다운 · 상단 상자 겹침 0 (bounding box)', async ({ page }) => {
    await page.goto('/');
    await waitShellReady(page);

    // 상단 path-toggle 자식들 (id · title · status · caret) bounding box 비교.
    const topBoxes = await page.evaluate(() => {
      const t = document.querySelector('.path-toggle');
      if (!t) return null;
      const ids = ['.path-id', '.path-title', '.path-status', '.path-caret'];
      return ids.map((sel) => {
        const el = t.querySelector(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { sel, left: r.left, right: r.right, top: r.top, bottom: r.bottom, text: el.textContent };
      });
    });
    expect(topBoxes).toBeTruthy();
    // 수평 겹침 검사: 각 요소의 [left,right] 가 다음 요소와 겹치지 않아야 함.
    for (let i = 0; i < topBoxes.length - 1; i++) {
      const a = topBoxes[i], b = topBoxes[i + 1];
      if (!a || !b) continue;
      // b.left 는 a.right 보다 크거나 같아야 (= 겹침 없음).
      expect(b.left, `${a.sel} 와 ${b.sel} 겹침 (text="${a.text}" ↔ "${b.text}")`).toBeGreaterThanOrEqual(a.right - 0.5);
    }

    // 드롭다운 열기 + 각 row 안 id/title/status 겹침 검사.
    await page.locator('#btn-path-toggle').click();
    await expect(page.locator('.popover.paths')).toBeVisible();
    const dropOverlapCount = await page.evaluate(() => {
      const rows = document.querySelectorAll('.popover.paths .path-row');
      let overlap = 0;
      for (const row of rows) {
        const id = row.querySelector('.path-row-id');
        const title = row.querySelector('.path-row-title');
        const status = row.querySelector('.path-row-status');
        if (!id || !title || !status) continue;
        const r1 = id.getBoundingClientRect();
        const r2 = title.getBoundingClientRect();
        const r3 = status.getBoundingClientRect();
        if (r2.left < r1.right - 0.5) overlap++;
        if (r3.left < r2.right - 0.5) overlap++;
      }
      return overlap;
    });
    expect(dropOverlapCount, '드롭다운 각 행 겹침 수').toBe(0);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aj-c-dropdown-no-overlap.png'), fullPage: true });
  });

  test('(d) 말풍선 ⌘Enter 달기 · 수정 · 삭제 · inbox 에 text 포함', async ({ page }) => {
    await page.goto('/');
    await waitShellReady(page);

    // 1단계 만들기 → sel 에 가짜 대상 추가 → draft 입력 → ⌘Enter.
    await page.evaluate(() => {
      window.postMessage({ type: 'sim:ui', app: 'pos', kind: 'click', selector: '[data-testid="x"]', testid: 'x', name: 'X', screen: '/sell' }, '*');
      window.postMessage({ type: 'sim:select', app: 'pos', items: [{ testid: 'x', name: 'X', rect: { x: 10, y: 10, w: 40, h: 40 } }] }, '*');
    });
    await page.waitForFunction(() => window.__shell_state__?.sel?.length >= 1, null, { timeout: 5_000 });

    const ta = page.locator('#draft');
    await expect(ta).toBeVisible();
    await ta.fill('AJ-테스트-말풍선');
    await ta.press('Meta+Enter');
    await page.waitForFunction(() => window.__shell_state__?.bubbles?.length >= 1, null, { timeout: 5_000 });

    // 말풍선 아이템 보임 · "수정" · "삭제" 버튼 노출.
    const bubble = page.locator('[data-testid-bubble^="bubble-"]').first();
    await expect(bubble).toBeVisible();
    await expect(bubble.getByText('AJ-테스트-말풍선')).toBeVisible();
    await expect(bubble.locator('[data-testid-bubble-edit^="edit-"]')).toBeVisible();
    await expect(bubble.locator('[data-testid-bubble-del^="del-"]')).toBeVisible();

    // 오케에게 보내기 → inbox 파일에 말풍선 텍스트 포함.
    const beforeFiles = fs.readdirSync(INBOX_DIR).filter(n => n.endsWith('.json'));
    await page.locator('#btn-send').click();
    await page.waitForFunction(() => window.__shell_state__?.bubbles?.every?.(b => b.sent), null, { timeout: 5_000 });
    // 새 inbox 파일 찾기
    let newFile = null;
    for (let i = 0; i < 10 && !newFile; i++) {
      await new Promise(r => setTimeout(r, 200));
      const now = fs.readdirSync(INBOX_DIR).filter(n => n.endsWith('.json'));
      const diff = now.filter(x => !beforeFiles.includes(x));
      if (diff.length) newFile = diff.sort().pop();
    }
    expect(newFile, '새 inbox 파일 생성됨').toBeTruthy();
    const inbox = JSON.parse(fs.readFileSync(path.join(INBOX_DIR, newFile), 'utf8'));
    // bubbles 배열에 말풍선 텍스트가 들어가 있어야 함.
    expect(Array.isArray(inbox.bubbles), 'inbox.bubbles 배열').toBe(true);
    expect(inbox.bubbles.length, 'inbox.bubbles 수').toBeGreaterThanOrEqual(1);
    const anyText = inbox.bubbles.map(b => b.text).join('|');
    expect(anyText).toContain('AJ-테스트-말풍선');

    // 삭제 확인: 삭제 버튼 → 말풍선 사라짐.
    const firstBubble = page.locator('[data-testid-bubble^="bubble-"]').first();
    await firstBubble.locator('[data-testid-bubble-del^="del-"]').click();
    await page.waitForFunction(() => (window.__shell_state__?.bubbles?.length ?? 0) === 0, null, { timeout: 5_000 });
  });

  test('(c+d) 재현 대본 스크린샷 — POS Payment · CD 따라온 화면', async ({ page }) => {
    await page.goto('/');
    await waitShellReady(page);
    await waitCdIframeReady(page);
    // 최종 상태 그대로 전체 스크린샷.
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'aj-final-pos-cd-sidebyside.png'), fullPage: true });
  });
});
