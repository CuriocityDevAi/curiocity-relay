// M3-1214-K (D11) — 합치기 ③: 합본을 눌러보고 한 번에 보낸다 · 빠진 것이 있으면 무엇인지 보이고 안 보내진다.
// 실행: npx playwright test -c scripts/__tests__/sim-flow2-merge-send (스스로 새 DB · 빈 채널로 한 벌 띄운다). SHOT_DIR 를 주면 화면과 시안을 찍는다.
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
const sentIds = () => fs.globSync('merges/*/sent.json', { cwd: CHANNEL }).map((f) => f.split(path.sep)[1]);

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
let seq = 0, sha, errors;
const now = () => new Date().toISOString();
const newId = () => 'BB-20261214-04' + String(++seq).padStart(2, '0') + '-' + Math.random().toString(16).slice(2, 6).padEnd(4, '0');
const bubble = (id, text, more = {}) => ({ [`bubbles/${id}.json`]: { id, at: new Date(Date.UTC(2026, 11, 13, 5, seq)).toISOString(), step: 1, where: 'POS · 장바구니 · 결제 버튼', targets: [{ app: 'pos', testid: 'cart-pay' }], kind: 'change', text, expected: null, ...more } });
const proposal = (id, n, title, { testid = 'cart-pay', screen = 'cart', at = now() } = {}) => ({
  [`proposals/${id}/${n}/index.html`]: `<!doctype html><html><head><title>시안</title></head><body><h1>${title}</h1></body></html>`,
  [`proposals/${id}/${n}/meta.json`]: { bubble: id, n, at, title, base: { code: { pos: sha }, at: '2026-12-13T05:00:00Z' }, changes: [{ app: 'pos', screen, testid }], on_top_of: null },
});
const picked = (id, n) => ({ [`picks/${id}.json`]: { bubble: id, n, at: now(), by: 'kyu' } });
const merged = (id, from, base = {}) => ({
  [`merges/${id}/index.html`]: '<!doctype html><html><head><title>합본</title></head><body style="font:20px system-ui;padding:40px"><h1>합본</h1><button onclick="this.textContent=\'다음 화면\'">결제</button></body></html>',
  [`merges/${id}/meta.json`]: { id, at: now(), base: { code: { pos: sha }, at: '2026-12-13T05:00:00Z', ...base }, from: from.map(([b, n]) => ({ bubble: b, n })) },
});
const got = (page) => page.evaluate(async () => { while (_updateAsking) await new Promise((r) => setTimeout(r, 50)); return checkUpdates(); });
const open = async (page) => {
  await page.goto('/');
  await page.frameLocator('#frame-pos').locator('[data-testid^="product-handle_"]').first().waitFor({ timeout: 45_000 });
  await got(page);
};
const fits = (loc) => loc.evaluate((n) => [n, ...n.querySelectorAll('*')].filter((x) => x.scrollWidth - x.clientWidth > 1 && getComputedStyle(x).display !== 'inline').map((x) => x.className));
const wide = { width: 1440, height: 1000 }, narrow = { width: 390, height: 844 };

test.beforeAll(async ({ request }) => {
  if (!CHANNEL || /curiocity-live/.test(CHANNEL)) throw new Error('SIM_CHANNEL_DIR = 시험 채널 clone 이 필요합니다');
  sha = (await (await request.get('/sim-config.json')).json()).app_build.lanes.pos.sha7;
});
test.beforeEach(({ page }) => {
  oke({}, ['proposals', 'picks', 'merges']);
  errors = []; page.setDefaultTimeout(20_000); page.on('pageerror', (e) => errors.push(e.message));
});
test.afterEach(() => { expect(errors.filter((m) => /is not defined|is not a function|Cannot read/.test(m))).toEqual([]); });

test('답하고 → 합본이 오면 눌러보고 → 한 번에 보낸다. 고르는 중인 말풍선은 막지 않는다', async ({ page }) => {
  const a = newId(), b = newId(), c = newId(), on = newId(), WORDS = { a: '결제 버튼을 더 크게\n아주 크게', b: '결제 버튼을 아래로' };
  const photo = [{ name: '이렇게.png', type: 'image/png', file: '1-이렇게.png' }];
  oke({ ...bubble(a, WORDS.a, { attachments: photo }), [`bubbles/files/${a}/1-이렇게.png`]: '사진', ...bubble(on, '색은 파란색으로', { targets: [{ app: 'pos', testid: 'cart-pay', proposal: { bubble: a, n: 2 } }] }), ...bubble(b, WORDS.b), ...bubble(c, '제목을 크게'),
    ...proposal(a, 1, '조금 크게'), ...proposal(a, 2, '두 배로'), ...proposal(b, 1, '아래 전체 폭으로'), ...proposal(c, 1, '제목 20', { testid: 'checkout-title', screen: 'pos.checkout' }), ...picked(a, 2), ...picked(b, 1) });
  await open(page);
  await tid(page, 'mg-count').click();
  const panel = tid(page, 'mg-panel'), box = tid(panel, 'mg-merged'), send = tid(panel, 'mg-send');
  await expect(tid(box, 'mg-blocked', 'page answer')).toContainText('합본이 아직 없어요');
  await expect(send).toBeDisabled();
  await shot(page, '1-waiting-1440');
  await tid(panel, 'mg-answer', '1').click();
  await expect(tid(panel, 'mg-ask')).toHaveText('답했어요');
  await expect(tid(box, 'mg-blocked', 'page')).toHaveCount(1);

  const id = fs.globSync('merges/*/answers.json', { cwd: CHANNEL })[0].split(path.sep)[1]; // 오케는 답이 있는 번호로 올린다
  oke(merged(id, [[a, 2], [b, 1]]));
  await got(page);
  await expect(tid(page, 'mg-count')).toHaveText('합본 왔어요');
  await expect(box).toContainText('말풍선 2개 반영');
  await expect(box.locator('.mg-line')).toHaveText(['✓말풍선 1 · 제안 2 반영 (부딪힌 곳은 고른 쪽으로)', '✓말풍선 2 · 제안 1 반영 (부딪힌 곳은 고른 쪽으로)', '–말풍선 3 · 아직 고르는 중']);
  await expect(tid(box, 'mg-blocked')).toHaveCount(0);
  await expect(tid(box, 'mg-wait')).toHaveText('말풍선 3 기다리기');
  expect(await fits(panel.locator('.mg-modal'))).toEqual([]);
  await shot(page, '2-ready-1440');
  await page.setViewportSize(narrow);
  expect(await fits(panel.locator('.mg-modal'))).toEqual([]);
  await send.scrollIntoViewIfNeeded();
  await shot(page, '3-ready-390');
  await page.setViewportSize(wide);

  // 눌러보기 — 진짜 앱 위에 덮이고, 누른 것은 걷던 길에 안 들어간다
  const steps = () => page.evaluate(() => state.steps.length), before = await steps();
  await tid(box, 'mg-merged-try').click();
  await expect(panel).toHaveCount(0);
  await expect(tid(page, 'mg-band')).toContainText('합본을 보는 중 · 진짜 코드가 아니에요');
  const inner = page.frameLocator('[data-testid-mg-mock="pos"]').frameLocator('iframe');
  await inner.getByRole('button', { name: '결제' }).click();
  await expect(inner.getByRole('button')).toHaveText('다음 화면');
  expect(await steps()).toBe(before);
  expect(await page.evaluate(() => frameRefs.pos.iframe.inert)).toBe(true);
  await shot(page, '4-try-1440');
  await tid(page, 'mg-to-panel').click();
  await expect(page.locator('.mg-mock')).toHaveCount(0);
  expect(await page.evaluate(() => frameRefs.pos.iframe.inert)).toBe(false);

  // 못 보내면 까닭이 보이고 다시 누를 수 있다
  await page.route('**/sim/merges/*/send*', (r) => r.abort());
  await send.click();
  await expect(tid(box, 'mg-error')).toContainText('보내지 못했어요');
  await page.unroute('**/sim/merges/*/send*');
  const use = path.join(INBOX, 'last-use.json'), used = fs.statSync(use).mtimeMs;
  await send.click();
  const done = tid(panel, 'mg-sent', id);
  await expect(done).toContainText('보냄');
  await expect(done).toContainText('말풍선 2개를 합본 하나로 보냈어요');
  expect(fs.statSync(use).mtimeMs).toBeGreaterThan(used);
  const bundle = JSON.parse(fs.readFileSync(path.join(CHANNEL, 'merges', id, 'sent.json'), 'utf8'));
  expect(bundle).toMatchObject({ id, page: 'index.html', base: { code: { pos: sha }, at: '2026-12-13T05:00:00Z' }, bubbles: [{ bubble: a, n: 2, text: WORDS.a, attachments: [{ file: `bubbles/files/${a}/1-이렇게.png` }], remarks: [{ bubble: on, text: '색은 파란색으로' }] }, { bubble: b, n: 1, text: WORDS.b, attachments: [], remarks: [] }], answers: [{ testid: 'cart-pay', choice: { bubble: b, n: 1 } }], waiting: [{ bubble: c }] });
  await expect(tid(panel, 'mg-state')).toHaveText(['보냄 ✓', '보냄 ✓', '고르는 중']);
  await expect(tid(panel, 'mg-answer', '0')).toBeDisabled();
  await shot(page, '5-sent-1440');
  await page.setViewportSize(narrow);
  expect(await fits(panel.locator('.mg-modal'))).toEqual([]);
  await done.scrollIntoViewIfNeeded();
  await shot(page, '6-sent-390');
  await page.setViewportSize(wide);

  await open(page); // 새로 열어도 남는다
  await expect(tid(page, 'mg-count')).toHaveText('합본 보냄');
});

test('낡은 시안이 섞였거나 기준 시각이 없으면 까닭이 보이고 단추가 안 눌린다 · 화면이 낡았으면 서버가 막는다', async ({ page }) => {
  const a = newId(), b = newId(), id = 'MG-20261214-0400-test';
  oke({ ...bubble(a, '결제 버튼을 더 크게'), ...bubble(b, '제목을 크게'), ...proposal(a, 1, '두 배로'), ...proposal(b, 1, '제목 20', { testid: 'checkout-title', screen: 'pos.checkout' }), ...picked(a, 1), ...picked(b, 1), ...merged(id, [[a, 1], [b, 1]]) });
  await open(page);
  await tid(page, 'mg-count').click();
  const panel = tid(page, 'mg-panel'), send = tid(panel, 'mg-send');
  await expect(send).toBeEnabled();
  // 화면이 아직 모르는 사이 오케가 시안을 고쳤다 — 서버의 채널에는 이미 와 있다
  oke(proposal(b, 1, '제목 24', { testid: 'checkout-title', screen: 'pos.checkout' }));
  git(CHANNEL, 'pull', '-q', '--rebase', 'origin', 'main');
  await send.click();
  await expect(tid(panel, 'mg-error')).toContainText('말풍선 2 — 낡았어요');
  await expect(tid(panel, 'mg-blocked')).toContainText('말풍선 2 — 낡았어요');
  await expect(send).toBeDisabled();
  await shot(page, '7-stale-1440');
  // 다시 그려 올렸는데 기준 시각이 빠졌다
  oke({ ...picked(b, 1), ...merged(id + '2', [[a, 1], [b, 1]], { at: null }) });
  await got(page);
  await expect(tid(panel, 'mg-blocked', 'base')).toContainText('기준 시각이 없어요');
  await expect(tid(panel, 'mg-merged')).toContainText('기준 화면 시각 없음');
  await expect(tid(panel, 'mg-error')).toHaveCount(0); // 앞 합본에서 난 오류는 남지 않는다
  await expect(send).toBeDisabled();
  expect(sentIds()).toEqual([]);
  // 하나가 거둬져 하나만 남으면 "서로 다른 부품"이라고 하지 않는다
  oke({}, [`proposals/${a}`]);
  await got(page);
  await expect(tid(panel, 'mg-clear')).toContainText('남은 시안이 하나라');
});

test('시안 위에 단 말풍선(글 · 사진만)이 합치기 창에 보이고, 보낸 묶음의 remarks 와 같다 · 합본 뒤에 단 말은 따로 보인다 (M3-1216-A)', async ({ page }) => {
  const a = newId(), said = newId(), pic = newId(), late = newId(), id = 'MG-20261216-0100-remarks';
  const LONG = '이건 좋은데 색은 파란색으로\n' + '글자도 조금 더 굵게 해 주세요. '.repeat(12) + '\n마지막 줄까지 그대로';
  const on = { targets: [{ app: 'pos', testid: 'cart-pay', proposal: { bubble: a, n: 1 } }] };
  oke({ ...bubble(a, '결제 버튼을 더 크게'), ...proposal(a, 1, '두 배로'), ...picked(a, 1),
    ...bubble(said, LONG, on), ...bubble(pic, '', { ...on, attachments: [{ name: '파랑.png', type: 'image/png', file: '1-파랑.png' }] }), [`bubbles/files/${pic}/1-파랑.png`]: '사진' });
  oke(merged(id, [[a, 1]])); // 합본은 두 말 뒤에 그렸다
  await open(page);
  await tid(page, 'mg-count').click();
  const panel = tid(page, 'mg-panel'), card = tid(panel, 'mg-item', a), send = tid(panel, 'mg-send');
  await expect(tid(card, 'mg-remark-count')).toHaveText('시안 위 말 2');
  await expect(tid(card, 'mg-remark')).toHaveCount(2);
  await expect(tid(card, 'mg-remark-text', said)).toHaveText(LONG); // 줄이지 않고 원문 그대로
  await expect(tid(card, 'mg-remark-file', pic)).toHaveText(['📎 파랑.png']);
  await expect(tid(card, 'mg-remark-late')).toHaveCount(0);
  await expect(tid(panel, 'mg-merged').locator('.mg-goes')).toContainText('시안 위에 단 말 2개');
  const more = tid(card, 'mg-remark-more', said);
  await expect(more).toHaveText('펼치기');
  await more.click();
  await expect(more).toHaveText('접기');
  expect(await fits(panel.locator('.mg-modal'))).toEqual([]);
  await shot(page, 'M3-1216-A-remarks-1440');
  await page.setViewportSize(narrow);
  expect(await fits(panel.locator('.mg-modal'))).toEqual([]);
  await card.scrollIntoViewIfNeeded();
  await shot(page, 'M3-1216-A-remarks-390');
  await page.setViewportSize(wide);

  // 합본을 그린 뒤에 단 말 — 서버가 막고, 창에도 "이 합본에 안 실림"으로 보인다
  oke(bubble(late, '아 그리고 테두리도', { ...on, at: new Date(Date.now() + 60_000).toISOString() }));
  await got(page);
  await expect(tid(card, 'mg-remark-count')).toHaveText('시안 위 말 3');
  await expect(tid(card, 'mg-remark-late', late)).toHaveText('합본 뒤에 단 말 — 이 합본에 안 실림');
  await expect(tid(card, 'mg-remark-late')).toHaveCount(1);
  await expect(tid(panel, 'mg-blocked', 'edited')).toContainText('시안 위에 말을 더했어요');
  await expect(send).toBeDisabled();
  await shot(page, 'M3-1216-A-late-1440');
  oke({}, [`bubbles/${late}.json`]);
  await got(page);
  await expect(tid(card, 'mg-remark')).toHaveCount(2);
  await expect(send).toBeEnabled();

  await send.click();
  await expect(tid(panel, 'mg-sent', id)).toContainText('보냄');
  const sent = JSON.parse(fs.readFileSync(path.join(CHANNEL, 'merges', id, 'sent.json'), 'utf8')).bubbles[0].remarks;
  expect(sent.map((r) => r.bubble).sort()).toEqual([said, pic].sort());
  for (const r of sent) { // 본 것 = 보낸 것
    if (r.text) await expect(tid(card, 'mg-remark-text', r.bubble)).toHaveText(r.text);
    else await expect(tid(card, 'mg-remark-text', r.bubble)).toHaveCount(0);
    await expect(tid(card, 'mg-remark-file', r.bubble)).toHaveText(r.attachments.map((x) => '📎 ' + x.name));
  }
});

test('시안 사진 (나란히 보기용)', async ({ page }) => {
  test.skip(!SHOTS, 'SHOT_DIR 를 줄 때만');
  const src = fs.readFileSync(MOCK, 'utf8');
  await page.setContent('<!doctype html><meta charset="utf-8">' + /<style>[\s\S]*?<\/style>/.exec(src)[0] + /<\/helmet>([\s\S]*?)<\/x-dc>/.exec(src)[1]);
  await shot(page, 'mock-Merge');
});
