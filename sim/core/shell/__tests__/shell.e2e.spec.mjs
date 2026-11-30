// sim/core/shell/__tests__/shell.e2e.spec.mjs
// 설계심 셸 자체 E2E — M0-1130-AA 요구 §8
//
// 사전: node sim/core/build/assemble.mjs apps/meros-pos-cd && node sim/core/build/serve.mjs &
// 흐름:
//   (a) 판매 3+스텝 기록 → 2번 스텝 클릭 → 그 시점 상태로 점프 확인
//   (b) Shift+클릭 1개(= sim:select 주입) → 이름 표시 → 말풍선 → ⌘O → Enter → 인박스 파일 생성 확인

import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const INBOX_DIR = process.env.SIM_INBOX ?? path.resolve(process.env.HOME ?? '', 'curiocity-live/sim-inbox');
const SCREENSHOT_DIR = process.env.SIM_SCREENSHOT_DIR
  ?? path.resolve(process.env.HOME ?? '', '.hub-runner/reports/m0/M0-1130-AA');

test.beforeAll(() => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
});

// 바깥 세션에서 bridge 이벤트 주입하기 쉽게 하는 도우미
async function postSimUi(page, { app, kind, selector, testid, name, value, screen }) {
  await page.evaluate((msg) => window.postMessage(msg, '*'), {
    type: 'sim:ui', app, kind, selector, testid, name, value, screen, t: Date.now(),
  });
}

async function postSimSelect(page, { app, items }) {
  await page.evaluate((msg) => window.postMessage(msg, '*'), {
    type: 'sim:select', app, items,
  });
}

// M0-1130-AD: Kyu 실사용 경로 — 특수 env/주입 금지 · 127.0.0.1 · 기본 serve · 조립본 그대로.
// 단언: POS 가 로그인 화면이 아님 (preload 토큰 주입) · CD 가 노란 스플래시가 아님 (device token 주입) ·
//       제안 ≥ 1 (sim.config.proposals) · POS iframe 안에서 사용자 조작 → bridge sim:ui → 스텝 ≥ 3.
test.describe('Kyu 실사용 경로 (M0-1130-AD)', () => {
  test('POS 로그인 없이 · CD main · 제안 1+ · POS 클릭 → 스텝 ≥ 3', async ({ page }, testInfo) => {
    await page.goto('/');
    await expect(page.locator('#root header.hdr')).toBeVisible();
    await page.waitForFunction(() => window.__shell_state__?.config != null);

    // 제안 ≥ 1 (sim.config.proposals)
    await page.waitForFunction(() => (window.__shell_state__?.proposals?.length ?? 0) >= 1);

    // 셸 헤더에 "제안 N개 ▸" 노출 (M0-1130-AD 라벨 수정 지점)
    await expect(page.locator('#btn-prop')).toContainText(/제안\s*\d+개/);

    const posFrame = page.frameLocator('iframe#frame-pos');
    const cdFrame = page.frameLocator('iframe#frame-cd');

    // POS: 로그인 텍스트 (Sign In 등) 가 30 초 이내에 사라져야 한다.
    await expect(async () => {
      const bodyText = await posFrame.locator('body').textContent({ timeout: 2_000 });
      if (bodyText && /sign\s*in|log\s*in|이메일.*비밀번호/i.test(bodyText)) {
        throw new Error('POS 로그인 화면: ' + (bodyText || '').slice(0, 160));
      }
    }).toPass({ timeout: 30_000 });

    // CD: 노란 스플래시 상태 아님 — body 안에 의미있는 요소 수 > 5
    await expect(async () => {
      const n = await cdFrame.locator('*').count();
      if (n < 5) throw new Error('CD 스플래시 상태 (요소 수 ' + n + ')');
    }).toPass({ timeout: 30_000 });

    // POS iframe 안의 요소를 클릭 — bridge.js 가 document capture 리스너로 받아 parent 에 sim:ui 포스트.
    // SPA 라우팅으로 frame 교체되는 걸 피하려 매 클릭 전 contentFrame 다시 조회.
    // UI 요소마다 중복 바인딩·overlay 가 있어 1 click = 1 step 이 보장되지 않으므로 넉넉히 반복.
    for (let i = 0; i < 6 && (await page.evaluate(() => window.__shell_state__?.steps?.length ?? 0)) < 3; i++) {
      const el = await page.waitForSelector('iframe#frame-pos');
      const frame = await el.contentFrame();
      try {
        await frame.evaluate((idx) => {
          const list = Array.from(document.querySelectorAll('[data-testid]'))
            .filter(e => !e.closest('iframe'));
          const t = list[idx % list.length];
          if (t) t.click();
        }, i);
      } catch (_) {}
      await page.waitForTimeout(400);
    }

    // 스텝 ≥ 3
    await page.waitForFunction(() => (window.__shell_state__?.steps?.length ?? 0) >= 3, null, { timeout: 15_000 });

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'kyu-path.png'), fullPage: true });
  });
});

test.describe('설계심 셸 자체 E2E', () => {
  test('(a) 3+ 스텝 기록 → 2번 스텝 클릭 → 현재 단계 복원', async ({ page }) => {
    await page.goto('/');
    // 셸 자체 렌더
    await expect(page.locator('#root header.hdr')).toBeVisible();
    await expect(page.locator('#btn-send')).toBeVisible();
    await expect(page.locator('#btn-approve')).toBeVisible();

    // 셸이 config 를 받을 때까지 대기
    await page.waitForFunction(() => window.__shell_state__ && window.__shell_state__.config != null);

    // 3개 스텝 주입 (판매 흐름 모사)
    await postSimUi(page, { app: 'pos', kind: 'click', selector: '[data-testid="product-croissant"]', testid: 'product-croissant', name: 'Croissant', screen: '/sell' });
    await postSimUi(page, { app: 'pos', kind: 'click', selector: '[data-testid="product-brownie"]', testid: 'product-brownie', name: 'Brownie', screen: '/sell' });
    await postSimUi(page, { app: 'pos', kind: 'click', selector: '[data-testid="checkout-button"]', testid: 'checkout-button', name: 'Checkout', screen: '/sell' });

    await expect(page.locator('[data-step="1"]')).toBeVisible();
    await expect(page.locator('[data-step="2"]')).toBeVisible();
    await expect(page.locator('[data-step="3"]')).toBeVisible();

    // 2번 스텝 클릭 → currentStep === 2
    await page.locator('[data-step="2"]').click();
    await page.waitForFunction(() => window.__shell_state__.currentStep === 2);
    // 현재 단계 카드에 cur 클래스가 붙었는지
    await expect(page.locator('[data-step="2"]')).toHaveClass(/cur/);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'shell-e2e-a.png'), fullPage: true });
  });

  test('(b) Shift+클릭(sim:select) → 이름 표시 → 말풍선 → ⌘O Enter → 인박스 파일', async ({ page }, testInfo) => {
    const before = fs.existsSync(INBOX_DIR) ? fs.readdirSync(INBOX_DIR).filter(f => f.endsWith('.json')) : [];

    await page.goto('/');
    await expect(page.locator('#root header.hdr')).toBeVisible();
    await page.waitForFunction(() => window.__shell_state__ && window.__shell_state__.config != null);

    // 스텝 몇 개 심어두면 selBar 가 '단계' 를 표시한다
    await postSimUi(page, { app: 'pos', kind: 'click', selector: '[data-testid="product-croissant"]', testid: 'product-croissant', name: 'Croissant', screen: '/sell' });

    // 1개 선택 주입 — names.pos 에 등록된 testid 사용 (실제 명칭이 표시되는지 확인)
    await postSimSelect(page, {
      app: 'pos',
      items: [{ testid: 'product-list', name: null, rect: { x: 0, y: 0, w: 100, h: 100 } }],
    });

    // 선택 바가 보이고, 이름이 '상품 목록 패널' (names/pos.json 에 등록) 로 표시
    const selBar = page.locator('.sel-bar');
    await expect(selBar).toBeVisible();
    await expect(selBar).toContainText('상품 목록 패널');
    await expect(selBar).toContainText('ProductList');

    // 말풍선 입력
    const draft = page.locator('#draft');
    await draft.fill('이 상품 목록에 품절 표시가 있어야 해');
    await page.locator('#btn-save-bubble').click();

    // 말풍선이 unsent 카운트로 올라간다 → 버튼 라벨에 (1)
    await expect(page.locator('#btn-send')).toContainText('(1)');

    // ⌘O (mac) / Ctrl+O (ci) 로 armed
    const isMac = process.platform === 'darwin';
    await page.locator('#root').focus();
    await page.keyboard.down(isMac ? 'Meta' : 'Control');
    await page.keyboard.press('KeyO');
    await page.keyboard.up(isMac ? 'Meta' : 'Control');

    await page.waitForFunction(() => window.__shell_state__.armed === 'send');
    await expect(page.locator('#root > div.armed')).toContainText('오케에게 보내기');

    // Enter → POST /sim/inbox
    await page.keyboard.press('Enter');

    // 성공하면 서버가 파일을 생성
    await expect.poll(() => {
      if (!fs.existsSync(INBOX_DIR)) return 0;
      const files = fs.readdirSync(INBOX_DIR).filter(f => f.endsWith('.json'));
      return files.filter(f => !before.includes(f)).length;
    }, { timeout: 5000 }).toBeGreaterThan(0);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'shell-e2e-b.png'), fullPage: true });
  });
});
