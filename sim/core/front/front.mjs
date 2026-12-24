// sim/core/front/front.mjs — M3-1219-AF · 고칠 수 없는 앱 화면 앞에 서는 앞단. 무엇을 할지는 어댑터 manifest.json 의 front 칸이 정한다.
//   ① 화면에 설계심 다리(/bridge.js)를 끼운다  ② 답에 머리줄을 더한다  ③ 본문에 박힌 주소를 바꾼다  ④ 접두어로 길을 다른 서버에 넘긴다
//   ⑤ standalone 길 = 레인이 아니라 새 탭에서 따로 여는 화면. 접두어를 떼고 넘기고, 본문은 손대지 않고, 남의 사이트가 뒤에서 부르는 것은 막는다
// 띄우기: node sim/core/front/front.mjs <어댑터 폴더> <포트>  → 'READY <포트>'
// 설정 틀: specs/sim/manifest.schema.json 의 v3 front. 이 파일은 앱 이름 · 경로 · 포트를 모른다(A4).

import http from 'node:http';
import path from 'node:path';
import { promisify } from 'node:util';
import zlib from 'node:zlib';
import { backendAddress, loadAdapterManifest } from '../replay/adapter-manifest.mjs';

const LOOPBACK = ['localhost', '127.0.0.1', '0.0.0.0', '[::1]'];
const PAGE_ORIGIN = 'page_origin';
const JS_TYPES = ['text/javascript', 'application/javascript', 'application/x-javascript'];
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const mime = (headers) => String(headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();

const CODECS = {
  gzip: { open: promisify(zlib.gunzip), pack: promisify(zlib.gzip) },
  br: { open: promisify(zlib.brotliDecompress), pack: (b) => promisify(zlib.brotliCompress)(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }) },
};
// 압축한 채로 받아 넘겨도 되는 것 = 브라우저가 부품으로 부른 것. 화면 글 · 자료는 압축하지 않은 답을 받는다 —
//   화면 글은 다리를 끼워야 하고, 자료는 설계심 프록시(observer/http-proxy.mjs)가 글로 읽어 기록한다.
const PARTS = ['script', 'style', 'image', 'font'];
/** 뒤 서버에 적어 보낼 accept-encoding. 브라우저가 받는다고 한 것 중 우리가 풀 줄 아는 것만. */
export function encodingsFor(headers) {
  if (!PARTS.includes(headers['sec-fetch-dest']) || headers.range) return 'identity';
  const ok = String(headers['accept-encoding'] ?? '').toLowerCase().split(',').map((t) => t.replace(/\s/g, '')).filter((t) => !/;q=0(\.0*)?$/.test(t)).map((t) => t.split(';')[0]);
  return Object.keys(CODECS).filter((c) => ok.includes(c)).join(', ') || 'identity';
}

/** 경로가 걸리는 것 중 가장 긴 접두어를 가진 항목. 없으면 undefined. */
export function longest(items, urlPath, prefixOf) {
  const fits = (p) => urlPath === p || urlPath.startsWith(p.endsWith('/') ? p : p + '/');
  return items.filter((i) => fits(prefixOf(i))).sort((a, b) => prefixOf(b).length - prefixOf(a).length)[0];
}

/** 어댑터 선언 → 앞단이 쓸 값. 'backend:이름' 은 그 백엔드의 지금 주소(환경 값 포함)로 푼다. */
export function resolveFront(manifest, env = process.env) {
  const { front, backends, lanes } = manifest;
  if (!front) throw new Error(`어댑터 ${manifest.id} 의 manifest.json 에 front 칸이 없음`);
  const address = (value) => {
    if (!value.startsWith('backend:')) return value;
    const b = backends.find((x) => `backend:${x.name}` === value);
    if (!b) throw new Error(`front 가 없는 백엔드를 가리킴: ${value}`);
    const { host, port } = backendAddress(b, env);
    return `http://${host}:${port}`;
  };
  const mine = lanes.filter((l) => l.kind === 'web' && l.backend === front.backend).map((l) => ({ id: l.id, path: new URL(l.web.url, 'http://front').pathname }));
  if (!mine.length) throw new Error(`front.backend '${front.backend}' 를 쓰는 웹 레인이 없음`);
  return {
    lanes: mine,
    upstream: address(front.upstream),
    bridge: front.bridge ?? true,
    headers: front.headers ?? {},
    rewrite: (front.rewrite ?? []).map((r) => ({ ...r, from: address(r.from) })),
    routes: (front.routes ?? []).map((r) => ({ ...r, to: address(r.to) })),
  };
}

/** 다리는 앱 코드보다 먼저 돌아야 하므로 head 맨 앞에 끼운다. head 가 없는 글은 맨 앞에. */
export function addBridge(html, lane) {
  const tags = `<script src="/vendor/html-to-image.js"></script><script src="/bridge.js" data-app="${lane}"></script>`;
  return /<head[\s>]/i.test(html) ? html.replace(/<head(\s[^>]*)?>/i, (head) => head + tags) : tags + html;
}

/** 본문에 박힌 주소 하나를 바꾼다. 포트나 이름이 더 긴 다른 주소는 건드리지 않는다. */
export function rewriteAddress(text, { from, to }) {
  const { protocol, hostname, port } = new URL(from);
  const host = LOOPBACK.includes(hostname) ? '(?:localhost|127\\.0\\.0\\.1)' : escapeRe(hostname);
  const at = `${protocol}//${host}${port ? `:${port}` : ''}(?![\\w.:-])`;
  if (to !== PAGE_ORIGIN) return text.replace(new RegExp(at, 'g'), () => to);
  // 브라우저가 연 주소는 열어 봐야 안다 — 글자 값을 location.origin 을 읽는 식으로 바꾼다.
  return text
    .replace(new RegExp(`(["'])${at}((?:(?!\\1)[^\\\\\\n]|\\\\.)*)\\1`, 'g'), (_, q, rest) => (rest ? `(globalThis.location.origin+${q}${rest}${q})` : '(globalThis.location.origin)'))
    .replace(new RegExp(`\`${at}`, 'g'), '`${globalThis.location.origin}');
}

/** 뒤 서버가 자기 안쪽 주소로 보내는 이동은 같은 주소 안의 경로로 바꾼다. 바깥으로 가는 이동은 그대로. */
export function localRedirect(location, target) {
  if (!URL.canParse(location)) return location;
  const to = new URL(location);
  return LOOPBACK.includes(to.hostname) && to.port === new URL(target).port ? to.pathname + to.search + to.hash : location;
}

const readAll = async (stream) => { const parts = []; for await (const c of stream) parts.push(c); return Buffer.concat(parts); };
const FAILED = '<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>화면을 가져오지 못했습니다</title></head><body><main><header><h1>화면을 가져오지 못했습니다</h1></header><section><p>이 화면의 서버가 답하지 않습니다. 시작 기록을 확인해 주세요.</p><p>설계심 시험용 화면입니다.</p></section></main></body></html>';

/** 남의 사이트의 코드가 부른 것인가(주소를 눌러 여는 것은 아니다). 셸 프록시가 모든 답에 CORS 허락을 붙여서 여기서 막는다. */
const fromOtherSite = (h) => ['cross-site', 'same-site'].includes(h['sec-fetch-site']) && h['sec-fetch-mode'] !== 'navigate';

/** @param {ReturnType<typeof resolveFront>} o */
export function createFront({ lanes, upstream, bridge, headers: added, rewrite, routes }) {
  for (const r of rewrite) if (r.to === PAGE_ORIGIN && !r.types.every((t) => JS_TYPES.includes(t))) throw new Error(`rewrite 의 page_origin 은 자바스크립트 답에만 쓸 수 있음 (${r.types.join(' · ')})`);
  const extra = Object.fromEntries(Object.entries(added).map(([k, v]) => [k.toLowerCase(), v]));

  /** 이 답을 고치는 함수. 고칠 것이 없으면 null — 그대로 흘려보낸다. */
  const editor = (type, lane) => {
    const rules = rewrite.filter((r) => r.types.includes(type));
    const withBridge = bridge && type === 'text/html';
    if (!rules.length && !withBridge) return null;
    return (text) => { const out = rules.reduce(rewriteAddress, text); return withBridge ? addBridge(out, lane) : out; };
  };

  const forward = (req, res, target, lane, own) => new Promise((resolve, reject) => {
    const { hostname, port } = new URL(target);
    const headers = { ...req.headers, 'accept-encoding': encodingsFor(req.headers) };
    // 설계심 프록시가 host 를 떼어 낸다. origin 과 host 가 같아야 요청을 받아 주는 서버가 있어 연 주소를 알려 준다.
    if (!headers['x-forwarded-host'] && URL.canParse(headers.origin ?? '')) headers['x-forwarded-host'] = new URL(headers.origin).host;
    const ask = http.request({ hostname, port, method: req.method, path: own ? req.url.slice(own.prefix.length) : req.url, headers }, (up) => {
      const out = { ...up.headers, ...extra };
      if (out.location) out.location = localRedirect(out.location, target);
      const edit = own ? null : editor(mime(up.headers), lane);
      up.on('error', reject);
      if (!edit) { res.writeHead(up.statusCode, out); up.on('end', resolve).pipe(res); return; }
      readAll(up).then(async (raw) => {
        const packed = out['content-encoding'] ?? 'identity', codec = CODECS[packed];
        if (packed !== 'identity' && !codec) throw new Error(`풀 줄 모르는 압축이라 고칠 수 없음 (${packed})`);
        const text = (codec && raw.length ? await codec.open(raw) : raw).toString('utf8'), edited = edit(text);
        const body = edited === text ? raw : codec ? await codec.pack(Buffer.from(edited)) : edited; // 바뀐 것이 없으면 받은 그대로
        const { 'content-length': _, 'transfer-encoding': __, ...keep } = out;
        res.writeHead(up.statusCode, keep);
        res.end(body);
        resolve();
      }).catch(reject);
    });
    ask.on('error', reject);
    res.on('close', () => ask.destroy()); // 보던 사람이 끊으면 뒤 서버 요청도 닫는다
    req.pipe(ask);
  });

  return http.createServer(async (req, res) => {
    let lane = lanes[0].id;
    try {
      const { pathname } = new URL(`http://front${req.url}`), routeOf = (p) => longest(routes, p, (r) => r.prefix), route = routeOf(pathname);
      // 레인의 첫 화면 밖(로그인 · 다른 메뉴)을 새로 열어도 그 앱의 레인으로 본다 — 같은 길로 넘어가는 레인.
      lane = (longest(lanes, pathname, (l) => l.path) ?? (route && lanes.find((l) => routeOf(l.path) === route)) ?? lanes[0]).id;
      const own = route?.standalone ? route : null;
      if (own && fromOtherSite(req.headers)) { res.writeHead(403, extra); res.end(); return; }
      // 화면이 제 자료를 상대 주소로 부르므로 끝에 / 가 있어야 한다. 브라우저에 영구히 남지 않게 302.
      if (own && pathname === own.prefix) { res.writeHead(302, { ...extra, location: `${own.prefix}/${new URL(`http://front${req.url}`).search}` }); res.end(); return; }
      await forward(req, res, route?.to ?? upstream, lane, own);
    } catch (e) {
      if (res.destroyed) return;
      console.error(`[front] ${req.method} ${req.url.split('?')[0]} — ${e.message}`);
      if (res.headersSent) { res.destroy(); return; }
      res.writeHead(502, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...extra });
      res.end(bridge ? addBridge(FAILED, lane) : FAILED);
    }
  });
}

if (import.meta.main) {
  const [dir, port] = process.argv.slice(2);
  if (!dir || !/^\d+$/.test(port ?? '')) { console.error('사용법: front.mjs <어댑터 폴더> <포트>'); process.exit(2); }
  const { manifest } = loadAdapterManifest(path.resolve(dir));
  if (!manifest) { console.error(`[front] ${dir} 에 manifest.json(v3) 이 없음`); process.exit(2); }
  const server = createFront(resolveFront(manifest));
  server.listen(Number(port), '127.0.0.1', () => console.log(`READY ${port}`));
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { server.closeAllConnections(); server.close(() => process.exit(0)); });
}
