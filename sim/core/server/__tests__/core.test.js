// REQ 7 ① getState→setState 왕복 후 같은 요청에 같은 응답
// REQ 7 ② 가상 시계 타이머

import { test, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../core.js';
import { createClock } from '../clock.js';

describe('코어 서버 — getState/setState 왕복', () => {
  it('setState 후 getState 가 같은 값을 반환한다', () => {
    const server = createServer({ seed: { items: [] } });
    const before = server.getState();
    before.items.push({ id: 'a' });
    // 외부에서 가져온 사본을 수정해도 내부 상태에 영향 없음
    assert.deepEqual(server.getState().items, []);

    server.setState({ items: [{ id: 'x', name: 'product' }] });
    const after = server.getState();
    assert.equal(after.items.length, 1);
    assert.equal(after.items[0].id, 'x');

    // 사본을 또 수정해도 내부 상태 불변
    after.items.push({ id: 'extra' });
    assert.equal(server.getState().items.length, 1);
  });

  it('같은 요청에 같은 응답 — 상태 복원 후 재실행', async () => {
    const routes = {
      'GET /items': (ctx) => ({ status: 200, body: ctx.store.get().items }),
    };
    const server = createServer({ seed: { items: ['a', 'b'] }, routes });

    const r1 = await server.handle('GET', '/items');
    assert.deepEqual(r1.body, ['a', 'b']);

    // 상태 변경 후 복원
    const saved = server.getState();
    server.setState({ items: ['changed'] });
    const r2 = await server.handle('GET', '/items');
    assert.deepEqual(r2.body, ['changed']);

    // 복원
    server.setState(saved);
    const r3 = await server.handle('GET', '/items');
    assert.deepEqual(r3.body, ['a', 'b']);
  });
});

describe('코어 서버 — 경로 없음 404', () => {
  it('없는 경로는 404 + 이벤트 emit', async () => {
    const server = createServer({ routes: {} });
    const events = [];
    server.onEvent((ev) => events.push(ev));

    const r = await server.handle('GET', '/nonexistent');
    assert.equal(r.status, 404);
    assert.ok(events.includes('404'));
  });
});

describe('가상 시계 타이머', () => {
  it('advance 로 타이머 실행', () => {
    const clock = createClock({ start: 0 });
    const fired = [];
    clock.schedule(1000, () => fired.push('1s'));
    clock.schedule(3000, () => fired.push('3s'));
    clock.schedule(5000, () => fired.push('5s'));

    clock.advance(2000);
    assert.deepEqual(fired, ['1s']);

    clock.advance(3000); // 누적 5000ms
    assert.deepEqual(fired, ['1s', '3s', '5s']);
  });

  it('cancel 로 타이머 취소', () => {
    const clock = createClock({ start: 0 });
    const fired = [];
    const id = clock.schedule(1000, () => fired.push('x'));
    clock.cancel(id);
    clock.advance(2000);
    assert.deepEqual(fired, []);
  });

  it('서버 ctx.now() 가 가상 시계 반환', async () => {
    const clock = createClock({ start: new Date('2026-01-01T00:00:00Z') });
    const routes = {
      'GET /now': (ctx) => ({ status: 200, body: { iso: ctx.now().toISOString() } }),
    };
    const server = createServer({ clock, routes });

    const r1 = await server.handle('GET', '/now');
    assert.equal(r1.body.iso, '2026-01-01T00:00:00.000Z');

    clock.advance(5000);
    const r2 = await server.handle('GET', '/now');
    assert.equal(r2.body.iso, '2026-01-01T00:00:05.000Z');
  });
});
