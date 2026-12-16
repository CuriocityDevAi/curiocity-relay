// M3-1217-A — 시안(제안) 위에 말풍선을 달아 보낸 뒤 [지금 코드로 돌아가기] → 새로고침해도 [버리기]로 비울 수 있다.
//   고장(12-17 Kyu): 걸은 단계 0 · 말풍선 1(보냄) → 종료 3버튼이 다 막히고 "기본값이 실패로 종료" · 새로고침해도 그대로.
// 실행: npx playwright test -c scripts/__tests__/sim-flow2-proposal-reset (스스로 새 DB · 빈 채널로 한 벌 띄운다). SHOT_DIR 를 주면 화면을 찍는다.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const CHANNEL = process.env.SIM_CHANNEL_DIR, SHOTS = process.env.SHOT_DIR;
const git = (cwd, ...a) => execFileSync('git', a, { cwd, stdio: 'pipe' }).toString().trim();
const card = (page) => page.frameLocator('#frame-pos').locator('[data-testid^="product-handle_"][data-testid$="_card"]').filter({ hasText: /croissant/i }).first();
const tid = (root, name, value) => root.locator(value === undefined ? `[data-testid-${name}]` : `[data-testid-${name}="${value}"]`);
const shot = (page, name) => (SHOTS ? page.screenshot({ path: path.join(SHOTS, 'M3-1217-A-' + name + '.png') }) : null);
const mock = (page) => page.frameLocator('[data-testid-pp-mock="pos"]').frameLocator('iframe');
const shell = (page, expr) => page.evaluate(expr);

function okeAdds(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oke-'));
  try {
    git(dir, 'clone', '-q', git(CHANNEL, 'remote', 'get-url', 'origin'), 'c');
    const c = path.join(dir, 'c');
    for (const [rel, data] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(c, rel)), { recursive: true });
      fs.writeFileSync(path.join(c, rel), typeof data === 'string' ? data : JSON.stringify(data));
    }
    git(c, 'add', '-A');
    git(c, '-c', 'user.name=oke', '-c', 'user.email=oke@test', 'commit', '-qm', 'oke');
    git(c, 'push', '-q', 'origin', 'HEAD');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
// 채널에 그 말풍선이 남아 있는지 — 원격(bare)에서 본다
const onChannel = (bb) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'chk-'));
  try {
    git(dir, 'clone', '-q', git(CHANNEL, 'remote', 'get-url', 'origin'), 'c');
    return fs.readdirSync(path.join(dir, 'c', 'bubbles')).filter((f) => f.includes(bb) || JSON.parse(fs.readFileSync(path.join(dir, 'c', 'bubbles', f), 'utf8')).text === bb).length;
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
};
const id = 'BB-20261217-0254-' + Math.random().toString(16).slice(2, 6).padEnd(4, '0');
const bubble = { id, at: new Date().toISOString(), step: 1, where: 'POS · 장바구니 · 결제 버튼', targets: [{ app: 'pos', testid: 'pay-btn' }], kind: 'change', text: '결제 버튼을 더 크게', expected: null };
const html = `<!doctype html><html><body style="margin:0;font:24px system-ui;background:#f6f1ff"><h1 style="padding:24px">시안 2</h1><input data-testid="card-bin-input" style="font-size:24px;margin:24px"></body></html>`;
const proposal = {
  [`proposals/${id}/2/index.html`]: html,
  [`proposals/${id}/2/meta.json`]: { bubble: id, n: 2, at: new Date().toISOString(), title: '카드 앞자리 칸', base: { code: { pos: 'abcdef1' }, at: '2026-12-17T00:00:00Z' }, changes: [{ app: 'pos', screen: 'cart', testid: 'card-bin-input' }], on_top_of: null },
};
const TEXT = '이 칸을 더 넓게 하고 싶어 ' + id.slice(-4);

let errors;
test.beforeAll(() => { if (!CHANNEL || /curiocity-live/.test(CHANNEL)) throw new Error('SIM_CHANNEL_DIR = 시험 채널 clone 이 필요합니다'); });
test.beforeEach(({ page }) => { errors = []; page.setDefaultTimeout(20_000); page.on('pageerror', (e) => errors.push(e.message)); page.on('dialog', (d) => d.accept()); });
test.afterEach(() => { expect(errors.filter((m) => /is not defined|is not a function|Cannot read/.test(m))).toEqual([]); });

async function expectCanReset(page) {
  // 버리기는 눌린다 · 시안 위 말풍선만 있으니 "실패로 종료"가 기본값이 아니다
  await expect.soft(tid(page, 'reset-path', 'reset-path-btn')).toBeEnabled({ timeout: 3000 });
  await expect.soft(tid(page, 'end-fail', 'default')).toHaveCount(0, { timeout: 3000 });
  await expect.soft(tid(page, 'end-note')).not.toContainText('기본값이 "실패로 종료"', { timeout: 3000 });
}

test('시안 위 말풍선 보냄 → 지금 코드로 돌아가기 → 새로고침 → [버리기]로 비운다 · 채널 기록은 남는다', async ({ page }) => {
  okeAdds({ [`bubbles/${id}.json`]: bubble, ...proposal });
  await page.goto('/');
  await card(page).waitFor({ timeout: 45_000 });
  await page.waitForTimeout(1500);
  await page.evaluate(async () => { while (_updateAsking) await new Promise((r) => setTimeout(r, 50)); return checkUpdates(); });

  // 1. 걷지 않고 바로 제안 2 를 본다 → 시안 위 칸에 말풍선 → 보냄
  expect(await shell(page, () => window.__shell_state__.steps.length)).toBe(0);
  await tid(page, 'pp-count').click();
  await tid(tid(page, 'pp-item', id), 'pp-try', '2').click();
  await mock(page).getByTestId('card-bin-input').click({ modifiers: ['Shift'] });
  await expect(tid(page, 'bubble-target')).toContainText('제안 2 · ');
  await page.locator('#draft-popover').fill(TEXT);
  await page.locator('#draft-popover').press('ControlOrMeta+Enter');
  await expect.poll(() => shell(page, () => window.__shell_state__.bubbles.length)).toBe(1);
  await page.locator('#btn-send').click();
  await expect.poll(() => shell(page, () => window.__shell_state__.sendState), { timeout: 30_000 }).toBe('sent');
  await expect.poll(() => onChannel(TEXT), { timeout: 30_000 }).toBe(1);

  // 2. 지금 코드로 돌아가기 → 단계 0 · 말풍선 1
  await tid(page, 'pp-back').click();
  expect(await shell(page, () => [window.__shell_state__.steps.length, window.__shell_state__.bubbles.length])).toEqual([0, 1]);
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, '1-back');
  await expectCanReset(page);

  // 3. 새로고침 — 말풍선은 되살아나도 [버리기]가 된다
  await page.reload();
  await card(page).waitFor({ timeout: 45_000 });
  await expect.poll(() => shell(page, () => window.__shell_state__.bubbles.length)).toBe(1);
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, '2-reloaded');
  await expectCanReset(page);

  // 4. 버리기 → 화면 기록만 빈다 · 다시 새로고침해도 안 살아난다 · 채널의 말풍선은 그대로
  await tid(page, 'reset-path', 'reset-path-btn').click();
  await expect.poll(() => shell(page, () => window.__shell_state__.bubbles.length)).toBe(0);
  expect(await page.evaluate(() => window.localStorage.getItem('__shell_walk__'))).toBeNull();
  await page.reload();
  await card(page).waitFor({ timeout: 45_000 });
  await page.waitForTimeout(1500);
  expect(await shell(page, () => window.__shell_state__.bubbles.length)).toBe(0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, '3-discarded');
  expect(onChannel(TEXT)).toBe(1);
});
