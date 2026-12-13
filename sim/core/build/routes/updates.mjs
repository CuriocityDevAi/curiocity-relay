// GET /sim/updates — 오케가 채널에 올린 것을 받아 온다. 화면이 30초마다 부른다 (저장하지 않아도 답이 보이게).
// 앱으로 가는 요청이 아니라 관찰 기록에 안 남고 sim-inbox 에도 안 쓴다 → "사용"으로 세지 않는다.
import { pullLatest } from '../../store/channel.mjs';

let running = null; // 탭 여러 개가 동시에 물어도 한 번만 받는다

export default [
  {
    method: 'GET', path: '/sim/updates',
    handle: async ({ ctx }) => {
      if (!ctx.channelOn) return { ok: true, head: null };
      running ??= pullLatest().finally(() => { running = null; });
      return running;
    },
  },
];
