// M3-1218-C · U10 시험용 탐침(별도 프로세스 · guard-preload 를 미리 읽고 뜬다). 막을 호스트(.invalid · 절대 풀리지 않음)로
// node 의 길마다 한 번씩 나가 보고 결과를 JSON 한 줄로 찍는다. 막혔으면 LeakBlocked, 안 막혔으면 ENOTFOUND(DNS 까지 감).
import http, { request as namedHttpRequest } from 'node:http';
import https from 'node:https';
import net from 'node:net';
import tls, { connect as namedTlsConnect } from 'node:tls';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { get: cjsHttpsGet } = require('node:https');
const { createConnection: cjsNetCreate } = require('node:net');
const HOST = process.env.PROBE_HOST;
const URL_ = `https://${HOST}/v21.0/1/messages`;
const HTTP_URL = `http://${HOST}/x`;

/** 요청 · 소켓이 오류를 낼 때까지 기다린다(3초 안에 안 나면 timeout). */
const outcome = (emitter) => new Promise((resolve) => {
  const t = setTimeout(() => { emitter.destroy?.(); resolve('timeout'); }, 3000);
  emitter.once('error', (e) => { clearTimeout(t); resolve(e?.name === 'LeakBlocked' ? 'LeakBlocked' : String(e?.code || e?.name)); });
  emitter.once('response', (r) => { clearTimeout(t); r.resume(); resolve(`response ${r.statusCode}`); });
  emitter.once('connect', () => { clearTimeout(t); emitter.destroy(); resolve('connected'); });
  emitter.once('secureConnect', () => { clearTimeout(t); emitter.destroy(); resolve('connected'); });
});

const ways = {
  fetch: async () => { try { await fetch(URL_, { method: 'POST' }); return 'sent'; } catch (e) { return e?.name === 'LeakBlocked' ? 'LeakBlocked' : String(e?.cause?.code || e?.name); } },
  'http.request': () => { const r = http.request(HTTP_URL, { method: 'POST' }); r.end(); return outcome(r); },
  'http.get': () => outcome(http.get({ host: HOST, path: '/x' })),
  'https.request': () => { const r = https.request({ hostname: HOST, path: '/v21.0/1/messages', method: 'POST' }); r.end(); return outcome(r); },
  'https.get': () => outcome(https.get(URL_)),
  'net.connect': () => outcome(net.connect(443, HOST)),
  'net.createConnection': () => outcome(net.createConnection({ host: HOST, port: 443 })),
  'tls.connect': () => outcome(tls.connect({ host: HOST, port: 443, servername: HOST })),
  'named http.request': () => { const r = namedHttpRequest(HTTP_URL); r.end(); return outcome(r); },
  'named tls.connect': () => outcome(namedTlsConnect(443, HOST)),
  'cjs https.get': () => outcome(cjsHttpsGet(URL_)),
  'cjs net.createConnection': () => outcome(cjsNetCreate(443, HOST)),
  'net.Socket.connect': () => outcome(new net.Socket().connect(443, HOST)),
  'agent.createConnection': () => { const r = http.request({ host: HOST, path: '/', createConnection: undefined, agent: new http.Agent() }); r.end(); return outcome(r); },
};

const server = http.createServer((_q, s) => { s.end('ok'); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const out = {};
for (const [k, f] of Object.entries(ways)) out[k] = await f();
// 막을 호스트가 아니면 그대로 나간다(막기가 다 막아 버리지 않는다)
out['local passthrough'] = await outcome(http.get(`http://127.0.0.1:${server.address().port}/`));
server.close();
process.stdout.write(`${JSON.stringify(out)}\n`);
