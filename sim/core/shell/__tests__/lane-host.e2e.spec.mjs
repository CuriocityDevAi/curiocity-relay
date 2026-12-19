// M0-1219-C · U5 — 설정만으로 채팅 · 이벤트 레인이 셸에 나타난다. 가짜 앱 = fixtures/three-lanes (화면 1 + 채팅 1 + 이벤트 1).
// 진짜 serve.mjs 를 빈 포트 · 임시 폴더로 띄운다. 레인 이름 · 수는 설정에서 읽는다.
import { test, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CORE = path.resolve(HERE, '../..');
const APP = path.join(HERE, 'fixtures/three-lanes');
const config = JSON.parse(fs.readFileSync(path.join(APP, 'sim.config.json'), 'utf8'));
const lane = (kind) => config.apps.find((a) => (a.kind ?? 'web') === kind);
const [web, chat, events] = [lane('web'), lane('chat'), lane('events')];
const PHONE = '081234567890';

let dir, base, stopAll = [];
const feed = (id, items) => fs.writeFileSync(path.join(dir, 'out/feed', id + '.json'), JSON.stringify(items));
const freePort = () => new Promise((ok) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });
const say = (text, n = 0, from = chat.chat.participants[0].id) => ({ at: Date.UTC(2026, 11, 19, 3, 0, n), from, kind: 'text', text });
const hook = (status, n = 0) => ({ at: Date.UTC(2026, 11, 19, 3, 0, n), source: events.events.sources[0].name, name: 'order', body: { status, phone: PHONE } });

async function serve(appDir) {
  const port = await freePort();
  const p = spawn(process.execPath, [path.join(CORE, 'build/serve.mjs')], {
    env: { PATH: process.env.PATH, HOME: dir, SIM_APP_DIR: appDir, SIM_OUT: path.join(dir, 'out'), SIM_PORT: String(port), SIM_INBOX: path.join(dir, 'inbox'), SIM_STORE_DIR: path.join(dir, 'store'), SIM_CHANNEL: 'off' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = ''; for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { log += d; });
  stopAll.push(() => p.kill());
  const url = `http://127.0.0.1:${port}`;
  await expect.poll(() => fetch(url + '/sim-config.json').then((r) => r.status, () => log.slice(-400)), { timeout: 20_000 }).toBe(200);
  return url;
}
test.beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lane-host-'));
  fs.cpSync(path.join(CORE, 'shell'), path.join(dir, 'out/shell'), { recursive: true, filter: (s) => !/__tests__|node_modules/.test(s) });
  fs.cpSync(path.join(CORE, 'bridge'), path.join(dir, 'out'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'out/feed'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'out', web.id), { recursive: true });
  fs.writeFileSync(path.join(dir, 'out', web.id, 'index.html'), `<!doctype html><meta charset="utf-8"><head><script src="/bridge.js" data-app="${web.id}"></script></head><body><h1>가짜 화면</h1><button data-testid="go">주문</button><p>하나</p><p>둘</p></body>`);
  base = await serve(APP);
});
test.afterAll(() => { for (const f of stopAll) f(); fs.rmSync(dir, { recursive: true, force: true }); });

let errors;
const frame = (page, id) => page.locator(`section.frame[data-app="${id}"]`);
const note = (page, id, key) => frame(page, id).locator(`[data-testid-lane-note="${key}"]`);
const shot = (page, name) => (process.env.LANE_HOST_SHOT ? page.screenshot({ path: path.join(process.env.LANE_HOST_SHOT, name + '.png') }) : null);
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  feed(chat.id, [say('안녕하세요', 1), say(`제 번호는 ${PHONE}`, 2), say('확인했어요', 3, chat.chat.participants[1].id)]);
  feed(events.id, [hook('paid', 1)]);
  await page.goto(base + '/');
  await expect(frame(page, web.id)).toBeVisible();
});
test.afterEach(() => expect(errors).toEqual([]));

test('설정의 레인이 모두 · 설정 순서대로 · 이름과 함께 보이고 가로 스크롤이 없다', async ({ page }) => {
  for (const w of [1440, 1024]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.reload();
    for (const a of config.apps) {
      await expect(frame(page, a.id)).toBeVisible();
      await expect(frame(page, a.id).locator('.frame-head')).toContainText(a.label);
    }
    expect(await page.locator('section.frame').evaluateAll((xs) => xs.map((x) => x.dataset.app))).toEqual(config.apps.map((a) => a.id));
    await expect.poll(() => page.evaluate(() => Math.max(document.documentElement.scrollWidth - window.innerWidth, ...[...document.querySelectorAll('section.frame')].map((x) => Math.round(x.getBoundingClientRect().right - window.innerWidth))))).toBeLessThanOrEqual(0);
    await shot(page, 'three-lanes-' + w);
  }
  await expect(page.getByTestId('shell-config-badge')).toContainText(config.apps.map((a) => a.label).join(' + '));
});

test('채팅 · 이벤트 자료가 보이고 새로 온 것이 스스로 더해진다', async ({ page }) => {
  await expect(frame(page, chat.id).locator('[data-chat-row]')).toHaveCount(3);
  await expect(frame(page, events.id).locator('[data-events-row]')).toHaveCount(1);
  feed(chat.id, [say('a', 1), say('b', 2), say('c', 3), say('d', 4)]);
  feed(events.id, [hook('paid', 1), hook('ready', 2)]);
  await expect(frame(page, chat.id).locator('[data-chat-row]')).toHaveCount(4);
  await expect(frame(page, events.id).locator('[data-events-row]')).toHaveCount(2);
});

test('지도: lane 을 읽고 · 없으면 app · 둘이 다르면 lane', async ({ page }) => {
  const map = JSON.parse(fs.readFileSync(path.join(APP, 'build/action-map.json'), 'utf8'));
  const got = await page.evaluate(() => Object.fromEntries(window.__shell_state__.actionMap.screens.map((s) => [s.id, s.app])));
  expect(got).toEqual(Object.fromEntries(map.screens.map((s) => [s.id, s.lane ?? s.app])));
  await page.frameLocator(`#frame-${web.id}`).getByTestId('go').click();
  await expect.poll(() => page.evaluate(() => window.__shell_state__.steps.length)).toBe(1);
  expect(await page.evaluate(() => window.__shell_state__.unmappedCards.length), 'lane 으로 찾은 동작').toBe(0);
});

for (const target of [chat, events]) {
  test(`${target.kind} 레인: 말풍선을 [화면 전체]에 달면 레인이 낸 사진이 붙고 · 한 줄 고르기는 까닭이 보인다`, async ({ page }) => {
    const sent = [];
    page.on('request', (r) => { if (r.url().endsWith('/sim/bubble-shots')) sent.push(r.postDataJSON()); });
    const row = frame(page, target.id).locator('[data-chat-row],[data-events-row]').first();
    await row.click({ modifiers: ['Shift'] });
    await expect(note(page, target.id, 'pick')).toContainText(target.label);
    await frame(page, target.id).locator('.frame-scr-btn').click();
    const pop = page.locator('[data-testid-bubble-popover]');
    await expect(pop.locator('[data-testid-bubble-target]')).toContainText(target.label);
    await expect(pop.locator('[data-testid-bubble-unpickable]')).toContainText(target.label);
    await pop.locator('[data-testid-bubble-popover-input]').fill('이상해요');
    await shot(page, `bubble-${target.kind}`);
    await page.evaluate(() => window.saveBubble());
    await expect.poll(() => sent.length).toBe(1);
    expect(sent[0].dataUrl).toMatch(/^data:image\//);
    await expect.poll(() => page.evaluate(() => Object.keys(window.__shell_state__.bubbleShots).length)).toBe(1);
  });
}

test('단계 사진: 새 말이 온 레인은 자기 사진을 남기고 번호는 안 나간다', async ({ page }) => {
  await expect(frame(page, chat.id).locator('[data-chat-row]')).toHaveCount(3);
  await page.frameLocator(`#frame-${web.id}`).getByTestId('go').click();
  for (const a of [chat, events]) await expect.poll(() => page.evaluate((k) => window.__shell_state__.stepShots[k]?.slice(0, 14) ?? null, '1:' + a.id)).toBe('data:image/png');
  const said = await page.evaluate((ids) => ids.map((id) => JSON.stringify(frameRefs[id].host.lane.snapshot(1))), [chat.id, events.id]);
  for (const s of said) expect(s).not.toContain(PHONE);
  expect(said[0]).toContain('•••');
});

test('[새 길 시작]: 앞 길의 줄은 숨기고 그 수를 적는다 · 새로 온 것만 보인다 · 새로고침해도 그대로', async ({ page }) => {
  const rows = frame(page, chat.id).locator('[data-chat-row]');
  await expect(rows).toHaveCount(3);
  await page.evaluate(() => window.resetApp('새 길 시작'));
  await expect(rows).toHaveCount(0);
  await expect(note(page, chat.id, 'past')).toContainText('3줄');
  const now = JSON.parse(fs.readFileSync(path.join(dir, 'out/feed', chat.id + '.json'), 'utf8'));
  feed(chat.id, [...now, say('새 길의 말', 9)]);
  await expect(rows).toHaveCount(1);
  await page.reload();
  await expect(rows).toHaveCount(1);
  feed(chat.id, [say('비운 뒤 첫 말', 10)]);
  await expect(rows).toContainText('비운 뒤 첫 말');
  await expect(note(page, chat.id, 'past')).toHaveCount(0);
});

// M3-1219-H 리뷰의 재현: 걷는 동안 대화 3줄 → 5줄 · 타임라인 ● → 말풍선 줄 클릭 → 1단계. 단계 값은 넣지 않고 정말 걸어서 만든다.
test('앞 단계로 이동: 대화는 그때 줄만 · 되돌리기가 없는 레인은 까닭 · 새로 걸으면 지금으로', async ({ page }) => {
  const rows = (a) => frame(page, a.id).locator('[data-chat-row],[data-events-row]');
  const go = () => page.frameLocator(`#frame-${web.id}`).getByTestId('go').click();
  const steps = () => page.evaluate(() => window.__shell_state__.steps.length);
  const talk = [say('하나', 1), say('둘', 2), say('셋', 3)];
  await expect(rows(chat)).toHaveCount(3);
  await go();
  await expect.poll(steps).toBe(1);
  await frame(page, chat.id).locator('.frame-scr-btn').click();
  await page.locator('[data-testid-bubble-popover-input]').fill('1단계에서 이상해요');
  await page.evaluate(() => window.saveBubble());
  await go();
  await expect.poll(steps).toBe(2);
  const now = JSON.parse(fs.readFileSync(path.join(dir, 'out/feed', chat.id + '.json'), 'utf8'));
  feed(chat.id, [...now, ...talk.slice(0, 2)]);
  feed(events.id, [hook('paid', 1), hook('ready', 2)]);
  await expect(rows(chat)).toHaveCount(5);
  await expect(rows(events)).toHaveCount(2);

  await page.locator('[data-testid-timeline-bubble="1"]').click();
  await page.locator('[data-testid-bubble^="bubble-"]').first().click({ position: { x: 8, y: 8 } });
  await expect.poll(() => page.evaluate(() => window.__shell_state__.currentStep)).toBe(1);
  await expect(rows(chat)).toHaveCount(3);
  await expect(note(page, chat.id, 'back')).toContainText('1단계');
  await expect(note(page, chat.id, 'back')).toContainText('2줄');
  await expect(rows(events)).toHaveCount(2);
  await expect(note(page, events.id, 'back')).toContainText('되돌리지 못해요');
  await shot(page, 'jump-back');

  await go();
  await expect.poll(steps).toBe(3);
  await expect(rows(chat)).toHaveCount(5);
  for (const a of [chat, events]) await expect(note(page, a.id, 'back')).toHaveCount(0);
});

test('안 되는 것은 까닭 한 줄: 자료 끊김 · 설정 틀림 · 없는 종류 · feed 없음 — 다른 레인은 멀쩡하다', async ({ page }) => {
  fs.rmSync(path.join(dir, 'out/feed', events.id + '.json'));
  await expect(note(page, events.id, 'feed')).toContainText('자료를 못 받았어요');
  await expect(frame(page, chat.id).locator('[data-chat-row]')).toHaveCount(3);

  const bad = path.join(dir, 'bad-app');
  fs.mkdirSync(bad, { recursive: true });
  fs.writeFileSync(path.join(bad, 'sim.config.json'), JSON.stringify({ ...config, apps: [web, { ...chat, chat: {} }, { ...events, feed: undefined }, { id: 'phone', label: '폰 앱', kind: 'native' }] }));
  await page.goto((await serve(bad)) + '/');
  await expect(note(page, chat.id, 'config')).toContainText('participants');
  await expect(note(page, events.id, 'feed')).toContainText('feed');
  await expect(note(page, 'phone', 'kind')).toContainText('native');
  await expect(frame(page, web.id)).toBeVisible();
  await page.waitForTimeout(6500); // 연결 대기 안내(6초)가 웹 아닌 칸을 덮지 않는다
  await expect(page.locator('.frame-status-overlay')).toHaveCount(0);
});
