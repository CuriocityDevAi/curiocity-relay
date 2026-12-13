// sim/core/replay/select.mjs — M3-1213-G (L3): 채널 사본에서 승인된 길을 읽어 "재생할 길 / 재생 불가 · 이유"로 나누고 대본을 만든다.
//   저장된 spec.mjs 는 실행하지 않는다 — 걸은 순서와 정답 값(데이터)에서 지금 생성기로 다시 만든다.

import fs from 'node:fs';
import path from 'node:path';
import { buildCheckedScript, checkSaved, countExpected } from '../../../scripts/sim-trace-to-playwright.mjs';
import { HIDDEN, replayGaps } from './material.mjs';

const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const random = (len) => Array.from({ length: len }, () => Math.floor(Math.random() * 10)).join('');

/** 번호 자리에 넣을 시험용 번호. 처음 온 손님 = 부를 때마다 새 번호 · 전에 온 손님과 찾기 = 시드에 심어 둔 손님의 번호. */
export function phoneFor({ replay, steps, customer }) {
  const typed = steps.filter((s) => s.private === 'phone');
  if (!typed.length) return { phone: null };
  const apps = [...new Set(typed.map((s) => s.app))];
  if (apps.length > 1) return { gap: '번호를 두 화면에서 넣은 길은 아직 다시 걸을 수 없음' };
  const head = replay.fake_phone?.[apps[0]] ?? '';
  const lookup = typed.some((s) => s.lookup);
  if (!lookup && replay.customer?.state !== 'returning') return { phone: head + random(8) };
  if (!customer) return { gap: '시드에 심어 둔 시험 손님이 설정(replay.test_customer)에 없음' };
  if (lookup) return typed.every((s) => s.lookup) ? { phone: customer.phone_tail } : { gap: '손님 찾기와 번호 입력이 섞인 길은 아직 다시 걸을 수 없음' };
  const phone = head + customer.phone_tail;
  const keys = steps.filter((s) => s.private === 'phone' && s.kind !== 'input').length - steps.filter((s) => s.erases && s.app === apps[0]).length;
  return keys && keys !== phone.length ? { gap: `걸을 때 친 번호(${keys}자리)와 시험 손님의 번호(${phone.length}자리)가 달라 그 손님을 다시 부를 수 없음` } : { phone };
}

const STAY_MS = 2_500;
const quote = (s) => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";

/**
 * 생성기가 못 하는 것을 대본 글에 더한다: 시작 때 앞 손님 화면이 비었는지 · testid 가 없는 줄은 이름으로 누르기 ·
 * 스스로 사라지지 않는 것(stay)이 끝까지 떠 있는지.
 */
export function adaptScript(text, steps, { clean, row, stay = [] } = {}) {
  let out = text;
  const swap = (from, to) => {
    if (out.split(from).length !== 2) throw new Error('대본에서 바꿀 자리를 못 찾음 — 생성기 모양이 바뀜: ' + String(from).slice(0, 80));
    out = out.replace(from, () => to);
  };
  if (clean) {
    const at = (t) => `page.frameLocator(${quote('iframe#frame-' + clean.app)}).locator(${quote(`[data-testid="${t}"]:visible`)})`;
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
      ...stay.map((v) => `      expect(await page.frameLocator(${quote('iframe#frame-' + v.app)}).locator(${quote(`[data-testid="${v.testid}"]:visible`)}).count() > 0 ? '보임' : '사라짐', ${quote(`${v.app} ${v.testid}`)}).toBe('보임');`),
      '      await page.waitForTimeout(100);', '    }', '  });', '});', ''].join('\n'));
  }
  // testid 가 없는 찾기 칸은 안내 글로 찾는다. 시험 손님의 줄은 팝업 안에서 이름표(방금 만든 손님의 id)로, 이름표가 없는 앱이면 이름으로 찾는다.
  // testid 없이 기록된 단계는 무엇으로 적혔는지 견주지 않는다 — CSS 순서는 걸을 때마다 다르고, 나중에 이름표가 달린 앱에서도 같은 길이다.
  const blocks = out.split("  await test.step('#");
  steps.forEach((s, i) => {
    if (s.testid) return;
    const named = s.pick || s.lookup;
    const n = i + 1, at = blocks.findIndex((b) => b.startsWith(`${n} · `));
    const app = `page.frameLocator(${quote('iframe#frame-' + s.app)})`;
    const dialog = `${app}.locator('[role="dialog"]:visible')`;
    const byTag = `'[data-testid="${row}' + process.env.SIM_REPLAY_GUEST + '"], ' + ${quote(`:not([data-testid^="${row}"], [data-testid^="${row}"] *):text-is(${JSON.stringify(s.label)})`)}`;
    const found = s.pick ? (row ? `${dialog}.locator(${byTag}).first()` : `${dialog}.getByText(${quote(s.label)}, { exact: true }).first()`) : `${app}.getByPlaceholder(${quote(s.label)}, { exact: true }).first()`;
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

/** 정답지가 빠뜨린 짝을 채운다: with 가 보이던 단계에서는 see 도 보여야 한다 (예: 금액만 적히고 그 옆의 QR 은 안 적힌 정답지). */
export function addAlsoSee(expected, pairs = []) {
  const is = (v, t) => v.app === t.app && v.testid === t.testid && v.visible !== false && v.assert_type !== 'absent';
  return { ...expected, steps: (expected.steps ?? []).map((s) => ({ ...s, values: [...(s.values ?? []), ...pairs
    .filter((p) => (s.values ?? []).some((v) => is(v, p.with)) && !(s.values ?? []).some((v) => v.app === p.see.app && v.testid === p.see.testid))
    .map((p) => ({ ...p.see, assert_type: 'visible', visible: true, expected: '', label_ko: p.see.testid }))] })) };
}

/**
 * @returns {{ id, name, state:'ready'|'unreplayable', reason?, steps?, checks?, spec?, env?, data? }[]}  실패로 저장한 길은 정답이 아니라 세지 않는다.
 */
export function selectPaths(channelDir, { ids = null, rules = {} } = {}) {
  const { clean, test_customer: customer, also_see: pairs, stays = [], customer_row: row } = rules;
  const dir = path.join(channelDir, 'paths');
  const found = fs.existsSync(dir) ? fs.readdirSync(dir).filter((id) => id !== '_test' && fs.existsSync(path.join(dir, id, 'path.json'))).sort() : [];
  const lost = (ids ?? []).filter((id) => !found.includes(id));
  if (lost.length) throw new Error(`채널에 없는 길: ${lost.join(', ')}`);
  return (ids ?? found).flatMap((id) => {
    const at = (f) => path.join(dir, id, f);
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
      hint = [`${steps.length}단계`, steps.some((s) => s.lookup || s.pick) && '손님 찾기', steps.some((s) => s.private === 'phone' && !s.lookup) && '번호 입력'].filter(Boolean).join(' · ');
      const gaps = replayGaps({ replay: meta.replay, steps });
      if (gaps.length) return no(gaps.join(' · '));
      if (meta.replay.seed.dev_db_copy) return no('개발 DB 복사본에서 걸은 길 — 시드 DB 에 그 상품이 없음');
      if (steps.some((s) => s.private === 'pin')) return no('PIN 을 누른 길 — 새 DB 에 넣을 시험용 PIN 이 없음');
      const { phone, gap } = phoneFor({ replay: meta.replay, steps, customer });
      if (gap) return no(gap);
      // 찾기 칸에 무엇을 쳤든 시험 손님의 번호 끝자리로 찾는다.
      const asked = steps.map((s) => (s.lookup ? { ...s, value: HIDDEN.repeat(phone.length) } : s));
      // 정답 값이 하나도 없는 정답지는 초록이 아무 뜻이 없다 — 짝을 채우기 전에 센다.
      if (countExpected(expected) === 0) return no('확인하는 값이 하나도 없음 — 초록이 아무 뜻이 없음');
      const full = addAlsoSee(expected, pairs);
      const { text, counts } = buildCheckedScript({ walked: meta.step_count, pathId: id, approvedAt: meta.approved_at, steps: asked, expected: full, replay: meta.replay });
      const last = full.steps.filter((s) => s.n === steps.length).flatMap((s) => s.values);
      const stay = stays.filter((t) => last.some((v) => v.app === t.app && v.testid === t.testid && v.visible !== false && v.assert_type !== 'absent'));
      const spec = adaptScript(text, asked, { clean, row, stay });
      const broken = checkSaved({ walked: meta.step_count, steps: asked, expected: full, spec }).filter((p) => !/^정답 값/.test(p));
      if (broken.length) return no('대본이 걸은 것과 다름: ' + broken.join(' · '));
      return [{ id, name, hint, state: 'ready', ...counts, spec, env: phone ? { SIM_REPLAY_PHONE: phone } : {}, data: meta.replay.seed.data_sha256 }];
    } catch (e) {
      return no('기록을 읽거나 대본으로 바꿀 수 없음 — ' + e.message);
    }
  });
}
