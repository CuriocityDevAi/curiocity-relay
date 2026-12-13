// 합치기 서버 주소 (D10 · ③ 보내기는 D11 이 채운다). 쓰는 법 = plans/sim-flow2-contract.md 3절
import { mergeBoard, saveAnswer } from '../../store/merges.mjs';

export default [
  {
    // ?<앱>=<sha> — 화면에 지금 떠 있는 코드. 시안을 그린 코드와 다르면 "낡음"이다.
    method: 'GET', path: '/sim/merges',
    handle: ({ query, ctx }) => {
      const running = Object.fromEntries(Object.entries(query).filter(([, sha]) => /^[0-9a-f]{7,40}$/.test(sha)));
      return { ok: true, ...(ctx.channelOn ? mergeBoard(running, ctx.appId) : { items: [], conflicts: [] }) };
    },
  },
  {
    // 말풍선 번호를 안 받는다 — 본문의 긴 숫자는 전화번호로 보고 가려져서 번호가 깨질 수 있다.
    method: 'POST', path: '/sim/merges/answers',
    handle: async ({ body, ctx }) => {
      if (!ctx.channelOn) return { status: 503, ok: false, error: '채널이 꺼져 있어서 저장하지 못해요' };
      const { asked, side } = body ?? {};
      if (!/^[a-p]{24}$/.test(asked ?? '') || !(side === 'both' || (Number.isInteger(side) && side >= 0))) return { status: 400, ok: false, error: '무엇을 골랐는지 없어요' };
      const done = await saveAnswer({ asked, side, appId: ctx.appId });
      return done.ok ? done : { status: 409, ...done };
    },
  },
];
