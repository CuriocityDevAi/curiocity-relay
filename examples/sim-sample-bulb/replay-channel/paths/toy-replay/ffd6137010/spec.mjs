// GENERATED — 설계심 승인 경로 회귀 대본. 손으로 고치지 말 것.
// generator_version: 4
// path_id: ffd6137010
// approved_at: 2026-12-19T23:00:52.722Z
// 단계 2 · 검사 4
// 다시 만들기: node scripts/sim-trace-to-playwright.mjs --path-id <id> --trace <jsonl> --expected <json> --out sim/verify/approved
// 한계: 마지막 단계 뒤 3초 동안만 지켜본다 — 그보다 늦게 바뀌거나 뜨는 문제, 확인한 값이 그냥 사라지는 것은 못 잡는다.
// 나타나기를 45초까지 기다린다(바쁜 컴퓨터의 거짓 빨강 방지) — 대신 진짜 빨강이 그만큼 늦게 나온다. 초록은 느려지지 않는다.
// Xendit 테스트 모드 + 웹훅 통로 필요
// 시드: fallback_seed · 상품 데이터 지문 249991e7224c · 시드 파일 지문 96ffb54dfa70
// 시작: none · none · 계산대 closed · 로그인 {"ca":"signed_out","la":"signed_out"} · 손님 none

import { test, expect } from '@playwright/test';

const BASE = `http://127.0.0.1:${process.env.SIM_PORT ?? '8492'}`;
const FIRST_STEP_MS = 60000;
const STEP_MS = 45000;
const GONE_MS = 10000;
const WATCH_MS = 1000;
const END_WATCH_MS = 3000;

async function waitShellReady(page) {
  await expect(page.locator('#root header.hdr')).toBeVisible({ timeout: 20_000 });
  await page.waitForFunction(() => window.__shell_state__?.config != null, null, { timeout: 15_000 });
}

// 설계심이 이번 걸음에서 기록한 n번째 단계가 승인 때와 같은 앱 · 같은 요소 · 같은 화면인지 본다.
async function onScreen(page, n, app, target, screen, label = null) {
  // 주소로 적힌 화면은 매번 바뀌는 조각(숫자가 든 id)을 지우고 견준다.
  const stable = (s) => (s?.startsWith('/') ? s.replace(/[^/]*\d[^/]*/g, '*') : s ?? null);
  await expect.poll(async () => {
    const s = await page.evaluate((i) => {
      const x = window.__shell_state__.steps[i];
      return x ? { app: x.app, target: x.testid ?? x.selector, screen: x.screen ?? null, label: x.label ?? null } : null;
    }, n - 1);
    return s && { ...s, screen: stable(s.screen), label: label === null ? null : noDigits(s.label) };
  }, { message: '#' + n + ' 걸은 화면', timeout: STEP_MS }).toEqual({ app, target, screen: stable(screen), label });
}
// 버튼 글자의 숫자(주문 번호 · 남은 초)는 매번 바뀐다.
const noDigits = (s) => String(s ?? '').replace(/\d+/g, '#');

// 승인할 때 없던 오류 문구가 걷는 동안 떴으면 빨강 (설계심이 화면마다 모은 것을 읽는다).
async function noNewAlerts(page, known) {
  const seen = await page.evaluate(() => Object.values(window.__shell_state__.stepAlerts).flat().map((a) => a.app + ' · ' + a.text));
  expect(seen.map(noDigits).filter((t) => !known.includes(t)), '승인할 때 없던 오류 문구가 뜸').toEqual([]);
}

// "무엇이 보일 때까지" — 승인할 때 이 단계 뒤에 떠 있던 화면 주소가 될 때까지 기다린다 (매번 바뀌는 조각은 * 로 견준다).
async function onPath(page, app, want) {
  await expect.poll(() => page.frameLocator('iframe#frame-' + app).locator('html').evaluate(() => location.pathname).then((p) => p.replace(/[^/]*\d[^/]*/g, '*')),
    { message: app + ' 화면이 넘어가기를 기다림', timeout: STEP_MS }).toBe(want);
}

// 앞 단계에서 이어진 값 — 사라지는 것은 괜찮지만 다른 글자로 바뀌면 빨강.
async function notChanged(page, target, pattern, was) {
  await page.waitForTimeout(WATCH_MS);
  expect((await target.allInnerTexts()).filter((s) => !pattern.test(s)), '바뀌면 안 되는 값 ' + was).toEqual([]);
}

// 맞게 떴던 값(kept)이 틀린 글자로 바뀌거나 보이면 안 되는 것(gone)이 뜨는지 ms 동안 계속 본다 (0 = 한 번만).
// 값이 사라지는 것은 괜찮다 — 손님 화면은 결제 뒤 스스로 처음으로 돌아간다.
async function staysRight(page, ms, kept, gone) {
  const until = Date.now() + ms;
  let last;
  do {
    last = Date.now() >= until;
    for (const [target, pattern, was] of kept) {
      expect((await target.allInnerTexts()).filter((s) => !pattern.test(s)), '맞게 떴다가 바뀐 값 ' + was).toEqual([]);
    }
    for (const [target, what] of gone) expect(await target.allInnerTexts(), '보이면 안 되는 것이 뜸 ' + what).toEqual([]);
    await page.waitForTimeout(100);
  } while (!last);
}

test('ffd6137010 · 승인된 경로 회귀', async ({ page }) => {
  test.setTimeout(FIRST_STEP_MS + 4 * 3 * STEP_MS);
  await page.goto(BASE + '/');
  await waitShellReady(page);

  await test.step('#1 · ca · /ca/index.html · click toggle-btn', async () => {
    await page.frameLocator('iframe#frame-ca').locator('[data-testid="toggle-btn"]:visible').first().click({ timeout: FIRST_STEP_MS });
    await onScreen(page, 1, 'ca', 'toggle-btn', '/ca/index.html', '켜기/끄기');
    await Promise.all([
      onPath(page, 'ca', '/ca/index.html'),
      expect(page.frameLocator('iframe#frame-ca').locator('[data-testid="bulb-state"]:visible').first()).toHaveText('on', { useInnerText: true }),
      expect(page.frameLocator('iframe#frame-la').locator('[data-testid="bulb-state-display"]:visible').first()).toHaveText('on', { useInnerText: true }),
    ]);
  });

  await test.step('#2 · ca · /ca/index.html · click toggle-btn', async () => {
    await page.frameLocator('iframe#frame-ca').locator('[data-testid="toggle-btn"]:visible').first().waitFor({ timeout: STEP_MS });
    await staysRight(page, 0, [
      [page.frameLocator('iframe#frame-ca').locator('[data-testid="bulb-state"]:visible').first(), new RegExp('^\\s*on\\s*$', 'u'), 'on'],
      [page.frameLocator('iframe#frame-la').locator('[data-testid="bulb-state-display"]:visible').first(), new RegExp('^\\s*on\\s*$', 'u'), 'on'],
    ], []);
    await page.frameLocator('iframe#frame-ca').locator('[data-testid="toggle-btn"]:visible').first().click({ timeout: STEP_MS });
    await onScreen(page, 2, 'ca', 'toggle-btn', '/ca/index.html', '켜기/끄기');
    await Promise.all([
      onPath(page, 'ca', '/ca/index.html'),
      onPath(page, 'la', '/la/index.html'),
      expect(page.frameLocator('iframe#frame-ca').locator('[data-testid="bulb-state"]:visible').first()).toHaveText('off', { useInnerText: true }),
      expect(page.frameLocator('iframe#frame-la').locator('[data-testid="bulb-state-display"]:visible').first()).toHaveText('off', { useInnerText: true }),
    ]);
  });

  await test.step('끝 · 확인한 값이 그대로인지 지켜보기', async () => {
    await staysRight(page, END_WATCH_MS, [
      [page.frameLocator('iframe#frame-ca').locator('[data-testid="bulb-state"]:visible').first(), new RegExp('^\\s*off\\s*$', 'u'), 'off'],
      [page.frameLocator('iframe#frame-la').locator('[data-testid="bulb-state-display"]:visible').first(), new RegExp('^\\s*off\\s*$', 'u'), 'off'],
    ], []);
    await noNewAlerts(page, []);
  });
});
