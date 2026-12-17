// M2-1217-AE · 설계심 2단계 일감 C — 타임라인의 화면 박스 · 액션 칩을 Shift+클릭 · Shift+드래그로 골라 말풍선 달기.
// 계획서 docs/plans/sim-stage2-plan-20261217.md 3-4 · 4(a) · 8절 stage2-timeline-select.e2e.spec.mjs
// 실행: npx playwright test -c scripts/__tests__/sim-flow2-timeline-select [--project meros-pos-cd|sample-toy]
//   앱 설정마다 project 하나 (app-stacks.mjs) — 고른 앱만 스스로 한 벌 띄운다. 레인 id · 이름 · 단계 사진 키는 모두 설정에서 읽는다 (M3-1217-R).
import { test, expect } from '@playwright/test';
import { readLanes, waitLanes, ensureMap } from './lanes.mjs';

const SHOTS = process.env.SHOT_DIR;
const tid = (page, name, value) => page.locator(value === undefined ? `[data-testid-${name}]` : `[data-testid-${name}="${value}"]`);
const shot = (page, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png` }) : null);
const popover = (page) => tid(page, 'bubble-popover');
const sel = (page) => page.evaluate(() => window.__shell_state__.sel.map((t) => ({ ...t })));
let errors = [];
// 1×1 흰 점 — 단계 사진 자리 (실제 __step__ 사진과 같은 dataUrl 모양)
const DOT = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=';

// 두 레인을 걸은 경로를 지도에 있는 화면 · 버튼으로 만든다 — 첫 레인 화면 하나에 단계 3개 · 둘째 레인 화면에 단계 1개.
// 레인 id 는 설정(config.apps)에서 읽는다 — A = 첫 레인 · B = 둘째 레인 (앱 이름을 시험에 박지 않는다 · M0-1217-PBA nit 1).
// 화면의 testid 가 3개보다 적으면 돌려 쓴다 (견본 앱 레인은 버튼이 둘뿐).
let A, B;
async function walkTwoLanes(page) {
  return page.evaluate(([dot, A, B]) => {
    const st = window.__shell_state__;
    const screens = st.actionMap.screens;
    const tids = (s) => { const out = []; const walk = (as) => as.forEach((a) => { (a.testids ?? []).forEach((t) => out.push(t)); walk(a.children ?? []); }); walk(s.actions ?? []); return out; };
    const firstScr = screens.find((s) => s.app === A && tids(s).length >= 3) ?? screens.find((s) => s.app === A && tids(s).length);
    const secondScr = screens.find((s) => s.app === B && s.name);
    const pt = tids(firstScr), t = (i) => pt[i % pt.length];
    const step = (n, app, scr, testid) => ({ n, app, screen: scr.id, testid, testids: [testid], label: testid, t: Date.now() });
    st.steps = [step(1, A, firstScr, t(0)), step(2, A, firstScr, t(1)), step(3, A, firstScr, t(2)), step(4, B, secondScr, B + '-tap')];
    st.currentStep = 4;
    st.stepShots = { ['2:' + A]: dot };
    window.render();
    return { first: firstScr.name, second: secondScr.name, firstId: firstScr.id, secondId: secondScr.id, firstLane: window.laneLabel(A), secondLane: window.laneLabel(B) };
  }, [DOT, A, B]);
}
const boxHead = (page, app) => page.locator(`[data-testid-timeline-row="${app}:live"] .tl-box-head`).first();
const chip = (page, app, n) => tid(page, 'tl-step', `${app}:${n}`);

test.beforeEach(async ({ page }, info) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.evaluate(() => { localStorage.removeItem('__shell_walk__'); });
  await page.reload();
  await page.waitForFunction(() => (window.__shell_state__?.config?.apps ?? []).length > 0);
  const lanes = await readLanes(page);
  expect(lanes.length, '레인 2개 이상인 앱 설정').toBeGreaterThanOrEqual(2);
  [A, B] = lanes;
  await waitLanes(page, lanes, info.project.metadata.ready);
  await ensureMap(page, lanes);
  await page.evaluate(() => { window.takeEvidence(); Object.assign(window.__shell_state__, { steps: [], currentStep: 0, pathHistory: [], sel: [] }); window.render(); });
});
test.afterEach(() => expect(errors.filter((m) => /is not defined|is not a function|Cannot read/.test(m))).toEqual([]));

test('박스 머리 Shift+클릭 = 화면 이름 · 칩 Shift+클릭 = 액션 이름 · 다시 = 빼기 · Shift 없는 클릭은 대상 안 생김', async ({ page }) => {
  const names = await walkTwoLanes(page);
  // Shift 없는 클릭 — 지금 동작 그대로 (대상 없음 · 팝업 없음)
  await boxHead(page, A).click();
  await chip(page, A, 2).click();
  expect(await sel(page)).toEqual([]);
  await expect(popover(page)).toHaveCount(0);

  await boxHead(page, A).click({ modifiers: ['Shift'] });
  await expect(popover(page)).toBeVisible();
  await expect(tid(page, 'bubble-target')).toHaveText('대상: ' + names.firstLane + ' · ' + names.first);
  await expect(boxHead(page, A)).toHaveAttribute('data-tl-sel', '1');
  const [t] = await sel(page);
  expect(t).toMatchObject({ kind: 'tl-screen', app: A, screen_id: names.firstId, steps: [1, 2, 3] });
  // 넓히기/좁히기 숨김 · 기대 동작 칸 placeholder
  await expect(tid(page, 'bubble-wider')).toHaveCount(0);
  await expect(page.locator('#draft-expected')).toHaveAttribute('placeholder', '다음 화면은 ~ 가 떠야 함');
  await expect(tid(page, 'tl-sel-hint')).toHaveText('1개 고름 · Shift+클릭 더 고르기 · Enter=말풍선 · Esc=해제');

  // 칩 Shift+클릭 → 액션 단위 대상 추가 · 대상 문구에 액션 이름
  const chipLabel = (await chip(page, A, 2).locator('.tl-box-step-btn').textContent()).trim();
  await chip(page, A, 2).click({ modifiers: ['Shift'] });
  await expect(chip(page, A, 2)).toHaveAttribute('data-tl-sel', '1');
  const two = await sel(page);
  expect(two).toHaveLength(2);
  expect(two[1]).toMatchObject({ kind: 'tl-action', app: A, screen_id: names.firstId, step: 2 });
  expect(two[1].testid).toBeTruthy();
  await expect(tid(page, 'bubble-target')).toContainText(chipLabel);
  await shot(page, 'tl-chip-selected-1440');

  // 다시 Shift+클릭 = 빼기
  await boxHead(page, A).click({ modifiers: ['Shift'] });
  expect((await sel(page)).map((x) => x.kind)).toEqual(['tl-action']);
  await expect(boxHead(page, A)).not.toHaveAttribute('data-tl-sel', '1');
  await expect(tid(page, 'bubble-target')).toHaveText(new RegExp('^대상: ' + names.firstLane + ' · ' + names.first + ' · '));
  // Esc = 해제
  await page.keyboard.press('Escape');
  expect(await sel(page)).toEqual([]);
  await expect(tid(page, 'tl-sel-hint')).toHaveCount(0);
});

test('첫 레인 박스 + 둘째 레인 박스 → 말풍선 1개 · 보낸 targets 2개 서로 다른 app · 단계 사진 · 박스 머리 💬1', async ({ page }) => {
  const names = await walkTwoLanes(page);
  await boxHead(page, A).click({ modifiers: ['Shift'] });
  await boxHead(page, B).click({ modifiers: ['Shift'] });
  await expect(tid(page, 'bubble-target')).toHaveText('대상: ' + names.firstLane + ' · ' + names.first + ' + ' + names.secondLane + ' · ' + names.second);
  await expect(tid(page, 'tl-sel-hint')).toHaveAttribute('data-testid-tl-sel-hint', '2');
  await shot(page, 'tl-two-lanes-popover-1440');
  // 앱 화면에 "선택됨" 이름표가 뜨지 않는다 (타임라인 대상은 앱 화면 것이 아니다)
  await expect(page.locator('.name-label')).toHaveCount(0);
  await page.locator('#draft-popover').fill('첫 레인을 누른 뒤 둘째 레인 화면이 안 바뀜');
  await page.locator('#draft-expected').fill('다음 화면은 바뀐 화면이 떠야 함');
  await tid(page, 'bubble-popover-save').click();
  await expect(popover(page)).toHaveCount(0);
  const bubs = await page.evaluate(() => window.__shell_state__.bubbles);
  expect(bubs).toHaveLength(1);
  expect(bubs[0]).toMatchObject({ step: 1, screen_id: names.firstId });
  expect(bubs[0].targets.map((t) => [t.kind, t.app])).toEqual([['tl-screen', A], ['tl-screen', B]]);
  // 단계 사진 (2:<첫 레인>) 이 붙는다 — 앱 화면 사진이 아니라
  await expect.poll(() => page.evaluate((id) => window.__shell_state__.bubbleShots[id]?.url ?? null, bubs[0].id)).toMatch(/\/sim\/shots\//);
  // 붙은 사진 = 1×1 단계 사진 그대로 (앱 화면을 새로 찍었다면 화면 크기다)
  const size = await page.evaluate((id) => new Promise((ok) => { const i = new Image(); i.onload = () => ok([i.naturalWidth, i.naturalHeight]); i.onerror = () => ok(null); i.src = window.__shell_state__.bubbleShots[id].url; }), bubs[0].id);
  expect(size).toEqual([1, 1]);
  // 박스 머리 💬1 — 두 레인 박스 둘 다 (같은 말풍선 한 번만)
  await expect(tid(page, 'tl-box-count', A + ':' + names.firstId)).toHaveText('💬1');
  await expect(tid(page, 'tl-box-count', B + ':' + names.secondId)).toHaveText('💬1');
  await shot(page, 'tl-box-count-1440');

  // 보내기 → payload targets 2개 · 서로 다른 app · kind · steps 가 실린다
  const sent = page.waitForRequest((r) => r.url().endsWith('/sim/inbox') && r.method() === 'POST');
  await page.locator('#btn-send').click();
  const body = (await sent).postDataJSON();
  const b = body.bubbles.find((x) => x.text === '첫 레인을 누른 뒤 둘째 레인 화면이 안 바뀜');
  expect(b.targets).toHaveLength(2);
  expect(new Set(b.targets.map((t) => t.app)).size).toBe(2);
  expect(b.targets[0]).toMatchObject({ kind: 'tl-screen', screen_id: names.firstId, steps: [1, 2, 3] });
  expect(b.expected).toBe('다음 화면은 바뀐 화면이 떠야 함');
});

test('Shift+드래그 사각형 = 안에 든 칩 모두 (레인 걸침) · 1024 · 1440 가로 스크롤 0', async ({ page }) => {
  await walkTwoLanes(page);
  const a = await chip(page, A, 1).boundingBox();
  const c = await chip(page, A, 3).boundingBox();
  const inRect = await page.evaluate(([x0, y0, x1, y1]) => [...document.querySelectorAll('.tl-box-step[data-tl-target]')]
    .filter((el) => { const r = el.getBoundingClientRect(); return r.left < x1 && x0 < r.right && r.top < y1 && y0 < r.bottom; }).length,
  [a.x + 4, a.y + 2, c.x + c.width - 4, c.y + c.height - 2]);
  await page.keyboard.down('Shift');
  await page.mouse.move(a.x + 4, a.y + 2);
  await page.mouse.down();
  await page.mouse.move(c.x + c.width - 4, c.y + c.height - 2, { steps: 6 });
  await expect(tid(page, 'tl-sel-rect')).toHaveCount(1);
  await page.mouse.up();
  await page.keyboard.up('Shift');
  await expect(tid(page, 'tl-sel-rect')).toHaveCount(0);
  const picked = await sel(page);
  expect(inRect).toBe(3);
  expect(picked.filter((t) => t.kind === 'tl-action').map((t) => t.step)).toEqual([1, 2, 3]);
  await expect(popover(page)).toBeVisible();

  // 레인 걸침 — 첫 레인 칩에서 둘째 레인 박스까지
  await page.keyboard.press('Escape');
  const secondBox = await page.locator(`[data-testid-timeline-row="${B}:live"] .tl-box`).first().boundingBox();
  await page.keyboard.down('Shift');
  await page.mouse.move(Math.min(a.x, secondBox.x) + 2, a.y + 2);
  await page.mouse.down();
  await page.mouse.move(Math.max(a.x + a.width, secondBox.x + 20), secondBox.y + 10, { steps: 6 });
  await page.mouse.up();
  await page.keyboard.up('Shift');
  const apps = new Set((await sel(page)).map((t) => t.app));
  expect([...apps].sort()).toEqual([A, B].sort());

  for (const width of [1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${width} 가로 스크롤`).toBeLessThanOrEqual(0);
  }
});
