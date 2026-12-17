// M0-1217-RA · 설계심 2단계 일감 G — 계획서 docs/plans/sim-stage2-plan-20261217.md 4절 (e) · 8절 stage2-reproposal.
//   제안 2 눌러보기 → 시안 위 Shift+클릭 → 팝업 머리 "제안 2 위에 다는 말" · 종류 = 화면 바꾸기
//   → 보내기 → 채널 json 맨 위 on_proposal.n=2 · chain_from_bubble_id = 부모 말풍선
//   → 사이드바 '제안' 칸에 부모 → 제안 1 · 제안 2 → 되물음 1 줄기 (상태 = intake.js 사다리 그대로).
// 앱 이름 · 레인 수를 가정하지 않는다 — 레인은 서버가 주는 sim.config.json(/sim-config.json) 의 첫 레인.
// M1-1217-AC (리뷰 R0-1217-ASA nit 3 · 4) — 설정의 모든 레인에서 시안 위 팝업 · 사이드바가 가로 스크롤 0 ·
//   [실패로 종료] 길(/sim/failures)에서도 on_proposal · chain_from_bubble_id 가 붙는다.
// 실행: npx playwright test -c scripts/__tests__/sim-flow2-reproposal (스스로 새 DB · 빈 채널로 한 벌 띄운다)
//       견본 앱: SIM_CHANNEL_DIR=<시험 채널 clone> SIM_PORT=<견본 앱 설계심 포트> 로 같은 명령.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const CHANNEL = process.env.SIM_CHANNEL_DIR, SHOTS = process.env.SHOT_DIR;
const git = (cwd, ...a) => execFileSync('git', a, { cwd, stdio: 'pipe' }).toString().trim();
const tid = (root, name, value) => root.locator(value === undefined ? `[data-testid-${name}]` : `[data-testid-${name}="${value}"]`);
const shot = async (page, name, el) => (SHOTS ? page.screenshot({ path: path.join(SHOTS, name + '.png'), ...(el ? { clip: await el.boundingBox() } : {}) }) : null);

// 오케 흉내 — 시험 채널의 원격에 직접 올린다 (화면은 받아 오기로 본다).
function okeAdds(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oke-'));
  try {
    git(dir, 'clone', '-q', git(CHANNEL, 'remote', 'get-url', 'origin'), 'c');
    const c = path.join(dir, 'c');
    for (const [rel, data] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(c, rel)), { recursive: true });
      fs.writeFileSync(path.join(c, rel), typeof data === 'string' ? data : JSON.stringify(data));
    }
    git(c, 'add', '-A');
    git(c, '-c', 'user.name=oke', '-c', 'user.email=oke@test', 'commit', '-qm', 'oke');
    git(c, 'push', '-q', 'origin', 'HEAD');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
// 채널에 저장된 말풍선 (번호로)
function savedFile(rel) {
  git(CHANNEL, 'pull', '-q', '--ff-only').toString();
  const hits = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name === '.git') continue;
    const f = path.join(d, e.name);
    if (e.isDirectory()) walk(f); else if (f.endsWith(path.sep + rel)) hits.push(f);
  } };
  walk(CHANNEL);
  return hits.length ? JSON.parse(fs.readFileSync(hits[0], 'utf8')) : null;
}
const savedBubble = (id) => savedFile(id + '.json');

const PARENT = 'BB-20261217-1500-' + Math.random().toString(16).slice(2, 6).padEnd(4, '0');
const html = (n) => `<!doctype html><html><body style="margin:0;font:20px system-ui;background:#f6f1ff"><h1 style="padding:16px">시안 ${n}</h1>
<button data-testid="target-btn" style="margin:16px;padding:24px 48px;font-size:24px">단추</button></body></html>`;
let lane, lanes, errors, intake, appId;
// 레인마다 따로 부모 말풍선 — 그 레인을 바꾸는 제안 1 · 2 가 달린다 (레인 수는 설정에서 · M1-1217-AC).
const laneParent = (i) => PARENT.replace('-1500-', `-15${String(i).padStart(2, '0')}-`); // i ≥ 1 · 시각 칸만 다르다

test.beforeAll(async ({ request }) => {
  if (!CHANNEL || /curiocity-live/.test(CHANNEL)) throw new Error('SIM_CHANNEL_DIR = 시험 채널 clone 이 필요합니다');
  const cfg = await (await request.get('/sim-config.json')).json();
  const apps = cfg.apps ?? cfg.adapter?.apps ?? cfg.config?.apps;
  lanes = (apps ?? []).filter((a) => a?.id);
  // 오케는 앱 자리(<종류>/<어댑터 id>/…)에 올린다 — 옛 평평한 자리는 legacy_flat 앱만 읽는다 (견본 앱은 안 읽음 · M1-1217-AC).
  appId = cfg.config?.id ?? cfg.id ?? cfg.adapter?.id;
  if (!appId) throw new Error('sim-config.json 에 어댑터 id 가 없음');
  lane = lanes[0];
  if (!lane?.id) throw new Error('sim-config.json 에 레인이 없음');
  const at = new Date().toISOString();
  const family = (parent, l) => {
    const prop = (n) => ({
      [`proposals/${appId}/${parent}/${n}/index.html`]: html(n),
      [`proposals/${appId}/${parent}/${n}/meta.json`]: { bubble: parent, n, at, title: '시안 ' + n, base: { code: {}, at }, changes: [{ app: l.id, screen: 's', testid: 'target-btn' }], on_top_of: null },
    });
    return {
      [`bubbles/${appId}/${parent}.json`]: { id: parent, app_id: appId, at, step_id: '1', targets: [{ app: l.id, testid: 'target-btn' }], testid: [{ app: l.id, testid: 'target-btn' }], kind: 'change', want_proposal: true, text: '부모 말풍선 — 단추를 바꾸고 싶어', expected: null },
      ...prop(1), ...prop(2),
    };
  };
  // 첫 레인 = PARENT (원래 시험) · 나머지 레인은 레인마다 부모 하나씩.
  okeAdds(Object.assign({}, ...lanes.map((l, i) => family(i === 0 ? PARENT : laneParent(i), l))));
});

test.beforeEach(async ({ page }) => {
  errors = [];
  intake = () => null;
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  // 접수 기록 — 진짜 길(/sim/intake)의 응답만 흉내 낸다. 상태 문구는 intake.js 사다리가 짓는다.
  await page.route('**/sim/intake?*', (route) => {
    const ids = new URL(route.request().url()).searchParams.get('ids')?.split(',').filter(Boolean) ?? [];
    route.fulfill({ json: { ok: true, items: Object.fromEntries(ids.map((id) => [id, intake(id)])), watch: null, acked: [] } });
  });
  await page.goto('/');
  await page.evaluate(() => { localStorage.removeItem('__shell_walk__'); localStorage.setItem('sim.sidebar.open', '1'); });
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.__shell_state__?.appIds?.length ?? 0)).toBeGreaterThan(0);
  await page.waitForTimeout(1500);
});
test.afterEach(() => expect(errors.filter((m) => /is not defined|is not a function|Cannot read/.test(m))).toEqual([]));

const got = (page) => page.evaluate(async () => { while (_updateAsking) await new Promise((r) => setTimeout(r, 50)); return checkUpdates(); });
const mock = (page, l = lane) => page.frameLocator(`[data-testid-pp-mock="${l.id}"]`).frameLocator('iframe');
// 가로 스크롤 0 — 문서 전체와 (있으면) 말풍선 팝업 · 제안 띠가 화면 폭 안에 든다.
const sideScroll = (page) => page.evaluate(() => {
  const se = document.scrollingElement ?? document.documentElement, out = {};
  out.doc = Math.max(0, se.scrollWidth - se.clientWidth);
  out.body = Math.max(0, document.body.scrollWidth - document.body.clientWidth);
  for (const sel of ['[data-testid-bubble-popover]', '.pp-band', '[data-testid-pp-chain]']) {
    for (const el of document.querySelectorAll(sel)) {
      const r = el.getBoundingClientRect();
      if (r.width === 0) continue;
      out[sel] = Math.max(out[sel] ?? 0, Math.round(Math.max(0, r.right - window.innerWidth, -r.left)));
    }
  }
  return out;
});
const expectNoSideScroll = async (page, where) => {
  const got = await sideScroll(page);
  expect(Object.values(got).every((v) => v === 0), `${where} 가로로 넘침: ${JSON.stringify(got)}`).toBe(true);
};
// 걸은 한 단계 · 레인 위 대상 고르기 — 다리(bridge)가 보내는 것과 같은 메시지 (앱 단추 이름을 가정하지 않는다).
const bridgeSays = (page, msg) => page.evaluate((m) => window.postMessage(m, '*'), msg);
async function walkOneStep(page, l) {
  await bridgeSays(page, { type: 'sim:ui', app: l.id, kind: 'click', testid: 'target-btn', label: '단추', screen: '/' });
  await expect.poll(() => page.evaluate(() => window.__shell_state__.steps.length)).toBeGreaterThan(0);
}
async function judgedBubbleOn(page, l, text) {
  await bridgeSays(page, { type: 'sim:select', app: l.id, items: [{ testid: 'target-btn', name: 'target-btn', text: '단추', rect: { x: 10, y: 10, w: 80, h: 40 } }] });
  await expect(page.locator('#draft-popover')).toBeVisible();
  await page.locator('#draft-popover').fill(text);
  await tid(page, 'bubble-popover-save').click();
}

test('제안 2 위 Shift+클릭 → 팝업 머리 · 보낸 말풍선 on_proposal.n=2 · 사이드바 줄기', async ({ page }) => {
  await got(page);
  // 사이드바 '제안' 칸 — 되물음 전: 부모 아래 제안 1 · 제안 2
  const chain = tid(page, 'pp-chain-line', PARENT);
  await expect(chain).toContainText('제안 1 · 제안 2');
  await expect(tid(chain, 'pp-chain-kid')).toHaveCount(0);

  // 제안 2 눌러보기 → 시안 위 Shift+클릭
  await tid(page, 'pp-count').click();
  await tid(tid(page, 'pp-item', PARENT), 'pp-try', '2').click();
  await expect(tid(page, 'pp-band', '2')).toBeVisible();
  await mock(page).getByTestId('target-btn').click({ modifiers: ['Shift'] });
  await expect(tid(page, 'pp-pop-head', '2')).toHaveText('제안 2 위에 다는 말 — 보내면 이걸 바탕으로 다시 제안해요');
  await expect(tid(page, 'bubble-kind', 'change')).toHaveAttribute('aria-pressed', 'true');
  await shot(page, 'reproposal-1-popover-head', page.locator('[data-testid-bubble-popover]'));
  await page.locator('#draft-popover').fill('제안 2 좋은데 글자만 더 크게');
  await tid(page, 'bubble-popover-save').click();
  await expect(tid(page, 'pp-pop-head')).toHaveCount(0); // 저장하면 팝업이 닫힌다

  // 보내기 — 화면이 보낸 것(대상의 proposal · want_proposal) · 채널에 저장된 것(맨 위 on_proposal · chain)
  const sent = page.waitForRequest((r) => r.url().endsWith('/sim/inbox') && r.method() === 'POST');
  const done = page.waitForResponse((r) => r.url().endsWith('/sim/inbox') && r.request().method() === 'POST');
  await page.evaluate(() => window.sendToOke());
  const body = (await sent).postDataJSON(), reply = await (await done).json();
  expect(reply.ok).toBe(true);
  const mine = body.bubbles.find((b) => b.text === '제안 2 좋은데 글자만 더 크게');
  expect(mine).toMatchObject({ kind: 'change', want_proposal: true, targets: [{ app: lane.id, proposal: { bubble: PARENT, n: 2 } }] });
  const id = Object.values(reply.bubble_ids ?? {})[0];
  expect(id).toMatch(/^BB-/);
  const rec = savedBubble(id);
  expect(rec).toMatchObject({ on_proposal: { bubble: PARENT, n: 2 }, chain_from_bubble_id: PARENT, kind: 'change', want_proposal: true });
  expect(Object.keys(rec)[0]).toBe('on_proposal');

  // 사이드바 줄기 — 되물음 1 · 접수 기록 없음 = intake.js 사다리 "접수 기다리는 중"
  await tid(page, 'pp-back').click();
  await got(page);
  const kid = tid(chain, 'pp-chain-kid', '2');
  await expect(kid).toHaveCount(1);
  await expect(kid).toContainText('→ 되물음 1 (제안 2)');
  await expect(kid).toHaveAttribute('data-intake-state', 'waiting');
  await expect(kid).toContainText('접수 기다리는 중');
  // 감시 장치가 받았다 → 같은 사다리의 "접수됨"
  intake = (x) => (x === id ? { state: 'received', task: 'M9-TEST-A', hub: 'm9' } : null);
  await got(page);
  await page.evaluate(() => loadProposals().then(() => render()));
  await expect(kid).toHaveAttribute('data-intake-state', 'received');
  await expect(kid).toContainText('접수됨 · M9-TEST-A');
  await shot(page, 'reproposal-2-sidebar-chain', tid(page, 'pp-chain', PARENT));
});

test('모든 레인: 시안 위 팝업 · 제안 띠 · 사이드바 줄기 — 가로 스크롤 0 (M1-1217-AC · nit 3)', async ({ page }) => {
  await got(page);
  await expectNoSideScroll(page, '처음 화면');
  for (const [i, l] of lanes.entries()) {
    const parent = i === 0 ? PARENT : laneParent(i);
    await expect(tid(page, 'pp-chain-line', parent), `${l.id} 레인 부모 줄기`).toContainText('제안 1 · 제안 2');
    await tid(page, 'pp-count').click();
    await tid(tid(page, 'pp-item', parent), 'pp-try', '1').click();
    await expect(tid(page, 'pp-band', '1')).toBeVisible();
    await expectNoSideScroll(page, `${l.id} 레인 제안 띠`);
    await mock(page, l).getByTestId('target-btn').click({ modifiers: ['Shift'] });
    await expect(tid(page, 'pp-pop-head', '1')).toBeVisible();
    await expectNoSideScroll(page, `${l.id} 레인 시안 위 팝업`);
    await shot(page, `reproposal-lane-${l.id}`);
    await tid(page, 'bubble-popover-cancel').click();
    await expect(tid(page, 'pp-pop-head')).toHaveCount(0);
    await tid(page, 'pp-back').click();
    await expect(tid(page, 'pp-band')).toHaveCount(0);
  }
  await expectNoSideScroll(page, '돌아온 화면 · 사이드바 줄기');
});

test('[실패로 종료] 길에서도 시안 위 말풍선에 on_proposal · chain_from_bubble_id (M1-1217-AC · nit 4)', async ({ page }) => {
  await got(page);
  await walkOneStep(page, lane);
  await judgedBubbleOn(page, lane, '실패 길 — 이 단추 값이 틀려');
  // 제안 2 위에 말풍선 하나 더 (보내지 않은 채로 실패 저장에 실려 간다)
  await tid(page, 'pp-count').click();
  await tid(tid(page, 'pp-item', PARENT), 'pp-try', '2').click();
  await mock(page).getByTestId('target-btn').click({ modifiers: ['Shift'] });
  await expect(tid(page, 'pp-pop-head', '2')).toBeVisible();
  await page.locator('#draft-popover').fill('실패 길 — 제안 2 는 단추를 왼쪽으로');
  await tid(page, 'bubble-popover-save').click();
  await tid(page, 'pp-back').click();

  await tid(page, 'end-fail').click();
  await expect(tid(page, 'fail-panel')).toBeVisible();
  await expectNoSideScroll(page, '실패 팝업');
  await shot(page, 'reproposal-3-fail-panel');
  const sent = page.waitForRequest((r) => r.url().endsWith('/sim/failures') && r.method() === 'POST');
  const done = page.waitForResponse((r) => r.url().endsWith('/sim/failures'));
  await tid(page, 'fp-save').click();
  const body = (await sent).postDataJSON(), reply = await (await done).json();
  expect(reply).toMatchObject({ ok: true });
  expect(reply.case_id).toMatch(/^FC-/);
  const onTop = body.bubbles.find((b) => b.text === '실패 길 — 제안 2 는 단추를 왼쪽으로');
  expect(onTop?.targets?.[0]).toMatchObject({ app: lane.id, proposal: { bubble: PARENT, n: 2 } });

  // 채널: 케이스에 실린 말풍선 번호 → bubbles/<id>.json
  const kase = savedFile(path.join(reply.case_id, 'case.json')); // fails/<case>/ 또는 fails/<앱>/<case>/
  expect(kase?.bubbles?.length).toBe(2);
  const idOf = (text) => kase.bubbles.find((b) => b.text === text)?.id;
  const rec = savedBubble(idOf('실패 길 — 제안 2 는 단추를 왼쪽으로'));
  expect(rec).toMatchObject({ on_proposal: { bubble: PARENT, n: 2 }, chain_from_bubble_id: PARENT, fail_case_id: reply.case_id });
  expect(Object.keys(rec)[0]).toBe('on_proposal');
  // 보통 말풍선은 예전 모양 그대로 (null)
  const plain = savedBubble(idOf('실패 길 — 이 단추 값이 틀려'));
  expect(plain).toMatchObject({ on_proposal: null, chain_from_bubble_id: null, fail_case_id: reply.case_id });
});
