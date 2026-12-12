// M0-1207-R · 미보냄 말풍선 확인창 자기 검증.
//   A  미보냄 0 → 확인창 없이 바로 승인 패널.
//   B  미보냄 2개 → 확인창 표시 · 카운트 맞음.
//   C  [취소] → 확인창 닫힘 · 승인 미진행.
//   D  [안 보내고 계속] → 확인창 닫힘 · 미보냄 남아 승인 패널 차단.
//   E  [보내고 계속] → /sim/inbox POST · 확인창 닫힘 · 승인 패널 열림.
//   F  [보내고 계속] 실패 → 오류 표시 · 승인 미진행.
//
//   사전: node sim/core/build/serve.mjs 가 SIM_PORT 에 떠 있어야 한다.
//   A4: 레인 ID 하드코딩 금지 — 매니페스트 사용.

import { test, expect } from '@playwright/test';

const PORT = parseInt(process.env.SIM_PORT ?? '8197', 10);
const BASE = `http://127.0.0.1:${PORT}`;

async function waitShellReady(page) {
  await page.goto(BASE + '/');
  await expect(page.locator('#root')).toBeVisible({ timeout: 20_000 });
  await page.waitForFunction(() => window.__shell_state__?.config != null, null, { timeout: 15_000 });
  await expect(page.locator('[data-testid-timeline-wrap="1"]')).toBeVisible({ timeout: 10_000 });
}

// 승인 대기 상태 주입 — bubbles 는 caller 가 넘김.
async function stagePending(page, bubbles = []) {
  await page.evaluate((bubs) => {
    const st = window.__shell_state__;
    if (!st) throw new Error('shell state unavailable');
    const apps = st.config?.apps ?? [];
    if (apps.length === 0) throw new Error('no lanes');
    const lane = apps[0];
    const pathId = st.pathId || (st.paths?.[0]?.id ?? 'P-TEST-1207-R');
    st.pathId = pathId;
    const step1 = { n: 1, app: lane.id, kind: 'click', testid: 'start', screen: 'Screen·1', name: 's1', value: null };
    st.pathHistory = { [pathId]: [{ endedAt: Date.now(), savedAs: '미승인', steps: [step1], bubbles: bubs }] };
    st.pathEnded = true;
    st.steps = [];
    st.bubbles = [];
    st.sentBubbleIds = new Set();
    st.unsentApproveConfirm = null;
    st.approvalPanel = { open: false, rowChecks: {}, expectedPrior: null, loading: false, submitting: false, toast: null };
    st.stepCandidateValues = {};
    if (typeof window.__shell_render__ === 'function') window.__shell_render__();
  }, bubbles);
  await page.waitForTimeout(80);
}

function makeBubble(id, sent = false) {
  return { id, kind: 'change', step: 1, text: '테스트 말풍선 ' + id, targets: [], sent, dirty: false, revisions: [] };
}

test('A — 미보냄 0 → 확인창 없이 승인 패널 바로 열림', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await waitShellReady(page);
  await stagePending(page, []);
  await page.evaluate(() => window.__shell_open_unsent_confirm__());
  // 확인창 없음.
  await expect(page.locator('[data-testid-unsent-confirm="1"]')).toHaveCount(0, { timeout: 2000 });
  // 승인 패널(정답 값 확인 패널) 열림.
  await expect(page.locator('[data-testid-ap-backdrop="1"]')).toBeVisible({ timeout: 4000 });
});

test('B — 미보냄 2개 → 확인창 표시 · 카운트 맞음', async ({ page }) => {
  await waitShellReady(page);
  await stagePending(page, [makeBubble(1, false), makeBubble(2, false)]);
  await page.evaluate(() => window.__shell_open_unsent_confirm__());
  const backdrop = page.locator('[data-testid-unsent-confirm="1"]');
  await expect(backdrop).toBeVisible({ timeout: 4000 });
  const headText = await backdrop.locator('.unsent-confirm-head').textContent();
  expect(headText).toMatch(/2개/);
  // 승인 패널은 아직 열리지 않음.
  await expect(page.locator('[data-testid-ap-backdrop="1"]')).toHaveCount(0, { timeout: 1000 });
});

test('C — [취소] → 확인창 닫힘', async ({ page }) => {
  await waitShellReady(page);
  await stagePending(page, [makeBubble(1, false)]);
  await page.evaluate(() => window.__shell_open_unsent_confirm__());
  await expect(page.locator('[data-testid-unsent-confirm="1"]')).toBeVisible({ timeout: 4000 });
  await page.locator('[data-testid-unsent-confirm-cancel="1"]').click();
  await expect(page.locator('[data-testid-unsent-confirm="1"]')).toHaveCount(0, { timeout: 3000 });
  // 승인 패널 미열림.
  await expect(page.locator('[data-testid-ap-backdrop="1"]')).toHaveCount(0, { timeout: 1000 });
});

test('D — [안 보내고 계속] → 확인창 닫힘 · 미보냄 남아 승인 패널 차단', async ({ page }) => {
  await waitShellReady(page);
  await stagePending(page, [makeBubble(3, false)]);
  await page.evaluate(() => window.__shell_open_unsent_confirm__());
  await expect(page.locator('[data-testid-unsent-confirm="1"]')).toBeVisible({ timeout: 4000 });
  await page.locator('[data-testid-unsent-confirm-skip="1"]').click();
  // 확인창 닫힘.
  await expect(page.locator('[data-testid-unsent-confirm="1"]')).toHaveCount(0, { timeout: 3000 });
  // 미보냄 남아 있으므로 승인 패널 차단됨 (열리지 않음).
  await expect(page.locator('[data-testid-ap-backdrop="1"]')).toHaveCount(0, { timeout: 1000 });
});

test('E — [보내고 계속] → POST /sim/inbox · 확인창 닫힘 · 승인 패널 열림', async ({ page }) => {
  await waitShellReady(page);
  await stagePending(page, [makeBubble(10, false), makeBubble(11, false)]);

  let inboxCalled = false;
  let inboxBody = null;
  await page.route('**/sim/inbox', async (route) => {
    inboxBody = route.request().postDataJSON();
    inboxCalled = true;
    await route.fulfill({ status: 200, contentType: 'application/json',
      body: JSON.stringify({ ok: true, pushed: true }) });
  });

  await page.evaluate(() => window.__shell_open_unsent_confirm__());
  await expect(page.locator('[data-testid-unsent-confirm="1"]')).toBeVisible({ timeout: 4000 });
  await page.locator('[data-testid-unsent-confirm-send="1"]').click();

  // 확인창 닫힘.
  await expect(page.locator('[data-testid-unsent-confirm="1"]')).toHaveCount(0, { timeout: 5000 });
  // POST 확인.
  expect(inboxCalled).toBe(true);
  expect(Array.isArray(inboxBody?.bubbles)).toBe(true);
  expect(inboxBody.bubbles.length).toBe(2);
  // 승인 패널 열림.
  await expect(page.locator('[data-testid-ap-backdrop="1"]')).toBeVisible({ timeout: 4000 });
});

test('F — [보내고 계속] 실패 → 오류 표시 · 승인 미진행', async ({ page }) => {
  await waitShellReady(page);
  await stagePending(page, [makeBubble(20, false)]);

  await page.route('**/sim/inbox', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json',
      body: JSON.stringify({ ok: false, error: '채널 오류' }) });
  });

  await page.evaluate(() => window.__shell_open_unsent_confirm__());
  await expect(page.locator('[data-testid-unsent-confirm="1"]')).toBeVisible({ timeout: 4000 });
  await page.locator('[data-testid-unsent-confirm-send="1"]').click();

  // 오류 표시.
  await expect(page.locator('[data-testid-unsent-confirm-error="1"]')).toBeVisible({ timeout: 5000 });
  // 확인창 여전히 열려 있음.
  await expect(page.locator('[data-testid-unsent-confirm="1"]')).toBeVisible({ timeout: 1000 });
  // 승인 패널 미열림.
  await expect(page.locator('[data-testid-ap-backdrop="1"]')).toHaveCount(0, { timeout: 1000 });
});
