// sim/core/replay/material.mjs — M3-1213-C (L2): 승인한 경로를 나중에 사람 없이 다시 걷는 데 필요한 재료.
//   1. 입력값은 남기고 개인정보만 가린다. 가린 자리는 private = 'phone' 처럼 "무슨 자리인지" 표시가 남는다.
//   2. 재료(시드 · 시작 상태 · 손님 · 단계마다 기다릴 것)가 빠졌는지 본다 — 빠지면 승인을 거절한다.
// 어느 화면이 번호 입력인지는 앱의 sim.config.json(private_inputs · replay)이 정한다 (A4). 모르는 숫자판은 가린다.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const HIDDEN = '•';
const hideDigits = (s) => String(s).replace(/\d/g, HIDDEN);

// 전화번호처럼 생긴 숫자열: (+62 | 62 | 0)8… 또는 8… 로 시작하는 긴 번호. 영문·숫자에 붙은 것(id · 지문)은 아니다.
const PHONE = /(?<![\p{L}\d.,])(?:\+?62\)?[\s-]?|0)8\d(?:[\s-]?\d){5,11}(?![\p{L}\d]|[.,]\d)|(?<![\p{L}\d.,])8\d{8,11}(?![\p{L}\d]|[.,]\d)/gu;
export const hidePhones = (text) => String(text).replace(PHONE, hideDigits);
export const hasPhone = (text) => String(text).search(PHONE) >= 0;

const PRIVATE_KEY = /phone|msisdn|whatsapp|passw|secret|otp|email|(^|_)pin($|_)/i;
/** 기록에 남길 JSON — 개인정보 이름의 칸과 전화번호처럼 생긴 글자를 가린다. */
export function scrubJson(v, key = '') {
  if (Array.isArray(v)) return v.map((x) => scrubJson(x, key));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, scrubJson(x, k)]));
  if (PRIVATE_KEY.test(key) && (typeof v === 'string' || typeof v === 'number')) return hideDigits(v).replace(/[^•\s]+@\S+/g, HIDDEN.repeat(3));
  return typeof v === 'string' ? hidePhones(v) : v;
}

/** 이 단계가 개인정보 입력이면 종류('phone' · 'pin' · …), 아니면 null. 'unknown' = 어떤 숫자판인지 모름. */
export function privateKind(step, rules) {
  const slots = rules?.slots ?? [];
  const around = [step?.testid, ...(step?.testids ?? [])].filter(Boolean);
  if (isDigitKey(step, rules)) {
    const slot = slots.find((s) => (s.under ?? []).some((t) => around.includes(t)));
    if (slot) return slot.kind;
    return (rules.keep_under ?? []).some((t) => around.includes(t)) ? null : 'unknown';
  }
  if (step?.kind !== 'input' || step.value == null) return null;
  const slot = slots.find((s) => (s.fields ?? []).some((t) => around.includes(t)));
  if (slot) return slot.kind;
  const names = [step.testid, step.selector, step.label, step.name].join(' ');
  if (String(step.value).includes('@') || /e-?mail/i.test(names)) return 'email';
  if (/passw|secret|otp|\bpin\b/i.test(names)) return 'pin';
  if (/phone|whatsapp|\btel\b/i.test(names) || hasPhone(step.value)) return 'phone';
  return null;
}

const keyMatch = (step, rules) => (rules?.digit_key && step?.testid ? new RegExp(rules.digit_key).exec(step.testid) : null);
const isDigitKey = (step, rules) => !!keyMatch(step, rules);
const isDeleteKey = (step, rules) => !!(rules?.delete_key && step?.testid && new RegExp(rules.delete_key).test(step.testid));

/** 기록에 남길 한 단계. 번호 자리는 숫자만 가리고 자리 수와 private 표시를 남긴다. */
export function scrubStep(step, n, rules) {
  const s = step ?? {};
  const out = {
    n: s.n ?? n, app: s.app ?? null, kind: s.kind ?? 'click', selector: s.selector == null ? null : hidePhones(s.selector), testid: s.testid ?? null,
    name: s.name == null ? null : hidePhones(s.name), label: s.label == null ? null : hidePhones(s.label),
    value: s.value == null ? null : String(s.value), screen: s.screen ?? null,
  };
  const kind = privateKind(s, rules);
  if (!kind) return { ...out, value: out.value === null ? null : hidePhones(out.value), ...(isDeleteKey(s, rules) ? { erases: true } : {}) };
  if (out.kind === 'input') return { ...out, label: null, value: kind === 'phone' ? hideDigits(out.value) : HIDDEN.repeat(out.value.length), private: kind };
  const hide = (t) => (t == null ? null : hideDigits(t));
  return { ...out, testid: hide(out.testid), selector: hide(out.selector), name: hide(out.name), label: hide(out.label), private: kind };
}
export const scrubSteps = (steps, rules) => (Array.isArray(steps) ? steps : []).map((s, i) => scrubStep(s, i + 1, rules));

/** 경로 비교용 지문(셸 walkKeyOf)에서 누른 숫자를 지운다 — judge.js maskKeyDigits 와 같은 규칙. */
export const maskKeyDigits = (t) => String(t ?? '').replace(/(key-)\d+/g, '$1' + HIDDEN);

/** 정답지에서 개인정보를 지운다. 보이기만 하면 되는 값은 글자를 안 견주므로 글자도 남기지 않는다(영수증 전체 글). */
export function scrubExpected(expected) {
  const out = scrubJson(expected);
  return {
    ...out,
    ...(out.walk ? { walk: maskKeyDigits(out.walk) } : {}),
    steps: (out.steps ?? []).map((s) => ({ ...s, values: (s.values ?? []).map((v) => (v.assert_type === 'visible' ? { ...v, expected: '' } : v)) })),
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
export function replayGaps({ replay, steps }) {
  if (!replay) return ['재생 재료가 없는 옛 기록'];
  const { seed, start, customer } = replay;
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
  if (!CUSTOMERS.includes(customer?.state)) out.push('손님이 처음 온 사람인지 전에 온 사람인지 모름');
  else if (customer.state === 'none' && list.some((s) => s.private === 'phone')) out.push('번호를 넣었는데 손님 상태가 없음');
  const at = (bad) => list.filter(bad).map((s) => s.n).join(', ');
  const noWait = at((s) => !(s.wait_for?.length > 0));
  if (noWait) out.push(`${noWait}단계 뒤에 무엇이 보일 때까지 기다릴지 모름`);
  const noValue = at((s) => s.kind === 'input' && s.value == null);
  if (noValue) out.push(`${noValue}단계에 입력한 값이 없음`);
  const unknown = at((s) => s.private === 'unknown');
  if (unknown) out.push(`${unknown}단계는 처음 보는 숫자판이라 숫자를 가렸음 — 금액인지 번호인지 설정(private_inputs)에 적어야 함`);
  return out;
}
