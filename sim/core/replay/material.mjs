// sim/core/replay/material.mjs — M3-1213-C (L2): 승인한 경로를 나중에 사람 없이 다시 걷는 데 필요한 재료.
//   1. 입력값은 남기고 개인정보만 가린다. 가린 자리는 private = 'phone' 처럼 "무슨 자리인지" 표시가 남는다.
//   2. 재료(시드 · 시작 상태 · 손님 · 단계마다 기다릴 것)가 빠졌는지 본다 — 빠지면 승인을 거절한다.
// 어느 화면이 번호 입력인지는 앱의 sim.config.json(private_inputs · replay)이 정한다 (A4). 모르는 숫자판은 가린다.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { recordedState } from './declared.mjs';

export const HIDDEN = '•';
const hideDigits = (s) => String(s).replace(/\d/g, HIDDEN);

// 전화번호처럼 생긴 숫자열: +62 · 62 · 0 으로 시작하거나 앞자리 없이 8… 로 시작하는 번호.
//   나눠 쓴 꼴(공백 · 하이픈 · 점 · 괄호)도 본다. 영문·숫자에 붙은 것(id · 지문)과 천 단위로 끊은 금액은 아니다.
//   이 규칙은 화면 글 · 메모를 한 번 더 거르는 것이다. 칸에 친 값은 아래 privateKind 의 목록이 막는다.
const GAP = '[\\s().\\-\\u2010-\\u2015]{0,3}';
const PHONE = new RegExp(`(?<![\\p{L}\\d]|\\d[.,]|\\d{4}-)(?:(?:\\+?${GAP}62(?:${GAP}0)?|0)${GAP}8(?:${GAP}\\d){6,12}|8(?:${GAP}\\d){8,11})(?![\\p{L}\\d]|[.,]\\d)`, 'gu');
const AMOUNT = '[1-9]\\d{0,2}(?:[.,]\\d{3})+';
const isAmount = (t) => new RegExp(`^${AMOUNT}$`).test(t);
export const hidePhones = (text) => String(text).replace(PHONE, (t) => (isAmount(t) ? t : hideDigits(t)));
export const hasPhone = (text) => hidePhones(text) !== String(text);

// 누른 것의 글자 · 이름: 번호 일부(뒤 8자리 · 이름에 붙은 번호)일 수 있는 긴 숫자열은 꼴과 상관없이 가린다. 금액과 날짜는 남긴다.
const LONG = new RegExp(`(?<!\\d)(?:${AMOUNT}(?!\\d|[.\\-]\\d)|20\\d\\d-\\d\\d-\\d\\d(?!\\d)|(\\d(?:${GAP}\\d){6,}))`, 'g');
export const hideLongNumbers = (text) => hidePhones(text).replace(LONG, (t, long) => (long ? hideDigits(t) : t));

const PRIVATE_KEY = /phone|msisdn|whatsapp|passw|secret|otp|email|(^|_)pin($|_)|^q$/i; // q = 찾기 칸에 친 글자
const SECRET_KEY = /passw|secret/i; // 글자도 비밀이다 — 숫자만 가리면 나머지로 짐작할 수 있다 (M2-1219-AW)
/** 기록에 남길 JSON — 개인정보 이름의 칸과 전화번호처럼 생긴 글자를 가린다. */
export function scrubJson(v, key = '') {
  if (Array.isArray(v)) return v.map((x) => scrubJson(x, key));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, scrubJson(x, k)]));
  if (SECRET_KEY.test(key) && (typeof v === 'string' || typeof v === 'number')) return HIDDEN.repeat(3);
  if (PRIVATE_KEY.test(key) && (typeof v === 'string' || typeof v === 'number')) return hideDigits(v).replace(/[^•\s]+@\S+/g, HIDDEN.repeat(3));
  return typeof v === 'string' ? hidePhones(v) : v;
}
/**
 * 기록에 남길 요청 본문. 칸 이름이 있는 JSON 만 내용을 남긴다(scrubJson 이 이름을 보고 가린다).
 * 폼 · 글 · 깨진 JSON 은 어느 글자가 비밀인지 알 수 없다 → 종류와 길이만 (M0-1219-AX).
 */
export function bodyForLog(body, contentType) {
  if (body == null) return null;
  const type = /^[\w.+-]+\/[\w.+-]+/.exec(String(contentType ?? '').trim())?.[0].toLowerCase() ?? null; // 뒤의 boundary 등은 뺀다
  const json = !type || /[/+]json$/.test(type); // 종류를 안 적은 객체는 프록시가 JSON 으로 보낸다
  if (json && typeof body === 'object' && !Buffer.isBuffer(body)) return scrubJson(body);
  return { type: type ?? 'unknown', bytes: Buffer.byteLength(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)) };
}

// 설정(private_inputs.slots)에 없어도 이름 · 값만 보고 붙이는 칸 종류 — 위에서부터 먼저 맞는 것.
const AUTO = [
  ['email', (names, value) => String(value).includes('@') || /e-?mail/i.test(names)],
  ['pin', (names) => /passw|secret|otp|\bpin\b/i.test(names)],
  ['phone', (names, value) => /phone|whatsapp|\btel\b/i.test(names) || hasPhone(value)],
];
/** 자동으로 붙는 칸 종류 이름 — replay.fill 을 선언한 설정은 이것도 모두 적어야 한다(빠지면 그 칸을 친 길이 재생 불가 · declared.test.mjs). */
export const AUTO_KINDS = AUTO.map(([kind]) => kind);

/**
 * 이 단계가 개인정보 입력이면 종류('phone' · 'pin' · …), 아니면 null. 'unknown' = 무슨 칸인지 모름(가리고 승인을 거절한다).
 * 칸은 testid(바깥 것 포함)로 알아보고, testid 가 없는 칸은 안내 글(label = placeholder)이 목록과 똑같을 때만 알아본다.
 */
export function privateKind(step, rules) {
  const slots = rules?.slots ?? [];
  const around = [step?.testid, ...(step?.testids ?? [])].filter(Boolean);
  if (isDigitKey(step, rules)) {
    const slot = slots.find((s) => (s.under ?? []).some((t) => around.includes(t)));
    if (slot) return slot.kind;
    return (rules.keep_under ?? []).some((t) => around.includes(t)) ? null : 'unknown';
  }
  if (step?.kind !== 'input' || step.value == null) return null;
  const listed = (o) => (o?.fields ?? []).some((t) => around.includes(t)) || (o?.labels ?? []).includes(step.label);
  const slot = slots.find(listed);
  if (slot) return slot.kind;
  if (step.value === HIDDEN.repeat(3)) return 'pin'; // 다리가 이미 가려 보낸 비밀번호 칸 — 이름이 무엇이든
  const names = [step.testid, step.selector, step.label, step.name].join(' ');
  const auto = AUTO.find(([, is]) => is(names, step.value));
  if (auto) return auto[0];
  return /\p{Nd}/u.test(step.value) && !listed(rules?.keep_inputs) ? 'unknown' : null;
}
const isLookup = (step, rules) => step?.kind === 'input' && (rules?.slots ?? []).some((s) => (s.lookup_labels ?? []).includes(step.label));

/** 이 경로에서 가린 칸 · 숫자판에 실제로 친 숫자들 — 같은 숫자가 다른 기록(화면 글 · 메모)에 남지 않게 지우는 데만 쓴다. */
export function typedSecrets(steps, rules) {
  const out = [];
  let run = null;
  for (const s of Array.isArray(steps) ? steps : []) {
    const hidden = privateKind(s, rules);
    const key = hidden && keyMatch(s, rules);
    if (key) { if (run?.app === s.app) run.digits += key[1]; else out.push(run = { app: s.app, digits: key[1] }); continue; }
    if (!isDeleteKey(s, rules)) run = null;
    if (hidden) out.push({ digits: String(s.value ?? '').replace(/\D/g, '') });
  }
  return [...new Set(out.map((x) => x.digits).filter((d) => d.length >= 4))];
}
/** 글 · 객체 어디에 있든 typedSecrets 의 숫자를 가린다. 긴 번호는 뒤 8자리만 남아 있어도 가린다. */
export function hideTyped(v, secrets) {
  if (!secrets.length) return v;
  const res = secrets.map((d) => {
    const body = [...d.slice(-8)].join(GAP);
    return new RegExp(d.length >= 7 ? body : `(?<!\\d|\\d[.,])${body}(?!\\d|[.,]\\d)`, 'g');
  });
  const walk = (x) => {
    if (typeof x === 'string') return res.reduce((t, re) => t.replace(re, hideDigits), x);
    if (Array.isArray(x)) return x.map(walk);
    return x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, walk(y)])) : x;
  };
  return walk(v);
}

const keyMatch = (step, rules) => (rules?.digit_key && step?.testid ? new RegExp(rules.digit_key).exec(step.testid) : null);
const isDigitKey = (step, rules) => !!keyMatch(step, rules);
const isDeleteKey = (step, rules) => !!(rules?.delete_key && step?.testid && new RegExp(rules.delete_key).test(step.testid));

/** 기록에 남길 한 단계. 번호 자리는 숫자만 가리고 자리 수와 private 표시를 남긴다. */
export function scrubStep(step, n, rules) {
  const s = step ?? {};
  const text = (t) => (t == null ? null : hideLongNumbers(t));
  const label = text(s.label);
  const out = {
    n: s.n ?? n, app: s.app ?? null, kind: s.kind ?? 'click', selector: text(s.selector), testid: s.testid ?? null,
    name: text(s.name), label: label === s.label ? label : null, // 가린 글자는 다시 걸을 때 견줄 수 없다
    value: s.value == null ? null : String(s.value), screen: s.screen ?? null,
  };
  const kind = privateKind(s, rules);
  // 시드에 심어 둔 시험 손님의 줄을 누른 것 (M3-1213-G). 이름표(testid)가 달린 줄이면 그 안의 손님 id 는 지운다 —
  //   시험 손님은 길마다 새로 만들어 id 가 바뀌고, 남겨 두면 같은 길이 승인할 때마다 다른 길이 된다 (M3-1213-I).
  const tagged = out.kind === 'click' && !!rules?.customer_row && [s.testid, ...(s.testids ?? [])].some((t) => t?.startsWith(rules.customer_row));
  const pick = out.kind === 'click' && (!out.testid || tagged) && (rules?.customers ?? []).includes(s.label);
  if (tagged) return { ...out, testid: null, name: null, selector: `[data-testid^="${rules.customer_row}"]`, ...(pick ? { pick: true } : { stranger: true }) };
  if (!kind) return { ...out, ...(pick ? { pick: true } : {}), ...(isDeleteKey(s, rules) ? { erases: true } : {}) };
  if (out.kind === 'input') {
    const value = kind === 'phone' || kind === 'unknown' ? out.value.replace(/[^\s+().-]/gu, HIDDEN) : HIDDEN.repeat(out.value.length);
    const lookup = isLookup(s, rules); // 찾기 칸의 안내 글은 설정에 적힌 글자라 남겨도 된다 — 다시 걸을 때 이것으로 칸을 찾는다
    return { ...out, label: lookup ? s.label : null, value, private: kind, ...(lookup ? { lookup: true } : {}) };
  }
  const hide = (t) => (t == null ? null : hideDigits(t));
  return { ...out, testid: hide(out.testid), selector: hide(out.selector), name: hide(out.name), label: hide(out.label), private: kind };
}
export const scrubSteps = (steps, rules) => (Array.isArray(steps) ? steps : []).map((s, i) => scrubStep(s, i + 1, rules));

/** 경로 비교용 지문(셸 walkKeyOf)에서 누른 숫자를 지운다 — judge.js maskKeyDigits 와 같은 규칙. */
export const maskKeyDigits = (t) => String(t ?? '').replace(/(key-)\d+/g, '$1' + HIDDEN);

/** 정답지에서 개인정보를 지운다. 보이기만 하면 되는 값은 글자를 안 견주므로 글자도 남기지 않는다. 번호가 가려진 값은 견줄 수 없으니 보이는지만 본다. */
export function scrubExpected(expected, secrets = []) {
  const out = hideTyped(scrubJson(expected), secrets);
  return {
    ...out,
    ...(out.walk ? { walk: maskKeyDigits(out.walk) } : {}),
    steps: (out.steps ?? []).map((s, i) => ({
      ...s,
      values: (s.values ?? []).map((v, j) => {
        const hidden = v.expected !== expected.steps[i].values[j].expected && v.visible !== false && v.assert_type !== 'absent';
        return hidden || v.assert_type === 'visible' ? { ...v, ...(hidden ? { assert_type: 'visible' } : {}), expected: '' } : v;
      }),
    })),
  };
}

// ── 시드 지문 ────────────────────────────────────────────────────────────────
const sha256 = (x) => crypto.createHash('sha256').update(x).digest('hex');

/** 시드 파일(폴더 포함) 내용의 지문. 파일이 하나라도 없으면 null. */
export function filesFingerprint(baseDir, list) {
  const files = [];
  const add = (rel) => {
    const abs = path.join(baseDir, rel);
    if (fs.statSync(abs).isDirectory()) for (const f of fs.readdirSync(abs).sort()) add(path.join(rel, f));
    else files.push(rel + ' ' + sha256(fs.readFileSync(abs)));
  };
  try { for (const rel of list) add(rel); } catch { return null; }
  return files.length ? sha256(files.join('\n')) : null;
}

const pick = (o, dotted) => dotted.split('.').reduce((x, k) => x?.[k], o);
/** 실제 DB 의 상품 · 가격 지문. 매번 바뀌는 id 는 빼고 rows(점으로 이은 칸 이름)만 본다. 한 층의 목록은 [] 로 적는다. */
export function dataFingerprint(items, fields) {
  if (!Array.isArray(items) || items.length === 0) return null;
  const read = (o, parts) => {
    const [head, ...rest] = parts;
    if (head === undefined) return o ?? null;
    const [a, ...b] = head.split('.');
    const v = b.length ? pick(o?.[a], b.join('.')) : o?.[a];
    return rest.length ? (v ?? []).map((x) => read(x, rest)).sort((x, y) => JSON.stringify(x).localeCompare(JSON.stringify(y))) : v ?? null;
  };
  return sha256(items.map((o) => JSON.stringify(fields.map((f) => read(o, f.split('[].'))))).sort().join('\n'));
}

// ── 재료가 빠졌는지 ───────────────────────────────────────────────────────────
export const OLD_RECORD = '재생 불가 · 다시 승인 필요';
const CUSTOMERS = ['none', 'first_visit', 'returning'];

/** 주소로 적힌 화면에서 매번 바뀌는 조각(숫자가 든 id)을 지운다. */
export const stablePath = (p) => String(p ?? '').replace(/[^/]*\d[^/]*/g, '*');

/**
 * 단계마다 "무엇이 보일 때까지" 기다릴지.
 *   중간 단계 = 다음에 누른 것(과 그때의 화면 주소) — 빨리 누르면 화면을 읽을 틈이 없지만 이것은 언제나 안다.
 *   마지막 단계 = 끝났을 때 앱마다 떠 있던 화면 주소.  둘 다 그 단계에서 읽은 확인 칸(정답 값)을 더한다.
 * @param steps      가린 단계  @param paths  n → 그 단계를 누를 때의 주소  @param after  n → { app: 그 단계 뒤의 주소 }
 */
export function waitsFor(steps, i, { paths = {}, after = {}, expected } = {}) {
  const { n } = steps[i], next = steps[i + 1];
  const seen = (expected?.steps ?? []).filter((s) => s.n === n).flatMap((s) => s.values ?? []).filter((v) => v.visible !== false)
    .map((v) => ({ app: v.app, testid: v.testid }));
  const at = next
    ? [{ app: next.app, ...(paths[next.n] ? { path: stablePath(paths[next.n]) } : {}), ...(next.testid ? { testid: next.testid } : { selector: next.selector }) }]
    : Object.entries(after[n] ?? {}).map(([app, p]) => ({ app, path: stablePath(p) }));
  return [...at, ...seen];
}

/** @returns {string[]} 빠진 재료의 이유 (없으면 빈 배열 = 재생할 수 있다) */
export function replayGaps({ replay, steps, states = null }) {
  if (!replay) return ['재생 재료가 없는 옛 기록'];
  const { seed, start } = replay;
  const state = recordedState(replay); // M2-1218-B (U4) · v3 기록 state · v2 기록 customer.state

  const out = [];
  if (!seed?.source) out.push('어떤 상품 · 가격 데이터였는지(시드) 모름');
  else {
    if (!seed.data_sha256) out.push('상품 · 가격 데이터의 지문을 못 읽음');
    if (!seed.dev_db_copy && !seed.files_sha256) out.push('시드 파일의 지문을 못 읽음');
  }
  if (!start?.region || !start?.currency) out.push('지역 · 통화를 모름');
  if (!start?.register) out.push('시작할 때 계산대가 열려 있었는지 모름');
  if (!start?.login || Object.keys(start.login).length === 0) out.push('시작할 때 로그인 상태를 모름');
  const list = steps ?? [];
  const at = (bad) => list.filter(bad).map((s) => s.n).join(', ');
  // 손님 찾기: 새 DB 에도 있는 시험 손님을 고른 길만 다시 걸을 수 있다. 손님 상태는 답해도 소용없으니 묻지 않는다.
  const lookups = list.filter((s) => s.lookup);
  const lostGuest = lookups.filter((s) => !list.some((x) => x.n > s.n && x.pick)).map((s) => s.n).join(', ');
  if (lostGuest) out.push(`이 경로는 재생 불가 — ${lostGuest}단계에서 손님을 찾았는데, 시험 손님을 고르지 않아 새 DB 에는 그 손님이 없음`);
  const stranger = at((s) => s.stranger);
  if (stranger && !lostGuest) out.push(`이 경로는 재생 불가 — ${stranger}단계에서 고른 손님은 시험 손님이 아니라 새 DB 에는 없음`);
  const whole = at((s) => !s.testid && !s.pick && s.kind !== 'input' && /^\[role="dialog"\]/.test(s.selector ?? ''));
  if (whole && !lostGuest) out.push(`이 경로는 재생 불가 — ${whole}단계에서 누른 자리가 팝업 전체로 적혀 다시 찾을 수 없음 (손님 줄이면 시험 손님을 고를 것)`);
  // states = 설정 replay.states 의 상태 이름(v3) · 없으면 옛 이름 셋
  if (lookups.length) { /* 시험 손님 = 이미 있는 손님 */ } else if (!(states ? ['none', ...states] : CUSTOMERS).includes(state)) out.push('손님이 처음 온 사람인지 전에 온 사람인지 모름');
  else if (state === 'none' && list.some((s) => s.private === 'phone')) out.push('번호를 넣었는데 손님 상태가 없음');
  const noWait = at((s) => !(s.wait_for?.length > 0));
  if (noWait) out.push(`${noWait}단계 뒤에 무엇이 보일 때까지 기다릴지 모름`);
  const noValue = at((s) => s.kind === 'input' && s.value == null);
  if (noValue) out.push(`${noValue}단계에 입력한 값이 없음`);
  const lost = at((s) => !s.testid && !s.private && s.selector?.includes(HIDDEN));
  if (lost) out.push(`이 경로는 재생 불가 — ${lost}단계에서 누른 것은 번호가 든 글자로만 찾을 수 있는데 번호를 가렸음`);
  const typed = at((s) => s.private === 'unknown' && s.kind === 'input');
  if (typed) out.push(`${typed}단계는 금액 · 수량 칸 목록에 없는 칸이라 친 숫자를 가렸음 — 금액 · 수량 칸이면 설정(private_inputs.keep_inputs)에 적어야 함`);
  const unknown = at((s) => s.private === 'unknown' && s.kind !== 'input');
  if (unknown) out.push(`${unknown}단계는 처음 보는 숫자판이라 숫자를 가렸음 — 금액인지 번호인지 설정(private_inputs)에 적어야 함`);
  return out;
}
