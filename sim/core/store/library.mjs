// 채널 저장소 — 경로 목록: 상태 계산 · 찾을 글 · 지우기 (D7a) · 고치기 · 빼기 · 바뀐 기록 · 마지막 실행 (D7b). 쓰는 법 = plans/sim-flow2-contract.md 4절
//
// 지우기 = 지금 파일만 치운다. 채널의 옛 커밋은 그대로 둔다 (Kyu 12-13 17:28).
//   오답지 → 그 경로의 말풍선도 같이 (다른 경로가 쓰는 말풍선은 남는다)
//   정답지 → 경로만. 말풍선은 따로 보낸 부탁이라 남는다
//   오케가 이미 손댄 것(고치는 중 · 확인해줘)이면 cancels/<번호>.json 에 "취소됨"을 남긴다:
//     { id, kind: 'case'|'path'|'bubble', at, was: 'fixing'|'check', bubbles: ['BB-…'] }
//
// 정답 값 고치기 · 빼기 = expected.json 을 다음 판으로 바꾸고 옛 판은 expected.v<n>.json 으로 남긴다.
//   바뀐 기록은 approvals.jsonl 에 한 줄씩 쌓는다 — expected.json 은 다시 승인하면 통째로 바뀐다.
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildCheckedScript, countExpected } from '../../../scripts/sim-trace-to-playwright.mjs';
import { hasPhone, HIDDEN } from '../replay/material.mjs';
import { addAlsoSee } from '../replay/select.mjs';
import { changeChannel, channelFile, channelRel, checkAcks, listBubbles, listPaths, loadPathRecord, readJson } from './channel.mjs';
import { CONDITION_WHAT } from './condition-labels.mjs';

const ID = /^(?!_test$)[\w-]{1,80}$/;
export const GONE = { path: '이미 지워진 경로예요', bubble: '이미 지워진 말풍선이에요' };
const KINDS = { case: { top: 'fails', file: 'case.json' }, path: { top: 'paths', file: 'path.json' } };
const names = (abs) => (fs.existsSync(abs) ? fs.readdirSync(abs) : []);
const write = (abs, data) => { fs.mkdirSync(path.dirname(abs), { recursive: true }); fs.writeFileSync(abs, JSON.stringify(data, null, 2)); };
const bubbleIds = (kind, meta) => (kind === 'case' ? (meta.bubbles ?? []).map((b) => b.id) : meta.bubble_ids ?? []).filter(Boolean);

/** 말풍선 하나의 상태 — 저장하지 않고 파일이 있는지로 계산한다 (약속 5절). */
function bubbleState(id) {
  if (!ID.test(id)) return 'sent';
  const last = Math.max(0, ...names(channelFile('replies', id)).map((f) => Number(/^(\d+)\.json$/.exec(f)?.[1] ?? 0)));
  if (last) {
    const verdict = readJson(channelFile('verdicts', `${id}-${last}.json`));
    if (!verdict) return 'check';
    if (!verdict.ok) return 'fixing';
    // ✓ 를 받은 뒤 고쳐서 다시 보낸 말풍선은 해결된 것이 아니다 — 새 판을 오케가 받았는지부터 다시 센다.
    if (!(Date.parse(latestRevision(id)?.edited_at) > Date.parse(verdict.at))) return 'solved';
  }
  return checkAcks([id]).acked.length ? 'fixing' : 'sent';
}

const revisionsOf = (id) => names(channelFile('bubbles')).filter((f) => f === id + '.json' || (f.startsWith(id + '.v') && /^\d+\.json$/.test(f.slice(id.length + 2))));
const latestRevision = (id) => revisionsOf(id).map((f) => readJson(channelFile('bubbles', f))).filter(Boolean)
  .reduce((a, b) => ((b.revision ?? 1) > (a?.revision ?? 0) ? b : a), null);

// 경로의 상태 = Kyu 가 할 일이 있는 것 먼저. 해결됨은 말풍선이 모두 해결됐을 때만.
function rowState(ids, saved) {
  const states = ids.map(bubbleState);
  return ['check', 'fixing', 'sent', 'solved'].find((s) => states.includes(s)) ?? saved;
}

function buttonLabels(kind, id) {
  try {
    const steps = fs.readFileSync(channelFile(KINDS[kind].top, id, 'trace.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
    return steps.filter((s) => !s.private).map((s) => s.label); // 가린 자리(번호 · PIN)는 찾을 글이 아니다
  } catch { return []; }
}

/** 목록 + 실제 상태 + 틀림 수 + 찾을 글(말풍선 · 버튼). */
export function listLibrary() {
  const { approved, failed } = listPaths();
  const all = new Map(listBubbles(Infinity).map((b) => [b.id, b]));
  const runs = lastRuns(), uses = new Map();
  for (const r of records()) for (const id of new Set(bubbleIds(r.kind, r.meta))) uses.set(id, (uses.get(id) ?? 0) + 1);
  const more = (row) => {
    const meta = readJson(channelFile(KINDS[row.kind].top, row.id, KINDS[row.kind].file)) ?? {};
    const ids = bubbleIds(row.kind, meta);
    const bubbles = row.kind === 'case' ? meta.bubbles ?? [] : ids.map((id) => all.get(id)).filter(Boolean);
    return {
      ...row,
      ...(row.state === 'approved' || row.state === 'solved' ? {} : { state: rowState(ids, row.state) }),
      wrong: bubbles.filter((b) => (b.kind ?? 'wrong') === 'wrong').length,
      shared: Object.fromEntries(ids.filter((id) => uses.get(id) > 1).map((id) => [id, uses.get(id) - 1])), // 다른 경로 몇 개가 같이 쓰나
      ...(row.state === 'approved' ? testState(row, runs) : {}),
      words: [...new Set([...bubbles.flatMap((b) => [b.text, b.expected, b.where]), ...buttonLabels(row.kind, row.id)].filter(Boolean))].join('\n'),
    };
  };
  return { approved: withApart(approved.map(more)), failed: failed.map(more) };
}

// 따로 올라간 정답지 (promote.mjs): 순서만 같고 조건이 달라 `<길 번호>-c<조건 8자>` 에 올라가고,
// 이름 끝에 " · <무엇>: <값>" 으로 다른 점이 붙는다. 목록에서 원래 것과 구분되게 그 차이를 따로 내준다.
//   apart = { of: 원래 길 번호, diffs: ['<무엇>: <값>', …] } · same_order = 이 정답지와 순서만 같은 따로 올라간 정답지 수
// 이름에 차이가 안 적힌 옛 기록은 건드리지 않는다.
// <무엇> 은 promote.mjs 가 쓰는 이름표만 차이의 시작으로 본다 — 친 값 안에 " · " 나 ": " 가 있어도 그 값은 앞 차이에 이어 붙는다.
// 빈 값(`3단계에 친 값: `)은 버리지 않고 "(빈 값)" · 공백만 친 값은 "(공백만 N칸)" 으로 보인다 — 둘은 다른 조건이라 다르게 보여야 한다.
// 이름표 글자 = condition-labels.mjs (promote.mjs 와 같은 것).
export const APART_WHAT = CONDITION_WHAT;
const APART_ID = /^([\w-]+)-c[0-9a-f]{8}$/;
const DIFF_START = new RegExp(`^(${APART_WHAT.map((w) => w.replace('N', '\\d+')).join('|')}):(?: |$)`);
export const EMPTY_VALUE = '(빈 값)';
export const SPACES_VALUE = (n) => `(공백만 ${n}칸)`;
// 이름에서 읽은 값 → 보일 글. promote.mjs 는 "<무엇>: <값>" 으로 쓰므로 ': ' 뒤가 그대로 값이다.
const shown = (is) => (is === '' ? EMPTY_VALUE : is.trim() ? is : SPACES_VALUE(is.length));
export function apartOf(row) {
  const of = APART_ID.exec(row.id)?.[1];
  if (!of) return null;
  const diffs = []; // [무엇, 값]
  for (const part of String(row.name ?? '').split(' · ').slice(1)) {
    const start = DIFF_START.exec(part);
    if (start) diffs.push([start[1], part.slice(start[0].length)]);
    else if (diffs.length) diffs[diffs.length - 1][1] += ' · ' + part;
  }
  return diffs.length ? { of, diffs: diffs.map(([what, is]) => `${what}: ${shown(is)}`) } : null;
}
function withApart(rows) {
  const marked = rows.map((row) => { const apart = apartOf(row); return apart ? { ...row, apart } : row; });
  const count = new Map();
  for (const r of marked) if (r.apart) count.set(r.apart.of, (count.get(r.apart.of) ?? 0) + 1);
  return marked.map((r) => (count.has(r.id) ? { ...r, same_order: count.get(r.id) } : r));
}

// 정답지 · 오답지의 모든 기록 (목록에 안 보이는 것은 없다).
const records = () => Object.entries(KINDS).flatMap(([kind, { top, file }]) => names(channelFile(top)).filter((id) => ID.test(id))
  .map((id) => ({ kind, id, meta: readJson(channelFile(top, id, file)) })).filter((r) => r.meta));

// 말풍선 하나에 딸린 자리 전부 — 모든 판 · 첨부 · 오케의 답 · Kyu 의 답 · 제안.
function bubblePlaces(id) {
  return [
    ...revisionsOf(id).map((f) => ['bubbles', f]),
    ...names(channelFile('verdicts')).filter((f) => f.startsWith(id + '-') && /^\d+\.json$/.test(f.slice(id.length + 1))).map((f) => ['verdicts', f]),
    ['bubbles', 'files', id], ['replies', id], ['proposals', id], ['picks', id + '.json'],
  ].filter((p) => fs.existsSync(channelFile(...p)));
}
function remove(places) {
  for (const p of places) fs.rmSync(channelFile(...p), { recursive: true, force: true });
  return places.map((p) => channelRel(...p));
}
function cancelled(id, kind, was, bubbles) {
  if (was !== 'fixing' && was !== 'check') return [];
  write(channelFile('cancels', id + '.json'), { id, kind, at: new Date().toISOString(), was, bubbles });
  return [channelRel('cancels', id + '.json')];
}

/** 경로 하나를 지운다. @returns {Promise<{ok:boolean, pushed:boolean, error?:string}>} */
export function deletePath(kind, id) {
  if (!KINDS[kind] || !ID.test(id)) return Promise.resolve({ ok: false, pushed: false, error: '없는 경로예요' });
  return changeChannel(`delete: ${kind} ${id}`, () => {
    const all = records();
    const rec = all.find((r) => r.kind === kind && r.id === id);
    if (!rec) return { refuse: GONE.path };
    const place = [KINDS[kind].top, id];
    if (kind === 'path' && rec.meta.status !== 'failed') return remove([place]);
    const ids = bubbleIds(kind, rec.meta).filter((b) => ID.test(b));
    const kept = new Set(all.filter((r) => r !== rec).flatMap((r) => bubbleIds(r.kind, r.meta)));
    const saved = rec.meta.state ?? rec.meta.fail_state ?? 'sent';
    const touched = cancelled(id, kind, saved === 'solved' ? saved : rowState(ids, saved), ids);
    return [...touched, ...remove([place, ...ids.filter((b) => !kept.has(b)).flatMap(bubblePlaces)])];
  });
}

/** 지금은 없는 번호가 예전에 있었으면 지운 때, 처음부터 없었으면 null. 못 읽으면 던진다. */
export function deletedAt(id) {
  if (!ID.test(id)) return Promise.resolve(null);
  const files = Object.values(KINDS).map(({ top, file }) => channelRel(top, id, file));
  return new Promise((resolve, reject) => {
    execFile('git', ['log', '-1', '--diff-filter=D', '--format=%cI', 'HEAD', '--', ...files], { cwd: path.dirname(channelFile('.git')) }, (err, out) => (err ? reject(err) : resolve(out.trim() || null)));
  });
}

/** 말풍선 하나를 지운다 — 그 말풍선을 담은 모든 경로에서도 빠진다. */
export function deleteBubble(id) {
  if (!/^BB-[\w-]{1,77}$/.test(id)) return Promise.resolve({ ok: false, pushed: false, error: '없는 말풍선이에요' });
  return changeChannel(`delete: bubble ${id}`, () => {
    const holders = records().filter((r) => bubbleIds(r.kind, r.meta).includes(id));
    // 케이스가 들고 있는 단계 사진(channel.mjs copyPhoto)도 같이
    const photos = holders.filter((r) => r.kind === 'case').map((r) => ['fails', r.id, id + '.webp']).filter((p) => fs.existsSync(channelFile(...p)));
    const places = [...bubblePlaces(id), ...photos];
    if (!holders.length && !places.length) return { refuse: GONE.bubble };
    const touched = cancelled(id, 'bubble', bubbleState(id), [id]);
    for (const { kind, id: rec, meta } of holders) {
      const { top, file } = KINDS[kind];
      write(channelFile(top, rec, file), kind === 'case'
        ? { ...meta, bubbles: meta.bubbles.filter((b) => b.id !== id) }
        : { ...meta, bubble_ids: meta.bubble_ids.filter((b) => b !== id) });
      touched.push(channelRel(top, rec, file));
    }
    return [...touched, ...remove(places)];
  });
}

// ─────────────────── D7b: 정답 값 · 바뀐 기록 · 마지막 실행 ───────────────────
const hidden = (v) => v.visible === false || v.assert_type === 'absent';
const editable = (v) => !hidden(v) && ['exact', 'numeric_fuzzy', 'regex'].includes(v.assert_type);
const valueKey = (v) => JSON.stringify([v.app, v.testid, v.key, v.assert_type, hidden(v), v.expected]);

// 잘못 친 금액 — 검사는 글자 속 마지막 금액만 보므로 "35rb" 는 35, "Rp 35.00" 은 Rp 35 로 견주게 된다. 저장하기 전에 막는다.
const AMOUNT = /\d(?:[\d.,]*\d)?/g;
function amountTypo(text, old) {
  const last = (t) => { const m = [...t.matchAll(AMOUNT)].at(-1); return m && { num: m[0], unit: /^\s*\p{L}/u.test(t.slice(m.index + m[0].length)), cents: /([.,])\d{1,2}$/.exec(m[0])?.[1] }; };
  const now = last(text), was = last(old);
  if (!now) return true;
  const grouped = /^(?:\d+|\d{1,3}(?:\.\d{3})+|\d{1,3}(?:,\d{3})+)(?:[.,]\d{1,2})?$/.test(now.num);
  return !grouped || (now.unit && !was?.unit) || (!!now.cents && now.cents !== was?.cents);
}

/** 정답 값 표 — 이어진 단계에서 같은 값은 한 줄 (3~16 합계). at = 원래 자리들 [단계 칸, 값 칸]. */
export function valueRows(expected) {
  const rows = [], open = new Map();
  const steps = (expected?.steps ?? []).map((s, i) => ({ s, i })).sort((a, b) => a.s.n - b.s.n);
  for (const { s, i } of steps) {
    (s.values ?? []).forEach((v, j) => {
      const key = valueKey(v), last = open.get(key);
      if (last && s.n - last.to <= 1) { last.to = s.n; last.at.push([i, j]); return; }
      const row = { from: s.n, to: s.n, app: v.app, testid: v.testid, label: v.label_ko ?? v.testid, value: hidden(v) ? '' : v.expected ?? '', check: hidden(v) ? 'absent' : v.assert_type, editable: editable(v), at: [[i, j]] };
      open.set(key, row);
      rows.push(row);
    });
  }
  (expected?.absent_asserts ?? []).forEach((a, i) => (a.targets ?? []).forEach((t, j) => {
    rows.push({ from: null, to: null, app: t.app, testid: t.testid, label: t.label_ko ?? t.name ?? t.testid, value: '', check: 'absent', editable: false, absent: [i, j] });
  }));
  return rows;
}

const historyOf = (id) => {
  let lines = [];
  try { lines = fs.readFileSync(channelFile('paths', id, 'approvals.jsonl'), 'utf8').split('\n').filter(Boolean); } catch { return []; }
  return lines.flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } }).filter((e) => e.at && e.kind !== 'script_rebuilt')
    .map((e) => (e.type === 'expected_edit' ? e : e.type === 'expected_bump' ? { type: 'bump', at: e.at, from: e.from, to: e.to } : { type: 'approved', at: e.at }));
};

/** 정답지의 정답 값 표 + 바뀐 기록. */
export function pathAnswers(id) {
  const expected = ID.test(id) ? readJson(channelFile('paths', id, 'expected.json')) : null;
  return {
    version: expected?.version ?? 1, void: !!expected?.void,
    values: valueRows(expected).map(({ at, absent, ...row }) => row),
    history: ID.test(id) ? historyOf(id).reverse() : [],
  };
}

/**
 * 정답 값 한 줄을 고치거나(value) 뺀다(value 없음). 걸은 단계는 그대로 · 대본은 새 값으로 다시 만든다.
 * version · was = 화면이 보고 있던 판과 값 — 그 사이 바뀌었으면 거절한다.
 * @param {{ id:string, version:number, row:number, was:string, value?:string, pairs?:object[], port?:number }} opts  pairs = 재생기가 저절로 채우는 짝(also_see)
 */
export function changeAnswer({ id, version, row: index, was, value, pairs = [], port }) {
  const no = (error) => Promise.resolve({ ok: false, pushed: false, error });
  const edit = value !== undefined;
  const text = String(value ?? '').trim();
  if (!ID.test(id)) return no(GONE.path);
  if (edit && !text) return no('값을 적어 주세요 — 검사에서 빼려면 [빼기]를 눌러 주세요');
  if (text.length > 200) return no('값이 너무 길어요 (200자까지)');
  if (hasPhone(text) || (text.includes(HIDDEN) && text !== was)) return no('전화번호는 정답 값으로 남길 수 없어요');
  return changeChannel(`expected: ${id} ${edit ? 'edit' : 'remove'}`, () => {
    const rec = loadPathRecord('path', id), file = (f) => channelFile('paths', id, f);
    const old = readJson(file('expected.json'));
    if (!rec || !old) return { refuse: GONE.path };
    if (rec.meta.status === 'failed' || old.void) return { refuse: '지금은 정답지가 아니에요 — 다시 걷고 승인해 주세요' };
    const from = old.version ?? 1, row = valueRows(old)[index];
    if (from !== version || !row || row.value !== was) return { refuse: '그 사이 정답이 바뀌었어요 — 다시 보고 눌러 주세요' };
    if (edit && !row.editable) return { refuse: '보이는지만 보는 항목이라 고칠 값이 없어요' };
    if (edit && text === row.value) return { refuse: '바뀐 것이 없어요' };

    const isAmount = (row.at ?? []).some(([i, j]) => old.steps[i].values[j].assert_type === 'exact' && old.steps[i].values[j].value_type === 'amount');
    if (edit && isAmount && amountTypo(text, row.value)) return { refuse: `금액으로 읽을 수 없어요 — 지금 값 "${row.value}" 와 같은 꼴로 적어 주세요` };

    const next = structuredClone(old);
    const picked = new Set((row.at ?? []).map(String));
    next.steps = (next.steps ?? []).map((s, i) => ({ ...s, values: (s.values ?? []).flatMap((v, j) => (!picked.has(String([i, j])) ? [v] : edit ? [{ ...v, expected: text }] : [])) }));
    if (row.absent) next.absent_asserts[row.absent[0]].targets.splice(row.absent[1], 1);
    if (countExpected(next) === 0) return { refuse: '마지막 남은 값이라 뺄 수 없어요 — 확인할 것이 없는 정답지가 돼요. 필요 없으면 경로를 지워 주세요' };
    if (!edit) {
      const back = addAlsoSee(next, pairs, rec.trace).steps.some((s) => s.n >= row.from && s.n <= row.to && s.values.some((v) => v.app === row.app && v.testid === row.testid));
      const pair = back && pairs.find((p) => p.see.app === row.app && p.see.testid === row.testid);
      if (pair) return { refuse: `'${valueRows(old).find((r) => r.app === pair.with.app && r.testid === pair.with.testid)?.label ?? pair.with.testid}' 값과 늘 같이 보는 항목이에요 — 그 값을 먼저 빼 주세요` };
    }
    next.version = from + 1;
    const at = new Date().toISOString();
    let script;
    try {
      script = buildCheckedScript({ pathId: id, approvedAt: rec.meta.approved_at, steps: rec.trace, expected: next, replay: rec.meta.replay, port });
    } catch (e) { return { refuse: '이 값으로는 검사를 만들 수 없어 저장하지 않았어요 — ' + e.message }; }

    let kept = `expected.v${from}.json`;
    for (let i = 1; fs.existsSync(file(kept)); i++) kept = `expected.v${from}-${i}.json`;
    fs.copyFileSync(file('expected.json'), file(kept));
    write(file('expected.json'), next);
    fs.writeFileSync(file('spec.mjs'), script.text);
    fs.appendFileSync(file('approvals.jsonl'), JSON.stringify({
      type: 'expected_edit', at, from, to: next.version, what: edit ? 'edit' : 'remove', kept,
      steps: row.from === null ? null : [row.from, row.to], app: row.app, label: row.label, check: row.check, was: row.value, now: edit ? text : null,
    }) + '\n');
    return [channelRel('paths', id)];
  });
}

// ── 오답지 말풍선 고치기: 같은 번호의 새 판을 남긴다(옛 판은 그대로). 이 말풍선을 담은 케이스에도 새 글이 들어간다 — 재생기는 케이스를 읽는다.
const KIND_IDS = ['wrong', 'change'];
export function editBubble({ id, text, expected, kind, revision }) {
  const no = (error) => Promise.resolve({ ok: false, pushed: false, error });
  const words = String(text ?? '').trim(), want = String(expected ?? '').trim() || null;
  if (!/^BB-[\w-]{1,77}$/.test(id)) return no(GONE.bubble);
  if (!KIND_IDS.includes(kind)) return no('모르는 종류예요');
  if (!words && !want) return no('무엇이 이상한지나 나와야 하는 값을 적어 주세요');
  return changeChannel(`bubble: ${id} edit`, () => {
    const old = latestRevision(id);
    if (!old) return { refuse: GONE.bubble };
    const from = old.revision ?? 1;
    if (from !== revision) return { refuse: '그 사이 말풍선이 바뀌었어요 — 다시 보고 눌러 주세요' };
    const next = { text: words, expected: want, kind };
    if (words === (old.text ?? '') && want === (old.expected ?? null) && kind === (old.kind ?? 'wrong')) return { refuse: '바뀐 것이 없어요' };
    const file = `${id}.v${from + 1}.json`;
    write(channelFile('bubbles', file), { ...old, ...next, revision: from + 1, edited_at: new Date().toISOString() });
    const touched = [channelRel('bubbles', file)];
    for (const r of records().filter((x) => x.kind === 'case' && bubbleIds('case', x.meta).includes(id))) {
      write(channelFile('fails', r.id, 'case.json'), { ...r.meta, bubbles: r.meta.bubbles.map((b) => (b.id === id ? { ...b, ...next } : b)) });
      touched.push(channelRel('fails', r.id, 'case.json'));
    }
    return touched;
  });
}

/** 말풍선마다 지금 판 번호와 지난 판들 (새것부터). */
export const bubbleHistory = (ids) => Object.fromEntries(ids.filter((id) => ID.test(id)).map((id) => {
  const all = revisionsOf(id).map((f) => readJson(channelFile('bubbles', f))).filter(Boolean).sort((a, b) => (b.revision ?? 1) - (a.revision ?? 1));
  return [id, all.map((b) => ({ revision: b.revision ?? 1, at: b.edited_at ?? b.at, text: b.text ?? '', expected: b.expected ?? null, kind: b.kind ?? 'wrong' }))];
}).filter(([, all]) => all.length));

// 무인 재생 결과 (replay/run.mjs 가 남긴 result.json) 를 읽기만 한다. --out 으로 따로 남긴 것과 일부러 망가뜨린 것은 시험이라 세지 않는다.
const RUN_DIR = /^\d{4}-\d\d-\d\dT[\d-]+Z$/, RUNS_TO_READ = 50;
export function lastRuns(dir = process.env.SIM_REPLAY_DIR ?? path.join(os.homedir(), '.hub-runner/sim-replay')) {
  const out = new Map();
  for (const name of names(dir).filter((n) => RUN_DIR.test(n)).sort().reverse().slice(0, RUNS_TO_READ)) {
    const run = readJson(path.join(dir, name, 'result.json'));
    if (!run || run.broken || !Array.isArray(run.rows)) continue;
    // 끝난 시각에서 걸린 시간을 뺀 것 = 정답지를 읽어 간 때
    const took = (run.boot_ms ?? 0) + run.rows.reduce((sum, r) => sum + (r.total_ms ?? 0), 0);
    for (const r of run.rows) {
      if (out.has(r.id)) continue;
      const result = r.color === 'green' ? 'pass' : r.color === 'red' ? 'fail' : null;
      if (result) out.set(r.id, { result, at: run.at, began: Date.parse(run.at) - took, fail: result === 'fail' ? { at: r.at, want: r.want, got: r.got } : null });
    }
  }
  return out;
}
// 재생기는 금액 · 숫자를 정규식으로 견주고 그 식을 "기대 값"으로 남긴다 — 사람에게는 그때 정답지에 적혀 있던 값을 보인다.
function wantedText(id, { at, want }, began) {
  if (!String(want ?? '').startsWith('/')) return want;
  const [, n, app, testid] = /^(\d+)단계 · (\S+) (\S+)$/.exec(at ?? '') ?? [];
  if (!n) return null;
  const after = historyOf(id).find((e) => Date.parse(e.at) > began); // 그 실행 뒤 처음 바뀐 것이 고치기면 그때의 판을 들고 있다 · 다시 승인이면 모른다
  if (after && after.type !== 'expected_edit') return null;
  const rows = valueRows(readJson(channelFile('paths', id, after?.kept ?? 'expected.json'))).filter((v) => v.app === app && v.testid === testid && v.value && v.from <= +n);
  return rows.filter((v) => v.to >= +n).at(-1)?.value ?? rows.at(-1)?.value ?? null; // 앞 단계 값을 누르기 직전에 다시 보다 틀리면 앞 단계의 값이다
}
const failWhy = (id, run) => {
  const want = wantedText(id, run.fail, run.began);
  return [run.fail.at, want && `정답 ${want}`, run.fail.got && `나온 값 ${run.fail.got}`].filter(Boolean).join(' · ');
};
function testState(row, runs) {
  const expected = readJson(channelFile('paths', row.id, 'expected.json'));
  const tested = !!expected && !expected.void && !row.replay_gaps?.length && countExpected(expected) > 0;
  const values = expected?.void ? null : valueRows(expected).length; // 0 = 확인할 값 없음 · null = 무효로 표시된 정답지
  const run = runs.get(row.id);
  if (!run) return { tested, values, last_run: null };
  const changed = Math.max(0, ...historyOf(row.id).map((e) => Date.parse(e.at) || 0));
  return { tested, values, last_run: { result: run.result, at: run.at, why: run.fail && failWhy(row.id, run), before_change: run.began < changed } };
}
