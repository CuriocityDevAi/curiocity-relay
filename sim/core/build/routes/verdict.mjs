// ✓ / ✕ 서버 주소 (D5 는 남기기만 한다 · ✓ 를 정답지로 올리는 것은 D6). 쓰는 법 = plans/sim-flow2-contract.md 3절
import { saveVerdict } from '../../store/replies.mjs';

const TEXT_MAX = 2000;

export default [
  {
    method: 'POST', path: /^\/sim\/verdicts\/([\w-]{1,80})\/(\d{1,4})$/,
    handle: async ({ params: [bubble, n], body, ctx }) => {
      if (!ctx.channelOn) return { status: 503, ok: false, error: '채널이 꺼져 있어서 저장하지 못해요' };
      if (typeof body?.ok !== 'boolean') return { status: 400, ok: false, error: '✓ 인지 ✕ 인지 없어요' };
      const text = typeof body.text === 'string' ? body.text.trim() : '';
      if (!body.ok && !text) return { status: 400, ok: false, error: '어디가 아직 틀린지 한 줄 적어 주세요' };
      if (text.length > TEXT_MAX) return { status: 400, ok: false, error: `너무 길어요 (최대 ${TEXT_MAX}자)` };
      const done = await saveVerdict({ bubble, n: Number(n), ok: body.ok, text: text || null });
      return done.ok ? done : { status: 409, ...done };
    },
  },
];
