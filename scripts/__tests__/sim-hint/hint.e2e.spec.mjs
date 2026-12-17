// M0-1217-Y · 설계심 머리줄 안내 — 핵심 3개만 한 줄(가장 작은 기기 프리셋 폭에서도 안 잘림) + [? 전체 안내] 로 전체 목록.
// 실행: npx playwright test -c scripts/__tests__/sim-hint [--project meros-pos-cd|sample-toy]
//   레인 · 기기 프리셋 폭은 모두 설정(/sim-config.json)에서 읽는다 — 앱 이름 · 레인 이름을 시험에 박지 않는다.
import { test, expect } from '@playwright/test';
import { readLanes, waitLanes, frameOf } from '../sim-flow2-timeline-select/lanes.mjs';

const SHOTS = process.env.SHOT_DIR;
const shot = (page, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png` }) : null);
const tid = (page, name) => page.locator(`[data-testid-${name}]`);
// 바꾸기 전 안내 한 줄 그대로 — 전체 목록은 이 문구를 ' · ' 로 나눈 것과 같아야 한다 (문구는 나누기만 · 바꾸지 않음).
const OLD_HINT = '클릭 = 실제 조작 · Shift + 클릭 = 말풍선 대상 선택 · Shift + 드래그 = 영역 선택 · [화면 전체] = 화면 단위 · 단계 사이 ＋ (Shift + 클릭) = 새 단계 · Esc = 선택 해제 · [버리기] = 이번 기록 지우고 처음부터 (승인·실패 저장 뒤엔 [새 길 시작] = 앱 화면만 처음으로 · 승인한 길과 보낸 말풍선은 남음) · 단축키: ⌘O 보내기(Enter) · ⌘A 승인(Enter) · C 말풍선 입력칸 포커스 · ⌘Enter 말풍선 달기 · 프레임 오른쪽 아래 손잡이 = 크기 조절 · 기기 프리셋으로 해상도 변경';
const OLD_ITEMS = OLD_HINT.split(' · ');

let errors = [], lanes = [], minW = 0;

/** 설정의 모든 레인 기기 프리셋(presets[].w) 중 가장 작은 폭 — 프리셋이 없으면 frameDefault.w. */
async function smallestPresetWidth(page) {
  const cfg = await (await page.request.get('/sim-config.json')).json();
  const ws = (cfg.config?.apps ?? []).filter((a) => lanes.includes(a.id))
    .flatMap((a) => (Array.isArray(a.presets) && a.presets.length ? a.presets : [a.frameDefault ?? a.size ?? {}]).map((p) => Number(p.w)))
    .filter((w) => Number.isFinite(w) && w > 0);
  expect(ws.length, '설정의 기기 프리셋 폭').toBeGreaterThan(0);
  return Math.min(...ws);
}

/** 가로 넘침 · 안내 줄 · 짧은 문구 · [?] 단추 자리 */
const measure = (page) => page.evaluate(() => {
  const q = (s) => document.querySelector(s);
  const line = q('[data-testid-hint-line]'), short = q('[data-testid-hint-short]'), btn = q('[data-testid-hint-toggle]');
  const b = btn.getBoundingClientRect(), l = line.getBoundingClientRect();
  return {
    pageScroll: document.documentElement.scrollWidth - window.innerWidth,
    line: { sw: line.scrollWidth, cw: line.clientWidth },
    short: { sw: short.scrollWidth, cw: short.clientWidth },
    btn: { left: b.left, right: b.right, w: b.width, h: b.height, inLine: b.right <= l.right + 0.5 && b.left >= l.left - 0.5 },
    vw: window.innerWidth,
  };
});

/** 창 폭을 바꾸고 다시 연다 — 사이드바 기억을 지우면 셸 기본값(1280 보다 좁으면 닫힘)을 따른다 · sidebar 를 주면 그대로 기억시킨다. */
async function openAt(page, info, width, sidebar) {
  await page.setViewportSize({ width, height: 900 });
  await page.evaluate((sb) => {
    localStorage.removeItem('__shell_walk__');
    if (sb == null) localStorage.removeItem('sim.sidebar.open'); else localStorage.setItem('sim.sidebar.open', sb ? '1' : '0');
  }, sidebar ?? null);
  await page.reload();
  await page.waitForFunction(() => (window.__shell_state__?.config?.apps ?? []).length > 0);
  await waitLanes(page, lanes, info.project.metadata.ready);
}

test.beforeEach(async ({ page }, info) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.waitForFunction(() => (window.__shell_state__?.config?.apps ?? []).length > 0);
  lanes = await readLanes(page);
  minW = await smallestPresetWidth(page);
});
test.afterEach(() => expect(errors.filter((m) => /is not defined|is not a function|Cannot read/.test(m))).toEqual([]));

// 가장 작은 기기 프리셋 폭(사이드바 = 셸 기본값 · 좁으면 닫힘) · 1024 에 사이드바를 연 창
const WIDTHS = [{ name: 'min', sidebar: null }, { name: '1024', width: 1024, sidebar: true }];

for (const W of WIDTHS) {
  test(`① 좁은 창(${W.name}) — 안내 줄이 잘리지 않고 [? 전체 안내] 가 보인다`, async ({ page }, info) => {
    const width = W.width ?? minW;
    await openAt(page, info, width, W.sidebar);
    await expect(tid(page, 'hint-short')).toHaveText('클릭 = 조작 · Shift + 클릭 = 말풍선 대상 · Esc = 선택 해제');
    const toggle = tid(page, 'hint-toggle');
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveText('? 전체 안내');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    const m = await measure(page);
    expect(m.vw).toBe(width);
    expect(m.line.sw, '안내 줄 scrollWidth <= clientWidth').toBeLessThanOrEqual(m.line.cw);
    expect(m.short.sw, '핵심 3개 문구가 말줄임 없이 다 보임').toBeLessThanOrEqual(m.short.cw);
    expect(m.btn.inLine, '[?] 단추가 안내 줄 안에').toBe(true);
    expect(m.btn.right).toBeLessThanOrEqual(m.vw);
    expect(m.btn.w).toBeGreaterThan(0);
    await shot(page, `hint-narrow-${info.project.name}-${width}`);
  });
}

test('② [? 전체 안내] — 펼치면 원래 항목 수만큼 한 줄에 하나 · 다시 누르기 / Esc 로 닫힘 · Enter / Space', async ({ page }, info) => {
  await openAt(page, info, minW, null);
  const toggle = tid(page, 'hint-toggle');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const list = tid(page, 'hint-full');
  await expect(list).toBeVisible();
  await expect(list.locator('li')).toHaveCount(OLD_ITEMS.length);
  expect(await list.locator('li').allTextContents(), '문구는 나누기만 · 바꾸지 않음').toEqual(OLD_ITEMS);
  // 한 줄에 하나 — 항목마다 윗변이 아래로 내려간다
  const tops = await list.locator('li').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
  tops.slice(1).forEach((t, i) => expect(t).toBeGreaterThan(tops[i]));
  // 펼친 목록도 창 안 — 안내가 가로로 넘치게 만들지 않는다
  const r = await list.boundingBox();
  expect(r.x).toBeGreaterThanOrEqual(0);
  expect(r.x + r.width).toBeLessThanOrEqual(minW + 0.5);
  await shot(page, `hint-open-${info.project.name}-${minW}`);
  // 다시 누르기 → 닫힘
  await toggle.click();
  await expect(list).toHaveCount(0);
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  // 키보드: Enter 로 열고 Esc 로 닫고 Space 로 다시 연다 — 포커스는 단추에 남는다
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(tid(page, 'hint-full')).toBeVisible();
  await expect(toggle).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(tid(page, 'hint-full')).toHaveCount(0);
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toBeFocused();
  await page.keyboard.press('Space');
  await expect(tid(page, 'hint-full')).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
});

// 셸이 받치는 좁은 창(1024 · 사이드바 열림/닫힘)과 넓은 창(1440) — 안내를 닫고 · 펼쳐도 가로 스크롤 0 · 모든 레인 화면이 보인다.
// (기기 프리셋 가장 작은 폭(견본 480 등)은 두 화면 최소 폭(레인마다 300px)만으로 넘친다 — 안내와 무관한 기존 배치라 ①② 에서 안내 자리만 본다.)
for (const [width, sidebar] of [[1024, true], [1024, false], [1440, true]]) {
  test(`③ 가로 스크롤 0 — ${width} 사이드바 ${sidebar ? '열림' : '닫힘'} · 안내 닫힘/펼침 · 모든 레인`, async ({ page }, info) => {
    await openAt(page, info, width, sidebar);
    for (const open of [false, true]) {
      if (open) await tid(page, 'hint-toggle').click();
      await expect.poll(async () => (await measure(page)).pageScroll, `가로 스크롤 (펼침=${open})`).toBeLessThanOrEqual(0);
      for (const id of lanes) await expect(page.locator(`#frame-${id}`), `레인 ${id} 화면`).toBeVisible();
    }
    await expect(tid(page, 'hint-full')).toBeVisible();
  });
}
