// POST /sim/app-reset — M0-1219-A: 앱이 설정에 적어 둔 비우기 명령(replay.reset)을 돌린다. 재생기가 길마다 쓰는 것과 같은 명령이다.
//   시험용 자료인지는 그 명령이 스스로 확인한다 — 아니면 아무것도 쓰지 않고 3 으로 끝난다.
import path from 'node:path';
import { execFile } from 'node:child_process';
import { errorBrief } from '../../observer/log-safe.mjs';

export const NOT_TEST_DATA = 3;
let running = null; // 탭 여러 개가 동시에 눌러도 한 번만

const run = ({ script, sidecar, port }) => new Promise((ok) => {
  execFile(process.execPath, [script, sidecar], { timeout: 60_000, env: { ...process.env, SIM_RESET_PORT: String(port ?? '') } }, (e) => {
    if (!e) return ok({ ok: true });
    console.warn('[serve] 앱 비우기 실패 —', errorBrief(e));
    ok({ ok: false, status: e.code === NOT_TEST_DATA ? 409 : 502, error: e.code === NOT_TEST_DATA ? 'not_test_data' : 'reset_failed' });
  });
});

export default [
  {
    method: 'POST', path: '/sim/app-reset',
    handle: async ({ ctx }) => {
      const { rules, sidecar, port, root } = ctx.appReset;
      if (!rules?.app_reset) return { ok: false, status: 404, error: 'not_declared' };
      if (!rules.reset) return { ok: true }; // 브라우저 저장소만 비우는 앱
      running ??= run({ script: path.join(root, rules.reset), sidecar, port }).finally(() => { running = null; });
      return { ...await running };
    },
  },
];
