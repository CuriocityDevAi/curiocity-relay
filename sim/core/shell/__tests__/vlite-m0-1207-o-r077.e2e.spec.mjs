// M0-1207-O · R077 회귀 테스트 — 보냄 → 초기화 → 새 말풍선 → 보냄 성공.
//   A: sentBubbleIds 채움 → [경로 초기화] → 새 말풍선 주입 → 보내기 버튼 활성
//   B: 초기화 후 sentBubbleIds = 0 · sendState = 'idle' 확인
//   C: 초기화 후 주입된 말풍선이 중복 차단 없이 toSend 에 포함됨
//
//   force/JS 클릭 금지 — 모든 버튼은 Playwright locator.click() 으로만.
//   사전: node sim/core/build/serve.mjs 가 SIM_PORT 에 떠 있어야 한다.
//   A4: 레인 ID 하드코딩 금지 — 매니페스트 첫 번째 레인 사용.

import { test, expect } from '@playwright/test';

const PORT = parseInt(process.env.SIM_PORT ?? '8197', 10);
const BASE = `http://127.0.0.1:${PORT}`;

async function waitShellReady(page) {
  await page.goto(BASE + '/');
  await expect(page.locator('#root')).toBeVisible({ timeout: 20_000 });
  await page.waitForFunction(() => window.__shell_state__?.config != null, null, { timeout: 15_000 });
  await expect(page.locator('[data-testid-timeline-wrap="1"]')).toBeVisible({ timeout: 10_000 });
}

// 보낸 상태를 직접 주입: sentBubbleIds 에 id 추가 · sendState='sent'.
async function injectSentState(page) {
  await page.evaluate(() => {
    const st = window.__shell_state__;
    if (!st) throw new Error('shell state unavailable');
    const apps = st.config?.apps ?? [];
    if (apps.length === 0) throw new Error('no lanes');
    const app = apps[0];
    const screens = st.actionMap?.screens?.filter((s) => s.app === app.id) ?? [];
    const scr = screens[0] ?? { id: '/sell', name: 'SELL', app: app.id };
    st.pathId = st.pathId || (st.paths?.[0]?.id ?? 'P-TEST-R077');
    st.steps = [
      { n: 1, app: app.id, kind: 'click', testid: 'btn1', screen: scr.id, name: 'A', value: null },
    ];
    st.currentStep = 1;
    // 말풍선 2개 — id 1, 2
    st.bubbles = [
      { id: 1, step: 1, targets: [], text: '말풍선 첫번째', sent: true, dirty: false },
      { id: 2, step: 1, targets: [], text: '말풍선 두번째', sent: true, dirty: false },
    ];
    st.sel = [];
    st.pathEnded = false;
    // 이미 보낸 것으로 처리
    st.sentBubbleIds = new Set([1, 2]);
    st.ackBubbleIds = new Set([1, 2]);
    st.sendState = 'sent';
    st.sendSentAt = new Date().toISOString();
    st.sendSentCount = 2;
    if (typeof window.__shell_render__ === 'function') window.__shell_render__();
  });
  await page.waitForTimeout(200);
}

test('A — 초기화 후 새 말풍선 → 보내기 버튼 활성', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await waitShellReady(page);
  await injectSentState(page);

  // "보냄 ✓" 상태 확인 (sent=2, unsent=0).
  const sendBtn = page.locator('[data-testid-send-btn="1"], button:has-text("보냄")').first();
  await expect(sendBtn).toBeVisible({ timeout: 5000 });
  const beforeText = await sendBtn.textContent();
  expect(beforeText).toContain('보냄');

  // [경로 초기화] 클릭 → 확인 → 초기화.
  page.once('dialog', (dialog) => dialog.accept());
  await page.locator('[data-testid-reset-path="reset-path-btn"]').click();
  await page.waitForTimeout(400);

  // 초기화 후 sentBubbleIds = 0.
  const sentSize = await page.evaluate(() => window.__shell_state__?.sentBubbleIds?.size ?? -1);
  expect(sentSize).toBe(0);

  // sendState = 'idle'.
  const sendState = await page.evaluate(() => window.__shell_state__?.sendState);
  expect(sendState).toBe('idle');

  // 새 steps + 말풍선 주입 (id = 1 — 경로 초기화 후 id 재사용).
  await page.evaluate(() => {
    const st = window.__shell_state__;
    if (!st) throw new Error('shell state unavailable');
    const apps = st.config?.apps ?? [];
    const app = apps[0];
    const screens = st.actionMap?.screens?.filter((s) => s.app === app.id) ?? [];
    const scr = screens[0] ?? { id: '/sell', name: 'SELL', app: app.id };
    st.steps = [
      { n: 1, app: app.id, kind: 'click', testid: 'btn1', screen: scr.id, name: 'A', value: null },
    ];
    st.currentStep = 1;
    // id=1 재사용 — R077 버그 시 sentBubbleIds.has(1) = true 로 차단됨.
    st.bubbles = [
      { id: 1, step: 1, targets: [], text: '새 말풍선', sent: false, dirty: false },
    ];
    if (typeof window.__shell_render__ === 'function') window.__shell_render__();
  });
  await page.waitForTimeout(200);

  // 보내기 버튼이 "오케에게 보내기 (1)" 으로 나타나야 한다 (차단 없음).
  const newSendBtn = page.locator('[data-testid-send-btn="1"], button:has-text("오케에게 보내기")').first();
  await expect(newSendBtn).toBeVisible({ timeout: 5000 });
  const afterText = await newSendBtn.textContent();
  expect(afterText).toContain('오케에게 보내기');
  expect(afterText).toContain('1');

  await page.screenshot({ path: '/tmp/m0-1207-o-r077-A.png', fullPage: false });
});

test('B — 초기화 후 sentBubbleIds=0 · sendState=idle', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await waitShellReady(page);
  await injectSentState(page);

  // 초기화 전 상태 확인.
  const beforeSent = await page.evaluate(() => window.__shell_state__?.sentBubbleIds?.size ?? -1);
  expect(beforeSent).toBe(2);

  page.once('dialog', (dialog) => dialog.accept());
  await page.locator('[data-testid-reset-path="reset-path-btn"]').click();
  await page.waitForTimeout(400);

  // 초기화 후 모든 send 상태 초기화 확인.
  const result = await page.evaluate(() => {
    const st = window.__shell_state__;
    return {
      sentSize: st?.sentBubbleIds?.size ?? -1,
      ackSize: st?.ackBubbleIds?.size ?? -1,
      sendState: st?.sendState,
      sendSentAt: st?.sendSentAt,
      sendSentCount: st?.sendSentCount,
      stepsLen: st?.steps?.length ?? -1,
      bubblesLen: st?.bubbles?.length ?? -1,
    };
  });

  expect(result.sentSize).toBe(0);
  expect(result.ackSize).toBe(0);
  expect(result.sendState).toBe('idle');
  expect(result.sendSentAt).toBeNull();
  expect(result.sendSentCount).toBe(0);
  expect(result.stepsLen).toBe(0);
  expect(result.bubblesLen).toBe(0);

  await page.screenshot({ path: '/tmp/m0-1207-o-r077-B.png', fullPage: false });
});

test('C — 초기화 후 id=1 말풍선이 toSend 에 포함됨 (R077 차단 없음)', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await waitShellReady(page);
  await injectSentState(page);

  page.once('dialog', (dialog) => dialog.accept());
  await page.locator('[data-testid-reset-path="reset-path-btn"]').click();
  await page.waitForTimeout(400);

  // 초기화 후 id=1 말풍선 (sent=false) 주입.
  await page.evaluate(() => {
    const st = window.__shell_state__;
    if (!st) throw new Error('shell state unavailable');
    const apps = st.config?.apps ?? [];
    const app = apps[0];
    const screens = st.actionMap?.screens?.filter((s) => s.app === app.id) ?? [];
    const scr = screens[0] ?? { id: '/sell', name: 'SELL', app: app.id };
    st.steps = [
      { n: 1, app: app.id, kind: 'click', testid: 'btn1', screen: scr.id, name: 'A', value: null },
    ];
    st.currentStep = 1;
    st.bubbles = [
      { id: 1, step: 1, targets: [], text: '새 말풍선 R077', sent: false, dirty: false },
    ];
    if (typeof window.__shell_render__ === 'function') window.__shell_render__();
  });
  await page.waitForTimeout(200);

  // sentBubbleIds 에 id=1 이 없으므로 toSend 는 1개여야 함.
  const toSendCount = await page.evaluate(() => {
    const st = window.__shell_state__;
    if (!st) return -1;
    // sendToOke 의 toSend 계산 로직 재현.
    return (st.bubbles ?? []).filter((b) => !b.sent && !st.sentBubbleIds.has(b.id)).length;
  });
  expect(toSendCount).toBe(1);

  await page.screenshot({ path: '/tmp/m0-1207-o-r077-C.png', fullPage: false });
});
