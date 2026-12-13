// 경로 목록 서버 주소 (M3-1212-E 에서 옮김 · D7a · D7b 가 이어 채운다).
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadPathRecord } from '../../store/channel.mjs';
import { deleteBubble, deletePath, listLibrary } from '../../store/library.mjs';

// 승인할 때 serve.mjs 가 이 컴퓨터에 남기는 대본 (writeApprovedSpec 과 같은 자리)
const localSpec = (id) => fileURLToPath(new URL(`../../../verify/approved/${id}.spec.mjs`, import.meta.url));
const OFF = { status: 409, ok: false, error: '채널 저장이 꺼져 있어 지울 수 없어요' };
const answer = (r) => (r.ok ? r : { status: 409, ...r });

export default [
  {
    method: 'GET', path: '/sim/paths',
    handle: ({ ctx }) => ({ ok: true, ...(ctx.channelOn ? listLibrary() : { approved: [], failed: [] }) }),
  },
  {
    method: 'GET', path: /^\/sim\/paths\/(path|case)\/([\w-]+)$/,
    handle: ({ params: [kind, id], ctx }) => {
      const rec = ctx.channelOn ? loadPathRecord(kind, id) : null;
      return rec ? { ok: true, ...rec } : { status: 404, ok: false, error: 'not_found' };
    },
  },
  {
    method: 'POST', path: /^\/sim\/paths\/(path|case)\/([\w-]{1,80})\/delete$/,
    handle: async ({ params: [kind, id], ctx }) => {
      if (!ctx.channelOn) return OFF;
      const r = await deletePath(kind, id);
      if (r.ok && kind === 'path') fs.rmSync(localSpec(id), { force: true });
      return answer(r);
    },
  },
  {
    method: 'POST', path: /^\/sim\/paths\/bubble\/(BB-[\w-]{1,77})\/delete$/,
    handle: async ({ params: [id], ctx }) => (ctx.channelOn ? answer(await deleteBubble(id)) : OFF),
  },
];
