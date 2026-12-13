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

test('상단 중복 정리 — #btn-prop · #btn-approve 비표시, 변경 건 토글도 없음', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(BASE + '/');
  await waitShellReady(page);
  // 상단 seg · prop 버튼 · approve 버튼 제거 확인.
  await expect(page.locator('#btn-prop')).toHaveCount(0);
  await expect(page.locator('#btn-code')).toHaveCount(0);
  await expect(page.locator('#btn-approve')).toHaveCount(0);
  // 타임라인 머리의 "지금 코드 ∣ 변경 건 ▾" 도 없다 (M3-1214-D · D9).
  await expect(page.locator('[data-testid-change-pick-toggle="1"]')).toHaveCount(0);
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
  // M0-1206-F · A4: 레인 id · 숫자패드 testid 는 하드코딩하지 않고 매니페스트/액션 지도에서 뽑는다.
  // (코어 테스트가 어댑터 레인 id 나 특정 testid 를 알면 § A4 위반 — sim-naming-check 가 잡는다.)
  await page.evaluate(() => {
    const st = window.__shell_state__;
    if (!st) throw new Error('shell state unavailable');
    const apps = st.config?.apps ?? [];
    if (apps.length < 2) throw new Error('need two lanes');
    const screens = st.actionMap?.screens ?? [];
    const collectActions = (acts, out = new Map()) => {
      for (const a of acts || []) {
        if (a.id) out.set(a.id, a);
        if (Array.isArray(a.children)) collectActions(a.children, out);
      }
      return out;
    };
    // 숫자패드 그룹(멤버 label 전원 '0'~'9')을 가진 첫 화면을 찾는다.
    let numpadLane = null, numpadScreen = null, digitTestids = [];
    for (const scr of screens) {
      const byId = collectActions(scr.actions);
      for (const g of scr.action_groups ?? []) {
        if (!Array.isArray(g.members) || g.members.length < 10) continue;
        const allDigits = g.members.every((mid) => {
          const a = byId.get(mid);
          return a && /^[0-9]$/.test(String(a.label ?? '').trim());
        });
        if (!allDigits) continue;
        const tids = g.members
          .map((mid) => byId.get(mid))
          .map((a) => (a && Array.isArray(a.testids) && a.testids[0]) || null)
          .filter(Boolean);
        if (tids.length < 10) continue;
        numpadLane = scr.app;
        numpadScreen = scr.id;
        digitTestids = tids.slice(0, 10);
        break;
      }
      if (numpadLane) break;
    }
    if (!numpadLane || digitTestids.length < 10) {
      throw new Error('numpad fixture unavailable in action map');
    }
    const otherLane = apps.find((a) => a.id !== numpadLane)?.id;
    if (!otherLane) throw new Error('need second lane');

    const base = [];
    // #1 매핑 없는 가짜 testid · screen 에 `order_` 토큰을 섞어 마스킹 검증.
    base.push({ n:1, app: otherLane, kind:'button', testid:'fake-unmapped-btn', screen:'/cart/order_01M94XYZABC', name:'X' });
    // #2~11: 숫자패드 10연타 — 매니페스트가 선언한 testid 사용.
    digitTestids.forEach((tid, i) => base.push({ n: 2 + i, app: numpadLane, kind:'button', testid: tid, screen: numpadScreen, name:'digit' }));
    // #12: 묶음 종료 — 가짜 미매핑 testid.
    base.push({ n:12, app: numpadLane, kind:'button', testid:'fake-tail-btn', screen: numpadScreen + '.after', name:'X' });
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
    // M0-1206-F · A4: 레인 id 는 하드코딩 금지 — 첫 레인을 매니페스트에서.
    const laneId = (st.config?.apps ?? [])[0]?.id;
    if (!laneId) throw new Error('need at least one lane');
    // pathId 보장
    st.pathId = st.pathId || (st.paths[0]?.id || 'P-TEST');
    st.pathHistory = st.pathHistory || {};
    st.pathHistory[st.pathId] = [{
      endedAt: Date.now(),
      savedAs: '미승인',
      steps: [{ n:1, app: laneId, kind:'button', testid:'fake-step-btn', screen:'/x', name:'X' }],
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
