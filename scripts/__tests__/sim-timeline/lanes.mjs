// M2-1217-AN — 타임라인 시험의 레인 지식은 전부 설정(/sim-config.json)에서 온다. 앱 이름을 여기 박지 않는다.
//   Wing · Todoboss · CareAgent 같은 새 레인이 붙어도 이 시험은 그대로 돈다.

// 설정에 적힌 모든 레인 (serve.mjs LANE_IDS 와 같은 규칙 — 끝 슬래시 리다이렉트는 고른 레인과 상관없이 모든 레인에 붙는다).
export const allLanes = (simConfig) => simConfig?.config?.apps ?? [];

// 셸이 그리는 레인 = 서버가 고른 레인(selected_lanes) · 없으면 전부 (app.js loadConfig 와 같은 규칙).
export function drawnLanes(simConfig) {
  const all = allLanes(simConfig);
  const picked = simConfig?.selected_lanes;
  return Array.isArray(picked) && picked.length ? all.filter((a) => picked.includes(a.id)) : all;
}

// 설계심 서버가 직접 서빙하는 레인인가 (externalUrl 레인은 다른 서버가 띄운다).
export const servedHere = (lane) => !lane.externalUrl;

// `/<id>` → `/<id>/` (쿼리 유지) — 레인마다 두 줄.
export const slashCases = (lanes) => lanes.flatMap(({ id }) => [[`/${id}`, `/${id}/`], [`/${id}?x=1`, `/${id}/?x=1`]]);

// 화면 한 점 (x, y) 에서 맨 위 요소가 대상 레인의 대상 요소인가. 가렸으면 무엇이 가렸는지 이름, 안 가렸으면 null.
//   targetFrame = 대상 레인의 iframe 요소. 맨 위가 iframe 이면 그 iframe 이 대상 레인의 것인지 확인한다 (다른 레인 iframe 이 덮으면 가림).
//   page.evaluate 에 그대로 넘기는 함수라 바깥 변수를 쓰지 않는다.
export function topAt([x, y, targetFrame]) {
  const e = document.elementFromPoint(x, y);
  if (!e) return 'nothing';
  if (e.tagName === 'IFRAME') return e === targetFrame ? null : `iframe#${e.id || '?'}`;
  return e.closest('[data-testid-bubble-popover]') ? 'bubble-popover' : e.tagName;
}

// 대상 레인 iframe 안에서 대상 요소 가운데의 맨 위 요소가 대상 요소(또는 그 안)인가 — 앱 안의 덮개(모달 등)까지 본다.
//   좌표는 iframe 안 좌표로 다시 잰다 (셸이 iframe 을 줄여 그려도 맞게).
export function insideTop(target) {
  const r = target.getBoundingClientRect();
  const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
  return e && target.contains(e) ? null : `in-lane:${e?.tagName ?? 'nothing'}`;
}
