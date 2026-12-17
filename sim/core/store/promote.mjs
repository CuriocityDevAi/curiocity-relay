// 채널 저장소 — ✓ 받은 실패 케이스를 정답지로 올리기 · 되돌리기 (D6). 쓰는 법 = plans/sim-flow2-contract.md 4절
//
// ✓ 한 번 = 커밋 1개: verdicts/<BB>-<n>.json + paths/<길>/ (1차 [승인]이 남기는 것과 같은 다섯 파일).
//   정답 값 = 기계가 고친 뒤 화면에서 읽은 값(답의 seen). 짚은 자리 · 그 단계에만 붙인다.
//   길 번호는 걸은 순서에서 정해진다(walkPathId). 같은 순서이고 조건(손님 · 시작 상태 · 친 값 · 고른 손님)도 같을 때만 같은 길이다 —
//   이미 있으면 그 정답지에 값을 더하고 옛 판은 남긴다. 순서만 같고 조건이 다르면 그 정답지는 건드리지 않고 `<길 번호>-c<조건>` 에 따로 올린다.
//   path.json 의 promoted[] = 누가 · 언제 · 어느 답을 보고 올렸는지.
// 되돌리기 = 지우지 않는다. 새로 만든 정답지는 status 'withdrawn' + 정답 void, 이미 있던 정답지는 옛 판의 값으로 다음 판을 만든다.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { buildCheckedScript, walkPathId } from '../../../scripts/sim-trace-to-playwright.mjs';
import { compareAmount, wantedAmount } from '../replay/fail-case.mjs';
import { hasPhone, hidePhones, replayGaps } from '../replay/material.mjs';
import { changeChannel, channelFile, channelRel, loadPathRecord, readJson } from './channel.mjs';
import { GUEST, START, WHAT } from './condition-labels.mjs';
import { judgedOf } from './judged.mjs';
import { repliesOf, saveVerdict } from './replies.mjs';

const ID = /^(?!_test$)[\w-]{1,80}$/;
const BY = 'kyu'; // 설계심에서 답하는 사람은 한 명이다 — 로그인이 없어 따로 알 길은 없다
const at = (id, f) => channelFile('paths', id, f);
const write = (abs, data) => { fs.mkdirSync(path.dirname(abs), { recursive: true }); fs.writeFileSync(abs, JSON.stringify(data, null, 2)); };
const log = (id, entry) => fs.appendFileSync(at(id, 'approvals.jsonl'), JSON.stringify(entry) + '\n');
const isTool = (bubble) => readJson(channelFile('bubbles', bubble + '.json'))?.kind === 'tool';

// ✓ 를 누를 때: 고쳐짐이면 바로 · 안 고쳐짐(빨강)은 거절 · 나머지는 까닭을 보이고 한 번 더 묻는다.
const ASK = {
  not_reproduced: '고치기 전 코드에서도 맞게 나와서 고쳐졌다고 볼 수 없어요',
  human: '기계가 확인하지 못했어요',
  none: '고치기 전과 견주지 않아서 고쳐서 맞아졌는지 몰라요',
};
/** ✓ 를 누를 수 있나 → null | { refuse } | { ask }. 판정 = judged.mjs */
export function gateOf(reply) {
  const judged = judgedOf(reply);
  if (judged === 'not_fixed') return { refuse: '다시 걸었을 때 빨강이라 ✓ 로 남길 수 없어요' };
  return ASK[judged] ? { ask: ASK[judged] + ' — 그래도 ✓ 로 남기려면 한 번 더 눌러 주세요' } : null;
}

// 정답 값 하나. 값이 여러 조각으로 읽혔으면(' / ') 정답 금액이 든 조각.
function valueOf(b, reply) {
  const [t, ...more] = b.targets ?? [], want = wantedAmount(b.expected), seen = String(reply.seen ?? '');
  const same = (text) => compareAmount(want, [text]).verdict === 'same';
  if (!want || more.length || !t?.app || !t.testid || b.step !== reply.step) return null;
  const part = same(seen) && (seen.split(' / ').find(same) ?? seen);
  // 금액 뒤에 다른 숫자가 있으면("IDR 18,000 Qty 2") 대본이 뒤의 것을 견주므로 금액까지만 남긴다
  const cut = part && [...part.matchAll(/\d(?:[\d.,]*\d)?/g)].map((m) => m.index + m[0].length).find((end) => same(part.slice(0, end)));
  const text = part && (/\d/.test(part.slice(cut)) ? part.slice(0, cut) : part);
  return text ? { n: b.step, value: { key: t.testid, testid: t.testid, app: t.app, label_ko: hidePhones(b.where || t.label || t.testid), assert_type: 'exact', value_type: 'amount', expected: text, visible: true }, now: b.now } : null;
}

// 짚은 단계 · 짚은 자리의 값 하나만 새 값으로 바꾼다 (없으면 더한다). 같은 글자가 다른 단계에 있어도 거기서는 맞는 값일 수 있어 건드리지 않는다.
// 같은 자리에 정답이 여러 줄이면 "틀렸다고 한 값"인 줄. 어느 줄인지 모르면 null.
const spot = (value) => (v) => v.app === value.app && v.testid === value.testid && v.visible !== false && v.assert_type !== 'absent';
const sameAmount = (text, v) => { const want = wantedAmount(text); return !!want && compareAmount(want, [v.expected]).verdict === 'same'; };
function addValue(steps, { n, value, now }) {
  const step = steps.find((s) => s.n === n), here = (step?.values ?? []).filter(spot(value));
  if (here.some((v) => v.assert_type === 'exact' && sameAmount(value.expected, v))) return steps; // 이미 맞는 값이다
  const old = here.length > 1 ? here.find((v) => sameAmount(now, v)) : here[0];
  if (here.length && !old) return null;
  const { assert_type, value_type, expected } = value;
  const values = old ? step.values.map((v) => (v === old ? { ...v, assert_type, value_type, expected } : v)) : [...(step?.values ?? []), value];
  return step ? steps.map((s) => (s === step ? { ...s, values } : s)) : [...steps, { n, values }].sort((a, b) => a.n - b.n);
}
// 짚은 단계 바로 뒤로 끊기지 않고 "틀렸다고 한 값"이 남아 있는 단계들. 바꾸지 않고 알리기만 한다 — 다시 걸으면 여기서 빨강일 수 있다.
function oldAfter(steps, { n, value, now }) {
  const left = [];
  for (let at = n + 1; steps.find((s) => s.n === at)?.values?.some((v) => spot(value)(v) && sameAmount(now, v)); at++) left.push(at);
  return left;
}

// ── 같은 길인가 ── 누른 순서가 같아도 아래가 하나라도 다르면 화면의 값이 다를 수 있어 다른 길이다.
// 시드의 지문은 보지 않는다 — 재생기는 언제나 지금 시드로 걷고, 다르면 표에 적는다.
// 이름표(<무엇>) 글자 = condition-labels.mjs (경로 목록 library.mjs 와 같이 쓴다).
const flat = (v) => (v && typeof v === 'object' ? Object.keys(v).sort().map((k) => `${k} ${flat(v[k])}`).join(', ') : String(v ?? '모름'));
/** 이 길의 조건들 → [{ key, what, is }]. 지문 = key · is (what 은 이름에만). 시험용으로 내보낸다. */
export function conditionsOf(replay, steps) {
  const { customer, start, seed } = replay ?? {};
  return [
    { key: 'guest', what: WHAT.guest, is: GUEST[customer?.state] ?? '모름' },
    ...Object.entries(START).map(([k, what]) => ({ key: k, what, is: flat(start?.[k]) })),
    { key: 'db', what: WHAT.db, is: seed ? (seed.dev_db_copy ? '개발 DB 복사본' : '시드') : '모름' },
    ...steps.filter((s) => s.kind === 'input').map((s) => ({ key: `typed${s.n}`, what: WHAT.typed(s.n), is: s.private ? '가린 값' : String(s.value ?? '') })), // 가린 칸은 무엇을 쳤는지 모른다
    ...steps.filter((s) => s.pick).map((s) => ({ key: `pick${s.n}`, what: WHAT.pick(s.n), is: String(s.label ?? '') })),
  ];
}
// 다른 조건들 → [{ what, was, is }]. 순서가 같은 두 길이라 단계 번호는 서로 맞는다.
function differs(old, now) {
  const a = new Map(old.map((c) => [c.key, c])), b = new Map(now.map((c) => [c.key, c]));
  return [...new Set([...a.keys(), ...b.keys()])].map((k) => ({ what: (b.get(k) ?? a.get(k)).what, was: a.get(k)?.is ?? '없음', is: b.get(k)?.is ?? '없음' })).filter((d) => d.was !== d.is);
}
/** 이 길을 올릴 자리 → { id, apart, beside }. apart = 순서만 같은 정답지와 다른 점들 (없으면 빈 배열) · beside = 그 정답지가 지금 살아 있다. */
function placeFor(steps, replay) {
  const walk = walkPathId(steps), mine = conditionsOf(replay, steps);
  const own = `${walk}-c${crypto.createHash('sha256').update(JSON.stringify(mine.map((c) => [c.key, c.is]))).digest('hex').slice(0, 8)}`;
  const live = (id) => readJson(at(id, 'path.json'))?.status === 'approved' && readJson(at(id, 'expected.json'))?.void !== true;
  const old = readJson(at(walk, 'path.json'));
  if (!old || old.status === 'failed') return { id: live(own) ? own : walk, apart: [] };
  const apart = old.replay ? differs(conditionsOf(old.replay, loadPathRecord('path', walk)?.trace ?? []), mine) : [{ what: WHAT.old, was: '안 적힌 옛 기록', is: '적혀 있음' }];
  return apart.length ? { id: own, apart, beside: live(walk) } : { id: walk, apart };
}

/** 지금 정답지로 살아 있는 답 → Map('<BB>-<n>' → 길 번호). */
export function promotedReplies() {
  const dir = channelFile('paths'), out = new Map();
  for (const id of fs.existsSync(dir) ? fs.readdirSync(dir).filter((x) => ID.test(x)) : []) {
    const meta = readJson(at(id, 'path.json'));
    if (meta?.status === 'approved') for (const r of (meta.promoted ?? []).flatMap((p) => p.replies)) out.set(`${r.bubble}-${r.n}`, id);
  }
  return out;
}

// 지난 정답을 expected.v<n>.json 으로 남긴다 → 그 파일 이름.
function keepExpected(id, old) {
  const from = old.version ?? 1;
  let kept = `expected.v${from}.json`;
  for (let i = 1; fs.existsSync(at(id, kept)); i++) kept = `expected.v${from}-${i}.json`;
  fs.copyFileSync(at(id, 'expected.json'), at(id, kept));
  return kept;
}
// 승인했다가 실패로 되돌린 옛 기록은 오답지로 옮겨 남긴다 (channel.mjs keepFailedPath 와 같은 자리 · 같은 모양).
function keepReverted(id, old) {
  const when = old.failed_at ?? old.approved_at, to = `${id}-${String(when ?? '').replace(/\D/g, '').slice(0, 14) || 'old'}`;
  if (!fs.existsSync(channelFile('fails', to))) {
    write(channelFile('fails', to, 'case.json'), { ...old, id: to, path_id: old.id, at: when, state: old.fail_state ?? 'sent', bubbles: loadPathRecord('path', id).bubbles });
    for (const f of ['trace.jsonl', 'expected.json']) if (fs.existsSync(at(id, f))) fs.copyFileSync(at(id, f), channelFile('fails', to, f));
  }
  return channelRel('fails', to);
}

/** 마지막 ✓ 를 받은 답(last)의 케이스를 올린다 → { touched, path_id } 또는 { why } (안 올린 이유). */
function promote(last, port) {
  const rec = ID.test(last.case_id ?? '') ? loadPathRecord('case', last.case_id) : null;
  if (rec?.meta.bubbles?.some((b) => b.kind === 'change')) return { why: '같은 경로에 "화면 바꾸기" 말풍선이 같이 있어서 기계가 이 길을 초록으로 확인할 수 없어요 — 다시 걸어서 틀린 곳만 실패로 저장하면 올릴 수 있어요' };
  if (last.color !== 'green') return { why: '기계가 초록으로 확인한 길이 아니에요' };
  if (!rec) return { why: '실패로 저장한 경로를 찾을 수 없어요' };
  const { meta, trace } = rec, at_ = new Date().toISOString();
  const bubbles = (meta.bubbles ?? []).filter((b) => b.kind !== 'tool');
  if (!bubbles.some((b) => b.id === last.bubble)) return { why: '실패로 저장한 경로에 이 말풍선이 없어요' };
  const seen = bubbles.map((b) => ({ b, reply: b.id === last.bubble ? last : repliesOf(b.id).at(-1) }));
  const left = seen.filter(({ b, reply }) => b.id !== last.bubble && !reply?.verdict?.ok).length;
  if (left) return { why: `같은 경로의 말풍선 ${left}개가 아직 남았어요 — 모두 ✓ 하면 올라가요` };
  if (seen.some(({ reply }) => reply.color !== 'green' || reply.case_id !== last.case_id)) return { why: '같은 경로의 다른 말풍선을 기계가 초록으로 확인하지 못했어요' };
  const values = seen.map(({ b, reply }) => valueOf(b, reply));
  if (values.includes(null)) return { why: '답이 온 뒤에 말풍선의 정답이 바뀌었거나, 값의 자리를 알 수 없어요' };
  const gaps = replayGaps({ replay: meta.replay, steps: trace });
  if (gaps.length) return { why: '다시 걸을 재료가 모자라요 — ' + gaps.join(' · ') };

  // 실패 케이스는 버튼 글자를 견주지 않고 걸었다(fail-case.mjs). 확인하지 않은 글자를 정답으로 삼지 않게 이름 칸으로 옮긴다.
  const steps = trace.map((s) => (s.testid ? { ...s, name: s.name ?? s.label ?? null, label: null } : s));
  const { id, apart, beside } = placeFor(steps, meta.replay), old = readJson(at(id, 'path.json')), prior = readJson(at(id, 'expected.json'));
  const merge = old?.status === 'approved' && !!prior && !prior.void;
  const sheet = values.reduce((all, v) => all && addValue(all, v), merge ? prior.steps ?? [] : []);
  if (!sheet) return { why: '정답지의 이 자리에 정답이 여러 개라 어느 것을 바꿀지 알 수 없어요 — 경로 목록에서 고쳐 주세요' };
  const old_after = [...new Set(values.flatMap((v) => oldAfter(sheet, v)))].sort((a, b) => a - b);
  const version = prior ? (prior.version ?? 1) + 1 : 1;
  const expected = {
    ...(merge ? prior : { path_id: id, app_id: meta.app ?? null, payment_mode: 'sandbox' }),
    version, locked_at: at_, steps: sheet,
  };
  const replies = seen.map(({ b, reply }) => ({ bubble: b.id, n: reply.n, step: reply.step, seen: reply.seen }));
  const code = last.code ?? null;
  const record = { case_id: meta.id, at: at_, by: BY, replies, code, version, prev: null, created: !merge };
  const walked = merge ? loadPathRecord('path', id).trace : steps;
  const pathJson = merge ? { ...old, promoted: [...(old.promoted ?? []), record] } : {
    id, model_path_id: meta.path_id ?? null, name: [meta.name ?? id, ...apart.map((d) => `${d.what}: ${d.is}`)].join(' · '), status: 'approved', approved_at: at_,
    version: code ?? meta.version ?? null, // 초록이 나온 코드 — 실패로 저장할 때의 코드가 아니다
    step_count: steps.length, replay: meta.replay, flow: meta.flow ?? null, bubble_ids: bubbles.map((b) => b.id), promoted: [record],
  };
  let script;
  try {
    script = buildCheckedScript({ walked: pathJson.step_count, pathId: id, approvedAt: pathJson.approved_at, steps: walked, expected, replay: pathJson.replay, port });
    if (hasPhone(JSON.stringify([walked, expected, pathJson.replay, pathJson.name]))) throw new Error('기록에 전화번호처럼 보이는 숫자가 남아 있음');
  } catch (e) { return { why: '검사 대본을 만들 수 없어요 — ' + e.message }; }

  const touched = [channelRel('paths', id)];
  if (old?.status === 'failed') touched.push(keepReverted(id, old));
  fs.mkdirSync(at(id, '.'), { recursive: true });
  if (prior) record.prev = keepExpected(id, prior);
  write(at(id, 'path.json'), pathJson);
  write(at(id, 'expected.json'), expected);
  fs.writeFileSync(at(id, 'spec.mjs'), script.text);
  if (!merge) fs.writeFileSync(at(id, 'trace.jsonl'), steps.map((s) => JSON.stringify(s) + '\n').join(''));
  log(id, merge ? { type: 'expected_bump', kind: 'promoted', at: at_, from: prior.version ?? 1, to: version, by: BY, case_id: meta.id, replies, code }
    : { at: at_, kind: 'final', by: BY, case_id: meta.id, replies, code });
  return { touched, path_id: id, ...(old_after.length ? { old_after } : {}), ...(beside && !merge ? { apart } : {}) };
}

/** ✓ — 남기고, 초록이면 정답지로 올린다. confirmed = "기계가 확인하지 못했다"를 보고도 누름. @returns {Promise<{ok, pushed, error?, ask?, path_id?, not_promoted?, old_after?, apart?}>} */
export async function approveReply({ bubble, n, text = null, confirmed = false, port }) {
  let up = {}, ask = false;
  const done = await saveVerdict({ bubble, n, ok: true, text, onOk: (last) => {
    if (isTool(bubble)) return {}; // 설계심 도구 문제는 제품 정답지에 넣지 않는다
    const gate = gateOf(last);
    if (gate?.refuse) return gate;
    if (gate?.ask && !confirmed) { ask = true; return { refuse: gate.ask }; }
    up = promote(last, port);
    return { touched: up.touched, more: { by: BY, ...(gate?.ask ? { confirmed: true } : {}), ...(up.why ? { not_promoted: up.why } : {}), ...(up.old_after ? { old_after: up.old_after } : {}), ...(up.apart ? { apart: up.apart } : {}) } };
  } });
  return { ...done, ...(ask ? { ask } : {}), ...(done.ok && up.path_id ? { path_id: up.path_id } : {}), ...(done.ok && up.why ? { not_promoted: up.why } : {}), ...(done.ok && up.old_after ? { old_after: up.old_after } : {}), ...(done.ok && up.apart ? { apart: up.apart } : {}) };
}

// 올린 것을 내린다 → { touched, path_id } 또는 { refuse }.
function withdraw(id, bubble, n, port) {
  const meta = readJson(at(id, 'path.json')), now = readJson(at(id, 'expected.json')), list = meta.promoted;
  const mine = list.findIndex((p) => p.replies.some((r) => r.bubble === bubble && r.n === n)), p = list[mine];
  if (mine !== list.length - 1) return { refuse: '이 ✓ 뒤에 다른 ✓ 가 같은 정답지에 값을 더했어요 — 뒤에 누른 ✓ 부터 되돌려 주세요' };
  if (!now || (now.version ?? 1) !== p.version) return { refuse: '올린 뒤에 이 정답지의 값이 바뀌어서 여기서는 되돌릴 수 없어요 — 경로 목록에서 고쳐 주세요' };
  const when = new Date().toISOString(), rest = list.slice(0, -1), undone = [...(meta.promotions_undone ?? []), { ...p, undone_at: when, undone_by: BY }];
  const touched = [channelRel('paths', id)], entry = { kind: 'promotion_undone', by: BY, case_id: p.case_id, bubble, n };
  if (p.created) {
    write(at(id, 'path.json'), { ...meta, status: 'withdrawn', bubble_ids: [], promoted: rest, promotions_undone: undone });
    write(at(id, 'expected.json'), { ...now, void: true });
    log(id, { ...entry, undone_at: when });
    return { touched, path_id: id };
  }
  const before = readJson(at(id, p.prev));
  if (!before) return { refuse: '옛 정답을 찾을 수 없어 되돌리지 못했어요 — 경로 목록에서 고쳐 주세요' };
  const next = { ...before, version: p.version + 1 };
  const { text } = buildCheckedScript({ walked: meta.step_count, pathId: id, approvedAt: meta.approved_at, steps: loadPathRecord('path', id).trace, expected: next, replay: meta.replay, port });
  keepExpected(id, now);
  // 앞의 ✓ 가 만든 판으로 돌아왔으면 그 ✓ 도 이어서 되돌릴 수 있게 판 번호를 맞춘다. 그 사이 사람이 값을 고쳤으면 그대로 둔다(되돌리기 거절).
  const back = rest.map((x, i) => (i === rest.length - 1 && x.version === (before.version ?? 1) ? { ...x, version: next.version } : x));
  write(at(id, 'path.json'), { ...meta, promoted: back, promotions_undone: undone });
  write(at(id, 'expected.json'), next);
  fs.writeFileSync(at(id, 'spec.mjs'), text);
  log(id, { type: 'expected_bump', at: when, from: p.version, to: next.version, ...entry });
  return { touched, path_id: id };
}

/** 잘못 누른 ✓ 되돌리기 — 정답지에서 내리고 다시 "확인해줘"로. 새 응답이 온 뒤에도 정답지에 올라가 있으면 되돌릴 수 있다. 누른 기록은 verdicts/undone/ 에 남는다. */
export async function undoApproval({ bubble, n, port }) {
  let path_id = null;
  const done = await changeChannel(`verdict: ${bubble} ${n} undo`, () => {
    const all = repliesOf(bubble), last = all.at(-1), name = `${bubble}-${n}.json`;
    const up = promotedReplies().get(`${bubble}-${n}`);
    const one = all.find((x) => x.n === n);
    if (!one || (last.n !== n && !up)) return { refuse: one ? `새 응답 ${last.n} 이 와 있어요 — 그것을 봐 주세요` : '없는 응답이에요' };
    if (!one.verdict?.ok) return { refuse: '✓ 를 누른 응답이 아니에요' };
    const down = up ? withdraw(up, bubble, n, port) : { touched: [] };
    if (down.refuse) return down;
    path_id = down.path_id ?? null;
    const undone_at = new Date().toISOString(), kept = ['verdicts', 'undone', `${bubble}-${n}-${undone_at.replace(/\D/g, '')}.json`];
    write(channelFile(...kept), { ...one.verdict, undone_at, undone_by: BY });
    fs.rmSync(channelFile('verdicts', name));
    return [...down.touched, channelRel('verdicts', name), channelRel(...kept)];
  });
  return { ...done, ...(done.ok && path_id ? { path_id } : {}) };
}
