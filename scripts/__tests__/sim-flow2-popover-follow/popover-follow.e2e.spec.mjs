// M0-1217-Z · 말풍선 창 — 백로그 docs/plans/sim-usability-backlog-20261217.md 7 · 8 · 12
//   ① Esc 로 남긴 글은 같은 단계 · 같은 대상 묶음을 다시 고를 때만 되살아난다 (다른 대상 · 다른 단계 = 빈 칸 · 돌아오면 되살아남)
//   ② 창이 열린 채 레인 줄 안 스크롤 · 창 크기 바꾸기 · 페이지 스크롤 → 창이 대상 옆 자리를 다시 잡는다(= 닫고 다시 연 자리와 같음) · 화면 밖 0
//   ③ 한 번에 담는 대상 상한을 넘게 고르면 'N개 중 M개만 담음' 한 줄 · 안을 못 보는 화면(다른 출처)이 있으면 한 줄 안내
// 레인은 설정에서 읽고 모든 레인을 돈다 (레인 수 · 이름을 박지 않는다). 견본 앱(sim/apps/sample-toy)으로도 한 번 돈다.
// 실행: npx playwright test -c scripts/__tests__/sim-flow2-popover-follow (스스로 새 DB · 빈 채널로 한 벌 띄운다)
import { test, expect } from '@playwright/test';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const SHOTS = process.env.SHOT_DIR;
const shot = (page, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png` }) : null);
const popover = (page) => page.locator('[data-testid-bubble-popover]');
const input = (page) => page.locator('[data-testid-bubble-popover-input]');
const selLen = (page) => page.evaluate(() => window.__shell_state__.sel.length);
const chip = (page, key) => page.locator(`[data-testid-tl-step="${key}"]`);
const POP_GAP = 8; // flow.js 창과 대상 사이 틈

// 그리는 레인 = 서버가 고른 레인(selected_lanes) · 없으면 config.apps 전부 (app.js loadConfig 와 같은 규칙).
async function readLanes(page, base = '') {
  const cfg = await (await page.request.get(base + '/sim-config.json')).json();
  const all = cfg.config?.apps ?? [];
  const lanes = Array.isArray(cfg.selected_lanes) && cfg.selected_lanes.length ? all.filter((a) => cfg.selected_lanes.includes(a.id)) : all;
  expect(lanes.length, '설정 config.apps 레인').toBeGreaterThan(0);
  return lanes.map((a) => ({ id: a.id, label: a.label }));
}

// 타임라인에 레인마다 단계 n 개를 놓는다 — 칩이 고를 대상. alt = 단계마다 화면을 번갈아 → 박스가 많아져 레인 줄이 가로로 스크롤된다.
const walkAllLanes = (page, lanes, per, alt = false) => page.evaluate(([ids, k, alt]) => {
  const st = window.__shell_state__;
  const screens = st.actionMap?.screens ?? [];
  st.steps = [];
  let n = 0;
  for (const app of ids) {
    const scr = screens.find((s) => s.app === app);
    for (let i = 0; i < k; i++) { n++; st.steps.push({ n, app, screen: alt ? `${app}.pf-${i % 2}` : scr?.id ?? app + '.main', testid: `${app}-pf-${i}`, testids: [`${app}-pf-${i}`], label: `단추 ${i}`, t: Date.now() }); }
  }
  Object.assign(st, { currentStep: n, sel: [] });
  window.render();
  return st.steps.map((s) => `${s.app}:${s.n}`);
}, [lanes.map((l) => l.id), per, alt]);

async function openOn(page, loc) {
  await loc.click({ modifiers: ['Shift'] });
  await expect(popover(page)).toBeVisible();
  await page.waitForTimeout(150);
}
async function closeEsc(page) {
  await page.keyboard.press('Escape');
  await expect.poll(() => selLen(page)).toBe(0);
  await expect(popover(page)).toHaveCount(0);
}

// 창과 대상의 사이 · 화면 안 · 가로 넘침.
const geom = (page, targetSel) => page.evaluate((s) => {
  const p = document.querySelector('[data-testid-bubble-popover]').getBoundingClientRect();
  const t = document.querySelector(s).getBoundingClientRect();
  const gapX = p.left >= t.right ? p.left - t.right : t.left >= p.right ? t.left - p.right : -1; // -1 = 가로로 겹침(옆이 아님)
  return { pop: [Math.round(p.left), Math.round(p.top)], gapX: Math.round(gapX), out: p.left < 0 || p.top < 0 || p.right > innerWidth || p.bottom > innerHeight,
    hscroll: document.documentElement.scrollWidth - innerWidth };
}, targetSel);

// 창이 대상을 따라왔는가 = 지금 자리가 '닫고 같은 대상을 다시 연 자리'와 같다(같은 대상 = 같은 자리 · #346) + 대상 바로 옆 + 화면 안.
async function expectFollows(page, reopen, targetSel, what, { beside = true } = {}) {
  await page.waitForTimeout(200); // requestAnimationFrame 한두 번
  const now = await geom(page, targetSel);
  expect(now.out, `${what}: 창이 화면 밖`).toBe(false);
  expect(now.hscroll, `${what}: 가로 넘침 0`).toBe(0);
  if (beside) {
    expect(now.gapX, `${what}: 창이 대상 옆(가로 틈 ${POP_GAP}px 안팎)`).toBeGreaterThanOrEqual(0);
    expect(now.gapX, `${what}: 창이 대상 옆(가로 틈 ${POP_GAP}px 안팎)`).toBeLessThanOrEqual(POP_GAP + 2);
  }
  await closeEsc(page);
  await reopen();
  const fresh = await geom(page, targetSel);
  expect(now.pop, `${what}: 창 자리 = 닫고 다시 연 자리`).toEqual(fresh.pop);
  return now;
}

// ① Esc 로 남긴 글 — 모든 레인 칩으로.
async function draftScope(page, lanes, tag) {
  const keys = await walkAllLanes(page, lanes, 3);
  for (const lane of lanes) {
    const [a, b] = keys.filter((k) => k.startsWith(lane.id + ':'));
    const A = chip(page, a), B = chip(page, b);
    const text = `${tag} ${lane.id} 남긴 글`;
    await openOn(page, A);
    await input(page).fill(text);
    await closeEsc(page);
    // 다른 대상 = 빈 칸
    await openOn(page, B);
    await expect(input(page), `${lane.id}: 다른 대상이면 빈 칸`).toHaveValue('');
    await closeEsc(page);
    // 다른 단계 = 빈 칸
    const step = await page.evaluate(() => window.__shell_state__.currentStep);
    await page.evaluate((s) => { window.__shell_state__.currentStep = s; window.render(); }, step - 1);
    await openOn(page, A);
    await expect(input(page), `${lane.id}: 다른 단계면 빈 칸`).toHaveValue('');
    await closeEsc(page);
    await page.evaluate((s) => { window.__shell_state__.currentStep = s; window.render(); }, step);
    // 같은 단계 · 같은 대상 = 되살아남
    await openOn(page, A);
    await expect(input(page), `${lane.id}: 같은 대상으로 돌아오면 되살아남`).toHaveValue(text);
    await input(page).fill('');
    await closeEsc(page);
    // 묶음 — A+B 에 남긴 글은 A 하나로는 안 뜨고 B 를 더 골라 묶음이 같아지면 뜬다
    await openOn(page, A);
    await B.click({ modifiers: ['Shift'] });
    await expect.poll(() => selLen(page)).toBe(2);
    await input(page).fill(text + ' 묶음');
    await closeEsc(page);
    await openOn(page, A);
    await expect(input(page), `${lane.id}: 묶음의 일부만이면 빈 칸`).toHaveValue('');
    await B.click({ modifiers: ['Shift'] });
    await expect.poll(() => selLen(page)).toBe(2);
    await expect(input(page), `${lane.id}: 같은 묶음이면 되살아남`).toHaveValue(text + ' 묶음');
    await input(page).fill('');
    await closeEsc(page);
  }
}

// 레인 칩을 품은 가로 스크롤 줄 — 클래스 이름을 박지 않고 모양(가로로 넘치고 overflow-x 가 스크롤)으로 찾는다. 페이지 안에서 돈다.
const ROW_OF = (app) => {
  let row = document.querySelector(`[data-testid-tl-step^="${app}:"]`)?.parentElement;
  while (row && !(row.scrollWidth > row.clientWidth + 40 && /auto|scroll/.test(getComputedStyle(row).overflowX))) row = row.parentElement;
  return row;
};

// ② 창 크기 · 스크롤 때 자리 — 레인 줄 안 스크롤(칩) · 창 크기 바꾸기([화면 전체] = 레인 화면 자리) · 페이지 스크롤.
async function follow(page, lanes, tag) {
  const keys = await walkAllLanes(page, lanes, 40, true);
  const vp = page.viewportSize();
  for (const lane of lanes) {
    // 레인 줄 안 스크롤 — 보이는 칩 가운데 하나를 골라 줄을 옆으로 민다.
    const key = await page.evaluate(([app, rowSrc]) => {
      const row = (0, eval)(rowSrc)(app);
      if (!row) return null;
      row.scrollLeft = 0;
      const rr = row.getBoundingClientRect();
      const vis = [...row.querySelectorAll(`[data-testid-tl-step^="${app}:"]`)].filter((c) => { const r = c.getBoundingClientRect(); return r.left >= rr.left + 200 && r.right <= rr.right - 200; });
      return vis[0]?.dataset.testidTlStep ?? null;
    }, [lane.id, `(${ROW_OF})`]);
    expect(key, `${tag} ${lane.id}: 레인 줄이 가로로 스크롤될 만큼 칩이 있어야 시험이 된다`).not.toBeNull();
    const sel = `[data-testid-tl-step="${key}"]`;
    const reopen = () => openOn(page, chip(page, key));
    await reopen();
    const before = await geom(page, sel);
    await page.evaluate(([app, rowSrc]) => { (0, eval)(rowSrc)(app).scrollLeft += 120; }, [lane.id, `(${ROW_OF})`]);
    const after = await expectFollows(page, reopen, sel, `${tag} ${lane.id} 레인 줄 스크롤`);
    expect(after.pop[0], `${tag} ${lane.id}: 줄을 민 만큼 창도 움직였다`).not.toBe(before.pop[0]);
    await closeEsc(page);
    await page.evaluate(([app, rowSrc]) => { (0, eval)(rowSrc)(app).scrollLeft = 0; }, [lane.id, `(${ROW_OF})`]);
  }
  // 창 크기 바꾸기 — 레인마다 [화면 전체] 대상(레인 화면 자리)으로. 작게 → 원래대로.
  for (const lane of lanes) {
    const btn = page.locator(`#btn-screen-${lane.id}`);
    const sel = `#frame-${lane.id}`;
    const reopen = () => openOn(page, btn);
    await page.setViewportSize(vp);
    await page.waitForTimeout(300);
    await reopen();
    await page.setViewportSize({ width: Math.round(vp.width * 0.78), height: Math.round(vp.height * 0.85) });
    await expectFollows(page, async () => { await reopen(); }, sel, `${tag} ${lane.id} 창 크기 줄임`, { beside: false });
    await page.setViewportSize(vp);
    await expectFollows(page, reopen, sel, `${tag} ${lane.id} 창 크기 되돌림`, { beside: false });
    await closeEsc(page);
  }
  // 페이지 스크롤 — 작은 창에서 문서가 세로로 스크롤되면 (안 되면 기록만).
  await page.setViewportSize({ width: vp.width, height: 640 });
  await page.waitForTimeout(300);
  const last = lanes[lanes.length - 1];
  const can = await page.evaluate(() => { window.scrollTo(0, 0); return document.scrollingElement.scrollHeight > innerHeight + 60; });
  if (can) {
    const sel = `#frame-${last.id}`;
    const reopen = () => openOn(page, page.locator(`#btn-screen-${last.id}`));
    await reopen();
    await page.evaluate(() => window.scrollBy(0, 60));
    await expectFollows(page, reopen, sel, `${tag} 페이지 스크롤`, { beside: false });
    await closeEsc(page);
    await page.evaluate(() => window.scrollTo(0, 0));
  } else console.log(`  [${tag}] 페이지가 세로로 스크롤되지 않음 — 페이지 스크롤 확인 건너뜀`);
  await page.setViewportSize(vp);
  console.log(`  [${tag}] follow lanes=${lanes.map((l) => l.id).join(',')} keys=${keys.length}`);
}

// ③ 대상 상한 · 다른 출처 안내.
async function capNotice(page, lanes, tag) {
  const keys = await walkAllLanes(page, lanes, 3);
  await page.evaluate(() => { window.__shell_state__.config.bubble_max_targets = 2; });
  try {
    for (const lane of lanes) {
      const mine = keys.filter((k) => k.startsWith(lane.id + ':'));
      await openOn(page, chip(page, mine[0]));
      await expect(page.locator('[data-testid-bubble-target-cap]')).toHaveCount(0);
      await chip(page, mine[1]).click({ modifiers: ['Shift'] });
      await chip(page, mine[2]).click({ modifiers: ['Shift'] });
      await expect.poll(() => selLen(page), `${tag} ${lane.id}: 상한 2`).toBe(2);
      await expect(page.locator('[data-testid-bubble-target-cap]'), `${tag} ${lane.id}: 상한 안내`).toContainText('3개 중 2개만 담음');
      await shot(page, `cap-${tag}-${lane.id}`);
      await closeEsc(page);
      await openOn(page, chip(page, mine[0]));
      await expect(page.locator('[data-testid-bubble-target-cap]'), '다시 열면 안내 없음').toHaveCount(0);
      await closeEsc(page);
    }
  } finally {
    await page.evaluate(() => { delete window.__shell_state__.config.bubble_max_targets; });
  }
  // 다른 출처 화면 — 안을 못 보는 레인이 있으면 그 레인 라벨로 한 줄 · 없으면 안 뜬다.
  const cross = await page.evaluate(() => [...document.querySelectorAll('iframe[id^="frame-"]')].filter((f) => { try { return !f.contentDocument?.body; } catch { return true; } }).map((f) => f.id.slice(6)));
  await openOn(page, chip(page, keys[0]));
  const note = page.locator('[data-testid-bubble-cross-origin]');
  if (cross.length) {
    await expect(note).toHaveAttribute('data-testid-bubble-cross-origin', cross.join(' '));
    for (const id of cross) await expect(note).toContainText(lanes.find((l) => l.id === id).label);
  } else await expect(note).toHaveCount(0);
  await closeEsc(page);
  return cross;
}

let errors = [];
const badErrors = () => errors.filter((m) => /is not defined|is not a function|Cannot read/.test(m));

test.describe('이 앱 설정 (own-stack)', () => {
  let lanes;
  test.beforeEach(async ({ page }) => {
    errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('dialog', (d) => d.accept());
    await page.goto('/');
    lanes ??= await readLanes(page);
    await expect.poll(() => page.evaluate(() => Object.values(window.__shell_state__?.laneStatus ?? { x: 1 }).filter(Boolean).length), { timeout: 60_000 }).toBe(0);
    for (const l of lanes) await page.frameLocator(`#frame-${l.id}`).locator('[data-testid]').first().waitFor({ timeout: 45_000 });
    await page.waitForTimeout(1000);
  });
  test.afterEach(() => expect(badErrors()).toEqual([]));

  test('① 모든 레인: Esc 로 남긴 글은 같은 단계 · 같은 대상 묶음일 때만 되살아난다', async ({ page }) => {
    await draftScope(page, lanes, 'app');
  });
  test('② 모든 레인: 창이 열린 채 레인 줄 스크롤 · 창 크기 바꾸기 · 페이지 스크롤 → 창이 대상 옆 자리를 다시 잡는다', async ({ page }) => {
    await follow(page, lanes, 'app');
  });
  test('③ 모든 레인: 상한을 넘게 고르면 안내 한 줄 · 다른 출처 화면 안내', async ({ page }) => {
    const cross = await capNotice(page, lanes, 'app');
    console.log(`  [app] 다른 출처 레인: ${cross.join(',') || '없음'}`);
  });
});

// 견본 앱(레인 ca · la) 설정으로 셸을 따로 띄워 같은 규칙을 한 번 더 본다. 앱 화면은 다른 출처라 안을 못 본다 → 안내 줄이 떠야 한다.
test.describe('sample-toy 설정', () => {
  let srv, base, tmp;
  const freePort = () => new Promise((ok) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
  test.beforeAll(async () => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-pf-toy-'));
    const out = path.join(tmp, 'out');
    const asm = spawnSync(process.execPath, ['sim/core/build/assemble.mjs', 'apps/sample-toy'], { cwd: ROOT, env: { ...process.env, SIM_OUT: out }, encoding: 'utf8' });
    expect(asm.status, asm.stderr).toBe(0);
    const port = await freePort();
    base = `http://127.0.0.1:${port}`;
    srv = spawn(process.execPath, ['sim/core/build/serve.mjs'], {
      cwd: ROOT, stdio: 'ignore',
      env: { ...process.env, SIM_APP: 'sample-toy', SIM_OUT: out, SIM_PORT: String(port), SIM_CHANNEL: 'off', SIM_STORE_DIR: path.join(tmp, 'store'), SIM_INBOX: path.join(tmp, 'inbox'), SIM_LANES: '' },
    });
    await expect.poll(async () => { try { return (await fetch(base + '/sim-config.json')).status; } catch { return 0; } }, { timeout: 20_000 }).toBe(200);
  });
  test.afterAll(() => { srv?.kill('SIGTERM'); if (tmp) fs.rmSync(tmp, { recursive: true, force: true }); });

  test('sample-toy · 모든 레인: ① 남긴 글 · ② 따라오기 · ③ 상한 · 다른 출처 안내', async ({ page }) => {
    errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base + '/');
    const lanes = await readLanes(page, base);
    expect(lanes.map((l) => l.id).sort()).toEqual(['ca', 'la']); // 견본 앱 설정 그대로 (sim/apps/sample-toy/sim.config.json)
    await page.waitForFunction(() => window.__shell_state__?.config?.apps?.length);
    await page.waitForTimeout(1500);
    await draftScope(page, lanes, 'sample-toy');
    await follow(page, lanes, 'sample-toy');
    const cross = await capNotice(page, lanes, 'sample-toy');
    expect(cross.length, 'sample-toy 앱 화면은 다른 출처 — 안내가 떠야 한다').toBeGreaterThan(0);
    expect(badErrors()).toEqual([]);
  });
});
