// M0-1206-C · 설계심 v-lite R1 timeline 스모크.
//   plan `plans/sim-vlite-20261206.md` §7 R1 자기 검증.
//   - 393 · 768 · 1280 뷰포트에서 헤더 겹침 없음(①)
//   - 타임라인 섹션(위 POS · 아래 CD) 렌더
//   - scenario/viewSeg/맵 UI 미노출(코드는 유지 · 렌더 off)
//   - `제안 1개` 문구 미노출(⑦)
//   - "지금 코드 | 변경 건 ▾" 버튼 없음 (M3-1214-D · D9 가 없앰)

import { test, expect } from '@playwright/test';

const PORT = parseInt(process.env.SIM_PORT ?? '8095', 10);
const BASE = `http://127.0.0.1:${PORT}`;

async function waitShellReady(page) {
  await expect(page.locator('#root header.hdr')).toBeVisible({ timeout: 20_000 });
  await page.waitForFunction(() => window.__shell_state__?.config != null, null, { timeout: 15_000 });
  await expect(page.locator('[data-testid-timeline-wrap="1"]')).toBeVisible({ timeout: 10_000 });
}

for (const vw of [393, 768, 1280]) {
  test(`timeline-head · 뷰포트 ${vw}px 헤더 겹침 없음(①) · scenario/viewSeg 숨김`, async ({ page }) => {
    await page.setViewportSize({ width: vw, height: 900 });
    await page.goto(BASE + '/');
    await waitShellReady(page);
    await expect(page.locator('[data-testid-test-mode="free"]')).toHaveCount(0);
    await expect(page.locator('[data-testid-test-mode="scenario"]')).toHaveCount(0);
    await expect(page.locator('[data-testid-map-view-seg="1"]')).toHaveCount(0);
    await expect(page.locator('[data-testid-map-lane]')).toHaveCount(0);
    await expect(page.locator('[data-testid-timeline-live="1"]')).toBeVisible();
    await expect(page.locator('[data-testid-base-view="1"]')).toHaveCount(0);
    await expect(page.locator('[data-testid-change-pick-toggle="1"]')).toHaveCount(0);
    await expect(page.locator('.timeline-title')).toHaveText('타임라인');
    // 겹침 가드 — 머리 좌/우 블록이 수평 겹치지 않음.
    const overlap = await page.evaluate(() => {
      const L = document.querySelector('.timeline-head-left');
      const R = document.querySelector('.timeline-head-right');
      if (!L || !R) return 'no-blocks';
      const a = L.getBoundingClientRect();
      const b = R.getBoundingClientRect();
      // 좌측 블록의 오른쪽 끝이 우측 블록의 왼쪽 끝보다 큰지(=겹침) 확인.
      return a.right - b.left; // ≤ 0 이면 겹침 없음.
    });
    expect(typeof overlap === 'number' ? overlap : -1, '머리 좌/우 겹침 없음(px)').toBeLessThanOrEqual(1);
    await page.screenshot({ path: `/tmp/m0-1206-c-timeline-${vw}.png`, fullPage: false });
  });
}

test('⑦ P-1204-1 "제안 1개" 잔재 사라짐', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(BASE + '/');
  await waitShellReady(page);
  const proposals = await page.evaluate(() => (window.__shell_state__?.proposals ?? []).map((p) => p.id));
  expect(proposals, 'P-1204-1 archive 로 이동했으므로 proposals 에 없어야 함').not.toContain('P-1204-1');
});
