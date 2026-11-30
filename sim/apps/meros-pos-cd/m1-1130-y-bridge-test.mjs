/**
 * M1-1130-Y — Playwright 헤드리스 테스트 (단일 서버 · port 8093)
 * 검증: ① 로그인 없이 Sell 화면 ② api.meros.id 요청 0건 ③ 상품 담기→Checkout
 *
 * 실행: node m1-1130-y-bridge-test.mjs [shots-dir]
 */

import _pw from '/Users/kyu.lee/projects/pos-m1/node_modules/@playwright/test/index.js';
const { chromium } = _pw;
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dir = path.dirname(fileURLToPath(import.meta.url));

const DIST     = path.resolve('/Users/kyu.lee/projects/pos-m1/dist');
const BRIDGE_JS = path.resolve(__dir, '../../core/bridge/bridge.js');
const PRELOAD_JSON = path.resolve(__dir, 'seed/preload.json');
const SHOTS_DIR = process.argv[2] ?? path.resolve('/Users/kyu.lee/.hub-runner/reports/m1/M1-1130-Y/shots');

fs.mkdirSync(SHOTS_DIR, { recursive: true });

const preloadCfg = JSON.parse(fs.readFileSync(PRELOAD_JSON, 'utf8'));
const PRELOAD_ATTR = JSON.stringify(preloadCfg).replace(/'/g, '&#39;');

const DEFAULT_SEED = JSON.parse(fs.readFileSync(path.resolve(__dir, 'seed/default.json'), 'utf8'));
const bridgeScript = fs.readFileSync(BRIDGE_JS, 'utf8');

// ── MIME ────────────────────────────────────────────────────────────────────
const MIME = {
  '.html': 'text/html;charset=utf-8',
  '.js':   'application/javascript;charset=utf-8',
  '.css':  'text/css;charset=utf-8',
  '.json': 'application/json',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.ico':  'image/x-icon',
  '.woff': 'font/woff',
  '.woff2':'font/woff2',
  '.ttf':  'font/ttf',
  '.svg':  'image/svg+xml',
  '.map':  'application/json',
};

// ── Route 데이터 ─────────────────────────────────────────────────────────────
function nanoid() { return Math.random().toString(36).slice(2, 11); }

const ROUTES_DATA = {
  'POST /auth/user/emailpass': { status: 200, body: 'sim_fake_jwt_ok_v1' },
  'POST /auth/token':          { status: 200, body: { token: 'sim_fake_jwt_ok_v1' } },
  'GET /admin/users/me':       { status: 200, body: { user: DEFAULT_SEED.users[0] } },
  'GET /admin/sales-channels': {
    status: 200,
    body: { sales_channels: DEFAULT_SEED.sales_channels, count: DEFAULT_SEED.sales_channels.length },
  },
  'GET /admin/sales-channels/sc_01': {
    status: 200,
    body: { sales_channel: DEFAULT_SEED.sales_channels[0] },
  },
  'GET /admin/stock-locations': {
    status: 200,
    body: { stock_locations: DEFAULT_SEED.stock_locations, count: DEFAULT_SEED.stock_locations.length },
  },
  'GET /admin/stock-locations/sloc_01': {
    status: 200,
    body: { stock_location: DEFAULT_SEED.stock_locations[0] },
  },
  'GET /admin/regions': {
    status: 200,
    body: { regions: DEFAULT_SEED.regions, count: DEFAULT_SEED.regions.length },
  },
  'GET /admin/regions/reg_01': {
    status: 200,
    body: { region: DEFAULT_SEED.regions[0] },
  },
  'GET /admin/products': {
    status: 200,
    body: { products: DEFAULT_SEED.products, count: DEFAULT_SEED.products.length, limit: 50, offset: 0 },
  },
  'GET /admin/product-variants': {
    status: 200,
    body: {
      variants: DEFAULT_SEED.products.flatMap((p) =>
        (p.variants ?? []).map((v) => ({ ...v, inventory_quantity: p.inventory_quantity ?? 0, product_id: p.id }))
      ),
      count: DEFAULT_SEED.products.reduce((s, p) => s + (p.variants ?? []).length, 0),
    },
  },
  'GET /admin/register-sessions': {
    status: 200,
    body: { register_sessions: DEFAULT_SEED.register_sessions, count: DEFAULT_SEED.register_sessions.length },
  },
  'POST /admin/register-sessions': {
    status: 201,
    body: { register_session: { id: 'rsess_01', stock_location_id: 'sloc_01', status: 'open', opened_at: new Date().toISOString(), opening_float: 0 } },
  },
  'GET /admin/customers':        { status: 200, body: { customers: [], count: 0 } },
  'POST /admin/customers':       { status: 201, body: { customer: { id: 'cust_guest_01', email: 'noreply+pos-guest@agilo.com' } } },
  'GET /admin/draft-orders':     { status: 200, body: { draft_orders: [], count: 0, limit: 20, offset: 0 } },
  'GET /admin/pos/draft-orders': { status: 200, body: { draft_orders: [], count: 0 } },
  'POST /admin/draft-orders':    { status: 201, body: { draft_order: { id: 'do_sim_01', status: 'draft', items: [], total: 0, display_id: 1 } } },
  'GET /admin/pos/settings':     { status: 200, body: DEFAULT_SEED.pos_settings },
  'GET /admin/store':            { status: 200, body: { store: DEFAULT_SEED.store } },
  'GET /admin/inventory-items':  { status: 200, body: { inventory_items: [] } },
};

// 와일드카드 패턴 (경로에 ID 포함)
const WILDCARD_ROUTES = [
  { pat: /^\/admin\/users\/(.+)$/,          fn: (m) => ({ status: 200, body: { user: DEFAULT_SEED.users[0] } }) },
  { pat: /^\/admin\/sales-channels\/(.+)$/, fn: (m) => ({ status: 200, body: { sales_channel: DEFAULT_SEED.sales_channels[0] } }) },
  { pat: /^\/admin\/stock-locations\/(.+)$/,fn: (m) => ({ status: 200, body: { stock_location: DEFAULT_SEED.stock_locations[0] } }) },
  { pat: /^\/admin\/regions\/(.+)$/,        fn: (m) => ({ status: 200, body: { region: DEFAULT_SEED.regions[0] } }) },
  { pat: /^\/admin\/products\/(.+)$/,       fn: (m) => ({ status: 200, body: { product: DEFAULT_SEED.products.find((p) => p.id === m[1]) ?? DEFAULT_SEED.products[0] } }) },
  { pat: /^\/admin\/register-sessions\/(.+)\/pos-complete$/, fn: () => ({ status: 200, body: { ok: true } }) },
  { pat: /^\/admin\/pos\/orders\/(.+)\/items$/, fn: () => ({ status: 200, body: { draft_order: { id: 'do_01', items: [], total: 0 } } }) },
  { pat: /^\/admin\/pos\/orders\/(.+)\/checkout-snapshot$/, fn: () => ({ status: 200, body: { snapshot: null } }) },
  { pat: /^\/admin\/pos\/orders\/(.+)\/quote$/, fn: () => ({ status: 200, body: { subtotal: 0, grand_total: 0 } }) },
  { pat: /^\/admin\/pos\/registers\/(.+)\/snapshot$/, fn: () => ({ status: 200, body: { snapshot: null } }) },
];

function handleRoute(method, rawPath) {
  const pathOnly = rawPath.replace(/\?.*/, '');
  const key = method.toUpperCase() + ' ' + pathOnly;
  if (ROUTES_DATA[key]) return ROUTES_DATA[key];
  for (const { pat, fn } of WILDCARD_ROUTES) {
    const m = pathOnly.match(pat);
    if (m) return fn(m);
  }
  console.warn('[sim] 미처리 경로:', key);
  return { status: 404, body: { message: 'sim: no handler for ' + key } };
}

// ── driver HTML ─────────────────────────────────────────────────────────────
const driverHtml = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>sim-driver M1-1130-Y</title>
<style>
  body{margin:0;padding:0;background:#111;overflow:hidden}
  iframe{width:390px;height:844px;border:none;display:block;margin:auto}
</style>
</head><body>
<iframe id="app" src="http://localhost:8093/pos/" sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups"></iframe>
<script>
window.__simState = {
  readyReceived: false, idleReceived: false,
  blockedCount: 0, blockedUrls: [],
  reqCount: 0, reqLog: [],
};

var ROUTES = ${JSON.stringify(ROUTES_DATA)};
var WILDCARD = ${JSON.stringify(WILDCARD_ROUTES.map((r) => ({ pat: r.pat.source, fn: null })))};

var SIM_DRAFT_ORDER = { id: 'do_sim_01', status: 'draft', display_id: 1, region_id: 'reg_01', currency_code: 'idr', subtotal: 32000, total: 32000, grand_total: 32000, tax_total: 0, discount_total: 0, customer: { id: 'cust_guest_01', email: 'noreply+pos-guest@agilo.com' }, items: [{ id: 'item_01', variant_id: 'var_01', quantity: 1, unit_price: 32000, subtotal: 32000, title: 'Croissant', variant: { id: 'var_01', title: 'Default', product_id: 'prod_01', inventory_quantity: 20 } }] };
function routeHandle(method, rawPath) {
  var pathOnly = rawPath.replace(/\\?.*/,'');
  var key = method.toUpperCase() + ' ' + pathOnly;
  if (ROUTES[key]) return ROUTES[key];
  var parts = pathOnly.split('/'); // ['','admin','products','prod_01',...]

  // GET /admin/products/:id
  if (method === 'GET' && parts[1] === 'admin' && parts[2] === 'products' && parts[3]) {
    var pid = parts[3];
    var prods = ((ROUTES['GET /admin/products'] || {}).body || {}).products || [];
    var prod = null; for (var i = 0; i < prods.length; i++) { if (prods[i].id === pid) { prod = prods[i]; break; } }
    return { status: 200, body: { product: prod || prods[0] || {} } };
  }
  // GET entity wildcards
  if (method === 'GET' && parts[1] === 'admin' && parts[2] === 'users' && parts[3])
    return { status: 200, body: { user: ((ROUTES['GET /admin/users/me'] || {}).body || {}).user || {} } };
  if (method === 'GET' && parts[1] === 'admin' && parts[2] === 'sales-channels' && parts[3])
    return { status: 200, body: { sales_channel: (((ROUTES['GET /admin/sales-channels'] || {}).body || {}).sales_channels || [])[0] || {} } };
  if (method === 'GET' && parts[1] === 'admin' && parts[2] === 'stock-locations' && parts[3])
    return { status: 200, body: { stock_location: (((ROUTES['GET /admin/stock-locations'] || {}).body || {}).stock_locations || [])[0] || {} } };
  if (method === 'GET' && parts[1] === 'admin' && parts[2] === 'regions' && parts[3])
    return { status: 200, body: { region: (((ROUTES['GET /admin/regions'] || {}).body || {}).regions || [])[0] || {} } };
  // GET /admin/customers/:id
  if (method === 'GET' && parts[1] === 'admin' && parts[2] === 'customers' && parts[3])
    return { status: 200, body: { customer: { id: parts[3], email: 'noreply+pos-guest@agilo.com' } } };

  // Quote: /admin/pos/orders/:id/quote
  if (method === 'GET' && parts[1] === 'admin' && parts[2] === 'pos' && parts[3] === 'orders' && parts[5] === 'quote')
    return { status: 200, body: { subtotal: 32000, grand_total: 32000, service_charge: 0, pb1: 0 } };

  // Draft orders: /admin/pos/draft-orders/... and /admin/draft-orders/:id/...
  if (parts[1] === 'admin' && parts[2] === 'pos' && parts[3] === 'draft-orders')
    return { status: 200, body: { draft_order: SIM_DRAFT_ORDER } };
  if (parts[1] === 'admin' && parts[2] === 'draft-orders' && parts[3])
    return { status: 200, body: { draft_order: SIM_DRAFT_ORDER } };

  // Register sessions
  if (key.startsWith('POST /admin/register-sessions/') || key.includes('/pos-complete'))
    return { status: 200, body: { ok: true } };
  // pos/orders wildcard
  if (key.startsWith('POST /admin/pos/orders/') || key.startsWith('DELETE /admin/pos/orders/') ||
      key.startsWith('GET /admin/pos/orders/') || key.startsWith('GET /admin/pos/registers/'))
    return { status: 200, body: {} };
  return { status: 404, body: { message: 'no handler: ' + key } };
}

window.addEventListener('message', function(ev) {
  var msg = ev.data;
  if (!msg || typeof msg !== 'object') return;
  if (msg.type === 'sim:ready') {
    window.__simState.readyReceived = true;
  }
  if (msg.type === 'sim:idle') {
    window.__simState.idleReceived = true;
  }
  if (msg.type === 'sim:blocked') {
    window.__simState.blockedCount++;
    window.__simState.blockedUrls.push(msg.url);
  }
  if (msg.type === 'sim:req') {
    window.__simState.reqCount++;
    window.__simState.reqLog.push(msg.method + ' ' + msg.path);
    var result = routeHandle(msg.method, msg.path);
    ev.source.postMessage({ type: 'sim:res', id: msg.id, status: result.status, body: result.body }, '*');
  }
});
</script>
</body></html>`;

// ── 단일 서버 (port 8093) ────────────────────────────────────────────────────
// GET /           → driver HTML
// GET /pos/       → POS dist index.html + bridge 주입
// GET /bridge.js  → bridge.js (src attribute 로드용)
// GET /_expo/**   → POS dist 정적 파일
// GET /favicon.ico, /assets/** → POS dist 정적 파일
function serveAll(req, res) {
  const url = new URL(req.url, 'http://localhost:8093');
  const p = url.pathname;

  // driver
  if (p === '/' || p === '/driver') {
    res.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(driverHtml);
    return;
  }

  // bridge.js
  if (p === '/bridge.js') {
    res.writeHead(200, { 'Content-Type': 'application/javascript;charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(bridgeScript);
    return;
  }

  // POS index.html with bridge injection
  if (p === '/pos/' || p === '/pos' || p === '/pos/index.html') {
    let html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
    // bridge 를 defer 스크립트보다 먼저 실행되도록 head 끝에 주입
    const bridgeTag = `<script src="/bridge.js" data-app="pos" data-intercept="/admin/,/store/,/auth/" data-preload='${PRELOAD_ATTR}'></script>`;
    // </head> 직전에 넣으면 defer 스크립트보다 먼저 실행
    if (html.includes('</head>')) {
      html = html.replace('</head>', bridgeTag + '\n</head>');
    } else {
      html = html.replace('</body>', bridgeTag + '\n</body>');
    }
    // 앱 내 절대 경로 /_expo/ 는 그대로 사용하므로 rewrite 불필요
    res.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(html);
    return;
  }

  // POS static assets (/_expo/, /assets/, /favicon.ico 등)
  // /pos/ 접두어 없이 직접 /_expo/ 로 요청
  const distPath = path.join(DIST, p);
  if (distPath.startsWith(DIST) && fs.existsSync(distPath) && fs.statSync(distPath).isFile()) {
    const ext = path.extname(distPath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] ?? 'application/octet-stream' });
    fs.createReadStream(distPath).pipe(res);
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not found: ' + p);
}

// ── Playwright 테스트 ─────────────────────────────────────────────────────
async function runTest() {
  const server = http.createServer(serveAll);
  await new Promise((resolve, reject) => { server.on('error', reject); server.listen(8093, '127.0.0.1', resolve); });

  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 } });
  const page = await ctx.newPage();

  const results = {
    loginScreenAbsent: false,
    sellScreenPresent: false,
    apiMerosIdRequestCount: 0,
    checkoutReached: false,
    preloadKeyCount: Object.keys(preloadCfg.localStorage ?? {}).length,
    errors: [],
    reqLog: [],
    blockedUrls: [],
    localStorageCheck: null,
  };

  page.on('request', (req) => {
    const u = req.url();
    if (u.includes('api.meros.id')) {
      results.apiMerosIdRequestCount++;
      results.errors.push('REAL request to api.meros.id: ' + u);
    }
  });

  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warn') {
      const t = msg.text();
      if (t.includes('sim:blocked') || t.includes('sim: no handler')) {
        results.errors.push('[console] ' + t);
      }
    }
  });

  try {
    await page.goto('http://localhost:8093/', { waitUntil: 'domcontentloaded', timeout: 30000 });

    // bridge ready 대기 (타임아웃 허용 — 5초 후 디버그 덤프)
    await page.waitForFunction(() => window.__simState?.readyReceived === true, { timeout: 10000 }).catch(async () => {
      const dbg = await page.evaluate(() => ({
        simState: window.__simState,
        iframeHref: document.querySelector('#app')?.src,
        docTitle: document.title,
      })).catch(() => null);
      results.errors.push('bridge-ready-timeout: ' + JSON.stringify(dbg));
    });

    // 디버그: iframe 콘솔 오류 체크
    const iframeErrors = await page.evaluate(() => {
      const iframe = document.querySelector('#app');
      if (!iframe || !iframe.contentDocument) return 'no contentDocument';
      return iframe.contentDocument.title || 'iframe loaded but no title';
    }).catch(() => 'iframe access error');

    // iframe locator (FrameLocator) + 실제 Frame 객체
    const appFrameLocator = page.frameLocator('#app');
    const getAppFrame = () => page.frames().find((f) => f !== page.mainFrame()) ?? null;

    // 스크린샷 1
    await page.screenshot({ path: path.join(SHOTS_DIR, '01-initial.png') });

    // iframe localStorage 확인 (실제 Frame 사용)
    await new Promise((r) => setTimeout(r, 2000)); // iframe 로드 대기
    const iframeFrame = getAppFrame();
    if (iframeFrame) {
      try {
        results.localStorageCheck = await iframeFrame.evaluate(() => ({
          medusaUrl: localStorage.getItem('meros.secureStorage.v1.medusaUrl'),
          apiKey: localStorage.getItem('meros.secureStorage.v1.apiKey'),
          email: localStorage.getItem('meros.secureStorage.v1.userEmail'),
          sc: localStorage.getItem('meros.secureStorage.v1.sales_channel_id'),
          sl: localStorage.getItem('meros.secureStorage.v1.stock_location_id'),
          reg: localStorage.getItem('meros.secureStorage.v1.region_id'),
        }));
      } catch (e) {
        results.localStorageCheck = { error: e.message };
      }
    }

    // ① Sell 화면 대기 (최대 30초)
    // 감지: sell-scan-qr testid (Sell 탭 상단 QR 버튼) 또는 product-handle_*_card
    let sellFound = false;
    const startTs = Date.now();
    while (Date.now() - startTs < 30000) {
      try {
        // sell-scan-qr — Sell 화면의 고유 testid
        const scanQr = await appFrameLocator.locator('[data-testid="sell-scan-qr"]').isVisible({ timeout: 500 }).catch(() => false);
        if (scanQr) { sellFound = true; break; }
        // 상품 카드 testid (product-handle_croissant_card 등)
        const prodCard = await appFrameLocator.locator('[data-testid^="product-handle_"][data-testid$="_card"]').first().isVisible({ timeout: 500 }).catch(() => false);
        if (prodCard) { sellFound = true; break; }
        // 로그인 화면 — 계속 로그인 상태면 포기
        const loginEl = await appFrameLocator.locator('[data-testid="login-screen"]').count().catch(() => 0);
        if (loginEl > 0 && Date.now() - startTs > 20000) {
          results.errors.push('login screen visible after 20s');
          break;
        }
      } catch {}
      await new Promise((r) => setTimeout(r, 1000));
    }

    results.sellScreenPresent = sellFound;
    results.loginScreenAbsent = sellFound;

    await page.screenshot({ path: path.join(SHOTS_DIR, '02-sell.png') });

    // ③ 상품 담기 → Checkout
    if (sellFound) {
      try {
        // 상품 카드 클릭 (product-details 화면 이동)
        const prodCard = appFrameLocator.locator('[data-testid^="product-handle_"][data-testid$="_card"]').first();
        const cardVisible = await prodCard.isVisible({ timeout: 8000 }).catch(() => false);
        if (cardVisible) {
          await prodCard.click({ timeout: 10000 });
          await new Promise((r) => setTimeout(r, 3000));
          await page.screenshot({ path: path.join(SHOTS_DIR, '03-product-detail.png') });

          // 장바구니 담기 버튼
          const addBtn = appFrameLocator.locator('[data-testid="product-detail-add-to-cart"]');
          const addVisible = await addBtn.isVisible({ timeout: 5000 }).catch(() => false);
          if (addVisible) {
            await addBtn.click({ timeout: 10000 });
            await new Promise((r) => setTimeout(r, 5000)); // mutation + cart update 대기
            await page.screenshot({ path: path.join(SHOTS_DIR, '04-after-add.png') });

            // 카트 하단 바 클릭 → 카트 시트 열기
            const cartBar = appFrameLocator.locator('[data-testid="cart-bottom-bar"]');
            const cartBarVisible = await cartBar.isVisible({ timeout: 5000 }).catch(() => false);
            if (cartBarVisible) {
              await cartBar.click({ timeout: 5000 });
              await new Promise((r) => setTimeout(r, 2000)); // 카트 시트 열리기 대기

              // 결제 버튼 클릭 → checkout 화면
              const payBtn = appFrameLocator.locator('[data-testid="cart-pay"]');
              const payVisible = await payBtn.isVisible({ timeout: 5000 }).catch(() => false);
              if (payVisible) {
                await payBtn.click({ timeout: 5000 });
                await new Promise((r) => setTimeout(r, 3000)); // checkout 화면 로드 대기
              } else {
                results.errors.push('cart-pay not visible');
              }
            } else {
              results.errors.push('cart-bottom-bar not visible after add');
            }
          }
        }

        // Checkout 화면 진입 확인 (checkout-grand-total or checkout-pay-bar)
        const checkoutEl = await appFrameLocator.locator('[data-testid="checkout-grand-total"]').isVisible({ timeout: 10000 }).catch(() => false);
        const checkoutEl2 = !checkoutEl && await appFrameLocator.locator('[data-testid="checkout-pay-bar"]').isVisible({ timeout: 3000 }).catch(() => false);
        results.checkoutReached = checkoutEl || checkoutEl2;
        await page.screenshot({ path: path.join(SHOTS_DIR, '05-checkout.png') });

      } catch (e) {
        results.errors.push('checkout error: ' + e.message);
        await page.screenshot({ path: path.join(SHOTS_DIR, '05-error.png') }).catch(() => {});
      }
    }

    // sim 상태
    const simState = await page.evaluate(() => window.__simState ?? {});
    results.reqLog = simState.reqLog ?? [];
    results.blockedUrls = simState.blockedUrls ?? [];
    if ((simState.blockedUrls ?? []).some((u) => u.includes('api.meros.id'))) {
      results.errors.push('sim:blocked URL에 api.meros.id 포함');
    }

  } finally {
    await browser.close();
    server.close();
  }

  return results;
}

runTest().then((r) => {
  console.log('=== M1-1130-Y 테스트 결과 ===');
  console.log('① 로그인 없이 Sell:', r.loginScreenAbsent ? 'PASS' : 'FAIL');
  console.log('② api.meros.id 요청:', r.apiMerosIdRequestCount + '건');
  console.log('③ Checkout 까지:', r.checkoutReached ? 'PASS' : 'FAIL');
  console.log('  preload 키:', r.preloadKeyCount + '개');
  console.log('  localStorage:', JSON.stringify(r.localStorageCheck));
  if (r.errors.length) console.log('  오류:', r.errors);
  console.log('  req 목록:', r.reqLog.slice(0, 25));
  console.log('  blocked:', r.blockedUrls.slice(0, 5));
  console.log(JSON.stringify(r));
}).catch((e) => {
  console.error('테스트 실패:', e.message, e.stack);
  process.exit(1);
});
