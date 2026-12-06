// M0-1206-E · 설계심 v-lite R1 보완 자기 검증.
//   - 칩 텍스트에 `order_` 노출 없음
//   - 숫자 연속 4자리 이상 노출 없음 (전화번호 금지)
//   - 번호 입력은 숫자패드 묶음 칩 1개
//   - 상단 `#btn-prop` 비표시 (seg 자체 제거)
//   - 상단 `#btn-approve` 비표시 (history 승인 버튼만)
//   - 말풍선 단 경로 종료 후 history [이 경로 승인] disabled
//   - 1280 스크린샷 첨부

import { test, expect } from '@playwright/test';

const PORT = parseInt(process.env.SIM_PORT ?? '8095', 10);
const BASE = `http://127.0.0.1:${PORT}`;

async function waitShellReady(page) {
  await expect(page.locator('#root header.hdr')).toBeVisible({ timeout: 20_000 });
  await page.waitForFunction(() => window.__shell_state__?.config != null, null, { timeout: 15_000 });
  await expect(page.locator('[data-testid-timeline-wrap="1"]')).toBeVisible({ timeout: 10_000 });
}

test('상단 중복 정리 — #btn-prop · #btn-approve 비표시, 변경 건 토글 하나만', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(BASE + '/');
  await waitShellReady(page);
  // 상단 seg · prop 버튼 · approve 버튼 제거 확인.
  await expect(page.locator('#btn-prop')).toHaveCount(0);
  await expect(page.locator('#btn-code')).toHaveCount(0);
  await expect(page.locator('#btn-approve')).toHaveCount(0);
  // 타임라인 머리의 "지금 코드 ∣ 변경 건 ▾" 는 존재.
  await expect(page.locator('[data-testid-change-pick-toggle="1"]')).toBeVisible();
  // 힌트에 "1·2·3 제안" 문구 제거.
  const hintText = await page.locator('.hint').textContent();
  expect(hintText || '').not.toContain('1·2·3 제안');
  expect(hintText || '').not.toContain('0 지금 코드');
  await page.screenshot({ path: '/tmp/m0-1206-e-top-cleanup.png', fullPage: false });
});

test('칩 YAML 이름 + 숫자패드 묶음 — order_ 노출 금지 · 4자리 연속 숫자 금지 · 번호 입력 칩 1개', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(BASE + '/');
  await waitShellReady(page);

  // 테스트 데이터로 step 주입 — 숫자패드 10연타 + 다른 화면.
  // state.js 가 노출한 window.__shell_state__ 을 통해 state.steps 를 심는다.
  await page.evaluate(() => {
    const st = window.__shell_state__;
    if (!st) throw new Error('shell state unavailable');
    // CD lane · ENTER PHONE 화면 (cd.keypad) · key-0 ~ key-9 10 연타.
    const digits = ['key-0','key-1','key-2','key-3','key-4','key-5','key-6','key-7','key-8','key-9'];
    const base = [];
    // #1 cart 화면 아무 액션 (매핑 안됐을 때도 chip 렌더됨 확인)
    base.push({ n:1, app:'pos', kind:'button', testid:'checkout-btn', screen:'/cart/order_01M94XYZABC', name:'Checkout' });
    // #2~11: cd.keypad · 숫자 10연타
    digits.forEach((tid, i) => base.push({ n: 2 + i, app:'cd', kind:'button', testid: tid, screen:'cd.keypad', name:'digit' }));
    // #12: cd 다른 화면 (points earned 느낌)
    base.push({ n:12, app:'cd', kind:'button', testid:'thanks-ack', screen:'cd.points_earned', name:'Ack' });
    st.steps = base;
    if (typeof window.__shell_render__ === 'function') window.__shell_render__();
  });
  await page.waitForTimeout(400);

  const chipsText = await page.locator('[data-testid-timeline-chip], [data-testid-timeline-chip-batch]').allTextContents();
  const joined = chipsText.join(' | ');
  expect(joined, 'order_ 토큰 노출 금지').not.toMatch(/order_/);
  expect(joined, '전화번호 4자리 연속 숫자 금지').not.toMatch(/\d{4}/);
  // 숫자패드 묶음 칩이 1개 생성됐는지 (data-testid-timeline-chip-batch).
  const batchCount = await page.locator('[data-testid-timeline-chip-batch]').count();
  expect(batchCount, '숫자패드 묶음 칩은 1개').toBe(1);

  await page.screenshot({ path: '/tmp/m0-1206-e-chips.png', fullPage: false });
});

test('승인 규칙 (가) — 말풍선 단 경로는 [이 경로 승인] disabled', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(BASE + '/');
  await waitShellReady(page);

  await page.evaluate(() => {
    const st = window.__shell_state__;
    if (!st) throw new Error('shell state unavailable');
    // pathId 보장
    st.pathId = st.pathId || (st.paths[0]?.id || 'P-TEST');
    st.pathHistory = st.pathHistory || {};
    st.pathHistory[st.pathId] = [{
      endedAt: Date.now(),
      savedAs: '미승인',
      steps: [{ n:1, app:'pos', kind:'button', testid:'checkout-btn', screen:'/cart', name:'Checkout' }],
      bubbles: [{ id:1, step:1, targets:[], text:'테스트 말풍선', sent:true, dirty:false }],
    }];
    st.pathEnded = true;
    st.approved = false;
    if (typeof window.__shell_render__ === 'function') window.__shell_render__();
  });
  await page.waitForTimeout(300);

  // history approve 버튼 disabled + bubble-block=1 어설션.
  const approveBtn = page.locator('[data-testid-timeline-approve="1"]');
  await expect(approveBtn).toBeVisible();
  await expect(approveBtn).toBeDisabled();
  await expect(approveBtn).toHaveAttribute('data-bubble-block', '1');
  // 안내 문구.
  await expect(page.locator('[data-testid-timeline-bubble-note="1"]')).toBeVisible();

  await page.screenshot({ path: '/tmp/m0-1206-e-bubble-block.png', fullPage: false });
});
