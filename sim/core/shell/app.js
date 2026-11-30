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

const APP_IDS = ['pos', 'cd']; // config 의 app id 에 맞춤
const SHELL_BUBBLE_STORAGE = '__shell_bubbles__';
const SHELL_STEPS_STORAGE = '__shell_steps__';

// ─────────────────────────── 상태 ─────────────────────────────────────────
const state = {
  config: null,
  names: { pos: {}, cd: {} },
  steps: [],           // trace steps v2
  currentStep: 0,      // 1-based; 0 = none
  sel: [],             // [{app, testid, name, rect, kind?}]
  draft: '',
  bubbles: [],         // {id, step, targets:[sel], text, sent, summarized}
  pathOpen: false,
  propOpen: false,
  paths: [],           // 25 featured
  pathId: null,
  pathStatuses: {},    // pathId -> '미확인'|'걸어 봄'|'확인됨'|'추가 확인 필요'
  proposals: [],       // {name, note, data}
  propVer: 0,          // 0 = code, 1.. = proposal index (1-based)
  approved: false,
  armed: null,         // 'send' | 'approve' | null
  viewport: { pos: { w: 820, h: 500 }, cd: { w: 520, h: 500 } },
  serverState: null,
};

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

function selKey(app, testid) {
  return app + '::' + testid;
}

function selHas(app, testid) {
  return state.sel.some((x) => x.app === app && x.testid === testid);
}

function nameOf(app, testid) {
  const table = state.names[app] || {};
  const row = table[testid];
  if (!row) return { ko: testid, code: '', where: app };
  return { ko: row.ko ?? testid, code: row.code ?? '', where: row.screen ?? app };
}

// 저장 어댑터 — 아티팩트(브라우저만)판에서는 window.__sim_api__ 가 세팅됨.
// 서버판(serve.mjs)에서는 미설정 → HTTP fallback.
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
  state.names.pos = cfg.names?.pos ?? {};
  state.names.cd = cfg.names?.cd ?? {};
  state.paths = cfg.paths ?? defaultPaths();
  state.pathId = state.paths[0]?.id ?? null;
  state.pathStatuses = Object.fromEntries(state.paths.map((p) => [p.id, p.status ?? '미확인']));
  state.proposals = cfg.proposals ?? [];
  // iframe 크기 기본값은 config 의 각 앱 size 로
  for (const app of state.config.apps || []) {
    const vw = state.viewport[app.id];
    if (vw && app.size) { vw.w = app.size.w ? Math.min(app.size.w, 820) : vw.w; vw.h = app.size.h ? Math.min(app.size.h, 520) : vw.h; }
  }
  render();
}

function defaultPaths() {
  // 코어/모델 출력(paths.json)이 로드 전이면 임시 25개.
  return [
    { id: 'P-01', title: '기본 판매 · 현금' },
    { id: 'P-02', title: '기본 판매 · QRIS' },
    { id: 'P-03', title: '기본 판매 + 번호 입력(확인)' },
    { id: 'P-04', title: '번호 입력 → No thanks' },
    { id: 'P-05', title: '번호 입력 → 시간 초과' },
    { id: 'P-06', title: 'QRIS 대기 → 취소 → 현금' },
  ].map((p) => ({ ...p, status: '미확인' }));
}

// ─────────────────────────── bridge 이벤트 ─────────────────────────────────
window.addEventListener('message', (ev) => {
  const msg = ev.data;
  if (!msg || typeof msg !== 'object') return;
  if (msg.type === 'sim:ui') onUi(msg);
  else if (msg.type === 'sim:select') onSelect(msg);
  else if (msg.type === 'sim:done') { /* ignore for now */ }
  else if (msg.type === 'sim:idle') { /* could use for replay */ }
});

function onUi(msg) {
  const vw = {
    pos: { ...state.viewport.pos },
    cd: { ...state.viewport.cd },
  };
  // CONTRACT v2 §7 trace step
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
  else state.sel.push({ app, testid: '(screen)', name: app + ' 화면 전체', kind: 'screen' });
  render();
}

function toggleInsert(afterN) {
  const tid = 'insert:' + afterN;
  const idx = state.sel.findIndex((x) => x.testid === tid);
  if (idx >= 0) state.sel.splice(idx, 1);
  else state.sel.push({ app: 'shell', testid: tid, name: afterN + '·' + (afterN + 1) + '단계 사이 새 단계', kind: 'insert' });
  render();
}

// ─────────────────────────── 스텝 점프 ────────────────────────────────────
async function jumpToStep(n) {
  state.currentStep = n;
  render();
  const target = state.steps[n - 1];
  if (target && target.serverState) {
    await postJson('/sim/server-state', { state: target.serverState });
  }
  reloadFrames(() => replayTo(n));
}

function reloadFrames(onReady) {
  const left = { pos: false, cd: false };
  for (const appId of APP_IDS) {
    const f = document.getElementById('frame-' + appId);
    if (!f) continue;
    const src = f.getAttribute('data-src');
    if (!src) continue;
    const listen = () => { left[appId] = true; f.removeEventListener('load', listen); if (left.pos && left.cd && onReady) onReady(); };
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
async function sendToOke() {
  const payload = {
    at: new Date().toISOString(),
    trace: state.steps,
    selection: state.sel,
    bubble: state.draft.trim() || null,
    step: state.currentStep,
    pathId: state.pathId,
  };
  const r = await postJson('/sim/inbox', payload);
  if (r.ok !== false) {
    state.bubbles = state.bubbles.map((b) => b.sent ? b : { ...b, sent: true });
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

async function setPathStatus(pathId, status) {
  state.pathStatuses[pathId] = status;
  await postJson('/sim/path-status', { at: new Date().toISOString(), pathId, status, trace: state.steps });
  render();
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

// ─────────────────────────── 키보드 단축키 ─────────────────────────────────
root.addEventListener('keydown', (e) => {
  const tag = e.target.tagName || '';
  const typing = tag === 'TEXTAREA' || tag === 'INPUT';
  const mod = e.metaKey || e.ctrlKey;
  if (e.key === 'Escape') { state.armed = null; state.sel = []; state.pathOpen = false; state.propOpen = false; render(); return; }
  if (typing) return;
  if (mod && (e.key === 'o' || e.key === 'O')) { e.preventDefault(); state.armed = 'send'; render(); return; }
  if (mod && (e.key === 'a' || e.key === 'A')) { e.preventDefault(); state.armed = 'approve'; render(); return; }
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
// M0-1130-AF: 이전 구조는 매 render() 마다 root.replaceChildren(...) 로 iframe
// 섹션까지 다시 만들었다. HTML 스펙상 iframe 은 DOM 에 재-어태치 되면 다시 로드된다
// → POS 는 클릭마다 초기화(문제2), CD 는 스플래시에서 Welcome 으로 못 감(문제1).
// 해법: 영속 슬롯 7개를 한 번만 root 에 꽂고, 각 슬롯 안에서만 재렌더.
// 프레임 슬롯은 iframe DOM 을 떼지 않고 scrBtn 상태만 업데이트 (renderFramesInto).
let shellSlots = null;
let framesBuilt = false;
const frameRefs = {}; // app.id -> { section, scrBtn, iframe }

function ensureShell() {
  if (shellSlots) return shellSlots;
  const mk = (slotName) => {
    const el = document.createElement('div');
    el.setAttribute('data-slot', slotName);
    el.style.cssText = 'display:contents';
    return el;
  };
  shellSlots = {
    armed: mk('armed'),
    header: mk('header'),
    hint: mk('hint'),
    frames: mk('frames'),
    selBar: mk('sel-bar'),
    steps: mk('steps'),
    summary: mk('summary'),
  };
  root.replaceChildren(
    shellSlots.armed,
    shellSlots.header,
    shellSlots.hint,
    shellSlots.frames,
    shellSlots.selBar,
    shellSlots.steps,
    shellSlots.summary,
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
  slots.header.replaceChildren(h('header', { class: 'hdr' }, [
    h('div', { class: 'hdr-left' }, [
      h('div', { class: 'brand' }, '설계심'),
      h('div', { class: 'brand-sub' }, (state.config?.title ?? '')),
      h('div', { class: 'path-wrap' }, [
        h('button', {
          class: 'path-toggle' + (state.pathOpen ? ' open' : ''),
          id: 'btn-path-toggle', 'aria-expanded': String(state.pathOpen),
          onClick: () => { state.pathOpen = !state.pathOpen; render(); },
        }, [
          h('span', { class: 'path-id' }, curPath.id),
          h('span', { class: 'path-title' }, curPath.title || ''),
          h('span', { class: badgeClass(curPathStatus) + ' path-status' }, curPathStatus),
          h('span', { class: 'path-caret' }, '▾'),
        ]),
        state.pathOpen ? renderPathPopover() : null,
      ]),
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
    '클릭 = 실제 조작 · Shift + 클릭 = 말풍선 대상 선택(여러 개 가능) · Shift + 드래그 = 영역 선택 · [화면 전체] = 화면 단위 · 단계 사이 ＋ (Shift + 클릭) = 새 단계 · Esc = 선택 해제 · 단축키: 0 지금 코드 · 1·2·3 제안 · ⌘O 보내기(Enter) · ⌘A 승인(Enter) · 화면 모서리 끌기 = 기기 크기 바꾸기'));

  renderFramesInto(slots.frames);

  if (state.sel.length > 0) slots.selBar.replaceChildren(renderSelBar());
  else slots.selBar.replaceChildren();

  slots.steps.replaceChildren(renderSteps(stepBubs));
  slots.summary.replaceChildren(renderSummary(stepBubs));
}

function renderPathPopover() {
  const counts = { '확인됨': 0, '추가 확인 필요': 0, '걸어 봄': 0, '미확인': 0 };
  for (const p of state.paths) counts[state.pathStatuses[p.id] ?? '미확인']++;
  const chip = (lbl, n, cls) => h('span', { class: 'filter-chip row-badge ' + cls }, lbl + ' ' + n);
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
    h('div', { class: 'path-foot' }, '상태 기계에서 뽑은 25개 (featured) · 상태 토글: 각 행 오른쪽 배지 → 저장은 path-status.json'),
  ]);
}

function renderPropPopover() {
  if (state.proposals.length === 0) {
    return h('div', { class: 'popover props' }, [h('div', { style: 'padding:8px;font-size:12px;color:#5E5E59' }, '제안 없음 — model proposal.mjs 출력 대기')]);
  }
  return h('div', { class: 'popover props' },
    state.proposals.map((p, i) => h('button', {
      class: 'path-row' + (state.propVer === i + 1 ? ' cur' : ''),
      onClick: () => { state.propVer = i + 1; state.propOpen = false; render(); },
      style: 'display:flex;flex-direction:column;gap:2px;padding:8px;border:0;border-radius:8px;font-size:13px;background:' + (state.propVer === i + 1 ? '#F0F0EC' : '#fff'),
    }, [
      h('span', { style: 'font-weight:600' }, p.name || ('제안 ' + (i + 1))),
      h('span', { style: 'font-size:12px;color:#5E5E59;text-align:left' }, p.note || ''),
    ])));
}

// M0-1130-AF: iframe 은 한 번만 생성, 이후 render() 에서는 상태만 갱신.
function renderFramesInto(slot) {
  if (!framesBuilt) {
    const wrap = h('div', { class: 'frames' });
    for (const app of (state.config?.apps ?? [])) {
      const vw = state.viewport[app.id] ?? { w: 800, h: 500 };
      const iframeBase = (typeof window !== 'undefined' && window.__sim_iframe_base__) || '/';
      const src = iframeBase + app.id + '/index.html';
      const screenSelected = state.sel.some((x) => x.app === app.id && x.testid === '(screen)');
      const scrBtn = h('button', {
        class: 'frame-scr-btn' + (screenSelected ? ' on' : ''),
        id: 'btn-screen-' + app.id,
        onClick: () => toggleScreen(app.id),
      }, '화면 전체');
      const iframe = h('iframe', {
        id: 'frame-' + app.id,
        'data-app': app.id,
        'data-src': src,
        src,
        sandbox: 'allow-scripts allow-same-origin allow-forms allow-modals allow-popups',
      });
      const section = h('section', {
        class: 'frame',
        'aria-label': app.label || app.id,
        style: { width: Math.max(300, vw.w) + 'px', height: Math.max(300, vw.h) + 'px', maxWidth: '100%' },
      }, [
        h('div', { class: 'frame-head' }, [
          h('span', { style: 'display:flex;gap:8px;align-items:center' }, [
            h('span', { style: 'font-weight:600' }, (app.label || app.id) + ' · ' + (app.size?.w ?? '?') + '×' + (app.size?.h ?? '?')),
            scrBtn,
          ]),
          h('span', { style: 'color:#BDBDB8' }, '오른쪽 아래 모서리를 끌어 크기 조절'),
        ]),
        h('div', { class: 'frame-body' }, [iframe]),
      ]);
      wrap.appendChild(section);
      frameRefs[app.id] = { section, scrBtn, iframe };
      try {
        const obs = new ResizeObserver((entries) => {
          for (const e of entries) {
            state.viewport[app.id] = { w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) };
          }
        });
        obs.observe(section);
      } catch (_) {}
    }
    slot.replaceChildren(wrap);
    framesBuilt = true;
    window.__sim_iframe_loads__ = window.__sim_iframe_loads__ || { pos: 0, cd: 0 };
    for (const app of (state.config?.apps ?? [])) {
      const ref = frameRefs[app.id];
      if (!ref) continue;
      ref.iframe.addEventListener('load', () => {
        window.__sim_iframe_loads__[app.id] = (window.__sim_iframe_loads__[app.id] || 0) + 1;
      });
    }
    return;
  }
  for (const app of (state.config?.apps ?? [])) {
    const ref = frameRefs[app.id];
    if (!ref) continue;
    const screenSelected = state.sel.some((x) => x.app === app.id && x.testid === '(screen)');
    ref.scrBtn.classList.toggle('on', screenSelected);
  }
}

function renderSelBar() {
  const n = state.currentStep || '-';
  return h('div', { class: 'sel-bar' }, [
    h('div', { class: 'sel-list' }, [
      h('div', { style: 'font-size:12px;font-weight:700;color:#7A5A00' }, `말풍선 대상 · ${n}단계 · ${state.sel.length}개 선택`),
      ...state.sel.map((x) => {
        const info = x.kind === 'screen' ? { ko: (x.app === 'pos' ? 'POS' : '손님') + ' 화면 전체', code: '(screen)', where: x.app }
                     : x.kind === 'insert' ? { ko: x.name, code: '(insert)', where: '스텝 기록' }
                     : nameOf(x.app, x.testid);
        return h('div', { style: 'font-size:13px' }, [
          h('b', {}, info.ko),
          ' ', h('span', { style: 'font-family:ui-monospace,Menlo,monospace;font-size:12px;color:#5E5E59' }, info.code),
          ' · ', h('span', { style: 'color:#5E5E59' }, info.where),
        ]);
      }),
    ]),
    h('div', { class: 'sel-draft' }, [
      h('textarea', {
        id: 'draft', class: 'textarea', value: state.draft,
        placeholder: '이 부분이 어떻게 되어야 하는지 편하게 적어 줘',
        onInput: (e) => { state.draft = e.target.value; },
      }),
      h('div', { style: 'display:flex;flex-direction:column;gap:6px' }, [
        h('button', { class: 'save-btn', id: 'btn-save-bubble', onClick: () => saveBubble() }, '말풍선 달기'),
        h('button', { class: 'clear-btn', id: 'btn-clear-sel', onClick: () => clearSel() }, '선택 해제'),
      ]),
    ]),
  ]);
}

function renderSteps(stepBubs) {
  const inner = h('div', { class: 'steps-inner' });
  for (let i = 0; i < state.steps.length; i++) {
    const s = state.steps[i];
    const n = s.n;
    if (i > 0) {
      const insId = 'insert:' + (n - 1);
      const on = state.sel.some((x) => x.testid === insId);
      inner.appendChild(h('button', {
        class: 'step-slot' + (on ? ' on' : ''), 'aria-label': '이 사이에 새 단계',
        title: 'Shift + 클릭: 이 사이에 새 단계·새 화면',
        'data-slot': String(n - 1),
        onClick: (e) => { if (e.shiftKey) toggleInsert(n - 1); },
      }, '＋'));
    }
    const count = state.bubbles.filter((b) => b.step === n).length;
    inner.appendChild(h('button', {
      class: 'step-card' + (n === state.currentStep ? ' cur' : ''),
      'data-step': String(n), 'data-testid-step': 'step-' + n,
      onClick: () => jumpToStep(n),
    }, [
      h('span', { style: 'display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:#5E5E59' }, [
        h('span', {}, n + ' · ' + (s.app || '').toUpperCase()),
        h('span', { style: 'color:#7A5A00' }, count ? '💬' + count : ''),
      ]),
      h('span', { style: 'font-size:13px;font-weight:600;text-align:left' }, (s.kind || '') + (s.name ? ' · ' + s.name : '')),
      h('span', { style: 'font-size:12px;color:#4A4A46;text-align:left' }, s.value ?? s.testid ?? s.selector ?? ''),
    ]));
  }
  if (state.steps.length === 0) {
    inner.appendChild(h('div', { style: 'font-size:12px;color:#5E5E59;padding:12px' }, '아직 기록된 단계가 없어 — 아래 앱을 눌러 봐.'));
  }
  return h('section', { class: 'steps-wrap', 'aria-label': '단계 기록' }, [
    h('div', { style: 'display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;font-size:12px;color:#5E5E59' }, [
      h('span', {}, [h('b', { style: 'color:#1C1C1A' }, '단계 기록'), ' · 누르면 그 단계로 이동(입력값 그대로)']),
      h('span', {}, '스텝 수: ' + state.steps.length),
    ]),
    h('div', { class: 'steps-row' }, inner),
  ]);
}

function renderSummary(stepBubs) {
  const bubbles = stepBubs.map((b) => h('div', { class: 'bubble-item' }, [
    h('span', { style: 'font-size:11px;color:#5E5E59' }, '#' + b.id + ' · ' + (b.targets || []).map((t) => (t.name || t.testid)).join(', ') + ' · ' + (b.summarized ? '정리됨' : b.sent ? '오케에게 보냄' : '아직 안 보냄')),
    h('span', { style: 'font-size:14px' }, b.text),
  ]));
  if (!bubbles.length) bubbles.push(h('div', { style: 'font-size:13px;color:#5E5E59' }, '이 단계엔 말풍선이 없어. Shift + 클릭으로 대상을 고르고 적으면 돼.'));
  return h('section', { class: 'summary', 'aria-label': '이 단계 정리' }, [
    h('div', { class: 'bubble-pane' }, [
      h('div', { style: 'font-size:12px;font-weight:700;color:#7A5A00' }, (state.currentStep || '-') + '단계 말풍선 원문 · ' + stepBubs.length + '개'),
      ...bubbles,
    ]),
    h('div', { class: 'summary-pane' }, [
      h('div', { style: 'font-size:12px;font-weight:700' }, '오케 정리 · 바뀐 점'),
      h('div', { style: 'font-size:13px;color:#5E5E59' }, state.proposals.length ? '제안 ▾에서 버전을 고르면 비교가 여기에 올라와.' : '아직 제안 없음 — 오케가 정리하면 여기와 [제안 ▾]에 올라와.'),
    ]),
  ]);
}

// ─────────────────────────── 시작 ─────────────────────────────────────────
loadConfig();
root.focus();
window.__shell_state__ = state;
