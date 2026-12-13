// ✓ / ✕ 서버 주소 — ✕ 남기기(D5) · ✓ 와 정답지로 올리기 · 되돌리기(D6). 쓰는 법 = plans/sim-flow2-contract.md 3절
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { errorBrief } from '../../observer/log-safe.mjs';
import { channelFile, readJson } from '../../store/channel.mjs';
import { approveReply, undoApproval } from '../../store/promote.mjs';
import { saveVerdict } from '../../store/replies.mjs';

const TEXT_MAX = 2000;
const OFF = { status: 503, ok: false, error: '채널이 꺼져 있어서 저장하지 못해요' };
const PORT = Number(process.env.SIM_PORT) || undefined;

// 승인할 때 serve.mjs 가 이 컴퓨터에 남기는 대본(writeApprovedSpec)도 채널과 맞춘다. 못 맞춰도 다음 기동 때 채널에서 다시 받는다.
function answer(done) {
  if (!done.ok) return { status: 409, ...done };
  if (done.path_id) {
    const local = fileURLToPath(new URL(`../../../verify/approved/${done.path_id}.spec.mjs`, import.meta.url));
    try {
      if (readJson(channelFile('paths', done.path_id, 'path.json'))?.status === 'approved') {
        fs.mkdirSync(path.dirname(local), { recursive: true });
        fs.copyFileSync(channelFile('paths', done.path_id, 'spec.mjs'), local);
      } else fs.rmSync(local, { force: true });
    } catch (e) { console.warn('[serve] 이 컴퓨터의 대본을 못 맞춤 —', errorBrief(e)); }
  }
  return done;
}

export default [
  {
    method: 'POST', path: /^\/sim\/verdicts\/([\w-]{1,80})\/(\d{1,4})$/,
    handle: async ({ params: [bubble, n], body, ctx }) => {
      if (!ctx.channelOn) return OFF;
      if (typeof body?.ok !== 'boolean') return { status: 400, ok: false, error: '✓ 인지 ✕ 인지 없어요' };
      const text = (typeof body.text === 'string' ? body.text.trim() : '') || null;
      if (!body.ok && !text) return { status: 400, ok: false, error: '어디가 아직 틀린지 한 줄 적어 주세요' };
      if (text?.length > TEXT_MAX) return { status: 400, ok: false, error: `너무 길어요 (최대 ${TEXT_MAX}자)` };
      const said = { bubble, n: Number(n), text };
      return answer(await (body.ok ? approveReply({ ...said, confirmed: body.confirmed === true, port: PORT }) : saveVerdict({ ...said, ok: false })));
    },
  },
  {
    method: 'POST', path: /^\/sim\/verdicts\/([\w-]{1,80})\/(\d{1,4})\/undo$/,
    handle: async ({ params: [bubble, n], ctx }) => (ctx.channelOn ? answer(await undoApproval({ bubble, n: Number(n), port: PORT })) : OFF),
  },
];
