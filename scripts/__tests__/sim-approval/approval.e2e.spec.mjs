// M3-1212-C — 승인 팝업은 예외만 묻는다 · 시험용 QR 로 결제 끝까지 · 말풍선 첨부/ON·OFF.
// 사전: 같은 storeport 에 설계심 2개 — SIM_PORT = 대역 켬 · SIM_OFF_PORT = SIM_QR_STANDIN=off (둘 다 Xendit 키 없음).
//   승인·보내기가 채널에 쓰므로 반드시 시험용 SIM_CHANNEL_REPO/DIR · SIM_STORE_DIR · SIM_INBOX 로 띄울 것.
//   채널은 매번 빈 저장소로 — 첫 승인(비교할 기준 없음)부터 검사한다.
// 실행: SIM_PORT=<켬> SIM_OFF_PORT=<끔> npx playwright test -c scripts/__tests__/sim-approval
// 위치: 코어는 앱 이름 금지(A4) · 앱 폴더는 실행 코드 금지(A5) 라서 scripts/__tests__ 에 둔다.
import { test, expect } from '@playwright/test';

const ON = `http://127.0.0.1:${process.env.SIM_PORT ?? 8197}`;
const OFF = `http://127.0.0.1:${process.env.SIM_OFF_PORT ?? 8198}`;
const SHOTS = process.env.SHOT_DIR; // 있으면 화면 사진을 남긴다
// 1×1 이 아닌, 눈으로 보이는 작은 그림
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mNk+M9Qz0AEYBxVSF+FAAhKDveksOjmAAAAAElFTkSuQmCC';

let pos, cd;
let shellErrors = [];
test.beforeEach(({ page }) => {
  shellErrors = [];
  page.on('pageerror', (e) => shellErrors.push(e.message));
});
test.afterEach(() => expect(shellErrors.filter((m) => /is not defined|is not a function|Cannot read/.test(m))).toEqual([]));
const shot = (page, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png` }) : null);
const tid = (page, name, value) => page.locator(value === undefined ? `[data-testid-${name}]` : `[data-testid-${name}="${value}"]`);

async function open(page, base) {
  await page.goto(base + '/');
  pos = page.frameLocator('#frame-pos');
  cd = page.frameLocator('#frame-cd');
  await pos.locator('[data-testid^="product-handle_"][data-testid$="_card"]').first().waitFor({ timeout: 45_000 });
  await page.waitForTimeout(1500);
  // 앞 손님의 전화번호 입력이 남아 있으면 넘기고 기록을 비운다.
  const skip = cd.getByTestId('skip-button');
  if (await skip.isVisible()) { await skip.click(); await page.waitForTimeout(2500); }
  await page.evaluate(() => {
    const s = window.__shell_state__;
    window.takeEvidence();
    Object.assign(s, { steps: [], currentStep: 0, pathHistory: [] });
    window.render();
  });
}

async function toQris() {
  await pos.locator('[data-testid^="product-handle_"][data-testid$="_card"]').filter({ hasText: /croissant/i }).first().click();
  await pos.getByTestId('product-detail-add-to-cart').click();
  await pos.getByTestId('cart-pay').click();
  await pos.getByTestId('checkout-pay-qris').click();
  await pos.getByTestId('qris-generate-btn').click();
}

// 값이 자리 잡을 시간(3초)을 준 뒤 경로를 끝내고 승인 팝업을 연다.
async function finishAndOpenPanel(page) {
  await page.waitForTimeout(4500);
  await tid(page, 'end-path').first().click();
  await tid(page, 'timeline-approve').first().click();
  await expect(tid(page, 'ap-backdrop')).toBeVisible();
  await expect(page.locator('.ap-loading')).toHaveCount(0);
}

async function approve(page) {
  const saved = page.waitForResponse((r) => r.url().endsWith('/sim/approvals') && r.request().method() === 'POST');
  await tid(page, 'ap-approve').click();
  expect((await (await saved).json()).ok).toBe(true);
  await expect(tid(page, 'ap-backdrop')).toHaveCount(0);
}

test('크루아상 → QRIS → 완료: 예외 0 · 첫 승인은 값을 펼쳐 확인 → 같은 경로 두 번째는 [전체 승인] 한 번', async ({ page }) => {
  await open(page, ON);
  await toQris();
  await expect(cd.getByTestId('qris-amount')).toBeVisible();
  await expect(page.locator('.standin-badge').first()).toHaveText('시험용 QR · 실제 결제 아님');
  await page.waitForTimeout(3500);
  await shot(page, 'after-qris-standin');
  await pos.getByTestId('qris-simulate-btn').click();
  await expect(cd.getByTestId('payment-complete-method')).toContainText(/QRIS/);
  await expect(tid(page, 'tl-flow')).toHaveText(/^판매 → 장바구니 → 결제 수단 → QRIS 결제( → 결제 완료)? · 합계 .*32[.,]000$/);
  await expect(tid(page, 'tl-alert')).toHaveCount(0);
  await shot(page, 'after-timeline');

  await finishAndOpenPanel(page);
  await shot(page, 'after-panel-ok');
  await expect(tid(page, 'ap-ex')).toHaveCount(0);
  await expect(tid(page, 'ap-auto')).toContainText(/자동 확인 \d+건 일치/);
  expect(Number(await tid(page, 'ap-auto').getAttribute('data-testid-ap-auto'))).toBeGreaterThan(2);
  // B2: 첫 승인 — 결제 수단은 짝도 기준도 없으니 펼쳐 놓고 눈으로 보게 한다.
  await expect(tid(page, 'ap-first')).toHaveText('첫 승인 — 비교할 기준이 없어요. 아래 값을 한 번 눈으로 확인해 주세요');
  await expect(tid(page, 'ap-auto-list')).toBeVisible();
  await expect(tid(page, 'ap-eye', '결제 수단')).toContainText(/QRIS/);
  await expect(tid(page, 'ap-approve')).toHaveText('확인하고 전체 승인');
  await approve(page);

  // 같은 경로를 한 번 더 — 이제 비교할 기준이 있다.
  await open(page, ON);
  await toQris();
  await expect(cd.getByTestId('qris-amount')).toBeVisible();
  await page.waitForTimeout(3500);
  await pos.getByTestId('qris-simulate-btn').click();
  await expect(cd.getByTestId('payment-complete-method')).toContainText(/QRIS/);
  await finishAndOpenPanel(page);
  await shot(page, 'after-panel-second');
  await expect(tid(page, 'ap-ex')).toHaveCount(0);
  await expect(tid(page, 'ap-first')).toHaveCount(0);
  await expect(tid(page, 'ap-auto-list')).toHaveCount(0);
  await expect(tid(page, 'ap-auto')).toContainText('저번 승인과도 비교함');
  await expect(tid(page, 'ap-approve')).toHaveText('전체 승인');
  await approve(page);
});

test('B1: POS 금액이 사라진 뒤 손님 화면에 다른 금액 → "비교 못 함" 예외 1건 + 사진 2장', async ({ page }) => {
  await open(page, ON);
  await toQris();
  await expect(cd.getByTestId('qris-amount')).toBeVisible();
  await page.waitForTimeout(2500);
  await pos.locator('body').evaluate((el) => {
    const css = el.ownerDocument.createElement('style');
    css.textContent = '[data-testid="qris-summary"]{display:none!important}';
    el.appendChild(css);
  });
  await page.waitForTimeout(2000);
  await cd.getByTestId('qris-amount').evaluate((el) => {
    const put = () => { if (el.textContent !== 'Rp 3.200') el.textContent = 'Rp 3.200'; };
    put();
    new MutationObserver(put).observe(el, { childList: true, characterData: true, subtree: true });
  });
  await finishAndOpenPanel(page);
  await shot(page, 'after-panel-uncompared');
  await expect(tid(page, 'ap-ex')).toHaveCount(1);
  await expect(tid(page, 'ap-ex', 'uncompared')).toContainText(/비교 못 함.*32,000.*3\.200/);
  await expect(tid(page, 'ap-ex-photo')).toHaveCount(2);
  await expect(tid(page, 'ap-approve')).toBeDisabled();
});

test('손님 화면 금액을 일부러 바꿈 → 예외 1건 + 그 단계 사진 · 답해야 승인', async ({ page }) => {
  await open(page, ON);
  await toQris();
  await expect(cd.getByTestId('qris-amount')).toBeVisible();
  await cd.getByTestId('qris-amount').evaluate((el) => {
    const put = () => { if (el.textContent !== 'Rp 35.000') el.textContent = 'Rp 35.000'; };
    put();
    new MutationObserver(put).observe(el, { childList: true, characterData: true, subtree: true });
  });
  await expect(tid(page, 'tl-alert')).not.toHaveCount(0); // 시험 도중 빨간 점
  await shot(page, 'after-timeline-alert');

  await finishAndOpenPanel(page);
  await expect(tid(page, 'ap-ex')).toHaveCount(1);
  await expect(tid(page, 'ap-ex', 'mismatch')).toContainText(/32,000.*35\.000/);
  await expect(tid(page, 'ap-ex-photo')).toHaveCount(2);
  const width = await tid(page, 'ap-ex-photo').first().locator('img').evaluate((i) => i.naturalWidth);
  expect(width).toBeGreaterThan(400);
  await shot(page, 'after-panel-mismatch');
  await expect(tid(page, 'ap-approve')).toBeDisabled();

  await tid(page, 'ap-ex-photo').last().click();
  await expect(tid(page, 'zoom')).toBeVisible();
  await shot(page, 'after-panel-photo-zoom');
  await page.keyboard.press('Escape');
  await expect(tid(page, 'zoom')).toHaveCount(0);
  await expect(tid(page, 'ap-backdrop')).toBeVisible();

  await tid(page, 'ap-ex-ng').click();
  await expect(tid(page, 'ap-approve')).toBeEnabled();
  await tid(page, 'ap-ex-bubble').click();
  await expect(page.locator('#draft-popover')).toHaveValue(/서로 달라요/);
});

test('대역 끔 → xendit_not_configured 를 예외로 잡는다', async ({ page }) => {
  await open(page, OFF);
  await toQris();
  await expect(pos.getByText(/xendit_not_configured/).first()).toBeVisible();
  await expect(page.locator('.standin-badge')).toHaveCount(0);
  await finishAndOpenPanel(page);
  await expect(tid(page, 'ap-ex', 'error')).toHaveCount(1);
  await expect(tid(page, 'ap-ex', 'error')).toContainText('xendit_not_configured');
  await expect(tid(page, 'ap-ex', 'error').locator('img')).not.toHaveCount(0);
  await shot(page, 'after-panel-error');
});

test('말풍선 첨부: 붙여넣기 → 썸네일 → 크게 → 삭제 → 저장·보내기 → 새로고침 뒤 다시 보기 · ON/OFF', async ({ page }) => {
  await open(page, ON);
  const paste = (name, type) => page.locator('#draft-popover').evaluate((el, [b64, name, type]) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const dt = new DataTransfer();
    dt.items.add(new File([bytes], name, { type }));
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  }, [PNG, name, type]);

  await page.evaluate(() => {
    const s = window.__shell_state__;
    s.sel = [{ app: 'pos', testid: '(screen)', name: '화면 전체', kind: 'screen' }];
    s.draft = '첨부 시험';
    window.render();
  });
  await expect(page.locator('#draft-popover')).toBeVisible();
  await expect(page.locator('#draft-popover')).toHaveValue('첨부 시험');
  await paste('사진 하나.png', 'image/png');
  await expect(page.locator('.bubble-popover [data-testid-attachment]')).toHaveCount(1);
  await paste('메모.txt', 'text/plain');
  await expect(page.locator('.bubble-popover [data-testid-attachment]')).toHaveCount(2);
  await shot(page, 'after-attach-thumb');

  await page.locator('.bubble-popover .att-open').first().click();
  await expect(tid(page, 'zoom').locator('img')).toBeVisible();
  await shot(page, 'after-attach-zoom');
  await tid(page, 'zoom-close').click();
  await expect(page.locator('#draft-popover')).toHaveValue('첨부 시험');

  await page.locator('.bubble-popover .att-item').nth(1).hover();
  await page.locator('.bubble-popover .att-remove').nth(1).click();
  await expect(page.locator('.bubble-popover [data-testid-attachment]')).toHaveCount(1);

  await page.locator('.bubble-popover .bp-save').click();
  await expect(page.locator('[data-testid-attachment]')).not.toHaveCount(0);

  // ON/OFF: 표식·목록만 숨고 데이터는 남는다.
  const before = await page.evaluate(() => window.__shell_state__.bubbles.length);
  await tid(page, 'bubble-toggle').click();
  await expect(tid(page, 'bubble-toggle')).toHaveText('말풍선 꺼짐');
  await expect(page.locator('[data-testid-attachment]')).toHaveCount(0);
  expect(await page.evaluate(() => window.__shell_state__.bubbles.length)).toBe(before);
  await shot(page, 'after-bubbles-off');
  await tid(page, 'bubble-toggle').click();
  await expect(page.locator('[data-testid-attachment]')).not.toHaveCount(0);

  const sent = page.waitForResponse((r) => r.url().endsWith('/sim/inbox') && r.request().method() === 'POST');
  await page.evaluate(() => window.sendToOke());
  const reply = await (await sent).json();
  expect(reply.ok).toBe(true);
  expect(Object.values(reply.bubble_ids)).toHaveLength(1);
  await expect(page.getByText(/오케 작업 중/).first()).toBeVisible();
  await expect(page.locator('body')).not.toContainText(/예상 시간|분 뒤|약 \d+분/);
  await shot(page, 'after-sent-working');

  await page.reload();
  await tid(page, 'sent-bubbles-open').click();
  const item = tid(page, 'sent-bubble').filter({ hasText: '첨부 시험' }).first();
  await expect(item.locator('img')).toBeVisible();
  expect(await item.locator('img').evaluate((i) => i.naturalWidth)).toBe(10);
  await shot(page, 'after-sent-bubbles');
  await item.locator('.att-open').click();
  await expect(tid(page, 'zoom').locator('img')).toBeVisible();
});
