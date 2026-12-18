// sim/apps/sample-toy/e2e/lanes.spec.mjs — R-α5a · M0-1201-P
// 견본 앱(sample-toy · 전구)으로 R-α5a 요구 3 구성 전부 증명:
//   1) --lanes ca      : ctrl 레인만 뜸. ca 토글 → ca 화면이 on 으로 바뀜. la 레인 자리엔 OFF 안내.
//   2) --lanes la      : log 레인만 뜸. 구동기(sim/core/loop/driver.mjs 의 drive_via.http)로 /bulb/toggle 발화 → la 폴링이 on 반영.
//   3) --lanes ca,la   : 둘 다 뜸. ca 토글 + 시계 5초 건너뛰기(/__sim/clock advance) → DIM 확인.
//
// 요구 (상위 프롬프트):
//   - 가짜 응답 0 (진짜 서버 /bulb/state 로만 판정).
//   - 스샷 3장 이상 — ~/curiocity-live/sample-toy-e2e/<ts>/*.png.
//   - 구동기가 진짜 HTTP 호출인지 ms·status 기록.
//
// 사용:
//   1) 백엔드(examples/sim-sample-bulb/server.mjs)·셸(sim/core/build/serve.mjs) 을
//      sim-boot.sh 로 각 구성별로 띄운다. (run.sh 참조)
//   2) 각 테스트는 셸이 http://127.0.0.1:8096/ 에 뜬 상태를 가정.
//   3) 환경변수:
//        SIM_LANES   선택 레인 (ca | la | ca,la)
//        SAMPLE_PORT 전구 서버 포트 (기본 8099)
//        SHELL_PORT  설계심 셸 포트 (기본 8096)

import { test, expect } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '../../../..');

const LANES = (process.env.SIM_LANES ?? 'ca,la').split(',').map(s => s.trim()).filter(Boolean);
const SAMPLE_PORT = Number(process.env.SAMPLE_PORT ?? 8099);
const SHELL_PORT = Number(process.env.SHELL_PORT ?? 8096);
const BASE = `http://127.0.0.1:${SHELL_PORT}`;
const APP_BASE = `http://127.0.0.1:${SAMPLE_PORT}`;

const RUN_TS = new Date().toISOString().replace(/[:.]/g, '-');
const SHOT_DIR = join(homedir(), 'curiocity-live', 'sample-toy-e2e', RUN_TS + '-' + LANES.join('_'));
mkdirSync(SHOT_DIR, { recursive: true });

function shot(page, name) {
  return page.screenshot({ path: join(SHOT_DIR, name + '.png'), fullPage: true });
}

async function resetBulb() {
  // 진짜 서버로 직접 reset — 전구 상태 off, virtual clock 0.
  await fetch(`${APP_BASE}/__sim/clock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'reset' }),
  });
}

async function advanceClock(ms) {
  const r = await fetch(`${APP_BASE}/__sim/clock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'advance', ms }),
  });
  return r.json();
}

async function bulbState() {
  const r = await fetch(`${APP_BASE}/bulb/state`);
  return r.json();
}

// 구동기(sim/core/loop/driver.mjs) 를 CLI 로 호출해 "꺼진 레인의 사용자 조작" 을
// 진짜 HTTP 호출로 발화. 가짜 응답 금지(A1).
function driveStep(stepId, offLanes) {
  const r = spawnSync('node', [
    join(REPO_ROOT, 'sim/core/loop/driver.mjs'),
    'sample-toy',
    '--step', stepId,
    '--lanes', offLanes.join(','),
    '--port', String(SAMPLE_PORT),
  ], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('driver exit ' + r.status + ' stderr: ' + r.stderr);
  return JSON.parse(r.stdout);
}

test.beforeEach(async () => {
  await resetBulb();
});

// ── 구성 1: ca 만 ─────────────────────────────────────────────────────────────
test.describe('구성 ca 단독', () => {
  test.skip(!LANES.includes('ca') || LANES.length !== 1, 'ca 단독 구성이 아님');

  test('ca 레인만 뜨고 la 자리에 OFF 안내 · ca 토글 → 전구 on', async ({ page }) => {
    await page.goto(BASE + '/');
    const badge = page.getByTestId('shell-config-badge');
    await expect(badge).toBeVisible();
    await expect(badge).toContainText('구성:');
    await expect(badge).toContainText('꺼짐:');
    await shot(page, '01-ca-shell-initial');

    const offPlaceholder = page.getByTestId('off-placeholder-la');
    await expect(offPlaceholder).toBeVisible();
    await expect(offPlaceholder).toContainText('꺼짐');
    await expect(offPlaceholder).toContainText('진짜 API');

    // ca iframe 열림
    const caFrame = page.frameLocator('iframe[data-app="ca"]');
    await expect(caFrame.getByTestId('bulb-state')).toHaveText('off');
    await caFrame.getByTestId('toggle-btn').click();
    await expect(caFrame.getByTestId('bulb-state')).toHaveText('on');
    await shot(page, '02-ca-after-toggle');

    // 진짜 서버 상태 확인 — 가짜 응답 0.
    const s = await bulbState();
    expect(s.state).toBe('on');
  });
});

// ── 구성 2: la 만 ─────────────────────────────────────────────────────────────
test.describe('구성 la 단독', () => {
  test.skip(!LANES.includes('la') || LANES.length !== 1, 'la 단독 구성이 아님');

  test('la 레인만 뜨고 ca 자리에 OFF 안내 · 구동기 POST → la 폴링 on', async ({ page }) => {
    await page.goto(BASE + '/');
    const badge = page.getByTestId('shell-config-badge');
    await expect(badge).toBeVisible();
    await shot(page, '01-la-shell-initial');

    const offPlaceholder = page.getByTestId('off-placeholder-ca');
    await expect(offPlaceholder).toBeVisible();

    // la iframe 은 off 로 시작.
    const laFrame = page.frameLocator('iframe[data-app="la"]');
    await expect(laFrame.getByTestId('bulb-state-display')).toHaveText('off');

    // 구동기(drive_via.http) 로 진짜 백엔드에 POST /bulb/toggle.
    const result = driveStep('ON', ['ca']);
    expect(result.results[0].status).toBe(200);
    expect(result.results[0].decl).toBe('POST /bulb/toggle');
    expect(typeof result.results[0].ms).toBe('number');

    // la 는 1초마다 폴링 — 최대 3초 안에 on 반영.
    await expect(laFrame.getByTestId('bulb-state-display')).toHaveText('on', { timeout: 4000 });
    await shot(page, '02-la-after-drive');

    const s = await bulbState();
    expect(s.state).toBe('on');
  });
});

// ── 구성 3: ca + la ──────────────────────────────────────────────────────────
test.describe('구성 ca+la 조합', () => {
  test.skip(LANES.length !== 2, 'ca+la 조합 아님');

  test('두 레인 다 뜨고 OFF 안내 없음 · 토글 후 5초 건너뛰기 → DIM', async ({ page }) => {
    await page.goto(BASE + '/');
    await expect(page.getByTestId('shell-config-badge')).toBeVisible();
    await shot(page, '01-both-shell-initial');

    // OFF placeholder 없음.
    await expect(page.getByTestId('off-placeholder-ca')).toHaveCount(0);
    await expect(page.getByTestId('off-placeholder-la')).toHaveCount(0);

    const caFrame = page.frameLocator('iframe[data-app="ca"]');
    const laFrame = page.frameLocator('iframe[data-app="la"]');

    await expect(caFrame.getByTestId('bulb-state')).toHaveText('off');
    await expect(laFrame.getByTestId('bulb-state-display')).toHaveText('off');

    await caFrame.getByTestId('toggle-btn').click();
    await expect(caFrame.getByTestId('bulb-state')).toHaveText('on');
    await expect(laFrame.getByTestId('bulb-state-display')).toHaveText('on', { timeout: 4000 });
    await shot(page, '02-both-after-toggle');

    // 시계 5초 건너뛰기 → DIM.
    const advanced = await advanceClock(5000);
    expect(advanced.now).toBe(5000);
    // 서버는 즉시 dim 으로 전환됨. 두 레인 모두 다음 refresh/polling 안에 반영.
    await caFrame.getByTestId('toggle-btn').evaluate(() => {}).catch(() => {});
    // ca 는 수동 fetch 로만 갱신되므로 페이지 reload 유사 효과: 직접 상태 조회로 보강.
    const sMid = await bulbState();
    expect(sMid.state).toBe('dim');
    await expect(laFrame.getByTestId('bulb-state-display')).toHaveText('dim', { timeout: 4000 });
    await shot(page, '03-both-after-5s-dim');
  });

  // M0-1219-A: 비우기 선언(replay.app_reset)이 없는 앱은 지금처럼 새로고침만 — 서버에 비우기를 묻지도, 덮개를 띄우지도 않는다.
  test('비우기 선언 없음 → 길을 끝내면 두 레인 새로고침만', async ({ page }) => {
    const asked = [];
    page.on('request', (r) => { if (r.url().includes('/sim/app-reset')) asked.push(r.url()); });
    await page.goto(BASE + '/');
    await expect(page.frameLocator('iframe[data-app="ca"]').getByTestId('bulb-state')).toBeVisible();
    const loads = () => page.evaluate(() => ({ ...window.__sim_iframe_loads__ }));
    const before = await loads();
    await page.evaluate(() => window.resetApp('새 길 시작'));
    await expect.poll(async () => { const now = await loads(); return LANES.every((id) => now[id] > (before[id] ?? 0)); }).toBe(true);
    await expect(page.locator('.ar-cover')).toHaveCount(0);
    expect(asked).toEqual([]);
  });
});
