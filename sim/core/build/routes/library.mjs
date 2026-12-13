// 경로 목록 서버 주소 (M3-1212-E 에서 옮김 · D7a · D7b 가 이어 채운다).
import { listPaths, loadPathRecord } from '../../store/channel.mjs';

export default [
  {
    method: 'GET', path: '/sim/paths',
    handle: ({ ctx }) => ({ ok: true, ...(ctx.channelOn ? listPaths() : { approved: [], failed: [] }) }),
  },
  {
    method: 'GET', path: /^\/sim\/paths\/(path|case)\/([\w-]+)$/,
    handle: ({ params: [kind, id], ctx }) => {
      const rec = ctx.channelOn ? loadPathRecord(kind, id) : null;
      return rec ? { ok: true, ...rec } : { status: 404, ok: false, error: 'not_found' };
    },
  },
];
