// M2-1214-E (D10) — 고른 시안 합치기 ①②: 같은 부품이면 "골라줘"와 버튼 3개 · 다른 부품이면 안 물음 · 기준이 바뀌면 "낡음".
// 실행: npx playwright test -c scripts/__tests__/sim-flow2-merge (스스로 새 DB · 빈 채널로 한 벌 띄운다). SHOT_DIR 를 주면 화면과 시안을 찍는다.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const CHANNEL = process.env.SIM_CHANNEL_DIR, INBOX = process.env.SIM_INBOX, SHOTS = process.env.SHOT_DIR;
const MOCK = path.resolve(import.meta.dirname, '../../../sim/design/flow-20261212/Merge.dc.html');
const git = (cwd, ...a) => execFileSync('git', a, { cwd, stdio: 'pipe' }).toString().trim();
const tid = (root, name, value) => root.locator(value === undefined ? `[data-testid-${name}]` : `[data-testid-${name}="${value}"]`);
const shot = (target, name) => (SHOTS ? target.screenshot({ path: path.join(SHOTS, name + '.png') }) : null);
// 머리줄의 [고른 시안 N] · [부딪힘 N] 을 넓은 폭과 390 에서 찍는다
const shotHead = async (page, name) => {
  if (!SHOTS) return;
  await shot(page, name + '-1440');
  await page.setViewportSize({ width: 390, height: 844 });
  await tid(page, 'mg-count').scrollIntoViewIfNeeded();
  await shot(page, name + '-390');
  await page.setViewportSize({ width: 1440, height: 1000 });
};
const answers = () => fs.globSync('merges/*/answers.json', { cwd: CHANNEL }).flatMap((f) => JSON.parse(fs.readFileSync(path.join(CHANNEL, f), 'utf8')).answers);

function oke(files, clear = []) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oke-'));
  try {
    git(dir, 'clone', '-q', git(CHANNEL, 'remote', 'get-url', 'origin'), 'c');
    const c = path.join(dir, 'c');
    if (clear.length) git(c, 'rm', '-rq', '--ignore-unmatch', ...clear);
    for (const [rel, data] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(c, rel)), { recursive: true });
      fs.writeFileSync(path.join(c, rel), typeof data === 'string' ? data : JSON.stringify(data));
    }
    git(c, 'add', '-A');
    git(c, '-c', 'user.name=oke', '-c', 'user.email=oke@test', 'commit', '-qm', 'oke', '--allow-empty');
    git(c, 'push', '-q', 'origin', 'HEAD');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
// cart-pay(장바구니)와 정말 안 겹치는 부품: 결제 수단 화면은 전체를 덮어 장바구니와 같이 안 보인다(sim.config.json screens_together.alone).
// 로고 · 오프라인 띠처럼 모든 화면에 뜨는 부품(shared_parts 의 "*")은 여기 쓰면 안 된다 — 그것은 묻는 것이 맞다. 짝의 규칙은 parts.test.mjs 가 지킨다.
const APART = { testid: 'checkout-title', screen: 'pos.checkout' };
let seq = 0, sha, errors;
const newId = () => 'BB-20261214-03' + String(++seq).padStart(2, '0') + '-' + Math.random().toString(16).slice(2, 6).padEnd(4, '0');
const bubble = (id, text, target = {}) => ({ [`bubbles/${id}.json`]: { id, at: new Date(Date.UTC(2026, 11, 13, 5, seq)).toISOString(), step: 1, where: 'POS · 장바구니 · 결제 버튼', targets: [{ app: 'pos', testid: 'cart-pay', ...target }], kind: 'change', text, expected: null } });
const proposal = (id, n, title, { testid = 'cart-pay', screen = 'cart', code = sha, at = new Date().toISOString() } = {}) => ({
  [`proposals/${id}/${n}/index.html`]: `<!doctype html><html><head><title>시안</title></head><body><h1>${title}</h1></body></html>`,
  [`proposals/${id}/${n}/meta.json`]: { bubble: id, n, at, title, base: { code: { pos: code }, at: '2026-12-13T05:00:00Z' }, changes: [{ app: 'pos', screen, testid }], on_top_of: null },
});
const picked = (id, n) => ({ [`picks/${id}.json`]: { bubble: id, n, at: new Date().toISOString(), by: 'kyu' } });
const got = (page) => page.evaluate(async () => { while (_updateAsking) await new Promise((r) => setTimeout(r, 50)); return checkUpdates(); });
const open = async (page) => {
  await page.goto('/');
  await page.frameLocator('#frame-pos').locator('[data-testid^="product-handle_"]').first().waitFor({ timeout: 45_000 });
  await got(page);
};
const fits = (loc) => loc.evaluate((n) => [n, ...n.querySelectorAll('*')].filter((x) => x.scrollWidth - x.clientWidth > 1 && getComputedStyle(x).display !== 'inline').map((x) => x.className));

test.beforeAll(async ({ request }) => {
  if (!CHANNEL || /curiocity-live/.test(CHANNEL)) throw new Error('SIM_CHANNEL_DIR = 시험 채널 clone 이 필요합니다');
  sha = (await (await request.get('/sim-config.json')).json()).app_build.lanes.pos.sha7;
});
test.beforeEach(({ page }) => {
  oke({}, ['proposals', 'picks', 'merges']);
  errors = []; page.setDefaultTimeout(20_000); page.on('pageerror', (e) => errors.push(e.message)); page.on('dialog', (d) => d.accept());
});
test.afterEach(() => { expect(errors.filter((m) => /is not defined|is not a function|Cannot read/.test(m))).toEqual([]); });

test('같은 부품을 바꾼 시안 2개를 고르면 바로 "골라줘" · 버튼 3개 → 고르면 남고, 바꿔 고를 수 있다', async ({ page }) => {
  const a = newId(), b = newId(), c = newId();
  oke({ ...bubble(a, '결제 버튼을 더 크게'), ...bubble(b, '결제 버튼을 아래로'), ...bubble(c, '글씨를 크게'),
    ...proposal(a, 1, '버튼을 조금 크게'), ...proposal(a, 2, '버튼을 두 배로'), ...proposal(b, 1, '버튼을 아래 전체 폭으로'), ...proposal(c, 1, '글씨 18', { testid: 'cart-items' }), ...proposal(c, 2, '글씨 20', { testid: 'cart-items' }) });
  await open(page);
  await expect(tid(page, 'mg-count')).toHaveCount(0); // 고른 것이 없으면 합칠 것도 없다
  await tid(page, 'pp-count').click();
  await tid(tid(page, 'pp-item', a), 'pp-pick', '2').click();
  await expect(tid(page, 'mg-count')).toHaveText('고른 시안 1');
  await tid(tid(page, 'pp-item', b), 'pp-pick', '1').click();
  await expect(tid(page, 'mg-count')).toHaveText('부딪힘 1'); // 30초를 기다리지 않는다
  expect(await page.evaluate(() => { const top = (s) => document.querySelector(s).getBoundingClientRect(), a = top('.brand, .hdr > *'), b = top('[data-testid-mg-count]'); return b.top < a.bottom; })).toBe(true); // 머리줄이 두 줄로 접혀 앱 화면이 밀리지 않는다
  await tid(page, 'pp-panel-close').click();
  await shotHead(page, '0-head-ask');

  await tid(page, 'mg-count').click();
  const panel = tid(page, 'mg-panel'), box = tid(panel, 'mg-conflict');
  await expect(box).toHaveCount(1);
  await expect(tid(box, 'mg-ask')).toHaveText('골라줘');
  await expect(tid(box, 'mg-answer')).toHaveText(['말풍선 1 쪽으로', '말풍선 2 쪽으로', '둘 다 살려서 다시 그려줘']);
  await expect(tid(panel, 'mg-state')).toHaveText(['고름 ✓', '고름 ✓', '고르는 중']);
  await expect(tid(panel, 'mg-link', 'asking')).toHaveCount(1);
  await expect(tid(panel, 'mg-item', c)).toContainText('제안 1 · 제안 2 중 아직 안 고름');
  await expect(tid(panel, 'mg-stale')).toHaveCount(0);
  expect(await fits(panel.locator('.mg-modal'))).toEqual([]);
  await shot(page, '1-ask-1440');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await fits(panel.locator('.mg-modal'))).toEqual([]);
  await shot(page, '2-ask-390');
  await tid(box, 'mg-answer', 'both').scrollIntoViewIfNeeded();
  await shot(page, '3-ask-390-buttons');
  await page.setViewportSize({ width: 1440, height: 1000 });

  // 저장이 안 되면 이유가 보이고 다시 누를 수 있다
  await page.route('**/sim/merges/answers', (r) => r.abort());
  await tid(box, 'mg-answer', '1').click();
  await expect(tid(box, 'mg-error')).toContainText('저장하지 못했어요');
  await expect(tid(box, 'mg-ask')).toHaveText('골라줘');
  await page.unroute('**/sim/merges/answers');
  const use = path.join(INBOX, 'last-use.json'), before = fs.statSync(use).mtimeMs;
  await tid(box, 'mg-answer', '1').click();
  await expect(tid(box, 'mg-ask')).toHaveText('답했어요');
  expect(fs.statSync(use).mtimeMs).toBeGreaterThan(before); // 고르는 동안 서버가 안 꺼진다
  expect(answers()).toMatchObject([{ app: 'pos', testid: 'cart-pay', choice: { bubble: b, n: 1 } }]);
  await expect(tid(page, 'mg-count')).toHaveText('고른 시안 2');

  await open(page);
  await tid(page, 'mg-count').click();
  await expect(tid(box, 'mg-answer', '1')).toHaveText('✓ 말풍선 2 쪽으로');
  await shot(page, '4-answered-1440');
  await tid(box, 'mg-answer', 'both').click();
  await expect(tid(box, 'mg-answer', 'both')).toHaveText('✓ 둘 다 살려서 다시 그려줘');
  expect(answers()).toMatchObject([{ choice: 'both' }]);
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
});

test('다른 부품을 바꾼 시안끼리는 안 묻는다 · 창에서 시안을 눌러볼 수 있다', async ({ page }) => {
  const a = newId(), b = newId();
  oke({ ...bubble(a, '결제 버튼을 더 크게'), ...bubble(b, '제목을 작게', { testid: APART.testid }), ...proposal(a, 1, '버튼을 두 배로'), ...proposal(b, 1, '제목을 반으로', APART), ...picked(a, 1), ...picked(b, 1) });
  await open(page);
  await expect(tid(page, 'mg-count')).toHaveText('고른 시안 2');
  await shotHead(page, '0-head-picked');
  await tid(page, 'mg-count').click();
  const panel = tid(page, 'mg-panel');
  await expect(tid(panel, 'mg-clear')).toContainText('부딪히는 곳 없음');
  await expect(panel.locator('[data-testid-mg-conflict], [data-testid-mg-answer], [data-testid-mg-link]')).toHaveCount(0);
  await shot(page, '5-clear-1440');
  await tid(panel, 'mg-try', a).click();
  await expect(panel).toHaveCount(0);
  await expect(tid(page, 'pp-band')).toContainText('제안 1 을 보는 중');
  await tid(page, 'pp-back').click();
});

test('답한 뒤 시안이 바뀌면 "낡음"이 붙고 다시 묻는다 · 다른 코드 위에 그린 시안도 "낡음"', async ({ page }) => {
  const a = newId(), b = newId(), c = newId();
  oke({ ...bubble(a, '결제 버튼을 더 크게'), ...bubble(b, '결제 버튼을 아래로'), ...bubble(c, '제목을 작게', { testid: APART.testid }), ...proposal(a, 1, '버튼을 두 배로'), ...proposal(b, 1, '버튼을 아래로'), ...proposal(c, 1, '제목을 반으로', { ...APART, code: 'abcdef1' }), ...picked(a, 1), ...picked(b, 1), ...picked(c, 1) });
  await open(page);
  await tid(page, 'mg-count').click();
  const panel = tid(page, 'mg-panel'), box = tid(panel, 'mg-conflict');
  await expect(tid(tid(panel, 'mg-item', c), 'mg-stale', 'code')).toHaveText('낡음');
  await expect(tid(panel, 'mg-stale')).toHaveCount(1);
  await expect(box).toHaveCount(1); // 묻는 것은 a · b 뿐이다. c 는 낡았을 뿐 부딪히지 않는다
  await tid(box, 'mg-answer', '0').click();
  await expect(tid(box, 'mg-ask')).toHaveText('답했어요');
  // 오케가 고른 제안을 고쳐 올렸다
  oke(proposal(b, 1, '버튼을 아래 전체 폭으로', { at: new Date().toISOString() }));
  await got(page);
  await expect(tid(box, 'mg-ask')).toHaveText('골라줘');
  await expect(tid(box, 'mg-reask')).toHaveText('낡음');
  await expect(tid(tid(panel, 'mg-item', b), 'mg-stale', 'proposal')).toHaveText('낡음');
  await shot(page, '6-stale-1440');
  // 바뀐 것을 보고 다시 고르면 낡음이 풀린다
  await tid(tid(panel, 'mg-item', b), 'mg-try').click();
  await tid(tid(page, 'pp-band'), 'pp-pick', '1').click();
  await expect(tid(tid(page, 'pp-band'), 'pp-pick', '1')).toHaveText('✓ 골랐어요');
  await tid(page, 'pp-back').click();
  await tid(page, 'mg-count').click();
  await expect(tid(tid(panel, 'mg-item', b), 'mg-stale')).toHaveCount(0);
  await expect(tid(box, 'mg-ask')).toHaveText('골라줘');
});

// M1-1214-I (relay #300 리뷰 blocker 1 · 2 · nit 1 · 5)
test('바깥 칸과 그 안의 버튼 · 화면 전체도 묻는다 · 거둬진 시안의 카드가 남는다 · 다 보지 못했으면 머리줄에 보인다', async ({ page }) => {
  const a = newId(), b = newId(), c = newId(), d = newId();
  oke({ ...bubble(a, '장바구니 칸을 빼줘', { testid: 'cart-sheet', within: [] }), ...bubble(b, '결제 버튼을 더 크게', { within: ['cart-bottom-bar', 'cart-sheet'] }),
    ...proposal(a, 1, '칸 없이', { testid: 'cart-sheet' }), ...proposal(b, 1, '버튼을 두 배로'), ...picked(a, 1), ...picked(b, 1) });
  await open(page);
  await expect(tid(page, 'mg-count')).toHaveText('부딪힘 1');
  await tid(page, 'mg-count').click();
  const panel = tid(page, 'mg-panel'), box = tid(panel, 'mg-conflict');
  await expect(tid(box, 'mg-why', 'inside')).toContainText('안에 있어서');
  await expect(tid(panel, 'mg-link', 'asking')).toHaveText('한쪽이 다른 쪽 안에 있어요');
  await expect(tid(panel, 'mg-clear')).toHaveCount(0);
  await shot(page, '7-inside-1440');
  await tid(box, 'mg-answer', '1').click();
  await expect(tid(box, 'mg-ask')).toHaveText('답했어요');
  expect(answers()).toMatchObject([{ app: 'pos', overlap: 'inside', choice: { bubble: b, n: 1 } }]);

  // 화면 전체를 바꾼 시안이 더해지면 둘 다와 묻는다
  oke({ ...bubble(c, '화면을 새로', { testid: '(screen)' }), ...proposal(c, 1, '새 화면', { testid: '(screen)' }), ...picked(c, 1) });
  await got(page);
  await expect(box).toHaveCount(3);
  await expect(tid(panel, 'mg-why', 'screen')).toHaveCount(2);
  await expect(tid(panel, 'mg-why', 'screen').first()).toContainText('화면 전체');
  expect(await fits(panel.locator('.mg-modal'))).toEqual([]);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await fits(panel.locator('.mg-modal'))).toEqual([]);
  await shot(page, '8-screen-390');
  await page.setViewportSize({ width: 1440, height: 1000 });

  // 하나뿐이던 제안이 거둬져도 아무 말 없이 사라지지 않는다 · 목록에 없는 이름은 못 봤다고 한다
  oke({ ...bubble(d, '제목을 크게'), ...proposal(d, 1, '큰 제목', { testid: 'checkout-titel', screen: 'pos.checkout' }), ...picked(d, 1) }, [`proposals/${c}`, `proposals/${a}`]);
  await got(page);
  await expect(tid(tid(panel, 'mg-item', c), 'mg-stale', 'gone')).toHaveText('낡음');
  await expect(tid(panel, 'mg-item', c)).toContainText('거둬졌어요 — 새 제안을 기다리는 중');
  await expect(tid(panel, 'mg-clear')).toContainText('다 보지 못했어요');
  await shot(page, '9-gone-1440');
  await tid(page, 'mg-close').click();
  await expect(tid(page, 'mg-count')).toHaveText('확인 필요 1');
  expect(await page.evaluate(() => { const top = (s) => document.querySelector(s).getBoundingClientRect(), a = top('.brand, .hdr > *'), b = top('[data-testid-mg-count]'); return b.top < a.bottom; })).toBe(true); // 머리줄이 접히지 않는다
});

test('시안 사진 (나란히 보기용)', async ({ page }) => {
  test.skip(!SHOTS, 'SHOT_DIR 를 줄 때만');
  const src = fs.readFileSync(MOCK, 'utf8');
  await page.setContent('<!doctype html><meta charset="utf-8">' + /<style>[\s\S]*?<\/style>/.exec(src)[0] + /<\/helmet>([\s\S]*?)<\/x-dc>/.exec(src)[1]);
  await shot(page, 'mock-Merge');
});
