// sim/core/fakes/pay.mjs — R0-1219-AU · 가짜 결제 칸. 열린 결제의 금액을 보이고, 누르면 결제사 대신 앱 서버에 알림을 보낸다.
// 띄우기: node sim/core/fakes/pay.mjs <어댑터의 설정 파일> <포트>  → 'READY <포트>'
// 설정 틀: specs/sim/manifest.schema.json 의 v3 fake_pay. 이 파일은 앱 이름 · 경로 · 결제사를 모른다(A4).
//
// 이 컴퓨터(loopback) 밖으로는 아무것도 보내지 않는다. 설정이나 시작 기록에 다른 주소가 적혀 있으면 보내기 전에 멈춘다.

import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import { expand, pick } from '../replay/adapter-manifest.mjs';
import { renderPage } from './pay-page.mjs';

const LOOPBACK = ['localhost', '127.0.0.1', '[::1]'];
const KEEP = 50;            // 보낸 기록을 남기는 결제 수
const MAX_BODY = 64 * 1024; // 화면이 보내는 것은 결제 번호 하나다

/** 서명 방식 이름 → 알림에 붙일 머리줄 값. */
const SIGN = {
  header_token: (secret) => secret,
  hmac_sha256: (secret, body) => crypto.createHmac('sha256', secret).update(body).digest('hex'),
};

/** 이 컴퓨터의 http 주소만 통과시킨다. */
export function localUrl(address) {
  const url = new URL(address);
  if (url.protocol !== 'http:' || !LOOPBACK.includes(url.hostname)) throw new Error(`이 컴퓨터 밖의 주소라 보내지 않는다: ${url.host}`);
  return url;
}

/** 틀 속 ${이름} 을 채운다. '${이름}' 하나뿐인 칸은 숫자를 숫자로 둔다. 모르는 이름은 던진다. */
export function fill(tpl, vars) {
  if (Array.isArray(tpl)) return tpl.map((v) => fill(v, vars));
  if (tpl && typeof tpl === 'object') return Object.fromEntries(Object.entries(tpl).map(([k, v]) => [fill(k, vars), fill(v, vars)]));
  if (typeof tpl !== 'string') return tpl;
  const value = (name) => { const v = pick(vars, name); if (v == null) throw new Error(`값이 없음: ${name}`); return v; };
  const only = /^\$\{([\w.]+)\}$/.exec(tpl);
  return only ? value(only[1]) : tpl.replace(/\$\{([\w.]+)\}/g, (_, name) => String(value(name)));
}

const cookieOf = (header, name) => {
  const hit = String(header ?? '').split(';').map((c) => c.trim()).find((c) => c.startsWith(`${name}=`));
  try { return hit ? decodeURIComponent(hit.slice(name.length + 1)) : ''; } catch { return ''; }
};

/** 앱 서버의 답 → 화면에 보일 것. 열린 결제가 없으면 null. */
export function readBill(answer, at, now) {
  const pay = [pick(answer, at.payment)].flat().find((p) => p && Object.entries(at.where ?? {}).every(([k, v]) => pick(p, k) === v));
  const id = pay && pick(pay, at.id);
  if (!id) return null;
  const amount = Number(pick(pay, at.amount)), currency = String(pick(pay, at.currency));
  if (!Number.isFinite(amount) || !/^[a-z]{3}$/i.test(currency)) throw new Error('금액이나 돈 단위를 못 읽음');
  const left = at.expires_at ? Math.floor((Date.parse(pick(pay, at.expires_at)) - now) / 1000) : null;
  return {
    id: String(id), amount, currency,
    items: (at.items && pick(answer, at.items.list) || []).map((i) => ({ title: String(pick(i, at.items.title) ?? ''), quantity: Number(pick(i, at.items.quantity)) })),
    secondsLeft: left === null ? null : left > 0 ? left : 0,
    ordered: Boolean(at.ordered && pick(answer, at.ordered)),
  };
}

/** @returns {(req: { method: string, path: string, headers: object, body: string }) => Promise<{ status: number, headers: object, body: string }>} */
export function createPay(config, { env = process.env, fetch: ask = (...a) => globalThis.fetch(...a), now = Date.now } = {}) {
  const { path: home, bill: from, notify } = config;
  const sign = SIGN[notify.sign.method];
  if (!sign) throw new Error(`모르는 서명 방식: ${notify.sign.method} (아는 것: ${Object.keys(SIGN).join(' · ')})`);
  const sent = new Map(); // 결제 번호 → 보낸 알림들

  const call = (url, init) => ask(localUrl(url), { ...init, redirect: 'error', signal: AbortSignal.timeout(20_000) });

  async function currentBill(values, cookie) {
    const key = from.cookies.map((name) => cookieOf(cookie, name)).find(Boolean);
    if (!key) return null;
    const res = await call(fill(from.url, { ...values, key: encodeURIComponent(key) }), { headers: fill(from.headers ?? {}, values) });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`결제를 못 읽음 (${res.status})`);
    return readBill(await res.json(), from.at, now());
  }

  async function send(values, bill, kind) {
    const amount = bill.amount + (kind === 'wrong' ? notify.wrong_by : 0);
    const body = JSON.stringify(fill(notify.bodies[kind], { ...values, id: bill.id, amount }));
    const headers = { 'content-type': 'application/json', [fill(notify.sign.header, values)]: sign(fill(notify.sign.secret, values), body) };
    const url = fill(notify.url, values);
    const entry = { kind, status: 0, ignored: false };
    const list = sent.get(bill.id) ?? [];
    sent.delete(bill.id); // 다시 넣어 맨 뒤로 — 오래 안 쓴 것부터 버린다
    sent.set(bill.id, [...list, entry]);
    if (sent.size > KEEP) sent.delete(sent.keys().next().value);
    const res = await call(url, { method: 'POST', headers, body });
    entry.status = res.status;
    const answer = await res.json().catch(() => null);
    entry.ignored = Boolean(notify.ignored && pick(answer, notify.ignored));
  }

  return async function handlePay({ method, path, headers, body }) {
    const reply = (status, view) => ({
      status,
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
      body: renderPage({ bill: null, notices: [], problem: '', home, notify, ...view }),
    });
    const kind = path.startsWith(`${home}/`) ? path.slice(home.length + 1) : '';
    if (path.replace(/\/$/, '') !== home && !Object.hasOwn(notify.bodies, kind)) return reply(404, { problem: 'missing' });
    if (method !== (kind ? 'POST' : 'GET')) return reply(405, { problem: 'missing' });

    let bill = null;
    const view = (problem = '') => ({ bill, notices: sent.get(bill?.id) ?? [], problem });
    try {
      const values = JSON.parse(fs.readFileSync(expand(config.values, env), 'utf8'));
      bill = await currentBill(values, headers.cookie);
      if (!kind) return reply(200, view());
      // 화면에 보이던 결제와 지금 결제가 다르면 보내지 않는다(그 사이 새 QR 을 만들었다).
      if (!bill || new URLSearchParams(body).get('id') !== bill.id) return reply(409, view('changed'));
      await send(values, bill, kind);
      bill = (await currentBill(values, headers.cookie)) ?? bill;
      return reply(200, view());
    } catch (e) {
      console.error(`[fake-pay] ${method} ${path} — ${e.message}`);
      return reply(502, view('server'));
    }
  };
}

export function createPayServer(handle) {
  return http.createServer(async (req, res) => {
    try {
      const parts = [];
      let size = 0;
      for await (const c of req) { size += c.length; if (size > MAX_BODY) { res.writeHead(413, { connection: 'close' }).end(); return; } parts.push(c); }
      const out = await handle({ method: req.method, path: req.url.split('?')[0], headers: req.headers, body: Buffer.concat(parts).toString('utf8') });
      res.writeHead(out.status, out.headers).end(out.body);
    } catch (e) {
      console.error(`[fake-pay] ${req.method} — ${e.message}`);
      res.destroy();
    }
  });
}

if (import.meta.main) {
  const [file, port] = process.argv.slice(2);
  if (!file || !/^\d+$/.test(port ?? '')) { console.error('사용법: pay.mjs <설정 파일> <포트>'); process.exit(2); }
  const server = createPayServer(createPay(JSON.parse(fs.readFileSync(file, 'utf8'))));
  server.listen(Number(port), '127.0.0.1', () => console.log(`READY ${port}`));
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { server.closeAllConnections(); server.close(() => process.exit(0)); });
}
