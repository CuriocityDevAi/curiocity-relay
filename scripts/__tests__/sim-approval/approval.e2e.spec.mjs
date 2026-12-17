// M3-1212-C — 승인 팝업은 예외만 묻는다 · 시험용 QR 로 결제 끝까지 · 말풍선 첨부/ON·OFF.
// 사전: 같은 storeport 에 설계심 2개 — SIM_PORT = 대역 켬 · SIM_OFF_PORT = SIM_QR_STANDIN=off (둘 다 Xendit 키 없음).
//   승인·보내기가 채널에 쓰므로 반드시 시험용 SIM_CHANNEL_REPO/DIR · SIM_STORE_DIR · SIM_INBOX 로 띄울 것.
//   채널은 매번 빈 저장소로 — 첫 승인(비교할 기준 없음)부터 검사한다.
// 실행: npx playwright test -c scripts/__tests__/sim-approval (스스로 새 DB 로 한 벌 띄운다) · 떠 있는 것에 돌리려면 SIM_PORT=<켬> SIM_OFF_PORT=<끔> npx playwright test -c scripts/__tests__/sim-approval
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
  await expect(tid(page, 'ap-backdrop')).toBeVisible();
  await expect(page.locator('.ap-loading')).toHaveCount(0);
}

async function approve(page) {
  const saved = page.waitForResponse((r) => r.url().endsWith('/sim/approvals') && r.request().method() === 'POST');
  await tid(page, 'ap-approve').click();
  expect((await (await saved).json()).ok).toBe(true);
  await expect(tid(page, 'ap-backdrop')).toHaveCount(0);
}

async function payByQris(page) {
  await open(page, ON);
  await toQris();
  await expect(cd.getByTestId('qris-amount')).toBeVisible();
  await page.waitForTimeout(3500);
  await pos.getByTestId('qris-simulate-btn').click();
  await expect(cd.getByTestId('payment-complete-method')).toContainText(/QRIS/);
}

// 앞 시험이 안 낸 QR 이 손님 화면에 남아 있으면 그 값까지 정답에 섞인다(검사 수가 걸을 때마다 달라진다) — 한 번 결제해 비운다.
async function clearLeftover(page) {
  await open(page, ON);
  if (await cd.getByTestId('qris-amount').isVisible()) { await payByQris(page); await page.waitForTimeout(3000); }
}

test('크루아상 → QRIS → 완료: 예외 0 · 첫 승인은 값을 펼쳐 확인 → 같은 경로 두 번째는 [전체 승인] 한 번', async ({ page }) => {
  test.setTimeout(180_000);
  await clearLeftover(page);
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

// 빠뜨린 것을 서버가 알아채면 그 이유가 팝업에 글로 보여야 한다.
test('빠뜨린 채 승인하면 팝업에 이유가 보인다 · 다 보내면 단계 수와 검사 수 · 확인하는 값이 줄면 한 번 묻는다', async ({ page }) => {
  test.setTimeout(180_000);
  await clearLeftover(page);
  await payByQris(page);
  await finishAndOpenPanel(page);
  await expect(tid(page, 'ap-ex')).toHaveCount(0);

  // 화면은 그대로 두고 보내는 내용만 바꾼다 — 답은 진짜 서버가 한다.
  let change = () => {};
  let sent, reply;
  await page.route('**/sim/approvals', async (route) => {
    sent = route.request().postDataJSON();
    change(sent);
    const res = await route.fetch({ postData: JSON.stringify(sent) });
    reply = { status: res.status(), ...(await res.json()) };
    await route.fulfill({ response: res });
  });
  const toast = tid(page, 'ap-toast');
  for (const [name, how, why] of [
    ['last-step', (b) => { b.trace.pop(); }, /^승인 실패: 대본을 만들 수 없어 저장하지 않았어요 — 정답 값이 걷지 않은 단계에 붙어 있음 — \d+단계$/],
    ['third-step', (b) => { b.trace.splice(2, 1); }, /^승인 실패: 대본을 만들 수 없어 저장하지 않았어요 — 걸은 순서가 끊김 — 3번째 줄이 4단계$/],
    ['no-answers', (b) => { delete b.expectedValues; }, /^승인 실패: 대본을 만들 수 없어 저장하지 않았어요 — 정답 값이 같이 오지 않음$/],
  ]) {
    change = how;
    await tid(page, 'ap-approve').click();
    await expect(toast, name).toHaveText(why);
    expect([reply.status, reply.ok]).toEqual([400, false]);
    await shot(page, 'reject-' + name);
  }

  // 200 인데 답이 깨졌으면 "승인됨"이 아니다.
  await page.route('**/sim/approvals', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":tr' }), { times: 1 });
  await tid(page, 'ap-approve').click();
  await expect(toast).toHaveText('승인 실패: 서버 답이 깨져서 저장됐는지 알 수 없어요');

  change = () => {};
  await tid(page, 'ap-approve').click();
  await expect(tid(page, 'path-toast')).toContainText(/^승인됨 · 대본 단계 \d+ · 검사 \d+개/);
  const count = (b) => b.expectedValues.steps.reduce((n, x) => n + x.values.length, 0);
  const steps = sent.trace.length, checks = count(sent);
  await expect(tid(page, 'path-toast')).toContainText(`대본 단계 ${steps} · 검사 ${checks}개`);
  await shot(page, 'approved-counts');

  // 같은 길을 다시 — 단계마다 하나만 남기고 정답 값이 빠지면 먼저 묻고, 한 번 더 누르면 저장한다.
  await payByQris(page);
  await finishAndOpenPanel(page);
  change = (b) => { for (const x of b.expectedValues.steps) x.values.length = 1; };
  await tid(page, 'ap-approve').click();
  await expect(toast).toHaveText(/^저번 승인보다 확인하는 값이 줄어요 \(\d+가지 → \d+가지\)\. 그래도 승인하려면 한 번 더 눌러 주세요$/);
  expect(reply).toMatchObject({ status: 409, ok: false });
  await shot(page, 'fewer-values');
  await tid(page, 'ap-approve').click();
  await expect(tid(page, 'path-toast')).toContainText(`대본 단계 ${steps} · 검사 ${count(sent)}개`);
  expect(count(sent)).toBeLessThan(checks);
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
  await expect(page.getByText(/접수 기다리는 중/).first()).toBeVisible(); // M0-1217-PA: 거짓 "오케 작업 중" 삭제 · intake 없으면 접수 기다리는 중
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
