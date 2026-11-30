// 가짜 서버 뼈대
// createServer({seed, clock, routes}) → {handle, getState, setState, onEvent, clock}
// 제품 이름·경로가 코어에 들어가지 않는다. routes 는 어댑터가 넘긴다.

import { createClock } from './clock.js';
import { createStore } from './store.js';
import { createRouter } from './router.js';

export function createServer({ seed = {}, clock: clockInit, routes = {} } = {}) {
  const store = createStore(seed);
  const clock = clockInit ?? createClock();
  const router = createRouter(routes);
  const _listeners = [];

  function emit(event, data) {
    for (const fn of _listeners) {
      try { fn(event, data); } catch { /* ignore listener error */ }
    }
  }

  function onEvent(fn) {
    _listeners.push(fn);
  }

  function getState() {
    return store.get();
  }

  function setState(next) {
    store.set(next);
  }

  async function handle(method, path, { body = null, headers = {}, query = {} } = {}) {
    const matched = router.match(method, path);
    if (!matched) {
      emit('404', { method, path });
      return { status: 404, body: { error: 'Not found', path } };
    }

    // ctx: 처리기에서 상태·시간·이벤트 접근
    const ctx = {
      params: matched.params,
      query: { ...matched.query, ...query },
      body,
      headers,
      store,
      now: () => clock.now(),
      emit,
    };

    try {
      const result = await matched.handler(ctx);
      return result ?? { status: 200, body: null };
    } catch (err) {
      emit('error', { method, path, error: err?.message });
      return { status: 500, body: { error: err?.message ?? 'Internal error' } };
    }
  }

  return { handle, getState, setState, onEvent, clock };
}
