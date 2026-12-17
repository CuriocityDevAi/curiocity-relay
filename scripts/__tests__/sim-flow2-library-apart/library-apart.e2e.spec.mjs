// M0-1217-N — 경로 목록: 순서는 같고 조건이 달라 따로 올라간 정답지(`<길>-c<조건 8자>`)가 원래 것과 한눈에 구분된다.
// 기록 모양은 promote.mjs 가 남기는 그대로다 (M1-1214-D promote-apart 실측: 29148e290b · 29148e290b-c8ba219db).
// 실행: npx playwright test -c scripts/__tests__/sim-flow2-library-apart (스스로 새 DB · 빈 채널로 한 벌 띄운다)
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const CHANNEL = process.env.SIM_CHANNEL_DIR, SHOTS = process.env.SHOT_DIR;
const git = (...a) => execFileSync('git', ['-c', 'user.name=oke', '-c', 'user.email=oke@test', ...a], { cwd: CHANNEL, stdio: 'pipe' }).toString().trim();
const tid = (page, name, value) => page.locator(value === undefined ? `[data-testid-${name}]` : `[data-testid-${name}="${value}"]`);
const at = (...p) => path.join(CHANNEL, ...p);
const shot = (page, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png` }) : null);
const put = (rel, data) => { fs.mkdirSync(path.dirname(at(rel)), { recursive: true }); fs.writeFileSync(at(rel), typeof data === 'string' ? data : JSON.stringify(data)); };
const TRACE = [{ n: 1, app: 'pos', screen: 'sell', testid: 'x', label: 'Croissant' }, { n: 2, app: 'pos', screen: 'cart', testid: 'cart-pay', label: 'Checkout' }].map((s) => JSON.stringify(s) + '\n').join('');
const WHEN = '2026-12-14T06:12:00Z', FLOW = '판매 → 장바구니 → 손님 확인';
const BASE = '29148e290b', OWN = '29148e290b-c8ba219db', OLD = 'P-old', OLD_C = 'f00d000001-c00000000';
const BASE2 = 'abcdef0001', DOT = 'abcdef0001-c11111111', EMPTY = 'abcdef0001-c22222222'; // M3-1217-K: 값 속 " · " · 빈 값
const PATHS = [
  [BASE, '처음 온 손님', FLOW],
  [BASE2, '처음 온 손님', '판매 → 카드'],
  [DOT, 'pos.sell → pos.card · 3단계에 친 값: x · y', '판매 → 카드'],
  [EMPTY, 'pos.sell → pos.card · 3단계에 친 값: ', '판매 → 카드'],
  [OWN, 'pos.sell → cd.confirm · 손님: 다시 온 손님', FLOW], // 같은 순서 · 같은 시각 · 번호 끝만 다르다
  [OLD, OLD, '판매 → 현금'], // 옛 기록
  [OLD_C, OLD_C, '판매 → QR'], // 번호 끝은 -c… 지만 이름에 차이가 안 적힌 옛 기록
];

test.beforeAll(() => { if (!CHANNEL || /curiocity-live|projects\/curiocity-sim-channel/.test(CHANNEL)) throw new Error('SIM_CHANNEL_DIR = 시험 채널 clone 이 필요합니다'); });
test.beforeEach(async ({ page }) => {
  for (const d of ['paths', 'fails', 'bubbles', 'acks', 'replies', 'verdicts', 'cancels']) fs.rmSync(at(d), { recursive: true, force: true });
  for (const [id, name, flow] of PATHS) {
    put(`paths/${id}/path.json`, { id, model_path_id: id === OWN ? BASE : [DOT, EMPTY].includes(id) ? BASE2 : null, status: 'approved', approved_at: WHEN, name, flow, step_count: 2, bubble_ids: [] });
    put(`paths/${id}/trace.jsonl`, TRACE);
    put(`paths/${id}/expected.json`, { version: 1, steps: [] });
  }
  git('add', '-A');
  git('commit', '-q', '--allow-empty', '-m', 'seed');
  git('push', '-q', 'origin', 'HEAD');
  await page.goto('/');
  await tid(page, 'path-list-open').click();
  await expect(tid(page, 'path-row')).toHaveCount(PATHS.length);
});
const rowText = (page, id) => tid(page, 'path-row', id).innerText();
const visibleIds = (page) => tid(page, 'path-row').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid-path-row')));

test('따로 올라간 줄에 무엇이 다른지 · 원래 줄에 같은 순서 정답지 수 · 두 줄 글이 서로 다르다', async ({ page }) => {
  await shot(page, 'apart-1-list-1440');
  await expect(tid(page, 'path-row', OWN).locator('[data-testid-path-apart="own"]')).toHaveText('따로 올라감 · 손님: 다시 온 손님');
  await expect(tid(page, 'path-row', BASE).locator('[data-testid-path-apart="base"]')).toHaveText('같은 순서 정답지 1개 더 · 조건이 달라 따로 올라감');
  // 번호 줄을 빼고 견줘도 두 줄은 다르다 (번호 끝만 다르던 것이 문제였다)
  const strip = (t, id) => t.replace(id, '').trim();
  expect(strip(await rowText(page, OWN), OWN)).not.toBe(strip(await rowText(page, BASE), BASE));
  // 흐름 줄은 그대로 (차이는 다음 줄에)
  await expect(tid(page, 'path-row', OWN).locator('.pl-flow')).toHaveText(FLOW);
});

test('옛 기록 줄은 그대로: 차이 줄 없음 · 빈 칸 · 깨짐 없음', async ({ page }) => {
  for (const id of [OLD, OLD_C]) {
    await expect(tid(page, 'path-row', id).locator('[data-testid-path-apart]')).toHaveCount(0);
    const text = await rowText(page, id);
    expect(text).toContain('12-14 13:12 · 말풍선 0');
    expect(text).not.toMatch(/undefined|null|따로 올라감/);
  }
  await expect(tid(page, 'path-row', OLD).locator('.pl-flow')).toHaveText('판매 → 현금');
});

test('찾기: 차이 글로 찾으면 따로 올라간 줄 하나만 걸린다', async ({ page }) => {
  await tid(page, 'path-search').fill('다시 온 손님');
  await expect.poll(() => visibleIds(page)).toEqual([OWN]);
  await shot(page, 'apart-2-search');
  await tid(page, 'path-search').fill('같은 순서 정답지 1개');
  await expect.poll(() => visibleIds(page)).toEqual([BASE]);
  await tid(page, 'path-search').fill('');
  await expect(tid(page, 'path-row')).toHaveCount(PATHS.length);
});

test('1024 · 390 폭에서 줄 글이 넘치지 않는다', async ({ page }) => {
  for (const [w, hgt] of [[1024, 768], [390, 844]]) {
    await page.setViewportSize({ width: w, height: hgt });
    await expect(tid(page, 'path-row', OWN)).toBeVisible();
    const over = await tid(page, 'path-row').evaluateAll((els) => els.flatMap((row) => [row, ...row.querySelectorAll('span')])
      .filter((el) => el.scrollWidth > el.clientWidth + 1 || el.getBoundingClientRect().right > el.closest('[data-testid-path-row]').getBoundingClientRect().right + 1)
      .map((el) => el.textContent));
    expect(over, `${w}px 에서 넘친 글`).toEqual([]);
    await shot(page, `apart-3-list-${w}`);
  }
});

// M3-1217-K — #324 리뷰 nit 1~3
test('값 속 " · " 는 끝까지 · 빈 값은 (빈 값) · 원래 것을 지워도 두 줄이 오류 없이 남는다', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const apart = (id) => tid(page, 'path-row', id).locator('[data-testid-path-apart]');
  await expect(apart(DOT)).toHaveText('따로 올라감 · 3단계에 친 값: x · y');
  await expect(apart(EMPTY)).toHaveText('따로 올라감 · 3단계에 친 값: (빈 값)');
  await expect(apart(BASE2)).toHaveText('같은 순서 정답지 2개 더 · 조건이 달라 따로 올라감');
  await shot(page, 'apart-4-dot-empty');
  await tid(page, 'path-row', BASE2).click();
  await tid(page, 'path-delete').click();
  await tid(page, 'path-confirm-ok').click();
  await expect(tid(page, 'path-row', BASE2)).toHaveCount(0);
  await page.reload();
  await tid(page, 'path-list-open').click();
  await expect(tid(page, 'path-row')).toHaveCount(PATHS.length - 1);
  await expect(apart(DOT)).toHaveText('따로 올라감 · 3단계에 친 값: x · y');
  await expect(apart(EMPTY)).toHaveText('따로 올라감 · 3단계에 친 값: (빈 값)');
  await expect(tid(page, 'path-row', DOT).locator('.pl-flow')).toHaveText('판매 → 카드');
  await shot(page, 'apart-5-base-deleted');
  expect(errors).toEqual([]);
});
