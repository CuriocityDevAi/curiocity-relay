// M0-1213-AA (D5) — 응답 화면: 응답 0 · 1 · 2개 · 사진 없음 · 빨강 · ✕ 저장 · 새로고침 뒤 유지 · 받아 오기가 답 없음일 때.
// 실행: npx playwright test -c scripts/__tests__/sim-flow2-reply (스스로 새 DB · 빈 채널로 한 벌 띄운다). SHOT_DIR 를 주면 화면과 시안을 찍는다.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { lastInboxWrite } from '../../ds-core.mjs';

const CHANNEL = process.env.SIM_CHANNEL_DIR, INBOX = process.env.SIM_INBOX, SHOTS = process.env.SHOT_DIR;
const MOCK = path.resolve(import.meta.dirname, '../../../sim/design/flow-20261212');
const git = (cwd, ...a) => execFileSync('git', a, { cwd, stdio: 'pipe' }).toString().trim();
const card = (page) => page.frameLocator('#frame-pos').locator('[data-testid^="product-handle_"][data-testid$="_card"]').filter({ hasText: /croissant/i }).first();
const tid = (root, name, value) => root.locator(value === undefined ? `[data-testid-${name}]` : `[data-testid-${name}="${value}"]`);
const shot = (target, name) => (SHOTS ? target.screenshot({ path: path.join(SHOTS, name + '.png') }) : null);
const verdict = (bb, n) => { try { return JSON.parse(fs.readFileSync(path.join(CHANNEL, 'verdicts', `${bb}-${n}.json`), 'utf8')); } catch { return null; } };

// 오케가 다른 컴퓨터에서 채널에 올린 것처럼.
function okeAdds(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oke-'));
  try {
    git(dir, 'clone', '-q', git(CHANNEL, 'remote', 'get-url', 'origin'), 'c');
    const c = path.join(dir, 'c');
    for (const [rel, data] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(c, rel)), { recursive: true });
      fs.writeFileSync(path.join(c, rel), Buffer.isBuffer(data) ? data : JSON.stringify(data));
    }
    git(c, 'add', '-A');
    git(c, '-c', 'user.name=oke', '-c', 'user.email=oke@test', 'commit', '-qm', 'oke');
    git(c, 'push', '-q', 'origin', 'HEAD');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
let seq = 0;
const newId = () => 'BB-20261213-12' + String(++seq).padStart(2, '0') + '-' + Math.random().toString(16).slice(2, 6).padEnd(4, '0');
const bubble = (id, more = {}) => ({ id, at: new Date().toISOString(), step: 17, where: '손님 화면 · 번호 확인 · Current balance 박스', targets: [{ app: 'cd', testid: null, label: 'Current balance' }], kind: 'wrong', text: 'Rp 0 으로 보여. 쌓여야 하는 포인트가 나오지 않는 문제가 있음.', expected: 'Rp 2.800', ...more });
const reply = (id, n, more = {}) => ({ bubble: id, n, at: new Date().toISOString(), cause: '적립 포인트를 읽기 전에 화면을 먼저 그림', case_id: 'FC-20261213-1201-ef01', step: 17, steps: 17, color: 'green', compare: 'same', expected: 'Rp 2.800', seen: 'Rp 2.800', why: null, before: null, after: null, code: { pos: 'abcdef1', cd: 'abcdef1', server: 'abcdef1' }, ...more });
const RED = { color: 'red', compare: 'different', seen: 'Rp 0' };

let errors, photo;
const open = async (page) => {
  await page.goto('/');
  await card(page).waitFor({ timeout: 45_000 });
  await page.waitForTimeout(1500);
};
const count = (page) => tid(page, 'reply-count');
const openPanel = async (page) => { await count(page).click(); await expect(tid(page, 'reply-panel')).toBeVisible(); };

test.beforeAll(() => { if (!CHANNEL || /curiocity-live/.test(CHANNEL)) throw new Error('SIM_CHANNEL_DIR = 시험 채널 clone 이 필요합니다'); });
test.beforeEach(({ page }) => { errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('dialog', (d) => d.accept()); });
test.afterEach(() => { expect(errors.filter((m) => /is not defined|is not a function|Cannot read|already been declared/.test(m))).toEqual([]); });

test('응답 0개 — 머리줄도 말풍선 밑도 1차 화면 그대로', async ({ page }) => {
  const id = newId();
  okeAdds({ [`bubbles/${id}.json`]: bubble(id) });
  await open(page);
  await page.evaluate(() => checkUpdates());
  await expect(count(page)).toHaveCount(0);
  await page.evaluate(() => openSentBubbles());
  await expect(tid(page, 'sent-bubble', id)).toBeVisible();
  await expect(tid(page, 'replies')).toHaveCount(0);
  await shot(page, '0-none');
});

test('응답 1개 → ✕ 한 줄 → 새로고침 뒤 유지 → 응답 2개 → ✓ (경로가 저장소에 없으면 이유를 말한다)', async ({ page }) => {
  await open(page);
  photo = await page.locator('#frame-cd').screenshot();
  const frameTop = () => page.locator('#frame-pos').evaluate((f) => Math.round(f.getBoundingClientRect().top));
  const top = await frameTop();
  const id = newId();
  okeAdds({ [`bubbles/${id}.json`]: bubble(id), [`replies/${id}/1.json`]: reply(id, 1, { before: '1-before.png', after: '1-after.png' }), [`replies/${id}/1-before.png`]: photo, [`replies/${id}/1-after.png`]: photo });
  await page.evaluate(() => checkUpdates());
  await expect(count(page)).toHaveText('확인해줘 1');
  expect(await frameTop()).toBe(top); // 앱 화면이 밀리지 않는다
  await shot(page, '1-header');
  await openPanel(page);
  const one = tid(page, 'reply-card', id);
  await expect(tid(one, 'reply-state')).toHaveText('확인해줘');
  await expect(tid(one, 'reply-result')).toHaveText('고침 · 기계가 같은 경로를 다시 걸음 · 17단계 모두 통과');
  await expect(one.getByText('적립 포인트를 읽기 전에 화면을 먼저 그림')).toBeVisible();
  for (const w of ['before', 'after']) await expect.poll(() => tid(one, 'reply-photo', w).locator('img').evaluate((i) => i.naturalWidth)).toBeGreaterThan(0);
  await shot(page, '1-panel');

  // 사진 크게 보기 → Esc 는 사진만 닫는다
  await tid(one, 'reply-photo', 'after').locator('button').click();
  await expect(tid(page, 'zoom')).toBeVisible();
  // toBeVisible 은 응답 창 뒤에 깔린 것을 못 잡는다 — 화면 한가운데를 눌렀을 때 무엇이 눌리는지로 본다
  expect(await page.evaluate(() => !!document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('[data-testid-zoom] .bc-lightbox'))).toBe(true);
  await shot(page, '1-zoom');
  await page.mouse.click(5, 5); // 바깥을 누르면 사진만 닫힌다
  await expect(tid(page, 'zoom')).toHaveCount(0);
  await expect(tid(page, 'reply-panel')).toBeVisible();
  await tid(one, 'reply-photo', 'after').locator('button').click();
  await page.keyboard.press('Escape');
  await expect(tid(page, 'zoom')).toHaveCount(0);
  await expect(tid(page, 'reply-panel')).toBeVisible();

  // ✕ — 빈 글은 안 보내진다 · 쓰는 중에 다시 그려져도 글과 커서가 남는다
  await tid(one, 'reply-no').click();
  await expect(one.locator('textarea')).toBeFocused();
  await tid(one, 'reply-no-send').click();
  await expect(tid(one, 'reply-error')).toContainText('한 줄 적어 주세요');
  await one.locator('textarea').pressSequentially('아직 Rp 0 c');
  await page.evaluate(() => window.render());
  await expect(one.locator('textarea')).toBeFocused();
  await expect(one.locator('textarea')).toHaveValue('아직 Rp 0 c');
  await shot(page, '1-no-typing');
  const used = lastInboxWrite(INBOX);
  await page.waitForTimeout(1100);
  await tid(one, 'reply-no-send').click();
  await expect(tid(one, 'reply-verdict', 'no')).toContainText('아직 Rp 0 c');
  expect(verdict(id, 1)).toMatchObject({ bubble: id, n: 1, ok: false, text: '아직 Rp 0 c' });
  expect(lastInboxWrite(INBOX)).toBeGreaterThan(used); // Kyu 가 답만 눌러도 안 꺼진다
  await expect(count(page)).toHaveCount(0);

  await open(page);
  await page.evaluate(() => checkUpdates());
  await page.evaluate(() => openSentBubbles());
  await expect(tid(tid(page, 'sent-bubble', id), 'reply-verdict', 'no')).toContainText('아직 Rp 0 c');
  await page.keyboard.press('Escape');

  okeAdds({ [`replies/${id}/2.json`]: reply(id, 2, { cause: '포인트가 온 뒤에 다시 그리게 고침', before: '2-before.png', after: '2-after.png' }), [`replies/${id}/2-before.png`]: photo, [`replies/${id}/2-after.png`]: photo });
  await page.evaluate(() => checkUpdates());
  await openPanel(page);
  await expect(tid(one, 'reply')).toHaveCount(2);
  await expect(tid(one, 'reply-ok')).toHaveCount(1); // 마지막 응답에만
  await shot(page, '2-panel');
  await tid(one, 'reply-ok').click();
  await expect(tid(one, 'reply-verdict', 'ok')).toContainText('정답지에는 없어요 · 실패로 저장한 경로를 찾을 수 없어요');
  await expect(tid(one, 'reply-state')).toHaveText('해결됨');
  expect(verdict(id, 2)).toMatchObject({ ok: true, text: null });
  expect(fs.existsSync(path.join(CHANNEL, 'paths'))).toBe(false);
  await shot(page, '2-after-ok');
});

test('빨강 · 사진 없음 · 사람이 봐야 함 · 도구 문제', async ({ page }) => {
  const red = newId(), human = newId(), working = newId(), tool = newId();
  okeAdds({
    [`bubbles/${red}.json`]: bubble(red), [`replies/${red}/1.json`]: reply(red, 1, RED),
    [`bubbles/${human}.json`]: bubble(human, { kind: 'change', expected: '이름이 한 줄로' }), [`replies/${human}/1.json`]: reply(human, 1, { color: 'human', compare: 'human', why: '정답이 금액이 아니라 규칙 글이라 기계가 견줄 수 없음' }),
    [`bubbles/${working}.json`]: bubble(working, { kind: 'tool', step: 19, where: '손님 화면 · 번호 확인', text: '박스를 선택하고 싶었는데 안 됐음.', expected: null }), [`acks/${working}.json`]: { at: 'x' },
    [`bubbles/${tool}.json`]: bubble(tool, { kind: 'tool', step: 18, where: '손님 화면 · 번호 확인', text: '좁히기가 안 눌림.', expected: null }), [`replies/${tool}/1.json`]: reply(tool, 1, { cause: '버튼이 가려져 있었음', color: null, compare: null, case_id: null, step: null, steps: null, seen: null, code: null, why: '설계심 도구 문제라 다시 걷지 않음' }),
  });
  await open(page);
  await page.evaluate(() => checkUpdates());
  await openPanel(page);
  const r = tid(page, 'reply-card', red);
  await expect(tid(r, 'reply-ok')).toBeDisabled();
  await expect(tid(r, 'reply-result', 'bad')).toContainText('정답과 다름');
  await expect(tid(r, 'reply-photo', 'before-none')).toContainText('사진 없음');
  await expect(tid(r, 'reply-photo', 'after-none')).toContainText('지금 값 · Rp 0');
  const m = tid(page, 'reply-card', human);
  await expect(tid(m, 'reply-result', 'ask')).toContainText('사람이 봐야 함');
  await expect(tid(m, 'reply-ok')).toHaveText('✓ 맞아');
  await expect(tid(tid(page, 'reply-card', working), 'reply-state')).toHaveText('작업 중');
  await shot(page, '3-red-human-tool');
  // 사람이 봐야 함 → 한 번 더 묻는다 · 취소하면 아무것도 안 남는다
  await tid(m, 'reply-ok').click();
  await expect(tid(m, 'reply-sure')).toContainText('기계가 확인하지 못했어요');
  await shot(m, '3-human-sure');
  await tid(m, 'reply-sure-cancel').click();
  await expect(tid(m, 'reply-sure')).toHaveCount(0);
  expect(verdict(human, 1)).toBe(null);
  await tid(m, 'reply-ok').click();
  await tid(m, 'reply-sure-ok').click();
  await expect(tid(m, 'reply-verdict', 'ok')).toContainText('정답지에는 없어요');
  expect(verdict(human, 1)).toMatchObject({ ok: true, confirmed: true });
  // 도구 문제는 [다시 해보기]만 → 누르면 걷던 화면으로 → 해 본 뒤에 답한다
  const t = tid(page, 'reply-card', tool);
  await expect(tid(t, 'reply-ok')).toHaveCount(0);
  const before = await count(page).textContent();
  await tid(t, 'reply-retry').click();
  await expect(tid(page, 'reply-panel')).toHaveCount(0);
  await openPanel(page);
  await tid(t, 'reply-ok').click();
  await expect(tid(t, 'reply-verdict', 'ok')).toContainText('이제 돼요');
  expect(Number((await count(page).textContent()).match(/\d+/)[0])).toBe(Number(before.match(/\d+/)[0]) - 1);
  await page.keyboard.press('Escape');
  await expect(tid(page, 'reply-panel')).toHaveCount(0);
});

const EXAMPLE = path.resolve(import.meta.dirname, '../sim-flow2-fail-case/examples/fails/FC-example-change');
/** 다시 걸을 수 있는 실패 케이스 하나와 그 답. */
function failedCase(more = {}, customer = null) {
  const id = newId(), fc = id.replace('BB-', 'FC-'), meta = JSON.parse(fs.readFileSync(path.join(EXAMPLE, 'case.json'), 'utf8'));
  okeAdds({
    [`bubbles/${id}.json`]: bubble(id, { step: 8, where: '현금 결제 · 거스름돈', text: '50,000 받았으면 18,000 이지', expected: 'Rp 18.000', targets: meta.bubbles[0].targets }),
    [`fails/${fc}/case.json`]: { ...meta, id: fc, ...(customer ? { replay: { ...meta.replay, customer } } : {}), bubbles: [{ ...meta.bubbles[0], id }] },
    [`fails/${fc}/trace.jsonl`]: fs.readFileSync(path.join(EXAMPLE, 'trace.jsonl')),
    [`replies/${id}/1.json`]: reply(id, 1, { cause: '거스름돈에서 1,000 을 한 번 더 뺌', case_id: fc, step: 8, steps: 9, expected: 'Rp 18.000', seen: 'IDR 18,000', before: '1-before.png', after: '1-after.png', ...more }),
    [`replies/${id}/1-before.png`]: photo, [`replies/${id}/1-after.png`]: photo,
  });
  return id;
}
const paths = (status) => { const d = path.join(CHANNEL, 'paths'); return fs.existsSync(d) ? fs.readdirSync(d).filter((x) => JSON.parse(fs.readFileSync(path.join(d, x, 'path.json'), 'utf8')).status === status) : []; };

test('✓ → 정답지에 1줄 · 새로고침 뒤 유지 → 되돌리기 → 다시 확인해줘 → 다시 ✓ 해도 하나', async ({ page }) => {
  await open(page);
  photo ??= await page.locator('#frame-cd').screenshot();
  const id = failedCase(), one = tid(page, 'reply-card', id);
  await page.evaluate(() => checkUpdates());
  await openPanel(page);
  await expect(tid(one, 'reply-no-outcome')).toContainText('고치기 전과 견주지 않음');
  await shot(page, '6-before-ok');
  await tid(one, 'reply-ok').click();
  await expect(tid(one, 'reply-verdict', 'ok')).toContainText('정답지로 올렸어요');
  await shot(page, '6-promoted');
  expect(paths('approved')).toHaveLength(1);

  const inList = async (tab) => {
    await page.evaluate(() => openPathList());
    await tid(page, 'path-tab', tab).click();
    const texts = await tid(page, 'path-row').allInnerTexts();
    await shot(page, '6-list-' + tab);
    await page.keyboard.press('Escape');
    return texts;
  };
  await open(page);
  await expect.poll(() => page.evaluate(() => replyItems.length)).toBeGreaterThan(0);
  expect(await inList('approved')).toEqual([expect.stringContaining('통과 확정')]);
  expect((await inList('failed')).join()).toContain('해결됨');
  await page.evaluate(() => openSentBubbles());
  const sent = tid(page, 'sent-bubble', id);
  await expect(tid(sent, 'reply-verdict', 'ok')).toContainText('정답지로 올렸어요');
  await tid(sent, 'reply-undo').click();
  await expect(tid(sent, 'reply-ok')).toBeVisible();
  await page.keyboard.press('Escape');
  expect([paths('approved').length, paths('withdrawn').length]).toEqual([0, 1]);
  expect(await inList('approved')).toEqual([]);
  expect((await inList('failed')).join()).toContain('확인해줘');

  await openPanel(page);
  await tid(one, 'reply-ok').click();
  await expect(tid(one, 'reply-verdict', 'ok')).toContainText('정답지로 올렸어요');
  expect([paths('approved').length, paths('withdrawn').length]).toEqual([1, 0]);

  // ✓ 뒤에 새 응답이 와서 ✕ 를 눌러도, 정답지에 올라간 지난 ✓ 는 되돌릴 수 있다
  okeAdds({ [`replies/${id}/2.json`]: { ...reply(id, 2), ...RED } });
  await page.evaluate(() => checkUpdates());
  const second = tid(one, 'reply', '2');
  await tid(second, 'reply-no').click();
  await second.locator('textarea').fill('아직 달라요');
  await tid(second, 'reply-no-send').click();
  await expect(tid(second, 'reply-verdict', 'no')).toBeVisible();
  await shot(page, '6-undo-older');
  await tid(tid(one, 'reply', '1'), 'reply-undo').click();
  await expect(tid(one, 'reply-undo')).toHaveCount(0);
  expect([paths('approved').length, paths('withdrawn').length]).toEqual([0, 1]);
});

// 케이스 주소(#287)와 응답 창이 둘 다 폰 폭을 정한다 — 서로 되돌리지 않아야 한다. 주소로 열기가 아직 없는 판에서는 건너뛴다.
test('순서가 같은 정답지가 있어도 손님이 다르면 따로 올리고 "조건이 달라 따로 올렸어요"가 보인다 · 새로고침 뒤에도', async ({ page }) => {
  await open(page);
  photo ??= await page.locator('#frame-cd').screenshot();
  const first = failedCase({ outcome: 'fixed' }), back = failedCase({ outcome: 'fixed' }, { state: 'returning', by: 'screen' }), had = paths('approved').length;
  await page.evaluate(() => checkUpdates());
  await openPanel(page);
  for (const id of [first, back]) {
    await tid(tid(page, 'reply-card', id), 'reply-ok').click();
    await expect(tid(tid(page, 'reply-card', id), 'reply-verdict', 'ok')).toContainText('정답지로 올렸어요');
  }
  await expect(tid(tid(page, 'reply-card', first), 'reply-apart')).toHaveCount(0);
  const note = tid(tid(page, 'reply-card', back), 'reply-apart');
  await expect(note).toContainText('조건이 달라 따로 올렸어요');
  await expect(note).toContainText('손님 (번호를 안 넣은 손님 → 다시 온 손님)');
  await shot(tid(page, 'reply-card', back), '6-apart');
  expect(paths('approved').length - had).toBe(2);
  await open(page);
  await expect.poll(() => page.evaluate(() => replyItems.length)).toBeGreaterThan(0);
  await page.evaluate(() => openSentBubbles());
  const sent = tid(page, 'sent-bubble', back);
  await expect(tid(sent, 'reply-apart')).toContainText('다시 온 손님');
  for (const id of [back, first]) { // 다음 시험이 빈 정답지에서 시작하게 되돌린다
    await tid(tid(page, 'sent-bubble', id), 'reply-undo').click();
    await expect(tid(tid(page, 'sent-bubble', id), 'reply-ok')).toBeVisible();
  }
  expect(paths('approved').length).toBe(had);
});

test('폰 — 케이스를 주소로 열기와 응답 창이 폭을 두고 다투지 않는다', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const width = () => page.evaluate(() => innerWidth), again = async () => { for (let i = 0; i < 2; i++) await page.evaluate(() => render()); };
  await open(page);
  photo ??= await page.locator('#frame-cd').screenshot();
  const link = await page.evaluate(() => typeof openLinkedCase === 'function');
  if (!link) await context.close();
  test.skip(!link, '이 판에는 케이스 주소가 없다');
  const caseId = failedCase().replace('BB-', 'FC-');
  await page.evaluate(() => checkUpdates());
  await page.goto('/?case=' + caseId);
  await expect(tid(page, 'path-detail', caseId)).toBeVisible();
  await expect.poll(width).toBe(390);
  await again();
  expect(await width()).toBe(390);
  await shot(page, '9-phone-case');
  // 목록이 펴 둔 동안 응답 창을 열었다 닫아도 폰 폭 그대로
  await page.evaluate(() => { replyPanel = true; render(); });
  await expect(tid(page, 'reply-panel')).toBeVisible();
  await page.evaluate(() => closeReplyPanel());
  await expect(tid(page, 'reply-panel')).toHaveCount(0);
  expect(await width()).toBe(390);
  await tid(page, 'path-list-close').tap();
  await expect.poll(width).toBeGreaterThan(1000);
  // 응답 창이 펴 둔 동안 다시 그려도 폰 폭 그대로 · 읽던 자리도 그대로
  await count(page).tap();
  await expect.poll(width).toBe(390);
  const top = () => page.locator('.rp-cols').evaluate((el) => el.scrollTop);
  await page.locator('.rp-cols').evaluate((el) => { el.scrollTop = 120; });
  const was = await top();
  await again();
  await page.waitForTimeout(300);
  expect([await width(), await top()]).toEqual([390, was]);
  await shot(page, '9-phone-reply');
  await tid(page, 'reply-panel-close').tap();
  await expect.poll(width).toBeGreaterThan(1000);
  await context.close();
});

test('고치기 전과 견준 결과(outcome): 재현 안 됨은 ✓ 가 막힘 · 고쳐짐은 안내가 없음 · 모르면 한 번 더 묻는다', async ({ page }) => {
  await open(page);
  photo ??= await page.locator('#frame-cd').screenshot();
  const never = failedCase({ outcome: 'not_reproduced' }), fixed = failedCase({ outcome: 'fixed' }), maybe = failedCase({ outcome: 'human' });
  await page.evaluate(() => checkUpdates());
  await openPanel(page);
  const of = (id) => tid(page, 'reply-card', id);
  await expect(tid(of(never), 'reply-ok')).toBeDisabled();
  await expect(tid(of(never), 'reply-result', 'bad')).toContainText('재현 안 됨');
  await expect(tid(of(fixed), 'reply-ok')).toBeEnabled();
  await expect(tid(of(fixed), 'reply-no-outcome')).toHaveCount(0);
  await tid(of(maybe), 'reply-ok').click();
  await expect(tid(of(maybe), 'reply-sure')).toContainText('그래도 정답지로 올릴까요?');
  await shot(page, '7-outcome');
});

test('폰 — "확인해줘"가 손가락 크기 · 창은 폰 폭 · ✓/✕ 는 44px 이상 · 사진이 앞에 · 닫으면 원래 화면', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await open(page);
  photo ??= await page.locator('#frame-cd').screenshot();
  const id = failedCase({ outcome: 'fixed' }), one = tid(page, 'reply-card', id);
  await page.evaluate(() => checkUpdates());
  // 손가락에 닿는 크기 = 적힌 크기 × 화면에 줄어 보이는 비율
  const tall = (el) => el.evaluate((e) => e.getBoundingClientRect().height * visualViewport.scale);
  await expect(count(page)).toBeVisible();
  expect(await page.evaluate(() => innerWidth)).toBeGreaterThan(1000);
  expect(await tall(count(page))).toBeGreaterThanOrEqual(44);
  await shot(page, '8-phone-shell');
  await count(page).tap();
  await expect(tid(one, 'reply-ok')).toBeVisible();
  await expect.poll(() => page.evaluate(() => innerWidth)).toBe(390);
  for (const b of ['reply-ok', 'reply-no', 'reply-walk']) expect(await tall(tid(one, b)), b).toBeGreaterThanOrEqual(44);
  expect(await page.locator('.rp-modal').evaluate((m) => [m.scrollWidth - m.clientWidth, Math.round(m.getBoundingClientRect().right)])).toEqual([0, 390]);
  expect(await page.locator('.rp-title').evaluate((t) => t.getBoundingClientRect().height)).toBeLessThan(40); // 한 글자씩 접히지 않는다
  await one.scrollIntoViewIfNeeded();
  await shot(page, '8-phone-panel');
  await tid(one, 'reply-ok').scrollIntoViewIfNeeded();
  await shot(page, '8-phone-buttons');
  await tid(one, 'reply-photo', 'after').locator('button').tap();
  expect(await page.evaluate(() => !!document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('[data-testid-zoom]'))).toBe(true);
  await shot(page, '8-phone-zoom');
  await tid(page, 'zoom-close').tap();
  await tid(page, 'reply-panel-close').tap();
  await expect.poll(() => page.evaluate(() => innerWidth)).toBeGreaterThan(1000);
  await context.close();
});

test('좁은 자리 — 걷던 길의 말풍선 카드와 옆 칸에서도 넘치지 않는다 · 버튼을 눌러도 걷던 단계가 안 바뀐다', async ({ page }) => {
  await open(page);
  await card(page).click();
  await expect.poll(() => page.evaluate(() => window.__shell_state__.steps.length)).toBe(1);
  const id = newId();
  okeAdds({ [`bubbles/${id}.json`]: bubble(id), [`replies/${id}/1.json`]: reply(id, 1) });
  await page.evaluate((bb) => {
    window.__shell_state__.bubbles.push({ id: 1, step: 1, text: 'x', targets: [], kind: 'wrong', sent: true, channel_id: bb });
    return checkUpdates();
  }, id);
  await page.evaluate(() => { window.__shell_state__.currentStep = 1; window.render(); });
  const spots = tid(page, 'replies', id);
  await expect(spots.first()).toBeVisible();
  for (const el of await spots.all()) expect(await el.evaluate((n) => n.scrollWidth - n.clientWidth)).toBeLessThanOrEqual(1);
  await shot(page, '4-narrow');
  await tid(spots.first(), 'reply-no').click();
  await expect(spots.first().locator('textarea')).toBeFocused();
  expect(await page.evaluate(() => window.__shell_state__.steps.length)).toBe(1);
  // [이 경로 직접 다시 걷기] = 물어본 뒤 처음부터
  await tid(spots.first(), 'reply-walk').click();
  await expect.poll(() => page.evaluate(() => window.__shell_state__.steps.length)).toBe(0);
});

test('받아 오기가 "답 없음"이어도 멈추지 않고, 몇 분째인지 보이고, 이어지면 새 답이 온다', async ({ page }) => {
  await page.clock.install();
  await open(page);
  await expect.poll(() => page.evaluate(() => _updateAsking)).toBe(false);
  let dead = true, asked = 0;
  await page.route('**/sim/updates', (route) => { asked += 1; return dead ? undefined : route.continue(); });
  for (let i = 0; i < 8; i++) { await page.clock.runFor(30_000); await page.waitForTimeout(100); }
  expect(asked).toBeGreaterThan(2);
  await expect(tid(page, 'reply-late')).toHaveText(/^받아 오지 못함 [2-4]분$/);
  await shot(page, '5-late');
  const id = newId();
  okeAdds({ [`bubbles/${id}.json`]: bubble(id), [`replies/${id}/1.json`]: reply(id, 1) });
  dead = false;
  await page.clock.runFor(26_000); // 걸려 있던 요청을 놓는다
  await tid(page, 'reply-late').click();
  await expect(tid(page, 'reply-late')).toHaveCount(0);
  await openPanel(page);
  await expect(tid(page, 'reply-card', id)).toBeVisible();
});

test('저장이 안 되면 이유가 보이고 다시 누를 수 있다', async ({ page }) => {
  const id = newId();
  okeAdds({ [`bubbles/${id}.json`]: bubble(id), [`replies/${id}/1.json`]: reply(id, 1) });
  await open(page);
  await page.evaluate(() => checkUpdates());
  await openPanel(page);
  const one = tid(page, 'reply-card', id);
  await page.route('**/sim/verdicts/**', (route) => route.abort());
  await tid(one, 'reply-ok').click();
  await expect(tid(one, 'reply-error')).toContainText('저장하지 못했어요');
  await page.unroute('**/sim/verdicts/**');
  await tid(one, 'reply-ok').click();
  await expect(tid(one, 'reply-verdict', 'ok')).toBeVisible();
});

test('시안 사진 (나란히 보기용)', async ({ page }) => {
  test.skip(!SHOTS, 'SHOT_DIR 를 줄 때만');
  for (const n of ['Reply', 'Main']) {
    await page.goto(pathToFileURL(path.join(MOCK, n + '.static.html')).href);
    await shot(page, 'mock-' + n);
  }
});
