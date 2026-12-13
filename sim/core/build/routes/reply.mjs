// 응답 화면 서버 주소 (D5). 쓰는 법 = plans/sim-flow2-contract.md 3절
import { judgedOf } from '../../store/judged.mjs';
import { promotedReplies } from '../../store/promote.mjs';
import { listReplied, replyPhotoPath } from '../../store/replies.mjs';

// 판정(judged)과, 정답지로 올라간 답에는 그 길 번호(path_id)를 붙인다 — 저장하지 않고 지금 정답지를 보고 센다 (목록에서 지웠을 수 있다).
function withPaths(items) {
  const up = promotedReplies();
  return items.map((i) => ({ ...i, replies: i.replies.map((r) => ({ ...r, judged: judgedOf(r), path_id: up.get(`${r.bubble}-${r.n}`) ?? null })) }));
}

export default [
  {
    method: 'GET', path: '/sim/replies',
    handle: ({ ctx }) => ({ ok: true, items: ctx.channelOn ? withPaths(listReplied()) : [] }),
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
