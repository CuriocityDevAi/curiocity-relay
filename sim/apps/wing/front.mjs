// sim/apps/wing/front.mjs — M3-1219-AD · 설계심과 Wing 사이의 앞단. 화면을 그대로 넘기면서 네 가지만 한다.
//   ① 화면에 설계심 다리(/bridge.js)를 끼운다   ② 모든 답에 noindex 를 붙인다
//   ③ 브라우저 코드에 박힌 서버 주소를 지금 열린 주소로 바꾼다   ④ /sim-pay 는 가짜 은행(bank/handler.mjs)에 넘긴다
//
// 환경 값: PORT · WING_UPSTREAM(Wing) · WING_BACKEND_URL(Wing 을 구울 때 박은 서버 주소) · WING_BOOT_FILE(은행이 읽는 시작 기록)
// 은행 약속: bank/handler.mjs 가 handleBank({ method, path, query, headers, body }) → { status, headers, body } 를 내놓는다.
//   path 는 '/sim-pay' 부터 · query 는 URLSearchParams · body 는 글자. 다리와 noindex 는 앞단이 붙인다.

import fs from 'node:fs';
import http from 'node:http';
import { fileURLToPath } from 'node:url';

const NOINDEX = 'noindex, nofollow';
const LOOPBACK = ['localhost', '127.0.0.1', '0.0.0.0', '[::1]'];
const under = (urlPath, base) => urlPath === base || urlPath.startsWith(base + '/');

/** 이 경로를 그리는 레인 id — 설정의 externalUrl 로 찾고, 없으면 첫 레인. */
export const laneOf = (urlPath, lanes) => (lanes.find((l) => under(urlPath, l.externalUrl)) ?? lanes[0]).id;

/** 다리는 앱 코드보다 먼저 돌아야 하므로 head 맨 앞에 끼운다. head 가 없는 글은 맨 앞에. */
export function addBridge(html, lane) {
  const tags = `<script src="/vendor/html-to-image.js"></script><script src="/bridge.js" data-app="${lane}"></script>`;
  return /<head[\s>]/i.test(html) ? html.replace(/<head(\s[^>]*)?>/i, (head) => head + tags) : tags + html;
}

/** 코드에 글자로 박힌 서버 주소 → 브라우저가 지금 연 주소. 뒤에 경로가 붙은 글자도 바꾸고, 포트가 더 긴 다른 주소는 건드리지 않는다. */
export function useCurrentAddress(js, backendUrl) {
  const { port } = new URL(backendUrl);
  const at = `http://(?:localhost|127\\.0\\.0\\.1):${port}(?!\\d)`;
  return js
    .replace(new RegExp(`(["'])${at}((?:(?!\\1)[^\\\\\\n]|\\\\.)*)\\1`, 'g'), (_, q, rest) => (rest ? `(globalThis.location.origin+${q}${rest}${q})` : '(globalThis.location.origin)'))
    .replace(new RegExp(`\`${at}`, 'g'), '`${globalThis.location.origin}');
}

/** Wing 이 자기 안쪽 주소로 보내는 이동은 같은 주소 안의 경로로 바꾼다. 바깥으로 가는 이동은 그대로. */
export function localRedirect(location, upstream) {
  if (!URL.canParse(location)) return location;
  const to = new URL(location);
  return LOOPBACK.includes(to.hostname) && to.port === new URL(upstream).port ? to.pathname + to.search + to.hash : location;
}

const readAll = async (stream) => { const parts = []; for await (const c of stream) parts.push(c); return Buffer.concat(parts).toString('utf8'); };
const page = (title, text) => `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${title}</title></head><body><main><header><h1>${title}</h1></header><section><p>${text}</p><p>설계심 시험용 화면입니다.</p></section></main></body></html>`;

/** bank = handleBank 함수. 없으면 /sim-pay 는 "아직 없음" 화면이다. */
export function createFront({ upstream, backendUrl, lanes, bank = null }) {
  const target = new URL(upstream);

  const send = (res, status, headers, body, lane) => {
    const { 'content-length': _, 'transfer-encoding': __, ...keep } = headers;
    const html = String(keep['content-type'] ?? '').startsWith('text/html');
    res.writeHead(status, { ...keep, 'x-robots-tag': NOINDEX });
    res.end(html ? addBridge(body, lane) : body);
  };
  const fail = (res, lane, title, text) => send(res, 502, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }, page(title, text), lane);

  const toBank = async (req, res, url, lane) => {
    if (!bank) return fail(res, lane, '가짜 은행이 아직 없습니다', 'sim/apps/wing/bank/handler.mjs 가 생기면 여기에 나옵니다.');
    const out = await bank({ method: req.method, path: url.pathname, query: url.searchParams, headers: req.headers, body: await readAll(req) });
    const headers = Object.fromEntries(Object.entries(out.headers ?? {}).map(([k, v]) => [k.toLowerCase(), v]));
    send(res, out.status, headers, out.body ?? '', lane);
  };

  const toWing = (req, res, lane) => new Promise((resolve, reject) => {
    const headers = { ...req.headers, 'accept-encoding': 'identity' }; // 글을 고치므로 압축하지 않은 답을 받는다
    // 설계심 프록시가 host 를 떼어 낸다. Wing(Next)은 담기 요청의 origin 과 host 가 같아야 받아 준다.
    if (!headers['x-forwarded-host'] && URL.canParse(headers.origin ?? '')) headers['x-forwarded-host'] = new URL(headers.origin).host;
    const ask = http.request({ hostname: target.hostname, port: target.port, method: req.method, path: req.url, headers }, (up) => {
      const type = String(up.headers['content-type'] ?? '');
      const out = { ...up.headers };
      if (out.location) out.location = localRedirect(out.location, upstream);
      if (type.startsWith('text/html')) return void readAll(up).then((t) => { send(res, up.statusCode, out, t, lane); resolve(); }, reject);
      if (type.includes('javascript')) return void readAll(up).then((t) => { send(res, up.statusCode, out, useCurrentAddress(t, backendUrl), lane); resolve(); }, reject);
      res.writeHead(up.statusCode, { ...out, 'x-robots-tag': NOINDEX });
      up.on('error', reject).on('end', resolve).pipe(res);
    });
    ask.on('error', reject);
    req.pipe(ask);
  });

  return http.createServer(async (req, res) => {
    let lane = lanes[0].id;
    try {
      const url = new URL(`http://front${req.url}`);
      lane = laneOf(url.pathname, lanes);
      if (under(url.pathname, '/sim-pay')) await toBank(req, res, url, lane);
      else await toWing(req, res, lane);
    } catch (e) {
      console.error(`[wing-front] ${req.method} ${req.url.split('?')[0]} — ${e.message}`);
      if (res.headersSent) res.destroy();
      else fail(res, lane, '화면을 가져오지 못했습니다', 'Wing 또는 가짜 은행이 답하지 않습니다. 시작 기록을 확인해 주세요.');
    }
  });
}

if (import.meta.main) {
  const need = (name) => { if (!process.env[name]) { console.error(`[wing-front] 환경 값 ${name} 이 없습니다`); process.exit(1); } return process.env[name]; };
  const port = Number(need('PORT')), upstream = need('WING_UPSTREAM'), backendUrl = need('WING_BACKEND_URL');
  const lanes = JSON.parse(fs.readFileSync(new URL('sim.config.json', import.meta.url), 'utf8')).apps;
  const bankFile = new URL('bank/handler.mjs', import.meta.url);
  const bank = fs.existsSync(fileURLToPath(bankFile)) ? (await import(bankFile)).handleBank : null;
  const server = createFront({ upstream, backendUrl, lanes, bank });
  server.listen(port, '127.0.0.1', () => console.log(`READY ${port} · 은행 ${bank ? '있음' : '아직 없음'}`));
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { server.closeAllConnections(); server.close(() => process.exit(0)); });
}
