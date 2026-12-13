// M2-1213-AF (D7a) — 경로 목록: 찾기 · 지우기 · 실제 상태.
// 실행: npx playwright test -c scripts/__tests__/sim-flow2-library (스스로 새 DB · 빈 채널로 한 벌 띄운다)
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { lastInboxWrite } from '../../ds-core.mjs';
import { selectPaths } from '../../../sim/core/replay/select.mjs';

const CHANNEL = process.env.SIM_CHANNEL_DIR, INBOX = process.env.SIM_INBOX, SHOTS = process.env.SHOT_DIR;
const git = (...a) => execFileSync('git', ['-c', 'user.name=oke', '-c', 'user.email=oke@test', ...a], { cwd: CHANNEL, stdio: 'pipe' }).toString().trim();
const tid = (page, name, value) => page.locator(value === undefined ? `[data-testid-${name}]` : `[data-testid-${name}="${value}"]`);
const at = (...p) => path.join(CHANNEL, ...p);
const shot = (page, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png` }) : null);
const put = (rel, data) => { fs.mkdirSync(path.dirname(at(rel)), { recursive: true }); fs.writeFileSync(at(rel), typeof data === 'string' ? data : JSON.stringify(data)); };
const TRACE = [{ n: 1, app: 'pos', screen: 'sell', testid: 'x', label: 'Croissant' }, { n: 2, app: 'pos', screen: 'cart', testid: 'cart-pay', label: 'Checkout' }].map((s) => JSON.stringify(s) + '\n').join('');
const bubble = (n, text, kind = 'wrong') => ({ id: `BB-20261212-1643-000${n}`, at: '2026-12-12T09:43:00Z', step: 2, kind, text, expected: kind === 'wrong' ? 'Rp 2.800' : null, targets: [{ app: 'pos', testid: 'cart-pay' }] });
const B = [null, bubble(1, '포인트가 안 나와'), bubble(2, '버튼을 더 크게', 'change'), bubble(3, '합계가 달라'), bubble(4, '글자가 겹쳐'), bubble(5, '이름이 이상해')];
const CASES = [
  ['FC-sent', '2026-12-12T09:43:00Z', '판매 → 장바구니 → 결제 수단', [B[1], B[2]]],
  ['FC-fixing', '2026-12-11T03:00:00Z', '판매 → 번호 입력', [B[3]]],
  ['FC-check', '2026-12-10T03:00:00Z', '판매 → 본인 확인', [B[4]]],
  ['FC-solved', '2026-11-30T18:30:00Z', '판매 → 할인', [B[5]]], // 자카르타로는 12월 1일
];

test.beforeAll(() => { if (!CHANNEL || /curiocity-live|projects\/curiocity-sim-channel/.test(CHANNEL)) throw new Error('SIM_CHANNEL_DIR = 시험 채널 clone 이 필요합니다'); });
test.beforeEach(async ({ page }) => {
  for (const d of ['paths', 'fails', 'bubbles', 'acks', 'replies', 'verdicts', 'cancels']) fs.rmSync(at(d), { recursive: true, force: true });
  for (const [id, when, flow, bubbles] of CASES) {
    put(`fails/${id}/case.json`, { id, status: 'failed', state: 'sent', at: when, flow, step_count: 2, bubbles });
    put(`fails/${id}/trace.jsonl`, TRACE);
    for (const b of bubbles) put(`bubbles/${b.id}.json`, b);
  }
  for (const id of ['P-one', 'P-two']) {
    put(`paths/${id}/path.json`, { id, status: 'approved', approved_at: '2026-12-13T02:00:00Z', name: id, flow: id === 'P-one' ? '판매 → 현금' : '판매 → QR', step_count: 2, bubble_ids: [] });
    put(`paths/${id}/trace.jsonl`, TRACE);
    put(`paths/${id}/expected.json`, { version: 1, steps: [] });
  }
  put(`acks/${B[3].id}.json`, {});
  put(`replies/${B[4].id}/1.json`, { n: 1 });
  put(`replies/${B[5].id}/1.json`, { n: 1 });
  put(`verdicts/${B[5].id}-1.json`, { ok: true });
  git('add', '-A');
  git('commit', '-q', '--allow-empty', '-m', 'seed');
  git('push', '-q', 'origin', 'HEAD');
  await open(page);
});

async function open(page) {
  await page.goto('/');
  await tid(page, 'path-list-open').click();
  await expect(tid(page, 'path-row')).toHaveCount(await tabCount(page, 'approved'));
}
const tabCount = async (page, tab) => {
  await expect(tid(page, 'path-tab', tab)).toHaveText(/\d+$/);
  return Number((await tid(page, 'path-tab', tab).textContent()).match(/\d+$/)[0]);
};
const failedTab = (page) => tid(page, 'path-tab', 'failed').click();
const rowIds = (page) => tid(page, 'path-row').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid-path-row')));

test('탭 2개 · 다시 보기는 그대로 · 상태가 실제 상태로 보인다', async ({ page }) => {
  expect(await rowIds(page)).toHaveLength(2);
  await expect(tid(page, 'path-state')).toHaveText(['통과 확정', '통과 확정']);
  await failedTab(page);
  await expect(tid(page, 'path-state')).toHaveText(['보냄', '고치는 중', '확인해줘', '해결됨']);
  await expect(tid(page, 'path-row', 'FC-sent')).toContainText('12-12 16:43 · 말풍선 2');
  await expect(tid(page, 'path-row', 'FC-sent')).toContainText('틀림 1');
  await tid(page, 'path-row', 'FC-sent').click();
  await expect(tid(page, 'path-detail')).toContainText('포인트가 안 나와');
  await expect(tid(page, 'path-detail').locator('textarea, input')).toHaveCount(0);
  await shot(page, 'impl-list');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(tid(page, 'path-row').first()).toBeHidden();
  await shot(page, 'impl-phone-detail');
  await tid(page, 'path-back').click();
  await expect(tid(page, 'path-row').first()).toBeVisible();
  await shot(page, 'impl-phone-list');
});

test('오답지 지우기: 취소하면 그대로 · 지우면 사라지고 새로고침해도 없다 · 고치는 중이면 취소됨 · 사용으로 센다', async ({ page }) => {
  const head = git('rev-parse', 'HEAD');
  await failedTab(page);
  await tid(page, 'path-row', 'FC-fixing').click();
  await shot(page, 'delete-1-before');
  for (const cancel of [() => tid(page, 'path-confirm-cancel').click(), () => page.keyboard.press('Escape')]) {
    await tid(page, 'path-delete').click();
    await expect(tid(page, 'path-confirm')).toContainText('정말 지울까요? 되돌릴 수 없어요');
    await shot(page, 'delete-2-confirm');
    await cancel();
    await expect(tid(page, 'path-confirm')).toHaveCount(0);
    await expect(tid(page, 'path-list')).toBeVisible();
  }
  await expect(tid(page, 'path-row', 'FC-fixing')).toBeVisible();
  expect(git('rev-parse', 'HEAD')).toBe(head);

  const used = lastInboxWrite(INBOX);
  await page.waitForTimeout(20);
  await tid(page, 'path-delete').click();
  await tid(page, 'path-confirm-ok').click();
  await expect(tid(page, 'path-note')).toHaveText('지웠어요');
  expect(await rowIds(page)).toEqual(['FC-sent', 'FC-check', 'FC-solved']);
  await shot(page, 'delete-3-after');
  expect(lastInboxWrite(INBOX)).toBeGreaterThan(used);
  expect(JSON.parse(fs.readFileSync(at('cancels/FC-fixing.json'), 'utf8'))).toMatchObject({ kind: 'case', was: 'fixing', bubbles: [B[3].id] });
  expect(git('ls-tree', '-r', '--name-only', 'origin/main')).not.toContain('fails/FC-fixing/');
  await open(page);
  await failedTab(page);
  expect(await rowIds(page)).toEqual(['FC-sent', 'FC-check', 'FC-solved']);
});

test('정답지를 지우면 무인 재생 목록에서도 빠진다 · 못 지우면 이유가 보이고 줄이 남는다', async ({ page }) => {
  expect(selectPaths(CHANNEL).map((p) => p.id)).toEqual(['P-one', 'P-two']);
  await tid(page, 'path-row', 'P-one').click();
  await page.route('**/sim/paths/path/P-one/delete', (r) => r.fulfill({ status: 500, json: { ok: false, error: '일부러' } }), { times: 1 });
  await tid(page, 'path-delete').click();
  await tid(page, 'path-confirm-ok').click();
  await expect(tid(page, 'path-confirm-error')).toContainText('일부러');
  await expect(tid(page, 'path-row', 'P-one')).toBeVisible();
  await tid(page, 'path-confirm-ok').click();
  await expect(tid(page, 'path-row', 'P-one')).toHaveCount(0);
  expect(selectPaths(CHANNEL).map((p) => p.id)).toEqual(['P-two']);
});

test('말풍선 하나만 지우기: 경로는 남고 그 말풍선만 사라진다', async ({ page }) => {
  await failedTab(page);
  await tid(page, 'path-row', 'FC-sent').click();
  await tid(page, 'path-bubble-delete', B[1].id).click();
  await expect(tid(page, 'path-confirm')).toContainText('포인트가 안 나와');
  await tid(page, 'path-confirm-ok').click();
  await expect(tid(page, 'path-bubble-delete')).toHaveCount(1);
  await expect(tid(page, 'path-detail')).not.toContainText('포인트가 안 나와');
  await expect(tid(page, 'path-row', 'FC-sent')).toContainText('말풍선 1');
  expect(fs.existsSync(at('bubbles', B[1].id + '.json'))).toBe(false);
});

test('찾기: 이름 · 말풍선 글 · 날짜 · 버튼 · 치는 동안 칸이 안 바뀐다', async ({ page }) => {
  await failedTab(page);
  const box = tid(page, 'path-search');
  await box.evaluate((el) => { el.dataset.same = '1'; });
  for (const [q, want] of [['본인 확인', ['FC-check']], ['합계가', ['FC-fixing']], ['12-12', ['FC-sent']], ['12/11', ['FC-fixing']], ['12월 1일', ['FC-solved']], ['2026-12-10', ['FC-check']], ['판매 겹쳐', ['FC-check']], ['checkout', ['FC-sent', 'FC-fixing', 'FC-check', 'FC-solved']]]) {
    await box.fill('');
    await box.pressSequentially(q);
    expect(await rowIds(page), q).toEqual(want);
  }
  await box.fill('12-12');
  await shot(page, 'search');
  await box.fill('없는 글');
  await expect(tid(page, 'path-none')).toBeVisible();
  expect(await box.evaluate((el) => el.dataset.same === '1' && document.activeElement === el)).toBe(true);
  await box.fill('');
  expect(await rowIds(page)).toHaveLength(4);
});

test('열어 둔 사이 오케가 확인하면 상태가 바뀐다', async ({ page }) => {
  await failedTab(page);
  await expect(tid(page, 'path-row', 'FC-sent')).toContainText('보냄');
  put(`acks/${B[1].id}.json`, {});
  git('add', '-A'); git('commit', '-qm', 'ack'); git('push', '-q', 'origin', 'HEAD');
  await page.evaluate(() => checkUpdates());
  await expect(tid(page, 'path-row', 'FC-sent')).toContainText('고치는 중');
});
