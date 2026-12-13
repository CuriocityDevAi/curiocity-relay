// 응답 화면 서버 주소 (D5). 쓰는 법 = plans/sim-flow2-contract.md 3절
import { listReplied, replyPhotoPath } from '../../store/replies.mjs';

export default [
  {
    method: 'GET', path: '/sim/replies',
    handle: ({ ctx }) => ({ ok: true, items: ctx.channelOn ? listReplied() : [] }),
  },
  {
    method: 'GET', path: /^\/sim\/reply-photos\/([\w-]+)\/([\w.-]+)$/,
    handle: ({ params: [bubble, file], ctx, res }) => {
      const abs = ctx.channelOn ? replyPhotoPath(bubble, file) : null;
      if (!abs) return { status: 404, ok: false, error: 'not_found' };
      ctx.sendFile(res, abs);
      return undefined;
    },
  },
];
