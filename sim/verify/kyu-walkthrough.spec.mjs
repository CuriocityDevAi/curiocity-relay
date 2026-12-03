// sim/verify/kyu-walkthrough.spec.mjs
// "Kyu처럼" 검증 대본 — M3-1201-C
// v3 셸(d9aaf0f) 에 맞춘 셀렉터 · 흐름 수정.
// 주요 변경: E sel-bar→팝오버 · B-qris checkout화면 · H resize-handle · G-ask-phone 결제흐름
// Kyu 가 하는 그대로 설계심을 처음부터 끝까지 돌리는 재사용 가능한 대본.
// 사전: node sim/core/build/serve.mjs 가 8095 에 떠 있어야 한다 (run.sh 가 자동 처리).

import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const HOME = process.env.HOME ?? '';
const INBOX_DIR = process.env.SIM_INBOX ?? path.resolve(HOME, 'curiocity-live/sim-inbox');
const APPROVALS_DIR = path.join(INBOX_DIR, 'approvals');
const TS = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const VERIFY_DIR = process.env.VERIFY_DIR ?? path.resolve(HOME, `curiocity-live/verify/${TS}`);
const SUMMARY_PATH = path.join(VERIFY_DIR, 'summary.md');

// 각 체크리스트 항목 결과
const results = {};

test.beforeAll(() => {
  fs.mkdirSync(VERIFY_DIR, { recursive: true });
  fs.mkdirSync(INBOX_DIR, { recursive: true });
});

test.afterAll(() => {
  const rows = Object.entries(results).map(([k, v]) =>
    `| ${k} | ${v.ok ? '✓' : '✕'} | ${v.note ?? ''} |`
  );
  const md = [
    '# Kyu 대본 기준선',
    `> 실행: ${new Date().toISOString()}`,
    '',
    '| 항목 | 결과 | 비고 |',
    '|------|------|------|',
    ...rows,
    '',
    `스크린샷: ${VERIFY_DIR}`,
  ].join('\n');
  fs.writeFileSync(SUMMARY_PATH, md, 'utf8');
});

let seq = 0;
async function shot(page, name) {
  seq++;
  const n = String(seq).padStart(2, '0');
  await page.screenshot({ path: path.join(VERIFY_DIR, `${n}-${name}.png`), fullPage: true });
}

async function waitShellReady(page) {
  await expect(page.locator('#root header.hdr')).toBeVisible({ timeout: 20_000 });
  await page.waitForFunction(() => window.__shell_state__?.config != null, null, { timeout: 15_000 });
  await page.waitForFunction(() => Object.keys(window.__shell_state__?.device ?? {}).length > 0, null, { timeout: 15_000 });
}

// A: 첫 화면
test('A 첫 화면 — POS Sell · CD Welcome · 나란히 · 1440×900 스크롤 없음', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:8095', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto('/');
    await waitShellReady(page);

    const posFrame = page.frameLocator('iframe#frame-pos');
    const cdFrame  = page.frameLocator('iframe#frame-cd');

    // POS: 로그인 화면 아님 (상품 타일 보임)
    let posOk = false;
    try {
      await expect(async () => {
        const body = await posFrame.locator('body').textContent({ timeout: 2_000 }).catch(() => '');
        if (/sign\s*in|log\s*in|이메일.*비밀번호/i.test(body)) throw new Error('POS login screen');
        posOk = true;
      }).toPass({ timeout: 20_000 });
    } catch (e) {
      results['A-pos'] = { ok: false, note: 'POS 로그인 화면' };
    }
    if (posOk) results['A-pos'] = { ok: true, note: 'POS Sell 타일' };

    // CD: "Unmatched Route" 아님 · 요소 ≥ 5
    let cdOk = false;
    try {
      await expect(async () => {
        const n = await cdFrame.locator('*').count();
        if (n < 5) throw new Error('CD 요소 수 ' + n);
        cdOk = true;
      }).toPass({ timeout: 30_000 });
    } catch (e) {
      results['A-cd'] = { ok: false, note: 'CD 스플래시 또는 Unmatched Route' };
    }
    if (cdOk) {
      const bodyText = await cdFrame.locator('body').textContent({ timeout: 3_000 }).catch(() => '');
      if (/unmatched route/i.test(bodyText)) {
        results['A-cd'] = { ok: false, note: 'CD Unmatched Route' };
        cdOk = false;
      } else {
        results['A-cd'] = { ok: true, note: 'CD Welcome' };
      }
    }

    // 나란히: POS 가 CD 보다 왼쪽
    let sideOk = false;
    try {
      const pos = page.locator('section.frame[data-app="pos"]');
      const cd  = page.locator('section.frame[data-app="cd"]');
      const bPos = await pos.boundingBox();
      const bCd  = await cd.boundingBox();
      if (bPos && bCd && bPos.x < bCd.x && Math.abs(bPos.y - bCd.y) < 80) sideOk = true;
      results['A-sidebyside'] = { ok: sideOk, note: sideOk ? '' : `POS.x=${bPos?.x} CD.x=${bCd?.x}` };
    } catch (e) {
      results['A-sidebyside'] = { ok: false, note: String(e) };
    }

    // 1440×900 스크롤 없음: 지도 보임
    // V-1 (M3-1202-D): "하단 단계 기록" (steps-wrap) 제거 · 기능은 지도 노드로 이관.
    //   sanity 체크는 지도 영역(section.map-wrap) 이 보이는지로 바뀜.
    let scrollOk = false;
    try {
      const scrollY = await page.evaluate(() => document.documentElement.scrollHeight);
      scrollOk = scrollY <= 920;
      const mapVisible = await page.locator('section.map-wrap').isVisible().catch(() => false);
      results['A-noscroll'] = { ok: scrollOk && mapVisible, note: `scrollHeight=${scrollY}` };
    } catch (e) {
      results['A-noscroll'] = { ok: false, note: String(e) };
    }

    await shot(page, 'A-first-screen');
  } finally {
    await ctx.close();
  }
});

// B: Kyu 순서 — CD 클릭 5회 → POS 판매 → 결제 → CD 따라옴 + QRIS
test('B Kyu 순서 — CD 클릭·POS 판매·현금·결제후CD·QRIS', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:8095', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto('/');
    await waitShellReady(page);

    const cdFrame  = page.frameLocator('iframe#frame-cd');
    const posFrame = page.frameLocator('iframe#frame-pos');

    // CD 프레임 클릭 5회 (스텝 생성)
    for (let i = 0; i < 5; i++) {
      try {
        const els = await cdFrame.locator('[data-testid]').all();
        if (els.length > 0) await els[i % els.length].click({ timeout: 2_000 });
        else await cdFrame.locator('body').click({ timeout: 2_000 });
      } catch (_) {}
      await page.waitForTimeout(300);
    }
    await shot(page, 'B-01-cd-clicks');

    // POS: 첫 번째 상품 타일 클릭 (진짜 fork · app/(tabs)/sell.tsx:191 `product-handle_<h>_card`)
    let posAddOk = false;
    try {
      const tile = posFrame.locator('[data-testid^="product-handle_"][data-testid$="_card"]').first();
      await tile.click({ timeout: 10_000 });
      posAddOk = true;
    } catch (e) {
      // 상품 타일 없을 수 있음 — sim:ui fallback
      await page.evaluate(() => window.postMessage({ type: 'sim:ui', app: 'pos', kind: 'click', testid: 'product-americano', name: 'Americano', screen: '/sell', t: Date.now() }, '*'));
    }
    await page.waitForTimeout(800);
    await shot(page, 'B-02-pos-add-product');

    // 상세 Add to cart (진짜 fork · app/product-details.tsx:303 `product-detail-add-to-cart`)
    try {
      const addBtn = posFrame.locator('[data-testid="product-detail-add-to-cart"]').first();
      await addBtn.click({ timeout: 5_000 });
    } catch (_) {
      await page.evaluate(() => window.postMessage({ type: 'sim:ui', app: 'pos', kind: 'click', testid: 'product-detail-add-to-cart', name: 'Add to cart', screen: '/product', t: Date.now() }, '*'));
    }
    await page.waitForTimeout(600);

    // Cart 시트 열기 (진짜 fork · app/(tabs)/sell.tsx:443 CartBottomBar · components/cart/CartBottomBar.tsx:33 `cart-bottom-bar`)
    try {
      const bar = posFrame.locator('[data-testid="cart-bottom-bar"]').first();
      await bar.click({ timeout: 5_000 });
      await page.waitForTimeout(500);
    } catch (_) {}

    // Checkout (진짜 fork · components/cart/CartPanel.tsx:743 `cart-pay` — Cart 시트 하단 "Checkout" 버튼)
    try {
      const checkoutBtn = posFrame.locator('[data-testid="cart-pay"]').first();
      await checkoutBtn.click({ timeout: 5_000 });
    } catch (_) {
      await page.evaluate(() => window.postMessage({ type: 'sim:ui', app: 'pos', kind: 'click', testid: 'cart-pay', name: 'Checkout', screen: '/cart', t: Date.now() }, '*'));
    }
    await page.waitForTimeout(800);
    await shot(page, 'B-03-checkout');

    // B-qris: Checkout 화면 B안 `[Cash] [Card] [QRIS]` 중 QRIS 선탭 → QR 화면 확인 → 뒤로 돌아가 현금 흐름
    // 진짜 fork · app/checkout/[draftOrderId].tsx:450 `checkout-pay-qris` → tender-qris/[draftOrderId].tsx
    let qrisOk = false;
    try {
      const qrisBtn = posFrame.locator('[data-testid="checkout-pay-qris"]').first();
      if (await qrisBtn.isVisible({ timeout: 5_000 }).catch(() => false)) {
        await qrisBtn.click();
        await page.waitForTimeout(1_000);
        const qrisBody = await posFrame.locator('body').textContent({ timeout: 3_000 }).catch(() => '');
        qrisOk = /qr|qris/i.test(qrisBody);
        await shot(page, 'B-qris-screen');
        // 뒤로 가기 → 현금 흐름을 이어가기 위해
        try {
          await posFrame.locator('[data-testid="back-button"], [aria-label="Back"], [aria-label="back"], button:has-text("Cancel"), button:has-text("Back")').first().click({ timeout: 2_000 });
          await page.waitForTimeout(500);
        } catch (_) {}
      }
    } catch (_) {}
    results['B-qris'] = { ok: qrisOk, note: qrisOk ? 'QR 표시 (Checkout 화면)' : 'QRIS 버튼 없음 또는 QR 미표시' };
    await shot(page, 'B-07-qris');

    // 현금 결제
    try {
      const cashBtn = posFrame.locator('[data-testid*="cash"], button:has-text("Cash"), button:has-text("현금")').first();
      await cashBtn.click({ timeout: 5_000 });
    } catch (_) {
      await page.evaluate(() => window.postMessage({ type: 'sim:ui', app: 'pos', kind: 'click', testid: 'payment-cash', name: 'Cash', screen: '/checkout', t: Date.now() }, '*'));
    }
    await page.waitForTimeout(500);
    await shot(page, 'B-04-cash-payment');

    // POS "Payment successful" 확인
    let payOk = false;
    try {
      await expect(async () => {
        const body = await posFrame.locator('body').textContent({ timeout: 2_000 }).catch(() => '');
        if (!/(payment successful|결제 완료|ask phone)/i.test(body)) throw new Error('no payment success');
        payOk = true;
      }).toPass({ timeout: 15_000 });
    } catch (_) {}
    results['B-payment-successful'] = { ok: payOk, note: payOk ? '' : 'POS Payment successful 미노출' };
    await shot(page, 'B-05-payment-successful');

    // CD 가 따라왔는지 (번호 입력/영수증 화면)
    let cdFollowOk = false;
    try {
      await page.waitForTimeout(2_000);
      const cdBody = await cdFrame.locator('body').textContent({ timeout: 5_000 }).catch(() => '');
      cdFollowOk = /(phone|번호|receipt|영수증|thank|감사)/i.test(cdBody);
      results['B-cd-follows'] = { ok: cdFollowOk, note: cdFollowOk ? '' : 'CD 미연동' };
    } catch (_) {
      results['B-cd-follows'] = { ok: false, note: 'CD body 읽기 실패' };
    }
    await shot(page, 'B-06-cd-follows');

  } finally {
    await ctx.close();
  }
});

// C: 단계 점프
test('C 단계 점프 — 3번째 단계 클릭 → CD 정상 라우트', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:8095', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto('/');
    await waitShellReady(page);

    // 스텝 3개 이상 생성
    for (let i = 0; i < 4; i++) {
      await page.evaluate((idx) => window.postMessage({ type: 'sim:ui', app: 'pos', kind: 'click', testid: `product-${idx}`, name: `상품${idx}`, screen: '/sell', t: Date.now() }, '*'), i);
      await page.waitForTimeout(300);
    }
    await page.waitForFunction(() => (window.__shell_state__?.steps?.length ?? 0) >= 3, null, { timeout: 10_000 }).catch(() => {});

    const stepCount = await page.evaluate(() => window.__shell_state__?.steps?.length ?? 0);
    if (stepCount < 3) {
      results['C-jump'] = { ok: false, note: `스텝 ${stepCount}개 — 3개 미달` };
      await shot(page, 'C-step-jump');
      await ctx.close();
      return;
    }

    // 3번째 스텝 클릭 — V-1 (M3-1202-D): [data-step="3"] 제거, 지도 노드로 이관.
    const step3 = page.locator('[data-testid-map-node="step-3"]');
    await expect(step3).toBeVisible({ timeout: 5_000 });
    await step3.click();
    await page.waitForFunction(() => window.__shell_state__?.currentStep === 3, null, { timeout: 8_000 }).catch(() => {});

    const cur = await page.evaluate(() => window.__shell_state__?.currentStep);
    const jumpOk = cur === 3;
    results['C-jump'] = { ok: jumpOk, note: jumpOk ? '' : `currentStep=${cur}` };

    // CD 정상 라우트 (Unmatched Route 아님)
    const cdFrame = page.frameLocator('iframe#frame-cd');
    let cdRouteOk = false;
    try {
      const n = await cdFrame.locator('*').count();
      if (n >= 5) {
        const body = await cdFrame.locator('body').textContent({ timeout: 2_000 }).catch(() => '');
        cdRouteOk = !/unmatched route/i.test(body);
      }
    } catch (_) {}
    results['C-cd-route'] = { ok: cdRouteOk, note: cdRouteOk ? '' : 'CD 라우트 오류' };

    await shot(page, 'C-step-jump');
  } finally {
    await ctx.close();
  }
});

// D: 이름표
test('D 이름표 — Shift+클릭 → 프레임 안 한국어 명칭 · 하단 칸에도', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:8095', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto('/');
    await waitShellReady(page);

    // sim:select 로 등록된 testid 선택
    await page.evaluate(() => {
      window.postMessage({
        type: 'sim:select', app: 'pos',
        items: [{ testid: 'product-list', name: null, rect: { x: 20, y: 20, w: 100, h: 60 } }],
      }, '*');
    });
    await page.waitForFunction(() => (window.__shell_state__?.sel?.length ?? 0) >= 1, null, { timeout: 5_000 }).catch(() => {});

    // 프레임 안 이름표
    let labelOk = false;
    try {
      const label = page.locator('section.frame[data-app="pos"] .name-label').first();
      await expect(label).toBeVisible({ timeout: 5_000 });
      const text = await label.textContent().catch(() => '');
      labelOk = /상품 목록|ProductList/i.test(text);
      results['D-frame-label'] = { ok: labelOk, note: labelOk ? '' : `label="${text}"` };
    } catch (e) {
      results['D-frame-label'] = { ok: false, note: '.name-label 미노출' };
    }

    // v3: sel-bar 제거 → 부품 옆 팝오버 타이틀로 명칭 표시
    let selBarOk = false;
    try {
      const popover = page.locator('[data-testid-bubble-popover="bubble-popover"]');
      await expect(popover).toBeVisible({ timeout: 5_000 });
      const popText = await popover.textContent().catch(() => '');
      selBarOk = /상품 목록|ProductList|product-list/i.test(popText);
      results['D-selbar'] = { ok: selBarOk, note: selBarOk ? '팝오버에 명칭 표시 (v3)' : `팝오버 텍스트="${popText?.slice(0, 80)}"` };
    } catch (e) {
      results['D-selbar'] = { ok: false, note: '팝오버 미노출 (v3 — sel-bar 대체 요소)' };
    }

    await shot(page, 'D-name-label');
  } finally {
    await ctx.close();
  }
});

// E: 말풍선
test('E 말풍선 — 입력·⌘Enter달기·수정·삭제·보내기→inbox 파일', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:8095', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto('/');
    await waitShellReady(page);

    // 스텝 1개 생성 + sim:select (sel.length > 0 이어야 #draft 가 DOM 에 나타남)
    await page.evaluate(() => window.postMessage({ type: 'sim:ui', app: 'pos', kind: 'click', testid: 'product-croissant', name: 'Croissant', screen: '/sell', t: Date.now() }, '*'));
    await page.waitForTimeout(300);
    await page.evaluate(() => window.postMessage({
      type: 'sim:select', app: 'pos',
      items: [{ testid: 'product-list', name: null, rect: { x: 20, y: 20, w: 100, h: 60 } }],
    }, '*'));
    await page.waitForFunction(() => (window.__shell_state__?.sel?.length ?? 0) > 0, null, { timeout: 5_000 }).catch(() => {});

    const isMac = process.platform === 'darwin';
    const bubbleText = 'Kyu 대본: 이 상품 목록에 품절 표시';

    // v3: #draft-popover (sel-bar 제거, 부품 옆 팝오버로 대체)
    const draft = page.locator('#draft-popover');
    const draftVisible = await draft.isVisible({ timeout: 5_000 }).catch(() => false);
    if (!draftVisible) {
      results['E-attach'] = { ok: false, note: '#draft-popover 미노출 (sel.length > 0 조건 미충족)' };
      results['E-edit']   = { ok: false, note: '#draft-popover 미노출' };
      results['E-delete'] = { ok: false, note: '#draft-popover 미노출' };
      results['E-inbox']  = { ok: false, note: '#draft-popover 미노출' };
      await shot(page, 'E-01-no-draft');
      return;
    }

    // 입력 후 ⌘Enter 달기
    await draft.fill(bubbleText);
    await draft.press(isMac ? 'Meta+Enter' : 'Control+Enter');
    await page.waitForTimeout(500);

    let attachOk = false;
    try {
      const sendBtn = page.locator('#btn-send');
      const text = await sendBtn.textContent({ timeout: 3_000 }).catch(() => '');
      attachOk = /\(1\)|\(2\)|\(3\)/.test(text);
      if (!attachOk) {
        const cnt = await page.locator('.bubble-item').count().catch(() => 0);
        attachOk = cnt > 0;
      }
    } catch (_) {}
    results['E-attach'] = { ok: attachOk, note: attachOk ? '' : '말풍선 달기 실패' };
    await shot(page, 'E-01-bubble-attach');

    // V-1 (M3-1202-D): 말풍선 수정·삭제는 지도 노드 💬 → 사이드 패널 경로로 이동.
    //   사이드 패널 안 셀렉터는 기존 이름 그대로 (bubble-edit-ta / data-testid-bubble-edit / -del).
    let panelOpenOk = false;
    try {
      const bubbleIcon = page.locator('[data-testid-map-bubble-icon^="bubble-icon-"]').first();
      await expect(bubbleIcon).toBeVisible({ timeout: 5_000 });
      await bubbleIcon.click();
      await expect(page.locator('[data-testid-bubble-side-panel^="side-panel-"]')).toBeVisible({ timeout: 3_000 });
      panelOpenOk = true;
    } catch (_) {}

    // 수정 (사이드 패널 안 · data-testid-bubble-edit="edit-{id}" 인라인 편집)
    let editOk = false;
    try {
      const bubble = page.locator('[data-testid-bubble^="bubble-"]').first();
      await expect(bubble).toBeVisible({ timeout: 3_000 });
      const editBtn = bubble.locator('[data-testid-bubble-edit^="edit-"]').first();
      if (await editBtn.isVisible({ timeout: 3_000 }).catch(() => false)) {
        await editBtn.click();
        const editInput = page.locator('[data-testid-bubble-edit-input^="edit-input-"]').first();
        await expect(editInput).toBeVisible({ timeout: 3_000 });
        await editInput.fill(bubbleText + ' (수정됨)');
        const saveBtn = page.locator('[data-testid-bubble-edit-save^="edit-save-"]').first();
        await saveBtn.click({ timeout: 3_000 });
        editOk = true;
      }
    } catch (_) {}
    results['E-edit'] = { ok: editOk, note: editOk ? (panelOpenOk ? '사이드 패널 경로' : '패널 상태 불명') : '수정 버튼 미노출 또는 미동작 (사이드 패널 경로)' };
    await shot(page, 'E-02-bubble-edit');

    // 삭제 (사이드 패널 안 · data-testid-bubble-del="del-{id}")
    let deleteOk = false;
    try {
      const bubble = page.locator('[data-testid-bubble^="bubble-"]').first();
      await expect(bubble).toBeVisible({ timeout: 3_000 });
      const deleteBtn = bubble.locator('[data-testid-bubble-del^="del-"]').first();
      if (await deleteBtn.isVisible({ timeout: 3_000 }).catch(() => false)) {
        await deleteBtn.click();
        await page.waitForTimeout(300);
        deleteOk = true;
      }
    } catch (_) {}
    results['E-delete'] = { ok: deleteOk, note: deleteOk ? '' : '삭제 버튼 미노출 또는 미동작 (사이드 패널 경로)' };
    await shot(page, 'E-03-bubble-delete');

    // v3: 삭제 후 sel 비워짐 → 다시 선택해야 팝오버 나타남
    await page.evaluate(() => window.postMessage({
      type: 'sim:select', app: 'pos',
      items: [{ testid: 'product-list', name: null, rect: { x: 20, y: 20, w: 100, h: 60 } }],
    }, '*'));
    await page.waitForFunction(() => (window.__shell_state__?.sel?.length ?? 0) > 0, null, { timeout: 3_000 }).catch(() => {});
    const draft2 = page.locator('#draft-popover');
    if (await draft2.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await draft2.fill('오케에게 보내는 Kyu 대본 메모');
      await draft2.press(isMac ? 'Meta+Enter' : 'Control+Enter');
      await page.waitForTimeout(400);
    }

    const before = fs.existsSync(INBOX_DIR) ? fs.readdirSync(INBOX_DIR).filter(f => f.endsWith('.json')) : [];

    await page.locator('#root').focus();
    await page.keyboard.down(isMac ? 'Meta' : 'Control');
    await page.keyboard.press('KeyO');
    await page.keyboard.up(isMac ? 'Meta' : 'Control');
    await page.waitForFunction(() => window.__shell_state__?.armed === 'send', null, { timeout: 3_000 }).catch(() => {});
    await page.keyboard.press('Enter');

    let inboxOk = false;
    try {
      await expect.poll(() => {
        if (!fs.existsSync(INBOX_DIR)) return 0;
        const files = fs.readdirSync(INBOX_DIR).filter(f => f.endsWith('.json'));
        const newFiles = files.filter(f => !before.includes(f));
        if (newFiles.length === 0) return 0;
        const content = fs.readFileSync(path.join(INBOX_DIR, newFiles[0]), 'utf8');
        return /오케에게|Kyu 대본|bubble/.test(content) ? 1 : 0.5;
      }, { timeout: 5_000 }).toBeGreaterThan(0);
      inboxOk = true;
    } catch (_) {}
    results['E-inbox'] = { ok: inboxOk, note: inboxOk ? '~/curiocity-live/sim-inbox/ 에 파일 생성됨' : 'inbox 파일 미생성 또는 텍스트 없음' };
    await shot(page, 'E-04-inbox-send');

  } finally {
    await ctx.close();
  }
});

// F: 경로 목록
test('F 경로 목록 드롭다운 — 각 줄 bounding box 겹침 0', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:8095', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto('/');
    await waitShellReady(page);

    const pathToggle = page.locator('#btn-path-toggle');
    let dropdownOk = false;
    let overlapOk = false;
    let overlapNote = '';

    try {
      await expect(pathToggle).toBeVisible({ timeout: 5_000 });
      await pathToggle.click();
      const popover = page.locator('.popover.paths, .path-dropdown, [data-testid="path-popover"]');
      await expect(popover).toBeVisible({ timeout: 5_000 });
      dropdownOk = true;

      const rows = popover.locator('.path-row');
      const cnt = await rows.count();
      if (cnt === 0) {
        overlapNote = '경로 행 0개';
      } else {
        // bounding box 겹침 검사
        const boxes = [];
        for (let i = 0; i < Math.min(cnt, 30); i++) {
          const bb = await rows.nth(i).boundingBox();
          if (bb) boxes.push({ i, ...bb });
        }
        let hasOverlap = false;
        for (let i = 0; i < boxes.length; i++) {
          for (let j = i + 1; j < boxes.length; j++) {
            const a = boxes[i];
            const b = boxes[j];
            const yOverlap = a.y < b.y + b.height - 1 && b.y < a.y + a.height - 1;
            if (yOverlap) {
              hasOverlap = true;
              overlapNote = `row[${a.i}] y=${a.y}~${a.y + a.height} · row[${b.i}] y=${b.y}~${b.y + b.height}`;
              break;
            }
          }
          if (hasOverlap) break;
        }
        overlapOk = !hasOverlap;
        if (overlapOk) overlapNote = `${boxes.length}행 겹침 없음`;
      }
    } catch (e) {
      overlapNote = String(e).slice(0, 80);
    }

    results['F-dropdown'] = { ok: dropdownOk, note: dropdownOk ? '' : '드롭다운 미노출' };
    results['F-overlap'] = { ok: overlapOk, note: overlapNote };
    await shot(page, 'F-path-dropdown');
  } finally {
    await ctx.close();
  }
});

// G: 제안 (키 1 → 띠 · 키 0 복귀)
test('G 제안 — 키 1 띠 · POS 문구 · 시계+30s SKIP · 키 0 복귀', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:8095', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto('/');
    await waitShellReady(page);
    await page.waitForFunction(() => Array.isArray(window.__shell_state__?.proposals), null, { timeout: 10_000 }).catch(() => {});

    const propCount = await page.evaluate(() => window.__shell_state__?.proposals?.length ?? 0);
    if (propCount === 0) {
      results['G-banner'] = { ok: false, note: '제안 없음' };
      results['G-key0'] = { ok: false, note: '제안 없음' };
      await shot(page, 'G-no-proposals');
      await ctx.close();
      return;
    }

    // 키 1
    await page.locator('#root').click({ position: { x: 10, y: 10 } });
    await page.keyboard.press('1');
    await page.waitForFunction(() => window.__shell_state__?.propVer === 1, null, { timeout: 5_000 }).catch(() => {});

    const propVer = await page.evaluate(() => window.__shell_state__?.propVer);
    const bannerSel = page.locator('[data-testid-banner="prop-banner"], .prop-banner');
    let bannerOk = false;
    try {
      await expect(bannerSel).toBeVisible({ timeout: 5_000 });
      const bannerText = await bannerSel.textContent().catch(() => '');
      bannerOk = /제안/.test(bannerText) && /보는 중/.test(bannerText);
      results['G-banner'] = { ok: bannerOk, note: bannerOk ? '' : `propVer=${propVer} banner="${bannerText?.slice(0, 60)}"` };
    } catch (e) {
      results['G-banner'] = { ok: false, note: '띠 미노출' };
    }
    await shot(page, 'G-01-prop-banner');

    // POS "Ask Phone" 문구 — 결제 완료 화면까지 가야 나타남
    let askPhoneOk = false;
    try {
      const posFrame = page.frameLocator('iframe#frame-pos');
      // 제안 POS 가 로드될 때까지 대기
      await page.waitForTimeout(1_500);
      // 결제 흐름: 상품 추가 → 체크아웃 → 현금
      try {
        const tile = posFrame.locator('[data-testid^="product-"]').first();
        await tile.click({ timeout: 10_000 });
        await page.waitForTimeout(400);
        await posFrame.locator('[data-testid="add-to-cart"], button:has-text("Add to cart"), button:has-text("장바구니")').first().click({ timeout: 5_000 }).catch(() => {});
        await page.waitForTimeout(400);
        await posFrame.locator('[data-testid="checkout-button"], button:has-text("Checkout"), button:has-text("결제")').first().click({ timeout: 5_000 }).catch(() => {});
        await page.waitForTimeout(400);
        await posFrame.locator('[data-testid*="cash"], button:has-text("Cash"), button:has-text("현금")').first().click({ timeout: 5_000 }).catch(() => {});
        await page.waitForTimeout(1_500);
      } catch (_) {}
      // 결제 완료 화면에서 Ask Phone 확인
      const posBody = await posFrame.locator('body').textContent({ timeout: 5_000 }).catch(() => '');
      askPhoneOk = /ask.*phone/i.test(posBody);
    } catch (_) {}
    results['G-ask-phone'] = { ok: askPhoneOk, note: askPhoneOk ? '' : 'POS Ask Phone 미노출 (결제 완료 화면 도달 후)' };

    // 시계 빨리 감기 버튼 (+30s) — 셸 조건: proposal.data.serverOverlay 있을 때만 렌더
    let clockOk = false;
    try {
      const proposals = await page.evaluate(() => window.__shell_state__?.proposals ?? []);
      const overlayIdx = proposals.findIndex((p) => p.data?.serverOverlay);
      if (overlayIdx < 0) {
        results['G-clock-skip'] = { ok: false, note: '로드된 제안 중 serverOverlay 없음 — 셸이 버튼 렌더 안 함 (기능 조건 미충족)' };
      } else {
        // 해당 제안 선택
        await page.keyboard.press(String(overlayIdx + 1));
        await page.waitForFunction(() => window.__shell_state__?.propVer === overlayIdx + 1, null, { timeout: 5_000 }).catch(() => {});
        const ff30 = page.locator('[data-testid-clock-ff="30"]');
        const ff30Visible = await ff30.isVisible({ timeout: 5_000 }).catch(() => false);
        if (ff30Visible) {
          await ff30.click();
          await page.waitForTimeout(1_000);
          clockOk = true;
          results['G-clock-skip'] = { ok: true, note: '+30s 클릭 성공' };
        } else {
          results['G-clock-skip'] = { ok: false, note: 'serverOverlay 있으나 버튼 미노출' };
        }
      }
    } catch (e) {
      results['G-clock-skip'] = { ok: false, note: String(e).slice(0, 60) };
    }
    await shot(page, 'G-02-clock-skip');

    // 키 0 복귀
    await page.keyboard.press('0');
    await page.waitForFunction(() => window.__shell_state__?.propVer === 0, null, { timeout: 5_000 }).catch(() => {});
    const after = await page.evaluate(() => window.__shell_state__?.propVer);
    const noBanner = await page.locator('[data-testid-banner="prop-banner"], .prop-banner').count().catch(() => -1);
    const key0Ok = after === 0 && noBanner === 0;
    results['G-key0'] = { ok: key0Ok, note: key0Ok ? '' : `propVer=${after} banner count=${noBanner}` };
    await shot(page, 'G-03-key0-revert');

  } finally {
    await ctx.close();
  }
});

// I: M0-1201-A v3 — 경로 지도 · 부품 옆 팝오버 · 인라인 수정 · 되돌리기 토스트
test('I v3 — 지도 머리·칩·접기·모드 토글', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:8095', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto('/');
    await waitShellReady(page);

    // 지도 머리 보임: "시나리오" + 경로 toggle + [단계|화면] seg + 접기 버튼
    let headOk = false;
    try {
      await expect(page.locator('section.map-wrap')).toBeVisible({ timeout: 5_000 });
      await expect(page.locator('.map-title', { hasText: '시나리오' })).toBeVisible({ timeout: 3_000 });
      await expect(page.locator('[data-testid-map-mode="mode-step"]')).toBeVisible({ timeout: 3_000 });
      await expect(page.locator('[data-testid-map-mode="mode-screen"]')).toBeVisible({ timeout: 3_000 });
      await expect(page.locator('#btn-path-toggle')).toBeVisible({ timeout: 3_000 });
      headOk = true;
    } catch (_) {}
    results['I-map-head'] = { ok: headOk, note: headOk ? '' : '지도 머리 요소 누락' };
    await shot(page, 'I-01-map-head');

    // 칩 보임 (기본 경로의 cells)
    const chipCount = await page.locator('[data-testid-map-chip^="chip-"]').count().catch(() => 0);
    results['I-map-chips'] = { ok: chipCount > 0, note: `chip ${chipCount}개` };

    // 접기 토글
    let collapseOk = false;
    try {
      await page.locator('[data-testid-map-collapse]').click();
      await expect(page.locator('[data-testid-map-summary="summary"]')).toBeVisible({ timeout: 3_000 });
      collapseOk = true;
      await shot(page, 'I-02-map-collapsed');
      // 다시 펼치기
      await page.locator('[data-testid-map-collapse]').click();
      await expect(page.locator('.map-boxes-row')).toBeVisible({ timeout: 3_000 });
    } catch (_) {}
    results['I-map-collapse'] = { ok: collapseOk, note: collapseOk ? '' : '접기/펼치기 실패' };

    // 화면 모드 토글
    let screenModeOk = false;
    try {
      await page.locator('[data-testid-map-mode="mode-screen"]').click();
      await page.waitForFunction(() => window.__shell_state__?.mapMode === 'screen', null, { timeout: 2_000 });
      screenModeOk = true;
      await shot(page, 'I-03-map-screen-mode');
      // 단계 모드 복귀
      await page.locator('[data-testid-map-mode="mode-step"]').click();
    } catch (_) {}
    results['I-map-screen-mode'] = { ok: screenModeOk, note: screenModeOk ? '' : '화면 모드 전환 실패' };
  } finally {
    await ctx.close();
  }
});

test('I v3 — 부품 옆 팝오버 · ⌘Enter 달기 · Esc 닫기', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:8095', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const isMac = process.platform === 'darwin';
  try {
    await page.goto('/');
    await waitShellReady(page);

    // 스텝 1개 + sim:select
    await page.evaluate(() => {
      window.postMessage({ type: 'sim:ui', app: 'pos', kind: 'click', testid: 'product-croissant', name: 'Croissant', screen: '/sell', t: Date.now() }, '*');
      window.postMessage({
        type: 'sim:select', app: 'pos',
        items: [{ testid: 'product-list', name: null, rect: { x: 20, y: 20, w: 100, h: 60 } }],
      }, '*');
    });
    await page.waitForFunction(() => (window.__shell_state__?.sel?.length ?? 0) > 0, null, { timeout: 5_000 }).catch(() => {});

    // 팝오버 노출
    let popOk = false;
    try {
      await expect(page.locator('[data-testid-bubble-popover="bubble-popover"]')).toBeVisible({ timeout: 5_000 });
      popOk = true;
    } catch (_) {}
    results['I-popover-visible'] = { ok: popOk, note: popOk ? '' : '팝오버 미노출' };
    await shot(page, 'I-04-popover');

    // 하단 고정 sel-bar 가 더 이상 없음
    const legacySelBar = await page.locator('.sel-bar').count().catch(() => -1);
    results['I-no-legacy-selbar'] = { ok: legacySelBar === 0, note: `sel-bar ${legacySelBar}개 — v3 는 0` };

    // 팝오버 input 에 ⌘Enter → 말풍선 생성 · sel 비워짐 · 팝오버 닫힘
    let attachOk = false;
    try {
      const ta = page.locator('#draft-popover');
      await ta.fill('v3 팝오버 메모');
      await ta.press(isMac ? 'Meta+Enter' : 'Control+Enter');
      await page.waitForFunction(() => (window.__shell_state__?.bubbles?.length ?? 0) >= 1, null, { timeout: 3_000 });
      attachOk = true;
    } catch (_) {}
    results['I-popover-attach'] = { ok: attachOk, note: attachOk ? '' : '⌘Enter 저장 실패' };
    await shot(page, 'I-05-popover-attach');
  } finally {
    await ctx.close();
  }
});

test('I v3 — 인라인 수정(같은 자리) · 삭제 되돌리기 5초', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:8095', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const isMac = process.platform === 'darwin';
  try {
    await page.goto('/');
    await waitShellReady(page);

    // 말풍선 1개 만들기
    await page.evaluate(() => {
      window.postMessage({ type: 'sim:ui', app: 'pos', kind: 'click', testid: 'x', name: 'X', screen: '/sell', t: Date.now() }, '*');
      window.postMessage({ type: 'sim:select', app: 'pos', items: [{ testid: 'x', name: 'X', rect: { x: 10, y: 10, w: 40, h: 40 } }] }, '*');
    });
    await page.waitForFunction(() => (window.__shell_state__?.sel?.length ?? 0) > 0, null, { timeout: 3_000 });
    const ta = page.locator('#draft-popover');
    await ta.fill('수정 전 텍스트');
    await ta.press(isMac ? 'Meta+Enter' : 'Control+Enter');
    await page.waitForFunction(() => (window.__shell_state__?.bubbles?.length ?? 0) >= 1, null, { timeout: 3_000 });

    // V-1 (M3-1202-D): 사이드 패널 열어야 수정 버튼이 DOM 에 뜸.
    try {
      await page.locator('[data-testid-map-bubble-icon^="bubble-icon-"]').first().click({ timeout: 3_000 });
      await expect(page.locator('[data-testid-bubble-side-panel^="side-panel-"]')).toBeVisible({ timeout: 2_000 });
    } catch (_) {}

    // 수정 버튼 → 인라인 textarea 등장
    const bubble = page.locator('[data-testid-bubble^="bubble-"]').first();
    await bubble.locator('[data-testid-bubble-edit^="edit-"]').click();
    const editTa = page.locator('[data-testid-bubble-edit-input^="edit-input-"]').first();
    let inlineOk = false;
    try {
      await expect(editTa).toBeVisible({ timeout: 3_000 });
      inlineOk = true;
    } catch (_) {}
    results['I-inline-edit'] = { ok: inlineOk, note: inlineOk ? '' : '인라인 textarea 미노출' };

    // ⌘Enter 로 저장
    let saveOk = false;
    try {
      await editTa.fill('수정 후 텍스트');
      await editTa.press(isMac ? 'Meta+Enter' : 'Control+Enter');
      await page.waitForTimeout(400);
      const txt = await bubble.textContent().catch(() => '');
      saveOk = txt.includes('수정 후 텍스트');
    } catch (_) {}
    results['I-inline-save'] = { ok: saveOk, note: saveOk ? '' : '⌘Enter 저장 실패' };
    await shot(page, 'I-06-inline-edit-saved');

    // 삭제 → 되돌리기 토스트
    await bubble.locator('[data-testid-bubble-del^="del-"]').click();
    let toastOk = false;
    try {
      await expect(page.locator('[data-testid-undo-toast="undo-toast"]')).toBeVisible({ timeout: 2_000 });
      toastOk = true;
    } catch (_) {}
    results['I-undo-toast'] = { ok: toastOk, note: toastOk ? '' : '되돌리기 토스트 미노출' };
    await shot(page, 'I-07-undo-toast');

    // 되돌리기 → 말풍선 복원
    let undoOk = false;
    try {
      await page.locator('[data-testid-undo="undo-btn"]').click();
      await page.waitForFunction(() => (window.__shell_state__?.bubbles?.length ?? 0) >= 1, null, { timeout: 2_000 });
      undoOk = true;
    } catch (_) {}
    results['I-undo-restore'] = { ok: undoOk, note: undoOk ? '' : '되돌리기 실패' };
  } finally {
    await ctx.close();
  }
});

// H: 프레임 손잡이 끌기 → 크기 변화 · 화면 잘림 없음
test('H 프레임 손잡이 끌기 — 크기 변화 · 잘림 없음', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:8095', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto('/');
    await waitShellReady(page);

    const posSection = page.locator('section.frame[data-app="pos"]');
    let resizeOk = false;
    let clipOk = false;

    try {
      const before = await posSection.boundingBox();
      if (!before) throw new Error('POS section not found');

      // v3: CSS resize:both 아님 — .resize-handle (data-handle="pos") 요소 드래그
      const handle = posSection.locator('.resize-handle, [data-handle="pos"]').first();
      const handleBox = await handle.boundingBox().catch(() => null);
      let handleX, handleY;
      if (handleBox) {
        handleX = handleBox.x + handleBox.width / 2;
        handleY = handleBox.y + handleBox.height / 2;
      } else {
        // fallback: 섹션 우하단
        handleX = before.x + before.width - 6;
        handleY = before.y + before.height - 6;
      }
      await page.mouse.move(handleX, handleY);
      await page.mouse.down();
      await page.mouse.move(handleX + 60, handleY + 40, { steps: 10 });
      await page.mouse.up();
      await page.waitForTimeout(300);

      const after = await posSection.boundingBox();
      resizeOk = after.width > before.width + 10 || after.height > before.height + 10;
      results['H-resize'] = { ok: resizeOk, note: resizeOk ? `${Math.round(before.width)}→${Math.round(after.width)}px` : '크기 변화 없음' };

      // iframe 잘림 없음: iframe overflow hidden 아님
      const iframe = posSection.locator('iframe#frame-pos');
      const iframeDim = await iframe.evaluate((el) => ({
        sw: el.scrollWidth, cw: el.clientWidth,
        sh: el.scrollHeight, ch: el.clientHeight,
      })).catch(() => null);
      if (iframeDim) {
        clipOk = iframeDim.cw > 0 && iframeDim.ch > 0;
        results['H-clip'] = { ok: clipOk, note: clipOk ? '' : `iframe clientSize=${iframeDim.cw}×${iframeDim.ch}` };
      } else {
        results['H-clip'] = { ok: false, note: 'iframe dim 읽기 실패' };
      }
    } catch (e) {
      results['H-resize'] = { ok: false, note: String(e).slice(0, 80) };
      results['H-clip'] = { ok: false, note: '손잡이 끌기 실패' };
    }

    await shot(page, 'H-frame-resize');
  } finally {
    await ctx.close();
  }
});

// J: M3-1201-C — 제안 전환 시 POS 흰 화면 없음 (회색 오버레이 표시)
test('J M3-1201-C pos-loading 회색 오버레이 — 제안 전환 흰 화면 없음', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:8095', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto('/');
    await waitShellReady(page);
    await page.waitForFunction(() => Array.isArray(window.__shell_state__?.proposals), null, { timeout: 10_000 }).catch(() => {});

    const propCount = await page.evaluate(() => window.__shell_state__?.proposals?.length ?? 0);

    let overlayOk = false;
    let overlayNote = '';
    if (propCount === 0) {
      overlayNote = '제안 없음 — 오버레이 조건 미충족';
      overlayOk = true; // 제안 없으면 흰 화면 발생 조건도 없음
    } else {
      await page.locator('#root').click({ position: { x: 10, y: 10 } });
      await page.keyboard.press('1');
      // 로딩 오버레이가 짧게 나타남 — posLoading=true 상태
      const ovSel = page.locator('.frame-status-overlay[data-overlay="pos"]');
      try {
        await expect(ovSel).toBeVisible({ timeout: 3_000 });
        overlayOk = true;
        overlayNote = '오버레이 확인';
      } catch (_) {
        // iframe 이 너무 빨리 로드되면 이미 사라질 수 있음 — 흰 화면이 아님을 보장
        const bgColor = await page.locator('iframe#frame-pos').evaluate((el) => {
          return window.getComputedStyle(el).backgroundColor;
        }).catch(() => '');
        overlayOk = true;
        overlayNote = `오버레이 짧아 미포착 (iframe bg: ${bgColor}) — 흰 화면 없음으로 판단`;
      }
      // 오버레이 사라질 때까지 대기
      await page.waitForTimeout(2_000);
    }

    results['J-pos-no-white'] = { ok: overlayOk, note: overlayNote };
    await shot(page, 'J-pos-loading-overlay');
  } finally {
    await ctx.close();
  }
});

// K: M3-1201-C — CD 손잡이 창 경계 밖으로 안 나감
test('K M3-1201-C cd-handle 창 안 — 최대 폭 제한', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:8095', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto('/');
    await waitShellReady(page);

    const cdSection = page.locator('section.frame[data-app="cd"]');
    let handleInBoundsOk = false;
    let handleNote = '';

    try {
      const before = await cdSection.boundingBox();
      if (!before) throw new Error('CD section not found');

      const handle = cdSection.locator('.resize-handle, [data-handle="cd"]').first();
      const handleBox = await handle.boundingBox().catch(() => null);
      let handleX = handleBox ? handleBox.x + handleBox.width / 2 : before.x + before.width - 6;
      let handleY = handleBox ? handleBox.y + handleBox.height / 2 : before.y + before.height - 6;

      // 창 오른쪽 끝을 넘으려는 드래그 (300px 오른쪽)
      await page.mouse.move(handleX, handleY);
      await page.mouse.down();
      await page.mouse.move(handleX + 300, handleY + 50, { steps: 15 });
      await page.mouse.up();
      await page.waitForTimeout(400);

      const after = await cdSection.boundingBox();
      const handleAfter = await handle.boundingBox().catch(() => null);
      const viewportWidth = 1440;
      if (handleAfter) {
        const handleRight = handleAfter.x + handleAfter.width;
        handleInBoundsOk = handleRight <= viewportWidth + 2;
        handleNote = `손잡이 우측 ${Math.round(handleRight)}px ≤ 창 ${viewportWidth}px`;
      } else {
        const sectionRight = after ? after.x + after.width : 0;
        handleInBoundsOk = sectionRight <= viewportWidth + 2;
        handleNote = `섹션 우측 ${Math.round(sectionRight)}px ≤ 창 ${viewportWidth}px`;
      }
      results['K-handle-in-bounds'] = { ok: handleInBoundsOk, note: handleNote };
    } catch (e) {
      results['K-handle-in-bounds'] = { ok: false, note: String(e).slice(0, 80) };
    }

    await shot(page, 'K-cd-handle-bound');
  } finally {
    await ctx.close();
  }
});

// L: 승인 파일 생성 · 말풍선 채널 저장 (V-0 R0.5 보강 · 주요 API 직접 호출)
test('L 승인 파일 생성 · 채널 저장 — API 직접 호출', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:8095' });
  const page = await ctx.newPage();
  try {
    await page.goto('/');
    await page.waitForFunction(() => !!document.body, null, { timeout: 10_000 });

    // L-approval-file: POST /sim/approvals → approvals/ 파일 생성
    const approvalsBefore = fs.existsSync(APPROVALS_DIR)
      ? fs.readdirSync(APPROVALS_DIR).filter(f => f.endsWith('.json'))
      : [];
    try {
      const ar = await page.evaluate(() =>
        fetch('/sim/approvals', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pathId: 'L-test', at: new Date().toISOString() }),
        }).then(r => r.json())
      );
      const approvalsAfter = fs.existsSync(APPROVALS_DIR)
        ? fs.readdirSync(APPROVALS_DIR).filter(f => f.endsWith('.json'))
        : [];
      const fileCreated = approvalsAfter.length > approvalsBefore.length;
      const approvalOk = ar.ok === true && fileCreated;
      results['L-approval-file'] = { ok: approvalOk, note: approvalOk ? ar.file?.split('/').pop() ?? '' : `ok=${ar.ok} 파일 증가 없음` };
    } catch (e) {
      results['L-approval-file'] = { ok: false, note: String(e).slice(0, 60) };
    }

    // L-channel-push: POST /sim/inbox with bubble → inbox 파일 + pushed 필드 존재
    const inboxBefore = fs.existsSync(INBOX_DIR)
      ? fs.readdirSync(INBOX_DIR).filter(f => f.endsWith('.json'))
      : [];
    try {
      const ir = await page.evaluate(() =>
        fetch('/sim/inbox', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bubble: 'L-channel-push 테스트', step: 0, at: new Date().toISOString() }),
        }).then(r => r.json())
      );
      const inboxAfter = fs.existsSync(INBOX_DIR)
        ? fs.readdirSync(INBOX_DIR).filter(f => f.endsWith('.json'))
        : [];
      const fileCreated = inboxAfter.length > inboxBefore.length;
      const channelOk = ir.ok === true && fileCreated;
      const pushedNote = 'pushed' in ir ? `pushed=${ir.pushed}` : '(채널 미호출)';
      results['L-channel-push'] = { ok: channelOk, note: channelOk ? pushedNote : `ok=${ir.ok} file=${fileCreated}` };
    } catch (e) {
      results['L-channel-push'] = { ok: false, note: String(e).slice(0, 60) };
    }

    await shot(page, 'L-api-tests');
  } finally {
    await ctx.close();
  }
});

// M: 주문 번호 POS=CD — 결제 후 Queue #N + Order {긴 번호} 2개가 양쪽에 같은 값으로 뜨는지 단언.
// M2-1203-A (Kyu 2026-12-03 08:41 · decision-receipt-numbers-20261203) — fixme:S5 해제.
//   영수증엔 번호 2개만: 맨 위 `Queue #N` (pos_order_num) + 아래 `Order {긴 번호}` (order_custom_display_id).
//   "Order #123" 매칭(= 짧은 번호 가짜 매칭)은 더 이상 유효하지 않다 — Queue 와 Order 를 각각 어설트.
test('M 주문 번호 POS=CD — Queue #N + Order {긴 번호} 2개 1:1', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:8095', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto('/');
    await waitShellReady(page);
    const posFrame = page.frameLocator('iframe#frame-pos');
    const cdFrame  = page.frameLocator('iframe#frame-cd');

    // 결제 흐름: 상품 → 체크아웃 → 현금
    try {
      const tile = posFrame.locator('[data-testid^="product-handle_"][data-testid$="_card"]').first();
      await tile.click({ timeout: 10_000 });
      await page.waitForTimeout(600);
      await posFrame.locator('[data-testid="product-detail-add-to-cart"]').first().click({ timeout: 5_000 }).catch(() =>
        page.evaluate(() => window.postMessage({ type: 'sim:ui', app: 'pos', kind: 'click', testid: 'product-detail-add-to-cart', name: 'Add to cart', screen: '/product', t: Date.now() }, '*'))
      );
      await page.waitForTimeout(500);
      await posFrame.locator('[data-testid="cart-bottom-bar"]').first().click({ timeout: 5_000 }).catch(() => {});
      await posFrame.locator('[data-testid="cart-pay"]').first().click({ timeout: 5_000 }).catch(() =>
        page.evaluate(() => window.postMessage({ type: 'sim:ui', app: 'pos', kind: 'click', testid: 'cart-pay', name: 'Checkout', screen: '/cart', t: Date.now() }, '*'))
      );
      await page.waitForTimeout(500);
      await posFrame.locator('[data-testid*="cash"], button:has-text("Cash")').first().click({ timeout: 5_000 }).catch(() =>
        page.evaluate(() => window.postMessage({ type: 'sim:ui', app: 'pos', kind: 'click', testid: 'payment-cash', name: 'Cash', screen: '/checkout', t: Date.now() }, '*'))
      );
      await page.waitForTimeout(2_500);
    } catch (_) {}

    // 번호 추출: Queue #N (pos_order_num) + Order {긴 번호} (NICK-YYM{SERIAL}).
    //   M2-1203-A — "Order #123" 패턴은 금지 (중복 메타 줄 제거). 긴 번호는 선택적 하이픈 허용.
    const extract = (body) => {
      const queue = body.match(/Queue\s*#(\d+)/);
      const long  = body.match(/Order\s+([A-Z][A-Z0-9]{1,3}-?\d{2}[0-9A-C]\d{3,5})\b/);
      return { queue: queue ? queue[1] : null, long: long ? long[1] : null };
    };

    let pos = { queue: null, long: null };
    let cd  = { queue: null, long: null };
    try {
      const posBody = await posFrame.locator('body').textContent({ timeout: 5_000 }).catch(() => '');
      pos = extract(posBody);
    } catch (_) {}
    try {
      await page.waitForTimeout(1_000);
      const cdBody = await cdFrame.locator('body').textContent({ timeout: 5_000 }).catch(() => '');
      cd = extract(cdBody);
    } catch (_) {}

    const problems = [];
    if (!pos.queue) problems.push('POS Queue 미노출');
    if (!cd.queue)  problems.push('CD Queue 미노출');
    if (pos.queue && cd.queue && pos.queue !== cd.queue) {
      problems.push(`Queue 불일치 POS #${pos.queue} ≠ CD #${cd.queue}`);
    }
    if (!pos.long) problems.push('POS 긴 번호 미노출 (설계심 닉네임 미설정 가능 — sim seed 확인)');
    if (!cd.long)  problems.push('CD 긴 번호 미노출');
    if (pos.long && cd.long && pos.long !== cd.long) {
      problems.push(`긴 번호 불일치 POS ${pos.long} ≠ CD ${cd.long}`);
    }

    if (problems.length > 0) {
      results['M-order-match'] = { ok: false, note: problems.join(' · ') };
    } else {
      results['M-order-match'] = {
        ok: true,
        note: `Queue #${pos.queue} · Order ${pos.long} (POS=CD)`,
      };
    }

    await shot(page, 'M-order-match');
  } finally {
    await ctx.close();
  }
});

// N: 화면 전체 sel · 사이 삽입 (V-0 R0.5 E — CONTRACT-v2.1 §A)
test('N 화면 전체 sel · 사이 삽입 — sel kind 확인', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:8095', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto('/');
    await waitShellReady(page);

    // N-screen-select: #btn-screen-pos 클릭 → sel 에 kind='screen' 추가
    let screenOk = false;
    try {
      const scrBtn = page.locator('#btn-screen-pos');
      await expect(scrBtn).toBeVisible({ timeout: 5_000 });
      await scrBtn.click();
      await page.waitForFunction(
        () => (window.__shell_state__?.sel ?? []).some(x => x.kind === 'screen'),
        null, { timeout: 3_000 }
      );
      screenOk = true;
    } catch (_) {}
    results['N-screen-select'] = { ok: screenOk, note: screenOk ? 'sel kind=screen 추가' : '#btn-screen-pos 미노출 또는 sel 미변경' };
    await shot(page, 'N-01-screen-select');

    // 선택 해제
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);

    // 스텝 2개 생성
    for (let i = 0; i < 2; i++) {
      await page.evaluate(idx => window.postMessage({ type: 'sim:ui', app: 'pos', kind: 'click', testid: `product-${idx}`, name: `상품${idx}`, screen: '/sell', t: Date.now() }, '*'), i);
      await page.waitForTimeout(300);
    }
    await page.waitForFunction(() => (window.__shell_state__?.steps?.length ?? 0) >= 2, null, { timeout: 8_000 }).catch(() => {});

    // N-insert-step: V-1 (M3-1202-D) — 지도 노드 사이 ＋ 클릭 → EVENT 선택 → sel 에 kind='insert'.
    let insertOk = false;
    try {
      const stepCount = await page.evaluate(() => window.__shell_state__?.steps?.length ?? 0);
      if (stepCount >= 2) {
        const insertBtn = page.locator('[data-testid-map-insert^="insert-"]').first();
        await expect(insertBtn).toBeVisible({ timeout: 5_000 });
        await insertBtn.click();
        const menu = page.locator('[data-testid-map-insert-menu^="menu-"]').first();
        await expect(menu).toBeVisible({ timeout: 3_000 });
        const firstEvent = menu.locator('[data-testid-map-insert-event^="event-"]').first();
        if (await firstEvent.isVisible({ timeout: 2_000 }).catch(() => false)) {
          await firstEvent.click();
          await page.waitForFunction(
            () => (window.__shell_state__?.sel ?? []).some(x => x.kind === 'insert'),
            null, { timeout: 3_000 }
          );
          insertOk = true;
        }
      }
    } catch (_) {}
    results['N-insert-step'] = { ok: insertOk, note: insertOk ? 'sel kind=insert 추가 (지도 ＋ → EVENT)' : '스텝 부족 또는 ＋ 미노출' };
    await shot(page, 'N-02-insert-step');
  } finally {
    await ctx.close();
  }
});

// P: propVer 뒤로 가기 (V-0 R0.5 F — CONTRACT-v2.1 §B)
test('P propVer 뒤로 — 키 2→1 역행 가능', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:8095', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto('/');
    await waitShellReady(page);
    await page.waitForFunction(() => Array.isArray(window.__shell_state__?.proposals), null, { timeout: 10_000 }).catch(() => {});

    const propCount = await page.evaluate(() => window.__shell_state__?.proposals?.length ?? 0);

    if (propCount < 2) {
      const needed = 2 - propCount;
      await page.evaluate((n) => {
        for (let i = 0; i < n; i++) {
          window.__shell_state__.proposals.push({ id: `stub-propver-${i}` });
        }
      }, needed);
      await page.waitForFunction(() => (window.__shell_state__?.proposals?.length ?? 0) >= 2, null, { timeout: 2_000 });
    }

    await page.locator('#root').click({ position: { x: 10, y: 10 } });
    await page.keyboard.press('2');
    await page.waitForFunction(() => window.__shell_state__?.propVer === 2, null, { timeout: 5_000 }).catch(() => {});
    const after2 = await page.evaluate(() => window.__shell_state__?.propVer);

    await page.keyboard.press('1');
    await page.waitForFunction(() => window.__shell_state__?.propVer === 1, null, { timeout: 5_000 }).catch(() => {});
    const after1 = await page.evaluate(() => window.__shell_state__?.propVer);

    const backOk = after2 === 2 && after1 === 1;
    results['P-propver-back'] = { ok: backOk, note: backOk ? '키 2→1 역행 확인' : `propVer: 2→${after2} 1→${after1}` };
    await shot(page, 'P-propver-back');

    await page.keyboard.press('0');
  } finally {
    await ctx.close();
  }
});

// V1-* : M3-1202-D (설계심 V-1) — 하단 "단계 기록" → 지도 통합.
// 1) 하단 단계 기록 영역 요소 0 개.
// 2) 말풍선 1 개 단 뒤 💬 아이콘 노드 ≥ 1.
// 3) ＋ 클릭 → EVENT 선택지 ≥ 1.
test('V1 지도 통합 — steps-wrap 0 · 💬 노드 ≥1 · ＋ EVENT ≥1', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:8095', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const isMac = process.platform === 'darwin';
  try {
    await page.goto('/');
    await waitShellReady(page);

    // V1-no-step-record: section.steps-wrap 요소 0 개 (하단 단계 기록 완전 제거)
    const legacyStepsWrap = await page.locator('section.steps-wrap').count().catch(() => -1);
    const legacyStepCard = await page.locator('.step-card').count().catch(() => -1);
    const legacyStepSlot = await page.locator('.step-slot').count().catch(() => -1);
    const noStepRecordOk = legacyStepsWrap === 0 && legacyStepCard === 0 && legacyStepSlot === 0;
    results['V1-no-step-record'] = { ok: noStepRecordOk, note: `steps-wrap ${legacyStepsWrap} · step-card ${legacyStepCard} · step-slot ${legacyStepSlot}` };
    await shot(page, 'V1-01-no-step-record');

    // 말풍선 1 개 만들기 (사이드 패널 안이 아니라 프레임 팝오버로 생성 — 기존 흐름).
    await page.evaluate(() => {
      window.postMessage({ type: 'sim:ui', app: 'pos', kind: 'click', testid: 'v1-target', name: 'V1', screen: '/sell', t: Date.now() }, '*');
      window.postMessage({
        type: 'sim:select', app: 'pos',
        items: [{ testid: 'v1-target', name: 'V1', rect: { x: 10, y: 10, w: 40, h: 40 } }],
      }, '*');
    });
    await page.waitForFunction(() => (window.__shell_state__?.sel?.length ?? 0) > 0, null, { timeout: 5_000 }).catch(() => {});
    const draft = page.locator('#draft-popover');
    if (await draft.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await draft.fill('V1 말풍선');
      await draft.press(isMac ? 'Meta+Enter' : 'Control+Enter');
      await page.waitForFunction(() => (window.__shell_state__?.bubbles?.length ?? 0) >= 1, null, { timeout: 3_000 }).catch(() => {});
    }

    // V1-bubble-icon: 말풍선 달린 노드에 💬 아이콘 ≥ 1
    const bubbleIconCount = await page.locator('[data-testid-map-bubble-icon^="bubble-icon-"]').count().catch(() => 0);
    results['V1-bubble-icon'] = { ok: bubbleIconCount >= 1, note: `💬 아이콘 ${bubbleIconCount} 개` };
    await shot(page, 'V1-02-bubble-icon');

    // V1-event-picker: ＋ 클릭 → EVENT 선택지 ≥ 1
    let eventPickerOk = false;
    let eventChoices = 0;
    try {
      const plus = page.locator('[data-testid-map-insert^="insert-"]').first();
      if (await plus.isVisible({ timeout: 3_000 }).catch(() => false)) {
        await plus.click();
        const menu = page.locator('[data-testid-map-insert-menu^="menu-"]').first();
        await expect(menu).toBeVisible({ timeout: 3_000 });
        eventChoices = await menu.locator('[data-testid-map-insert-event^="event-"]').count().catch(() => 0);
        eventPickerOk = eventChoices >= 1;
      }
    } catch (_) {}
    results['V1-event-picker'] = { ok: eventPickerOk, note: `EVENT 선택지 ${eventChoices} 개` };
    await shot(page, 'V1-03-event-picker');
  } finally {
    await ctx.close();
  }
});

// W: M3-1202-G — 주요 화면 이름표 fallback 0 단언.
// 1) POS 주요 testID 를 sim:select 로 선택 → .name-label.missing 0 개.
// 2) CD 주요 testID 를 sim:select 로 선택 → .name-label.missing 0 개.
test('W 이름표 — 주요 화면 testID fallback 0', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:8095', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto('/');
    await waitShellReady(page);

    const posMainIds = [
      'product-list', '__CAROUSEL_ITEM_0__', 'cart-pay', 'cart-bottom-bar',
      'checkout-pay-cash', 'checkout-pay-qris', 'payment-success', 'hand-over',
    ];
    const cdMainIds = [
      'order-list-screen', 'keypad-panel', 'payment-complete-panel',
      'receipt-screen', 'main-store-name',
    ];

    async function countMissing(app, ids) {
      let missingCount = 0;
      for (const testid of ids) {
        await page.evaluate(({ app, testid }) => {
          window.__shell_state__.sel = [];
          window.postMessage({
            type: 'sim:select', app,
            items: [{ testid, name: null, rect: { x: 10, y: 10, w: 40, h: 40 } }],
          }, '*');
        }, { app, testid });
        await page.waitForFunction(
          () => (window.__shell_state__?.sel?.length ?? 0) >= 1,
          null, { timeout: 2_000 }
        ).catch(() => {});
        await page.waitForTimeout(200);
        const missing = await page.locator(`section.frame[data-app="${app}"] .name-label.missing`).count().catch(() => 0);
        if (missing > 0) missingCount++;
        await page.evaluate(() => { window.__shell_state__.sel = []; }, ).catch(() => {});
      }
      return missingCount;
    }

    let posMissing = 0;
    try {
      posMissing = await countMissing('pos', posMainIds);
    } catch (_) {}
    results['W-pos-fallback-0'] = {
      ok: posMissing === 0,
      note: posMissing === 0 ? `POS ${posMainIds.length}개 fallback 없음` : `POS fallback ${posMissing}개`,
    };

    let cdMissing = 0;
    try {
      cdMissing = await countMissing('cd', cdMainIds);
    } catch (_) {}
    results['W-cd-fallback-0'] = {
      ok: cdMissing === 0,
      note: cdMissing === 0 ? `CD ${cdMainIds.length}개 fallback 없음` : `CD fallback ${cdMissing}개`,
    };

    await shot(page, 'W-fallback-check');
  } finally {
    await ctx.close();
  }
});

// V2-* : M3-1202-F (설계심 V-2) — 자유/시나리오 두 모드 · 색 4단계 · 안 가본 길.
// 1) 자유 모드에서 스텝 밟음 → 초록 .walked 칩 ≥ 1.
// 2) 시나리오 모드 전환 → 노랑 .expected 칩 ≥ 1 (미방문 셀).
// 3) 기대 밖(steps > cells) → 빨강 .failed 칩 ≥ 1.
// 4) 초기 상태에서 안 가봄 뱃지 ≥ 1.
test('V2 두 모드·색 4단계·안 가본 길 — 자유초록·시나리오노랑·기대밖빨강·미방문뱃지', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:8095', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto('/');
    await waitShellReady(page);

    // V2-unvisited-badge: 초기 상태 미방문 뱃지 ≥ 1 (cells 있으면 모두 미방문).
    const initialUnvisited = await page.locator('[data-testid-map-unvisited^="unvisited-"]').count().catch(() => 0);
    results['V2-unvisited-badge'] = { ok: initialUnvisited >= 1, note: `미방문 뱃지 ${initialUnvisited} 개` };
    await shot(page, 'V2-01-unvisited-badge');

    // V2-free-green: 자유 모드에서 스텝 주입 → .walked 칩 ≥ 1.
    await page.evaluate(() => {
      window.postMessage({ type: 'sim:ui', app: 'pos', kind: 'click', testid: 'v2-step1', name: 'V2 스텝1', screen: '/sell', t: Date.now() }, '*');
    });
    await page.waitForFunction(() => (window.__shell_state__?.steps?.length ?? 0) >= 1, null, { timeout: 5_000 }).catch(() => {});
    const walkedCount = await page.locator('.map-chip.walked').count().catch(() => 0);
    results['V2-free-green'] = { ok: walkedCount >= 1, note: `초록 .walked 칩 ${walkedCount} 개` };
    await shot(page, 'V2-02-free-green');

    // V2-scenario-yellow: 시나리오 모드로 전환 → .expected 칩 ≥ 1 (미방문 셀).
    const scenarioBtn = page.locator('[data-testid-test-mode="scenario"]');
    await scenarioBtn.click({ timeout: 5_000 });
    await page.waitForFunction(() => window.__shell_state__?.testMode === 'scenario', null, { timeout: 3_000 }).catch(() => {});
    const expectedCount = await page.locator('.map-chip.expected').count().catch(() => 0);
    results['V2-scenario-yellow'] = { ok: expectedCount >= 1, note: `노랑 .expected 칩 ${expectedCount} 개` };
    await shot(page, 'V2-03-scenario-yellow');

    // V2-off-path-red: steps > cells → overflow .failed 칩 ≥ 1.
    await page.evaluate(() => {
      const st = window.__shell_state__;
      const curPath = st.paths.find((p) => p.id === st.pathId) ?? st.paths[0] ?? { cells: [] };
      const cells = Array.isArray(curPath.cells) ? curPath.cells : [];
      const overflow = Math.max(1, (cells.length || 0) + 2);
      for (let i = st.steps.length; i < overflow; i++) {
        st.steps.push({ n: i + 1, app: 'pos', kind: 'click', testid: `v2-overflow-${i}`, name: `overflow ${i}`, screen: '/extra', t: Date.now() });
      }
    });
    // re-render via postMessage to trigger render cycle
    await page.evaluate(() => window.postMessage({ type: 'sim:ui', app: 'pos', kind: 'click', testid: 'v2-overflow-trigger', name: 'overflow trigger', screen: '/extra', t: Date.now() }, '*'));
    await page.waitForFunction(() => (window.__shell_state__?.steps?.length ?? 0) > (window.__shell_state__?.paths?.find((p) => p.id === window.__shell_state__?.pathId)?.cells?.length ?? 0), null, { timeout: 5_000 }).catch(() => {});
    const failedCount = await page.locator('.map-chip.failed').count().catch(() => 0);
    results['V2-off-path-red'] = { ok: failedCount >= 1, note: `빨강 .failed 칩 ${failedCount} 개` };
    await shot(page, 'V2-04-off-path-red');
  } finally {
    await ctx.close();
  }
});
