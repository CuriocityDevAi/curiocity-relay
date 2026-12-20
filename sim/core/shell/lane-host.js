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

// 다리가 말을 걸어 온 칸들.
const bridgedLanes = new Set();
// 그 칸의 화면이 떴는가 (M2-1219-AW). 설정 apps[].ready_when(CSS 자리)이 있으면 그것이 보일 때, 없으면 무엇이든 보일 때.
//   요소 수만 세면 로그인처럼 작은 화면을 "안 떴음" 으로 읽는다. 요소가 많으면 글이 없어도(어두운 대기 화면 등) 뜬 것으로 본다.
const LANE_MARKS = 'input,button,select,textarea,img,svg,canvas,video';
function laneUp(doc, readyWhen) {
  const body = doc.body;
  if (!body) return false;
  const shows = (css) => [...doc.querySelectorAll(css)].some((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
  if (readyWhen) return shows(readyWhen);
  return body.querySelectorAll('*').length >= 5 || Boolean(body.innerText?.trim()) || shows(LANE_MARKS);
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
  const host = { id: app.id, view, lane: null, items: [], past: lanePastRead(app.id), dirty: false, back: null, seen: new WeakMap() };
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
  if (!host.back) { laneMark(host); host.dirty = true; } // 되돌려 보는 동안 온 것은 어느 단계의 사진에도 안 담는다
  const back = laneBackView(host);
  host.why('back', back.why);
  try { if (back.rows) host.lane.rewind(back.rows); else host.lane.update(host.items.slice(host.past.n)); host.why('draw', null); } catch (e) { host.why('draw', '그리지 못했어요 — ' + (e.message || e)); }
}

// ── 단계로 되돌리기 ── 레인이 rewind(그때 떠 있던 줄)를 내놓으면 그때 모습으로, 안 내놓으면 까닭 한 줄.
// 단계마다 그 단계가 끝날 때 떠 있던 줄의 자리 { from, to, last } 를 적어 둔다 (창을 새로 열면 없다).
function laneMark(host) {
  const step = walkRecord().steps.at(-1), from = host.past.n, to = host.items.length;
  if (!step || (host.seen.get(step)?.from ?? from) !== from) return; // 새 길이 이미 시작됐으면 앞 길의 기억은 그대로
  host.seen.set(step, { from, to, last: laneSig(host.items[to - 1]) });
}
function laneBackView(host) {
  if (!host.back) return { rows: null, why: null };
  const at = host.seen.get(host.back);
  const known = at && (!at.to || laneSig(host.items[at.to - 1]) === at.last);
  const later = known ? host.items.length - at.to : 0;
  if (known && !later && at.from === host.past.n) return { rows: null, why: null }; // 그 뒤로 온 것이 없다 — 지금이 그때 모습이다
  if (typeof host.lane.rewind !== 'function') return { rows: null, why: '이 칸은 앞 단계로 되돌리지 못해요 — 지금까지 온 것이 다 보여요' };
  if (!known) return { rows: null, why: `${host.back.n}단계 때 어디까지 왔는지 알 수 없어요 — 지금까지 온 것이 다 보여요` };
  return { rows: host.items.slice(at.from, at.to), why: later ? `${host.back.n}단계 때 모습이에요 — 뒤에 온 ${later}줄은 숨겼어요` : null };
}
const laneHosts = () => state.appIds.map((id) => frameRefs[id]?.host).filter((host) => host?.lane);
// n단계로. 마지막 단계면 지금 모습 그대로다.
function rewindLanes(n) {
  const { steps } = walkRecord();
  const back = n < steps.length ? steps[n - 1] ?? null : null;
  for (const host of laneHosts()) if (host.back !== back) { host.back = back; laneShow(host); }
}
// 새 단계를 걸었다 — 되돌려 보던 레인은 지금으로 돌아온다.
function lanesWalkOn() {
  for (const host of laneHosts()) if (host.back) { host.back = null; laneShow(host); } else laneMark(host);
}

// [새 길 시작] — 지금까지 온 것은 앞 길의 것이다. 앱 설정이 처음 화면 확인을 이 레인에 걸었으면 못 한다고 적는다.
async function startLanesAnew() {
  await Promise.all(selectedApps().filter((a) => !isWebLane(a)).map(async (app) => {
    const host = frameRefs[app.id]?.host;
    if (!host?.lane) return;
    if (app.feed) await lanePull(host, app);
    lanePastSet(host, host.items.length);
    host.why('pick', null);
    host.back = null;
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
    if (!host?.lane || !host.dirty || host.back) return false;
    host.dirty = false;
    return true;
  });
}

// 줄을 고를 수 없는 레인들 · 그 까닭.
const unpickableLanes = () => state.appIds.filter((id) => laneKindOf(id) !== 'web');
const lanePickWhy = (ids) => `${ids.map(laneLabel).join(', ')} 안의 한 줄은 고를 수 없어요 — [화면 전체]로 골라 주세요.`;

// ── 칸이 많을 때의 배치 (M1-1219-AY) ── 칸은 자기 크기를 지키고, 한 줄에 안 들어가면 다음 줄로 넘어간다.
// 크기와 순서는 앱마다 이 브라우저에 기억한다. 처음 순서 · 크기 = 설정의 apps[] 차례 · frameDefault (big 인 칸은 laneBigGrow 만큼 크게).
// 칸을 옮겨도 DOM 은 그대로 두고 CSS order 만 바꾼다 — 안의 화면을 떼었다 붙이면 처음부터 다시 뜬다.
const LANE_WRAP_FROM = 4;
const LANE_MIN_W = 300, LANE_EDGE = 2; // index.html .frame 의 최소 폭 · 좌우 테두리
const lanesWrap = () => state.appIds.length + (state.offLaneIds?.length ?? 0) >= LANE_WRAP_FROM;
const laneBoxIds = () => [...selectedApps(), ...offApps()].map((a) => a.id);
const LANE_LAYOUT_KEY = () => 'sim.lanes.' + (state.config?.id ?? '');
let laneLayout = { order: null, size: {} };
const laneFirst = {}; // 칸 id -> 설정이 정한 처음 { frame, device }

// 기억한 순서에서 없어진 칸은 빼고, 새로 생긴 칸은 설정의 제자리에 끼운다.
function laneOrderOf(saved, ids) {
  const out = (Array.isArray(saved) ? saved : []).filter((id, i, all) => ids.includes(id) && all.indexOf(id) === i);
  ids.forEach((id, i) => { if (!out.includes(id)) out.splice(i, 0, id); });
  return out;
}
const laneSwapped = (order, a, b) => order.map((id) => (id === a ? b : id === b ? a : id));
const laneOrder = () => laneOrderOf(laneLayout.order, laneBoxIds());

// 칸의 배율. 많을 때는 저마다 제 크기(본문보다 넓을 때만 본문 폭까지) · 적을 때는 다 같은 배율(shellFit).
function laneFit(id) {
  if (!lanesWrap()) return state.shellFit || 1.0;
  const room = document.querySelector('.frames')?.clientWidth;
  return room ? Math.min(1, (room - LANE_EDGE) / state.frame[id].w) : 1;
}

// 처음 크게 보일 칸 (설정 apps[].big · 구성의 layout.big · M1-1219-BR): 큰 칸끼리 첫 줄을 채우도록 키우는 배율 (1 ~ 2).
//   나머지 칸은 제 크기 그대로 다음 줄로 간다. 큰 칸이 없으면 1.
const LANE_BIG_MAX = 2;
function laneBigGrow(apps, room = laneRoom()) {
  const big = apps.filter((a) => a.big && state.frame[a.id]);
  if (!big.length || !(room > 0)) return 1;
  const w = big.reduce((n, a) => n + (a.frameDefault?.w ?? state.frame[a.id].w) + LANE_EDGE, 0);
  const gaps = LANE_GAP * (big.length - 1) + LANE_SLACK;
  return Math.max(1, Math.min(LANE_BIG_MAX, (room - gaps) / w));
}
const LANE_GAP = 12, LANE_SLACK = 16, LANE_SETTLE_MS = 250; // index.html .frames 의 gap · 칸이 커져 세로 스크롤 막대가 생겨도 한 줄에 남게
// 칸들이 놓일 폭. 칸을 그리기 전이면 셸 본문 폭.
const laneRoom = () => document.querySelector('.frames')?.clientWidth || document.querySelector('.stage-row')?.clientWidth || document.querySelector('main')?.clientWidth || window.innerWidth;

// 설정을 읽은 뒤 · 처음 그리기 전에 한 번 (app.js loadConfig).
function laneLayoutLoad() {
  if (!lanesWrap()) return;
  let saved = null;
  try { saved = JSON.parse(window.localStorage.getItem(LANE_LAYOUT_KEY())); } catch (_) {}
  laneLayout = { order: saved?.order ?? null, size: Object.fromEntries(offApps().filter((a) => saved?.size?.[a.id]).map((a) => [a.id, saved.size[a.id]])) }; // 꺼진 칸의 크기도 잊지 않는다
  for (const app of selectedApps()) {
    if (!state.frame[app.id]) continue;
    if (app.frameDefault?.w && app.frameDefault?.h) state.frame[app.id] = { w: app.frameDefault.w, h: app.frameDefault.h };
    laneFirst[app.id] = { frame: state.frame[app.id], device: state.device[app.id], base: state.frame[app.id] };
    const s = saved?.size?.[app.id];
    if (!(s?.w > 0 && s?.h > 0)) continue;
    laneLayout.size[app.id] = s;
    state.frame[app.id] = { w: Math.min(s.w, Math.max(window.screen.width, app.frameDefault?.w ?? 820) + LANE_EDGE), h: Math.min(s.h, window.screen.height * 3) }; // 터무니없이 큰 기억은 여기까지만
    const preset = app.presets?.[s.preset];
    if (preset) state.device[app.id] = { w: preset.w, h: preset.h };
  }
  laneBigFit(laneRoom());
}
// 큰 칸의 처음 크기를 폭에 맞춘다: 설정을 읽을 때 한 번(어림) · 칸을 다 그린 뒤 실제 폭으로 한 번 (laneArrange). 사람이 정한 크기(기억)는 그대로.
function laneBigFit(room) {
  const big = selectedApps().filter((a) => a.big && laneFirst[a.id]);
  if (!big.length) return [];
  const grow = laneBigGrow(big.map((a) => ({ ...a, frameDefault: laneFirst[a.id].base })), room);
  return big.map((a) => {
    const base = laneFirst[a.id].base, frame = { w: Math.round(base.w * grow), h: Math.round(base.h * grow) };
    laneFirst[a.id] = { ...laneFirst[a.id], frame };
    if (!laneLayout.size[a.id]) state.frame[a.id] = frame;
    return a.id;
  });
}
function laneLayoutSave() {
  try { window.localStorage.setItem(LANE_LAYOUT_KEY(), JSON.stringify(laneLayout)); } catch (_) {}
}
// 사람이 칸 크기를 바꿨다 (손잡이 · 해상도 고르기).
function laneSizeKeep(id, preset = laneLayout.size[id]?.preset) {
  if (!lanesWrap()) return;
  laneLayout.size[id] = { ...state.frame[id], preset };
  laneLayoutSave();
}
function laneReset() {
  laneLayout = { order: null, size: {} };
  try { window.localStorage.removeItem(LANE_LAYOUT_KEY()); } catch (_) {}
  for (const [id, first] of Object.entries(laneFirst)) {
    state.frame[id] = first.frame;
    state.device[id] = first.device;
    const sel = frameRefs[id]?.presetSel;
    if (sel) sel.selectedIndex = 0;
    applyFrameSize(id);
  }
  lanePlace();
}

const laneBoxes = () => [...document.querySelectorAll('.frames > section.frame')];
function lanePlace() {
  const order = laneOrder();
  for (const box of laneBoxes()) {
    const at = order.indexOf(box.dataset.app);
    box.style.order = String(at + 1);
    for (const btn of box.querySelectorAll('[data-lane-move]')) {
      btn.setAttribute('aria-disabled', String(!order[at + Number(btn.dataset.laneMove)]));
      btn.setAttribute('aria-label', `${laneLabel(box.dataset.app)} 칸을 ${btn.dataset.laneMove < 0 ? '앞으로' : '뒤로'} (지금 ${order.length}칸 가운데 ${at + 1}번째)`);
    }
  }
  window.dispatchEvent(new Event('resize')); // 칸 위에 얹힌 것들이 새 자리를 따라온다
}
function laneSwap(a, b) {
  if (!a || !b || a === b) return;
  laneLayout.order = laneSwapped(laneOrder(), a, b);
  laneLayoutSave();
  lanePlace();
}

// 다 만든 칸들에 줄 바꿈 · 옮기는 단추 · 끌기 · [처음대로] 를 단다 (app.js renderFramesInto 가 처음 한 번).
function laneArrange(wrap) {
  if (!lanesWrap()) return;
  wrap.classList.add('lanes-wrap');
  const bigFit = () => { for (const id of laneBigFit(wrap.clientWidth)) applyFrameSize(id); };
  bigFit();
  setTimeout(bigFit, LANE_SETTLE_MS); // 칸이 커져 세로 스크롤 막대가 생기는 등 폭이 자리 잡은 뒤 한 번 더
  for (const box of wrap.querySelectorAll('section.frame')) {
    const id = box.dataset.app, head = box.querySelector('.frame-head');
    if ((state.config?.apps ?? []).find((a) => a.id === id)?.big) box.dataset.laneBig = '1';
    const move = (by, sign) => h('button', { class: 'lane-move', 'data-lane-move': String(by), onClick: () => { const order = laneOrder(); laneSwap(id, order[order.indexOf(id) + by]); } }, sign);
    head.prepend(h('span', { class: 'lane-moves' }, [move(-1, '←'), move(1, '→')]));
    laneDrag(head, box);
    const sel = frameRefs[id]?.presetSel, preset = laneLayout.size[id]?.preset;
    if (sel && preset != null) sel.value = String(preset);
  }
  wrap.prepend(h('div', { class: 'lanes-bar' }, [
    h('span', {}, '칸 머리줄을 다른 칸으로 끌면 자리가 바뀌고, 오른쪽 아래 모서리를 끌면 크기가 바뀌어요'),
    h('button', { class: 'lanes-reset', 'data-testid-lanes-reset': '1', title: '칸의 순서와 크기를 처음대로 돌려요', onClick: laneReset }, '처음대로'),
  ]));
  lanePlace();
}

// 끄는 동안에는 안의 화면들이 마우스를 먹지 않게 한다 (칸이 줄을 바꾸면 마우스가 옆 칸 위에 놓인다).
const laneBusy = (on) => document.querySelector('.frames')?.classList.toggle('lanes-busy', on);

// 머리줄 끌기. 손가락은 화면을 미는 데 쓰므로 단추로 옮긴다.
function laneDrag(head, box) {
  let from = null, moving = false, spot = null;
  const mark = (next) => { spot?.classList.remove('lane-drop'); spot = next; spot?.classList.add('lane-drop'); };
  const end = (drop) => {
    if (!from) return;
    const to = drop && moving ? spot?.dataset.app : null;
    try { head.releasePointerCapture(from.id); } catch (_) {}
    from = null; moving = false;
    mark(null);
    box.classList.remove('lane-moving');
    laneBusy(false);
    window.removeEventListener('keydown', onKey, true);
    if (to) laneSwap(box.dataset.app, to);
  };
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(false); } };
  head.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.button !== 0 || e.target.closest('button,select,input,a')) return;
    from = { id: e.pointerId, x: e.clientX, y: e.clientY };
    head.setPointerCapture(e.pointerId);
    window.addEventListener('keydown', onKey, true);
  });
  head.addEventListener('pointermove', (e) => {
    if (!from) return;
    if (!moving) {
      if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < 6) return;
      moving = true;
      box.classList.add('lane-moving');
      laneBusy(true);
    }
    if (e.clientY < 48) window.scrollBy(0, -24); else if (e.clientY > window.innerHeight - 48) window.scrollBy(0, 24);
    mark(laneBoxes().find((x) => {
      const r = x.getBoundingClientRect();
      return x !== box && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    }) ?? null);
  });
  head.addEventListener('pointerup', () => end(true));
  head.addEventListener('pointercancel', () => end(false));
}
