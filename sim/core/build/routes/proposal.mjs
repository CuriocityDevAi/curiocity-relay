// 화면 제안 서버 주소 (D8). 쓰는 법 = plans/sim-flow2-contract.md 3절
import fs from 'fs';
import { listProposals, proposalPage, savePick } from '../../store/proposals.mjs';

// 시안은 오케가 올린 남의 페이지다. 셸과 다른 출처로 가두고(sandbox) 서버에 말을 못 걸게 한다(connect-src · form-action)
// — 서버가 모든 출처에 열려 있어서, 안 막으면 시안이 셸 페이지에서 토큰을 읽어 승인 주소를 부를 수 있다.
const CAGE = "sandbox allow-scripts allow-forms allow-modals; connect-src 'none'; form-action 'none'; frame-src data: blob:";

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
    handle: ({ ctx }) => ({ ok: true, items: ctx.channelOn ? listProposals() : [] }),
  },
  {
    // ?app=<레인> — 시안이 두 화면을 같이 담았으면 이 값을 보고 자기 자리만 그린다.
    method: 'GET', path: /^\/sim\/proposals\/([\w-]{1,80})\/(\d{1,4})\/$/,
    handle: ({ params: [bubble, n], query, ctx, res }) => {
      const file = ctx.channelOn ? proposalPage(bubble, n) : null;
      const app = query.app ?? '';
      if (!file || !/^[\w-]{0,40}$/.test(app)) return { status: 404, ok: false, error: 'not_found' };
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': CAGE, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' });
      res.end(withBridge(fs.readFileSync(file, 'utf8'), app));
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
