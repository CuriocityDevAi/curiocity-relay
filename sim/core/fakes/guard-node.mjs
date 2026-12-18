// M3-1218-C · U10 · 새는 길 막기(node 의 fetch 밖 길). http.request/get · https.request/get · net.connect/createConnection · tls.connect
// 를 같은 호스트 목록으로 막고 알린다. 맨 밑 바닥으로 net.Socket.prototype.connect 도 막는다(위 길을 거치지 않고
// 소켓을 직접 여는 라이브러리 · 미리 만든 Agent 용). 막을 때는 DNS 조회도 하지 않는다(요청이 아예 나가지 않음).
//
// 못 막는 곳: new Worker(코드, { eval: true }) 안 · preload 없이 띄운 자식 프로세스 · dgram(UDP).
// 범위(사실대로): 이 node 프로세스 안만 막는다. workerd(wrangler dev) 앱에는 걸리지 않는다 → guard.mjs workerdOutbound · hub verdict 참고.
// 호스트 이름으로만 맞춘다. IP 를 바로 쓰거나 목록에 없는 다른 이름(별칭 · CNAME)으로 가면 걸리지 않는다.
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import tls from 'node:tls';
import { syncBuiltinESMExports } from 'node:module';
import { matchesHostName } from './config.mjs';
import { LeakBlocked } from './guard.mjs';

const isObj = (v) => v != null && typeof v === 'object' && !(v instanceof URL) && !Array.isArray(v);

/** http(s).request/get 인자 → { host, url, method } */
function httpTarget(args, proto) {
  let url = null;
  let opts = {};
  if (typeof args[0] === 'string' || args[0] instanceof URL) {
    try { url = new URL(String(args[0])); } catch { url = null; }
    if (isObj(args[1])) opts = args[1];
  } else if (isObj(args[0])) opts = args[0];
  const host = String(opts.hostname || opts.host || url?.hostname || 'localhost').replace(/^\[|\]$/g, '').split(':')[0];
  const shown = url ? String(url) : `${proto}//${host}${opts.path || '/'}`;
  return { host, url: shown, method: String(opts.method || 'GET').toUpperCase() };
}

/** net/tls connect 인자 → host. (options[, cb]) · (port[, host][, cb]) · (path[, cb]) · 안쪽 정규화 배열 [options, cb] */
function socketHost(args) {
  let a = args;
  if (Array.isArray(a[0])) a = a[0];
  if (isObj(a[0])) return a[0].path ? null : String(a[0].host || a[0].servername || 'localhost');
  if (typeof a[0] === 'number' || /^\d+$/.test(String(a[0]))) return typeof a[1] === 'string' ? a[1] : isObj(a[1]) && a[1].host ? String(a[1].host) : 'localhost';
  return null; // 유닉스 소켓 경로
}

/**
 * 이 프로세스의 node 네트워크 길에 막기를 건다. 되돌리는 함수를 준다.
 * @param opts.hosts  막을 호스트 목록
 * @param opts.onLeak ({url, host, method, via}) => void|Promise  — 알림이 닿은 뒤에 오류를 낸다
 */
export function installNodeGuard({ hosts, onLeak = () => {} }) {
  const list = (hosts || []).map((h) => String(h).toLowerCase());
  const restore = [];
  const patch = (obj, key, make) => {
    const original = obj[key];
    obj[key] = make(original);
    restore.push(() => { obj[key] = original; });
  };
  const report = (leak) => Promise.resolve().then(() => onLeak(leak)).catch(() => { /* 알림 실패가 막기를 풀면 안 된다 */ });
  const fail = (target, host, via) => {
    const err = new LeakBlocked(target, host);
    err.via = via;
    return err;
  };

  // http(s).request/get: 연결을 만들지 않는 createConnection 을 끼워 요청 객체는 돌려주되 'error'(LeakBlocked)만 낸다.
  for (const [mod, proto] of [[http, 'http:'], [https, 'https:']]) {
    for (const key of ['request', 'get']) {
      const via = `${proto.slice(0, -1)}.${key}`;
      patch(mod, key, (original) => function guardedRequest(...args) {
        const t = httpTarget(args, proto);
        const host = matchesHostName(t.host, list);
        if (!host) return original.apply(this, args);
        const block = { agent: null, createConnection: (_o, oncreate) => { report({ ...t, host, via }).then(() => oncreate(fail(t.url, host, via))); } };
        const next = typeof args[0] === 'string' || args[0] instanceof URL
          ? [args[0], { ...(isObj(args[1]) ? args[1] : {}), ...block }, ...args.slice(isObj(args[1]) ? 2 : 1)]
          : [{ ...args[0], ...block }, ...args.slice(1)];
        return original.apply(this, next);
      });
    }
  }

  // net.connect/createConnection · tls.connect: 연결하지 않은 소켓을 돌려주고 알린 뒤 'error' 로 끝낸다.
  const socketWay = (mod, key, via) => patch(mod, key, (original) => function guardedConnect(...args) {
    const h = socketHost(args);
    const host = h && matchesHostName(h, list);
    if (!host) return original.apply(this, args);
    const sock = new net.Socket();
    const target = `${via}://${h}`;
    report({ url: target, host, method: 'CONNECT', via }).then(() => sock.destroy(fail(target, host, via)));
    return sock;
  });
  socketWay(net, 'connect', 'net.connect');
  socketWay(net, 'createConnection', 'net.createConnection');
  socketWay(tls, 'connect', 'tls.connect');

  // 바닥: 위 길을 거치지 않고 소켓을 바로 여는 경우(load 때 net.createConnection 을 잡아 둔 Agent 등).
  patch(net.Socket.prototype, 'connect', (original) => function guardedSocketConnect(...args) {
    const h = socketHost(args);
    const host = h && matchesHostName(h, list);
    if (!host) return original.apply(this, args);
    const target = `socket://${h}`;
    report({ url: target, host, method: 'CONNECT', via: 'net.Socket.connect' }).then(() => this.destroy(fail(target, host, 'net.Socket.connect')));
    return this;
  });

  syncBuiltinESMExports(); // `import { request } from 'node:http'` 처럼 이름으로 꺼낸 것도 바뀐 함수를 보게
  return () => { for (const r of restore.reverse()) r(); syncBuiltinESMExports(); };
}
