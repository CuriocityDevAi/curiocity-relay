// sim/core/replay/select.mjs — M3-1213-G (L3): 채널 사본에서 승인된 길을 읽어 "재생할 길 / 재생 불가 · 이유"로 나누고 대본을 만든다.
//   저장된 spec.mjs 는 실행하지 않는다 — 걸은 순서와 정답 값(데이터)에서 지금 생성기로 다시 만든다.

import fs from 'node:fs';
import path from 'node:path';
import { buildCheckedScript, checkSaved, countExpected } from '../../../scripts/sim-trace-to-playwright.mjs';
import { HIDDEN, replayGaps } from './material.mjs';
import { recordedPrefix, recordedState, replayRules } from './declared.mjs';

const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const random = (len) => Array.from({ length: len }, () => Math.floor(Math.random() * 10)).join('');

const say = (text, vars = {}) => String(text).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');

/**
 * 설정 replay.fill 의 칸 하나(slot)에 넣을 시험용 값. 걸을 때 그 칸을 친 단계 = private 이 slot 인 단계.
 *   fresh = 부를 때마다 새 값(레인 앞자리 + 무작위 숫자 + 뒷글자) · known = 기록된 상태가 when_state 이면 시드에 심어 둔 fixture 의 값.
 *   찾기 칸(lookup)에 친 길은 fixture 의 값 그대로 · 자리 수가 다르거나, 레인마다 앞자리가 다른 칸을 두 레인에서 쳤으면 재생 불가.
 * @returns {{ value: string|null } | { gap: string }}
 */
export function fillFor({ replay, steps, fill, fixtures = {} }) {
  const typed = steps.filter((s) => s.private === fill.slot);
  if (!typed.length) return { value: null };
  if (fill.unreplayable) return { gap: say(fill.unreplayable) };
  const lanes = [...new Set(typed.map((s) => s.app))];
  if (lanes.length > 1 && (fill.prefix_by_lane || fill.single_lane_only)) return { gap: say(fill.single_lane_only ?? `${fill.slot} 칸을 두 레인에서 넣은 길은 아직 다시 걸을 수 없음`) };
  const head = (fill.prefix_by_lane && (recordedPrefix(replay) ?? fill.prefix_by_lane)[lanes[0]]) ?? ''; // 기록의 앞자리는 앞자리를 선언한 칸의 것
  const lookup = typed.some((s) => s.lookup), { known } = fill;
  if (!lookup && (!known || recordedState(replay) !== known.when_state)) {
    return fill.fresh ? { value: head + random(fill.fresh.digits) + (fill.fresh.suffix ?? '') } : { gap: `${fill.slot} 칸에 새로 넣을 값을 만드는 법(replay.fill[].fresh)이 설정에 없음` };
  }
  if (!known) return { gap: `${fill.slot} 칸을 찾기 칸에 쳤는데 심어 둔 값(replay.fill[].known)이 설정에 없음` };
  const fixture = fixtures[known.fixture];
  if (!fixture || fixture[known.field] == null) return { gap: say(known.missing ?? `시드에 심어 둔 시험 값이 설정(replay.fixtures.${known.fixture}.${known.field})에 없음`) };
  const tail = String(fixture[known.field]);
  if (lookup) return typed.every((s) => s.lookup) ? { value: tail } : { gap: say(fill.lookup_mixed ?? `찾기 칸과 ${fill.slot} 칸 입력이 섞인 길은 아직 다시 걸을 수 없음`) };
  const value = (known.with_prefix ? head : '') + tail;
  const keys = typed.filter((s) => s.kind !== 'input').length - steps.filter((s) => s.erases && s.app === lanes[0]).length;
  const length = fill.length_must_match === true ? `걸을 때 ${fill.slot} 칸에 친 것은 {typed}자리인데 심어 둔 값은 {want}자리라 다시 부를 수 없음` : fill.length_must_match;
  return length && keys && keys !== value.length ? { gap: say(length, { typed: keys, want: value.length }) } : { value };
}

const STAY_MS = 2_500;
const quote = (s) => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";

// 누를 수 있는 것 — sim/core/bridge/bridge.js 의 INTERACTIVE 와 같아야 한다 (replay.test.mjs 가 견준다).
export const INTERACTIVE = 'button,a[href],input,textarea,select,summary,[contenteditable="true"],[tabindex]:not([tabindex="-1"]),'
  + ['button', 'link', 'tab', 'checkbox', 'radio', 'switch', 'menuitem', 'option', 'slider', 'spinbutton', 'combobox'].map((r) => `[role="${r}"]`).join(',');

/**
 * 누른 자리(el)의 testid 와, 같은 버튼을 가리키는 바깥 testid 들. 브라우저 안에서 돈다 — 바깥 것을 쓰지 않는다.
 * 카드 안에 다른 버튼이 있으면 그 버튼에서 끊긴다: 그것을 누른 것은 카드를 누른 것이 아니다.
 */
export function pressOf(el, interactive) {
  const button = el.closest(interactive), ids = [];
  for (let cur = el.closest('[data-testid]'); cur; cur = cur.parentElement?.closest('[data-testid]')) ids.push([cur.getAttribute('data-testid'), button !== null && cur.closest(interactive) === button]);
  return { at: ids[0]?.[0] ?? null, same: ids.filter(([, same]) => same).map(([id]) => id) };
}

/** 설계심이 기록한 것(seen)이 승인 때의 것(want)과 같은 버튼이면 want, 아니면 seen 그대로. press = 바로 그 누름. */
export const sameButton = (seen, want, press) => (press?.at === seen && press.same.includes(seen) && press.same.includes(want) ? want : seen);

// 값이 STAY_MS 동안 끊기지 않고 보이는지. 앱이 서버 답 전에 먼저 그렸다가 되돌리는 것을 잡는다 —
//   답이 늦으면 그만큼 더 본다(보내는 중인 요청이 있는 동안은 시간을 다시 잰다 · 최대 WAIT_MS).
const HOLD = `
const WAIT_MS = 20_000;
const sending = new Set();
async function holds(page, target, pattern, what) {
  const limit = Date.now() + WAIT_MS;
  for (let since = Date.now(); Date.now() - since < STAY_MS; since = sending.size > 0 && Date.now() < limit ? Date.now() : since) {
    expect((await target.allInnerTexts()).some((s) => pattern.test(s)) ? '보임' : '사라짐', what + ' 이 계속 보이는지').toBe('보임');
    await page.waitForTimeout(100);
  }
}
`;

/** 계속 보여야 하는 값(holds)이 처음 나온 단계 → 값. 고른 손님의 이름이 늦게 읽혔으면 손님을 정한 단계(고른 다음)로 당긴다. */
export function holdsAt(expected, steps, holds = []) {
  const out = new Map();
  for (const h of holds) {
    const shown = (n) => (expected.steps ?? []).filter((s) => s.n === n).flatMap((s) => s.values ?? []).find((v) => v.app === h.lane && v.testid === h.testid && v.visible !== false && v.assert_type !== 'absent');
    steps.forEach((s, i) => {
      const v = shown(i + 1);
      if (!v || shown(i)) return;
      const picked = h.after_pick ? steps.slice(0, i + 1).findLastIndex((x) => x.pick) + 1 : 0; // 1부터 센 단계 · 0 = 없음
      const n = picked ? Math.min(i + 1, picked + 1) : i + 1;
      out.set(n, [...(out.get(n) ?? []), v]);
    });
  }
  return out;
}

/**
 * 생성기가 못 하는 것을 대본 글에 더한다: 시작 때 앞 손님 화면이 비었는지 · testid 가 없는 줄은 이름으로 누르기 ·
 * 기록된 버튼의 안쪽을 눌러도 같은 버튼으로 보기 · 잠깐 떴다 사라지면 안 되는 값(hold)이 계속 보이는지 ·
 * 스스로 사라지지 않는 것(stay)이 끝까지 떠 있는지.
 */
export function adaptScript(text, steps, { clean, pickers = [], stay = [], hold = new Map() } = {}) {
  const pickerOf = (s) => pickers.find((p) => p.row_prefix && s.selector?.includes(`"${p.row_prefix}"`)) ?? pickers[0] ?? {}; // 고를 줄이 여럿인 앱: 기록된 줄 이름표로 가른다
  let out = text;
  const swap = (from, to) => {
    if (out.split(from).length !== 2) throw new Error('대본에서 바꿀 자리를 못 찾음 — 생성기 모양이 바뀜: ' + String(from).slice(0, 80));
    out = out.replace(from, () => to);
  };
  swap("import { test, expect } from '@playwright/test';\n", ["import { test, expect } from '@playwright/test';", '',
    `const STAY_MS = ${STAY_MS};`, 'const presses = [];', `const sameButton = ${sameButton};`, HOLD].join('\n'));
  // 누를 때마다 무엇을 눌렀는지 — 앱이 반응하기 전에 읽는다. 설계심의 기록에는 안쪽 버튼과의 경계가 없다.
  swap("  await page.goto(BASE + '/');\n", [
    "  await page.exposeBinding('__simPress', (_, press) => { presses.push(press); });",
    `  await page.addInitScript(${quote(`{ const pressOf = ${pressOf}; addEventListener('click', (ev) => { ev.isTrusted && window.__simPress(pressOf(ev.target, ${JSON.stringify(INTERACTIVE)})); }, true); }`).replace(/\n/g, '\\n')});`,
    "  page.on('request', (r) => { ['xhr', 'fetch'].includes(r.resourceType()) && sending.add(r); });",
    "  for (const done of ['requestfinished', 'requestfailed']) page.on(done, (r) => { sending.delete(r); });",
    "  await page.goto(BASE + '/');", ''].join('\n'));
  swap('return s && { ...s, screen:', 'return s && { ...s, target: sameButton(s.target, target, presses.at(-1)), screen:');
  if (clean) {
    const at = (t) => `page.frameLocator(${quote('iframe#frame-' + clean.lane)}).locator(${quote(`[data-testid="${t}"]:visible`)})`;
    swap('  await waitShellReady(page);\n\n', [
      '  await waitShellReady(page);',
      "  await test.step('시작 · 앞 손님 화면이 비었는지', async () => {",
      `    await expect(${at(clean.idle)}.first()).toBeVisible();`,
      ...clean.absent.map((t) => `    await expect(${at(t)}).toHaveCount(0, { timeout: GONE_MS });`),
      '  });', '', '',
    ].join('\n'));
  }
  if (stay.length) {
    swap(/\n\}\);\n$/, ['', '', "  await test.step('끝 · 떠 있어야 하는 것이 계속 떠 있는지', async () => {",
      `    for (const until = Date.now() + ${STAY_MS}; Date.now() < until;) {`,
      ...stay.map((v) => `      expect(await page.frameLocator(${quote('iframe#frame-' + v.lane)}).locator(${quote(`[data-testid="${v.testid}"]:visible`)}).count() > 0 ? '보임' : '사라짐', ${quote(`${v.lane} ${v.testid}`)}).toBe('보임');`),
      '      await page.waitForTimeout(100);', '    }', '  });', '});', ''].join('\n'));
  }
  // testid 가 없는 찾기 칸은 안내 글로 찾는다. 시험 손님의 줄은 팝업 안에서 이름표(방금 만든 손님의 id)로, 이름표가 없는 앱이면 이름으로 찾는다.
  // testid 없이 기록된 단계는 무엇으로 적혔는지 견주지 않는다 — CSS 순서는 걸을 때마다 다르고, 나중에 이름표가 달린 앱에서도 같은 길이다.
  const blocks = out.split("  await test.step('#");
  for (const [n, values] of hold) {
    const at = blocks.findIndex((b) => b.startsWith(`${n} · `)), end = (blocks[at] ?? '').indexOf('\n  });');
    if (end < 0) throw new Error(`${n}단계의 끝을 못 찾음 — 생성기 모양이 바뀜`);
    const lines = values.flatMap((v) => {
      const target = `page.frameLocator(${quote('iframe#frame-' + v.app)}).locator(${quote(`[data-testid="${v.testid}"]:visible`)})`;
      const words = String(v.expected ?? '').trim().replace(/[.*+?^${}()|[\]\\/]/g, '\\$&').replace(/\s+/g, '\\s+');
      const pattern = v.assert_type === 'exact' ? `new RegExp(${quote(`^\\s*${words}\\s*$`)}, 'u')` : '/(?:)/';
      return [`    await ${target}.first().waitFor({ timeout: STEP_MS });`, `    await holds(page, ${target}, ${pattern}, ${quote(`iframe#frame-${v.app} [data-testid="${v.testid}"]`)});`];
    });
    blocks[at] = blocks[at].slice(0, end) + '\n' + lines.join('\n') + blocks[at].slice(end);
  }
  steps.forEach((s, i) => {
    if (s.testid) return;
    const named = s.pick || s.lookup, { row_prefix: row = null, id_env: rowEnv = null } = pickerOf(s);
    const n = i + 1, at = blocks.findIndex((b) => b.startsWith(`${n} · `));
    const app = `page.frameLocator(${quote('iframe#frame-' + s.app)})`;
    const dialog = `${app}.locator('[role="dialog"]:visible')`;
    const byTag = `'[data-testid="${row}' + process.env.${rowEnv} + '"], ' + ${quote(`:not([data-testid^="${row}"], [data-testid^="${row}"] *):text-is(${JSON.stringify(s.label)})`)}`;
    const found = s.pick ? (row && rowEnv ? `${dialog}.locator(${byTag}).first()` : `${dialog}.getByText(${quote(s.label)}, { exact: true }).first()`) : `${app}.getByPlaceholder(${quote(s.label)}, { exact: true }).first()`;
    let acted = 0, seen = 0;
    const block = (blocks[at] ?? '').split('\n').map((line) => {
      const act = /^    await page\.frameLocator\(.*\.first\(\)\.(click|fill|press|waitFor)\((.*)$/.exec(line);
      if (act && !named) { if (act[1] !== 'waitFor') acted++; return line; }
      if (act) { if (act[1] !== 'waitFor') acted++; return `    await ${found}.${act[1]}(${act[2]}`; }
      const head = `    await onScreen(page, ${n}, ${quote(s.app)}, ${quote(s.selector)}, `;
      if (line.startsWith(head)) { seen++; return line.replace(head, () => `    await onScreen(page, ${n}, ${quote(s.app)}, expect.any(String), `); }
      return line;
    });
    if (acted !== 1 || seen !== 1) throw new Error(`${n}단계의 누르는 줄을 못 찾음 — 생성기 모양이 바뀜`);
    blocks[at] = block.join('\n');
  });
  return blocks.join("  await test.step('#");
}

/**
 * 정답지가 빠뜨린 짝을 채운다: with 가 보이던 단계에서는 see 도 보여야 한다 (예: 합계만 적히고 그 옆의 그림은 안 적힌 정답지).
 * after = 그 버튼을 누른 단계부터만 (예: 그림을 만드는 버튼을 누르기 전 단계의 합계 화면에는 그림이 아직 없다 · M2-1217-G).
 *   steps(걸은 기록)를 안 주면 after 가 붙은 짝은 채우지 않는다 — 누른 때를 모르면 요구하지 않는다.
 */
export function addAlsoSee(expected, pairs = [], steps = []) {
  const is = (v, t) => v.app === t.app && v.testid === t.testid && v.visible !== false && v.assert_type !== 'absent';
  const pressedBy = (a, n) => steps.some((t, i) => (t.n ?? i + 1) <= n && t.app === a.app && t.testid === a.testid);
  return { ...expected, steps: (expected.steps ?? []).map((s) => ({ ...s, values: [...(s.values ?? []), ...pairs
    .filter((p) => !p.after || pressedBy(p.after, s.n))
    .filter((p) => (s.values ?? []).some((v) => is(v, p.with)) && !(s.values ?? []).some((v) => v.app === p.see.app && v.testid === p.see.testid))
    .map((p) => ({ ...p.see, assert_type: 'visible', visible: true, expected: '', label_ko: p.see.testid }))] })) };
}

/** 이름이 같은 길을 가를 때 붙이는 한마디 — 찾아 고른 길이면 pickers[].hint · 칸을 친 길이면 fill[].hint (설정). */
export function hintOf(steps, rules = {}) {
  const { fill, pickers } = replayRules(rules);
  return [`${steps.length}단계`, steps.some((s) => s.lookup || s.pick) && pickers.find((p) => p.hint)?.hint,
    ...fill.filter((f) => f.hint && steps.some((s) => s.private === f.slot && !s.lookup)).map((f) => f.hint)].filter(Boolean).join(' · ');
}

/**
 * 걸은 기록을 새 DB 에서 다시 걸을 수 있는지 → { reason } 또는 { asked: 대본으로 만들 단계, env }. 승인한 길과 실패 케이스가 같이 쓴다.
 *   규칙은 설정 replay 의 선언에서: fill(칸마다 시험 값 · 재생 불가 글) · clean(시작 때 비어 있어야 하는 레인) · fixtures(시드에 심은 값).
 */
export function walkable({ replay, steps, rules }) {
  const { clean, fill, fixtures, declared, states } = replayRules(rules);
  const gaps = replayGaps({ replay, steps, states: states.length ? [...new Set(states.map((s) => s.state))] : null });
  if (gaps.length) return { reason: gaps.join(' · ') };
  if (replay.seed.dev_db_copy) return { reason: '개발 DB 복사본에서 걸은 길 — 시드 DB 에 그 상품이 없음' };
  for (const f of fill) if (f.unreplayable && steps.some((s) => s.private === f.slot)) return { reason: say(f.unreplayable) };
  const loose = declared ? steps.filter((s) => s.private && s.private !== 'unknown' && !fill.some((f) => f.slot === s.private)) : [];
  if (loose.length) return { reason: `${loose.map((s) => s.n).join(', ')}단계에서 친 ${[...new Set(loose.map((s) => s.private))].join(' · ')} 칸을 다시 걸을 때 무엇으로 채울지 설정(replay.fill)에 없음` };
  // 시작할 때 clean 레인은 비어 있다 — 거기서 시작한 길은 승인 뒤 앞 화면에서 누른 것(Skip 등)이 끼어든 것이다.
  if (clean && steps[0]?.app === clean.lane) return { reason: say(clean.first_step_reason ?? '1단계가 시작 때 비어 있어야 하는 화면에서 누른 것 — 처음부터 다시 걷고 승인 필요') };
  let asked = steps;
  const env = {};
  for (const f of fill.filter((x) => !x.unreplayable)) {
    const { value, gap } = fillFor({ replay, steps, fill: f, fixtures });
    if (gap) return { reason: gap };
    if (value == null) continue;
    if (f.env) env[f.env] = value;
    // 찾기 칸에 무엇을 쳤든 심어 둔 값으로 찾는다.
    asked = asked.map((s) => (s.lookup && s.private === f.slot ? { ...s, value: HIDDEN.repeat(value.length) } : s));
  }
  return { asked, env };
}

/**
 * M0-1217-PB (U1): 채널의 길 폴더 — 새 자리 paths/<app>/<id>/ + 옛 자리 paths/<id>/ (같은 id 면 새 자리).
 * 옛 자리 길은 path.json 의 app_id 가 있으면 그 앱 것 · 없으면 legacy_flat 을 선언한 어댑터 것. app 을 안 주면 예전처럼 옛 자리 전부.
 * @returns {{ mine: Map<string,string>, others: Map<string,string> }} id → 폴더 · others = 다른 앱 길 id → 그 앱
 */
export function pathDirs(channelDir, { app = null, legacyFlat = false } = {}) {
  const mine = new Map(), others = new Map();
  const scan = (dir, legacy) => {
    if (!fs.existsSync(dir)) return;
    for (const id of fs.readdirSync(dir)) {
      if (id === '_test' || id.startsWith('.') || mine.has(id) || !fs.existsSync(path.join(dir, id, 'path.json'))) continue;
      let owner = app;
      if (legacy && app) { try { owner = readJson(path.join(dir, id, 'path.json')).app_id ?? (legacyFlat ? app : null); } catch { owner = legacyFlat ? app : null; } }
      if (owner === app) mine.set(id, path.join(dir, id)); else others.set(id, owner ?? '앱 모름');
    }
  };
  if (app) scan(path.join(channelDir, 'paths', app), false);
  scan(path.join(channelDir, 'paths'), true);
  for (const id of mine.keys()) others.delete(id);
  return { mine, others };
}

/**
 * @returns {{ id, name, state:'ready'|'unreplayable', reason?, steps?, checks?, spec?, env?, data? }[]}  실패로 저장한 길은 정답이 아니라 세지 않는다.
 *   app 을 주면 그 어댑터의 길만 (다른 앱 길은 목록에서 빠지고 · ids 로 콕 집으면 "다른 앱 길" 오류).
 */
export function selectPaths(channelDir, { ids = null, rules = {}, app = null, legacyFlat = false } = {}) {
  const { clean, also_see: pairs, stays, holds, pickers } = replayRules(rules);
  const { mine, others } = pathDirs(channelDir, { app, legacyFlat });
  const found = [...mine.keys()].sort();
  const foreign = (ids ?? []).filter((id) => !mine.has(id) && others.has(id));
  if (foreign.length) throw new Error(`다른 앱 길: ${foreign.map((id) => `${id}(${others.get(id)})`).join(', ')} — 이 어댑터(${app})의 길이 아님`);
  const lost = (ids ?? []).filter((id) => !mine.has(id));
  if (lost.length) throw new Error(`채널에 없는 길: ${lost.join(', ')}`);
  return (ids ?? found).flatMap((id) => {
    const at = (f) => path.join(mine.get(id), f);
    let name = id, hint;
    const no = (reason) => [{ id, name, hint, state: 'unreplayable', reason }];
    try {
      const meta = readJson(at('path.json'));
      name = meta.name ?? id;
      const expected = fs.existsSync(at('expected.json')) ? readJson(at('expected.json')) : null;
      if (meta.status === 'failed' || expected?.void) return ids ? no('실패로 저장했거나 무효로 한 길') : [];
      if (!meta.replay) return no('재생 재료가 없는 옛 기록 — 다시 승인 필요');
      if (!expected) return no('정답 값 파일이 없음');
      const steps = fs.readFileSync(at('trace.jsonl'), 'utf8').split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));
      hint = hintOf(steps, rules);
      const { reason, asked, env } = walkable({ replay: meta.replay, steps, rules });
      if (reason) return no(reason);
      // 정답 값이 하나도 없는 정답지는 초록이 아무 뜻이 없다 — 짝을 채우기 전에 센다.
      if (countExpected(expected) === 0) return no('확인하는 값이 하나도 없음 — 초록이 아무 뜻이 없음');
      const full = addAlsoSee(expected, pairs, steps);
      const { text, counts } = buildCheckedScript({ walked: meta.step_count, pathId: id, approvedAt: meta.approved_at, steps: asked, expected: full, replay: meta.replay });
      const last = full.steps.filter((s) => s.n === steps.length).flatMap((s) => s.values);
      const stay = stays.filter((t) => last.some((v) => v.app === t.lane && v.testid === t.testid && v.visible !== false && v.assert_type !== 'absent'));
      const spec = adaptScript(text, asked, { clean, pickers, stay, hold: holdsAt(full, steps, holds) });
      const broken = checkSaved({ walked: meta.step_count, steps: asked, expected: full, spec }).filter((p) => !/^정답 값/.test(p));
      if (broken.length) return no('대본이 걸은 것과 다름: ' + broken.join(' · '));
      return [{ id, name, hint, state: 'ready', ...counts, spec, env, data: meta.replay.seed.data_sha256 }];
    } catch (e) {
      return no('기록을 읽거나 대본으로 바꿀 수 없음 — ' + e.message);
    }
  });
}
