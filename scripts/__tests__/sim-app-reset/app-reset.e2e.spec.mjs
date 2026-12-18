// M0-1219-A — 상품을 담은 채 길을 끝내면(통과 → 새 길 시작 · 버리기 · 실패로 종료) 앱이 정말 처음 화면으로 돌아가는가.
//   Kyu 12-19 실기: [새 길 시작]을 눌렀는데 장바구니와 손님 화면이 그대로 → 앞 길의 찌꺼기가 다음 길의 정답에 섞인다.
// 실행: npx playwright test -c scripts/__tests__/sim-app-reset   (스스로 새 DB 로 한 벌 띄운다)
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SHOTS = process.env.SHOT_DIR;
const CONFIG = JSON.parse(fs.readFileSync(new URL('../../../sim/apps/meros-pos-cd/sim.config.json', import.meta.url), 'utf8'));
const LANES = CONFIG.apps.map((a) => a.id);
// 레인마다 "처음 화면" — 설정이 적어 둔 것. 선언이 사라지면 시험할 것이 없으니 빨강이다.
const START = Object.fromEntries((CONFIG.replay.app_reset?.start ?? []).map((s) => [s.lane, s]));
const SIDECAR = process.env.SIM_OWN_BOOTSTRAP;
const sidecar = () => JSON.parse(fs.readFileSync(SIDECAR, 'utf8'));

const tid = (page, name, value) => page.locator(value === undefined ? `[data-testid-${name}]` : `[data-testid-${name}="${value}"]`);
const lane = (page, id) => page.frameLocator('#frame-' + id);
const card = (page) => lane(page, 'pos').locator('[data-testid^="product-handle_"][data-testid$="_card"]').filter({ hasText: /croissant/i }).first();
const shell = (page, key) => page.evaluate((k) => window.__shell_state__[k], key);
const shot = (page, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png` }) : null);

async function atStart(page) {
  for (const id of LANES) {
    await expect(lane(page, id).getByTestId(START[id].shown).first(), id + ' 처음 화면').toBeVisible({ timeout: 45_000 });
    for (const t of START[id].absent) await expect(lane(page, id).getByTestId(t), `${id} 에 ${t} 가 남음`).toHaveCount(0);
  }
}
// 상품을 담아 손님 화면에 주문이 뜬 데까지 — 결제는 하지 않는다 (Kyu 가 한 그대로).
async function addOne(page) {
  await card(page).click();
  await lane(page, 'pos').getByTestId('product-detail-add-to-cart').click();
  await expect(lane(page, 'pos').getByTestId('cart-pay')).toBeVisible();
  await expect(lane(page, 'cd').getByTestId(START.cd.shown)).toHaveCount(0);
  await page.waitForTimeout(2000);
}
const addMore = (page) => card(page).click();
async function approve(page) {
  await tid(page, 'end-path').first().click();
  await expect(tid(page, 'ap-backdrop')).toBeVisible();
  await expect(page.locator('.ap-loading')).toHaveCount(0);
  for (const ok of await page.locator('[data-testid-ap-ex-ok]').all()) await ok.click();
  const saved = page.waitForResponse((r) => r.url().endsWith('/sim/approvals') && r.request().method() === 'POST');
  await tid(page, 'ap-approve').click();
  const reply = await (await saved).json();
  expect(reply.ok, JSON.stringify(reply)).toBe(true);
}
async function bubble(page) {
  await lane(page, 'pos').getByTestId('cart-pay').click({ modifiers: ['Shift'] });
  await tid(page, 'bubble-kind', 'wrong').click();
  await page.locator('#draft-popover').fill('틀림');
  await tid(page, 'bubble-popover-save').click();
}
const ENDS = {
  '통과로 종료 → 새 길 시작': async (page) => { await approve(page); await tid(page, 'new-path').click(); },
  '버리기': async (page) => { await page.locator('.end-btn', { hasText: '버리기' }).click(); },
  '실패로 종료': async (page) => { await bubble(page); await tid(page, 'end-fail').click(); await tid(page, 'fp-save').click(); await expect(tid(page, 'fail-panel')).toHaveCount(0, { timeout: 30_000 }); },
};

test.beforeEach(async ({ page }) => {
  execFileSync('node', [fileURLToPath(new URL('../../../' + CONFIG.replay.reset, import.meta.url)), SIDECAR]); // 앞 시험(망가뜨림 등)이 일부러 남긴 주문을 치운다
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await atStart(page); // 손님 화면이 다 뜨기 전에 담으면 첫 주문 소식을 놓친다 — 사람은 다 뜬 것을 보고 누른다
  await card(page).waitFor({ timeout: 60_000 });
  await page.waitForTimeout(1500);
});

const cover = (page) => page.locator('.ar-cover');
const opened = async (page) => { await expect(cover(page)).toHaveCount(0, { timeout: 60_000 }); };

test('설정: 모든 레인에 처음 화면이 적혀 있다', () => {
  expect(Object.keys(START).sort()).toEqual([...LANES].sort());
});

for (const [slug, [name, end]] of Object.entries(ENDS).map((e, i) => [['pass', 'discard', 'fail'][i], e])) {
  test(`상품 담고 ${name} → 모든 레인이 처음 화면 · 짝 유지 · 이어서 새 길 걷고 승인`, async ({ page }) => {
    const before = sidecar();
    await addOne(page);
    await shot(page, slug + '-1-walked');
    await end(page);
    // 비우는 동안: 레인마다 안내가 덮고 단추 셋이 잠긴다
    await expect(tid(page, 'app-reset', 'busy')).toHaveCount(LANES.length);
    await expect(cover(page).first()).toHaveText('처음으로 돌리는 중…');
    for (const b of await page.locator('.end-btn:visible').all()) await expect(b).toBeDisabled();
    await shot(page, slug + '-2-busy');
    await opened(page);
    await atStart(page); // 덮개가 걷힌 순간 이미 처음 화면이어야 한다
    await shot(page, slug + '-3-after');
    const now = sidecar();
    expect(now.seed.register_session_id).not.toBe(before.seed.register_session_id);
    expect(await page.evaluate(() => window.__shell_state__.steps.length)).toBe(0);
    // 새 짝이 화면에 들어갔다 = 이어서 담으면 손님 화면에 주문이 뜬다
    await addOne(page);
    await expect(lane(page, 'cd').getByTestId('pair-screen')).toHaveCount(0);
    expect((await shell(page, 'steps')).length).toBe(2);
    await approve(page);
    await opened(page);
    await atStart(page);
  });
}

test('비우기 실패 → 조용히 넘어가지 않고 [다시] · 누르면 처음 화면', async ({ page }) => {
  await addOne(page);
  await page.route('**/sim/app-reset', (r) => r.fulfill({ status: 502, json: { ok: false, error: 'reset_failed' } }), { times: 1 });
  await ENDS['버리기'](page);
  await expect(tid(page, 'app-reset', 'failed')).toHaveCount(LANES.length);
  await expect(cover(page).first()).toContainText('앱을 비우지 못했어요');
  await shot(page, 'error-again');
  await tid(page, 'app-reset-again').first().click();
  await opened(page);
  await atStart(page);
});

test('시험용 자료가 아니면 아무것도 쓰지 않고 안내한다', async ({ page }) => {
  const kept = fs.readFileSync(SIDECAR, 'utf8'), real = JSON.parse(kept);
  await addOne(page);
  try {
    fs.writeFileSync(SIDECAR, JSON.stringify({ ...real, data_source: { ...real.data_source, mode: 'dev_copy' } }));
    const refused = fs.readFileSync(SIDECAR, 'utf8');
    await ENDS['버리기'](page);
    await expect(tid(page, 'app-reset', 'not_test_data')).toHaveCount(LANES.length);
    await shot(page, 'not-test-data');
    expect(fs.readFileSync(SIDECAR, 'utf8')).toBe(refused);
    await tid(page, 'app-reset-leave').first().click();
    await expect(cover(page)).toHaveCount(0);
    await expect(lane(page, 'pos').getByTestId('cart-pay')).toBeVisible(); // 그대로 남아 있다 = 열린 주문을 건드리지 않았다
  } finally { fs.writeFileSync(SIDECAR, kept); }
  await addMore(page); // 걸은 단계가 있어야 [버리기]가 켜진다
  await ENDS['버리기'](page);
  await opened(page);
  await atStart(page);
});

// 이 시험이 정말 잡는가 — 비우기를 빼면 앞 길의 것이 남는다.
for (const [name, strip] of Object.entries({
  '선언을 통째로 뺌(옛 동작 · 새로고침만)': (c) => { delete c.replay.app_reset; },
})) {
  test(`망가뜨림 · ${name} → 장바구니가 남는다`, async ({ page }) => {
    await page.route(/\/sim(-config\.json|\/config)$/, async (r) => { const res = await r.fetch(); const j = await res.json(); strip(j.config ?? j); await r.fulfill({ response: res, json: j }); });
    await page.reload();
    await card(page).waitFor({ timeout: 60_000 });
    await page.waitForTimeout(1500);
    await addOne(page);
    await ENDS['버리기'](page);
    await page.waitForTimeout(6000);
    await expect(lane(page, 'pos').getByTestId('cart-pay')).toBeVisible();
    await expect(lane(page, 'cd').getByTestId(START.cd.shown)).toHaveCount(0);
  });
}
