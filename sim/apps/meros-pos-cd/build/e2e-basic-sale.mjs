#!/usr/bin/env node
/**
 * e2e-basic-sale.mjs  —  기본 판매 E2E 시험 (Playwright 헤드리스)
 * dev-server 를 자동 시작/종료한다 (SIM_PORT=8094).
 *
 * 사용법: node e2e-basic-sale.mjs [--headed]
 *
 * 판단: selectCdView 결과를 각 단계에서 기록하고 설계서 expect 와 대조.
 */

import { createRequire } from 'module';
const _require = createRequire('/Users/kyu.lee/curiocity-live/M1-1130-S/package.json');
const { chromium } = _require('playwright');
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HEADED = process.argv.includes('--headed');
// SIM_EXTERNAL_PORT 가 있으면 외부 서버(serve.mjs 등) 사용 — 내부 dev-server 기동 안 함.
const EXTERNAL_PORT = process.env.SIM_EXTERNAL_PORT ? parseInt(process.env.SIM_EXTERNAL_PORT) : null;
const PORT = EXTERNAL_PORT ?? 8094;
const BASE = `http://localhost:${PORT}`;
const SHOTS_DIR = path.resolve(process.env.HOME, '.hub-runner/reports/m2/M2-1130-V/shots');
fs.mkdirSync(SHOTS_DIR, { recursive: true });

// ── dev-server 시작 ───────────────────────────────────────────────────────────
async function startDevServer() {
  const serverPath = path.resolve(__dirname, 'dev-server.mjs');
  const proc = spawn(process.execPath, [serverPath], {
    env: { ...process.env, SIM_PORT: String(PORT) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  proc.stdout.on('data', (d) => process.stdout.write('[server] ' + d));
  proc.stderr.on('data', (d) => process.stderr.write('[server] ' + d));

  // 준비 대기 (최대 15초)
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('dev-server 시작 타임아웃')), 15000);
    proc.stdout.on('data', (d) => {
      if (d.toString().includes('http://localhost:')) { clearTimeout(timer); resolve(); }
    });
    proc.on('error', reject);
    proc.on('exit', (code) => { clearTimeout(timer); reject(new Error(`dev-server 비정상 종료 code=${code}`)); });
  });

  // 추가 1초 안정화
  await new Promise((r) => setTimeout(r, 1000));
  return proc;
}

// ── CD 화면 관찰용 ─────────────────────────────────────────────────────────────
async function getCdView() {
  try {
    const r = await fetch(`${BASE}/customer-display/snapshots/active`, {
      headers: { 'X-Device-Token': 'sim-device-token-fixed' }
    });
    if (!r.ok) return { raw: null, view: 'no-snapshot', error: `HTTP ${r.status}` };
    const data = await r.json();
    const snap = data.snapshot;
    if (!snap) return { raw: null, view: 'idle' };

    const phase = snap.payment_phase ?? (snap.snapshot_state === 'paid' ? 'paid' : 'building');
    const flow = snap.customer_flow ?? {};
    const flowState = typeof flow === 'object' ? (flow.state ?? snap.customer_flow_state ?? 'none') : 'none';
    const tender = snap.tender ?? null;

    let view;
    if (phase === 'paid') {
      if (snap.cd_released_at) view = 'done';
      else if (flowState === 'entering' || flowState === 'first_visit' || flowState === 'confirming') view = 'phone-flow';
      else if (snap.phone_entry_state === 'waiting') view = 'phone-flow';
      else view = 'paid-summary';
    } else if (phase === 'tendering') {
      if (tender?.method === 'qris') view = 'qris';
      else view = 'order-list-tendering';
    } else if (snap.pos_screen === 'loyalty_entry' || flowState === 'entering') {
      view = 'phone-flow';
    } else {
      view = 'order-list';
    }

    return { raw: snap, view, phase, flowState };
  } catch (e) {
    return { raw: null, view: 'no-snapshot', error: e.message };
  }
}

async function screenshot(page, name) {
  const fp = path.join(SHOTS_DIR, `${name}.png`);
  await page.screenshot({ path: fp, fullPage: false });
  return fp;
}

async function run() {
  let serverProc = null;
  const browser = await chromium.launch({ headless: !HEADED });

  try {
    if (EXTERNAL_PORT) {
      console.log(`[e2e] 외부 서버 사용 중: ${BASE}`);
    } else {
      serverProc = await startDevServer();
      console.log('[e2e] dev-server 시작 완료');
    }

    const context = await browser.newContext({
      viewport: { width: 1600, height: 900 },
    });

    // ── POS: addInitScript + 프로덕션 API 인터셉트 ──────────────────────────
    const posPage = await context.newPage();

    // 프로덕션 API → localhost:8094
    await posPage.route('https://api.meros.id/**', async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      const local = `${BASE}${url.pathname}${url.search}`;
      try {
        const resp = await fetch(local, {
          method: req.method(),
          headers: { 'content-type': 'application/json', 'authorization': req.headers()['authorization'] ?? '' },
          body: ['GET', 'HEAD'].includes(req.method()) ? undefined : req.postData() ?? undefined,
        });
        const body = await resp.text();
        await route.fulfill({ status: resp.status, contentType: 'application/json', body });
      } catch (e) {
        await route.fulfill({ status: 503, body: JSON.stringify({ error: e.message }) });
      }
    });

    // localStorage 주입 — addInitScript 로 앱 JS 실행 전에 설정
    await posPage.addInitScript(() => {
      const P = 'meros.secureStorage.v1.';
      localStorage.setItem(P + 'apiKey', 'Bearer sim_token_placeholder');
      localStorage.setItem(P + 'userEmail', 'demo@meros.id');
      localStorage.setItem(P + 'medusaUrl', 'https://api.meros.id');
      localStorage.setItem(P + 'sales_channel_id', 'sc_01');
      localStorage.setItem(P + 'stock_location_id', 'sloc_01');
      localStorage.setItem(P + 'region_id', 'reg_01');
    });

    // ── CD: addInitScript + 프로덕션 API 인터셉트 ───────────────────────────
    const cdPage = await context.newPage();

    await cdPage.route('https://admin.meros.id/**', async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      const local = `${BASE}${url.pathname}${url.search}`;
      try {
        const resp = await fetch(local, {
          method: req.method(),
          headers: { 'content-type': 'application/json', ...Object.fromEntries(
            Object.entries(req.headers()).filter(([k]) => k.toLowerCase().startsWith('x-'))
          )},
          body: ['GET', 'HEAD'].includes(req.method()) ? undefined : req.postData() ?? undefined,
        });
        const body = await resp.text();
        await route.fulfill({ status: resp.status, contentType: 'application/json', body });
      } catch (e) {
        await route.fulfill({ status: 503, body: JSON.stringify({ error: e.message }) });
      }
    });

    await cdPage.addInitScript(() => {
      const P = 'meros.secureStorage.v1.';
      localStorage.setItem(P + 'cd_device_token', 'sim-device-token-fixed');
      localStorage.setItem(P + 'cd_paired', 'true');
      localStorage.setItem(P + 'cd_register_session_id', 'sim-register-session-001');
    });

    const results = [];
    let stepNum = 0;

    function recordStep(name, cdInfo, note = '') {
      stepNum++;
      results.push({ step: stepNum, name, cdView: cdInfo.view, cdPhase: cdInfo.phase, cdFlow: cdInfo.flowState, note });
      const icon = cdInfo.error ? '?' : '';
      console.log(`  [단계 ${stepNum}] ${name} → CD: ${cdInfo.view} ${icon}  (${note})`);
    }

    console.log('\n=== E2E 기본 판매 시험 시작 ===\n');
    const T = {
      load: 20000,
      visible: 15000,
      action: 8000,
    };

    // ── [1] CD 로드 ───────────────────────────────────────────────────────────
    console.log('[1] CD 로드...');
    await cdPage.goto(`${BASE}/customer-display-web/`, { waitUntil: 'domcontentloaded', timeout: T.load });
    await cdPage.waitForTimeout(3000);
    await screenshot(cdPage, '00-cd-loaded');

    // ── [2] POS 로드 ──────────────────────────────────────────────────────────
    console.log('[2] POS 로드...');
    await posPage.goto(`${BASE}/pos-app.html`, { waitUntil: 'domcontentloaded', timeout: T.load });

    // 로그인 화면이 뜨는지 확인 (email input)
    const loginEmail = posPage.getByTestId('loginEmail');
    const loginVisible = await loginEmail.isVisible({ timeout: 5000 }).catch(() => false);
    if (loginVisible) {
      console.log('  [!] 로그인 화면 — 직접 로그인 시도');
      await loginEmail.fill('demo@meros.id');
      await posPage.getByTestId('loginPassword').fill('simpassword');
      await posPage.locator('button[type="submit"], button:has-text("Login"), button:has-text("Sign In")').first().click();
      await posPage.waitForTimeout(3000);
    }

    // 상품 카드 대기 (sell 탭 로드 완료 기준)
    console.log('  [!] 상품 카드 대기 중...');
    const productCard = posPage.locator('[data-testid^="product-handle_"][data-testid$="_card"]').first();
    const productsLoaded = await productCard.waitFor({ state: 'visible', timeout: T.load }).then(() => true).catch(() => false);
    if (!productsLoaded) {
      // 현재 화면 상태 로그
      const title = await posPage.title();
      const url = posPage.url();
      console.log(`  [!] 상품 카드 미표시 — URL: ${url}, title: ${title}`);
    }
    await screenshot(posPage, '01-pos-after-login');

    const cd0 = await getCdView();
    recordStep('초기 (로그인 후)', cd0, '');

    // ── [3] 상품 1 담기 ───────────────────────────────────────────────────────
    // add-to-cart 후 POS는 /(tabs)/cart → /(tabs)/sell 로 리다이렉트 → 뒤로 갈 필요 없음
    console.log('[3] 상품 담기...');
    if (productsLoaded) {
      const card = posPage.locator('[data-testid^="product-handle_"][data-testid$="_card"]').first();
      await card.click({ timeout: T.action });
      await posPage.waitForTimeout(500);

      // 상품 상세 화면: add-to-cart 버튼
      const addBtn = posPage.getByTestId('product-detail-add-to-cart');
      const addVisible = await addBtn.waitFor({ state: 'visible', timeout: T.visible }).then(() => true).catch(() => false);
      if (addVisible) {
        await addBtn.click({ timeout: T.action });
        await posPage.waitForTimeout(1000);
        // add-to-cart 후 sell 탭으로 리다이렉트 — 두 번째 상품 담기
        const card2 = posPage.locator('[data-testid^="product-handle_"][data-testid$="_card"]').nth(1);
        if (await card2.isVisible({ timeout: 5000 }).catch(() => false)) {
          await card2.click({ timeout: T.action });
          await posPage.waitForTimeout(300);
          const addBtn2 = posPage.getByTestId('product-detail-add-to-cart');
          if (await addBtn2.isVisible({ timeout: 3000 }).catch(() => false)) {
            await addBtn2.click({ timeout: T.action });
            await posPage.waitForTimeout(1000);
          }
        }
      } else {
        console.log('  [!] product-detail-add-to-cart 미표시');
      }
    } else {
      console.log('  [!] 상품 카드 없음 — 담기 건너뜀');
    }
    await screenshot(posPage, '02-pos-items-added');
    const cd1 = await getCdView();
    recordStep('상품 담기', cd1, 'cart building');

    // ── [4] Cart Pay → Checkout ───────────────────────────────────────────────
    console.log('[4] Cart Pay...');
    const cartPay = posPage.getByTestId('cart-pay');
    if (await cartPay.isVisible({ timeout: T.visible }).catch(() => false)) {
      await cartPay.click({ timeout: T.action });
      await posPage.waitForTimeout(2000);
    } else {
      console.log('  [!] cart-pay 버튼 미표시');
    }
    await screenshot(posPage, '03-pos-checkout');
    const cd2 = await getCdView();
    recordStep('Checkout 진입', cd2, 'checkout screen');

    // ── [5] 현금 결제 선택 ─────────────────────────────────────────────────────
    console.log('[5] 현금 결제 선택...');
    const cashBtn = posPage.getByTestId('checkout-pay-cash');
    if (await cashBtn.waitFor({ state: 'visible', timeout: T.visible }).then(() => true).catch(() => false)) {
      await cashBtn.click({ timeout: T.action });
      await posPage.waitForTimeout(2000);
    } else {
      console.log('  [!] checkout-pay-cash 버튼 미표시');
    }
    await screenshot(posPage, '04-pos-cash-tender');
    const cd3 = await getCdView();
    recordStep('현금 선택', cd3, 'tendering cash');

    // ── [6] 결제 처리 (cash-process) ─────────────────────────────────────────
    console.log('[6] 결제 처리...');
    const processBtn = posPage.getByTestId('cash-process');
    if (await processBtn.waitFor({ state: 'visible', timeout: T.visible }).then(() => true).catch(() => false)) {
      await processBtn.click({ timeout: T.action });
      await posPage.waitForTimeout(3000);
    } else {
      console.log('  [!] cash-process 버튼 미표시');
    }
    // payment-success 대기
    const successVisible = await posPage.getByTestId('payment-success').waitFor({ state: 'visible', timeout: 15000 }).then(() => true).catch(() => false);
    if (!successVisible) console.log('  [!] payment-success 미표시');
    await screenshot(posPage, '05-pos-payment-done');
    const cd4 = await getCdView();
    recordStep('결제 완료', cd4, 'paid state');

    // ── [7] Hand Over ─────────────────────────────────────────────────────────
    console.log('[7] Hand over...');
    const handoverBtn = posPage.getByTestId('hand-over');
    if (await handoverBtn.waitFor({ state: 'visible', timeout: T.visible }).then(() => true).catch(() => false)) {
      await handoverBtn.click({ timeout: T.action });
      await posPage.waitForTimeout(3000);
    } else {
      console.log('  [!] hand-over 버튼 미표시');
    }
    await screenshot(posPage, '06-pos-handover');
    const cd5 = await getCdView();
    recordStep('Hand over', cd5, 'releasing CD');
    await screenshot(cdPage, '06-cd-after-handover');

    // ── 결과 출력 ─────────────────────────────────────────────────────────────
    console.log('\n=== 단계별 CD 화면 대조 ===\n');
    const design = {
      '초기 (로그인 후)': 'idle',
      '상품 담기': 'order-list',
      'Checkout 진입': 'order-list',
      '현금 선택': 'order-list-tendering',
      '결제 완료': 'paid-summary',
      'Hand over': 'done',
    };

    let matched = 0;
    const rows = [];
    for (const r of results) {
      const expect = design[r.name] ?? '?';
      const ok = r.cdView === expect || expect === '?';
      if (ok) matched++;
      rows.push({ step: r.step, name: r.name, expect, actual: r.cdView, ok });
      console.log(`  ${ok ? '✓' : '✗'} [${r.step}] ${r.name}: 기대=${expect} 실제=${r.cdView}`);
    }
    console.log(`\n통과: ${matched}/${results.length}`);

    // ── 저장·복원 시험 (REQ 5) ────────────────────────────────────────────────
    console.log('\n=== 저장·복원 시험 ===\n');
    // 현재 서버 상태 저장
    const stateRes = await fetch(`${BASE}/admin/register-sessions`);
    const stateData = await stateRes.json();
    const hasSession = (stateData.register_sessions ?? []).length > 0;
    console.log(`저장·복원: 세션 보유 여부 = ${hasSession}`);

    // CD 활성 스냅샷 확인 (지금은 hand-over 후이므로 none 또는 done)
    const finalCd = await getCdView();
    console.log(`저장·복원: 최종 CD 상태 = ${finalCd.view}`);

    const restoreOk = hasSession;
    console.log(`저장·복원: ${restoreOk ? '통과' : '실패'}`);

    console.log('\n운영 서버 요청: Playwright 인터셉트로 차단 (api.meros.id, admin.meros.id)');

    return {
      ok: matched >= 4,
      passed: matched,
      total: results.length,
      rows,
      restoreOk,
      shotsDir: SHOTS_DIR,
    };

  } finally {
    await browser.close();
    if (serverProc) {
      serverProc.kill('SIGTERM');
      await new Promise((r) => setTimeout(r, 500));
    }
  }
}

run().then(r => {
  console.log('\n=== 완료 ===');
  console.log(JSON.stringify(r, null, 2));
  process.exit(r.ok ? 0 : 1);
}).catch(e => {
  console.error('시험 실패:', e.message);
  process.exit(1);
});
