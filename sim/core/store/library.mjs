// 채널 저장소 — 경로 목록: 상태 계산 · 찾을 글 · 지우기 (D7a · D7b 가 이어 고친다). 쓰는 법 = plans/sim-flow2-contract.md 4절
//
// 지우기 = 지금 파일만 치운다. 채널의 옛 커밋은 그대로 둔다 (Kyu 12-13 17:28).
//   오답지 → 그 경로의 말풍선도 같이 (다른 경로가 쓰는 말풍선은 남는다)
//   정답지 → 경로만. 말풍선은 따로 보낸 부탁이라 남는다
//   오케가 이미 손댄 것(고치는 중 · 확인해줘)이면 cancels/<번호>.json 에 "취소됨"을 남긴다:
//     { id, kind: 'case'|'path'|'bubble', at, was: 'fixing'|'check', bubbles: ['BB-…'] }
import fs from 'node:fs';
import path from 'node:path';
import { changeChannel, channelFile, channelRel, checkAcks, listBubbles, listPaths, readJson } from './channel.mjs';

const ID = /^(?!_test$)[\w-]{1,80}$/;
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
    return verdict.ok ? 'solved' : 'fixing';
  }
  return checkAcks([id]).acked.length ? 'fixing' : 'sent';
}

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
  const more = (row) => {
    const meta = readJson(channelFile(KINDS[row.kind].top, row.id, KINDS[row.kind].file)) ?? {};
    const ids = bubbleIds(row.kind, meta);
    const bubbles = row.kind === 'case' ? meta.bubbles ?? [] : ids.map((id) => all.get(id)).filter(Boolean);
    return {
      ...row,
      ...(row.state === 'approved' || row.state === 'solved' ? {} : { state: rowState(ids, row.state) }),
      wrong: bubbles.filter((b) => (b.kind ?? 'wrong') === 'wrong').length,
      words: [...new Set([...bubbles.flatMap((b) => [b.text, b.expected, b.where]), ...buttonLabels(row.kind, row.id)].filter(Boolean))].join('\n'),
    };
  };
  return { approved: approved.map(more), failed: failed.map(more) };
}

// 정답지 · 오답지의 모든 기록 (목록에 안 보이는 것은 없다).
const records = () => Object.entries(KINDS).flatMap(([kind, { top, file }]) => names(channelFile(top)).filter((id) => ID.test(id))
  .map((id) => ({ kind, id, meta: readJson(channelFile(top, id, file)) })).filter((r) => r.meta));

// 말풍선 하나에 딸린 자리 전부 — 모든 판 · 첨부 · 오케의 답 · Kyu 의 답 · 제안.
function bubblePlaces(id) {
  const own = (f) => f === id + '.json' || (f.startsWith(id + '.v') && /^\d+\.json$/.test(f.slice(id.length + 2)));
  return [
    ...names(channelFile('bubbles')).filter(own).map((f) => ['bubbles', f]),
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
    if (!rec) return { refuse: '이미 지워진 경로예요' };
    const place = [KINDS[kind].top, id];
    if (kind === 'path' && rec.meta.status !== 'failed') return remove([place]);
    const ids = bubbleIds(kind, rec.meta).filter((b) => ID.test(b));
    const kept = new Set(all.filter((r) => r !== rec).flatMap((r) => bubbleIds(r.kind, r.meta)));
    const saved = rec.meta.state ?? rec.meta.fail_state ?? 'sent';
    const touched = cancelled(id, kind, saved === 'solved' ? saved : rowState(ids, saved), ids);
    return [...touched, ...remove([place, ...ids.filter((b) => !kept.has(b)).flatMap(bubblePlaces)])];
  });
}

/** 말풍선 하나를 지운다 — 그 말풍선을 담은 모든 경로에서도 빠진다. */
export function deleteBubble(id) {
  if (!/^BB-[\w-]{1,77}$/.test(id)) return Promise.resolve({ ok: false, pushed: false, error: '없는 말풍선이에요' });
  return changeChannel(`delete: bubble ${id}`, () => {
    const holders = records().filter((r) => bubbleIds(r.kind, r.meta).includes(id));
    const places = bubblePlaces(id);
    if (!holders.length && !places.length) return { refuse: '이미 지워진 말풍선이에요' };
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
