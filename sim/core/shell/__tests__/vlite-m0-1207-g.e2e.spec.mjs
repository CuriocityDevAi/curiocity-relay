// M0-1207-G · 말풍선 카드 자기 검증.
//   A: 말풍선 2개(POS·손님 각 1) → 카드 2장 · 썸네일 · 노란 테두리
//   B: [수정] 클릭 → 텍스트 편집 · sent 상태면 revisions=1
//   C: [삭제] 클릭 → 카드 1장으로 감소
//   D: 카드 클릭 → 타임라인 단계 깜빡임 · 타임라인 ● → 카드 스크롤
//   E: 스샷 없음 → "화면 없음" 회색 자리 + 나머지 정상
//   F: 기존 R1/R1b/R3/M0-1207-A/B·C 회귀 없음 (말풍선 배지 · 타임라인 · 보내기)
//
//   force/JS 클릭 금지 — Playwright locator.click() 만.
//   사전: node sim/core/build/serve.mjs 가 SIM_PORT 에 떠 있어야 한다.

import { test, expect } from '@playwright/test';

const PORT = parseInt(process.env.SIM_PORT ?? '8197', 10);
const BASE = `http://127.0.0.1:${PORT}`;

async function waitShellReady(page) {
  await page.goto(BASE + '/');
  await expect(page.locator('#root')).toBeVisible({ timeout: 20_000 });
  await page.waitForFunction(() => window.__shell_state__?.config != null, null, { timeout: 15_000 });
  await expect(page.locator('[data-testid-timeline-wrap="1"]')).toBeVisible({ timeout: 10_000 });
}

async function getLaneIds(page) {
  return page.evaluate(() => {
    const st = window.__shell_state__;
    return (st?.config?.apps ?? []).map((a) => a.id);
  });
}

// 말풍선 2개(app0=step1, app1=step2 또는 단일 레인이면 step1·step2) 주입.
async function injectTwoBubbles(page, withShot = false) {
  const laneIds = await getLaneIds(page);
  const app0 = laneIds[0];
  const app1 = laneIds[1] ?? laneIds[0];

  await page.evaluate(([appId0, appId1, addShot]) => {
    const st = window.__shell_state__;
    if (!st) throw new Error('shell state unavailable');
    const screens0 = st.actionMap?.screens?.filter((s) => s.app === appId0) ?? [];
    const screens1 = st.actionMap?.screens?.filter((s) => s.app === appId1) ?? [];
    const scr0 = screens0[0] ?? { id: '/sell', name: 'SELL', app: appId0 };
    const scr1 = screens1[0] ?? screens0[1] ?? { id: '/cart', name: 'CART', app: appId1 };
    st.pathId = st.pathId || (st.paths?.[0]?.id ?? 'P-TEST-1207-G');
    st.steps = [
      { n: 1, app: appId0, kind: 'click', testid: 'btn-add', screen: scr0.id, name: '담기', value: null },
      { n: 2, app: appId1, kind: 'click', testid: 'btn-pay', screen: scr1.id, name: '결제', value: null },
    ];
    st.currentStep = 2;
    st.currentScreenByApp = { [appId0]: scr0.id, [appId1]: scr1.id };
    st.bubbles = [
      {
        id: 1, step: 1, app: appId0,
        targets: [{ app: appId0, testid: 'btn-add', name: '담기', kind: 'click',
                    rect: { x: 0.1, y: 0.2, w: 0.3, h: 0.08 }, normRect: { x: 0.1, y: 0.2, w: 0.3, h: 0.08 } }],
        text: '첫 번째 말풍선', sent: false, dirty: false, revisions: [],
      },
      {
        id: 2, step: 2, app: appId1,
        targets: [{ app: appId1, testid: 'btn-pay', name: '결제', kind: 'click',
                    rect: { x: 0.4, y: 0.5, w: 0.2, h: 0.07 }, normRect: { x: 0.4, y: 0.5, w: 0.2, h: 0.07 } }],
        text: '두 번째 말풍선', sent: true, dirty: false, revisions: [],
      },
    ];
    if (addShot) {
      // 스샷 메타 주입 (실제 파일 없음 — URL 만 세팅해 img src 404 테스트)
      st.bubbleShots = {
        1: { url: '/sim/shots/1', w: 480, h: 640 },
      };
    } else {
      st.bubbleShots = {};
    }
    st.sentBubbleIds = new Set([2]);
    st.ackBubbleIds = new Set();
    st.sel = [];
    st.pathEnded = false;
    if (typeof window.__shell_render__ === 'function') window.__shell_render__();
  }, [app0, app1, withShot]);
  await page.waitForTimeout(400);
}

test('A — 말풍선 2개 주입 → 카드 2장 · 카드 구조 · 스샷 없이 회색 자리', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await waitShellReady(page);
  await injectTwoBubbles(page, false);

  // 카드 섹션이 보여야 한다.
  const section = page.locator('[data-testid-bc-section="1"]');
  await expect(section).toBeVisible({ timeout: 5000 });

  // 카드 목록에 2장.
  const cards = page.locator('[data-testid-bc-list="1"] [data-testid-bc-card]');
  await expect(cards).toHaveCount(2, { timeout: 5000 });

  // 첫 카드 — 단계 번호·텍스트·배지.
  const card1 = page.locator('[data-testid-bc-card="bc-card-1"]');
  await expect(card1.locator('[data-testid-bc-step="step-1"]')).toBeVisible();
  await expect(card1.locator('[data-testid-bc-text="text-1"]')).toHaveText('첫 번째 말풍선');
  await expect(card1.locator('[data-testid-bc-badge="badge-1"]')).toContainText('미보냄');

  // 두 번째 카드 — 보냄 상태.
  const card2 = page.locator('[data-testid-bc-card="bc-card-2"]');
  await expect(card2.locator('[data-testid-bc-badge="badge-2"]')).toContainText('보냄 ✓');

  // 스샷 없음 → "화면 없음" 회색 자리.
  await expect(card1.locator('[data-testid-bc-no-shot="1"]')).toBeVisible();

  await page.screenshot({ path: '/tmp/m0-1207-g-A.png', fullPage: false });
});

test('B — [수정] 클릭 → 편집 UI · sent 말풍선 수정 → revisions=1', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await waitShellReady(page);
  await injectTwoBubbles(page, false);

  // 두 번째 카드(id=2, sent=true) [수정] 클릭.
  const editBtn2 = page.locator('[data-testid-bc-edit="bc-edit-2"]');
  await expect(editBtn2).toBeVisible({ timeout: 5000 });
  await editBtn2.click();

  // 편집 textarea 열림.
  const ta = page.locator('[data-testid-bubble-edit-input="edit-input-2"]');
  await expect(ta).toBeVisible({ timeout: 3000 });

  // 텍스트 수정.
  await ta.fill('두 번째 말풍선 (수정됨)');

  // 저장.
  const saveBtn = page.locator('[data-testid-bubble-edit-save="edit-save-2"]');
  await saveBtn.click();
  await page.waitForTimeout(200);

  // 텍스트 갱신 확인.
  const textEl2 = page.locator('[data-testid-bc-text="text-2"]');
  await expect(textEl2).toHaveText('두 번째 말풍선 (수정됨)');

  // sent 말풍선이었으므로 revisions=1 · dirty=true.
  const revCount = await page.evaluate(() => {
    const st = window.__shell_state__;
    const b = st?.bubbles?.find((x) => x.id === 2);
    return { revisions: b?.revisions?.length ?? 0, dirty: b?.dirty };
  });
  expect(revCount.revisions).toBe(1);
  expect(revCount.dirty).toBe(true);

  await page.screenshot({ path: '/tmp/m0-1207-g-B.png', fullPage: false });
});

test('C — [삭제] 클릭 → 카드 1장으로 감소', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await waitShellReady(page);
  await injectTwoBubbles(page, false);

  const cards = page.locator('[data-testid-bc-list="1"] [data-testid-bc-card]');
  await expect(cards).toHaveCount(2, { timeout: 5000 });

  // 첫 카드 삭제.
  const delBtn1 = page.locator('[data-testid-bc-del="bc-del-1"]');
  await expect(delBtn1).toBeVisible();
  await delBtn1.click();
  await page.waitForTimeout(300);

  await expect(cards).toHaveCount(1);

  await page.screenshot({ path: '/tmp/m0-1207-g-C.png', fullPage: false });
});

test('D — 카드 클릭 → 타임라인 ● 깜빡임 · 타임라인 ● 클릭 → 카드 범위 내', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await waitShellReady(page);
  await injectTwoBubbles(page, false);

  // 타임라인에 ● 도트가 있어야 한다 (data-testid-timeline-bubble).
  const dot1 = page.locator('[data-testid-timeline-bubble="1"]');
  await expect(dot1).toBeVisible({ timeout: 5000 });

  // 카드 클릭 — 타임라인 ● 에 tl-bubble-blink 클래스 추가.
  const card1 = page.locator('[data-testid-bc-card="bc-card-1"]');
  await card1.click();
  await page.waitForTimeout(200);
  // 클래스 추가 확인 (일시적 — 1.5초 안에 사라짐).
  const hasBlink = await page.evaluate(() => {
    const dot = document.querySelector('[data-testid-timeline-bubble="1"]');
    return dot ? dot.classList.contains('tl-bubble-blink') : false;
  });
  expect(hasBlink).toBe(true);

  // 타임라인 ● 클릭 → 카드 섹션이 DOM 에 있어야 한다.
  await dot1.click();
  await page.waitForTimeout(300);
  const bcSection = page.locator('[data-testid-bc-section="1"]');
  await expect(bcSection).toBeVisible();

  await page.screenshot({ path: '/tmp/m0-1207-g-D.png', fullPage: false });
});

test('E — 스샷 URL 주입 → img 썸네일 + 노란 테두리 오버레이', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await waitShellReady(page);
  await injectTwoBubbles(page, true); // withShot=true → bubbleShots[1] 세팅

  // 카드 1의 썸네일 img 가 있어야 한다.
  const thumbImg1 = page.locator('[data-testid-bc-thumb="thumb-1"] [data-testid-bc-thumb-img="thumb-img-1"]');
  await expect(thumbImg1).toBeVisible({ timeout: 5000 });

  // 노란 테두리 오버레이(.bc-thumb-rect) 가 있어야 한다 (normRect 있으므로).
  const rect1 = page.locator('[data-testid-bc-thumb="thumb-1"] .bc-thumb-rect');
  await expect(rect1).toBeVisible();

  // 카드 2는 스샷 없음 → "화면 없음".
  await expect(page.locator('[data-testid-bc-no-shot="1"]')).toBeVisible();

  await page.screenshot({ path: '/tmp/m0-1207-g-E.png', fullPage: false });
});

test('F — 회귀: 타임라인 박스 · 말풍선 배지 · 보내기 버튼', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await waitShellReady(page);
  await injectTwoBubbles(page, false);

  // 타임라인 박스 존재.
  await expect(page.locator('.tl-box').first()).toBeVisible({ timeout: 5000 });

  // 오렌지 박스(.tl-box.has-bubble) 존재.
  await expect(page.locator('.tl-box.has-bubble').first()).toBeVisible();

  // 보내기 버튼 존재.
  await expect(page.locator('[data-testid-send-btn="1"]')).toBeVisible();

  // DOM 에 raw hex 없음 (타임라인 영역).
  const tlHtml = await page.locator('[data-testid-timeline-wrap="1"]').innerHTML();
  expect(tlHtml).not.toMatch(/[0-9a-f]{40,}/);

  // 카드 섹션도 raw hex 없음.
  const bcHtml = await page.locator('[data-testid-bc-section="1"]').innerHTML();
  expect(bcHtml).not.toMatch(/[0-9a-f]{40,}/);

  await page.screenshot({ path: '/tmp/m0-1207-g-F.png', fullPage: false });
});
