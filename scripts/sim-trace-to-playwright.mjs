#!/usr/bin/env node
// scripts/sim-trace-to-playwright.mjs
// 설계심 — 승인된 경로(걸은 순서 + 정답 값)를 Playwright 대본으로 바꾼다.
//
// 원칙 (M3-1212-J · Kyu 12-12 "확실하게 실패는 실패하도록"):
//   1. 대본은 실패를 삼키지 않는다 — 못 누르면 그 단계에서 빨강.
//   2. 걸은 단계 수 = 대본의 동작 수 · 정답 값 수 = 대본의 검사 수. 다르면 대본을 만들지 않고 오류를 던진다.
//   3. 맞게 떴다가 나중에 틀려지는 것도 빨강 — 다음 동작 직전에 한 번, 마지막 단계 뒤에는 END_WATCH_MS 동안 계속 본다.
//      한계: 그 시간보다 늦게 생기는 문제와, 값이 그냥 사라지는 것은 못 잡는다.
//   4. 바쁜 컴퓨터에서 멀쩡한 화면을 빨강으로 만들지 않는다 — "나타나기를 기다리는" 시간만 넉넉히(45초) 준다.
//      대가: 진짜 빨강이 그만큼 늦게 나온다(초록은 느려지지 않는다). 제품을 재는 시간(WATCH_MS · END_WATCH_MS · GONE_MS)은 늘리지 않는다.
//
// 한 경로:
//   node scripts/sim-trace-to-playwright.mjs --path-id <id> --trace <trace.jsonl> --out <dir> [--expected <expected.json>] [--approved-at <iso>]
// 저장된 정답지 전체 (채널 clone 의 paths/):
//   node scripts/sim-trace-to-playwright.mjs --scan <paths/>              읽기만 — 대본 버전·검사 수·낡음 표 (낡은 것이 있으면 종료 코드 2)
//   node scripts/sim-trace-to-playwright.mjs --scan <paths/> --out <dir>  낡은 대본을 <dir> 에 다시 만든다
//   node scripts/sim-trace-to-playwright.mjs --scan <paths/> --in-place   낡은 대본을 제자리(spec.mjs)에 다시 쓴다 — 실채널은 오케가 정한 뒤에만

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { pathToFileURL } from 'url';
import { HIDDEN, OLD_RECORD, replayGaps } from '../sim/core/replay/material.mjs';

// 대본 모양이 바뀌면 올린다 — 머리의 generator_version 이 이보다 낮은 대본은 --scan 이 "낡음"으로 잡는다.
export const GENERATOR_VERSION = 4;

const FIRST_STEP_MS = 60_000; // 첫 단계는 앱이 뜨는 시간까지 기다린다
const STEP_MS = 45_000; // 나타나기를 기다리는 시간 — CPU 가 꽉 차면 서버가 주문을 저장하는 데 11초쯤 걸린다
const GONE_MS = 10_000; // "보이면 안 되는 것"이 사라지기까지 봐주는 시간 — 길게 주면 오래 떠 있던 오류도 초록이 된다
const WATCH_MS = 1_000;
// 마지막 단계 뒤에 지켜보는 시간. 설계심이 값을 "자리 잡음"으로 보는 시간(3초)과 같고, 손님 화면이 처음으로 돌아가는 10초보다 짧다.
const END_WATCH_MS = 3_000;

function readJson(fp) {
  return JSON.parse(fs.readFileSync(fp, 'utf8'));
}

// 깨진 줄을 건너뛰면 단계가 조용히 빠진다 — 그대로 오류를 낸다.
function readJsonl(fp) {
  return fs.readFileSync(fp, 'utf8').split(/\r?\n/).filter(Boolean).map((line, i) => {
    try { return JSON.parse(line); } catch { throw new Error(`${fp} ${i + 1}번째 줄을 읽을 수 없음`); }
  });
}

// 파일명 안전화 (영숫자·하이픈·언더스코어만).
function safeId(s) {
  return String(s || 'unknown').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
}

function jsString(s) {
  return "'" + String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n').replace(/\r/g, '\\r') + "'";
}
const comment = (s) => String(s ?? '').replace(/\s+/g, ' ');

/**
 * 걸은 내용에서 정해지는 경로 id — 같은 길 = 같은 id · 다른 길 = 다른 id.
 * 입력값은 넣지 않는다 (같은 길에 금액만 달리 넣은 것 · 개인정보).
 */
export function walkPathId(steps) {
  const walked = (steps ?? []).map((s) => [s?.app ?? '', s?.kind ?? 'click', s?.testid ?? s?.selector ?? ''].join('|')).join('\n');
  return crypto.createHash('sha256').update(walked).digest('hex').slice(0, 10);
}

/** expected.json 의 모양 확인 → { paymentMode, stepMap: Map<n, value[]>, absent: {app, testid}[] }. sandbox 결제만 허용. */
export function parseExpected(raw) {
  const mode = raw?.payment_mode;
  if (mode !== undefined && mode !== 'sandbox') {
    throw new Error(`[sim-trace-to-playwright] expected.json payment_mode="${mode}" 는 지원하지 않음 (sandbox 만 허용).`);
  }
  const stepMap = new Map();
  for (const s of raw?.steps ?? []) stepMap.set(s.n, [...(stepMap.get(s.n) ?? []), ...(s.values ?? [])]);
  const absent = (raw?.absent_asserts ?? []).flatMap((a) => a.targets ?? []);
  return { paymentMode: mode || 'sandbox', stepMap, absent };
}

export function loadExpected(expectedPath) {
  return expectedPath ? parseExpected(readJson(expectedPath)) : null;
}

/** 정답 항목 수 — 대본의 검사 수와 같아야 한다. */
export function countExpected(raw) {
  const { stepMap, absent } = parseExpected(raw);
  return [...stepMap.values()].reduce((sum, vs) => sum + vs.length, absent.length);
}

// 지나간 화면이 숨은 채 남아 같은 testid 가 여럿일 수 있다 — 기록할 때처럼 보이는 것만 고른다.
const frame = (app) => `page.frameLocator(${jsString('iframe#frame-' + app)})`;
const byTestid = (app, testid) => `${frame(app)}.locator(${jsString(`[data-testid=${JSON.stringify(testid)}]:visible`)})`;

// 누른 요소의 로케이터. testid 가 없으면 기록된 selector 로 찾는다. 찾을 방법이 없으면 null.
function stepTarget(step) {
  if (!step?.app) return null;
  if (step.testid) return byTestid(step.app, step.testid) + '.first()';
  const sel = step.selector;
  if (!sel) return null;
  const role = /^\[role="([^"]+)"\]:contains\("([\s\S]*)"\)$/.exec(sel);
  if (role) return `${frame(step.app)}.locator(${jsString(`[role="${role[1]}"]:visible`)}, { hasText: ${jsString(role[2])} }).first()`;
  return `${frame(step.app)}.locator(${jsString((sel.includes('#') ? '' : 'body > ') + sel)}).first()`;
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const looseSpace = (s) => escapeRe(s).replace(/\s+/g, '\\s+');

// 금액 칸은 설계심 판정과 같이 금액만 견준다 — "IDR 32,000" 과 "#10 · IDR 32,000.00" 은 같은 값이다(주문 번호는 늦게 붙는다).
// 통화 글자 · 자릿수 · 부호는 그대로 봐서 "Rp 132.000" · "-Rp 32.000" · "Rp 32.0000" 은 다른 값이다.
function amountPattern(text) {
  const found = [...text.matchAll(/([-−]?\p{L}*)\s*([-−]?\d(?:[\d.,]*\d)?)/gu)];
  const hit = found.filter((m) => /\p{L}/u.test(m[1])).at(-1) ?? found.at(-1);
  if (!hit) throw new Error(`금액 칸의 정답 값 "${text}" 에 금액이 없음`);
  const [, whole, cents] = /^(.*?)(?:[.,](\d{1,2}))?$/.exec(hit[2]);
  const decimals = Number(cents ?? 0) ? `[.,]${cents}` : '(?:[.,]0{1,2})?';
  const digits = whole.replace(/[.,]/g, '').replace(/\B(?=(\d{3})+$)/g, '[.,]?');
  return `(?<![\\p{L}\\d.,]|[-−]\\s*)${hit[1]}\\s*${digits}${decimals}(?![.,]?\\d)`;
}

// 글자를 견주는 정규식 (견줄 글자가 없는 형식은 null).
function textPattern(v) {
  const expected = String(v.expected ?? '');
  if (v.assert_type === 'regex') return expected;
  if (v.assert_type === 'numeric_fuzzy') return '^\\s*' + looseSpace(expected).replace(/\d+/g, '\\d+') + '\\s*$';
  if (v.assert_type !== 'exact') return null;
  if (v.value_type === 'amount') return amountPattern(expected);
  // 기록은 240자에서 잘린다 — 잘린 값은 앞부분만 견준다.
  return '^\\s*' + looseSpace(expected) + (expected.length >= 240 ? '' : '\\s*$');
}
const regex = (source) => {
  new RegExp(source, 'u'); // 잘못된 식이면 만들 때 오류
  return `new RegExp(${jsString(source)}, 'u')`;
};

/**
 * 서로 다른 확인 값의 가짓수. 같은 값이 여러 단계에 이어지면 한 번만 센다 —
 * 금액이 다음 화면까지 잠깐 남는지는 걸을 때마다 달라서, 검사 수로 견주면 멀쩡한 승인도 "줄었다"가 된다.
 */
export function countDistinct(raw) {
  const { stepMap, absent } = parseExpected(raw);
  const values = [...stepMap.values()].flat().map((v) => [v.app, v.testid, v.visible === false, textPattern(v) ?? v.assert_type]);
  return new Set([...values, ...absent.map((t) => [t.app, t.testid, 'absent'])].map((x) => JSON.stringify(x))).size;
}

// 정답 값 하나 → 검사 한 줄. 모르는 형식은 주석으로 넘기지 않고 오류를 낸다.
function checkLine(v, stepApp) {
  const app = v.app || stepApp;
  if (!app || !v.testid) throw new Error(`정답 값 "${v.label_ko ?? v.key ?? '?'}" 에 화면 이름(app·testid)이 없음`);
  const target = byTestid(app, v.testid);
  const text = (arg) => `expect(${target}.first()).toHaveText(${arg}, { useInnerText: true })`;
  if (v.visible === false || v.assert_type === 'absent') return `expect(${target}).toHaveCount(0, { timeout: GONE_MS })`;
  switch (v.assert_type) {
    case 'exact':
      if (v.value_type !== 'amount' && String(v.expected ?? '').length < 240) return text(jsString(v.expected));
      return text(regex(textPattern(v)));
    case 'numeric_fuzzy':
    case 'regex':
      return text(regex(textPattern(v)));
    case 'visible':
    case 'truthy':
      return `expect(${target}.first()).toBeVisible()`;
    default:
      throw new Error(`정답 값 "${v.label_ko ?? v.key ?? v.testid}" 의 검사 방식 "${v.assert_type}" 을 모름`);
  }
}

// 앞 단계부터 보이던 값이 이 단계 기록에만 남고 다음엔 없다 = 누른 뒤 곧 사라졌을 수 있다(기록으로는 구분이 안 된다).
// 그래서 누르기 직전에 검사하고, 누른 뒤에는 다른 글자로 바뀌지 않는지만 본다.
function isLeaving(v, n, appAt, stepMap) {
  const shownAt = (at) => (stepMap.get(at) ?? []).some((x) => x.visible !== false && x.assert_type === v.assert_type
    && (x.app || appAt(at)) === (v.app || appAt(n)) && x.testid === v.testid && textPattern(x) === textPattern(v));
  return v.visible !== false && v.assert_type !== 'absent' && shownAt(n - 1) && !shownAt(n + 1);
}

// 가려진 번호 자리 → 시험용 가짜 번호의 몇 번째 숫자를 누를지. 지우면 한 자리 뒤로 간다.
function privateDigits(steps) {
  const at = new Map();
  let pos = 0;
  steps.forEach((s, i) => {
    const prev = steps[i - 1];
    if (s.private && s.kind !== 'input') {
      if (!prev || prev.app !== s.app || !(prev.private || prev.erases)) pos = 0;
      at.set(i, pos);
      pos += 1;
    } else if (s.erases) pos = Math.max(0, pos - 1);
  });
  return at;
}
const fakeDigit = (s, pos) => `fake(${jsString(s.private)}, ${jsString(s.app)}, ${pos})`;
// 누른 것의 testid 를 나타내는 식 — 번호 자리면 가짜 숫자를 끼운다.
const testidExpr = (s, pos) => (pos === undefined ? jsString(s.testid ?? s.selector)
  : s.testid.split(HIDDEN).map(jsString).join(` + ${fakeDigit(s, pos)} + `));

function actionLine(step, idx, pos) {
  if (pos !== undefined) {
    if (!step.testid?.includes(HIDDEN)) throw new Error(`${idx + 1}단계의 번호 자리를 다시 누를 방법이 기록에 없음`);
    return `await ${frame(step.app)}.locator('[data-testid="' + ${testidExpr(step, pos)} + '"]:visible').first().click({ timeout: ${idx === 0 ? 'FIRST_STEP_MS' : 'STEP_MS'} });`;
  }
  const target = stepTarget(step);
  if (!target || (!step.testid && step.selector?.includes(HIDDEN))) throw new Error(`${idx + 1}단계에서 누른 것을 다시 찾을 방법이 기록에 없음`);
  const timeout = `{ timeout: ${idx === 0 ? 'FIRST_STEP_MS' : 'STEP_MS'} }`;
  const kind = step.kind ?? 'click';
  if (kind === 'click') return `await ${target}.click(${timeout});`;
  if (kind === 'input') return `await ${target}.fill(${step.private ? `fakeText(${jsString(step.private)}, ${jsString(step.app)}, ${jsString(step.value)})` : jsString(step.value ?? '')}, ${timeout});`;
  if (kind === 'key') return `await ${target}.press(${jsString(step.value === ' ' ? 'Space' : step.value ?? 'Enter')}, ${timeout});`;
  throw new Error(`${idx + 1}단계의 동작 "${kind}" 을 모름`);
}

const HELPERS = `
async function waitShellReady(page) {
  await expect(page.locator('#root header.hdr')).toBeVisible({ timeout: 20_000 });
  await page.waitForFunction(() => window.__shell_state__?.config != null, null, { timeout: 15_000 });
}

// 설계심이 이번 걸음에서 기록한 n번째 단계가 승인 때와 같은 앱 · 같은 요소 · 같은 화면인지 본다.
async function onScreen(page, n, app, target, screen, label = null) {
  // 주소로 적힌 화면은 매번 바뀌는 조각(숫자가 든 id)을 지우고 견준다.
  const stable = (s) => (s?.startsWith('/') ? s.replace(/[^/]*\\d[^/]*/g, '*') : s ?? null);
  await expect.poll(async () => {
    const s = await page.evaluate((i) => {
      const x = window.__shell_state__.steps[i];
      return x ? { app: x.app, target: x.testid ?? x.selector, screen: x.screen ?? null, label: x.label ?? null } : null;
    }, n - 1);
    return s && { ...s, screen: stable(s.screen), label: label === null ? null : noDigits(s.label) };
  }, { message: '#' + n + ' 걸은 화면', timeout: STEP_MS }).toEqual({ app, target, screen: stable(screen), label });
}
// 버튼 글자의 숫자(주문 번호 · 남은 초)는 매번 바뀐다.
const noDigits = (s) => String(s ?? '').replace(/\\d+/g, '#');

// 승인할 때 없던 오류 문구가 걷는 동안 떴으면 빨강 (설계심이 화면마다 모은 것을 읽는다).
async function noNewAlerts(page, known) {
  const seen = await page.evaluate(() => Object.values(window.__shell_state__.stepAlerts).flat().map((a) => a.app + ' · ' + a.text));
  expect(seen.map(noDigits).filter((t) => !known.includes(t)), '승인할 때 없던 오류 문구가 뜸').toEqual([]);
}

// "무엇이 보일 때까지" — 승인할 때 이 단계 뒤에 떠 있던 화면 주소가 될 때까지 기다린다 (매번 바뀌는 조각은 * 로 견준다).
async function onPath(page, app, want) {
  await expect.poll(() => page.frameLocator('iframe#frame-' + app).locator('html').evaluate(() => location.pathname).then((p) => p.replace(/[^/]*\\d[^/]*/g, '*')),
    { message: app + ' 화면이 넘어가기를 기다림', timeout: STEP_MS }).toBe(want);
}

// 앞 단계에서 이어진 값 — 사라지는 것은 괜찮지만 다른 글자로 바뀌면 빨강.
async function notChanged(page, target, pattern, was) {
  await page.waitForTimeout(WATCH_MS);
  expect((await target.allInnerTexts()).filter((s) => !pattern.test(s)), '바뀌면 안 되는 값 ' + was).toEqual([]);
}

// 맞게 떴던 값(kept)이 틀린 글자로 바뀌거나 보이면 안 되는 것(gone)이 뜨는지 ms 동안 계속 본다 (0 = 한 번만).
// 값이 사라지는 것은 괜찮다 — 손님 화면은 결제 뒤 스스로 처음으로 돌아간다.
async function staysRight(page, ms, kept, gone) {
  const until = Date.now() + ms;
  let last;
  do {
    last = Date.now() >= until;
    for (const [target, pattern, was] of kept) {
      expect((await target.allInnerTexts()).filter((s) => !pattern.test(s)), '맞게 떴다가 바뀐 값 ' + was).toEqual([]);
    }
    for (const [target, what] of gone) expect(await target.allInnerTexts(), '보이면 안 되는 것이 뜸 ' + what).toEqual([]);
    await page.waitForTimeout(100);
  } while (!last);
}
`;

// 가린 자리에 넣는 시험용 값. 처음 온 손님은 매번 새 번호여야 하고, 전에 온 손님은 그 DB 에 미리 있는 번호여야 한다.
function fakeHelpers(replay) {
  const returning = replay?.customer?.state === 'returning';
  return `
const FAKE_HEAD = ${JSON.stringify(replay?.fake_phone ?? {})}; // 앱마다 번호의 앞자리 (손님 화면은 08 이 이미 적혀 있다)
const FAKE_TAIL = String(Math.floor(Math.random() * 1e10)).padStart(10, '0');
function fakeAll(kind, app) {
  const env = { phone: 'SIM_REPLAY_PHONE', pin: 'SIM_REPLAY_PIN' }[kind];
  const given = process.env[env] ?? ${returning ? "(kind === 'phone' ? '' : null)" : 'null'};
  return given || (kind === 'phone' && given === null ? (FAKE_HEAD[app] ?? '') + FAKE_TAIL : null);
}
function fake(kind, app, at) {
  const all = fakeAll(kind, app);
  expect(all, kind + ' 자리에 넣을 시험용 값이 필요함 (SIM_REPLAY_PHONE · SIM_REPLAY_PIN${returning ? ' — 전에 온 손님이라 그 DB 에 이미 있는 번호' : ''})').toBeTruthy();
  return all[at % all.length];
}
// 칸에 직접 친 값: 가린 글자 자리마다 시험용 숫자를 넣는다.
function fakeText(kind, app, shape) {
  let at = 0;
  return kind === 'email' ? 'sim-replay@example.com' : shape.replace(/\\u2022/g, () => fake(kind, app, at++));
}
`;
}

// 어떤 상태에서 시작해야 같은 길이 되는지 — 대본만 열어도 보이게 적는다.
function startNotes(replay) {
  if (!replay) return ['// 재생 재료 없음 — ' + OLD_RECORD];
  const { seed = {}, start = {}, customer = {} } = replay;
  return [
    `// 시드: ${comment(seed?.source)} · 상품 데이터 지문 ${comment(seed?.data_sha256).slice(0, 12)} · 시드 파일 지문 ${comment(seed?.files_sha256 ?? '(개발 DB 복사본)').slice(0, 12)}`,
    `// 시작: ${comment(start?.region)} · ${comment(start?.currency)} · 계산대 ${comment(start?.register)} · 로그인 ${comment(JSON.stringify(start?.login ?? {}))} · 손님 ${comment(customer?.state)}`,
  ];
}

/**
 * 대본 글을 만든다 (파일은 안 쓴다). 단계나 정답 값을 하나라도 옮기지 못하면 오류를 던진다.
 * @returns {{ text:string, counts:{ steps:number, checks:number } }}
 */
export function buildScript({ pathId, approvedAt, steps, expected, replay, port }) {
  if (!Array.isArray(steps) || steps.length === 0) throw new Error('걸은 단계가 없음');
  const { stepMap, absent } = parseExpected(expected ?? {});
  const isHidden = (v) => v.visible === false || v.assert_type === 'absent';
  const digitAt = privateDigits(steps);
  const waits = (s) => (s.wait_for ?? []).filter((w) => w.path);
  // n단계에서 확인한 값 중 계속 지켜볼 것 → staysRight 의 두 목록.
  const watched = (n, { more = [], skip = [] } = {}) => {
    const values = (stepMap.get(n) ?? []).filter((v) => !skip.includes(v));
    const at = (v) => byTestid(v.app || steps[n - 1]?.app, v.testid);
    const list = (items) => (items.length ? `[\n${items.map((x) => `      ${x},\n`).join('')}    ]` : '[]');
    const kept = values.filter((v) => !isHidden(v) && textPattern(v) !== null).map((v) => `[${at(v)}.first(), ${regex(textPattern(v))}, ${jsString(v.expected)}]`);
    const gone = [...values.filter(isHidden), ...more].map((v) => `[${at(v)}, ${jsString(v.testid)}]`);
    return { count: kept.length + gone.length, args: `${list(kept)}, ${list(gone)}` };
  };
  const blocks = steps.map((s, i) => {
    const n = i + 1;
    if ((s?.n ?? n) !== n) throw new Error(`걸은 순서가 끊김 — ${n}번째 줄이 ${s.n}단계`);
    const action = actionLine(s, i, digitAt.get(i));
    const appAt = (at) => steps[at - 1]?.app;
    const values = stepMap.get(n) ?? [];
    const leaving = values.filter((v) => isLeaving(v, n, appAt, stepMap));
    const before = leaving.map((v) => checkLine(v, s.app));
    // 앞 단계에서 맞게 떴던 값을 누르기 직전에 한 번 더 본다 (이 단계를 누를 수 있게 된 뒤에 — 그 사이 바뀌었을 수 있다).
    const prev = n > 1 ? watched(n - 1, { skip: (stepMap.get(n - 1) ?? []).filter((v) => isLeaving(v, n - 1, appAt, stepMap)) }) : { count: 0 };
    const again = prev.count ? [...(digitAt.has(i) ? [] : [`    await ${stepTarget(s)}.waitFor({ timeout: STEP_MS });`]), `    await staysRight(page, 0, ${prev.args});`] : [];
    const after = [
      ...waits(s).map((w) => `onPath(page, ${jsString(w.app)}, ${jsString(w.path)})`),
      ...values.filter((v) => !leaving.includes(v)).map((v) => checkLine(v, s.app)),
      ...leaving.filter((v) => textPattern(v) !== null)
        .map((v) => `notChanged(page, ${byTestid(v.app || s.app, v.testid)}, ${regex(textPattern(v))}, ${jsString(v.expected)})`),
    ];
    // 잠깐 떴다 사라지는 값이 있어 한 묶음의 검사는 같이 시작한다.
    const together = (lines) => (lines.length ? ['    await Promise.all([', ...lines.map((c) => `      ${c},`), '    ]);'] : []);
    const title = comment(`#${n} · ${s.app} · ${s.screen ?? '화면 미지정'} · ${s.kind ?? 'click'} ${(s.name ?? s.testid ?? s.selector).slice(0, 60)}`);
    return [
      `  await test.step(${jsString(title)}, async () => {`,
      ...together(before),
      ...again,
      `    ${action}`,
      `    await onScreen(page, ${n}, ${jsString(s.app)}, ${testidExpr(s, digitAt.get(i))}, ${s.screen == null ? 'null' : jsString(s.screen)}${s.label && !s.private && (s.kind ?? 'click') === 'click' ? ', ' + jsString(s.label.replace(/\d+/g, '#')) : ''});`,
      ...together(after),
      '  });',
    ].join('\n');
  });
  const ghost = [...stepMap].filter(([n, vs]) => vs.length && !(Number.isInteger(n) && n >= 1 && n <= steps.length)).map(([n]) => n);
  if (ghost.length) throw new Error(`정답 값이 걷지 않은 단계에 붙어 있음 — ${ghost.join(', ')}단계`);
  for (const t of absent) if (!t.testid || t.testid.startsWith('(')) throw new Error('"보이면 안 되는 것"에 짚은 요소가 없음 (화면 전체는 검사할 수 없음)');
  blocks.push([
    "  await test.step('끝 · 확인한 값이 그대로인지 지켜보기', async () => {",
    `    await staysRight(page, END_WATCH_MS, ${watched(steps.length, { more: absent }).args});`,
    ...(expected?.alerts ? [`    await noNewAlerts(page, [${expected.alerts.map((a) => jsString((a.app + ' · ' + a.text).replace(/\d+/g, '#'))).join(', ')}]);`] : []),
    '  });',
  ].join('\n'));
  if (absent.length) {
    blocks.push([
      "  await test.step('끝 · 다시 보이면 안 되는 것', async () => {",
      '    await Promise.all([',
      ...absent.map((t) => `      ${checkLine({ ...t, assert_type: 'absent' })},`),
      '    ]);',
      '  });',
    ].join('\n'));
  }
  const checks = [...stepMap.values()].reduce((sum, vs) => sum + vs.length, absent.length);

  const text = [
    '// GENERATED — 설계심 승인 경로 회귀 대본. 손으로 고치지 말 것.',
    '// generator_version: ' + GENERATOR_VERSION,
    '// path_id: ' + comment(pathId),
    '// approved_at: ' + comment(approvedAt || '(미지정)'),
    `// 단계 ${steps.length} · 검사 ${checks}`,
    '// 다시 만들기: node scripts/sim-trace-to-playwright.mjs --path-id <id> --trace <jsonl> --expected <json> --out sim/verify/approved',
    `// 한계: 마지막 단계 뒤 ${END_WATCH_MS / 1000}초 동안만 지켜본다 — 그보다 늦게 바뀌거나 뜨는 문제, 확인한 값이 그냥 사라지는 것은 못 잡는다.`,
    `// 나타나기를 ${STEP_MS / 1000}초까지 기다린다(바쁜 컴퓨터의 거짓 빨강 방지) — 대신 진짜 빨강이 그만큼 늦게 나온다. 초록은 느려지지 않는다.`,
    ...(expected ? ['// Xendit 테스트 모드 + 웹훅 통로 필요'] : []),
    ...startNotes(replay),
    '',
    "import { test, expect } from '@playwright/test';",
    '',
    `const BASE = \`http://127.0.0.1:\${process.env.SIM_PORT ?? '${Number(port) || 8095}'}\`;`,
    `const FIRST_STEP_MS = ${FIRST_STEP_MS};`,
    `const STEP_MS = ${STEP_MS};`,
    `const GONE_MS = ${GONE_MS};`,
    `const WATCH_MS = ${WATCH_MS};`,
    `const END_WATCH_MS = ${END_WATCH_MS};`,
    HELPERS,
    ...(steps.some((s) => s.private) ? [fakeHelpers(replay)] : []),
    `test(${jsString(`${pathId} · 승인된 경로 회귀`)}, async ({ page }) => {`,
    `  test.setTimeout(FIRST_STEP_MS + ${steps.length + 2} * 3 * STEP_MS);`,
    "  await page.goto(BASE + '/');",
    '  await waitShellReady(page);',
    '',
    blocks.join('\n\n'),
    '});',
    '',
  ].join('\n');
  return { text, counts: { steps: steps.length, checks } };
}

// 실패를 삼키는 코드. 글자값 안의 낱말은 세지 않도록 문자열을 지운 뒤에 찾는다.
const SWALLOWS = [/\.catch\s*\(/, /\btry\s*\{/, /\.soft\s*\(/, /\btest\.(skip|fixme|fail|only)\b/, /\bif\s*\(/];

/** 대본 글만 보고 센다 (만든 쪽의 말은 믿지 않는다). */
export function inspectScript(text) {
  const code = String(text ?? '').replace(/'(?:\\.|[^'\\\n])*'/g, "''").replace(/^\s*\/\/.*$/gm, '');
  const count = (re) => (code.match(re) ?? []).length;
  return {
    version: Number(/^\/\/ generator_version: (\d+)$/m.exec(text ?? '')?.[1] ?? 1),
    steps: count(/^\s*await page\.frameLocator\(.*\.(click|fill|press)\(.*\);$/gm),
    screens: count(/^\s*await onScreen\(page, /gm),
    checks: count(/^\s*(await )?expect\(page\.frameLocator\(/gm),
    waits: count(/^\s*onPath\(page, /gm),
    alertChecks: count(/^\s*await noNewAlerts\(page, /gm),
    endWatches: count(/^\s*await staysRight\(page, END_WATCH_MS, /gm),
    swallows: SWALLOWS.filter((re) => re.test(code)).map(String),
  };
}

/**
 * 승인 한 번에 저장되는 것들이 서로 맞는지 본다.
 * @param {{ walked?:number, steps:object[], expected:object|null, spec:string }} saved  walked = 화면에서 걸은 단계 수
 * @returns {string[]} 어긋난 점 (없으면 빈 배열)
 */
export function checkSaved({ walked, steps, expected, spec }) {
  const got = inspectScript(spec);
  const want = countExpected(expected ?? {});
  const out = [];
  if (walked !== undefined && walked !== steps.length) out.push(`걸은 단계 ${walked} ≠ 저장할 단계 ${steps.length}`);
  if (got.steps !== steps.length) out.push(`걸은 단계 ${steps.length} ≠ 대본의 동작 ${got.steps}`);
  if (got.screens !== steps.length) out.push(`걸은 단계 ${steps.length} ≠ 대본의 화면 확인 ${got.screens}`);
  if (got.checks !== want) out.push(`정답 값 ${want} ≠ 대본의 검사 ${got.checks}`);
  const waits = steps.reduce((sum, s) => sum + (s?.wait_for ?? []).filter((w) => w.path).length, 0);
  if (got.waits !== waits) out.push(`화면 기다리기 ${waits} ≠ 대본의 기다리기 ${got.waits}`);
  if (got.alertChecks !== (expected?.alerts ? 1 : 0)) out.push('새 오류 문구 검사가 대본에 없음');
  if (got.endWatches !== 1) out.push(`마지막에 지켜보는 검사가 ${got.endWatches}개 (1개여야 함)`);
  if (got.swallows.length) out.push(`실패를 삼키는 코드: ${got.swallows.join(' ')}`);
  return out;
}

/** 대본을 만들고 정합을 확인한다. 어긋나면 오류. */
export function buildCheckedScript({ walked, ...opts }) {
  const { text, counts } = buildScript(opts);
  const problems = checkSaved({ walked, steps: opts.steps, expected: opts.expected, spec: text });
  if (problems.length) throw new Error(problems.join(' · '));
  return { text, counts };
}

export async function generate({ pathId, tracePath, outDir, approvedAt, port, expectedPath, replay } = {}) {
  if (!pathId) throw new Error('pathId required');
  if (!tracePath) throw new Error('tracePath required');
  if (!outDir) throw new Error('outDir required');
  const beside = path.join(path.dirname(tracePath), 'path.json'); // 재료는 걸은 순서 옆의 path.json 에 있다
  replay ??= fs.existsSync(beside) ? readJson(beside).replay : undefined;
  const { text, counts } = buildCheckedScript({
    pathId, approvedAt, port, replay, steps: readJsonl(tracePath), expected: expectedPath ? readJson(expectedPath) : null,
  });
  fs.mkdirSync(outDir, { recursive: true });
  const specPath = path.join(outDir, safeId(pathId) + '.spec.mjs');
  fs.writeFileSync(specPath, text, 'utf8');
  return { specPath, stepCount: counts.steps, checkCount: counts.checks };
}

/**
 * 저장된 정답지를 훑는다 (읽기만). 실패로 되돌린 경로와 무효 정답지는 대본 대상이 아니다.
 * @returns {{ id, status, version, steps, checks, want, stale:string[] }[]}
 */
export function scanPaths(pathsDir) {
  return fs.readdirSync(pathsDir).sort()
    .filter((id) => id !== '_test' && fs.existsSync(path.join(pathsDir, id, 'path.json')))
    .map((id) => {
      const dir = path.join(pathsDir, id);
      const file = (name) => path.join(dir, name);
      const meta = readJson(file('path.json'));
      const expected = fs.existsSync(file('expected.json')) ? readJson(file('expected.json')) : null;
      const spec = fs.existsSync(file('spec.mjs')) ? fs.readFileSync(file('spec.mjs'), 'utf8') : '';
      const got = inspectScript(spec);
      const row = { id, dir, approvedAt: meta.approved_at, status: meta.status === 'failed' || expected?.void ? 'failed' : 'approved', version: got.version, steps: got.steps, checks: got.checks, want: countExpected(expected ?? {}), stale: [], gaps: replayGaps({ replay: meta.replay, steps: readJsonl(file('trace.jsonl')) }) };
      if (row.status === 'failed') return row;
      if (got.version < GENERATOR_VERSION) row.stale.push(`생성기 v${got.version}`);
      row.stale.push(...checkSaved({ walked: meta.step_count, steps: readJsonl(file('trace.jsonl')), expected, spec }));
      return row;
    });
}

/** 낡은 대본만 다시 만든다. outDir 이 없으면 제자리(spec.mjs). */
export function regenerateStale(pathsDir, { outDir } = {}) {
  return scanPaths(pathsDir).filter((r) => r.stale.length).map((r) => {
    try {
      const expectedPath = path.join(r.dir, 'expected.json');
      const { text, counts } = buildCheckedScript({
        pathId: r.id, approvedAt: r.approvedAt, replay: readJson(path.join(r.dir, 'path.json')).replay, steps: readJsonl(path.join(r.dir, 'trace.jsonl')),
        expected: fs.existsSync(expectedPath) ? readJson(expectedPath) : null,
      });
      if (outDir) fs.mkdirSync(outDir, { recursive: true });
      const file = outDir ? path.join(outDir, r.id + '.spec.mjs') : path.join(r.dir, 'spec.mjs');
      fs.writeFileSync(file, text, 'utf8');
      return { id: r.id, file, ...counts };
    } catch (e) {
      return { id: r.id, error: e.message };
    }
  });
}

/**
 * 오답지의 "이 값이 나와야 고쳐진 것" 조건을 읽는다 (재생은 다음 일감). 오답지로 대본은 만들지 않는다.
 * 말풍선은 같은 id 중 revision 이 가장 큰 판을 쓴다. 정답을 안 적은 말풍선과 설계심 도구 문제는 뺀다.
 * @returns {{ case_id, bubble_id, kind, step, screen_id, targets, now, expected }[]}
 */
export function readFailConditions(channelDir, caseId) {
  const meta = readJson(path.join(channelDir, 'fails', caseId, 'case.json'));
  const dir = path.join(channelDir, 'bubbles');
  const files = fs.existsSync(dir) ? fs.readdirSync(dir) : [];
  return (meta.bubbles ?? []).flatMap((b) => {
    const latest = files.filter((f) => f === b.id + '.json' || (f.startsWith(b.id + '.v') && /\.v\d+\.json$/.test(f)))
      .map((f) => readJson(path.join(dir, f))).sort((x, y) => (x.revision ?? 1) - (y.revision ?? 1)).at(-1);
    const kind = latest?.kind ?? b.kind ?? 'wrong';
    const expected = (latest ? latest.expected : b.expected) ?? null;
    if (kind === 'tool' || !expected) return [];
    return [{ case_id: meta.id ?? caseId, bubble_id: b.id, kind, step: b.step ?? null, screen_id: b.screen_id ?? null, targets: b.targets ?? [], now: b.now ?? null, expected }];
  });
}

function parseArgs(argv) {
  const keys = { '--path-id': 'pathId', '--trace': 'tracePath', '--out': 'outDir', '--approved-at': 'approvedAt', '--port': 'port', '--expected': 'expectedPath', '--scan': 'scan' };
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--in-place') out.inPlace = true;
    else if (keys[argv[i]]) out[keys[argv[i]]] = argv[++i];
    else throw new Error('모르는 인자 ' + argv[i]);
  }
  return out;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.scan) {
    const rows = scanPaths(args.scan);
    for (const r of rows) {
      console.log([r.id, r.status, `생성기 v${r.version}`, `동작 ${r.steps}`, `검사 ${r.checks}/${r.want}`, r.stale.length ? '낡음: ' + r.stale.join(' · ') : r.status === 'failed' ? '대본 대상 아님' : '최신', ...(r.status === 'failed' ? [] : [r.gaps.length ? OLD_RECORD + ' — ' + r.gaps.join(' · ') : '재료 있음'])].join(' | '));
    }
    console.log(`합계 ${rows.length} · 검사 0개 ${rows.filter((r) => r.checks === 0).length} · 낡음 ${rows.filter((r) => r.stale.length).length}`);
    if (!args.outDir && !args.inPlace) {
      if (rows.some((r) => r.stale.length)) process.exitCode = 2; // 1 = 오류 · 2 = 낡은 대본 있음
      return;
    }
    const done = regenerateStale(args.scan, { outDir: args.inPlace ? undefined : args.outDir });
    for (const d of done) console.log(d.error ? `✗ ${d.id} — ${d.error}` : `✓ ${d.id} — 단계 ${d.steps} · 검사 ${d.checks} → ${d.file}`);
    if (done.some((d) => d.error)) process.exitCode = 1;
    return;
  }
  if (!args.pathId || !args.tracePath || !args.outDir) {
    throw new Error('사용법: --path-id <id> --trace <jsonl> --out <dir> [--expected <json>] [--approved-at <iso>]  |  --scan <paths/> [--out <dir> | --in-place]');
  }
  const r = await generate(args);
  console.log('[sim-trace-to-playwright] wrote:', r.specPath, '· 단계', r.stepCount, '· 검사', r.checkCount);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error('[sim-trace-to-playwright]', e.message);
    process.exit(1);
  });
}
