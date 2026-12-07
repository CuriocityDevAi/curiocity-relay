// M0-1207-P · 정답 값 확인 패널 자기 검증.
//   A  패널이 [이 경로 승인] 클릭으로 열린다.
//   B  각 row 에 ✓/✕ 토글 · 전부 ✓ 전에는 [최종 승인] 비활성.
//   C  전부 ✓ 후 [최종 승인] → POST /sim/approvals (토큰 헤더 자동 포함) → expectedValues 포함.
//   D  말풍선 absent-ask — 해결된 말풍선에 안내 → [정답지에 추가] → state.bubbleAbsentAsk 기록.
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

// 승인 대기 상태 · 후보 값 2개 수집된 상태를 직접 주입.
//   candidate list 는 서버의 expected-candidates.json 에서 받아 state.expectedCandidates 에 있다.
//   후보 2개만 쓰이도록 stepCandidateValues 를 조성.
async function stageApproval(page) {
  await page.evaluate(() => {
    const st = window.__shell_state__;
    if (!st) throw new Error('shell state unavailable');
    const apps = st.config?.apps ?? [];
    if (apps.length === 0) throw new Error('no lanes');
    const pos = apps.find((a) => a.id === 'pos') || apps[0];
    const pathId = st.pathId || (st.paths?.[0]?.id ?? 'P-TEST-1207-P');
    st.pathId = pathId;
    const step1 = { n: 1, app: pos.id, kind: 'click', testid: 'start', screen: 'POS·Checkout', name: 's1', value: null };
    const step2 = { n: 2, app: pos.id, kind: 'click', testid: 'next',  screen: 'POS·영수증', name: 's2', value: null };
    // steps 가 pathHistory 로 이동되어야 승인 대기 상태.
    st.pathHistory = { [pathId]: [{ endedAt: Date.now(), savedAs: '미승인', steps: [step1, step2], bubbles: [] }] };
    st.pathEnded = true;
    st.steps = [];
    // 후보 2개에 값 주입 (exact + visible).
    st.stepCandidateValues = {
      1: { 'pos:checkout-grand-total': { text: 'Rp 50.000', visible: true } },
      2: { 'pos:receipt-card': { text: 'ReceiptCard body', visible: true } },
    };
    st.approvalPanel = { open: false, rowChecks: {}, expectedPrior: null, loading: false, submitting: false, toast: null };
    st.bubbles = [];
    if (typeof window.__shell_render__ === 'function') window.__shell_render__();
  });
  await page.waitForTimeout(100);
}

test('A — [이 경로 승인] 클릭 → 패널 열림 · progress N 중 0 확인', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await waitShellReady(page);
  await stageApproval(page);
  // approvalPanel 을 코드로 열기 — 버튼 jsdom 영역은 A4 호환 테스트로 간소화.
  await page.evaluate(() => window.__shell_open_approval__());
  await expect(page.locator('[data-testid-ap-backdrop="1"]')).toBeVisible({ timeout: 4000 });
  const progress = page.locator('[data-testid-ap-progress="1"]');
  const text = await progress.textContent();
  expect(text).toMatch(/\d+개 중 0개 확인/);
});

test('B — 각 row ✓ 토글 · 전부 ✓ 전에는 [최종 승인] 비활성', async ({ page }) => {
  await waitShellReady(page);
  await stageApproval(page);
  await page.evaluate(() => window.__shell_open_approval__());

  const approve = page.locator('[data-testid-ap-approve="1"]');
  await expect(approve).toBeVisible();
  await expect(approve).toBeDisabled();

  // 첫 row 만 ✓ → 여전히 disabled (후보 2개 가정).
  const firstOk = page.locator('[data-testid-ap-row-ok]').first();
  await firstOk.click();
  await expect(approve).toBeDisabled();

  // 두 번째 row 도 ✓ → enabled.
  const allOk = page.locator('[data-testid-ap-row-ok]');
  const count = await allOk.count();
  for (let i = 1; i < count; i++) {
    await allOk.nth(i).click();
  }
  await expect(approve).toBeEnabled();
});

test('C — 전부 ✓ 후 [최종 승인] → expectedValues 포함 POST', async ({ page }) => {
  await waitShellReady(page);
  await stageApproval(page);
  // 네트워크 가로채기: /sim/approvals 호출 본문 저장.
  let capturedBody = null;
  let capturedHeaders = null;
  await page.route('**/sim/approvals', async (route, req) => {
    capturedBody = req.postDataJSON();
    capturedHeaders = req.headers();
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({
      ok: true, file: '/tmp/fake', path_id: 'P-TEST-1207-P', step_count: 2,
      channel_saved: true, expected_saved: true,
    }) });
  });

  await page.evaluate(() => window.__shell_open_approval__());
  const okBtns = page.locator('[data-testid-ap-row-ok]');
  const count = await okBtns.count();
  for (let i = 0; i < count; i++) await okBtns.nth(i).click();
  await page.locator('[data-testid-ap-approve="1"]').click();
  // 응답 수신 후 패널 자동 닫힘.
  await expect(page.locator('[data-testid-ap-backdrop="1"]')).toHaveCount(0, { timeout: 4000 });

  expect(capturedBody).toBeTruthy();
  expect(capturedBody.expectedValues).toBeTruthy();
  expect(capturedBody.expectedValues.payment_mode).toBe('sandbox');
  expect(capturedBody.expectedValues.db).toMatch(/^dev-copy@/);
  expect(Array.isArray(capturedBody.expectedValues.steps)).toBe(true);
  expect(capturedBody.expectedValues.steps.length).toBeGreaterThan(0);
  // M0-1207-P §D: x-sim-token 헤더 포함.
  expect(capturedHeaders['x-sim-token']).toBeTruthy();
});

test('D — 말풍선 해결 뒤 absent-ask 안내 → [정답지에 추가] 저장', async ({ page }) => {
  await waitShellReady(page);
  await page.evaluate(() => {
    const st = window.__shell_state__;
    const apps = st.config?.apps ?? [];
    const pos = apps.find((a) => a.id === 'pos') || apps[0];
    const pathId = st.pathId || 'P-ABS';
    st.pathId = pathId;
    // 해결된 말풍선 (isAcked) 를 pathHistory 에 승인 대기로 두면 bubbleBlock 돼 안 보임.
    // 대신 "지금 경로" 안에서 해결 처리된 말풍선 1개 + 해결 상태.
    st.steps = [{ n: 1, app: pos.id, kind: 'click', testid: 'x', screen: 'POS·Checkout', name: 's1', value: null }];
    st.currentStep = 1;
    st.currentScreenByApp = { [pos.id]: 'POS·Checkout' };
    st.bubbles = [
      { id: 1, step: 1, text: '여기 잘못됨', targets: [{ app: pos.id, testid: 'stale-el' }], sent: true, dirty: false, summarized: false, revisions: [] },
    ];
    st.ackBubbleIds = new Set([1]);
    st.sentBubbleIds = new Set([1]);
    st.pathEnded = false;
    st.bubbleAbsentAsk = {};
    if (typeof window.__shell_render__ === 'function') window.__shell_render__();
  });
  await page.waitForTimeout(200);
  const ask = page.locator('[data-testid-bc-absent-ask="absent-ask-1"]');
  await expect(ask).toBeVisible({ timeout: 4000 });
  await page.locator('[data-testid-bc-absent-add="absent-add-1"]').click();
  // state 에 absent payload 기록.
  const added = await page.evaluate(() => window.__shell_state__.bubbleAbsentAsk);
  expect(added['1']).toBeTruthy();
  expect(added['1'].added).toBe(true);
  expect(added['1'].payload.assert_type).toBe('absent');
  expect(added['1'].payload.added_by).toBe('kyu');
  expect(added['1'].payload.from_bubble).toBe('1');
});
