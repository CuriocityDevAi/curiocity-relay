// M2-1217-AO · 타임라인 — 한 레인만 눌렀는데 다른 레인 화면이 바뀌면 그 레인 줄에도 화면 박스(칩 없음 · 단계 번호)가 선다.
//   + 감시 장치가 생기기 전에 보낸 옛 말풍선 · 되물음은 "아직 아무도 안 봄"이 아니라 회색 "이전 기록 · 상태 기록 없음".
// 실행: npx playwright test -c scripts/__tests__/sim-timeline-passive [--project <sim/apps 어댑터 id>]
//   레인 id · 이름 · 지도 화면은 모두 설정(config.apps · selected_lanes)과 지도에서 읽는다 — 앱 · 레인 이름을 박지 않는다.
import { test, expect } from '@playwright/test';
import { readLanes, frameOf, waitLanes, ensureMap } from '../sim-flow2-timeline-select/lanes.mjs';

const SHOTS = process.env.SHOT_DIR;
const tid = (page, name, value) => page.locator(value === undefined ? `[data-testid-${name}]` : `[data-testid-${name}="${value}"]`);
const shot = async (page, name, el) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png`, ...(el ? { clip: await el.boundingBox() } : {}) }) : null);
const row = (page, app) => tid(page, 'timeline-row', app + ':live');
let LANES = [], META = {}, errors = [];

test.beforeEach(async ({ page }, info) => {
  META = info.project.metadata;
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  // 가짜 /sim/intake — 접수 기록 없음 (실채널을 읽지 않는다)
  await page.route('**/sim/intake?*', (route) => route.fulfill({ json: { ok: true, items: {}, watch: null, acked: [] } }));
  await page.goto('/');
  await page.evaluate(() => { localStorage.removeItem('__shell_walk__'); localStorage.setItem('sim.sidebar.open', '1'); });
  await page.reload();
  LANES = await readLanes(page);
  expect(LANES.length, '레인 2개 이상인 앱 설정').toBeGreaterThanOrEqual(2);
  await waitLanes(page, LANES, META.ready);
  await ensureMap(page, LANES);
  await page.evaluate(() => { window.takeEvidence(); Object.assign(window.__shell_state__, { steps: [], currentStep: 0, pathHistory: [], sel: [] }); window.render(); });
});
test.afterEach(() => expect(errors.filter((m) => /is not defined|is not a function|Cannot read/.test(m))).toEqual([]));

const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

// 레인 A 만 3단계 누른 경로 + 근거(단계 뒤 레인마다 떠 있던 화면) — 다른 레인은 단계 1 뒤에 지도 화면 X, 단계 3 뒤에 화면 Y.
//   (근거를 넣는 자리 = 걷는 중의 state.stepLaneScreen · 실제 걸음에서는 app.js _laneScreenOf 가 채운다 — 아래 실제 걸음 시험)
//   지도에 화면이 하나뿐인 레인은 시험용 화면을 하나 더 만든다 (지도 데이터만 · 레인 이름 없음).
async function actOnly(page, A) {
  return page.evaluate((A) => {
    const st = window.__shell_state__;
    const screens = st.actionMap.screens;
    const tids = (s) => { const out = []; const walk = (as) => as.forEach((a) => { (a.testids ?? []).forEach((t) => out.push(t)); walk(a.children ?? []); }); walk(s.actions ?? []); return out; };
    const mine = screens.find((s) => s.app === A && tids(s).length);
    const t = (i) => tids(mine)[i % tids(mine).length];
    st.steps = [1, 2, 3].map((n) => ({ n, app: A, screen: mine.id, testid: t(n - 1), testids: [t(n - 1)], label: t(n - 1), t: Date.now() }));
    st.currentStep = 3;
    const others = st.appIds.filter((id) => id !== A);
    const pick = {};
    for (const id of others) {
      let own = screens.filter((s) => s.app === id);
      if (own.length < 2) { screens.push({ id: id + '.passive-test', number: '9', name: window.laneLabel(id) + ' 둘째 화면', app: id, actions: [] }); own = screens.filter((s) => s.app === id); }
      pick[id] = [own[0], own[1]].map((s) => ({ id: s.id, name: s.name || s.id }));
    }
    const at = (n) => Object.fromEntries(others.map((id) => [id, pick[id][n < 3 ? 0 : 1].id]));
    st.stepLaneScreen = Object.fromEntries([1, 2, 3].map((n) => [n, { [A]: mine.id, ...at(n) }]));
    window.render();
    return { others, actor: window.laneLabel(A), pick };
  }, A);
}

test('설정의 모든 레인 — 한 레인만 눌러도 다른 레인 줄마다 화면 박스(칩 없음 · 단계 번호 · 누른 레인) · 누른 레인 줄은 그대로 · 가로 스크롤 0', async ({ page }) => {
  for (const A of LANES) {
    await page.evaluate(() => { window.takeEvidence(); Object.assign(window.__shell_state__, { steps: [], currentStep: 0 }); window.render(); });
    const got = await actOnly(page, A);
    expect(got.others.length).toBe(LANES.length - 1);
    for (const B of got.others) {
      const [x, y] = got.pick[B];
      // 단계 1 — 처음 알게 된 화면 ("바뀜"이라 단정하지 않음)
      const first = tid(page, 'tl-box-passive', B + ':1');
      await expect(first, `레인 ${B} 줄 — 레인 ${A} 단계 1 뒤 떠 있던 화면`).toHaveCount(1);
      await expect(first).toBeVisible();
      await expect(first.locator('.tl-box-name')).toHaveText(x.name);
      await expect(first).toHaveAttribute('data-screen-id', x.id);
      await expect(tid(page, 'tl-passive-step', B + ':1')).toHaveText('1' + got.actor + ' 누른 뒤 떠 있던 화면'); // 라벨은 설정에서
      // 단계 3 — 바뀐 화면
      const changed = tid(page, 'tl-box-passive', B + ':3');
      await expect(changed, `레인 ${B} 줄 — 레인 ${A} 단계 3 뒤 바뀐 화면`).toHaveCount(1);
      await expect(changed.locator('.tl-box-name')).toHaveText(y.name);
      await expect(tid(page, 'tl-passive-step', B + ':3')).toHaveText('3' + got.actor + ' 누른 뒤 바뀜');
      await expect(tid(page, 'tl-passive-step', B + ':3')).toHaveAttribute('data-passive-kind', 'change');
      await expect(row(page, B).locator('.tl-box-step')).toHaveCount(0); // 동작 칩 없음
      await expect(row(page, B).locator('.tl-row-empty')).toHaveCount(0); // "—" 아님
      await expect(row(page, B).locator('[data-testid-tl-box-passive]')).toHaveCount(2); // 단계 2 는 화면 그대로 → 박스 안 늘어남
    }
    // 누른 레인은 칩 3개 · 동작 없는 박스 없음
    await expect(row(page, A).locator('[data-testid-tl-box-passive]')).toHaveCount(0);
    await expect(row(page, A).locator('[data-testid-tl-step]')).toHaveCount(3);
    expect(await noSideScroll(page)).toBeLessThanOrEqual(0);
    await shot(page, `passive-all-lanes-${A}-1440`);
  }
  await page.setViewportSize({ width: 1024, height: 1000 });
  await page.waitForTimeout(300);
  expect(await noSideScroll(page), '1024 가로 스크롤').toBeLessThanOrEqual(0);
  await shot(page, 'passive-1024');
});

test('끝낸 경로(기록)에도 남는다 — 근거 lanes 가 기록에 묶인다', async ({ page }) => {
  const [A, B] = LANES;
  await actOnly(page, A);
  await expect(tid(page, 'tl-box-passive', B + ':1')).toHaveCount(1);
  const ev = await page.evaluate(() => window.takeEvidence());
  expect(Object.keys(ev.lanes ?? {})).toEqual(['1', '2', '3']);
});

test('실제로 걸은 경로 — 첫 레인만 눌렀는데 다른 레인 화면이 바뀌면 그 줄에 박스가 선다 (근거는 레인이 스스로 알린 화면)', async ({ page }) => {
  test.skip(!META.walk, '이 앱 설정은 누른 것이 단계로 잡히지 않는다(바깥 주소 레인) — 위 시험이 같은 그리기를 본다');
  const lane = frameOf(page, LANES[0]);
  // M2-1217-AQ · 앞 회차가 남긴 상태(기다리는 주문 등) 지우기 — 안 지우면 다른 레인이 이미 바뀐 화면에서 시작해 "바뀜"이 안 생기고,
  //   지도를 따라 더 걷다가 덮개에 막힌다(되풀이 2·3회차 빨강 · M3-1217-V blocker). 설정의 reset 차례를 보이는 동안 누르고, 그 누름은 단계에서 지운다(걸은 단계 = walk 부터).
  for (const r of META.reset ?? []) {
    const el = r.testid ? lane.getByTestId(r.testid).first() : lane.locator(r.css).first();
    for (let k = 0; k < 5 && (await el.isVisible().catch(() => false)); k++) { await el.click({ timeout: 5_000 }); await page.waitForTimeout(1200); }
  }
  await page.evaluate(() => { window.takeEvidence(); Object.assign(window.__shell_state__, { steps: [], currentStep: 0, pathHistory: [], sel: [] }); window.render(); });
  for (const w of META.walk) {
    const el = w.testid ? lane.getByTestId(w.testid) : lane.locator(w.css).filter({ hasText: new RegExp(w.text, 'i') }).first();
    await el.click({ timeout: 15_000 }); // 정한 차례가 안 눌리면 150초 매달리지 않고 바로 빨강
    await page.waitForTimeout(900);
  }
  // 다른 레인 화면이 "바뀔" 때까지 지도를 따라 첫 레인을 앞으로 (지금 화면의 버튼 중 아직 안 간 같은 레인 화면으로 가는 것 · 최대 4번)
  const others0 = LANES.slice(1);
  const changedBox = page.locator(others0.map((id) => `[data-testid-timeline-row="${id}:live"] [data-passive-kind="change"]`).join(','));
  // M2-1217-AQ · 바뀜 박스는 조금 늦게 그려진다 — 매 걸음 전에 잠깐(3초) 기다린다. 안 기다리면 이미 바뀐 뒤에도 한 걸음 더 가서
  //   상품 상세 덮개를 열고, 다음 click 이 그 덮개에 막혀 시험 시간(150초)을 다 쓴다(M3-1217-V blocker).
  const changedSoon = () => changedBox.first().waitFor({ state: 'attached', timeout: 3_000 }).then(() => true, () => false);
  const extra = [];
  for (let i = 0; i < 4 && !(await changedSoon()); i++) {
    const next = await page.evaluate((A) => {
      const st = window.__shell_state__, screens = st.actionMap.screens;
      const laneSeen = Object.values(st.stepLaneScreen ?? {}).map((m) => m?.[A]).filter(Boolean);
      const seen = new Set([...laneSeen, ...st.steps.filter((s) => s.app === A).map((s) => s.screen)]);
      const here = screens.find((s) => s.id === laneSeen.at(-1));
      const acts = []; const walk = (as) => as.forEach((a) => { acts.push(a); walk(a.children ?? []); }); walk(here?.actions ?? []);
      const go = acts.find((a) => a.goes_to && !seen.has(a.goes_to) && screens.some((s) => s.id === a.goes_to && s.app === A) && (a.testids ?? []).length);
      return go ? go.testids : null;
    }, LANES[0]);
    if (!next) break;
    let clicked = false;
    // 누르기는 5초까지만 — 덮개 등에 막히면 더 걷지 않고 멈춘다(아래 단계 수 · 바뀜 박스 어설션이 그대로 판정 · 약하게 만들지 않음)
    for (const t of next) { const el = lane.getByTestId(t).first(); if (await el.isVisible().catch(() => false)) { clicked = await el.click({ timeout: 5_000 }).then(() => true, () => false); extra.push(t + (clicked ? '' : ' (막힘)')); break; } }
    if (!clicked) break;
    await page.waitForTimeout(1500);
  }
  const steps = await page.evaluate(() => window.__shell_state__.steps.map((s) => ({ n: s.n, app: s.app })));
  expect(steps.length).toBeGreaterThanOrEqual(1);
  expect(new Set(steps.map((s) => s.app))).toEqual(new Set([LANES[0]]));
  const others = LANES.slice(1);
  // 어느 다른 레인이든 화면이 바뀌어 근거에 적히고 · 그 레인 줄에 동작 없는 박스가 선다
  await expect.poll(() => page.evaluate((others) => {
    const lanes = window.__shell_state__.stepLaneScreen ?? {};
    return others.filter((id) => Object.values(lanes).some((m) => m?.[id])).length;
  }, others), { timeout: 20_000 }).toBeGreaterThan(0);
  const passive = page.locator(others.map((id) => `[data-testid-tl-box-passive^="${id}:"]`).join(','));
  await expect.poll(() => passive.count(), { timeout: 20_000 }).toBeGreaterThan(0);
  for (const box of await passive.all()) {
    const at = Number((await box.getAttribute('data-testid-tl-box-passive')).split(':').pop());
    expect(steps.map((s) => s.n)).toContain(at);
    await expect(box.locator('.tl-box-step')).toHaveCount(0);
  }
  // 이 앱 걸음에서 다른 레인 화면이 실제로 바뀌었다면 "바뀜" 박스 (바뀐 적이 없으면 처음 본 화면 박스만)
  const changes = await changedBox.count();
  test.info().annotations.push({ type: 'passive', description: `걸음 ${steps.length}단계 · 지도 따라 더 누른 것 [${extra.join(', ')}] · 바뀜 박스 ${changes}개 · 동작 없는 박스 ${await passive.count()}개` });
  if (META.expectChange !== false) expect(changes, '첫 레인만 눌렀는데 다른 레인 화면이 바뀐 박스').toBeGreaterThan(0);
  const lanesWithBox = await page.evaluate((others) => others.filter((id) => document.querySelector(`[data-testid-timeline-row="${id}:live"] .tl-box`)), others);
  for (const id of lanesWithBox) await expect(row(page, id).locator('.tl-row-empty')).toHaveCount(0);
  expect(await noSideScroll(page)).toBeLessThanOrEqual(0);
  await shot(page, 'passive-real-walk-1440');
  await shot(page, 'passive-real-walk-timeline', tid(page, 'timeline-wrap', '1'));
});

test('옛 말풍선 — 감시 장치 시작 전에 보낸 것은 사이드바 접수 상태 · 제안 되물음 모두 회색 "이전 기록 · 상태 기록 없음"', async ({ page }) => {
  const OLD = '2026-12-16T19:54:40.285Z'; // 감시 장치 시작(첫 _watch.json) 전
  await page.evaluate((OLD) => {
    window.intakeTrack(['old-1'], { 'old-1': 'BB-TEST-OLD' }, OLD, { 'old-1': '옛 말풍선' });
    window.intakeTrack(['new-1'], { 'new-1': 'BB-TEST-NEW' }, new Date(Date.now() - 20 * 60_000).toISOString(), { 'new-1': '새 말풍선' });
    // 제안 칸 — 부모 말풍선 하나 · 되물음 하나(옛 것)
    ppItems = [{ bubble: { id: 'BB-TEST-PARENT', text: '옛 부모 말풍선', where: '' }, proposals: [{ n: 1 }, { n: 2 }], pick: null, reproposals: [{ id: 'BB-TEST-RE', n: 2, at: OLD, text: '다시' }] }];
    return window.intakeRefresh().then(() => window.render());
  }, OLD);
  const section = tid(page, 'sidebar-section', 'intake');
  const old = section.locator('[data-intake-id="BB-TEST-OLD"]');
  await expect(old).toHaveAttribute('data-testid-intake-row', 'legacy');
  await expect(old.locator('.sbar-row-t')).toHaveText('이전 기록 · 상태 기록 없음');
  await expect(old.locator('.intake-dot')).toHaveClass(/intake-grey/);
  // 감시 장치 뒤에 보낸 것은 지금 사다리 그대로
  await expect(section.locator('[data-intake-id="BB-TEST-NEW"]')).toHaveAttribute('data-testid-intake-row', 'unseen');
  const kid = tid(page, 'pp-chain-kid', '2');
  await expect(kid).toHaveAttribute('data-intake-state', 'legacy');
  await expect(kid).toContainText('이전 기록 · 상태 기록 없음');
  await expect(page.locator('aside, .sbar, body').first()).not.toContainText('1063분째');
  await shot(page, 'legacy-sidebar-intake', section);
  await shot(page, 'legacy-sidebar-1440');
});
