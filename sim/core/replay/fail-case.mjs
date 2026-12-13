// sim/core/replay/fail-case.mjs — M0-1213-X (D3): 실패로 저장한 길(오답지)을 다시 걸어 말풍선 단계의 화면을 찍고 정답과 비교한다.
//   초록 = 길을 끝까지 걸었고 말풍선마다 "나와야 하는 값"이 떠 있음 · 빨강 = 하나라도 다르거나 길이 끊김 ·
//   사람이 봐야 함 = 기계가 견줄 수 없는 정답(규칙 글 · 화면 바꾸기 · 그림)이 있음. 짐작해서 초록을 내지 않는다.
//   초록은 "지금 맞다"일 뿐이다. "고쳐서 맞아졌다"(outcome)는 고치기 전 코드로도 걸어 봐야 안다 — run.mjs 의 --before · 아래 withBefore.
//
// 채널의 fails/<케이스>/ 에 있어야 하는 것 (예시: scripts/__tests__/sim-flow2-fail-case/examples/fails/):
//   trace.jsonl  승인한 길과 같은 모양 — scrubStep 을 거친 단계 + wait_for
//   case.json    지금 저장되는 것 + replay { seed, start, customer, fake_phone } (path.json 의 replay 와 같은 모양)
//                bubbles[] = { id, kind, step, expected, now, targets: [{ app, testid, … }] } — 정답을 견줄 자리 = 하나뿐인 target 의 app · testid

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCheckedScript, checkSaved } from '../../../scripts/sim-trace-to-playwright.mjs';
import { HIDDEN, hideLongNumbers, hidePhones } from './material.mjs';
import { adaptScript, hintOf, walkable } from './select.mjs';

const SELF = fileURLToPath(import.meta.url);
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const SAFE_ID = /^[\w-]+$/;
const WHOLE_SCREEN = '(screen)'; // 설계심의 [화면 전체] 가 적는 자리 이름 — 이런 부품은 없다

// ── 정답 비교 ────────────────────────────────────────────────────────────────
const AMOUNT = /(?<![\p{L}\d.,#])((?:^\s*[-−]\s*)|[-−])?(Rp\.?|IDR|USD|\$)?\s*([-−])?(\d+(?:[.,]\d+)*)(?![\p{L}\d])/gu;
/** 글 안의 금액들 → { value:'32000', sign, currency }[]. 주문 번호(#1023) · 수량처럼 짧은 숫자는 금액이 아니다. 꾸밈없는 숫자(17000)도 버리지 않는다. */
export function amountsIn(text) {
  return [...String(text ?? '').matchAll(AMOUNT)].map(([whole, before, unit, after, digits]) => {
    const [, big, cents] = /^(.*?)(?:[.,](\d{1,2}))?$/.exec(digits);
    const fraction = (cents ?? '').padEnd(2, '0');
    return { whole, short: !unit && !/[.,]\d{3}/.test(digits) && digits.length < 4,
      value: big.replace(/[.,]/g, '').replace(/^0+(?=\d)/, '') + (Number(fraction) ? '.' + fraction : ''), sign: before || after ? '-' : '', currency: unit ? (/^(Rp|IDR)/.test(unit) ? 'IDR' : 'USD') : null };
  }).filter((a) => !a.short);
}

/** 말풍선의 정답이 금액 하나뿐이면 그 금액, 아니면 null (규칙 글). */
export function wantedAmount(expected) {
  const text = String(expected ?? '').trim(), [a, ...more] = amountsIn(text);
  return a && !more.length && a.whole.trim() === text ? a : null;
}

/** 정답 금액과 화면의 글들 → { verdict:'same'|'different'|'human', why? }. */
export function compareAmount(want, texts) {
  const seen = texts.flatMap(amountsIn);
  const sameNumber = seen.filter((a) => a.value === want.value && !(a.currency && want.currency && a.currency !== want.currency));
  if (!sameNumber.length) return { verdict: 'different' };
  if (sameNumber.length < seen.length) return { verdict: 'human', why: '짚은 자리에 금액이 여러 개라 어느 것이 정답 자리인지 모름' };
  return sameNumber.every((a) => a.sign === want.sign) ? { verdict: 'same' } : { verdict: 'human', why: '금액은 같고 +/- 만 다름' };
}

/** 전에 본 글이 말풍선에 적힌 틀린 값과 같은 금액인가 — 다르면 같은 버그를 본 것인지 모른다. 둘 다 금액이 없으면 같은 것으로 본다. */
export function sameAmounts(now, texts) {
  const key = (list) => [...new Set(list.map((a) => a.sign + a.value))].sort().join();
  return key(amountsIn(now)) === key(texts.flatMap(amountsIn));
}

/** 말풍선 하나를 기계가 견줄 수 있는지 → { want } 또는 { why } (사람이 봐야 하는 이유). */
export function checkOf(b, stepCount) {
  const targets = b.targets ?? [], t = targets[0], want = wantedAmount(b.expected);
  if (!Number.isInteger(b.step) || b.step < 1 || b.step > stepCount) return { why: '몇 단계의 말풍선인지 기록에 없음 — 끝 화면을 봐야 함' };
  if (b.kind === 'change') return { why: '화면을 바꾸고 싶다는 말풍선' };
  if (!b.expected) return { why: '나와야 하는 값을 아직 안 적음' };
  if (!want) return { why: '정답이 금액이 아니라 규칙 글' };
  if (targets.length !== 1) return { why: targets.length ? '짚은 곳이 여러 개라 어느 것이 정답 자리인지 모름' : '값의 위치가 기록에 없음' };
  if (t.testid === WHOLE_SCREEN) return { why: '화면 전체를 짚은 말풍선이라 어느 값이 정답 자리인지 모름 — 사진을 봐야 함' };
  if (!t.app || !t.testid || t.testid.includes(HIDDEN)) return { why: '값의 위치가 기록에 없음' };
  if (amountsIn(b.now).some((a) => a.value === want.value && a.sign === want.sign)) return { why: '틀렸다고 한 값과 정답의 금액이 같음 — 글자 모양을 봐야 함' };
  return { want };
}

// ── 대본 안에서 도는 것 ────────────────────────────────────────────────────────
const STAY_MS = 2_500, WAIT_MS = 20_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 손님 번호처럼 생긴 글자. 금액(85.000.000)을 가리지 않게 점으로 나눈 꼴은 이번에 넣은 번호일 때만 본다.
const GAP = '[\\s().\\-]{0,3}';
const phonePatterns = (phone = process.env.SIM_REPLAY_PHONE) => {
  const all = String(phone ?? '').replace(/\D/g, ''), typed = all.slice(-8), begin = all.replace(/^0/, '').slice(0, 6);
  // 치는 중간 화면 — 넣을 번호의 앞 6자리가 보이면 거기서부터 (점으로 나눈 것은 금액일 수 있어 보지 않는다)
  const partial = begin.length === 6 ? [new RegExp([...begin].join('[\\s()-]{0,3}') + '(?:[\\s()-]{0,3}\\d)*')] : [];
  return [...partial, /(?<![\p{L}\d.,])(?:\+?[\s(]{0,2}62[\s()-]{0,3}0?|0)?[\s()-]{0,3}8(?:[\s()-]{0,3}\d){7,}/u, ...(typed.length === 8 ? [new RegExp([...typed].join(GAP))] : [])];
};
const isPhone = (text) => phonePatterns().some((re) => re.test(text));
/** 파일 · 표에 남길 글 — 이번에 넣은 번호(치는 중간 것 포함)와 번호처럼 생긴 긴 숫자를 가린다. */
export const hideTyped = (text, phone) => hideLongNumbers(phonePatterns(phone).reduce((t, re) => t.replace(new RegExp(re, re.flags + 'g'), (n) => n.replace(/\d/g, HIDDEN)), String(text)));

/** 짚은 자리에서 읽은 것 → 파일에 남길 것. 비교는 가리기 전의 글로 하고, 글은 가려서 남긴다. 그림이 섞였으면 비교하지 않는다.
 *  held = 정답이 떠서 그대로 있었음 · still = 무엇이 떠 있었든 화면이 다 바뀌고 멈춘 뒤에 읽음 · as_now = 말풍선에 적힌 틀린 값과 같은 금액. */
export const readingOf = ({ want, now }, { texts, picture = false }, { held, still }) => ({ texts: texts.map((t) => hideTyped(t)), picture, held, still, as_now: sameAmounts(now, texts), result: want && !picture ? compareAmount(want, texts) : null });

/** 번호가 보이는 자리를 덮고 찍는다. 화면 글은 바꾸지 않는다. app 이 있으면 그 화면만, 설계심이 줄여 놓은 것을 찍는 동안만 원래 크기로 펴서. */
export async function shoot(page, file, app = null) {
  const target = app ? page.locator(`iframe#frame-${app}`) : page;
  const style = app ? `.frame-stage:has(iframe#frame-${app}) { transform: none !important; position: fixed !important; left: 0 !important; top: 0 !important; z-index: 99999 !important; }` : '';
  const mask = [];
  for (const f of page.frames()) {
    for (const re of phonePatterns()) mask.push(f.getByText(re));
    const inputs = f.locator('input, textarea');
    const values = await inputs.evaluateAll((els) => els.map((el) => el.value));
    values.forEach((v, i) => { if (isPhone(v)) mask.push(inputs.nth(i)); });
  }
  await target.screenshot({ path: file, mask, maskColor: '#888888', style, animations: 'disabled' });
  return file;
}

/** n단계 뒤 짚은 자리를 읽고 찍어 둔다 — 값이 틀려도 멈추지 않는다(뒤 말풍선도 봐야 한다). 판정은 judgeCase 가 한다. */
export async function look(page, sending, b) {
  const target = b.app && b.testid ? page.frameLocator(`iframe#frame-${b.app}`).locator(`[data-testid=${JSON.stringify(b.testid)}]:visible`) : null;
  // 그림(svg · img · canvas)에는 innerText 가 없거나 비어 있다 — 글자로 견주지 않고 그림이라고 적는다.
  const read = () => (target ? target.evaluateAll((els) => ({ texts: els.map((el) => String((/^(INPUT|TEXTAREA)$/.test(el.tagName) ? el.value : el.innerText ?? el.textContent) ?? '')), picture: els.some((el) => !(el instanceof HTMLElement) || /^(IMG|CANVAS|VIDEO)$/.test(el.tagName)) })) : { texts: [] });
  const until = Date.now() + WAIT_MS;
  let last = null, since = Date.now(), quiet = Date.now(), calm = null, held = false;
  while (!held && Date.now() < until) {
    const { texts, picture } = await read(), now = JSON.stringify(texts);
    // 정답이 있으면 정답이, 없으면 무엇이든 STAY_MS 동안 그대로여야 한다. 보내는 중인 요청이 있으면 시간을 다시 잰다.
    const settled = sending.size === 0 && (b.want && !picture ? compareAmount(b.want, texts).verdict !== 'different' : now === last);
    if (!settled) since = Date.now();
    if (sending.size || now !== last) quiet = Date.now();
    else if (Date.now() - quiet >= STAY_MS) calm = now; // 한 번이라도 멈춘 적이 있는 글 — 앱이 계속 서버에 묻고 있어 끝 순간만 보면 안 된다
    last = now;
    held = Date.now() - since >= STAY_MS;
    await sleep(100);
  }
  const file = path.join(process.env.SIM_CASE_DIR, b.key);
  await shoot(page, file + '.png', b.app);
  const seen = await read();
  fs.writeFileSync(file + '.json', JSON.stringify(readingOf(b, seen, { held, still: calm !== null && JSON.stringify(seen.texts) === calm }))); // 사진을 찍은 뒤의 값 — 사진과 표가 다른 말을 하지 않게
}
export const shootEnd = (page) => shoot(page, path.join(process.env.SIM_CASE_DIR, 'end.png'));

/** 걷기만 하는 대본에 말풍선 단계마다 look 을 끼운다. */
export function addLooks(spec, bubbles) {
  const [head, ...blocks] = spec.split("  await test.step('#");
  for (const b of bubbles.filter((x) => x.looks)) {
    const at = blocks.findIndex((x) => x.startsWith(`${b.step} · `)), end = (blocks[at] ?? '').indexOf('\n  });');
    if (end < 0) throw new Error(`${b.step}단계의 끝을 못 찾음 — 생성기 모양이 바뀜`);
    const { key, app, testid, want, now } = b;
    blocks[at] = blocks[at].slice(0, end) + `\n    await look(page, sending, ${JSON.stringify({ key, app, testid, want, now })});` + blocks[at].slice(end);
  }
  const first = "import { test, expect } from '@playwright/test';\n";
  if (!head.startsWith('//') || head.split(first).length !== 2) throw new Error('대본 머리를 못 찾음 — 생성기 모양이 바뀜');
  return [head.replace(first, () => `${first}import { look, shootEnd } from ${JSON.stringify(SELF)};\ntest.afterEach(async ({ page }) => { await shootEnd(page); });\n`), ...blocks].join("  await test.step('#");
}

// ── 고르기 · 판정 ─────────────────────────────────────────────────────────────
/** @returns {{ id, name, state:'ready'|'unreplayable', reason?, steps?, spec?, env?, data?, bubbles? }[]} 채널에 없는 케이스면 오류. */
export function selectCases(channelDir, { ids, rules = {} }) {
  const at = (id, ...f) => path.join(channelDir, ...f.slice(0, 1), id, ...f.slice(1));
  const lost = ids.filter((id) => !SAFE_ID.test(id) || !(fs.existsSync(at(id, 'fails', 'case.json')) || fs.existsSync(at(id, 'paths', 'path.json'))));
  if (lost.length) throw new Error(`채널에 없는 실패 케이스: ${lost.join(', ')}`);
  return ids.map((id) => {
    let name = id, hint;
    const no = (reason) => ({ id, name, hint, state: 'unreplayable', reason });
    try {
      if (!fs.existsSync(at(id, 'fails', 'case.json'))) {
        const old = readJson(at(id, 'paths', 'path.json'));
        name = old.name ?? id;
        return no(old.status === 'failed' ? '승인했다가 실패로 되돌린 옛 기록이라 말풍선의 정답이 없음 — 다시 걷고 실패로 저장해야 함' : '실패 케이스가 아니라 승인한 길 — --paths 로 재생');
      }
      const meta = readJson(at(id, 'fails', 'case.json'));
      name = meta.name ?? id;
      if (!meta.replay) return no('시작 상태를 저장하지 않은 옛 기록 — 다시 걷고 실패로 저장해야 함');
      if (!meta.bubbles?.length) return no('틀린 곳을 짚은 말풍선이 없음');
      const steps = fs.readFileSync(at(id, 'fails', 'trace.jsonl'), 'utf8').split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));
      hint = hintOf(steps);
      const { reason, asked, env } = walkable({ replay: meta.replay, steps, rules });
      if (reason) return no(reason);
      const { clean, customer_row: row } = rules;
      // 고친 뒤에는 버튼 글자가 달라졌을 수 있다 — 이름표로 찾는 단계는 글자를 견주지 않는다.
      const walk = asked.map((s) => (s.testid ? { ...s, label: null } : s));
      const { text, counts } = buildCheckedScript({ walked: meta.step_count, pathId: id, approvedAt: meta.at, steps: walk, expected: null, replay: meta.replay });
      const plain = adaptScript(text, walk, { clean, row });
      const broken = checkSaved({ walked: meta.step_count, steps: walk, expected: null, spec: plain }).filter((p) => !/^정답 값/.test(p)); // 시작 화면 확인이 검사로 세어진다 (selectPaths 와 같음)
      if (broken.length) return no('대본이 걸은 것과 다름: ' + broken.join(' · '));
      const bubbles = meta.bubbles.map((b, i) => {
        const { want = null, why = null } = checkOf(b, steps.length), t = b.targets?.[0];
        const looks = Number.isInteger(b.step) && b.step >= 1 && b.step <= steps.length;
        return { id: b.id ?? null, key: `bubble-${i + 1}`, step: b.step ?? null, looks, app: t?.app ?? null, testid: t?.testid?.includes(HIDDEN) ? null : t?.testid ?? null, where: b.where ?? null, text: hidePhones(b.text ?? ''), expected: b.expected ?? null, now: b.now == null ? null : hidePhones(b.now), want, why };
      });
      return { id, name, hint, state: 'ready', steps: counts.steps, spec: addLooks(plain, bubbles), env, data: meta.replay.seed.data_sha256, bubbles };
    } catch (e) {
      return no('기록을 읽거나 대본으로 바꿀 수 없음 — ' + e.message);
    }
  });
}

export const COMPARE = { same: '일치', different: '다름', human: '사람이 봐야 함', lost: '거기까지 못 감' };
const GONE = '화면에 없음';
const shown = (texts) => hideLongNumbers(texts.map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' / ')).slice(0, 240);

/** 걸은 결과(readResult)와 찍어 둔 것 → 케이스 한 줄. 말풍선마다 { compare, seen, shot, why }. */
export function judgeCase(bubbles, walked, dir) {
  const exists = (f) => (fs.existsSync(f) ? f : null), end = exists(path.join(dir, 'end.png'));
  const rows = bubbles.map(({ key, looks, want, why, ...b }) => {
    const file = path.join(dir, key), seen = looks && fs.existsSync(file + '.json') ? readJson(file + '.json') : null;
    if (looks && !seen) return { ...b, compare: 'lost', seen: null, shot: null, why: `길이 ${walked.at ?? '도중'}에서 끊김` };
    const out = { ...b, seen: seen ? shown(seen.texts) : null, shot: looks ? exists(file + '.png') : end };
    if (!want) return { ...out, compare: 'human', why };
    if (seen.picture) return { ...out, compare: 'human', why: '짚은 곳이 그림이라 글자로 견줄 수 없음' };
    const { verdict, why: unsure = null } = seen.result;
    const read = { verdict, still: seen.still, as_now: seen.as_now }; // 이것이 고치기 전 실행일 때 outcomeOf 가 읽는다
    if (verdict === 'different') return { ...out, compare: 'different', why: seen.texts.length ? null : GONE, read };
    if (!seen.held) return { ...out, compare: 'different', why: '정답이 떴다가 바뀜', read };
    return { ...out, compare: verdict, why: unsure };
  });
  const bad = rows.find((r) => r.compare === 'different'), eye = rows.filter((r) => r.compare === 'human');
  const common = { ms: walked.ms, shot: bad?.shot ?? end, bubbles: rows };
  if (bad) return { ...common, color: 'red', at: `${bad.step}단계 · ${bad.app} ${bad.testid}`, want: bad.expected, got: [bad.seen, bad.why].filter(Boolean).join(' · ') };
  if (walked.color !== 'green') return { ...common, color: 'red', at: walked.at, want: walked.want, got: '길이 끊김 — ' + walked.got };
  if (rows.some((r) => r.compare === 'lost')) return { ...common, color: 'red', at: '말풍선 단계', want: '화면 찍기', got: '찍은 것이 없음' };
  if (eye.length) return { ...common, color: 'human', at: eye.map((r) => (r.step ? r.step + '단계' : '끝')).join(' · '), want: eye[0].expected, got: eye[0].why, shot: eye[0].shot ?? end };
  return { ...common, color: 'green', shot: rows[0].shot };
}

// ── 고치기 전과 견주기 ─────────────────────────────────────────────────────────
export const OUTCOME = { fixed: '고쳐짐', not_reproduced: '재현 안 됨', not_fixed: '안 고쳐짐', human: '사람이 봐야 함' };
/** 말풍선 하나의 전(b) · 후(a) → [outcome, 이유]. 전에 "적힌 틀린 값이 떠서 멈춰 있음"을 본 것만 고쳐짐이다 — 길이 끊겼거나 화면이 늦은 것은 같은 버그였는지 모른다. */
function outcomeOf(a, b) {
  if (['different', 'lost'].includes(a.compare)) return ['not_fixed', b.compare === 'same' ? '고치기 전 코드에서는 맞았음 — 고친 코드에서 틀어짐' : a.why];
  if (a.compare === 'human') return ['human', a.why];
  if (b.compare === 'same') return ['not_reproduced', '고치기 전 코드에서도 정답이 나옴 — 초록이지만 고쳐졌다고 볼 수 없음'];
  if (b.compare === 'lost') return ['human', '고치기 전 코드로는 그 단계까지 못 가서 같은 버그였는지 모름'];
  if (b.compare === 'human') return ['human', `고치기 전 화면을 기계가 못 견줌 — ${b.why}`];
  if (b.read.verdict !== 'different') return ['human', '고치기 전 화면에도 정답 금액이 떠 있었음 — 화면이 안정되지 않아 같은 버그였는지 모름'];
  if (!b.read.still) return ['human', '고치기 전 화면이 안정되기 전에 읽은 값이라 같은 버그였는지 모름'];
  if (b.why === GONE && a.now) return ['human', '고치기 전 화면에 짚은 자리가 없어 같은 버그였는지 모름'];
  if (!b.read.as_now) return ['human', '고치기 전 화면의 금액이 말풍선에 적힌 틀린 값과 달라 같은 버그였는지 모름'];
  return ['fixed', null];
}

/** 고친 뒤 걸은 줄에 고치기 전 걸은 줄을 붙인다 → outcome · outcome_why · before_run (줄과 말풍선 둘 다). color · compare 는 고친 뒤의 것 그대로. */
export function withBefore(after, before) {
  const bubbles = after.bubbles.map((a, i) => {
    const b = before.bubbles[i];
    let [outcome, why] = outcomeOf(a, b);
    if (after.color === 'red' && outcome !== 'not_fixed') [outcome, why] = ['not_fixed', `이 자리는 맞지만 고친 코드에서 같은 길의 다른 곳에 걸림: ${after.at}`];
    return { ...a, outcome, outcome_why: why, before_run: { compare: b.compare, seen: b.seen, shot: b.shot, why: b.why } };
  });
  const worst = ['not_fixed', 'not_reproduced', 'human'].map((o) => bubbles.find((b) => b.outcome === o)).find(Boolean);
  const why = [worst?.outcome_why, worst?.outcome === 'not_reproduced' && after.note].filter(Boolean).join(' · ') || null;
  return { ...after, outcome: worst?.outcome ?? 'fixed', outcome_why: why, before_run: { color: before.color, at: before.at ?? null, got: before.got ?? null, shot: before.shot ?? null }, bubbles };
}

/** 고치기 전 · 후를 나란히 놓은 표. 말풍선마다 한 줄. */
export function outcomeTable(rows) {
  const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\s+/g, ' ');
  return ['| 케이스 | 말풍선 | 나와야 하는 값 | 고치기 전 | 고친 뒤 | 판정 | 이유 | 고치기 전 사진 | 고친 뒤 사진 |', '|---|---|---|---|---|---|---|---|---|',
    ...rows.filter((r) => r.outcome).flatMap((r) => r.bubbles.map((b) => `| ${[r.id, b.id, b.expected, ...[b.before_run, b].map((x) => [COMPARE[x.compare], x.seen].filter(Boolean).join(' · ')), OUTCOME[b.outcome], b.outcome_why, b.before_run.shot, b.shot].map(cell).join(' | ')} |`))].join('\n');
}

/** 말풍선마다 한 줄인 표. */
export function caseTable(rows) {
  const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\s+/g, ' ');
  return ['| 케이스 | 말풍선 | 단계 | 자리 | 틀렸던 값 | 나와야 하는 값 | 본 값 | 비교 | 이유 | 사진 |', '|---|---|---|---|---|---|---|---|---|---|',
    ...rows.flatMap((r) => (r.bubbles ?? []).map((b) => `| ${[r.id, b.id, b.step, [b.app, b.testid].filter(Boolean).join(' '), b.now, b.expected, b.seen, COMPARE[b.compare], b.why, b.shot].map(cell).join(' | ')} |`))].join('\n');
}
