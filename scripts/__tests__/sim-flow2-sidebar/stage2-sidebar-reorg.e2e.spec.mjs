// M1-1217-AD · 설계심 사이드바 재구성 (Kyu 12-17 22:40 JST "권고대로.")
//   ① 칸 순서 = 제안 · 진행 중 · 경로 목록 · 접수 상태는 맨 아래 한 줄  ② 접기 기억 · 기억 없으면 경로 목록만 접힘 · 키보드
//   ③ 줄이 많아도 사이드바가 창 높이를 안 넘고 칸 안에서 스크롤 · 바닥 줄 보임  ④ 진행 중 줄 클릭 → 보낸 말풍선 창 / 제안 창
//   ⑦ 옛 기록(legacy)은 진행 중에서 빠지고 "이전 기록 N개" 로 접힘 (M2-1218-E)
//   ⑤ answered 만 있으면 진행 중 칸 숨김  ⑥ 설정의 모든 레인 · 가로 스크롤 0 (1024 · 1440)
// 앱 이름 · 레인 수를 가정하지 않는다 — 레인은 서버가 주는 /sim-config.json · 저장소 응답은 흉내(page.route)로 준다.
// 실행: npx playwright test -c scripts/__tests__/sim-flow2-sidebar                                   (기본 앱 · own-stack)
//       npx playwright test -c scripts/__tests__/sim-flow2-sidebar/playwright.sample-toy.config.mjs (견본 앱)
import { test, expect } from '@playwright/test';

const SHOTS = process.env.SHOT_DIR;
const tid = (page, name, value) => page.locator(value === undefined ? `[data-testid-${name}]` : `[data-testid-${name}="${value}"]`);
const shot = (page, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${test.info().project.name || 'default'}-${name}.png` }) : null);

const T0 = Date.parse('2026-12-17T10:00:00Z');
const iso = (minAgo) => new Date(Date.now() - minAgo * 60_000).toISOString();
const bubble = (i) => ({ id: `BB-20261217-1000-${String(i).padStart(4, '0')}`, at: iso(i + 1), revision: 1, text: `말풍선 ${i} 번 — 진행 중 칸 시험`, step_id: (i % 5) + 1, kind: 'wrong', expected: null, want_proposal: false, attachments: [] });
const path = (i) => ({ id: `P-${i}`, state: 'approved', at: '2026-12-13T02:00:00Z', flow: `길 ${i}`, name: `길 ${i}`, step_count: 2 });
const proposal = (id, picked) => ({
  bubble: { id, text: '제안 시험 ' + id.slice(-4), kind: 'change', where: '첫 화면', targets: [] },
  proposals: [{ n: 1, title: '시안 1', changes: [], at: '2026-12-17T09:00:00Z' }, { n: 2, title: '시안 2', changes: [], at: '2026-12-17T09:01:00Z' }],
  pick: picked ? { bubble: id, n: 1, at: '2026-12-17T09:30:00Z' } : null, state: picked ? 'picked' : 'open', reproposals: [],
});

let data, errors, lanes;
test.beforeAll(async ({ request }) => {
  const cfg = await (await request.get('/sim-config.json')).json();
  lanes = (cfg.apps ?? cfg.adapter?.apps ?? cfg.config?.apps ?? []).filter((a) => a?.id);
  if (!lanes.length) throw new Error('sim-config.json 에 레인이 없음');
});

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  data = { bubbles: [bubble(1), bubble(2)], intake: {}, paths: [path(1), path(2)], proposals: [] };
  await page.route('**/sim/bubbles', (r) => r.fulfill({ json: { ok: true, bubbles: data.bubbles } }));
  await page.route('**/sim/paths', (r) => r.fulfill({ json: { ok: true, approved: data.paths, failed: [] } }));
  await page.route('**/sim/proposals', (r) => r.fulfill({ json: { ok: true, items: data.proposals } }));
  await page.route('**/sim/intake?*', (r) => {
    const ids = new URL(r.request().url()).searchParams.get('ids')?.split(',').filter(Boolean) ?? [];
    r.fulfill({ json: { ok: true, items: Object.fromEntries(ids.map((id) => [id, data.intake[id] ?? null])), watch: { at: new Date().toISOString(), ok: true, version: 't' }, acked: [] } });
  });
  await page.goto('/');
  await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('sim.sidebar.')) localStorage.removeItem(k); localStorage.setItem('sim.sidebar.open', '1'); });
});
test.afterEach(() => expect(errors.filter((m) => /is not defined|is not a function|Cannot read/.test(m))).toEqual([]));

const ready = async (page) => {
  await page.reload();
  await expect(tid(page, 'sidebar')).toHaveAttribute('aria-expanded', 'true');
  await expect(tid(page, 'intake-watch', 'ok')).toBeVisible();
};
const order = (page) => page.evaluate(() => [...document.querySelectorAll('#sim-sidebar [data-testid-sidebar-section]')].map((e) => e.getAttribute('data-testid-sidebar-section')));

test('① 칸 순서 = 제안 · 진행 중 · 경로 목록 · 접수 상태는 맨 아래 한 줄 (늘 보임)', async ({ page }) => {
  data.proposals = [proposal('BB-20261217-0900-aaaa', false)];
  await ready(page);
  await expect(tid(page, 'sb-active-row')).toHaveCount(2);
  expect(await order(page)).toEqual(['proposals', 'active', 'paths', 'intake']);
  const foot = tid(page, 'sidebar-foot');
  await expect(foot).toContainText('감시 장치 🟢');
  // 사이드바는 자주 다시 그려진다 — 한 번에 잰다
  const m = await page.evaluate(() => {
    const f = document.querySelector('[data-testid-sidebar-foot]').getBoundingClientRect();
    const p = document.querySelector('#sim-sidebar .sbar-body [data-testid-sidebar-section="paths"]').getBoundingClientRect();
    return { footTop: f.top, footBottom: f.bottom, lastBottom: p.bottom, vh: window.innerHeight };
  });
  expect(m.footTop, '바닥 줄은 칸들 아래').toBeGreaterThanOrEqual(m.lastBottom - 1);
  expect(m.footBottom, '바닥 줄은 창 안').toBeLessThanOrEqual(m.vh + 1);
  await shot(page, 'sidebar-full');
});

test('② 접기 → 새로고침 → 접힌 채로 · 기억 없으면 경로 목록만 접힘 · Enter/Space · 접혀도 개수', async ({ page }) => {
  data.proposals = [proposal('BB-20261217-0900-aaaa', false)];
  await ready(page);
  for (const [id, exp] of [['proposals', 'true'], ['active', 'true'], ['paths', 'false']]) await expect(tid(page, 'sb-fold', id)).toHaveAttribute('aria-expanded', exp);
  await expect(tid(page, 'sb-sec-body', 'paths')).toHaveCount(0);
  await expect(tid(page, 'sb-fold', 'paths').locator('.sbar-n')).toHaveText('2'); // 접혀도 개수
  await tid(page, 'sb-fold', 'active').click();
  await expect(tid(page, 'sb-fold', 'active')).toHaveAttribute('aria-expanded', 'false');
  await expect(tid(page, 'sb-sec-body', 'active')).toHaveCount(0);
  await expect(tid(page, 'sb-fold', 'active').locator('.sbar-n')).toHaveText('2');
  await page.reload();
  await expect(tid(page, 'sb-fold', 'active')).toHaveAttribute('aria-expanded', 'false'); // 기억
  await expect(tid(page, 'sb-fold', 'paths')).toHaveAttribute('aria-expanded', 'false');
  await expect(tid(page, 'sb-fold', 'proposals')).toHaveAttribute('aria-expanded', 'true');
  await shot(page, 'sidebar-folded');
  // 키보드 — Enter 로 펼치고 Space 로 접는다
  await tid(page, 'sb-fold', 'paths').focus();
  await page.keyboard.press('Enter');
  await expect(tid(page, 'sb-fold', 'paths')).toHaveAttribute('aria-expanded', 'true');
  await expect(tid(page, 'sb-sec-body', 'paths')).toBeVisible();
  await tid(page, 'sb-fold', 'paths').focus();
  await page.keyboard.press(' ');
  await expect(tid(page, 'sb-fold', 'paths')).toHaveAttribute('aria-expanded', 'false');
  expect(await page.evaluate(() => [localStorage.getItem('sim.sidebar.fold.active'), localStorage.getItem('sim.sidebar.fold.paths')])).toEqual(['1', '1']);
  // 키를 누르는 사이에 사이드바가 다시 그려져도 먹는다 (#348 리뷰 BB blocker 1) — keydown → render() → keyup.
  // Space 는 <button> 이 keyup 에서 click 으로 바꾸므로, 그 사이 단추가 새로 생기면 사라지던 것.
  for (const [key, exp] of [[' ', 'true'], [' ', 'false'], ['Enter', 'true'], ['Enter', 'false']]) {
    await tid(page, 'sb-fold', 'paths').focus();
    await page.keyboard.down(key);
    await page.evaluate(() => window.render());
    await page.keyboard.up(key);
    await expect(tid(page, 'sb-fold', 'paths'), `${JSON.stringify(key)} + 다시 그리기 → ${exp}`).toHaveAttribute('aria-expanded', exp);
  }
  await expect(tid(page, 'sb-fold', 'paths')).toBeFocused(); // 다시 그려도 포커스는 그 칸 머리에
});

test('③ 줄 30개씩 — 사이드바는 창 높이를 안 넘고 칸 안에서 스크롤 · 바닥 줄 보임', async ({ page }) => {
  data.bubbles = Array.from({ length: 30 }, (_, i) => bubble(i + 1));
  data.paths = Array.from({ length: 30 }, (_, i) => path(i + 1));
  data.proposals = Array.from({ length: 12 }, (_, i) => proposal(`BB-20261217-0900-${String(i).padStart(4, '0')}`, i >= 8));
  await ready(page);
  await tid(page, 'sb-fold', 'paths').click();
  await expect(tid(page, 'sb-active-row')).toHaveCount(30);
  await expect(tid(page, 'pp-past', '4')).toHaveText(/지난 제안 4개/); // 고른 4개는 한 줄로 접힘
  await expect(tid(page, 'pp-chain')).toHaveCount(8);
  const m = await page.evaluate(() => {
    const vh = window.innerHeight, aside = document.querySelector('#sim-sidebar').getBoundingClientRect();
    const foot = document.querySelector('[data-testid-sidebar-foot]').getBoundingClientRect();
    const secs = [...document.querySelectorAll('#sim-sidebar .sbar-body > [data-testid-sidebar-section]')].map((e) => e.getBoundingClientRect().bottom);
    const bodies = Object.fromEntries([...document.querySelectorAll('[data-testid-sb-sec-body]')].map((e) => [e.getAttribute('data-testid-sb-sec-body'), { sh: e.scrollHeight, ch: e.clientHeight, ov: getComputedStyle(e).overflowY }]));
    return { vh, asideBottom: aside.bottom, footTop: foot.top, footBottom: foot.bottom, secMax: Math.max(...secs), bodies };
  });
  expect(m.asideBottom).toBeLessThanOrEqual(m.vh + 1);
  expect(m.footBottom, '바닥 줄 보임').toBeLessThanOrEqual(m.vh + 1);
  expect(m.secMax, '칸이 바닥 줄을 덮지 않음').toBeLessThanOrEqual(m.footTop + 1);
  for (const id of ['active', 'paths']) {
    expect(m.bodies[id].ov).toBe('auto');
    expect(m.bodies[id].sh, `${id} 칸은 안에서 스크롤`).toBeGreaterThan(m.bodies[id].ch);
  }
  const last = tid(page, 'sb-active-row', bubble(30).id);
  await expect(last).not.toBeInViewport();
  await tid(page, 'sb-sec-body', 'active').evaluate((e) => { e.scrollTop = e.scrollHeight; });
  await expect(last).toBeInViewport();
  await shot(page, 'sidebar-section-scroll');
  // 다시 그려도 칸 스크롤 자리 그대로
  await page.evaluate(() => window.render());
  expect(await tid(page, 'sb-sec-body', 'active').evaluate((e) => e.scrollTop)).toBeGreaterThan(0);
});

test('④ 진행 중 줄 클릭 → 보낸 말풍선 창의 그 말풍선 · 제안이 달린 것은 제안 창의 그 말풍선', async ({ page }) => {
  const P = 'BB-20261217-0900-bbbb';
  data.bubbles = [bubble(1), { ...bubble(2), id: P, text: '제안 달린 말풍선' }];
  data.proposals = [proposal(P, false)];
  await ready(page);
  await tid(page, 'sb-active-row', bubble(1).id).click();
  await expect(tid(page, 'sent-bubbles')).toBeVisible();
  await expect(tid(page, 'sent-bubble', bubble(1).id)).toBeVisible();
  await expect(tid(page, 'sent-bubble', bubble(1).id)).toHaveClass(/sbar-flash/);
  // 다시 그려도(폴링 · 다시 읽기) 반짝임이 살아남는다 — 그리는 쪽이 class 를 붙인다 (M1-1217-AF)
  expect(await page.evaluate((id) => { window.render(); return document.querySelector(`[data-testid-sent-bubble="${id}"]`)?.className; }, bubble(1).id)).toMatch(/sbar-flash/);
  await expect(tid(page, 'sent-bubble', bubble(1).id)).not.toHaveClass(/sbar-flash/, { timeout: 5000 }); // 만료되면 꺼짐
  await page.keyboard.press('Escape');
  await expect(tid(page, 'sent-bubbles')).toHaveCount(0);
  await tid(page, 'sb-active-row', P).click();
  await expect(tid(page, 'pp-panel')).toBeVisible();
  await expect(tid(page, 'pp-item', P)).toBeVisible();
  await expect(tid(page, 'pp-item', P)).toHaveClass(/sbar-flash/);
  expect(await page.evaluate((id) => { window.render(); return document.querySelector(`[data-testid-pp-item="${id}"]`)?.className; }, P)).toMatch(/sbar-flash/);
});

test('④-2 저장소가 느려도(2.5초) 진행 중 줄을 누른 말풍선이 창이 뜬 뒤 반짝인다', async ({ page }) => {
  await ready(page);
  // 첫 읽기가 끝나 줄이 선 뒤에 느린 저장소로 바꾼다 — ready() 는 감시 점만 기다려서, 첫 읽기가 덜 끝난 채 바꾸면 줄이 안 설 수 있다 (M1-1217-AG · ×10 중 1번).
  await expect(tid(page, 'sb-active-row', bubble(2).id)).toBeVisible();
  await page.unroute('**/sim/bubbles');
  await page.route('**/sim/bubbles', async (r) => { await new Promise((ok) => setTimeout(ok, 2500)); await r.fulfill({ json: { ok: true, bubbles: data.bubbles } }); });
  await tid(page, 'sb-active-row', bubble(2).id).click();
  await expect(tid(page, 'sent-bubble', bubble(2).id)).toBeVisible({ timeout: 10_000 });
  await expect(tid(page, 'sent-bubble', bubble(2).id)).toHaveClass(/sbar-flash/);
  await expect(tid(page, 'sent-bubble', bubble(1).id)).not.toHaveClass(/sbar-flash/);
});

test('⑤ answered 만 있으면 진행 중 칸 숨김 · 답이 오면 칸에서 빠진다', async ({ page }) => {
  data.intake = { [bubble(1).id]: { state: 'answered' } };
  await ready(page);
  await expect(tid(page, 'sb-active-row')).toHaveCount(1);
  await expect(tid(page, 'sb-active-row', bubble(2).id)).toHaveAttribute('data-testid-intake-row', /^(waiting|unseen)$/);
  data.intake[bubble(2).id] = { state: 'answered' };
  await ready(page);
  await expect(tid(page, 'sidebar-section', 'proposals')).toBeVisible();
  await expect(tid(page, 'sidebar-section', 'active')).toHaveCount(0);
  expect(await order(page)).toEqual(['proposals', 'paths', 'intake']);
});

// ── ⑦ M2-1218-E · "진행 중" 에는 지금 움직이는 것만 · 감시 장치가 생기기 전 것(legacy)은 "이전 기록 N개" 한 줄로 접는다.
const oldBubble = (i) => ({ ...bubble(i), id: `BB-20261215-1000-${String(i).padStart(4, '0')}`, at: `2026-12-15T10:${String(i).padStart(2, '0')}:00Z`, text: `옛 말풍선 ${i} 번` });
const activeN = (page) => tid(page, 'sb-fold', 'active').locator('.sbar-n');
const legacyRows = (page) => tid(page, 'sb-legacy-rows').locator('[data-testid-sb-active-row]');

test('⑦-1 옛 것만 — 진행 중 0 · "지금 진행 중인 것 없음" + 접힌 "이전 기록 N개"', async ({ page }) => {
  data.bubbles = [1, 2, 3].map(oldBubble);
  await ready(page);
  await expect(tid(page, 'sb-active-none')).toHaveText('지금 진행 중인 것 없음');
  await expect(activeN(page)).toHaveText('0');
  await expect(tid(page, 'sb-legacy')).toHaveText(/이전 기록 3개/);
  await expect(tid(page, 'sb-legacy')).toHaveAttribute('aria-expanded', 'false');
  await expect(tid(page, 'sb-active-row')).toHaveCount(0);
});

test('⑦-2 섞임 — 개수 · 줄은 새 것만 · 펼침 기억 · Space/Enter · 옛 줄을 누르면 그 말풍선이 반짝', async ({ page }) => {
  data.bubbles = [bubble(1), bubble(2), ...Array.from({ length: 27 }, (_, i) => oldBubble(i + 1))];
  await ready(page);
  await expect(tid(page, 'sb-legacy')).toHaveText(/이전 기록 27개/);
  await expect(activeN(page)).toHaveText('2');
  await expect(tid(page, 'sb-active-row')).toHaveCount(2);
  await expect(page.locator('#sim-sidebar [data-testid-intake-row="legacy"]')).toHaveCount(0);
  await expect(tid(page, 'sb-legacy')).toBeInViewport();
  await shot(page, 'sidebar-legacy-folded');
  await tid(page, 'sb-legacy').click();
  await expect(legacyRows(page)).toHaveCount(27);
  await expect(activeN(page)).toHaveText('2'); // 펼쳐도 개수는 진행 중인 것만
  await expect.poll(() => sideScroll(page)).toEqual({ page: 0, sidebar: 0 });
  await ready(page);
  await expect(tid(page, 'sb-legacy')).toHaveAttribute('aria-expanded', 'true'); // 펼침 기억
  await expect(legacyRows(page)).toHaveCount(27);
  // 키를 누르는 사이 다시 그려져도 먹는다 · 포커스는 그 줄에
  for (const [key, exp] of [[' ', 'false'], ['Enter', 'true'], ['Enter', 'false'], [' ', 'true']]) {
    await tid(page, 'sb-legacy').focus();
    await page.keyboard.down(key);
    await page.evaluate(() => window.render());
    await page.keyboard.up(key);
    await expect(tid(page, 'sb-legacy'), `${JSON.stringify(key)} → ${exp}`).toHaveAttribute('aria-expanded', exp);
  }
  await expect(tid(page, 'sb-legacy')).toBeFocused();
  const target = oldBubble(5).id;
  await tid(page, 'sb-active-row', target).focus();
  await page.keyboard.press('Enter');
  await expect(tid(page, 'sent-bubble', target)).toBeVisible();
  await expect(tid(page, 'sent-bubble', target)).toHaveClass(/sbar-flash/);
  await page.keyboard.press('Escape');
  await tid(page, 'sb-legacy').click();
  await ready(page);
  await expect(tid(page, 'sb-legacy')).toHaveAttribute('aria-expanded', 'false'); // 접힘도 기억
});

test('⑦-3 새 것만 — "이전 기록" 줄이 없다', async ({ page }) => {
  await ready(page);
  await expect(tid(page, 'sb-active-row')).toHaveCount(2);
  await expect(tid(page, 'sb-legacy')).toHaveCount(0);
  await expect(tid(page, 'sb-active-none')).toHaveCount(0);
});

const sideScroll = (page) => page.evaluate(() => ({
  page: document.documentElement.scrollWidth - window.innerWidth,
  sidebar: (() => { const a = document.querySelector('#sim-sidebar .sbar-body'); return a.scrollWidth - a.clientWidth; })(),
}));
for (const width of [1024, 1440]) {
  test(`⑥ ${width} · 설정의 모든 레인 · 줄 많음 · 가로 스크롤 0`, async ({ page }) => {
    data.bubbles = Array.from({ length: 30 }, (_, i) => bubble(i + 1));
    data.paths = Array.from({ length: 30 }, (_, i) => path(i + 1));
    data.proposals = [proposal('BB-20261217-0900-cccc', false), proposal('BB-20261217-0900-dddd', true)];
    await page.setViewportSize({ width, height: 800 });
    await ready(page);
    await tid(page, 'sb-fold', 'paths').click();
    await tid(page, 'pp-past', '1').click();
    await expect(tid(page, 'pp-chain-past')).toBeVisible();
    for (const l of lanes) await expect(page.locator(`#frame-${l.id}`), `${l.id} 레인 화면`).toBeVisible();
    await expect.poll(() => sideScroll(page)).toEqual({ page: 0, sidebar: 0 });
  });
}
