// M0-1217-PA · 설계심 2단계 일감 E — 보낸 뒤 "진짜" 상태. 계획서 docs/plans/sim-stage2-plan-20261217.md 4(d) · 8절 stage2-intake.e2e.spec.mjs
//   가짜 시계 + 가짜 /sim/intake: 보낸 직후 "접수 기다리는 중" · 6분 → "아직 아무도 안 봄" · received → 일감 ID ·
//   intake 가 없을 때 화면 어디에도 "오케 작업 중" 이 없음 · 사이드바 '접수 상태' 칸.
// 실행: npx playwright test -c scripts/__tests__/sim-flow2-intake (스스로 새 DB · 빈 채널로 한 벌 띄운다)
import { test, expect } from '@playwright/test';

const SHOTS = process.env.SHOT_DIR;
const tid = (page, name, value) => page.locator(value === undefined ? `[data-testid-${name}]` : `[data-testid-${name}="${value}"]`);
// 사이드바는 자주 다시 그려져 요소 사진은 떨어져 나간다 — 그 자리를 잘라 찍는다.
const shot = async (page, name, el) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png`, ...(el ? { clip: await el.boundingBox() } : {}) }) : null);
let pos, errors = [], intake;
const card = () => pos.locator('[data-testid^="product-handle_"][data-testid$="_card"]').filter({ hasText: /croissant/i }).first();
const bar = (page) => tid(page, 'send-state');
const section = (page) => tid(page, 'sidebar-section', 'intake');
// M1-1217-AD: 말풍선마다의 줄은 사이드바 '진행 중' 칸으로 옮겼다 (접수 상태는 맨 아래 한 줄 · 감시 장치만).
const active = (page) => tid(page, 'sidebar-section', 'active');

test.beforeEach(async ({ page }) => {
  errors = [];
  intake = { items: () => null, watch: null };
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  // 가짜 /sim/intake — 물은 id 마다 intake.items(id) · 감시 장치 기록 intake.watch
  await page.route('**/sim/intake?*', (route) => {
    const ids = new URL(route.request().url()).searchParams.get('ids')?.split(',').filter(Boolean) ?? [];
    route.fulfill({ json: { ok: true, items: Object.fromEntries(ids.map((id) => [id, intake.items(id)])), watch: intake.watch, acked: [] } });
  });
  await page.clock.install();
  await page.goto('/');
  await page.evaluate(() => { localStorage.removeItem('__shell_walk__'); localStorage.setItem('sim.sidebar.open', '1'); });
  await page.reload();
  pos = page.frameLocator('#frame-pos');
  await card().waitFor({ timeout: 45_000 });
  await page.waitForTimeout(1500);
  const skip = page.frameLocator('#frame-cd').getByTestId('skip-button');
  if (await skip.isVisible()) { await skip.click(); await page.waitForTimeout(2500); }
  await page.evaluate(() => { window.takeEvidence(); Object.assign(window.__shell_state__, { steps: [], currentStep: 0, pathHistory: [] }); window.render(); });
});
test.afterEach(() => expect(errors.filter((m) => /is not defined|is not a function|Cannot read/.test(m))).toEqual([]));

// 말풍선 1개를 달고 오케에게 보낸다 (진짜 /sim/inbox → 시험 채널). 저장소 번호를 돌려준다.
async function sendOne(page, text) {
  await card().click();
  await page.waitForTimeout(900);
  await card().click({ modifiers: ['Shift'] });
  await page.locator('#draft-popover').fill(text);
  await tid(page, 'bubble-popover-save').click();
  const sent = page.waitForResponse((r) => r.url().endsWith('/sim/inbox') && r.request().method() === 'POST');
  await page.evaluate(() => window.sendToOke());
  const reply = await (await sent).json();
  expect(reply.ok).toBe(true);
  const ids = Object.values(reply.bubble_ids ?? {});
  expect(ids).toHaveLength(1);
  return ids[0];
}

test('intake 없음: 보낸 직후 "접수 기다리는 중" → 6분 "아직 아무도 안 봄" · 어디에도 "오케 작업 중" 없음 · 사이드바 접수 상태 칸', async ({ page }) => {
  // 사이드바 '접수 상태' 칸 — 보내기 전에도 감시 장치 한 줄 (기록이 없으면 회색 "기록 없음")
  await expect(section(page)).toBeVisible();
  await expect(section(page)).toHaveAttribute('aria-label', '접수 상태');
  await expect(tid(page, 'intake-watch', 'none')).toHaveText('감시 장치 기록 없음');

  const id = await sendOne(page, '접수 시험');
  await expect(bar(page)).toHaveAttribute('data-testid-send-state', 'waiting');
  await expect(bar(page)).toHaveText(/^보냄 ✓ \d\d[.:]\d\d · 접수 기다리는 중$/);
  await expect(page.locator('body')).not.toContainText('오케 작업 중');
  await expect(page.locator('body')).not.toContainText('오케 확인');
  await expect(tid(page, 'send-toast')).toBeVisible(); // 보내기 성공 토스트는 그대로
  const row = active(page).locator(`[data-intake-id="${id}"]`);
  await expect(row).toHaveAttribute('data-testid-intake-row', 'waiting');
  await shot(page, 'intake-sent-1440');

  await page.clock.fastForward('05:00');
  await expect(bar(page)).toHaveAttribute('data-testid-send-state', 'waiting');
  await page.clock.fastForward('01:00');
  await expect(bar(page)).toHaveAttribute('data-testid-send-state', 'unseen');
  await expect(bar(page)).toHaveText('아직 아무도 안 봄 · 6분째');
  await expect(row).toHaveAttribute('data-testid-intake-row', 'unseen');
  await expect(page.locator('body')).not.toContainText(/오케 작업 중|작업 중 ·/);
  await shot(page, 'intake-unseen-6min-1440');
  await shot(page, 'intake-sidebar-section', section(page));

  // 폴링은 3분에 끝나지 않는다 — 1분 더 가면 다시 묻고 7분째로 바뀐다
  await page.clock.fastForward('01:00');
  await expect(bar(page)).toHaveText('아직 아무도 안 봄 · 7분째');
});

test('intake 있음: received → 일감 ID · working → 작업 중 · 감시 장치 🟢', async ({ page }) => {
  intake.watch = { at: new Date(await page.evaluate(() => Date.now())).toISOString(), ok: true, version: 't' };
  intake.items = (id) => ({ id, task: 'M1-1217-A', hub: 'm1', state: 'received', at: { received: new Date().toISOString() } });
  const id = await sendOne(page, '받은 시험');
  await expect(bar(page)).toHaveAttribute('data-testid-send-state', 'received');
  await expect(bar(page)).toHaveText('접수됨 · M1-1217-A (m1)');
  await expect(tid(page, 'intake-watch', 'ok')).toContainText('감시 장치 🟢');
  await expect(active(page).locator(`[data-intake-id="${id}"]`)).toContainText('접수됨 · M1-1217-A');
  await shot(page, 'intake-received-1440');

  const now = await page.evaluate(() => Date.now());
  intake.items = (x) => ({ id: x, task: 'M1-1217-A', hub: 'm1', state: 'working', at: { working: new Date(now).toISOString() } });
  intake.watch = { at: new Date(now).toISOString(), ok: true };
  await page.clock.fastForward('03:00');
  await expect(bar(page)).toHaveAttribute('data-testid-send-state', 'working');
  await expect(bar(page)).toHaveText(/^작업 중 · M1-1217-A \(m1\) · \d분째$/);
  await expect(page.locator('body')).not.toContainText('오케 작업 중');
});
