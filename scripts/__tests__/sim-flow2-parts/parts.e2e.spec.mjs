// M3-1213-T — 설계심 2차 화면을 끼우는 자리(registerPart) 와 30초마다 받아 오기. 약속 = plans/sim-flow2-contract.md
// 실행: npx playwright test -c scripts/__tests__/sim-flow2-parts (스스로 새 DB · 빈 채널로 한 벌 띄운다)
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { lastInboxWrite } from '../../ds-core.mjs';

const CHANNEL = process.env.SIM_CHANNEL_DIR, INBOX = process.env.SIM_INBOX;
const git = (cwd, ...a) => execFileSync('git', a, { cwd, stdio: 'pipe' }).toString().trim();
const card = (page) => page.frameLocator('#frame-pos').locator('[data-testid^="product-handle_"][data-testid$="_card"]').filter({ hasText: /croissant/i }).first();
const steps = (page) => page.evaluate(() => window.__shell_state__.steps.length);

test.beforeAll(() => { if (!CHANNEL || /curiocity-live/.test(CHANNEL)) throw new Error('SIM_CHANNEL_DIR = 시험 채널 clone 이 필요합니다'); });
test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await card(page).waitFor({ timeout: 45_000 });
  await page.waitForTimeout(1500);
});

// 오케가 다른 컴퓨터에서 채널에 올린 것처럼.
function okeAdds(rel, text) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oke-'));
  try {
    git(dir, 'clone', '-q', git(CHANNEL, 'remote', 'get-url', 'origin'), 'c');
    const c = path.join(dir, 'c');
    fs.mkdirSync(path.dirname(path.join(c, rel)), { recursive: true });
    fs.writeFileSync(path.join(c, rel), text);
    git(c, 'add', '-A');
    git(c, '-c', 'user.name=oke', '-c', 'user.email=oke@test', 'commit', '-qm', 'reply');
    git(c, 'push', '-q', 'origin', 'HEAD');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

test('네 화면이 등록되고 각자의 js · css 가 온다 · 아직 빈 화면이라 아무것도 안 보인다', async ({ page, request }) => {
  expect(await page.evaluate(() => SHELL_PARTS.map((p) => p.id))).toEqual(['reply', 'proposal', 'merge', 'library']);
  for (const n of ['reply', 'proposal', 'merge', 'library']) {
    expect((await request.get(`/${n}.js`)).headers()['content-type']).toContain('javascript');
    expect((await request.get(`/${n}.css`)).headers()['content-type']).toContain('css');
  }
  expect(await page.evaluate(() => ['header', 'timelineHead', 'banner', 'overlay'].flatMap((s) => partNodes(s)).length)).toBe(0);
});

test('자리마다 끼운 것이 보이고, 한 화면이 고장 나도 걷기는 된다', async ({ page }) => {
  await page.evaluate(() => {
    const mark = (slot) => () => h('span', { class: 'probe', 'data-probe': slot }, slot);
    registerPart({ id: 'broken', header: () => { throw new Error('일부러'); } });
    registerPart({
      id: 'probe', header: mark('header'), timelineHead: mark('timelineHead'), banner: mark('banner'), overlay: mark('overlay'),
      underBubble: ({ id, place }) => h('span', { 'data-probe': 'under-' + place }, id),
      paintFrame: (app, body) => { body.dataset.probe = 'frame-' + app; },
      escape: () => (window.__open ? ((window.__open = false), true) : false),
    });
    window.__open = true;
    window.render();
  });
  for (const s of ['header', 'timelineHead', 'banner', 'overlay', 'frame-pos']) await expect(page.locator(`[data-probe="${s}"]`)).toHaveCount(1);

  await card(page).click();
  await expect.poll(() => steps(page)).toBe(1);
  // 저장소 번호가 없는 말풍선 밑에는 안 나오고, 있으면 그 번호로 나온다
  await page.evaluate(() => { window.__shell_state__.bubbles.push({ id: 1, step: 1, text: 'x', targets: [], kind: 'wrong' }); window.render(); });
  await expect(page.locator('[data-probe="under-card"]')).toHaveCount(0);
  await page.evaluate(() => { Object.assign(window.__shell_state__.bubbles[0], { sent: true, channel_id: 'BB-20261213-0000-abcd' }); window.render(); });
  await expect(page.locator('[data-probe="under-card"]')).toHaveText('BB-20261213-0000-abcd');

  await page.locator('#root').focus();
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => window.__open)).toBe(false);
});

test('시안을 보는 동안(pausesWalk)에는 단계가 늘지 않고, 끝나면 이어진다', async ({ page }) => {
  await page.evaluate(() => { window.__pause = true; registerPart({ id: 'pause', pausesWalk: () => window.__pause }); });
  await card(page).click();
  await page.waitForTimeout(1200);
  expect(await steps(page)).toBe(0);
  await page.evaluate(() => { window.__pause = false; });
  await page.frameLocator('#frame-pos').getByTestId('product-detail-add-to-cart').click();
  await expect.poll(() => steps(page)).toBe(1);
});

test('오케가 채널에 올리면 저장하지 않아도 30초 안에 온다 · 쓰던 글은 안 끊긴다 · "사용"으로 세지 않는다', async ({ page }) => {
  await page.evaluate(() => {
    window.__news = 0;
    registerPart({ id: 'news', refresh: async () => { window.__news += 1; return true; }, header: () => h('span', { 'data-probe': 'news' }, String(window.__news)) });
    const ta = document.body.appendChild(document.createElement('textarea'));
    ta.id = 'typing';
    ta.focus();
  });
  const log = path.join(INBOX, 'observer', 'http-proxy.jsonl'), used = lastInboxWrite(INBOX);
  okeAdds('replies/BB-20261213-0000-abcd/1.json', '{"n":1}');
  await expect.poll(() => fs.existsSync(path.join(CHANNEL, 'replies/BB-20261213-0000-abcd/1.json')), { timeout: 45_000 }).toBe(true);
  await expect.poll(() => page.evaluate(() => window.__news)).toBeGreaterThan(0);
  await expect(page.locator('#typing')).toBeFocused();
  await expect(page.locator('[data-probe="news"]')).toHaveCount(0); // 쓰는 중이라 아직 안 그림
  await page.evaluate(() => { document.getElementById('typing').remove(); return checkUpdates(); });
  await expect(page.locator('[data-probe="news"]')).toHaveCount(1);
  expect(lastInboxWrite(INBOX)).toBe(used);
  expect(fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : '').not.toContain('/sim/updates');
});
