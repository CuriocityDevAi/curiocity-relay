// M1-1219-AY — 칸이 많을 때의 배치: 칸은 제 크기를 지키고 다음 줄로 넘어간다 · 순서 바꾸기 · 기억 · [처음대로].
// 칸 1 · 2 · 3 · 5개 설정을 여기서 만들어 진짜 serve.mjs 를 빈 포트 · 임시 폴더로 띄운다. 칸 이름 · 수는 설정에서 읽는다.
import { test, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CORE = path.resolve(HERE, '../..');
const talk = JSON.parse(fs.readFileSync(path.join(HERE, 'fixtures/three-lanes/sim.config.json'), 'utf8')).apps.find((a) => a.kind === 'chat');
const web = (id, label, w, h, frameDefault, presets) => ({ id, label, size: { w, h }, frameDefault, ...(presets ? { presets } : {}) });
const APPS = [
  web('one', '넓은 화면', 1194, 834, { w: 820, h: 610 }),
  web('two', '폰 화면', 390, 844, { w: 320, h: 600 }, [{ name: '폰', w: 390, h: 844 }, { name: '큰 폰', w: 430, h: 932 }]),
  { ...talk, feed: '/feed/talk.json' },
  web('four', '작은 화면', 480, 400, { w: 400, h: 380 }),
  web('five', '관리 화면', 1280, 800, { w: 640, h: 440 }),
];
const COUNTS = [1, 2, 3, 5];
const WIDTHS = [1728, 1440, 1024, 768, 390];

let dir; const bases = {}, stopAll = [];
const freePort = () => new Promise((ok) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });
// M1-1219-BR: 큰 칸 둘(구성의 layout.big 이 단 big) — 설정 차례가 곧 칸 차례다.
const BIG = [{ ...APPS[0], big: true }, { ...APPS[1], big: true }, APPS[3], APPS[2], APPS[4]];
async function serve(n, apps = APPS.slice(0, n)) {
  const appDir = path.join(dir, 'app' + n), port = await freePort();
  fs.mkdirSync(path.join(appDir, 'build'), { recursive: true });
  fs.writeFileSync(path.join(appDir, 'sim.config.json'), JSON.stringify({ id: 'lanes-' + n, title: `칸 ${n}개`, apps, paths: [{ id: 'p1', title: '시험 길' }], intercept: [] }));
  fs.writeFileSync(path.join(appDir, 'build/action-map.json'), JSON.stringify({ screens: apps.map((a) => ({ id: 's-' + a.id, app: a.id, name: a.label + ' 첫 화면', actions: [{ id: 'go', label: '누르기', testids: ['go'] }] })) }));
  const p = spawn(process.execPath, [path.join(CORE, 'build/serve.mjs')], {
    env: { PATH: process.env.PATH, HOME: dir, SIM_APP_DIR: appDir, SIM_OUT: path.join(dir, 'out'), SIM_PORT: String(port), SIM_INBOX: path.join(dir, 'inbox' + n), SIM_STORE_DIR: path.join(dir, 'store' + n), SIM_CHANNEL: 'off' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = ''; for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { log += d; });
  stopAll.push(() => p.kill());
  bases[n] = `http://127.0.0.1:${port}`;
  await expect.poll(() => fetch(bases[n] + '/sim-config.json').then((r) => r.status, () => log.slice(-400)), { timeout: 20_000 }).toBe(200);
}
test.beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lane-wrap-'));
  fs.cpSync(path.join(CORE, 'shell'), path.join(dir, 'out/shell'), { recursive: true, filter: (s) => !/__tests__|node_modules/.test(s) });
  fs.cpSync(path.join(CORE, 'bridge'), path.join(dir, 'out'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'out/feed'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'out/feed/talk.json'), JSON.stringify([{ at: Date.UTC(2026, 11, 20, 3), from: talk.chat.participants[0].id, kind: 'text', text: '안녕하세요' }]));
  for (const a of APPS.filter((x) => !x.kind)) {
    fs.mkdirSync(path.join(dir, 'out', a.id), { recursive: true });
    fs.writeFileSync(path.join(dir, 'out', a.id, 'index.html'), `<!doctype html><meta charset="utf-8"><head><script src="/bridge.js" data-app="${a.id}"></script></head><body style="font:24px sans-serif"><h1>${a.label}</h1><button data-testid="go">누르기</button><input aria-label="칸"><p>하나</p></body>`);
  }
  for (const n of COUNTS) await serve(n);
  await serve('big', BIG);
});
test.afterAll(() => { for (const f of stopAll) f(); fs.rmSync(dir, { recursive: true, force: true }); });

let errors;
test.beforeEach(({ page }) => { errors = []; page.on('pageerror', (e) => errors.push(e.message)); });
test.afterEach(() => expect(errors).toEqual([]));

const frame = (page, id) => page.locator(`section.frame[data-app="${id}"]`);
const shot = (page, name, info) => (process.env.LANE_HOST_SHOT && info.project.name === 'chromium' ? page.screenshot({ path: path.join(process.env.LANE_HOST_SHOT, name + '.png'), fullPage: true }) : null);
async function open(page, n, w = 1440) {
  const apps = n === 'big' ? BIG : APPS.slice(0, n);
  await page.setViewportSize({ width: w, height: 1000 });
  await page.goto(bases[n] + '/');
  await expect(page.locator('section.frame')).toHaveCount(apps.length);
  for (const a of apps.filter((x) => !x.kind)) await expect(page.frameLocator(`#frame-${a.id}`).locator('h1')).toHaveText(a.label);
  await page.waitForTimeout(400); // app.js 가 300ms 뒤 한 번 더 맞춘다
}
// 눈에 보이는 차례 (윗줄부터 · 왼쪽부터) 와 저마다의 자리.
const boxes = (page) => page.locator('section.frame').evaluateAll((xs) => xs.map((x) => { const r = x.getBoundingClientRect(); return { id: x.dataset.app, x: r.x, y: r.y + scrollY, w: x.clientWidth, h: x.clientHeight, right: r.right }; }).sort((a, b) => a.y - b.y || a.x - b.x));
const ids = async (page) => (await boxes(page)).map((b) => b.id);
const rows = async (page) => Object.values(Object.groupBy(await boxes(page), (b) => b.y)).map((r) => r.map((b) => b.id));
// 폰 폭에서는 타임라인 머리의 단추 줄이 칸 수와 상관없이 넘친다(칸 1개도 587) — 거기서는 칸만 본다.
const sideways = (page) => page.evaluate(() => Math.max(innerWidth < 768 ? 0 : document.documentElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('section.frame')].map((x) => Math.round(x.getBoundingClientRect().right - innerWidth))));
const FIVE = APPS.map((a) => a.id);

for (const n of COUNTS) {
  test(`칸 ${n}개: 다 보이고 가로 스크롤이 없다`, async ({ page }, info) => {
    // 칸 둘 · 셋은 좁은 창에서 지금도 넘친다(최소 폭 300 · 줄을 안 바꿈) — 이 일감이 바꾸지 않는다.
    for (const w of WIDTHS.filter((x) => n > 3 || x >= 1024)) {
      await open(page, n, w);
      for (const a of APPS.slice(0, n)) {
        const box = await frame(page, a.id).boundingBox();
        expect(box.width, `${a.id} @${w}`).toBeGreaterThanOrEqual(300);
        expect(box.height, `${a.id} @${w}`).toBeGreaterThanOrEqual(300);
      }
      expect(await sideways(page), `창 ${w}`).toBeLessThanOrEqual(0);
      expect(await ids(page)).toEqual(FIVE.slice(0, n));
      await shot(page, `lanes-${n}-${w}`, info);
    }
  });
}

test('칸 셋 이하는 그대로: 한 줄 · 옮기는 단추와 [처음대로] 없음', async ({ page }) => {
  for (const n of COUNTS.filter((x) => x <= 3)) {
    await open(page, n);
    expect((await rows(page)).length).toBe(1);
    await expect(page.locator('[data-lane-move],[data-testid-lanes-reset]')).toHaveCount(0);
  }
});

test('칸 다섯: 줄지 않고 설정이 정한 크기로 선다 · 창이 넓으면 한 줄에 더 들어간다', async ({ page }) => {
  await open(page, 5, 1728);
  for (const b of await boxes(page)) expect({ w: b.w, h: b.h }).toEqual(APPS.find((a) => a.id === b.id).frameDefault);
  const wide = (await rows(page)).length;
  await open(page, 5, 1024);
  expect((await rows(page)).length).toBeGreaterThan(wide);
});

test('큰 칸(설정 big): 맨 앞 · 넓은 창에서는 첫 줄을 둘이 채우고 제 크기보다 크다 · 나머지는 제 크기 · 가로 스크롤 0 · [처음대로] 도 그 크기', async ({ page }, info) => {
  for (const w of WIDTHS.filter((x) => x >= 1024)) {
    await open(page, 'big', w);
    const all = await boxes(page), big = BIG.filter((a) => a.big).map((a) => a.id);
    const room = await page.evaluate(() => document.querySelector('.frames').clientWidth);
    const fits = BIG.filter((a) => a.big).reduce((n, a) => n + a.frameDefault.w + 2 + 12, 0) <= room; // 큰 칸들의 제 크기가 한 줄에 들어가는 창
    expect(all.map((b) => b.id), `창 ${w}`).toEqual(BIG.map((a) => a.id));
    if (fits) expect((await rows(page))[0], `창 ${w}`).toEqual(big);
    for (const a of BIG) {
      const b = all.find((x) => x.id === a.id);
      if (a.big) expect(b.w, `${a.id} @${w}`)[fits ? 'toBeGreaterThan' : 'toBeGreaterThanOrEqual'](a.frameDefault.w); // 좁은 창: 줄이지 않고 제 크기 · 맨 앞
      else expect({ w: b.w, h: b.h }, `${a.id} @${w}`).toEqual(a.frameDefault);
    }
    expect(await sideways(page), `창 ${w}`).toBeLessThanOrEqual(0);
    await shot(page, `lanes-big-${w}`, info);
  }
  const first = (await boxes(page)).map(({ id, w, h }) => ({ id, w, h }));
  await grow(page, BIG[0].id, -80);
  await page.locator('[data-testid-lanes-reset]').click();
  expect((await boxes(page)).map(({ id, w, h }) => ({ id, w, h }))).toEqual(first);
});

async function grow(page, id, dx, dy = 0) {
  const handle = frame(page, id).locator('.resize-handle');
  await handle.scrollIntoViewIfNeeded();
  const b = await handle.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
  await page.mouse.move(x, y); await page.mouse.down();
  await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 5 }); await page.mouse.move(x + dx, y + dy, { steps: 5 });
  await page.mouse.up();
}
test('칸을 390 넘게 키우면 줄이 바뀌고, 줄이면 다시 올라온다 · 크기를 기억한다', async ({ page }, info) => {
  await open(page, 5);
  const before = await rows(page), id = before[0].at(-1);
  expect(before[0].length).toBeGreaterThan(1);
  const old = (await boxes(page)).find((b) => b.id === id).w;
  await grow(page, id, 260);
  const grown = (await boxes(page)).find((b) => b.id === id);
  expect(grown.w).toBeGreaterThanOrEqual(390);
  expect(Math.abs(grown.w - old - 260)).toBeLessThanOrEqual(1);
  expect((await rows(page))[0]).not.toContain(id);
  expect(await sideways(page)).toBeLessThanOrEqual(0);
  await shot(page, 'lanes-5-grown', info);
  await open(page, 5);
  expect((await boxes(page)).find((b) => b.id === id).w).toBe(grown.w);
  await grow(page, id, -260);
  expect(await rows(page)).toEqual(before);
});

test('머리줄을 끌어 다른 칸에 놓으면 둘의 자리가 바뀐다 · 놓일 자리가 보인다 · 안의 화면은 다시 뜨지 않는다 · 기억한다', async ({ page }, info) => {
  await open(page, 5);
  const [a, b] = [FIVE[0], FIVE[3]];
  await page.frameLocator(`#frame-${a}`).locator('input').fill('쓰던 글');
  const loads = await page.evaluate(() => ({ ...window.__sim_iframe_loads__ }));
  await page.setViewportSize({ width: 1440, height: 1900 });
  const start = async () => {
    const from = await frame(page, a).locator('.frame-head').boundingBox(), to = await frame(page, b).boundingBox();
    await page.mouse.move(from.x + from.width / 2, from.y + 4); await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
  };
  await start();
  await expect(page.locator('.lane-drop')).toHaveCount(1);
  await expect(frame(page, b)).toHaveClass(/lane-drop/);
  await shot(page, 'lanes-5-drag', info);
  await page.keyboard.press('Escape'); await page.mouse.up();
  expect(await ids(page), 'Esc 는 그만두기').toEqual(FIVE);
  await start(); await page.mouse.up();
  const want = FIVE.map((id) => (id === a ? b : id === b ? a : id));
  expect(await ids(page)).toEqual(want);
  await expect(page.locator('.lane-drop,.lane-moving,.lanes-busy')).toHaveCount(0);
  await expect(page.frameLocator(`#frame-${a}`).locator('input')).toHaveValue('쓰던 글');
  expect(await page.evaluate(() => ({ ...window.__sim_iframe_loads__ }))).toEqual(loads);
  await shot(page, 'lanes-5-swapped', info);
  await open(page, 5);
  expect(await ids(page)).toEqual(want);
});

test('[←] [→] 단추는 키보드로도 되고 끝에서는 멈춘다 · [처음대로] 가 순서와 크기를 되돌린다', async ({ page }) => {
  await open(page, 5);
  const first = await boxes(page), id = FIVE[1];
  const btn = (by) => frame(page, id).locator(`[data-lane-move="${by}"]`);
  await btn(-1).focus(); await page.keyboard.press('Enter');
  expect((await ids(page)).slice(0, 2)).toEqual([id, FIVE[0]]);
  await expect(btn(-1)).toBeFocused();
  await expect(btn(-1)).toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('Enter');
  expect((await ids(page))[0]).toBe(id);
  await btn(1).click(); await btn(1).click();
  expect((await ids(page))[2]).toBe(id);
  await frame(page, id).locator('.frame-preset-sel').selectOption('1');
  await open(page, 5);
  await expect(frame(page, id).locator('.frame-preset-sel')).toHaveValue('1');
  await page.locator('[data-testid-lanes-reset]').click();
  expect(await boxes(page)).toEqual(first);
  await expect(frame(page, id).locator('.frame-preset-sel')).toHaveValue('0');
  await open(page, 5);
  expect(await boxes(page)).toEqual(first);
});

// ── 얇은 타임라인 (M0-1219-BH) ── 칸이 넷 이상이면 칸마다 한 줄(28px) · 누른 칸만 펼친다.
const WEB = APPS.filter((a) => !a.kind).map((a) => a.id);
const line = (page, id) => page.locator(`.tl-lane[data-lane-app="${id}"]`);
const fold = (page, id) => page.locator(`[data-testid-tl-lane-toggle="${id}"]`);
const press = async (page, id) => { const n = await page.evaluate(() => state.steps.length); await page.frameLocator(`#frame-${id}`).locator('[data-testid="go"]').click(); await expect.poll(() => page.evaluate(() => state.steps.length)).toBe(n + 1); };

test('타임라인: 칸 셋 이하는 그대로(접는 단추 없음) · 다섯은 한 줄 28 안팎', async ({ page }, info) => {
  for (const n of COUNTS) {
    await open(page, n, 1728);
    const hs = await page.locator('.tl-lane').evaluateAll((xs) => xs.map((x) => x.getBoundingClientRect().height));
    expect(hs.length).toBe(n);
    await expect(page.locator('[data-testid-tl-lane-toggle]')).toHaveCount(n > 3 ? n : 0);
    for (const x of hs) if (n > 3) expect(Math.abs(x - 28)).toBeLessThanOrEqual(2); else expect(x).toBe(104);
  }
  await shot(page, 'thin-5-start', info);
});

test('타임라인: 접힌 줄에 화면 이름 · 걸음 수 · 지금 칸이 보인다 · 누르면 그 칸만 펼치고 기억한다 · 키보드로도', async ({ page }, info) => {
  await open(page, 5, 1728);
  const [a, b] = WEB;
  await press(page, a); await press(page, a); await press(page, b);
  for (const [id, n] of [[a, 2], [b, 1]]) {
    await expect(line(page, id).locator('[data-testid-tl-thin-screen]')).toHaveText(APPS.find((x) => x.id === id).label + ' 첫 화면');
    await expect(line(page, id).locator('[data-testid-tl-thin-steps]')).toHaveText(n + '걸음');
  }
  await expect(page.locator('[data-lane-now]')).toHaveAttribute('data-testid-tl-lane-toggle', b);
  await shot(page, 'thin-5-walked', info);
  await fold(page, a).click();
  await expect(fold(page, a)).toHaveAttribute('aria-expanded', 'true');
  await expect(line(page, a).locator('.tl-box-step')).toHaveCount(2);
  await expect(page.locator('.tl-lane-thin')).toHaveCount(4);
  await shot(page, 'thin-5-open', info);
  await fold(page, b).focus(); await page.keyboard.press('Enter');
  await expect(line(page, b).locator('.tl-box-step')).toHaveCount(1);
  await expect(fold(page, b)).toBeFocused();
  await page.keyboard.press('Space');
  await expect(fold(page, b)).toHaveAttribute('aria-expanded', 'false');
  await expect(fold(page, b)).toBeFocused();
  await open(page, 5, 1728);
  await expect(page.locator('[data-testid-tl-lane-toggle][aria-expanded="true"]')).toHaveCount(1);
  await expect(fold(page, a)).toHaveAttribute('aria-expanded', 'true');
});

test('타임라인: 접힌 채로 말풍선 · [버리기] · [통과로 종료] 를 쓴다 · 고른 뒤 접어도 말풍선 창은 그 줄에 붙는다', async ({ page }) => {
  await open(page, 5, 1728);
  const a = WEB[0];
  await press(page, a);
  await frame(page, a).getByRole('button', { name: '화면 전체' }).click();
  await page.locator('#draft-popover').fill('접힌 채로 단 말풍선');
  await page.locator('[data-testid-bubble-popover-save]').click();
  await expect.poll(() => page.evaluate(() => state.bubbles.length)).toBe(1);
  page.once('dialog', (d) => d.accept());
  await page.locator('[data-testid-reset-path]').click();
  await expect.poll(() => page.evaluate(() => state.steps.length + state.bubbles.length)).toBe(0);
  await expect(line(page, a).locator('[data-testid-tl-thin-steps]')).toHaveText('0걸음');
  await page.waitForTimeout(500);
  await press(page, a);
  await fold(page, a).click();
  await line(page, a).locator('.tl-box-head').click({ modifiers: ['Shift'] });
  await expect(page.locator('#draft-popover')).toBeVisible();
  await page.evaluate((id) => toggleTimelineLane(id), a);
  await expect(line(page, a).locator('[data-tl-key]')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('#draft-popover')).toHaveCount(0);
  await page.locator('[data-testid-end-path]').click();
  await expect(page.locator('[data-testid-timeline-history]')).toHaveCount(1);
  await expect(page.locator('.tl-lane-thin')).toHaveCount(5);
});

test('타임라인: 걸음 150개 — 접힌 채 다시 그리기가 모두 펼친 때보다 느리지 않다 · 한 줄 높이 그대로', async ({ page }, info) => {
  await open(page, 5, 1728);
  await press(page, WEB[0]);
  const t = await page.evaluate((web) => {
    const one = state.steps[0];
    for (let n = 2; n <= 150; n++) { const app = web[n % web.length]; state.steps.push({ ...one, n, app, screen: 's-' + app }); }
    const time = () => { const xs = []; for (let i = 0; i < 15; i++) { const t0 = performance.now(); renderTimelineOnly(); document.body.offsetHeight; xs.push(performance.now() - t0); } return xs.sort((a, b) => a - b)[7]; };
    const thin = time();
    const h = [...document.querySelectorAll('.tl-lane')].map((x) => x.offsetHeight);
    for (const id of state.appIds) toggleTimelineLane(id);
    return { thin, open: time(), h };
  }, WEB);
  console.log(`150걸음 다시 그리기 (${info.project.name}) 접힘 ${t.thin.toFixed(1)}ms · 펼침 ${t.open.toFixed(1)}ms`);
  expect(t.h).toEqual([28, 28, 28, 28, 28]);
  expect(t.thin).toBeLessThanOrEqual(t.open + 2);
});
