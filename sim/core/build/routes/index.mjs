// sim/core/build/routes/index.mjs — M3-1213-T: 설계심 2차 서버 주소표. 화면마다 자기 파일에 주소를 적고 여기서 모은다.
// 약속 = plans/sim-flow2-contract.md
//
// 한 줄 = { method, path, handle, use? }
//   path   글자 그대로이거나 정규식(괄호로 잡은 것이 params)
//   handle ({ params, query, body, ctx, res }) → 보낼 JSON. status 를 넣으면 그 번호로 답한다. 직접 답했으면 undefined.
//   쓰는 요청(GET 이 아닌 것)은 셸 토큰이 있어야 하고, 성공하면 "사용"으로 센다(1시간 자동 종료가 미뤄진다). 사람이 누른 것이 아니면 use: false.
import fs from 'fs';
import path from 'path';
import { entryOf, errorBrief, maskPaths } from '../../observer/log-safe.mjs';
import updates from './updates.mjs';
import reply from './reply.mjs';
import verdict from './verdict.mjs';
import proposal from './proposal.mjs';
import merge from './merge.mjs';
import library from './library.mjs';
import intake from './intake.mjs';
import resetApp from './app-reset.mjs';

const ROUTES = [...updates, ...reply, ...verdict, ...proposal, ...merge, ...library, ...intake, ...resetApp];

export function matchRoute(routes, method, urlPath) {
  for (const route of routes) {
    if (route.method !== method) continue;
    if (typeof route.path === 'string') {
      if (route.path === urlPath) return { route, params: [] };
      continue;
    }
    const m = route.path.exec(urlPath);
    if (!m) continue;
    try { return { route, params: m.slice(1).map((v) => (v === undefined ? v : decodeURIComponent(v))) }; } catch { return null; } // 깨진 주소
  }
  return null;
}

// ds-core.mjs 의 lastInboxWrite 가 sim-inbox 바로 아래 *.json 의 시각을 본다. 파일 하나를 덮어써서 쌓이지 않게 한다.
export function markUse(inboxDir, what) {
  fs.writeFileSync(path.join(inboxDir, 'last-use.json'), JSON.stringify({ at: new Date().toISOString(), what }));
}

/** 주소표에 있으면 답하고 true. ctx 는 serve.mjs 가 만든다. */
export async function handleRoute({ req, res, method, urlPath, query }, ctx, routes = ROUTES) {
  const hit = matchRoute(routes, method, urlPath);
  if (!hit) return false;
  const { route, params } = hit;
  const writes = method !== 'GET';
  if (writes && !ctx.tokenOk(req)) { ctx.reject403(res); return true; }
  try {
    const body = writes ? ctx.scrub(await ctx.readBody(req)) : null;
    const out = await route.handle({ params, query, body, ctx, res });
    if (writes && route.use !== false && out?.ok !== false) markUse(ctx.inboxDir, route.method + ' ' + urlPath);
    if (out === undefined) return true;
    const { status = 200, ...json } = out;
    ctx.sendJson(res, status, json);
  } catch (e) {
    console.warn('[serve]', method, entryOf(urlPath, query), '실패 —', errorBrief(e));
    if (!res.headersSent) ctx.sendJson(res, 500, { ok: false, error: maskPaths(e?.message || e) });
    else res.destroy();
  }
  return true;
}
