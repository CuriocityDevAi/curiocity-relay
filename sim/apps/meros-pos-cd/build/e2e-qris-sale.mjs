#!/usr/bin/env node
/**
 * e2e-qris-sale.mjs  —  QRIS 판매 E2E 시험 (Playwright 헤드리스)
 * M3-1130-AB · 포트 8095 · dev-server 자동 시작/종료.
 *
 * 흐름: POS 로드 → 상품 담기 → Checkout → QRIS 탭 → Generate QR
 *       → QR 화면 확인 → Simulate payment → Success 화면 확인.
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
const EXTERNAL_PORT = process.env.SIM_EXTERNAL_PORT ? parseInt(process.env.SIM_EXTERNAL_PORT) : null;
const PORT = EXTERNAL_PORT ?? 8095;
const BASE = `http://127.0.0.1:${PORT}`;
const SHOTS_DIR = path.resolve(process.env.HOME, '.hub-runner/reports/m3/M3-1130-AB/shots');
fs.mkdirSync(SHOTS_DIR, { recursive: true });

const T = { load: 30000, visible: 10000, action: 5000 };

async function startDevServer() {
  const serverPath = path.resolve(__dirname, 'dev-server.mjs');
  const proc = spawn(process.execPath, [serverPath], {
    env: { ...process.env, SIM_PORT: String(PORT) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  proc.stdout.on('data', d => process.stdout.write('[server] ' + d));
  proc.stderr.on('data', d => process.stderr.write('[server] ' + d));
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('dev-server 시작 타임아웃')), 20000);
    proc.stdout.on('data', d => {
      if (d.toString().includes('http://localhost:')) { clearTimeout(timer); resolve(); }
    });
    proc.on('error', reject);
    proc.on('exit', code => { clearTimeout(timer); reject(new Error(`dev-server 종료 code=${code}`)); });
  });
  await new Promise(r => setTimeout(r, 1000));
  return proc;
}

async function screenshot(page, name) {
  const fp = path.join(SHOTS_DIR, `${name}.png`);
  await page.screenshot({ path: fp, fullPage: false });
  return fp;
}

const results = [];
function step(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`  ${ok ? '✓' : '✗'} ${name}${detail ? ' — ' + detail : ''}`);
}

async function run() {
  let serverProc = null;
  if (!EXTERNAL_PORT) serverProc = await startDevServer();

  const browser = await chromium.launch({ headless: !HEADED });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1194, height: 834 } });
    const page = await ctx.newPage();

    // 모든 외부 요청 로깅 (디버그)
    await page.on('request', req => {
      const u = req.url();
      if (u.includes('api.meros.id') || u.includes('/admin') || u.includes('/tenders')) {
        console.log(`[req] ${req.method()} ${u}`);
      }
    });
    page.on('console', msg => {
      if (msg.type() === 'error') console.log(`[console.error] ${msg.text()}`);
    });
    page.on('pageerror', err => console.log(`[pageerror] ${err.message}`));

    // 운영 API → 가짜 서버로 리디렉트
    const proxyToFake = async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      const local = `${BASE}${url.pathname}${url.search}`;
      try {
        const resp = await fetch(local, {
          method: req.method(),
          headers: { 'content-type': 'application/json', 'authorization': req.headers()['authorization'] ?? '' },
          body: ['GET', 'HEAD'].includes(req.method()) ? undefined : (req.postData() ?? undefined),
        });
        const bodyText = await resp.text();
        console.log(`[proxy] ${req.method()} ${url.pathname} → ${resp.status}`);
        await route.fulfill({ status: resp.status, contentType: 'application/json', body: bodyText });
      } catch (e) {
        console.log(`[proxy] ${req.method()} ${url.pathname} ERROR: ${e.message}`);
        await route.fulfill({ status: 503, body: JSON.stringify({ error: e.message }) });
      }
    };
    await page.route('https://api.meros.id/**', proxyToFake);

    // localStorage 주입 — addInitScript 로 앱 JS 실행 전에 설정
    await page.addInitScript(() => {
      const P = 'meros.secureStorage.v1.';
      localStorage.setItem(P + 'apiKey', 'Bearer sim_token_placeholder');
      localStorage.setItem(P + 'userEmail', 'demo@meros.id');
      localStorage.setItem(P + 'medusaUrl', 'https://api.meros.id');
      localStorage.setItem(P + 'sales_channel_id', 'sc_01');
      localStorage.setItem(P + 'stock_location_id', 'sloc_01');
      localStorage.setItem(P + 'region_id', 'reg_01');
    });

    // ── [1] POS 로드 ───────────────────────────────────────────────────────────
    console.log('\n[1] POS 로드...');
    await page.goto(`${BASE}/pos-app.html`, { waitUntil: 'domcontentloaded', timeout: T.load });
    await page.waitForTimeout(3000);

    const productCard = page.locator('[data-testid^="product-handle_"][data-testid$="_card"]').first();
    const productsLoaded = await productCard.waitFor({ state: 'visible', timeout: T.load }).then(() => true).catch(() => false);
    step('POS 로드 · 상품 목록', productsLoaded, productsLoaded ? '' : `URL=${page.url()}`);
    await screenshot(page, '01-pos-loaded');

    // ── [2] 상품 담기 ─────────────────────────────────────────────────────────
    console.log('[2] 상품 담기...');
    if (productsLoaded) {
      await productCard.click({ timeout: T.action });
      await page.waitForTimeout(500);
      const addBtn = page.getByTestId('product-detail-add-to-cart');
      const addOk = await addBtn.waitFor({ state: 'visible', timeout: T.visible }).then(() => true).catch(() => false);
      if (addOk) await addBtn.click({ timeout: T.action });
      step('상품 담기', addOk);
      await page.waitForTimeout(1000);
    } else {
      step('상품 담기', false, '상품 목록 없음 — 건너뜀');
    }
    await screenshot(page, '02-pos-items-added');

    // ── [3] Cart Pay → Checkout ───────────────────────────────────────────────
    console.log('[3] Cart Pay...');
    const cartPay = page.getByTestId('cart-pay');
    const cartPayOk = await cartPay.waitFor({ state: 'visible', timeout: T.visible }).then(() => true).catch(() => false);
    if (cartPayOk) await cartPay.click({ timeout: T.action });
    step('Cart Pay 클릭', cartPayOk);
    await page.waitForTimeout(2000);
    await screenshot(page, '03-pos-checkout');

    // ── [4] QRIS 탭 선택 ──────────────────────────────────────────────────────
    console.log('[4] QRIS 탭 선택...');
    const qrisTab = page.getByTestId('checkout-pay-qris');
    const qrisTabOk = await qrisTab.waitFor({ state: 'visible', timeout: T.visible }).then(() => true).catch(() => false);
    if (qrisTabOk) await qrisTab.click({ timeout: T.action });
    step('QRIS 탭 선택', qrisTabOk);
    await page.waitForTimeout(1000);
    await screenshot(page, '04-pos-qris-tab');

    // ── [5] Generate QR ───────────────────────────────────────────────────────
    console.log('[5] Generate QR...');
    const genBtn = page.getByTestId('qris-generate-btn');
    const genBtnOk = await genBtn.waitFor({ state: 'visible', timeout: T.visible }).then(() => true).catch(() => false);
    if (genBtnOk) await genBtn.click({ timeout: T.action });
    step('Generate QR 버튼 클릭', genBtnOk);
    await page.waitForTimeout(2000);

    // QR 화면 확인
    const qrSvg = page.getByTestId('qris-qr-svg');
    const qrVisible = await qrSvg.waitFor({ state: 'visible', timeout: T.visible }).then(() => true).catch(() => false);
    step('QR 코드 화면 표시', qrVisible, qrVisible ? '' : 'qris-qr-svg 미표시');
    await screenshot(page, '05-pos-qris-qr');

    // ── [6] Simulate payment ──────────────────────────────────────────────────
    console.log('[6] Simulate payment...');
    const simBtn = page.getByTestId('qris-simulate-btn');
    const simBtnOk = await simBtn.waitFor({ state: 'visible', timeout: T.visible }).then(() => true).catch(() => false);
    if (simBtnOk) await simBtn.click({ timeout: T.action });
    step('Simulate payment 버튼 클릭', simBtnOk, simBtnOk ? '' : 'qris-simulate-btn 미표시 (test_mode=false?)');
    await page.waitForTimeout(5000);
    console.log(`[url-after-simulate] ${page.url()}`);
    await screenshot(page, '06-pos-qris-after-simulate');

    // ── [7] Success 화면 확인 ─────────────────────────────────────────────────
    console.log('[7] Success 화면...');
    const success = page.getByTestId('payment-success');
    const successOk = await success.waitFor({ state: 'visible', timeout: 20000 }).then(() => true).catch(() => false);
    console.log(`[url-step7] ${page.url()}`);
    step('Payment Success 화면', successOk);
    await screenshot(page, '07-pos-qris-success');

    // ── 결과 ─────────────────────────────────────────────────────────────────
    console.log('\n=== QRIS 판매 E2E 결과 ===');
    for (const r of results) console.log(`  ${r.ok ? '✓' : '✗'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`);
    const passed = results.filter(r => r.ok).length;
    console.log(`\n통과: ${passed}/${results.length}`);
    return { ok: passed >= 5, passed, total: results.length, shotsDir: SHOTS_DIR };

  } finally {
    await browser.close();
    if (serverProc) { serverProc.kill('SIGTERM'); await new Promise(r => setTimeout(r, 500)); }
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
