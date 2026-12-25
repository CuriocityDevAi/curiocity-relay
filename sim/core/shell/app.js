// sim/core/shell/app.js
// 설계심 셸 — 시작 · 이벤트 연결.

const root = document.getElementById('root');

// M0-1206-D §6-⑤: boot 완료 전 들어온 sim:ui / sim:capture 는 버린다 (쌓지 않음) +
//   전체 화면 로딩 오버레이로 클릭 자체를 시각적으로 막는다. loadConfig 가 render 를
//   호출한 뒤 shellReady = true. 리로드 직후 연타해도 boot 뒤 첫 클릭이 step 1 이 된다.
let _shellReady = false;
let _loadingOverlayEl = null;
function _installLoadingOverlay() {
  if (typeof document === 'undefined' || _loadingOverlayEl) return;
  const style = document.createElement('style');
  style.setAttribute('data-sim-shell-loading-style', '1');
  // M0-1206-E §[REQ 5]: raw hex 금지 — index.html :root 에 정의된 CSS 변수(--ink-sub · --color-border)로 교체.
  style.textContent =
    '.__sim_shell_loading__{position:fixed;inset:0;z-index:2147483647;' +
    'background:rgba(240,240,236,0.96);display:flex;align-items:center;justify-content:center;' +
    'font:600 13px/1.4 system-ui,-apple-system,sans-serif;color:var(--ink-sub);pointer-events:all;' +
    'letter-spacing:0.02em;}' +
    '.__sim_shell_loading__ span{padding:10px 18px;border:1px dashed var(--color-border);border-radius:10px;' +
    'background:rgba(255,255,255,0.75);}';
  (document.head || document.documentElement).appendChild(style);
  const ov = document.createElement('div');
  ov.className = '__sim_shell_loading__';
  ov.setAttribute('data-testid', 'shell-loading-overlay');
  ov.appendChild(Object.assign(document.createElement('span'), { textContent: '로딩 중…' }));
  (document.body || document.documentElement).appendChild(ov);
  _loadingOverlayEl = ov;
}
function _markShellReady() {
  _shellReady = true;
  if (_loadingOverlayEl) { _loadingOverlayEl.remove(); _loadingOverlayEl = null; }
  if (typeof window !== 'undefined') window.__shell_ready__ = true;
}
_installLoadingOverlay();

// ─────────────────────────── 유틸 ─────────────────────────────────────────
// M0-1217-Y: 머리줄 안내 — 한 줄엔 HINT_SHORT 만 · [? 전체 안내] 를 누르면 HINT_FULL 을 ' · ' 로 나눠 한 줄에 하나씩.
const HINT_SHORT = ['클릭 = 조작', 'Shift + 클릭 = 말풍선 대상', 'Esc = 선택 해제'];
const HINT_FULL = '클릭 = 실제 조작 · Shift + 클릭 = 말풍선 대상 선택 · Shift + 드래그 = 영역 선택 · [화면 전체] = 화면 단위 · 단계 사이 ＋ (Shift + 클릭) = 새 단계 · Esc = 선택 해제 · [버리기] = 이번 기록 지우고 처음부터 (승인·실패 저장 뒤엔 [새 길 시작] = 앱 화면만 처음으로 · 승인한 길과 보낸 말풍선은 남음) · 단축키: ⌘O 보내기(Enter) · ⌘A 승인(Enter) · C 말풍선 입력칸 포커스 · ⌘Enter 말풍선 달기 · 프레임 오른쪽 아래 손잡이 = 크기 조절 · 기기 프리셋으로 해상도 변경';
function h(tag, attrs = {}, children = []) {
  const el = document.createElement(tag);
  for (const k of Object.keys(attrs)) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'value' && tag === 'textarea') { el.value = v; continue; } // textarea 는 속성으로 값을 못 넣는다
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
  if (stt === '미승인') return 'row-badge b-unapproved'; // R067 (M2-1204-I)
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
    // M0-1207-P §D: 보호 엔드포인트에는 x-sim-token 헤더 추가. 토큰은 HTML 주입분.
    //   /sim/approvals, /sim/expected/*/bump 는 서버가 토큰 없으면 403.
    const headers = { 'Content-Type': 'application/json' };
    const tok = (typeof window !== 'undefined' && window.__sim_session_token__) || state.sessionToken;
    if (tok) headers['x-sim-token'] = tok;
    const res = await fetch(path, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
    const reply = await res.json().catch(() => null);
    // 거절이면 서버가 적어 보낸 이유(error · note)를 그대로 넘긴다 — 화면이 사람에게 보여 준다.
    if (!res.ok) return { ...reply, ok: false, error: reply?.error ?? 'status ' + res.status };
    return reply ?? { ok: false, error: '서버 답이 깨져서 저장됐는지 알 수 없어요' };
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

// ─────────────────────── R066: 미매핑 카드 ────────────────────────────────

function humanizeTestid(tid) {
  if (!tid) return '미등록 요소';
  return tid.replace(/[-_]/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').slice(0, 60);
}

// M0-1207-B: 미매핑 버튼은 팝업 없이 조용히 자동 등록 (REQ 6).
//   visibleText → aria-label → testid 자연어화 순으로 라벨 결정.
function updateUnmappedCards(step) {
  if (!step.testid || step.mapTestid || !state.actionMap) return;
  const key = (step.app || '') + ':' + step.testid;
  if (state.testidToScreenId && state.testidToScreenId.has(key)) return; // 이미 매핑됨
  const nat = state.nonActionIndex ? state.nonActionIndex.get(step.app) : null;
  if (nat && nat.has(step.testid)) return; // 비액션 목록에 있음
  if (state.nonActionResolved.has(key)) return; // 비액션 처리됨

  // 자동 등록: visibleText 우선, 없으면 testid 자연어화
  const capture = state.pendingCapture[step.app];
  const label = (capture?.testid === step.testid && capture?.visibleText)
    ? capture.visibleText
    : (step.label || humanizeTestid(step.testid));

  // addTempAction 에 맞는 임시 card 객체 생성
  const tempCard = {
    id: 'uc_' + step.n,
    testid: step.testid,
    app: step.app,
    screen: step.screen,
    step: step.n,
    suggestedLabel: label,
    capture: capture ? { ...capture } : null,
  };
  if (state.actionMap) addTempAction(tempCard, label);
}

function removeUnmappedCard(cardId) {
  state.unmappedCards = state.unmappedCards.filter((c) => c.id !== cardId);
  if (state.unmappedCardPopup === cardId) state.unmappedCardPopup = null;
}

function markNonAction(card) {
  state.nonActionResolved.add(card.app + ':' + card.testid);
  removeUnmappedCard(card.id);
  render();
}

function addTempAction(card, labelOverride) {
  if (!state.actionMap) return;
  const screens = state.actionMap.screens;
  let targetScreen = screens.find((s) => s.app === card.app && s.id === card.screen);
  if (!targetScreen) targetScreen = screens.find((s) => s.app === card.app);
  if (!targetScreen) return;
  if (!Array.isArray(targetScreen.actions)) targetScreen.actions = [];
  const tempId = 'temp_' + card.testid + '_' + card.step;
  if (targetScreen.actions.find((a) => a.id === tempId)) return;
  const label = labelOverride || card.suggestedLabel || card.testid;
  const num = targetScreen.number + '.T' + (targetScreen.actions.length + 1);
  targetScreen.actions.push({
    id: tempId, number: num, label, testids: [card.testid], kind: 'temp', _temp: true,
  });
  const key = card.app + ':' + card.testid;
  if (state.testidToScreenId) state.testidToScreenId.set(key, targetScreen.id);
  if (state.nonActionResolved.has(key)) state.nonActionResolved.delete(key);
  state.screenExpanded.add(targetScreen.id);
  postJson('/sim/inbox', {
    at: new Date().toISOString(), type: 'unmapped_promote',
    testid: card.testid, app: card.app, screen: card.screen,
    suggestedLabel: label, step: card.step,
  }).catch(() => {});
  removeUnmappedCard(card.id);
  render();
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
  state.approvedTraces = cfg.approved_traces ?? {};
  // M0-1207-P §A: 앱별 정답 값 후보 목록.
  state.expectedCandidates = cfg.expected_candidates ?? null;
  // M0-1207-P §D: 토큰은 HTML 주입분이 1순위 · /sim-config.json 는 비상용 (테스트 · 복구).
  if (typeof window !== 'undefined' && window.__sim_session_token__) {
    state.sessionToken = window.__sim_session_token__;
  } else if (typeof cfg.session_token === 'string' && cfg.session_token) {
    state.sessionToken = cfg.session_token;
  }
  // R-β1 · M1-1203-R: 액션 지도 (화면 박스 + 액션 줄). 서버가 /sim-config.json 응답에
  //   action_map 블록으로 실어 준다. 생성기(scripts/build-action-map.mjs) 가 만든 산출.
  state.actionMap = mapWithLanes(cfg.action_map);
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
    // R066: non_action_testids 역인덱스.
    const natIdx = new Map();
    for (const s of state.actionMap.screens) {
      for (const t of (s.non_action_testids ?? [])) {
        if (!natIdx.has(s.app)) natIdx.set(s.app, new Set());
        natIdx.get(s.app).add(t);
      }
    }
    state.nonActionIndex = natIdx;
  }
  // 경로 종료 복귀 화면 — 앱 설정(end_path.return_screen)이 없으면 종료 제안 없음.
  state.endPathReturnScreen = state.config?.end_path?.return_screen ?? null;
  // 묵은 토큰·세션 reset — 매니페스트가 선언한 reset_keys 만.
  const resetKeys = Array.isArray(state.config?.reset_keys) ? state.config.reset_keys : [];
  if (resetKeys.length > 0) {
    const r = resetBootStorage(resetKeys);
    if (typeof window !== 'undefined') window.__shell_boot__ = r;
  }
  // device = 각 앱의 원본 크기 (config apps[].size).
  // frame 초기값은 config 의 frameDefault 우선, 없으면 세로 420 캡으로 자동 축소.
  for (const app of apps) {
    const size = app.size ?? (isWebLane(app) ? null : app.frameDefault ?? { w: 420, h: 420 });
    if (!size) continue;
    state.device[app.id] = { w: size.w, h: size.h };
    if (app.frameDefault?.w && app.frameDefault?.h) {
      state.frame[app.id] = { w: app.frameDefault.w, h: Math.min(app.frameDefault.h, 420) };
    } else {
      const maxFrameW = 820;
      const maxFrameH = 400;
      const k = Math.min(maxFrameW / size.w, maxFrameH / size.h, 1);
      state.frame[app.id] = {
        w: Math.round(size.w * k) + 2,
        h: Math.round(size.h * k) + 34 + 2,
      };
    }
    state.viewport[app.id] = { ...state.frame[app.id] };
    state.laneLoading[app.id] = false;
  }
  laneLayoutLoad();
  await loadLaneMakers(apps);
  sidebarFitLanes();
  restoreWalk();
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
    if (lanesWrap()) { // 칸이 많으면 줄을 바꾼다 — 배율은 칸마다 (lane-host.js laneFit)
      for (const app of selectedApps()) applyFrameSize(app.id);
      if (state.unmappedCardPopup != null) renderUnmappedPopupBoxInFrames();
      return;
    }
    const avail = Math.max(300, container.clientWidth);
    const ids = state.appIds.length > 0 ? state.appIds : Object.keys(state.frame);
    // M3-1217-G: 프레임 겉(CSS 최소 폭 · 테두리)까지 셈에 넣는다 (sidebar.js framesFit) — 사이드바로 좁아진 1024 에서 넘치지 않게.
    const frames = ids.map((id) => {
      const sec = frameRefs[id]?.section, cs = sec ? getComputedStyle(sec) : null;
      const px = (v) => parseFloat(v) || 0;
      return { w: state.frame[id]?.w ?? 640, min: cs ? px(cs.minWidth) : 300, edge: cs && cs.boxSizing !== 'border-box' ? px(cs.borderLeftWidth) + px(cs.borderRightWidth) : 2 };
    });
    const gap = parseFloat(getComputedStyle(container).columnGap) || 12;
    const fit = framesFit(frames, avail, gap);
    if (Math.abs(state.shellFit - fit) > 0.005) {
      state.shellFit = fit;
      for (const app of selectedApps()) applyFrameSize(app.id);
      // M0-1206-D §6-④: shellFit 가 바뀌면 stage scale 이 달라지므로 [컴포넌트 보기]
      //   빨간 박스도 새 배율로 다시 그린다.
      if (state.unmappedCardPopup != null) renderUnmappedPopupBoxInFrames();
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
  // M0-1206-D §6-⑤: boot 완료 전 들어온 사용자 입력 메시지(click/capture)는 버린다.
  //   쌓아두면 리로드 직후 연타한 클릭이 bot 완료 뒤 step 1~3 을 삼키고 사용자가 보는
  //   첫 칩이 4 번부터 시작되는 버그가 난다. sim:res / sim:idle / sim:ready 는 통과
  //   (서버 응답·bridge 초기화 알림은 부팅과 무관).
  if (!_shellReady && (msg.type === 'sim:ui' || msg.type === 'sim:capture' || msg.type === 'sim:select')) return;
  if (msg.type === 'sim:ui') onUi(msg);
  else if (msg.type === 'sim:select') onSelect(msg);
  else if (msg.type === 'sim:capture') {
    // R066: pointerdown 캡처 — 다음 sim:ui 에서 미매핑 카드 생성에 사용.
    state.pendingCapture[msg.app] = msg;
  }
  else if (msg.type === 'sim:capture-img') {
    // R3: 비동기 화면 캡처 완료 — pendingCapture 와 기존 카드에 captureUrl 반영.
    if (state.pendingCapture[msg.app]) state.pendingCapture[msg.app].captureUrl = msg.captureUrl;
    const card = state.unmappedCards.find((c) => c.app === msg.app && c.testid === msg.testid && c.capture);
    if (card && card.capture) { card.capture.captureUrl = msg.captureUrl; render(); }
  }
  else if (msg.type === 'sim:done') {
    // R4 R067: 경로 완료 — 설정 복귀 화면 대기
    if (state.steps.length > 1) state.pendingEndSuggest = true;
  }
  else if (msg.type === 'sim:bubble-shot') {
    // M0-1207-G / M0-1207-O: 말풍선 스샷 수신 → WebP 변환 → 로컬 저장.
    if (!msg.dataUrl || !msg.bubbleId) return;
    if (String(msg.bubbleId).startsWith('__step__:')) {
      const [, run, n] = msg.bubbleId.split(':');
      if (Number(run) === state.runId) state.stepShots[n + ':' + msg.app] = msg.dataUrl;
      return;
    }
    if (msg.bubbleId === '__pending_sel__') {
      // R084: 선택 순간 스샷 → state._pendingSelShot 에 저장 (saveBubble 에서 사용).
      if (state._pendingSelShot) {
        state._pendingSelShot.dataUrl = msg.dataUrl;
        state._pendingSelShot.w = msg.w;
        state._pendingSelShot.h = msg.h;
      }
      return;
    }
    _saveWebpShot(msg.bubbleId, msg.dataUrl, msg.w, msg.h);
  }
  else if (msg.type === 'sim:candidate-values') {
    // M0-1207-P §A: 브리지에서 후보 testid 값을 되돌려 받음. requestId = "step:<n>:<run>".
    const [tag, n, run] = String(msg.requestId ?? '').split(':');
    if (tag === 'step' && Number(run) === state.runId) onStepSample(Number(n), msg);
  }
  else if (msg.type === 'sim:idle') { /* could use for replay */ }
  else if (msg.type === 'sim:ready' && msg.app) bridgedLanes.add(msg.app); // 안을 못 보는 칸(다른 주소)은 이것으로 떴는지 안다
});

// sim:clear-sel 를 대상 app iframe 에 보내 bridge 선택 오버레이를 제거한다.
function _sendClearSel(appId) {
  const ref = frameRefs[appId];
  if (ref && ref.iframe) {
    try { ref.iframe.contentWindow.postMessage({ type: 'sim:clear-sel' }, '*'); } catch (_) {}
  }
}

// testid 기반 화면 ID 판별 — action testids + non_action_testids 양쪽 모두 조회.
// A4 준수: screens 는 항상 외부에서 주입(state.actionMap.screens). 코어에 앱 이름 하드코딩 없음.
function resolveScreenIdForStep(screens, step) {
  if (!step || !step.testid) return null;
  for (const s of screens) {
    if (s.app !== step.app) continue;
    // non_action_testids (대표 화면 testid)
    if ((s.non_action_testids || []).includes(step.testid)) return s.id;
    // actions (재귀 탐색)
    const walk = (acts) => {
      for (const a of acts) {
        if ((a.testids || []).includes(step.testid)) return true;
        if (Array.isArray(a.children) && walk(a.children)) return true;
      }
      return false;
    };
    if (walk(Array.isArray(s.actions) ? s.actions : [])) return s.id;
  }
  return null;
}

// M3-1212-B: 눌린 요소의 조상 testid 중 액션 지도에 있는 가장 가까운 것.
//   상품 카드처럼 testid 가 상품마다 다른 요소를 지도의 액션(목록 testid)에 잇는다.
function _mapTestidFor(msg, screens) {
  const chain = Array.isArray(msg.testids) ? msg.testids : [];
  return chain.find((tid) => findActionForStep(screens, { app: msg.app, testid: tid })) ?? null;
}

// 같은 칸에 이어서 입력 = 단계 1개. 마지막 값만 남긴다.
function _mergeInputStep(msg) {
  if (msg.kind !== 'input') return false;
  const last = state.steps[state.steps.length - 1];
  if (!last || last.kind !== 'input' || last.app !== msg.app || last.selector !== msg.selector) return false;
  last.value = msg.value;
  last.t = msg.t || Date.now();
  lanesWalkOn();
  startStepWatch(last.n);
  return true;
}

function onUi(msg) {
  // M3-1212-B: 이름 붙일 수 없는 이벤트로 빈 단계("—")를 만들지 않는다.
  if (!msg.testid && !msg.label && msg.kind !== 'click') return;
  if (isDeciding() || askParts('pausesWalk').some(Boolean)) return;
  const afterReload = resumeWalk();
  if (_mergeInputStep(msg)) return;
  // R057 · M0-1207-O: 화면이 바뀌면 선택 박스 즉시 해제.
  //   손님 화면(CD)처럼 URL 변화 없이 state 로 화면이 전환되는 경우,
  //   testid 기반 resolveScreenIdForStep 으로 추적해 URL 비교 대신 사용.
  const screens = Array.isArray(state.actionMap?.screens) ? state.actionMap.screens : [];
  const mapTestid = _mapTestidFor(msg, screens);
  const resolvedId = resolveScreenIdForStep(screens, { app: msg.app, testid: mapTestid ?? msg.testid })
    || _resolveScreenObj(screens, { app: msg.app, screen: msg.screen })?.id
    || msg.screen;
  const prevResolved = state._resolvedScreenByApp ? state._resolvedScreenByApp[msg.app] : undefined;
  if (!state._resolvedScreenByApp) state._resolvedScreenByApp = {};
  if (state.sel.length > 0 && prevResolved !== undefined && resolvedId && prevResolved !== resolvedId) {
    state.sel = state.sel.filter((it) => it.app !== msg.app);
    _sendClearSel(msg.app);
  }
  if (resolvedId) state._resolvedScreenByApp[msg.app] = resolvedId;
  if (msg.screen) state.currentScreenByApp[msg.app] = msg.screen;
  const vw = {};
  for (const id of state.appIds) vw[id] = { ...state.viewport[id] };
  // R075/R074: step.screen に resolved screen id を格納 (URL ではなく action-map の id)
  const resolvedScreen = resolvedId || msg.screen;
  const step = {
    n: state.steps.length + 1,
    app: msg.app,
    kind: msg.kind,
    selector: msg.selector,
    testid: msg.testid,
    testids: msg.testids ?? [], // 바깥 testid — 어느 숫자판을 눌렀는지(금액 · 손님 번호) 가르는 근거
    mapTestid,
    label: msg.label || null,
    name: msg.name,
    value: msg.value,
    screen: resolvedScreen,
    path: msg.screen || null, // 누를 때의 주소 — 누른 뒤 화면이 넘어갔는지 비교용
    viewport: vw,
    serverState: null,
    t: msg.t || Date.now(),
    ...(afterReload ? { after_reload: true } : {}), // 새로고침으로 화면이 처음부터 다시 시작한 자리
  };
  state.steps.push(step);
  lanesWalkOn();
  if (step.n === 1) _askReplayStart();
  // 손님 상태는 누른 버튼이 든 화면으로도 안다 — 빨리 누르면 화면을 읽기 전에 지나간다.
  const who = (state.config?.replay?.customer ?? []).find((c) => c.app === msg.app && step.testids.includes(c.testid));
  if (who) state.walkReplay.customer ??= who.state;
  // R062: testid → screenId 역인덱스로 화면 펼침.
  if (step.testid && state.testidToScreenId) {
    const sid = state.testidToScreenId.get((step.app || '') + ':' + step.testid);
    if (sid) state.screenExpanded.add(sid);
  }
  state.currentStep = step.n;
  // R066: 미매핑 여부 확인 → 카드 생성/갱신.
  updateUnmappedCards(step);
  // R4 R067: 설정(end_path.return_screen)이 선언된 화면에 복귀하면 종료 제안.
  if (state.pendingEndSuggest && state.endPathReturnScreen != null && step.screen === state.endPathReturnScreen && state.steps.length > 1) {
    state.pendingEndSuggest = false;
    state.endSuggest = true;
    if (state._endSuggestTimer) clearTimeout(state._endSuggestTimer);
    state._endSuggestTimer = setTimeout(() => { state.endSuggest = false; render(); }, 10_000);
  }
  fetchServerState().then((s) => { step.serverState = s; render(); });
  startStepWatch(step.n);
  render();
}

// M0-1207-P §A: 레인별 후보 testid 를 브리지에 질의. 비동기 응답은 sim:candidate-values 로 옴.
function _requestCandidateValuesForStep(stepN) {
  const cands = Array.isArray(state.expectedCandidates?.candidates)
    ? state.expectedCandidates.candidates : [];
  const byApp = {};
  for (const c of cands) {
    if (!c || typeof c !== 'object' || !c.testid || !c.app) continue;
    if (!byApp[c.app]) byApp[c.app] = [];
    byApp[c.app].push(c.testid);
  }
  for (const c of state.config?.replay?.customer ?? []) (byApp[c.app] ??= []).push(c.testid);
  // M2-1217-AO: 모든 레인에 "지금 어느 화면인가"도 묻는다 — 지도의 화면 표식(non_action_testids)이 보이는지.
  //   주소가 안 바뀌는 레인(손님 화면 등)도 다른 레인을 누른 뒤 화면이 바뀌면 타임라인에 박스가 선다.
  for (const [appId, tids] of Object.entries(_laneScreenMarkers())) {
    const list = (byApp[appId] ??= []);
    for (const t of tids) if (!list.includes(t)) list.push(t);
  }
  for (const [appId, testids] of Object.entries(byApp)) {
    const ref = frameRefs[appId];
    if (!ref || !ref.iframe) continue;
    try {
      ref.iframe.contentWindow.postMessage({
        type: 'sim:request-candidate-values',
        testids,
        requestId: 'step:' + stepN + ':' + state.runId,
      }, '*');
    } catch (_) { /* ignore */ }
  }
}

// ─────────────────── M3-1212-C: 단계 값 지켜보기 · 실시간 판정 ───────────────────
// 클릭 직후에는 아직 이전 화면이 떠 있다. 다음 단계가 올 때까지 계속 읽어 "그 단계의 결과 화면" 값을 남긴다.
const STEP_SHOT_AFTER_MS = 1200;
let _watchTimer = null;
function stopStepWatch() { clearTimeout(_watchTimer); _watchTimer = null; }
function startStepWatch(stepN) {
  stopStepWatch();
  const startedAt = Date.now();
  let shot = false;
  const tick = () => {
    const age = Date.now() - startedAt;
    _requestCandidateValuesForStep(stepN);
    _refreshStandin();
    if (age >= STEP_SHOT_AFTER_MS) { // 글로 된 레인은 늦게 온 말도 그 단계 사진에 담는다 (앞 사진에 줄이 더 붙을 뿐이다)
      _requestStepShots(stepN, [...(shot ? [] : _lanesWorthShooting(stepN)), ...takeChangedLanes()]);
      shot = true;
    }
    _watchTimer = setTimeout(tick, age < 5000 ? 500 : age < 60_000 ? 1000 : 4000);
  };
  _watchTimer = setTimeout(tick, 250);
}

// 확인할 값이나 오류가 떠 있는 레인만 찍는다 (사진 찍기는 앱 화면을 잠깐 멈추게 한다).
function _lanesWorthShooting(stepN) {
  const bucket = state.stepCandidateValues[stepN] ?? {};
  const alerts = state.stepAlerts[stepN] ?? [];
  return state.appIds.filter((id) => alerts.some((a) => a.app === id)
    || Object.entries(bucket).some(([k, v]) => v.visible && k.startsWith(id + ':')));
}
function _requestStepShots(stepN, appIds) {
  for (const appId of appIds) {
    requestLaneShot(appId, { bubbleId: '__step__:' + state.runId + ':' + stepN, width: 900, step: stepN });
  }
}

// ── M2-1217-AO: 레인마다 그 단계 뒤에 떠 있던 화면 (지도 화면 id) ──
// 레인 · 앱 이름을 모른다 — 지도(state.actionMap.screens)의 app · non_action_testids · paths 만 본다.
function _laneScreenMarkers() {
  const out = {};
  for (const s of state.actionMap?.screens ?? []) {
    if (!s?.app || !state.appIds.includes(s.app)) continue;
    for (const t of s.non_action_testids ?? []) if (typeof t === 'string' && t) (out[s.app] ??= []).includes(t) || out[s.app].push(t);
  }
  return out;
}
function _markerOnly(app, tid) {
  if (!(_laneScreenMarkers()[app] ?? []).includes(tid)) return false;
  return !(state.expectedCandidates?.candidates ?? []).some((c) => c?.app === app && c?.testid === tid);
}
// 표식이 가장 많이 보이는 화면 → 없으면 주소로 고른 화면 → 없으면 null (지도에 없는 화면 이름은 짓지 않는다)
function _laneScreenOf(msg) {
  const screens = (state.actionMap?.screens ?? []).filter((s) => s?.app === msg.app);
  let best = null, bestN = 0;
  for (const s of screens) {
    const n = (s.non_action_testids ?? []).filter((t) => msg.values?.[t]?.visible).length;
    if (n > bestN) { best = s; bestN = n; }
  }
  if (best) return best.id;
  if (msg.screen && typeof _resolveScreenObj === 'function') return _resolveScreenObj(screens, { app: msg.app, screen: msg.screen })?.id ?? null;
  return null;
}

function onStepSample(stepN, msg) {
  if (!Number.isFinite(stepN)) return;
  const now = Date.now();
  const bucket = (state.stepCandidateValues[stepN] ??= {});
  for (const [tid, v] of Object.entries(msg.values || {})) {
    // 처음 본 화면이 답이다 — 처음 온 손님도 결제 뒤에는 "전에 온 손님" 화면을 본다.
    const who = (state.config?.replay?.customer ?? []).find((c) => c.app === msg.app && c.testid === tid);
    if (who) { if (v.visible) state.walkReplay.customer ??= who.state; continue; }
    if (_markerOnly(msg.app, tid)) continue; // 화면 표식으로만 물은 것 — 값 후보가 아니다
    const key = (msg.app || '') + ':' + tid;
    bucket[key] = mergeSample(bucket[key], v, now);
  }
  const alerts = (state.stepAlerts[stepN] ??= []);
  // 화면 표식만 물은 레인(값 후보가 없는 레인)의 오류 문구는 예전처럼 받지 않는다 (M2-1217-AO · 판정 범위 그대로)
  const valueLane = (state.expectedCandidates?.candidates ?? []).some((c) => c?.app === msg.app) || (state.config?.replay?.customer ?? []).some((c) => c.app === msg.app);
  for (const text of valueLane ? msg.alerts || [] : []) {
    if (!alerts.some((a) => a.app === msg.app && a.text === text)) alerts.push({ app: msg.app, text });
  }
  if (msg.screen) (state.stepScreenAfter[stepN] ??= {})[msg.app] = msg.screen;
  const laneScreen = _laneScreenOf(msg);
  if (laneScreen) (state.stepLaneScreen[stepN] ??= {})[msg.app] = laneScreen;

  const live = judgeWalk({ steps: state.steps, values: state.stepCandidateValues, alerts: state.stepAlerts, spec: state.expectedCandidates });
  for (const ex of live.exceptions) {
    if (state.shotExceptions.has(ex.id)) continue;
    state.shotExceptions.add(ex.id);
    // 이미 다음 단계로 넘어간 뒤 드러난 예외는 그때 찍어 둔 사진을 쓴다.
    // 이미 사라진 값의 사진은 다시 찍으면 다음 화면으로 덮이므로 그대로 둔다.
    if (ex.to === stepN) _requestStepShots(stepN, ex.apps.filter((app) => !(ex.kind === 'uncompared' && state.stepShots[(ex.at?.[app] ?? stepN) + ':' + app])));
  }
  const marks = {};
  for (const ex of live.exceptions) for (let n = ex.stepN; n <= ex.to; n++) (marks[n] ??= []).push(ex.title + ' — ' + ex.detail);
  const changes = valueChanges({ steps: state.steps, values: state.stepCandidateValues, spec: state.expectedCandidates });
  const sig = JSON.stringify([marks, changes, state.stepScreenAfter, state.stepLaneScreen]);
  if (sig === state._liveSig) return;
  state._liveSig = sig;
  state.stepMarks = marks;
  state.stepChanges = changes;
  renderTimelineOnly();
}

// 값이 바뀔 때마다 전체를 다시 그리면 쓰던 말풍선 글자 조합이 끊긴다 — 타임라인 칸만 바꾼다.
function renderTimelineOnly() {
  if (!shellSlots) return;
  const scroll = captureTimelineScroll();
  shellSlots.map.replaceChildren(renderMap());
  restoreTimelineScroll(scroll);
  scheduleCrossLaneSVG();
  attachCrossLaneScrollListeners();
}

// M3-1213-C: 나중에 다시 걸을 재료 — 걷기 시작한 순간의 시드 · 지역 · 계산대 · 로그인 상태.
async function _askReplayStart() {
  if (!state.config?.replay) return;
  const into = state.walkReplay; // 그 사이 경로가 끝나도 이 경로의 기록에 붙는다
  const r = await getJson('/sim/replay-start');
  into.start = r?.start ?? null;
}

// 지금 기록의 근거(값·오류·사진)를 떼어 내고 새 기록을 시작한다.
function takeEvidence() {
  stopStepWatch();
  const evidence = liveEvidence();
  state.runId += 1;
  Object.assign(state, {
    stepCandidateValues: {}, stepAlerts: {}, stepShots: {}, stepMarks: {}, stepChanges: {},
    stepScreenAfter: {}, stepLaneScreen: {}, walkReplay: {}, shotExceptions: new Set(), _liveSig: '',
  });
  return evidence;
}

// 외부 결제 대역이 켜져 응답 중이면 프레임 머리에 크게 알린다.
async function _refreshStandin() {
  if (state.standinOff) return;
  const s = await getJson('/sim/standin');
  if (!s || !s.enabled) { state.standinOff = true; return; }
  if (s.active) state.standinUsed = s.label;
  const label = s.active ? s.label : null;
  for (const id of state.appIds) {
    const head = frameRefs[id]?.section.querySelector('.frame-head');
    if (!head) continue;
    const cur = head.querySelector('.standin-badge');
    if (!label) cur?.remove();
    else if (!cur) head.appendChild(h('span', { class: 'standin-badge', 'data-testid-standin': id, role: 'status' }, label));
  }
}

async function fetchServerState() {
  const s = await getJson('/sim/server-state');
  return s ?? null;
}

// bridge 안에 선택 테두리가 남아 있는 앱. 셸에서 선택이 비면 render() 가 bridge 도 비운다.
const _bridgeSelApps = new Set();
function syncBridgeSelection() {
  for (const appId of [..._bridgeSelApps]) {
    if (state.sel.some((it) => it.app === appId && it.kind !== 'screen' && !isTimelineTarget(it))) continue;
    _bridgeSelApps.delete(appId);
    _sendClearSel(appId);
  }
}

function onSelect(msg) {
  const app = msg.app;
  const items = (msg.items || []).map((it) => ({
    app, testid: it.testid, name: it.name, rect: it.rect, text: it.text, kind: it.kind || 'el',
    label: it.label, value: it.value, view: it.view, within: it.within, css: it.css, wider: it.wider, narrower: it.narrower,
  }));
  // M3-1212-B: bridge 는 늘 그 앱의 "지금 선택 전체" 를 보낸다 — 토글하지 않고 그대로 바꾼다.
  //   (토글하면 두 번째 대상을 고를 때 첫 대상이 빠지고, 프레임 안 Esc 해제가 안 먹는다.)
  const isBridgeItem = (it) => it.app === app && it.kind !== 'screen' && !isTimelineTarget(it); // 타임라인 대상은 bridge 것이 아니다
  if (items.length === 0 && !state.sel.some(isBridgeItem)) return;
  const next = state.sel.filter((it) => !isBridgeItem(it)).concat(items);
  state.sel = next;
  _bridgeSelApps[items.length > 0 ? 'add' : 'delete'](app);
  // R084 · M0-1207-O: 선택 순간에 스샷을 찍어 state._pendingSelShot 에 보관.
  //   saveBubble 이 호출될 때 이 사진을 사용(저장 순간이 아닌 선택 순간 화면 보존).
  if (next.length > 0) {
    const apps = [...new Set(next.map((it) => it.app).filter(Boolean))];
    const shotAppId = apps[0] || (state.appIds[0] ?? '');
    const ref = frameRefs[shotAppId];
    if (ref?.iframe || ref?.host?.lane) {
      state._pendingSelShot = { appId: shotAppId, dataUrl: null, w: null, h: null };
      requestLaneShot(shotAppId, { bubbleId: '__pending_sel__' });
    }
  } else {
    state._pendingSelShot = null;
  }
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
  rewindLanes(n);
  state.sel = []; // R057: 단계가 바뀌면 선택 박스 즉시 해제
  render();
  const target = walkRecord().steps[n - 1];
  if (target && target.serverState) {
    await postJson('/sim/server-state', { state: target.serverState });
  }
  reloadFrames(() => replayTo(n));
}

function reloadFrames(onReady) {
  const ids = webLaneIds();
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
    laneGo(f, src + '?_t=' + Date.now());
  }
  setTimeout(() => { if (onReady) onReady(); }, 10_000);
}

function replayTo(upToN) {
  const toReplay = walkRecord().steps.slice(0, upToN);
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
// M0-1207-B: sendToOke — 상태 머신 + 중복 방지.
//   idle → sending(잠김) → sent(✓ 시각) → 오케 확인 ✓ / failed → 다시 보내기.
//   idempotency: state.sentBubbleIds 에 이미 있는 id 는 재전송 안 함.
async function sendToOke() {
  if (state.sendState === 'sending') return; // 중복 호출 차단

  // 쓰던·고치던 말풍선이 있으면 먼저 저장한다.
  flushDrafts();

  // 전송 대상: 아직 sent=false 이고 sentBubbleIds 에 없는 것만
  const sentIds = state.sentBubbleIds; // 답을 기다리는 사이 경로가 끝나면 새 묶음으로 바뀐다
  const toSend = walkRecord().bubbles.filter((b) => isUnsent(b, sentIds));
  if (toSend.length === 0) {
    state.armed = null;
    _showSendToast('보낼 말풍선 없음 — 먼저 말풍선을 추가해 줘.');
    render();
    return;
  }

  state.sendState = 'sending';
  state.sendSentCount = toSend.length;
  state.sendError = null;
  state.armed = null;
  render();

  const now = new Date().toISOString();
  const payload = {
    at: now,
    trace: walkRecord().steps,
    selection: [],
    bubble: null,
    bubbles: toSend.map((b) => ({ ...bubblePayload(b), sent: false })),
    step: state.currentStep,
    pathId: state.pathId,
  };
  const asTest = sendAsTest();
  if (asTest) payload.test = true;

  const seqs = toSend.map((b) => b.edit_seq ?? 0);
  const r = await postJson('/sim/inbox', payload);
  // 말풍선 자체를 고친다 — 그 사이 경로를 끝냈어도 같은 말풍선이다.
  if (r && r.ok !== false && r.pushed !== false) markSent(toSend, seqs, r);
  else {
    keepChannelIds(toSend, r);
    for (const b of toSend) b.send_failed = true;
  }
  if (state.sentBubbleIds !== sentIds) return;
  if (r && r.ok !== false) {
    if (r.pushed === false) {
      state.sendState = 'failed';
      state.sendError = '채널 push 실패';
      render();
      return;
    }
    // 성공
    for (const b of toSend) if (b.sent) sentIds.add(b.id);
    state.sendState = 'sent';
    state.sendSentAt = now;
    if (asTest) {
      // 시험 말풍선은 감시 장치가 접수하지 않으므로 접수 폴링을 돌리지 않는다 ("접수 안 됨" 오경보 방지)
      sentAsTest(toSend);
      _showSendToast(SEND_TEST_TOAST);
      render();
      return;
    }
    // 접수 기록 폴링 시작 (감시 장치가 채널에 남긴 intake/ 만 본다 · 지어내지 않음)
    intakePoll(toSend.map((b) => b.id), r.bubble_ids, now, Object.fromEntries(toSend.map((b) => [b.id, b.text ?? ''])));
    // 토스트
    _showSendToast('말풍선 ' + toSend.length + '개를 오케에게 보냈어. 접수되면 여기에 표시돼.');
  } else {
    state.sendState = 'failed';
    state.sendError = (r && r.error) ? String(r.error).slice(0, 80) : '네트워크 오류';
  }
  render();
}

// 저장소 번호는 push 가 실패해도 기억한다 — 다시 보낼 때 새 말풍선이 아니라 같은 말풍선의 새 판이 된다.
function keepChannelIds(bubbles, r) {
  for (const b of bubbles) b.channel_id = r?.bubble_ids?.[b.id] ?? b.channel_id ?? null;
}
// seqs = 보낼 때의 수정 횟수. 답을 기다리는 사이 고쳤으면 "보냄"이 아니다.
function markSent(bubbles, seqs, r) {
  keepChannelIds(bubbles, r);
  bubbles.forEach((b, i) => {
    const edited = (b.edit_seq ?? 0) !== seqs[i];
    Object.assign(b, { sent: !edited, dirty: edited, send_failed: false });
  });
}
const isUnsent = (b, sentIds) => !b.sent && (b.dirty || !sentIds.has(b.id));

// M0-1217-X: "시험으로 보내기 (일감 안 만듦)" — 켜면 이번에 보내는 말풍선 전부가 채널 _test/ 자리로 간다(감시 장치가 안 집음).
//   기본 꺼짐 · 보내기가 성공하면 다시 꺼짐(다음 보내기에 남지 않게 — 진짜 신고가 실수로 시험으로 가는 것 막기).
//   실패하면 켜진 채 둔다 — [다시 보내기] 가 진짜 신고로 바뀌어 일감이 생기지 않게.
const SEND_TEST_TOAST = '시험 말풍선으로 보냈어요 · 일감 안 만듦';
const sendAsTest = () => state.sendAsTest === true;
function sentAsTest(bubbles) {
  for (const b of bubbles) if (b.sent) b.test = true; // 화면 기록에 남김 (상태 문구 · 사이드바 표시는 후속)
  state.sendAsTest = false;
}

// 접수 기록 폴링 (M0-1217-PA · 계획서 4(d)) — 옛 _startAckPoll(15초×12 = 3분에 끝) 대신.
// 화면 번호 → 저장소 번호(channelIds)로 /sim/intake 에 묻는다. 답(answered)이 안 온 것이 있으면 60초마다 계속,
// 탭이 안 보이면(document.hidden) 멈췄다가 보이면 바로 한 번 묻고 다시 돈다. 모두 답이 오면 멈춘다.
// 타이머는 state._ackPollTimer 자리를 그대로 쓴다 — 새 길로 넘어갈 때(flow.js) 같이 지워진다.
const INTAKE_POLL_MS = 60_000;
function intakePoll(bubbleIds, channelIds = {}, sentAt = new Date().toISOString(), texts = {}) {
  intakeTrack(bubbleIds, channelIds, sentAt, texts);
  const stop = () => { if (state._ackPollTimer) { clearInterval(state._ackPollTimer); state._ackPollTimer = null; } };
  const tick = async () => {
    if (document.hidden) { stop(); return; }
    try { await intakeRefresh(); } catch (_) {}
    render(); // 바뀐 것이 없어도 "N분째" · 6분 넘김을 다시 그린다
    if (!intakePending().length) stop();
  };
  stop();
  state._ackPollTimer = setInterval(tick, INTAKE_POLL_MS);
  if (!intakePoll.watching) {
    intakePoll.watching = true;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden || !intakePending().length) return;
      stop();
      state._ackPollTimer = setInterval(tick, INTAKE_POLL_MS);
      tick();
    });
  }
  tick();
}

// 보내기 성공 토스트 (3초).
let _sendToastTimer = null;
function _showSendToast(msg) {
  if (typeof window === 'undefined') return;
  let el = document.getElementById('__send_toast__');
  if (!el) {
    el = document.createElement('div');
    el.id = '__send_toast__';
    el.className = 'change-toast';
    el.setAttribute('data-testid-send-toast', '1');
    el.style.cssText = 'background:#D8EFD8;color:#1C4F1C;border-color:#8FBB8F';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.style.display = '';
  if (_sendToastTimer) clearTimeout(_sendToastTimer);
  _sendToastTimer = setTimeout(() => { el.style.display = 'none'; }, 3000);
}

// M0-1206-E §[REQ 4] · 승인 규칙 (가): 종료한 경로의 마지막 history 항목에 미보냄 말풍선이 하나라도 있으면 승인 불가.
// M0-1207-R: 보낸(sent=true) 말풍선은 오케에게 전달됐으므로 승인을 막지 않음.
function lastHistoryHasBubbles() {
  const histList = state.pathHistory && state.pathId ? state.pathHistory[state.pathId] : null;
  if (!Array.isArray(histList) || histList.length === 0) return false;
  const last = histList[histList.length - 1];
  return Array.isArray(last?.bubbles) && last.bubbles.some((b) => isJudged(b) && !b.sent); // 도구 문제는 통과를 막지 않는다 (M3-1212-E)
}

// ─────────────────────── M0-1207-R: 미보냄 말풍선 확인창 ────────────────────
// [이 경로 승인] 클릭 → 미보냄 말풍선이 있으면 "지금 보낼까?" 확인창.
// state.unsentApproveConfirm = null | { count, sending, error }

function _lastHistoryUnsentBubbles() {
  const histList = state.pathHistory && state.pathId ? state.pathHistory[state.pathId] : null;
  const last = Array.isArray(histList) && histList.length > 0 ? histList[histList.length - 1] : null;
  if (!last) return [];
  return (last.bubbles || []).filter((b) => isJudged(b) && isUnsent(b, state.sentBubbleIds));
}

// [이 경로 승인] 클릭 진입점 — 미보냄 있으면 확인창, 없으면 바로 openApprovalPanel.
function openUnsentApproveConfirm() {
  flushDrafts(); // 쓰던·고치던 말풍선을 먼저 저장한다
  if (passBlocked()) { state.armed = null; render(); return; } // 버튼이 꺼져 있으면 단축키·Enter 도 꺼진다
  if (state.steps.length > 0 && !pendingRecord()) endPath({ save: true, savedAs: '미승인' });
  const unsent = _lastHistoryUnsentBubbles();
  if (unsent.length === 0) {
    openApprovalPanel();
    return;
  }
  state.unsentApproveConfirm = { count: unsent.length, sending: false, error: null };
  render();
}

// 끝낸 경로의 말풍선 → /sim/inbox 직접 전송.
async function _sendHistoryBubblesForApprove(pick = () => true) {
  const histList = state.pathHistory?.[state.pathId];
  const lastHist = Array.isArray(histList) && histList.length > 0 ? histList[histList.length - 1] : null;
  if (!lastHist) return { ok: false, error: '기록 없음' };
  const toSend = (lastHist.bubbles || []).filter((b) => pick(b) && isUnsent(b, state.sentBubbleIds));
  if (toSend.length === 0) return { ok: true };
  if (state.sendState === 'sending') return { ok: false, error: STILL_SENDING };
  const now = new Date().toISOString();
  const payload = {
    at: now,
    trace: lastHist.steps || [],
    selection: [],
    bubble: null,
    bubbles: toSend.map((b) => ({ ...bubblePayload(b), sent: false })),
    step: 0,
    pathId: state.pathId,
  };
  const asTest = sendAsTest();
  if (asTest) payload.test = true;
  const seqs = toSend.map((b) => b.edit_seq ?? 0);
  const r = await postJson('/sim/inbox', payload);
  if (r && r.ok !== false && r.pushed !== false) {
    markSent(toSend, seqs, r);
    for (const b of toSend) if (b.sent) state.sentBubbleIds.add(b.id);
    if (asTest) sentAsTest(toSend);
    _showSendToast(asTest ? SEND_TEST_TOAST : '말풍선 ' + toSend.length + '개를 오케에게 보냈어. 접수되면 여기에 표시돼.');
    return { ok: true };
  }
  keepChannelIds(toSend, r);
  if (r && r.pushed === false) return { ok: false, error: '채널 push 실패' };
  return { ok: false, error: (r && r.error) ? String(r.error).slice(0, 80) : '네트워크 오류' };
}

// [보내고 계속] — sendToOke 와 동일 토스트·상태·중복 방지.
async function confirmSendAndApprove() {
  if (!state.unsentApproveConfirm || state.unsentApproveConfirm.sending) return;
  state.unsentApproveConfirm.sending = true;
  state.unsentApproveConfirm.error = null;
  render();
  const r = await _sendHistoryBubblesForApprove();
  if (!r.ok) {
    state.unsentApproveConfirm.sending = false;
    state.unsentApproveConfirm.error = r.error || '전송 실패';
    render();
    return;
  }
  state.unsentApproveConfirm = null;
  render();
  openApprovalPanel();
}

// [안 보내고 계속] — 보내지 않고 기존 흐름 (말풍선 남으면 승인 막힘).
function confirmSkipAndApprove() {
  state.unsentApproveConfirm = null;
  render();
  openApprovalPanel();
}

// [취소]
function cancelUnsentApprove() {
  if (state.unsentApproveConfirm?.sending) return;
  state.unsentApproveConfirm = null;
  render();
}

// ─────────────────────── M0-1207-P §B: 확인 패널 ─────────────────────────
// [이 경로 승인] → 기계가 먼저 판정(judge.js)하고 예외만 묻는다. 예외가 없으면 [전체 승인] 한 번 (M3-1212-C).
//
// 패널 데이터 모델 (state.approvalPanel):
//   open: bool
//   rowChecks: { "<예외 id>": '✓' | '✕' }  · showAuto: 자동 통과 줄 펼침 · showNotes: 참고 줄 펼침
//   expectedPrior: null | object  — GET /sim/expected/:pathId 응답 (갱신 분기)
//   loading: bool, submitting: bool, toast: string|null

function _lastApprovalHist() {
  const histList = state.pathHistory && state.pathId ? state.pathHistory[state.pathId] : null;
  if (!Array.isArray(histList) || histList.length === 0) return null;
  return histList[histList.length - 1];
}

// 끝낸 경로를 판정한다. 근거는 경로를 끝낼 때 기록에 묶어 둔 것을 쓴다.
function approvalVerdict() {
  const hist = _lastApprovalHist();
  const ev = hist?.evidence;
  return judgeWalk({
    steps: hist?.steps ?? [],
    values: ev?.values ?? state.stepCandidateValues,
    alerts: ev?.alerts ?? state.stepAlerts,
    spec: state.expectedCandidates,
    prior: state.approvalPanel?.expectedPrior ?? null,
  });
}

// 해결된 말풍선에서 고른 "안 보여야 함" — 이것도 자동 시험이 견주는 값이다.
const chosenAbsents = () => Object.values(state.bubbleAbsentAsk || {}).filter((info) => info?.added && info.payload).map((info) => info.payload);
// 지금 승인하면 정답지에 남을 값이 하나도 없나 (M2-1219-A)
const nothingToCheck = (verdict) => keptRows(verdict, state.approvalPanel?.rowChecks).length === 0 && !chosenAbsents().some((a) => a.targets?.length);
// 설정(end_path.done)의 끝 화면에 안 닿은 길이면 그 이름, 닿았거나 선언이 없으면 null
function unreachedEnd() {
  const done = state.config?.end_path?.done, hist = _lastApprovalHist(), screens = mapScreens();
  const reached = reachedEnd({ steps: hist?.steps ?? [], evidence: hist?.evidence ?? {}, screens, ends: done?.screens, screenOf: (s) => _resolveScreenObj(screens.filter((x) => x.app === s.app), s)?.id ?? null });
  return reached === false ? done.label : null;
}
// 승인 창의 [버리기] — 종료 줄의 [버리기]와 같은 길
function discardFromApproval() {
  if (state.approvalPanel?.submitting) return;
  closeApprovalPanel();
  discardPath();
}

// 예외의 사진 — 그 단계에서 관련 화면마다 한 장. 없으면 가장 가까운 앞 단계.
function exceptionPhotos(ex) {
  const shots = _lastApprovalHist()?.evidence?.shots ?? state.stepShots;
  return ex.apps.flatMap((app) => {
    const at = ex.at?.[app]; // 그 값이 실제로 보였던 단계
    if (shots[at + ':' + app]) return [{ app, stepN: at, url: shots[at + ':' + app] }];
    for (let n = ex.to; n >= ex.stepN; n--) if (shots[n + ':' + app]) return [{ app, stepN: n, url: shots[n + ':' + app] }];
    return [];
  });
}

function _ensureApprovalPanel() {
  if (!state.approvalPanel) {
    state.approvalPanel = { open: false, rowChecks: {}, expectedPrior: null, loading: false, submitting: false, toast: null, showAuto: false, showNotes: false };
  }
  return state.approvalPanel;
}

async function openApprovalPanel() {
  const panel = _ensureApprovalPanel();
  if (lastHistoryHasBubbles() || wrongCount(currentWalk().bubbles)) { state.armed = null; render(); return; }
  panel.open = true;
  panel.rowChecks = {};
  panel.showAuto = false;
  panel.showNotes = false;
  panel.expectedPrior = null;
  panel.fewerValues = undefined;
  panel.forceOpen = false;
  panel.forceReason = '';
  panel.askCustomer = false;
  panel.customer = null;
  panel.loading = true;
  panel.toast = null;
  render();
  // 이전 정답지 조회 (Q1 비교용). 못 찾으면 null 로.
  try {
    const r = await fetch('/sim/expected/' + encodeURIComponent(state.pathId));
    if (r.ok) {
      const body = await r.json().catch(() => null);
      if (body && body.ok && body.expected) panel.expectedPrior = body.expected;
    }
  } catch (_) { /* 네트워크 실패 무시 */ }
  // 비교할 기준이 없어 기계가 맞는지 모르는 값이 있으면 펼쳐 놓고 보여 준다.
  panel.showAuto = approvalVerdict().auto.some((a) => a.eye);
  panel.loading = false;
  render();
}

function closeApprovalPanel() {
  const panel = _ensureApprovalPanel();
  if (panel.submitting) return; // 저장하는 사이 경로가 바뀌면 안 된다
  panel.open = false;
  render();
}

function toggleApprovalRow(rowKey, mark) {
  const panel = _ensureApprovalPanel();
  if (!panel.open) return;
  panel.rowChecks[rowKey] = mark;
  render();
}

// 예외 ✕ → 그 화면을 대상으로 말풍선 쓰기.
function bubbleFromException(ex) {
  closeApprovalPanel();
  const app = ex.apps[ex.apps.length - 1];
  state.currentStep = ex.stepN;
  state.draft = ex.title + ' — ' + ex.detail;
  state.sel = [ex.cand
    ? { app, testid: ex.cand.testid, name: ex.cand.label_ko || ex.cand.testid, kind: 'el' }
    : { app, testid: '(screen)', name: laneLabel(app) + ' 화면 전체', kind: 'screen' }];
  render();
  setTimeout(() => document.getElementById('draft-popover')?.focus(), 60);
}

// [전체 승인] / [승인] — 자동 통과 + ✓ 한 예외를 정답지로 저장한다. ✕ 한 값은 정답지에서 뺀다.
async function confirmApproval() {
  const panel = _ensureApprovalPanel();
  if (!panel.open || panel.loading || panel.submitting) return;
  const verdict = approvalVerdict();
  if (verdict.exceptions.some((ex) => !panel.rowChecks[ex.id])) return; // 안 답한 예외가 있으면 승인 불가
  // 견줄 값이 없는 길은 까닭을 적었을 때만 들어간다 (M2-1219-A)
  const empty = nothingToCheck(verdict), reason = (panel.forceReason ?? '').trim();
  if (empty && !reason) return;
  // 확인 패널에서 올 때 말풍선 남아 있으면 안 됨 (open 시점 체크하지만 재확인).
  if (lastHistoryHasBubbles() || wrongCount(currentWalk().bubbles)) {
    panel.toast = '말풍선이 남아있어요 — 전부 해결한 뒤 승인하세요';
    render();
    return;
  }
  const rejected = verdict.exceptions.filter((ex) => panel.rowChecks[ex.id] === '✕');
  // expectedValues 묶기 (R1 형식).
  const nowIso = new Date().toISOString();
  const byStep = {};
  for (const r of keptRows(verdict, panel.rowChecks)) {
    const s = byStep[r.stepN] || { n: r.stepN, screen: r.screenName, values: [] };
    s.values.push({
      key: r.candidate.key,
      testid: r.candidate.testid,
      app: r.app,
      label_ko: r.candidate.label_ko,
      assert_type: r.candidate.assert_type,
      expected: r.value.text || '',
      visible: r.value.visible,
    });
    byStep[r.stepN] = s;
  }
  // 이전 버전이 있으면 version+1, 없으면 1. (서버 bumpExpected 가 재계산하지만 shell 도 힌트로.)
  const priorVersion = (panel.expectedPrior && typeof panel.expectedPrior.version === 'number')
    ? panel.expectedPrior.version : 0;
  const expectedValues = {
    version: priorVersion + 1,
    path_id: state.pathId,
    app_id: state.config?.id || null,
    locked_at: nowIso,
    payment_mode: 'sandbox',
    db: 'dev-copy@' + nowIso,
    walk: walkKeyOf(_lastApprovalHist()?.steps), // 다음 승인 때 같은 경로끼리만 비교하기 위한 지문
    checked: {
      auto: verdict.auto.length,
      accepted: verdict.exceptions.filter((ex) => !rejected.includes(ex)).map((ex) => ex.title + ' — ' + ex.detail),
      rejected: rejected.map((ex) => ex.title + ' — ' + ex.detail),
    },
    steps: Object.values(byStep).sort((a, b) => a.n - b.n),
    ...(empty ? { no_values_reason: reason } : {}),
  };
  // Q2: 해결된 말풍선 → absent 단언 추가로 선택된 것 반영.
  const absentAdds = chosenAbsents();
  if (absentAdds.length > 0) {
    expectedValues.absent_asserts = absentAdds;
  }
  panel.submitting = true;
  render();
  // 도구 문제 말풍선은 통과를 막지 않는 대신 여기서 같이 보낸다 — 승인하면 기록이 비워져 사라지기 때문.
  const tools = await _sendHistoryBubblesForApprove((b) => !isJudged(b));
  if (!tools.ok) {
    panel.submitting = false;
    panel.toast = '설계심 도구 문제 말풍선을 못 보냈어요 (' + tools.error + ') — 다시 눌러 주세요';
    render();
    return;
  }
  const saved = await _submitApproval(expectedValues, panel.fewerValues);
  panel.submitting = false;
  panel.open = !saved; // 실패하면 열어 둔 채 이유를 보여 준다
  render();
}

async function _submitApproval(expectedValues, fewerValues) {
  const hist = _lastApprovalHist();
  if (!hist) return false;
  const payload = {
    at: new Date().toISOString(),
    pathId: state.pathId,
    version: state.propVer === 0 ? 'code' : 'v' + state.propVer,
    trace: hist.steps,
    bubbles: (hist.bubbles ?? []).map(bubblePayload),
    flow: flowText(hist.steps, mapScreens(), hist.evidence ?? {}, hist.bubbles),
    expectedValues,
    replay: {
      start: hist.evidence?.replay?.start ?? null, customer_seen: hist.evidence?.replay?.customer ?? null,
      customer_answer: _ensureApprovalPanel().customer ?? null, screens_after: hist.evidence?.screens ?? {}, lane_screens: hist.evidence?.lanes ?? {},
      alerts: Object.values(hist.evidence?.alerts ?? {}).flat().map((a) => ({ app: a.app, text: a.text })),
    },
    confirm_values: fewerValues, // 확인하는 값이 줄어든다고 물은 뒤 다시 눌렀으면 그때 보여 준 가짓수
  };
  const r = await postJson('/sim/approvals', payload);
  if (r && r.ok !== false) {
    dropWalk();
    const channelMsg = r.channel_saved === true ? '저장소 저장 ✓' : r.channel_saved === false ? '저장소 대기 중' : '';
    const expectedMsg = r.expected_saved === true ? ' · 정답지 저장 ✓' : r.expected_saved === false ? ' · 정답지 대기 중' : '';
    // 정답 값이 하나 빠져도 서버는 모른다 — 이 숫자를 보고 사람이 알아챈다. 그래서 다른 알림보다 오래 띄운다.
    const scriptMsg = r.script ? `대본 단계 ${r.script.steps} · 검사 ${r.script.checks}개` : '테스트 대본 저장';
    _showPathToast('승인됨 · ' + scriptMsg + (channelMsg ? ' · ' + channelMsg : '') + expectedMsg, 8000);
    // 승인 후 한 번 사용된 absent 요청 기록 정리.
    state.bubbleAbsentAsk = {};
    return true;
  }
  const panel = _ensureApprovalPanel();
  panel.askCustomer = panel.askCustomer || !!r?.ask_customer; // 화면으로는 알 수 없어 사람에게 묻는다
  panel.fewerValues = r?.error === 'fewer_values' ? r.values : undefined;
  panel.toast = panel.fewerValues !== undefined ? r.note : '승인 실패: ' + (r?.note || r?.error || '서버 응답 없음');
  return false;
}

// Q2: 말풍선이 해결 표시된 뒤 같은 경로가 정상이면 absent 단언 추가 안내 수락.
function acceptAbsentAssertForBubble(bubble, targets) {
  if (!bubble) return;
  const bid = String(bubble.id);
  state.bubbleAbsentAsk = state.bubbleAbsentAsk || {};
  const payload = {
    added_by: 'kyu',
    from_bubble: bid,
    note: (bubble.text || '').slice(0, 240),
    targets: (targets || bubble.targets || []).map((t) => ({ app: t.app, testid: t.testid })),
    assert_type: 'absent',
  };
  state.bubbleAbsentAsk[bid] = { added: true, dismissed: false, payload };
  render();
}

function dismissAbsentAssertForBubble(bubble) {
  if (!bubble) return;
  const bid = String(bubble.id);
  state.bubbleAbsentAsk = state.bubbleAbsentAsk || {};
  state.bubbleAbsentAsk[bid] = { added: false, dismissed: true, payload: null };
  render();
}

// M0-1207-A: 경로 토스트 헬퍼.
function _showPathToast(msg, ms = 3000) {
  state.pathToast = msg;
  if (state._pathToastTimer) clearTimeout(state._pathToastTimer);
  state._pathToastTimer = setTimeout(() => { state.pathToast = null; state._pathToastTimer = null; render(); }, ms);
  render();
}

// 화면만 새로고침 — 앱이 저장해 둔 것은 되살아난다. 길을 끝낼 때는 이것 말고 resetApp(app-reset.js)를 쓴다.
function remountFrames() {
  state.currentScreenByApp = {};
  state._resolvedScreenByApp = {};
  for (const app of selectedApps()) {
    const ref = frameRefs[app.id];
    if (!ref || !ref.iframe) continue;
    const src = ref.iframe.getAttribute('data-src') || ref.iframe.src;
    laneGo(ref.iframe, src + '?_t=' + Date.now());
  }
}

// R4 R067: 경로 종료 — steps 를 history 로 이동, 승인 활성.
//   화면은 처리가 끝날 때(dropWalk) 처음으로 돌린다 — 종료를 취소하고 이어 걸어도 기록이 끊기지 않게 (M3-1212-G).
function endPath({ save = false, savedAs = '미승인' } = {}) {
  if (state._endSuggestTimer) { clearTimeout(state._endSuggestTimer); state._endSuggestTimer = null; }
  state.endSuggest = false;
  state.pendingEndSuggest = false;
  saveBubble(); // 쓰던 말풍선이 있으면 먼저 단다
  _noteLastScreens();
  const evidence = takeEvidence();
  // 1. 현 steps 를 history 로 이동 (경로 기록 보관)
  if (state.steps.length > 0 && state.pathId) {
    state.pathHistory = state.pathHistory || {};
    const prev = state.pathHistory[state.pathId] || [];
    state.pathHistory[state.pathId] = [...prev, {
      endedAt: Date.now(), savedAs, steps: state.steps.slice(), bubbles: state.bubbles.slice(), evidence,
    }];
    if (save) state.pathStatuses[state.pathId] = savedAs;
  }
  // 2. 맵·셀렉션·말풍선 리셋 (화면만 · DB 유지)
  state.steps = [];
  state.currentStep = 0;
  state.sel = [];
  state.bubbles = [];
  state.armed = null;
  state.approved = false;
  state.pathEnded = true;
  state.mapExpandedParents.clear();
  state.mapExpandedMore.clear();
  state.screenExpanded?.clear?.();
  if (Array.isArray(state.unmappedCards)) state.unmappedCards = [];
  render();
}

// 마지막 단계를 누르자마자 끝내면 첫 표본(0.25초 뒤)이 오기 전이다 — 끝내는 순간 떠 있는 화면을 직접 적는다.
function _noteLastScreens() {
  const n = state.steps.at(-1)?.n;
  if (n == null) return;
  const screens = (state.stepScreenAfter[n] ??= {});
  for (const id of state.appIds) {
    try { screens[id] ??= frameRefs[id].iframe.contentWindow.location.pathname; } catch (_) { /* 다른 출처거나 아직 안 뜬 레인 */ }
  }
}

// M0-1207-G: 말풍선 스샷 — JPEG dataUrl → WebP 변환 → /sim/bubble-shots 저장.
async function _saveWebpShot(bubbleId, dataUrl, w, h) {
  const shots = state.bubbleShots; // 경로가 끝나면 새 묶음으로 바뀐다 — 다음 경로의 같은 번호에 붙지 않게
  try {
    const webpDataUrl = await new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const img = new Image();
      img.onload = () => {
        canvas.width = img.width; canvas.height = img.height;
        canvas.getContext('2d').drawImage(img, 0, 0);
        const webp = canvas.toDataURL('image/webp', 0.75);
        resolve(webp);
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
    const r = await postJson('/sim/bubble-shots', { bubbleId: Date.now().toString(36) + '-' + bubbleId, dataUrl: webpDataUrl, w, h });
    if (r && r.ok && r.url) {
      if (state.bubbleShots !== shots) return;
      shots[bubbleId] = { url: r.url, w: w || 480, h: h || 640 };
      render();
    }
  } catch (_) {}
}

// M0-1207-G: 저장 순간 iframe 에 스샷 요청.
function _requestBubbleShotsFor(bubbleId, targets) {
  const apps = [...new Set((targets || []).map((t) => t.app).filter(Boolean))];
  for (const appId of apps) {
    requestLaneShot(appId, { bubbleId });
  }
  // 타겟이 없으면 첫 번째 레인 사용
  if (apps.length === 0 && state.appIds.length > 0) {
    requestLaneShot(state.appIds[0], { bubbleId });
  }
}

function saveBubble() {
  const text = state.draft.trim();
  if (!text && state.draftAttachments.length === 0) return;
  const walk = walkRecord();
  // 지운 번호를 다시 쓰면 "이미 보낸 말풍선"으로 걸러져 안 보내진다.
  const id = Math.max(0, ...walk.bubbles.map((b) => b.id), ...state.sentBubbleIds, state.undoBubble?.bubble.id ?? 0) + 1;
  const targets = state.sel.map(({ wider, narrower, ...t }) => t);
  delete state.bubbleShots[id]; // 앞 경로의 같은 번호 사진
  walk.bubbles.push({
    id,
    step: timelineTargetStep(targets) ?? (state.currentStep || walk.steps.length || 1), // 타임라인 대상 = 그 단계 (M2-1217-AE)
    targets,
    where: whereOf(targets),
    screen_id: targetScreenId(targets[0]),
    text,
    kind: state.draftKind,
    expected: state.draftKind === 'tool' ? null : state.draftExpected.trim() || null,
    want_proposal: state.draftKind === 'change',
    attachments: state.draftAttachments,
    sent: false,
    summarized: false,
    revisions: [],
  });
  // R084 · M0-1207-O: 선택 순간 스샷이 있으면 그걸 사용 (저장 순간 재촬영 금지).
  const pendingShot = state._pendingSelShot;
  if (attachTimelineShot(id, targets)) {
    // 타임라인 대상 = 그 단계의 __step__ 사진 (앱 화면을 찍지 않는다 · 사진이 없으면 사진 없이 · M2-1217-AE)
  } else if (pendingShot && pendingShot.dataUrl) {
    _saveWebpShot(id, pendingShot.dataUrl, pendingShot.w, pendingShot.h);
  } else {
    _requestBubbleShotsFor(id, targets);
  }
  state._pendingSelShot = null;
  state.sel = [];
  resetDraft();
  if (!state.bubblesVisible) setBubblesVisible(true); // 방금 단 말풍선이 안 보이면 사라진 줄 안다
  render();
}

// ─────────────────── M3-1212-C: 말풍선 첨부 · 보이기 · 다시 보기 ───────────────────
const ATTACH_MAX_BYTES = 10 * 1024 * 1024;
const isImageFile = (a) => /^image\//.test(a?.type ?? '');

// 입력칸에 붙여넣은 사진·파일을 서버에 올리고 list(초안 또는 말풍선의 첨부 목록)에 더한다.
async function attachFromPaste(e, list) {
  const files = [...(e.clipboardData?.files ?? [])];
  if (files.length === 0) return; // 글자 붙여넣기는 그대로
  e.preventDefault();
  for (const file of files) {
    if (file.size > ATTACH_MAX_BYTES) { _showSendToast(file.name + ' — 10MB 까지만 붙일 수 있어.'); continue; }
    const dataUrl = await new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = () => reject(fr.error);
      fr.readAsDataURL(file);
    });
    const r = await postJson('/sim/attachments', { name: file.name || '붙여넣은 파일', type: file.type, dataUrl });
    if (r?.ok) list.push(r.attachment);
    else _showSendToast('첨부 실패 — ' + (r?.error ?? '서버 응답 없음'));
  }
  render();
}
function removeAttachment(list, id) {
  const i = list.findIndex((a) => a.id === id);
  if (i >= 0) list.splice(i, 1);
  render();
}

function setBubblesVisible(on) {
  state.bubblesVisible = on;
  if (!on) state.bubbleSidePanelStep = null;
  try { window.localStorage.setItem('__shell_bubbles__', on ? 'on' : 'off'); } catch (_) {}
  render();
}

async function openSentBubbles() {
  state.sentBubbles = { loading: true, items: [] };
  render();
  const r = await getJson('/sim/bubbles');
  if (!state.sentBubbles) return; // 그 사이 닫음
  state.sentBubbles = { loading: false, items: r?.bubbles ?? [], failed: !r?.ok };
  render();
}

function resetDraft() { Object.assign(state, { draft: '', draftAttachments: [], draftKind: 'wrong', draftExpected: '' }); }
function clearSel() { state.sel = []; resetDraft(); render(); }

// M0-1130-AJ / M0-1201-A v3 REQ 5: 말풍선 수정·삭제.
//   - 수정 = 같은 자리 인라인 textarea 편집 · ⌘Enter 저장 · Esc 취소.
//   - 삭제 = 5초 되돌리기 토스트 (실제 제거 후에도 복원 가능).
//   - 보낸 뒤 글·종류·정답·첨부를 고치면 "안 보냄(수정됨)" · 다시 보내면 저장소에 같은 번호의 새 판.
let __undoTimer = null;
function deleteBubble(id) {
  const idx = walkRecord().bubbles.findIndex((b) => b.id === id);
  if (idx < 0) return;
  const bubble = walkRecord().bubbles[idx];
  walkRecord().bubbles.splice(idx, 1);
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
  const idx = Math.max(0, Math.min(indexHint ?? walkRecord().bubbles.length, walkRecord().bubbles.length));
  walkRecord().bubbles.splice(idx, 0, bubble);
  state.undoBubble = null;
  render();
}
function beginEditBubble(id) {
  const b = walkRecord().bubbles.find((x) => x.id === id);
  if (!b) return;
  state.editingBubbleId = id;
  state.editDraft = b.text;
  state.editKind = kindOf(b);
  state.editExpected = b.expected ?? '';
  state.editFiles = [...(b.attachments ?? [])];
  render();
  setTimeout(() => {
    const el = document.getElementById('bubble-edit-ta-' + id);
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  }, 0);
}
function cancelEditBubble() {
  // 고치는 중에 붙인 첨부는 취소하면 되돌린다.
  const b = walkRecord().bubbles.find((x) => x.id === state.editingBubbleId);
  if (b) b.attachments = state.editFiles;
  state.editingBubbleId = null;
  state.editDraft = '';
  render();
}
function commitEditBubble() {
  const id = state.editingBubbleId;
  if (id == null) return;
  const b = walkRecord().bubbles.find((x) => x.id === id);
  if (!b) { cancelEditBubble(); return; }
  const trimmed = String(state.editDraft || '').trim();
  if (!trimmed && !b.attachments?.length) { deleteBubble(id); return; }
  const kind = state.editKind;
  const expected = kind === 'tool' ? null : state.editExpected.trim() || null;
  const fileIds = (list) => (list ?? []).map((a) => a.id).join();
  if (trimmed !== b.text || kind !== kindOf(b) || expected !== (b.expected ?? null) || fileIds(b.attachments) !== fileIds(state.editFiles)) {
    if (b.sent || b.channel_id) {
      // 저장소에 있는 말풍선을 고치면 다시 보내야 한다. 옛 값은 revisions 에 남긴다.
      (b.revisions ??= []).push({ text: b.text, kind: kindOf(b), expected: b.expected ?? null, at: new Date().toISOString() });
      Object.assign(b, { sent: false, dirty: true, send_failed: false });
      state.sentBubbleIds.delete(b.id);
      state.ackBubbleIds.delete(b.id);
    }
    b.edit_seq = (b.edit_seq ?? 0) + 1;
    Object.assign(b, { text: trimmed, kind, expected, want_proposal: kind === 'change' });
  }
  state.editingBubbleId = null;
  state.editDraft = '';
  render();
}
// 보내기·종료 버튼은 화면에 쓰여 있는 최신 글로 — 고치던 것과 쓰던 것을 먼저 저장한다.
function flushDrafts() {
  if (state.editingBubbleId != null) commitEditBubble();
  saveBubble();
}
function pinFocusBubbleStep(b) {
  // 말풍선 줄 클릭 = 그 단계로 점프 (화면 핀 강조).
  if (!b || !b.step) return;
  jumpToStep(b.step);
}

// ─────────────────────────── 키보드 단축키 ─────────────────────────────────
// 크게 보기·보낸 말풍선은 다시 그리면서 포커스가 root 밖으로 빠질 수 있어 문서에서 먼저 받는다.
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (state.zoom) state.zoom = null;
  else if (state.failPanel) { e.stopPropagation(); closeFailPanel(); return; }
  else if (SHELL_PARTS.some((p) => p.escape?.())) { /* 그 화면이 스스로 닫았다 */ }
  else if (state.sentBubbles) state.sentBubbles = null;
  else return;
  e.stopPropagation();
  render();
}, true);
// 누른 버튼이 다시 그려지면 포커스가 body 로 빠진다 — root 가 아니라 문서에서 받는다.
document.addEventListener('keydown', (e) => {
  const tag = e.target.tagName || '';
  const typing = tag === 'TEXTAREA' || tag === 'INPUT';
  const mod = e.metaKey || e.ctrlKey;
  if (e.key === 'Escape') {
    // M0-1217-Y: 전체 안내가 펼쳐져 있으면 그것만 닫는다.
    if (state.hintOpen) { state.hintOpen = false; render(); document.getElementById('hint-more')?.focus(); return; }
    // M0-1201-A v3: 인라인 편집 중이면 먼저 편집만 취소.
    if (state.editingBubbleId != null) { cancelEditBubble(); return; }
    // V-1: EVENT 선택 메뉴 열려 있으면 그것만 닫기.
    if (state.insertMenuAt != null) { state.insertMenuAt = null; render(); return; }
    // V-1: 말풍선 사이드 패널 열려 있으면 그것만 닫기.
    if (state.bubbleSidePanelStep != null) { state.bubbleSidePanelStep = null; render(); return; }
    // 팝오버 input 포커스 중이면 팝오버만 닫기.
    if (e.target?.id === 'draft-popover' || e.target?.id === 'draft-expected') { clearSel(); return; }
    state.armed = null; state.pathOpen = false; state.propOpen = false;
    if (state.sel.length > 0) clearSel(); else render();
    return;
  }
  // M0-1130-AJ / M0-1201-A v3 REQ 5: 입력칸에서 ⌘Enter = 말풍선 달기 (draft · 팝오버 · 인라인 수정).
  if (typing && mod && e.key === 'Enter') {
    e.preventDefault();
    if (e.target.id === 'draft' || e.target.id === 'draft-popover') {
      state.draft = e.target.value;
      saveBubble();
    } else if (e.target.id === 'draft-expected') {
      saveBubble();
    } else if (e.target.id && e.target.id.startsWith('bubble-edit-ta-')) {
      state.editDraft = e.target.value;
      commitEditBubble();
    } else if (e.target.id && e.target.id.startsWith('bubble-edit-expected-')) {
      commitEditBubble();
    }
    return;
  }
  if (e.altKey && state.sel.length > 0 && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
    e.preventDefault();
    resizeSelection(e.key === 'ArrowUp' ? 1 : -1);
    return;
  }
  if (typing) return;
  if (mod && (e.key === 'o' || e.key === 'O')) { e.preventDefault(); state.armed = 'send'; render(); return; }
  if (mod && (e.key === 'a' || e.key === 'A')) {
    e.preventDefault();
    // M0-1206-E §[REQ 4]: 말풍선 남은 경로는 ⌘A 로도 승인 차단.
    if (passBlocked() || lastHistoryHasBubbles()) return;
    state.armed = 'approve'; render(); return;
  }
  // M0-1130-AJ REQ 5: 입력칸 밖에서 C = 선택한 대상의 말풍선 입력칸 열기 (Figma 관례).
  if (!mod && (e.key === 'c' || e.key === 'C') && state.sel.length > 0) {
    e.preventDefault();
    render();
    setTimeout(() => {
      document.getElementById('draft-popover')?.focus();
    }, 0);
    return;
  }
  if (e.key === 'Enter' && state.armed) {
    e.preventDefault();
    if (state.armed === 'send') sendToOke();
    else { state.armed = null; openUnsentApproveConfirm(); } // 예외를 건너뛰고 승인되지 않게 패널을 거친다
    return;
  }
  if (!mod && ['0', '1', '2', '3'].includes(e.key)) {
    const n = Number(e.key);
    if (n === 0) state.propVer = 0;
    else if (state.proposals[n - 1]) state.propVer = n;
    render();
  }
});

// ──────────────────── R-γ2: 시나리오 일치 비교 ───────────────────────────
// 비교 단위: 연속 중복 제거한 'app:testid' 순서열 (전체 step 대상 · kind 무관).
// 일치 규칙: 완전 일치(ordered array) — 중간 비-액션 steps 도 포함하므로 같은 버튼 흐름이면 일치.
// 저장소: localStorage '__sim_scenario_ref__<pathId>' — 시나리오 모드 종료 시 저장.

const _SIM_REF_PREFIX = '__sim_scenario_ref__';

// M0-1205-B: 한국어 주격 조사 이/가 — 받침 있으면 이, 없으면 가.
function subjectParticle(str) {
  if (!str) return '이';
  const last = str[str.length - 1];
  const code = last.charCodeAt(0);
  if (code < 0xAC00 || code > 0xD7A3) return '이';
  return (code - 0xAC00) % 28 === 0 ? '가' : '이';
}

// M0-1205-B: excludeSet(app:testid) 에 있는 단계는 지문에서 제외 (액션 아님 단계 무시).
function buildWalkFingerprint(steps, excludeSet) {
  const out = [];
  for (const s of steps) {
    if (!s.testid || !s.app) continue;
    const key = s.app + ':' + maskKeyDigits(s.testid);
    if (excludeSet && excludeSet.has(key)) continue;
    if (out.length === 0 || out[out.length - 1] !== key) out.push(key);
  }
  return out;
}

// M0-1205-B: state.nonActionIndex + state.nonActionResolved → 제외 집합.
function buildNonActionKeys() {
  const keys = new Set();
  if (state.nonActionIndex) {
    for (const [app, tidSet] of state.nonActionIndex) {
      for (const tid of tidSet) keys.add(app + ':' + tid);
    }
  }
  for (const key of state.nonActionResolved) keys.add(key);
  return keys;
}

// M0-1205-B: 승인 파일 · localStorage 어느 경로에도 기준이 없으면 true.
function hasNoRef(paths) {
  for (const p of (paths || [])) {
    const aTrace = state.approvedTraces?.[p.id];
    if (Array.isArray(aTrace) && aTrace.length > 0) return false;
    try { if (localStorage.getItem(_SIM_REF_PREFIX + p.id)) return false; } catch (_) {}
  }
  return true;
}

function saveScenarioRef(pathId, fingerprint) {
  if (!pathId || !Array.isArray(fingerprint) || fingerprint.length === 0) return;
  try { localStorage.setItem(_SIM_REF_PREFIX + pathId, JSON.stringify(fingerprint)); } catch (_) {}
}

function loadScenarioRef(pathId) {
  try {
    const v = localStorage.getItem(_SIM_REF_PREFIX + pathId);
    return v ? JSON.parse(v) : null;
  } catch (_) { return null; }
}

// M0-1205-B: ① 승인 파일 기준 먼저 ② 없으면 localStorage. 비교 시 비-액션 단계 제외.
function findScenarioMatch(steps, paths, nonActionKeys) {
  const fp = buildWalkFingerprint(steps, nonActionKeys);
  if (fp.length === 0) return null;
  for (const p of (paths || [])) {
    const aTrace = state.approvedTraces?.[p.id];
    if (Array.isArray(aTrace) && aTrace.length > 0) {
      const aFp = buildWalkFingerprint(aTrace, nonActionKeys);
      if (aFp.length > 0 && aFp.length === fp.length && aFp.every((v, i) => v === fp[i])) return p;
    }
    const ref = loadScenarioRef(p.id);
    if (!ref || ref.length !== fp.length) continue;
    if (ref.every((v, i) => v === fp[i])) return p;
  }
  return null;
}

async function confirmScenarioMatch() {
  const d = state.scenarioMatchDialog;
  if (!d) return;
  state.pathStatuses[d.pathId] = '확인됨';
  await postJson('/sim/path-status', {
    at: new Date().toISOString(),
    pathId: d.pathId,
    status: '확인됨',
    trace: null,
  });
  state.scenarioMatchToast = '시나리오 ' + d.pathTitle + subjectParticle(d.pathTitle) + ' 성공으로 업데이트되었습니다';
  state.scenarioMatchDialog = null;
  if (state._scenarioToastTimer) clearTimeout(state._scenarioToastTimer);
  state._scenarioToastTimer = setTimeout(() => {
    state.scenarioMatchToast = null;
    state._scenarioToastTimer = null;
    render();
  }, 3000);
  render();
}

// ─────────────────────────── 렌더 ─────────────────────────────────────────
// M0-1130-AF: iframe 재어태치 금지 — 영속 슬롯 7개 안에서만 재렌더.
let shellSlots = null;
let framesBuilt = false;
const frameRefs = {}; // app.id -> { section, scrBtn, iframe(웹 레인) | host(그 밖 · lane-host.js), stage, handle, presetSel, sizeLabel }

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
    endSuggest: mk('end-suggest'),  // R4 R067
    hint: mk('hint'),
    map: mk('map'),
    frames: mk('frames'),
    steps: mk('steps'),
    undo: mk('undo'),
    cards: mk('cards'), // R066: 미매핑 카드 스택 (position:fixed 우하단)
    switchDialog: mk('switch-dialog'),  // R4 R068
    scenarioMatch: mk('scenario-match'), // R-γ2
    bubbleCards: mk('bubble-cards'),    // M0-1207-G: 말풍선 카드 목록
    lightbox: mk('lightbox'),           // M0-1207-G: 썸네일 크게 보기
    sidebar: mk('sidebar'),             // M3-1217-B: 왼쪽 사이드바 (sidebar.js) — 밀어내기
    bubblePopover: mk('bubble-popover'), // M3-1217-I: 떠 있는 말풍선 팝업 (flow.js renderBubblePopover)
  };
  // M3-1217-B: [사이드바 | 본문] 두 칸. 본문 안 순서는 예전 그대로.
  root.classList.add('sim-layout');
  root.replaceChildren(
    shellSlots.sidebar,
    h('div', { class: 'sim-main', 'data-testid-sim-main': '1' }, [
    shellSlots.armed,
    shellSlots.header,
    shellSlots.propBanner,
    shellSlots.endSuggest,
    shellSlots.hint,
    shellSlots.map,
    h('div', { class: 'stage-row' }, [shellSlots.frames]), // M3-1217-I: 말풍선 칸은 떠 있는 팝업(bubblePopover)으로 — 화면을 밀지 않는다
    shellSlots.bubbleCards,
    shellSlots.steps,
    shellSlots.undo,
    shellSlots.cards,
    shellSlots.switchDialog,
    shellSlots.scenarioMatch,
    shellSlots.lightbox,
    ]),
    shellSlots.bubblePopover,
  );
  return shellSlots;
}

function render() {
  const slots = ensureShell();
  syncBridgeSelection();
  const timelineScroll = captureTimelineScroll();
  const { bubbles } = walkRecord();
  const unsent = bubbles.filter((b) => !b.sent).length;
  const curPath = state.paths.find((p) => p.id === state.pathId) ?? state.paths[0] ?? { id: '—', title: '경로 없음' };
  const curPathStatus = state.pathStatuses[curPath.id] ?? '미확인';

  if (state.armed === 'approve' && passBlocked()) state.armed = null; // 그 사이 틀림이 달렸으면 대기도 푼다
  if (state.armed) {
    slots.armed.replaceChildren(h('div', { class: 'armed', role: 'status' },
      state.armed === 'send' ? 'Enter = 오케에게 보내기 · Esc = 취소' : 'Enter = 이 경로 승인 · Esc = 취소'));
  } else {
    slots.armed.replaceChildren();
  }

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
  // 빌드 실패면 빨간 "✗ 빌드 실패 — 옛 빌드 사용 중", 사이드카 없으면 회색 "<레인 이름> 빌드 정보 없음".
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
  // 사이드카 없을 때 build_sources 선언이 있으면 회색 "<첫 레인 이름> 빌드 정보 없음".
  if (buildSourceIds.length > 0 && buildBadges.length === 0) {
    buildBadges.push(h('div', {
      class: 'build-badge',
      'data-testid': 'shell-build-badge-no-info',
      'data-stale': 'unknown',
    }, laneLabel(buildSourceIds[0]) + ' 빌드 정보 없음'));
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
      ...partNodes('header'),
      // M0-1217-X: 보내기 단추 바로 왼쪽 · ⌘O → Enter 로 보내도 같은 체크를 따른다
      h('label', {
        class: 'send-test' + (sendAsTest() ? ' on' : ''),
        'data-testid-send-test': '1',
        title: '켜면 이번에 보내는 말풍선 전부가 시험 칸(_test/)으로 가서 일감이 생기지 않아요 · 보내고 나면 다시 꺼져요',
        style: 'display:flex;align-items:center;gap:4px;font-size:12px;white-space:nowrap;cursor:pointer;color:' + (sendAsTest() ? '#8A5A00' : '#6A6A65'),
      }, [
        h('input', {
          type: 'checkbox',
          'data-testid-send-test-box': '1',
          checked: sendAsTest(),
          disabled: state.sendState === 'sending',
          onChange: (e) => { state.sendAsTest = e.target.checked === true; render(); },
        }),
        '시험으로 보내기 (일감 안 만듦)',
      ]),
      h('button', {
        class: 'send-btn' + (sendOn ? ' on' : '') + (state.armed === 'send' ? ' ring-send' : '') + (state.sendState === 'sending' ? ' disabled' : ''),
        id: 'btn-send',
        'data-testid-send-btn': '1',
        disabled: state.sendState === 'sending',
        onClick: () => sendToOke(),
      }, state.sendState === 'sending'
          ? ('보내는 중… ' + state.sendSentCount + '개')
          // M0-1207-O: 미보냄 말풍선이 있으면 '보냄 ✓' 고정 금지 → 보내기 (N) 으로 돌아감.
          : (state.sendState === 'sent' && unsent === 0 ? ('보냄 ✓  ⌘O') : ('오케에게 보내기' + (unsent ? ' (' + unsent + ')' : '') + '  ⌘O'))),
      // M0-1206-E §[REQ 3]: 상단 "지금 코드 0 | 제안 N | ▾" seg · "경로 종료 후 활성화 / 이 경로 승인" 버튼 제거.
      //   승인은 "마지막으로 종료한 경로" 줄의 [이 경로 승인] 만.
      //   ⌘A 단축키는 그 history 승인 버튼에 연결 (armed='approve' → Enter → 승인 패널).
    ]),
  ]));

  // M0-1217-Y: 안내 한 줄 = 자주 쓰는 3개 + [? 전체 안내] (잘리지 않음) · 전체 문구는 펼친 목록(한 줄에 하나)으로.
  const hintToggle = h('button', {
    type: 'button', class: 'hint-more', id: 'hint-more', 'aria-expanded': state.hintOpen ? 'true' : 'false', 'aria-controls': 'hint-full',
    'data-testid-hint-toggle': '1',
    onClick: () => { state.hintOpen = !state.hintOpen; render(); document.getElementById('hint-more')?.focus(); },
  }, '? 전체 안내');
  slots.hint.replaceChildren(h('div', { class: 'hint', 'data-testid-hint': '1' }, [
    h('div', { class: 'hint-line', 'data-testid-hint-line': '1' }, [
      h('span', { class: 'hint-short', 'data-testid-hint-short': '1' }, HINT_SHORT.join(' · ')),
      hintToggle,
    ]),
    state.hintOpen ? h('ul', { class: 'hint-full', id: 'hint-full', 'data-testid-hint-full': '1' },
      HINT_FULL.split(' · ').map((t) => h('li', {}, t))) : null,
  ]));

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
  slots.propBanner.append(...partNodes('banner'));

  // M0-1201-A v3 + V-1 (M3-1202-D):
  //   지도 → 프레임 → (사이드 패널: 💬 아이콘 클릭으로 열림) → 되돌리기 토스트.
  //   하단 "단계 기록" (renderSteps) 은 V-1 에서 제거 · 기능은 지도 노드로 이관.
  slots.map.replaceChildren(renderMap());
  restoreTimelineScroll(timelineScroll);
  scheduleCrossLaneSVG();
  attachCrossLaneScrollListeners();

  renderFramesInto(slots.frames);
  renderBubblePopover(slots.bubblePopover);
  renderSidebarInto(slots.sidebar);

  // V-1: "단계 기록" 영역 제거. steps 슬롯은 지도 노드 💬 아이콘으로 열리는 말풍선 사이드 패널 자리.
  if (state.bubbleSidePanelStep != null) {
    slots.steps.replaceChildren(renderBubbleSidePanel(state.bubbleSidePanelStep));
  } else {
    slots.steps.replaceChildren();
  }

  slots.undo.replaceChildren();
  if (state.undoBubble) slots.undo.appendChild(renderUndoToast());

  // M0-1207-G: 말풍선 카드 목록 (frames 아래).
  const bubbleCardEl = state.bubblesVisible
    ? renderBubbleListFold(bubbles) // M3-1217-I: 접히는 "▸ 말풍선 N개" 줄
    : null;
  if (bubbleCardEl) {
    slots.bubbleCards.replaceChildren(bubbleCardEl);
  } else {
    slots.bubbleCards.replaceChildren();
  }
  // M0-1207-G: 썸네일 크게 보기 라이트박스.
  const lightboxEl = (typeof renderBubbleLightbox === 'function') ? renderBubbleLightbox() : null;
  slots.lightbox.replaceChildren(...[lightboxEl, renderSentBubbles(), renderFailPanel(), ...partNodes('overlay'), renderZoom()].filter(Boolean));

  // R066: 미매핑 카드 스택 (우하단 고정).
  const cardStackEl = renderUnmappedCardStack();
  if (cardStackEl) {
    slots.cards.replaceChildren(cardStackEl);
  } else {
    slots.cards.replaceChildren();
  }
  // R4 R067/R068
  const endSuggestEl = renderEndSuggestBanner();
  slots.endSuggest.replaceChildren(...(endSuggestEl ? [endSuggestEl] : []));
  const switchDialogEl = renderSwitchDialog();
  slots.switchDialog.replaceChildren(...(switchDialogEl ? [switchDialogEl] : []));
  // R-γ2: 시나리오 일치 팝업 + 토스트 + 기준 없음 힌트
  const smDialogEl = renderScenarioMatchDialog();
  const smToastEl = renderScenarioMatchToast();
  const smNoRefEl = renderScenarioNoRefHint();
  const smChildren = [smDialogEl, smToastEl, smNoRefEl].filter(Boolean);
  slots.scenarioMatch.replaceChildren(...smChildren);
  persistWalk();
}

// M0-1130-AG: frame=사용자 지정, stage=device 원본 크기, transform:scale 로 비율 유지 축소.
// M0-1130-AH G1: shellFit 가 1 미만이면 frame 외곽 크기도 함께 축소해 두 프레임이 나란히 들어가게.
function applyFrameSize(appId) {
  const ref = frameRefs[appId];
  if (!ref) return;
  const f = state.frame[appId];
  const d = state.device[appId];
  const sf = laneFit(appId);
  const visW = Math.round(f.w * sf);
  const visH = Math.round(f.h * sf);
  ref.section.style.width = visW + 'px';
  ref.section.style.height = visH + 'px';
  if (ref.host) { // 글로 된 레인 — 줄이지 않고 칸을 채운다
    if (ref.sizeLabel) ref.sizeLabel.textContent = visW + '×' + visH;
    return;
  }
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
      const web = isWebLane(app);
      const src = web ? iframeUrlFor(app) : null;
      const screenSelected = state.sel.some((x) => x.app === app.id && x.testid === '(screen)');
      const scrBtn = h('button', {
        class: 'frame-scr-btn' + (screenSelected ? ' on' : ''),
        id: 'btn-screen-' + app.id,
        onClick: () => toggleScreen(app.id),
      }, '화면 전체');
      const presets = Array.isArray(app.presets) ? app.presets : [];
      const presetSel = !web && !presets.length ? null : h('select', {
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
          laneSizeKeep(app.id, idx);
        },
      }, presets.map((p, i) => h('option', { value: String(i) }, (p.name || (p.w + '×' + p.h)))));

      const sizeLabel = h('span', { style: 'color:#BDBDB8' }, '—');

      const host = web ? null : mountLane(app);
      const iframe = host ? null : h('iframe', {
        id: 'frame-' + app.id,
        'data-app': app.id,
        'data-src': src,
        src,
        sandbox: 'allow-scripts allow-same-origin allow-forms allow-modals allow-popups allow-downloads',
      });
      const stage = h('div', { class: 'frame-stage' + (host ? ' lane-stage' : ''), 'data-stage': app.id }, [iframe ?? host.view]);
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
      frameRefs[app.id] = { section, scrBtn, iframe, host, stage, handle, presetSel, sizeLabel };

      installResizeHandle(app.id, handle, section);

      try {
        iframe?.addEventListener('load', () => {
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
    laneArrange(wrap);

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
    askParts('paintFrame', appId, body);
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
    hasBuilds = !!builds && webLaneIds().every((id) => builds[id]);
    if (hasBuilds) {
      for (const id of webLaneIds()) baseByApp[id] = builds[id];
    } else {
      state.propIframeVer = target;
      render();
      return;
    }
  }
  // 가짜 서버 라우트 swap — base ↔ overlay. propId=null 이면 base 복귀.
  postJson('/sim/prop-version', { propId: targetProp?.id ?? null });
  const upToN = state.currentStep || 0;
  rewindLanes(upToN);
  for (const id of webLaneIds()) state.laneLoading[id] = true;
  for (const appId of webLaneIds()) {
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

// M0-1130-AH G3 · M3-1212-F: 선택된 부품 바로 옆에 "선택됨: <이름>" 한 줄.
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
    const myItems = state.sel.filter((x) => x.app === appId && x.kind !== 'screen' && x.kind !== 'insert' && !isTimelineTarget(x));
    if (myItems.length === 0) continue;
    const { k } = _computeFrameScale(appId);
    const taken = _readableRects(ref.iframe, k);
    myItems.forEach((it, i) => {
      const info = it.testid && !it.label ? nameOf(it.app, it.testid) : { ko: targetLabel(it), code: '', where: '', missing: false };
      const r = it.rect || { x: 0, y: 0, w: 0, h: 0 };
      // frame-body 안 좌표 = rect * k.
      const label = h('div', {
        class: 'name-label' + (info.missing ? ' missing' : ''),
        'data-testid-label': it.testid ?? it.label,
        title: [info.code, info.where].filter(Boolean).join(' · '),
      }, [
        myItems.length > 1 ? h('span', { class: 'num' }, String(i + 1)) : null,
        '선택됨: ' + info.ko + (it.wider ? ' (패널 전체가 아니라 이 박스만)' : ''),
      ]);
      body.appendChild(label);
      taken.push(_placeNameLabel(label, body, { x: r.x * k, y: r.y * k, w: r.w * k, h: r.h * k }, taken));
    });
  }
  // M0-1206-D §6-④: [컴포넌트 보기] 팝업이 열렸을 때 실제 iframe 위에 빨간 박스.
  renderUnmappedPopupBoxInFrames();
}

// 이름표가 가리면 안 되는 것 — 앱 화면의 버튼과 글자 (frame-body 좌표).
function _readableRects(iframe, k) {
  let els = [];
  try { els = [...iframe.contentDocument.body.querySelectorAll('*')]; } catch (_) { /* 다른 주소의 앱은 안을 못 본다 */ }
  return els
    .filter((el) => el.matches('button, a, input, [role="button"], [tabindex="0"]') || (el.childElementCount === 0 && el.textContent.trim()))
    .map((el) => el.getBoundingClientRect())
    .filter((r) => r.width && r.height)
    .map((r) => ({ x: r.x * k, y: r.y * k, w: r.width * k, h: r.height * k }));
}

// 박스 아래 → 오른쪽 → 위 → 왼쪽 중 버튼·글자를 가장 덜 가리는 자리. 놓은 자리를 돌려준다.
function _placeNameLabel(label, body, box, taken) {
  const GAP = 6;
  const clamp = (v, max) => Math.max(2, Math.min(Math.round(v), max - 2));
  const overlap = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const spot = (maxWidth, at) => {
    label.style.maxWidth = maxWidth == null ? '' : Math.max(0, Math.floor(maxWidth)) + 'px';
    const w = label.offsetWidth, h = label.offsetHeight;
    const { x, y } = at(w, h);
    const rect = { x: clamp(x, body.clientWidth - w), y: clamp(y, body.clientHeight - h), w, h };
    return { ...rect, maxWidth: label.style.maxWidth, cost: [...taken, box].reduce((sum, t) => sum + overlap(rect, t), 0) };
  };
  const right = box.x + box.w + GAP;
  const spots = [
    spot(null, () => ({ x: box.x, y: box.y + box.h + GAP })),
    body.clientWidth - right > 90 ? spot(body.clientWidth - right - 2, () => ({ x: right, y: box.y })) : null,
    spot(null, (w, h) => ({ x: box.x, y: box.y - h - GAP })),
    box.x > 90 ? spot(box.x - GAP - 2, (w) => ({ x: box.x - w - GAP, y: box.y })) : null,
  ].filter(Boolean);
  const best = spots.reduce((a, b) => (b.cost < a.cost ? b : a));
  Object.assign(label.style, { maxWidth: best.maxWidth, left: best.x + 'px', top: best.y + 'px' });
  return best;
}

// M0-1206-D §6-④: 미매핑 카드 [컴포넌트 보기] 가 열린 동안, 해당 카드의 캡처된
//   문서 기준 좌표(bridge 에서 iframe scrollX/Y 를 포함해 기록)를 현재 iframe 의
//   스크롤 · shellFit · stage scale 로 역산해 프레임 안에 빨간 박스를 그린다.
//   iframe 내부에 직접 그릴 수 없으므로 renderNameLabelsInFrames 와 같은 .frame-body
//   좌표계에 absolute 로 얹는다. 스크롤·리사이즈 되면 재배치 (iframeScrollListeners).
const iframeScrollBound = new WeakSet(); // contentWindow — scroll 리스너 설치된 window (reload 로 교체되면 자동 cleanup)
function _popupBoxSelector() { return '.sim-unmapped-popup-box'; }
function _onIframeScrollRefresh() {
  if (state.unmappedCardPopup != null) renderUnmappedPopupBoxInFrames();
}
function _computeFrameScale(appId) {
  const d = state.device[appId];
  const f = state.frame[appId];
  if (!d || !f) return { k: 1, headH: 34 };
  const sf = laneFit(appId);
  const visW = Math.round(f.w * sf);
  const visH = Math.round(f.h * sf);
  const ref = frameRefs[appId];
  const headEl = ref?.section?.querySelector('.frame-head');
  const headH = headEl ? headEl.offsetHeight : 34;
  const bodyW = Math.max(100, visW);
  const bodyH = Math.max(100, visH - headH);
  const k = Math.min(bodyW / d.w, bodyH / d.h);
  return { k, headH };
}
function _ensureIframeScrollListener(appId) {
  const ref = frameRefs[appId];
  if (!ref || !ref.iframe) return;
  try {
    const w = ref.iframe.contentWindow;
    if (!w || iframeScrollBound.has(w)) return;
    w.addEventListener('scroll', _onIframeScrollRefresh, { passive: true });
    iframeScrollBound.add(w);
  } catch (_) { /* cross-origin — skip */ }
}
function renderUnmappedPopupBoxInFrames() {
  const popupId = state.unmappedCardPopup;
  // 기존 박스 전부 제거
  for (const appId of state.appIds) {
    const ref = frameRefs[appId];
    if (!ref) continue;
    const body = ref.section.querySelector('.frame-body');
    if (!body) continue;
    body.querySelectorAll(_popupBoxSelector()).forEach((n) => n.remove());
  }
  if (!popupId) return;
  const card = (state.unmappedCards || []).find((c) => c.id === popupId);
  if (!card || !card.capture) return;
  const cap = card.capture;
  if (!cap.rectDoc || !cap.innerSize) return;
  const appId = card.app;
  if (!state.appIds.includes(appId)) return;
  const ref = frameRefs[appId];
  if (!ref) return;
  const body = ref.section.querySelector('.frame-body');
  if (!body) return;
  _ensureIframeScrollListener(appId);
  const { k, headH } = _computeFrameScale(appId);
  // iframe 내부의 현재 scroll 을 읽어 요소의 현재 iframe-viewport 좌표를 복원.
  let scrollX = 0, scrollY = 0;
  try {
    const w = ref.iframe.contentWindow;
    if (w) {
      scrollX = w.scrollX || w.pageXOffset || 0;
      scrollY = w.scrollY || w.pageYOffset || 0;
    }
  } catch (_) { /* cross-origin — scroll 0 fallback */ }
  const rd = cap.rectDoc;
  const vx = rd.x - scrollX;
  const vy = rd.y - scrollY;
  // frame-body 좌표계 (frame-head 아래): renderNameLabelsInFrames 와 동일 — headH 를
  //   더하지 않는다 (frame-body 가 이미 head 아래 영역).
  const left = Math.round(vx * k);
  const top  = Math.round(vy * k);
  const w    = Math.max(2, Math.round(rd.w * k));
  const ht   = Math.max(2, Math.round(rd.h * k));
  const boxEl = h('div', {
    class: 'sim-unmapped-popup-box',
    'data-testid-unmapped-popup-box': card.id,
    style: {
      position: 'absolute',
      left: left + 'px',
      top: top + 'px',
      width: w + 'px',
      height: ht + 'px',
      border: '2px solid var(--sim-error-border, #D43A2F)',
      outline: '1px dashed rgba(212,58,47,.4)',
      background: 'rgba(212,58,47,.08)',
      borderRadius: '2px',
      boxSizing: 'border-box',
      pointerEvents: 'none',
      zIndex: '50',
    },
  });
  // body 는 position:relative 가 아닐 수 있으니 명시.
  const bodyPos = (body.style.position || getComputedStyle(body).position);
  if (bodyPos === 'static') body.style.position = 'relative';
  body.appendChild(boxEl);
}

// M0-1130-AG: 손잡이 드래그. iframe 이 포인터를 가로채지 않도록 드래그 중엔 .dragging.
function installResizeHandle(appId, handle, section) {
  let start = null;
  // 줄을 바꾸는 배치에서는 테두리를 뺀 폭으로 센다 — 안 빼면 잡을 때마다 조금씩 커진 크기가 기억된다.
  const edge = lanesWrap() ? LANE_EDGE : 0, minW = lanesWrap() ? LANE_MIN_W : 240;
  const onMove = (ev) => {
    if (!start) return;
    const dx = ev.clientX - start.cx;
    const dy = ev.clientY - start.cy;
    const maxW = Math.max(minW, lanesWrap() ? section.parentElement.clientWidth - edge : Math.floor(window.innerWidth - start.left - 4));
    const w = Math.max(minW, Math.min(maxW, start.w + dx));
    const h = Math.max(240, start.h + dy);
    state.frame[appId] = { w, h };
    state.viewport[appId] = { w, h };
    applyFrameSize(appId);
  };
  const onUp = () => {
    if (!start) return;
    start = null;
    section.classList.remove('dragging');
    laneBusy(false);
    laneSizeKeep(appId);
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
    document.body.style.userSelect = '';
  };
  handle.addEventListener('mousedown', (ev) => {
    ev.preventDefault();
    const rect = section.getBoundingClientRect();
    start = { cx: ev.clientX, cy: ev.clientY, w: rect.width - edge, h: rect.height - edge, left: rect.left };
    section.classList.add('dragging');
    laneBusy(true);
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  });
  handle.setAttribute('tabindex', '0');
  handle.addEventListener('keydown', (ev) => {
    if (ev.key !== ' ' && ev.key !== 'Enter') return;
    ev.preventDefault();
    const rect = section.getBoundingClientRect();
    state.frame[appId] = { w: rect.width - edge + 20, h: rect.height - edge + 15 };
    state.viewport[appId] = { ...state.frame[appId] };
    applyFrameSize(appId);
    laneSizeKeep(appId);
  });
}

// 6초가 지나도 안 뜬 칸에 안내 막을 덮는다. 늦게 뜨는 화면도 있으므로 뜰 때까지 계속 보고, 뜨면 막을 걷는다 (M2-1219-AW).
const LANE_WAIT_MS = 6000;
let laneStatusTimer = null;
function armLaneStatusWatcher() {
  clearTimeout(laneStatusTimer);
  const waiting = new Set(state.appIds.filter((id) => frameRefs[id]?.iframe));
  const look = () => {
    let changed = false;
    for (const appId of waiting) {
      let why = null;
      try {
        const doc = frameRefs[appId].iframe.contentDocument;
        const up = doc ? laneUp(doc, state.config.apps.find((a) => a.id === appId)?.ready_when) : bridgedLanes.has(appId);
        if (!up) why = doc ? '렌더 안 됨 (요소 ' + (doc.body?.querySelectorAll('*').length ?? 0) + '개)' : 'iframe 로드 안 됨';
      } catch (e) { why = e.message || String(e); }
      if (!why) waiting.delete(appId);
      const text = why && laneLabel(appId) + ' 연결 대기 — ' + why;
      if ((state.laneStatus[appId] ?? null) !== text) { state.laneStatus[appId] = text; changed = true; }
    }
    if (changed) render();
    if (waiting.size) laneStatusTimer = setTimeout(look, 1000);
  };
  laneStatusTimer = setTimeout(look, LANE_WAIT_MS);
}

// ─────────────────────────── 시작 ─────────────────────────────────────────
window.addEventListener('resize', scheduleCrossLaneSVG, { passive: true });
loadConfig().then(() => {
  // M0-1206-D §6-⑤: config · iframe mount · 초기 render 완료 후 사용자 입력 받기 시작.
  _markShellReady();
  startUpdates();
}).catch((e) => {
  // loadConfig 실패여도 오버레이는 걷어 사용자가 상황을 볼 수 있게 (에러 안내는 root 에).
  console.warn('[shell] loadConfig failed', e);
  _markShellReady();
});
root.focus();
window.__shell_state__ = state;
// M0-1206-E: 테스트/도구 훅 — 외부에서 state 를 조작한 뒤 UI 를 재렌더할 수 있게 노출.
window.__shell_render__ = render;
// M0-1207-P: 승인 패널 진입점 — e2e 에서 상태 주입 후 open/close/confirm 호출용.
window.__shell_open_approval__ = openApprovalPanel;
window.__shell_close_approval__ = closeApprovalPanel;
window.__shell_confirm_approval__ = confirmApproval;
window.__shell_toggle_approval_row__ = toggleApprovalRow;
// M0-1207-R: 미보냄 확인창 진입점.
window.__shell_open_unsent_confirm__ = openUnsentApproveConfirm;
window.__shell_confirm_send_and_approve__ = confirmSendAndApprove;
window.__shell_confirm_skip_and_approve__ = confirmSkipAndApprove;
window.__shell_cancel_unsent_approve__ = cancelUnsentApprove;
