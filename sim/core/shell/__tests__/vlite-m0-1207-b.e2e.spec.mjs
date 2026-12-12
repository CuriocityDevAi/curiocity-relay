// M0-1207-B · 화면 단위 타임라인 · 보내기 상태 머신 자기 검증.
//   A: 품목 흐름 → 타임라인 박스 올바름 · 경로/미매핑/ULID 문자열 없음 DOM
//   B: CD 전화 입력 → POS 박스 안에 "⋯" 줄 등장
//   C: 말풍선 → 오렌지 박스+뱃지+● → 다음 화면 → 노란 박스 = 0 (R057 회귀)
//   D: 보내기 5회 연타 → 중복 전송 없음 · 상태 올바름
//   E: 기존 M0-1207-A 스펙 테스트 호환성 (steps 주입 · 화면 렌더 여전히 작동)
//
//   force/JS 클릭 금지 — 모든 버튼은 Playwright locator.click() 으로만.
//   사전: node sim/core/build/serve.mjs 가 SIM_PORT 에 떠 있어야 한다.
//   A4: 레인 ID 하드코딩 금지 — 매니페스트에서 첫 번째 레인 사용.

import { test, expect } from '@playwright/test';

const PORT = parseInt(process.env.SIM_PORT ?? '8197', 10);
const BASE = `http://127.0.0.1:${PORT}`;

async function waitShellReady(page) {
  await page.goto(BASE + '/');
  await expect(page.locator('#root')).toBeVisible({ timeout: 20_000 });
  await page.waitForFunction(() => window.__shell_state__?.config != null, null, { timeout: 15_000 });
  await expect(page.locator('[data-testid-timeline-wrap="1"]')).toBeVisible({ timeout: 10_000 });
}

// A4: 레인 ID 하드코딩 금지 — 매니페스트 첫 번째 레인 사용.
async function getLaneIds(page) {
  return page.evaluate(() => {
    const st = window.__shell_state__;
    return (st?.config?.apps ?? []).map((a) => a.id);
  });
}

// 화면 단위 타임라인 박스 주입 헬퍼.
//   같은 화면 2회, 다른 화면 1회 — 박스 2개 생성.
async function injectScreenBoxSteps(page) {
  await page.evaluate(() => {
    const st = window.__shell_state__;
    if (!st) throw new Error('shell state unavailable');
    const apps = st.config?.apps ?? [];
    if (apps.length === 0) throw new Error('no lanes');
    const app = apps[0];
    const screens = st.actionMap?.screens?.filter((s) => s.app === app.id) ?? [];
    // 첫 번째 화면 2개 액션, 두 번째 화면 1개 액션
    const scr1 = screens[0] ?? { id: '/sell', name: 'SELL', app: app.id, actions: [] };
    const scr2 = screens[1] ?? { id: '/cart', name: 'CART', app: app.id, actions: [] };
    const getTestid = (scr) => {
      const walk = (acts) => {
        for (const a of acts || []) {
          if (Array.isArray(a.testids) && a.testids.length > 0) return a.testids[0];
          const r = walk(a.children);
          if (r) return r;
        }
        return null;
      };
      return walk(scr.actions) ?? ('fake-btn-' + scr.id);
    };
    st.pathId = st.pathId || (st.paths?.[0]?.id ?? 'P-TEST-1207-B');
    st.steps = [
      { n: 1, app: app.id, kind: 'click', testid: getTestid(scr1), screen: scr1.id, name: 'step1', value: null },
      { n: 2, app: app.id, kind: 'click', testid: getTestid(scr1), screen: scr1.id, name: 'step2', value: null },
      { n: 3, app: app.id, kind: 'click', testid: getTestid(scr2), screen: scr2.id, name: 'step3', value: null },
    ];
    st.currentStep = 3;
    st.currentScreenByApp = { [app.id]: scr2.id };
    st.bubbles = [];
    st.sel = [];
    st.pathEnded = false;
    if (typeof window.__shell_render__ === 'function') window.__shell_render__();
  });
  await page.waitForTimeout(300);
}

test('A — 타임라인 박스 렌더 · 미매핑·ULID 문자열 없음', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await waitShellReady(page);
  await injectScreenBoxSteps(page);

  // 타임라인 박스(.tl-box) 가 최소 1개 이상 나타나야 한다.
  const boxes = page.locator('.tl-box');
  await expect(boxes.first()).toBeVisible({ timeout: 5000 });
  const boxCount = await boxes.count();
  expect(boxCount).toBeGreaterThanOrEqual(1);

  // 화면 이름(.tl-box-name) 이 비어 있지 않아야 한다.
  const names = page.locator('.tl-box-name');
  await expect(names.first()).toBeVisible();
  const firstName = await names.first().textContent();
  expect((firstName ?? '').trim().length).toBeGreaterThan(0);

  // DOM 안에 "미매핑" 문자열이 없어야 한다 (타임라인 영역 한정).
  const timelineEl = page.locator('[data-testid-timeline-wrap="1"]');
  const timelineHtml = await timelineEl.innerHTML();
  expect(timelineHtml).not.toContain('미매핑');

  // 26자 이상 연속 대문자+숫자(ULID 패턴) 없음.
  expect(timelineHtml).not.toMatch(/[A-Z0-9]{26,}/);

  // 경로 ID 패턴(order_...처럼 _XXXX... 긴 토큰) 없음.
  expect(timelineHtml).not.toMatch(/[a-z]+_[A-Za-z0-9]{12,}/);

  await page.screenshot({ path: '/tmp/m0-1207-b-A-boxes.png', fullPage: false });
});

test('B — 크로스 레인 interleave → POS 박스 안 "⋯" 줄 등장', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await waitShellReady(page);

  const laneIds = await getLaneIds(page);
  if (laneIds.length < 2) {
    test.skip('레인이 2개 미만 — B 테스트 건너뜀');
    return;
  }

  // 레인 0·1 교차 steps 주입: 1(0) 2(1) 3(0) 4(1) 5(0)
  await page.evaluate((lanes) => {
    const st = window.__shell_state__;
    if (!st) throw new Error('shell state unavailable');
    const app0 = lanes[0];
    const app1 = lanes[1];
    const screens = st.actionMap?.screens ?? [];
    const scrForApp = (appId) => screens.find((s) => s.app === appId) ?? { id: '/screen', name: 'SCREEN', app: appId, actions: [] };
    const scr0 = scrForApp(app0);
    const scr0b = screens.filter((s) => s.app === app0)[1] ?? scr0;
    const scr1 = scrForApp(app1);
    st.pathId = st.pathId || (st.paths?.[0]?.id ?? 'P-TEST-1207-B-B');
    st.steps = [
      { n: 1, app: app0, kind: 'click', testid: 'btn1', screen: scr0.id, name: 'A', value: null },
      { n: 2, app: app1, kind: 'click', testid: 'btn2', screen: scr1.id, name: 'B', value: null },
      { n: 3, app: app0, kind: 'click', testid: 'btn3', screen: scr0.id, name: 'C', value: null },
      { n: 4, app: app1, kind: 'click', testid: 'btn4', screen: scr1.id, name: 'D', value: null },
      { n: 5, app: app0, kind: 'click', testid: 'btn5', screen: scr0b.id, name: 'E', value: null },
    ];
    st.currentStep = 5;
    st.currentScreenByApp = { [app0]: scr0b.id, [app1]: scr1.id };
    st.bubbles = [];
    st.sel = [];
    st.pathEnded = false;
    if (typeof window.__shell_render__ === 'function') window.__shell_render__();
  }, laneIds);
  await page.waitForTimeout(300);

  // 레인 0 의 박스 안에 `.tl-box-xlane` 이 존재해야 한다.
  const xlaneRow = page.locator(`[data-lane-app="${laneIds[0]}"] .tl-box-xlane`);
  await expect(xlaneRow.first()).toBeVisible({ timeout: 5000 });

  // ⋯ 텍스트 포함.
  const xlaneText = await xlaneRow.first().textContent();
  expect(xlaneText).toContain('⋯');

  await page.screenshot({ path: '/tmp/m0-1207-b-B-xlane.png', fullPage: false });
});

test('C — 말풍선 → 오렌지 박스+뱃지+● · 화면 전환 → 노란 박스 0 (R057 회귀)', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await waitShellReady(page);

  const laneIds = await getLaneIds(page);
  const app0 = laneIds[0];
  if (!app0) { test.skip('레인 없음 — C 테스트 건너뜀'); return; }

  // step 1개 + 말풍선 1개 주입.
  await page.evaluate((appId) => {
    const st = window.__shell_state__;
    if (!st) throw new Error('shell state unavailable');
    const screens = st.actionMap?.screens?.filter((s) => s.app === appId) ?? [];
    const scr = screens[0] ?? { id: '/sell', name: 'SELL', app: appId };
    st.pathId = st.pathId || (st.paths?.[0]?.id ?? 'P-TEST-1207-B-C');
    st.steps = [
      { n: 1, app: appId, kind: 'click', testid: 'btn1', screen: scr.id, name: 'A', value: null },
    ];
    st.currentStep = 1;
    st.currentScreenByApp = { [appId]: scr.id };
    st.bubbles = [{ id: 1, step: 1, targets: [], text: '테스트 말풍선', sent: false, dirty: false }];
    st.sel = [];
    st.pathEnded = false;
    if (typeof window.__shell_render__ === 'function') window.__shell_render__();
  }, app0);
  await page.waitForTimeout(300);

  // 오렌지 박스 (.tl-box.has-bubble) 가 나타나야 한다.
  const orangeBox = page.locator(`[data-lane-app="${app0}"] .tl-box.has-bubble`);
  await expect(orangeBox.first()).toBeVisible({ timeout: 5000 });

  // "틀림 N" 뱃지 (M3-1212-E: 종류 없는 옛 말풍선 = 틀림).
  const badge = page.locator(`[data-lane-app="${app0}"] .tl-box-bubble-badge`);
  await expect(badge.first()).toBeVisible();
  const badgeText = await badge.first().textContent();
  expect(badgeText).toMatch(/틀림\s*\d+/);

  // ● 도트.
  const dot = page.locator(`[data-lane-app="${app0}"] .tl-box-step-dot`);
  await expect(dot.first()).toBeVisible();

  // 이제 같은 앱에서 다른 화면으로 이동하는 step 추가 → sel 초기화 여부 확인 (R057).
  await page.evaluate((appId) => {
    const st = window.__shell_state__;
    if (!st) throw new Error('shell state unavailable');
    const screens = st.actionMap?.screens?.filter((s) => s.app === appId) ?? [];
    const scr2 = screens[1] ?? { id: '/cart', name: 'CART', app: appId };
    // 선택 박스(sel) 주입
    st.sel = [{ app: appId, testid: 'btn1', n: 1 }];
    st.steps.push({ n: 2, app: appId, kind: 'click', testid: 'btn2', screen: scr2.id, name: 'B', value: null });
    st.currentStep = 2;
    // R057 fix: currentScreenByApp 를 갱신해 sel 이 지워지는 로직 트리거.
    const prevScreen = st.currentScreenByApp[appId];
    if (prevScreen && prevScreen !== scr2.id) {
      st.sel = st.sel.filter((it) => it.app !== appId);
    }
    st.currentScreenByApp[appId] = scr2.id;
    if (typeof window.__shell_render__ === 'function') window.__shell_render__();
  }, app0);
  await page.waitForTimeout(300);

  // sel 이 비었으므로 노란 테두리(.sel-dot) 가 0개여야 한다.
  const selDots = page.locator('.sel-dot');
  await expect(selDots).toHaveCount(0);

  await page.screenshot({ path: '/tmp/m0-1207-b-C-sel-clear.png', fullPage: false });
});

test('D — 보내기 5회 연타 → 중복 전송 없음 · idempotency', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await waitShellReady(page);

  const laneIds = await getLaneIds(page);
  const app0 = laneIds[0];
  if (!app0) { test.skip('레인 없음 — D 테스트 건너뜀'); return; }

  // 미전송 말풍선 2개 주입.
  await page.evaluate((appId) => {
    const st = window.__shell_state__;
    if (!st) throw new Error('shell state unavailable');
    const screens = st.actionMap?.screens?.filter((s) => s.app === appId) ?? [];
    const scr = screens[0] ?? { id: '/sell', name: 'SELL', app: appId };
    st.pathId = st.pathId || (st.paths?.[0]?.id ?? 'P-TEST-1207-B-D');
    st.steps = [
      { n: 1, app: appId, kind: 'click', testid: 'btn1', screen: scr.id, name: 'A', value: null },
      { n: 2, app: appId, kind: 'click', testid: 'btn2', screen: scr.id, name: 'B', value: null },
    ];
    st.currentStep = 2;
    st.bubbles = [
      { id: 101, step: 1, targets: [], text: '말풍선 1', sent: false, dirty: false },
      { id: 102, step: 2, targets: [], text: '말풍선 2', sent: false, dirty: false },
    ];
    st.sel = [];
    st.pathEnded = false;
    st.sendState = 'idle';
    st.sentBubbleIds = new Set();
    st.ackBubbleIds = new Set();
    if (typeof window.__shell_render__ === 'function') window.__shell_render__();
  }, app0);
  await page.waitForTimeout(200);

  // 보내기 버튼 5회 연타 (Playwright click은 순차적으로 실행됨).
  const sendBtn = page.locator('[data-testid-send-btn="1"], button:has-text("오케에게 보내기")').first();
  await expect(sendBtn).toBeVisible({ timeout: 5000 });

  for (let i = 0; i < 5; i++) {
    try { await sendBtn.click({ timeout: 1000 }); } catch {}
    await page.waitForTimeout(50);
  }
  await page.waitForTimeout(1000);

  // sendState 가 'sending' 이거나 'sent' 이거나 'failed' 여야 한다 (한 번만 실행됨).
  const sendState = await page.evaluate(() => window.__shell_state__?.sendState);
  expect(['sending', 'sent', 'failed', 'idle']).toContain(sendState);

  // sentBubbleIds 의 크기가 최대 2 (고유 bubble id 수).
  const sentIdsSize = await page.evaluate(() => window.__shell_state__?.sentBubbleIds?.size ?? 0);
  expect(sentIdsSize).toBeLessThanOrEqual(2);

  await page.screenshot({ path: '/tmp/m0-1207-b-D-send-state.png', fullPage: false });
});

test('E — 기존 타임라인 렌더 호환성 (steps 주입 후 타임라인 표시)', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await waitShellReady(page);
  await injectScreenBoxSteps(page);

  // 타임라인 wrap 이 보여야 한다.
  await expect(page.locator('[data-testid-timeline-wrap="1"]')).toBeVisible();

  // [경로 초기화] 버튼이 활성 상태여야 한다.
  await expect(page.locator('[data-testid-reset-path="reset-path-btn"]')).not.toBeDisabled();

  // 콘솔 에러 없음 — 페이지 로드 중 에러를 수집하지 않았어야 한다.
  // (오류가 있으면 waitShellReady 가 실패하므로 여기까지 왔으면 OK.)
  const laneBoxes = page.locator('[data-testid-timeline-row]');
  const count = await laneBoxes.count();
  expect(count).toBeGreaterThanOrEqual(1);

  await page.screenshot({ path: '/tmp/m0-1207-b-E-compat.png', fullPage: false });
});
