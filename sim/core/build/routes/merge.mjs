// 합치기 서버 주소 (D10 · ③ 보내기 = D11). 쓰는 법 = plans/sim-flow2-contract.md 3절
import fs from 'fs';
import { mergeBoard, mergePage, saveAnswer, sendMerge } from '../../store/merges.mjs';
import { withBridge } from './proposal.mjs';

// ?<앱>=<sha> — 화면에 지금 떠 있는 코드
const runningOf = (query) => Object.fromEntries(Object.entries(query ?? {}).filter(([, sha]) => /^[0-9a-f]{7,40}$/.test(sha)));

// 합본도 시안처럼 두 겹으로 가둔다. 규칙의 정본 = proposal.mjs (D8) — 여기 것이 그것과 달라지면 store/__tests__/merge-send.test.mjs 가 빨강이다.
const SANDBOX = 'sandbox allow-scripts allow-forms allow-modals';
const LIBS = 'https://fonts.googleapis.com https://fonts.gstatic.com https://cdn.jsdelivr.net https://unpkg.com https://cdnjs.cloudflare.com https://cdn.tailwindcss.com';
const pageCsp = (host) => `${SANDBOX}; default-src data: blob: 'unsafe-inline' 'unsafe-eval' ${LIBS} ${host}/bridge.js; connect-src 'none'; form-action 'none'; frame-src data: blob:; base-uri 'none'`;
const frameCsp = (url) => `${SANDBOX}; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'; frame-src ${url}`;
const frameHtml = (src) => `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;height:100%;overflow:hidden}iframe{display:block;border:0;width:100%;height:100%}</style>
<iframe src="${src}" title="합본"></iframe><script>
const inner = document.querySelector('iframe'); let ready = 0, loads = 0, back = 0;
addEventListener('message', (ev) => { if (ev.source === inner.contentWindow && ev.data?.type === 'sim:ready') ready++; });
inner.addEventListener('load', () => { loads++; setTimeout(() => { // 막힌 곳으로 가려다 빈 화면이 되면 처음 화면으로
  if (ready >= loads) return;
  ready = loads;
  if (back++ < 5) inner.src = ${JSON.stringify(src)};
}, 300); });
</script>`;

export default [
  {
    // 떠 있는 코드가 시안을 그린 코드와 다르면 "낡음"이다.
    method: 'GET', path: '/sim/merges',
    handle: ({ query, ctx }) => ({ ok: true, ...(ctx.channelOn ? mergeBoard(runningOf(query), ctx.appId) : { items: [], conflicts: [] }) }),
  },
  {
    // 합본 눌러보기. ?app=<레인> — 끝이 / 면 틀, page 면 합본. 약속은 시안과 같다.
    method: 'GET', path: /^\/sim\/merges\/([\w-]{1,80})\/(page)?$/,
    handle: ({ params: [id, page], query, ctx, res }) => {
      const file = ctx.channelOn ? mergePage(id) : null;
      const app = query.app ?? '', host = res.req?.headers.host ?? '';
      if (!file || !/^[\w-]{0,40}$/.test(app) || !/^[\w.:[\]-]+$/.test(host)) return { status: 404, ok: false, error: 'not_found' };
      const url = `/sim/merges/${id}/page`;
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': page ? pageCsp(host) : frameCsp(host + url), 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' });
      res.end(page ? withBridge(fs.readFileSync(file, 'utf8'), app) : frameHtml(`${url}?app=${app}`));
      return undefined;
    },
  },
  {
    // 번호와 코드는 주소로 받는다 — 본문의 긴 숫자는 가려진다.
    method: 'POST', path: /^\/sim\/merges\/([\w-]{1,80})\/send$/,
    handle: async ({ params: [id], query, ctx }) => {
      if (!ctx.channelOn) return { status: 503, ok: false, error: '채널이 꺼져 있어서 보내지 못해요' };
      const done = await sendMerge({ id, running: runningOf(query), appId: ctx.appId });
      return done.ok ? done : { status: 409, ...done };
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
