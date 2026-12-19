// sim/core/shell/lane-host.js — M0-1219-C · U5: 웹 화면(iframe)이 아닌 레인(대화 · 이벤트 …)을 셸 칸에 끼운다.
// 무엇을 그리는지는 lanes/<종류>/ 가 안다. 여기는 칸에 넣기 · 자료 받기(feed) · 사진 청하기 · 새 길 · 못 하는 까닭 한 줄만.
// 앱 설정 apps[] 한 칸: { id, label, kind: "chat"|"events", chat|events: {…}, snapshot?, feed: "<말 · 이벤트 목록을 주는 주소>" }
//   kind 가 없으면 web. feed 응답 = 목록 [...] 또는 { items: [...] } (늘 전체 목록).

const LANE_POLL_MS = 1000;
const laneKind = (app) => app?.kind ?? 'web';
const isWebLane = (app) => laneKind(app) === 'web';
const laneKindOf = (id) => laneKind((state.config?.apps ?? []).find((a) => a.id === id));
const webLaneIds = () => state.appIds.filter((id) => laneKindOf(id) === 'web');
// 화면에서 그 레인이 차지한 자리 — 종류를 모르고 자리만 볼 때.
const laneView = (ref) => ref?.iframe ?? ref?.host?.view ?? null;

// 지도의 화면마다 레인 칸을 하나로: lane 이 있으면 lane · 없으면 옛 칸 app. 셸 나머지는 app 만 읽는다.
function mapWithLanes(map) {
  if (!Array.isArray(map?.screens)) return map ?? null;
  return { ...map, screens: map.screens.map((s) => (s?.lane ? { ...s, app: s.lane } : s)) };
}

let laneMakerOf = () => null;
let laneLoadError = null;
// 웹이 아닌 레인이 있는 앱만 부른다. 못 불러오면 그 칸에 까닭이 뜬다.
async function loadLaneMakers(apps) {
  if (apps.every(isWebLane)) return;
  try { ({ laneMaker: laneMakerOf } = await import('/shell/lanes/index.mjs')); } catch (e) { laneLoadError = e.message || String(e); }
}

// 칸 하나. why(글) = 까닭 한 줄 (같은 key 끼리 바꿔 쓴다 · null 이면 지움).
function mountLane(app) {
  const notes = h('div', { class: 'lane-notes', role: 'status', 'data-testid-lane-notes': app.id });
  const slot = h('div', { class: 'lane-slot' });
  const view = h('div', { class: 'lane-view', 'data-testid-lane-view': app.id, 'data-lane-kind': laneKind(app) }, [notes, slot]);
  const said = new Map();
  const host = { id: app.id, view, lane: null, items: [], past: lanePastRead(app.id), dirty: false };
  host.why = (key, text) => {
    if ((said.get(key) ?? null) === (text ?? null)) return;
    if (text) said.set(key, text); else said.delete(key);
    notes.replaceChildren(...[...said].map(([k, t]) => h('div', { class: 'lane-note', 'data-testid-lane-note': k }, t)));
  };
  // 줄 하나는 아직 못 고른다 — 조용히 넘기지 않고 까닭을 적는다.
  view.addEventListener('click', (e) => {
    if (!e.shiftKey) return;
    e.preventDefault(); e.stopPropagation();
    host.why('pick', lanePickWhy([app.id]));
  }, true);
  const make = laneMakerOf(laneKind(app));
  if (!make) { host.why('kind', laneLoadError ? '그리는 코드를 못 불러왔어요 — ' + laneLoadError : `이 종류의 화면은 아직 못 띄워요 (${laneKind(app)})`); return host; }
  try {
    const lane = make(app, {});
    slot.append(lane.mount());
    host.lane = lane;
  } catch (e) { host.why('config', '설정이 맞지 않아 못 띄웠어요 — ' + (e.message || e)); return host; }
  if (!app.feed) host.why('feed', '자료가 들어올 곳(feed)이 설정에 없어요');
  else laneTick(host, app);
  return host;
}

async function laneTick(host, app) {
  await lanePull(host, app);
  setTimeout(() => laneTick(host, app), LANE_POLL_MS);
}
async function lanePull(host, app) {
  try {
    const r = await fetch(app.feed, { cache: 'no-store' });
    if (!r.ok) throw new Error('응답 ' + r.status);
    const body = await r.json();
    const items = Array.isArray(body) ? body : body?.items;
    if (!Array.isArray(items)) throw new Error('목록이 아니에요');
    host.why('feed', null);
    if (JSON.stringify(items) === JSON.stringify(host.items)) return;
    host.items = items;
    laneShow(host);
  } catch (e) { host.why('feed', '자료를 못 받았어요 — ' + (e.message || e)); }
}

// 앞 길의 줄 수와 그 마지막 줄 { n, last } — 창을 새로 열어도 앞 길 것이 되살아나지 않게 이 탭에 기억한다.
const LANE_PAST_KEY = (id) => 'sim.lane.past.' + id;
function lanePastRead(id) {
  try { return JSON.parse(window.sessionStorage.getItem(LANE_PAST_KEY(id))) ?? { n: 0 }; } catch (_) { return { n: 0 }; }
}
function lanePastSet(host, n) {
  host.past = n ? { n, last: laneSig(host.items[n - 1]) } : { n: 0 };
  try { window.sessionStorage.setItem(LANE_PAST_KEY(host.id), JSON.stringify(host.past)); } catch (_) {}
}
// 줄 전체를 담아 두면 번호 · 토큰이 저장소에 남는다 — 같은지만 볼 짧은 값으로.
function laneSig(x) {
  let v = 5381;
  for (const c of JSON.stringify(x ?? null)) v = (Math.imul(v, 33) ^ c.codePointAt(0)) >>> 0;
  return v;
}
// 앞 길의 것은 빼고 보인다. 받는 쪽이 목록을 비웠으면(앞 길의 마지막 것이 그 자리에 없으면) 전부 새 것이다.
function laneShow(host) {
  if (host.past.n && laneSig(host.items[host.past.n - 1]) !== host.past.last) lanePastSet(host, 0);
  host.why('past', host.past.n ? `앞 길의 ${host.past.n}줄은 숨겼어요` : null);
  host.dirty = true;
  try { host.lane.update(host.items.slice(host.past.n)); host.why('draw', null); } catch (e) { host.why('draw', '그리지 못했어요 — ' + (e.message || e)); }
}

// [새 길 시작] — 지금까지 온 것은 앞 길의 것이다. 앱 설정이 처음 화면 확인을 이 레인에 걸었으면 못 한다고 적는다.
async function startLanesAnew() {
  await Promise.all(selectedApps().filter((a) => !isWebLane(a)).map(async (app) => {
    const host = frameRefs[app.id]?.host;
    if (!host?.lane) return;
    if (app.feed) await lanePull(host, app);
    lanePastSet(host, host.items.length);
    host.why('pick', null);
    laneShow(host);
    host.dirty = false;
    const asked = (state.config?.replay?.app_reset?.start ?? []).some((r) => r.lane === app.id);
    host.why('start', asked ? '이 레인은 처음 화면인지 확인하지 못해요' : null);
  }));
}

// 사진 청하기 — 웹 레인은 앱 안의 bridge 에, 그 밖의 레인은 레인 자신에게. 답은 둘 다 sim:bubble-shot 하나로 온다.
function requestLaneShot(appId, { bubbleId, width, step = null }) {
  const ref = frameRefs[appId];
  if (ref?.iframe) {
    try { ref.iframe.contentWindow.postMessage({ type: 'sim:request-shot', bubbleId, ...(width ? { width } : {}) }, '*'); } catch (_) {}
    return;
  }
  const host = ref?.host;
  if (!host) return;
  if (!host.lane) { host.why('shot', '화면을 못 띄워서 사진도 없어요'); return; }
  try {
    const { png } = host.lane.snapshot(step);
    host.why('shot', null);
    const img = new Image();
    img.onload = () => window.postMessage({ type: 'sim:bubble-shot', app: appId, bubbleId, dataUrl: png, w: img.width, h: img.height }, window.location.origin);
    img.onerror = () => host.why('shot', '사진을 못 만들었어요');
    img.src = png;
  } catch (e) { host.why('shot', '사진을 못 만들었어요 — ' + (e.message || e)); }
}
// 지난 사진 뒤로 새로 온 것이 있는 레인 (단계 사진감).
function takeChangedLanes() {
  return state.appIds.filter((id) => {
    const host = frameRefs[id]?.host;
    if (!host?.lane || !host.dirty) return false;
    host.dirty = false;
    return true;
  });
}

// 줄을 고를 수 없는 레인들 · 그 까닭.
const unpickableLanes = () => state.appIds.filter((id) => laneKindOf(id) !== 'web');
const lanePickWhy = (ids) => `${ids.map(laneLabel).join(', ')} 안의 한 줄은 고를 수 없어요 — [화면 전체]로 골라 주세요.`;
