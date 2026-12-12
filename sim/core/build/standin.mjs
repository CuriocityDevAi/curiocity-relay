// sim/core/build/standin.mjs — M3-1212-C: 설계심 전용 외부 결제 대역.
//
// 시험 백엔드에 외부 결제 키가 없으면 결제 생성이 "미설정" 오류로 끝나 흐름을 끝까지 걸을 수 없다.
// 이 계층은 프록시에서 그 오류를 받았을 때만 끼어들어 시험용 응답을 돌려주고, "결제됨" 신호가 오면
// 같은 주문을 백엔드가 받아 주는 다른 수단으로 실제 정산해 주문·영수증·손님 화면이 진짜로 끝나게 한다.
//   · 제품 코드 · 백엔드는 손대지 않는다.  · 키가 있는 백엔드에서는 오류가 안 나므로 절대 끼어들지 않는다.
//   · 경로 · 응답 모양 · 표시 이름은 전부 앱 매니페스트의 standin 선언에서 온다 (A4).

import fs from 'fs';
import crypto from 'crypto';

const KEEP_DAYS = 2;

function matchPath(pattern, path) {
  const a = pattern.split('/'), b = path.split('/');
  if (a.length !== b.length) return null;
  const params = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(':')) params[a[i].slice(1)] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return params;
}

const fillPath = (pattern, id) => pattern.replace(':id', encodeURIComponent(id));
const dig = (obj, dotted) => dotted.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);

// "${x}" 하나뿐인 문자열은 타입을 유지한 값으로, 섞인 문자열은 글자로 치환.
export function fillTemplate(tpl, vars) {
  if (Array.isArray(tpl)) return tpl.map((v) => fillTemplate(v, vars));
  if (tpl && typeof tpl === 'object') {
    return Object.fromEntries(Object.entries(tpl).map(([k, v]) => [k, fillTemplate(v, vars)]));
  }
  if (typeof tpl !== 'string') return tpl;
  const whole = tpl.match(/^\$\{(\w+)\}$/);
  if (whole) return vars[whole[1]] ?? null;
  return tpl.replace(/\$\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
}

/**
 * 백엔드가 설계심이 만든 시험 DB 로 떠 있는지 — 그 DB 에만 있는 시험 관리자 계정으로 확인한다.
 * 대역은 정산 기록을 DB 에 실제로 남기므로, 확실하지 않으면(선언 없음 · 응답 없음 · 다른 계정) 거절한다.
 * @returns {Promise<{ok:boolean, why:string}>}
 */
export async function checkTestDb({ decl, upstream, timeoutMs = 5000 }) {
  const t = decl?.test_db;
  if (!t?.path || !t.field || !t.suffix) return { ok: false, why: '시험 DB 확인 방법이 선언되지 않음' };
  let timer;
  try {
    const r = await Promise.race([
      upstream({ method: 'GET', path: t.path, headers: {} }),
      new Promise((_, no) => { timer = setTimeout(() => no(new Error('응답 없음')), timeoutMs); }),
    ]);
    if (r.status !== 200) return { ok: false, why: `시험 DB 확인 실패 (응답 ${r.status})` };
    return String(dig(r.json, t.field) ?? '').endsWith(t.suffix)
      ? { ok: true, why: '시험 DB 확인됨' } : { ok: false, why: '설계심 시험 DB 가 아님' };
  } catch (e) {
    return { ok: false, why: `시험 DB 확인 실패 (${e?.message || e})` };
  } finally { clearTimeout(timer); }
}

/**
 * @param {object}   decl      매니페스트 standin 선언
 * @param {Function} upstream  ({method,path,headers,body}) → {status, json}
 * @param {string}   [storeFile] 재시작 뒤에도 진행 중인 건을 잃지 않게 저장할 파일
 */
export function createStandin({ decl, upstream, storeFile = null, now = () => Date.now() }) {
  const entries = new Map(); // ref → entry
  try {
    for (const e of JSON.parse(fs.readFileSync(storeFile, 'utf8'))) {
      if (now() - e.createdAt < KEEP_DAYS * 86_400_000) entries.set(e.ref, e);
    }
  } catch { /* 저장본 없음 */ }
  const save = () => {
    if (!storeFile) return;
    try { fs.writeFileSync(storeFile, JSON.stringify([...entries.values()])); } catch { /* 저장 실패는 무시 */ }
  };

  const latest = (orderId, states) => [...entries.values()].reverse()
    .find((e) => e.orderId === orderId && states.includes(e.state)) ?? null;
  const stateOf = (e) => (e.state === 'pending' && now() >= e.expiresAt ? 'expired' : e.state);
  const vars = (e) => ({
    ...(e.settled ?? {}),
    order_id: e.orderId, amount: e.amount, ref: e.ref, qr: e.qr, state: stateOf(e),
    at: new Date(e.createdAt).toISOString(), expires_at: new Date(e.expiresAt).toISOString(),
    receipt_id: e.settled?.receipt_id ?? null, receipt_no: e.settled?.receipt_no ?? null,
  });

  function issue(orderId, amount, body) {
    const ref = `${decl.ref_prefix}${crypto.randomBytes(6).toString('hex')}`;
    const t = now();
    const entry = {
      ref, orderId, amount, body, state: 'pending', createdAt: t, settledAt: null, settled: null,
      expiresAt: t + (decl.expires_min ?? 15) * 60_000,
      qr: `${decl.qr_prefix}|${ref}`, // 실제 결제 앱이 읽어도 결제가 될 수 없는 글자
    };
    entries.set(ref, entry);
    save();
    return entry;
  }

  async function amountFor(orderId, body, headers) {
    const given = Number(body?.[decl.amount.body_field]);
    if (given > 0) return given;
    const r = await upstream({ method: 'GET', path: fillPath(decl.amount.path, orderId), headers });
    return Number(dig(r.json, decl.amount.field)) || 0;
  }

  const inFlight = new Map(); // ref → Promise (두 번 눌러도 정산은 한 번)
  function settle(entry, headers) {
    if (!inFlight.has(entry.ref)) {
      inFlight.set(entry.ref, (async () => {
        const r = await upstream({
          method: 'POST', path: fillPath(decl.trigger.path, entry.orderId), headers,
          body: { ...entry.body, ...decl.settle_as },
        });
        if (r.status >= 200 && r.status < 300) {
          Object.assign(entry, {
            state: 'captured', settledAt: now(),
            settled: { receipt_id: r.json?.receipt_id ?? null, receipt_no: r.json?.receipt_no ?? null },
          });
          save();
        }
        return r;
      })().finally(() => inFlight.delete(entry.ref)));
    }
    return inFlight.get(entry.ref);
  }

  /** 프록시로 넘기기 전. 이 대역이 만든 건에 대한 요청이면 응답을, 아니면 null. */
  async function before({ method, path, query = {}, headers, body }) {
    for (const route of decl.routes) {
      if (route.method !== method) continue;
      const params = matchPath(route.path, path);
      if (!params) continue;
      const askedRef = route.ref_field ? (query[route.ref_field] ?? body?.[route.ref_field]) : null;
      const entry = askedRef
        ? entries.get(String(askedRef)) ?? null
        : latest(params.id, ['pending']);
      if (!entry || entry.orderId !== params.id) return null;
      if (route.role === 'pending' && stateOf(entry) !== 'pending') return null;

      if (route.role === 'settle') {
        if (stateOf(entry) === 'pending') {
          const r = await settle(entry, headers);
          if (entry.state !== 'captured') return { status: r.status, json: r.json ?? { message: 'settle failed' } };
        } else if (entry.state !== 'captured') {
          return { status: 409, json: { type: 'conflict', message: `test payment is ${stateOf(entry)}` } };
        }
      } else if (route.role === 'cancel') {
        entry.state = 'canceled';
        save();
      } else if (route.role === 'renew') {
        if (entry.state === 'captured') return { status: 409, json: { type: 'conflict', message: 'already paid' } };
        entry.state = 'canceled'; // 저장은 바로 아래 issue() 가 함께 한다
        return { status: 200, json: fillTemplate(route.reply, vars(issue(entry.orderId, entry.amount, entry.body))) };
      }
      const status = stateOf(entry) === 'canceled' && route.role === 'status' ? 'failed' : stateOf(entry);
      return { status: 200, json: fillTemplate(route.reply, { ...vars(entry), state: status }) };
    }
    return null;
  }

  // 정산에 쓴 대체 수단이 화면에 드러나지 않게 원래 수단으로 되돌려 보여 준다.
  //   ① 표식이 든 결제 기록  ② 이 대역으로 끝난 주문의 "대표 결제 수단" 한 칸.
  function rewrite(json) {
    const { marker, set, drop, order_fields: orderFields, order_id_fields: idFields } = decl.rewrite;
    const done = new Set([...entries.values()].filter((e) => e.state === 'captured').map((e) => e.orderId));
    let changed = false;
    const hasMarker = (o) => Object.values(o).some((v) => v === marker);
    const walk = (node, inOrder) => {
      if (Array.isArray(node)) { node.forEach((v) => walk(v, inOrder)); return; }
      if (!node || typeof node !== 'object') return;
      const mine = inOrder || idFields.some((f) => done.has(node[f]));
      if (hasMarker(node) || Object.values(node).some((v) => v && typeof v === 'object' && !Array.isArray(v) && hasMarker(v))) {
        for (const [k, v] of Object.entries(set)) if (k in node) { node[k] = v; changed = true; }
      }
      Object.values(node).forEach((v) => walk(v, mine));
      if (hasMarker(node)) for (const k of drop) if (k in node) { node[k] = null; changed = true; }
      if (mine) {
        for (const [k, { from, to }] of Object.entries(orderFields)) {
          if (node[k] === from) { node[k] = to; changed = true; }
        }
      }
    };
    walk(json, false);
    return changed;
  }

  /** 백엔드 응답을 받은 뒤. 바꿀 게 있으면 {status, json}, 없으면 null. */
  async function after({ method, path, headers, body, status, json }) {
    if (!json || typeof json !== 'object') return null;
    const t = decl.trigger;
    const params = method === t.method ? matchPath(t.path, path) : null;
    if (params) {
      const wants = Object.entries(t.body).every(([k, v]) => body?.[k] === v);
      if (wants && status >= 400 && JSON.stringify(json).includes(t.error)) {
        const amount = await amountFor(params.id, body, headers);
        if (!(amount > 0)) return null;
        const open = latest(params.id, ['pending']);
        if (open) open.state = 'canceled';
        return { status: 200, json: fillTemplate(decl.created, vars(issue(params.id, amount, body))) };
      }
      if (!wants && status < 300) { // 다른 수단으로 받았으면 대기 중이던 시험용 건은 끝난 것
        const open = latest(params.id, ['pending']);
        if (open) { open.state = 'canceled'; save(); }
      }
    }
    return rewrite(json) ? { status, json } : null;
  }

  function status() {
    const recent = [...entries.values()].filter((e) => stateOf(e) === 'pending' || (e.settledAt && now() - e.settledAt < 60_000));
    return { enabled: true, label: decl.label, active: recent.length > 0 };
  }

  return { before, after, status };
}
