// M3-1212-E — 설계심 흐름 개편 1차: 실패로 종료 → 실패 케이스 · 정답지 미변경 / 통과로 종료 / 도구 문제 / 안쪽 박스 / 경로 목록.
// 사전: 시험 DB 백엔드 + 설계심이 SIM_PORT 에 떠 있고, 채널은 빈 시험 저장소(SIM_CHANNEL_DIR)일 것. 실채널 금지.
// 실행: npx playwright test -c scripts/__tests__/sim-flow (스스로 새 DB 로 한 벌 띄운다) · 떠 있는 것에 돌리려면 SIM_PORT=<포트> SIM_CHANNEL_DIR=<시험 채널 clone> npx playwright test -c scripts/__tests__/sim-flow
// 위치: 코어는 앱 이름 금지(A4) · 앱 폴더는 실행 코드 금지(A5) 라서 scripts/__tests__ 에 둔다.
import { test, expect } from '@playwright/test';
import { pressApprove } from '../press-approve.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const CHANNEL = process.env.SIM_CHANNEL_DIR;
const SHOTS = process.env.SHOT_DIR;
const PHONE = '1355550' + String(Date.now()).slice(-3); // 돌릴 때마다 새 번호 = 첫 방문 화면을 지난다 (앞 08 은 키패드가 채움)

let pos, cd, errors, dialogs, dialogAnswer;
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
// 말풍선 한 장의 최신 판 (<id>.json · <id>.v2.json …).
const revisionsOf = (id) => ls('bubbles').filter((f) => f === id + '.json' || (f.startsWith(id + '.v') && f.endsWith('.json')))
  .map((f) => read('bubbles', f)).sort((a, b) => (a.revision ?? 1) - (b.revision ?? 1));
const bubbleNow = (id) => revisionsOf(id).at(-1);
// 마지막에 저장한 실패 케이스 — id 끝은 무작위라 저장 시각으로 고른다.
const lastCase = () => ls('fails').map((id) => ({ id, ...read('fails', id, 'case.json') })).sort((a, b) => a.at.localeCompare(b.at)).at(-1);

test.beforeAll(() => { if (!CHANNEL || /curiocity-live/.test(CHANNEL)) throw new Error('SIM_CHANNEL_DIR = 시험 채널 clone 이 필요합니다'); });
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  dialogs = [];
  dialogAnswer = true;
  page.on('dialog', (d) => { dialogs.push(d.message()); return dialogAnswer ? d.accept() : d.dismiss(); });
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
  // 고른 박스 = 파란 굵은 테두리(축소돼도 3px) + 바로 옆 한 줄 (시안 Main)
  const picked = page.locator('section.frame[data-app="cd"] .name-label');
  await expect(picked).toHaveText('선택됨: Current balance 박스 (패널 전체가 아니라 이 박스만)');
  const ring = await cd.locator('#__sim_overlay__ > div').evaluate((el) => {
    const scale = window.frameElement.getBoundingClientRect().width / window.innerWidth;
    const frame = window.frameElement.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return { color: getComputedStyle(el).outlineColor, width: parseFloat(getComputedStyle(el).outlineWidth) * scale, box: { x: frame.x + r.x * scale, y: frame.y + r.y * scale, width: r.width * scale, height: r.height * scale } };
  });
  expect(ring.color).toBe('rgb(31, 63, 174)');
  expect(ring.width).toBeGreaterThan(2.4);
  // 이름표는 박스 바로 옆이되 손님 화면의 버튼을 덮지 않는다
  const tag = await picked.boundingBox();
  const box = ring.box;
  expect(Math.max(tag.x - (box.x + box.width), box.x - (tag.x + tag.width), tag.y - (box.y + box.height), box.y - (tag.y + tag.height))).toBeLessThan(16);
  for (const button of [cd.getByText(/Yes, that.s me/), cd.getByText('Change number')]) {
    const at = await button.first().boundingBox();
    expect(tag.x + tag.width <= at.x || at.x + at.width <= tag.x || tag.y + tag.height <= at.y || at.y + at.height <= tag.y).toBe(true);
  }
  expect(await shellState(page, 'sel')).toHaveLength(1);
  expect((await shellState(page, 'steps')).length).toBe(steps); // 고르는 동작은 단계가 아니다

  await page.locator('#draft-popover').fill('Rp 0 으로 보여. 쌓여야 하는 포인트가 나오지 않는 문제가 있음.');
  await page.locator('#draft-expected').fill('이번 결제로 쌓일 포인트가 더해진 금액');
  await shot(page, 'impl-main-typing');
  await tid(page, 'bubble-popover-save').click();
  await expect(tid(page, 'tl-box-bubble', 'cd:cd.confirm')).toHaveText('틀림 1');
  await expect(page.locator('.bc-screen')).toHaveText('번호 확인'); // 팝오버·타임라인과 같은 이름
  const numbers = await page.locator('.tl-box-step-n').allTextContents();
  expect(numbers.filter((n, i) => numbers.indexOf(n) !== i)).toEqual([]); // 같은 단계가 두 번 나오지 않는다
  await expect(tid(page, 'end-note')).toContainText('틀림 말풍선이 1개 있어 통과로 끝낼 수 없어요');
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
    await ready(page);
  }
});

test('말풍선 없이 통과로 종료 → 기존 정답 값 확인 팝업 → 정답지 저장 → 목록 정답지 탭', async ({ page }) => {
  await oneStep(page);
  await expect(tid(page, 'end-fail', 'default')).toHaveCount(0);
  await tid(page, 'end-path').click();
  await expect(tid(page, 'ap-backdrop')).toBeVisible();
  await expect(page.locator('.ap-loading')).toHaveCount(0);
  // M2-1219-A: 상품만 누른 길은 확인할 값이 없다 — 승인 단추 대신 [버리기]가 기본이다
  await expect(tid(page, 'ap-empty')).toHaveText('확인할 값이 없어 정답지로 쓸 수 없어요. 보통은 [버리기]예요.');
  await expect(tid(page, 'ap-approve')).toHaveCount(0);
  await expect(page.locator('.ap-foot .ap-approve')).toHaveText(['버리기']);
  await pressApprove(page);
  await expect(tid(page, 'ap-backdrop')).toHaveCount(0, { timeout: 30_000 });
  await expect.poll(() => expectedFiles().length).toBeGreaterThan(0);
  await tid(page, 'path-list-open').click();
  await expect(tid(page, 'path-row')).toHaveCount(1);
  await expect(tid(page, 'path-row')).toContainText('통과 확정');
  await expect(tid(page, 'path-no-values')).toHaveText('확인할 값 없음');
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
  await pressApprove(page);
  await expect(tid(page, 'ap-backdrop')).toHaveCount(0, { timeout: 30_000 });
  const added = ls('bubbles').filter((f) => f.endsWith('.json')).map((f) => read('bubbles', f)).filter((b) => b.kind === 'tool');
  expect(ls('bubbles').length).toBe(count + 1);
  expect(added.at(-1)).toMatchObject({ text: '설계심 글자가 작아', expected: null });
});

test('안 보낸 바꾸기 말풍선 + 통과로 종료 → 막고 묻는다 · 취소하면 종료 버튼 3개가 그대로', async ({ page }) => {
  await oneStep(page);
  await addBubble(page, { kind: 'change', text: '바꾸기', on: pos.getByTestId('product-detail-add-to-cart') });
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

// ─────────────── M3-1212-H: 틀림이 있으면 통과로 끝낼 수 없다 (Kyu 12-12 20:38 "막기") ───────────────
const approvalPosts = (page) => { const seen = []; page.on('request', (r) => { if (r.url().endsWith('/sim/approvals') && r.method() === 'POST') seen.push(r); }); return seen; };
// 버튼 클릭 · Enter · ⌘A→Enter 어느 길로도 팝업이 안 열리고 승인 요청이 안 나간다.
async function expectBlocked(page) {
  const posts = approvalPosts(page);
  const before = await walkNow(page);
  await expectMuted(page);
  await expect(passButton(page)).toBeDisabled();
  // M3-1217-P · 흔들림 1/9: 단계 값이 들어올 때마다 타임라인을 통째로 새로 그린다(app.js renderTimelineOnly).
  //   force 클릭 도중 버튼이 바뀌면 Playwright 가 "Element is not visible" 로 바로 멈춘다(force 는 다시 안 해 봄).
  //   다시 해 보는 범위는 이 클릭 한 줄뿐 — 요청 수 · 경로 상태 기준(posts · before)은 위에서 한 번만 잡고
  //   아래에서 한 번만 비교하므로, 클릭이 딱 한 번이라도 막힘을 뚫으면 빨강이다.
  await expect(() => passButton(page).click({ force: true, timeout: 2_000 })).toPass({ timeout: 10_000 });
  await passButton(page).evaluate((el) => { el.focus(); el.click(); });
  await page.keyboard.press('Enter');
  await page.evaluate(() => document.activeElement?.blur());
  for (const mod of ['Meta', 'Control']) {
    await page.keyboard.press(mod + '+a');
    expect(await shellState(page, 'armed')).toBeNull();
    await page.keyboard.press('Enter');
  }
  await page.waitForTimeout(500);
  await expect(tid(page, 'unsent-confirm')).toHaveCount(0);
  await expect(tid(page, 'ap-backdrop')).toHaveCount(0);
  expect(posts).toHaveLength(0);
  expect(await walkNow(page)).toEqual(before); // 경로도 끝나지 않는다
}

for (const sent of [false, true]) {
  test(`${sent ? '보낸' : '안 보낸'} 틀림 말풍선 → 통과 비활성 + 안내 · 삭제하면 다시 눌린다`, async ({ page }) => {
    await oneStep(page);
    await expect(passButton(page)).toBeEnabled();
    await addBubble(page, { text: '틀림', on: detail() });
    if (sent) {
      await page.locator('#btn-send').click();
      await expect.poll(() => shellState(page, 'sendState'), { timeout: 30_000 }).toBe('sent');
    }
    await expect(tid(page, 'end-note')).toHaveText('틀림 말풍선이 1개 있어 통과로 끝낼 수 없어요. [실패로 종료]를 누르거나 틀림 말풍선을 삭제하세요.');
    expect(await tid(page, 'end-note').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true); // 안내가 안 잘린다
    await expectBlocked(page);
    await shot(page, sent ? 'impl-pass-blocked-sent' : 'impl-main');
    await tid(page, 'bc-del').click();
    if (sent) await expect(tid(page, 'undo-toast')).toContainText('오케에게 보낸 것은 오케에게 남아요');
    else await expect(tid(page, 'undo-toast')).not.toContainText('오케에게');
    await expect(passButton(page)).toBeEnabled();
    await openPass(page);
    await approveAll(page, []);
  });
}

test('화면 바꾸기·도구 말풍선만 있으면 지금처럼 통과할 수 있다 (경고 뒤 승인)', async ({ page }) => {
  await oneStep(page);
  await addBubble(page, { kind: 'change', text: '버튼을 더 크게', on: detail() });
  await addBubble(page, { kind: 'tool', text: '글자가 작아', on: detail() });
  await expect(passButton(page)).toBeEnabled();
  await expectMuted(page);
  await openPass(page);
  await expect(tid(page, 'ap-judged')).toHaveText('바꿀 곳 1개가 달린 경로예요. 통과로 저장하면 정답지가 됩니다');
  await expect(page.locator('.ap-foot .ap-approve')).toHaveText(['실패로 종료로 바꾸기']);
  await approveAll(page, ['버튼을 더 크게', '글자가 작아']);
});

test('⌘A 로 승인을 걸어 둔 뒤 틀림을 달면 대기가 풀린다', async ({ page }) => {
  await oneStep(page);
  await page.evaluate(() => document.activeElement?.blur()); // 방금 누른 앱 화면에서 포커스를 셸로
  await page.keyboard.press('Meta+a');
  expect(await shellState(page, 'armed')).toBe('approve');
  await addBubble(page, { text: '늦게 발견', on: detail() });
  expect(await shellState(page, 'armed')).toBeNull();
  await expectBlocked(page); // 흔들림(타임라인 다시 그리기)은 expectBlocked 안 force 클릭 한 줄만 다시 해 본다
});

for (const kind of ['wrong', 'change']) {
  test(`nit1 · 단계 0 + ${kind} 말풍선에서 ⌘A → Enter 로 승인 팝업이 안 열린다`, async ({ page }) => {
    await addBubble(page, { kind, text: '걷기 전' });
    await expect(passButton(page)).toBeDisabled();
    await page.keyboard.press('Meta+a');
    expect(await shellState(page, 'armed')).toBeNull();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(500);
    await expect(tid(page, 'unsent-confirm')).toHaveCount(0);
    await expect(tid(page, 'ap-backdrop')).toHaveCount(0);
  });
}

test('안 보낸 바꾸기 말풍선 + [보내고 계속] → 경고 · 실패로 바꾸기가 기본', async ({ page }) => {
  await oneStep(page);
  await addBubble(page, { kind: 'change', text: '버튼을 더 크게', on: detail() });
  await expectMuted(page);
  await tid(page, 'end-path').click();
  await tid(page, 'unsent-confirm-send').click();
  await expect(tid(page, 'ap-judged')).toBeVisible({ timeout: 30_000 });
  await warnThenFail(page, '바꿀 곳 1개가 달린 경로예요. 통과로 저장하면 정답지가 됩니다');
});

test('경로를 끝낸 뒤에 단 틀림도 그 경로의 것 → 통과 비활성', async ({ page }) => {
  await oneStep(page);
  await openPass(page);
  await expect(tid(page, 'ap-judged')).toHaveCount(0);
  await tid(page, 'ap-cancel').click();
  await addBubble(page, { text: '끝낸 뒤 발견', on: detail() });
  await expectBlocked(page);
  await finish(page, ['끝낸 뒤 발견']);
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
  // 다음 말풍선에는 새로 고른 것만 — 쓰다 만 글은 M3-1217-I(계획서 3-3 "Esc = 닫기 · 쓰던 글은 남음")부터 다시 열면 보이는 채로 남는다.
  //   M0-1217-Z(백로그 7) 부터는 같은 단계 · 같은 대상 묶음일 때만 — 마지막 Esc 때 대상은 넓힌 것이라 좁은 대상으로 열면 빈 칸 · 넓히면 되살아난다.
  await target.click({ modifiers: ['Shift'] });
  await expect.poll(picked).toEqual(first);
  await expect(page.locator('#draft-popover')).toHaveValue('');
  await tid(page, 'bubble-wider').click();
  await expect.poll(picked).toEqual(wide);
  await expect(page.locator('#draft-popover')).toHaveValue('버릴 글');
  await tid(page, 'bubble-narrower').click();
  await expect.poll(picked).toEqual(first);
  await page.locator('#draft-popover').fill('새 말풍선');
  await tid(page, 'bubble-popover-save').click();
  await expect.poll(async () => (await shellState(page, 'bubbles')).map((b) => [b.text, b.targets.length])).toEqual([['새 말풍선', 1]]);
});

test('1440×900: QRIS 한 바퀴를 걸어도 타임라인 카드 위·아래가 안 잘리고 안쪽 스크롤도 없다', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await toConfirm(page);
  const measure = (order) => page.locator('.tl-lane').evaluateAll((lanes, no) => lanes.flatMap((lane) => {
    // 주문 번호는 DB 에 쌓인 주문 수에 따라 달라진다 — 글자만 바꿔 긴 번호도 잰다
    if (no) for (const el of lane.querySelectorAll('.tl-change')) el.textContent = el.textContent.replace(/#\d+/, '#' + no);
    const view = lane.querySelector('.tl-boxes').getBoundingClientRect();
    return [...lane.querySelectorAll('.tl-box')].map((el) => {
      const r = el.getBoundingClientRect();
      const rows = el.querySelector('.tl-box-rows');
      return { no, text: el.textContent, name: el.querySelector('.tl-box-name').textContent, above: view.top - r.top, below: r.bottom - view.bottom, hidden: rows.scrollHeight - rows.clientHeight };
    });
  }), order);
  const boxes = await measure(null);
  await shot(page, 'impl-timeline-1440x900');
  expect(boxes.length).toBeGreaterThanOrEqual(4);
  const cut = (list) => list.filter((b) => b.above > 0 || b.below > 0 || b.hidden > 1);
  expect(cut(boxes)).toEqual([]);
  for (const no of ['2', '42', '888']) {
    const long = await measure(no);
    expect(long.some((b) => b.text.includes('#' + no))).toBe(true);
    expect(cut(long)).toEqual([]);
  }
});

// ─────────────── M3-1212-G: 상태 표 — {경로 상태 6} × {동작 9} (PR #259 리뷰 R0-1212-P) ───────────────
// M3-1212-H: 상태 2개 추가(틀림 있음 = 통과 비활성 · 보낸 뒤 수정됨) → {8} × {9} = 72칸.
// 불변식: ① 틀림이 있으면 [통과로 종료]는 꺼진다 · 바꾸기만 있으면 흐리고 팝업이 경고한다
//         ② 승인된 path.json 의 bubble_ids / 실패 케이스 = 그 경로에 달린 말풍선 전부 · 고친 최신 글
//         ③ 말풍선은 조용히 사라지거나 다른 경로로 넘어가지 않는다
const detail = () => pos.getByTestId('product-detail-add-to-cart');
const walkNow = (page) => page.evaluate(() => {
  const w = window.currentWalk();
  const kinds = w.bubbles.map((b) => b.kind ?? 'wrong');
  return {
    pending: w.pending, steps: w.steps.length, texts: w.bubbles.map((b) => b.text),
    judged: kinds.filter((k) => k !== 'tool').length, wrong: kinds.filter((k) => k === 'wrong').length,
  };
});
// ①③ 지금 경로의 말풍선이 정확히 texts 이고, 버튼·안내 줄·카드·타임라인이 같은 경로를 가리킨다.
async function holds(page, texts) {
  await expect.poll(async () => (await walkNow(page)).texts).toEqual(texts);
  const walk = await walkNow(page);
  await expect(page.locator('.bc-text')).toHaveText(texts);
  await expect(tid(page, 'end-note')).toHaveAttribute('data-testid-end-note', String(walk.judged));
  await expect(passButton(page)).toHaveClass(walk.judged ? /muted/ : /pass/);
  if (walk.steps === 0 || walk.wrong) await expect(passButton(page)).toBeDisabled();
  else await expect(passButton(page)).toBeEnabled();
  return walk;
}
async function openPass(page) {
  const { judged } = await walkNow(page);
  await passButton(page).click();
  await expect(tid(page, 'unsent-confirm').or(tid(page, 'ap-backdrop')).first()).toBeVisible();
  if (await tid(page, 'unsent-confirm').isVisible()) await tid(page, 'unsent-confirm-send').click();
  await expect(tid(page, 'ap-backdrop')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.ap-loading')).toHaveCount(0);
  await expect(tid(page, 'ap-judged')).toHaveCount(judged ? 1 : 0);
}
// ② 열린 승인 팝업에서 일부러 승인 → 저장된 기록에 말풍선이 빠짐없이 · 다음 경로는 비어 있다.
async function approveAll(page, texts) {
  const { steps } = await walkNow(page);
  const saved = page.waitForResponse((r) => r.url().endsWith('/sim/approvals') && r.request().method() === 'POST');
  await pressApprove(page);
  const reply = await (await saved).json();
  expect(reply.ok).toBe(true);
  await expect(tid(page, 'ap-backdrop')).toHaveCount(0);
  const meta = read('paths', reply.path_id, 'path.json'); // 경로 id 는 걸은 내용에서 정해진다 (M3-1212-J)
  expect(meta.step_count).toBe(steps);
  expect(meta.bubble_ids.map((id) => bubbleNow(id).text).sort()).toEqual([...texts].sort());
  await holds(page, []);
}
async function finish(page, texts) {
  const walk = await holds(page, texts);
  if (walk.wrong) {
    // 틀림이 있으면 통과 길은 없고 실패 저장이 그 경로의 끝이다.
    await expectBlocked(page);
    const judged = await page.evaluate(() => window.currentWalk().bubbles.filter((b) => b.kind !== 'tool').map((b) => b.text));
    const before = expectedFiles();
    await tid(page, 'end-fail').click();
    await saveFail(page, judged);
    expect(expectedFiles()).toEqual(before);
    return;
  }
  await openPass(page);
  await approveAll(page, texts);
}
async function saveFail(page, texts) {
  await tid(page, 'fp-save').click();
  await expect(tid(page, 'fail-panel')).toHaveCount(0, { timeout: 30_000 });
  expect(lastCase().bubbles.map((b) => b.text)).toEqual(texts);
  await holds(page, []);
}
const discardButton = (page) => page.locator('.end-btn', { hasText: '버리기' });
// M0-1219-A: 길을 끝내면 앱을 비우는 동안 덮개가 화면을 막는다 — 사람처럼 걷힌 뒤에 누른다 (누름 검사는 iframe 밖의 덮개를 못 본다).
const ready = async (page) => { await page.waitForTimeout(300); await expect(page.locator('.ar-cover')).toHaveCount(0, { timeout: 60_000 }); await card().waitFor({ timeout: 45_000 }); await page.waitForTimeout(1500); };

const OLD = '먼저 단 틀림';
async function send(page) {
  await page.locator('#btn-send').click();
  await expect.poll(() => shellState(page, 'sendState'), { timeout: 30_000 }).toBe('sent');
}
async function editBubble(page, { text, kind, expected }) {
  await tid(page, 'bc-edit').first().click();
  if (kind) await tid(page, 'edit-kind', kind).click();
  if (text !== undefined) await page.locator('.bc-edit-ta').first().fill(text);
  if (expected !== undefined) await tid(page, 'edit-expected').fill(expected);
  await tid(page, 'bubble-edit-save').click();
}
const walking = (kind) => async (page) => { await oneStep(page); await addBubble(page, { kind, text: OLD, on: detail() }); };
const STATES = {
  '걷는 중': walking('change'),
  '틀림 있음(통과 비활성)': walking('wrong'),
  '보낸 뒤 수정됨': async (page) => {
    await walking('wrong')(page);
    await editBubble(page, { text: '고치기 전' });
    await send(page);
    await editBubble(page, { text: OLD });
    await expect(tid(page, 'bc-badge')).toHaveText('안 보냄(수정됨)');
  },
  '끝냄(팝업 열림)': async (page) => { await STATES['걷는 중'](page); await openPass(page); },
  '끝냄(팝업 취소)': async (page) => { await STATES['끝냄(팝업 열림)'](page); await tid(page, 'ap-cancel').click(); },
  '승인됨': async (page) => { await STATES['끝냄(팝업 열림)'](page); await approveAll(page, [OLD]); await ready(page); },
  '실패 저장됨': async (page) => { await STATES['틀림 있음(통과 비활성)'](page); await tid(page, 'end-fail').click(); await saveFail(page, [OLD]); await ready(page); },
  '버림': async (page) => { await STATES['틀림 있음(통과 비활성)'](page); await discardButton(page).click(); await holds(page, []); await ready(page); },
};
const bubbleAction = (kind) => ({
  open: async (page) => { await addBubble(page, { kind, text: '새 ' + kind, on: detail() }); await finish(page, [OLD, '새 ' + kind]); },
  // 걷기 전에 단 말풍선은 이제 걸을 경로의 것 — 앞 경로 것은 안 섞인다
  done: async (page) => { await addBubble(page, { kind, text: '새 ' + kind }); await holds(page, ['새 ' + kind]); await oneStep(page); await finish(page, ['새 ' + kind]); },
});
// open = 걷는 중 · 틀림 있음 · 보낸 뒤 수정됨 · 끝냄(팝업 취소) / done = 승인됨 · 실패 저장됨 · 버림 (새 경로, 단계 0)
const ACTIONS = {
  '화면 클릭': {
    open: async (page) => {
      const before = await walkNow(page);
      await detail().click();
      await expect.poll(async () => (await walkNow(page)).steps).toBe(before.steps + 1);
      expect((await walkNow(page)).pending).toBe(false);
      await expect(tid(page, 'tl-step', 'pos:2')).toBeVisible();
      await finish(page, [OLD]);
    },
    done: async (page) => { await oneStep(page); expect((await holds(page, [])).steps).toBe(1); await finish(page, []); },
  },
  '틀림 말풍선': bubbleAction('wrong'),
  '화면 바꾸기 말풍선': bubbleAction('change'),
  '도구 말풍선': bubbleAction('tool'),
  '보내기': {
    open: async (page) => {
      await addBubble(page, { text: '보낼 것', on: detail() });
      const count = ls('bubbles').length;
      const unsent = await page.evaluate(() => window.currentWalk().bubbles.filter((b) => !b.sent).length);
      await page.locator('#btn-send').click();
      await expect.poll(() => shellState(page, 'sendState'), { timeout: 30_000 }).toBe('sent');
      expect(ls('bubbles')).toHaveLength(count + unsent);
      await finish(page, [OLD, '보낼 것']);
      expect(ls('bubbles')).toHaveLength(count + unsent); // 승인하며 두 번 보내지 않는다
    },
    done: async (page) => { const count = ls('bubbles').length; await page.locator('#btn-send').click({ force: true }); await page.waitForTimeout(800); expect(ls('bubbles')).toHaveLength(count); await holds(page, []); },
  },
  '통과로 종료': {
    open: (page) => finish(page, [OLD]),
    done: async (page) => { await expect(passButton(page)).toBeDisabled(); await holds(page, []); },
  },
  '실패로 종료': {
    open: async (page) => { const before = expectedFiles(); await holds(page, [OLD]); await tid(page, 'end-fail').click(); await saveFail(page, [OLD]); expect(expectedFiles()).toEqual(before); },
    done: async (page) => { await expect(tid(page, 'end-fail')).toBeDisabled(); await holds(page, []); },
  },
  '버리기': {
    open: async (page) => {
      dialogAnswer = false;
      await discardButton(page).click();
      expect(dialogs.at(-1)).toContain('말풍선 1개도 함께 버려요');
      await holds(page, [OLD]); // 취소하면 그대로
      dialogAnswer = true;
      await discardButton(page).click();
      await holds(page, []);
      await ready(page);
      await oneStep(page);
      await holds(page, []); // 다음 경로로 안 넘어간다
    },
    // M3-1217-I: 승인·실패 저장 뒤 비울 것이 없으면 단추는 [새 길 시작](앱 화면만 처음으로) — 버린 뒤는 꺼진 [버리기] 그대로
    done: async (page, state) => {
      if (state === '버림') await expect(discardButton(page)).toBeDisabled();
      else { await expect(discardButton(page)).toHaveCount(0); await tid(page, 'new-path').click(); await ready(page); await expect(discardButton(page)).toBeDisabled(); }
      await holds(page, []);
    },
  },
  '새로고침': {
    open: async (page) => { await page.reload(); await ready(page); expect((await holds(page, [OLD])).steps).toBe(1); await finish(page, [OLD]); },
    done: async (page) => { await page.reload(); await ready(page); expect((await holds(page, [])).steps).toBe(0); },
  },
};
// 팝업이 열려 있으면 뒤 화면은 못 누른다 — 누르면 팝업만 닫히고 경로와 말풍선은 그대로.
async function behindPopup(page, target, opts) {
  const before = await walkNow(page);
  const at = await target.boundingBox();
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  if (opts?.shift) await page.keyboard.down('Shift');
  await page.mouse.down();
  await page.mouse.up();
  if (opts?.shift) await page.keyboard.up('Shift');
  await page.waitForTimeout(800);
  expect(await walkNow(page)).toEqual(before);
  expect(await shellState(page, 'sel')).toHaveLength(0);
  if (await tid(page, 'ap-backdrop').isVisible()) await tid(page, 'ap-cancel').click();
  await finish(page, [OLD]);
}
const POPUP = {
  '화면 클릭': async (page) => {
    // 앱이 늦게 보낸 클릭도 경로를 바꾸지 않는다
    await page.evaluate(() => window.postMessage({ type: 'sim:ui', app: 'pos', kind: 'click', testid: 'late', selector: 'x', name: 'late' }, '*'));
    await page.waitForTimeout(300);
    expect((await walkNow(page)).steps).toBe(1);
    await behindPopup(page, page.locator('#frame-pos'));
  },
  '틀림 말풍선': (page) => behindPopup(page, page.locator('#frame-pos'), { shift: true }),
  '화면 바꾸기 말풍선': (page) => behindPopup(page, page.locator('#frame-cd'), { shift: true }),
  '도구 말풍선': (page) => behindPopup(page, page.locator('#btn-screen-pos')),
  '보내기': (page) => behindPopup(page, page.locator('#btn-send')),
  '통과로 종료': (page) => approveAll(page, [OLD]),
  '실패로 종료': async (page) => { await tid(page, 'ap-to-fail').click(); await saveFail(page, [OLD]); },
  '버리기': (page) => behindPopup(page, discardButton(page)),
  '새로고침': (page) => ACTIONS['새로고침'].open(page),
};
for (const state of Object.keys(STATES)) {
  for (const action of Object.keys(ACTIONS)) {
    test(`상태 표 · ${state} × ${action}`, async ({ page }) => {
      await STATES[state](page);
      if (state === '끝냄(팝업 열림)') await POPUP[action](page);
      else await ACTIONS[action][/^(걷는|끝냄|틀림|보낸)/.test(state) ? 'open' : 'done'](page, state);
    });
  }
}

// 리뷰가 새는 것을 재현한 두 순서 — 끝낼 때는 말풍선이 없었다.
const endThenCancel = async (page) => { await oneStep(page); await openPass(page); await tid(page, 'ap-cancel').click(); };
test('F1 끝낸 뒤 틀림 → 더 걷기 → 통과 버튼이 계속 꺼져 있고 실패 케이스에 말풍선이 남는다', async ({ page }) => {
  await endThenCancel(page);
  await addBubble(page, { text: 'F1', on: detail() });
  await expectMuted(page);
  await detail().click();
  await expect.poll(async () => (await walkNow(page)).steps).toBe(2);
  await expectMuted(page);
  await finish(page, ['F1']);
});
test('F2 끝낸 뒤 더 걷기 → 틀림 → 통과 버튼이 꺼지고 실패 케이스에 말풍선이 남는다', async ({ page }) => {
  await endThenCancel(page);
  await detail().click();
  await expect.poll(async () => (await walkNow(page)).steps).toBe(2);
  await addBubble(page, { text: 'F2', on: pos.getByTestId('cart-pay') });
  await expectMuted(page);
  await finish(page, ['F2']);
});

test('쓰다 만 틀림이 있는 채로 통과로 종료 → 먼저 달리고 팝업 없이 막힌다', async ({ page }) => {
  await oneStep(page);
  await detail().click({ modifiers: ['Shift'] });
  await page.locator('#draft-popover').fill('쓰던 틀림');
  await passButton(page).click();
  await expect(tid(page, 'unsent-confirm')).toHaveCount(0);
  await expect(tid(page, 'ap-backdrop')).toHaveCount(0);
  await finish(page, ['쓰던 틀림']);
});

test('쓰다 만 바꾸기 말풍선 + 통과로 종료 → 먼저 달리고 묻는다 · 끝낸 뒤에도 같다', async ({ page }) => {
  await oneStep(page);
  for (const text of ['쓰던 것 1', '쓰던 것 2']) {
    await detail().click({ modifiers: ['Shift'] });
    await tid(page, 'bubble-kind', 'change').click();
    await page.locator('#draft-popover').fill(text);
    await passButton(page).click();
    await expect(tid(page, 'unsent-confirm')).toBeVisible();
    await tid(page, 'unsent-confirm-cancel').click();
  }
  await finish(page, ['쓰던 것 1', '쓰던 것 2']);
});

test('새로고침 → 이어 걷고 → 말풍선 더 달아도 한 경로 · 새로고침한 자리가 기록에 남는다', async ({ page }) => {
  await oneStep(page);
  await addBubble(page, { text: '새로고침 전', on: detail() });
  await page.reload();
  await ready(page);
  await expect(tid(page, 'path-toast')).toContainText('말풍선 1개');
  await oneStep(page);
  await addBubble(page, { text: '새로고침 뒤', on: detail() });
  expect((await holds(page, ['새로고침 전', '새로고침 뒤'])).steps).toBe(2);
  expect((await shellState(page, 'steps')).map((s) => !!s.after_reload)).toEqual([false, true]);
  await finish(page, ['새로고침 전', '새로고침 뒤']);
});

test('보내는 중에 버리거나 끝내도 → 답이 다음 경로에 섞이지 않고 · 두 번 보내지 않는다', async ({ page }) => {
  let release;
  const hold = () => page.route('**/sim/inbox', async (route) => { if (!route.request().postData().includes('"bubbles"')) return route.continue(); await new Promise((r) => { release = r; }); await route.continue(); }, { times: 1 });
  // 보내는 중 버리기 → 다음 경로의 1번 말풍선이 "이미 보냄"으로 걸러지지 않는다
  await oneStep(page);
  await addBubble(page, { text: '버릴 것', on: detail() });
  await hold();
  await page.locator('#btn-send').click();
  await expect.poll(() => !!release).toBe(true);
  await discardButton(page).click();
  await ready(page);
  await oneStep(page);
  await addBubble(page, { kind: 'change', text: '다음 경로', on: detail() });
  const count = ls('bubbles').length;
  release(); release = null;
  await expect.poll(() => ls('bubbles').length, { timeout: 30_000 }).toBe(count + 1);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.currentWalk().bubbles.map((b) => b.sent))).toEqual([false]);
  // 보내는 중 통과로 종료 → 기다리라고 하고, 답이 오면 같은 말풍선이 "보냄"이 된다
  await hold();
  await page.locator('#btn-send').click();
  await expect.poll(() => !!release).toBe(true);
  await passButton(page).click();
  await tid(page, 'unsent-confirm-send').click();
  await expect(tid(page, 'unsent-confirm')).toContainText('보내는 중');
  release();
  await expect.poll(() => page.evaluate(() => window.currentWalk().bubbles.map((b) => b.sent)), { timeout: 30_000 }).toEqual([true]);
  await tid(page, 'unsent-confirm-cancel').click();
  await finish(page, ['다음 경로']);
  expect(ls('bubbles')).toHaveLength(count + 2);
});

test('보낸 말풍선을 지우고 새로 달면 새 번호 → 안 보낸 말풍선으로 센다', async ({ page }) => {
  await oneStep(page);
  await addBubble(page, { text: '지울 것', on: detail() });
  await page.locator('#btn-send').click();
  await expect.poll(() => shellState(page, 'sendState'), { timeout: 30_000 }).toBe('sent');
  await tid(page, 'bc-del').click();
  await page.waitForTimeout(5500); // 되돌리기 시간이 지난 뒤
  await addBubble(page, { text: '새로 단 것', on: detail() });
  await finish(page, ['새로 단 것']);
});

test('지운 말풍선의 되돌리기는 경로를 버리면 같이 끝난다 → 다음 경로로 안 넘어간다', async ({ page }) => {
  await oneStep(page);
  await addBubble(page, { text: '지웠다 되돌릴 것', on: detail() });
  await tid(page, 'bc-del').click();
  await expect(tid(page, 'undo-toast')).toBeVisible();
  await discardButton(page).click();
  await expect(tid(page, 'undo-toast')).toHaveCount(0);
  await holds(page, []);
});

test('승인 저장 중에는 팝업이 안 닫힌다 → 그 사이 경로가 바뀌지 않는다', async ({ page }) => {
  await oneStep(page);
  await openPass(page);
  let release;
  await page.route('**/sim/approvals', async (route) => { await new Promise((r) => { release = r; }); await route.continue(); }, { times: 1 });
  await pressApprove(page);
  await expect.poll(() => !!release).toBe(true);
  await tid(page, 'ap-cancel').click();
  await expect(tid(page, 'ap-backdrop')).toBeVisible();
  release();
  await expect(tid(page, 'ap-backdrop')).toHaveCount(0, { timeout: 30_000 });
  await holds(page, []);
});

// ─────────────── M3-1212-H: 보낸 뒤 수정 = 같은 말풍선의 새 판 (R0-1212-Q 표 밖 16번) ───────────────
const idOf = (page) => page.evaluate(() => window.currentWalk().bubbles[0].channel_id);

test('R0 16 · 보낸 말풍선 수정 → 안 보냄(수정됨) → 다시 보내기 → 통과 → 저장된 글은 고친 글 · 옛 판도 남는다', async ({ page }) => {
  await walking('change')(page);
  await send(page);
  const id = await idOf(page);
  const first = read('bubbles', id + '.json');
  await editBubble(page, { text: '고친 글', expected: '고친 정답' });
  await expect(tid(page, 'bc-badge')).toHaveText('안 보냄(수정됨)');
  await expect(page.locator('#btn-send')).toContainText('오케에게 보내기 (1)');
  await shot(page, 'impl-edited-unsent');
  await send(page);
  await expect(tid(page, 'bc-badge')).toHaveText('보냄 ✓');
  expect(await idOf(page)).toBe(id);
  expect(revisionsOf(id).map((b) => [b.revision ?? 1, b.text, b.expected])).toEqual([[1, OLD, null], [2, '고친 글', '고친 정답']]);
  expect(read('bubbles', id + '.json')).toEqual(first); // 옛 판은 안 건드린다
  expect(bubbleNow(id).at).toBe(first.at);
  const listed = (await (await page.request.get('/sim/bubbles')).json()).bubbles.filter((b) => b.id === id);
  expect(listed.map((b) => [b.text, b.revision])).toEqual([['고친 글', 2]]);
  await finish(page, ['고친 글']);
});

test('R0 16 · 보낸 틀림을 고치고 안 보낸 채 실패로 종료 → 실패 케이스와 저장소 모두 고친 글', async ({ page }) => {
  await walking('wrong')(page);
  await send(page);
  const id = await idOf(page);
  await editBubble(page, { text: '고친 틀림', expected: 'Rp 100' });
  await tid(page, 'end-fail').click();
  await saveFail(page, ['고친 틀림']);
  expect(lastCase().bubbles[0]).toMatchObject({ id, expected: 'Rp 100' });
  expect(revisionsOf(id).map((b) => b.text)).toEqual([OLD, '고친 틀림']);
});

test('보낸 말풍선의 종류만 · 정답만 고쳐도 다시 보낼 대상 · 틀림 ↔ 바꾸기에 따라 통과가 켜지고 꺼진다', async ({ page }) => {
  await walking('wrong')(page);
  await send(page);
  const id = await idOf(page);
  await editBubble(page, { kind: 'change' });
  await expect(tid(page, 'bc-badge')).toHaveText('안 보냄(수정됨)');
  await expect(passButton(page)).toBeEnabled();
  await send(page);
  expect(bubbleNow(id)).toMatchObject({ revision: 2, kind: 'change', want_proposal: true, text: OLD });
  await editBubble(page, { kind: 'wrong' });
  await expect(passButton(page)).toBeDisabled();
  await send(page);
  await editBubble(page, { expected: '정답만 고침' });
  await expect(tid(page, 'bc-badge')).toHaveText('안 보냄(수정됨)');
  await send(page);
  expect(bubbleNow(id)).toMatchObject({ revision: 4, kind: 'wrong', expected: '정답만 고침' });
  // 고친 것 없이 저장 = 그대로 "보냄"
  await editBubble(page, {});
  await expect(tid(page, 'bc-badge')).toHaveText('보냄 ✓');
});

test('고치는 칸을 연 채로 [보내기] → 화면의 최신 글이 간다', async ({ page }) => {
  await walking('wrong')(page);
  await send(page);
  const id = await idOf(page);
  await tid(page, 'bc-edit').click();
  await page.locator('.bc-edit-ta').first().fill('저장 안 누르고 보냄');
  await page.locator('#btn-send').click();
  await expect.poll(() => bubbleNow(id).text, { timeout: 30_000 }).toBe('저장 안 누르고 보냄');
});

test('보내는 중에 고치면 답이 와도 "안 보냄(수정됨)" → 다시 보내면 같은 말풍선의 새 판', async ({ page }) => {
  await walking('change')(page);
  let release;
  await page.route('**/sim/inbox', async (route) => { await new Promise((r) => { release = r; }); await route.continue(); }, { times: 1 });
  await page.locator('#btn-send').click();
  await expect.poll(() => !!release).toBe(true);
  await editBubble(page, { text: '보내는 중 고침' });
  release();
  await expect.poll(() => shellState(page, 'sendState'), { timeout: 30_000 }).toBe('sent');
  await expect(tid(page, 'bc-badge')).toHaveText('안 보냄(수정됨)');
  const id = await idOf(page);
  expect(bubbleNow(id).text).toBe(OLD);
  await send(page);
  expect(revisionsOf(id).map((b) => b.text)).toEqual([OLD, '보내는 중 고침']);
});

test('nit2 · push 가 실패한 뒤 다시 보내도 말풍선은 1개 (같은 번호의 새 판)', async ({ page }) => {
  const git = (...args) => execFileSync('git', args, { cwd: CHANNEL }).toString().trim();
  const url = git('remote', 'get-url', 'origin');
  const listed = async () => (await (await page.request.get('/sim/bubbles')).json()).bubbles.filter((b) => b.text === 'push 실패');
  await oneStep(page);
  await addBubble(page, { text: 'push 실패', on: detail() });
  try {
    git('remote', 'set-url', '--push', 'origin', url + '-없는곳');
    await page.locator('#btn-send').click();
    await expect.poll(() => shellState(page, 'sendState'), { timeout: 60_000 }).toBe('failed');
  } finally {
    git('remote', 'set-url', '--push', 'origin', url);
  }
  const id = await idOf(page);
  await send(page);
  expect(await idOf(page)).toBe(id);
  expect((await listed()).map((b) => b.id)).toEqual([id]);
  await finish(page, ['push 실패']);
});
