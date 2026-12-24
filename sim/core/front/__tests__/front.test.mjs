// M3-1219-AF · 범용 앞단(다리 · 머리줄 · 주소 바꾸기 · 길 나누기)을 지어낸 견본 앱(레인 3개)으로 확인한다.
import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, test } from 'node:test';
import zlib from 'node:zlib';
import { addBridge, createFront, encodingsFor, localRedirect, longest, resolveFront, rewriteAddress } from '../front.mjs';

const BAKED = 'http://127.0.0.1:7100';
const JS = ['application/javascript', 'text/javascript'];
const lane = (id, url, backend = 'screen') => ({ id, kind: 'web', label: id, backend, web: { url } });
const back = (name, port) => ({ name, host_env: `SIM_T_${name.toUpperCase()}_HOST`, host_default: '127.0.0.1', port_env: `SIM_T_${name.toUpperCase()}_PORT`, port_default: port });
const manifest = {
  id: 'demo',
  lanes: [lane('one', '/one'), lane('two', '/two'), lane('three', 'http://127.0.0.1:7000/side/three'), lane('elsewhere', '/x', 'api')],
  backends: [back('screen', 7000), back('api', 7100)],
  front: {
    backend: 'screen', upstream: 'http://127.0.0.1:7001', headers: { 'X-Robots-Tag': 'noindex, nofollow', 'x-more': 'yes' },
    rewrite: [{ from: 'backend:api', to: 'page_origin', types: JS }],
    routes: [{ prefix: '/side', to: 'http://127.0.0.1:7002' }],
  },
};
const toPage = { from: BAKED, to: 'page_origin' };
const run = (code, origin) => new Function('globalThis', `return ${code}`)({ location: { origin } });

test('설정 풀기: 이 앞단의 웹 레인만 · backend: 는 그 백엔드의 지금 포트(환경 값을 따른다)', () => {
  const plan = resolveFront(manifest, {});
  assert.deepEqual(plan.lanes, [{ id: 'one', path: '/one' }, { id: 'two', path: '/two' }, { id: 'three', path: '/side/three' }]);
  assert.equal(plan.rewrite[0].from, BAKED);
  assert.equal(resolveFront(manifest, { SIM_T_API_PORT: '7999' }).rewrite[0].from, 'http://127.0.0.1:7999');
});
test('잘못 적은 설정은 까닭을 말하며 멈춘다', () => {
  const bad = (front) => () => createFront(resolveFront({ ...manifest, front: { ...manifest.front, ...front } }, {}));
  assert.throws(() => resolveFront({ ...manifest, front: undefined }), /front 칸이 없음/);
  assert.throws(bad({ backend: 'none' }), /웹 레인이 없음/);
  assert.throws(bad({ upstream: 'backend:none' }), /없는 백엔드/);
  assert.throws(bad({ rewrite: [{ ...toPage, types: ['text/html'] }] }), /자바스크립트/);
});

test('다리는 head 맨 앞에 레인 이름을 달고 들어간다', () => {
  const out = addBridge('<html><head lang="x"><script src="/app.js"></script></head><body></body></html>', 'abc');
  assert.match(out, /<head lang="x"><script src="\/vendor\/html-to-image\.js"><\/script><script src="\/bridge\.js" data-app="abc"><\/script><script src="\/app\.js">/);
  assert.equal(out.split('/bridge.js').length, 2);
});
test('<header> 를 head 로 잘못 보지 않는다', () => assert.match(addBridge('<header>x</header>', 'abc'), /^<script.*<header>x<\/header>$/));

test('코드 속 서버 주소는 브라우저가 연 주소가 된다 — localhost · 127.0.0.1 · 세 따옴표', () => {
  const now = 'https://sim.example:8443';
  for (const host of ['localhost', '127.0.0.1']) for (const q of ['"', "'", '`']) {
    assert.equal(run(rewriteAddress(`${q}http://${host}:7100${q}`, toPage), now), now);
    assert.equal(run(rewriteAddress(`${q}http://${host}:7100/api/x${q}.length`, toPage), now), `${now}/api/x`.length);
  }
  assert.equal(run(rewriteAddress('`http://localhost:7100/api/${1 + 1}?a=${"b"}`', toPage), now), `${now}/api/2?a=b`);
});
test('다른 포트 · 다른 서버 주소는 건드리지 않는다', () => {
  const js = 'a("http://localhost:71000/x","http://localhost:9000","https://api.example.com:7100")';
  assert.equal(rewriteAddress(js, toPage), js);
});
test('정해진 주소로 바꾸기: 이름이 더 긴 다른 서버는 그대로', () => {
  const rule = { from: 'https://api.example.com', to: 'http://127.0.0.1:7100' };
  assert.equal(rewriteAddress('<a href="https://api.example.com/x">https://api.example.com.evil https://api.example.com:1</a>', rule),
    '<a href="http://127.0.0.1:7100/x">https://api.example.com.evil https://api.example.com:1</a>');
});

test('뒤 서버 안쪽 주소로 가는 이동만 경로로 바꾼다', () => {
  const up = 'http://127.0.0.1:7001';
  assert.equal(localRedirect('http://localhost:7001/one/more?a=1#b', up), '/one/more?a=1#b');
  assert.equal(localRedirect('https://out.example/62', up), 'https://out.example/62');
  assert.equal(localRedirect('/one', up), '/one');
});
test('접두어는 더 긴 것이 이기고 이름이 이어진 다른 길은 안 걸린다', () => {
  const pick = (p) => longest(['/', '/one', '/one/deep'], p, (x) => x);
  assert.deepEqual(['/one/deep/x', '/one', '/onetwo'].map(pick), ['/one/deep', '/one', '/']);
  assert.equal(longest(['/one'], '/onetwo', (x) => x), undefined);
});

// ── 가짜 서버 뒤에서 ─────────────────────────────────────────────────────────
const servers = [];
const listen = (s) => new Promise((ok) => { servers.push(s); s.listen(0, '127.0.0.1', () => ok(`http://127.0.0.1:${s.address().port}`)); });
const fake = (name, seen) => http.createServer(async (req, res) => {
  let body = '';
  for await (const c of req) body += c;
  seen.push({ method: req.method, url: req.url, headers: req.headers, body });
  const say = (type, text, more = {}) => { res.writeHead(200, { 'content-type': type, ...more }); res.end(text); };
  if (req.url === '/one/go') { res.writeHead(307, { location: `http://localhost:${req.socket.localPort}/one/next` }); return res.end(); }
  if (req.url.startsWith('/app.js')) return say('application/javascript; charset=UTF-8', `sdk({baseUrl:"${BAKED}"})`);
  if (req.url === '/data') return say('application/json', JSON.stringify({ at: BAKED }));
  if (req.url === '/a.woff2') return say('font/woff2', Buffer.from([0, 255, 128, 10]));
  if (req.url === '/packed') return say('text/html', 'x', { 'content-encoding': 'br' });
  if (req.url === '/slow') { res.on('close', () => seen.push({ closed: true })); return; }
  if (req.method === 'POST') return say('text/x-component', '0:{"ok":true}', { 'set-cookie': ['a=1; Path=/', 'b=2; Path=/'] });
  const html = `<html><head><title>${name}</title></head><body>가나다</body></html>`;
  return say('text/html; charset=utf-8', html, { 'content-length': Buffer.byteLength(html) });
});
const mainSeen = [], sideSeen = [];
let plan, front;
const open = (more) => listen(createFront({ ...plan, ...more }));
before(async () => {
  const main = await listen(fake('main', mainSeen)), side = await listen(fake('side', sideSeen));
  plan = { ...resolveFront(manifest, {}), upstream: main, routes: [{ prefix: '/side', to: side }] };
  front = await open();
});
after(() => { for (const s of servers) { s.closeAllConnections(); s.close(); } });
const get = async (url, o) => { const r = await fetch(url, { redirect: 'manual', ...o }); return { status: r.status, headers: r.headers, text: await r.text() }; };

test('모든 답에 설정한 머리줄 — 화면 · 코드 · 글꼴 · 이동 · 넘긴 길 · 오류', async () => {
  const dead = await open({ upstream: 'http://127.0.0.1:1' });
  for (const u of [...['/one', '/app.js', '/a.woff2', '/one/go', '/side/three'].map((p) => front + p), `${dead}/one`]) {
    const { headers } = await get(u);
    assert.deepEqual([headers.get('x-robots-tag'), headers.get('x-more')], ['noindex, nofollow', 'yes'], u);
  }
});
test('모든 레인이 자기 이름을 단 다리를 받는다 · 길이 표시가 어긋나지 않는다', async () => {
  for (const l of plan.lanes) {
    const r = await get(front + l.path);
    assert.equal(r.status, 200);
    assert.ok(r.text.includes(`data-app="${l.id}"`), l.id);
    assert.ok(r.text.endsWith('</html>'), l.id);
  }
});
test('첫 화면 밖을 새로 열어도 같은 길로 넘어가는 레인의 이름을 단다 · 아무 길도 아니면 첫 레인', async () => {
  const side = plan.routes[0].to, lanes = [{ id: 'first', path: '/one' }, { id: 'beside', path: '/side/home' }], url = await open({ lanes, routes: [{ prefix: '/side', to: side }] });
  for (const [p, id] of [['/side/home', 'beside'], ['/side/login', 'beside'], ['/elsewhere', 'first']]) assert.ok((await get(url + p)).text.includes(`data-app="${id}"`), p);
});
test('다리를 끄면 화면이 그대로 간다', async () => {
  assert.equal((await get(`${await open({ bridge: false })}/one`)).text, '<html><head><title>main</title></head><body>가나다</body></html>');
});
test('적은 종류의 답만 주소가 바뀐다 — 자료(JSON)와 글꼴은 한 바이트도 안 바뀐다', async () => {
  assert.equal((await get(`${front}/app.js?v=1`)).text, 'sdk({baseUrl:(globalThis.location.origin)})');
  assert.deepEqual(JSON.parse((await get(`${front}/data`)).text), { at: BAKED });
  assert.deepEqual([...new Uint8Array(await (await fetch(`${front}/a.woff2`)).arrayBuffer())], [0, 255, 128, 10]);
});
test('보내기(POST): 본문 · 쿠키 둘 · 연 주소가 그대로 간다', async () => {
  const r = await get(`${front}/one/add?x=1`, { method: 'POST', body: '["v1",2]', headers: { origin: 'https://sim.example:8443', cookie: 'c=1' } });
  const last = mainSeen.at(-1);
  assert.deepEqual([last.url, last.body, last.headers.cookie, last.headers['x-forwarded-host']], ['/one/add?x=1', '["v1",2]', 'c=1', 'sim.example:8443']);
  assert.deepEqual([r.text, r.headers.getSetCookie()], ['0:{"ok":true}', ['a=1; Path=/', 'b=2; Path=/']]);
});
test('앞에서 이미 적어 준 x-forwarded-host 는 덮지 않는다', async () => {
  await get(`${front}/one`, { headers: { origin: 'https://other.example', 'x-forwarded-host': 'sim.example' } });
  assert.equal(mainSeen.at(-1).headers['x-forwarded-host'], 'sim.example');
});
test('접두어가 맞는 길은 그 대상으로만 간다 · 본문과 쿠키도 같이', async () => {
  const n = mainSeen.length;
  await get(`${front}/side/paid?order=7`, { method: 'POST', body: 'amount=1', headers: { cookie: 'c=1' } });
  const last = sideSeen.at(-1);
  assert.deepEqual([last.method, last.url, last.body, last.headers.cookie], ['POST', '/side/paid?order=7', 'amount=1', 'c=1']);
  assert.equal(mainSeen.length, n);
  await get(`${front}/sideways`);
  assert.equal(mainSeen.at(-1).url, '/sideways');
});
test('따로 여는 화면(standalone): 접두어를 떼고 · 본문은 그대로 · 끝 / 를 붙여 주고 · 남의 사이트가 부르면 403', async () => {
  const to = plan.routes[0].to, url = await open({ routes: [{ prefix: '/side', to, standalone: true }] }), n = () => sideSeen.length;
  const page = await get(`${url}/side/`);
  assert.equal(page.text, '<html><head><title>side</title></head><body>가나다</body></html>'); assert.equal(sideSeen.at(-1).url, '/');
  assert.equal(page.headers.get('x-robots-tag'), 'noindex, nofollow');
  await get(`${url}/side/send?a=1`, { method: 'POST', body: '{}', headers: { 'content-type': 'application/json' } });
  assert.deepEqual([sideSeen.at(-1).url, sideSeen.at(-1).body, sideSeen.at(-1).headers['content-type']], ['/send?a=1', '{}', 'application/json']);
  const bare = await get(`${url}/side?a=1`);
  assert.deepEqual([bare.status, bare.headers.get('location')], [302, '/side/?a=1']);
  const asked = n(), from = (site, mode) => raw(`${url}/side/`, { 'sec-fetch-site': site, 'sec-fetch-mode': mode }).then((r) => r.status);
  assert.deepEqual([await from('cross-site', 'cors'), await from('same-site', 'no-cors')], [403, 403]); assert.equal(n(), asked);
  assert.deepEqual([await from('cross-site', 'navigate'), await from('same-origin', 'cors')], [200, 200]);
});
test('뒤 서버가 죽었거나 답 · 주소가 이상해도 앞단은 살아 있다', async () => {
  const dead = await open({ upstream: 'http://127.0.0.1:1' });
  for (const u of [`${dead}/one`, `${dead}//`, `${dead}/one`, `${front}/packed`]) {
    const r = await get(u);
    assert.equal(r.status, 502, u);
    assert.match(r.text, /답하지 않습니다/);
  }
});
test('보던 사람이 중간에 끊으면 뒤 서버 요청도 닫힌다', async () => {
  const stop = new AbortController();
  const asked = fetch(`${front}/slow`, { signal: stop.signal }).catch(() => {});
  const wait = async (ok) => { for (let i = 0; i < 100 && !ok(); i++) await new Promise((r) => setTimeout(r, 20)); assert.ok(ok()); };
  await wait(() => mainSeen.at(-1).url === '/slow');
  stop.abort();
  await asked;
  await wait(() => mainSeen.at(-1).closed);
});

// ── 압축 (M0-1219-CD) — 뒤 서버는 적어 보낸 accept-encoding 대로 gzip 을 준다 ──
const CSS = 'a{color:red}'.repeat(500), CODE = `sdk("${BAKED}/x");`.repeat(300), PLAIN_CODE = 'ok();'.repeat(500);
const zipped = (seen = []) => http.createServer((req, res) => {
  seen.push(req.headers['accept-encoding']);
  const [type, text] = { '/a.css': ['text/css', CSS], '/a.js': ['application/javascript', CODE], '/b.js': ['application/javascript', PLAIN_CODE], '/data': ['application/json', '{"a":1}'] }[req.url] ?? ['text/html; charset=utf-8', '<html><head></head><body>가나다</body></html>'];
  const zip = req.url === '/always' || /gzip/.test(req.headers['accept-encoding'] ?? ''), body = zip ? zlib.gzipSync(text) : Buffer.from(text);
  res.writeHead(200, { 'content-type': type, 'content-length': body.length, vary: 'Accept-Encoding', ...(zip ? { 'content-encoding': 'gzip' } : {}) });
  res.end(req.method === 'HEAD' ? undefined : body);
});
// fetch 는 압축을 저절로 풀므로 받은 바이트를 그대로 보려면 http 로 부른다.
const raw = (url, headers, method = 'GET') => new Promise((ok, no) => http.request(url, { headers, method }, async (res) => { const parts = []; for await (const c of res) parts.push(c); ok({ status: res.statusCode, headers: res.headers, body: Buffer.concat(parts) }); }).on('error', no).end());
const asks = (dest, more) => ({ 'accept-encoding': 'gzip, deflate, br, zstd', 'sec-fetch-dest': dest, ...more });

test('압축은 부품(코드 · 꾸밈 · 그림 · 글꼴)을 부를 때만 · 풀 줄 아는 것만 받겠다고 한다', () => {
  for (const d of ['script', 'style', 'image', 'font']) assert.equal(encodingsFor(asks(d)), 'gzip, br', d);
  for (const d of ['document', 'iframe', 'empty', undefined]) assert.equal(encodingsFor(asks(d)), 'identity', String(d));
  assert.equal(encodingsFor(asks('script', { 'accept-encoding': 'gzip;q=0, br;q=0.5' })), 'br');
  assert.equal(encodingsFor(asks('script', { 'accept-encoding': 'zstd' })), 'identity');
  assert.equal(encodingsFor(asks('script', { range: 'bytes=0-9' })), 'identity');
});
test('꾸밈 · 고칠 것 없는 코드는 뒤 서버가 압축한 바이트 그대로 온다', async () => {
  const url = await open({ upstream: await listen(zipped()) });
  for (const [p, dest, text] of [['/a.css', 'style', CSS], ['/b.js', 'script', PLAIN_CODE]]) {
    const r = await raw(url + p, asks(dest));
    assert.equal(r.headers['content-encoding'], 'gzip', p);
    assert.deepEqual(r.body, zlib.gzipSync(text), p);
  }
});
test('주소를 바꿔야 하는 코드는 풀어서 고치고 다시 압축한다', async () => {
  const r = await raw(`${await open({ upstream: await listen(zipped()) })}/a.js`, asks('script'));
  assert.equal(r.headers['content-encoding'], 'gzip');
  const code = zlib.gunzipSync(r.body).toString();
  assert.ok(!code.includes(BAKED) && code.includes('globalThis.location.origin'));
  assert.ok(r.body.length < code.length / 5);
});
test('화면 글 · 자료는 압축 없이 받아 글로 넘긴다(기록이 읽는다) · 그래도 압축해 온 화면 글에는 다리가 한 번 들어간다', async () => {
  const seen = [], url = await open({ upstream: await listen(zipped(seen)) });
  const page = await raw(`${url}/one`, asks('iframe')), data = await raw(`${url}/data`, asks('empty'));
  assert.deepEqual(seen, ['identity', 'identity']);
  assert.deepEqual([page.headers['content-encoding'], data.headers['content-encoding']], [undefined, undefined]);
  assert.match(page.body.toString(), /bridge\.js.*가나다/);
  assert.equal(data.body.toString(), '{"a":1}');
  const always = await raw(`${url}/always`, asks('iframe'));
  assert.equal(zlib.gunzipSync(always.body).toString().split('/bridge.js').length, 2);
});
test('본문 없는 물음(HEAD)도 압축 때문에 넘어지지 않는다', async () => {
  const url = await open({ upstream: await listen(zipped()) });
  for (const p of ['/a.js', '/always']) assert.equal((await raw(url + p, asks('script'), 'HEAD')).status, 200, p);
});
