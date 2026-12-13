// M1-1214-I · L — 이 앱의 진짜 부품 목록(names) · 화면 지도(action-map)로 본 "겹치는가". 규칙 시험은 sim/core/store/__tests__/merges.test.mjs. CI(sim-unit)가 돌리도록 scripts 에서 여기로 옮겼다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { partBook, readPartBook } from '../../../core/store/parts.mjs';

const book = readPartBook('meros-pos-cd');
const of = (text) => { const [app, screen, testid] = text.split('|'); return book.part({ app, screen, testid }); };
const above = book.chainsOf([{ targets: [{ app: 'cd', testid: 'order-list-total', within: ['order-list-screen'] }, { app: 'pos', testid: 'cart-pay', within: ['cart-bottom-bar', 'cart-sheet'] }, { app: 'pos', testid: 'cart-items', within: ['cart-sheet'] }] }]);

for (const [a, b, want] of [
  ['cd|cd.order_list|order-list-screen', 'cd|cd.order_list|order-list-total', 'inside'],
  ['pos|pos.cart|cart-sheet', 'pos|pos.cart|cart-pay', 'inside'],
  ['pos|장바구니|(screen)', 'pos|/cart|cart-pay', 'screen'],
  ['cd|cd.order_list|order-list-total', 'cd|cd.order_list|주문 합계 금액', 'same'],
  ['pos|pos.cart|cart-pay', 'pos|pos.sell|[data-testid="Cart-Pay"]', 'same'],
  ['pos|pos.checkout|checkout-title', 'pos|pos.checkout|checkout-pay-bar', 'unsure'],
  ['pos|pos.cart|cart-pay', 'pos|pos.cart|cart-items', null],
  ['pos|pos.cart|cart-pay', 'pos|pos.checkout|checkout-title', null],
  ['pos|pos.tender.qris|qris-screen', 'cd|cd.qris_full|qris-screen', null],
]) test(`${a} + ${b} → ${want ?? '안 묻는다'}`, () => assert.equal(book.overlap(of(a), of(b), above), want));

// M1-1214-L (relay #300 재리뷰 blocker) — 화면 이름은 다르지만 한 화면에 같이 보이는 짝. 근거 줄은 sim.config.json 의 screens_together 에.
const none = new Map();
for (const [a, b, want] of [
  // 리뷰어의 세 짝
  ['pos|pos.sell|(screen)', 'pos|pos.cart|cart-pay', 'screen'],
  ['cd|cd.keypad|(screen)', 'cd|cd.receipt_mini|left-qris', 'screen'],
  ['cd|cd.keypad|phone-flow-screen', 'cd|cd.confirm|confirm-yes-button', 'unsure'],
  // 같은 꼴
  ['pos|pos.sell|(screen)', 'pos|pos.cart|(screen)', 'screen'],
  ['pos|pos.sell|sell-top-bar', 'pos|pos.cart|cart-items', 'unsure'],
  ['pos|pos.initial|(screen)', 'pos|pos.settings|(screen)', 'screen'],
  ['pos|pos.orders|(screen)', 'pos|pos.order_detail|(screen)', 'screen'],
  ['pos|pos.success|receipt-card', 'pos|pos.order_detail|(screen)', 'screen'],
  ['pos|pos.tender.qris|(screen)', 'pos|pos.order_detail|(screen)', 'screen'],
  ['pos|pos.tender.cash|(screen)', 'pos|pos.tender.qris|qris-generate-btn', 'screen'],
  ['pos|pos.tender.split|(screen)', 'pos|pos.tender.cash|cash-numpad', 'screen'],
  ['pos|pos.checkout|(screen)', 'pos|pos.tender.split|checkout-split-hint', 'screen'],
  ['pos|pos.tender.split|(screen)', 'pos|pos.success|slip-title', 'screen'],
  ['pos|pos.checkout|(screen)', 'pos|pos.cart|POS-HDR-PHONE', 'screen'],
  ['pos|pos.checkout|(screen)', 'pos|pos.success|cd-phone-status-ask-again', 'screen'],
  ['pos|pos.checkout|(screen)', 'pos|pos.sell|cd-preview-window', 'screen'],
  ['cd|cd.confirm|(screen)', 'cd|cd.receipt_mini|left-receipt-mini', 'screen'],
  ['cd|cd.earned|earned-panel', 'cd|cd.receipt_mini|mini-receipt-total', 'unsure'],
  ['cd|cd.receipt_full|(screen)', 'cd|cd.payment_complete|payment-complete-panel', 'screen'],
  ['cd|cd.order_list|(screen)', 'cd|cd.qris_full|pos-chip-badge', 'screen'],
  ['cd|cd.qris_full|(screen)', 'cd|cd.welcome|event-bar', 'screen'],
  ['cd|cd.order_list|(screen)', 'cd|cd.welcome|late-notice-card', 'screen'],
  // 같이 보이지 않는 화면은 그대로 안 묻는다
  ['pos|pos.sell|(screen)', 'pos|pos.checkout|checkout-title', null],
  ['pos|pos.sell|(screen)', 'pos|pos.orders|(screen)', null],
  ['cd|cd.order_list|(screen)', 'cd|cd.keypad|keypad-panel', null],
  ['cd|cd.welcome|(screen)', 'cd|cd.qris_full|qris-amount', null],
]) test(`기록 없이 ${a} + ${b} → ${want ?? '안 묻는다'}`, () => {
  assert.equal(book.overlap(of(a), of(b), none), want);
  assert.equal(book.overlap(of(b), of(a), none), want);
});

const read = (rel) => JSON.parse(fs.readFileSync(new URL(rel, import.meta.url), 'utf8'));
const { screens } = read('../build/action-map.json'), together = read('../sim.config.json').screens_together;
const grouped = together.groups.flatMap((g) => g.screens), alone = Object.keys(together.alone);

test('화면 지도의 화면은 모두 같이 보이는지 따져 봤다 — 새 화면은 sim.config.json 의 screens_together 에 묶거나 alone 에 적는다', () => {
  assert.deepEqual(screens.map((s) => s.id).filter((id) => !grouped.includes(id) && !alone.includes(id)), []);
});

test('묶음 표에 지도에 없는 화면 · 묶였는데 혼자라고 적은 화면 · 앱이 섞인 묶음이 없다', () => {
  const ids = new Map(screens.map((s) => [s.id, s.app])), shared = together.shared_parts.filter((p) => p.screens !== '*');
  assert.deepEqual([...grouped, ...alone, ...shared.flatMap((p) => p.screens)].filter((id) => !ids.has(id)), []);
  assert.deepEqual(alone.filter((id) => grouped.includes(id)), []);
  assert.deepEqual(together.groups.filter((g) => g.screens.length < 2 || new Set(g.screens.map((id) => ids.get(id))).size > 1), []);
  assert.deepEqual(shared.filter((p) => p.screens.some((id) => ids.get(id) !== p.app)), []);
});

test('아직 안 따져 본 화면은 어디와도 같이 보인다고 보고 묻는다', () => {
  const b = partBook({ screens: [...screens, { id: 'pos.new', name: '새 화면', app: 'pos' }], together });
  assert.equal(b.overlap(b.part({ app: 'pos', screen: 'pos.new', testid: '(screen)' }), b.part({ app: 'pos', screen: 'pos.checkout', testid: 'checkout-title' })), 'screen');
});
