// sim/core/shell/__tests__/shell.m0-1130-ai.e2e.spec.mjs
// M0-1130-AI — 첫 시제품 P-1130-1718 설계심 탑재 · overlay 통합 · 시계 빨리 감기.
//   사전: node sim/core/build/assemble.mjs apps/meros-pos-cd  (기본 빌드)
//         node sim/core/build/assemble.mjs apps/meros-pos-cd --proposal P-1130-1718 \
//           --pos-dist ~/curiocity-live/proposals/P-1130-1718/pos \
//           --cd-dist  ~/curiocity-live/proposals/P-1130-1718/cd \
//           --server-patch sim/apps/meros-pos-cd/proposals/P-1130-1718/server/routes-overlay.js
//         node sim/core/build/serve.mjs &   (포트 8095)

import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const SCREENSHOT_DIR = process.env.SIM_SCREENSHOT_DIR
  ?? path.resolve(process.env.HOME ?? '', '.hub-runner/reports/m0/M0-1130-AI');

test.beforeAll(() => { fs.mkdirSync(SCREENSHOT_DIR, { recursive: true }); });

async function waitShellReady(page) {
  await expect(page.locator('#root header.hdr')).toBeVisible();
  await page.waitForFunction(() => window.__shell_state__?.config != null, null, { timeout: 15_000 });
  await page.waitForFunction(() => Array.isArray(window.__shell_state__?.proposals), null, { timeout: 15_000 });
}

async function switchToProposalByKey(page) {
  // 키 1 → state.propVer=1 (첫 번째 제안 = P-1130-1718) 전환.
  // serve.mjs 의 sim-config 가 builds 있는 제안을 앞에 두므로 키 1 은 항상 탑재된 제안.
  await page.locator('#root').click({ position: { x: 10, y: 10 } });
  await page.keyboard.press('1');
  await page.waitForFunction(
    () => window.__shell_state__?.propVer === 1,
    null,
    { timeout: 5_000 },
  );
}

test.describe('M0-1130-AI — 첫 시제품 설계심 탑재', () => {
  test('(AI-1) 키 1 → 띠 "제안 P-1130-1718 보는 중" + 서버 overlay 로딩됨', async ({ page }) => {
    await page.goto('/');
    await waitShellReady(page);

    // 제안 목록에 P-1130-1718 이 있어야 하고, serverOverlay=true 여야 한다
    const propData = await page.evaluate(() => window.__shell_state__.proposals.find(p => p.id === 'P-1130-1718') ?? null);
    expect(propData, 'P-1130-1718 제안 노출').not.toBeNull();
    expect(propData.builds?.pos).toBeTruthy();
    expect(propData.builds?.cd).toBeTruthy();
    expect(propData.data?.serverOverlay, 'serverOverlay 플래그').toBe(true);

    await switchToProposalByKey(page);

    const banner = page.locator('[data-testid-banner="prop-banner"]');
    await expect(banner, '제안 띠 노출').toBeVisible();
    await expect(banner).toContainText('제안 P-1130-1718 보는 중');
    await expect(banner).toContainText('번호 입력 새 규칙');
    await expect(banner.locator('[data-testid-overlay="server-overlay-on"]'), 'overlay 배지').toBeVisible();

    // 시계 빨리 감기 버튼 2개
    await expect(banner.locator('[data-testid-clock-ff="10"]')).toBeVisible();
    await expect(banner.locator('[data-testid-clock-ff="30"]')).toBeVisible();

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'ai-1-prop-banner.png'), fullPage: true });
  });

  test('(AI-2) /sim/prop-version 와 /sim/clock HTTP 엔드포인트 존재', async ({ page }) => {
    // 가짜 서버에 직접 요청을 보내 overlay 통합 라인을 확인.
    const clockBefore = await page.request.get('http://127.0.0.1:8095/sim/clock');
    expect(clockBefore.status()).toBe(200);
    const jb = await clockBefore.json();
    expect(jb.now, 'clock.now ISO').toMatch(/\d{4}-\d{2}-\d{2}T/);

    // base → overlay 전환
    const switchOn = await page.request.post('http://127.0.0.1:8095/sim/prop-version', {
      data: { propId: 'P-1130-1718' },
    });
    expect(switchOn.status()).toBe(200);
    expect((await switchOn.json()).propId).toBe('P-1130-1718');

    // overlay → base 복귀
    const switchOff = await page.request.post('http://127.0.0.1:8095/sim/prop-version', {
      data: { propId: null },
    });
    expect(switchOff.status()).toBe(200);
    expect((await switchOff.json()).propId).toBeNull();

    // 시계 +10s advance 가 실제로 반영
    const clockAdvance = await page.request.post('http://127.0.0.1:8095/sim/clock', {
      data: { ms: 10_000 },
    });
    expect(clockAdvance.status()).toBe(200);
    const after = await page.request.get('http://127.0.0.1:8095/sim/clock');
    const nowAfter = new Date((await after.json()).now).getTime();
    const nowBefore = new Date(jb.now).getTime();
    expect(nowAfter - nowBefore).toBeGreaterThanOrEqual(10_000);
  });

  test('(AI-3) overlay 서버 라인: PATCH .../snapshots/:id 이 last_digit_at 세팅 → GET active 30s 뒤 skipped', async ({ page }) => {
    // 전제: 가짜 서버가 overlay 로 켜져 있어야 R-B 가 돈다.
    await page.request.post('http://127.0.0.1:8095/sim/prop-version', { data: { propId: 'P-1130-1718' } });

    // seed snapshot 하나 주입 (가짜 서버 state 직접 세팅)
    const START_SNAP = {
      id: 'snap_ai3',
      register_session_id: 'sim-register-session-001',
      snapshot_state: 'paid',
      paid_at: new Date().toISOString(),
      link_open_until: new Date(Date.now() + 60 * 60_000).toISOString(),
      items: [{ id: 'i1', title: 'A', quantity: 1, unit_price: 50_000 }],
      grand_total: 50_000,
      customer_flow_state: 'entering',
      phone_entry_state: 'waiting',
      phone_partial: null,
      last_digit_at: null,
      skipped_at: null,
      cd_release_requested_at: null,
      cd_released_at: null,
      pos_screen: 'paid',
      updated_at: new Date().toISOString(),
    };
    const stateBefore = await (await page.request.get('http://127.0.0.1:8095/sim/server-state')).json();
    stateBefore.snapshots = [START_SNAP];
    stateBefore.display_config = { ...(stateBefore.display_config ?? {}), handover_wait_sec: 30, keypad_timeout_sec: 30 };
    await page.request.post('http://127.0.0.1:8095/sim/server-state', { data: { state: stateBefore } });

    // phone_partial 입력 → last_digit_at 세팅
    const patchRes = await page.request.patch('http://127.0.0.1:8095/customer-display/snapshots/snap_ai3', {
      data: { phone_partial: '0813' },
      headers: { 'X-Device-Token': 'sim-device-token-fixed' },
    });
    expect(patchRes.status()).toBe(200);
    const sPatch = await (await page.request.get('http://127.0.0.1:8095/sim/server-state')).json();
    expect(sPatch.snapshots[0].last_digit_at, 'overlay 가 last_digit_at 세팅').toBeTruthy();

    // 30s 빨리 감기
    await page.request.post('http://127.0.0.1:8095/sim/clock', { data: { ms: 30_000 } });

    // GET active 폴링 → applyPhoneTimeouts 로 skipped_at + flow=skipped
    const poll = await page.request.get('http://127.0.0.1:8095/customer-display/snapshots/active', {
      headers: { 'X-Device-Token': 'sim-device-token-fixed' },
    });
    expect(poll.status()).toBe(200);
    const sPoll = await (await page.request.get('http://127.0.0.1:8095/sim/server-state')).json();
    expect(sPoll.snapshots[0].skipped_at, 'R-B skipped_at').toBeTruthy();
    expect(sPoll.snapshots[0].customer_flow_state, 'R-B flow=skipped').toBe('skipped');

    // base 로 복귀
    await page.request.post('http://127.0.0.1:8095/sim/prop-version', { data: { propId: null } });
  });

  test('(AI-4) 키 0 → 띠 사라짐 · base 로 복귀', async ({ page }) => {
    await page.goto('/');
    await waitShellReady(page);
    await switchToProposalByKey(page);

    await expect(page.locator('[data-testid-banner="prop-banner"]')).toBeVisible();

    await page.locator('#root').click({ position: { x: 10, y: 10 } });
    await page.keyboard.press('0');
    await page.waitForFunction(() => window.__shell_state__?.propVer === 0, null, { timeout: 5_000 });

    await expect(page.locator('[data-testid-banner="prop-banner"]')).toHaveCount(0);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'ai-4-key-0-revert.png'), fullPage: true });
  });
});
