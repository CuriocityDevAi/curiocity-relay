// M0-1219-CD — 누른 순간의 사진: 직접 연 화면에서는 안 찍고, 셸 안에서는 누르기 전 모습을 앱이 반응한 뒤에 그린다.
// 실행: npx playwright test -c sim/core/bridge/__tests__/bridge.playwright.config.mjs   (서버 없음 — 주소는 시험이 지어내 답한다)
import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const AT = 'http://127.0.0.1:9/', ANSWER_MS = 900;
// 앱: 누르면 서버에 묻고, 답이 오면 글자를 바꾼다. 사진 도구를 감싸 언제 무엇을 그렸는지 적는다.
const APP = `<!doctype html><html><head><meta charset="utf-8"><script src="/lib.js"></script><script>
  window.log = [];
  const real = htmlToImage.toJpeg;
  htmlToImage.toJpeg = (node, o) => { log.push({ what: 'draw', at: performance.now(), text: node.querySelector('#say').textContent }); return real(node, o); };
  addEventListener('pointerdown', () => log.push({ what: 'press', at: performance.now() }), true);
</script><script src="/bridge.js" data-app="lane-x"></script></head><body><p id="say">처음</p>
<button data-testid="ask" onclick="fetch('/answer').then(() => { say.textContent = '바뀜'; log.push({ what: 'answer', at: performance.now() }); })">묻기</button>
<button data-testid="add" onclick="say.textContent += '+'">더하기</button></body></html>`;
const SHELL = '<!doctype html><script>window.got = []; addEventListener("message", (e) => got.push(e.data));</script><iframe id="f" src="/app" style="width:390px;height:600px"></iframe>';

const open = async (page, path) => {
  const saved = [];
  await page.route(`${AT}**`, async (route) => {
    const p = new URL(route.request().url()).pathname;
    if (p === '/captures') { saved.push(route.request().postDataJSON()); return route.fulfill({ json: { ok: true, captureUrl: `/captures/${saved.length}.jpg` } }); }
    if (p === '/answer') { await new Promise((ok) => setTimeout(ok, ANSWER_MS)); return route.fulfill({ body: 'ok' }); }
    const [type, body] = { '/lib.js': ['text/javascript', read('vendor/html-to-image.js')], '/bridge.js': ['text/javascript', read('bridge.js')], '/app': ['text/html', APP], '/shell': ['text/html', SHELL] }[p] ?? ['text/plain', ''];
    return route.fulfill({ contentType: `${type}; charset=utf-8`, body });
  });
  await page.goto(AT + path);
  const app = path === 'app' ? page.mainFrame() : await (await page.waitForSelector('#f')).contentFrame();
  await app.waitForSelector('[data-testid=ask]');
  return { app, saved, log: () => app.evaluate(() => window.log), got: (type) => page.evaluate((t) => window.got.filter((m) => m?.type === t), type) };
};

test('앱 주소를 직접 열면 눌러도 사진을 찍지 않는다', async ({ page }) => {
  const { app, saved, log } = await open(page, 'app');
  await app.click('[data-testid=ask]');
  await expect(app.locator('#say')).toHaveText('바뀜');
  await page.waitForTimeout(2500);
  expect((await log()).map((x) => x.what)).toEqual(['press', 'answer']);
  expect(saved).toEqual([]);
});

test('셸 안: 자리는 바로 알리고, 사진은 답이 온 뒤에 누르기 전 모습으로 그린다', async ({ page }) => {
  const { app, saved, log, got } = await open(page, 'shell');
  await app.click('[data-testid=ask]');
  await expect.poll(async () => (await got('sim:capture')).map((m) => m.testid)).toEqual(['ask']); // 칸 → 셸 말은 조금 늦게 닿는다
  await expect.poll(async () => (await got('sim:ui')).map((m) => m.kind)).toEqual(['click']);
  expect((await log()).map((x) => x.what)).not.toContain('draw'); // 자리를 알린 때에는 아직 안 그렸다
  await expect.poll(async () => (await got('sim:capture-img')).map((m) => m.captureUrl), { timeout: 15_000 }).toEqual(['/captures/1.jpg']);
  const seen = await log();
  expect(seen.map((x) => x.what)).toEqual(['press', 'answer', 'draw']);
  expect(seen[2].text).toBe('처음');
  expect(saved[0].testid).toBe('ask');
  expect(saved[0].dataUrl).toMatch(/^data:image\/jpeg;base64,.{500}/);
  expect(await app.locator('[data-testid=ask]').count()).toBe(1); // 복제본이 남지 않는다
});

test('셸 안: 잇달아 눌러도 누를 때는 안 그리고, 뒤에 한 장씩 모두 남는다', async ({ page }) => {
  const { app, saved, log } = await open(page, 'shell');
  for (let i = 0; i < 3; i++) await app.click('[data-testid=add]');
  await expect.poll(() => saved.length, { timeout: 15_000 }).toBe(3);
  const seen = await log();
  expect(seen.map((x) => x.what)).toEqual(['press', 'press', 'press', 'draw', 'draw', 'draw']);
  expect(seen.slice(3).map((x) => x.text)).toEqual(['처음', '처음+', '처음++']);
});

test('셸 안: 쉬지 않고 바뀌는 화면도 상한 뒤에는 찍힌다', async ({ page }) => {
  const { app, saved } = await open(page, 'shell');
  await app.evaluate(() => { setInterval(() => { document.body.dataset.tick = String(performance.now()); }, 50); });
  await app.click('[data-testid=add]');
  await expect.poll(() => saved.length, { timeout: 15_000 }).toBe(1);
});

test('셸 안: Shift+클릭은 고르기이고, 말풍선 사진은 미루지 않고 바로 온다', async ({ page }) => {
  const { app, saved, log, got } = await open(page, 'shell');
  await app.click('[data-testid=add]', { modifiers: ['Shift'] });
  await expect.poll(async () => (await got('sim:select')).length).toBeGreaterThan(0);
  await expect(app.locator('#say')).toHaveText('처음');
  await page.evaluate(() => document.querySelector('#f').contentWindow.postMessage({ type: 'sim:request-shot', bubbleId: 'b1' }, '*'));
  await expect.poll(async () => (await got('sim:bubble-shot')).map((m) => [m.bubbleId, /^data:image\/jpeg/.test(m.dataUrl)]), { timeout: 10_000 }).toEqual([['b1', true]]);
  expect((await log()).filter((x) => x.what === 'draw')).toHaveLength(1);
  expect(saved).toEqual([]);
});
