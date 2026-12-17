// M3-1217-MA · 설계심 2단계 일감 D — 말풍선이 없어도 실패 저장 창에서 바로 쓰기 (계획서 docs/plans/sim-stage2-plan-20261217.md 4(a)-라 · 8절).
// 실행: npx playwright test -c scripts/__tests__/sim-flow2-fail-direct [--project meros-pos-cd|sample-toy]
//   앱 설정마다 project 하나 (../sim-flow2-timeline-select/app-stacks.mjs) — 고른 앱만 스스로 한 벌 띄운다 (M3-1217-R).
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { readLanes, frameOf, waitLanes, ensureMap } from '../sim-flow2-timeline-select/lanes.mjs';
import { envOf } from '../sim-flow2-timeline-select/app-stacks.mjs';

const SHOTS = process.env.SHOT_DIR;
const tid = (page, name, value) => page.locator(value === undefined ? `[data-testid-${name}]` : `[data-testid-${name}="${value}"]`);
const shot = (page, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png` }) : null);
const popover = (page) => tid(page, 'bubble-popover');
const shell = (page, fn) => page.evaluate(fn);
// M3-1217-OA · 범용 2항 — 레인은 설정에서 읽는다 (그리는 레인 = 서버가 고른 레인 · 없으면 config.apps 전부).
// 걷는 레인 = 설정의 첫 레인. 무엇을 누를지(walk) · 다 떴다고 볼 것(ready)은 project 설정에 데이터로 있다 — 레인 · 앱 이름은 박지 않는다.
// walk 가 없는 앱(누른 것이 단계로 안 잡히는 바깥 주소 레인)은 지도 화면의 testid 로 단계 2개를 만들어 넣는다.
let LANES = [], META = {}, errors = [];

test.beforeEach(async ({ page }, info) => {
  META = info.project.metadata;
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.evaluate(() => { localStorage.removeItem('sim.bubbleList.open'); localStorage.removeItem('__shell_walk__'); });
  await page.reload();
  LANES = await readLanes(page);
  await waitLanes(page, LANES, META.ready);
  await ensureMap(page, LANES);
  await page.evaluate(() => { window.takeEvidence(); Object.assign(window.__shell_state__, { steps: [], currentStep: 0, pathHistory: [] }); window.render(); });
});
test.afterEach(() => expect(errors.filter((m) => /is not defined|is not a function|Cannot read/.test(m))).toEqual([]));

// 첫 레인에서 두 단계 — walk 가 있으면 실제로 누르고, 없으면 지도 화면의 testid 로 단계를 만든다
async function walkTwo(page) {
  const lane = frameOf(page, LANES[0]);
  if (META.walk) {
    for (const w of META.walk) {
      const el = w.testid ? lane.getByTestId(w.testid) : lane.locator(w.css).filter({ hasText: new RegExp(w.text, 'i') }).first();
      await el.click();
      await page.waitForTimeout(900);
    }
    return;
  }
  await page.evaluate((A) => {
    const st = window.__shell_state__, scr = st.actionMap.screens.find((s) => s.app === A);
    const tids = scr.actions.flatMap((a) => a.testids ?? []);
    st.steps = [0, 1].map((i) => ({ n: i + 1, app: A, screen: scr.id, testid: tids[i % tids.length], testids: [tids[i % tids.length]], label: tids[i % tids.length], t: Date.now() }));
    st.currentStep = 2;
    window.render();
  }, LANES[0]);
}
// 말풍선 없이 두 단계 걷고 [실패로 종료]
async function walkAndFail(page) {
  await walkTwo(page);
  const steps = await shell(page, () => window.__shell_state__.steps.length);
  expect(steps).toBeGreaterThanOrEqual(2);
  expect(await shell(page, () => window.__shell_state__.bubbles.length)).toBe(0);
  await tid(page, 'end-fail').click();
  await expect(tid(page, 'fail-panel')).toBeVisible();
  return steps;
}
// 걸은 단계의 레인 — 단계 기록에서 읽는다 (설정 레인 중 하나여야 함)
async function appOfStep(page, n) {
  const app = await page.evaluate((k) => window.__shell_state__.steps.find((s) => s.n === k)?.app, n);
  expect(LANES).toContain(app);
  return app;
}
// 설정의 모든 레인 — 프레임이 하나씩 · 보이고 · 화면(뷰포트) 안
async function everyLaneOnScreen(page, width, height) {
  const drawn = await page.locator('iframe[data-app]').evaluateAll((els) => els.map((e) => e.dataset.app));
  expect([...drawn].sort(), '그려진 레인 = 설정 레인').toEqual([...LANES].sort());
  for (const id of LANES) {
    const f = page.locator(`#frame-${id}`);
    await expect(f, `레인 ${id} 프레임`).toBeVisible();
    const r = await f.boundingBox();
    expect(r.width, `레인 ${id} 폭`).toBeGreaterThan(0);
    expect(r.x, `레인 ${id} 왼쪽`).toBeGreaterThanOrEqual(0);
    expect(r.x + r.width, `레인 ${id} 오른쪽`).toBeLessThanOrEqual(width);
    expect(r.y, `레인 ${id} 위`).toBeGreaterThanOrEqual(0);
    expect(r.y, `레인 ${id} 위쪽이 화면 안`).toBeLessThan(height);
  }
}
// 팝업이 실패 창 위에 떠 있다 — 팝업 가운데를 눌렀을 때 맞는 것이 팝업 안
const popoverOnTop = (page) => popover(page).evaluate((el) => {
  const r = el.getBoundingClientRect();
  return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
});

test('말풍선 0개로 실패 창 → [+ 여기서 바로 쓰기] → 단계 고르고 글 → 저장 단추 켜짐 · 보낸 payload 에 tl-action 대상', async ({ page }) => {
  const steps = await walkAndFail(page);
  const write = tid(page, 'fp-write', 'first');
  await expect(write).toHaveText('+ 여기서 바로 쓰기');
  await expect(tid(page, 'fp-empty')).toBeVisible();
  await expect(tid(page, 'fp-save')).toBeDisabled();
  await shot(page, 'fail-direct-button-1440');

  await write.click();
  const pick = tid(page, 'fp-step');
  await expect(pick).toBeVisible();
  await expect(pick.locator('option')).toHaveCount(steps);
  await expect(pick).toHaveValue(String(steps)); // 기본 = 마지막 단계
  await expect(popover(page)).toBeVisible();
  expect(await popoverOnTop(page)).toBe(true);
  await expect(tid(page, 'fail-panel')).toBeVisible(); // 실패 창은 그대로
  const sel = await shell(page, () => window.__shell_state__.sel);
  expect(sel).toHaveLength(1);
  expect(sel[0]).toMatchObject({ kind: 'tl-action', step: steps, app: await appOfStep(page, steps) });
  expect(Object.keys(sel[0]).sort()).toEqual(['action_id', 'app', 'kind', 'screen_id', 'step', 'testid']);

  // 단계 1 로 바꾸기 — 대상이 바뀐다
  await pick.selectOption('1');
  await expect.poll(() => shell(page, () => window.__shell_state__.sel[0]?.step)).toBe(1);
  await expect(popover(page)).toBeVisible();
  await expect(tid(page, 'fp-step')).toHaveValue('1');
  await page.locator('#draft-popover').fill('여기서 바로 쓴 말');
  await page.locator('#draft-expected').fill('다음 화면이 떠야 함');
  await shot(page, 'fail-direct-popover-1440');
  await tid(page, 'bubble-popover-save').click();

  // 말풍선 1개 · 실패 창 다시 그려져 저장 단추 켜짐 · 고르기 칸 접힘 · 더 달기 단추
  await expect(popover(page)).toHaveCount(0);
  await expect(tid(page, 'fail-panel')).toBeVisible();
  await expect(page.locator('[data-testid-fp-card]')).toHaveCount(1);
  await expect(tid(page, 'fp-save')).toBeEnabled();
  await expect(tid(page, 'fp-step')).toHaveCount(0);
  await expect(tid(page, 'fp-empty')).toHaveCount(0);
  await expect(tid(page, 'fp-write', 'more')).toBeVisible();
  await expect(page.locator('[data-testid-fp-card]')).toContainText('단계 1');
  const b = await shell(page, () => window.__shell_state__.bubbles[0]);
  expect(b.step).toBe(1);
  expect(b.targets[0].kind).toBe('tl-action');
  await shot(page, 'fail-direct-saved-1440');

  const req = page.waitForRequest((r) => r.url().endsWith('/sim/failures') && r.method() === 'POST');
  await tid(page, 'fp-save').click();
  const body = (await req).postDataJSON();
  expect(body.bubbles).toHaveLength(1);
  expect(body.bubbles[0].text).toBe('여기서 바로 쓴 말');
  expect(body.bubbles[0].expected).toBe('다음 화면이 떠야 함');
  expect(body.bubbles[0].step).toBe(1);
  expect(body.bubbles[0].targets[0]).toMatchObject({ kind: 'tl-action', step: 1, app: await appOfStep(page, 1) });
  await expect(tid(page, 'fail-panel')).toHaveCount(0, { timeout: 30_000 });

  // 채널에 실린 실패 케이스 — 그 말풍선 대상에 kind:'tl-action'
  const CHANNEL = process.env[envOf(test.info().project.name).channel];
  if (CHANNEL && fs.existsSync(path.join(CHANNEL, 'fails'))) {
    const cases = fs.readdirSync(path.join(CHANNEL, 'fails')).map((id) => JSON.parse(fs.readFileSync(path.join(CHANNEL, 'fails', id, 'case.json'), 'utf8')));
    const mine = cases.find((c) => (c.bubbles ?? []).some((x) => x.text === '여기서 바로 쓴 말'));
    expect(mine, '채널 fails/*/case.json').toBeTruthy();
    expect(mine.bubbles.find((x) => x.text === '여기서 바로 쓴 말').targets[0].kind).toBe('tl-action');
  }
});

test('바로 쓰기를 닫으면(취소) 말풍선이 안 생기고 저장 단추는 꺼진 채', async ({ page }) => {
  await walkAndFail(page);
  await tid(page, 'fp-write', 'first').click();
  await expect(popover(page)).toBeVisible();
  await page.locator('#draft-popover').fill('안 달 말');
  await tid(page, 'bubble-popover-cancel').click();
  await expect(popover(page)).toHaveCount(0);
  await expect(tid(page, 'fail-panel')).toBeVisible();
  expect(await shell(page, () => window.__shell_state__.bubbles.length)).toBe(0);
  await expect(page.locator('[data-testid-fp-card]')).toHaveCount(0);
  await expect(tid(page, 'fp-save')).toBeDisabled();
  await expect(tid(page, 'fp-step')).toHaveCount(0);
  await expect(tid(page, 'fp-write', 'first')).toBeVisible();
  // 실패 창 [취소] 도 그대로 — 걷던 경로는 남는다
  await tid(page, 'fp-cancel').click();
  await expect(tid(page, 'fail-panel')).toHaveCount(0);
  expect(await shell(page, () => window.__shell_state__.steps.length)).toBeGreaterThanOrEqual(2);
});

for (const width of [1024, 1440]) {
  test(`${width} · 설정의 모든 레인이 보임 · 실패 창 + 단계 고르기 + 팝업 — 가로 넘침 0 · 팝업이 화면 안`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.reload();
    await waitLanes(page, LANES, META.ready);
    await ensureMap(page, LANES);
    await page.evaluate(() => { window.takeEvidence(); Object.assign(window.__shell_state__, { steps: [], currentStep: 0, pathHistory: [] }); window.render(); });
    await everyLaneOnScreen(page, width, 900);
    await walkAndFail(page);
    const scroll = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(await scroll()).toBe(0);
    await tid(page, 'fp-write', 'first').click();
    await expect(popover(page)).toBeVisible();
    await expect(tid(page, 'fp-step')).toBeVisible();
    expect(await scroll()).toBe(0);
    await everyLaneOnScreen(page, width, 900); // 실패 창 · 팝업을 연 뒤에도 모든 레인이 화면 안 (M1-1217-X nit 1)
    const b = await popover(page).boundingBox();
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(width);
    expect(await popoverOnTop(page)).toBe(true);
    await shot(page, `fail-direct-pick-${width}`);
  });
}
