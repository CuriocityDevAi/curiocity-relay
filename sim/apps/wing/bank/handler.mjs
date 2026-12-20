// sim/apps/wing/bank/handler.mjs — R0-1219-AS · 가짜 은행 칸. 열린 QR 의 금액을 보이고, 누르면 결제사 대신 서버에 알림을 보낸다.
// 앞단(front.mjs)이 /sim-pay 를 이리로 넘긴다: handleBank({ method, path, query, headers, body }) → { status, headers, body }
// 환경 값: WING_BOOT_FILE — 시작 명령(boot.sh)이 적는 시작 기록(backend_url · publishable_key · webhook.{path,header,token}).
//
// 이 컴퓨터(loopback) 밖으로는 아무것도 보내지 않는다. 시작 기록에 다른 주소가 적혀 있으면 보내기 전에 멈춘다.

import fs from 'node:fs';
import { renderPage } from './page.mjs';

const PROVIDER = 'pp_xendit_qris_default';
const LOOPBACK = ['localhost', '127.0.0.1', '[::1]'];
const WRONG_BY = 1000; // "금액이 다른 알림"이 더해 보내는 돈
const KEEP = 50;       // 보낸 기록을 남기는 결제 수

/** 알림 세 가지. 이름은 결제사 공식 이벤트 이름이다. */
const NOTICES = {
  paid: { event: 'payment.capture', status: 'SUCCEEDED', extra: 0 },
  expired: { event: 'payment_request.expiry', status: 'EXPIRED', extra: 0 },
  wrong: { event: 'payment.capture', status: 'SUCCEEDED', extra: WRONG_BY },
};

/** 시작 기록의 주소와 경로를 합친다. 이 컴퓨터가 아니면 던진다. */
export function localUrl(path, base) {
  const url = new URL(path, base);
  if (url.protocol !== 'http:' || !LOOPBACK.includes(url.hostname)) throw new Error(`이 컴퓨터 밖의 주소라 보내지 않는다: ${url.host}`);
  return url;
}

const cookieOf = (header, name) => {
  const hit = String(header ?? '').split(';').map((c) => c.trim()).find((c) => c.startsWith(`${name}=`));
  try { return hit ? decodeURIComponent(hit.slice(name.length + 1)) : ''; } catch { return ''; }
};

/** 장바구니 → 은행이 보일 것. QR 이 없으면 null. */
export function readBill(cart, now) {
  const session = cart?.payment_collection?.payment_sessions?.find((s) => s.provider_id === PROVIDER);
  const id = session?.data?.payment_request_id;
  if (!id) return null;
  const left = Math.floor((Date.parse(session.data.expires_at) - now) / 1000);
  return {
    id: String(id),
    amount: Number(session.amount),
    currency: String(session.currency_code ?? cart.currency_code ?? 'idr'),
    items: (cart.items ?? []).map((i) => ({ title: String(i.product_title ?? i.title ?? ''), quantity: Number(i.quantity) })),
    secondsLeft: left > 0 ? left : 0,
    ordered: Boolean(cart.completed_at),
  };
}

export function createBank({ bootFile, fetch: ask = (...a) => globalThis.fetch(...a), now = Date.now }) {
  const sent = new Map(); // 결제 번호 → 보낸 알림들

  const call = (boot, path, init) => ask(localUrl(path, boot.backend_url), { ...init, redirect: 'error', signal: AbortSignal.timeout(20_000) });

  async function currentBill(boot, cookie) {
    // 결제가 끝나면 Wing 이 장바구니 쿠키를 지우고 _wing_paid_cart 로 옮긴다.
    const cartId = cookieOf(cookie, '_medusa_cart_id') || cookieOf(cookie, '_wing_paid_cart');
    if (!cartId) return null;
    const res = await call(boot, `/store/carts/${encodeURIComponent(cartId)}`, { headers: { 'x-publishable-api-key': boot.publishable_key } });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`장바구니를 못 읽음 (${res.status})`);
    return readBill((await res.json()).cart, now());
  }

  async function send(boot, bill, kind) {
    const { event, status, extra } = NOTICES[kind];
    const amount = bill.amount + extra;
    const entry = { kind, amount, status: 0, ignored: false };
    const list = sent.get(bill.id) ?? [];
    sent.delete(bill.id); // 다시 넣어 맨 뒤로 — 오래 안 쓴 것부터 버린다
    sent.set(bill.id, [...list, entry]);
    if (sent.size > KEEP) sent.delete(sent.keys().next().value);
    const res = await call(boot, boot.webhook.path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', [boot.webhook.header]: boot.webhook.token },
      body: JSON.stringify({ event, data: { payment_request_id: bill.id, status, request_amount: amount } }),
    });
    entry.status = res.status;
    entry.ignored = Boolean((await res.json().catch(() => null))?.ignored);
  }

  return async function handleBank({ method, path, headers, body }) {
    const reply = (status, view) => ({
      status,
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
      body: renderPage({ bill: null, notices: [], problem: '', wrongBy: WRONG_BY, ...view }),
    });
    const kind = /^\/sim-pay\/(\w+)$/.exec(path)?.[1];
    if (path.replace(/\/$/, '') !== '/sim-pay' && !Object.hasOwn(NOTICES, kind ?? '')) return reply(404, { problem: 'missing' });
    if (method !== (kind ? 'POST' : 'GET')) return reply(405, { problem: 'missing' });

    let bill = null;
    const view = (problem = '') => ({ bill, notices: sent.get(bill?.id) ?? [], problem });
    try {
      const boot = JSON.parse(fs.readFileSync(bootFile, 'utf8'));
      bill = await currentBill(boot, headers.cookie);
      if (!kind) return reply(200, view());
      // 화면에 보이던 QR 과 지금 QR 이 다르면 보내지 않는다(그 사이 새 QR 을 만들었다).
      if (!bill || new URLSearchParams(body).get('id') !== bill.id) return reply(409, view('changed'));
      await send(boot, bill, kind);
      bill = (await currentBill(boot, headers.cookie)) ?? bill;
      return reply(200, view());
    } catch (e) {
      console.error(`[wing-bank] ${method} ${path} — ${e.message}`);
      return reply(502, view('server'));
    }
  };
}

export const handleBank = createBank({ bootFile: process.env.WING_BOOT_FILE });
