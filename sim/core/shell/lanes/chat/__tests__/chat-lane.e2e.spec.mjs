// M2-1217-AR · U9 · 대화 레인 작은 e2e.
// careagent.example.json 의 레인 설정 + 가짜 말 목록(fixtures/three-party.messages.json)을 시험 화면에 띄워
// 3명 말 순서 · 넘김 구분선 · 보기 2개 · 가로 스크롤 0 · 사진 함수(png + 글)를 본다.
// 라벨 · 참가자 · 레인 목록은 전부 설정에서 읽는다(문자열 박지 않음). 상시 서버 대신 빈 포트에 정적 서버를 띄운다.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../../../../..');
const CONFIG = '/docs/plans/sim-contract-v3/careagent.example.json';
const MESSAGES = '/sim/core/shell/lanes/chat/__tests__/fixtures/three-party.messages.json';
const HARNESS = '/sim/core/shell/lanes/chat/__tests__/fixtures/harness.html';
const TYPES = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json' };
const SHOT = process.env.CHAT_LANE_SHOT; // 주면 화면 사진을 여기에 남긴다(PR 첨부용)

const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, CONFIG), 'utf8'));
const { messages } = JSON.parse(fs.readFileSync(path.join(ROOT, MESSAGES), 'utf8'));
const lanes = cfg.manifest.lanes;
const chat = lanes.find((l) => l.kind === 'chat');
const label = Object.fromEntries(chat.chat.participants.map((p) => [p.id, p.label]));

let server;
let base;
test.beforeAll(async () => {
  server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    const f = path.join(ROOT, decodeURIComponent(u.pathname));
    if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.afterAll(() => server?.close());

async function open(page) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${base}${HARNESS}?config=${encodeURIComponent(CONFIG)}&messages=${encodeURIComponent(MESSAGES)}`);
  await page.waitForFunction(() => window.__ready === true);
}

test('대화 레인 · 3명 말 순서 · 넘김 구분선 · 보기 · 가로 스크롤 0 · 사진', async ({ page }) => {
  await open(page);

  // 설정의 모든 레인이 화면에 있고 라벨이 설정대로
  for (const l of lanes) {
    const box = page.locator(`[data-lane-id="${l.id}"]`);
    await expect(box).toBeVisible();
    await expect(box.locator('h2')).toHaveText(l.label);
  }

  const lane = page.locator(`[data-chat-lane="${chat.id}"]`);
  const rows = lane.locator('[data-chat-row]');
  const bubbles = messages.filter((m) => m.kind !== 'handoff');
  await expect(rows).toHaveCount(bubbles.length);
  // 3명 말이 들어온 순서대로 · 라벨은 설정에서
  const order = await rows.evaluateAll((ns) => ns.map((n) => n.dataset.from));
  expect(order).toEqual(bubbles.map((m) => m.from));
  expect(new Set(order).size).toBe(3);
  for (const m of bubbles) await expect(lane.locator(`[data-chat-row][data-from="${m.from}"]`).first()).toContainText(label[m.from]);

  // 넘김 구분선 한 줄 · 넘김 앞뒤 순서
  const div = lane.locator('[data-chat-divider]');
  await expect(div).toHaveCount(1);
  const h = messages.find((m) => m.kind === 'handoff');
  await expect(div).toContainText(`${label[h.from]} → ${label[[].concat(h.to)[0]]}`);
  const seq = await lane.locator('[data-chat-row],[data-chat-divider]').evaluateAll((ns) => ns.map((n) => (n.dataset.chatDivider ? 'divider' : n.dataset.from)));
  expect(seq.indexOf('divider')).toBe(messages.indexOf(h));

  // 가로 스크롤 0 — 페이지 · 레인 상자 전부
  const over = await page.evaluate(() => {
    const bad = [];
    if (document.documentElement.scrollWidth > document.documentElement.clientWidth) bad.push('page');
    for (const n of document.querySelectorAll('[data-lane-id], .sim-chat, .sim-chat-list, .sim-chat-row')) {
      if (n.scrollWidth > n.clientWidth + 1) bad.push(n.dataset.laneId || n.className);
    }
    return bad;
  });
  expect(over).toEqual([]);

  if (SHOT) await page.screenshot({ path: SHOT, fullPage: true });

  // 보기 2개 — 고르면 그 사람이 보내거나 받은 말만
  for (const v of chat.chat.views) {
    await lane.locator(`[data-chat-view="${v.id}"]`).click();
    await expect(lane.locator(`[data-chat-view="${v.id}"]`)).toHaveAttribute('aria-pressed', 'true');
    const see = messages.filter((m) => m.kind !== 'handoff' && (m.from === v.as || [].concat(m.to ?? []).length === 0 || [].concat(m.to).includes(v.as)));
    await expect(rows).toHaveCount(see.length);
    expect(await rows.evaluateAll((ns) => ns.map((n) => n.dataset.from))).toEqual(see.map((m) => m.from));
    // 자기 말은 오른쪽
    for (const side of await lane.locator(`[data-chat-row][data-from="${v.as}"]`).evaluateAll((ns) => ns.map((n) => n.dataset.side))) expect(side).toBe('right');
  }
  await lane.locator('[data-chat-view=""]').click();
  await expect(rows).toHaveCount(bubbles.length);

  // 사진 함수 — 레인이 자기 사진(png + 글)을 낸다
  const shot = await page.evaluate((id) => {
    const s = window.__lanes[id].snapshot(null);
    return { format: s.format, png: s.png.slice(0, 22), pngLen: s.png.length, text: s.text, count: s.count };
  }, chat.id);
  expect(shot.format).toBe(chat.snapshot.format);
  expect(shot.png).toBe('data:image/png;base64,');
  expect(shot.pngLen).toBeGreaterThan(1000);
  expect(shot.count).toBe(Math.min(chat.snapshot.last_n, messages.length));
  expect(shot.text).toContain(label[messages.at(-1).from]);
  for (const p of chat.chat.participants) if (p.address) expect(shot.text).not.toContain(p.address);
});

test('빈 대화 · 모르는 종류', async ({ page }) => {
  await open(page);
  const out = await page.evaluate(async (laneCfg) => {
    const { laneMaker } = await import('/sim/core/shell/lanes/index.mjs');
    const host = document.createElement('div'); document.body.append(host);
    const l = laneMaker('chat')(laneCfg, { document, messages: [] });
    host.append(l.mount());
    const empty = host.querySelectorAll('[data-chat-empty]').length;
    l.update([{ at: 1, from: laneCfg.chat.participants[0].id, kind: 'sticker' }]);
    const unk = host.querySelector('[data-chat-unknown]');
    return { empty, unk: unk?.textContent, color: unk ? getComputedStyle(unk).color : null };
  }, chat);
  expect(out.empty).toBe(1);
  expect(out.unk).toBe('그릴 수 없는 말 (sticker)');
  expect(out.color).toBe('rgb(119, 119, 119)');
});
