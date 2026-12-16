// M2-1213-AM (D8) — 화면 제안: 말풍선 밑에 쌓임 · 눌러보기 띠 · 보는 동안 기록 안 함 · 이걸로 · 시안이 승인 주소를 못 부름.
// 실행: npx playwright test -c scripts/__tests__/sim-flow2-proposal (스스로 새 DB · 빈 채널로 한 벌 띄운다). SHOT_DIR 를 주면 화면과 시안을 찍는다.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const CHANNEL = process.env.SIM_CHANNEL_DIR, INBOX = process.env.SIM_INBOX, SHOTS = process.env.SHOT_DIR;
const MOCK = path.resolve(import.meta.dirname, '../../../sim/design/flow-20261212/Tabs.dc.html');
const git = (cwd, ...a) => execFileSync('git', a, { cwd, stdio: 'pipe' }).toString().trim();
const card = (page) => page.frameLocator('#frame-pos').locator('[data-testid^="product-handle_"][data-testid$="_card"]').filter({ hasText: /croissant/i }).first();
const addToCart = (page) => page.frameLocator('#frame-pos').getByTestId('product-detail-add-to-cart');
const tid = (root, name, value) => root.locator(value === undefined ? `[data-testid-${name}]` : `[data-testid-${name}="${value}"]`);
const shot = (target, name) => (SHOTS ? target.screenshot({ path: path.join(SHOTS, name + '.png') }) : null);
const pick = (bb) => { try { return JSON.parse(fs.readFileSync(path.join(CHANNEL, 'picks', bb + '.json'), 'utf8')); } catch { return null; } };

function okeAdds(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oke-'));
  try {
    git(dir, 'clone', '-q', git(CHANNEL, 'remote', 'get-url', 'origin'), 'c');
    const c = path.join(dir, 'c');
    for (const [rel, data] of Object.entries(files)) {
      if (data === null) { git(c, 'rm', '-rq', rel); continue; } // 거둬들이기
      fs.mkdirSync(path.dirname(path.join(c, rel)), { recursive: true });
      fs.writeFileSync(path.join(c, rel), typeof data === 'string' ? data : JSON.stringify(data));
    }
    git(c, 'add', '-A');
    git(c, '-c', 'user.name=oke', '-c', 'user.email=oke@test', 'commit', '-qm', 'oke');
    git(c, 'push', '-q', 'origin', 'HEAD');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
let seq = 0;
const newId = () => 'BB-20261213-13' + String(++seq).padStart(2, '0') + '-' + Math.random().toString(16).slice(2, 6).padEnd(4, '0');
const bubble = (id, more = {}) => ({ id, at: new Date().toISOString(), step: 1, where: 'POS · 장바구니 · 결제 버튼', targets: [{ app: 'pos', testid: 'pay-btn' }], kind: 'change', text: '결제 버튼이 작아서 잘 안 눌려. 더 크게 하고 싶어.', expected: null, ...more });
const html = (n, script = '') => `<!doctype html><html><head><title>시안</title></head><body style="margin:0;font:24px system-ui;background:#f6f1ff"><h1 style="padding:24px">시안 ${n}</h1>
<button data-testid="pay-btn" style="margin:24px;padding:32px 64px;font-size:32px" onclick="this.textContent='눌림'">결제</button><input data-testid="memo" style="font-size:24px">${script}</body></html>`;
const proposal = (id, n, { app = 'pos', script } = {}) => ({
  [`proposals/${id}/${n}/index.html`]: html(n, script),
  [`proposals/${id}/${n}/meta.json`]: { bubble: id, n, at: new Date().toISOString(), title: n === 1 ? '결제 버튼을 두 배로' : '결제 버튼을 아래 전체 폭으로', base: { code: { pos: 'abcdef1' }, at: '2026-12-13T05:00:00Z' }, changes: [{ app, screen: 'cart', testid: 'pay-btn' }], on_top_of: null },
});

let errors;
const open = async (page) => {
  await page.goto('/');
  await card(page).waitFor({ timeout: 45_000 });
  await page.waitForTimeout(1500);
};
const got = (page) => page.evaluate(async () => { while (_updateAsking) await new Promise((r) => setTimeout(r, 50)); return checkUpdates(); }); // 30초마다 받는 것과 겹치면 그냥 돌아온다
const walk = (page) => page.evaluate(() => JSON.stringify([window.__shell_state__.steps, window.__shell_state__.stepShots, window.__shell_state__.stepScreenAfter]));
const steps = (page) => page.evaluate(() => window.__shell_state__.steps.length);
const mock = (page, app = 'pos') => page.frameLocator(`[data-testid-pp-mock="${app}"]`).frameLocator('iframe'); // 틀 → 시안
// 걷던 길에 이미 보낸 말풍선이 있는 것처럼
const addSent = (page, id, kind = 'change') => page.evaluate(([bb, k]) => {
  const s = window.__shell_state__;
  s.bubbles.push({ id: s.bubbles.length + 1, step: 1, text: '결제 버튼을 더 크게', where: 'POS · 결제 버튼', targets: [], kind: k, sent: true, channel_id: bb });
  setBubblesVisible(true);
}, [id, kind]);

test.beforeAll(() => { if (!CHANNEL || /curiocity-live/.test(CHANNEL)) throw new Error('SIM_CHANNEL_DIR = 시험 채널 clone 이 필요합니다'); });
test.beforeEach(({ page }) => { errors = []; page.setDefaultTimeout(20_000); page.on('pageerror', (e) => errors.push(e.message)); page.on('dialog', (d) => d.accept()); });
test.afterEach(() => { expect(errors.filter((m) => /is not defined|is not a function|Cannot read/.test(m))).toEqual([]); });

test('제안 0개 → 2개: 말풍선 밑에 쌓인다 · 화면 바꾸기가 아니면 기다린다는 말도 없다', async ({ page }) => {
  const id = newId(), wrong = newId();
  okeAdds({ [`bubbles/${id}.json`]: bubble(id), [`bubbles/${wrong}.json`]: bubble(wrong, { kind: 'wrong' }) });
  await open(page);
  await card(page).click();
  await expect.poll(() => steps(page)).toBe(1);
  await got(page);
  await addSent(page, id);
  await addSent(page, wrong, 'wrong');
  await expect(tid(page, 'pp-count')).toHaveCount(0);
  await expect(tid(page, 'pp-none', id).first()).toContainText('제안 1 · 제안 2');
  await expect(tid(page, 'pp-none', wrong)).toHaveCount(0);
  okeAdds({ ...proposal(id, 1), ...proposal(id, 2) });
  await got(page);
  await expect(tid(page, 'pp-count')).toHaveText('제안 골라줘 1');
  const under = tid(page, 'proposals', id).first();
  await expect(tid(under, 'proposal')).toHaveCount(2);
  expect(await under.evaluate((n) => n.scrollWidth - n.clientWidth)).toBeLessThanOrEqual(1);
  await under.scrollIntoViewIfNeeded();
  await shot(page, '1-under-bubble');
});

test('눌러보기 → 띠 → 시안을 눌러도 · 진짜 화면을 눌러도 단계가 안 늘어남 → 돌아오면 걷던 길 그대로', async ({ page }) => {
  const id = newId();
  okeAdds({ [`bubbles/${id}.json`]: bubble(id), ...proposal(id, 1), ...proposal(id, 2) });
  await open(page);
  await card(page).click();
  await expect.poll(() => steps(page)).toBe(1);
  await page.waitForTimeout(2500); // 단계 뒤의 값 · 사진 모으기가 끝난 뒤를 견준다
  await got(page);
  await addSent(page, id);
  const before = await walk(page);
  const app = await page.evaluate(() => document.getElementById('frame-pos').contentWindow.performance.timeOrigin);

  const under = tid(page, 'proposals', id).first();
  await tid(under, 'pp-try', '1').click();
  await expect(tid(page, 'pp-band')).toContainText('제안 1 을 보는 중 · 진짜 코드가 아니에요');
  await expect(tid(tid(under, 'proposal', '1'), 'pp-seeing')).toBeVisible();
  await mock(page).getByTestId('pay-btn').click();
  await expect(mock(page).getByTestId('pay-btn')).toHaveText('눌림');
  await mock(page).getByTestId('memo').fill('abc');
  await expect(tid(page, 'pp-veil', 'cd')).toBeVisible();
  expect(await page.evaluate(() => ['pos', 'cd'].map((a) => document.getElementById('frame-' + a).inert))).toEqual([true, true]);
  // 다시 그려도 시안이 새로 열리지 않는다
  await page.evaluate(() => window.render());
  await expect(mock(page).getByTestId('pay-btn')).toHaveText('눌림');
  // 시안이 걸은 척해도 안 들어간다
  await mock(page).locator('body').evaluate(() => { for (const type of ['sim:ui', 'sim:done', 'sim:capture']) window.parent.postMessage({ type, app: 'pos', kind: 'click', testid: 'x', label: 'x' }, '*'); });
  // 진짜 앱에서 온 누름도 보는 동안은 적지 않는다
  await page.frameLocator('#frame-pos').locator('body').evaluate(() => window.parent.postMessage({ type: 'sim:ui', app: 'pos', kind: 'click', testid: 'x', label: 'x' }, '*'));
  await page.waitForTimeout(600);
  expect(await walk(page)).toBe(before);
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, '2-band');

  await tid(page, 'pp-other', '2').click();
  await expect(tid(page, 'pp-band')).toContainText('제안 2 를 보는 중');
  await expect(mock(page).getByRole('heading')).toHaveText('시안 2');
  await tid(page, 'pp-back').click();
  await expect(tid(page, 'pp-band')).toHaveCount(0);
  await expect(page.locator('.pp-mock, .pp-veil')).toHaveCount(0);
  expect(await walk(page)).toBe(before);
  expect(await page.evaluate(() => document.getElementById('frame-pos').contentWindow.performance.timeOrigin)).toBe(app); // 앱이 다시 열리지 않았다
  await addToCart(page).click();
  await expect.poll(() => steps(page)).toBe(2); // 이어서 걸으면 다시 기록된다
});

test('[이걸로] → 새로고침 뒤 유지 → 바꿔 고르기 · 말풍선마다 따로', async ({ page }) => {
  const a = newId(), b = newId();
  okeAdds({ [`bubbles/${a}.json`]: bubble(a), [`bubbles/${b}.json`]: bubble(b, { text: '글씨를 크게' }), ...proposal(a, 1), ...proposal(a, 2), ...proposal(b, 1) });
  await open(page);
  await got(page);
  await tid(page, 'pp-count').click();
  const one = tid(page, 'pp-item', a), other = tid(page, 'pp-item', b);
  await expect(tid(one, 'pp-state', 'choosing')).toHaveText('고르는 중');
  await shot(page, '3-panel');
  // 저장이 안 되면 이유가 보이고 다시 누를 수 있다
  await page.route('**/sim/picks/**', (r) => r.abort());
  await tid(one, 'pp-pick', '1').click();
  await expect(tid(one, 'pp-error')).toContainText('저장하지 못했어요');
  await page.unroute('**/sim/picks/**');
  // 창에서 눌러보고 띠에서 고른다
  await tid(one, 'pp-try', '1').click();
  await expect(tid(page, 'pp-panel')).toHaveCount(0);
  await tid(tid(page, 'pp-band'), 'pp-pick', '1').click();
  await expect(tid(tid(page, 'pp-band'), 'pp-pick', '1')).toHaveText('✓ 골랐어요');
  expect(pick(a)).toMatchObject({ bubble: a, n: 1, by: 'kyu' });

  await open(page);
  await got(page);
  await expect(tid(page, 'pp-band')).toHaveCount(0); // 새로고침하면 지금 코드로
  await tid(page, 'pp-count').click();
  await expect(tid(one, 'pp-state', 'picked')).toHaveText('제안 1 고름');
  await tid(one, 'pp-pick', '2').click();
  await expect(tid(one, 'pp-state', 'picked')).toHaveText('제안 2 고름');
  expect(pick(a).n).toBe(2);
  expect(pick(b)).toBe(null);
  await expect(tid(other, 'pp-state', 'choosing')).toHaveText('고르는 중');
  await shot(page, '4-picked');
  // 고른 뒤에 새 제안이 오면 다시 알린다
  okeAdds(proposal(a, 3));
  await got(page);
  await expect(tid(one, 'pp-state')).toHaveText('새 제안이 왔어요');
  await page.keyboard.press('Escape');
  await expect(tid(page, 'pp-panel')).toHaveCount(0);
});

test('시안 위에서 Shift+클릭 → 어느 제안인지 적힌 "화면 바꾸기" 말풍선 · 진짜 화면 사진은 안 붙는다', async ({ page }) => {
  const id = newId();
  okeAdds({ [`bubbles/${id}.json`]: bubble(id), ...proposal(id, 1) });
  await open(page);
  await card(page).click();
  await expect.poll(() => steps(page)).toBe(1);
  await got(page);
  await tid(page, 'pp-count').click();
  await tid(tid(page, 'pp-item', id), 'pp-try', '1').click();
  await mock(page).getByTestId('pay-btn').click({ modifiers: ['Shift'] });
  await expect(tid(page, 'bubble-target')).toContainText('제안 1 · ');
  await expect(mock(page).getByTestId('pay-btn')).toHaveText('결제'); // 시안은 안 눌렸다
  await expect(tid(page, 'bubble-kind', 'change')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#draft-popover').fill('이 버튼은 좋은데 색이 진해');
  await shot(page, '5-bubble-on-proposal');
  await page.locator('#draft-popover').press('ControlOrMeta+Enter');
  await page.waitForTimeout(2000);
  const [made, shots] = await page.evaluate(() => [window.__shell_state__.bubbles.at(-1), window.__shell_state__.bubbleShots]);
  expect(made).toMatchObject({ kind: 'change', text: '이 버튼은 좋은데 색이 진해', targets: [{ app: 'pos', testid: 'pay-btn', proposal: { bubble: id, n: 1 } }] });
  expect(shots[made.id]).toBeUndefined();
  // 고르다 말고 돌아오면 시안의 대상은 남지 않는다
  await mock(page).getByTestId('pay-btn').click({ modifiers: ['Shift'] });
  await expect(tid(page, 'bubble-target')).toBeVisible();
  await tid(page, 'pp-back').click();
  expect(await page.evaluate(() => [window.__shell_state__.sel.length, window.__shell_state__.draftKind])).toEqual([0, 'wrong']);
  // 돌아온 뒤에는 진짜 화면에서 전처럼 (사진도)
  await addToCart(page).click({ modifiers: ['Shift'] });
  await expect(tid(page, 'bubble-target')).not.toContainText('제안');
  await expect.poll(() => page.evaluate(() => !!window.__shell_state__._pendingSelShot?.dataUrl)).toBe(true);
});

test('시안은 셸에도 서버에도 손을 못 댄다 · 두 화면을 바꾸는 시안은 두 자리에 뜬다', async ({ page }) => {
  const id = newId();
  const evil = `<script>window.tried=[];const t=(n,f)=>Promise.resolve().then(f).then(()=>tried.push(n+':열림'),()=>tried.push(n+':막힘'));
    window.done=Promise.all([t('셸',()=>window.parent.document.title),t('읽기',()=>fetch('/')),t('승인',()=>fetch('/sim/approvals',{method:'POST',body:'{}'})),t('고르기',()=>fetch('/sim/picks/${id}',{method:'POST',body:'{"n":1}'}))]);</script>`;
  const files = { [`bubbles/${id}.json`]: bubble(id), ...proposal(id, 1, { script: evil }) };
  files[`proposals/${id}/1/meta.json`].changes.push({ app: 'cd', screen: 'idle', testid: 'x' });
  okeAdds(files);
  await open(page);
  await got(page);
  const asked = [];
  page.on('request', (r) => { if (/approvals|picks/.test(r.url())) asked.push(r.url()); });
  await tid(page, 'pp-count').click();
  await tid(tid(page, 'pp-item', id), 'pp-try', '1').click();
  for (const app of ['pos', 'cd']) {
    await expect(mock(page, app).getByRole('heading')).toHaveText('시안 1');
    expect(await mock(page, app).locator('body').evaluate(async () => { await window.done; return [window.tried.sort(), new URLSearchParams(location.search).get('app')]; })).toEqual([['고르기:막힘', '셸:막힘', '승인:막힘', '읽기:막힘'].sort(), app]);
  }
  await expect(tid(page, 'pp-veil')).toHaveCount(0);
  expect(pick(id)).toBe(null);
  expect(fs.readdirSync(path.join(INBOX, 'approvals'))).toEqual([]);
});

// 한 단계 걷고 제안 1 을 눌러본 상태. before = 보기 전의 길.
async function walkedAndSeeing(page, files, id) {
  okeAdds(files);
  await open(page);
  await card(page).click();
  await expect.poll(() => steps(page)).toBe(1);
  await expect(addToCart(page)).toBeVisible();
  await page.waitForTimeout(2500);
  await got(page);
  const before = await walk(page);
  await tid(page, 'pp-count').click();
  await tid(tid(page, 'pp-item', id), 'pp-try', '1').click();
  await expect(mock(page).getByRole('heading')).toHaveText('시안 1');
  return before;
}
const inMock = (page, fn, arg) => mock(page).locator('body').evaluate(fn, arg);

// M2-1213-AP — 시안이 바깥에 할 수 있는 일을 하나씩 해 본다. 하나하나 뒤에 "걷던 길 · 진짜 앱 · 서버가 그대로"를 본다.
test('시안은 자기 틀 밖에 손댈 수 없다: 진짜 앱 누르기 · 바깥 창 · 이동 · 팝업 · 서버 요청', async ({ page, context }) => {
  const id = newId();
  const before = await walkedAndSeeing(page, { [`bubbles/${id}.json`]: bubble(id), ...proposal(id, 1) }, id);
  const at = () => page.evaluate(() => ['pos', 'cd'].map((a) => { const w = document.getElementById('frame-' + a).contentWindow; return [w.location.href, w.performance.timeOrigin]; }));
  const apps = await at(), shell = await page.evaluate(() => [location.href, performance.timeOrigin]);
  const writes = [], probes = [], popups = [];
  // 브라우저가 내보내기 전에 막은 것(csp)은 "보내려 함"으로만 잡히고 서버에 안 간다 — 그것만 뺀다
  page.on('request', (r) => { if (r.method() !== 'GET') writes.push(r); else if (/probe=AP|example\.com/.test(r.url())) probes.push(r); });
  page.on('requestfailed', (r) => { if (r.failure()?.errorText === 'csp') for (const l of [writes, probes]) if (l.includes(r)) l.splice(l.indexOf(r), 1); });
  context.on('page', (p) => popups.push(p.url()));
  const moved = [];
  page.on('framenavigated', (f) => { if (/probe=AP|example\.com/.test(f.url())) moved.push(f.url()); }); // 어느 칸이든 그 주소로 바뀌면
  const tries = {
    '진짜 앱의 담기 누르기': () => { for (let i = 0; i < top.frames.length; i++) top.frames[i].postMessage({ type: 'sim:do', action: { kind: 'click', selector: '[data-testid="product-detail-add-to-cart"]' } }, '*'); },
    '진짜 앱에 덧칠하기': () => { for (let i = 0; i < top.frames.length; i++) top.frames[i].postMessage({ type: 'sim:pins', items: [{ testid: 'product-detail-add-to-cart', label: '99' }] }, '*'); },
    '셸에 걸은 척하기': () => { for (const w of [parent, top]) for (const type of ['sim:ui', 'sim:done', 'sim:capture', 'sim:req']) w.postMessage({ type, app: 'pos', id: 'x', method: 'POST', path: '/sim/approvals', kind: 'click', testid: 'x', label: 'x' }, '*'); },
    '시안 속의 창이 셸에 걸은 척하기': () => { const f = document.createElement('iframe'); f.src = 'data:text/html,<script>top.postMessage({type:"sim:ui",app:"pos",kind:"click",testid:"x",label:"x"},"*")</' + 'script>'; document.body.append(f); },
    '다른 앱에서 고른 척하기': () => parent.postMessage({ type: 'sim:select', app: 'cd', items: [{ testid: 'x', name: 'x', rect: { x: 1, y: 1, w: 9, h: 9 } }] }, '*'),
    '셸 · 앱 · 틀을 다른 곳으로 보내기': () => { for (const w of [top, parent, ...Array.from({ length: top.frames.length }, (_, i) => top.frames[i])]) try { w.location.href = 'about:blank?probe=AP'; } catch { /* 막힘 */ } },
    '바깥 창을 바꾸는 링크': () => { for (const target of ['_top', '_parent']) { const a = document.createElement('a'); a.href = '/?probe=AP'; a.target = target; document.body.append(a); a.click(); } },
    '팝업': () => { window.open('/?probe=AP'); const a = document.createElement('a'); a.href = '/?probe=AP'; a.target = '_blank'; document.body.append(a); a.click(); },
    '서버에 요청': () => {
      const u = '/sim/updates?probe=AP';
      const each = [() => fetch(u).catch(() => {}), () => fetch('/sim/picks/x?probe=AP', { method: 'POST', mode: 'no-cors', body: '{}' }).catch(() => {}), () => navigator.sendBeacon(u, '{}'), () => { const x = new XMLHttpRequest(); x.open('DELETE', u); x.send(); }, () => new EventSource(u), () => new WebSocket('ws://' + new URL(location.href).host + u),
        () => { new Image().src = u; }, () => document.head.append(Object.assign(document.createElement('script'), { src: u })), () => document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: u })), () => document.body.append(Object.assign(document.createElement('iframe'), { src: u }))];
      for (const f of each) try { f(); } catch { /* 막힘 */ }
    },
    '폼 보내기': () => { for (const method of ['GET', 'POST']) { const f = Object.assign(document.createElement('form'), { method, action: '/sim/approvals' }); f.append(Object.assign(document.createElement('input'), { name: 'probe', value: 'AP' })); document.body.append(f); f.submit(); } },
  };
  const left = [];
  for (const [name, fn] of Object.entries(tries)) {
    await inMock(page, fn);
    await page.waitForTimeout(700);
    const now = { path: (await walk(page)) === before, apps: JSON.stringify(await at()) === JSON.stringify(apps), shell: JSON.stringify(await page.evaluate(() => [location.href, performance.timeOrigin])) === JSON.stringify(shell), pins: await page.frameLocator('#frame-pos').getByText('99', { exact: true }).count(), sel: await page.evaluate(() => window.__shell_state__.sel.length), writes: writes.splice(0).map((q) => q.method() + ' ' + q.url() + ' ' + (q.failure()?.errorText ?? '')), probes: probes.splice(0).map((q) => q.url() + ' ' + (q.failure()?.errorText ?? '')), popups: popups.splice(0) };
    const ok = now.path && now.apps && now.shell && !now.pins && !now.sel && !now.writes.length && !now.probes.length && !now.popups.length;
    console.log((ok ? '  막힘 · ' : '  뚫림 · ') + name + (ok ? '' : ' · ' + JSON.stringify(now)));
    if (!ok) left.push(name);
  }
  // 자기 자리를 다른 페이지로 바꾸기 — 안 나가고, 시안의 처음 화면으로 돌아온다
  for (const url of ['/?probe=AP', '/pos/?probe=AP', '/sim/updates?probe=AP', 'https://example.com/']) {
    await mock(page).getByTestId('pay-btn').click();
    await inMock(page, (_body, u) => { setTimeout(() => { location.href = u; }, 0); }, url);
    await page.waitForTimeout(900);
    const home = await mock(page).getByTestId('pay-btn').textContent({ timeout: 3000 }).catch(() => '없음'), went = [...probes.splice(0), ...moved.splice(0)];
    console.log((home === '결제' && !went.length ? '  막힘 · ' : '  뚫림 · ') + '이동 ' + url + ' · 시안 = ' + home + ' · 나간 것 ' + went.length);
    if (home !== '결제' || went.length) { left.push('이동 ' + url); await tid(page, 'pp-back').click(); await tid(page, 'pp-count').click(); await tid(tid(page, 'pp-item', id), 'pp-try', '1').click(); }
  }
  expect(left).toEqual([]);
  await tid(page, 'pp-back').click();
  await expect(addToCart(page)).toBeVisible();
  expect(await walk(page)).toBe(before);
  // 셸이 시키는 것은 그대로 된다
  await page.evaluate(() => document.getElementById('frame-pos').contentWindow.postMessage({ type: 'sim:do', action: { kind: 'click', selector: '[data-testid="product-detail-add-to-cart"]' } }, '*'));
  await expect.poll(() => writes.length).toBeGreaterThan(0);
});

test('시안 안에서 누르고 화면이 바뀌는 것은 그대로 된다', async ({ page }) => {
  const id = newId();
  const script = `<a data-testid="go-hash" href="#two">둘째</a> <a data-testid="go-page" href="?screen=3">셋째</a><p data-testid="where"></p>
    <script>const show=()=>{document.querySelector('[data-testid=where]').textContent=location.hash||new URLSearchParams(location.search).get('screen')||'처음'};addEventListener('hashchange',show);show();</script>`;
  const before = await walkedAndSeeing(page, { [`bubbles/${id}.json`]: bubble(id), ...proposal(id, 1, { script }) }, id);
  const where = mock(page).getByTestId('where');
  await expect(where).toHaveText('처음');
  await mock(page).getByTestId('go-hash').click();
  await expect(where).toHaveText('#two');
  await mock(page).getByTestId('go-page').click();
  await expect(where).toHaveText('3');
  await page.waitForTimeout(800);
  await expect(where).toHaveText('3'); // 처음으로 되돌려지지 않는다
  await mock(page).getByTestId('pay-btn').click();
  await expect(mock(page).getByTestId('pay-btn')).toHaveText('눌림');
  expect(await walk(page)).toBe(before);
  // 옮겨 간 화면에서도 Shift+클릭 말풍선이 달린다 (M3-1214-L)
  await mock(page).getByTestId('pay-btn').click({ modifiers: ['Shift'] });
  await expect(tid(page, 'bubble-target')).toContainText('제안 1 · ');
});

test('보던 제안이 거둬지거나 · 못 읽거나 · 바뀌어도 띠와 돌아가기는 남고, 돌아오면 걷던 자리 그대로', async ({ page }) => {
  const id = newId(), two = newId(), now = () => page.evaluate(() => document.getElementById('frame-pos').contentWindow.performance.timeOrigin);
  const before = await walkedAndSeeing(page, { [`bubbles/${id}.json`]: bubble(id), [`bubbles/${two}.json`]: bubble(two), ...proposal(id, 1), ...proposal(id, 2), ...proposal(two, 1) }, id);
  const app = await now(), band = tid(page, 'pp-band');
  const stillThere = async () => {
    await expect(band).toBeVisible();
    await expect(tid(band, 'pp-back')).toBeEnabled();
    await page.frameLocator('#frame-pos').locator('body').evaluate(() => window.parent.postMessage({ type: 'sim:ui', app: 'pos', kind: 'click', testid: 'x', label: 'x' }, '*'));
    await page.waitForTimeout(400);
    expect(await walk(page)).toBe(before);
  };
  // 서버가 목록을 못 준다
  await page.route('**/sim/proposals', (r) => r.abort());
  okeAdds({ 'note.txt': id });
  await got(page);
  await stillThere();
  await expect(tid(band, 'pp-gone')).toHaveCount(0);
  await page.unroute('**/sim/proposals');
  // 같은 번호의 내용이 바뀐다 → 안 본 것은 못 고르고, 바뀐 것을 볼 수 있다
  await page.waitForTimeout(20);
  okeAdds({ ...proposal(id, 1), [`proposals/${id}/1/index.html`]: html('1 새것') });
  await got(page);
  await stillThere();
  await expect(tid(band, 'pp-newer')).toHaveText('이 제안이 바뀌었어요');
  await expect(tid(band, 'pp-pick')).toHaveCount(0);
  await tid(band, 'pp-other', '1').click();
  await expect(mock(page).getByRole('heading')).toHaveText('시안 1 새것');
  await expect(tid(band, 'pp-pick', '1')).toBeVisible();
  // 거둬진다 — 다른 제안은 남아 있다
  okeAdds({ [`proposals/${id}/1`]: null });
  await got(page);
  await stillThere();
  await expect(tid(band, 'pp-gone')).toHaveText('이 제안은 거둬졌어요');
  await expect(tid(band, 'pp-pick')).toHaveCount(0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, '6-gone');
  await tid(band, 'pp-other', '2').click();
  await expect(band).toContainText('제안 2 를 보는 중');
  await expect(tid(band, 'pp-gone')).toHaveCount(0);
  // 시안 파일만 없어진다 · 이어서 말풍선까지 통째로 없어진다
  okeAdds({ [`proposals/${id}/2/index.html`]: null });
  await got(page);
  await stillThere();
  await expect(tid(band, 'pp-gone')).toBeVisible();
  okeAdds({ [`proposals/${id}`]: null, [`bubbles/${id}.json`]: null });
  await got(page);
  await stillThere();
  await tid(band, 'pp-back').click();
  await expect(page.locator('.pp-band, .pp-mock, .pp-veil')).toHaveCount(0);
  expect(await walk(page)).toBe(before);
  expect(await now()).toBe(app);
  await addToCart(page).click();
  await expect.poll(() => steps(page)).toBe(2);
});

test('시안에는 "틀림"을 달 수 없다 · 보는 중에 새로 시작하면 지금 코드로 돌아온다', async ({ page }) => {
  const id = newId();
  await walkedAndSeeing(page, { [`bubbles/${id}.json`]: bubble(id), ...proposal(id, 1) }, id);
  await mock(page).getByTestId('pay-btn').click({ modifiers: ['Shift'] });
  await tid(page, 'bubble-kind', 'wrong').click();
  await expect(tid(page, 'bubble-kind', 'change')).toHaveAttribute('aria-pressed', 'true');
  await expect(tid(page, 'pp-band')).toContainText('"틀림"을 달 수 없어요');
  await page.evaluate(() => { takeEvidence(); render(); }); // [버리기]가 부르는 것
  await expect(page.locator('.pp-band, .pp-mock, .pp-veil')).toHaveCount(0);
  expect(await page.evaluate(() => document.getElementById('frame-pos').inert)).toBe(false);
});

test('시안 사진 (나란히 보기용)', async ({ page }) => {
  test.skip(!SHOTS, 'SHOT_DIR 를 줄 때만');
  // dc.html 은 캔버스의 support.js 가 있어야 그려진다 — 이 장은 값이 다 적혀 있어 알맹이만 꺼내면 같다
  const src = fs.readFileSync(MOCK, 'utf8');
  await page.setContent('<!doctype html><meta charset="utf-8">' + /<style>[\s\S]*?<\/style>/.exec(src)[0] + /<\/helmet>([\s\S]*?)<\/x-dc>/.exec(src)[1]);
  await shot(page, 'mock-Tabs');
});
