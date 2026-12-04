// sim/core/shell/app.js
// 설계심 셸 — 제품 무관. 어댑터는 /sim-config.json 로 가져오고, 이름표도 서버가 내려준다.
// bridge(sim:ui/sim:do/sim:select) · 스텝 기록 · 점프 · 말풍선 · 제안 · 승인 · ⌘O/⌘A 단축키.
//
// 저장 엔드포인트(serve.mjs 가 ~/curiocity-live/sim-inbox/ 로 디스크에 기록):
//   POST /sim/inbox           { at, trace, selection, bubble, step, pathId }
//   POST /sim/approvals       { at, pathId, version, trace }
//   POST /sim/path-status     { at, pathId, status, trace }
// GET  /sim/proposals?app=<id>   제안 목록(배열)
// GET  /sim-config.json          현재 어댑터 config + names
//
// 테스트 계약(스텝 트레이스 v2): CONTRACT v2 §7 참조.
//   steps: [{ n, app, kind, selector, testid, name, value, screen, viewport, serverState }]

// R-α4 · M0-1201-M: 레인 ID 는 매니페스트(apps[]) 에서 받는다. 코어는 하드코딩 없음.
// R-α5a · M0-1201-P: /sim-config.json 의 selected_lanes · off_lanes 를 읽어 선택된 레인만 그린다.
const SHELL_BUBBLE_STORAGE = '__shell_bubbles__';
const SHELL_STEPS_STORAGE = '__shell_steps__';

// iframe URL 결정: externalUrl > mountPath > 기본 /<id>/index.html.
//   externalUrl: 완전한 외부 URL (견본 앱이나 폰 미리보기용)
//   mountPath: 같은 origin 내 특수 경로 (expo-router baseUrl 등 앱 요구)
//   기본: iframeBase + id + '/index.html' (`iframeBase` 아티팩트 모드용)
function iframeUrlFor(app) {
  if (app && typeof app.externalUrl === 'string' && app.externalUrl.length > 0) {
    return app.externalUrl.endsWith('/') ? app.externalUrl : app.externalUrl;
  }
  if (app && typeof app.mountPath === 'string' && app.mountPath.length > 0) {
    return app.mountPath.endsWith('/') ? app.mountPath : app.mountPath + '/';
  }
  const iframeBase = (typeof window !== 'undefined' && window.__sim_iframe_base__) || '/';
  return iframeBase + app.id + '/index.html';
}

// 레인 라벨 표시 — "<레인 label> 화면 전체" 같은 문구를 쓸 때 사용.
function laneLabel(appId) {
  const app = (state.config?.apps ?? []).find((a) => a.id === appId);
  return app?.label ?? appId;
}

// R-α5a · M0-1201-P: 선택된 레인에 해당하는 app 객체만 반환.
//   state.appIds 가 비어 있으면 (초기화 전) 전체를 반환해 과거 흐름과 호환.
function selectedApps() {
  const all = state.config?.apps ?? [];
  if (!Array.isArray(state.appIds) || state.appIds.length === 0) return all;
  return all.filter((a) => state.appIds.includes(a.id));
}

// R-α5a · M0-1201-P: 꺼진 레인의 app 객체 (OFF placeholder 렌더용).
function offApps() {
  const all = state.config?.apps ?? [];
  const off = state.offLaneIds ?? [];
  if (off.length === 0) return [];
  return all.filter((a) => off.includes(a.id));
}

// 설계심 셸 버전 표식. 같은 브라우저 프로필로 여러 번 연 상태에서 앱이 묵은 토큰·세션
// localStorage 값에 걸려 초기화에서 멈추는 문제. 셸 부팅 때 버전이 바뀌면 매니페스트에
// 선언된 reset_keys 를 비워 앱이 처음 상태로 복귀한다. 어떤 키를 비울지는 매니페스트
// (config.reset_keys) 에만 있다. A4 — 코어는 앱을 모른다.
const SHELL_BOOT_VER = 'M0-1201-M';

// M3-1201-F: 설계 칸(cell) 식별자 → 한국어 라벨.
// 출처 순서: 공식 명칭표(names/*.json spec 역인덱스) → 매니페스트 cell_labels → 원문 식별자(last resort).
// A4 — 코어는 앱을 모른다. 라벨 사전은 sim.config.json 의 cell_labels 블록에만.
function buildCellIndex(names) {
  const idx = {};
  for (const table of Object.values(names || {})) {
    if (!table) continue;
    for (const row of Object.values(table)) {
      if (!row.spec || !row.ko) continue;
      for (const cell of row.spec.split(',').map((s) => s.trim()).filter(Boolean)) {
        if (!idx[cell]) idx[cell] = row.ko;
      }
    }
  }
  return idx;
}

function cellLabel(cellId) {
  const idx = buildCellIndex(state.names);
  const appLabels = (state.config && state.config.cell_labels) || {};
  return idx[cellId] || appLabels[cellId] || cellId;
}
function resetBootStorage(resetKeys) {
  const out = { ver: SHELL_BOOT_VER, prevVer: null, reset: false, cleared: [], error: null };
  try {
    const prev = window.localStorage.getItem('__shell_boot_ver__');
    out.prevVer = prev;
    if (prev !== SHELL_BOOT_VER) {
      for (const k of (resetKeys || [])) {
        if (window.localStorage.getItem(k) != null) {
          out.cleared.push(k);
          window.localStorage.removeItem(k);
        }
      }
      window.localStorage.setItem('__shell_boot_ver__', SHELL_BOOT_VER);
      out.reset = true;
    }
  } catch (e) {
    out.error = e.message || String(e);
  }
  return out;
}

// ─────────────────────────── 상태 ─────────────────────────────────────────
// R-α4: 레인 ID 가 매니페스트에서 올 때까지 state 는 최소 뼈대만. loadConfig 가 레인별
// device/frame/viewport/names 테이블을 채운다.
const state = {
  config: null,
  appIds: [],       // R-α5a: 선택된 레인만 (꺼진 레인 제외)
  allLaneIds: [],   // R-α5a: 매니페스트의 전체 레인 (badge · off placeholder 용)
  offLaneIds: [],   // R-α5a: 꺼진 레인 (셸이 "진짜 API 로 대신 움직임" 안내 1칸)
  names: {},      // appId → { testid → { ko, code, screen } }
  steps: [],
  currentStep: 0,
  sel: [],
  draft: '',
  bubbles: [],
  pathOpen: false,
  propOpen: false,
  paths: [],
  pathId: null,
  pathStatuses: {},
  proposals: [],
  propVer: 0,
  approved: false,
  armed: null,
  mapOpen: true,
  // R-β1 · M1-1203-R: 액션 지도 — 화면 박스 + 액션 줄.
  //   actionMap 은 build/action-map.json 을 serve.mjs 가 /sim-config.json 응답에 실어 보낸 것.
  //   null 이면 옛 구성(단계/화면 토글)은 폐지했으므로 "지도 데이터 없음" 안내만.
  actionMap: null,
  // R-β3 · M1-1203-U: 가로 흐름 배치 · 접기/펼치기 상태.
  //   mapExpandedParents: Set<actionId> — 레벨 3 자식 펼친 부모 액션.
  //   mapExpandedMore: Set<screenId> — "+N 개 더" 펼친 화면.
  mapExpandedParents: new Set(),
  mapExpandedMore: new Set(),
  screenExpanded: new Set(),  // R062: 화면 들어간 순간 펼침. Set<screenId>.
  testidToScreenId: null,    // R062: (app:testid) → screenId 역인덱스. loadConfig 후 채워짐.
  testMode: 'free',  // V-2 (M3-1202-F): 'free' | 'scenario'
  // R060: 맵 레인 바디 최대 높이(px) · 손잡이 끌기로 조절 · localStorage 저장.
  mapBodyHeight: 320,
  // R060: [선택된 액션만/전체] 토글 · localStorage 저장.
  showSelectedOnly: false,
  editingBubbleId: null,
  editDraft: '',
  undoBubble: null,
  // V-1 (M3-1202-D): 지도 노드 💬 클릭으로 열리는 말풍선 사이드 패널의 대상 스텝.
  //   null = 닫힘. 숫자 = 그 step 의 말풍선 목록을 사이드 패널에 띄움.
  bubbleSidePanelStep: null,
  // V-1 (M3-1202-D): 지도 노드 사이 ＋ 클릭으로 열리는 EVENT 선택 메뉴 위치.
  //   null = 닫힘. 숫자 i = boxes[i] 와 boxes[i+1] 사이.
  insertMenuAt: null,
  // device = 기기 원본 크기 (config apps[].size) · frame = 보이는 프레임 크기.
  // 앱은 device 크기로 렌더 · transform:scale 로 frame 에 맞춰 축소/확대 (비율 유지 · 잘림 없음).
  device: {},
  frame:  {},
  viewport: {},
  serverState: null,
  laneStatus: {},       // appId → 사용자 안내 문구 (옵션)
  laneLoading: {},      // appId → true/false
  missingNames: {},
  shellFit: 1.0,
  propIframeVer: 0,
};
const shellBoot = resetBootStorage([]);
if (typeof window !== 'undefined') window.__shell_boot__ = shellBoot;

// R060: localStorage 에서 맵 높이 · 보기 모드 복원.
try {
  const _mh = window.localStorage.getItem('__shell_map_body_height__');
  if (_mh) { const _n = parseInt(_mh, 10); if (_n >= 60 && _n <= 2000) state.mapBodyHeight = _n; }
  if (window.localStorage.getItem('__shell_map_view_mode__') === 'selected') state.showSelectedOnly = true;
} catch (_) {}

const root = document.getElementById('root');

// ─────────────────────────── 유틸 ─────────────────────────────────────────
function h(tag, attrs = {}, children = []) {
  const el = document.createElement(tag);
  for (const k of Object.keys(attrs)) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'style' && typeof v === 'object') {
      Object.assign(el.style, v);
    } else if (k === 'class' || k === 'className') {
      el.className = v;
    } else if (k.startsWith('on') && typeof v === 'function') {
      el.addEventListener(k.slice(2).toLowerCase(), v);
    } else if (k === 'dataset' && typeof v === 'object') {
      Object.assign(el.dataset, v);
    } else if (v === true) {
      el.setAttribute(k, '');
    } else {
      el.setAttribute(k, v);
    }
  }
  const arr = Array.isArray(children) ? children : [children];
  for (const c of arr) {
    if (c == null || c === false) continue;
    el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

function badgeClass(stt) {
  if (stt === '확인됨') return 'row-badge b-verified';
  if (stt === '추가 확인 필요') return 'row-badge b-recheck';
  if (stt === '걸어 봄') return 'row-badge b-walked';
  return 'row-badge b-none';
}

function nameOf(app, testid) {
  const table = state.names[app] || {};
  const row = table[testid];
  if (!row) {
    // M0-1130-AH G3: 미등록 testid 기록 · "이름 미등록" 표기.
    const key = app + ':' + testid;
    if (!state.missingNames[key]) state.missingNames[key] = { app, testid, firstSeen: Date.now() };
    return { ko: '이름 미등록', code: testid, where: app, missing: true };
  }
  return { ko: row.ko ?? testid, code: row.code ?? '', where: row.screen ?? app, missing: false };
}

// M0-1130-AG: frame 크기에 맞춰 stage scale 계산. 비율 유지 · 잘림 없음 (letterbox 허용).
function computeScale(appId) {
  const d = state.device[appId] || { w: 1194, h: 834 };
  const f = state.frame[appId]  || { w: 820,  h: 500 };
  const bodyW = Math.max(100, f.w);
  const bodyH = Math.max(100, f.h - 34); // frame-head 약 34px
  return Math.min(bodyW / d.w, bodyH / d.h);
}

const simApi = typeof window !== 'undefined' ? window.__sim_api__ : null;

async function postJson(path, body) {
  if (simApi) {
    try {
      if (path === '/sim/inbox') return await simApi.saveInbox(body);
      if (path === '/sim/approvals') return await simApi.saveApproval(body);
      if (path === '/sim/path-status') return await simApi.savePathStatus(body);
      if (path === '/sim/server-state') return await simApi.setServerState(body?.state);
    } catch (e) {
      console.warn('[shell] adapter POST', path, 'failed:', e.message);
      return { ok: false, error: e.message };
    }
  }
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error('status ' + res.status);
    return await res.json().catch(() => ({ ok: true }));
  } catch (e) {
    console.warn('[shell] POST', path, 'failed:', e.message);
    return { ok: false, error: e.message };
  }
}

async function getJson(path) {
  if (simApi) {
    try {
      if (path === '/sim-config.json' || path === '/sim/config') return await simApi.getConfig();
      if (path === '/sim/server-state') return await simApi.getServerState();
    } catch (e) {
      console.warn('[shell] adapter GET', path, 'failed:', e.message);
      return null;
    }
  }
  try {
    const res = await fetch(path);
    if (!res.ok) throw new Error('status ' + res.status);
    return await res.json();
  } catch (e) {
    console.warn('[shell] GET', path, 'failed:', e.message);
    return null;
  }
}

// ─────────────────────────── 어댑터 로드 ──────────────────────────────────
async function loadConfig() {
  const cfg = await getJson('/sim-config.json');
  if (!cfg) { root.textContent = 'sim-config.json 없음 — serve.mjs 가 마운트 안 됨'; return; }
  state.config = cfg.config;
  try {
    const brand = state.config?.brand_title ?? ('설계심 · ' + (state.config?.title ?? ''));
    if (typeof document !== 'undefined') document.title = brand;
  } catch (_) {}
  const apps = Array.isArray(state.config?.apps) ? state.config.apps : [];
  // R-α5a · M0-1201-P: 선택된 레인만 그린다. serve.mjs 가 /sim-config.json 응답에
  //   selected_lanes · off_lanes 를 실어주면 그걸 믿고 필터. 없으면(과거 서버 호환) 전체.
  const serverSelected = Array.isArray(cfg.selected_lanes) ? cfg.selected_lanes : null;
  const serverOff = Array.isArray(cfg.off_lanes) ? cfg.off_lanes : null;
  state.allLaneIds = apps.map((a) => a.id);
  if (serverSelected && serverSelected.length > 0) {
    state.appIds = state.allLaneIds.filter((id) => serverSelected.includes(id));
  } else {
    state.appIds = state.allLaneIds.slice();
  }
  state.offLaneIds = serverOff ?? state.allLaneIds.filter((id) => !state.appIds.includes(id));
  // M2-1202-G · 데이터 출처 (devdb_copy · fallback_seed) — 머리 배지에만 쓴다. 토큰/URL 없음.
  state.dataSource = cfg.data_source ?? null;
  // M3-1203-N · 앱 빌드 sha (fork 등) · storeport sha — 머리 배지 "POS fork@sha" / "server storeport@sha" 에 쓴다.
  state.appBuild = cfg.app_build ?? null;
  state.storeportBuild = cfg.storeport_build ?? null;
  state.names = {};
  for (const a of apps) {
    state.names[a.id] = cfg.names?.[a.id] ?? {};
  }
  // A4 — 코어는 앱 경로 리스트를 모른다. 매니페스트가 선언한 것만 사용.
  // 출처 순서: 서버가 /sim-config.json 으로 내려준 cfg.paths → 매니페스트 선언 cfg.config.paths → 빈 배열.
  const manifestPaths = Array.isArray(state.config?.paths) ? state.config.paths : null;
  const basePaths = Array.isArray(cfg.paths) ? cfg.paths : (manifestPaths ?? []);
  state.paths = basePaths.map((p) => ({ ...p, status: p.status ?? '미확인' }));
  state.pathId = state.paths[0]?.id ?? null;
  state.pathStatuses = Object.fromEntries(state.paths.map((p) => [p.id, p.status ?? '미확인']));
  state.proposals = cfg.proposals ?? [];
  // R-β1 · M1-1203-R: 액션 지도 (화면 박스 + 액션 줄). 서버가 /sim-config.json 응답에
  //   action_map 블록으로 실어 준다. 생성기(scripts/build-action-map.mjs) 가 만든 산출.
  state.actionMap = cfg.action_map ?? null;
  // R062: (app:testid) → screenId 역인덱스 — onUi 에서 screenExpanded 빠른 갱신용.
  if (state.actionMap) {
    const { byApp } = buildActionIndex(state.actionMap.screens);
    const idx = new Map();
    for (const [appId, tidMap] of byApp) {
      for (const [tid, hits] of tidMap) {
        if (hits.length > 0) idx.set(appId + ':' + tid, hits[0].screenId);
      }
    }
    state.testidToScreenId = idx;
  }
  // 묵은 토큰·세션 reset — 매니페스트가 선언한 reset_keys 만.
  const resetKeys = Array.isArray(state.config?.reset_keys) ? state.config.reset_keys : [];
  if (resetKeys.length > 0) {
    const r = resetBootStorage(resetKeys);
    if (typeof window !== 'undefined') window.__shell_boot__ = r;
  }
  // device = 각 앱의 원본 크기 (config apps[].size).
  // frame 초기값은 config 의 frameDefault 우선, 없으면 세로 420 캡으로 자동 축소.
  for (const app of apps) {
    if (!app.size) continue;
    state.device[app.id] = { w: app.size.w, h: app.size.h };
    if (app.frameDefault?.w && app.frameDefault?.h) {
      state.frame[app.id] = { w: app.frameDefault.w, h: Math.min(app.frameDefault.h, 420) };
    } else {
      const maxFrameW = 820;
      const maxFrameH = 400;
      const k = Math.min(maxFrameW / app.size.w, maxFrameH / app.size.h, 1);
      state.frame[app.id] = {
        w: Math.round(app.size.w * k) + 2,
        h: Math.round(app.size.h * k) + 34 + 2,
      };
    }
    state.viewport[app.id] = { ...state.frame[app.id] };
    state.laneLoading[app.id] = false;
  }
  render();
  armLaneStatusWatcher();
  installShellFitWatcher();
}

// 창 폭이 좁으면 .frames 안에서 모든 프레임을 같은 배율로 축소.
// 정책: 프레임 w 합 + gap 이 사용 가능한 폭을 넘으면 shellFit 를 그에 맞춰 조정.
function installShellFitWatcher() {
  const apply = () => {
    const container = document.querySelector('.frames');
    if (!container) return;
    const avail = Math.max(300, container.getBoundingClientRect().width);
    let want = 0;
    const ids = state.appIds.length > 0 ? state.appIds : Object.keys(state.frame);
    for (const id of ids) want += (state.frame[id]?.w ?? 640);
    want += Math.max(0, ids.length - 1) * 12;
    const fit = want > avail ? Math.max(0.3, avail / want) : 1.0;
    if (Math.abs(state.shellFit - fit) > 0.01) {
      state.shellFit = fit;
      for (const app of selectedApps()) applyFrameSize(app.id);
    }
  };
  window.addEventListener('resize', apply);
  apply();
  setTimeout(apply, 300);
}

// ─────────────────────────── bridge 이벤트 ─────────────────────────────────
window.addEventListener('message', (ev) => {
  const msg = ev.data;
  if (!msg || typeof msg !== 'object') return;
  if (msg.type === 'sim:ui') onUi(msg);
  else if (msg.type === 'sim:select') onSelect(msg);
  else if (msg.type === 'sim:done') { /* ignore */ }
  else if (msg.type === 'sim:idle') { /* could use for replay */ }
  else if (msg.type === 'sim:ready' && msg.app && state.laneStatus[msg.app]) {
    // bridge 가 iframe 안에서 초기화 완료 → status 해제.
    state.laneStatus[msg.app] = null; render();
  }
});

function onUi(msg) {
  // R057: 화면 경로가 바뀌면 선택 박스 즉시 해제 (말풍선 내용 유지).
  if (state.sel.length > 0 && msg.screen) {
    const lastForApp = [...state.steps].reverse().find((s) => s.app === msg.app);
    if (lastForApp && lastForApp.screen !== msg.screen) {
      state.sel = [];
    }
  }
  const vw = {};
  for (const id of state.appIds) vw[id] = { ...state.viewport[id] };
  const step = {
    n: state.steps.length + 1,
    app: msg.app,
    kind: msg.kind,
    selector: msg.selector,
    testid: msg.testid,
    name: msg.name,
    value: msg.value,
    screen: msg.screen,
    viewport: vw,
    serverState: null,
    t: msg.t || Date.now(),
  };
  state.steps.push(step);
  // R062: testid → screenId 역인덱스로 화면 펼침.
  if (step.testid && state.testidToScreenId) {
    const sid = state.testidToScreenId.get((step.app || '') + ':' + step.testid);
    if (sid) state.screenExpanded.add(sid);
  }
  state.currentStep = step.n;
  fetchServerState().then((s) => { step.serverState = s; render(); });
  render();
}

async function fetchServerState() {
  const s = await getJson('/sim/server-state');
  return s ?? null;
}

function onSelect(msg) {
  const app = msg.app;
  const items = (msg.items || []).map((it) => ({
    app, testid: it.testid, name: it.name, rect: it.rect, text: it.text, kind: it.kind || 'el',
  }));
  const next = state.sel.slice();
  for (const it of items) {
    const idx = next.findIndex((x) => x.app === it.app && x.testid === it.testid);
    if (idx >= 0) next.splice(idx, 1);
    else next.push(it);
  }
  state.sel = next;
  render();
}

function toggleScreen(app) {
  const idx = state.sel.findIndex((x) => x.app === app && x.testid === '(screen)');
  if (idx >= 0) state.sel.splice(idx, 1);
  else state.sel.push({ app, testid: '(screen)', name: laneLabel(app) + ' 화면 전체', kind: 'screen' });
  render();
}

// ─────────────────────────── 스텝 점프 ────────────────────────────────────
async function jumpToStep(n) {
  state.currentStep = n;
  state.sel = []; // R057: 단계가 바뀌면 선택 박스 즉시 해제
  render();
  const target = state.steps[n - 1];
  if (target && target.serverState) {
    await postJson('/sim/server-state', { state: target.serverState });
  }
  reloadFrames(() => replayTo(n));
}

function reloadFrames(onReady) {
  const ids = state.appIds;
  const left = Object.fromEntries(ids.map((id) => [id, false]));
  for (const appId of ids) {
    const f = document.getElementById('frame-' + appId);
    if (!f) continue;
    const src = f.getAttribute('data-src');
    if (!src) continue;
    const listen = () => {
      left[appId] = true;
      f.removeEventListener('load', listen);
      if (ids.every((id) => left[id]) && onReady) onReady();
    };
    f.addEventListener('load', listen);
    f.src = src + '?_t=' + Date.now();
  }
  setTimeout(() => { if (onReady) onReady(); }, 10_000);
}

function replayTo(upToN) {
  const toReplay = state.steps.slice(0, upToN);
  let idx = 0;
  const next = () => {
    if (idx >= toReplay.length) return;
    const s = toReplay[idx++];
    const f = document.getElementById('frame-' + s.app);
    if (!f || !f.contentWindow) { setTimeout(next, 50); return; }
    f.contentWindow.postMessage({ type: 'sim:do', action: { kind: s.kind, selector: s.selector, value: s.value } }, '*');
    setTimeout(next, 120);
  };
  next();
}

// ─────────────────────────── 보내기 / 승인 ─────────────────────────────────
// M0-1130-AJ REQ 6: 지금까지 쌓인 말풍선 전부 (dirty 플래그 포함) + 지금 작성 중인 draft 도
// 모두 inbox 에 들어가게. 이전 버그 = 말풍선 저장 뒤 draft 가 비어 bubble:null, sel:[] 로만
// 저장되던 것.
async function sendToOke() {
  const now = new Date().toISOString();
  const draftBubble = state.draft.trim();
  const draftSel = state.sel.slice();
  const payload = {
    at: now,
    trace: state.steps,
    selection: draftSel,
    bubble: draftBubble || null,
    bubbles: state.bubbles.map((b) => ({
      id: b.id,
      step: b.step,
      text: b.text,
      targets: b.targets,
      sent: !!b.sent,
      dirty: !!b.dirty,
    })),
    step: state.currentStep,
    pathId: state.pathId,
  };
  const r = await postJson('/sim/inbox', payload);
  if (r.ok !== false) {
    if (r.pushed === false) {
      // push 실패: send_failed 표시, 로컬 보존, draft 유지 (유실 0)
      state.bubbles = state.bubbles.map((b) => (!b.sent ? { ...b, send_failed: true } : b));
      state.armed = null;
      render();
      return;
    }
    // draft 가 있었으면 그것도 bubbles 에 저장해 다음 전송 때도 포함되게.
    if (draftBubble) {
      const id = state.bubbles.reduce((m, b) => Math.max(m, b.id), 0) + 1;
      state.bubbles.push({
        id,
        step: state.currentStep || 1,
        targets: draftSel,
        text: draftBubble,
        sent: true,
        dirty: false,
      });
    }
    state.bubbles = state.bubbles.map((b) => ({ ...b, sent: true, dirty: false, send_failed: false }));
    state.armed = null;
    state.draft = '';
    state.sel = [];
    render();
  }
}

async function approvePath() {
  const payload = {
    at: new Date().toISOString(),
    pathId: state.pathId,
    version: state.propVer === 0 ? 'code' : 'v' + state.propVer,
    trace: state.steps,
  };
  const r = await postJson('/sim/approvals', payload);
  if (r.ok !== false) { state.approved = true; state.armed = null; render(); }
}

function saveBubble() {
  if (!state.draft.trim()) return;
  const id = state.bubbles.reduce((m, b) => Math.max(m, b.id), 0) + 1;
  state.bubbles.push({
    id,
    step: state.currentStep || 1,
    targets: state.sel.slice(),
    text: state.draft.trim(),
    sent: false,
    summarized: false,
  });
  state.sel = [];
  state.draft = '';
  render();
}

function clearSel() { state.sel = []; state.draft = ''; render(); }

// M0-1130-AJ / M0-1201-A v3 REQ 5: 말풍선 수정·삭제.
//   - 수정 = 같은 자리 인라인 textarea 편집 · ⌘Enter 저장 · Esc 취소.
//   - 삭제 = 5초 되돌리기 토스트 (실제 제거 후에도 복원 가능).
//   - 보낸 뒤 수정 = dirty=true (목록 "다시 보냄" 표시) · 다음 송신 때 재포함.
let __undoTimer = null;
function deleteBubble(id) {
  const idx = state.bubbles.findIndex((b) => b.id === id);
  if (idx < 0) return;
  const bubble = state.bubbles[idx];
  state.bubbles.splice(idx, 1);
  if (__undoTimer) clearTimeout(__undoTimer);
  state.undoBubble = { bubble, indexHint: idx, at: Date.now() };
  __undoTimer = setTimeout(() => {
    state.undoBubble = null;
    __undoTimer = null;
    render();
  }, 5000);
  if (state.editingBubbleId === id) { state.editingBubbleId = null; state.editDraft = ''; }
  render();
}
function undoDelete() {
  if (!state.undoBubble) return;
  if (__undoTimer) { clearTimeout(__undoTimer); __undoTimer = null; }
  const { bubble, indexHint } = state.undoBubble;
  const idx = Math.max(0, Math.min(indexHint ?? state.bubbles.length, state.bubbles.length));
  state.bubbles.splice(idx, 0, bubble);
  state.undoBubble = null;
  render();
}
function beginEditBubble(id) {
  const b = state.bubbles.find((x) => x.id === id);
  if (!b) return;
  state.editingBubbleId = id;
  state.editDraft = b.text;
  render();
  setTimeout(() => {
    const el = document.getElementById('bubble-edit-ta-' + id);
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  }, 0);
}
function cancelEditBubble() {
  state.editingBubbleId = null;
  state.editDraft = '';
  render();
}
function commitEditBubble() {
  const id = state.editingBubbleId;
  if (id == null) return;
  const b = state.bubbles.find((x) => x.id === id);
  if (!b) { cancelEditBubble(); return; }
  const trimmed = String(state.editDraft || '').trim();
  if (!trimmed) { deleteBubble(id); return; }
  if (trimmed !== b.text) {
    b.text = trimmed;
    if (b.sent) b.dirty = true;
  }
  state.editingBubbleId = null;
  state.editDraft = '';
  render();
}
function pinFocusBubbleStep(b) {
  // 말풍선 줄 클릭 = 그 단계로 점프 (화면 핀 강조).
  if (!b || !b.step) return;
  jumpToStep(b.step);
}

// ─────────────────────────── 키보드 단축키 ─────────────────────────────────
root.addEventListener('keydown', (e) => {
  const tag = e.target.tagName || '';
  const typing = tag === 'TEXTAREA' || tag === 'INPUT';
  const mod = e.metaKey || e.ctrlKey;
  if (e.key === 'Escape') {
    // M0-1201-A v3: 인라인 편집 중이면 먼저 편집만 취소.
    if (state.editingBubbleId != null) { cancelEditBubble(); return; }
    // V-1: EVENT 선택 메뉴 열려 있으면 그것만 닫기.
    if (state.insertMenuAt != null) { state.insertMenuAt = null; render(); return; }
    // V-1: 말풍선 사이드 패널 열려 있으면 그것만 닫기.
    if (state.bubbleSidePanelStep != null) { state.bubbleSidePanelStep = null; render(); return; }
    // 팝오버 input 포커스 중이면 팝오버만 닫기.
    if (e.target && e.target.id === 'draft-popover') { state.sel = []; state.draft = ''; render(); return; }
    state.armed = null; state.sel = []; state.pathOpen = false; state.propOpen = false; render(); return;
  }
  // M0-1130-AJ / M0-1201-A v3 REQ 5: 입력칸에서 ⌘Enter = 말풍선 달기 (draft · 팝오버 · 인라인 수정).
  if (typing && mod && e.key === 'Enter') {
    e.preventDefault();
    if (e.target.id === 'draft' || e.target.id === 'draft-popover') {
      state.draft = e.target.value;
      saveBubble();
    } else if (e.target.id && e.target.id.startsWith('bubble-edit-ta-')) {
      state.editDraft = e.target.value;
      commitEditBubble();
    }
    return;
  }
  if (typing) return;
  if (mod && (e.key === 'o' || e.key === 'O')) { e.preventDefault(); state.armed = 'send'; render(); return; }
  if (mod && (e.key === 'a' || e.key === 'A')) { e.preventDefault(); state.armed = 'approve'; render(); return; }
  // M0-1130-AJ REQ 5: 입력칸 밖에서 C = 선택한 대상의 말풍선 입력칸 열기 (Figma 관례).
  if (!mod && (e.key === 'c' || e.key === 'C') && state.sel.length > 0) {
    e.preventDefault();
    render();
    setTimeout(() => {
      const ta = document.getElementById('draft');
      if (ta) ta.focus();
    }, 0);
    return;
  }
  if (e.key === 'Enter' && state.armed) {
    e.preventDefault();
    if (state.armed === 'send') sendToOke();
    else approvePath();
    return;
  }
  if (!mod && ['0', '1', '2', '3'].includes(e.key)) {
    const n = Number(e.key);
    if (n === 0) state.propVer = 0;
    else if (state.proposals[n - 1]) state.propVer = n;
    render();
  }
});

// ─────────────────────────── 렌더 ─────────────────────────────────────────
// M0-1130-AF: iframe 재어태치 금지 — 영속 슬롯 7개 안에서만 재렌더.
let shellSlots = null;
let framesBuilt = false;
const frameRefs = {}; // app.id -> { section, scrBtn, iframe, stage, handle, presetSel, sizeLabel }

function ensureShell() {
  if (shellSlots) return shellSlots;
  const mk = (slotName) => {
    const el = document.createElement('div');
    el.setAttribute('data-slot', slotName);
    el.style.cssText = 'display:contents';
    return el;
  };
  // M0-1201-A v3: 지도(map) 를 프레임 위로 · 하단 고정 sel-bar 제거(팝오버로 대체).
  //   trace 는 접은 상태에서도 요약 줄로 map 안에 들어가므로 별도 steps 슬롯 유지(세부 jump 용).
  shellSlots = {
    armed: mk('armed'),
    header: mk('header'),
    propBanner: mk('prop-banner'),
    hint: mk('hint'),
    map: mk('map'),
    frames: mk('frames'),
    steps: mk('steps'),
    summary: mk('summary'),
    undo: mk('undo'),
  };
  root.replaceChildren(
    shellSlots.armed,
    shellSlots.header,
    shellSlots.propBanner,
    shellSlots.hint,
    shellSlots.map,
    shellSlots.frames,
    shellSlots.steps,
    shellSlots.summary,
    shellSlots.undo,
  );
  return shellSlots;
}

function render() {
  const slots = ensureShell();
  const stepBubs = state.bubbles.filter((b) => b.step === (state.currentStep || 0));
  const unsent = state.bubbles.filter((b) => !b.sent).length;
  const curPath = state.paths.find((p) => p.id === state.pathId) ?? state.paths[0] ?? { id: '—', title: '경로 없음' };
  const curPathStatus = state.pathStatuses[curPath.id] ?? '미확인';

  if (state.armed) {
    slots.armed.replaceChildren(h('div', { class: 'armed', role: 'status' },
      state.armed === 'send' ? 'Enter = 오케에게 보내기 · Esc = 취소' : 'Enter = 이 경로 승인 · Esc = 취소'));
  } else {
    slots.armed.replaceChildren();
  }

  const propCount = state.proposals.length;
  const propLabel = state.propVer > 0
    ? '제안 ' + state.propVer
    : (propCount > 0 ? '제안 ' + propCount + '개 ▸' : '제안 없음');
  const sendOn = unsent > 0;
  // M0-1201-A v3: 상단 경로 상자 제거 — 지도 머리 줄로 이동.
  // R-α5a · M0-1201-P: 상단 "구성" 배지 — 현재 켜진 레인 label 목록.
  const laneLabels = state.appIds.map((id) => laneLabel(id));
  const offLabels = (state.offLaneIds ?? []).map((id) => laneLabel(id));
  const configBadgeText = laneLabels.length > 0
    ? ('구성: ' + laneLabels.join(' + ') + (offLabels.length > 0 ? '  ·  꺼짐: ' + offLabels.join(', ') : ''))
    : '구성: 선택된 레인 없음';
  // M2-1202-G · 데이터 출처 배지: fallback_seed → "개발 DB 복사 아님 — 시험 상품" / devdb_copy → "개발 DB 복사".
  const dataBadgeText = state.dataSource?.label ?? null;
  const dataBadgeMode = state.dataSource?.mode ?? null;
  // M3-1203-O · 앱(POS fork) 빌드 배지 + storeport 빌드 배지.
  // 빌드 실패면 빨간 "✗ 빌드 실패 — 옛 빌드 사용 중", 사이드카 없으면 회색 "POS 빌드 정보 없음".
  const buildBadges = [];
  const appBuildLanes = state.appBuild?.lanes ?? null;
  const buildSourceIds = Object.keys(state.config?.build_sources ?? {});
  if (appBuildLanes && typeof appBuildLanes === 'object') {
    for (const laneId of Object.keys(appBuildLanes)) {
      const info = appBuildLanes[laneId];
      if (!info || (!info.sha7 && !info.error)) continue;
      const laneLabelText = laneLabel(laneId).toUpperCase();
      // badge_label: 매니페스트 build_sources 에서 읽음 (A4 — 하드코드 없음).
      const badgeLabel = state.config?.build_sources?.[laneId]?.badge_label ?? 'fork';
      const isError = !!info.error;
      const isStale = !!info.stale || isError;
      buildBadges.push(h('div', {
        class: 'build-badge',
        'data-testid': 'shell-build-badge-' + laneId,
        'data-stale': isStale ? 'true' : 'false',
        title: isError
          ? '빌드 실패: ' + info.error + (info.origin_sha7 ? ' — origin=' + info.origin_sha7 : '')
          : (info.stale
            ? '옛 빌드 — origin=' + (info.origin_sha7 ?? '?')
            : '최신 빌드' + (info.cached ? ' (캐시)' : ' (방금 빌드)')),
      }, isError
        ? laneLabelText + ' ' + badgeLabel + '@' + (info.sha7 || '?') + ' ✗ 빌드 실패 — 옛 빌드 사용 중'
        : laneLabelText + ' ' + badgeLabel + '@' + info.sha7));
    }
  }
  // 사이드카 없을 때 build_sources 선언이 있으면 회색 "POS 빌드 정보 없음".
  if (buildSourceIds.length > 0 && buildBadges.length === 0) {
    buildBadges.push(h('div', {
      class: 'build-badge',
      'data-testid': 'shell-build-badge-no-info',
      'data-stale': 'unknown',
    }, 'POS 빌드 정보 없음'));
  }
  const sp = state.storeportBuild;
  if (sp && sp.sha7) {
    buildBadges.push(h('div', {
      class: 'build-badge',
      'data-testid': 'shell-build-badge-storeport',
      'data-stale': sp.stale ? 'true' : 'false',
      title: sp.stale
        ? '옛 빌드 — origin=' + (sp.origin_sha7 ?? '?')
        : '최신 빌드',
    }, 'server storeport@' + sp.sha7));
  }
  slots.header.replaceChildren(h('header', { class: 'hdr' }, [
    h('div', { class: 'hdr-left' }, [
      h('div', { class: 'brand' }, state.config?.brand_title ?? ('설계심 · ' + (state.config?.title ?? ''))),
      h('div', { class: 'brand-sub' }, (state.config?.title ?? '')),
      h('div', { class: 'config-badge', 'data-testid': 'shell-config-badge' }, configBadgeText),
      dataBadgeText ? h('div', { class: 'data-source-badge', 'data-testid': 'shell-data-source-badge', 'data-mode': dataBadgeMode || '' }, dataBadgeText) : null,
      ...buildBadges,
    ]),
    h('div', { class: 'hdr-right' }, [
      h('button', {
        class: 'send-btn' + (sendOn ? ' on' : '') + (state.armed === 'send' ? ' ring-send' : ''),
        id: 'btn-send',
        onClick: () => sendToOke(),
      }, '오케에게 보내기' + (unsent ? ' (' + unsent + ')' : '') + '  ⌘O'),
      h('div', { class: 'seg', role: 'group', 'aria-label': '보기' }, [
        h('button', { id: 'btn-code', class: state.propVer === 0 ? 'on' : '', onClick: () => { state.propVer = 0; render(); } }, '지금 코드 0'),
        h('button', { id: 'btn-prop', class: state.propVer > 0 ? 'on' : '', disabled: state.proposals.length === 0, onClick: () => { if (state.proposals.length) { state.propVer = state.propVer || 1; render(); } } }, propLabel),
        h('button', { class: 'sep', onClick: () => { state.propOpen = !state.propOpen; render(); }, 'aria-label': '과거 제안 보기' }, '▾'),
      ]),
      state.propOpen ? renderPropPopover() : null,
      h('button', {
        class: 'approve-btn' + (state.approved ? ' done' : '') + (state.armed === 'approve' ? ' ring-send' : ''),
        id: 'btn-approve',
        onClick: () => approvePath(),
      }, (state.approved ? '승인됨 ✓' : '이 경로 승인') + '  ⌘A'),
    ]),
  ]));

  slots.hint.replaceChildren(h('div', { class: 'hint' },
    '클릭 = 실제 조작 · Shift + 클릭 = 말풍선 대상 선택 · Shift + 드래그 = 영역 선택 · [화면 전체] = 화면 단위 · 단계 사이 ＋ (Shift + 클릭) = 새 단계 · Esc = 선택 해제 · 단축키: 0 지금 코드 · 1·2·3 제안 · ⌘O 보내기(Enter) · ⌘A 승인(Enter) · C 말풍선 입력칸 포커스 · ⌘Enter 말풍선 달기 · 프레임 오른쪽 아래 손잡이 = 크기 조절 · 기기 프리셋으로 해상도 변경'));

  // M0-1130-AH G4 · M0-1130-AI · M0-1201-B: 제안 전환 띠 — propVer > 0 일 때만.
  //   띠는 제안 id 를 그대로 보여 준다 ("제안 P-1130-1718 보는 중 · 지금 코드와 다른 단계 n개").
  //   서버 overlay 가 로딩되면 시계 빨리 감기 버튼 (+10s, +30s) 을 띠 안에 노출.
  //   빌드 없는 제안은 조용히 되돌리지 않고 "빌드 없음 — 지금 코드 유지" 를 띠에 적어 둔다.
  if (state.propVer > 0 && state.proposals[state.propVer - 1]) {
    const p = state.proposals[state.propVer - 1];
    const hasBuilds = !!p.builds && state.appIds.every((id) => p.builds[id]);
    const hasOverlay = !!(p.data?.serverOverlay);
    const diffN = state.currentStep || 0;
    slots.propBanner.replaceChildren(h('div', { class: 'prop-banner', 'data-testid-banner': 'prop-banner' }, [
      h('span', { class: 'prop-banner-main' }, [
        h('b', {}, '제안 ' + p.id + ' 보는 중'),
        h('span', { class: 'prop-note' }, ' · 지금 코드와 다른 단계 ' + diffN + '개'),
        hasBuilds ? null : h('span', { class: 'prop-note prop-no-build', 'data-testid-prop-nobuild': '1' }, ' · 빌드 없음 — 지금 코드 유지'),
        hasOverlay ? h('span', { class: 'prop-note', 'data-testid-overlay': 'server-overlay-on' }, ' · 서버 overlay 로딩됨') : null,
      ]),
      hasOverlay ? h('span', { class: 'prop-clock', 'data-testid-clock': 'clock-ff' }, [
        h('span', { class: 'prop-clock-label' }, '시계 빨리 감기'),
        h('button', { class: 'clock-btn', 'data-testid-clock-ff': '10', onClick: () => advanceSimClock(10_000) }, '+10초'),
        h('button', { class: 'clock-btn', 'data-testid-clock-ff': '30', onClick: () => advanceSimClock(30_000) }, '+30초'),
      ]) : null,
      h('button', { class: 'clear-btn', onClick: () => { state.propVer = 0; render(); } }, '지금 코드 (0)'),
    ]));
  } else {
    slots.propBanner.replaceChildren();
  }

  // M0-1201-A v3 + V-1 (M3-1202-D):
  //   지도 → 프레임 → (사이드 패널: 💬 아이콘 클릭으로 열림) → 오케 요약 → 되돌리기 토스트.
  //   하단 "단계 기록" (renderSteps) 은 V-1 에서 제거 · 기능은 지도 노드로 이관.
  slots.map.replaceChildren(renderMap());
  scheduleCrossLaneSVG();
  attachCrossLaneScrollListeners();

  renderFramesInto(slots.frames);

  // V-1: "단계 기록" 영역 제거. steps 슬롯은 지도 노드 💬 아이콘으로 열리는 말풍선 사이드 패널 자리.
  if (state.bubbleSidePanelStep != null) {
    slots.steps.replaceChildren(renderBubbleSidePanel(state.bubbleSidePanelStep));
  } else {
    slots.steps.replaceChildren();
  }
  slots.summary.replaceChildren(renderSummary(stepBubs));

  slots.undo.replaceChildren();
  if (state.undoBubble) slots.undo.appendChild(renderUndoToast());
}

function renderPathPopover() {
  const counts = { '확인됨': 0, '추가 확인 필요': 0, '걸어 봄': 0, '미확인': 0 };
  for (const p of state.paths) counts[state.pathStatuses[p.id] ?? '미확인']++;
  const chip = (lbl, n, cls) => h('span', { class: 'filter-chip row-badge ' + cls }, lbl + ' ' + n);
  // M0-1130-AJ REQ 4: 선택된 경로의 cells 미리보기 + 걸은 칸 (현재 step 만큼) 굵게.
  const curPath = state.paths.find((p) => p.id === state.pathId);
  const curCells = Array.isArray(curPath?.cells) ? curPath.cells : [];
  const walkedN = Math.min(state.currentStep || 0, curCells.length);
  const cellsPreview = curCells.length > 0
    ? h('div', {
        'data-testid-path-cells': 'path-cells',
        style: 'font-size:11px;color:#3A3A37;padding:8px 10px;background:#FAFAF6;border-top:1px solid #DADAD5;line-height:1.5',
      }, [
        h('b', { style: 'color:#1C1C1A' }, '선택된 경로 칸 ('+walkedN+'/'+curCells.length+' 걸음) '),
        ...curCells.flatMap((c, idx) => [
          idx > 0 ? h('span', { style: 'color:#BDBDB8' }, ' → ') : null,
          h('span', {
            style: idx < walkedN
              ? 'font-weight:700;color:#1F4FB8'
              : 'color:#8A8A85',
            'data-cell-index': String(idx),
            'data-cell': c,
            title: c,
          }, cellLabel(c)),
        ]),
      ])
    : null;
  return h('div', { class: 'popover paths' }, [
    h('div', { class: 'filter-chips' }, [
      chip('확인됨', counts['확인됨'], 'b-verified'),
      chip('추가 확인 필요', counts['추가 확인 필요'], 'b-recheck'),
      chip('걸어 봄', counts['걸어 봄'], 'b-walked'),
      chip('미확인', counts['미확인'], 'b-none'),
    ]),
    h('div', { class: 'path-rows' },
      state.paths.slice(0, 25).map((p) => {
        const stt = state.pathStatuses[p.id] ?? '미확인';
        return h('button', {
          class: 'path-row' + (p.id === state.pathId ? ' cur' : ''),
          onClick: () => { state.pathId = p.id; state.pathOpen = false; render(); },
        }, [
          h('span', { class: 'path-row-id' }, p.id),
          h('span', { class: 'path-row-title' }, p.title),
          h('span', { class: badgeClass(stt) + ' path-row-status' }, stt),
        ]);
      })),
    cellsPreview,
    h('div', { class: 'path-foot' }, '상태 기계에서 뽑은 25개 (featured) · 상태 토글: 각 행 오른쪽 배지 → 저장은 path-status.json'),
  ]);
}

function renderPropPopover() {
  if (state.proposals.length === 0) {
    return h('div', { class: 'popover props' }, [h('div', { style: 'padding:8px;font-size:12px;color:#5E5E59' }, '제안 없음 — model proposal.mjs 출력 대기')]);
  }
  // M0-1201-B: 빌드 없는 제안은 "빌드 없음" 뱃지로 표시 · 테스트 제안은 "테스트" 로.
  return h('div', { class: 'popover props' },
    state.proposals.map((p, i) => {
      const hasBuilds = !!p.builds && state.appIds.every((id) => p.builds[id]);
      const isTest = !!(p.data?.test);
      return h('button', {
        class: 'path-row prop-row' + (state.propVer === i + 1 ? ' cur' : '') + (hasBuilds ? '' : ' no-build'),
        'data-testid-prop-row': 'prop-' + (p.id || i + 1),
        'data-has-builds': hasBuilds ? '1' : '0',
        onClick: () => { state.propVer = i + 1; state.propOpen = false; render(); },
      }, [
        h('span', { class: 'prop-row-head' }, [
          h('span', { class: 'prop-row-key' }, String(i + 1)),
          h('span', { class: 'prop-row-name' }, p.name || ('제안 ' + (i + 1))),
          !hasBuilds
            ? h('span', { class: 'prop-row-badge no-build', 'data-testid-prop-row-nobuild': '1' }, '빌드 없음')
            : null,
          isTest ? h('span', { class: 'prop-row-badge test' }, '테스트') : null,
        ]),
        p.note ? h('span', { class: 'prop-row-note' }, p.note) : null,
      ]);
    }));
}

// M0-1130-AG: frame=사용자 지정, stage=device 원본 크기, transform:scale 로 비율 유지 축소.
// M0-1130-AH G1: shellFit 가 1 미만이면 frame 외곽 크기도 함께 축소해 두 프레임이 나란히 들어가게.
function applyFrameSize(appId) {
  const ref = frameRefs[appId];
  if (!ref) return;
  const f = state.frame[appId];
  const d = state.device[appId];
  const sf = state.shellFit || 1.0;
  const visW = Math.round(f.w * sf);
  const visH = Math.round(f.h * sf);
  ref.section.style.width = visW + 'px';
  ref.section.style.height = visH + 'px';
  ref.stage.style.width = d.w + 'px';
  ref.stage.style.height = d.h + 'px';
  // M0-1130-AH: frame-head 실측 (select/button 자식 때문에 font-size 12px 만으로는 부족 — 보통 40px).
  const headEl = ref.section.querySelector('.frame-head');
  const headH = headEl ? headEl.offsetHeight : 40;
  const bodyW = Math.max(100, visW);
  const bodyH = Math.max(100, visH - headH);
  const k = Math.min(bodyW / d.w, bodyH / d.h);
  ref.stage.style.transform = 'scale(' + k + ')';
  if (ref.sizeLabel) ref.sizeLabel.textContent = (visW + '×' + visH + ' · ' + d.w + '×' + d.h + ' · ×' + k.toFixed(2) + (sf < 0.99 ? ' · fit ' + sf.toFixed(2) : ''));
}

function renderFramesInto(slot) {
  if (!framesBuilt) {
    const wrap = h('div', { class: 'frames' });
    for (const app of selectedApps()) {
      // M0-1130-AJ: CD 는 mountPath 로 열어야 expo-router baseUrl 과 맞는다.
      const src = iframeUrlFor(app);
      const screenSelected = state.sel.some((x) => x.app === app.id && x.testid === '(screen)');
      const scrBtn = h('button', {
        class: 'frame-scr-btn' + (screenSelected ? ' on' : ''),
        id: 'btn-screen-' + app.id,
        onClick: () => toggleScreen(app.id),
      }, '화면 전체');
      const presets = Array.isArray(app.presets) ? app.presets : [];
      const presetSel = h('select', {
        class: 'frame-preset-sel', id: 'preset-' + app.id, title: '기기 해상도 프리셋',
        onChange: (e) => {
          const idx = Number(e.target.value);
          if (!Number.isFinite(idx) || !presets[idx]) return;
          const p = presets[idx];
          state.device[app.id] = { w: p.w, h: p.h };
          const maxFrameW = (app.frameDefault?.w ?? 820);
          const maxFrameH = 620;
          const k = Math.min(maxFrameW / p.w, maxFrameH / p.h, 1);
          state.frame[app.id] = {
            w: Math.round(p.w * k) + 2,
            h: Math.round(p.h * k) + 34 + 2,
          };
          state.viewport[app.id] = { ...state.frame[app.id] };
          applyFrameSize(app.id);
        },
      }, presets.map((p, i) => h('option', { value: String(i) }, (p.name || (p.w + '×' + p.h)))));

      const sizeLabel = h('span', { style: 'color:#BDBDB8' }, '—');

      const iframe = h('iframe', {
        id: 'frame-' + app.id,
        'data-app': app.id,
        'data-src': src,
        src,
        sandbox: 'allow-scripts allow-same-origin allow-forms allow-modals allow-popups',
      });
      const stage = h('div', { class: 'frame-stage', 'data-stage': app.id }, [iframe]);
      const handle = h('div', {
        class: 'resize-handle', 'data-handle': app.id,
        title: '끌어서 프레임 크기 조절',
        'aria-label': '프레임 크기 조절 손잡이',
      });
      const section = h('section', {
        class: 'frame',
        'data-app': app.id,
        'aria-label': app.label || app.id,
      }, [
        h('div', { class: 'frame-head' }, [
          h('span', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' }, [
            h('span', { style: 'font-weight:600' }, (app.label || app.id)),
            presetSel,
            scrBtn,
          ]),
          sizeLabel,
        ]),
        h('div', { class: 'frame-body' }, [stage]),
        handle,
      ]);
      wrap.appendChild(section);
      frameRefs[app.id] = { section, scrBtn, iframe, stage, handle, presetSel, sizeLabel };

      installResizeHandle(app.id, handle, section);

      try {
        iframe.addEventListener('load', () => {
          window.__sim_iframe_loads__ = window.__sim_iframe_loads__ || {};
          window.__sim_iframe_loads__[app.id] = (window.__sim_iframe_loads__[app.id] || 0) + 1;
          if (state.laneLoading[app.id]) {
            state.laneLoading[app.id] = false;
            render();
          }
        });
      } catch (_) {}
    }
    // R-α5a · M0-1201-P: 꺼진 레인은 iframe 없이 안내 1칸만. 구동기가 진짜 API 호출로 대신 움직인다.
    for (const app of offApps()) {
      const section = h('section', {
        class: 'frame frame-off',
        'data-app': app.id,
        'data-testid': 'off-lane-' + app.id,
        'aria-label': (app.label || app.id) + ' (꺼짐 · 진짜 API 로 대신 움직임)',
      }, [
        h('div', { class: 'frame-head' }, [
          h('span', { style: 'font-weight:600' }, (app.label || app.id) + ' · 꺼짐'),
          h('span', { style: 'font-size:11px; color:#BDBDB8' }, 'A9'),
        ]),
        h('div', { class: 'frame-body frame-off-body' }, [
          h('div', { class: 'off-placeholder', 'data-testid': 'off-placeholder-' + app.id },
            (app.label || app.id) + ' 꺼짐 — 진짜 API 로 대신 움직임'),
        ]),
      ]);
      wrap.appendChild(section);
    }
    slot.replaceChildren(wrap);
    framesBuilt = true;

    for (const app of selectedApps()) applyFrameSize(app.id);
    return;
  }
  for (const app of selectedApps()) {
    const ref = frameRefs[app.id];
    if (!ref) continue;
    const screenSelected = state.sel.some((x) => x.app === app.id && x.testid === '(screen)');
    ref.scrBtn.classList.toggle('on', screenSelected);
  }
  for (const appId of state.appIds) {
    const ref = frameRefs[appId];
    if (!ref) continue;
    const body = ref.section.querySelector('.frame-body');
    if (!body) continue;
    const overlaySel = '.frame-status-overlay[data-overlay="' + appId + '"]';
    const existing = body.querySelector(overlaySel);
    if (state.laneLoading[appId]) {
      if (!existing) {
        const ov = h('div', { class: 'frame-status-overlay', 'data-overlay': appId, style: 'background:rgba(240,240,236,0.95);color:#5E5E59' }, '제안 화면 불러오는 중…');
        body.appendChild(ov);
      }
    } else if (state.laneStatus[appId]) {
      if (existing) existing.textContent = state.laneStatus[appId];
      else {
        const ov = h('div', { class: 'frame-status-overlay', 'data-overlay': appId }, state.laneStatus[appId]);
        body.appendChild(ov);
      }
    } else if (existing) existing.remove();
  }
  // propVer 바뀌면 iframe src 교체 (제안 빌드로 전환).
  if (state.propVer !== state.propIframeVer) switchPropIframes();
  // M0-1130-AH G3: 선택 상태 → 프레임 안 이름표 오버레이 다시 그리기.
  renderNameLabelsInFrames();
}

// propVer 에 따라 iframe src 교체 + 가짜 서버 라우트 swap + replay.
// 빌드 없는 제안을 선택하면 조용히 propVer 를 0 으로 되돌리지 않고, 띠·드롭다운이
// "빌드 없음 — 지금 코드 유지" 상태를 유지하며 iframe 은 지금 코드(base) 로만 로드한다.
function switchPropIframes() {
  const target = state.propVer;
  // 지금 코드 복귀는 각 레인 iframeUrlFor 로.
  const baseByApp = {};
  for (const app of selectedApps()) {
    baseByApp[app.id] = iframeUrlFor(app);
  }
  let targetProp = null;
  let hasBuilds = false;
  if (target > 0) {
    targetProp = state.proposals[target - 1];
    const builds = targetProp?.builds ?? null;
    hasBuilds = !!builds && state.appIds.every((id) => builds[id]);
    if (hasBuilds) {
      for (const id of state.appIds) baseByApp[id] = builds[id];
    } else {
      state.propIframeVer = target;
      render();
      return;
    }
  }
  // 가짜 서버 라우트 swap — base ↔ overlay. propId=null 이면 base 복귀.
  postJson('/sim/prop-version', { propId: targetProp?.id ?? null });
  const upToN = state.currentStep || 0;
  for (const id of state.appIds) state.laneLoading[id] = true;
  for (const appId of state.appIds) {
    const ref = frameRefs[appId];
    if (!ref) continue;
    ref.iframe.setAttribute('data-src', baseByApp[appId]);
    ref.iframe.src = baseByApp[appId] + '?_t=' + Date.now();
  }
  state.propIframeVer = target;
  setTimeout(() => replayTo(upToN), 1500);
}

// M0-1130-AI: 시계 빨리 감기 — 제안판 가짜 서버의 createClock 을 advance.
async function advanceSimClock(ms) {
  const r = await postJson('/sim/clock', { ms });
  if (r?.ok === false) console.warn('[shell] clock advance failed', r);
}

// M0-1130-AH G3: 선택된 부품 바로 옆에 이름표 오버레이.
// iframe 내부에 그릴 수 없으므로 frame-body 안 (프레임 좌표계) 에 그린다.
// 선택된 아이템의 rect (iframe 내부 좌표) 에 stage transform scale 을 반영해 변환.
function renderNameLabelsInFrames() {
  for (const appId of state.appIds) {
    const ref = frameRefs[appId];
    if (!ref) continue;
    const body = ref.section.querySelector('.frame-body');
    if (!body) continue;
    // 기존 라벨/팝오버 정리
    body.querySelectorAll('.name-label').forEach((n) => n.remove());
    body.querySelectorAll('.bubble-popover').forEach((n) => n.remove());
    const myItems = state.sel.filter((x) => x.app === appId && x.kind !== 'screen' && x.kind !== 'insert');
    if (myItems.length === 0) continue;
    const d = state.device[appId];
    const sf = state.shellFit || 1.0;
    const visW = Math.round(state.frame[appId].w * sf);
    const visH = Math.round(state.frame[appId].h * sf);
    const bodyW = Math.max(100, visW);
    const bodyH = Math.max(100, visH - 34);
    const k = Math.min(bodyW / d.w, bodyH / d.h);
    myItems.forEach((it, i) => {
      const info = nameOf(it.app, it.testid);
      const r = it.rect || { x: 0, y: 0, w: 0, h: 0 };
      // frame-body 안 좌표 = rect * k.
      const left = Math.round((r.x + r.w) * k + 4);
      const top  = Math.max(2, Math.round(r.y * k - 2));
      const label = h('div', {
        class: 'name-label' + (info.missing ? ' missing' : ''),
        'data-testid-label': it.testid,
        style: { left: left + 'px', top: top + 'px' },
      }, [
        myItems.length > 1 ? h('span', { class: 'num' }, String(i + 1)) : null,
        h('span', { class: 'ko' }, info.ko),
        h('span', { class: 'code' }, info.code || it.testid),
        h('span', { class: 'where' }, info.where),
      ]);
      body.appendChild(label);
    });
  }
  // M0-1201-A v3 REQ 4: 말풍선 팝오버 — 마지막 선택 아이템 옆 · 프레임 밖으로 안 넘치게.
  //   [화면 전체] 가 포함되면 그 프레임 머리 바로 아래에 띄움.
  renderBubblePopover();
}

// M0-1201-A v3: 부품 옆 팝오버.
function renderBubblePopover() {
  // 어느 프레임을 anchor 로 할지 결정.
  // 우선순위: 마지막 선택 아이템이 el/role (rect 있음) 이면 그 프레임, 아니면 화면 전체 대상 프레임.
  if (state.sel.length === 0) return;
  const last = state.sel[state.sel.length - 1];
  const anchorApp = last.app;
  const ref = frameRefs[anchorApp];
  if (!ref) return;
  const body = ref.section.querySelector('.frame-body');
  if (!body) return;
  const bodyRect = body.getBoundingClientRect();
  const POPW = 260;
  const POPMARGIN = 6;
  // 좌/상 기본값.
  let left = 10, top = 34;
  if (last.kind === 'screen') {
    // 프레임 머리 아래.
    left = Math.max(POPMARGIN, Math.round((bodyRect.width - POPW) / 2));
    top = 8;
  } else if (last.rect) {
    const d = state.device[anchorApp];
    const sf = state.shellFit || 1.0;
    const visW = Math.round(state.frame[anchorApp].w * sf);
    const visH = Math.round(state.frame[anchorApp].h * sf);
    const bodyW = Math.max(100, visW);
    const bodyH = Math.max(100, visH - 34);
    const k = Math.min(bodyW / d.w, bodyH / d.h);
    left = Math.round((last.rect.x + last.rect.w) * k + 10);
    top  = Math.max(2, Math.round(last.rect.y * k + last.rect.h * k + 6));
    // 프레임 밖으로 안 넘치게.
    if (left + POPW > bodyRect.width - POPMARGIN) left = Math.max(POPMARGIN, bodyRect.width - POPW - POPMARGIN);
    if (top > bodyRect.height - 100) top = Math.max(2, bodyRect.height - 100);
  }
  const n = state.currentStep || '-';
  const info = last.kind === 'screen'
    ? { ko: laneLabel(last.app) + ' 화면 전체' }
    : nameOf(last.app, last.testid);
  const pop = h('div', {
    class: 'bubble-popover',
    'data-testid-bubble-popover': 'bubble-popover',
    style: { left: left + 'px', top: top + 'px' },
  }, [
    h('div', { class: 'bp-title' }, '말풍선 · ' + (info.ko || last.testid) + ' · ' + n + '단계'),
    h('textarea', {
      id: 'draft-popover',
      'data-testid-bubble-popover-input': 'bubble-popover-input',
      placeholder: '이 부분이 어떻게 되어야 하는지 편하게 적어 줘',
      value: state.draft,
      onInput: (e) => { state.draft = e.target.value; },
    }),
    h('div', { class: 'bp-row' }, [
      h('span', { class: 'bp-hint' }, '⌘Enter 달기 · Esc 닫기'),
      h('span', { style: 'display:flex;gap:4px' }, [
        h('button', {
          class: 'bp-cancel',
          'data-testid-bubble-popover-cancel': 'bubble-popover-cancel',
          onClick: () => { state.sel = []; state.draft = ''; render(); },
        }, '닫기'),
        h('button', {
          class: 'bp-save',
          'data-testid-bubble-popover-save': 'bubble-popover-save',
          onClick: () => saveBubble(),
        }, '달기'),
      ]),
    ]),
  ]);
  // body 에 붙임. 포커스는 선택 전환 때마다 넣어 "바로 쓸 수 있게".
  const bodyEl = ref.section.querySelector('.frame-body');
  bodyEl.appendChild(pop);
  // 포커스는 처음 열릴 때 1회만 (매 render 마다 steal 하면 UX 깨짐).
  if (state.sel.length > 0 && !document.activeElement?.id?.startsWith?.('draft')) {
    const ta = document.getElementById('draft-popover');
    if (ta && !window.__popover_focused__) {
      ta.focus();
      window.__popover_focused__ = true;
    }
  }
  if (state.sel.length === 0) window.__popover_focused__ = false;
}

// M0-1130-AG: 손잡이 드래그. iframe 이 포인터를 가로채지 않도록 드래그 중엔 .dragging.
function installResizeHandle(appId, handle, section) {
  let start = null;
  const onMove = (ev) => {
    if (!start) return;
    const dx = ev.clientX - start.cx;
    const dy = ev.clientY - start.cy;
    const maxW = Math.max(240, Math.floor(window.innerWidth - start.left - 4));
    const w = Math.max(240, Math.min(maxW, start.w + dx));
    const h = Math.max(240, start.h + dy);
    state.frame[appId] = { w, h };
    state.viewport[appId] = { w, h };
    applyFrameSize(appId);
  };
  const onUp = () => {
    if (!start) return;
    start = null;
    section.classList.remove('dragging');
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
    document.body.style.userSelect = '';
  };
  handle.addEventListener('mousedown', (ev) => {
    ev.preventDefault();
    const rect = section.getBoundingClientRect();
    start = { cx: ev.clientX, cy: ev.clientY, w: rect.width, h: rect.height, left: rect.left };
    section.classList.add('dragging');
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  });
  handle.setAttribute('tabindex', '0');
  handle.addEventListener('keydown', (ev) => {
    if (ev.key !== ' ' && ev.key !== 'Enter') return;
    ev.preventDefault();
    const rect = section.getBoundingClientRect();
    state.frame[appId] = { w: rect.width + 20, h: rect.height + 15 };
    state.viewport[appId] = { ...state.frame[appId] };
    applyFrameSize(appId);
  });
}

// 각 레인이 bridge 초기화 전에 비어 있으면 안내 문구를 띄운다. 어떤 키·어떤 사유인지는
// 매니페스트 선언 (lane_watch 가 있으면 그것 참조) 이지만, 지금은 "렌더 안 됨" 수준으로만.
let laneStatusTimer = null;
function armLaneStatusWatcher() {
  if (laneStatusTimer) clearTimeout(laneStatusTimer);
  laneStatusTimer = setTimeout(() => {
    for (const appId of state.appIds) {
      try {
        const ref = frameRefs[appId];
        if (!ref) continue;
        const doc = ref.iframe.contentDocument;
        const bodyEl = doc && doc.body;
        const count = bodyEl ? bodyEl.querySelectorAll('*').length : 0;
        if (count < 5) {
          const label = laneLabel(appId);
          const reason = !doc
            ? label + ' 연결 대기 — iframe 로드 안 됨'
            : label + ' 연결 대기 — 렌더 안 됨 (요소 ' + count + '개)';
          state.laneStatus[appId] = reason;
          render();
        }
      } catch (e) {
        state.laneStatus[appId] = laneLabel(appId) + ' 연결 대기 — ' + (e.message || String(e));
        render();
      }
    }
  }, 6000);
}

// R-β1 · M1-1203-R: 액션 지도 — 화면 박스 + 액션 줄.
//   데이터는 build/action-map.json (서버가 /sim-config.json 응답에 action_map 으로 실어 줌).
//   screens: [{id, number, name, app, actions:[{number,label,label_actual?,kind,goes_to?,goes_to_any?,children?}]}]
//
//   레이아웃: 레인별 세로 열. screen.app 값 = 레인 ID.
//   박스 머리 = "<번호> <화면 이름>" (예: "3 CART").
//   액션 줄  = "<번호> <명세 이름>" (+ "(label_actual)" 보조 표기 · + " → <target>" 다음 화면).
//   들여쓰기 3단: 박스(0) · 액션(16px) · 자식 액션(32px).
//   자식 화면(번호가 "3A" 등 같은 자리수+알파벳): 부모 박스 바로 뒤에 배치 + "↩ <부모>" 되돌림 표시.
//
//   현 라운드 밖(다음 라운드): 걸음(walked) 하이라이트 · 말풍선 · ＋ EVENT 는 지도와 분리.
//   (상태 머신 step ↔ action 매핑이 아직 없음 — `label_actual` 보조 필드도 생성기 다음 판에서 채움.)

// 화면 번호에서 부모 번호 추출. "3A" → "3", "3A2" → "3A". 알파벳으로 끝나면 자식.
function parentScreenNumber(num) {
  if (typeof num !== 'string') return null;
  const m = num.match(/^(.*?)([A-Za-z]+)$/);
  if (!m) return null;
  return m[1] || null;
}

// goes_to id → 해당 screen 의 number. 없으면 null.
function targetNumberFor(screenById, targetId) {
  if (!targetId) return null;
  const s = screenById.get(targetId);
  return s ? s.number : null;
}

// R-β2 · M1-1203-T: step.testid 가 어느 액션에 꽂혔는지 색인.
//   반환: { byActionId: Map<actionId, number[]>, matched: Set<step.n>, nonActionTestids: Map<app, Set<testid>> }
//   매핑 규칙 (plan §4.2): (app, testid) 일치 액션 — 첫 매칭 1건만 초록. 같은 액션 여러 번 밟으면 step# 복수.
function buildActionIndex(screens) {
  const byApp = new Map(); // app → Map<testid, {actionId, screen}[]>
  const nonAction = new Map(); // app → Set<testid>
  const walkActions = (screen, actions) => {
    for (const a of actions) {
      const tids = Array.isArray(a.testids) ? a.testids : [];
      for (const tid of tids) {
        if (!byApp.has(screen.app)) byApp.set(screen.app, new Map());
        const m = byApp.get(screen.app);
        if (!m.has(tid)) m.set(tid, []);
        m.get(tid).push({ actionId: a.id, screenId: screen.id, screenNum: screen.number });
      }
      if (Array.isArray(a.children)) walkActions(screen, a.children);
    }
  };
  for (const s of screens) {
    walkActions(s, Array.isArray(s.actions) ? s.actions : []);
    const nat = Array.isArray(s.non_action_testids) ? s.non_action_testids : [];
    if (!nonAction.has(s.app)) nonAction.set(s.app, new Set());
    for (const t of nat) nonAction.get(s.app).add(t);
  }
  return { byApp, nonAction };
}

// R-β2: 각 step 을 액션/미매핑으로 분류.
//   byActionId: Map<actionId, number[]>  (walked · step.n 누적)
//   unmapped: Array<{ testid, app, screen, count, firstStep }>  (순서 유지 · 중복 묶음)
function classifySteps(steps, actionMap) {
  const byActionId = new Map();
  const unmappedMap = new Map(); // key = app+':'+testid
  if (!actionMap || !Array.isArray(actionMap.screens)) return { byActionId, unmapped: [] };
  const { byApp, nonAction } = buildActionIndex(actionMap.screens);
  for (const step of steps) {
    if (!step || !step.testid) continue;
    const appMap = byApp.get(step.app);
    const hits = appMap ? appMap.get(step.testid) : null;
    if (hits && hits.length > 0) {
      // 중복 시: step.screen 으로 1차 가지치기(가능하면), 아니면 첫 매칭.
      let hit = hits[0];
      if (hits.length > 1 && step.screen) {
        const narrowed = hits.find((h) => h.screenId === step.screen);
        if (narrowed) hit = narrowed;
      }
      if (!byActionId.has(hit.actionId)) byActionId.set(hit.actionId, []);
      byActionId.get(hit.actionId).push(step.n);
    } else {
      // non_action_testids 에 있으면 미매핑 아님 (ambient · 패널 등 의도적으로 액션 아님).
      const nat = nonAction.get(step.app);
      if (nat && nat.has(step.testid)) continue;
      const key = (step.app || '') + ':' + step.testid;
      if (!unmappedMap.has(key)) {
        unmappedMap.set(key, { testid: step.testid, app: step.app, screen: step.screen || '', count: 0, firstStep: step.n });
      }
      unmappedMap.get(key).count += 1;
    }
  }
  return { byActionId, unmapped: Array.from(unmappedMap.values()) };
}

// R-β2: 화면 전체가 "안 가본 화면" 인지 — 그 화면의 어떤 액션에도 walked step 이 없음.
//   자식 액션까지 뒤진다.
function screenIsUnvisited(screen, byActionId) {
  const walk = (list) => {
    for (const a of list) {
      if (byActionId.has(a.id)) return true;
      if (Array.isArray(a.children) && walk(a.children)) return true;
    }
    return false;
  };
  return !walk(Array.isArray(screen.actions) ? screen.actions : []);
}

// R-β2: 색 4단계 — `walked` · `expected` · `off-path` · `unvisited`.
//   자유: walked(초록) 또는 unvisited(○) 만 분기. 미매핑 클릭은 액션 줄 밖 섹션에 빨강.
//   시나리오: expected(노랑) · walked(초록) · off-path(빨강) · unvisited(○).
function colorForAction(action, ctx) {
  const walked = ctx.byActionId.get(action.id);
  const inScenario = ctx.testMode === 'scenario' && ctx.expectedSet && ctx.expectedSet.size > 0;
  if (walked && walked.length > 0) {
    if (inScenario && !ctx.expectedSet.has(action.id)) {
      return { kind: 'off-path', steps: walked };
    }
    return { kind: 'walked', steps: walked };
  }
  if (inScenario && ctx.expectedSet.has(action.id)) {
    return { kind: 'expected' };
  }
  return { kind: 'unvisited' };
}

// R065: 묶음 뱃지 범위 — min~max (단일이면 min).
function rangeText(steps) {
  if (!steps || steps.length === 0) return '';
  const sorted = [...steps].sort((a, b) => a - b);
  const mn = sorted[0]; const mx = sorted[sorted.length - 1];
  return mn === mx ? String(mn) : mn + '~' + mx;
}

// R060: localStorage 저장 헬퍼.
function saveMapBodyHeight(h) {
  state.mapBodyHeight = Math.max(60, Math.min(2000, h));
  try { window.localStorage.setItem('__shell_map_body_height__', String(state.mapBodyHeight)); } catch (_) {}
}
function saveShowSelectedOnly(v) {
  state.showSelectedOnly = v;
  try { window.localStorage.setItem('__shell_map_view_mode__', v ? 'selected' : 'all'); } catch (_) {}
}

// R-β3 · M1-1203-U · 결정 7: 묶음 뱃지 — 그룹 멤버 walked 합산.
function colorForGroup(group, ctx) {
  const stepsAll = [];
  let anyOffPath = false;
  for (const mid of group.members) {
    const steps = ctx.byActionId.get(mid);
    if (steps && steps.length > 0) {
      stepsAll.push(...steps);
      if (ctx.testMode === 'scenario' && ctx.expectedSet && !ctx.expectedSet.has(mid)) {
        anyOffPath = true;
      }
    }
  }
  if (stepsAll.length > 0) {
    if (anyOffPath) return { kind: 'off-path', steps: stepsAll };
    return { kind: 'walked', steps: stepsAll };
  }
  if (ctx.testMode === 'scenario' && ctx.expectedSet && group.members.some((m) => ctx.expectedSet.has(m))) {
    return { kind: 'expected' };
  }
  return { kind: 'unvisited' };
}

// 묶음(그룹) 한 줄: "<num> <group name> ×N [badge]"
function renderGroupLine(group, screenById, ctx) {
  const parts = [];
  parts.push(h('span', { class: 'map-action-num' }, (group.number || '') + ' '));
  parts.push(h('span', { class: 'map-action-label' }, group.name || group.id));
  parts.push(h('span', { class: 'map-action-group-count' }, ' ×' + group.members.length));

  const color = colorForGroup(group, ctx);
  let badgeClassName = 'map-action-badge';
  let badgeText = '';
  if (color.kind === 'walked') {
    badgeClassName += ' badge-walked';
    badgeText = '✓' + rangeText(color.steps); // R065: 범위 표시 (✓6~15 또는 ✓6)
  } else if (color.kind === 'expected') {
    badgeClassName += ' badge-expected';
    badgeText = '길';
  } else if (color.kind === 'off-path') {
    badgeClassName += ' badge-off-path';
    badgeText = '✗' + color.steps.length;
  } else {
    badgeClassName += ' badge-unvisited';
    badgeText = '○';
  }
  parts.push(h('span', {
    class: badgeClassName,
    'data-testid-map-action-badge': group.number || group.id,
    'data-badge-kind': color.kind,
  }, badgeText));

  return h('div', {
    class: 'map-action-line map-action-group map-action-' + color.kind,
    'data-testid-map-group': group.id,
    'data-group-id': group.id,
    'data-action-color': color.kind,
    'data-level': '2',
    style: 'padding-left:16px',
  }, parts);
}

// R-β3: 자식 요약 "k/n✓" (레벨 3 접힘 시).
function childSummary(action, ctx) {
  const children = Array.isArray(action.children) ? action.children : [];
  if (children.length === 0) return null;
  let walked = 0;
  for (const c of children) {
    if (ctx.byActionId.has(c.id)) walked += 1;
  }
  return walked + '/' + children.length + (walked > 0 ? '✓' : '');
}

// 액션 한 줄: "<num> <label> (label_actual)? → <tgt>? [badge] [+/-]"
function renderActionLine(action, depth, screenById, ctx, opts) {
  const parts = [];
  const children = Array.isArray(action.children) ? action.children : [];
  const hasChildren = children.length > 0;
  const expanded = opts && opts.expanded;

  // R-β3 · 결정 9: 레벨 2 에 ＋/－ 토글 (자식 있을 때).
  if (hasChildren && depth === 1) {
    parts.push(h('button', {
      class: 'map-action-toggle',
      'data-testid-map-action-toggle': action.number,
      'data-expanded': expanded ? '1' : '0',
      'aria-expanded': String(!!expanded),
      title: expanded ? '접기' : '펼치기',
      onClick: (e) => {
        e.stopPropagation();
        if (state.mapExpandedParents.has(action.id)) {
          state.mapExpandedParents.delete(action.id);
        } else {
          state.mapExpandedParents.add(action.id);
        }
        render();
      },
    }, expanded ? '−' : '＋'));
  }

  parts.push(h('span', { class: 'map-action-num' }, action.number + ' '));
  parts.push(h('span', { class: 'map-action-label' }, action.label || action.id || '—'));
  if (action.label_actual) {
    parts.push(h('span', { class: 'map-action-actual' }, ' (' + action.label_actual + ')'));
  }
  const arrows = [];
  const single = targetNumberFor(screenById, action.goes_to);
  if (single) arrows.push(single);
  if (Array.isArray(action.goes_to_any)) {
    for (const tid of action.goes_to_any) {
      const n = targetNumberFor(screenById, tid);
      if (n && !arrows.includes(n)) arrows.push(n);
    }
  }
  if (arrows.length > 0) {
    parts.push(h('span', { class: 'map-action-arrow' }, ' → ' + arrows.join(', ')));
  }

  const color = colorForAction(action, ctx);
  let badgeClassName = 'map-action-badge';
  let badgeText = '';
  if (color.kind === 'walked') {
    badgeClassName += ' badge-walked';
    badgeText = color.steps.map((n) => '✓' + n).join(' ');
  } else if (color.kind === 'expected') {
    badgeClassName += ' badge-expected';
    badgeText = '길';
  } else if (color.kind === 'off-path') {
    badgeClassName += ' badge-off-path';
    badgeText = '✗';
  } else {
    const hasTestids = Array.isArray(action.testids) && action.testids.length > 0;
    if (hasTestids || !hasChildren) {
      badgeClassName += ' badge-unvisited';
      badgeText = '○';
    } else {
      badgeText = '';
    }
  }
  if (badgeText) {
    parts.push(h('span', {
      class: badgeClassName,
      'data-testid-map-action-badge': action.number,
      'data-badge-kind': color.kind,
    }, badgeText));
  }

  // R-β3 · 결정 9: 접힘 부모면 "k/n✓" 요약.
  if (hasChildren && depth === 1 && !expanded) {
    const sum = childSummary(action, ctx);
    if (sum) {
      parts.push(h('span', {
        class: 'map-action-child-summary',
        'data-testid-map-action-summary': action.number,
      }, ' ' + sum));
    }
  }

  const goesToTargets = [];
  if (action.goes_to) goesToTargets.push(action.goes_to);
  for (const t of action.goes_to_any ?? []) if (!goesToTargets.includes(t)) goesToTargets.push(t);

  return h('div', {
    class: 'map-action-line'
      + (depth > 1 ? ' map-action-child' : '')
      + ' map-action-' + color.kind,
    'data-testid-map-action': action.number,
    'data-action-id': action.id || '',
    'data-action-kind': action.kind || '',
    'data-action-color': color.kind,
    'data-level': String(depth + 1),
    style: 'padding-left:' + (depth * 16) + 'px',
    ...(goesToTargets.length > 0 ? { 'data-action-goes-to': goesToTargets.join(' ') } : {}),
  }, parts);
}

// R-β3: 시나리오 경로에 자식 레벨 3 이 있으면 부모 자동 펼침.
function shouldAutoExpand(action, ctx) {
  const children = Array.isArray(action.children) ? action.children : [];
  if (children.length === 0) return false;
  if (ctx.testMode === 'scenario' && ctx.expectedSet) {
    for (const c of children) if (ctx.expectedSet.has(c.id)) return true;
  }
  // 자유 모드 · 자식 중 walked 있으면 자동 펼침 (결정 9).
  for (const c of children) if (ctx.byActionId.has(c.id)) return true;
  return false;
}

function renderActionTree(action, depth, screenById, ctx) {
  const children = Array.isArray(action.children) ? action.children : [];
  const hasChildren = children.length > 0;
  const manualExpanded = state.mapExpandedParents.has(action.id);
  const autoExpanded = shouldAutoExpand(action, ctx);
  const expanded = hasChildren && (manualExpanded || autoExpanded);
  const out = [renderActionLine(action, depth, screenById, ctx, { expanded })];
  if (expanded) {
    for (const c of children) {
      out.push(renderActionLine(c, depth + 1, screenById, ctx, { expanded: false }));
    }
  }
  return out;
}

// R-β3 · 결정 7: 그룹 멤버 집합(렌더에서 개별 줄 생략).
function buildGroupedMembers(screen) {
  const set = new Set();
  const firstByMember = new Map(); // memberId → groupId (첫 그룹)
  for (const g of screen.action_groups ?? []) {
    for (const m of g.members ?? []) {
      if (!set.has(m)) { set.add(m); firstByMember.set(m, g.id); }
    }
  }
  return { memberSet: set, firstByMember };
}

// R060: [선택된 액션만] 모드 — 이 화면에 walked(또는 시나리오 expected) 액션이 있는지 확인.
function screenHasWalked(screen, ctx) {
  for (const a of screen.actions || []) {
    if (ctx.byActionId.has(a.id)) return true;
    for (const c of a.children || []) if (ctx.byActionId.has(c.id)) return true;
  }
  for (const g of screen.action_groups || []) {
    for (const m of g.members) if (ctx.byActionId.has(m)) return true;
  }
  if (ctx.testMode === 'scenario' && ctx.expectedSet) {
    for (const a of screen.actions || []) if (ctx.expectedSet.has(a.id)) return true;
    for (const g of screen.action_groups || []) {
      for (const m of g.members) if (ctx.expectedSet.has(m)) return true;
    }
  }
  return false;
}

// 화면 박스: 머리(번호 + 이름 [+ ↩ 부모] [+ ○]) · 액션 줄 목록.
function renderScreenBox(screen, screenById, ctx) {
  if (ctx.showSelectedOnly && !screenHasWalked(screen, ctx)) return null; // R060: 걸은 액션 없는 화면 숨김
  const parentNum = parentScreenNumber(screen.number);
  const headChildren = [
    h('span', { class: 'map-screen-num' }, screen.number + ' '),
    h('span', { class: 'map-screen-name' }, screen.name || screen.id || '—'),
  ];
  if (parentNum) {
    headChildren.push(h('span', {
      class: 'map-screen-back',
      'data-testid-map-screen-back': parentNum,
      title: '부모 화면으로 돌아감',
    }, ' ↩ ' + parentNum));
  }
  // R-β2 · M1-1203-T · 결정 4: 안 가본 화면이면 박스 머리에 ○.
  const unvisited = screenIsUnvisited(screen, ctx.byActionId);
  if (unvisited) {
    headChildren.push(h('span', {
      class: 'map-screen-unvisited',
      'data-testid-map-screen-unvisited': screen.number,
      title: '안 가본 화면',
    }, ' ○'));
  }

  // M3-1203-W · 액션 0개 화면(C7·C8·C10 등) = 머리만 작게.
  const actionsRaw = Array.isArray(screen.actions) ? screen.actions : [];
  const groupsRaw = Array.isArray(screen.action_groups) ? screen.action_groups : [];
  if (actionsRaw.length === 0 && groupsRaw.length === 0) {
    return h('div', {
      class: 'map-screen-box map-screen-head-only'
        + (parentNum ? ' map-screen-child' : '')
        + (unvisited ? ' map-screen-unvisited-head' : ''),
      'data-testid-map-screen': screen.number,
      'data-screen-id': screen.id || '',
      'data-screen-app': screen.app || '',
      'data-screen-head-only': '1',
      'data-screen-unvisited': unvisited ? '1' : '0',
    }, [
      h('div', { class: 'map-screen-head' }, headChildren),
    ]);
  }

  // R062: 화면 접힘/펼침 — screenExpanded 에 없으면 머리 + 요약만 표시.
  const screenId = screen.id || screen.number;
  const isExpanded = state.screenExpanded.has(screenId);
  if (!isExpanded) {
    const totalCount = actionsRaw.length;
    const walkedCount = actionsRaw.filter((a) => ctx.byActionId.has(a.id)).length;
    const summaryText = walkedCount > 0
      ? (walkedCount + '/' + totalCount + ' ✓')
      : ('액션 ' + totalCount + ' 개');
    return h('div', {
      class: 'map-screen-box map-screen-head-only map-screen-collapsed'
        + (parentNum ? ' map-screen-child' : '')
        + (unvisited ? ' map-screen-unvisited-head' : ''),
      'data-testid-map-screen': screen.number,
      'data-screen-id': screen.id || '',
      'data-screen-app': screen.app || '',
      'data-screen-collapsed': '1',
      'data-screen-unvisited': unvisited ? '1' : '0',
      style: { cursor: 'pointer' },
      onClick: () => { state.screenExpanded.add(screenId); render(); },
    }, [
      h('div', { class: 'map-screen-head' }, headChildren),
      h('div', { class: 'map-screen-summary' }, summaryText),
    ]);
  }

  // R-β3 · M1-1203-U · 결정 7: 그룹 묶음 — 멤버 액션 개별 줄 숨기고 그룹 한 줄로.
  const groups = Array.isArray(screen.action_groups) ? screen.action_groups : [];
  const { memberSet, firstByMember } = buildGroupedMembers(screen);
  const actions = Array.isArray(screen.actions) ? screen.actions : [];

  // 레벨 2 라인 모음(그룹 또는 단독 액션). 이후 접기 결정 시 이 목록을 기준으로.
  //   item: { kind:'group'|'action', id, forceVisible, nodes }
  const l2items = [];
  const groupById = new Map(groups.map((g) => [g.id, g]));
  const emittedGroupIds = new Set();
  const recentIds = new Set(); // 결정 8: 최근 누른 액션은 항상 보임.
  for (const step of state.steps.slice(-3)) {
    // step 이 특정 action id 를 알 수 없어 byActionId 역조사
    // (여기선 그냥 "가장 마지막 3단계가 해당한 action" 을 사용)
  }
  for (const [aid, stepsArr] of ctx.byActionId) {
    if (stepsArr && stepsArr.length > 0) {
      const last = Math.max(...stepsArr);
      if (last >= Math.max(1, state.steps.length - 2)) recentIds.add(aid);
    }
  }

  for (const a of actions) {
    if (memberSet.has(a.id)) {
      const gid = firstByMember.get(a.id);
      if (!emittedGroupIds.has(gid)) {
        emittedGroupIds.add(gid);
        const g = groupById.get(gid);
        const groupMemberIdx = g.members.indexOf(a.id);
        // 첫 번째 멤버(선언 순서) 자리에만 그룹을 낸다 — 자연 위치 유지.
        if (groupMemberIdx === 0) {
          const walked = g.members.some((m) => ctx.byActionId.has(m));
          const inScenarioPath = ctx.testMode === 'scenario' && ctx.expectedSet && g.members.some((m) => ctx.expectedSet.has(m));
          l2items.push({
            kind: 'group',
            id: gid,
            forceVisible: walked || inScenarioPath,
            nodes: [renderGroupLine(g, screenById, ctx)],
          });
        }
      }
      continue;
    }
    const walked = ctx.byActionId.has(a.id);
    const inScenarioPath = ctx.testMode === 'scenario' && ctx.expectedSet && ctx.expectedSet.has(a.id);
    const isRecent = recentIds.has(a.id);
    l2items.push({
      kind: 'action',
      id: a.id,
      forceVisible: walked || inScenarioPath || isRecent,
      nodes: renderActionTree(a, 1, screenById, ctx),
    });
  }

  // R-β3 · 결정 8: 레벨 2 > LIMIT 이면 "+N 개 더" 접기 · 길·방금 누름은 항상 보임.
  const LIMIT = 5; // R063: 최대 5개
  const actionNodes = [];
  const moreExpanded = state.mapExpandedMore.has(screenId);
  if (l2items.length <= LIMIT || moreExpanded) {
    for (const it of l2items) actionNodes.push(...it.nodes);
    if (moreExpanded && l2items.length > LIMIT) {
      actionNodes.push(h('button', {
        class: 'map-action-fold-toggle',
        'data-testid-map-fold-toggle': screenId,
        'data-expanded': '1',
        onClick: () => { state.mapExpandedMore.delete(screenId); render(); },
      }, '− 접기'));
    }
  } else {
    const kept = [];
    const forced = [];
    for (const it of l2items) {
      if (it.forceVisible) forced.push(it);
      else kept.push(it);
    }
    // 유지 순서: 선언 순서에서 forced 는 원래 위치에, kept 는 선두 LIMIT-forced.length 개만.
    const slots = new Set();
    for (const it of forced) slots.add(it.id);
    let budget = Math.max(0, LIMIT - forced.length);
    for (const it of kept) {
      if (budget <= 0) break;
      slots.add(it.id);
      budget -= 1;
    }
    let hidden = 0;
    for (const it of l2items) {
      if (slots.has(it.id)) {
        for (const n of it.nodes) actionNodes.push(n);
      } else {
        hidden += 1;
      }
    }
    if (hidden > 0) {
      actionNodes.push(h('button', {
        class: 'map-action-fold-toggle',
        'data-testid-map-fold-toggle': screenId,
        'data-expanded': '0',
        'data-hidden-count': String(hidden),
        onClick: () => { state.mapExpandedMore.add(screenId); render(); },
      }, '＋' + hidden + ' 개 더'));
    }
  }

  return h('div', {
    class: 'map-screen-box'
      + (parentNum ? ' map-screen-child' : '')
      + (unvisited ? ' map-screen-unvisited-head' : ''),
    'data-testid-map-screen': screen.number,
    'data-screen-id': screen.id || '',
    'data-screen-app': screen.app || '',
    'data-screen-unvisited': unvisited ? '1' : '0',
  }, [
    h('div', {
      class: 'map-screen-head',
      style: { cursor: 'pointer' },
      title: '클릭으로 접기',
      onClick: () => { state.screenExpanded.delete(screenId); render(); },
    }, headChildren),
    actionNodes.length > 0
      ? h('div', { class: 'map-screen-actions' }, actionNodes)
      : h('div', { class: 'map-screen-empty' }, '액션 없음'),
  ]);
}

// R-β2 · M1-1203-T · [REQ 3]: 미매핑 클릭 모아 보기 — 맵 아래 빨강 섹션.
function renderUnmappedSection(unmapped) {
  if (!Array.isArray(unmapped) || unmapped.length === 0) return null;
  const rows = unmapped.map((u) => {
    const where = u.screen ? (u.app + ' · ' + u.screen) : (u.app || '—');
    const tail = u.count > 1 ? (' (' + u.count + '회)') : '';
    return h('div', {
      class: 'map-unmapped-row',
      'data-testid-map-unmapped-row': u.app + ':' + u.testid,
    }, [
      h('span', { class: 'map-unmapped-num' }, '#' + u.firstStep + ' '), // R065: step# 표시
      h('span', { class: 'map-unmapped-testid' }, u.testid),
      h('span', { class: 'map-unmapped-where' }, ' · ' + where + tail),
    ]);
  });
  return h('div', {
    class: 'map-unmapped',
    'data-testid-map-unmapped': 'section',
    'data-unmapped-count': String(unmapped.length),
  }, [
    h('div', { class: 'map-unmapped-head' }, '미매핑 (' + unmapped.length + ') — 지도에 없는 testid'),
    h('div', { class: 'map-unmapped-body' }, rows),
  ]);
}

// R060: ResizeObserver 참조 — render() 마다 재등록.
let _mapResizeObs = null;

// R-W · M1-1203-W · 결정 6(연동 점선): 레인 간 goes_to SVG 점선 오버레이.
let _crossLaneSVGReq = null;
function scheduleCrossLaneSVG() {
  if (_crossLaneSVGReq) return;
  _crossLaneSVGReq = requestAnimationFrame(() => {
    _crossLaneSVGReq = null;
    drawCrossLaneSVG();
  });
}

function drawCrossLaneSVG() {
  const wrap = document.querySelector('[data-lanes-wrap]');
  const svg = document.querySelector('[data-cross-svg]');
  if (!wrap || !svg) return;
  const wrapRect = wrap.getBoundingClientRect();
  const screenElMap = new Map();
  wrap.querySelectorAll('[data-screen-id]').forEach((el) => {
    const id = el.getAttribute('data-screen-id');
    if (id) screenElMap.set(id, el);
  });
  const paths = [];
  wrap.querySelectorAll('[data-action-goes-to]').forEach((srcEl) => {
    const targets = srcEl.getAttribute('data-action-goes-to').split(' ').filter(Boolean);
    const srcTrack = srcEl.closest('[data-testid-map-lane-track]');
    if (!srcTrack) return;
    const srcLaneId = srcTrack.getAttribute('data-testid-map-lane-track');
    for (const targetId of targets) {
      const dstEl = screenElMap.get(targetId);
      if (!dstEl) continue;
      const dstTrack = dstEl.closest('[data-testid-map-lane-track]');
      if (!dstTrack || dstTrack.getAttribute('data-testid-map-lane-track') === srcLaneId) continue;
      const sr = srcEl.getBoundingClientRect();
      const dr = dstEl.getBoundingClientRect();
      const x1 = sr.right - wrapRect.left;
      const y1 = (sr.top + sr.bottom) / 2 - wrapRect.top;
      const x2 = dr.left - wrapRect.left;
      const y2 = (dr.top + dr.bottom) / 2 - wrapRect.top;
      const cx = (x1 + x2) / 2;
      paths.push(
        `<path d="M${x1.toFixed(0)},${y1.toFixed(0)} C${cx.toFixed(0)},${y1.toFixed(0)} ${cx.toFixed(0)},${y2.toFixed(0)} ${x2.toFixed(0)},${y2.toFixed(0)}" ` +
        `stroke="#C44D1F" stroke-width="1.5" stroke-dasharray="4,3" fill="none" opacity="0.75" data-cross-lane-line="1"/>`
      );
    }
  });
  svg.setAttribute('width', String(wrap.offsetWidth));
  svg.setAttribute('height', String(wrap.offsetHeight));
  svg.innerHTML = paths.join('');
}

function attachCrossLaneScrollListeners() {
  const wrap = document.querySelector('[data-lanes-wrap]');
  if (!wrap) return;
  wrap.querySelectorAll('.map-lane-body-horizontal').forEach((body) => {
    body.addEventListener('scroll', scheduleCrossLaneSVG, { passive: true });
  });
}

function renderMap() {
  const curPath = state.paths.find((p) => p.id === state.pathId) ?? state.paths[0] ?? { id: '—', title: '경로 없음', cells: [] };
  const curPathStatus = state.pathStatuses[curPath.id] ?? '미확인';

  // V-2 (M3-1202-F): 자유/시나리오 테스트 모드 토글. (액션 지도 본체와는 분리 — 다음 라운드에서 연결.)
  const testModeSeg = h('div', { class: 'map-seg', role: 'group', 'aria-label': '테스트 모드' }, [
    h('button', {
      'data-testid-test-mode': 'free',
      class: state.testMode === 'free' ? 'on' : '',
      onClick: () => { state.testMode = 'free'; render(); },
    }, '자유'),
    h('button', {
      'data-testid-test-mode': 'scenario',
      class: state.testMode === 'scenario' ? 'on' : '',
      onClick: () => { state.testMode = 'scenario'; render(); },
    }, '시나리오'),
  ]);

  // R058: 자유 모드에서 드롭박스 비활성 (회색 · 클릭 무시).
  const pathDisabled = state.testMode === 'free';
  const pathPicker = h('div', { style: 'position:relative' }, [
    h('button', {
      class: 'path-toggle' + (state.pathOpen ? ' open' : '') + (pathDisabled ? ' path-toggle-disabled' : ''),
      id: 'btn-path-toggle', 'aria-expanded': String(state.pathOpen),
      'data-testid-path-toggle': 'map-path-toggle',
      style: 'min-height:30px;padding:3px 10px',
      onClick: () => { if (pathDisabled) return; state.pathOpen = !state.pathOpen; render(); },
    }, [
      h('span', { class: 'path-id' }, curPath.id),
      h('span', { class: 'path-title' }, curPath.title || ''),
      h('span', { class: badgeClass(curPathStatus) + ' path-status' }, curPathStatus),
      h('span', { class: 'path-caret' }, '▾'),
    ]),
    state.pathOpen ? renderPathPopover() : null,
  ]);

  const collapseBtn = h('button', {
    class: 'map-collapse',
    'data-testid-map-collapse': state.mapOpen ? 'collapse' : 'expand',
    'aria-expanded': String(state.mapOpen),
    onClick: () => { state.mapOpen = !state.mapOpen; render(); },
  }, state.mapOpen ? '⌃ 접기' : '⌄ 펼치기');

  const pathSection = h('div', { style: 'display:flex;flex-direction:column;gap:4px;align-items:flex-start' }, [
    testModeSeg,
    pathPicker,
  ]);

  // R060: [선택된 액션만 / 전체] 토글.
  const viewSeg = h('div', { class: 'map-seg', role: 'group', 'aria-label': '보기 모드', 'data-testid-map-view-seg': '1' }, [
    h('button', {
      class: state.showSelectedOnly ? 'on' : '',
      'data-testid-map-view': 'selected',
      onClick: () => { saveShowSelectedOnly(true); render(); },
    }, '선택된 액션만'),
    h('button', {
      class: !state.showSelectedOnly ? 'on' : '',
      'data-testid-map-view': 'all',
      onClick: () => { saveShowSelectedOnly(false); render(); },
    }, '전체'),
  ]);

  const head = h('div', { class: 'map-head' }, [
    h('div', { class: 'map-head-left' }, [
      h('span', { class: 'map-title' }, '시나리오'),
      pathSection,
      viewSeg,
    ]),
    h('div', { class: 'map-head-right' }, [collapseBtn]),
  ]);

  const screens = Array.isArray(state.actionMap?.screens) ? state.actionMap.screens : [];

  if (!state.mapOpen) {
    const summaryLine = screens.map((s) => s.number + ' ' + (s.name || s.id)).join(' · ');
    return h('section', { class: 'map-wrap', 'aria-label': '시나리오 · 접힘' }, [
      head,
      h('div', { class: 'map-collapsed-line', 'data-testid-map-summary': 'summary' }, summaryLine || '지도 데이터 없음'),
    ]);
  }

  if (screens.length === 0) {
    return h('section', { class: 'map-wrap', 'aria-label': '시나리오 · 펼침' }, [
      head,
      h('div', { class: 'map-empty', 'data-testid-map-empty': 'empty' },
        '지도 데이터 없음 — build/action-map.json 이 비었거나 서버가 action_map 을 안 내려줌'),
    ]);
  }

  const screenById = new Map(screens.map((s) => [s.id, s]));

  // R-β2 · M1-1203-T: step → 액션 매핑 (초록/○) + 미매핑 모음 (빨강).
  //   scenario expected set 은 fixture 에 action id 가 아직 없다 — 이번 라운드는 null 로 두고
  //   (REQ 2 끝: "변환기는 다음 라운드 R-δ") 노랑 하이라이트는 scenario fixture 가 변환된 다음부터.
  const classified = classifySteps(state.steps, state.actionMap);
  const ctx = {
    byActionId: classified.byActionId,
    testMode: state.testMode,
    expectedSet: null, // R-δ 에서 scenario 변환 후 채움
    showSelectedOnly: state.showSelectedOnly, // R060
  };

  // R-β3 · M1-1203-U · 결정 6: 가로 흐름 배치.
  // M3-1203-W: 열(column) = 시작 화면에서의 흐름 단계. 같은 단계 갈래는 **같은 열에 위아래로** 쌓음.
  //   주 흐름(main_flow) 은 맨 위 줄에 한 줄로. 선언 없으면 레인별 BFS 선형 경로로 떨어진다.
  //   박스 사이 화살표 = 실제 main_flow goes_to 연결만 (옆 박스마다 붙이지 않음).
  //   레인 간 연동 = SVG 점선 (drawCrossLaneSVG).
  const laneOrder = [];
  const laneScreens = new Map();
  for (const s of screens) {
    const lane = s.app || 'etc';
    if (!laneScreens.has(lane)) { laneScreens.set(lane, []); laneOrder.push(lane); }
    laneScreens.get(lane).push(s);
  }

  // 같은 레인 안 goes_to 수집기 (children 재귀 포함).
  function sameLaneGoesTo(screen, idToScreen) {
    const out = new Set();
    const walk = (act) => {
      if (act.goes_to && idToScreen.has(act.goes_to) && act.goes_to !== screen.id) out.add(act.goes_to);
      for (const g of act.goes_to_any || []) if (idToScreen.has(g) && g !== screen.id) out.add(g);
      for (const c of act.children || []) walk(c);
    };
    for (const a of screen.actions || []) walk(a);
    return [...out];
  }

  // 선언 없을 때의 fallback main flow: 선언 순서 첫 화면에서 goes_to 따라가는 선형 경로.
  function fallbackMainFlow(laneList) {
    if (laneList.length === 0) return [];
    const idToScreen = new Map(laneList.map((s) => [s.id, s]));
    const incoming = new Set();
    for (const s of laneList) for (const t of sameLaneGoesTo(s, idToScreen)) incoming.add(t);
    const root = laneList.find((s) => !incoming.has(s.id)) || laneList[0];
    const chain = [root.id];
    const seen = new Set([root.id]);
    let cur = root;
    while (cur) {
      const next = sameLaneGoesTo(cur, idToScreen).find((id) => !seen.has(id));
      if (!next) break;
      chain.push(next);
      seen.add(next);
      cur = idToScreen.get(next);
    }
    return chain;
  }

  // 레인별 열 배정: main_flow 화면은 순서대로 col 0..N-1,
  //   나머지는 (같은 레인 안) 가장 깊은 부모의 col + 1 로 전파.
  //   부모 없는 고아는 maxCol + 1 부터 하나씩 새 열로 떨어뜨림.
  function assignColumns(laneList, mainFlowIds) {
    const idToScreen = new Map(laneList.map((s) => [s.id, s]));
    const col = new Map();
    const inLane = new Set(laneList.map((s) => s.id));
    const mainFiltered = (mainFlowIds || []).filter((id) => inLane.has(id));
    mainFiltered.forEach((id, idx) => col.set(id, idx));

    let changed = true;
    let safety = laneList.length * laneList.length + 5;
    while (changed && safety-- > 0) {
      changed = false;
      for (const s of laneList) {
        if (col.has(s.id)) continue;
        let deepest = -1;
        for (const p of laneList) {
          if (p.id === s.id) continue;
          if (sameLaneGoesTo(p, idToScreen).includes(s.id) && col.has(p.id)) {
            deepest = Math.max(deepest, col.get(p.id) + 1);
          }
        }
        if (deepest >= 0) { col.set(s.id, deepest); changed = true; }
      }
    }
    let maxCol = 0;
    for (const v of col.values()) maxCol = Math.max(maxCol, v);
    for (const s of laneList) {
      if (!col.has(s.id)) { maxCol += 1; col.set(s.id, maxCol); }
    }
    return col;
  }

  // 레인 간 goes_to(연동) 집합 — 점선 화살표용(crossBadge + SVG).
  const laneOf = new Map(screens.map((s) => [s.id, s.app]));
  function hasCrossLaneTarget(screen) {
    for (const a of screen.actions || []) {
      const walk = (act) => {
        if (act.goes_to && laneOf.get(act.goes_to) && laneOf.get(act.goes_to) !== screen.app) return true;
        for (const g of act.goes_to_any || []) if (laneOf.get(g) && laneOf.get(g) !== screen.app) return true;
        for (const c of act.children || []) if (walk(c)) return true;
        return false;
      };
      if (walk(a)) return true;
    }
    return false;
  }

  const mainFlowsDecl = (state.actionMap && typeof state.actionMap.main_flows === 'object') ? state.actionMap.main_flows : null;

  const lanes = laneOrder.map((lane) => {
    const laneList = laneScreens.get(lane) || [];
    const label = lane === 'etc' ? '기타' : laneLabel(lane);
    const idToScreen = new Map(laneList.map((s) => [s.id, s]));
    const declared = mainFlowsDecl?.[lane];
    const mainFlow = Array.isArray(declared) && declared.length > 0
      ? declared.filter((id) => idToScreen.has(id))
      : fallbackMainFlow(laneList);
    const mainSet = new Set(mainFlow);
    const mainIdx = new Map(mainFlow.map((id, i) => [id, i]));
    const colOf = assignColumns(laneList, mainFlow);

    // 열 → 화면 목록 (주 흐름 먼저, 나머지는 선언 순서).
    const colMap = new Map();
    for (const s of laneList) {
      const c = colOf.get(s.id);
      if (!colMap.has(c)) colMap.set(c, []);
      colMap.get(c).push(s);
    }
    for (const [, list] of colMap) {
      list.sort((a, b) => {
        const aIsMain = mainSet.has(a.id);
        const bIsMain = mainSet.has(b.id);
        if (aIsMain && bIsMain) return mainIdx.get(a.id) - mainIdx.get(b.id);
        if (aIsMain) return -1;
        if (bIsMain) return 1;
        return laneList.indexOf(a) - laneList.indexOf(b);
      });
    }
    const colKeys = [...colMap.keys()].sort((a, b) => a - b);

    const trackChildren = [];
    colKeys.forEach((c, i) => {
      const colScreens = colMap.get(c);
      // R060: showSelectedOnly 시 null 반환 박스 필터링.
      const colBoxes = colScreens.map((s) => renderScreenBox(s, screenById, ctx)).filter(Boolean);
      if (colBoxes.length > 0 || !ctx.showSelectedOnly) {
        trackChildren.push(h('div', {
          class: 'map-col',
          'data-testid-map-col': lane + ':' + c,
          'data-col-index': String(c),
        }, colBoxes));
      }

      if (i < colKeys.length - 1) {
        // 다음 열의 주 흐름 화면이 이번 열의 주 흐름 화면에서 실제 goes_to 로 연결될 때만 → 화살표.
        const nextC = colKeys[i + 1];
        const curMain = colScreens.find((s) => mainSet.has(s.id));
        const nextMain = (colMap.get(nextC) || []).find((s) => mainSet.has(s.id));
        if (curMain && nextMain && sameLaneGoesTo(curMain, idToScreen).includes(nextMain.id)) {
          trackChildren.push(h('div', {
            class: 'map-flow-arrow',
            'data-testid-map-flow-arrow': curMain.number + '→' + nextMain.number,
            'aria-hidden': 'true',
          }, '→'));
        } else {
          // 간격은 유지 (빈 자리) — 주 흐름이 끊긴 지점은 화살표 없이 둔다.
          trackChildren.push(h('div', {
            class: 'map-flow-arrow map-flow-arrow-empty',
            'aria-hidden': 'true',
          }, ''));
        }
      }
    });

    const crossBadge = laneList.some(hasCrossLaneTarget)
      ? h('span', { class: 'map-lane-cross', title: '다른 레인으로 연동 (점선 화살표)' }, ' ⇢')
      : null;
    return h('div', {
      class: 'map-lane map-lane-horizontal',
      'data-testid-map-lane': lane,
      'data-lane-direction': 'horizontal',
    }, [
      h('div', { class: 'map-lane-head' }, [
        h('span', { class: 'map-lane-head-label' }, label),
        h('span', { class: 'map-lane-head-count' }, ' · ' + laneList.length + '개 화면'),
        crossBadge,
      ]),
      // R060: max-height 를 state.mapBodyHeight 인라인으로 적용.
      h('div', { class: 'map-lane-body map-lane-body-horizontal', 'data-testid-map-lane-track': lane, style: 'max-height:' + state.mapBodyHeight + 'px' }, trackChildren),
    ]);
  });

  // 시나리오 모드 "변환 전" 안내 — fixture 가 action id 를 아직 안 가짐.
  const scenarioNotice = (state.testMode === 'scenario')
    ? h('div', {
        class: 'map-scenario-notice',
        'data-testid-map-scenario-notice': 'pre-convert',
      }, '시나리오 모드 — 기존 경로가 액션 id 변환 전 · 노랑 길 표시 없음 (변환기는 R-δ)')
    : null;

  const unmappedSection = renderUnmappedSection(classified.unmapped);

  // R060: 맵 높이 조절 손잡이 — mousedown → mousemove 로 max-height 조절 · mouseup 에 localStorage 저장.
  const resizeHandle = h('div', {
    class: 'map-resize-handle',
    'data-testid-map-resize': 'handle',
    title: '끌어서 맵 높이 조절',
    onMousedown: (e) => {
      e.preventDefault();
      const startY = e.clientY;
      const startH = state.mapBodyHeight;
      const onMove = (ev) => {
        const newH = Math.max(60, Math.min(2000, startH + ev.clientY - startY));
        document.querySelectorAll('.map-lane-body-horizontal').forEach((el) => {
          el.style.maxHeight = newH + 'px';
        });
      };
      const onUp = (ev) => {
        saveMapBodyHeight(Math.max(60, Math.min(2000, startH + ev.clientY - startY)));
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
      };
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    },
  }, [h('div', { class: 'map-resize-handle-bar' })]);

  // R060: ResizeObserver — CSS resize:vertical 사용자 조절 → localStorage '__map_height__' 저장·복원.
  if (_mapResizeObs) { _mapResizeObs.disconnect(); _mapResizeObs = null; }
  const mapWrapEl = h('section', { class: 'map-wrap', 'aria-label': '시나리오 · 펼침' }, [
    head,
    scenarioNotice,
    h('div', { class: 'map-lanes-wrap', 'data-lanes-wrap': '1' }, [
      h('div', { class: 'map-lanes map-lanes-flow', 'data-testid-map-lanes': 'lanes', 'data-layout': 'horizontal' }, lanes),
      h('svg', { class: 'map-cross-svg', 'data-cross-svg': '1', 'aria-hidden': 'true' }),
    ]),
    unmappedSection,
    resizeHandle,
  ]);
  try { const sh = localStorage.getItem('__map_height__'); if (sh) mapWrapEl.style.height = sh; } catch (_) {}
  requestAnimationFrame(() => {
    if (!mapWrapEl.isConnected) return;
    _mapResizeObs = new ResizeObserver(() => {
      const ht = mapWrapEl.getBoundingClientRect().height;
      if (ht > 0) { try { localStorage.setItem('__map_height__', ht + 'px'); } catch (_) {} }
    });
    _mapResizeObs.observe(mapWrapEl);
  });
  return mapWrapEl;
}

// V-1 (M3-1202-D): 노드 사이 ＋ 가 띄우는 EVENT 선택 메뉴.
//   path.events(중복 제거) 를 그대로 보여 주고 클릭 시 sel 에 kind='insert' 로 추가.
//   자유 입력 아님(spec: machine.js EVENT 목록에서만).
function renderEventPicker(i, pathEvents) {
  const events = Array.isArray(pathEvents) ? pathEvents : [];
  return h('div', {
    class: 'map-insert-menu',
    'data-testid-map-insert-menu': 'menu-' + i,
    onClick: (e) => e.stopPropagation(),
  }, [
    h('div', { class: 'mim-title' }, (i + 1) + '·' + (i + 2) + ' 사이 · EVENT 고르기'),
    events.length === 0
      ? h('div', { class: 'mim-empty' }, '이 경로에 EVENT 가 없다 — paths.json 확인')
      : h('div', { class: 'mim-list' }, events.map((ev) => h('button', {
          class: 'mim-item',
          'data-testid-map-insert-event': 'event-' + ev,
          onClick: () => {
            const tid = 'insert:' + (i + 1);
            const idx = state.sel.findIndex((x) => x.testid === tid);
            if (idx >= 0) state.sel.splice(idx, 1);
            state.sel.push({
              app: 'shell', testid: tid,
              name: (i + 1) + '·' + (i + 2) + ' 사이 · ' + ev,
              kind: 'insert', event: ev,
            });
            state.insertMenuAt = null;
            render();
          },
        }, ev))),
    h('div', { class: 'mim-foot' }, [
      h('button', {
        class: 'mim-close',
        'data-testid-map-insert-close': 'close-' + i,
        onClick: () => { state.insertMenuAt = null; render(); },
      }, '닫기'),
    ]),
  ]);
}

// V-1 (M3-1202-D): 지도 노드 💬 아이콘 클릭으로 열리는 말풍선 사이드 패널.
//   하단 "단계 기록" 이 가지고 있던 말풍선 달기·수정·삭제·되돌리기 UI 를 이 패널 안으로 옮김.
//   내부 셀렉터 `bubble-edit-ta-${id}` · data-testid-bubble-edit · data-testid-bubble-del
//   은 기존 이름 그대로 유지 (E 회귀 스펙 셀렉터).
function renderBubbleSidePanel(stepN) {
  const stepBubs = state.bubbles.filter((b) => b.step === stepN);
  const rows = stepBubs.map((b) => {
    const statusText = b.send_failed
      ? '못 보냄 — 채널 push 실패'
      : b.dirty
      ? '수정됨 — 다시 보내기 필요'
      : b.summarized ? '정리됨' : b.sent ? '오케에게 보냄' : '아직 안 보냄';
    const statusColor = b.send_failed ? '#8A2E2E' : b.dirty ? '#8A4300' : '#5E5E59';
    const isEditing = state.editingBubbleId === b.id;
    return h('div', {
      class: 'bubble-item' + (isEditing ? ' focused' : ''),
      'data-testid-bubble': 'bubble-' + b.id,
      'data-testid-bubble-dirty': b.dirty ? '1' : '0',
      onClick: (e) => {
        if (isEditing) return;
        const tgt = e.target;
        if (tgt && tgt.closest && tgt.closest('[data-no-jump]')) return;
        pinFocusBubbleStep(b);
      },
    }, [
      h('div', { style: 'display:flex;justify-content:space-between;gap:6px;align-items:center;flex-wrap:wrap' }, [
        h('span', { style: 'font-size:11px;color:' + statusColor },
          '#' + b.id + ' · ' + (b.targets || []).map((t) => (t.name || t.testid)).join(', ') + ' · ' + statusText),
        h('span', { 'data-no-jump': '1', style: 'display:flex;gap:4px' }, [
          b.send_failed ? h('button', {
            'data-testid-bubble-retry': 'retry-' + b.id,
            style: 'height:22px;padding:0 8px;border:1px solid #C9A0A0;border-radius:6px;background:#fff;color:#8A2E2E;font-size:11px;cursor:pointer',
            onClick: (e) => { e.stopPropagation(); sendToOke(); },
          }, '다시 보내기') : null,
          h('button', {
            'data-testid-bubble-edit': 'edit-' + b.id,
            style: 'height:22px;padding:0 8px;border:1px solid #C9C9C4;border-radius:6px;background:#fff;font-size:11px;cursor:pointer',
            onClick: (e) => { e.stopPropagation(); beginEditBubble(b.id); },
          }, isEditing ? '편집중' : '수정'),
          h('button', {
            'data-testid-bubble-del': 'del-' + b.id,
            style: 'height:22px;padding:0 8px;border:1px solid #C9A0A0;border-radius:6px;background:#fff;color:#8A2E2E;font-size:11px;cursor:pointer',
            onClick: (e) => { e.stopPropagation(); deleteBubble(b.id); },
          }, '삭제'),
        ]),
      ]),
      isEditing
        ? h('div', { class: 'bubble-edit-inline', 'data-no-jump': '1' }, [
            h('textarea', {
              id: 'bubble-edit-ta-' + b.id,
              'data-testid-bubble-edit-input': 'edit-input-' + b.id,
              value: state.editDraft,
              onInput: (e) => { state.editDraft = e.target.value; },
            }),
            h('div', { class: 'bei-row' }, [
              h('button', {
                class: 'bei-save',
                'data-testid-bubble-edit-save': 'edit-save-' + b.id,
                onClick: (e) => { e.stopPropagation(); commitEditBubble(); },
              }, '저장 ⌘Enter'),
              h('button', {
                class: 'bei-cancel',
                'data-testid-bubble-edit-cancel': 'edit-cancel-' + b.id,
                onClick: (e) => { e.stopPropagation(); cancelEditBubble(); },
              }, '취소 Esc'),
            ]),
          ])
        : h('span', { style: 'font-size:14px' }, b.text),
    ]);
  });
  if (!rows.length) rows.push(h('div', { style: 'font-size:13px;color:#5E5E59' },
    '이 단계엔 말풍선이 없어. 프레임에서 Shift + 클릭으로 대상을 고르고 부품 옆 팝오버에서 적으면 돼.'));
  return h('section', {
    class: 'bubble-side-panel',
    'data-testid-bubble-side-panel': 'side-panel-' + stepN,
    'aria-label': stepN + '단계 말풍선 · 사이드 패널',
  }, [
    h('div', { class: 'bsp-head' }, [
      h('div', { style: 'font-size:12px;font-weight:700;color:#7A5A00' },
        stepN + '단계 말풍선 · ' + stepBubs.length + '개'),
      h('button', {
        class: 'bsp-close',
        'data-testid-bubble-side-panel-close': 'side-panel-close',
        onClick: () => { state.bubbleSidePanelStep = null; render(); },
      }, '닫기'),
    ]),
    h('div', { class: 'bsp-body' }, rows),
  ]);
}

function renderSummary(_stepBubs) {
  // V-1 (M3-1202-D): 말풍선 pane 은 사이드 패널(renderBubbleSidePanel) 로 이관.
  //   하단 요약은 "오케 정리 · 바뀐 점" 만 남겨 둔다.
  const oke = state.bubbles.filter((b) => b.dirty || !b.sent);
  return h('section', { class: 'summary', 'aria-label': '이 단계 정리' }, [
    h('div', { class: 'summary-pane' }, [
      h('div', { style: 'font-size:12px;font-weight:700' }, '오케 정리 · 바뀐 점'),
      h('div', {
        'data-testid-oke-again': 'oke-again',
        style: 'font-size:12px;color:#5E5E59',
      }, oke.length
        ? '[오케에게 보내기 (' + oke.length + ')] 에 다시 포함될 말풍선 ' + oke.length + '개 (수정·미송신).'
        : '모두 보낸 상태 — 새 수정 없음.'),
      h('div', { style: 'font-size:13px;color:#5E5E59' }, state.proposals.length ? '제안 ▾에서 버전을 고르면 비교가 여기에 올라와.' : '아직 제안 없음 — 오케가 정리하면 여기와 [제안 ▾]에 올라와.'),
    ]),
  ]);
}

// M0-1201-A v3: 되돌리기 5초 토스트.
function renderUndoToast() {
  const u = state.undoBubble;
  if (!u) return h('div', {});
  const remain = Math.max(0, 5 - Math.round((Date.now() - u.at) / 1000));
  return h('div', { class: 'undo-toast', 'data-testid-undo-toast': 'undo-toast' }, [
    h('span', {}, '말풍선 삭제됨 · ' + remain + '초 안에 되돌리기 가능'),
    h('button', { 'data-testid-undo': 'undo-btn', onClick: () => undoDelete() }, '되돌리기'),
  ]);
}

// ─────────────────────────── 시작 ─────────────────────────────────────────
window.addEventListener('resize', scheduleCrossLaneSVG, { passive: true });
loadConfig();
root.focus();
window.__shell_state__ = state;
