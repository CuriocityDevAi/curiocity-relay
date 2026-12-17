// M3-1217-S · 떠 있는 말풍선 창이 고른 대상 바로 옆 대상을 가리지 않는다 — 계획서 docs/plans/sim-stage2-plan-20261217.md 3-3
//   "바깥 클릭으로 안 닫힘 — Shift+클릭으로 더 고르기 때문" 이 실제로 되는지: 대상 하나 Shift+클릭 → 창이 뜬 채로 바로 옆 대상 Shift+클릭 → 대상 2개.
//   (relay #340 리뷰 M3-1217-RA nit 1 · 예전 자리 규칙 = 늘 오른쪽 아래 → 오른쪽 이웃을 가렸다)
// 레인은 설정에서 읽고 모든 레인을 돈다 (레인 수 · 이름을 박지 않는다). 견본 앱(sim/apps/sample-toy)으로도 한 번 돈다.
// 실행: npx playwright test -c scripts/__tests__/sim-flow2-popover-place (스스로 새 DB · 빈 채널로 한 벌 띄운다)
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
const sel = (page) => page.evaluate(() => window.__shell_state__.sel.map((t) => t.testid ?? JSON.stringify(t)));
let errors = [];

// 그리는 레인 = 서버가 고른 레인(selected_lanes) · 없으면 config.apps 전부 (app.js loadConfig 와 같은 규칙).
async function readLanes(page, base = '') {
  const cfg = await (await page.request.get(base + '/sim-config.json')).json();
  const all = cfg.config?.apps ?? [];
  const lanes = Array.isArray(cfg.selected_lanes) && cfg.selected_lanes.length ? all.filter((a) => cfg.selected_lanes.includes(a.id)) : all;
  expect(lanes.length, '설정 config.apps 레인').toBeGreaterThan(0);
  return lanes.map((a) => ({ id: a.id, label: a.label }));
}

// 화면 좌표 한 점을 무엇이 덮고 있나 — 말풍선 창이면 'bubble-popover'.
const coverAt = (page, b) => page.evaluate(([x, y]) => {
  const e = document.elementFromPoint(x, y);
  return e?.closest('[data-testid-bubble-popover]') ? 'bubble-popover' : 'free';
}, [b.x + b.width / 2, b.y + b.height / 2]);

// 창은 화면 안 · 가로 넘침 0 · 두 앱 화면 줄은 밀리지 않는다.
async function expectInside(page, before) {
  const r = await page.evaluate(() => {
    const p = document.querySelector('[data-testid-bubble-popover]').getBoundingClientRect();
    const row = document.querySelector('.stage-row')?.getBoundingClientRect();
    return { p: { l: p.left, t: p.top, r: p.right, b: p.bottom }, vw: window.innerWidth, vh: window.innerHeight, scroll: document.documentElement.scrollWidth - window.innerWidth, row: row ? Math.round(row.top) : null };
  });
  expect(r.p.l, '창 왼쪽이 화면 안').toBeGreaterThanOrEqual(0);
  expect(r.p.t, '창 위가 화면 안').toBeGreaterThanOrEqual(0);
  expect(r.p.r, '창 오른쪽이 화면 안').toBeLessThanOrEqual(r.vw);
  expect(r.p.b, '창 아래가 화면 안').toBeLessThanOrEqual(r.vh);
  expect(r.scroll, '가로 넘침 0').toBe(0);
  if (before != null) expect(r.row, '화면 줄이 밀리지 않음').toBe(before);
}
// 창이 설계심 셸 자기 단추(막대 단추 · 레인 머리줄 기기 선택 · [화면 전체] …)를 덮지 않는다 (R0-1217-AX nit 2).
//   이름 · 레인 수를 박지 않고 셸 문서의 조작 요소를 다 본다 — 가운데 점이 창에 가리면 덮은 것. 타임라인 박스·칩은 대상이라 pickTwo 가 따로 본다.
const coveredShell = (page) => page.evaluate(() => {
  const pop = document.querySelector('[data-testid-bubble-popover]');
  const out = [];
  for (const el of document.querySelectorAll('button,select,input,textarea,a[href],summary,[role="button"],[role="tab"]')) {
    if (pop.contains(el) || el.closest('[data-tl-key]')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
    if (document.elementFromPoint(x, y)?.closest('[data-testid-bubble-popover]')) out.push((el.textContent.trim() || el.tagName).slice(0, 20));
  }
  return out;
});
const popAt = (page) => page.evaluate(() => { const r = document.querySelector('[data-testid-bubble-popover]').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)]; });
const rowTop = (page) => page.evaluate(() => { const r = document.querySelector('.stage-row')?.getBoundingClientRect(); return r ? Math.round(r.top) : null; });

// 첫 대상 Shift+클릭 → 창 뜸 → 다음 대상이 창에 안 가림 → 다음 대상 Shift+클릭 → 대상 2개 → Esc 로 풀림.
async function pickTwo(page, first, next, what, { shell = true } = {}) {
  const before = await rowTop(page);
  await first.click({ modifiers: ['Shift'] });
  await expect.poll(() => sel(page), `${what}: 첫 대상`).toHaveLength(1);
  await expect(popover(page)).toBeVisible();
  await page.waitForTimeout(250); // 창 자리가 잡히고 나서 본다
  await expectInside(page, before);
  expect(await coverAt(page, await next.boundingBox()), `${what}: 바로 옆 대상이 말풍선 창에 가리면 안 된다`).toBe('free');
  if (shell) expect(await coveredShell(page), `${what}: 창이 설계심 셸 단추를 덮으면 안 된다`).toEqual([]);
  const at = await popAt(page);
  await next.click({ modifiers: ['Shift'], timeout: 5_000 });
  await expect.poll(() => sel(page), `${what}: 창을 띄운 채 옆 대상을 더 골랐다`).toHaveLength(2);
  await expect(popover(page)).toBeVisible();
  await expectInside(page, before);
  await page.keyboard.press('Escape');
  await expect.poll(() => sel(page)).toHaveLength(0);
  await expect(popover(page)).toHaveCount(0);
  // 같은 화면 · 같은 대상이면 늘 같은 자리 (R0-1217-AX blocker 1 · nit 5)
  await first.click({ modifiers: ['Shift'] });
  await expect(popover(page)).toBeVisible();
  await page.waitForTimeout(250);
  expect(await popAt(page), `${what}: 다시 열면 같은 자리`).toEqual(at);
  await page.keyboard.press('Escape');
  await expect(popover(page)).toHaveCount(0);
}

// 앱 화면 안에서 고를 거리 — testid · 조작 요소 · 제 글자가 있는 말단 요소 (bridge 가 Shift+클릭으로 고르는 것들).
// 앱 이름을 모르므로 모양으로만 찾는다. 고른 것에 data-pp-pick 를 단다 (시험 표시일 뿐).
const frameOf = async (page, laneId) => (await page.locator(`#frame-${laneId}`).elementHandle()).contentFrame();
const LEAVES = () => {
  const PICK = '[data-testid],button,a[href],input,select,textarea,[role="button"],[role="tab"]';
  const own = (el) => [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
  const vis = [...document.body.querySelectorAll('*')].filter((el) => {
    if (!(el.matches(PICK) || own(el) || el.tagName === 'IMG')) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 16 || r.height < 12 || r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) return false;
    if (r.width * r.height > 0.25 * innerWidth * innerHeight) return false; // 화면을 크게 덮는 바탕은 빼고
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return hit && (hit === el || el.contains(hit));
  });
  return vis.filter((el) => !vis.some((o) => o !== el && el.contains(o)));
};
// 첫 대상: 비슷한 크기의 testid 이웃이 가장 많이 붙어 있는 것 (카드 · 칸 같은 격자 한 칸) — 없으면 이웃이 많은 말단.
async function markFirst(page, laneId) {
  return (await frameOf(page, laneId)).evaluate((leavesSrc) => {
    const leaves = (0, eval)(leavesSrc)();
    document.querySelectorAll('[data-pp-pick]').forEach((e) => e.removeAttribute('data-pp-pick'));
    const gap = (ra, rb) => Math.max(0, rb.left - ra.right, ra.left - rb.right) + Math.max(0, rb.top - ra.bottom, ra.top - rb.bottom);
    const tagged = [...document.querySelectorAll('[data-testid]')].filter((el) => {
      const r = el.getBoundingClientRect();
      if (r.width < 24 || r.height < 24 || r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) return false;
      if (r.width * r.height > 0.25 * innerWidth * innerHeight) return false;
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return hit && (hit === el || el.contains(hit));
    });
    const alike = (a) => { const ra = a.getBoundingClientRect(); return tagged.filter((b) => { if (b === a || a.contains(b) || b.contains(a)) return false; const rb = b.getBoundingClientRect();
      return gap(ra, rb) <= 40 && Math.abs(rb.width - ra.width) <= 0.1 * ra.width && Math.abs(rb.height - ra.height) <= 0.1 * ra.height; }).length; };
    const near = (a) => { const ra = a.getBoundingClientRect(); return leaves.filter((b) => b !== a && gap(ra, b.getBoundingClientRect()) <= 40).length; };
    const grid = tagged.map((e) => [e, alike(e)]).filter(([, n]) => n > 0).sort((x, y) => y[1] - x[1])[0]?.[0];
    const a = grid ?? leaves.map((e) => [e, near(e)]).sort((x, y) => y[1] - x[1])[0]?.[0];
    if (!a) return null;
    a.setAttribute('data-pp-pick', 'a');
    return a.dataset.testid ?? a.textContent.trim().slice(0, 20);
  }, `(${LEAVES})`);
}
// 다음 대상: 방금 고른 대상(bridge 가 적은 rect) 바깥에서 가장 가까운 말단 — 옆을 먼저(예전 자리 규칙이 가리던 쪽).
async function markNext(page, laneId, picked) {
  return (await frameOf(page, laneId)).evaluate(([leavesSrc, p]) => {
    const leaves = (0, eval)(leavesSrc)();
    const box = { left: p.x, top: p.y, right: p.x + p.w, bottom: p.y + p.h };
    let best = null;
    for (const b of leaves) {
      const r = b.getBoundingClientRect();
      if (r.right > box.left + 1 && r.left < box.right - 1 && r.bottom > box.top + 1 && r.top < box.bottom - 1) continue; // 고른 것과 겹치면 같은 대상
      const dx = Math.max(0, r.left - box.right, box.left - r.right), dy = Math.max(0, r.top - box.bottom, box.top - r.bottom);
      const side = dy === 0;
      const score = dx + dy + (side ? 0 : 0.5);
      if (dx + dy <= 60 && (!best || score < best.score)) best = { b, score, side };
    }
    if (!best) return null;
    best.b.setAttribute('data-pp-pick', 'b');
    return { b: best.b.dataset.testid ?? (best.b.textContent.trim().slice(0, 20) || best.b.closest('[data-testid]')?.dataset.testid + ' 안 ' + best.b.tagName), side: best.side };
  }, [`(${LEAVES})`, picked]);
}

// 타임라인에 레인마다 단계 3개(같은 화면)를 놓는다 — 박스 머리 · 칩이 고를 수 있는 대상이 된다.
const walkAllLanes = (page, lanes) => page.evaluate((ids) => {
  const st = window.__shell_state__;
  const screens = st.actionMap?.screens ?? [];
  st.steps = [];
  let n = 0;
  for (const app of ids) {
    const scr = screens.find((s) => s.app === app);
    for (let i = 0; i < 3; i++) { n++; st.steps.push({ n, app, screen: scr?.id ?? app + '.main', testid: `${app}-pp-${i}`, testids: [`${app}-pp-${i}`], label: `단추 ${i}`, t: Date.now() }); }
  }
  Object.assign(st, { currentStep: n, sel: [] });
  window.render();
  return st.steps.map((s) => `${s.app}:${s.n}`);
}, lanes.map((l) => l.id));
const chip = (page, key) => page.locator(`[data-testid-tl-step="${key}"]`);
const boxHead = (page, app) => page.locator(`[data-testid-timeline-row="${app}:live"] .tl-box-head`).first();

async function timelineAllLanes(page, lanes, tag) {
  const keys = await walkAllLanes(page, lanes);
  for (const lane of lanes) {
    const mine = keys.filter((k) => k.startsWith(lane.id + ':'));
    expect(mine.length, `${lane.id} 칩`).toBe(3);
    await pickTwo(page, chip(page, mine[0]), chip(page, mine[1]), `${tag} 타임라인 ${lane.id} 칩 → 아래 칩`);
    await pickTwo(page, chip(page, mine[2]), chip(page, mine[1]), `${tag} 타임라인 ${lane.id} 칩 → 위 칩`);
  }
  for (let i = 0; i + 1 < lanes.length; i++) {
    await pickTwo(page, boxHead(page, lanes[i].id), boxHead(page, lanes[i + 1].id), `${tag} 타임라인 ${lanes[i].id} 박스 → ${lanes[i + 1].id} 박스`);
    await pickTwo(page, boxHead(page, lanes[i + 1].id), boxHead(page, lanes[i].id), `${tag} 타임라인 ${lanes[i + 1].id} 박스 → ${lanes[i].id} 박스`);
  }
}

test.describe('이 앱 설정 (own-stack)', () => {
  let lanes;
  test.beforeEach(async ({ page }) => {
    errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('dialog', (d) => d.accept());
    await page.goto('/');
    lanes ??= await readLanes(page);
    await expect.poll(() => page.evaluate(() => Object.values(window.__shell_state__?.laneStatus ?? { x: 1 }).filter(Boolean).length), { timeout: 60_000 }).toBe(0);
    // 레인마다 고를 거리가 뜰 때까지 (testid 가 달린 것이 보일 때까지)
    for (const l of lanes) await page.frameLocator(`#frame-${l.id}`).locator('[data-testid]').first().waitFor({ timeout: 45_000 });
    await page.waitForTimeout(1500);
    await page.evaluate(() => { Object.assign(window.__shell_state__, { steps: [], currentStep: 0, pathHistory: [], sel: [] }); window.render(); });
  });
  test.afterEach(() => expect(errors.filter((m) => /is not defined|is not a function|Cannot read/.test(m))).toEqual([]));

  for (const vp of [{ width: 1440, height: 900 }, { width: 1024, height: 768 }]) {
    test(`앱 화면 · 모든 레인 · ${vp.width}: 고른 대상 바로 옆 대상을 창을 띄운 채 Shift+클릭 → 대상 2개`, async ({ page }) => {
      await page.setViewportSize(vp);
      await page.waitForTimeout(800);
      const done = [];
      for (const lane of lanes) {
        const aName = await markFirst(page, lane.id);
        expect(aName, `${lane.id} 화면에 Shift+클릭으로 고를 거리가 있어야 시험이 된다`).not.toBeNull();
        const f = page.frameLocator(`#frame-${lane.id}`);
        const a = f.locator('[data-pp-pick="a"]');
        // bridge 가 실제로 고른 자리를 보고 그 바깥 바로 옆을 다음 대상으로
        await a.click({ modifiers: ['Shift'] });
        await expect.poll(() => sel(page)).toHaveLength(1);
        const picked = await page.evaluate(() => window.__shell_state__.sel[0].rect);
        await page.keyboard.press('Escape');
        await expect.poll(() => sel(page)).toHaveLength(0);
        const next = await markNext(page, lane.id, picked);
        expect(next, `${lane.id} 화면에서 ${aName} 바로 옆 고를 거리`).not.toBeNull();
        const b = f.locator('[data-pp-pick="b"]');
        // 앱 화면 대상은 셸 단추 확인을 하지 않는다 — 첫 줄 카드처럼 옆 대상(아래) · 셸 머리(위) 중 하나는 덮을 수밖에 없는 화면이 있고,
        //   그때는 옆 대상을 먼저 지킨다(자리 규칙 ①). 셸 단추 감점(②)은 화면 모양이 늘 같은 타임라인 시험이 본다.
        const shell = false;
        await pickTwo(page, a, b, `${lane.id} ${aName} → ${next.b}`, { shell });
        await pickTwo(page, b, a, `${lane.id} ${next.b} → ${aName}`, { shell });
        done.push(`${lane.id}:${aName}${next.side ? '↔' : '↕'}${next.b}`);
        if (lane === lanes[0]) { await a.click({ modifiers: ['Shift'] }); await expect(popover(page)).toBeVisible(); await page.waitForTimeout(250); await shot(page, `app-${lane.id}-${vp.width}`); await page.keyboard.press('Escape'); }
      }
      console.log(`  [pairs ${vp.width}] ${done.join(' · ')}`);
      expect(done).toHaveLength(lanes.length);
    });
  }

  // 회귀 지킴 — 타임라인 칩 · 박스는 예전 자리 규칙(오른쪽 아래)으로도 옆 대상을 안 가린다(R0-1217-AX nit 1: main 으로 되돌려도 초록).
  //   자리 규칙 판정은 위 앱 화면 시험이 한다. 여기는 가로 넘침 0 · 화면 안 · 셸 단추 안 덮음 · 다시 열면 같은 자리 · 더 고르기가 그대로인지만 지킨다.
  test('회귀 지킴(가로 넘침 · 화면 안) · 타임라인 · 모든 레인: 칩 → 옆 칩 · 레인 박스 → 다음 레인 박스를 창을 띄운 채 Shift+클릭 → 대상 2개', async ({ page }) => {
    await timelineAllLanes(page, lanes, 'app');
    await walkAllLanes(page, lanes);
    await chip(page, `${lanes[0].id}:1`).click({ modifiers: ['Shift'] });
    await expect(popover(page)).toBeVisible();
    await page.waitForTimeout(250);
    await shot(page, 'timeline-chip-1440');
  });
});

// 견본 앱(레인 ca · la) 설정으로 셸을 따로 띄워 같은 규칙을 한 번 더 본다. 앱 화면은 다른 출처라 안을 못 본다 → 타임라인 대상으로 본다.
test.describe('sample-toy 설정', () => {
  let srv, base, tmp;
  const freePort = () => new Promise((ok) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
  test.beforeAll(async () => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-pp-toy-'));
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

  // 회귀 지킴 — 위 타임라인 시험과 같은 까닭(main 으로 되돌려도 초록). 다른 앱 설정 · 레인 수에서도 깨지지 않는지만 본다.
  test('회귀 지킴(가로 넘침 · 화면 안) · sample-toy · 타임라인 · 모든 레인: 창을 띄운 채 옆 대상 Shift+클릭 → 대상 2개', async ({ page }) => {
    errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base + '/');
    const lanes = await readLanes(page, base);
    expect(lanes.map((l) => l.id).sort()).toEqual(['ca', 'la']); // 견본 앱 설정 그대로 (sim/apps/sample-toy/sim.config.json)
    await page.waitForFunction(() => window.__shell_state__?.config?.apps?.length);
    await page.waitForTimeout(1500);
    await timelineAllLanes(page, lanes, 'sample-toy');
    await walkAllLanes(page, lanes);
    await chip(page, `${lanes[0].id}:2`).click({ modifiers: ['Shift'] });
    await expect(popover(page)).toBeVisible();
    await page.waitForTimeout(250);
    await shot(page, 'sample-toy-timeline-chip-1440');
    expect(errors.filter((m) => /is not defined|is not a function|Cannot read/.test(m))).toEqual([]);
  });
});
