// M3-1217-B · 설계심 2단계 일감 A — 왼쪽 사이드바 ([≡] · ⌘\ · 기억 · 밀어내기) · 경로 목록 · 보낸 말풍선 칸 · 오른쪽 안내 칸 없애기.
// 계획서 docs/plans/sim-stage2-plan-20261217.md 8절 stage2-sidebar.e2e.spec.mjs
// 실행: npx playwright test -c scripts/__tests__/sim-flow2-sidebar (스스로 새 DB · 빈 채널로 한 벌 띄운다)
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const CHANNEL = process.env.SIM_CHANNEL_DIR, SHOTS = process.env.SHOT_DIR;
const git = (...a) => execFileSync('git', ['-c', 'user.name=oke', '-c', 'user.email=oke@test', ...a], { cwd: CHANNEL, stdio: 'pipe' }).toString().trim();
const tid = (page, name, value) => page.locator(value === undefined ? `[data-testid-${name}]` : `[data-testid-${name}="${value}"]`);
const at = (...p) => path.join(CHANNEL, ...p);
const shot = (page, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png` }) : null);
const put = (rel, data) => { fs.mkdirSync(path.dirname(at(rel)), { recursive: true }); fs.writeFileSync(at(rel), typeof data === 'string' ? data : JSON.stringify(data)); };
const TRACE = [{ n: 1, app: 'pos', screen: 'sell', testid: 'x', label: 'Croissant' }, { n: 2, app: 'pos', screen: 'cart', testid: 'cart-pay', label: 'Checkout' }].map((s) => JSON.stringify(s) + '\n').join('');
// 방금 보낸 것 — 감시 장치가 생기기 전 날짜면 '진행 중' 이 아니라 '이전 기록' 으로 접힌다 (M2-1218-E).
const BUB = { id: 'BB-20261217-0254-0001', at: new Date(Date.now() - 60_000).toISOString(), step: 2, kind: 'wrong', text: '포인트가 안 나와', expected: 'Rp 2.800', targets: [{ app: 'pos', testid: 'cart-pay' }] };

test.beforeAll(() => { if (!CHANNEL || /curiocity-live|projects\/curiocity-sim-channel/.test(CHANNEL)) throw new Error('SIM_CHANNEL_DIR = 시험 채널 clone 이 필요합니다'); });
test.beforeEach(async ({ page }) => {
  for (const d of ['paths', 'fails', 'bubbles', 'acks', 'replies', 'verdicts', 'cancels']) fs.rmSync(at(d), { recursive: true, force: true });
  put('fails/FC-sent/case.json', { id: 'FC-sent', status: 'failed', state: 'sent', at: BUB.at, flow: '판매 → 장바구니', step_count: 2, bubbles: [BUB] });
  put('fails/FC-sent/trace.jsonl', TRACE);
  put(`bubbles/${BUB.id}.json`, BUB);
  for (const id of ['P-one', 'P-two']) {
    put(`paths/${id}/path.json`, { id, status: 'approved', approved_at: '2026-12-13T02:00:00Z', name: id, flow: id === 'P-one' ? '판매 → 현금' : '판매 → QR', step_count: 2, bubble_ids: [] });
    put(`paths/${id}/trace.jsonl`, TRACE);
    put(`paths/${id}/expected.json`, { version: 1, steps: [] });
  }
  git('add', '-A');
  git('commit', '-q', '--allow-empty', '-m', 'seed');
  git('push', '-q', 'origin', 'HEAD');
  await page.goto('/');
  await page.evaluate(() => localStorage.removeItem('sim.sidebar.open'));
  await page.reload();
  await expect(page.locator('iframe').first()).toBeVisible();
});

const sidebar = (page) => tid(page, 'sidebar');
const toggle = (page) => tid(page, 'sidebar-toggle');
// 두 앱 화면(iframe 을 담은 프레임) 이 차지한 폭 합 · 본문 폭(화면 줄 .stage-row = 본문에서 [≡] 비킴 · 여백을 뺀 폭)
const widths = (page) => page.evaluate(() => {
  const frames = [...document.querySelectorAll('section.frame:not(.frame-off)')].map((s) => s.getBoundingClientRect().width);
  return { frames: frames.reduce((a, b) => a + b, 0), n: frames.length, main: document.querySelector('.stage-row').getBoundingClientRect().width, all: document.querySelector('[data-testid-sim-main]').getBoundingClientRect().width };
});

test('[≡] 로 닫고 열기 · 새로고침 뒤 기억 · ⌘\\ · Ctrl+\\ 토글 · 밀어내기', async ({ page }) => {
  await expect(sidebar(page)).toHaveAttribute('aria-expanded', 'true'); // 1440 = 기본 열림
  await expect(toggle(page)).toBeVisible();
  const openBox = await toggle(page).boundingBox();
  const mainLeftOpen = await tid(page, 'sim-main').evaluate((e) => e.getBoundingClientRect().left);
  expect(mainLeftOpen).toBeGreaterThanOrEqual(250); // 밀어내기 — 본문이 사이드바 오른쪽에서 시작
  await shot(page, 'impl-open-1440');

  await toggle(page).click();
  await expect(sidebar(page)).toHaveAttribute('aria-expanded', 'false');
  expect(await page.evaluate(() => localStorage.getItem('sim.sidebar.open'))).toBe('0');
  const closedBox = await toggle(page).boundingBox();
  expect(Math.abs(closedBox.x - openBox.x)).toBeLessThan(2); // 닫혀도 같은 자리
  expect(Math.abs(closedBox.y - openBox.y)).toBeLessThan(2);
  await expect.poll(() => tid(page, 'sim-main').evaluate((e) => e.getBoundingClientRect().left)).toBeLessThan(60);

  await page.reload();
  await expect(sidebar(page)).toHaveAttribute('aria-expanded', 'false');

  await page.locator('body').click({ position: { x: 700, y: 5 } }).catch(() => {});
  await page.keyboard.press('Meta+Backslash');
  await expect(sidebar(page)).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Control+Backslash');
  await expect(sidebar(page)).toHaveAttribute('aria-expanded', 'false');
});

test('닫힘 때 두 화면이 본문 폭을 다 쓴다 · 아무것도 안 골랐을 때 오른쪽 말풍선 칸은 폭 0', async ({ page }) => {
  await toggle(page).click();
  await expect(sidebar(page)).toHaveAttribute('aria-expanded', 'false');
  const panelW = await page.evaluate(() => {
    const el = document.querySelector('aside.bubble-panel');
    return el ? el.getBoundingClientRect().width : 0;
  });
  expect(panelW).toBe(0);
  await expect.poll(async () => { const w = await widths(page); return w.frames - (w.main - 40); }).toBeGreaterThanOrEqual(0);
  const w = await widths(page);
  expect(w.n).toBeGreaterThanOrEqual(2);
  expect(w.main).toBeGreaterThanOrEqual(w.all - 80); // 본문에서 화면 줄이 빼앗기는 폭 = [≡] 비킴 + 여백뿐 (오른쪽 칸 없음)
  await shot(page, 'impl-closed-1440');
});

test('창이 1280 보다 좁으면 처음엔 닫힘 (기억 없을 때)', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.evaluate(() => localStorage.removeItem('sim.sidebar.open'));
  await page.reload();
  await expect(sidebar(page)).toHaveAttribute('aria-expanded', 'false');
  await shot(page, 'impl-closed-1024');
  await toggle(page).click();
  await expect(sidebar(page)).toHaveAttribute('aria-expanded', 'true');
  await shot(page, 'impl-open-1024');
});

test('사이드바 경로 목록: 상태별 개수 · 길 하나를 열면 모달과 같은 자세히', async ({ page }) => {
  const sec = tid(page, 'sidebar-section', 'paths');
  await expect(sec).toBeVisible();
  await expect(tid(page, 'sb-fold', 'paths')).toHaveAttribute('aria-expanded', 'false'); // M1-1217-AD: 기억이 없으면 경로 목록은 접힘
  await tid(page, 'sb-fold', 'paths').click();
  await expect(tid(page, 'sb-path-count', 'approved')).toHaveText(/통과 확정 2/);
  await expect(tid(page, 'sb-path-count', 'sent')).toHaveText(/보냄 1/);
  await expect(sec.locator('[data-testid-sb-path-row]')).toHaveCount(3);
  await sec.locator('[data-testid-sb-path-row="FC-sent"]').click();
  await expect(tid(page, 'path-list')).toBeVisible(); // 모달이 그 길의 자세히를 연다
  await expect(tid(page, 'path-detail')).toContainText('포인트가 안 나와');
  await expect(tid(page, 'path-tab', 'failed')).toHaveAttribute('aria-selected', 'true');
  const fromSidebar = await tid(page, 'path-detail').innerText();
  await page.keyboard.press('Escape');
  await expect(tid(page, 'path-list')).toHaveCount(0);
  // 머리줄 모달로 같은 길을 연 결과와 같다
  await tid(page, 'path-list-open').click();
  await tid(page, 'path-tab', 'failed').click();
  await tid(page, 'path-list').locator('[data-testid-path-row="FC-sent"]').click();
  await expect(tid(page, 'path-detail')).toContainText('포인트가 안 나와');
  expect(await tid(page, 'path-detail').innerText()).toBe(fromSidebar);
});

test('사이드바 진행 중 칸(답 안 온 보낸 말풍선) · 제안 · 맨 아래 접수 상태 줄', async ({ page }) => {
  const sec = tid(page, 'sidebar-section', 'active');
  await expect(sec.locator(`[data-testid-sb-active-row="${BUB.id}"]`)).toContainText('포인트가 안 나와');
  await expect(tid(page, 'sidebar-section', 'proposals')).toBeVisible();
  await expect(tid(page, 'sidebar-section', 'intake')).toBeVisible();
  expect(await page.evaluate(() => typeof window.sidebarSection)).toBe('function');
  // 등록 함수로 칸을 더하면 그 자리에 그려진다
  await page.evaluate(() => window.sidebarSection('intake', () => { const d = document.createElement('div'); d.setAttribute('data-testid-intake-probe', '1'); d.textContent = '감시 장치 · 시험'; return d; }));
  await expect(tid(page, 'sidebar-section', 'intake').locator('[data-testid-intake-probe]')).toHaveText('감시 장치 · 시험');
});

// ── M3-1217-G (#322 리뷰 B1 · N1 · N2) — 두 화면이 본문 폭 안에 들어온다
// 가로 넘침 = 문서가 창보다 넓은 몫 · 프레임이 .frames 칸 오른쪽을 넘는 몫 (px, 0 이어야 한다)
// M2-1217-AC (#325 리뷰 nit 2): 예전 "말풍선 칸 왼쪽을 넘는 몫(intoPanel)" 은 뺐다 — 말풍선 칸이 떠 있는 팝업(position:fixed)이 된 뒤로
// 흐름 안 칸이 없어 늘 0(건너뜀)이었다. 대신 아래 시험이 "팝업이 두 화면 폭 · 자리를 바꾸지 않고 사이드바를 덮지 않음" 을 직접 잰다.
const overflow = (page) => page.evaluate(() => {
  const frames = document.querySelector('.frames').getBoundingClientRect();
  const secs = [...document.querySelectorAll('.frames > section.frame')].map((s) => s.getBoundingClientRect());
  const right = Math.max(...secs.map((r) => r.right));
  return {
    page: document.documentElement.scrollWidth - window.innerWidth,
    framesRight: Math.max(0, Math.round(frames.right - window.innerWidth)),
    inFrames: Math.max(0, Math.round(right - frames.right)),
  };
});
const NONE = { page: 0, framesRight: 0, inFrames: 0 };

for (const width of [1024, 1440]) {
  test(`${width} · 사이드바 열림 · 닫힘 모두 가로 넘침 0`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.reload();
    await expect(page.locator('iframe').first()).toBeVisible();
    for (const open of [true, false, true]) {
      if ((await sidebar(page).getAttribute('aria-expanded')) !== String(open)) await toggle(page).click();
      await expect(sidebar(page)).toHaveAttribute('aria-expanded', String(open));
      await expect.poll(() => overflow(page), { message: `${width} · ${open ? '열림' : '닫힘'}` }).toEqual(NONE);
      // 머리줄은 한 줄 — 접혔다 펴졌다 하면 그 밑 앱 화면이 위아래로 밀린다 (sim-flow2-reply "앱 화면이 밀리지 않는다")
      expect(await page.locator('.hdr').evaluate((e) => e.getBoundingClientRect().height)).toBeLessThan(50);
    }
  });
}

// M2-1217-AC (#325 리뷰 nit 2): 예전 "두 화면이 말풍선 칸 왼쪽에서 멈춘다" 는 흐름 안 말풍선 칸을 재던 시험이라 팝업이 된 뒤 늘 건너뛰었다.
// 지금 화면에 맞게 — 사이드바가 열린 채 대상을 고르면 팝업은 떠 있고(position:fixed) · 두 화면 폭 · 화면 줄 자리는 그대로 ·
// 팝업은 사이드바 오른쪽에 뜬다(사이드바 줄을 덮지 않음) · 팝업 자리를 누르면 팝업이 눌린다(앱 화면이 위에 있지 않다).
// (사이드바 열림/닫힘 × 1024/1440 "밀지 않음" 은 sim-flow2-popover 가 보고, 여기서는 사이드바와의 관계만 본다.)
const frameLayout = (page) => page.evaluate(() => {
  const row = document.querySelector('.stage-row').getBoundingClientRect();
  const frames = [...document.querySelectorAll('section.frame:not(.frame-off)')].map((s) => { const r = s.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.width)]; });
  return { top: Math.round(row.top), left: Math.round(row.left), width: Math.round(row.width), frames };
});

test('1440 · 열림 · Shift+클릭으로 대상을 고르면 팝업은 떠 있고 두 화면 폭 · 자리 그대로 · 사이드바를 덮지 않는다', async ({ page }) => {
  const card = page.frameLocator('#frame-pos').locator('[data-testid^="product-handle_"][data-testid$="_card"]').first();
  await card.waitFor({ timeout: 45_000 });
  await expect(sidebar(page)).toHaveAttribute('aria-expanded', 'true');
  await page.waitForTimeout(400);
  const before = await frameLayout(page);
  await card.click({ modifiers: ['Shift'] });
  await expect(tid(page, 'bubble-target')).toBeVisible();
  const pop = tid(page, 'bubble-popover');
  await expect(pop).toBeVisible();
  expect(await pop.evaluate((e) => getComputedStyle(e).position)).toBe('fixed');
  await expect.poll(() => overflow(page)).toEqual(NONE);
  expect(await frameLayout(page), '두 화면 폭 · 자리 그대로').toEqual(before);
  const [pb, sb] = await Promise.all([pop.boundingBox(), sidebar(page).boundingBox()]);
  expect(pb.x, '팝업은 사이드바 오른쪽').toBeGreaterThanOrEqual(sb.x + sb.width - 1);
  // 팝업 왼쪽 끝 바로 안쪽을 누르면 팝업이 눌린다 (손님 화면이 위에 있지 않다)
  const hit = await page.evaluate(() => {
    const r = document.querySelector('[data-testid-bubble-popover]').getBoundingClientRect();
    return document.elementFromPoint(r.left + 4, r.top + Math.min(60, r.height / 2))?.closest('[data-testid-bubble-popover]') != null;
  });
  expect(hit).toBe(true);
  await shot(page, 'open-1440-target');
});
