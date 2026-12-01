// sim/core/observer/http-proxy.mjs — R-α2 · M3-1201-G
//
// 설계심 셸이 받던 API 요청을 진짜 백엔드(scripts/sim-boot-storeport.sh 로
// 띄운 storeport, 기본 127.0.0.1:8093)로 그대로 넘기는 통로.
//
// A4(코어는 앱을 모름): 앱 이름·API 경로를 하드코딩하지 않는다. 호출자가
// forwardTo (host:port) 와 매칭 경로 목록을 넘긴다.
//
// 관찰 훅: onRecord({method,path,status,requestMs,body,respBody}) · 관찰
// 규칙 실행은 후속 라운드(R-α4). 여기선 요청/응답 기록 훅까지.
//
// 사용:
//   const proxy = createHttpProxy({ forwardTo: '127.0.0.1:8093', onRecord });
//   await proxy.forward({ method, path, query, headers, body, res });

import http from 'http';
import { URL } from 'url';

const HOP_BY_HOP = new Set([
  'connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization',
  'te', 'trailers', 'transfer-encoding', 'upgrade',
  'content-length', 'host',
]);

function pickForwardHeaders(reqHeaders) {
  const out = {};
  for (const [k, v] of Object.entries(reqHeaders ?? {})) {
    if (HOP_BY_HOP.has(k.toLowerCase())) continue;
    out[k] = String(v);
  }
  return out;
}

export function createHttpProxy({ forwardTo, onRecord } = {}) {
  if (!forwardTo || typeof forwardTo !== 'string') {
    throw new Error('[http-proxy] forwardTo (host:port) 필수');
  }
  const [host, portStr] = forwardTo.split(':');
  const port = parseInt(portStr, 10);
  if (!host || !Number.isFinite(port)) {
    throw new Error(`[http-proxy] forwardTo 포맷 오류: ${forwardTo}`);
  }

  async function forward({ method, path, query, headers = {}, body, res }) {
    const started = Date.now();
    const qs = query && Object.keys(query).length
      ? '?' + Object.entries(query).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&')
      : '';
    const payload = body == null
      ? null
      : (typeof body === 'string' || Buffer.isBuffer(body)) ? body : JSON.stringify(body);

    const fwdHeaders = pickForwardHeaders(headers);
    if (payload != null) {
      const buf = Buffer.isBuffer(payload) ? payload : Buffer.from(payload, 'utf8');
      fwdHeaders['content-length'] = String(buf.length);
      if (!fwdHeaders['content-type'] && typeof body === 'object' && !Buffer.isBuffer(body)) {
        fwdHeaders['content-type'] = 'application/json';
      }
    }

    return await new Promise((resolve) => {
      const upstreamReq = http.request(
        { host, port, method, path: path + qs, headers: fwdHeaders },
        (upstreamRes) => {
          const chunks = [];
          upstreamRes.on('data', (c) => chunks.push(c));
          upstreamRes.on('end', () => {
            const buf = Buffer.concat(chunks);
            const status = upstreamRes.statusCode ?? 502;
            const resHeaders = { ...upstreamRes.headers };
            for (const k of Object.keys(resHeaders)) {
              if (HOP_BY_HOP.has(k.toLowerCase())) delete resHeaders[k];
            }
            resHeaders['access-control-allow-origin'] = '*';
            if (res && !res.headersSent) {
              res.writeHead(status, resHeaders);
              res.end(buf);
            }
            if (typeof onRecord === 'function') {
              let respBody = null;
              const ct = String(upstreamRes.headers['content-type'] ?? '');
              if (ct.includes('json')) {
                try { respBody = JSON.parse(buf.toString('utf8')); } catch { respBody = buf.toString('utf8'); }
              } else if (ct.startsWith('text/')) {
                respBody = buf.toString('utf8');
              }
              try {
                onRecord({
                  method, path, query, status,
                  requestMs: Date.now() - started,
                  reqBody: body ?? null,
                  respBody,
                });
              } catch { /* 기록 훅 실패는 무시 (R-α4 가 다룸) */ }
            }
            resolve({ status, body: buf });
          });
        },
      );
      upstreamReq.on('error', (err) => {
        const status = 502;
        const msg = `[http-proxy] upstream ${host}:${port} ${method} ${path} 오류: ${err.message}`;
        if (res && !res.headersSent) {
          res.writeHead(status, { 'content-type': 'application/json', 'access-control-allow-origin': '*' });
          res.end(JSON.stringify({ error: 'upstream_unreachable', message: msg }));
        }
        if (typeof onRecord === 'function') {
          try { onRecord({ method, path, query, status, requestMs: Date.now() - started, error: msg }); } catch {}
        }
        resolve({ status, body: Buffer.from(msg) });
      });
      if (payload != null) upstreamReq.write(payload);
      upstreamReq.end();
    });
  }

  return { forward, forwardTo };
}
