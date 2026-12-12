// M3-1212-E — 설계심 흐름 개편 1차: 실패로 종료 → 실패 케이스 · 정답지 미변경 / 통과로 종료 / 도구 문제 / 안쪽 박스 / 경로 목록.
// 사전: 시험 DB 백엔드 + 설계심이 SIM_PORT 에 떠 있고, 채널은 빈 시험 저장소(SIM_CHANNEL_DIR)일 것. 실채널 금지.
// 실행: SIM_PORT=<포트> SIM_CHANNEL_DIR=<시험 채널 clone> npx playwright test -c scripts/__tests__/sim-flow
// 위치: 코어는 앱 이름 금지(A4) · 앱 폴더는 실행 코드 금지(A5) 라서 scripts/__tests__ 에 둔다.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const CHANNEL = process.env.SIM_CHANNEL_DIR;
const SHOTS = process.env.SHOT_DIR;
const PHONE = '1355550142'; // 시험 DB 에만 있는 번호 (앞 08 은 키패드가 채움)

let pos, cd, errors;
const shot = (page, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png` }) : null);
const tid = (page, name, value) => page.locator(value === undefined ? `[data-testid-${name}]` : `[data-testid-${name}="${value}"]`);
const card = () => pos.locator('[data-testid^="product-handle_"][data-testid$="_card"]').filter({ hasText: /croissant/i }).first();
const shellState = (page, key) => page.evaluate((k) => window.__shell_state__[k], key);
const read = (...p) => JSON.parse(fs.readFileSync(path.join(CHANNEL, ...p), 'utf8'));
const ls = (dir) => (fs.existsSync(path.join(CHANNEL, dir)) ? fs.readdirSync(path.join(CHANNEL, dir)) : []);
const commits = () => Number(execFileSync('git', ['rev-list', '--count', 'origin/main'], { cwd: CHANNEL }).toString());
const expectedFiles = () => ls('paths').flatMap((d) => ls('paths/' + d).filter((f) => f.startsWith('expected')).map((f) => d + '/' + f + ':' + fs.readFileSync(path.join(CHANNEL, 'paths', d, f), 'utf8')));

// 앞 손님이 번호 입력·확인 중이면 제품이 다음 결제를 막는다 — 손님이 하듯 끝까지 눌러 비운다.
async function freeDisplay(page) {
  const buttons = [cd.getByTestId('skip-button'), cd.getByTestId('continue-button'), cd.getByText(/Yes, that.s me/)];
  for (let i = 0; i < 4; i++) {
    let clicked = false;
    for (const b of buttons) {
      if (!clicked && await b.first().isVisible()) { await b.first().click(); clicked = true; }
    }
    if (!clicked) return;
    await page.waitForTimeout(2500);
  }
}
// 마지막에 저장한 실패 케이스 — id 끝은 무작위라 저장 시각으로 고른다.
const lastCase = () => ls('fails').map((id) => ({ id, ...read('fails', id, 'case.json') })).sort((a, b) => a.at.localeCompare(b.at)).at(-1);

test.beforeAll(() => { if (!CHANNEL || /curiocity-live/.test(CHANNEL)) throw new Error('SIM_CHANNEL_DIR = 시험 채널 clone 이 필요합니다'); });
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  pos = page.frameLocator('#frame-pos');
  cd = page.frameLocator('#frame-cd');
  await card().waitFor({ timeout: 45_000 });
  await page.waitForTimeout(1500);
  await freeDisplay(page);
  await page.evaluate(() => {
    window.takeEvidence();
    Object.assign(window.__shell_state__, { steps: [], currentStep: 0 });
    window.render();
  });
});
test.afterEach(async ({ page }) => {
  await freeDisplay(page);
  expect(errors.filter((m) => /is not defined|is not a function|Cannot read/.test(m))).toEqual([]);
});

const oneStep = async (page) => { await card().click(); await page.waitForTimeout(900); };
async function addBubble(page, { kind = 'wrong', text, expected, on = card() }) {
  await on.click({ modifiers: ['Shift'] });
  await expect(page.locator('#draft-popover')).toBeFocused();
  await tid(page, 'bubble-kind', kind).click();
  await page.locator('#draft-popover').fill(text);
  if (expected) await page.locator('#draft-expected').fill(expected);
  await tid(page, 'bubble-popover-save').click();
  await expect.poll(() => shellState(page, 'sel')).toHaveLength(0);
}

// 결제 → 번호 입력 → 본인 확인 화면까지.
async function toConfirm(page) {
  await card().click();
  await pos.getByTestId('product-detail-add-to-cart').click();
  await pos.getByTestId('cart-pay').click();
  await pos.getByTestId('checkout-pay-qris').click();
  await pos.getByTestId('qris-generate-btn').click();
  await expect(cd.getByTestId('qris-amount')).toBeVisible();
  await page.waitForTimeout(3500);
  await pos.getByTestId('qris-simulate-btn').click();
  await cd.getByTestId('key-1').waitFor({ timeout: 20_000 });
  await page.waitForTimeout(1200);
  for (const d of PHONE) await cd.getByTestId('key-' + d).click();
  await cd.getByTestId('ok-button').click();
  const next = cd.getByTestId('continue-button');
  await expect(next.or(cd.getByTestId('confirm-panel')).first()).toBeVisible();
  if (await next.isVisible()) await next.click();
  await expect(cd.getByTestId('confirm-panel')).toBeVisible();
  await page.waitForTimeout(800);
}

test('안쪽 박스 선택 → 틀림 + 정답 → 실패로 종료 → 실패 케이스 저장 · 정답지 미변경 → 오답지에서 다시 보기', async ({ page }) => {
  await toConfirm(page);
  const steps = (await shellState(page, 'steps')).length;
  const label = cd.getByText('Current balance');
  await label.click({ modifiers: ['Shift'] });
  await expect(tid(page, 'bubble-target')).toHaveText(/^대상: 손님 화면.* · 번호 확인 · Current balance 박스$/);
  let [sel] = await shellState(page, 'sel');
  expect(sel).toMatchObject({ testid: null, label: 'Current balance' });
  expect(sel.value).toMatch(/^Rp [\d.]+$/);
  expect(sel.within[0]).toBe('confirm-panel');
  // 같은 자리 한 번 더 = 바깥(패널) · [좁히기] = 다시 박스
  await label.click({ modifiers: ['Shift'] });
  await expect.poll(async () => (await shellState(page, 'sel'))[0]?.testid).toBe('confirm-panel');
  await tid(page, 'bubble-narrower').click();
  await expect.poll(async () => (await shellState(page, 'sel'))[0]?.label).toBe('Current balance');
  // 고른 박스 = 파란 굵은 테두리(축소돼도 3px) + 바로 아래 한 줄 (시안 Main)
  const picked = page.locator('section.frame[data-app="cd"] .name-label');
  await expect(picked).toHaveText('선택됨: Current balance 박스 (패널 전체가 아니라 이 박스만)');
  const ring = await cd.locator('#__sim_overlay__ > div').evaluate((el) => {
    const scale = window.frameElement.getBoundingClientRect().width / window.innerWidth;
    const frame = window.frameElement.getBoundingClientRect();
    return { color: getComputedStyle(el).outlineColor, width: parseFloat(getComputedStyle(el).outlineWidth) * scale, bottom: frame.top + el.getBoundingClientRect().bottom * scale };
  });
  expect(ring.color).toBe('rgb(31, 63, 174)');
  expect(ring.width).toBeGreaterThan(2.4);
  const gap = (await picked.boundingBox()).y - ring.bottom;
  expect(gap).toBeGreaterThanOrEqual(0);
  expect(gap).toBeLessThan(16);
  expect(await shellState(page, 'sel')).toHaveLength(1);
  expect((await shellState(page, 'steps')).length).toBe(steps); // 고르는 동작은 단계가 아니다

  await page.locator('#draft-popover').fill('Rp 0 으로 보여. 쌓여야 하는 포인트가 나오지 않는 문제가 있음.');
  await page.locator('#draft-expected').fill('이번 결제로 쌓일 포인트가 더해진 금액');
  await shot(page, 'impl-main-typing');
  await tid(page, 'bubble-popover-save').click();
  await expect(tid(page, 'tl-box-bubble', 'cd:cd.confirm')).toHaveText('틀림 1');
  await expect(tid(page, 'end-note')).toContainText('말풍선이 1개 달려 있어 기본값이 "실패로 종료"예요');
  await expect(tid(page, 'tl-flow')).toHaveText(/^판매 → 장바구니 → .*번호 입력 → (첫 방문 확인 → )?번호 확인 · 합계 /);
  await expect(tid(page, 'end-fail', 'default')).toBeVisible();
  await expect.poll(async () => (await shellState(page, 'bubbleShots'))[1]?.url).toBeTruthy();
  await shot(page, 'impl-main');

  const before = { expected: expectedFiles(), commits: commits(), paths: ls('paths') };
  await tid(page, 'end-fail').click();
  const panel = tid(page, 'fail-panel');
  await expect(panel).toContainText('실패 케이스로 저장');
  await expect(tid(page, 'fp-now')).toHaveText('지금 값 · ' + sel.value);
  await expect(tid(page, 'fp-expected')).toHaveText('나와야 하는 값 · 이번 결제로 쌓일 포인트가 더해진 금액');
  await expect(panel).toContainText(/자동 확인 \d+건 일치/);
  await expect(tid(page, 'fp-send', 'issue')).toBeChecked();
  await expect(panel.locator('.fp-shot img')).toBeVisible();
  await shot(page, 'impl-fail');

  // 취소하면 걷던 경로 그대로
  await tid(page, 'fp-cancel').click();
  expect((await shellState(page, 'steps')).length).toBe(steps);
  await tid(page, 'end-fail').click();
  await tid(page, 'fp-save').click();
  await expect(panel).toHaveCount(0, { timeout: 30_000 });
  await expect.poll(() => shellState(page, 'steps')).toHaveLength(0);

  expect(expectedFiles()).toEqual(before.expected);
  expect(ls('paths')).toEqual(before.paths);
  expect(commits()).toBe(before.commits + 1); // 케이스 + 말풍선이 커밋 1건
  const saved = lastCase();
  const { id } = saved;
  expect(saved).toMatchObject({ status: 'failed', state: 'sent', want_proposal: false, step_count: steps });
  expect(saved.bubbles).toHaveLength(1);
  expect(saved.bubbles[0]).toMatchObject({ kind: 'wrong', expected: '이번 결제로 쌓일 포인트가 더해진 금액', want_proposal: false, now: sel.value });
  expect(read('bubbles', saved.bubbles[0].id + '.json')).toMatchObject({ kind: 'wrong', expected: saved.bubbles[0].expected, want_proposal: false, fail_case_id: id });
  expect(fs.readFileSync(path.join(CHANNEL, 'fails', id, 'trace.jsonl'), 'utf8').trim().split('\n')).toHaveLength(steps);

  await freeDisplay(page);
  await page.reload(); // 새로고침 뒤에도 남는다
  await tid(page, 'path-list-open').click();
  await tid(page, 'path-tab', 'failed').click();
  const row = tid(page, 'path-row', id);
  await expect(row).toContainText('말풍선 1');
  await expect(row).toContainText('보냄');
  await shot(page, 'impl-list-failed');
  await row.click();
  await expect(tid(page, 'path-detail')).toContainText('Rp 0 으로 보여');
  await expect(tid(page, 'path-detail').locator('.tl-box-bubble-badge.wrong')).toHaveText('틀림 1');
  await expect(tid(page, 'path-detail').locator('.fp-shot img')).toBeVisible();
  await expect(tid(page, 'path-detail').locator('textarea, input')).toHaveCount(0);
  await shot(page, 'impl-list-detail');
});

test('정답을 비우면 null 로 저장 · "오케가 되물을 예정" / 화면 바꾸기 → 제안 받기가 미리 선택', async ({ page }) => {
  await oneStep(page);
  await addBubble(page, { kind: 'change', text: '버튼을 더 크게', on: pos.getByTestId('product-detail-add-to-cart') });
  await expect(tid(page, 'bc-expected', 'ask')).toContainText('오케가 되물을 예정');
  await tid(page, 'end-fail').click();
  await expect(tid(page, 'fp-expected', 'ask')).toHaveText('나와야 하는 값 · 오케가 되물을 예정');
  await expect(tid(page, 'fp-send', 'proposal')).toBeChecked();
  await tid(page, 'fp-save').click();
  await expect(tid(page, 'fail-panel')).toHaveCount(0, { timeout: 30_000 });
  const saved = lastCase();
  expect(saved.want_proposal).toBe(true);
  expect(saved.bubbles[0]).toMatchObject({ kind: 'change', expected: null, want_proposal: true });
});

test('이미 보낸 말풍선 → 실패로 종료해도 두 번 저장하지 않는다 · 다음 경로의 1번 말풍선도 보내진다', async ({ page }) => {
  for (const text of ['첫 경로', '둘째 경로']) {
    await oneStep(page);
    await addBubble(page, { text, on: pos.getByTestId('product-detail-add-to-cart') });
    await page.locator('#btn-send').click();
    await expect.poll(() => shellState(page, 'sendState'), { timeout: 30_000 }).toBe('sent');
    const count = ls('bubbles').length;
    await tid(page, 'end-fail').click();
    await tid(page, 'fp-save').click();
    await expect(tid(page, 'fail-panel')).toHaveCount(0, { timeout: 30_000 });
    expect(ls('bubbles')).toHaveLength(count);
    const saved = lastCase();
    expect(read('bubbles', saved.bubbles[0].id + '.json').text).toBe(text);
    await card().waitFor();
    await page.waitForTimeout(1500);
  }
});

test('말풍선 없이 통과로 종료 → 기존 정답 값 확인 팝업 → 정답지 저장 → 목록 정답지 탭', async ({ page }) => {
  await oneStep(page);
  await expect(tid(page, 'end-fail', 'default')).toHaveCount(0);
  await tid(page, 'end-path').click();
  await expect(tid(page, 'ap-backdrop')).toBeVisible();
  await expect(page.locator('.ap-loading')).toHaveCount(0);
  await tid(page, 'ap-approve').click();
  await expect(tid(page, 'ap-backdrop')).toHaveCount(0, { timeout: 30_000 });
  await expect.poll(() => expectedFiles().length).toBeGreaterThan(0);
  await tid(page, 'path-list-open').click();
  await expect(tid(page, 'path-row')).toHaveCount(1);
  await expect(tid(page, 'path-row')).toContainText('통과 확정');
  await shot(page, 'impl-list-approved');
});

test('도구 문제 말풍선만 있으면 통과 종료 가능 · 말풍선은 같이 보내진다 · 실패 저장은 안 된다', async ({ page }) => {
  await oneStep(page);
  await addBubble(page, { kind: 'tool', text: '설계심 글자가 작아', on: pos.getByTestId('product-detail-add-to-cart') });
  await expect(tid(page, 'end-fail', 'default')).toHaveCount(0);
  await tid(page, 'end-fail').click();
  await expect(tid(page, 'fp-empty')).toBeVisible();
  await expect(tid(page, 'fp-save')).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(tid(page, 'fail-panel')).toHaveCount(0);

  const count = ls('bubbles').length;
  await tid(page, 'end-path').click();
  await expect(tid(page, 'unsent-confirm')).toHaveCount(0);
  await expect(page.locator('.ap-loading')).toHaveCount(0);
  await tid(page, 'ap-approve').click();
  await expect(tid(page, 'ap-backdrop')).toHaveCount(0, { timeout: 30_000 });
  const added = ls('bubbles').filter((f) => f.endsWith('.json')).map((f) => read('bubbles', f)).filter((b) => b.kind === 'tool');
  expect(ls('bubbles').length).toBe(count + 1);
  expect(added.at(-1)).toMatchObject({ text: '설계심 글자가 작아', expected: null });
});

test('안 보낸 틀림 말풍선 + 통과로 종료 → 막고 묻는다 · 취소하면 종료 버튼 3개가 그대로', async ({ page }) => {
  await oneStep(page);
  await addBubble(page, { text: '틀림', on: pos.getByTestId('product-detail-add-to-cart') });
  await tid(page, 'end-path').click();
  await expect(tid(page, 'unsent-confirm')).toBeVisible();
  await tid(page, 'unsent-confirm-cancel').click();
  await expect(tid(page, 'ap-backdrop')).toHaveCount(0);
  await expect(page.locator('.end-btn:visible')).toHaveText(['통과로 종료', '실패로 종료', '버리기']);
  // 끝낸 뒤에도 실패로 바꿀 수 있다
  await tid(page, 'end-fail').click();
  await expect(tid(page, 'fp-card')).toHaveCount(1);
  await tid(page, 'fp-cancel').click();
  await tid(page, 'timeline-discard').click();
  await expect(tid(page, 'reset-path')).toBeDisabled();
});

// ─────────────── M3-1212-F: 말풍선 달린 경로가 정답지로 새지 않게 (PR #259 리뷰 R0-1212-N) ───────────────
const failCount = () => ls('fails').length;
// 흐린 [통과로 종료]를 눌러도 경고 + 실패가 기본 → 실패로 바꿔 저장하면 정답지는 그대로.
async function warnThenFail(page, warning) {
  const before = { expected: expectedFiles(), fails: failCount() };
  await expect(page.locator('.ap-loading')).toHaveCount(0);
  await expect(tid(page, 'ap-judged')).toHaveText(warning);
  expect(await page.locator('.ap-modal > *').nth(1).getAttribute('data-testid-ap-judged')).toBe('1'); // 제목 바로 밑 = 맨 위
  await expect(page.locator('.ap-foot .ap-approve')).toHaveText(['실패로 종료로 바꾸기']); // 강조 버튼은 이것 하나
  await tid(page, 'ap-to-fail').click();
  await expect(tid(page, 'ap-backdrop')).toHaveCount(0);
  await expect(tid(page, 'fail-panel')).toBeVisible();
  await tid(page, 'fp-save').click();
  await expect(tid(page, 'fail-panel')).toHaveCount(0, { timeout: 30_000 });
  expect(expectedFiles()).toEqual(before.expected);
  expect(failCount()).toBe(before.fails + 1);
}
const passButton = (page) => page.locator('.end-btn', { hasText: '통과로 종료' });
async function expectMuted(page) {
  await expect(passButton(page)).toHaveCSS('background-color', 'rgb(244, 244, 241)');
  await expect(passButton(page)).toHaveCSS('color', 'rgb(107, 106, 99)');
}

test('보낸 틀림 말풍선 + 통과로 종료 → 버튼이 흐리고 · 팝업이 경고하고 · 실패로 바꾸기가 기본', async ({ page }) => {
  await oneStep(page);
  await expect(passButton(page)).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await addBubble(page, { text: '보낸 틀림', on: pos.getByTestId('product-detail-add-to-cart') });
  await expectMuted(page);
  await page.locator('#btn-send').click();
  await expect.poll(() => shellState(page, 'sendState'), { timeout: 30_000 }).toBe('sent');
  await tid(page, 'end-path').click();
  await expect(tid(page, 'ap-judged')).toBeVisible();
  await shot(page, 'impl-pass-warning');
  await warnThenFail(page, '틀림 1개가 달린 경로예요. 통과로 저장하면 정답지가 됩니다');
});

test('안 보낸 말풍선 + [보내고 계속] → 같은 경고 · 실패로 바꾸기가 기본', async ({ page }) => {
  await oneStep(page);
  await addBubble(page, { text: '안 보낸 틀림', on: pos.getByTestId('product-detail-add-to-cart') });
  await addBubble(page, { kind: 'change', text: '버튼을 더 크게', on: pos.getByTestId('product-detail-add-to-cart') });
  await expectMuted(page);
  await tid(page, 'end-path').click();
  await tid(page, 'unsent-confirm-send').click();
  await expect(tid(page, 'ap-judged')).toBeVisible({ timeout: 30_000 });
  await warnThenFail(page, '틀림 1개 · 바꿀 곳 1개가 달린 경로예요. 통과로 저장하면 정답지가 됩니다');
});

test('경로를 끝낸 뒤에 단 말풍선도 그 경로의 것 → 흐림 · 막고 묻기 · 경고', async ({ page }) => {
  await oneStep(page);
  await tid(page, 'end-path').click();
  await expect(page.locator('.ap-loading')).toHaveCount(0);
  await expect(tid(page, 'ap-judged')).toHaveCount(0);
  await expect(page.locator('.ap-foot .ap-approve')).toHaveCount(1);
  await tid(page, 'ap-cancel').click();
  await card().waitFor();
  await page.waitForTimeout(1500);
  await addBubble(page, { text: '끝낸 뒤 발견' });
  await expectMuted(page);
  await tid(page, 'timeline-approve').click();
  await tid(page, 'unsent-confirm-send').click();
  await expect(tid(page, 'ap-judged')).toBeVisible({ timeout: 30_000 });
  await warnThenFail(page, '틀림 1개가 달린 경로예요. 통과로 저장하면 정답지가 됩니다');
  expect(await shellState(page, 'bubbles')).toHaveLength(0);
});

test('[넓히기]/[좁히기]를 마우스로 누른 뒤에도 ⌥↑↓ · Esc 가 먹고 다음 말풍선과 안 섞인다', async ({ page }) => {
  await oneStep(page);
  const target = pos.getByTestId('product-detail-add-to-cart');
  const outline = pos.locator('#__sim_overlay__ > div');
  const picked = async () => (await shellState(page, 'sel')).map((t) => [t.testid, t.css, t.wider, t.narrower].join('|'));
  await target.click({ modifiers: ['Shift'] });
  await expect(page.locator('#draft-popover')).toBeFocused();
  const first = await picked();
  await page.locator('#draft-popover').fill('버릴 글');
  await tid(page, 'bubble-wider').click();
  await expect.poll(picked).not.toEqual(first);
  const wide = await picked();
  await page.keyboard.press('Alt+ArrowDown');
  await expect.poll(picked).toEqual(first);
  await page.keyboard.press('Alt+ArrowUp');
  await expect.poll(picked).toEqual(wide);
  await tid(page, 'bubble-narrower').click();
  await expect.poll(picked).toEqual(first);
  await page.keyboard.press('Escape');
  await expect.poll(picked).toEqual([]);
  await expect(outline).toHaveCount(0);
  // 포커스가 어디에도 없을 때도
  await target.click({ modifiers: ['Shift'] });
  await tid(page, 'bubble-wider').click();
  await expect.poll(picked).toEqual(wide);
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press('Escape');
  await expect.poll(picked).toEqual([]);
  // 다음 말풍선에는 새로 고른 것만, 쓰다 만 글도 없이
  await target.click({ modifiers: ['Shift'] });
  await expect.poll(picked).toEqual(first);
  await expect(page.locator('#draft-popover')).toHaveValue('');
  await page.locator('#draft-popover').fill('새 말풍선');
  await tid(page, 'bubble-popover-save').click();
  await expect.poll(async () => (await shellState(page, 'bubbles')).map((b) => [b.text, b.targets.length])).toEqual([['새 말풍선', 1]]);
});

test('1440×900: QRIS 한 바퀴를 걸어도 타임라인 카드 위·아래가 안 잘리고 안쪽 스크롤도 없다', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await toConfirm(page);
  const boxes = await page.locator('.tl-lane').evaluateAll((lanes) => lanes.flatMap((lane) => {
    const view = lane.querySelector('.tl-boxes').getBoundingClientRect();
    return [...lane.querySelectorAll('.tl-box')].map((el) => {
      const r = el.getBoundingClientRect();
      const rows = el.querySelector('.tl-box-rows');
      return { name: el.querySelector('.tl-box-name').textContent, above: view.top - r.top, below: r.bottom - view.bottom, hidden: rows.scrollHeight - rows.clientHeight };
    });
  }));
  await shot(page, 'impl-timeline-1440x900');
  expect(boxes.length).toBeGreaterThanOrEqual(4);
  expect(boxes.filter((b) => b.above > 0 || b.below > 0 || b.hidden > 1)).toEqual([]);
});
