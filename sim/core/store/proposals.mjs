// 채널 저장소 — 화면 제안 읽기 · 고른 번호 저장 (D8). 쓰는 법 = plans/sim-flow2-contract.md 4절 (changeChannel · channelFile)
import fs from 'fs';
import path from 'path';
import { changeChannel, channelFile, channelRel, listBubbles, readJson } from './channel.mjs';

const BUBBLE = /^BB-[\w-]{1,77}$/;
const proposalDir = (bubble, ...rest) => channelFile('proposals', bubble, ...rest);

/** 한 말풍선의 제안 — 1번이 앞. 시안 파일이 없는 것은 뺀다. changes = 그 제안이 바꾸는 화면과 부품. */
export function proposalsOf(bubble) {
  if (!BUBBLE.test(bubble)) return [];
  let names = [];
  try { names = fs.readdirSync(proposalDir(bubble)); } catch { return []; }
  return names.filter((f) => /^[1-9]\d{0,3}$/.test(f)).map(Number).sort((a, b) => a - b).map((n) => {
    const meta = proposalPage(bubble, n) && readJson(proposalDir(bubble, String(n), 'meta.json'));
    return meta && { ...meta, bubble, n, changes: Array.isArray(meta.changes) ? meta.changes : [] };
  }).filter(Boolean);
}

/** 시안 파일의 절대 경로. 없으면 null. */
export function proposalPage(bubble, n) {
  if (!BUBBLE.test(bubble)) return null;
  const abs = proposalDir(bubble, String(Number(n)), 'index.html');
  return fs.existsSync(abs) ? abs : null;
}

/** 제안이 온 말풍선 전부. state: choosing 고르는 중 · picked 고름. 합치기(D10)도 이것을 읽는다. */
export function listProposals() {
  return listBubbles(Infinity).map((bubble) => ({ bubble, proposals: proposalsOf(bubble.id) })).filter((r) => r.proposals.length).map((r) => {
    const pick = readJson(channelFile('picks', r.bubble.id + '.json'));
    return { ...r, pick, state: pick ? 'picked' : 'choosing' };
  });
}

/** [이걸로]. 다시 고르면 덮어쓴다 — 앞에 고른 것은 채널의 git 기록에 남는다. 같은 것을 또 누르면 처음 시각을 지킨다 — 고른 뒤 바뀐 시안이면 새로 고른 것이다. */
export function savePick({ bubble, n }) {
  return changeChannel(`pick: ${bubble} ${n}`, () => {
    const now = proposalsOf(bubble).find((p) => p.n === n);
    if (!now) return { refuse: '없는 제안이에요' };
    const name = bubble + '.json', file = channelFile('picks', name);
    const was = readJson(file);
    if (was?.n !== n || String(now.at) > String(was.at)) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify({ bubble, n, at: new Date().toISOString(), by: 'kyu' }, null, 2));
    }
    return [channelRel('picks', name)];
  });
}
