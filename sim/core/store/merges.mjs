// 채널 저장소 — 고른 시안 모으기 · 부딪히는 곳에서 고른 답 저장 (D10 · ③ 보내기는 D11). 쓰는 법 = plans/sim-flow2-contract.md 4절 (changeChannel · channelFile)
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { changeChannel, channelFile, channelRel, readJson } from './channel.mjs';
import { listProposals } from './proposals.mjs';
import { repliesOf } from './replies.mjs';

const ls = (dir) => { try { return fs.readdirSync(dir); } catch { return []; } };
const letters = (hex) => hex.replace(/\d/g, (d) => 'ghijklmnop'[d]); // 숫자가 이어지면 전화번호로 보고 가려진다
const sameSha = (a, b) => a.startsWith(b) || b.startsWith(a);        // 7자리와 40자리를 견준다
const partsOf = (p) => p.changes.filter((c) => c?.app && c?.testid);

/** 아직 안 보낸 합본 — 새것이 앞. 답이 먼저 오고 합본(meta.json)은 나중에 올 수 있다. */
function openMerges() {
  return ls(channelFile('merges')).filter((id) => /^[\w-]{1,80}$/.test(id) && id !== '_test' && !fs.existsSync(channelFile('merges', id, 'sent.json'))).map((id) => {
    const saved = readJson(channelFile('merges', id, 'answers.json')), meta = readJson(channelFile('merges', id, 'meta.json'));
    return (saved || meta) && { id, answers: saved?.answers ?? [], at: [saved?.at, meta?.at].filter(Boolean).sort().at(-1) ?? '' };
  }).filter(Boolean).sort((a, b) => b.at.localeCompare(a.at));
}

/**
 * ① 고른 시안과 ② 부딪히는 곳. running = 지금 떠 있는 코드 { <앱>: <sha> }.
 * items      { bubble, proposals, no, pick, picked, stale, unsure, on_top_of } — 부딪히는 것끼리 붙여 놓은 순서. group 이 같으면 부딪힌다.
 *   stale  = 낡은 까닭: gone 고른 시안이 거둬짐 · proposal 고른 뒤 시안이 바뀜 · under 밑에 깐 시안이 바뀜 · code 그린 뒤 코드가 바뀜
 *   unsure = 견주지 못한 것: code 기준 코드를 모름 · parts 무엇을 바꾸는지 안 적힘
 * conflicts  { app, testid, screen, sides: [{ bubble, n, at }], asked, choice, reask } — choice 가 null 이면 물어야 한다. reask = 답한 뒤 시안이 바뀌어 다시 묻는다.
 */
export function mergeBoard(running = {}) {
  const all = listProposals(), byId = new Map(all.map((i) => [i.bubble.id, i]));
  const find = (r) => byId.get(r?.bubble)?.proposals.find((p) => p.n === r.n) ?? null;
  // 해결됨(✓)이 된 말풍선은 이미 제품에 들어갔다
  const items = all.filter((i) => repliesOf(i.bubble.id).at(-1)?.verdict?.ok !== true)
    .sort((a, b) => String(a.bubble.at).localeCompare(String(b.bubble.at)) || a.bubble.id.localeCompare(b.bubble.id))
    .map((i, k) => ({ ...i, no: k + 1, picked: i.pick && find(i.pick), stale: [], unsure: [], on_top_of: null, group: null }));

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
  }

  // 같은 부품(앱 + testid)을 바꾼 시안들. 남의 시안을 이미 밑에 깐 것은 그 시안을 품고 있으므로 따로 묻지 않는다.
  const touched = new Map();
  for (const { picked: p } of items) for (const c of p ? partsOf(p) : []) {
    const key = JSON.stringify([c.app, c.testid]);
    if (!touched.has(key)) touched.set(key, { app: c.app, testid: c.testid, screen: c.screen ?? null, ps: new Set() });
    touched.get(key).ps.add(p);
  }
  const answers = openMerges().flatMap((m) => m.answers).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const conflicts = [...touched.values()].map(({ ps, ...part }) => {
    const tops = [...ps].filter((p) => ![...ps].some((q) => q !== p && under.get(q.bubble).includes(`${p.bubble}/${p.n}`)));
    const sides = (tops.length ? tops : [...ps]).map(({ bubble, n, at }) => ({ bubble, n, at })); // 서로 깔았다고 적혀 있으면 믿지 않고 묻는다
    if (sides.length < 2) return null;
    // 무엇을 보고 답했는지의 지문. 순서가 바뀌는 것은 다시 물을 일이 아니다.
    const asked = letters(crypto.createHash('sha256').update(JSON.stringify([part.app, part.testid, sides.map((s) => [s.bubble, s.n, s.at]).sort()])).digest('hex').slice(0, 24));
    const said = answers.filter((a) => a.app === part.app && a.testid === part.testid), hit = said.find((a) => a.asked === asked);
    return { ...part, sides, asked, choice: hit?.choice ?? null, reask: !hit && said.length > 0 };
  }).filter(Boolean);

  // 부딪히는 것끼리 한 무리로 붙인다
  for (const c of conflicts) {
    const hit = items.filter((i) => c.sides.some((s) => s.bubble === i.bubble.id)), old = new Set(hit.map((i) => i.group).filter(Boolean));
    const group = hit[0].group ?? hit[0].no;
    for (const i of items) if (hit.includes(i) || old.has(i.group)) i.group = group;
  }
  const first = new Map(items.map((i) => [i, i.group ? items.find((x) => x.group === i.group).no : i.no]));
  const sorted = [...items].sort((a, b) => first.get(a) - first.get(b) || a.no - b.no);
  sorted.forEach((i, k) => { i.no = k + 1; });
  return { items: sorted, conflicts };
}

/** 부딪히는 곳 하나의 답. side = 고른 쪽의 자리(0부터) 또는 'both'(둘 다 살려서 다시 그려줘). 다시 고르면 덮어쓴다 — 앞의 답은 채널의 git 기록에 남는다. */
export function saveAnswer({ asked, side }) {
  return changeChannel('merge: 부딪히는 곳 답', () => {
    const c = mergeBoard().conflicts.find((x) => x.asked === asked);
    if (!c) return { refuse: '그 사이 시안이 바뀌었어요 — 다시 보고 골라 주세요' };
    const choice = side === 'both' ? 'both' : c.sides[side] && { bubble: c.sides[side].bubble, n: c.sides[side].n };
    if (!choice) return { refuse: '없는 쪽이에요' };
    const now = new Date(), two = (v) => String(v).padStart(2, '0');
    const open = openMerges()[0] ?? { id: `MG-${now.getFullYear()}${two(now.getMonth() + 1)}${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}-${letters(crypto.randomBytes(2).toString('hex'))}`, answers: [] };
    const rel = channelRel('merges', open.id, 'answers.json'), file = channelFile('merges', open.id, 'answers.json');
    if (JSON.stringify(c.choice) === JSON.stringify(choice)) return [channelRel('merges')]; // 같은 것을 또 눌렀다
    const at = now.toISOString(), rest = open.answers.filter((a) => a.app !== c.app || a.testid !== c.testid);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ at, answers: [...rest, { app: c.app, testid: c.testid, choice, at, between: c.sides, asked }] }, null, 2));
    return [rel];
  });
}
