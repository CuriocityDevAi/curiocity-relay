// M3-1218-A · U10 · 새는 길 막기. 가로챌 목록에 든 진짜 호스트로 나가는 요청은 보내지 않고 막은 뒤 기록한다(빨강).
// 같은 프로세스의 fetch 를 감싼다. 앱(다른 프로세스)이 node 라면 `node --import <이 폴더>/guard-preload.mjs` 로 같은 막기를 건다.
import { matchesHost } from './config.mjs';

/** 막힌 요청을 알리는 오류. 앱 쪽에서는 네트워크 실패처럼 보인다(진짜로 나가지 않는다). */
export class LeakBlocked extends Error {
  constructor(url, host) {
    super(`설계심 가짜 통로: 진짜 호스트 ${host} 로 나가려 했다 — 막음 (${url})`);
    this.name = 'LeakBlocked';
    this.url = String(url);
    this.host = host;
  }
}

/**
 * fetch 를 감싼다. hosts 에 걸리면 inner 를 부르지 않고 onLeak 을 부른 뒤 LeakBlocked 를 던진다.
 * @param inner  원래 fetch
 * @param opts.hosts  막을 호스트 목록(blockedHosts)
 * @param opts.onLeak ({url, host, method}) => void
 */
export function guardFetch(inner, { hosts, onLeak = () => {} }) {
  if (typeof inner !== 'function') throw new Error('guardFetch: 감쌀 fetch 가 없다');
  const list = (hosts || []).map((h) => String(h).toLowerCase());
  return async function guardedFetch(input, init) {
    const url = typeof input === 'string' || input instanceof URL ? String(input) : input?.url;
    const host = matchesHost(url, list);
    if (host) {
      const method = (init?.method || input?.method || 'GET').toUpperCase();
      // 알림이 닿은 뒤에 던진다(기록이 앱 오류보다 늦게 도착하지 않게). 알림 실패가 막기를 풀면 안 된다.
      try { await onLeak({ url: String(url), host, method }); } catch { /* 그래도 막는다 */ }
      throw new LeakBlocked(url, host);
    }
    return inner(input, init);
  };
}

/** 이 프로세스의 globalThis.fetch 에 막기를 건다. 되돌리는 함수를 준다. */
export function installGuard(opts) {
  const original = globalThis.fetch;
  globalThis.fetch = guardFetch(original, opts);
  return () => { globalThis.fetch = original; };
}
