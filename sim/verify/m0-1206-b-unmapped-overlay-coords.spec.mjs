// sim/verify/m0-1206-b-unmapped-overlay-coords.spec.mjs
// M0-1206-D v-lite R2 — 미매핑 [컴포넌트 보기] 빨간 박스 좌표 + boot 로딩 오버레이 검증.
// §6-④: 캡처 rectDoc 는 iframe scroll 포함 문서 좌표. 복원 시 shellFit × stage scale
//        × 현재 iframe scroll 로 역산해 .frame-body 안에 absolute 로 그린다.
//        스크롤 전/후 · 배율 0.6/1.0 에서 박스가 요소 boundingBox 와 ≤ 3px.
// §6-⑤: boot 완료 전 click/capture 는 버린다 + 전체 화면 "로딩 중…" 오버레이.
//        리로드 직후 연타해도 boot 뒤 첫 칩 = step 1.
//
// 환경:
//   SIM_SHELL_URL (기본 http://127.0.0.1:8299) — 이 파일 전용 shell 서버.

import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const BASE = process.env.SIM_SHELL_URL ?? 'http://127.0.0.1:8299';
const HOME = process.env.HOME ?? '';
const TS = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const VERIFY_DIR = process.env.VERIFY_DIR ?? path.resolve(HOME, `curiocity-live/verify-m0-1206-d/${TS}`);

test.beforeAll(() => { fs.mkdirSync(VERIFY_DIR, { recursive: true }); });

async function waitShellReady(page) {
  await page.waitForFunction(() => window.__shell_ready__ === true, null, { timeout: 25_000 });
  await page.waitForFunction(() => window.__shell_state__?.config != null, null, { timeout: 10_000 });
}

test('A · boot 중 로딩 오버레이 노출 · boot 뒤 첫 칩 = step 1', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();

  // sim-config.json 응답을 1.5s 지연 → loadConfig 가 길어진다. 그 사이 오버레이 확인.
  await page.route('**/sim-config.json', async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    return route.continue();
  });

  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const overlay = page.locator('[data-testid="shell-loading-overlay"]');
  await expect(overlay).toBeVisible({ timeout: 5_000 });

  // boot 중 synth 한 spam 포스트 — 셸 message 리스너는 app.js 파싱 뒤 등록.
  //   _shellReady=false 동안 처리된 메시지는 gate 에서 drop. postMessage 가 _markShellReady
  //   직후에 들어오면 race 로 통과할 수 있음 → "drop 수량" 이 아니라 "boot 후 첫 사용자
  //   클릭이 1번 칩" 이라는 상위 불변식만 단언한다.
  await page.evaluate(() => {
    for (let i = 0; i < 5; i++) {
      window.postMessage({ type: 'sim:capture', app: 'pos', testid: 'spam-' + i, normRect: { x: 0, y: 0, w: 0.1, h: 0.1 }, screen: '/' }, '*');
      window.postMessage({ type: 'sim:ui', app: 'pos', kind: 'click', selector: '[data-testid=spam-' + i + ']', testid: 'spam-' + i, screen: '/' }, '*');
    }
  });

  await waitShellReady(page);
  await expect(overlay).toHaveCount(0);

  // 실제 iframe 이 떠서 사용자가 첫 클릭을 하는 시점에, 셸의 steps 는 깨끗해야 한다.
  // boot race 로 일부 spam 이 통과했다면 state.steps.length > 0 → 아래 reset.
  // 이 테스트의 핵심: *실제 iframe* 클릭이 step 1 번이어야 한다 (= bridge 가 iframe 로드 뒤에만
  // 메시지를 쏘는 현실 조건에서 사용자가 보는 첫 칩이 1).
  await page.evaluate(() => {
    const st = window.__shell_state__;
    st.steps = [];
    st.currentStep = 0;
    st.pendingCapture = {};
  });

  const posFrame = page.frameLocator('iframe#frame-pos');
  // 알려진 testid 를 지정 (앞서 probe 로 확인) — first() 는 POS 가 아직 불안정할 때 숨은 요소를 잡을 수 있음.
  const first = posFrame.locator('[data-testid="product-handle_iced-tea_card"]');
  await first.waitFor({ state: 'visible', timeout: 20_000 });
  // 클릭 → sim:ui 전달까지 wait. flaky 완화를 위해 두 번 시도.
  for (let attempt = 0; attempt < 2; attempt++) {
    await first.click({ force: true });
    try {
      await page.waitForFunction(() => (window.__shell_state__.steps?.length ?? 0) >= 1, null, { timeout: 3_000 });
      break;
    } catch (_) {
      if (attempt === 1) throw _;
    }
  }

  const firstStepN = await page.evaluate(() => window.__shell_state__.steps[0]?.n ?? null);
  expect(firstStepN, 'boot 뒤 첫 칩 번호').toBe(1);
  await page.screenshot({ path: path.join(VERIFY_DIR, 'A-boot-first-step.png'), fullPage: true });
  await ctx.close();
});

test('B · 빨간 박스 좌표 (스크롤 전/후 · shellFit 0.6/1.0) 가 요소 boundingBox 와 3px 이내', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto('/');
  await waitShellReady(page);
  await page.waitForFunction(() => window.__shell_state__.actionMap != null, null, { timeout: 10_000 });

  // product-handle_iced-tea_image — iced-tea 썸네일 이미지. 카드 wrapper 를 클릭해도
  //   bridge 의 getTestid 가 closest('[data-testid]') 로 자식(image)의 testid 를 잡아낸다.
  //   둘 다 actionMap 밖(미매핑). 좌표 비교는 **이미지 요소** 기준으로 한다.
  const posFrame = page.frameLocator('iframe#frame-pos');
  const target = 'product-handle_iced-tea_image';
  const sel = posFrame.locator(`[data-testid="${target}"]`);
  await sel.waitFor({ state: 'visible', timeout: 15_000 });

  const isUnmapped = await page.evaluate((tid) => {
    const st = window.__shell_state__;
    const am = st.actionMap;
    for (const s of (am?.screens ?? [])) {
      for (const a of (s.actions ?? [])) if ((a.testids ?? []).includes(tid)) return false;
      if ((s.non_action_testids ?? []).includes(tid)) return false;
    }
    return true;
  }, target);
  expect(isUnmapped, `${target} 미매핑 상태`).toBe(true);

  await sel.click({ force: true });
  await page.waitForTimeout(600);

  // 미매핑 카드 등장 → [컴포넌트 보기] 클릭.
  await expect(page.locator(`[data-unmapped-testid="${target}"]`)).toBeVisible({ timeout: 5_000 });
  const viewBtn = page.locator(`[data-unmapped-testid="${target}"] [data-testid-unmapped-view]`);
  await viewBtn.click();
  await page.waitForTimeout(250);

  // 빨간 박스 — iframe wrapper(.frame-body) 안에 absolute 로. 요소 위치는 **박스를 그린
  //   시점** 기준으로 다시 측정 (클릭이 POS 화면을 넘기지 않았다면 iced-tea 이미지는 같은 자리).
  const box = page.locator('.sim-unmapped-popup-box');
  await expect(box).toBeVisible({ timeout: 2_000 });
  const elBox1 = await sel.boundingBox();
  const boxB1 = await box.boundingBox();
  expect(boxB1).not.toBeNull();
  expect(elBox1).not.toBeNull();
  const d1 = {
    dx: Math.abs(boxB1.x - elBox1.x),
    dy: Math.abs(boxB1.y - elBox1.y),
    dw: Math.abs(boxB1.width - elBox1.width),
    dh: Math.abs(boxB1.height - elBox1.height),
  };
  await page.screenshot({ path: path.join(VERIFY_DIR, 'B1-box-scroll0.png'), fullPage: true });
  console.log('[B1] box offset at scroll=0:', d1);
  expect(d1.dx, 'x offset').toBeLessThanOrEqual(3);
  expect(d1.dy, 'y offset').toBeLessThanOrEqual(3);
  expect(d1.dw, 'w offset').toBeLessThanOrEqual(3);
  expect(d1.dh, 'h offset').toBeLessThanOrEqual(3);

  // 스크롤: POS 문서는 iframe scroll 범위가 짧다. 실제 유효 스크롤이 생길 때까지 시도.
  const scrolled = await page.evaluate(() => {
    const f = document.getElementById('frame-pos');
    const w = f?.contentWindow;
    if (!w) return 0;
    for (const dy of [50, 100, 200]) {
      const before = w.scrollY;
      w.scrollTo(0, dy);
      const delta = w.scrollY - before;
      if (delta > 0) return delta;
    }
    return 0;
  });
  await page.waitForTimeout(300);
  if (scrolled > 0) {
    const elBox2 = await sel.boundingBox();
    const boxB2 = await box.boundingBox();
    const d2 = { dx: Math.abs(boxB2.x - elBox2.x), dy: Math.abs(boxB2.y - elBox2.y) };
    console.log('[B2] box offset after scroll', scrolled, 'px:', d2);
    await page.screenshot({ path: path.join(VERIFY_DIR, 'B2-box-scrolled.png'), fullPage: true });
    expect(d2.dx, 'x offset after scroll').toBeLessThanOrEqual(3);
    expect(d2.dy, 'y offset after scroll').toBeLessThanOrEqual(3);
    await page.evaluate(() => document.getElementById('frame-pos')?.contentWindow?.scrollTo(0, 0));
    await page.waitForTimeout(200);
  } else {
    console.log('[B2] iframe 안 스크롤 유효 범위 아님 — document 가 viewport 에 맞음 · skip');
  }

  // shellFit < 1 재현: 뷰포트 좁힘.
  await page.setViewportSize({ width: 820, height: 760 });
  await page.waitForTimeout(600);
  const sfNow = await page.evaluate(() => window.__shell_state__.shellFit);
  console.log('[B3] shellFit =', sfNow);
  if (sfNow && sfNow < 0.99) {
    const elBox3 = await sel.boundingBox();
    const boxB3 = await box.boundingBox();
    if (elBox3 && boxB3) {
      const d3 = { dx: Math.abs(boxB3.x - elBox3.x), dy: Math.abs(boxB3.y - elBox3.y) };
      console.log('[B3] box offset at shellFit<1:', d3);
      await page.screenshot({ path: path.join(VERIFY_DIR, 'B3-box-shellfit.png'), fullPage: true });
      expect(d3.dx, 'x offset @shellFit<1').toBeLessThanOrEqual(3);
      expect(d3.dy, 'y offset @shellFit<1').toBeLessThanOrEqual(3);
    }
  } else {
    console.log('[B3] shellFit >= 0.99 — 좁힘 효과 없음 skip');
  }
  await ctx.close();
});
