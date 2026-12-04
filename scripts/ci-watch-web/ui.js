// scripts/ci-watch-web/ui.js  M3-1204-B
// Pure JS renderer — no deps — input: /api/state JSON + /api/tui-sse SSE — DOM: textContent only
// M2-1129-G: TUI 디자인 추가(기본) · 3종 디자인 전환 · 버그 3건 수정 · ANSI→HTML 변환
//   - tui(기본): SSE 로 받은 ANSI 프레임을 HTML 로 변환 (renderLayout 출력 그대로)
//   - new(카드형): 기존 카드 디자인 그대로
//   - summary(요약형): 기존 터미널 텍스트 레이아웃 (이름만 변경, 화면 불변)
// M2-1129-I: terminal→tui 기본값 · 진행 수 SSE 동기화 · 아티팩트 폴링 모드 · 서버 버전 불일치 배지
// M3-1204-B: _fetchedAt 10분 초과 시 "갱신 멈춤 N분" 빨강 배지 · _runnerPidMismatch 경고

(function (root) {
  'use strict';

  // ── constants ────────────────────────────────────────────────────────────────
  const STAGES = ['큐', '작업', '리포트', 'PR', 'CI대기', 'CI실행', 'CI결과', '리뷰', '머지'];
  const COLS   = ['queue', 'hub', 'report', 'pr', 'ci_pending', 'ci_running', 'ci_result', 'review', 'merge'];
  const HUBS   = ['m0', 'm1', 'm2', 'm3', 'r0'];
  const SLOW_MIN  = 20;
  const RED_MIN   = 45;
  const DATA_DELAY_MS  = 30_000;
  const SWIPE_EDGE_PX  = 50;
  const SWIPE_DIST_PX  = 60;
  const SWIPE_VERT_MAX = 40;
  const ANIM_MS = 220;
  const DESIGN_CYCLE  = ['tui', 'new', 'summary'];
  const DESIGN_LABELS = { tui: '터미널', new: '새', summary: '요약' };
  const UI_COMPAT = 'M2-1129-I'; // 서버 버전 불일치 감지용

  // ── DOM helpers ──────────────────────────────────────────────────────────────
  function el(tag, props, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (k === 'cls') e.className = v;
      else if (k === 'txt') e.textContent = v;
      else if (k === 'onClick') e.addEventListener('click', v);
      else e.setAttribute(k, v);
    }
    for (const c of kids.flat(Infinity)) {
      if (c == null) continue;
      e.append(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return e;
  }

  // ── state ────────────────────────────────────────────────────────────────────
  let _data = null;
  let _detail = null; // { type: 'hub'|'board'|'timeline'|'ci'|'alerts', key: any }
  let _alertsOpen = false;
  let _lastFetchMs = 0;
  let _designMode = loadDesignMode(); // 'tui' | 'new' | 'summary'
  let _searchOpen = false;
  let _searchResults = null;

  // ── stale interval (M3-1204-B) ────────────────────────────────────────────────
  let _staleInterval = null;

  function ensureStaleInterval(active) {
    if (!active) {
      if (_staleInterval) { clearInterval(_staleInterval); _staleInterval = null; }
      return;
    }
    if (_staleInterval) return;
    _staleInterval = setInterval(() => {
      const badge = document.getElementById('cw-stale-badge');
      if (!badge || !_data?._fetchedAt) return;
      const ageMin = Math.round((Date.now() - new Date(_data._fetchedAt).getTime()) / 60_000);
      if (ageMin > 10) badge.textContent = `갱신 멈춤 ${ageMin}분`;
    }, 30_000);
  }

  // ── TUI SSE state ─────────────────────────────────────────────────────────────
  let _tuiSse = null;
  let _tuiSseWidth = 0;
  let _tuiLastFrameTs = 0;
  let _tuiAgeInterval = null;
  let _sseProgCount = null;    // last pipelineCount from SSE
  let _sseMode = 'connected';  // 'connected' | 'polling'
  let _tuiConnectTimer = null; // 10s timeout before entering polling mode
  let _tuiPollSpinInterval = null;
  let _tuiPollSpinFrame = 0;

  // ── design mode (persisted) ──────────────────────────────────────────────────
  function loadDesignMode() {
    try {
      const v = localStorage.getItem('cw-design');
      if (v === 'terminal') return 'tui'; // M2-1129-I: 옛 'terminal' 값 → 새 터미널(tui)로
      if (DESIGN_CYCLE.includes(v)) return v;
    } catch {}
    return 'tui';
  }
  function saveDesignMode(v) {
    try { localStorage.setItem('cw-design', v); } catch {}
  }
  function toggleDesign() {
    const idx = DESIGN_CYCLE.indexOf(_designMode);
    _designMode = DESIGN_CYCLE[(idx + 1) % DESIGN_CYCLE.length];
    saveDesignMode(_designMode);
    triggerHaptic();
    renderAll(_data);
  }

  // ── haptic feedback (Android vibrate · iOS 18+ switch 우회) ──────────────────
  function triggerHaptic() {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        const ok = navigator.vibrate(10);
        if (ok) return;
      }
    } catch {}
    try {
      const sw = document.getElementById('cw-ios-haptic');
      if (sw && sw.labels && sw.labels.length > 0) {
        sw.labels[0].click();
      }
    } catch {}
  }

  function prefersReducedMotion() {
    try {
      return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch { return false; }
  }

  // ── navigation ───────────────────────────────────────────────────────────────
  function showDetail(type, key) {
    _detail = { type, key };
    triggerHaptic();
    try { history.pushState({ cwDetail: { type, key } }, '', ''); } catch {}
    renderAll(_data);
  }
  function hideDetail(opts) {
    const fromPopstate = !!(opts && opts.fromPopstate);
    if (!_detail) return;
    const panel = document.querySelector('.cw-detail-panel');
    if (panel && !prefersReducedMotion()) {
      panel.classList.add('cw-detail-exiting');
      setTimeout(() => {
        _detail = null;
        renderAll(_data);
      }, ANIM_MS);
    } else {
      _detail = null;
      renderAll(_data);
    }
    if (!fromPopstate) {
      try { history.back(); } catch {}
    }
  }
  function toggleAlerts() {
    _alertsOpen = !_alertsOpen;
    renderAll(_data);
  }

  // ── header ───────────────────────────────────────────────────────────────────
  function renderHeader(d, isMobile) {
    // REQ 2: TUI 모드에서는 SSE가 보내는 pipelineCount 우선 (REST 값보다 최신)
    const restProg  = (d.pipelinePrompts || []).length;
    const prog      = (_designMode === 'tui' && _sseProgCount !== null) ? _sseProgCount : restProg;
    const alertCnt  = (d.runnerAlerts || []).length;
    const mergedCnt = (d.pipelinePrompts || []).filter(p => p.column === 'merge').length;
    // Bug ②: strip leading 'v' — allJson.runner already includes it ("v8.3.7")
    const runnerVer = (d.allJson?.runner || '?').replace(/^v/, '');
    const claimCnt  = d.claimStartedCount ?? null;
    // Bug ③: show mismatch only when claims exceed total pipeline — genuine impossible state
    const mismatch  = claimCnt !== null && claimCnt > restProg;
    const delayed   = _lastFetchMs > 0 && (Date.now() - _lastFetchMs) > DATA_DELAY_MS;
    // REQ 4: 서버/클라이언트 버전 불일치
    const serverMismatch = typeof d.serverUiCompat === 'string' && d.serverUiCompat !== UI_COMPAT;
    // M3-1204-B: state._fetchedAt 나이 경고
    const fetchedAt = d._fetchedAt ? new Date(d._fetchedAt).getTime() : null;
    const fetchedAgeMin = fetchedAt !== null ? Math.round((Date.now() - fetchedAt) / 60_000) : null;
    const staleData = fetchedAgeMin !== null && fetchedAgeMin > 10;

    const hdr = el('header', { cls: 'cw-head' + (delayed ? ' cw-head-delayed' : '') });
    hdr.append(el('span', { cls: 'cw-title', txt: 'ci-watch' }));
    hdr.append(el('span', { cls: 'cw-ver', txt: ` v${d.version || '?'}` }));
    if (!isMobile) hdr.append(el('span', { cls: 'cw-time', txt: d.timeStr || '' }));

    hdr.append(el('span', { cls: 'cw-spin', id: 'cw-spin', txt: '⟳' }));
    hdr.append(el('span', { cls: 'cw-age', id: 'cw-age', txt: ' …' }));

    // M3-1204-B: 나이 경고 배지 (--bad 토큰) · pid 불일치 경고 (--warn 토큰)
    if (staleData) hdr.append(el('span', { cls: 'cw-badge cw-badge-bad', id: 'cw-stale-badge', txt: `갱신 멈춤 ${fetchedAgeMin}분` }));
    if (d._runnerPidMismatch) hdr.append(el('span', { cls: 'cw-badge cw-badge-warn', txt: '러너 재시작' }));
    if (delayed) hdr.append(el('span', { cls: 'cw-badge cw-badge-warn', txt: '데이터 지연' }));
    if (mismatch) hdr.append(el('span', { cls: 'cw-badge cw-badge-dim', txt: '데이터 불일치' }));
    if (serverMismatch) hdr.append(el('span', { cls: 'cw-badge cw-badge-warn', txt: '구서버' }));

    if (isMobile) {
      hdr.append(pill(`진행 ${prog}`, prog > 0 ? 'prog' : 'dim', () => showDetail('board', null), 'cw-prog-pill'));
      hdr.append(pill(`주의 ${alertCnt}`, alertCnt > 0 ? 'bad' : 'dim', () => showDetail('alerts', null)));
      hdr.append(pill(`v${runnerVer}`, 'dim', null));
    } else {
      hdr.append(pill(`●진행 ${prog}`, prog > 0 ? 'prog' : 'dim', null, 'cw-prog-pill'));
      hdr.append(pill(`■주의 ${alertCnt}`, alertCnt > 0 ? 'bad' : 'dim', toggleAlerts));
      hdr.append(pill(`✔머지 ${mergedCnt}`, 'ok', null));
      hdr.append(pill(`v${runnerVer}`, 'dim', null));
    }

    const toggleLabel = `디자인: ${DESIGN_LABELS[_designMode] || _designMode} ▾`;
    const toggleBtn = el('button', {
      cls: 'cw-badge cw-badge-dim cw-design-toggle cw-pressable',
      id: 'cw-design-toggle',
      type: 'button',
      'aria-label': '디자인 전환',
      txt: toggleLabel,
    });
    toggleBtn.addEventListener('click', toggleDesign);
    hdr.append(toggleBtn);

    // 검색 버튼 (M2-1129-K)
    const searchBtn = el('button', {
      cls: 'cw-badge cw-badge-dim cw-search-btn cw-pressable',
      type: 'button',
      'aria-label': '검색',
      txt: '/ 검색',
    });
    searchBtn.addEventListener('click', openSearch);
    hdr.append(searchBtn);

    return hdr;
  }

  function pill(txt, variant, onClick, id) {
    const props = { cls: `cw-badge cw-badge-${variant}`, txt };
    if (id) props.id = id;
    const b = el('span', props);
    if (onClick) {
      b.style.cursor = 'pointer';
      b.classList.add('cw-pressable');
      b.addEventListener('click', onClick);
    }
    return b;
  }

  // ── ANSI → HTML (TUI 디자인용) ───────────────────────────────────────────────
  const _ANSI_COLOR = {
    '1':  'cw-term-bold',
    '2':  'cw-term-dim',
    '31': 'cw-term-red',    '91': 'cw-term-red',
    '32': 'cw-term-green',  '92': 'cw-term-green',
    '33': 'cw-term-yellow', '93': 'cw-term-yellow',
    '34': 'cw-term-blue',   '94': 'cw-term-blue',
    '35': 'cw-term-purple', '95': 'cw-term-purple',
    '36': 'cw-term-cyan',   '96': 'cw-term-cyan',
    '37': 'cw-term-bold',   '97': 'cw-term-bold',
    '90': 'cw-term-dim',
  };
  const _SPINNER_SET   = new Set(['⠋','⠙','⠹','⠸','⠼','⠴','⠦','⠧','⠇','⠏']);
  const _SPINNER_CHARS = ['⠋','⠙','⠹','⠸','⠼','⠴','⠦','⠧','⠇','⠏']; // polling 스피너용 순서 배열

  function _escHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function ansiToHtml(str) {
    let html = '';
    let openSpans = 0;

    function appendText(s) {
      for (const ch of s) {
        if (_SPINNER_SET.has(ch)) {
          html += `<span class="cw-tui-sp">${ch}</span>`;
        } else {
          html += _escHtml(ch);
        }
      }
    }

    const ESC_RE = /\x1b\[([0-9;]*)m/g;
    let last = 0;
    let m;

    while ((m = ESC_RE.exec(str)) !== null) {
      if (m.index > last) appendText(str.slice(last, m.index));

      const codes = m[1] ? m[1].split(';') : ['0'];
      const isReset = m[1] === '' || codes.some(c => {
        const n = parseInt(c, 10);
        return n === 0 || (n >= 20 && n <= 29) || n === 39 || n === 49;
      });

      if (isReset) {
        html += '</span>'.repeat(openSpans);
        openSpans = 0;
      } else {
        const classes = codes.map(c => _ANSI_COLOR[c]).filter(Boolean);
        if (classes.length > 0) {
          html += `<span class="${classes.join(' ')}">`;
          openSpans++;
        }
      }

      last = m.index + m[0].length;
    }

    if (last < str.length) appendText(str.slice(last));
    html += '</span>'.repeat(openSpans);
    return html;
  }

  // ── TUI SSE management ────────────────────────────────────────────────────────
  function tuiWidth() {
    if (window.innerWidth < 600) {
      return Math.max(40, Math.min(65, Math.floor(window.innerWidth / 7)));
    }
    return 120;
  }

  function ensureTuiSse() {
    if (_sseMode === 'polling') return;
    const w = tuiWidth();
    if (_tuiSse && _tuiSseWidth === w) return;
    disconnectTuiSse();
    _tuiSseWidth = w;
    _tuiSse = new EventSource(`/api/tui-sse?w=${w}`);

    // 10s 내 프레임 미수신 → 폴링 모드로 전환 (아티팩트 환경 등 SSE 불가 시)
    _tuiConnectTimer = setTimeout(() => {
      if (!_tuiLastFrameTs) _enterPollingMode();
    }, 10_000);

    _tuiSse.addEventListener('message', (e) => {
      try {
        const { lines, ts, pipelineCount } = JSON.parse(e.data);
        _tuiLastFrameTs = ts || Date.now();
        // 최초 프레임 도착 → 연결 타임아웃 취소
        if (_tuiConnectTimer) { clearTimeout(_tuiConnectTimer); _tuiConnectTimer = null; }
        // REQ 2: SSE pipelineCount 로 진행 수 pill 즉시 업데이트
        if (typeof pipelineCount === 'number') {
          _sseProgCount = pipelineCount;
          const pillEl = document.getElementById('cw-prog-pill');
          if (pillEl) {
            const isMob = window.innerWidth < 900;
            pillEl.textContent = isMob ? `진행 ${_sseProgCount}` : `●진행 ${_sseProgCount}`;
            pillEl.className = `cw-badge cw-badge-${_sseProgCount > 0 ? 'prog' : 'dim'}`;
          }
        }
        const pre = document.getElementById('cw-tui-pre');
        if (!pre) return;
        pre.innerHTML = lines.map(line => ansiToHtml(line)).join('\n');
      } catch {}
    });

    _tuiSse.addEventListener('spin', (e) => {
      try {
        const { c } = JSON.parse(e.data);
        const spinEls = document.querySelectorAll('.cw-tui-sp');
        for (const s of spinEls) s.textContent = c;
      } catch {}
    });

    // SSE 연결 실패(차단·오류) → 폴링 모드 전환
    _tuiSse.onerror = () => { _enterPollingMode(); };
  }

  function disconnectTuiSse() {
    if (_tuiConnectTimer) { clearTimeout(_tuiConnectTimer); _tuiConnectTimer = null; }
    if (_tuiSse) {
      _tuiSse.onerror = null; // prevent _enterPollingMode re-call on explicit close
      _tuiSse.close();
      _tuiSse = null;
    }
    _tuiSseWidth = 0;
  }

  function ensureTuiAgeInterval() {
    if (_tuiAgeInterval) return;
    _tuiAgeInterval = setInterval(() => {
      if (_designMode !== 'tui') { stopTuiAgeInterval(); return; }
      const ageEl = document.getElementById('cw-tui-age');
      if (!ageEl) return;
      if (_sseMode === 'polling') {
        if (!_lastFetchMs) return;
        ageEl.textContent = `${Math.round((Date.now() - _lastFetchMs) / 1000)}초 전`;
      } else {
        if (!_tuiLastFrameTs) return;
        ageEl.textContent = `${Math.round((Date.now() - _tuiLastFrameTs) / 1000)}초 전`;
      }
    }, 1000);
  }

  function stopTuiAgeInterval() {
    if (_tuiAgeInterval) { clearInterval(_tuiAgeInterval); _tuiAgeInterval = null; }
  }

  // ── 폴링 모드 (SSE 불가 시 — 아티팩트 환경 등) ──────────────────────────────
  function _enterPollingMode() {
    if (_sseMode === 'polling') return;
    _sseMode = 'polling';
    disconnectTuiSse();
    renderAll(_data); // DOM 재빌드 (ageBar 폴링 모드 표시 + tuiFrames 렌더)
  }

  function renderFromTuiFrames() {
    const pre = document.getElementById('cw-tui-pre');
    if (!pre) return;
    const frames = (_data && _data.tuiFrames)
      ? (tuiWidth() < 100 ? _data.tuiFrames.phone : _data.tuiFrames.desktop)
      : null;
    if (frames && frames.length > 0) {
      pre.innerHTML = frames.map(line => ansiToHtml(line)).join('\n');
    } else {
      pre.textContent = '—';
    }
  }

  function startTuiPollSpinner() {
    stopTuiPollSpinner();
    _tuiPollSpinInterval = setInterval(() => {
      _tuiPollSpinFrame = (_tuiPollSpinFrame + 1) % _SPINNER_CHARS.length;
      const c = _SPINNER_CHARS[_tuiPollSpinFrame];
      const spinEls = document.querySelectorAll('.cw-tui-sp');
      for (const s of spinEls) s.textContent = c;
    }, 200);
  }

  function stopTuiPollSpinner() {
    if (_tuiPollSpinInterval) { clearInterval(_tuiPollSpinInterval); _tuiPollSpinInterval = null; }
  }

  // ── TUI design — SSE frame + ANSI→HTML ───────────────────────────────────────
  function renderTUI(isMobile) {
    const d = _data || {};
    const wrap = el('div', { cls: 'cw-tui-root' });
    wrap.append(renderHeader(d, isMobile));

    const ageBar = el('div', { cls: 'cw-tui-agebar' });
    if (_sseMode === 'polling') {
      ageBar.append(el('span', { cls: 'cw-dim', txt: '마지막 갱신 (스냅샷  ' }));
      const snapSec = _lastFetchMs ? Math.round((Date.now() - _lastFetchMs) / 1000) : 0;
      ageBar.append(el('span', { cls: 'cw-tui-age', id: 'cw-tui-age', txt: `${snapSec}초 전` }));
      ageBar.append(el('span', { cls: 'cw-dim', txt: ')' }));
      ageBar.append(el('span', { cls: 'cw-badge cw-badge-dim', txt: '폴링 모드' }));
    } else {
      ageBar.append(el('span', { cls: 'cw-dim', txt: '마지막 갱신  ' }));
      const ageTxt = _tuiLastFrameTs
        ? `${Math.round((Date.now() - _tuiLastFrameTs) / 1000)}초 전`
        : '—';
      ageBar.append(el('span', { cls: 'cw-tui-age', id: 'cw-tui-age', txt: ageTxt }));
    }
    wrap.append(ageBar);

    const pre = el('pre', { cls: 'cw-tui-pre', id: 'cw-tui-pre' });
    pre.textContent = '로딩 중…';
    wrap.append(pre);
    return wrap;
  }

  // ── alerts panel (desktop expandable) ────────────────────────────────────────
  function renderAlertPanel(d) {
    if (!_alertsOpen) return null;
    const alerts = d.runnerAlerts || [];
    const panel = el('div', { cls: 'cw-alerts-panel' });
    if (!alerts.length) {
      panel.append(el('div', { cls: 'cw-dim', txt: '주의 없음' }));
      return panel;
    }
    for (const a of alerts) {
      panel.append(el('div', { cls: 'cw-alert-row', txt: `⚠ ${a.msg || String(a)}` }));
    }
    return panel;
  }

  // ── hub cards (desktop) ───────────────────────────────────────────────────────
  function renderHubCards(d) {
    const hubs   = d.allJson?.hubs || {};
    const limits  = d.queueLimits || {};
    const prompts = d.pipelinePrompts || [];

    const grid = el('div', { cls: 'cw-hub-cards' });
    for (const hub of HUBS) {
      const info  = hubs[hub] || {};
      const curId = info.current || null;
      const model = info.model  || null;
      const card  = curId ? prompts.find(p => p.id === curId) : null;
      const title = card?.title || null;
      const isActive = !!curId;

      let elapsedMin = null;
      if (isActive && info.started_at) {
        elapsedMin = Math.round((Date.now() - new Date(info.started_at).getTime()) / 60_000);
      }
      const limitMin = curId ? (limits[curId] || 60) : 60;
      const progress = elapsedMin !== null ? Math.min(100, (elapsedMin / limitMin) * 100) : 0;
      const isOver = elapsedMin !== null && elapsedMin > limitMin;

      const hubCard = el('div', { cls: `cw-hub-card${isActive ? ' cw-hub-card-active' : ''}` });

      const topRow = el('div', { cls: 'cw-hub-card-top' });
      topRow.append(el('span', { cls: 'cw-hub-name', txt: hub }));
      if (model) topRow.append(el('span', { cls: 'cw-hub-model', txt: model }));
      if (isActive) topRow.append(el('span', { cls: 'cw-hub-spinner', txt: '⟳' }));
      hubCard.append(topRow);

      if (isActive && curId) {
        hubCard.append(el('div', { cls: 'cw-hub-id', txt: curId }));
        if (title) hubCard.append(el('div', { cls: 'cw-hub-title', txt: title }));
        const barWrap = el('div', { cls: 'cw-hub-bar-wrap' });
        const barFill = el('div', { cls: `cw-hub-bar-fill${isOver ? ' cw-hub-bar-over' : ''}` });
        barFill.style.width = `${progress}%`;
        barWrap.append(barFill);
        hubCard.append(barWrap);
        hubCard.append(el('div', {
          cls: `cw-hub-progress${isOver ? ' cw-hub-over' : ''}`,
          txt: `${elapsedMin}분 / ${limitMin}분`,
        }));
      } else {
        hubCard.append(el('div', { cls: 'cw-hub-idle', txt: '쉼' }));
        const lastAct = info.last_activity || null;
        if (lastAct) {
          hubCard.append(el('div', { cls: 'cw-hub-last', txt: `마지막 ${formatAgo(lastAct)}` }));
        }
      }
      grid.append(hubCard);
    }
    return grid;
  }

  // ── 9-stage board ─────────────────────────────────────────────────────────────
  function renderBoard(d) {
    const prompts = (d.pipelinePrompts || []).filter(p => p.column !== 'queue');
    const wrap = el('div', { cls: 'cw-board-wrap' });
    const board = el('div', { cls: 'cw-board' });

    for (let i = 0; i < STAGES.length; i++) {
      const colKey = COLS[i];
      const col = el('div', { cls: 'cw-board-col' });
      col.append(el('div', { cls: 'cw-board-col-head', txt: `${STAGES[i]}` }));

      const cards = prompts.filter(p => p.column === colKey);
      if (!cards.length) col.append(el('div', { cls: 'cw-board-empty', txt: '—' }));
      for (const p of cards) {
        const age = p.ageMin ?? 0;
        const level = age > RED_MIN ? 'red' : age > SLOW_MIN ? 'yellow' : 'green';
        const cardEl = el('div', { cls: `cw-board-card cw-board-card-${level}` });
        cardEl.append(el('div', { cls: 'cw-board-card-id', txt: p.id || '' }));
        if (p.title) cardEl.append(el('div', { cls: 'cw-board-card-title', txt: p.title }));
        cardEl.append(el('div', { cls: 'cw-board-card-age', txt: `${age}분` }));
        const link = extractLink(p);
        if (link) {
          cardEl.style.cursor = 'pointer';
          cardEl.classList.add('cw-pressable');
          cardEl.addEventListener('click', () => window.open(link, '_blank'));
        }
        col.append(cardEl);
      }
      board.append(col);
    }
    wrap.append(board);
    return wrap;
  }

  function extractLink(p) {
    const prUrl = p.extra?.pr?.url;
    if (prUrl && prUrl.startsWith('https://')) return prUrl;
    return null;
  }

  // ── today timeline ────────────────────────────────────────────────────────────
  function renderTimeline(d) {
    const timeline = d.todayTimeline || {};
    const section = el('div', { cls: 'cw-section' });
    section.append(el('div', { cls: 'cw-section-head', txt: '오늘 타임라인' }));

    const nowMs = Date.now();
    const wibNow = new Date(nowMs + 7 * 3600_000);
    const startOfDayMs = new Date(Date.UTC(
      wibNow.getUTCFullYear(), wibNow.getUTCMonth(), wibNow.getUTCDate()
    )).getTime() - 7 * 3600_000;
    const endOfDayMs = startOfDayMs + 24 * 3600_000;
    const spanMs = endOfDayMs - startOfDayMs;

    const grid = el('div', { cls: 'cw-tl-grid' });
    for (const hub of HUBS) {
      const row = el('div', { cls: 'cw-tl-row' });
      row.append(el('span', { cls: 'cw-tl-hub', txt: hub }));
      const bar = el('div', { cls: 'cw-tl-bar' });

      const segs = timeline[hub] || [];
      for (const seg of segs) {
        const left  = Math.max(0, (seg.startMs - startOfDayMs) / spanMs * 100);
        const right = Math.min(100, ((seg.endMs || nowMs) - startOfDayMs) / spanMs * 100);
        const width = Math.max(0.3, right - left);
        const type = segType(seg, d, hub);
        const segEl = el('div', { cls: `cw-tl-seg cw-tl-seg-${type}` });
        segEl.style.left = `${left}%`;
        segEl.style.width = `${width}%`;
        segEl.title = seg.id;
        bar.append(segEl);
      }
      row.append(bar);
      grid.append(row);
    }

    const legend = el('div', { cls: 'cw-tl-legend' });
    for (const [t, lbl] of [['coding', '코딩'], ['review', '리뷰(R0)'], ['diag', '진단'], ['fail', '실패']]) {
      legend.append(el('span', { cls: `cw-tl-seg cw-tl-seg-${t} cw-tl-legend-chip` }));
      legend.append(el('span', { cls: 'cw-dim', txt: ` ${lbl}  ` }));
    }
    section.append(grid);
    section.append(legend);
    return section;
  }

  function segType(seg, d, hub) {
    if (hub === 'r0') return 'review';
    const p = (d.pipelinePrompts || []).find(x => x.id === seg.id);
    const title = p?.title || seg.id || '';
    if (title.includes('진단')) return 'diag';
    if (!seg.endMs) return 'coding';
    return 'coding';
  }

  // ── CI machines ───────────────────────────────────────────────────────────────
  function renderCIMachines(d) {
    const runState   = d.runState || {};
    const ciRunners  = d.allJson?.ci_runners || [];
    const todayStats = d.todayMachineStats || {};

    const section = el('div', { cls: 'cw-section' });
    section.append(el('div', { cls: 'cw-section-head', txt: 'CI 기계' }));
    const grid = el('div', { cls: 'cw-ci-grid' });

    const machines = [
      { id: 'mbp', label: 'MacBook' },
      { id: 'imac', label: 'iMac' },
      { id: 'cloud', label: '클라우드' },
    ];
    const pools = [
      { repo: 'storeport', role: 'heavy', label: 'SP-H' },
      { repo: 'storeport', role: 'light', label: 'SP-L' },
      { repo: 'fork',      role: 'heavy', label: 'FK-H' },
      { repo: 'fork',      role: 'light', label: 'FK-L' },
    ];

    for (const mac of machines) {
      const col = el('div', { cls: 'cw-ci-col' });
      col.append(el('div', { cls: 'cw-ci-col-head', txt: mac.label }));

      const slots = el('div', { cls: 'cw-ci-slots' });
      for (const pool of pools) {
        const slot = el('div', { cls: 'cw-ci-slot' });
        const jobLabel = findRunningJob(mac.id, pool.repo, pool.role, runState, ciRunners);
        if (jobLabel) {
          slot.classList.add('cw-ci-slot-busy');
          slot.append(el('span', { cls: 'cw-ci-slot-name', txt: pool.label }));
          slot.append(el('span', { cls: 'cw-ci-job', txt: jobLabel }));
        } else {
          slot.classList.add('cw-ci-slot-idle');
          slot.append(el('span', { txt: pool.label }));
        }
        slots.append(slot);
      }
      col.append(slots);

      const jobs = mac.id === 'cloud'
        ? (d.cloudData?.realCount || 0)
        : (todayStats[mac.id]?.jobs || 0);
      col.append(el('div', { cls: 'cw-ci-today', txt: `오늘 ${jobs}잡` }));
      col.append(renderTokens(d, mac.id));
      grid.append(col);
    }
    section.append(grid);
    return section;
  }

  function findRunningJob(machineId, repo, role, runState, ciRunners) {
    const pool = role === 'heavy' ? runState.heavy : runState.light;
    const inProg = pool?.inProgress || [];
    for (const j of inProg) {
      const rName = (j.runner || '').toLowerCase();
      const rRepo = rName.includes('fork') ? 'fork' : 'storeport';
      const rKind = rName.includes('imac') || rName.includes('ci-box') ? 'imac'
                  : rName.includes('macbook') || rName.includes('mbp') ? 'mbp' : 'cloud';
      if (rKind === machineId && rRepo === repo) return j.prompt_id || j.pr || '⠹';
    }
    if (machineId === 'cloud') {
      const cloudJ = inProg.find(j => {
        const rName = (j.runner || '').toLowerCase();
        const rKind = rName.includes('imac') || rName.includes('ci-box') ? 'imac'
                    : rName.includes('macbook') || rName.includes('mbp') ? 'mbp' : 'cloud';
        const rRepo = rName.includes('fork') ? 'fork' : 'storeport';
        return rKind === 'cloud' && rRepo === repo;
      });
      if (cloudJ) return cloudJ.prompt_id || cloudJ.pr || '⠹';
    }
    return null;
  }

  function renderTokens(d, machineId) {
    const tokens = d.allJson?.status?.tokens;
    if (!tokens) return el('div', { cls: 'cw-ci-tokens cw-dim', txt: '[계량기 설치 대기]' });
    const total = Object.values(tokens).reduce((s, v) => s + (v || 0), 0);
    return el('div', { cls: 'cw-ci-tokens', txt: `토큰 ${formatNum(total)}` });
  }

  // ── phone mini hub row ────────────────────────────────────────────────────────
  function renderHubMini(d) {
    const hubs   = d.allJson?.hubs || {};
    const limits  = d.queueLimits || {};
    const prompts = d.pipelinePrompts || [];

    const row = el('div', { cls: 'cw-hub-mini' });
    for (const hub of HUBS) {
      const info  = hubs[hub] || {};
      const curId = info.current || null;
      const isActive = !!curId;
      const card = curId ? prompts.find(p => p.id === curId) : null;
      const stageIdx = card ? COLS.indexOf(card.column) : -1;

      let elapsedMin = null;
      if (isActive && info.started_at) {
        elapsedMin = Math.round((Date.now() - new Date(info.started_at).getTime()) / 60_000);
      }
      const limitMin = curId ? (limits[curId] || 60) : 60;
      const progress = elapsedMin !== null ? Math.min(100, (elapsedMin / limitMin) * 100) : 0;

      const item = el('div', {
        cls: `cw-hub-mini-item cw-pressable${isActive ? ' cw-hub-mini-active' : ''}`,
        onClick: () => showDetail('hub', hub),
      });
      item.append(el('div', { cls: 'cw-hub-mini-name', txt: hub }));
      if (isActive) {
        item.append(el('span', { cls: 'cw-hub-mini-spin', txt: '⟳' }));
        item.append(el('div', { cls: 'cw-hub-mini-stage', txt: stageIdx >= 0 ? STAGES[stageIdx] : '?' }));
        const barWrap = el('div', { cls: 'cw-hub-mini-bar' });
        const fill = el('div', { cls: 'cw-hub-mini-fill' });
        fill.style.width = `${progress}%`;
        barWrap.append(fill);
        item.append(barWrap);
      } else {
        item.append(el('div', { cls: 'cw-dim', txt: '쉼' }));
      }
      row.append(item);
    }
    return row;
  }

  // ── phone board mini ──────────────────────────────────────────────────────────
  function renderBoardMini(d) {
    const prompts = (d.pipelinePrompts || []).filter(p => p.column !== 'queue');
    const row = el('div', { cls: 'cw-board-mini cw-pressable', onClick: () => showDetail('board', null) });
    for (let i = 0; i < STAGES.length; i++) {
      const cnt = prompts.filter(p => p.column === COLS[i]).length;
      const cell = el('div', { cls: `cw-board-mini-cell${cnt > 0 ? ' cw-board-mini-active' : ''}` });
      cell.append(el('div', { cls: 'cw-board-mini-stage', txt: STAGES[i] }));
      cell.append(el('div', { cls: 'cw-board-mini-cnt', txt: String(cnt) }));
      row.append(cell);
    }
    return row;
  }

  // ── phone timeline mini ───────────────────────────────────────────────────────
  function renderTimelineMini(d) {
    const timeline = d.todayTimeline || {};
    const nowMs = Date.now();
    const wibNow = new Date(nowMs + 7 * 3600_000);
    const startOfDayMs = new Date(Date.UTC(
      wibNow.getUTCFullYear(), wibNow.getUTCMonth(), wibNow.getUTCDate()
    )).getTime() - 7 * 3600_000;
    const spanMs = Date.now() - startOfDayMs || 1;

    const wrap = el('div', { cls: 'cw-tl-mini cw-pressable', onClick: () => showDetail('timeline', null) });
    for (const hub of HUBS) {
      const row = el('div', { cls: 'cw-tl-mini-row' });
      row.append(el('span', { cls: 'cw-tl-mini-hub', txt: hub }));
      const bar = el('div', { cls: 'cw-tl-mini-bar' });
      for (const seg of (timeline[hub] || [])) {
        const left  = Math.max(0, (seg.startMs - startOfDayMs) / spanMs * 100);
        const right = Math.min(100, ((seg.endMs || nowMs) - startOfDayMs) / spanMs * 100);
        const width = Math.max(1, right - left);
        const type = seg.endMs ? 'done' : 'active';
        const s = el('div', { cls: `cw-tl-mini-seg cw-tl-mini-seg-${type}` });
        s.style.left = `${left}%`;
        s.style.width = `${width}%`;
        bar.append(s);
      }
      row.append(bar);
      wrap.append(row);
    }
    return wrap;
  }

  // ── phone CI mini ─────────────────────────────────────────────────────────────
  function renderCIMini(d) {
    const runState   = d.runState || {};
    const ciRunners  = d.allJson?.ci_runners || [];
    const todayStats = d.todayMachineStats || {};

    const wrap = el('div', { cls: 'cw-ci-mini cw-pressable', onClick: () => showDetail('ci', null) });
    for (const { id, label } of [
      { id: 'mbp', label: 'MBP' },
      { id: 'imac', label: 'iMac' },
      { id: 'cloud', label: 'Cloud' },
    ]) {
      const col = el('div', { cls: 'cw-ci-mini-col' });
      col.append(el('div', { cls: 'cw-ci-mini-label', txt: label }));
      const chips = el('div', { cls: 'cw-ci-mini-chips' });
      for (const { repo, role } of [
        { repo: 'storeport', role: 'heavy' },
        { repo: 'storeport', role: 'light' },
        { repo: 'fork',      role: 'heavy' },
        { repo: 'fork',      role: 'light' },
      ]) {
        const busy = !!findRunningJob(id, repo, role, runState, ciRunners);
        chips.append(el('span', { cls: `cw-ci-chip${busy ? ' cw-ci-chip-busy' : ''}` }));
      }
      col.append(chips);
      const jobs = id === 'cloud' ? (d.cloudData?.realCount || 0) : (todayStats[id]?.jobs || 0);
      col.append(el('div', { cls: 'cw-ci-mini-cnt', txt: `${jobs}잡` }));
      wrap.append(col);
    }
    return wrap;
  }

  // ── detail panels (phone) ────────────────────────────────────────────────────
  function renderDetailPanel(d, detail) {
    const panel = el('div', { cls: 'cw-detail-panel cw-detail-entering' });

    const backBtn = el('button', {
      cls: 'cw-ios-back cw-pressable',
      id: 'cw-back-btn',
      type: 'button',
      'aria-label': '뒤로',
    });
    backBtn.append(el('span', { cls: 'cw-ios-back-chev', txt: '‹' }));
    backBtn.append(el('span', { cls: 'cw-ios-back-label', txt: ' 전체' }));
    backBtn.addEventListener('click', () => hideDetail());
    panel.append(backBtn);

    if (detail.type === 'hub') {
      panel.append(renderHubDetail(d, detail.key));
    } else if (detail.type === 'board') {
      panel.append(renderBoardDetail(d));
    } else if (detail.type === 'timeline') {
      panel.append(renderTimelineDetail(d));
    } else if (detail.type === 'ci') {
      panel.append(renderCIDetail(d));
    } else if (detail.type === 'alerts') {
      panel.append(renderAlertsDetail(d));
    }
    return panel;
  }

  function renderHubDetail(d, hub) {
    const info    = d.allJson?.hubs?.[hub] || {};
    const curId   = info.current || null;
    const prompts = d.pipelinePrompts || [];
    const limits  = d.queueLimits || {};
    const card    = curId ? prompts.find(p => p.id === curId) : null;

    const wrap = el('div', { cls: 'cw-detail-section' });
    wrap.append(el('h2', { cls: 'cw-detail-head', txt: `${hub} 상세` }));

    if (curId) {
      wrap.append(el('div', { cls: 'cw-detail-id', txt: curId }));
      if (card?.title) wrap.append(el('div', { cls: 'cw-detail-title', txt: card.title }));
      if (card) {
        const si = COLS.indexOf(card.column);
        const stripRow = el('div', { cls: 'cw-stage-strip' });
        STAGES.forEach((s, i) => {
          const dot = el('span', {
            cls: `cw-stage-dot ${i < si ? 'done' : i === si ? 'cur' : 'todo'}`,
            txt: i < si ? '●' : i === si ? '◐' : '○',
          });
          stripRow.append(dot);
          stripRow.append(el('span', { cls: 'cw-dim', txt: s }));
          if (i < STAGES.length - 1) stripRow.append(document.createTextNode(' '));
        });
        wrap.append(stripRow);
      }
      if (info.started_at) {
        const elMin = Math.round((Date.now() - new Date(info.started_at).getTime()) / 60_000);
        const lim = limits[curId] || 60;
        wrap.append(el('div', { cls: 'cw-detail-time', txt: `경과 ${elMin}분 / 상한 ${lim}분` }));
      }
      const link = card ? extractLink(card) : null;
      if (link) {
        const a = el('a', { cls: 'cw-detail-link', href: link, txt: 'PR 보기' });
        a.target = '_blank';
        wrap.append(a);
      }
      if (info.model) wrap.append(el('div', { cls: 'cw-dim', txt: `모델: ${info.model}` }));
    } else {
      wrap.append(el('div', { cls: 'cw-dim', txt: '현재 작업 없음 (쉼)' }));
      if (info.last_activity) {
        wrap.append(el('div', { cls: 'cw-dim', txt: `마지막 활동: ${formatAgo(info.last_activity)}` }));
      }
    }

    const timeline = d.todayTimeline?.[hub] || [];
    if (timeline.length) {
      wrap.append(el('h3', { cls: 'cw-detail-subhead', txt: '오늘 한 일' }));
      for (const seg of timeline) {
        const dur = seg.endMs
          ? `${Math.round((seg.endMs - seg.startMs) / 60_000)}분`
          : '진행 중';
        wrap.append(el('div', { cls: 'cw-detail-item', txt: `${seg.id}  ${dur}` }));
      }
    }
    return wrap;
  }

  function renderBoardDetail(d) {
    const prompts = (d.pipelinePrompts || []).filter(p => p.column !== 'queue');
    const wrap = el('div', { cls: 'cw-detail-section' });
    wrap.append(el('h2', { cls: 'cw-detail-head', txt: '진행 카드 목록' }));
    if (!prompts.length) {
      wrap.append(el('div', { cls: 'cw-dim', txt: '진행 중 없음' }));
      return wrap;
    }
    for (const p of prompts) {
      const item = el('div', {
        cls: 'cw-detail-item cw-detail-item-tappable cw-pressable',
        onClick: () => showDetail('hub', p.hub),
      });
      item.append(el('span', { cls: 'cw-detail-id', txt: p.id }));
      item.append(el('span', { cls: 'cw-dim', txt: ` · ${STAGES[COLS.indexOf(p.column)] || p.column} · ${p.ageMin ?? '?'}분` }));
      if (p.title) item.append(el('div', { cls: 'cw-detail-title', txt: p.title }));
      wrap.append(item);
    }
    return wrap;
  }

  function renderTimelineDetail(d) {
    const timeline = d.todayTimeline || {};
    const wrap = el('div', { cls: 'cw-detail-section' });
    wrap.append(el('h2', { cls: 'cw-detail-head', txt: '오늘 프롬프트 시간순' }));
    const all = [];
    for (const [hub, segs] of Object.entries(timeline)) {
      for (const seg of segs) all.push({ hub, ...seg });
    }
    all.sort((a, b) => a.startMs - b.startMs);
    if (!all.length) {
      wrap.append(el('div', { cls: 'cw-dim', txt: '오늘 기록 없음' }));
      return wrap;
    }
    for (const seg of all) {
      const startStr = new Date(seg.startMs + 7 * 3600_000).toISOString().slice(11, 16);
      const result = seg.endMs ? `✔ ${Math.round((seg.endMs - seg.startMs) / 60_000)}분` : '진행 중';
      wrap.append(el('div', { cls: 'cw-detail-item', txt: `${startStr} · ${seg.hub} · ${seg.id} · ${result}` }));
    }
    return wrap;
  }

  function renderCIDetail(d) {
    const runState = d.runState || {};
    const wrap = el('div', { cls: 'cw-detail-section' });
    wrap.append(el('h2', { cls: 'cw-detail-head', txt: 'CI 기계·풀별' }));
    for (const { pool, label } of [
      { pool: 'heavy', label: '헤비 풀' },
      { pool: 'light', label: '라이트 풀' },
    ]) {
      const inProg = runState[pool]?.inProgress || [];
      const queued = runState[pool]?.queued || [];
      wrap.append(el('div', { cls: 'cw-detail-subhead', txt: `${label} · 진행 ${inProg.length} 대기 ${queued.length}` }));
      for (const j of inProg) {
        const runtime = j.running_min != null ? `${j.running_min}분` : '';
        wrap.append(el('div', {
          cls: 'cw-detail-item',
          txt: `⠹ ${j.prompt_id || j.pr || ''} ${j.runner || ''} ${runtime}`,
        }));
      }
    }
    return wrap;
  }

  function renderAlertsDetail(d) {
    const alerts = d.runnerAlerts || [];
    const wrap = el('div', { cls: 'cw-detail-section' });
    wrap.append(el('h2', { cls: 'cw-detail-head', txt: `주의 (${alerts.length})` }));
    if (!alerts.length) {
      wrap.append(el('div', { cls: 'cw-dim', txt: '없음' }));
      return wrap;
    }
    for (const a of alerts) {
      wrap.append(el('div', { cls: 'cw-alert-row', txt: `⚠ ${a.msg || String(a)}` }));
    }
    return wrap;
  }

  // ── 요약 디자인 — 고정폭 글꼴 텍스트 레이아웃 (기존 터미널 디자인 · 화면 불변) ─
  function renderTerminal(d, isMobile) {
    const wrap = el('div', { cls: 'cw-terminal' });
    wrap.append(renderHeader(d, isMobile));
    if (isMobile && _detail) {
      wrap.append(renderDetailPanel(d, _detail));
      return wrap;
    }
    const pre = el('pre', { cls: 'cw-term-pre' });
    pre.append(termHeaderLine(d));
    pre.append(termHubsBlock(d));
    pre.append(termBoardBlock(d));
    pre.append(termTimelineBlock(d));
    pre.append(termCIBlock(d));
    if ((d.runnerAlerts || []).length) pre.append(termAlertsBlock(d));
    wrap.append(pre);
    return wrap;
  }

  function termSpan(cls, txt) {
    const s = document.createElement('span');
    s.className = cls;
    s.textContent = txt;
    return s;
  }
  function termText(txt) { return document.createTextNode(txt); }
  function termLine(...parts) {
    const frag = document.createDocumentFragment();
    for (const p of parts) frag.append(typeof p === 'string' ? termText(p) : p);
    frag.append(termText('\n'));
    return frag;
  }
  function pad(s, n, right = false) {
    s = String(s);
    if (s.length >= n) return s.slice(0, n);
    return right ? s + ' '.repeat(n - s.length) : ' '.repeat(n - s.length) + s;
  }

  function termHeaderLine(d) {
    // Bug ①②: same fixes as renderHeader
    const prog      = (d.pipelinePrompts || []).length;
    const alertCnt  = (d.runnerAlerts || []).length;
    const runnerVer = (d.allJson?.runner || '?').replace(/^v/, '');
    const mergedCnt = (d.pipelinePrompts || []).filter(p => p.column === 'merge').length;
    // M3-1204-B: 나이 경고 (--bad → cw-term-red)
    const fetchedAt = d._fetchedAt ? new Date(d._fetchedAt).getTime() : null;
    const fetchedAgeMin = fetchedAt !== null ? Math.round((Date.now() - fetchedAt) / 60_000) : null;
    const staleData = fetchedAgeMin !== null && fetchedAgeMin > 10;
    const frag = document.createDocumentFragment();
    frag.append(termLine(
      termSpan('cw-term-bold', `ci-watch v${d.version || '?'}`), '   ',
      termSpan('cw-term-cyan', `●진행 ${prog}`), '  ',
      termSpan(alertCnt > 0 ? 'cw-term-red' : 'cw-term-dim', `■주의 ${alertCnt}`), '  ',
      termSpan('cw-term-green', `✔머지 ${mergedCnt}`), '  ',
      termSpan('cw-term-dim', `v${runnerVer}`),
    ));
    if (staleData) frag.append(termLine(termSpan('cw-term-red', `⚠ 갱신 멈춤 ${fetchedAgeMin}분`)));
    if (d._runnerPidMismatch) frag.append(termLine(termSpan('cw-term-yellow', `⚠ 러너 재시작`)));
    return frag;
  }

  function termHubsBlock(d) {
    const frag = document.createDocumentFragment();
    frag.append(termLine(termSpan('cw-term-dim', '── 허브 ──────────────────────────────────────────')));
    const hubs    = d.allJson?.hubs || {};
    const limits  = d.queueLimits || {};
    const prompts = d.pipelinePrompts || [];
    for (const hub of HUBS) {
      const info  = hubs[hub] || {};
      const curId = info.current || null;
      const card  = curId ? prompts.find(p => p.id === curId) : null;
      const name  = termSpan('cw-term-bold', pad(hub, 3, true));
      if (!curId) {
        frag.append(termLine(name, ' ', termSpan('cw-term-green', '쉼')));
        continue;
      }
      const stageIdx = card ? COLS.indexOf(card.column) : -1;
      const strip    = termSpan('cw-term-cyan', stageIdx >= 0 ? stageStripText(stageIdx) : '○○○○○○○○○');
      const idStr    = termSpan('cw-term-cyan', pad(curId, 18, true));
      let elMin = null;
      if (info.started_at) elMin = Math.round((Date.now() - new Date(info.started_at).getTime()) / 60_000);
      const lim  = curId ? (limits[curId] || 60) : 60;
      const over = elMin !== null && elMin > lim;
      const time = termSpan(over ? 'cw-term-yellow' : 'cw-term-dim', `${elMin ?? '?'}/${lim}분`);
      frag.append(termLine(name, ' ', strip, ' ', idStr, ' ', time));
    }
    return frag;
  }
  function stageStripText(idx) {
    let out = '';
    for (let i = 0; i < 9; i++) out += (i < idx ? '●' : i === idx ? '◐' : '○');
    return out;
  }

  function termBoardBlock(d) {
    const frag = document.createDocumentFragment();
    frag.append(termLine(termSpan('cw-term-dim', '── 9단계 ────────────────────────────────────────')));
    const prompts = (d.pipelinePrompts || []).filter(p => p.column !== 'queue');
    const headerParts = [];
    for (let i = 0; i < STAGES.length; i++) headerParts.push(termSpan('cw-term-dim', pad(STAGES[i], 7, true)));
    frag.append(termLine(...headerParts));
    const countParts = [];
    for (let i = 0; i < COLS.length; i++) {
      const cnt = prompts.filter(p => p.column === COLS[i]).length;
      countParts.push(termSpan(cnt > 0 ? 'cw-term-cyan' : 'cw-term-dim', pad(String(cnt), 7, true)));
    }
    frag.append(termLine(...countParts));
    for (let row = 0; row < 2; row++) {
      const rowParts = [];
      let any = false;
      for (let i = 0; i < COLS.length; i++) {
        const cards = prompts.filter(p => p.column === COLS[i]);
        const c = cards[row];
        if (c) {
          any = true;
          const age = c.ageMin ?? 0;
          const cls = age > RED_MIN ? 'cw-term-red' : age > SLOW_MIN ? 'cw-term-yellow' : 'cw-term-green';
          rowParts.push(termSpan(cls, pad(c.id.slice(-6), 7, true)));
        } else {
          rowParts.push(termSpan('cw-term-dim', pad('-', 7, true)));
        }
      }
      if (any) frag.append(termLine(...rowParts));
    }
    return frag;
  }

  function termTimelineBlock(d) {
    const frag = document.createDocumentFragment();
    frag.append(termLine(termSpan('cw-term-dim', '── 오늘 타임라인 ─────────────────────────────────')));
    const timeline = d.todayTimeline || {};
    const nowMs = Date.now();
    const wibNow = new Date(nowMs + 7 * 3600_000);
    const startOfDayMs = new Date(Date.UTC(
      wibNow.getUTCFullYear(), wibNow.getUTCMonth(), wibNow.getUTCDate()
    )).getTime() - 7 * 3600_000;
    const spanMs = 24 * 3600_000;
    const BARS = 40;
    for (const hub of HUBS) {
      const bar = new Array(BARS).fill(' ');
      for (const seg of (timeline[hub] || [])) {
        const l = Math.max(0, Math.floor((seg.startMs - startOfDayMs) / spanMs * BARS));
        const r = Math.min(BARS - 1, Math.floor(((seg.endMs || nowMs) - startOfDayMs) / spanMs * BARS));
        for (let i = l; i <= r; i++) bar[i] = seg.endMs ? '━' : '▓';
      }
      frag.append(termLine(
        termSpan('cw-term-bold', pad(hub, 3, true)), ' ',
        termSpan(hub === 'r0' ? 'cw-term-purple' : 'cw-term-cyan', bar.join('')),
      ));
    }
    return frag;
  }

  function termCIBlock(d) {
    const frag = document.createDocumentFragment();
    frag.append(termLine(termSpan('cw-term-dim', '── CI 기계 ──────────────────────────────────────')));
    const runState   = d.runState || {};
    const ciRunners  = d.allJson?.ci_runners || [];
    const todayStats = d.todayMachineStats || {};
    const machines = [
      { id: 'mbp', label: 'MacBook' },
      { id: 'imac', label: 'iMac   ' },
      { id: 'cloud', label: 'Cloud  ' },
    ];
    const pools = [
      { repo: 'storeport', role: 'heavy', label: 'SP-H' },
      { repo: 'storeport', role: 'light', label: 'SP-L' },
      { repo: 'fork',      role: 'heavy', label: 'FK-H' },
      { repo: 'fork',      role: 'light', label: 'FK-L' },
    ];
    for (const mac of machines) {
      const parts = [ termSpan('cw-term-bold', mac.label), termText(' ') ];
      for (const pool of pools) {
        const busy = !!findRunningJob(mac.id, pool.repo, pool.role, runState, ciRunners);
        parts.push(termSpan(busy ? 'cw-term-yellow' : 'cw-term-dim', `[${pool.label}${busy ? '⠹' : '·'}]`));
        parts.push(termText(' '));
      }
      const jobs = mac.id === 'cloud' ? (d.cloudData?.realCount || 0) : (todayStats[mac.id]?.jobs || 0);
      parts.push(termSpan('cw-term-dim', `오늘 ${jobs}잡`));
      frag.append(termLine(...parts));
    }
    return frag;
  }

  function termAlertsBlock(d) {
    const frag = document.createDocumentFragment();
    frag.append(termLine(termSpan('cw-term-dim', '── 주의 ─────────────────────────────────────────')));
    for (const a of (d.runnerAlerts || [])) {
      frag.append(termLine(termSpan('cw-term-red', `⚠ ${a.msg || String(a)}`)));
    }
    return frag;
  }

  // ── utilities ────────────────────────────────────────────────────────────────
  function formatAgo(isoOrMs) {
    if (!isoOrMs) return '?';
    const ms = typeof isoOrMs === 'number' ? isoOrMs : new Date(isoOrMs).getTime();
    const diff = Math.round((Date.now() - ms) / 60_000);
    if (diff < 1) return '방금';
    if (diff < 60) return `${diff}분 전`;
    return `${Math.round(diff / 60)}시간 전`;
  }

  function formatNum(n) {
    if (!n) return '0';
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
    return String(n);
  }

  // ── 검색 (M2-1129-K) ─────────────────────────────────────────────────────────
  function openSearch() {
    _searchOpen = true;
    _searchResults = null;
    renderAll(_data);
    setTimeout(() => {
      const inp = document.getElementById('cw-search-input');
      if (inp) inp.focus();
    }, 0);
  }
  function closeSearch() {
    _searchOpen = false;
    _searchResults = null;
    renderAll(_data);
  }
  async function runSearch(q) {
    if (!q.trim()) { _searchResults = null; renderAll(_data); return; }
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      _searchResults = await res.json();
      renderAll(_data);
    } catch {}
  }
  function renderSearchOverlay() {
    const container = el('div', { cls: 'cw-search-overlay' },
      el('div', { cls: 'cw-search-box' },
        el('div', { cls: 'cw-search-header' },
          el('input', {
            id: 'cw-search-input',
            type: 'text',
            placeholder: '검색 (ID · PR번호 · 제목)',
            cls: 'cw-search-input',
          }),
          el('button', { cls: 'cw-search-close', onClick: closeSearch }, '✕')
        ),
        _searchResults == null
          ? el('div', { cls: 'cw-search-hint', txt: '예: 313 · fork#313 · M3-1129-K · 투명' })
          : (_searchResults.results?.length === 0
              ? el('div', { cls: 'cw-search-empty', txt: `"${_searchResults.q}" 없음` })
              : el('div', { cls: 'cw-search-results' },
                  ...(_searchResults.results || []).map(r =>
                    el('div', { cls: 'cw-search-result-item' },
                      el('span', { cls: 'cw-sr-id', txt: r.id }),
                      el('span', { cls: 'cw-sr-hub', txt: r.hub }),
                      el('span', { cls: 'cw-sr-prs', txt: (r.prs || []).map(p =>
                        p.abbr ? `${p.abbr === 'fk' ? 'fork' : p.abbr === 'rl' ? 'relay' : 'sp'}#${p.number}` : `#${p.number}`
                      ).join(' ') }),
                      el('span', { cls: 'cw-sr-title', txt: r.title || '(제목 없음)' }),
                    )
                  )
                )
            )
      )
    );
    // input 이벤트 연결 (el 헬퍼가 oninput 미지원 → addEventListener 직접)
    const inp = container.querySelector('#cw-search-input');
    if (inp) inp.addEventListener('input', (e) => runSearch(e.target.value));
    return container;
  }

  // ── main render ───────────────────────────────────────────────────────────────
  function renderAll(d) {
    if (d !== null && d !== undefined) _data = d;
    const appRoot = document.getElementById('app');
    if (!appRoot) return;
    if (_designMode !== 'tui' && !_data) return;

    const isMobile = window.innerWidth < 900;
    const frag = document.createDocumentFragment();

    if (_designMode === 'tui') {
      frag.append(renderTUI(isMobile));
    } else if (_designMode === 'summary') {
      frag.append(renderTerminal(_data, isMobile));
    } else { // 'new'
      if (isMobile && _detail) {
        frag.append(renderHeader(_data, true));
        frag.append(renderDetailPanel(_data, _detail));
      } else if (isMobile) {
        frag.append(renderHeader(_data, true));
        frag.append(renderHubMini(_data));
        frag.append(renderBoardMini(_data));
        frag.append(renderTimelineMini(_data));
        frag.append(renderCIMini(_data));
      } else {
        frag.append(renderHeader(_data, false));
        if (_alertsOpen) frag.append(renderAlertPanel(_data));
        frag.append(renderHubCards(_data));
        frag.append(renderBoard(_data));
        frag.append(renderTimeline(_data));
        frag.append(renderCIMachines(_data));
      }
    }

    // 검색 오버레이 (M2-1129-K)
    if (_searchOpen) {
      frag.append(renderSearchOverlay());
    }

    // Hidden iOS 18+ haptic switch (label click fires system haptic on iOS 18+ Safari)
    const haptic = el('label', { cls: 'cw-ios-haptic-wrap', for: 'cw-ios-haptic', 'aria-hidden': 'true' });
    const inp = document.createElement('input');
    inp.id = 'cw-ios-haptic';
    inp.type = 'checkbox';
    inp.setAttribute('switch', '');
    inp.setAttribute('aria-hidden', 'true');
    inp.tabIndex = -1;
    haptic.append(inp);
    frag.append(haptic);

    // SSE 모드: pre 내용 보존 (data-refresh 재렌더 시 SSE 프레임 유지)
    // 폴링 모드: renderFromTuiFrames() 가 항상 재생성하므로 보존 불필요
    let savedPreHtml = null;
    if (_designMode === 'tui' && _sseMode !== 'polling') {
      const existing = document.getElementById('cw-tui-pre');
      if (existing && existing.innerHTML && existing.innerHTML !== '로딩 중…') {
        savedPreHtml = existing.innerHTML;
      }
    }

    appRoot.replaceChildren(frag);

    if (savedPreHtml) {
      const newPre = document.getElementById('cw-tui-pre');
      if (newPre) newPre.innerHTML = savedPreHtml;
    }

    document.body.classList.toggle('cw-design-tui',      _designMode === 'tui');
    document.body.classList.toggle('cw-design-new',      _designMode === 'new');
    document.body.classList.toggle('cw-design-terminal', _designMode === 'summary');
    document.body.classList.toggle('cw-detail-open', !!_detail);

    if (_designMode === 'tui') {
      if (_sseMode === 'polling') {
        renderFromTuiFrames();
        startTuiPollSpinner();
      } else {
        ensureTuiSse();
      }
      ensureTuiAgeInterval();
    } else {
      disconnectTuiSse();
      stopTuiAgeInterval();
      stopTuiPollSpinner();
    }

    // M3-1204-B: 스테일 배지 갱신 인터벌
    const _fa = _data?._fetchedAt ? new Date(_data._fetchedAt).getTime() : null;
    ensureStaleInterval(_fa !== null && (Date.now() - _fa) > 10 * 60_000);
  }

  // ── fetch loop ────────────────────────────────────────────────────────────────
  async function refresh() {
    const ageEl = document.getElementById('cw-age');
    try {
      const resp = await fetch('/api/state');
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      _lastFetchMs = Date.now();
      renderAll(data);
    } catch (e) {
      if (ageEl) ageEl.textContent = ` 오류: ${e.message}`;
    }
    setTimeout(refresh, 5000);
  }

  setInterval(() => {
    const ageEl = document.getElementById('cw-age');
    if (!ageEl || !_lastFetchMs) return;
    const secs = Math.round((Date.now() - _lastFetchMs) / 1000);
    ageEl.textContent = ` ${secs}초 전`;
    if (_data && _designMode !== 'tui') renderAll(_data);
  }, 10_000);

  // ── popstate (사파리 가장자리 스와이프 백 · 브라우저 뒤로가기) ─────────────
  window.addEventListener('popstate', () => {
    if (_detail) hideDetail({ fromPopstate: true });
  });

  // ── 앱 안(iframe)용 왼쪽 가장자리 → 오른쪽 스와이프 ──────────────────────────
  let _swipeStartX = null;
  let _swipeStartY = null;
  document.addEventListener('touchstart', (e) => {
    if (!_detail) return;
    const t = e.touches[0];
    if (!t) return;
    if (t.clientX > SWIPE_EDGE_PX) return;
    _swipeStartX = t.clientX;
    _swipeStartY = t.clientY;
  }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (_swipeStartX === null) return;
    const t = (e.changedTouches && e.changedTouches[0]) || null;
    if (t) {
      const dx = t.clientX - _swipeStartX;
      const dy = Math.abs(t.clientY - _swipeStartY);
      if (dx > SWIPE_DIST_PX && dy < SWIPE_VERT_MAX) hideDetail();
    }
    _swipeStartX = null;
    _swipeStartY = null;
  }, { passive: true });

  document.addEventListener('DOMContentLoaded', () => {
    if (_designMode === 'tui') renderAll(null); // TUI 초기 뼈대 즉시 표시
    refresh();
  });
  window.addEventListener('resize', () => {
    if (_designMode === 'tui') {
      renderAll(_data); // reconnects SSE if width changed
    } else if (_data) {
      renderAll(_data);
    }
  });

  // Export for pin-artifact usage & tests
  root.CIWatch = {
    renderAll,
    refresh,
    toggleDesign,
    ansiToHtml,
    getDesignMode: () => _designMode,
    getSseMode: () => _sseMode,
    getDetail: () => _detail,
    showDetail,
    hideDetail,
    triggerHaptic,
  };

}(window));
