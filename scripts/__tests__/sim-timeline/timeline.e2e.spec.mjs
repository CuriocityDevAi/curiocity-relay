// M3-1212-B — 설계심 타임라인: 실제 앱(레인) 조작 1번 = 단계 1개 · 설계심 조작 = 단계 0개.
// 사전: sim-boot-storeport.sh(fallback_seed) + assemble + serve.mjs 가 SIM_PORT 에 떠 있어야 한다.
// 실행: SIM_PORT=<포트> npx playwright test -c scripts/__tests__/sim-timeline (@playwright/test 필요).
// 위치: 코어는 앱 이름 금지(A4) · 앱 폴더는 실행 코드 금지(A5) 라서 scripts/__tests__ 에 둔다.
//   보내기 시험이 채널에 쓰므로 SIM_CHANNEL=off 또는 시험용 SIM_CHANNEL_REPO/DIR 로 띄울 것.
import { test, expect } from '@playwright/test';
import { drawnLanes, topAt, insideTop } from './lanes.mjs';

const APP_EVENTS = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'click'];
// M1-1217-Z · 레인은 설정에서 읽는다 (Todoboss · CareAgent · Wing 도 같은 시험 모양). 그리는 레인 = 서버가 고른 레인(selected_lanes) ·
// 없으면 config.apps 전부 (app.js loadConfig 와 같은 규칙). 걷는 레인 = 그 첫 레인. 상품 카드 · 화면 이름은 이 시험이 걷는 시나리오일 뿐.
let LANE; // { id, label }
let pos;
async function readLane(page) {
  const lanes = drawnLanes(await (await page.request.get('/sim-config.json')).json()); // M2-1217-AN · 규칙은 lanes.mjs 한 곳
  expect(lanes.length, '설정 config.apps 레인').toBeGreaterThan(0);
  return { id: lanes[0].id, label: lanes[0].label };
}

const steps = (page) => page.evaluate(() => window.__shell_state__.steps.map((s) => ({ ...s, serverState: null })));
const sel = (page) => page.evaluate(() => window.__shell_state__.sel.map((s) => s.testid));
const framesTop = (page) => page.evaluate(() => {
  const r = document.querySelector('.frames').getBoundingClientRect();
  return Math.round(r.top + window.scrollY);
});
const card = (n = 0) => pos.locator('[data-testid^="product-handle_"][data-testid$="_card"]').nth(n);
const posBody = () => pos.locator('body');
const settle = (page) => page.waitForTimeout(700);

// 앱 쪽에서 실제로 받은 포인터 이벤트 — bridge 뒤(document)에서 센다.
const watchApp = () => posBody().evaluate((_, types) => {
  window.__app_events__ = [];
  for (const t of types) document.addEventListener(t, (e) => window.__app_events__.push(e.type), true);
}, APP_EVENTS);
const appEvents = () => posBody().evaluate(() => window.__app_events__);

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  LANE ??= await readLane(page);
  pos = page.frameLocator(`#frame-${LANE.id}`);
  await card().waitFor({ timeout: 45_000 });
  await expect.poll(() => page.evaluate(() => Object.values(window.__shell_state__.laneStatus).filter(Boolean).length)).toBe(0);
  await settle(page);
  expect(await steps(page)).toHaveLength(0);
});

test('상품 클릭 1번 → 단계 1개 · 이름은 사람 말 · 프레임 top 불변', async ({ page }) => {
  const top = await framesTop(page);
  await card().click();
  await expect(pos.getByTestId('product-detail-add-to-cart')).toBeVisible();
  await settle(page);

  const got = await steps(page);
  expect(got).toHaveLength(1);
  expect(got[0]).toMatchObject({ n: 1, app: LANE.id, kind: 'click', screen: `${LANE.id}.sell` });
  const rows = page.locator('[data-testid-timeline-live] .tl-box-step-btn');
  await expect(rows).toHaveCount(1);
  await expect(rows).toHaveText(/^Add product · \S/);
  await expect(page.locator('[data-testid-timeline-live]')).not.toContainText(/product handle|초기 화면/);
  expect(await framesTop(page)).toBe(top);
});

test('옛 "변경 건" 탭과 오케 정리 칸이 없다 · 보낼 말풍선 수는 [오케에게 보내기] 에 보인다', async ({ page }) => {
  await card().click();
  await settle(page);
  await expect(page.locator('.timeline-head-left')).toHaveText('타임라인');
  await expect(page.locator('.summary')).toHaveCount(0);
  await expect(page.locator('#root')).not.toContainText(/변경 건|오케 정리/);
  await pos.getByTestId('product-detail-add-to-cart').click({ modifiers: ['Shift'] });
  await page.locator('#draft-popover').fill('버튼이 작아');
  await page.locator('#draft-popover').press('ControlOrMeta+Enter');
  await expect(page.locator('#btn-send')).toContainText('오케에게 보내기 (1)');
});

test('클릭 뒤 키 반복·Esc·단축키·글자 → 단계가 안 늘어난다 (폭주 원인)', async ({ page }) => {
  const top = await framesTop(page);
  await card().click();
  await settle(page);
  for (let i = 0; i < 50; i++) await page.keyboard.down('ArrowDown');
  await page.keyboard.up('ArrowDown');
  await page.keyboard.type('hello');
  await page.keyboard.press('ControlOrMeta+v');
  await page.keyboard.press('Escape');
  await settle(page);
  expect(await steps(page)).toHaveLength(1);
  expect(await framesTop(page)).toBe(top);
});

test('입력칸에 여러 글자 → 클릭 1 + 입력 1 · 마지막 값만', async ({ page }) => {
  const input = pos.locator('input').first();
  await input.click();
  await page.keyboard.type('latte', { delay: 30 });
  await settle(page);
  const got = await steps(page);
  expect(got.map((s) => s.kind)).toEqual(['click', 'input']);
  expect(got[1].value).toBe('latte');
  await expect(page.locator('[data-testid-timeline-live] .tl-box-step-btn').filter({ hasText: /^—?$/ })).toHaveCount(0);
});

// M1-1217-Z · 2단계 B(#325)부터 Shift+클릭 하면 말풍선 창이 '고른 대상 오른쪽 아래'에 떠 있다(flow.js placePopover).
//   예전처럼 왼쪽 카드 → 오른쪽 카드 순으로 고르면 두 번째 클릭이 그 창에 떨어져 대상이 1개에 멈췄다(시험이 낡음 · 앱 고장 아님).
//   그래서 오른쪽 → 왼쪽 순으로 고르고, 다음 대상이 창에 가리지 않았는지를 먼저 단언한다.
// M2-1217-AN · 맨 위가 iframe 이면 그 iframe 이 대상 레인 것인지 본다 — 다른 레인 iframe 이 덮어도 '안 가림'이던 구멍(#340 리뷰 nit 2).
//   대상 레인 iframe 이 맞으면 그 안에서도 한 번 더 본다 (앱 안 덮개).
const coveredBy = async (page, loc) => {
  const el = await loc.elementHandle();
  const frameEl = await (await el.ownerFrame()).frameElement();
  const b = await loc.boundingBox();
  return (await page.evaluate(topAt, [b.x + b.width / 2, b.y + b.height / 2, frameEl])) ?? el.evaluate(insideTop);
};

test('가림 판정: 다른 레인 iframe 이 대상을 덮으면 가림이다', async ({ page }) => {
  const others = (await page.locator('iframe[id^="frame-"]').evaluateAll((fs) => fs.map((f) => f.id))).filter((id) => id !== `frame-${LANE.id}`);
  test.skip(others.length === 0, '그리는 레인이 1개뿐 — 덮을 다른 레인이 없다');
  expect(await coveredBy(page, card(0)), '덮기 전').toBeNull();
  const b = await card(0).boundingBox();
  // 레인 칸이 transform 을 가질 수 있어 body 로 옮겨서 화면 좌표 그대로 덮는다 (옮기면 그 iframe 은 다시 로드된다 · 이 시험만 쓴다).
  await page.locator(`#${others[0]}`).evaluate((f, r) => Object.assign(document.body.appendChild(f).style, {
    position: 'fixed', left: `${r.x - 10}px`, top: `${r.y - 10}px`, width: `${r.width + 20}px`, height: `${r.height + 20}px`, zIndex: '2147483647',
  }), b);
  expect(await coveredBy(page, card(0)), '다른 레인 iframe 이 덮음').toBe(`iframe#${others[0]}`);
});

test('Shift+클릭 → 단계 0 · 앱에 이벤트 전달 0 · 대상은 쌓이고 Esc 로 풀린다', async ({ page }) => {
  await watchApp();
  const top = await framesTop(page);
  await card(1).click({ modifiers: ['Shift'] });
  await expect.poll(() => sel(page)).toHaveLength(1);
  await expect(page.locator('[data-testid-bubble-popover]')).toBeVisible(); // 떠 있는 말풍선 창
  expect(await appEvents(), '첫 Shift+클릭부터 앱에 새면 안 된다').toEqual([]);
  expect(await coveredBy(page, card(0)), '다음 대상(왼쪽 카드)이 말풍선 창에 가리면 안 된다').toBeNull();
  await card(0).click({ modifiers: ['Shift'] });
  await expect.poll(() => sel(page)).toHaveLength(2);
  expect(await sel(page)).toEqual([await card(1).getAttribute('data-testid'), await card(0).getAttribute('data-testid')]);
  await expect(page.locator('[data-testid-bubble-target]')).toContainText(`대상: ${LANE.label}`); // 레인 이름은 설정의 label
  await settle(page);
  expect(await steps(page)).toHaveLength(0);
  expect(await appEvents()).toEqual([]);
  await expect(pos.getByTestId('product-detail-add-to-cart')).toHaveCount(0);
  expect(await framesTop(page)).toBe(top);

  await expect(page.locator('#draft-popover')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect.poll(() => sel(page)).toHaveLength(0);
  await expect(page.locator('[data-testid-bubble-popover]')).toHaveCount(0); // 창도 닫힌다
  expect(await steps(page)).toHaveLength(0);
  expect(await appEvents()).toEqual([]);

  // 같은 앱 조작은 바로 다시 된다.
  await card(0).click();
  await expect(pos.getByTestId('product-detail-add-to-cart')).toBeVisible();
  await settle(page);
  expect(await steps(page)).toHaveLength(1);
  expect(await appEvents()).toContain('click');
});

test('누른 뒤 Shift 를 먼저 떼어도 앱에 클릭이 새지 않는다', async ({ page }) => {
  await watchApp();
  await card().hover();
  await page.keyboard.down('Shift');
  await page.mouse.down();
  await page.keyboard.up('Shift');
  await page.mouse.up();
  await settle(page);
  expect(await appEvents()).toEqual([]);
  expect(await steps(page)).toHaveLength(0);
  expect(await sel(page)).toHaveLength(1);
});

test('Shift+드래그 → 단계 0 · 앱에 이벤트 전달 0 · 안에 든 것만 선택', async ({ page }) => {
  await watchApp();
  const a = await card(0).boundingBox();
  const b = await card(1).boundingBox();
  await page.keyboard.down('Shift');
  await page.mouse.move(b.x + b.width + 1, b.y - 4);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width + 1, b.y + b.height + 6, { steps: 6 });
  await page.mouse.up();
  await page.keyboard.up('Shift');
  await settle(page);
  expect(await steps(page)).toHaveLength(0);
  expect(await appEvents()).toEqual([]);
  const picked = await sel(page);
  const cardId = await card(1).getAttribute('data-testid');
  expect(picked).toContain(cardId);
  expect(picked).not.toContain('product-list');
});

test('설계심 자체 조작(화면 전체·기기 크기·말풍선 입력/달기/보내기) → 단계 0', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await card().click();
  await settle(page);
  expect(await steps(page)).toHaveLength(1);
  const top = await framesTop(page);
  await watchApp();

  await page.locator(`#btn-screen-${LANE.id}`).click();
  await page.locator(`#btn-screen-${LANE.id}`).click();
  await page.locator(`#preset-${LANE.id}`).selectOption('1');
  await page.locator(`#preset-${LANE.id}`).selectOption('0');
  // 말풍선 2개 연속 — 두 번째도 입력칸에 바로 포커스가 가야 글자가 앱(레인)으로 새지 않는다.
  for (const text of ['first note', 'second note']) {
    await pos.getByTestId('product-detail-add-to-cart').click({ modifiers: ['Shift'] });
    await expect(page.locator('#draft-popover')).toBeFocused();
    await page.keyboard.type(text);
    await page.locator('[data-testid-bubble-popover-save]').click();
    await expect.poll(() => sel(page)).toHaveLength(0);
  }
  expect(await page.evaluate(() => window.__shell_state__.bubbles.map((b) => [b.text, b.targets[0].testid])))
    .toEqual([['first note', 'product-detail-add-to-cart'], ['second note', 'product-detail-add-to-cart']]);
  await page.locator('#btn-send').click();
  await expect.poll(() => page.evaluate(() => window.__shell_state__.sendState), { timeout: 30_000 }).toBe('sent');
  await settle(page);
  expect(await steps(page)).toHaveLength(1);
  expect(await appEvents()).toEqual([]);
  expect(await framesTop(page)).toBe(top);

  await page.locator('[data-testid-reset-path]').click();
  await settle(page);
  expect(await steps(page)).toHaveLength(0);
});

test('통과로 종료 → 그 단계가 그대로 승인 대기로 · 확인 팝업이 바로 열림 · 새 단계 0 · 승인 저장', async ({ page }) => {
  await card().click();
  await settle(page);
  await page.locator('[data-testid-end-path]').click();
  await expect(page.locator('[data-testid-timeline-history] .tl-box-step-btn')).toHaveCount(1);
  await settle(page);
  expect(await steps(page)).toHaveLength(0);

  // 승인 회귀 — 말풍선 없는 경로는 서버가 받아 준다.
  const approved = page.waitForResponse((r) => r.url().endsWith('/sim/approvals') && r.request().method() === 'POST');
  await page.getByRole('button', { name: /전체 승인/ }).click();
  const res = await approved;
  expect(res.status()).toBe(200);
  expect(res.request().postDataJSON().trace).toHaveLength(1);
});

test('빈 바탕 클릭 → 단계 0', async ({ page }) => {
  const box = await pos.getByTestId('product-list').boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height - 5);
  await settle(page);
  expect(await steps(page)).toHaveLength(0);
});

test('단계가 많아도 프레임 top 불변 · 레인 안에서 스크롤 · 최신 단계가 보인다', async ({ page }) => {
  const top = await framesTop(page);
  await card().click();
  const plus = pos.getByTestId('quantity-increment');
  for (let i = 0; i < 12; i++) await plus.click();
  await settle(page);
  expect(await steps(page)).toHaveLength(13);
  expect(await framesTop(page)).toBe(top);
  const card13 = page.locator(`[data-testid-timeline-chips="${LANE.id}:live"] .tl-box-rows`).last(); // 레인째가 아니라 카드 안에서 스크롤 (M3-1212-F)
  const m = await card13.evaluate((el) => ({ sh: el.scrollHeight, ch: el.clientHeight, st: el.scrollTop }));
  expect(m.sh).toBeGreaterThan(m.ch);
  expect(m.st + m.ch).toBeGreaterThanOrEqual(m.sh - 2);
  await expect(page.locator(`[data-testid-tl-step="${LANE.id}:13"]`)).toBeInViewport();
});

// 레인 경로 · 리다이렉트 · 화면 확인은 lanes.e2e.spec.mjs (설정의 모든 레인을 돈다 · M2-1217-AN).
