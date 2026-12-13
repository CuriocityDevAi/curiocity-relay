// 채널 저장소 — 오케의 답 읽기 · ✓/✕ 저장 (D5). 쓰는 법 = plans/sim-flow2-contract.md 4절 (changeChannel · channelFile)
import fs from 'fs';
import path from 'path';
import { changeChannel, channelFile, channelRel, checkAcks, listBubbles, readJson } from './channel.mjs';
import { judgedOf } from './judged.mjs';

const BUBBLE = /^BB-[\w-]{1,77}$/;
const PHOTO = /^\d+-(before|after)\.(webp|png)$/;
const repliesDir = (bubble) => channelFile('replies', bubble);
const ls = (dir) => { try { return fs.readdirSync(dir); } catch { return []; } };

/** 한 말풍선의 답 — 1번이 앞. verdict = ✓/✕ 또는 null. */
export function repliesOf(bubble) {
  if (!BUBBLE.test(bubble)) return [];
  return ls(repliesDir(bubble)).map((f) => /^([1-9]\d*)\.json$/.exec(f)?.[1]).filter(Boolean).map(Number).sort((a, b) => a - b)
    .map((n) => {
      const reply = readJson(path.join(repliesDir(bubble), n + '.json'));
      return reply && { ...reply, bubble, n, verdict: readJson(channelFile('verdicts', `${bubble}-${n}.json`)) };
    }).filter(Boolean);
}

/** 답이 온 말풍선과 아직 손보는 중인 도구 말풍선 — 응답 화면이 보여 주는 것 전부. acked = 오케가 받았다. */
export function listReplied() {
  const rows = listBubbles(Infinity).map((bubble) => ({ bubble, replies: repliesOf(bubble.id) }))
    .filter(({ bubble, replies }) => replies.length || bubble.kind === 'tool');
  const acked = new Set(checkAcks(rows.map((r) => r.bubble.id)).acked);
  return rows.map((r) => ({ ...r, acked: acked.has(r.bubble.id) }));
}

/** 답에 딸린 사진의 절대 경로. 이름이 다르거나 없으면 null. */
export function replyPhotoPath(bubble, file) {
  if (!BUBBLE.test(bubble) || !PHOTO.test(file)) return null;
  const abs = path.join(repliesDir(bubble), file);
  return fs.existsSync(abs) ? abs : null;
}

// ✓ 로 남길 수 없는 판정과 이유. 화면에서 버튼을 막는 것과 별개로, 화면을 거치지 않은 요청도 여기서 걸린다 (confirmed 여도).
const NO_OK = {
  not_fixed: '다시 걸었을 때 빨강이라 ✓ 로 남길 수 없어요',
  not_reproduced: '고치기 전 코드에서도 맞게 나와서 고쳐졌다고 볼 수 없어요 — ✓ 로 남길 수 없어요',
};

/**
 * ✓ / ✕ 를 남긴다. 같은 것을 다시 보내면 성공이다 — 답을 못 받은 화면이 다시 누를 수 있게.
 * onOk = ✓ 일 때 같은 커밋에 같이 할 일(promote.mjs · 정답지로 올리기) → { refuse } 또는 { touched: 건드린 자리, more: 답에 더 적을 것 }.
 */
export function saveVerdict({ bubble, n, ok, text = null, onOk = null }) {
  return changeChannel(`verdict: ${bubble} ${n} ${ok ? 'ok' : 'no'}`, () => {
    const last = repliesOf(bubble).at(-1);
    if (!last || n > last.n) return { refuse: '없는 응답이에요' };
    if (last.n !== n) return { refuse: `새 응답 ${last.n} 이 와 있어요 — 그것을 봐 주세요` };
    if (last.verdict && (last.verdict.ok !== ok || last.verdict.text !== text)) return { refuse: '이미 답했어요' };
    if (ok && NO_OK[judgedOf(last)]) return { refuse: NO_OK[judgedOf(last)] };
    const rel = channelRel('verdicts', `${bubble}-${n}.json`);
    if (last.verdict) return [rel];
    const { refuse, touched = [], more = {} } = (ok && onOk?.(last)) || {};
    if (refuse) return { refuse };
    fs.mkdirSync(channelFile('verdicts'), { recursive: true });
    fs.writeFileSync(channelFile('verdicts', `${bubble}-${n}.json`), JSON.stringify({ bubble, n, at: new Date().toISOString(), ok, text, ...more }, null, 2));
    return [rel, ...touched];
  });
}
