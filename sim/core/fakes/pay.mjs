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
const PATIENCE = 20_000;   // 앱 서버의 답을 기다리는 시간(ms)
const AGAIN = 1500;        // 같은 단추를 이 안에 또 누르면 한 번으로 친다(ms). 일부러 또 보내려면 그 뒤에 누른다
const OPEN_MAX = 10;       // 기다리는 결제를 서버에 물을 때 읽어 볼 최대 수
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

/** 결제 번호. 답에 없으면 설정이 적은 다른 칸(at.id_from)의 글자에서 꺼낸다. 적은 모양이 아니면 없는 것이다. */
const idOf = (pay, { id, id_from: other }) => pick(pay, id) || (other && new RegExp(other.match).exec(pick(pay, other.at) ?? '')?.[1]);

/** 앱 서버의 답 → 화면에 보일 것. 열린 결제가 없으면 null. */
export function readBill(answer, at, now) {
  const pay = [pick(answer, at.payment)].flat().find((p) => p && Object.entries(at.where ?? {}).every(([k, v]) => pick(p, k) === v));
  const id = pay && idOf(pay, at);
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

/** 설정 → 청구서 출처들. bill 하나만 적은 설정은 이름 없는 출처 하나다. */
function sourcesOf({ bill, bills, notify }) {
  if (Boolean(bill) === Boolean(bills?.length)) throw new Error('청구서 출처는 bill 이나 bills 중 하나로 적는다');
  const sources = bills ? bills.map((b) => ({ name: b.name, from: b.bill, notify: b.notify ?? notify })) : [{ name: '', from: bill, notify }];
  if (bills && sources.some((s, i) => !s.name || sources.findIndex((o) => o.name === s.name) !== i)) throw new Error('출처의 이름이 비었거나 겹친다');
  for (const { notify: n } of sources) if (!SIGN[n.sign.method]) throw new Error(`모르는 서명 방식: ${n.sign.method} (아는 것: ${Object.keys(SIGN).join(' · ')})`);
  return sources;
}

/** @returns {(req: { method: string, path: string, headers: object, body: string }) => Promise<{ status: number, headers: object, body: string }>} */
export function createPay(config, { env = process.env, fetch: ask = (...a) => globalThis.fetch(...a), now = Date.now } = {}) {
  const { path: home } = config;
  const sources = sourcesOf(config);
  const lookMs = sources.length > 1 ? 3000 : PATIENCE; // 한 곳이 멈춰도 다른 곳의 청구서는 곧 보여야 한다
  const sent = new Map();    // 출처 + 결제 번호 → 보낸 알림들. 번호가 같아도 출처가 다르면 다른 결제다
  const pressed = new Map(); // 출처 + 단추 + 결제 번호 → 방금 누른 것
  const keyOf = (...parts) => JSON.stringify(parts);

  const readValues = () => JSON.parse(fs.readFileSync(expand(config.values, env), 'utf8'));
  const call = (url, init) => ask(localUrl(url), { signal: AbortSignal.timeout(PATIENCE), ...init, redirect: 'error' });

  /** 이 출처의 지금 청구서와, 돈을 기다리는 다른 청구서들. wanted = 목록에서 고른 결제 번호. */
  async function currentBills({ name, from }, values, cookie, wanted = '', ms = PATIENCE) {
    const signal = AbortSignal.timeout(ms);
    const get = async (where, vars) => {
      const res = await call(fill(where.url, vars), { headers: fill(where.headers ?? {}, values), signal });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`결제를 못 읽음 (${res.status})`);
      return res.json();
    };
    const key = (from.cookies ?? []).map((name) => cookieOf(cookie, name)).find(Boolean)
      || (from.key_from && pick(await get(from.key_from, values), from.key_from.at));
    const read = async (k) => { const answer = await get(from, { ...values, key: encodeURIComponent(k) }); return answer && readBill(answer, from.at, now()); };
    const mine = key ? await read(key) : null;
    if (!from.open_from) return { bill: mine, others: [], listed: false };
    // 쿠키가 없는 다른 기기에서 열어도 보이게, 결제를 기다리는 번호를 서버에 묻는다(최근 것부터). 404 = 그 길이 없는 서버.
    let keys = null;
    try { keys = pick(await get(from.open_from, values), from.open_from.at); } catch (e) { if (!mine) throw e; }
    const rest = (await Promise.all((Array.isArray(keys) ? keys : []).filter((k) => typeof k === 'string' && k !== key).slice(0, OPEN_MAX).map((k) => read(k).catch(() => null)))).filter(Boolean);
    const waiting = rest.filter((b) => !b.ordered && b.secondsLeft !== 0);
    // 방금 여기서 알림을 보낸 것은 주문이 된 뒤에도 결과를 보인다. 남이 끝낸 옛 결제는 안 보인다.
    const bill = (wanted && [mine, ...rest].find((b) => b?.id === wanted)) || mine || waiting[0] || rest.find((b) => sent.has(keyOf(name, b.id))) || null;
    return { bill, others: waiting.filter((b) => b !== bill), listed: Array.isArray(keys) };
  }

  async function send({ name, notify }, values, bill, kind) {
    const amount = bill.amount + (kind === 'wrong' ? notify.wrong_by : 0);
    const body = JSON.stringify(fill(notify.bodies[kind], { ...values, id: bill.id, amount }));
    const headers = { 'content-type': 'application/json', [fill(notify.sign.header, values)]: SIGN[notify.sign.method](fill(notify.sign.secret, values), body) };
    const url = fill(notify.url, values);
    const entry = { kind, status: 0, ignored: false, waiting: true };
    const key = keyOf(name, bill.id), list = sent.get(key) ?? [];
    sent.delete(key); // 다시 넣어 맨 뒤로 — 오래 안 쓴 것부터 버린다
    sent.set(key, [...list, entry]);
    if (sent.size > KEEP) sent.delete(sent.keys().next().value);
    try {
      const res = await call(url, { method: 'POST', headers, body });
      entry.status = res.status;
      const answer = await res.json().catch(() => null);
      entry.ignored = Boolean(notify.ignored && pick(answer, notify.ignored));
    } finally { entry.waiting = false; }
  }

  const failed = (source, e) => { console.error(`[fake-pay] ${[home, source.name].filter(Boolean).join(' · ')} — ${e.message}`); return 'server'; };

  /** 한 출처의 지금 청구서. 못 읽어도 던지지 않는다 — 다른 출처는 보여야 한다. */
  async function look(source, cookie, wanted) {
    try { return { ...await currentBills(source, readValues(), cookie, wanted, lookMs), problem: '' }; } catch (e) { return { bill: null, problem: failed(source, e) }; }
  }

  async function press(source, kind, id, cookie) {
    let seen = { bill: null }, tried = false;
    try {
      const values = readValues();
      seen = await currentBills(source, values, cookie, id);
      const { bill } = seen;
      // 화면에 보이던 결제와 지금 결제가 다르면 보내지 않는다(그 사이 새 QR 을 만들었다).
      if (!bill || id !== bill.id) return { ...seen, status: 409, tried, problem: 'changed' };
      tried = true;
      await send(source, values, bill, kind);
      const next = await currentBills(source, values, cookie, id);
      seen = next.bill ? next : seen;
      return { ...seen, status: 200, tried, problem: '' };
    } catch (e) {
      return { ...seen, status: 502, tried, problem: failed(source, e) };
    }
  }

  /** 같은 단추를 빠르게 두 번 누른 것은 한 번이다. 두 번째는 첫 번째의 결과를 같이 본다. */
  async function pressOnce(source, kind, id, cookie) {
    for (const [k, p] of pressed) if (now() >= p.until) pressed.delete(k);
    const key = keyOf(source.name, kind, id);
    const before = pressed.get(key);
    if (before) return before.result;
    const mine = { until: Infinity, result: press(source, kind, id, cookie) };
    pressed.set(key, mine);
    const result = await mine.result;
    mine.until = result.tried ? now() + AGAIN : 0; // 못 보냈으면 바로 다시 누를 수 있다
    return result;
  }

  /** 설정이 only_if 를 적었으면, 그 주소가 답하는 서버(가짜 결제사를 끼운 서버)에서만 이 화면이 있다. */
  async function onFake() {
    if (!config.only_if) return true;
    const res = await call(fill(config.only_if, readValues()));
    await res.body?.cancel();
    return res.ok;
  }

  return async function handlePay({ method, path, query = '', headers, body }) {
    const wanted = method === 'GET' ? new URLSearchParams(query).get('pick') ?? '' : '';
    const page = (status, views) => ({
      status,
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
      body: renderPage({ home, wanted, sources: views }),
    });
    const only = (status, problem) => page(status, [{ name: '', notify: sources[0].notify, bill: null, notices: [], problem }]);
    const show = ({ name, from, notify }, { bill, others = [], listed, problem }) => ({ name, notify, bill, others, problem, byCookie: !from.key_from && !listed, notices: (bill && sent.get(keyOf(name, bill.id)) || []).filter((n) => !n.waiting) });

    try { if (!await onFake()) return only(404, 'missing'); } catch (e) { return only(502, failed({ name: '' }, e)); }
    const kind = path.startsWith(`${home}/`) ? path.slice(home.length + 1) : '';
    const knows = (s) => Object.hasOwn(s.notify.bodies, kind);
    if (path.replace(/\/$/, '') !== home && !sources.some(knows)) return only(404, 'missing');
    if (method !== (kind ? 'POST' : 'GET')) return only(405, 'missing');

    const { cookie } = headers;
    if (!kind) {
      const seen = await Promise.all(sources.map((s) => look(s, cookie, wanted)));
      return page(seen.every((v) => v.problem) ? 502 : 200, sources.map((s, i) => show(s, seen[i])));
    }
    const form = new URLSearchParams(body);
    const source = sources.find((s) => s.name === (form.get('from') ?? ''));
    if (!source) return only(409, 'changed');
    if (!knows(source)) return only(404, 'missing');
    const result = await pressOnce(source, kind, form.get('id'), cookie);
    const seen = await Promise.all(sources.map((s) => (s === source ? result : look(s, cookie))));
    return page(result.status, sources.map((s, i) => show(s, seen[i])));
  };
}

export function createPayServer(handle) {
  return http.createServer(async (req, res) => {
    try {
      const parts = [];
      let size = 0;
      for await (const c of req) { size += c.length; if (size > MAX_BODY) { res.writeHead(413, { connection: 'close' }).end(); return; } parts.push(c); }
      const out = await handle({ method: req.method, path: req.url.split('?')[0], query: req.url.split('?')[1], headers: req.headers, body: Buffer.concat(parts).toString('utf8') });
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
