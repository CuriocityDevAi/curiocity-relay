// 채널 저장소 — 고른 시안 모으기 · 부딪히는 곳에서 고른 답 저장 (D10) · 합본 보내기 (D11). 쓰는 법 = plans/sim-flow2-contract.md 4절 (changeChannel · channelFile)
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { bubbleFilePath, changeChannel, channelFile, channelRel, listBubbles, readJson } from './channel.mjs';
import { readPartBook, WHOLE } from './parts.mjs';
import { listProposals } from './proposals.mjs';
import { repliesOf } from './replies.mjs';

const ls = (dir) => { try { return fs.readdirSync(dir); } catch { return []; } };
const letters = (hex) => hex.replace(/\d/g, (d) => 'ghijklmnop'[d]); // 숫자가 이어지면 전화번호로 보고 가려진다
const sameSha = (a, b) => a.startsWith(b) || b.startsWith(a);        // 7자리와 40자리를 견준다
// 물음 하나의 자리 — 다시 답하면 이 자리의 앞 답을 덮는다. 같은 부품이면 그 부품, 다른 부품끼리 겹치면 그 두 시안.
const spotOf = (c) => JSON.stringify(!c.overlap || c.overlap === 'same' ? [c.app, c.testid, c.testid === WHOLE ? c.screen : null] : [c.app, 'x', ...(c.sides ?? c.between).map((s) => s.bubble).sort()]);

/** 제안이 온 말풍선 + 골랐는데 제안이 하나도 안 남은 말풍선(고른 시안이 거둬짐). */
function withGone() {
  const all = listProposals(), have = new Set(all.map((i) => i.bubble.id));
  const gone = listBubbles(Infinity).filter((b) => !have.has(b.id)).map((bubble) => ({ bubble, proposals: [], pick: readJson(channelFile('picks', bubble.id + '.json')), state: 'picked' }));
  return [...all, ...gone.filter((i) => i.pick)];
}

const MERGE = /^[\w-]{1,80}$/;
const exists = (id, file) => fs.existsSync(channelFile('merges', id, file));

/** 합본 폴더 전부. 답이 먼저 오고 합본(index.html · meta.json)은 나중에 올 수 있다. sent = 보낸 묶음 (쓰다 끊겨 못 읽는 것은 안 보낸 것이다). */
function allMerges() {
  return ls(channelFile('merges')).filter((id) => MERGE.test(id) && id !== '_test').map((id) => {
    const [saved, meta, sent] = ['answers.json', 'meta.json', 'sent.json'].map((f) => readJson(channelFile('merges', id, f)));
    return { id, saved, meta, answers: saved?.answers ?? [], sent, at: [saved?.at, meta?.at].filter(Boolean).sort().at(-1) ?? '' };
  });
}
/** 아직 안 보낸 합본 — 새것이 앞. */
const openMerges = () => allMerges().filter((m) => !m.sent && (m.saved || m.meta)).sort((a, b) => b.at.localeCompare(a.at));
/** 보낼 차례인 합본 = 마지막에 그린 것. 그것을 이미 보냈으면 없다 — 그 앞의 안 보낸 합본은 새로 그려서 밀려난 것이다. */
function drawnMerge(all) {
  const last = all.filter((m) => m.meta).sort((a, b) => String(b.meta.at).localeCompare(String(a.meta.at)))[0];
  return last && !last.sent ? last : null;
}

/** 합본 파일의 절대 경로. 없으면 null. */
export const mergePage = (id) => (MERGE.test(id) && id !== '_test' && exists(id, 'index.html') ? channelFile('merges', id, 'index.html') : null);

/**
 * ① 고른 시안과 ② 부딪히는 곳. running = 지금 떠 있는 코드 { <앱>: <sha> } · appId = 부품 목록을 읽을 앱 폴더 (ctx.appId).
 * items      { bubble, proposals, no, pick, picked, stale, unsure, on_top_of } — 부딪히는 것끼리 붙여 놓은 순서. group 이 같으면 부딪힌다.
 *   stale  = 낡은 까닭: gone 고른 시안이 거둬짐 · proposal 고른 뒤 시안이 바뀜 · under 밑에 깐 시안이 바뀜 · code 그린 뒤 코드가 바뀜
 *   unsure = 견주지 못한 것: code 기준 코드를 모름 · parts 무엇을 바꾸는지 안 적힘 · names 앱의 부품 목록에 없는 이름
 *   remarks = 고른 시안 위에 단 말풍선들 (그 자신의 제안이 온 것은 따로 items 에 있으므로 뺀다)
 * conflicts  { app, testid, screen, screens: [그 시안들이 적은 화면], overlap, sides: [{ bubble, n, at, parts: [testid] }], asked, choice, reask }
 *   overlap = 묻는 까닭: same 같은 부품 · inside 하나가 다른 하나 안에 있음 · screen 한쪽이 화면 전체 · unsure 같은 화면인데 안팎을 모름
 *   choice 가 null 이면 물어야 한다. reask = 답한 뒤 시안이 바뀌어 다시 묻는다. sent = 양쪽 다 이미 보냈다 (답을 못 바꾼다).
 * merge      보낼 차례인 합본 { id, at, base, from: [{ bubble, n }] } 또는 null · sent 마지막으로 보낸 묶음 { id, at, bubbles } 또는 null
 * blocked    지금 못 보내는 까닭 [{ why, text }] — 비어 있어야 보낼 수 있다. items[].sent = 그 시안이 들어간 보낸 묶음 { id, at }
 */
export function mergeBoard(running = {}, appId = null) {
  const book = readPartBook(appId);
  const partsOf = (p) => p.changes.filter((c) => c?.app && c?.testid).map(book.part);
  const all = withGone(), byId = new Map(all.map((i) => [i.bubble.id, i]));
  const find = (r) => byId.get(r?.bubble)?.proposals.find((p) => p.n === r.n) ?? null;
  // 해결됨(✓)이 된 말풍선은 이미 제품에 들어갔다
  const open = (b) => repliesOf(b.id).at(-1)?.verdict?.ok !== true;
  const loose = listBubbles(Infinity).filter((b) => !byId.has(b.id) && hasWords(b)).reverse();
  const remarksOn = ({ bubble, n }) => loose.filter((b) => targetsOf(b).some((t) => t?.proposal?.bubble === bubble && t.proposal.n === n) && open(b));
  const items = all.filter((i) => open(i.bubble))
    .sort((a, b) => String(a.bubble.at).localeCompare(String(b.bubble.at)) || a.bubble.id.localeCompare(b.bubble.id))
    .map((i, k) => ({ ...i, no: k + 1, picked: i.pick && find(i.pick), stale: [], unsure: [], on_top_of: null, group: null, sent: null, remarks: i.pick ? remarksOn(i.pick) : [] }));
  const merges = allMerges(), sentOnes = merges.filter((m) => m.sent?.bubbles).sort((a, b) => String(b.sent.at).localeCompare(String(a.sent.at)));

  // 밑에 깐 시안들 — 바뀐 것을 만나면 거기서 끊는다. 끊긴 아래의 시안은 이 그림에 들어 있다고 볼 수 없다.
  const below = (p) => {
    const under = [];
    let broken = false;
    for (let top = p; top.on_top_of && !broken && under.length < 50;) {
      const next = find(top.on_top_of), pick = byId.get(top.on_top_of.bubble)?.pick;
      broken = !next || String(next.at) > String(top.at) || (top.on_top_of.bubble !== p.bubble && pick?.n !== next.n);
      if (!broken) { under.push(`${next.bubble}/${next.n}`); top = next; }
    }
    return { under, broken };
  };
  const under = new Map();
  for (const item of items) {
    if (!item.pick) continue;
    const p = item.picked;
    if (!p) { item.stale.push('gone'); continue; }
    const b = below(p), parts = partsOf(p), apps = [...new Set(parts.map((c) => c.app))];
    under.set(p.bubble, b.under);
    item.on_top_of = p.on_top_of ?? null;
    if (String(p.at) > String(item.pick.at)) item.stale.push('proposal');
    if (b.broken) item.stale.push('under');
    const known = apps.filter((a) => p.base?.code?.[a] && running[a]);
    if (known.some((a) => !sameSha(p.base.code[a], running[a]))) item.stale.push('code');
    else if (known.length < apps.length) item.unsure.push('code');
    if (!parts.length || parts.length < p.changes.length) item.unsure.push('parts');
    if (parts.some((c) => !c.listed)) item.unsure.push('names');
    // 이미 보낸 시안은 구현이 들어가면서 코드가 바뀐다 — 낡은 것이 아니다. 보낸 뒤에 바꿔 골랐으면 안 보낸 것이다.
    const home = sentOnes.find(({ sent }) => sent.bubbles.some((b) => b.bubble === p.bubble && b.n === p.n) && String(item.pick.at) <= String(sent.at) && String(p.at) <= String(sent.at));
    if (home) Object.assign(item, { sent: { id: home.id, at: home.sent.at }, stale: [], unsure: [] });
  }

  // 같은 부품을 바꾼 시안들은 한 번에 묻는다. 남의 시안을 이미 밑에 깐 것은 그 시안을 품고 있으므로 따로 묻지 않는다.
  const chosen = items.map((i) => i.picked).filter(Boolean), ref = ({ bubble, n }) => `${bubble}/${n}`;
  const holds = (p, q) => under.get(p.bubble).includes(ref(q));
  const touched = new Map(), partsIn = new Map();
  for (const p of chosen) {
    partsIn.set(p, new Map(partsOf(p).map((c) => [c.key, c])));
    for (const [key, c] of partsIn.get(p)) touched.set(key, { part: touched.get(key)?.part ?? c, ps: [...(touched.get(key)?.ps ?? []), p] });
  }
  const side = ({ bubble, n, at }, parts) => ({ bubble, n, at, parts: parts.map((c) => c.testid) });
  const found = [...touched.values()].map(({ part, ps }) => {
    const tops = ps.filter((p) => !ps.some((q) => q !== p && holds(q, p)));
    const sides = (tops.length ? tops : ps).map((p) => side(p, [part])); // 서로 깔았다고 적혀 있으면 믿지 않고 묻는다
    return sides.length > 1 && { app: part.app, testid: part.testid, screen: part.screen, screens: [...new Set(ps.map((p) => partsIn.get(p).get(part.key).screen))], overlap: 'same', sides };
  }).filter(Boolean);
  // 다른 부품인데 겹치는 것은 시안 둘씩 묻는다. 셋을 묶으면 서로 안 겹치는 둘까지 하나만 고르게 된다.
  const above = book.chainsOf(listBubbles(Infinity));
  chosen.forEach((p, i) => chosen.slice(i + 1).forEach((q) => {
    if (holds(p, q) !== holds(q, p)) return;
    const [mine, theirs] = [partsIn.get(p), partsIn.get(q)];
    const pairs = [...mine.values()].flatMap((x) => [...theirs.values()].map((y) => ({ x, y, why: x.key === y.key || (theirs.has(x.key) && mine.has(y.key)) ? null : book.overlap(x, y, above) }))).filter((o) => o.why); // 두 부품 다 양쪽에 있으면 위에서 이미 묻는다
    for (const app of new Set(pairs.map((o) => o.x.app))) {
      const here = pairs.filter((o) => o.x.app === app), first = ['inside', 'screen', 'unsure'].map((w) => here.find((o) => o.why === w)).find(Boolean);
      const uniq = (k) => [...new Set([first[k], ...here.map((o) => o[k])])];
      found.push({ app, testid: first.x.testid, screen: first.x.screen, screens: [...new Set([first.x.screen, first.y.screen])], overlap: first.why, sides: [side(p, uniq('x')), side(q, uniq('y'))] });
    }
  }));
  const answers = merges.filter((m) => !m.sent).flatMap((m) => m.answers).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const sentAnswers = sentOnes.flatMap((m) => m.sent.answers ?? []), isSent = (s) => !!items.find((i) => i.bubble.id === s.bubble)?.sent;
  const conflicts = found.map((c) => {
    // 무엇을 보고 답했는지의 지문. 순서가 바뀌는 것은 다시 물을 일이 아니다.
    const spot = spotOf(c), asked = letters(crypto.createHash('sha256').update(JSON.stringify([spot, c.sides.map((s) => [s.bubble, s.n, s.at, [...s.parts].sort()]).sort()])).digest('hex').slice(0, 24));
    const sent = c.sides.every(isSent), said = (sent ? sentAnswers : answers).filter((a) => spotOf(a) === spot), hit = said.find((a) => a.asked === asked);
    return { ...c, asked, choice: hit?.choice ?? null, choice_at: hit?.at ?? null, reask: !hit && said.length > 0, sent };
  }).filter((c) => !c.sent || c.choice); // 이미 보낸 것끼리는 새로 묻지 않는다

  // 부딪히는 것끼리 한 무리로 붙인다
  for (const c of conflicts) {
    const hit = items.filter((i) => c.sides.some((s) => s.bubble === i.bubble.id)), old = new Set(hit.map((i) => i.group).filter(Boolean));
    const group = hit[0].group ?? hit[0].no;
    for (const i of items) if (hit.includes(i) || old.has(i.group)) i.group = group;
  }
  const first = new Map(items.map((i) => [i, i.group ? items.find((x) => x.group === i.group).no : i.no]));
  const sorted = [...items].sort((a, b) => first.get(a) - first.get(b) || a.no - b.no);
  sorted.forEach((i, k) => { i.no = k + 1; });
  const drawn = drawnMerge(merges), last = sentOnes[0];
  return {
    items: sorted, conflicts,
    merge: drawn && { id: drawn.id, at: drawn.meta.at, base: drawn.meta.base ?? null, from: drawn.meta.from ?? [] },
    blocked: blockersOf(drawn, sorted, conflicts, running),
    sent: last ? { id: last.id, at: last.sent.at, bubbles: last.sent.bubbles.map(({ bubble, n }) => ({ bubble, n })) } : null,
  };
}

const filesOf = (b) => (Array.isArray(b.attachments) ? b.attachments : []);
const hasWords = (b) => filesOf(b).length > 0 || [b.text, b.expected].some((t) => typeof t === 'string' && t.trim()); // 사진만 붙인 것도 한 말이다
const targetsOf = (b) => [b.targets ?? b.testid ?? []].flat();
const wordsOf = (item) => [item.bubble, ...item.remarks]; // Kyu 가 한 말 = 말풍선 + 고른 시안 위에 단 말풍선
const filePath = (b, a) => (typeof a?.file === 'string' ? bubbleFilePath(b.id, a.file) : null);
const STALE = { gone: '고른 시안이 거둬짐', proposal: '고른 뒤 시안이 바뀜', under: '밑에 깐 시안이 바뀜', code: '그린 뒤 화면 코드가 바뀜' };

/** 합본을 그린 코드와 지금 코드를 견준다. moved = 바뀐 앱 · unknown = 지금 코드를 모르는 앱 (server 는 앱이 아니라 떠 있는 번호가 없다). */
function codeCheck(code, running) {
  const apps = Object.entries(code).filter(([app]) => app !== 'server');
  return {
    moved: apps.filter(([app, sha]) => running[app] && !sameSha(String(sha), running[app])).map(([app, sha]) => `${app} ${String(sha).slice(0, 7)} → ${running[app].slice(0, 7)}`),
    unknown: apps.filter(([app]) => !running[app]).map(([app]) => app),
  };
}

/** 합본을 못 보내는 까닭 전부. 화면의 단추와 저장이 같은 것을 본다. 고르는 중인 말풍선은 까닭이 아니다. */
function blockersOf(drawn, items, conflicts, running) {
  const out = [], add = (why, text) => out.push({ why, text });
  const meta = drawn?.meta, from = meta?.from ?? [], inside = items.filter((i) => from.some((f) => f.bubble === i.bubble.id)), todo = items.filter((i) => i.pick && !i.sent);
  const tell = (why, list, text) => { if (list.length) add(why, '말풍선 ' + list.map((i) => i.no).join(' · ') + ' — ' + text); };
  if (!drawn || !mergePage(drawn.id)) add('page', '합본이 아직 없어요 — 오케가 그려서 올리면 돼요');
  if (drawn) {
    if (Number.isNaN(Date.parse(meta.base?.at)) || !Object.keys(meta.base?.code ?? {}).length) add('base', '합본에 기준 시각이 없어요 — 합본을 다시 올려야 해요');
    else {
      const { moved, unknown } = codeCheck(meta.base.code, running);
      const bare = [...new Set(inside.flatMap((i) => i.picked?.changes ?? []).map((c) => c?.app).filter((app) => app && !meta.base.code[app]))];
      if (moved.length) add('code', `합본을 그린 뒤 화면 코드가 바뀌었어요 (${moved.join(' · ')}) — 합본을 다시 그려야 해요`);
      if (unknown.length) add('unknown', `지금 화면 코드를 몰라서 (${unknown.join(' · ')}) 낡았는지 견줄 수 없어요 — 설계심을 다시 켜 주세요`);
      if (bare.length) add('base', `합본에 ${bare.join(' · ')} 의 기준 코드가 없어요 — 합본을 다시 올려야 해요`);
    }
    const changed = from.some((f) => { const i = inside.find((x) => x.bubble.id === f.bubble); return !i || i.pick?.n !== f.n || String(i.picked?.at ?? '') > String(meta.at); });
    if (!from.length || changed || conflicts.some((c) => !c.sent && String(c.choice_at ?? '') > String(meta.at))) add('old', '합본을 그린 뒤 고른 것이 바뀌었어요 — 합본을 다시 그려야 해요');
    tell('left', todo.filter((i) => !inside.includes(i)), '합본에 안 들어 있어요 — 합본을 다시 그려야 해요');
    tell('words', inside.filter((i) => !hasWords(i.bubble)), '원문이 비어 있어요');
    for (const i of inside) {
      const lost = wordsOf(i).flatMap((b) => filesOf(b).filter((a) => !filePath(b, a))).map((a) => a?.name ?? '이름 없음');
      if (lost.length) tell('files', [i], `붙인 파일이 사라졌어요 (${lost.join(' · ')})`);
    }
    tell('edited', inside.filter((i) => wordsOf(i).some((b, k) => String((k ? b.edited_at ?? b.at : b.edited_at) ?? '') > String(meta.at))), '합본을 그린 뒤 글을 고치거나 시안 위에 말을 더했어요 — 합본을 다시 그려야 해요');
  }
  for (const i of items.filter((x) => x.stale.length)) tell('stale', [i], `낡았어요 (${i.stale.map((k) => STALE[k]).join(' · ')}) — 다시 고르거나 그려야 해요`);
  const ask = (why, test, text) => { const at = conflicts.flatMap((c, i) => (test(c) ? [i + 1] : [])); if (at.length) add(why, '부딪히는 곳 ' + at.join(' · ') + ' — ' + text); };
  ask('answer', (c) => !c.choice, '아직 안 골랐어요');
  ask('redraw', (c) => !c.sent && c.choice === 'both', '둘 다 살린 새 제안을 기다려요');
  return out;
}

/** 붙인 파일의 자리(채널 안)와 지문. 파일은 복사하지 않는다 — 말풍선과 함께 이미 채널에 올라가 있다. */
const filesOut = (b) => filesOf(b).map((a) => ({ name: a.name ?? a.file, type: a.type ?? null, file: channelRel('bubbles', 'files', b.id, a.file), sha256: crypto.createHash('sha256').update(fs.readFileSync(filePath(b, a))).digest('hex') }));
const spoken = (b) => ({ bubble: b.id, at: b.at, edited_at: b.edited_at ?? null, kind: b.kind ?? null, text: b.text ?? '', expected: b.expected ?? null, where: b.where ?? null, targets: b.targets ?? b.testid ?? [], attachments: filesOut(b) });

/** 보낸 묶음 — 구현하는 쪽이 이 파일 하나와 옆의 index.html 만 보면 되게 다 담는다. 모양 = plans/sim-flow2-contract.md 5절. */
function bundleOf({ merge, items, conflicts }) {
  const inside = items.filter((i) => merge.from.some((f) => f.bubble === i.bubble.id)), ids = new Set(inside.map((i) => i.bubble.id));
  const now = conflicts.filter((c) => c.choice && c.sides.some((s) => ids.has(s.bubble))).map((c) => ({ app: c.app, testid: c.testid, screen: c.screen, overlap: c.overlap, choice: c.choice, at: c.choice_at, between: c.sides, asked: c.asked }));
  // "둘 다 살려서"는 새 제안을 고르면 부딪힘이 사라진다. 그래도 Kyu 가 고른 답이라 같이 보낸다.
  const both = openMerges().flatMap((m) => m.answers).filter((a) => a.choice === 'both' && a.between.every((s) => ids.has(s.bubble)) && !now.some((c) => spotOf(c) === spotOf(a)));
  return {
    id: merge.id, at: new Date().toISOString(), page: 'index.html', drawn_at: merge.at, base: merge.base,
    bubbles: inside.map(({ bubble: b, no, picked: p, unsure, remarks }) => ({
      ...spoken(b), no, n: p.n, title: p.title ?? null, remarks: remarks.map(spoken), unsure,
      added: repliesOf(b.id).filter((r) => r.verdict?.text).map((r) => ({ n: r.n, at: r.verdict.at, text: r.verdict.text })), // 응답에 ✕ 하며 더한 말
      changes: p.changes, on_top_of: p.on_top_of ?? null, base: p.base ?? null,
    })),
    answers: [...now, ...both.map((a) => ({ ...a, redrawn: true }))],
    waiting: items.filter((i) => !i.pick).map(({ bubble, no }) => ({ bubble: bubble.id, no })),
  };
}

/**
 * [이 합본으로 구현 보내기]. 묶음 = merges/<id>/sent.json. 하나라도 없거나 낡았으면 안 보내고 까닭을 돌려준다. 이미 보낸 것을 또 누르면 처음 것을 지킨다.
 * running = 지금 떠 있는 코드를 읽는 함수 — 앞 저장을 기다린 뒤에 읽는다.
 */
export async function sendMerge({ id, running, appId = null }) {
  const rel = channelRel('merges', id, 'sent.json'), file = channelFile('merges', id, 'sent.json');
  let wrote = false;
  const done = await changeChannel(`merge: 보냄 ${id}`, () => {
    if (readJson(file)) return [rel];
    const board = mergeBoard(running(), appId);
    if (board.merge && board.merge.id !== id) return { refuse: '그 사이 합본이 바뀌었어요 — 새 합본을 보고 보내 주세요' };
    if (board.blocked.length) return { refuse: board.blocked.map((b) => b.text).join(' / ') };
    const half = file + '.tmp'; // 쓰다 끊겨도 반쪽이 "보냄"이 되지 않게
    fs.writeFileSync(half, JSON.stringify(bundleOf(board), null, 2));
    fs.renameSync(half, file);
    wrote = true;
    return [rel];
  });
  // 기록(커밋)을 못 했으면 거둔다 — 남겨 두면 화면이 "보냄"이 되어 다시 누를 수 없다
  if (!done.ok && wrote) await changeChannel(`merge: 보내기 거둠 ${id}`, () => { fs.rmSync(file, { force: true }); return [rel]; });
  return done;
}

/** 부딪히는 곳 하나의 답. side = 고른 쪽의 자리(0부터) 또는 'both'(둘 다 살려서 다시 그려줘). 다시 고르면 덮어쓴다 — 앞의 답은 채널의 git 기록에 남는다. */
export function saveAnswer({ asked, side, appId = null }) {
  return changeChannel('merge: 부딪히는 곳 답', () => {
    const c = mergeBoard({}, appId).conflicts.find((x) => x.asked === asked);
    if (!c) return { refuse: '그 사이 시안이 바뀌었어요 — 다시 보고 골라 주세요' };
    if (c.sent) return { refuse: '이미 보낸 합본에 들어간 답이에요' };
    const choice = side === 'both' ? 'both' : c.sides[side] && { bubble: c.sides[side].bubble, n: c.sides[side].n };
    if (!choice) return { refuse: '없는 쪽이에요' };
    const now = new Date(), two = (v) => String(v).padStart(2, '0');
    const open = openMerges()[0] ?? { id: `MG-${now.getFullYear()}${two(now.getMonth() + 1)}${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}-${letters(crypto.randomBytes(2).toString('hex'))}`, answers: [] };
    const rel = channelRel('merges', open.id, 'answers.json'), file = channelFile('merges', open.id, 'answers.json');
    if (JSON.stringify(c.choice) === JSON.stringify(choice)) return [channelRel('merges')]; // 같은 것을 또 눌렀다
    const at = now.toISOString(), rest = open.answers.filter((a) => spotOf(a) !== spotOf(c));
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ at, answers: [...rest, { app: c.app, testid: c.testid, screen: c.screen, overlap: c.overlap, choice, at, between: c.sides, asked }] }, null, 2));
    return [rel];
  });
}
