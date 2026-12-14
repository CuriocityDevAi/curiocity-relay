// M1-1214-I — 이 앱의 진짜 부품 목록(names) · 화면 지도(action-map)로 본 "겹치는가". 규칙 시험은 sim/core/store/__tests__/merges.test.mjs. 같이 보이는 화면의 짝은 sim/apps/<앱>/fixtures/overlap-pairs.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readPartBook } from '../../../sim/core/store/parts.mjs';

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
  ['pos|pos.cart|cart-pay', 'pos|pos.initial|meros-logo-wordmark', 'unsure'], // 시작 그림은 모든 화면 위에 뜬다. 화면 시험이 이것을 "안 겹치는 짝"으로 써서 빨강이었다 (M0-1214-M)
  ['pos|pos.tender.qris|qris-screen', 'cd|cd.qris_full|qris-screen', null],
]) test(`${a} + ${b} → ${want ?? '안 묻는다'}`, () => assert.equal(book.overlap(of(a), of(b), above), want));
