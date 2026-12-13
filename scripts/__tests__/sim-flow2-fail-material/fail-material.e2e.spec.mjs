// M3-1213-V (D2) — [실패로 종료]로 저장한 케이스에 다시 걸을 재료(시작 상태 · 기다릴 것 · 부품 · 그 순간 사진)가 다 있는지,
//   손님 번호가 글에도 사진에도 안 남는지, 재료가 빠져도 저장은 되고 목록에 이유가 뜨는지.
// 실행: npx playwright test -c scripts/__tests__/sim-flow2-fail-material (스스로 새 DB · 빈 시험 채널로 한 벌 띄운다)
//   KEEP_CHANNEL=<폴더> 를 주면 저장된 fails/ 를 거기 복사한다 — 재생기(scripts/sim-replay.sh --case)로 걸어 볼 때.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const CHANNEL = process.env.SIM_CHANNEL_DIR, SHOTS = process.env.SHOT_DIR;
const CONFIG = JSON.parse(fs.readFileSync(new URL('../../../sim/apps/meros-pos-cd/sim.config.json', import.meta.url), 'utf8'));
const DIGITS = '12' + String(Math.floor(Math.random() * 1e8)).padStart(8, '0'); // 매번 새 번호 = 처음 온 손님 (앞 08 은 화면이 채움)
const tid = (page, name, value) => page.locator(value === undefined ? `[data-testid-${name}]` : `[data-testid-${name}="${value}"]`);
const at = (...p) => path.join(CHANNEL, ...p);
const readCase = (id) => ({
  meta: JSON.parse(fs.readFileSync(at('fails', id, 'case.json'), 'utf8')),
  steps: fs.readFileSync(at('fails', id, 'trace.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)),
});
let pos, cd;

test.beforeAll(() => { if (!CHANNEL || /curiocity-sim-channel|curiocity-live/.test(CHANNEL)) throw new Error('SIM_CHANNEL_DIR = 시험 채널 clone 이 필요합니다'); });
test.afterAll(() => { if (process.env.KEEP_CHANNEL && fs.existsSync(at('fails'))) fs.cpSync(at('fails'), path.join(process.env.KEEP_CHANNEL, 'fails'), { recursive: true }); });

async function open(page) {
  await page.goto('/');
  pos = page.frameLocator('#frame-pos');
  cd = page.frameLocator('#frame-cd');
  await pos.locator('[data-testid^="product-handle_"][data-testid$="_card"]').first().waitFor({ timeout: 60_000 });
  // 앞 시험의 손님이 번호를 묻는 화면에 남아 있으면 제품이 다음 결제를 막는다 — 조용할 때까지 비운다.
  const leftovers = ['skip-button', 'continue-button', 'confirm-yes-button'].map((t) => cd.getByTestId(t));
  for (let quiet = 0; quiet < 3;) {
    quiet++;
    for (const b of leftovers) if (await b.isVisible()) { await b.click(); quiet = 0; break; }
    await page.waitForTimeout(1500);
  }
  await page.evaluate(() => { window.takeEvidence(); Object.assign(window.__shell_state__, { steps: [], currentStep: 0 }); window.render(); });
}
async function toCheckout() {
  await pos.locator('[data-testid^="product-handle_"][data-testid$="_card"]').filter({ hasText: /croissant/i }).first().click();
  await pos.getByTestId('product-detail-add-to-cart').click();
  await pos.getByTestId('cart-pay').click();
}
async function toChange(page) {
  await toCheckout();
  await pos.getByTestId('checkout-pay-cash').click();
  await pos.getByTestId('cash-other-amount').click();
  for (const k of ['5', '00', '00']) await pos.getByTestId('numpad-key-' + k).click();
  await page.waitForTimeout(1500);
}
async function addBubble(page, on, { text, expected }) {
  await on.click({ modifiers: ['Shift'] });
  await page.locator('#draft-popover').fill(text);
  if (expected) await page.locator('#draft-expected').fill(expected);
  await page.waitForTimeout(1500); // 사람이 글을 적는 동안 사진이 찍힌다
  await tid(page, 'bubble-popover-save').click();
}
async function saveFail(page, name) {
  await tid(page, 'end-fail').click();
  await expect(tid(page, 'fail-panel')).toBeVisible();
  if (SHOTS && name) await page.screenshot({ path: path.join(SHOTS, name + '.png') });
  const reply = page.waitForResponse((r) => r.url().endsWith('/sim/failures'));
  await tid(page, 'fp-save').click();
  const saved = await (await reply).json();
  expect(saved).toMatchObject({ ok: true, pushed: true });
  await expect(tid(page, 'fail-panel')).toHaveCount(0);
  return saved.case_id;
}
const failedRow = async (page, id) => (await (await page.request.get('/sim/paths')).json()).failed.find((r) => r.id === id);

test('현금 길: 걷는 중에 바로 실패로 저장 → 재료가 전부 있고 목록에서 재생할 수 있다', async ({ page }) => {
  // 거스름돈을 틀리게 보이는 앱에서 걷는다 — 이 케이스를 재생기로 걸으면 고친 앱은 초록, 안 고친 앱(--break change)은 빨강이어야 한다.
  await page.addInitScript({ content: `if (location.pathname !== '/' || window !== top) { ${CONFIG.replay.breaks.change.replace(/<\/?script>/g, '')} }` });
  await open(page);
  await toChange(page);
  await expect(pos.getByTestId('cash-change')).toContainText(/17[.,]000/);
  await addBubble(page, pos.getByTestId('cash-change'), { text: '50,000 받았으면 18,000 이지', expected: 'Rp 18.000' });
  await pos.getByTestId('cash-process').click();
  await expect(pos.getByTestId('receipt-card')).toBeVisible();
  await page.waitForTimeout(2500);
  const id = await saveFail(page, 'impl-fail');
  const { meta, steps } = readCase(id);

  // 필드를 전부 센다 — 하나라도 빠지거나 늘면 안다.
  expect(Object.keys(meta).sort()).toEqual(['app', 'at', 'auto', 'bubbles', 'config', 'flow', 'id', 'name', 'path_id', 'replay', 'state', 'status', 'step_count', 'version', 'want_proposal']);
  expect(Object.keys(meta.replay).sort()).toEqual(['customer', 'fake_phone', 'private_slots', 'schema', 'seed', 'start']);
  expect(meta.replay).toMatchObject({
    schema: 1, customer: { state: 'none' }, private_slots: {}, fake_phone: CONFIG.replay.fake_phone,
    seed: { source: 'fallback_seed', dev_db_copy: false, files: CONFIG.replay.seed_files, files_sha256: expect.stringMatching(/^[0-9a-f]{64}$/), data_sha256: expect.stringMatching(/^[0-9a-f]{64}$/), data_count: expect.any(Number) },
    start: { region: expect.any(String), currency: 'idr', register: 'open', login: { pos: 'signed_in', cd: 'signed_in' } },
  });
  expect(meta.bubbles).toHaveLength(1);
  const [b] = meta.bubbles;
  expect(Object.keys(b).sort()).toEqual(['expected', 'id', 'kind', 'now', 'photo', 'screen_id', 'shot', 'step', 'targets', 'text', 'want_proposal', 'where']);
  expect(b).toMatchObject({ kind: 'wrong', step: 8, expected: 'Rp 18.000', now: expect.stringMatching(/17[.,]000/), photo: b.id + '.webp' });
  expect(b.targets).toHaveLength(1);
  expect(b.targets[0]).toMatchObject({ app: 'pos', testid: 'cash-change', rect: expect.any(Object), view: expect.any(Object) });
  expect(fs.readFileSync(at('fails', id, b.photo)).subarray(8, 12).toString()).toBe('WEBP');
  expect(meta.auto.length).toBeGreaterThan(0);
  for (const a of meta.auto) {
    expect(Object.keys(a).sort()).toEqual(['from', 'label', 'parts', 'text', 'to']);
    expect(a.parts.length, a.label).toBeGreaterThan(0);
    for (const p of a.parts) expect(p).toEqual({ app: expect.stringMatching(/^(pos|cd)$/), testid: expect.any(String) });
  }
  expect(steps).toHaveLength(9);
  expect(meta.step_count).toBe(9);
  for (const s of steps) expect(s.wait_for.length, `${s.n}단계`).toBeGreaterThan(0);
  expect(steps[7].wait_for[0]).toMatchObject({ app: 'pos', testid: 'cash-process' });
  expect(steps[8].wait_for).toContainEqual({ app: 'pos', path: '/checkout/success/*' });
  expect((await failedRow(page, id)).replay_gaps).toEqual([]);
});

test('사진에서 가리는 글자: 나눠 쓴 번호 · 입력칸은 가리고 금액 · 주문 번호는 그대로', async ({ page }) => {
  await open(page);
  const out = await page.evaluate(() => {
    const rows = { plain: '0812-0000-1234', plus: '+62 812 0000 1234', head: '812 0000 1234', split: '<b>0812</b> <b>0000</b> <b>1234</b>', digits: [...'081200001234'].map((d) => `<i>${d}</i>`).join(''), dots: '0812.9876.5432', sentence: '이 번호 081200001234 로 영수증을 보내요. '.repeat(3),
      amount: 'Rp 85.000.000', comma: 'IDR 812,000,000', order: '#10', date: '2026-12-13 18:00', masked: '0812-****-1234' };
    const root = document.createElement('div');
    root.innerHTML = Object.entries(rows).map(([k, v]) => `<p id="${k}">${v}</p>`).join('') + '<input id="tail" value="00001234"><input id="cash" value="85.000.000">';
    const was = Object.fromEntries([...root.children].map((e) => [e.id, e.value ?? e.textContent]));
    window.hidePhonesIn(root);
    return [...root.children].filter((e) => (e.value ?? e.textContent) !== was[e.id]).map((e) => e.id + (/\d{4}/.test(e.value ?? e.textContent) ? ' 남음' : ''));
  });
  expect(out.sort()).toEqual(['dots', 'digits', 'head', 'plain', 'plus', 'sentence', 'split', 'tail'].sort());
});

test('재료가 빠져도 저장은 된다 · 목록에 재생 불가와 이유', async ({ page }) => {
  await page.route('**/sim/replay-start', (r) => r.fulfill({ status: 500, body: 'x' }));
  await page.route('**/sim/bubble-shots', (r) => r.fulfill({ status: 500, body: 'x' }));
  await open(page);
  await toChange(page);
  await addBubble(page, pos.getByTestId('cash-change'), { text: '이상해' });
  const id = await saveFail(page);
  expect(readCase(id).meta.bubbles[0]).toMatchObject({ photo: null, shot: null, targets: [{ app: 'pos', testid: 'cash-change' }] });
  const row = await failedRow(page, id);
  expect(row.replay_gaps).toContain('어떤 상품 · 가격 데이터였는지(시드) 모름');
  await tid(page, 'path-list-open').click();
  await tid(page, 'path-tab', 'failed').click();
  await expect(tid(page, 'path-no-replay', id)).toContainText('재생 불가');
  await expect(tid(page, 'path-no-replay', id)).toHaveAttribute('title', /시드/);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'impl-library.png') });
});

test('옛 셸이 보낸 모양(재료 칸 없음) · 번호를 가렸는지 모르는 사진 → 저장은 되고 사진은 안 올린다 · 옛 기록도 이유가 뜬다', async ({ page }) => {
  await open(page);
  const send = (extra) => page.evaluate((x) => window.postJson('/sim/failures', {
    trace: [{ n: 1, app: 'pos', kind: 'click', testid: 'cart-pay', selector: '[data-testid="cart-pay"]' }],
    bubbles: [{ id: 1, step: 1, kind: 'wrong', text: 'x', targets: [{ app: 'pos', testid: 'cart-pay' }], ...x }],
  }), extra);
  const shot = await page.evaluate(() => window.postJson('/sim/bubble-shots', { bubbleId: 'old-1', dataUrl: 'data:image/webp;base64,UklGRg==' }));
  const saved = await send({ shot: shot.url });
  expect(saved).toMatchObject({ ok: true, pushed: true });
  expect(readCase(saved.case_id).meta.bubbles[0].photo).toBeNull();
  expect(fs.readdirSync(at('fails', saved.case_id)).sort()).toEqual(['case.json', 'trace.jsonl']);
  expect((await failedRow(page, saved.case_id)).replay_gaps.length).toBeGreaterThan(0);
  // 이 일감 전에 저장한 케이스 · 승인했다가 실패로 되돌린 경로
  const { replay, ...old } = readCase(saved.case_id).meta;
  for (const [dir, file, meta] of [['fails/FC-old', 'case.json', { ...old, id: 'FC-old' }], ['paths/old-path', 'path.json', { id: 'old-path', status: 'failed', approved_at: old.at }]]) {
    fs.mkdirSync(at(dir), { recursive: true });
    fs.writeFileSync(at(dir, file), JSON.stringify(meta));
  }
  expect((await failedRow(page, 'FC-old')).replay_gaps).toEqual([expect.stringMatching(/^시작 상태를 저장하지 않은 옛 기록/)]);
  expect((await failedRow(page, 'old-path')).replay_gaps).toEqual([expect.stringMatching(/^승인했다가 실패로 되돌린 옛 기록/)]);
  for (const d of ['fails/FC-old', 'paths/old-path']) fs.rmSync(at(d), { recursive: true });
});

test('번호를 넣는 길: 번호가 글에도 사진에도 안 남는다 · 앱 화면은 그대로', async ({ page }) => {
  await open(page);
  // 찍는 도구가 실제로 받은 화면을 적어 둔다 — 이것이 사진의 글자다.
  const frame = page.frames().find((f) => f.url().includes(CONFIG.apps[1].mountPath));
  await frame.evaluate(() => {
    const lib = window.htmlToImage;
    window.__drawn = [];
    window.htmlToImage = { ...lib, toJpeg: (node, o) => { window.__drawn.push(node.textContent); return lib.toJpeg(node, o); } };
  });
  await toCheckout();
  await pos.getByTestId('checkout-pay-qris').click();
  await pos.getByTestId('qris-generate-btn').click();
  await expect(cd.getByTestId('qris-amount')).toBeVisible();
  await page.waitForTimeout(3500);
  await cd.getByTestId('qris-enter-phone-button').click();
  for (const d of DIGITS) await cd.getByTestId('key-' + d).click();
  const bare = (t) => t.replace(/[\s().-]/g, '');
  const screen = () => cd.locator('body').innerText();
  await page.waitForTimeout(800);
  const before = await screen();
  expect(bare(before), '이 화면에는 번호가 온전히 떠 있어야 시험이 뜻이 있다').toContain(DIGITS);
  const seen = await frame.evaluate(() => window.__drawn.length);
  await addBubble(page, cd.getByTestId('ok-button'), { text: '버튼이 작아', expected: '더 크게' });
  expect(await screen()).toBe(before);
  const drawn = await frame.evaluate((n) => window.__drawn.slice(n), seen);
  expect(drawn.length).toBeGreaterThan(0);
  for (const t of drawn) { expect(bare(t)).not.toContain(DIGITS.slice(2)); expect(t).toContain('•'); }
  await expect.poll(() => page.evaluate(() => window.__shell_state__.bubbleShots[1]?.url)).toBeTruthy();
  await cd.getByTestId('ok-button').click();
  await expect(cd.getByTestId('first-visit-panel')).toBeVisible();
  await page.waitForTimeout(1500);
  const id = await saveFail(page);
  const { meta, steps } = readCase(id);
  expect(meta.bubbles[0].photo).toBe(meta.bubbles[0].id + '.webp');
  if (SHOTS) fs.copyFileSync(at('fails', id, meta.bubbles[0].photo), path.join(SHOTS, 'photo-keypad.webp'));
  expect(meta.replay).toMatchObject({ customer: { state: 'first_visit', by: 'screen' }, private_slots: { phone: 10 } });
  expect(steps.filter((s) => s.private === 'phone')).toHaveLength(10);
  expect((await failedRow(page, id)).replay_gaps).toEqual([]);
  const texts = fs.readdirSync(CHANNEL, { recursive: true, withFileTypes: true }).filter((d) => d.isFile() && /\.jsonl?$/.test(d.name)).map((d) => path.join(d.parentPath, d.name));
  expect(texts.length).toBeGreaterThan(2);
  for (const f of texts) {
    const text = fs.readFileSync(f, 'utf8');
    expect(bare(text), f).not.toContain(DIGITS.slice(2));
    expect(text, f).not.toMatch(/(?<!numpad-)key-\d/);
  }
});
