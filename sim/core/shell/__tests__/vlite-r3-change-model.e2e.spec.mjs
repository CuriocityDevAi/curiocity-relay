// M0-1206-H · 설계심 v-lite R3 · 승인 경로 + 변경 건 없음 자기 검증.
//   §[REQ 1] 승인 → scripts/sim-trace-to-playwright.mjs 가 sim/verify/approved/<path_id>.spec.mjs 생성
//   §[REQ 1] 전화번호 등 입력값 원문 대본·trace 어디에도 없음 (dummy 치환)
//   §[REQ 2] 말풍선 있는 경로의 승인 POST 는 서버가 거절
//   §[REQ 3·4] 변경 건 탭은 없어졌다 (M3-1214-D · D9) — 화면에도 서버 주소에도 없어야 한다.
//
//   사전: node sim/core/build/serve.mjs 가 8095 에 떠 있어야 한다.
//   A4: 어댑터 id · 레인 id 하드코딩 금지 — 전부 shell state · 디스크 스캔으로 발견.

import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const HOME = process.env.HOME ?? '';
const PORT = parseInt(process.env.SIM_PORT ?? '8095', 10);
const BASE = `http://127.0.0.1:${PORT}`;

const RELAY_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../../..');
const APPS_ROOT = path.join(RELAY_ROOT, 'sim/apps');

// 어댑터 디렉토리는 serve 가 고른 것과 같아야 — 사전순 첫 어댑터 (serve.mjs 의 firstAdapter 와 동일 로직).
function firstAdapterDir() {
  if (!fs.existsSync(APPS_ROOT)) throw new Error('sim/apps missing');
  for (const name of fs.readdirSync(APPS_ROOT).sort()) {
    const dir = path.join(APPS_ROOT, name);
    try { if (!fs.statSync(dir).isDirectory()) continue; } catch { continue; }
    if (fs.existsSync(path.join(dir, 'sim.config.json'))) return dir;
  }
  throw new Error('no adapter found');
}
const APP_DIR = firstAdapterDir();
const INBOX_DIR = process.env.SIM_INBOX ?? path.join(HOME, 'curiocity-live/sim-inbox');
const APPROVED_DIR = path.join(RELAY_ROOT, 'sim/verify/approved');

async function waitShellReady(page) {
  await expect(page.locator('#root header.hdr')).toBeVisible({ timeout: 20_000 });
  await page.waitForFunction(() => window.__shell_state__?.config != null, null, { timeout: 15_000 });
  await expect(page.locator('[data-testid-timeline-wrap="1"]')).toBeVisible({ timeout: 10_000 });
}

// 해피 패스 주입 — 액션 지도의 첫 화면(initial) 첫 액션 testid 를 뽑아 step 로 쓴다.
//   같은 testid 를 3 번 반복해서 "항상 재생 가능한" trace 를 만든다 (화면 전환이 꼬이지 않음).
//   #3 은 kind:'input' + value 로 scrub 검증 대상.
async function injectHappyPath(page, { withBubble = false, phoneValue = '81234567890' } = {}) {
  await page.evaluate(({ withBubble, phoneValue }) => {
    const st = window.__shell_state__;
    if (!st) throw new Error('shell state unavailable');
    const screens = st.actionMap?.screens ?? [];
    if (screens.length === 0) throw new Error('action map empty');
    // 첫 액션(testids[0]) 을 가진 첫 화면을 찾는다.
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
    if (!pick) throw new Error('no clickable action in map');
    // #1·2 는 click (실 재생), #3 은 click 이지만 value 에 전화번호 원문을 심어
    //   서버 scrub 이 trace.jsonl 에 원문을 남기지 않는지 검증한다 (kind='input' 은 아닌 click 이지만
    //   스크러버는 value 전역으로 숫자 → '0' 치환 · click 은 generator 쪽에서 value 를 출력하지 않음).
    st.steps = [
      { n: 1, app: pick.app, kind: 'click', testid: pick.testid, name: pick.name, screen: pick.screen, value: null },
      { n: 2, app: pick.app, kind: 'click', testid: pick.testid, name: pick.name, screen: pick.screen, value: null },
      { n: 3, app: pick.app, kind: 'click', testid: pick.testid, name: pick.name, screen: pick.screen, value: phoneValue },
    ];
    st.currentStep = st.steps.length;
    st.pathId = st.paths?.[0]?.id ?? 'test-path-1';
    if (withBubble) {
      st.bubbles = [{ id: 1, step: 2, text: 'ask', targets: [], sent: false, dirty: true }];
    } else {
      st.bubbles = [];
    }
    if (typeof window.__shell_render__ === 'function') window.__shell_render__();
  }, { withBubble, phoneValue });
}

async function endPathUi(page) {
  await page.click('[data-testid-end-path="end-path-btn"]');
  await page.waitForTimeout(200);
}
async function approvePathUi(page) {
  const btn = page.locator('[data-testid-timeline-approve="1"]');
  await expect(btn).toBeVisible();
  await btn.click();
  await page.waitForTimeout(400);
}

test('REQ-1 approval generates spec and scrubs phone', async ({ page }) => {
  const PHONE = '81234567890';
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(BASE + '/');
  await waitShellReady(page);
  await injectHappyPath(page, { phoneValue: PHONE });
  const pathId = await page.evaluate(() => window.__shell_state__?.pathId);
  expect(pathId).toBeTruthy();
  const safeId = String(pathId).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
  const specPath = path.join(APPROVED_DIR, safeId + '.spec.mjs');
  const tracePath = path.join(INBOX_DIR, safeId, 'trace.jsonl');
  const summaryPath = path.join(INBOX_DIR, safeId, 'summary.json');
  for (const f of [specPath, tracePath, summaryPath]) { try { fs.unlinkSync(f); } catch {} }
  await endPathUi(page);
  await approvePathUi(page);

  expect(fs.existsSync(specPath)).toBe(true);
  const spec = fs.readFileSync(specPath, 'utf8');
  expect(spec).toContain('path_id: ' + pathId);
  expect(spec).toContain('approved_at:');
  expect(spec).toContain('trace_source:');
  expect(spec.includes(PHONE)).toBe(false);
  expect(spec).toMatch(/\.click\(\{/);
  expect(fs.existsSync(tracePath)).toBe(true);
  const traceTxt = fs.readFileSync(tracePath, 'utf8');
  expect(traceTxt.includes(PHONE)).toBe(false);
  expect(fs.existsSync(summaryPath)).toBe(true);
  const summary = JSON.parse(fs.readFileSync(summaryPath, 'utf8'));
  expect(summary.path_id).toBe(pathId);
  expect(summary.step_count).toBeGreaterThanOrEqual(2);
});

test('REQ-1b generated spec passes syntax sanity (import + frameLocator)', async () => {
  const files = fs.existsSync(APPROVED_DIR) ? fs.readdirSync(APPROVED_DIR).filter(f => f.endsWith('.spec.mjs')) : [];
  expect(files.length).toBeGreaterThanOrEqual(1);
  for (const f of files) {
    const txt = fs.readFileSync(path.join(APPROVED_DIR, f), 'utf8');
    expect(txt).toContain("import { test, expect } from '@playwright/test'");
    expect(txt).toContain("frameLocator('iframe#frame-");
  }
});

test('REQ-2 bubble path approval rejected server-side', async ({ request }) => {
  const sampleLane = JSON.parse(
    fs.readFileSync(path.join(APP_DIR, 'sim.config.json'), 'utf8')
  ).apps?.[0]?.id ?? 'x';
  // M0-1207-P §D: 토큰 게이트 — /sim-config.json 응답에서 꺼내 헤더로 재사용.
  const cfg = await (await request.get(BASE + '/sim-config.json')).json();
  const tok = cfg?.session_token || '';
  const r = await request.post(BASE + '/sim/approvals', {
    headers: { 'x-sim-token': tok },
    data: {
      at: new Date().toISOString(),
      pathId: 'test-bubble-path',
      version: 'code',
      trace: [{ n: 1, app: sampleLane, kind: 'click', testid: 'x' }],
      bubbles: [{ id: 1, step: 1, text: 'note', targets: [] }],
    },
  });
  expect(r.status()).toBe(400);
  const body = await r.json();
  expect(body.ok).toBe(false);
  expect(body.error).toBe('bubbles_present');
});

test('REQ-3 변경 건을 만들고 읽는 서버 주소가 없다', async ({ request }) => {
  const cfg = await (await request.get(BASE + '/sim-config.json')).json();
  expect(cfg).not.toHaveProperty('active_change');
  const made = await request.post(BASE + '/sim/changes', { headers: { 'x-sim-token': cfg.session_token || '' }, data: { title: 'TEST-R3' } });
  expect(made.ok()).toBe(false);
  expect(fs.readdirSync(path.join(APP_DIR, 'changes')).filter((n) => n.startsWith('CH-'))).toEqual([]);
  expect((await request.get(BASE + '/sim/changes')).ok()).toBe(false);
});

test('REQ-4 타임라인 머리의 변경 건 탭 · 만들기 창 · 오케 정리 칸이 없다', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(BASE + '/');
  await waitShellReady(page);
  for (const name of ['base-view', 'change-pick', 'change-pick-toggle', 'change-menu', 'change-modal', 'change-toast', 'oke-again']) await expect(page.locator(`[data-testid-${name}]`), name).toHaveCount(0);
  await expect(page.locator('.summary')).toHaveCount(0);
  await expect(page.locator('#root')).not.toContainText(/변경 건|오케 정리/);
});
