// M0-1207-P · 경로 승인 패널 자기 검증 (M3-1212-C: 자동 판정 · 예외만 질문).
//   A  이상 없는 값은 접힌 한 줄 · 펼치면 보인다.
//   B  예외가 있으면 답하기 전에는 [승인] 비활성.
//   C  예외 없음 → [전체 승인] 한 번 → POST /sim/approvals (토큰 헤더 자동 포함) → expectedValues 포함.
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
    const lane = apps[0];
    const pathId = st.pathId || (st.paths?.[0]?.id ?? 'P-TEST-1207-P');
    st.pathId = pathId;
    const step1 = { n: 1, app: lane.id, kind: 'click', testid: 'start', screen: 'Screen·1', name: 's1', value: null };
    const step2 = { n: 2, app: lane.id, kind: 'click', testid: 'next',  screen: 'Screen·2', name: 's2', value: null };
    // steps 가 pathHistory 로 이동되어야 승인 대기 상태.
    st.pathHistory = { [pathId]: [{ endedAt: Date.now(), savedAs: '미승인', steps: [step1, step2], bubbles: [] }] };
    st.pathEnded = true;
    st.steps = [];
    // 후보 2개에 값 주입 (exact + visible).
    st.stepCandidateValues = {
      1: { [`${lane.id}:checkout-grand-total`]: { text: 'Rp 50.000', visible: true } },
      2: { [`${lane.id}:receipt-card`]: { text: 'ReceiptCard body', visible: true } },
    };
    st.approvalPanel = { open: false, rowChecks: {}, expectedPrior: null, loading: false, submitting: false, toast: null };
    st.bubbles = [];
    if (typeof window.__shell_render__ === 'function') window.__shell_render__();
  });
  await page.waitForTimeout(100);
}

test('A — 이상 없는 값은 "자동 확인 N건" 한 줄 · 펼치면 보인다', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await waitShellReady(page);
  await stageApproval(page);
  await page.evaluate(() => window.__shell_open_approval__());
  await expect(page.locator('[data-testid-ap-backdrop="1"]')).toBeVisible({ timeout: 4000 });
  await expect(page.locator('[data-testid-ap-progress="1"]')).toHaveText('이상 없음');
  const auto = page.locator('[data-testid-ap-auto="2"]');
  await expect(auto).toContainText('자동 확인 2건 일치');
  await expect(page.locator('[data-testid-ap-auto-list]')).toHaveCount(0);
  await auto.click();
  await expect(page.locator('[data-testid-ap-auto-list]')).toContainText('Rp 50.000');
});

test('B — 예외는 답해야 승인할 수 있다', async ({ page }) => {
  await waitShellReady(page);
  await stageApproval(page);
  await page.evaluate(() => {
    const st = window.__shell_state__;
    st.stepAlerts = { 2: [{ app: st.config.apps[0].id, text: 'some_not_configured' }] };
    window.__shell_open_approval__();
  });
  const approve = page.locator('[data-testid-ap-approve="1"]');
  await expect(page.locator('[data-testid-ap-ex]')).toHaveCount(1);
  await expect(approve).toBeDisabled();
  await page.locator('[data-testid-ap-ex-ok]').click();
  await expect(approve).toBeEnabled();
});

test('C — 예외 없음 → [전체 승인] 한 번 → expectedValues 포함 POST', async ({ page }) => {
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
    const lane = apps[0];
    const pathId = st.pathId || 'P-ABS';
    st.pathId = pathId;
    // 해결된 말풍선 (isAcked) 를 pathHistory 에 승인 대기로 두면 bubbleBlock 돼 안 보임.
    // 대신 "지금 경로" 안에서 해결 처리된 말풍선 1개 + 해결 상태.
    st.steps = [{ n: 1, app: lane.id, kind: 'click', testid: 'x', screen: 'Screen·1', name: 's1', value: null }];
    st.currentStep = 1;
    st.currentScreenByApp = { [lane.id]: 'Screen·1' };
    st.bubbles = [
      { id: 1, step: 1, text: '여기 잘못됨', targets: [{ app: lane.id, testid: 'stale-el' }], sent: true, dirty: false, summarized: false, revisions: [] },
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
