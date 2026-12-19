// M2-1219-A — 확인할 값이 0개인 길은 승인 창에서 막고 [버리기]를 권한다 · 중간에서 끝난 길은 한 줄만 · 옛 길 표시.
// 실행: npx playwright test -c scripts/__tests__/sim-approval-empty [--project meros-pos-cd|sample-toy]  (--repeat-each 3)
//   레인 id · 이름 · 끝 화면 이름은 설정에서 읽는다. 단계를 실제로 누를 수 없는 앱(견본 앱)은 단계를 만들어 넣는다.
import { test, expect } from '@playwright/test';
import { frameOf, readLanes, waitLanes } from '../sim-flow2-timeline-select/lanes.mjs';

const SHOTS = process.env.SHOT_DIR; // 있으면 화면 사진을 남긴다
const tid = (page, name, value) => page.locator(value === undefined ? `[data-testid-${name}]` : `[data-testid-${name}="${value}"]`);
const EMPTY = '확인할 값이 없어 정답지로 쓸 수 없어요. 보통은 [버리기]예요.';
const shot = (page, info, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${info.project.name}-${name}.png` }) : null);
const steps = (page) => page.evaluate(() => window.currentWalk().steps.length);
let errors, lanes, approvals;

test.beforeEach(async ({ page }, info) => {
  errors = []; approvals = 0;
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/sim/approvals')) approvals += 1; });
  await page.goto('/');
  await page.waitForFunction(() => (window.__shell_state__?.config?.apps ?? []).length > 0);
  lanes = await readLanes(page);
  await waitLanes(page, lanes, info.project.metadata.ready);
  for (const r of info.project.metadata.reset ?? []) {
    const el = r.testid ? frameOf(page, lanes[0]).getByTestId(r.testid) : frameOf(page, lanes[0]).locator(r.css);
    for (let i = 0; i < 5 && await el.first().isVisible(); i++) { await el.first().click(); await page.waitForTimeout(900); }
  }
  await page.evaluate(() => { window.takeEvidence(); Object.assign(window.__shell_state__, { steps: [], currentStep: 0, pathHistory: {}, sel: [] }); window.__shell_state__.pathId ??= 'P-TEST'; window.render(); }); // 길 이름(paths)을 선언하지 않은 앱은 셸이 끝낸 길을 들고 있지 못한다 — 이름 하나를 준다
});
test.afterEach(() => expect(errors.filter((m) => /is not defined|is not a function|Cannot read/.test(m))).toEqual([]));

// 상품만 담은 길 = project 의 walk 앞 두 번 · walk 가 없는 앱은 단계를 만들어 넣는다.
async function shortWalk(page, info, presses = 2) {
  const walk = info.project.metadata.walk;
  if (!walk) {
    await page.evaluate((app) => { const s = window.__shell_state__; s.steps = [1, 2].map((n) => ({ n, app, kind: 'click', testid: 't' + n, testids: ['t' + n], label: 't' + n, screen: null, t: Date.now() })); s.currentStep = 2; window.render(); }, lanes[0]);
    return;
  }
  for (const w of walk.slice(0, presses)) {
    const el = w.testid ? frameOf(page, lanes[0]).getByTestId(w.testid) : frameOf(page, lanes[0]).locator(w.css);
    await (w.text ? el.filter({ hasText: new RegExp(w.text, 'i') }) : el).first().click();
    await page.waitForTimeout(900);
  }
  await page.waitForTimeout(4000);
}
async function end(page) {
  await tid(page, 'end-path').first().click();
  await expect(tid(page, 'ap-backdrop')).toBeVisible();
  await expect(page.locator('.ap-loading')).toHaveCount(0);
}

test('값 0개 → 막는 글 · 기본 단추 [버리기] · 승인 단추 없음 → 버리면 아무것도 저장되지 않는다', async ({ page }, info) => {
  await shortWalk(page, info);
  await end(page);
  await expect(tid(page, 'ap-empty')).toHaveText(EMPTY);
  await expect(tid(page, 'ap-approve')).toHaveCount(0);
  await expect(tid(page, 'ap-short')).toHaveCount(0);
  await expect(page.locator('.ap-foot .ap-approve')).toHaveText(['버리기']);
  await expect(tid(page, 'ap-cancel')).toBeVisible();
  await page.evaluate(() => window.__shell_confirm_approval__()); // 단추를 거치지 않고 불러도 안 들어간다
  await shot(page, info, '1-empty');
  await tid(page, 'ap-cancel').click();
  expect(await steps(page), '취소하면 길은 그대로').toBeGreaterThan(0);
  await tid(page, 'timeline-approve').or(tid(page, 'end-path')).first().click();
  await tid(page, 'ap-discard').click();
  await expect(tid(page, 'ap-backdrop')).toHaveCount(0);
  expect(await steps(page)).toBe(0);
  expect(approvals).toBe(0);
});

test('그래도 정답지에 넣기 = 까닭을 적어야 눌린다 → 목록에 "확인할 값 없음" · 안 누른 레인 줄도 남는다', async ({ page }, info) => {
  await shortWalk(page, info);
  const seen = await page.evaluate(() => Object.values(window.__shell_state__.stepLaneScreen).flatMap((x) => Object.keys(x)));
  await end(page);
  await tid(page, 'ap-force').click();
  await expect(tid(page, 'ap-force-save')).toBeDisabled();
  await tid(page, 'ap-force-reason').fill('   ');
  await expect(tid(page, 'ap-force-save')).toBeDisabled();
  await tid(page, 'ap-force-reason').fill('화면 순서만 본다');
  await expect(tid(page, 'ap-force-save')).toBeEnabled();
  await shot(page, info, '2-force');
  const sent = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/sim/approvals'));
  await tid(page, 'ap-force-save').click();
  const request = await sent, body = request.postDataJSON(), reply = await (await request.response()).json();
  expect(body.expectedValues).toMatchObject({ steps: [], no_values_reason: '화면 순서만 본다' });
  expect(reply.ok, JSON.stringify(reply)).toBe(true);
  await tid(page, 'path-list-open').click();
  await expect(tid(page, 'path-no-values', reply.path_id)).toHaveText('확인할 값 없음');
  await tid(page, 'path-row', reply.path_id).click();
  await expect(tid(page, 'path-detail', reply.path_id)).toContainText('저장된 정답 값이 없어요');
  const rows = tid(page, 'path-detail', reply.path_id).locator('[data-lane-app]');
  await expect(rows).toHaveCount(lanes.length); // 설정의 모든 레인
  for (const id of new Set(seen)) await expect(rows.and(page.locator(`[data-lane-app="${id}"]`)).locator('.tl-row-empty'), id + ' 줄이 비지 않음').toHaveCount(0);
  if (info.project.metadata.walk) expect(new Set(seen).size, '누르지 않은 레인의 화면도 기록됨').toBeGreaterThan(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '가로 스크롤 없음').toBe(true);
  await shot(page, info, '3-list');
});

test('값이 있는데 끝 화면에 안 닿음 → 한 줄만 · 승인은 그대로 · 닿으면 줄이 없다 · 선언이 없으면 줄이 없다', async ({ page }, info) => {
  const done = await page.evaluate(() => window.__shell_state__.config.end_path?.done ?? null);
  // 값은 만들어 넣는다 — 여기서 보는 것은 창의 글과 단추다 (실제 결제 한 바퀴는 아래 시험).
  const put = (reach) => page.evaluate(([lane, reach]) => {
    const s = window.__shell_state__;
    window.takeEvidence();
    s.expectedCandidates = { candidates: [{ key: 'k', testid: 'k', app: lane, label_ko: '값', assert_type: 'exact' }], match_groups: [] };
    Object.assign(s, { pathHistory: {}, pathEnded: false, steps: [{ n: 1, app: lane, kind: 'click', testid: 't1', testids: ['t1'], label: 't1', screen: null, t: Date.now() }], currentStep: 1 });
    s.stepCandidateValues = { 1: { [lane + ':k']: { text: '7', visible: true, since: 0, last: 5000 } } };
    if (reach) s.stepLaneScreen = { 1: { [lane]: reach } };
    window.render();
  }, [lanes[0], reach]);
  await put(null);
  await end(page);
  await expect(tid(page, 'ap-empty')).toHaveCount(0);
  if (done) await expect(tid(page, 'ap-short')).toHaveText('이 길은 ' + done.label + '까지 가지 않았어요');
  else await expect(tid(page, 'ap-short')).toHaveCount(0);
  await expect(tid(page, 'ap-approve')).toBeEnabled();
  await shot(page, info, '4-short');
  await tid(page, 'ap-cancel').click();
  if (!done) return;
  await put(done.screens[0]);
  await end(page);
  await expect(tid(page, 'ap-short')).toHaveCount(0);
  await expect(tid(page, 'ap-approve')).toBeEnabled();
});
