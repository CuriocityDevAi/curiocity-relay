// sim/core/observer/http-proxy.mjs — R-α2 · M3-1201-G · M3-1201-H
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
// M3-1201-H · admin 토큰 주입:
//   storeport 는 /admin/* 에 admin 세션 미들웨어가 붙어 비인증 호출은 401.
//   sim-boot-storeport.sh 가 seed 직후 `medusa user` 로 테스트 관리자 계정을
//   만들고 `/auth/user/emailpass` 로 JWT 를 받아 사이드카 파일에 적어 둔다.
//   proxy 는 그 토큰을 읽어 `/admin/*` 경로에 Authorization: Bearer 를 심는다.
//   storeport 코드는 수정하지 않는다 (파일 주인 범위 밖).
//
// 응답 훅(M3-1212-C): transform({method,path,headers,body,status,json}) 이 {status,json} 을 주면
//   그 응답으로 바꿔 보낸다 (null = 그대로). JSON 응답에만 부른다.
//
// 사용:
//   const proxy = createHttpProxy({ forwardTo: '127.0.0.1:8093', adminTokenFile, onRecord });
//   await proxy.forward({ method, path, query, headers, body, res });

import http from 'http';
import fs from 'fs';
import { URL } from 'url';
import { errorBrief } from './log-safe.mjs';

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

function readAdminToken(file) {
  if (!file) return null;
  try {
    const raw = fs.readFileSync(file, 'utf8');
    const j = JSON.parse(raw);
    return typeof j?.token === 'string' && j.token.length > 0 ? j.token : null;
  } catch {
    return null;
  }
}

export function createHttpProxy({ forwardTo, onRecord, adminTokenFile, transform = null } = {}) {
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
    if (transform) { // 본문을 읽고 바꿔야 하므로 압축·304 응답을 받지 않는다
      delete fwdHeaders['accept-encoding'];
      delete fwdHeaders['if-none-match'];
    }
    if (payload != null) {
      const buf = Buffer.isBuffer(payload) ? payload : Buffer.from(payload, 'utf8');
      fwdHeaders['content-length'] = String(buf.length);
      if (!fwdHeaders['content-type'] && typeof body === 'object' && !Buffer.isBuffer(body)) {
        fwdHeaders['content-type'] = 'application/json';
      }
    }
    // admin 토큰 주입: 요청 경로가 /admin 밑이고 호출자가 Authorization 을
    // 넘기지 않았으면 사이드카 파일에서 읽어 Bearer 를 심는다.
    if (adminTokenFile && typeof path === 'string' && path.startsWith('/admin')
        && !fwdHeaders['authorization'] && !fwdHeaders['Authorization']) {
      const t = readAdminToken(adminTokenFile);
      if (t) fwdHeaders['authorization'] = `Bearer ${t}`;
    }

    return await new Promise((resolve) => {
      const upstreamReq = http.request(
        { host, port, method, path: path + qs, headers: fwdHeaders },
        (upstreamRes) => {
          const chunks = [];
          upstreamRes.on('data', (c) => chunks.push(c));
          upstreamRes.on('end', async () => {
            let buf = Buffer.concat(chunks);
            let status = upstreamRes.statusCode ?? 502;
            const resHeaders = { ...upstreamRes.headers };
            for (const k of Object.keys(resHeaders)) {
              if (HOP_BY_HOP.has(k.toLowerCase())) delete resHeaders[k];
            }
            resHeaders['access-control-allow-origin'] = '*';
            if (transform && String(upstreamRes.headers['content-type'] ?? '').includes('json')) {
              try {
                const next = await transform({ method, path, headers, body, status, json: JSON.parse(buf.toString('utf8')) });
                if (next) {
                  status = next.status;
                  buf = Buffer.from(JSON.stringify(next.json), 'utf8');
                  delete resHeaders.etag;
                }
              } catch (e) { console.warn('[http-proxy] transform 실패 — 원래 응답 그대로:', errorBrief(e)); }
            }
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
