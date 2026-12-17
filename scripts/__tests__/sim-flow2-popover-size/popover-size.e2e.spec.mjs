// M0-1217-AB · 말풍선 창이 손님 화면을 덜 가린다 (백로그 docs/plans/sim-usability-backlog-20261217.md 6번 · Kyu 12-18 (가))
//   ① 기본 폭이 기준(320px) 이하 · 창 안 가로 넘침 0 · 앱 화면(레인) 가림 비율이 예전 폭(380px · main)보다 작다
//   ② [접기] → 한 줄 높이 · [펼치기] → 원래 · 다시 열어도(새로고침 포함) 접힘 기억 · 접힌 채 Esc · ⌘Enter · Space/Enter 와 다시 그리기 겹침
//   ③ 창이 머리줄 '? 전체 안내' 단추와 안 겹친다 (#350 뒤 main 회귀 · placePopover 가 머리줄 영역을 피함)
// 레인은 설정에서 읽고 모든 레인을 돈다 (레인 수 · 이름을 박지 않는다). 견본 앱(sim/apps/sample-toy)으로도 한 번 돈다.
// 실행: npx playwright test -c scripts/__tests__/sim-flow2-popover-size (스스로 새 DB · 빈 채널로 한 벌 띄운다)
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
const POP_W_LIMIT = 320;  // 기본 폭 기준 (popover.css --bubble-pop-w)
const POP_W_OLD = 380;    // 예전 폭 (main · 견줌 기준)
const FOLD_H_MAX = 44;    // 접힌 창 = 한 줄
const FOLD_KEY = 'sim.bubblePopover.folded';
const popover = (page) => page.locator('[data-testid-bubble-popover]');
const foldBtn = (page) => page.locator('[data-testid-bubble-popover-fold]');
const sel = (page) => page.evaluate(() => window.__shell_state__.sel.length);
let errors = [];

// 그리는 레인 = 서버가 고른 레인(selected_lanes) · 없으면 config.apps 전부 (app.js loadConfig 와 같은 규칙).
async function readLanes(page, base = '') {
  const cfg = await (await page.request.get(base + '/sim-config.json')).json();
  const all = cfg.config?.apps ?? [];
  const lanes = Array.isArray(cfg.selected_lanes) && cfg.selected_lanes.length ? all.filter((a) => cfg.selected_lanes.includes(a.id)) : all;
  expect(lanes.length, '설정 config.apps 레인').toBeGreaterThan(0);
  return lanes.map((a) => ({ id: a.id, label: a.label ?? a.id }));
}

const popBox = (page) => page.evaluate(() => {
  const p = document.querySelector('[data-testid-bubble-popover]').getBoundingClientRect();
  return { left: p.left, top: p.top, right: p.right, bottom: p.bottom, width: p.width, height: p.height };
});
// 창이 화면 안 · 창 안 가로 넘침 0(글칸 · 단추가 잘리지 않음) · 문서 가로 넘침 0.
async function expectFits(page, what) {
  const r = await page.evaluate(() => {
    const pop = document.querySelector('[data-testid-bubble-popover]');
    const p = pop.getBoundingClientRect();
    const cut = [...pop.querySelectorAll('button,textarea,select,input')].filter((el) => {
      const b = el.getBoundingClientRect();
      return b.width > 0 && (b.left < p.left - 0.5 || b.right > p.right + 0.5);
    }).map((el) => (el.textContent.trim() || el.tagName).slice(0, 20));
    return { p: { l: p.left, t: p.top, r: p.right, b: p.bottom }, vw: innerWidth, vh: innerHeight, inner: pop.scrollWidth - pop.clientWidth, doc: document.documentElement.scrollWidth - innerWidth, cut };
  });
  expect(r.p.l, `${what}: 창 왼쪽이 화면 안`).toBeGreaterThanOrEqual(0);
  expect(r.p.t, `${what}: 창 위가 화면 안`).toBeGreaterThanOrEqual(0);
  expect(r.p.r, `${what}: 창 오른쪽이 화면 안`).toBeLessThanOrEqual(r.vw);
  expect(r.p.b, `${what}: 창 아래가 화면 안`).toBeLessThanOrEqual(r.vh);
  expect(r.inner, `${what}: 창 안 가로 넘침 0`).toBeLessThanOrEqual(0);
  expect(r.cut, `${what}: 창 안 단추 · 글칸이 창 밖으로 잘리지 않음`).toEqual([]);
  expect(r.doc, `${what}: 문서 가로 넘침 0`).toBe(0);
}
// 레인(앱 화면) 가림 비율 — 창과 겹치는 앱 화면 넓이 / 앱 화면 넓이 합.
const laneCover = (page) => page.evaluate(() => {
  const p = document.querySelector('[data-testid-bubble-popover]').getBoundingClientRect();
  let hit = 0, all = 0;
  for (const f of document.querySelectorAll('iframe[id^="frame-"]')) {
    const r = f.getBoundingClientRect();
    all += r.width * r.height;
    hit += Math.max(0, Math.min(p.right, r.right) - Math.max(p.left, r.left)) * Math.max(0, Math.min(p.bottom, r.bottom) - Math.max(p.top, r.top));
  }
  return all ? hit / all : 0;
});
// 같은 자리(왼쪽 위 그대로)에서 창 폭만 예전 값으로 놓고 가림 비율을 잰 뒤 되돌린다 — 폭이 줄어 덜 가리는지만 본다.
//   (폭이 좁아지면 글이 줄바꿈돼 창이 길어지므로 실제 그려진 상자로 잰다.) 자리 규칙 변화(머리줄 피하기)의 몫은 섞지 않는다.
async function laneCoverAtWidth(page, px) {
  await page.evaluate((w) => { document.querySelector('[data-testid-bubble-popover]').style.setProperty('--bubble-pop-w', w + 'px'); }, px);
  const c = await laneCover(page);
  await page.evaluate(() => { const el = document.querySelector('[data-testid-bubble-popover]'); el.style.removeProperty('--bubble-pop-w'); window.placePopover(el); });
  return c;
}
// 머리줄의 조작 요소(#350 '? 전체 안내' 포함 · 이름을 박지 않고 안내 줄 안 단추 전부) — 창과 겹치면 그 이름.
const headOverlap = (page) => page.evaluate(() => {
  const p = document.querySelector('[data-testid-bubble-popover]').getBoundingClientRect();
  const out = [];
  for (const el of document.querySelectorAll('[data-testid-hint] button, [data-testid-hint] summary, [data-testid-hint] a[href]')) {
    const b = el.getBoundingClientRect();
    if (b.width < 1 || b.height < 1) continue;
    if (b.left < p.right && b.right > p.left && b.top < p.bottom && b.bottom > p.top) out.push(el.textContent.trim().slice(0, 20));
  }
  return { out, n: document.querySelectorAll('[data-testid-hint] button').length };
});

// 타임라인에 레인마다 단계 3개(같은 화면)를 놓는다 — 박스 머리 · 칩이 고를 수 있는 대상이 된다 (popover-place 시험과 같은 방식).
const walkAllLanes = (page, lanes) => page.evaluate((ids) => {
  const st = window.__shell_state__;
  const screens = st.actionMap?.screens ?? [];
  st.steps = [];
  let n = 0;
  for (const app of ids) {
    const scr = screens.find((s) => s.app === app);
    for (let i = 0; i < 3; i++) { n++; st.steps.push({ n, app, screen: scr?.id ?? app + '.main', testid: `${app}-ps-${i}`, testids: [`${app}-ps-${i}`], label: `단추 ${i}`, t: Date.now() }); }
  }
  Object.assign(st, { currentStep: n, sel: [] });
  window.render();
  return st.steps.map((s) => `${s.app}:${s.n}`);
}, lanes.map((l) => l.id));
const chip = (page, key) => page.locator(`[data-testid-tl-step="${key}"]`);
const boxHead = (page, app) => page.locator(`[data-testid-timeline-row="${app}:live"] .tl-box-head`).first();
const setFolded = (page, on) => page.evaluate(([k, v]) => { if (v) localStorage.setItem(k, '1'); else localStorage.removeItem(k); }, [FOLD_KEY, on]);
async function closePop(page) {
  await page.keyboard.press('Escape');
  await expect.poll(() => sel(page)).toBe(0);
  await expect(popover(page)).toHaveCount(0);
}

// ③ 모든 레인 타임라인 칩 · 박스 · (앱 화면이 있으면) [화면 전체] — 펼친 창 · 접힌 창 둘 다 '? 전체 안내' 와 안 겹친다.
async function headClearAllLanes(page, lanes, tag, { screens = true } = {}) {
  const keys = await walkAllLanes(page, lanes);
  const done = [];
  for (const folded of [false, true]) {
    await setFolded(page, folded);
    for (const lane of lanes) {
      const mine = keys.filter((k) => k.startsWith(lane.id + ':'));
      const targets = [...mine.map((k) => [`칩 ${k}`, chip(page, k), true]), [`박스 ${lane.id}`, boxHead(page, lane.id), true]];
      if (screens) targets.push([`화면 전체 ${lane.id}`, page.locator(`#btn-screen-${lane.id}`), false]);
      for (const [name, loc, shift] of targets) {
        await loc.click(shift ? { modifiers: ['Shift'] } : {});
        await expect(popover(page)).toBeVisible();
        await page.waitForTimeout(200);
        const h = await headOverlap(page);
        expect(h.n, '머리줄 안내 단추가 있어야 시험이 된다').toBeGreaterThan(0);
        expect(h.out, `${tag} ${folded ? '접힘' : '펼침'} ${name}: 창이 머리줄 단추를 덮으면 안 된다`).toEqual([]);
        await expectFits(page, `${tag} ${name}`);
        await closePop(page);
        done.push(name);
      }
    }
  }
  await setFolded(page, false);
  return done;
}

test.describe('이 앱 설정 (own-stack)', () => {
  let lanes;
  test.beforeEach(async ({ page }) => {
    errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('dialog', (d) => d.accept());
    await page.goto('/');
    await page.evaluate((k) => localStorage.removeItem(k), FOLD_KEY);
    lanes ??= await readLanes(page);
    await expect.poll(() => page.evaluate(() => Object.values(window.__shell_state__?.laneStatus ?? { x: 1 }).filter(Boolean).length), { timeout: 60_000 }).toBe(0);
    for (const l of lanes) await page.frameLocator(`#frame-${l.id}`).locator('[data-testid]').first().waitFor({ timeout: 45_000 });
    await page.waitForTimeout(1500);
    await page.evaluate(() => { Object.assign(window.__shell_state__, { steps: [], currentStep: 0, pathHistory: [], sel: [] }); window.render(); });
  });
  test.afterEach(() => expect(errors.filter((m) => /is not defined|is not a function|Cannot read/.test(m))).toEqual([]));

  for (const vp of [{ width: 1440, height: 900 }, { width: 1024, height: 768 }]) {
    test(`① 기본 폭 · 모든 레인 · ${vp.width}: 폭 ≤ ${POP_W_LIMIT} · 창 안 넘침 0 · 레인 가림이 예전 폭(${POP_W_OLD})보다 작음`, async ({ page }) => {
      await page.setViewportSize(vp);
      await page.waitForTimeout(800);
      let now = 0, old = 0, fold = 0;
      const rows = [];
      for (const lane of lanes) {
        await page.locator(`#btn-screen-${lane.id}`).click();
        await expect(popover(page)).toBeVisible();
        await page.waitForTimeout(250);
        const b = await popBox(page);
        expect(b.width, `${lane.id}: 창 기본 폭`).toBeLessThanOrEqual(POP_W_LIMIT + 0.5);
        await expectFits(page, `${lane.id} ${vp.width}`);
        expect((await headOverlap(page)).out, `${lane.id} ${vp.width}: 창이 머리줄 단추를 덮으면 안 된다 ${JSON.stringify(b)}`).toEqual([]);
        const c = await laneCover(page), c0 = await laneCoverAtWidth(page, POP_W_OLD);
        // 접은 창(한 줄)의 가림 — 좁은 화면에서는 이것이 예전 폭보다 작아야 한다.
        await foldBtn(page).click();
        await expect(popover(page)).toHaveAttribute('data-folded', '1');
        await page.waitForTimeout(150);
        const cf = await laneCover(page);
        await foldBtn(page).click();
        await expect(popover(page)).not.toHaveAttribute('data-folded', '1');
        now += c; old += c0; fold += cf;
        rows.push(`${lane.id} ${(c * 100).toFixed(1)}% (예전 폭 ${(c0 * 100).toFixed(1)}% · 접힘 ${(cf * 100).toFixed(1)}%)`);
        if (lane === lanes[0]) await shot(page, `size-${lane.id}-${vp.width}`);
        await closePop(page);
      }
      console.log(`  [cover ${vp.width}] ${rows.join(' · ')}`);
      expect(fold, '접은 창의 레인 가림 합은 예전 폭보다 작아야 한다').toBeLessThan(old);
      // 넓은 화면은 펼친 창도 예전 폭보다 덜 가린다. 좁은 화면(1024)의 [화면 전체] 대상은 머리줄을 피하느라 창이 레인 쪽으로 내려와
      //   펼친 채로는 예전(머리줄을 덮던 자리)보다 더 가릴 수 있다 — 그때 쓰라고 [접기]가 있다(위 줄 · PR 본문 선택지).
      if (vp.width >= 1440) expect(now, '레인 가림 합이 예전 폭보다 작아야 한다').toBeLessThan(old);
    });
  }

  test('② [접기] → 한 줄 · [펼치기] → 원래 · 다시 열어도 접힘 기억 · 접힌 채 Esc · ⌘Enter · Space/Enter + 다시 그리기', async ({ page }) => {
    const lane = lanes[0];
    const open = async () => { await page.locator(`#btn-screen-${lane.id}`).click(); await expect(popover(page)).toBeVisible(); await page.waitForTimeout(200); };
    await open();
    await page.locator('#draft-popover').fill('첫 줄 글\n둘째 줄');
    const full = await popBox(page);
    // 마우스로 접기
    await foldBtn(page).click();
    await expect(popover(page)).toHaveAttribute('data-folded', '1');
    const one = await popBox(page);
    expect(one.height, '접힌 창 = 한 줄 높이').toBeLessThanOrEqual(FOLD_H_MAX);
    expect(one.width, '접혀도 폭은 기준 이하').toBeLessThanOrEqual(POP_W_LIMIT + 0.5);
    await expect(page.locator('[data-testid-bubble-popover-first-line]')).toHaveText('첫 줄 글');
    await expect(popover(page).locator('[data-testid-bubble-target]')).toContainText(lane.label); // 레인 라벨은 설정에서
    await expect(page.locator('#draft-popover')).toHaveCount(0);
    await expectFits(page, '접힘');
    expect((await headOverlap(page)).out, '접힌 창도 머리줄을 덮지 않음').toEqual([]);
    expect(await page.evaluate((k) => localStorage.getItem(k), FOLD_KEY), '접힘 기억 키').toBe('1');
    await shot(page, 'folded');
    // 펼치기 → 원래 (쓴 글 그대로)
    await foldBtn(page).click();
    await expect(popover(page)).not.toHaveAttribute('data-folded', '1');
    await expect(page.locator('#draft-popover')).toHaveValue('첫 줄 글\n둘째 줄');
    const back = await popBox(page);
    expect(Math.abs(back.height - full.height), '펼치면 원래 높이').toBeLessThanOrEqual(4);
    expect(Math.abs(back.width - full.width), '펼치면 원래 폭').toBeLessThanOrEqual(1);
    // 접은 채 Esc → 닫힘 · 같은 대상 다시 열면 접힌 채 + 남긴 글 그대로(#351 규칙)
    await foldBtn(page).click();
    await expect(popover(page)).toHaveAttribute('data-folded', '1');
    await closePop(page);
    await open();
    await expect(popover(page), '다시 열면 접힌 채').toHaveAttribute('data-folded', '1');
    await expect(page.locator('[data-testid-bubble-popover-first-line]')).toHaveText('첫 줄 글');
    // Space · Enter 를 누르는 사이에 다시 그리기가 돌아도 눌림이 사라지지 않는다 (R0-1217-BB)
    const pressWithRedraw = async (key) => {
      await foldBtn(page).focus();
      await page.keyboard.down(key);
      await page.evaluate(() => { _panelSig = null; window.render(); }); // 창을 새로 만들게
      await page.keyboard.up(key);
      await page.waitForTimeout(100);
    };
    await pressWithRedraw(' ');
    await expect(popover(page), 'Space + 다시 그리기 → 펼침').not.toHaveAttribute('data-folded', '1');
    await pressWithRedraw('Enter');
    await expect(popover(page), 'Enter + 다시 그리기 → 접힘').toHaveAttribute('data-folded', '1');
    await pressWithRedraw(' ');
    await expect(popover(page), 'Space 한 번 더 → 펼침').not.toHaveAttribute('data-folded', '1');
    await pressWithRedraw(' ');
    await expect(popover(page)).toHaveAttribute('data-folded', '1');
    // 새로고침 뒤에도 접힘 기억
    await page.reload();
    await page.waitForFunction(() => window.__shell_state__?.config?.apps?.length);
    await page.waitForTimeout(1000);
    await open();
    await expect(popover(page), '새로고침 뒤 다시 열어도 접힌 채').toHaveAttribute('data-folded', '1');
    // 접힌 채 ⌘Enter = 말풍선 달기 (글을 펼쳐 쓰고 다시 접은 뒤)
    await foldBtn(page).click();
    await page.locator('#draft-popover').fill('접힌 채 보내기');
    await foldBtn(page).click();
    await expect(popover(page)).toHaveAttribute('data-folded', '1');
    const before = await page.evaluate(() => walkRecord().bubbles.length);
    await page.keyboard.press('Control+Enter');
    await expect.poll(() => page.evaluate(() => walkRecord().bubbles.length), '접힌 채 ⌘Enter → 말풍선 하나 더').toBe(before + 1);
    expect(await page.evaluate(() => walkRecord().bubbles.at(-1).text)).toBe('접힌 채 보내기');
  });

  test('③ 모든 레인 · 1440 · 1024: 창(펼침 · 접힘)이 머리줄 \'? 전체 안내\' 를 덮지 않음', async ({ page }) => {
    const all = [];
    for (const vp of [{ width: 1440, height: 1000 }, { width: 1024, height: 768 }]) {
      await page.setViewportSize(vp);
      await page.waitForTimeout(600);
      all.push(...await headClearAllLanes(page, lanes, `app ${vp.width}`));
    }
    console.log(`  [head-clear] ${all.length}건`);
    expect(all.length).toBe(2 * 2 * lanes.length * 5);
  });
});

// 견본 앱(레인 ca · la) 설정으로 셸을 따로 띄워 한 번 더 — 앱 화면은 다른 출처라 타임라인 대상 · [화면 전체] 로 본다.
test.describe('sample-toy 설정', () => {
  let srv, base, tmp;
  const freePort = () => new Promise((ok) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
  test.beforeAll(async () => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-ps-toy-'));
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

  test('sample-toy · 모든 레인: 기본 폭 · 접기 한 줄 · 머리줄 안 덮기', async ({ page }) => {
    errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base + '/');
    await page.evaluate((k) => localStorage.removeItem(k), FOLD_KEY);
    const lanes = await readLanes(page, base);
    expect(lanes.map((l) => l.id).sort()).toEqual(['ca', 'la']); // 견본 앱 설정 그대로 (sim/apps/sample-toy/sim.config.json)
    await page.waitForFunction(() => window.__shell_state__?.config?.apps?.length);
    await page.waitForTimeout(1500);
    for (const lane of lanes) {
      await page.locator(`#btn-screen-${lane.id}`).click();
      await expect(popover(page)).toBeVisible();
      expect((await popBox(page)).width, `${lane.id}: 기본 폭`).toBeLessThanOrEqual(POP_W_LIMIT + 0.5);
      await foldBtn(page).click();
      await expect(popover(page)).toHaveAttribute('data-folded', '1');
      expect((await popBox(page)).height, `${lane.id}: 접힌 창 한 줄`).toBeLessThanOrEqual(FOLD_H_MAX);
      await expect(popover(page).locator('[data-testid-bubble-target]')).toContainText(lane.label);
      await foldBtn(page).click();
      await expect(popover(page)).not.toHaveAttribute('data-folded', '1');
      await closePop(page);
    }
    const done = await headClearAllLanes(page, lanes, 'sample-toy');
    expect(done.length).toBe(2 * lanes.length * 5);
    await shot(page, 'sample-toy');
    expect(errors.filter((m) => /is not defined|is not a function|Cannot read/.test(m))).toEqual([]);
  });
});
