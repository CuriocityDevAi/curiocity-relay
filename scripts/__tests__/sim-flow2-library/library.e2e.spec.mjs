// M2-1213-AF (D7a) — 경로 목록: 찾기 · 지우기 · 실제 상태. M3-1213-X (D7b) — 고치기 · 빼기 · 바뀐 기록 · 마지막 실행.
// 실행: npx playwright test -c scripts/__tests__/sim-flow2-library (스스로 새 DB · 빈 채널로 한 벌 띄운다)
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { execFile, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { lastInboxWrite } from '../../ds-core.mjs';
import { selectPaths } from '../../../sim/core/replay/select.mjs';
import { walkAndApprove } from '../sim-replay/walks.mjs';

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
  await expect(tid(page, 'path-confirm')).toContainText('자동 테스트에서도 빠져요');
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

// ─────────────────── M3-1213-X (D7b) ───────────────────
const RUNS = process.env.SIM_REPLAY_DIR;
const REPLAY = { schema: 1, seed: { source: 'fallback_seed', dev_db_copy: false, files_sha256: 'f', data_sha256: 'd' }, start: { region: 'R', currency: 'idr', register: 'open', login: { pos: 'signed_in' } }, customer: { state: 'none' }, fake_phone: {} };
const WALK = ['product-card', 'cart-pay', 'tender-cash'].map((testid, i) => ({ n: i + 1, app: 'pos', kind: 'click', screen: 'pos.sell', testid, label: testid, wait_for: [{ app: 'pos', testid }] }));
const SUM = { key: 'pos_checkout_grand_total', app: 'pos', testid: 'checkout-grand-total', label_ko: '합계', assert_type: 'exact', value_type: 'amount', visible: true, expected: 'Rp 32.000' };
const AMOUNT = { key: 'cd_qris_amount', app: 'cd', testid: 'qris-amount', label_ko: '손님 화면 QRIS', assert_type: 'exact', value_type: 'amount', visible: true, expected: 'Rp 32.000' };
const QR = { key: 'cd_qris_qr_svg', app: 'cd', testid: 'qris-qr-svg', label_ko: '손님 화면 QR 그림', assert_type: 'visible', visible: true, expected: '' };
async function seedAnswers(page, steps) {
  put('paths/P-val/path.json', { id: 'P-val', status: 'approved', approved_at: '2026-12-13T03:00:00Z', name: 'P-val', flow: '판매 → 결제 수단 → 현금', step_count: 3, bubble_ids: [], replay: REPLAY });
  put('paths/P-val/trace.jsonl', WALK.map((s) => JSON.stringify(s) + '\n').join(''));
  put('paths/P-val/expected.json', { version: 1, payment_mode: 'sandbox', steps });
  put('paths/P-val/approvals.jsonl', JSON.stringify({ at: '2026-12-13T03:00:00Z', kind: 'final' }) + '\n');
  fs.rmSync(RUNS, { recursive: true, force: true });
  fs.mkdirSync(path.join(RUNS, '2026-12-13T05-00-00-000Z'), { recursive: true });
  fs.writeFileSync(path.join(RUNS, '2026-12-13T05-00-00-000Z', 'result.json'), JSON.stringify({ at: '2026-12-13T05:00:00Z', boot_ms: 0, rows: [{ id: 'P-val', color: 'red', at: '2단계 · pos checkout-grand-total', want: 'Rp 32.000', got: 'Rp 35.000' }] }));
  git('add', '-A'); git('commit', '-qm', 'answers'); git('push', '-q', 'origin', 'HEAD');
  await open(page);
  await tid(page, 'path-row', 'P-val').click();
}
const checksOf = () => selectPaths(CHANNEL, { ids: ['P-val'], rules: {} })[0];
const answer = (page, i) => tid(page, 'path-answer', String(i));

test('정답 값 고치기: v1 → v2 가 바뀐 기록에 남고 새로고침해도 그대로 · 재생 검사도 새 값 · 사용으로 센다', async ({ page }) => {
  await seedAnswers(page, [{ n: 2, values: [SUM] }, { n: 3, values: [SUM, AMOUNT, QR] }]);
  await expect(tid(page, 'path-row', 'P-val')).toContainText('자동 테스트에 쓰는 중 · 마지막 실행 실패 · 12-13 12:00');
  await expect(tid(page, 'path-run-why')).toContainText('정답 Rp 32.000 · 나온 값 Rp 35.000');
  await expect(answer(page, 0)).toContainText('2~3');
  await expect(tid(page, 'path-answer')).toHaveCount(3);
  await shot(page, 'answer-1-before');
  const used = lastInboxWrite(INBOX);
  await page.waitForTimeout(1100);
  await answer(page, 0).locator('[data-testid-path-answer-edit]').click();
  const input = tid(page, 'path-answer-input');
  await expect(input).toBeFocused();
  await input.fill('많이');
  await tid(page, 'path-answer-save').click();
  await expect(tid(page, 'path-edit-error')).toContainText('못 고쳤어요');
  await expect(input).toHaveValue('많이');
  await shot(page, 'answer-2-refused');
  await input.fill('Rp 35.000');
  await input.press('Enter');
  await expect(tid(page, 'path-note')).toHaveText('고쳤어요 · 정답 v1 → v2');
  await expect(answer(page, 0).locator('[data-testid-path-answer-value]')).toHaveText('Rp 35.000');
  await expect(tid(page, 'path-row', 'P-val')).toContainText('(정답을 고치기 전)');
  expect(lastInboxWrite(INBOX)).toBeGreaterThan(used);
  expect(checksOf().spec).toContain('Rp 35.000');
  expect(checksOf().state).toBe('ready');
  await open(page);
  await tid(page, 'path-row', 'P-val').click();
  await tid(page, 'path-history-open').click();
  await expect(tid(page, 'path-history')).toContainText('v1 → v2');
  await expect(tid(page, 'path-history')).toContainText('Rp 32.000 → Rp 35.000');
  await shot(page, 'answer-3-after');
  await page.setViewportSize({ width: 390, height: 844 });
  await answer(page, 0).locator('[data-testid-path-answer-edit]').click();
  expect(await page.evaluate(() => { const el = document.querySelector('.pl-right'); return el.scrollWidth <= el.clientWidth; })).toBe(true);
  await shot(page, 'answer-4-phone');
});

test('값 빼기: 물어보고 · 검사에서 빠지고 · 짝과 마지막 값은 거절', async ({ page }) => {
  await seedAnswers(page, [{ n: 3, values: [AMOUNT, QR] }]);
  // M3-1217-H · #318 뒤로 QR 짝은 Generate QR 을 누른 단계부터만 저절로 채워진다 — 짝 거절을 보려면 진짜 QRIS 길처럼 3단계에서 그 버튼을 눌러야 한다 (현금 길 WALK 로는 짝이 안 붙어 뺄 수 있는 게 맞다).
  put('paths/P-val/trace.jsonl', ['product-card', 'cart-pay', 'qris-generate-btn'].map((testid, i) => JSON.stringify({ ...WALK[i], testid, label: testid, wait_for: [{ app: 'pos', testid }] }) + '\n').join(''));
  git('add', '-A'); git('commit', '-qm', 'qris walk'); git('push', '-q', 'origin', 'HEAD');
  const remove = async (i) => { await answer(page, i).locator('[data-testid-path-answer-remove]').click(); await tid(page, 'path-confirm-ok').click(); };
  expect(checksOf().checks).toBe(2);
  await remove(1);
  await expect(tid(page, 'path-confirm-error')).toContainText('늘 같이 보는 항목');
  await tid(page, 'path-confirm-cancel').click();
  await remove(0);
  await expect(tid(page, 'path-note')).toHaveText('뺐어요');
  await expect(tid(page, 'path-answer')).toHaveCount(1);
  expect(checksOf().checks).toBe(1);
  expect(checksOf().spec).not.toContain('qris-amount');
  await remove(0);
  await expect(tid(page, 'path-confirm-error')).toContainText('마지막 남은 값');
  await shot(page, 'remove-last-refused');
  await page.keyboard.press('Escape');
  await expect(tid(page, 'path-answer')).toHaveCount(1);
});

test('오답지 말풍선 고치기: 새 판 · 바뀐 기록 · Esc 는 고치던 것만 접는다 · [정답지로 옮기기]는 이유와 함께 못 누른다', async ({ page }) => {
  await failedTab(page);
  await tid(page, 'path-row', 'FC-solved').click();
  await expect(tid(page, 'path-promote')).toBeDisabled();
  await expect(tid(page, 'path-promote-why')).toContainText('아직 못 눌러요');
  await tid(page, 'path-bubble-edit', B[5].id).click();
  await page.keyboard.press('Escape');
  await expect(tid(page, 'path-bubble-form')).toHaveCount(0);
  await expect(tid(page, 'path-detail')).toBeVisible();
  await tid(page, 'path-bubble-edit', B[5].id).click();
  await tid(page, 'path-bubble-expected').fill('Rp 9.900');
  await shot(page, 'bubble-1-edit');
  await tid(page, 'path-bubble-save').click();
  await expect(tid(page, 'path-note')).toContainText('고쳤어요');
  await expect(tid(page, 'path-detail')).toContainText('Rp 9.900');
  await tid(page, 'path-history-open').click();
  await expect(tid(page, 'path-history')).toContainText('나와야 하는 값 · Rp 2.800 → Rp 9.900');
  expect(JSON.parse(fs.readFileSync(at('fails/FC-solved/case.json'), 'utf8')).bubbles[0].expected).toBe('Rp 9.900');
  expect(JSON.parse(fs.readFileSync(at('bubbles', B[5].id + '.json'), 'utf8')).expected).toBe('Rp 2.800');
});

test('같이 쓰는 말풍선: 확인창이 말한다 · 다른 탭에서 지운 줄은 바로 사라진다 · 지운 길은 비교 기준에서 빠진다', async ({ page }) => {
  put('fails/FC-check/case.json', { ...JSON.parse(fs.readFileSync(at('fails/FC-check/case.json'), 'utf8')), bubbles: [B[4], B[1]] });
  git('add', '-A'); git('commit', '-qm', 'shared'); git('push', '-q', 'origin', 'HEAD');
  const approvals = path.join(INBOX, 'approvals');
  fs.mkdirSync(approvals, { recursive: true });
  fs.writeFileSync(path.join(approvals, '2026-12-13T02-00-00-000Z.json'), JSON.stringify({ pathId: 'zz-model', walkId: 'P-one', trace: [{ app: 'pos', testid: 'cart-pay' }] }));
  await open(page);
  const reference = () => page.evaluate(() => Object.keys(state.approvedTraces));
  expect(await reference()).toContain('zz-model');
  await tid(page, 'path-row', 'P-one').click();
  await tid(page, 'path-delete').click();
  await tid(page, 'path-confirm-ok').click();
  await expect(tid(page, 'path-note')).toHaveText('지웠어요');
  await expect.poll(reference).not.toContain('zz-model');

  await failedTab(page);
  await tid(page, 'path-row', 'FC-sent').click();
  await tid(page, 'path-delete').click();
  await expect(tid(page, 'path-confirm')).toContainText('말풍선 1개도 같이 지워져요');
  await expect(tid(page, 'path-confirm')).toContainText('1개는 다른 경로도 같이 써서 남아요');
  await tid(page, 'path-confirm-cancel').click();
  await tid(page, 'path-bubble-delete', B[1].id).click();
  await expect(tid(page, 'path-confirm')).toContainText('다른 경로 1개도');
  await shot(page, 'shared-confirm');
  await tid(page, 'path-confirm-cancel').click();

  const other = await page.context().newPage();
  await open(other);
  await failedTab(other);
  await tid(other, 'path-row', 'FC-sent').click();
  await tid(other, 'path-delete').click();
  await tid(page, 'path-delete').click();
  await tid(page, 'path-confirm-ok').click();
  await expect(tid(page, 'path-row', 'FC-sent')).toHaveCount(0);
  await tid(other, 'path-confirm-ok').click();
  await expect(tid(other, 'path-note')).toContainText('이미 지워진 경로예요');
  await expect(tid(other, 'path-row', 'FC-sent')).toHaveCount(0);
  await expect(tid(other, 'path-confirm')).toHaveCount(0);
});

// ── M3-1213-Y: 케이스 하나를 주소로 열기 (/?case=<번호>) ──
const miss = (page, why) => tid(page, 'path-link-miss', why);

test('주소로 열기: 그 케이스의 길 · 말풍선 · 나와야 하는 값 · 상태 · 번호가 보이고 목록으로 나오면 주소에서도 빠진다', async ({ page }) => {
  for (const [id, state] of [['FC-sent', '보냄'], ['FC-fixing', '고치는 중'], ['FC-check', '확인해줘'], ['FC-solved', '해결됨']]) {
    await page.goto('/?case=' + id);
    await expect(tid(page, 'path-detail', id)).toBeVisible();
    await expect(tid(page, 'path-detail-state')).toHaveText(state);
    await expect(tid(page, 'path-id')).toHaveText(id);
  }
  await page.goto('/?case=FC-sent');
  const detail = tid(page, 'path-detail', 'FC-sent');
  for (const text of ['판매 → 장바구니 → 결제 수단', 'Croissant', 'Checkout', '포인트가 안 나와', 'Rp 2.800']) await expect(detail).toContainText(text);
  await expect(tid(page, 'path-row', 'FC-sent')).toHaveClass(/ on/);
  await shot(page, 'link-1-found');
  await page.reload();
  await expect(detail).toBeVisible();
  await tid(page, 'path-row', 'FC-check').click();
  await expect(tid(page, 'path-detail', 'FC-check')).toBeVisible();
  expect(new URL(page.url()).search).toBe('');
  await page.goto('/?case=P-one'); // 정답지도 같은 꼴
  await expect(tid(page, 'path-detail', 'P-one')).toBeVisible();
  await tid(page, 'path-list-close').click();
  await expect(tid(page, 'path-list')).toHaveCount(0);
  expect(new URL(page.url()).search).toBe('');
});

test('주소로 열기: 없는 번호 · 지워진 케이스 · 못 읽음 · 옛 케이스는 까닭 한 줄과 [목록 보기]', async ({ page }) => {
  const toList = async () => {
    await tid(page, 'path-link-list').click();
    await expect(tid(page, 'path-link-list')).toHaveCount(0);
    await expect(tid(page, 'path-row').first()).toBeVisible();
    expect(new URL(page.url()).search).toBe('');
  };
  for (const id of ['FC-nope', '../x y', '<b>']) {
    await page.goto('/?case=' + encodeURIComponent(id));
    await expect(miss(page, 'none')).toContainText('이 번호의 케이스가 없어요');
    await expect(miss(page, 'none')).toContainText(id);
  }
  await shot(page, 'link-2-none');
  await toList();

  await page.goto('/?case=FC-fixing');
  await tid(page, 'path-delete').click();
  await tid(page, 'path-confirm-ok').click();
  await expect(tid(page, 'path-note')).toHaveText('지웠어요');
  await page.goto('/?case=FC-fixing');
  await expect(miss(page, 'deleted')).toContainText(/지워진 케이스예요 — \d\d-\d\d \d\d:\d\d 에 지웠어요/);
  await shot(page, 'link-3-deleted');
  await toList();

  await page.route('**/sim/paths', (r) => r.fulfill({ status: 500, json: { ok: false } }));
  await page.goto('/?case=FC-sent');
  await expect(miss(page, 'broken')).toContainText('잠시 뒤 다시');
  await page.unroute('**/sim/paths');

  await page.goto('/?case=FC-sent'); // 시드에 replay 가 없다 = 옛 케이스
  await expect(tid(page, 'path-old')).toContainText('다시 걷지는 못해요');
  await expect(tid(page, 'path-detail')).toContainText('포인트가 안 나와');
  await toList();
  put('fails/FC-bare/case.json', { id: 'FC-bare', at: '2026-12-01T03:00:00Z', bubbles: [] }); // 걸은 순서도 말풍선도 없음
  await page.goto('/?case=FC-bare');
  await expect(tid(page, 'path-old')).toContainText('걸은 순서도 남아 있지 않아요');
  await shot(page, 'link-4-old');
});

test('주소로 열기: 없던 케이스가 나중에 도착하면 저절로 열린다', async ({ page }) => {
  await page.goto('/?case=FC-late');
  await expect(miss(page, 'none')).toBeVisible();
  put('fails/FC-late/case.json', { id: 'FC-late', state: 'sent', at: '2026-12-13T03:00:00Z', flow: '판매', bubbles: [B[1]] });
  git('add', '-A'); git('commit', '-qm', 'late'); git('push', '-q', 'origin', 'HEAD');
  await page.evaluate(() => checkUpdates());
  await expect(tid(page, 'path-detail', 'FC-late')).toBeVisible();
});

test('주소 복사: 누르면 이 케이스의 주소가 복사되고 그 주소로 다시 열린다 · 막히면 주소를 보여 준다', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await failedTab(page);
  await tid(page, 'path-row', 'FC-check').click();
  await tid(page, 'path-copy').click();
  await expect(tid(page, 'path-copy')).toHaveText('복사했어요');
  const url = await page.evaluate(() => navigator.clipboard.readText());
  expect(url).toBe(new URL('/?case=FC-check', page.url()).href);
  await page.goto(url);
  await expect(tid(page, 'path-detail', 'FC-check')).toBeVisible();
  await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('막힘')); });
  await tid(page, 'path-copy').click();
  await expect(tid(page, 'path-copy-self')).toContainText(url);
});

test('폰: 주소로 열면 폰 폭으로 그려져 읽을 수 있다 · 목록을 닫으면 셸 폭으로 돌아온다', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await context.newPage();
  const width = () => page.evaluate(() => window.innerWidth);
  await page.goto('/');
  await expect(tid(page, 'path-list-open')).toBeVisible();
  const shell = await width();
  expect(shell).toBeGreaterThan(1000);
  await page.goto('/?case=FC-sent');
  await expect(tid(page, 'path-detail', 'FC-sent')).toBeVisible();
  await expect.poll(width).toBe(390);
  await expect(tid(page, 'path-copy')).toBeInViewport();
  const box = await tid(page, 'path-list').locator('.pl-modal').boundingBox();
  expect(box.x >= 0 && box.x + box.width <= 390).toBe(true);
  await shot(page, 'link-5-phone-found');
  await page.getByText('Rp 2.800').scrollIntoViewIfNeeded();
  await shot(page, 'link-6-phone-bubble');
  await tid(page, 'path-back').click();
  await expect(tid(page, 'path-row', 'FC-sent')).toBeVisible();
  await shot(page, 'link-7-phone-list');
  await page.goto('/?case=FC-nope');
  await expect(tid(page, 'path-link-list')).toBeInViewport();
  await shot(page, 'link-8-phone-none');
  await tid(page, 'path-link-list').click();
  await tid(page, 'path-list-close').click();
  await expect.poll(width).toBe(shell);
  await context.close();
});

// ─────────────────── M3-1213-Z (D7b 뒤처리) ───────────────────
const readAt = (rel) => JSON.parse(fs.readFileSync(at(rel), 'utf8'));
const LINES = 'Subtotal\nIDR 32,000\nTOTAL\nIDR 32,000';

test('여러 줄 값: 줄바꿈 그대로 · 한 줄로 안 붙어 보인다 · Enter 는 줄바꿈, ⌘Enter 는 저장 · 말풍선 글도', async ({ page }) => {
  await seedAnswers(page, [{ n: 3, values: [SUM, { key: 'pos_receipt_totals', app: 'pos', testid: 'receipt-totals', label_ko: '영수증 합계', assert_type: 'exact', visible: true, expected: LINES }] }]);
  const value = answer(page, 1).locator('[data-testid-path-answer-value]'), input = tid(page, 'path-answer-input');
  const edit = () => answer(page, 1).locator('[data-testid-path-answer-edit]').click();
  expect(await value.evaluate((el) => el.innerText)).toBe(LINES);
  await edit();
  await expect(input).toHaveValue(LINES);
  await page.keyboard.press('Escape');
  await expect(input).toHaveCount(0);
  await edit();
  await shot(page, 'lines-1-edit');
  await input.press('ControlOrMeta+End');
  await input.press('Backspace');
  await input.pressSequentially('5');
  await tid(page, 'path-answer-save').click();
  await expect(tid(page, 'path-note')).toHaveText('고쳤어요 · 정답 v1 → v2');
  const next = LINES.replace(/0$/, '5');
  expect(readAt('paths/P-val/expected.json').steps[0].values[1].expected).toBe(next);
  expect(checksOf().spec).toContain(next.replaceAll('\n', '\\n'));
  await edit();
  await input.press('ControlOrMeta+End');
  await input.press('Enter');
  await input.pressSequentially('Cash');
  await expect(input).toHaveValue(next + '\nCash');
  await input.press('ControlOrMeta+Enter');
  await expect(tid(page, 'path-note')).toHaveText('고쳤어요 · 정답 v2 → v3');
  expect(readAt('paths/P-val/expected.json').steps[0].values[1].expected).toBe(next + '\nCash');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await value.evaluate((el) => el.innerText)).toBe(next + '\nCash');
  await value.scrollIntoViewIfNeeded();
  await shot(page, 'lines-2-phone');
  await page.setViewportSize({ width: 1440, height: 1000 });

  const two = { ...B[5], text: '첫 줄\n둘째 줄', expected: LINES };
  put(`bubbles/${B[5].id}.json`, two);
  put('fails/FC-solved/case.json', { ...readAt('fails/FC-solved/case.json'), bubbles: [two] });
  git('add', '-A'); git('commit', '-qm', 'lines'); git('push', '-q', 'origin', 'HEAD');
  await open(page);
  await failedTab(page);
  await tid(page, 'path-row', 'FC-solved').click();
  await tid(page, 'path-bubble-edit', B[5].id).click();
  await tid(page, 'path-bubble-text').press('ControlOrMeta+End');
  await tid(page, 'path-bubble-text').pressSequentially('!');
  await tid(page, 'path-bubble-save').click();
  await expect(tid(page, 'path-note')).toContainText('고쳤어요');
  expect(readAt('fails/FC-solved/case.json').bubbles[0]).toMatchObject({ text: '첫 줄\n둘째 줄!', expected: LINES });
});

test('응답 화면(D5)과 같이: ✓ 하면 목록이 해결됨 · 찾기 · 지우기 · 지운 뒤 응답도 없다', async ({ page }) => {
  put(`replies/${B[4].id}/1.json`, { bubble: B[4].id, n: 1, at: '2026-12-13T04:00:00Z', cause: '글자 폭을 고침', step: 2, steps: 2, color: 'green', compare: 'same', expected: 'Rp 2.800', seen: 'Rp 2.800', why: null, outcome: 'fixed', before: null, after: null });
  git('add', '-A'); git('commit', '-qm', 'reply'); git('push', '-q', 'origin', 'HEAD');
  await page.goto('/');
  await expect(tid(page, 'reply-count')).toHaveText('확인해줘 1');
  await tid(page, 'reply-count').click();
  const card = tid(page, 'reply-card', B[4].id);
  await tid(card, 'reply-ok').click();
  await expect(tid(card, 'reply-state')).toHaveText('해결됨');
  await page.keyboard.press('Escape');
  await expect(tid(page, 'reply-panel')).toHaveCount(0);
  await tid(page, 'path-list-open').click();
  await failedTab(page);
  await expect(tid(page, 'path-row', 'FC-check')).toContainText('해결됨');
  await tid(page, 'path-search').fill('본인 확인');
  expect(await rowIds(page)).toEqual(['FC-check']);
  await tid(page, 'path-row', 'FC-check').click();
  await expect(tid(page, 'path-detail')).toContainText('글자가 겹쳐');
  await shot(page, 'with-reply');
  await tid(page, 'path-delete').click();
  await tid(page, 'path-confirm-ok').click();
  await expect(tid(page, 'path-note')).toHaveText('지웠어요');
  for (const gone of ['fails/FC-check', `replies/${B[4].id}`, `verdicts/${B[4].id}-1.json`]) expect(fs.existsSync(at(gone)), gone).toBe(false);
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(tid(page, 'path-list-open')).toBeVisible();
  await expect(tid(page, 'reply-count')).toHaveCount(0);
});

test('진짜 앱 한 바퀴: 현금 길 승인 → 영수증 합계를 지웠다 다시 쳐서 저장 → 재생기가 초록', async ({ page }) => {
  test.skip(!process.env.SIM_OWN_BOOTSTRAP, '스스로 띄운 한 벌에서만 — 남의 DB 를 비우지 않는다');
  test.setTimeout(600_000);
  const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
  execFileSync('node', [path.join(ROOT, 'scripts/sim-replay-reset.mjs'), process.env.SIM_OWN_BOOTSTRAP]);
  const { reply } = await walkAndApprove(page, `http://127.0.0.1:${process.env.SIM_PORT}`, 'cash');
  expect(reply.ok, JSON.stringify(reply)).toBe(true);
  const id = reply.path_id, expected = () => readAt(`paths/${id}/expected.json`);
  const totals = () => expected().steps.flatMap((s) => s.values).filter((v) => v.testid === 'receipt-totals').map((v) => v.expected);
  const was = totals();
  expect(was[0]).toContain('\n');
  await open(page);
  await tid(page, 'path-row', id).click();
  const line = tid(page, 'path-answer').filter({ hasText: '영수증 합계' }).first(), input = tid(page, 'path-answer-input');
  const retype = async (last) => {
    await line.locator('[data-testid-path-answer-edit]').click();
    await input.press('ControlOrMeta+End');
    await input.press('Backspace');
    await input.pressSequentially(last);
  };
  await retype('0'); // 지웠다 다시 치면 = 같은 값 → 저장할 것이 없다
  await tid(page, 'path-answer-save').click();
  await expect(tid(page, 'path-edit-error')).toContainText('바뀐 것이 없어요');
  await tid(page, 'path-answer-cancel').click();
  await retype('5');
  await tid(page, 'path-answer-save').click();
  await expect(tid(page, 'path-note')).toContainText('v1 → v2');
  expect(totals()[0]).toBe(was[0].replace(/0$/, '5'));
  await retype('0');
  await tid(page, 'path-answer-save').click();
  await expect(tid(page, 'path-note')).toContainText('v2 → v3');
  expect(totals()).toEqual(was);
  await shot(page, 'loop-after-edit');

  const out = test.info().outputPath('run');
  const { stdout } = await promisify(execFile)('bash', ['scripts/sim-replay.sh', '--channel', CHANNEL, '--out', out, '--paths', id], { cwd: ROOT, maxBuffer: 1 << 26 });
  console.log(stdout.split('\n').filter((l) => /^결과|^\| /.test(l)).join('\n'));
  expect(JSON.parse(fs.readFileSync(path.join(out, 'result.json'), 'utf8')).rows[0]).toMatchObject({ id, color: 'green' });
});
