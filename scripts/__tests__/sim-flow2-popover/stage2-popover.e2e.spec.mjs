// M3-1217-I · 설계심 2단계 일감 B — 말풍선 입력을 떠 있는 팝업으로 · 접히는 말풍선 줄 · 승인 뒤 [버리기] → [새 길 시작].
// 계획서 docs/plans/sim-stage2-plan-20261217.md 3-3 · 8절 stage2-popover.e2e.spec.mjs
// 실행: npx playwright test -c scripts/__tests__/sim-flow2-popover (스스로 새 DB · 빈 채널로 한 벌 띄운다)
import { test, expect } from '@playwright/test';
import { pressApprove } from '../press-approve.mjs';

const SHOTS = process.env.SHOT_DIR;
const tid = (page, name, value) => page.locator(value === undefined ? `[data-testid-${name}]` : `[data-testid-${name}="${value}"]`);
const shot = (page, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png` }) : null);
const popover = (page) => tid(page, 'bubble-popover');
let pos, errors = [];
const card = () => pos.locator('[data-testid^="product-handle_"][data-testid$="_card"]').filter({ hasText: /croissant/i }).first();

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.evaluate(() => { localStorage.removeItem('sim.bubbleList.open'); localStorage.removeItem('__shell_walk__'); });
  await page.reload();
  pos = page.frameLocator('#frame-pos');
  await card().waitFor({ timeout: 45_000 });
  await page.waitForTimeout(1500);
  const skip = page.frameLocator('#frame-cd').getByTestId('skip-button');
  if (await skip.isVisible()) { await skip.click(); await page.waitForTimeout(2500); }
  await page.evaluate(() => { window.takeEvidence(); Object.assign(window.__shell_state__, { steps: [], currentStep: 0, pathHistory: [] }); window.render(); });
});
test.afterEach(() => expect(errors.filter((m) => /is not defined|is not a function|Cannot read/.test(m))).toEqual([]));

// 화면 줄 자리 · 두 앱 화면 폭 — 팝업을 열고 닫아도 같아야 한다 (밀지 않음)
const layout = (page) => page.evaluate(() => {
  const row = document.querySelector('.stage-row').getBoundingClientRect();
  const frames = [...document.querySelectorAll('section.frame:not(.frame-off)')].map((s) => Math.round(s.getBoundingClientRect().width));
  return { top: Math.round(row.top), width: Math.round(row.width), frames, scroll: document.documentElement.scrollWidth - window.innerWidth };
});
const box = (page) => popover(page).evaluate((e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), pos: getComputedStyle(e).position }; });

test('Shift+클릭 → 대상 옆 떠 있는 팝업 · 밀지 않음 · 머리줄 끌기 · Esc 닫기(글 남음) · 오른쪽 칸 없음', async ({ page }) => {
  const before = await layout(page);
  await card().click({ modifiers: ['Shift'] });
  await expect(popover(page)).toBeVisible();
  await expect(page.locator('#draft-popover')).toBeFocused();
  // 밀지 않음 — 화면 줄 위치 · 두 화면 폭 그대로 · 가로 넘침 0
  expect(await layout(page), '밀지 않음').toEqual(before);
  // 오른쪽 말풍선 칸 없음 — 화면 줄 안에 말풍선 칸이 없다
  await expect(page.locator('.stage-row aside.bubble-panel')).toHaveCount(0);
  await expect(page.locator('.stage-row [data-testid-bubble-popover]')).toHaveCount(0);
  const b = await box(page);
  expect(b.pos).toBe('fixed');
  // 대상 옆 — 고른 카드의 오른쪽 아래 근처 (화면 안)
  const target = await card().boundingBox();
  expect(b.x).toBeGreaterThanOrEqual(8);
  expect(b.y).toBeGreaterThanOrEqual(8);
  expect(b.x + b.w).toBeLessThanOrEqual(1440 - 8 + 1);
  expect(Math.abs(b.x - (target.x + target.width + 8)) <= 2 || b.x + b.w <= target.x).toBe(true);
  await expect(page.locator('label[for="draft-expected"]')).toHaveText('이렇게 됐어야 함');
  await shot(page, 'popover-open-1440');

  // 머리줄 끌기 → 자리 바뀜 · 다시 그려도(종류 바꾸기) 끈 자리 유지
  const handle = tid(page, 'bubble-popover-handle');
  const hb = await handle.boundingBox();
  await page.mouse.move(hb.x + 30, hb.y + hb.height / 2);
  await page.mouse.down();
  // 빈 쪽으로 끈다 — 창이 화면 위쪽에 떠 있으면(위로 120 끌 자리 없음) 아래로. 확인 강도(세로 60 넘게 옮겨짐)는 같다 (M3-1217-T · R0-1217-AX blocker 1).
  const up = b.y - 120 >= 8;
  // 가로도 빈 쪽으로 — 창이 대상 왼쪽(화면 왼쪽 끝 가까이)에 떠 있으면 오른쪽으로 (M0-1217-AB · 자리 규칙이 왼쪽을 고를 수 있다). 확인 강도(가로 100 넘게)는 같다.
  const leftward = b.x - 170 >= 8;
  await page.mouse.move(hb.x + (leftward ? -170 : 170), hb.y + hb.height / 2 + (up ? -120 : 120), { steps: 8 });
  await page.mouse.up();
  const moved = await box(page);
  if (leftward) expect(moved.x).toBeLessThan(b.x - 100);
  else expect(moved.x).toBeGreaterThan(b.x + 100);
  if (up) expect(moved.y).toBeLessThan(b.y - 60);
  else expect(moved.y).toBeGreaterThan(b.y + 60);
  await tid(page, 'bubble-kind', 'change').click();
  const kept = await box(page);
  expect([kept.x, kept.y]).toEqual([moved.x, moved.y]);
  expect(await layout(page)).toEqual(before);

  // Esc → 사라짐 · 쓰던 글은 남아서 다시 열면 그대로
  await page.locator('#draft-popover').fill('합계가 이상해');
  await page.locator('#draft-popover').press('Escape');
  await expect(popover(page)).toHaveCount(0);
  expect(await page.evaluate(() => window.__shell_state__.sel.length)).toBe(0);
  expect(await layout(page)).toEqual(before);
  await card().click({ modifiers: ['Shift'] });
  await expect(page.locator('#draft-popover')).toHaveValue('합계가 이상해');
  await expect(tid(page, 'bubble-kind', 'change')).toHaveAttribute('aria-pressed', 'true');
  // 다시 열면 끈 자리는 잊고 대상 옆
  const again = await box(page);
  expect([again.x, again.y]).toEqual([b.x, b.y]);
  // 바깥(앱 화면 밖 빈 곳) 클릭으로는 닫히지 않는다
  const hint = await page.locator('.hint').boundingBox();
  const hx = again.x > hint.x + 60 ? hint.x + 20 : again.x + again.w + 20;
  expect(hx + 4 < again.x || hx > again.x + again.w).toBe(true);
  await page.mouse.click(hx, hint.y + hint.height / 2);
  await expect(popover(page)).toBeVisible();
});

test('단 말풍선은 두 화면 아래 접히는 줄 "말풍선 N개" · 열림 여부 기억', async ({ page }) => {
  await card().click();
  await page.waitForTimeout(900);
  await card().click({ modifiers: ['Shift'] });
  await page.locator('#draft-popover').fill('첫 말풍선');
  await tid(page, 'bubble-popover-save').click();
  await expect(popover(page)).toHaveCount(0);
  const fold = tid(page, 'bubble-list');
  await expect(fold).toHaveAttribute('data-testid-bubble-list', '1');
  await expect(tid(page, 'bubble-list-toggle')).toHaveText('말풍선 1개');
  // 방금 달면 펼친다 — 접어 두면 기억
  await expect(fold).toHaveAttribute('open', '');
  await tid(page, 'bubble-list-toggle').click();
  await expect(fold).not.toHaveAttribute('open', '');
  expect(await page.evaluate(() => localStorage.getItem('sim.bubbleList.open'))).toBe('0');
  await expect(page.locator('[data-testid-bc-card]')).toBeHidden();
  // 접힌 줄은 두 화면 아래
  const [row, f] = await Promise.all([page.locator('.stage-row').boundingBox(), fold.boundingBox()]);
  expect(f.y).toBeGreaterThanOrEqual(row.y + row.height - 1);
  await tid(page, 'bubble-list-toggle').click();
  await expect(page.locator('[data-testid-bc-card]')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('sim.bubbleList.open'))).toBe('1');
});

// M2-1217-AC (#325 리뷰 nit 3): 새로 달 때 펼쳐 보이는 것은 이번 화면에서만 — 사용자가 접어 둔 선택은 저장으로 덮지 않는다.
test('접어 둔 말풍선 줄: 새 말풍선을 달면 펼쳐 보이지만 저장된 접힘은 그대로 · 새로고침 뒤 접힘', async ({ page }) => {
  const add = async (text) => {
    await card().click({ modifiers: ['Shift'] });
    await page.locator('#draft-popover').fill(text);
    await tid(page, 'bubble-popover-save').click();
    await expect(popover(page)).toHaveCount(0);
  };
  await card().click();
  await page.waitForTimeout(900);
  await add('첫 말풍선');
  const fold = tid(page, 'bubble-list');
  await expect(fold).toHaveAttribute('open', '');
  await tid(page, 'bubble-list-toggle').click(); // 사용자가 접는다
  await expect(fold).not.toHaveAttribute('open', '');
  expect(await page.evaluate(() => localStorage.getItem('sim.bubbleList.open'))).toBe('0');

  await add('둘째 말풍선');
  await expect(tid(page, 'bubble-list-toggle')).toHaveText('말풍선 2개');
  await expect(fold, '방금 달면 펼쳐 보인다').toHaveAttribute('open', '');
  expect(await page.evaluate(() => localStorage.getItem('sim.bubbleList.open')), '접어 둔 선택을 덮지 않는다').toBe('0');

  await page.reload();
  pos = page.frameLocator('#frame-pos');
  await card().waitFor({ timeout: 45_000 });
  await expect(tid(page, 'bubble-list-toggle')).toHaveText('말풍선 2개');
  await expect(tid(page, 'bubble-list'), '새로고침 뒤 사용자가 고른 접힘').not.toHaveAttribute('open', '');
  // 펼쳐 보인 채에서 한 번 누르면 접힌다 (보이는 대로 뒤집는다)
  await page.evaluate(() => localStorage.setItem('sim.bubbleList.open', '0'));
  await add('셋째 말풍선');
  await expect(tid(page, 'bubble-list')).toHaveAttribute('open', '');
  await tid(page, 'bubble-list-toggle').click();
  await expect(tid(page, 'bubble-list')).not.toHaveAttribute('open', '');
  expect(await page.evaluate(() => localStorage.getItem('sim.bubbleList.open'))).toBe('0');
});

test('승인 전 · 기록 중은 [버리기] · 승인 뒤는 [새 길 시작] (화면만 처음으로)', async ({ page }) => {
  test.setTimeout(150_000);
  const end = (page) => page.locator('.end-btn:visible');
  await card().click();
  await page.waitForTimeout(900);
  await pos.getByTestId('product-detail-add-to-cart').click();
  await page.waitForTimeout(900);
  await expect(end(page)).toHaveText(['통과로 종료', '실패로 종료', '버리기']);
  await page.waitForTimeout(3000);
  await tid(page, 'end-path').first().click();
  await expect(tid(page, 'ap-backdrop')).toBeVisible();
  await expect(page.locator('.ap-loading')).toHaveCount(0);
  const saved = page.waitForResponse((r) => r.url().endsWith('/sim/approvals') && r.request().method() === 'POST');
  await pressApprove(page);
  expect((await (await saved).json()).ok).toBe(true);
  await expect(tid(page, 'ap-backdrop')).toHaveCount(0);
  // M2-1217-AC (#325 리뷰 nit 1): 승인 직후 사이드바 경로 목록이 바로 "통과 확정 1" — 30초 받기를 기다리지 않는다.
  // 단추 설명이 "승인한 길은 남아요" 인데 경로 목록이 0 이면 헷갈린다. 30초보다 훨씬 짧게(5초) 본다.
  // 경로 목록 칸은 처음에 접혀 있다(#348) — 머리줄을 눌러 펼치고 본다 (M0-1218-B · main 에서도 빨강이던 것).
  const pathsFold = tid(page, 'sb-fold', 'paths');
  if ((await pathsFold.getAttribute('aria-expanded')) === 'false') await pathsFold.click();
  await expect(tid(page, 'sb-path-count', 'approved'), '승인 직후 사이드바 경로 수').toHaveText(/통과 확정 1/, { timeout: 5_000 });
  await expect(tid(page, 'sidebar-section', 'paths').locator('.sbar-n')).toHaveText('1', { timeout: 5_000 });
  await expect(end(page)).toHaveText(['통과로 종료', '실패로 종료', '새 길 시작']);
  const fresh = tid(page, 'new-path');
  await expect(fresh).toBeEnabled();
  await expect(fresh).toHaveAttribute('title', /승인한 길과 보낸 말풍선은 그대로 남아요/);
  await expect(tid(page, 'end-note')).toContainText('[새 길 시작]은 앱 화면만 처음으로');
  await shot(page, 'after-approve-new-path');
  await fresh.click();
  await expect(end(page)).toHaveText(['통과로 종료', '실패로 종료', '버리기']); // 눌렀으면 다음은 평소대로
  await expect(page.locator('.ar-cover')).toHaveCount(0, { timeout: 60_000 }); // M0-1219-A: 비우는 동안 덮개
  await card().waitFor({ timeout: 45_000 });
  await page.waitForTimeout(1500);
  // 다시 걷기 시작하면 [버리기]
  await page.evaluate(() => { window.__shell_state__.lastDecided = 'approved'; window.render(); });
  await expect(tid(page, 'new-path')).toBeVisible();
  await card().click();
  await page.waitForTimeout(900);
  await expect(end(page)).toHaveText(['통과로 종료', '실패로 종료', '버리기']);
});

for (const width of [1024, 1440]) {
  test(`${width} · 팝업 열림 · 사이드바 열림/닫힘 모두 가로 넘침 0 · 밀지 않음`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.reload();
    pos = page.frameLocator('#frame-pos');
    await card().waitFor({ timeout: 45_000 });
    await page.waitForTimeout(1500);
    for (const open of [true, false]) {
      const sb = tid(page, 'sidebar');
      if ((await sb.getAttribute('aria-expanded')) !== String(open)) await tid(page, 'sidebar-toggle').click();
      await expect(sb).toHaveAttribute('aria-expanded', String(open));
      await page.waitForTimeout(400);
      const before = await layout(page);
      expect(before.scroll).toBe(0);
      await card().click({ modifiers: ['Shift'] });
      await expect(popover(page)).toBeVisible();
      const b = await box(page);
      expect(b.x + b.w).toBeLessThanOrEqual(width);
      expect(await layout(page)).toEqual(before);
      if (open) await shot(page, `popover-open-${width}`);
      await page.keyboard.press('Escape');
      await expect(popover(page)).toHaveCount(0);
    }
  });
}
