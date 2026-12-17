// 화면 제안 서버 주소 (D8). 쓰는 법 = plans/sim-flow2-contract.md 3절
import fs from 'fs';
import { listProposals, proposalPage, savePick } from '../../store/proposals.mjs';
import { listBubbles } from '../../store/channel.mjs';
import { withReproposals } from '../bubble-chain.mjs';

// 시안은 오케가 올린 남의 페이지다. 두 겹으로 가둔다 (M2-1213-AP).
//   안쪽(시안) — 셸과 다른 출처(sandbox). 설계심 주소로 아무것도 못 보낸다: 요청 · 폼 · 그림 주소까지. 서버가 모든 출처에 열려 있어서 여기서 막는다.
//   바깥(틀)   — 안쪽이 갈 수 있는 주소를 시안 자신 하나로 묶는다. 시안 혼자로는 "다른 페이지로 이동"을 막을 방법이 없다.
const SANDBOX = 'sandbox allow-scripts allow-forms allow-modals';
const LIBS = 'https://fonts.googleapis.com https://fonts.gstatic.com https://cdn.jsdelivr.net https://unpkg.com https://cdnjs.cloudflare.com https://cdn.tailwindcss.com';
const pageCsp = (host) => `${SANDBOX}; default-src data: blob: 'unsafe-inline' 'unsafe-eval' ${LIBS} ${host}/bridge.js; connect-src 'none'; form-action 'none'; frame-src data: blob:; base-uri 'none'`;
const frameCsp = (url) => `${SANDBOX}; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'; frame-src ${url}`;

// 틀: 셸 ↔ 시안의 말을 나른다. 시안이 막힌 곳으로 가려다 빈 화면이 되면(bridge 의 sim:ready 없이 load) 처음 화면으로 되돌린다.
const frameHtml = (src) => `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;height:100%;overflow:hidden}iframe{display:block;border:0;width:100%;height:100%}</style>
<iframe src="${src}" title="시안"></iframe><script>
const inner = document.querySelector('iframe'); let ready = 0, loads = 0, back = 0;
addEventListener('message', (ev) => {
  if (ev.source === parent) inner.contentWindow.postMessage(ev.data, '*');
  else if (ev.source === inner.contentWindow) { if (ev.data?.type === 'sim:ready') ready++; parent.postMessage(ev.data, '*'); }
});
inner.addEventListener('load', () => { loads++; setTimeout(() => { // load 가 sim:ready 보다 먼저 올 수 있어 잠깐 기다린다
  if (ready >= loads) return;
  ready = loads;
  if (back++ < 5) inner.src = ${JSON.stringify(src)};
}, 300); });
</script>`;

// Shift+클릭으로 말풍선을 달 수 있게 bridge 를 시안의 코드보다 먼저 넣는다.
export function withBridge(html, app) {
  const tag = `<script src="/bridge.js" data-app="${app}"></script>`;
  const at = /<head(?:\s[^>]*)?>/i.exec(html) ?? /<!doctype[^>]*>/i.exec(html);
  const cut = at ? at.index + at[0].length : 0;
  return html.slice(0, cut) + tag + html.slice(cut);
}

export default [
  {
    method: 'GET', path: '/sim/proposals',
    // reproposals = 그 제안 위에 단 되물음 말풍선 (사이드바 제안 줄기 · M0-1217-RA)
    handle: ({ ctx }) => ({ ok: true, items: ctx.channelOn ? withReproposals(listProposals(), listBubbles(Infinity)) : [] }),
  },
  {
    // ?app=<레인> — 시안이 두 화면을 같이 담았으면 이 값을 보고 자기 자리만 그린다. 끝이 / 면 틀, <레인>/page 면 시안.
    // 레인을 주소 안에도 둔다 — 시안이 ?screen=2 로 옮겨 가면 물음표 뒤가 통째로 바뀌어 말풍선이 어느 화면 것인지 잃는다 (M3-1214-L).
    method: 'GET', path: /^\/sim\/proposals\/([\w-]{1,80})\/(\d{1,4})\/(?:([\w-]{0,40})\/(page))?$/,
    handle: ({ params: [bubble, n, lane, page], query, ctx, res }) => {
      const file = ctx.channelOn ? proposalPage(bubble, n) : null;
      const app = (page ? lane : query.app) ?? '', host = res.req?.headers.host ?? '';
      if (!file || !/^[\w-]{0,40}$/.test(app) || !/^[\w.:[\]-]+$/.test(host)) return { status: 404, ok: false, error: 'not_found' };
      const url = `/sim/proposals/${bubble}/${n}/${app}/page`;
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': page ? pageCsp(host) : frameCsp(host + url), 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' });
      res.end(page ? withBridge(fs.readFileSync(file, 'utf8'), app) : frameHtml(`${url}?app=${app}`));
      return undefined;
    },
  },
  {
    method: 'POST', path: /^\/sim\/picks\/([\w-]{1,80})$/,
    handle: async ({ params: [bubble], body, ctx }) => {
      if (!ctx.channelOn) return { status: 503, ok: false, error: '채널이 꺼져 있어서 저장하지 못해요' };
      if (!Number.isInteger(body?.n) || body.n < 1) return { status: 400, ok: false, error: '몇 번 제안인지 없어요' };
      const done = await savePick({ bubble, n: body.n });
      return done.ok ? done : { status: 409, ...done };
    },
  },
];
