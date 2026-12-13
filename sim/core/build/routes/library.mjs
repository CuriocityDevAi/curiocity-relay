// 경로 목록 서버 주소 (D7a 지우기 · D7b 고치기).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { channelFile, loadPathRecord, readJson } from '../../store/channel.mjs';
import { bubbleHistory, changeAnswer, deleteBubble, deletedAt, deletePath, editBubble, GONE, listLibrary, pathAnswers } from '../../store/library.mjs';

// 승인할 때 serve.mjs 가 이 컴퓨터에 남기는 대본 (writeApprovedSpec 과 같은 자리)
const localSpec = (id) => fileURLToPath(new URL(`../../../verify/approved/${id}.spec.mjs`, import.meta.url));
const OFF = { status: 409, ok: false, error: '채널 저장이 꺼져 있어 바꿀 수 없어요' };
// gone = 다른 곳에서 이미 지웠다 — 화면이 목록을 새로 읽는다
const answer = (r) => (r.ok ? r : { status: 409, ...r, ...(Object.values(GONE).includes(r.error) ? { gone: true } : {}) });

// 지운 길은 [경로 종료] 때의 비교 기준(serve.mjs 의 approved_traces)에서도 빠진다.
// 승인 기록은 지우지 않고 approvals/removed/ 로 옮긴다 — serve.mjs 는 approvals/ 바로 아래 *.json 만 읽는다.
function dropApprovals(inboxDir, id) {
  const dir = path.join(inboxDir, 'approvals');
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => n.endsWith('.json')) : []) {
    const data = readJson(path.join(dir, f));
    if (!data || (data.walkId ?? data.pathId) !== id) continue;
    fs.mkdirSync(path.join(dir, 'removed'), { recursive: true });
    fs.renameSync(path.join(dir, f), path.join(dir, 'removed', f));
  }
}

const alsoSee = (appId) => readJson(fileURLToPath(new URL(`../../../apps/${appId}/sim.config.json`, import.meta.url)))?.replay?.also_see ?? [];
const PORT = Number(process.env.SIM_PORT) || undefined;
async function change({ params: [id], body, ctx }, value) {
  if (!ctx.channelOn) return OFF;
  const r = await changeAnswer({ id, version: body?.version, row: body?.row, was: body?.was, value, pairs: alsoSee(ctx.appId), port: PORT });
  if (r.ok) { fs.mkdirSync(path.dirname(localSpec(id)), { recursive: true }); fs.copyFileSync(channelFile('paths', id, 'spec.mjs'), localSpec(id)); }
  return answer(r);
}

export default [
  {
    method: 'GET', path: '/sim/paths',
    handle: ({ ctx }) => ({ ok: true, ...(ctx.channelOn ? listLibrary() : { approved: [], failed: [] }) }),
  },
  {
    method: 'GET', path: /^\/sim\/paths\/gone\/([\w-]{1,80})$/,
    handle: async ({ params: [id], ctx }) => ({ ok: true, deleted_at: ctx.channelOn ? await deletedAt(id) : null }),
  },
  {
    method: 'GET', path: /^\/sim\/paths\/(path|case)\/([\w-]+)$/,
    handle: ({ params: [kind, id], ctx }) => {
      const rec = ctx.channelOn ? loadPathRecord(kind, id) : null;
      if (!rec) return { status: 404, ok: false, error: 'not_found' };
      const approved = kind === 'path' && rec.meta.status !== 'failed';
      return { ok: true, ...rec, ...(approved ? { answers: pathAnswers(id) } : { revisions: bubbleHistory(rec.bubbles.map((b) => b.id).filter(Boolean)) }) };
    },
  },
  {
    method: 'POST', path: /^\/sim\/paths\/(path|case)\/([\w-]{1,80})\/delete$/,
    handle: async ({ params: [kind, id], ctx }) => {
      if (!ctx.channelOn) return OFF;
      const r = await deletePath(kind, id);
      if (kind === 'path' && (r.ok || r.error === GONE.path)) {
        fs.rmSync(localSpec(id), { force: true });
        dropApprovals(ctx.inboxDir, id);
      }
      return answer(r);
    },
  },
  {
    method: 'POST', path: /^\/sim\/paths\/bubble\/(BB-[\w-]{1,77})\/delete$/,
    handle: async ({ params: [id], ctx }) => (ctx.channelOn ? answer(await deleteBubble(id)) : OFF),
  },
  {
    method: 'POST', path: /^\/sim\/paths\/bubble\/(BB-[\w-]{1,77})\/edit$/,
    handle: async ({ params: [id], body, ctx }) => (ctx.channelOn ? answer(await editBubble({ ...body, id })) : OFF),
  },
  { method: 'POST', path: /^\/sim\/paths\/path\/([\w-]{1,80})\/answers\/edit$/, handle: (q) => change(q, String(q.body?.value ?? '')) },
  { method: 'POST', path: /^\/sim\/paths\/path\/([\w-]{1,80})\/answers\/remove$/, handle: (q) => change(q) },
];
