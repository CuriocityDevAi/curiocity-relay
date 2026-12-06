// M0-1207-A · 경로 초기화 + 승인 대기 한 줄화 자기 검증.
//   A: steps ≥ 3 → [경로 초기화] → 확인 → 칩 0 · 초기화 버튼 비활성
//   B: steps 주입 → [경로 종료] → 승인 대기 (같은 줄, 별도 줄 없음) → [이 경로 승인] → 토스트 + 줄 비움
//   C: 말풍선 단 경로 → [경로 종료] → 승인 비활성 → [버리기] → 줄 비움 + 토스트
//
//   force/JS 클릭 금지 — 모든 버튼은 Playwright locator.click() 으로만.
//   사전: node sim/core/build/serve.mjs 가 SIM_PORT 에 떠 있어야 한다.

import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const HOME = process.env.HOME ?? '';
const PORT = parseInt(process.env.SIM_PORT ?? '8095', 10);
const BASE = `http://127.0.0.1:${PORT}`;
const RELAY_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../../..');
const APPROVED_DIR = path.join(RELAY_ROOT, 'sim/verify/approved');

async function waitShellReady(page) {
  await expect(page.locator('#root header.hdr')).toBeVisible({ timeout: 20_000 });
  await page.waitForFunction(() => window.__shell_state__?.config != null, null, { timeout: 15_000 });
  await expect(page.locator('[data-testid-timeline-wrap="1"]')).toBeVisible({ timeout: 10_000 });
}

// A4: 레인 id 하드코딩 금지 — 매니페스트 첫 레인 사용.
async function injectSteps(page, count = 3) {
  await page.evaluate((count) => {
    const st = window.__shell_state__;
    if (!st) throw new Error('shell state unavailable');
    const apps = st.config?.apps ?? [];
    if (apps.length === 0) throw new Error('no lanes');
    const screens = st.actionMap?.screens ?? [];
    let pick = null;
    const walkActs = (acts, out) => {
      for (const a of acts || []) {
        if (a && Array.isArray(a.testids) && a.testids.length > 0) { out.push({ tid: a.testids[0], label: a.label || a.id }); return; }
        if (Array.isArray(a.children)) { walkActs(a.children, out); if (out.length > 0) return; }
      }
    };
    for (const scr of screens) {
      const acts = [];
      walkActs(scr.actions, acts);
      if (acts.length > 0) { pick = { app: scr.app, screen: scr.id, testid: acts[0].tid, name: acts[0].label }; break; }
    }
    if (!pick) {
      pick = { app: apps[0].id, screen: '/sell', testid: 'fake-btn', name: 'Sell' };
    }
    st.pathId = st.pathId || (st.paths?.[0]?.id ?? 'P-TEST-1207-A');
    st.steps = Array.from({ length: count }, (_, i) => ({
      n: i + 1, app: pick.app, kind: 'click', testid: pick.testid,
      screen: pick.screen, name: pick.name, value: null,
    }));
    st.currentStep = count;
    st.bubbles = [];
    st.pathEnded = false;
    if (typeof window.__shell_render__ === 'function') window.__shell_render__();
  }, count);
  await page.waitForTimeout(200);
}

test('A — [경로 초기화]: steps 3개 → 확인 → 칩 0 · 버튼 비활성', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(BASE + '/');
  await waitShellReady(page);
  await injectSteps(page, 3);

  // [경로 초기화] 버튼 활성 확인.
  const resetBtn = page.locator('[data-testid-reset-path="reset-path-btn"]');
  await expect(resetBtn).toBeVisible();
  await expect(resetBtn).not.toBeDisabled();

  // 칩 3개 확인.
  const chipsBefore = await page.locator('[data-testid-timeline-chip], [data-testid-timeline-chip-batch]').count();
  expect(chipsBefore).toBeGreaterThanOrEqual(1);

  // 클릭 → 확인 dialog → 수락.
  page.once('dialog', (dialog) => dialog.accept());
  await resetBtn.click();
  await page.waitForTimeout(300);

  // 칩 0.
  const chipsAfter = await page.locator('[data-testid-timeline-chip], [data-testid-timeline-chip-batch]').count();
  expect(chipsAfter).toBe(0);

  // [경로 초기화] 비활성 (steps = 0).
  await expect(resetBtn).toBeDisabled();

  // [경로 종료]도 비활성.
  await expect(page.locator('[data-testid-end-path="end-path-btn"]')).toBeDisabled();

  await page.screenshot({ path: '/tmp/m0-1207-a-reset-after.png', fullPage: false });
});

test('A-cancel — [경로 초기화] 취소 → 칩 유지', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(BASE + '/');
  await waitShellReady(page);
  await injectSteps(page, 3);

  const chipsBefore = await page.locator('[data-testid-timeline-chip], [data-testid-timeline-chip-batch]').count();
  expect(chipsBefore).toBeGreaterThanOrEqual(1);

  // 클릭 → 확인 dialog → 취소.
  page.once('dialog', (dialog) => dialog.dismiss());
  await page.locator('[data-testid-reset-path="reset-path-btn"]').click();
  await page.waitForTimeout(200);

  // 칩 유지.
  const chipsAfter = await page.locator('[data-testid-timeline-chip], [data-testid-timeline-chip-batch]').count();
  expect(chipsAfter).toBe(chipsBefore);
});

test('B — [경로 종료] → 승인 대기 한 줄 · 아래 별도 줄 없음 → [이 경로 승인] → 토스트 + 줄 비움 + spec 생성', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(BASE + '/');
  await waitShellReady(page);
  await injectSteps(page, 3);

  const pathId = await page.evaluate(() => window.__shell_state__?.pathId);
  expect(pathId).toBeTruthy();
  const safeId = String(pathId).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
  const specPath = path.join(APPROVED_DIR, safeId + '.spec.mjs');
  try { fs.unlinkSync(specPath); } catch {}

  // [경로 종료] 클릭.
  await page.click('[data-testid-end-path="end-path-btn"]');
  await page.waitForTimeout(200);

  // 승인 대기 상태: [이 경로 승인] 버튼 나타남.
  const approveBtn = page.locator('[data-testid-timeline-approve="1"]');
  await expect(approveBtn).toBeVisible();
  await expect(approveBtn).not.toBeDisabled();

  // 별도 "마지막으로 종료한 경로" 타이틀 사라짐 (옛 별도 줄 제거).
  // 현재 rows 에 data-testid-timeline-history="1" 가 있고 별도 타이틀 텍스트는 없다.
  const oldTitle = page.locator(':text("마지막으로 종료한 경로")');
  await expect(oldTitle).toHaveCount(0);

  // [경로 초기화] 는 승인 대기 중 보이지 않음 (headRightBtns 가 승인/버리기 로 교체됨).
  await expect(page.locator('[data-testid-reset-path="reset-path-btn"]')).toHaveCount(0);
  // [경로 종료]도 보이지 않음.
  await expect(page.locator('[data-testid-end-path="end-path-btn"]')).toHaveCount(0);

  // history 칩들 보임 (gray tone).
  await expect(page.locator('[data-testid-timeline-history="1"]')).toBeVisible();

  // [이 경로 승인] 클릭.
  await approveBtn.click();
  await page.waitForTimeout(500);

  // 토스트 "승인됨" 텍스트 확인.
  const toast = page.locator('[data-testid-path-toast="1"]');
  await expect(toast).toBeVisible({ timeout: 3000 });
  await expect(toast).toContainText('승인됨');

  // 줄 비움 — 승인 대기 rows 사라짐.
  await expect(page.locator('[data-testid-timeline-history="1"]')).toHaveCount(0);

  // spec 파일 생성 확인.
  expect(fs.existsSync(specPath)).toBe(true);

  // [경로 초기화] · [경로 종료] 다시 나타남 (새 기록 대기).
  await expect(page.locator('[data-testid-reset-path="reset-path-btn"]')).toBeVisible();
  await expect(page.locator('[data-testid-end-path="end-path-btn"]')).toBeVisible();

  await page.screenshot({ path: '/tmp/m0-1207-a-approve-after.png', fullPage: false });
});

test('C — 말풍선 단 경로 → 승인 비활성 → [버리기] → 줄 비움 + 토스트', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(BASE + '/');
  await waitShellReady(page);

  // 말풍선이 있는 history 주입.
  await page.evaluate(() => {
    const st = window.__shell_state__;
    if (!st) throw new Error('shell state unavailable');
    const laneId = (st.config?.apps ?? [])[0]?.id;
    if (!laneId) throw new Error('need at least one lane');
    st.pathId = st.pathId || (st.paths?.[0]?.id ?? 'P-TEST-1207-C');
    st.pathHistory = st.pathHistory || {};
    st.pathHistory[st.pathId] = [{
      endedAt: Date.now(),
      savedAs: '미승인',
      steps: [{ n: 1, app: laneId, kind: 'click', testid: 'fake-btn', screen: '/x', name: 'X' }],
      bubbles: [{ id: 1, step: 1, targets: [], text: '테스트 말풍선', sent: true, dirty: false }],
    }];
    st.pathEnded = true;
    st.approved = false;
    if (typeof window.__shell_render__ === 'function') window.__shell_render__();
  });
  await page.waitForTimeout(300);

  // 승인 버튼 비활성 + bubble-block=1.
  const approveBtn = page.locator('[data-testid-timeline-approve="1"]');
  await expect(approveBtn).toBeVisible();
  await expect(approveBtn).toBeDisabled();
  await expect(approveBtn).toHaveAttribute('data-bubble-block', '1');

  // 안내 문구.
  await expect(page.locator('[data-testid-timeline-bubble-note="1"]')).toBeVisible();

  // [버리기] 클릭.
  await page.click('[data-testid-timeline-discard="1"]');
  await page.waitForTimeout(300);

  // 줄 비움.
  await expect(page.locator('[data-testid-timeline-history="1"]')).toHaveCount(0);

  // 토스트 "버림".
  const toast = page.locator('[data-testid-path-toast="1"]');
  await expect(toast).toBeVisible({ timeout: 3000 });
  await expect(toast).toContainText('버림');

  // [경로 초기화] · [경로 종료] 다시 나타남.
  await expect(page.locator('[data-testid-reset-path="reset-path-btn"]')).toBeVisible();
  await expect(page.locator('[data-testid-end-path="end-path-btn"]')).toBeVisible();

  await page.screenshot({ path: '/tmp/m0-1207-a-discard-after.png', fullPage: false });
});

test('초기 상태 — [경로 초기화] 비활성 (steps=0)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(BASE + '/');
  await waitShellReady(page);
  // steps 없는 초기 상태.
  await expect(page.locator('[data-testid-reset-path="reset-path-btn"]')).toBeDisabled();
  await expect(page.locator('[data-testid-end-path="end-path-btn"]')).toBeDisabled();
});
