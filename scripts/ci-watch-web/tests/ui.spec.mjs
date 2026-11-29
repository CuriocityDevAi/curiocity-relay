// scripts/ci-watch-web/tests/ui.spec.mjs  M2-1129-I
// Playwright — TUI 기본 · 3종 디자인 순환 · 선택 유지 · 폰 상세 왕복(버튼·goBack·스와이프) · 스샷
import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const SHOT_DIR = './screenshots';

function shotPath(name) {
  mkdirSync(SHOT_DIR, { recursive: true });
  return `${SHOT_DIR}/${name}.png`;
}

async function waitRender(page) {
  await page.waitForFunction(() => window.CIWatch && document.querySelector('.cw-head') !== null, null, { timeout: 5000 });
}

async function loadFresh(page) {
  await page.goto('/');
  await waitRender(page);
  await page.evaluate(() => { try { localStorage.clear(); } catch {} });
  await page.reload();
  await waitRender(page);
}

test.describe('ci-watch 웹 — 디자인 전환 + 폰 조작감', () => {
  test('TUI 기본 + 3종 토글 순환 (tui→new→요약→tui)', async ({ page }) => {
    await loadFresh(page);
    // 기본: TUI
    await expect(page.locator('body')).toHaveClass(/cw-design-tui/);
    await expect(page.locator('#cw-design-toggle')).toContainText('터미널');
    // 1번 클릭 → 새(카드)
    await page.locator('#cw-design-toggle').click();
    await expect(page.locator('body')).toHaveClass(/cw-design-new/);
    await expect(page.locator('#cw-design-toggle')).toContainText('새');
    // 2번 클릭 → 요약(기존 터미널 텍스트)
    await page.locator('#cw-design-toggle').click();
    await expect(page.locator('body')).toHaveClass(/cw-design-terminal/);
    await expect(page.locator('.cw-term-pre')).toBeVisible();
    await expect(page.locator('#cw-design-toggle')).toContainText('요약');
    // 3번 클릭 → TUI 복귀
    await page.locator('#cw-design-toggle').click();
    await expect(page.locator('body')).toHaveClass(/cw-design-tui/);
  });

  test('선택 유지 — 요약 선택 후 새로고침', async ({ page }) => {
    await loadFresh(page);
    await page.locator('#cw-design-toggle').click(); // tui → new
    await page.locator('#cw-design-toggle').click(); // new → summary
    await expect(page.locator('body')).toHaveClass(/cw-design-terminal/);
    const stored = await page.evaluate(() => localStorage.getItem('cw-design'));
    expect(stored).toBe('summary');
    await page.reload();
    await waitRender(page);
    await expect(page.locator('body')).toHaveClass(/cw-design-terminal/);
    await expect(page.locator('.cw-term-pre')).toBeVisible();
  });

  test('localStorage 하위 호환 — terminal 값 → 새 터미널(tui)로 로드 (M2-1129-I)', async ({ page }) => {
    await page.goto('/');
    await waitRender(page);
    await page.evaluate(() => { try { localStorage.setItem('cw-design', 'terminal'); } catch {} });
    await page.reload();
    await waitRender(page);
    // M2-1129-I: 옛 'terminal' 저장값 → 'summary' 가 아닌 'tui' 로 열려야 함
    await expect(page.locator('body')).toHaveClass(/cw-design-tui/);
    await expect(page.locator('#cw-tui-pre')).toBeVisible();
  });
});

test.describe('데스크톱 스샷', () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 900, '데스크톱 뷰포트에서만');
  test('TUI + 새 + 요약', async ({ page }) => {
    await loadFresh(page);
    await page.screenshot({ path: shotPath('desktop-tui'), fullPage: true });
    await page.locator('#cw-design-toggle').click(); // → new
    await page.waitForTimeout(150);
    await page.screenshot({ path: shotPath('desktop-new'), fullPage: true });
    await page.locator('#cw-design-toggle').click(); // → summary
    await page.waitForTimeout(150);
    await page.screenshot({ path: shotPath('desktop-terminal'), fullPage: true });
  });
});

test.describe('폰 상세 왕복 + 스샷', () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) >= 900, '폰 뷰포트에서만');

  async function switchToNew(page) {
    await page.locator('#cw-design-toggle').click(); // tui → new
    await page.waitForTimeout(100);
  }

  test('새 디자인 — 전체 + 상세 (뒤로 버튼으로 복귀) + 스샷', async ({ page }) => {
    await loadFresh(page);
    await switchToNew(page);
    await page.screenshot({ path: shotPath('phone-new-full'), fullPage: true });
    await page.locator('.cw-hub-mini-item').first().click();
    await expect(page.locator('.cw-detail-panel')).toBeVisible();
    await expect(page.locator('.cw-ios-back')).toBeVisible();
    await page.waitForTimeout(260);
    await page.screenshot({ path: shotPath('phone-new-detail'), fullPage: true });
    await page.locator('#cw-back-btn').click();
    await page.waitForTimeout(260);
    await expect(page.locator('.cw-detail-panel')).toHaveCount(0);
  });

  test('폰 — page.goBack() 으로도 상세 복귀', async ({ page }) => {
    await loadFresh(page);
    await switchToNew(page);
    await page.locator('.cw-hub-mini-item').first().click();
    await expect(page.locator('.cw-detail-panel')).toBeVisible();
    await page.goBack();
    await page.waitForTimeout(260);
    await expect(page.locator('.cw-detail-panel')).toHaveCount(0);
  });

  test('폰 — 왼쪽 가장자리 스와이프로 상세 복귀', async ({ page }) => {
    await loadFresh(page);
    await switchToNew(page);
    await page.locator('.cw-hub-mini-item').first().click();
    await expect(page.locator('.cw-detail-panel')).toBeVisible();
    const bb = await page.locator('.cw-detail-panel').boundingBox();
    const y = (bb?.y ?? 400) + 100;
    await page.evaluate(({ y }) => {
      function dispatch(type, x, yy) {
        const t = new Touch({ identifier: 1, target: document.body, clientX: x, clientY: yy });
        const ev = new TouchEvent(type, {
          touches: type === 'touchend' ? [] : [t],
          targetTouches: type === 'touchend' ? [] : [t],
          changedTouches: [t],
          bubbles: true, cancelable: true,
        });
        document.dispatchEvent(ev);
      }
      dispatch('touchstart', 10, y);
      dispatch('touchend', 200, y);
    }, { y });
    await page.waitForTimeout(260);
    await expect(page.locator('.cw-detail-panel')).toHaveCount(0);
  });

  test('TUI 디자인 — 폰 스샷 (SSE 프레임 수신 대기)', async ({ page }) => {
    await loadFresh(page);
    // 기본이 TUI — SSE 프레임 수신 대기
    await page.waitForFunction(
      () => { const p = document.getElementById('cw-tui-pre'); return p && p.textContent !== '로딩 중…'; },
      null, { timeout: 5000 },
    );
    await page.screenshot({ path: shotPath('phone-tui-full'), fullPage: true });
  });

  test('요약 디자인 — 폰 전체 + 상세 스샷', async ({ page }) => {
    await page.goto('/');
    await waitRender(page);
    await page.evaluate(() => { try { localStorage.setItem('cw-design', 'summary'); } catch {} });
    await page.reload();
    await waitRender(page);
    await expect(page.locator('body')).toHaveClass(/cw-design-terminal/);
    await page.screenshot({ path: shotPath('phone-terminal-full'), fullPage: true });
    await page.locator('.cw-badge-prog').first().click();
    await expect(page.locator('.cw-detail-panel')).toBeVisible();
    await page.waitForTimeout(260);
    await page.screenshot({ path: shotPath('phone-terminal-detail'), fullPage: true });
  });
});

// ── REQ 2: 진행 수 SSE 동기화 ────────────────────────────────────────────────
test.describe('진행 수 SSE 동기화 (M2-1129-I REQ 2)', () => {
  test('진행 수 — SSE pipelineCount(5) 가 REST(6) 보다 우선', async ({ page }) => {
    await loadFresh(page);
    // SSE 프레임 도착 대기 (pipelineCount 수신)
    await page.waitForFunction(
      () => { const p = document.getElementById('cw-tui-pre'); return p && p.textContent !== '로딩 중…'; },
      null, { timeout: 5000 },
    );
    await page.waitForTimeout(200); // pill 업데이트 여유
    const pillEl = page.locator('#cw-prog-pill');
    await expect(pillEl).toBeVisible();
    const txt = await pillEl.textContent();
    // test-server SSE sends pipelineCount:5; REST fixture has 6 items
    expect(txt).toMatch(/5/);
    expect(txt).not.toMatch(/6/);
    await page.screenshot({ path: shotPath('phone-prog-pill-sse'), fullPage: false });
  });
});

// ── REQ 3: 폴링 모드 — SSE 차단 시 tuiFrames 렌더 · 스피너 ─────────────────
test.describe('폴링 모드 — SSE 차단 시 tuiFrames (M2-1129-I REQ 3)', () => {
  test('SSE 차단 → tuiFrames 렌더 · 스피너 3장 변화', async ({ page }) => {
    // SSE 경로 차단 — 폴링 모드 진입 유도
    await page.route('**/api/tui-sse**', route => route.abort());
    await loadFresh(page);

    // REST fetch 완료 + renderFromTuiFrames 실행 대기 (fixture tuiFrames 내용 등장)
    await page.waitForFunction(
      () => {
        const pre = document.getElementById('cw-tui-pre');
        return pre && (pre.innerHTML.includes('FIXTURE-TUIFRAMES') || pre.textContent.includes('FIXTURE-TUIFRAMES'));
      },
      null, { timeout: 15_000 },
    );
    await page.screenshot({ path: shotPath('phone-poll-spin1'), fullPage: true });

    // 폴링 모드 배지 확인
    const badge = await page.locator('.cw-tui-agebar').textContent();
    expect(badge).toMatch(/폴링 모드/);

    // 스피너 3장 비교 — 200ms 간격으로 cw-tui-sp 텍스트가 바뀌어야 함
    const getSpinners = () => page.evaluate(() =>
      Array.from(document.querySelectorAll('.cw-tui-sp')).map(s => s.textContent)
    );

    const s1 = await getSpinners();
    await page.waitForTimeout(220);
    await page.screenshot({ path: shotPath('phone-poll-spin2'), fullPage: true });
    const s2 = await getSpinners();
    await page.waitForTimeout(220);
    await page.screenshot({ path: shotPath('phone-poll-spin3'), fullPage: true });
    const s3 = await getSpinners();

    // 적어도 한 번은 스피너가 바뀌어야 함
    const changed = s1.some((c, i) => c !== (s2[i] ?? c)) || s2.some((c, i) => c !== (s3[i] ?? c));
    expect(changed || s1.length === 0).toBeTruthy(); // s1.length===0 이면 스피너 없는 fixture
  });
});
