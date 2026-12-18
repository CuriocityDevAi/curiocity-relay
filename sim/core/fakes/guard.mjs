// M3-1218-A · U10 · 새는 길 막기. 가로챌 목록에 든 진짜 호스트로 나가는 요청은 보내지 않고 막은 뒤 기록한다(빨강).
// 막는 범위(사실대로 · M3-1218-C):
//   - node 앱: `node --import <이 폴더>/guard-preload.mjs` 로 fetch(여기) + http/https/net/tls(guard-node.mjs) 를 막는다.
//   - workerd 앱: Miniflare API 로 띄우면 workerdOutbound() 를 outboundService 로 넘겨 막는다(실측 miniflare 3.20250718).
//     `wrangler dev` CLI(3.114)는 나가는 요청 가로채기 옵션이 없어 막지 못한다 → 설정 fake_runtimes 에
//     선언한 워커의 workerd 에 장치가 안 붙었으므로 hub verdict 가 빨강(CLI 인 node 에 preload 가 붙어 있어도).
//   - 모든 런타임: env 주소 바꾸기(hub)는 앱이 env 를 읽을 때만 지켜 준다.
//   - 호스트 이름으로만 맞춘다(IP 직접 · 별칭은 못 잡음).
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
      try { await onLeak({ url: String(url), host, method, via: 'fetch' }); } catch { /* 그래도 막는다 */ }
      throw new LeakBlocked(url, host);
    }
    return inner(input, init);
  };
}

/**
 * workerd(Miniflare) 의 outboundService 로 넘길 함수. 워커 안의 모든 fetch 가 여기로 온다.
 * 막을 호스트면 알리고 599 를 돌려준다(진짜로 나가지 않음). 아니면 forward(기본 이 프로세스의 fetch)로 보낸다.
 */
export function workerdOutbound({ hosts, onLeak = () => {}, forward = (req) => fetch(req) }) {
  const list = (hosts || []).map((h) => String(h).toLowerCase());
  return async function outbound(request) {
    const host = matchesHost(request.url, list);
    if (!host) return forward(request);
    try { await onLeak({ url: String(request.url), host, method: String(request.method || 'GET').toUpperCase(), via: 'workerd.outbound' }); } catch { /* 그래도 막는다 */ }
    return new Response(JSON.stringify({ error: 'LeakBlocked', host }), { status: 599, headers: { 'content-type': 'application/json' } });
  };
}

/** 이 프로세스의 globalThis.fetch 에 막기를 건다. 되돌리는 함수를 준다. */
export function installGuard(opts) {
  const original = globalThis.fetch;
  globalThis.fetch = guardFetch(original, opts);
  return () => { globalThis.fetch = original; };
}
