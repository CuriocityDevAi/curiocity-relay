// M0-1217-AB · 말풍선 창이 손님 화면을 덜 가린다 (백로그 docs/plans/sim-usability-backlog-20261217.md 6번 · Kyu 12-18 (가))
//   ① 기본 폭이 기준(320px) 이하 · 창 안 가로 넘침 0 · 실제로 놓인 자리에서 레인마다 가림 ≤ main(폭 380 · 예전 자리 · main-spot.mjs) — [화면 전체] · 앱 안 요소 (M0-1218-B)
//   ② [접기] → 한 줄 높이 · [펼치기] → 원래 · 다시 열어도(새로고침 포함) 접힘 기억 · 접힌 채 Esc · ⌘Enter · Space/Enter 와 다시 그리기 겹침
//   ③ 창이 머리줄의 누를 수 있는 것('? 전체 안내' · '시험으로 보내기' 체크칸 · [오케에게 보내기] · 펼친 안내)과 안 겹친다
//   ④ 접힌 채 C → 펼치고 글 칸 · 보내기 대기(⌘O) 중 접힌 채 ⌘Enter → 말풍선만 달림
// 레인은 설정에서 읽고 모든 레인을 돈다 (레인 수 · 이름을 박지 않는다). 견본 앱(sim/apps/sample-toy)으로도 한 번 돈다.
// 실행: npx playwright test -c scripts/__tests__/sim-flow2-popover-size (스스로 새 DB · 빈 채널로 한 벌 띄운다)
import { test, expect } from '@playwright/test';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAIN_H, MAIN_W, mainSpot } from './main-spot.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const SHOTS = process.env.SHOT_DIR;
const shot = (page, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png` }) : null);
const POP_W_LIMIT = 320;  // 기본 폭 기준 (popover.css --bubble-pop-w)
const COVER_EPS = 0.0005; // 가림 비교의 반올림 여유 (0.05%p)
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
// 레인(앱 화면)마다 가림 비율 — 상자 하나가 그 앱 화면 넓이의 얼마를 덮나 { 레인: 0~1 }. box 를 안 주면 지금 창.
const laneCovers = (page, box = null) => page.evaluate((at) => {
  const r0 = document.querySelector('[data-testid-bubble-popover]').getBoundingClientRect();
  const p = at ? { left: at.left, top: at.top, right: at.left + at.width, bottom: at.top + at.height } : r0;
  return Object.fromEntries([...document.querySelectorAll('iframe[id^="frame-"]')].map((f) => {
    const r = f.getBoundingClientRect();
    return [f.id.slice('frame-'.length), Math.max(0, Math.min(p.right, r.right) - Math.max(p.left, r.left)) * Math.max(0, Math.min(p.bottom, r.bottom) - Math.max(p.top, r.top)) / Math.max(1, r.width * r.height)];
  }));
}, box);
const pct = (c) => Object.entries(c).map(([k, v]) => `${k} ${(v * 100).toFixed(1)}`).join(' · ');
// 앱 화면 안에서 Shift+클릭할 거리 — 보이는 말단 testid · 글자 요소 중 앞 · 가운데 · 끝 하나씩 (앱 이름 · testid 를 박지 않는다).
const APP_PICKS = [0, 0.5, 0.95];
async function markAppPicks(page, laneId) {
  const frame = await (await page.locator(`#frame-${laneId}`).elementHandle()).contentFrame();
  return frame.evaluate((at) => {
    document.querySelectorAll('[data-ps-pick]').forEach((e) => e.removeAttribute('data-ps-pick'));
    const vis = [...document.body.querySelectorAll('[data-testid],button,a[href],input,h1,h2,h3,p,span')].filter((el) => {
      const r = el.getBoundingClientRect();
      if (r.width < 24 || r.height < 12 || r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight || r.width * r.height > 0.25 * innerWidth * innerHeight) return false;
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return hit && (hit === el || el.contains(hit));
    });
    const leaf = vis.filter((el) => !vis.some((o) => o !== el && el.contains(o)));
    const picks = [...new Set(at.map((k) => leaf[Math.floor(leaf.length * k)]).filter(Boolean))];
    picks.forEach((el, i) => el.setAttribute('data-ps-pick', String(i)));
    return picks.length;
  }, APP_PICKS);
}
// 머리줄에서 누를 수 있는 것(안내 줄 단추 · 펼친 안내 · 체크칸과 그 글 · 보내기 단추) — 창과 겹치면 그 이름.
const headOverlap = (page) => page.evaluate(() => {
  const p = document.querySelector('[data-testid-bubble-popover]').getBoundingClientRect();
  const all = [...document.querySelectorAll('[data-testid-hint] button, [data-testid-hint] summary, [data-testid-hint] a[href], [data-testid-hint-full], [data-testid-send-test], [data-testid-send-btn], [data-slot="header"] button')];
  const out = [];
  for (const el of all) {
    const b = el.getBoundingClientRect();
    if (b.width < 1 || b.height < 1) continue;
    if (b.left < p.right && b.right > p.left && b.top < p.bottom && b.bottom > p.top) out.push(el.textContent.trim().slice(0, 20));
  }
  const has = (q) => document.querySelectorAll(q).length;
  return { out, n: Math.min(has('[data-testid-hint] button'), has('[data-testid-send-test]'), has('[data-testid-send-btn]')) };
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

  for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }, { width: 1024, height: 768 }]) {
    test(`① 기본 폭 · 모든 레인 · ${vp.width}: 폭 ≤ ${POP_W_LIMIT} · 창 안 넘침 0 · 실제 자리의 레인 가림 ≤ main(폭 ${MAIN_W})`, async ({ page }) => {
      await page.setViewportSize(vp);
      await page.waitForTimeout(800);
      let spots = 0;
      const worse = [];
      for (const lane of lanes) {
        const n = await markAppPicks(page, lane.id);
        expect(n, `${lane.id} 화면에 Shift+클릭으로 고를 거리`).toBeGreaterThan(0);
        for (const at of ['screen', ...Array(n).keys()]) {
          if (at === 'screen') await page.locator(`#btn-screen-${lane.id}`).click();
          else await page.frameLocator(`#frame-${lane.id}`).locator(`[data-ps-pick="${at}"]`).click({ modifiers: ['Shift'] });
          await expect(popover(page)).toBeVisible();
          await page.waitForTimeout(200);
          const what = `${vp.width} ${lane.id} ${at === 'screen' ? '[화면 전체]' : '앱 안 ' + at}`;
          const b = await popBox(page);
          expect(b.width, `${what}: 창 기본 폭`).toBeLessThanOrEqual(POP_W_LIMIT + 0.5);
          await expectFits(page, what);
          expect((await headOverlap(page)).out, `${what}: 창이 머리줄 단추를 덮으면 안 된다 ${JSON.stringify(b)}`).toEqual([]);
          const was = await page.evaluate(mainSpot, [MAIN_W, at === 'screen' ? MAIN_H.screen : MAIN_H.app]);
          const now = await laneCovers(page), old = await laneCovers(page, was);
          console.log(`  [cover] ${what}: 지금 ${pct(now)} (y=${Math.round(b.top)}) | main ${pct(old)} (${was.left},${was.top})`);
          for (const id of Object.keys(now)) if (now[id] > old[id] + COVER_EPS) worse.push(`${what} → ${id}: ${(now[id] * 100).toFixed(2)}% > main ${(old[id] * 100).toFixed(2)}%`);
          if (lane === lanes[0] && at === 0) await shot(page, `size-app-${lane.id}-${vp.width}`);
          if (at === 'screen') await shot(page, `size-screen-${lane.id}-${vp.width}`);
          await closePop(page);
          spots++;
        }
      }
      expect(worse, `펼친 창이 main 보다 레인을 더 가리는 자리 (${spots} 자리 중)`).toEqual([]);
      expect(spots, '레인마다 [화면 전체] + 앱 안 요소').toBeGreaterThanOrEqual(lanes.length * 2);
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

  for (const vp of [{ width: 1440, height: 1000 }, { width: 1280, height: 800 }, { width: 1024, height: 768 }]) {
    test(`③ 모든 레인 · ${vp.width}: 창(펼침 · 접힘)이 머리줄의 누를 수 있는 것을 덮지 않음`, async ({ page }) => {
      await page.setViewportSize(vp);
      await page.waitForTimeout(600);
      const all = await headClearAllLanes(page, lanes, `app ${vp.width}`);
      expect(all.length).toBe(2 * lanes.length * 5);
    });
  }

  test('③ 전체 안내를 펼친 채: 창이 펼친 안내를 덮지 않음 · 모든 레인 [화면 전체]', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.locator('[data-testid-hint-toggle]').click();
    await expect(page.locator('[data-testid-hint-full]')).toBeVisible();
    for (const lane of lanes) {
      await page.locator(`#btn-screen-${lane.id}`).click();
      await expect(popover(page)).toBeVisible();
      await page.waitForTimeout(200);
      await expect(page.locator('[data-testid-hint-full]')).toBeVisible();
      expect((await headOverlap(page)).out, `${lane.id}: 펼친 안내`).toEqual([]);
      await expectFits(page, `펼친 안내 ${lane.id}`);
      await page.evaluate(() => { clearSel(); });
      await expect(popover(page)).toHaveCount(0);
    }
  });

  test('④ 접힌 채 C → 펼치고 글 칸 · 보내기 대기(⌘O) 중 접힌 채 ⌘Enter → 말풍선만 달리고 오케에게 안 보냄', async ({ page }) => {
    const lane = lanes[0];
    await page.evaluate(() => { window.__sent = 0; window.sendToOke = () => { window.__sent++; }; });
    await page.locator(`#btn-screen-${lane.id}`).click();
    await foldBtn(page).click();
    await expect(popover(page)).toHaveAttribute('data-folded', '1');
    await page.keyboard.press('c');
    await expect(popover(page), 'C → 펼침').not.toHaveAttribute('data-folded', '1');
    await expect(page.locator('#draft-popover')).toBeFocused();
    await expect(page.locator('#draft-popover'), 'c 글자가 들어가지 않음').toHaveValue('');
    await page.keyboard.type('대기 중 달기');
    await foldBtn(page).click();
    await expect(popover(page)).toHaveAttribute('data-folded', '1');
    await page.keyboard.press('Control+o');
    expect(await page.evaluate(() => window.__shell_state__.armed), '보내기 대기').toBe('send');
    const before = await page.evaluate(() => walkRecord().bubbles.length);
    await page.keyboard.press('Control+Enter');
    await expect.poll(() => page.evaluate(() => walkRecord().bubbles.length)).toBe(before + 1);
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => window.__sent), '오케에게 보내기는 안 불림').toBe(0);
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
