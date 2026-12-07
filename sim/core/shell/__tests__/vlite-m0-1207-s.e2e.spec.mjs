// M0-1207-S · 화면 이름 데모 · 타임라인 박스 제목 한국어 검증
//   시나리오 1: 현금 결제 1회
//   시나리오 2: QRIS 대기→Cancel→현금 결제
//   시나리오 3: CD 번호 입력 포함 흐름
//
//   사전: M0-1207-R 의 serve.mjs 가 SIM_PORT (기본 8197) 에 떠 있어야 한다.

import { test, expect } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const PORT = parseInt(process.env.SIM_PORT ?? '8197', 10);
const BASE = `http://127.0.0.1:${PORT}`;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SHOT_DIR = path.join(__dirname, '..', '..', '..', 'apps', 'meros-pos-cd', 'demo-shots');

async function waitShellReady(page) {
  await page.goto(BASE + '/');
  await expect(page.locator('#root')).toBeVisible({ timeout: 20_000 });
  await page.waitForFunction(() => window.__shell_state__?.config != null, null, { timeout: 15_000 });
  await expect(page.locator('[data-testid-timeline-wrap="1"]')).toBeVisible({ timeout: 10_000 });
}

// steps 를 직접 주입 후 렌더 — URL path 로 screen 필드를 채우면 path 판별 테스트가 됨.
async function injectSteps(page, steps) {
  await page.evaluate((stepsArg) => {
    const st = window.__shell_state__;
    if (!st) throw new Error('shell state unavailable');
    st.steps = stepsArg.map((s, i) => ({
      n: i + 1,
      app: s.app,
      kind: s.kind || 'click',
      testid: s.testid || null,
      screen: s.screen || null,
      name: s.name || null,
      value: null,
      selector: null,
      viewport: {},
      serverState: null,
      t: Date.now() + i,
    }));
    st.currentStep = st.steps.length;
    st.pathEnded = false;
    st.endSuggest = false;
    st.approvalPanel = { open: false, rowChecks: {}, expectedPrior: null, loading: false, submitting: false, toast: null };
    if (typeof window.__shell_render__ === 'function') window.__shell_render__();
  }, steps);
  await page.waitForTimeout(200);
}

// tl-box-name 텍스트 목록 반환 (app 레인 필터)
async function boxNames(page, app) {
  const rows = page.locator(`[data-testid-timeline-row="${app}:live"]`);
  await expect(rows).toHaveCount(1, { timeout: 5000 });
  const names = await rows.locator('.tl-box-name').allTextContents();
  return names;
}

// ───────────────────────────────────────────────────────────────
// 시나리오 1: 현금 결제 1회
// ───────────────────────────────────────────────────────────────
test('시나리오 1 — 현금 결제 · 타임라인 박스 제목 전부 한국어', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await waitShellReady(page);

  // POS: 판매 → 장바구니 → 결제 수단 → 현금 결제 (URL path) → 결제 완료
  // CD:  대기 화면 → 장바구니 화면 → 결제 완료 → 적립 완료
  await injectSteps(page, [
    { app: 'pos', testid: 'sell-top-bar', screen: 'pos.sell' },
    { app: 'cd',  testid: 'main-screen' },
    { app: 'pos', testid: 'cart-pay', screen: 'pos.cart' },
    { app: 'cd',  testid: 'order-list-screen' },
    { app: 'pos', testid: 'checkout-pay-cash', screen: 'pos.checkout' },
    { app: 'cd',  testid: 'keypad-screen' },
    // 현금 결제: URL path 로 주입 → path 판별 검증
    { app: 'pos', screen: '/checkout/tender-cash/order_01ABCDE' },
    { app: 'cd',  testid: 'confirm-panel' },
    { app: 'pos', testid: 'payment-success', screen: 'pos.success' },
    { app: 'cd',  testid: 'payment-complete-panel' },
    { app: 'cd',  testid: 'earned-panel' },
  ]);

  const posNames = await boxNames(page, 'pos');
  const cdNames  = await boxNames(page, 'cd');

  // 영어 대문자 이름 없음
  for (const n of [...posNames, ...cdNames]) {
    expect(/^[A-Z][A-Z ]+$/.test(n), `영어 대문자 이름: "${n}"`).toBe(false);
    expect(n, '빈 이름').toBeTruthy();
  }

  // POS 화면 순서 확인
  expect(posNames).toContain('판매');
  expect(posNames).toContain('장바구니');
  expect(posNames).toContain('결제 수단');
  expect(posNames).toContain('현금 결제');
  expect(posNames).toContain('결제 완료');

  // CD 화면 확인
  expect(cdNames).toContain('대기 화면');
  expect(cdNames).toContain('장바구니 화면');
  expect(cdNames).toContain('결제 완료');
  expect(cdNames).toContain('적립 완료');

  await page.screenshot({
    path: path.join(SHOT_DIR, 'scenario-1-cash.png'),
    fullPage: false,
  });
});

// ───────────────────────────────────────────────────────────────
// 시나리오 2: QRIS 대기→Cancel→현금 결제
// ───────────────────────────────────────────────────────────────
test('시나리오 2 — QRIS Cancel→현금 · 타임라인 박스 제목 전부 한국어', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await waitShellReady(page);

  // POS: 판매 → 장바구니 → 결제 수단 → QRIS (URL path) → 결제 수단 → 현금 결제 → 결제 완료
  // CD:  대기 화면 → QRIS 화면 → 대기 화면 → 장바구니 화면 → 결제 완료
  await injectSteps(page, [
    { app: 'pos', testid: 'sell-top-bar', screen: 'pos.sell' },
    { app: 'cd',  testid: 'main-screen' },
    { app: 'pos', testid: 'cart-pay', screen: 'pos.cart' },
    { app: 'pos', testid: 'checkout-pay-qris', screen: 'pos.checkout' },
    // QRIS: URL path 로 주입
    { app: 'pos', screen: '/checkout/tender-qris/order_01ABCDE' },
    { app: 'cd',  testid: 'qris-screen' },
    // Cancel → 결제 수단으로 돌아감
    { app: 'pos', testid: 'checkout-pay-cash', screen: 'pos.checkout' },
    { app: 'cd',  testid: 'main-screen' },
    // 현금 결제로 전환
    { app: 'pos', screen: '/checkout/tender-cash/order_01ABCDE' },
    { app: 'cd',  testid: 'order-list-screen' },
    { app: 'pos', testid: 'payment-success', screen: 'pos.success' },
    { app: 'cd',  testid: 'payment-complete-panel' },
  ]);

  const posNames = await boxNames(page, 'pos');
  const cdNames  = await boxNames(page, 'cd');

  for (const n of [...posNames, ...cdNames]) {
    expect(/^[A-Z][A-Z ]+$/.test(n), `영어 대문자 이름: "${n}"`).toBe(false);
    expect(n, '빈 이름').toBeTruthy();
  }

  expect(posNames).toContain('판매');
  expect(posNames).toContain('QRIS 결제');
  expect(posNames).toContain('현금 결제');
  expect(cdNames).toContain('QRIS 화면');

  await page.screenshot({
    path: path.join(SHOT_DIR, 'scenario-2-qris-cancel-cash.png'),
    fullPage: false,
  });
});

// ───────────────────────────────────────────────────────────────
// 시나리오 3: CD 번호 입력 포함 전체 흐름
// ───────────────────────────────────────────────────────────────
test('시나리오 3 — 번호 입력 포함 · CD 화면 이름 전수', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await waitShellReady(page);

  // POS: 판매 → 장바구니 → 결제 수단 → 현금 결제 → 결제 완료
  // CD: 대기 화면 → 장바구니 화면 → 번호 입력 → 번호 확인 → 결제 완료 → 적립 완료 → 영수증
  await injectSteps(page, [
    { app: 'pos', testid: 'sell-top-bar', screen: 'pos.sell' },
    { app: 'cd',  testid: 'main-screen' },
    { app: 'pos', testid: 'cart-pay', screen: 'pos.cart' },
    { app: 'cd',  testid: 'enter-phone-button' },
    { app: 'pos', testid: 'checkout-pay-cash', screen: 'pos.checkout' },
    { app: 'cd',  testid: 'keypad-screen' },
    { app: 'cd',  testid: 'del-button' },
    { app: 'cd',  testid: 'confirm-panel' },
    { app: 'pos', screen: '/checkout/tender-cash/order_01ABCDE' },
    { app: 'cd',  testid: 'payment-complete-panel' },
    { app: 'pos', testid: 'payment-success', screen: 'pos.success' },
    { app: 'cd',  testid: 'earned-panel' },
    { app: 'cd',  testid: 'receipt-screen' },
  ]);

  const posNames = await boxNames(page, 'pos');
  const cdNames  = await boxNames(page, 'cd');

  for (const n of [...posNames, ...cdNames]) {
    expect(/^[A-Z][A-Z ]+$/.test(n), `영어 대문자 이름: "${n}"`).toBe(false);
    expect(n, '빈 이름').toBeTruthy();
  }

  // CD 번호 입력 화면 확인
  expect(cdNames).toContain('번호 입력');
  expect(cdNames).toContain('번호 확인');
  expect(cdNames).toContain('적립 완료');
  expect(cdNames).toContain('영수증');

  await page.screenshot({
    path: path.join(SHOT_DIR, 'scenario-3-phone-entry.png'),
    fullPage: false,
  });
});
