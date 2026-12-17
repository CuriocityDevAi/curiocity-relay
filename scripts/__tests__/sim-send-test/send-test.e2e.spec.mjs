// M0-1217-X · 설계심 "시험으로 보내기 (일감 안 만듦)" — 보내기 단추 옆 체크.
//   켜고 보내기 → 시험 채널(bare)에 bubbles/[<app>/]_test/ 파일 · 최상위 0 · 기록 test: true · 체크가 다시 꺼짐 · 시험 토스트
//   끄고 보내기 → bubbles/ 최상위(또는 새 자리 bubbles/<app>/)에 저장 · _test/ 늘지 않음
// 레인 이름을 박지 않는다 — 설정의 첫 레인의 [화면 전체] 로 말풍선을 단다.
// 실행: npx playwright test -c scripts/__tests__/sim-send-test (스스로 새 DB · 빈 채널로 한 벌 띄운다)
import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const SHOTS = process.env.SHOT_DIR;
const tid = (page, name, value) => page.locator(value === undefined ? `[data-testid-${name}]` : `[data-testid-${name}="${value}"]`);
// own-stack 의 시험 채널: <dir>/channel (clone) · <dir>/origin.git (올릴 곳 = bare)
const bare = () => path.join(path.dirname(process.env.SIM_CHANNEL_DIR), 'origin.git');
const files = () => {
  try { return execFileSync('git', ['--git-dir', bare(), 'ls-tree', '-r', '--name-only', 'main', '--', 'bubbles'], { encoding: 'utf8' }).split('\n').filter(Boolean); } catch { return []; }
};
const show = (rel) => JSON.parse(execFileSync('git', ['--git-dir', bare(), 'show', `main:${rel}`], { encoding: 'utf8' }));
const BB = /\/BB-[^/]+\.json$/;
const testFiles = () => files().filter((f) => BB.test(f) && f.split('/').includes('_test'));
const realFiles = () => files().filter((f) => BB.test(f) && !f.split('/').includes('_test'));
let errors = [];

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.evaluate(() => localStorage.removeItem('__shell_walk__'));
  await page.reload();
  await page.locator('[id^="btn-screen-"]').first().waitFor({ timeout: 45_000 });
  await page.evaluate(() => { Object.assign(window.__shell_state__, { steps: [], currentStep: 0, pathHistory: [] }); window.render(); });
});
test.afterEach(() => expect(errors.filter((m) => /is not defined|is not a function|Cannot read/.test(m))).toEqual([]));

// 설정의 첫 레인 [화면 전체] 에 말풍선 1개를 단다
async function addBubble(page, text) {
  await page.locator('[id^="btn-screen-"]').first().click();
  await page.locator('#draft-popover').fill(text);
  await tid(page, 'bubble-popover-save').click();
}
async function send(page) {
  const sent = page.waitForResponse((r) => r.url().endsWith('/sim/inbox') && r.request().method() === 'POST');
  await page.locator('#btn-send').click();
  const res = await sent;
  const reply = await res.json();
  expect(reply.ok).toBe(true);
  expect(reply.pushed).toBe(true);
  return { body: res.request().postDataJSON(), ids: Object.values(reply.bubble_ids ?? {}) };
}

test('체크 켜고 보내기 → _test/ 에만 · 기록 test: true · 체크 다시 꺼짐 / 끄고 보내기 → 최상위', async ({ page }) => {
  const box = tid(page, 'send-test-box');
  await expect(tid(page, 'send-test')).toContainText('시험으로 보내기 (일감 안 만듦)');
  await expect(box).not.toBeChecked(); // 기본 꺼짐
  const real0 = realFiles().length, test0 = testFiles().length;

  // ① 켜고 보내기
  await addBubble(page, '테스트 하는겁니다.');
  await box.check();
  await expect(box).toBeChecked();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/send-test-checked-1440.png` });
  const a = await send(page);
  expect(a.body.test).toBe(true);
  expect(a.ids).toHaveLength(1);
  await expect(tid(page, 'send-toast')).toHaveText('시험 말풍선으로 보냈어요 · 일감 안 만듦');
  await expect(box).not.toBeChecked(); // 보내고 나면 다시 꺼짐
  const tf = testFiles().filter((f) => f.endsWith(`/${a.ids[0]}.json`));
  expect(tf).toHaveLength(1);
  expect(tf[0]).toMatch(/^bubbles\/([^/]+\/)?_test\//); // 옛 자리 bubbles/_test/ · 새 자리 bubbles/<app>/_test/
  expect(show(tf[0]).test).toBe(true);
  expect(realFiles().length).toBe(real0); // 최상위 0 건 늘어남
  expect(await page.evaluate(() => walkRecord().bubbles.filter((b) => b.test === true).length)).toBe(1); // 화면 기록
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/send-test-sent-1440.png` });

  // ② 끄고 보내기 → 최상위
  await addBubble(page, '진짜 신고');
  const b = await send(page);
  expect(b.body.test).toBeUndefined();
  const rf = realFiles().filter((f) => f.endsWith(`/${b.ids[0]}.json`));
  expect(rf).toHaveLength(1);
  expect(show(rf[0]).test).toBeUndefined();
  expect(testFiles().length).toBe(test0 + 1);
  await expect(tid(page, 'send-toast')).toContainText('오케에게 보냈어');
});
