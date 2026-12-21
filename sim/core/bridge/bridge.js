/**
 * sim/core/bridge/bridge.js
 * 빌드 도구 없이 직접 실행되는 단일 ES 모듈.
 * 주입: <script type="module" src="bridge.js" data-app="LANE_ID" data-intercept="/admin/,/store/">
 *
 * 메시지 계약: sim/CONTRACT.md §4·§5
 */

(function () {
  'use strict';

  // ── 설정 읽기 ──────────────────────────────────────────────────────────────
  const me = document.currentScript || (() => {
    const scripts = document.querySelectorAll('script[data-app]');
    return scripts[scripts.length - 1];
  })();

  const APP = me?.dataset?.app ?? 'unknown';
  const INTERCEPT = (me?.dataset?.intercept ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const parent = window.parent !== window ? window.parent : null;

  // M0-1207-P §D2: 색 토큰 1벌 — raw hex 를 bridge 안에 흩뿌리지 않는다.
  //   Kyu 의 "COLOR 규칙 · raw hex 금지" 유지 — 바꿀 때 한 곳만 바꾼다.
  const COLOR = {
    SELECT_BORDER: '#FFD600',           // drag rect · 오버레이 테두리 (노랑 포인트)
    PICK_BORDER:   '#1F3FAE',           // 고른 박스 테두리 (시안 Main 의 파랑)
    PICK_HALO:     '#fff',              // 테두리 바깥 흰 띠 — 파란·어두운 바탕에서도 보이게
    PATCH_BG:      'rgba(255,253,200,0.95)', // text/insert cover 배경 (연한 노랑)
    HIDE_BG:       'rgba(240,240,240,0.95)', // hide 패치 커버 (회색)
    HIGHLIGHT_BG:  'rgba(255,253,100,0.4)',  // highlight 패치 (반투명 노랑)
    PIN_BG:        '#E53935',            // 핀 배경 (붉은)
    PIN_FG:        '#fff',               // 핀 글자
  };

  function toParent(msg) {
    if (parent) parent.postMessage(msg, '*');
  }

  function shouldIntercept(url) {
    if (!INTERCEPT.length) return false;
    try {
      const path = new URL(url, location.href).pathname;
      return INTERCEPT.some((prefix) => path.startsWith(prefix));
    } catch {
      return false;
    }
  }

  // ── 설계심 조작 분리 (M3-1212-B) ───────────────────────────────────────────
  // Shift+클릭 · Shift+드래그는 설계심의 "말풍선 대상 고르기" 이지 앱 조작이 아니다.
  //   누르는 순간(pointerdown) 의 Shift 로 주인을 정하고, 설계심 것이면 그 동작이 끝날 때까지
  //   모든 포인터 이벤트를 window capture 에서 멈춘다 → 앱에 전달 안 됨 · 단계 기록 안 됨.
  //   bridge 는 앱 번들보다 먼저 실행되므로 이 리스너가 항상 먼저 불린다.
  let gestureOwner = null; // null | 'sim' | 'app'
  const simGesture = { down() {}, move() {}, up() {}, click() {}, cancel() {} }; // 선택 코드가 채운다

  function onGestureEvent(ev) {
    if (ev._simReplay) return;
    const type = ev.type;
    if (type === 'pointerdown') gestureOwner = ev.shiftKey ? 'sim' : 'app';
    else if ((type === 'mousedown' || type === 'touchstart') && gestureOwner === null) {
      gestureOwner = ev.shiftKey ? 'sim' : 'app';
    } else if ((type === 'pointermove' || type === 'mousemove') && gestureOwner === 'sim' && ev.buttons === 0) {
      // 프레임 밖에서 손을 뗀 경우 — 끌기를 접고 이후 움직임은 앱에 돌려준다.
      gestureOwner = null;
      simGesture.cancel();
    }
    const isClick = type === 'click' || type === 'dblclick' || type === 'auxclick' || type === 'contextmenu';
    const sim = gestureOwner === 'sim'
      || (isClick && ev.shiftKey && (gestureOwner === null || !ev.isTrusted));
    if (type === 'click') gestureOwner = null;
    if (!sim) return;

    ev.stopImmediatePropagation();
    // pointerdown 을 preventDefault 하면 mousedown 이 안 와서 끌기를 못 그린다 — 전파만 막는다.
    if (type !== 'pointerdown' && ev.cancelable) ev.preventDefault();
    if (type === 'mousedown') simGesture.down(ev);
    else if (type === 'mousemove') simGesture.move(ev);
    else if (type === 'mouseup') simGesture.up(ev);
    else if (type === 'click') simGesture.click(ev);
  }
  for (const type of [
    'pointerdown', 'pointermove', 'pointerup', 'pointercancel',
    'mousedown', 'mousemove', 'mouseup',
    'touchstart', 'touchmove', 'touchend', 'touchcancel',
    'click', 'dblclick', 'auxclick', 'contextmenu',
  ]) window.addEventListener(type, onGestureEvent, { capture: true, passive: false });

  // ── 미처리 요청 대기 맵 ────────────────────────────────────────────────────
  const pending = new Map(); // id → {resolve, reject, timer}

  function nextId() {
    return Math.random().toString(36).slice(2, 10);
  }

  function sendReq(id, method, url, headers, body) {
    const urlObj = new URL(url, location.href);
    const query = Object.fromEntries(urlObj.searchParams.entries());
    const pathWithSearch = urlObj.pathname;

    toParent({
      type: 'sim:req',
      id,
      app: APP,
      method,
      path: pathWithSearch,
      query,
      headers,
      body,
    });

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        resolve(new Response('Gateway Timeout', { status: 504 }));
      }, 10000);
      pending.set(id, { resolve, reject, timer });
    });
  }

  // ── fetch 가로채기 ─────────────────────────────────────────────────────────
  const _fetch = window.fetch.bind(window);
  window.fetch = async function (input, init = {}) {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (!shouldIntercept(url)) return _fetch(input, init);

    const id = nextId();
    const method = (init.method ?? (input.method ?? 'GET')).toUpperCase();

    let headers = {};
    const h = init.headers ?? (input.headers ?? null);
    if (h) {
      if (h instanceof Headers) {
        h.forEach((v, k) => { headers[k] = v; });
      } else {
        headers = { ...h };
      }
    }

    let body = null;
    if (init.body != null) {
      body = typeof init.body === 'string' ? init.body : await new Response(init.body).text();
      try { body = JSON.parse(body); } catch (_) { /* keep string */ }
    }

    return sendReq(id, method, url, headers, body).then((simRes) => simRes);
  };

  // ── XHR 가로채기 ──────────────────────────────────────────────────────────
  const _XHR = window.XMLHttpRequest;
  window.XMLHttpRequest = function () {
    const xhr = new _XHR();
    let _method = 'GET', _url = '', _headers = {}, _intercepting = false;

    const origOpen = xhr.open.bind(xhr);
    const origSend = xhr.send.bind(xhr);
    const origSetHeader = xhr.setRequestHeader.bind(xhr);

    xhr.open = function (method, url, ...rest) {
      _method = method.toUpperCase();
      _url = url;
      _intercepting = shouldIntercept(url);
      if (!_intercepting) origOpen(method, url, ...rest);
    };

    xhr.setRequestHeader = function (k, v) {
      _headers[k] = v;
      if (!_intercepting) origSetHeader(k, v);
    };

    xhr.send = function (bodyRaw) {
      if (!_intercepting) return origSend(bodyRaw);

      let body = null;
      if (bodyRaw != null) {
        body = typeof bodyRaw === 'string' ? bodyRaw : null;
        try { body = JSON.parse(body); } catch (_) { /* keep */ }
      }

      const id = nextId();
      sendReq(id, _method, _url, _headers, body).then((simRes) => {
        simRes.text().then((text) => {
          Object.defineProperty(xhr, 'status', { value: simRes.status, configurable: true });
          Object.defineProperty(xhr, 'responseText', { value: text, configurable: true });
          Object.defineProperty(xhr, 'response', { value: text, configurable: true });
          Object.defineProperty(xhr, 'readyState', { value: 4, configurable: true });
          xhr.onreadystatechange?.();
          xhr.onload?.();
        });
      });
    };

    return xhr;
  };

  // ── 화면에 뜬 오류 문구 (M3-1212-C) ────────────────────────────────────────
  // 앱 구조를 모르므로 모양(role·class·testid)과 글자(오류 코드·오류 낱말)로만 고른다.
  const ERROR_CODE = /\b[a-z][a-z0-9]*(?:_[a-z0-9]+)*_(?:not_configured|not_found|failed|error|invalid|denied|unavailable|forbidden|timeout|unreachable)\b|\bUnmatched Route\b/;
  const ERROR_WORD = /\b(?:error|fail(?:ed|ure)?|denied|declined|invalid|unable|cannot|(?:ca|could|did|does|is)n['’]t|not (?:found|available|configured|allowed))\b|실패|오류/i;
  const ERROR_CLASS = /(?:^|[\s:_-])(?:error|danger|destructive)(?:$|[\s_-])/i;

  // 화면 안(가로)에 크기를 갖고 그려져 있는가. 사진용 복제본은 화면 왼쪽 밖에 있어 제외된다.
  function isOnScreen(el) {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.right > 0 && r.left < window.innerWidth;
  }

  function collectAlerts() {
    const found = [];
    const add = (raw) => {
      const text = String(raw ?? '').replace(/[\uE000-\uF8FF]/g, '').replace(/\s+/g, ' ').trim()
        .replace(/\+?\d(?:[\s-]?\d){6,}/g, '•••').slice(0, 160);
      if (text.length >= 3) found.push(text);
    };
    for (const el of document.querySelectorAll('[role="alert"],[data-testid*="error" i],[class*="error" i],[class*="danger" i],[class*="destructive" i]')) {
      if (el.closest('button,a[href],[role="button"]') || !isOnScreen(el)) continue; // "삭제" 같은 빨간 버튼은 오류가 아니다
      const text = el.innerText || '';
      const cls = typeof el.className === 'string' ? el.className : '';
      const banner = ERROR_CLASS.test(cls) && /(?:^|\s)bg-/.test(cls) && cls.split(/\s+/).some((c) => /^bg-/.test(c) && ERROR_CLASS.test(c));
      const named = /error/i.test(el.dataset.testid ?? '');
      if (banner || named || ERROR_WORD.test(text) || ERROR_CODE.test(text)) add(text);
    }
    for (const line of (document.body.innerText || '').split('\n')) if (ERROR_CODE.test(line)) add(line);
    const uniq = [...new Set(found)];
    return uniq.filter((t) => !uniq.some((o) => o !== t && t.includes(o))).slice(0, 5);
  }

  // ── sim:res 수신 ───────────────────────────────────────────────────────────
  window.addEventListener('message', (ev) => {
    // M2-1213-AP: 시키는 것은 이 앱을 담은 창(셸)뿐이다. 옆 칸의 시안도 이 창에 말을 걸 수 있어서, 안 보면 시안이 진짜 앱을 누른다.
    if (ev.source !== window.parent) return;
    const msg = ev.data;
    if (!msg || typeof msg !== 'object') return;
    // M2-1213-AM: 이 앱 위에 시안이 덮여 있으면 셸(proposal.js)이 말풍선 일을 시안으로 돌린다.
    if (window.__sim_take_over__?.(msg)) return;

    if (msg.type === 'sim:res') {
      const entry = pending.get(msg.id);
      if (!entry) return;
      clearTimeout(entry.timer);
      pending.delete(msg.id);

      let bodyStr = msg.body == null ? '' : typeof msg.body === 'string' ? msg.body : JSON.stringify(msg.body);
      const headers = { 'Content-Type': 'application/json', ...(msg.headers ?? {}) };
      entry.resolve(new Response(bodyStr, { status: msg.status ?? 200, headers }));
    }

    if (msg.type === 'sim:do') {
      handleDo(msg.action);
    }

    if (msg.type === 'sim:pins') {
      applyPins(msg.items ?? []);
    }

    if (msg.type === 'sim:patch') {
      applyPatch(msg);
    }

    if (msg.type === 'sim:patch-clear') {
      clearPatches();
    }

    if (msg.type === 'sim:names') {
      Object.assign(nameMap, msg.names ?? {});
    }

    // R057 · M0-1207-O: 화면 전환 감지 시 셸이 보내는 선택 초기화 메시지.
    if (msg.type === 'sim:clear-sel') {
      clearPicks();
      emitSelect();
      return;
    }

    // M3-1212-E: 말풍선 칸의 [넓히기]/[좁히기] — 마지막에 고른 대상을 한 겹 바깥/안으로.
    if (msg.type === 'sim:resize-sel') {
      const last = picks[picks.length - 1];
      if (last && setDepth(last, last.depth + (msg.by > 0 ? 1 : -1))) emitSelect();
      return;
    }

    // M0-1207-P §A: 후보 testid 들의 현재 화면값 응답.
    //   셸이 매 step 뒤 보냄 — testids: ["checkout-grand-total", ...]
    //   응답: sim:candidate-values { app, requestId, values: { testid: { text, visible } } }
    if (msg.type === 'sim:request-candidate-values') {
      const ids = Array.isArray(msg.testids) ? msg.testids : [];
      const values = {};
      for (const tid of ids) {
        if (typeof tid !== 'string' || !tid) continue;
        values[tid] = { text: '', visible: false };
        try {
          // 지나간 화면이 숨은 채 남아 같은 testid 가 여럿일 수 있다 — 지금 보이는 것을 읽는다.
          const all = [...document.querySelectorAll('[data-testid="' + CSS.escape(tid) + '"]')];
          const el = all.find(isOnScreen) ?? all[0];
          // innerText 는 rendered text — label 로 쓰기 좋음. 길이 제한 240자.
          if (el) values[tid] = { text: ((el.innerText || el.textContent || '') + '').trim().slice(0, 240), visible: isOnScreen(el) };
        } catch (_) { /* 못 읽음 = 안 보임 */ }
      }
      let alerts = [];
      try { alerts = collectAlerts(); } catch (_) { /* 문구 수집 실패가 값 응답을 막지 않게 */ }
      toParent({ type: 'sim:candidate-values', app: APP, requestId: msg.requestId, values, alerts, screen: location.pathname });
      return;
    }

    // M0-1207-G: 말풍선 저장 시 프레임 스샷 요청.
    if (msg.type === 'sim:request-shot') {
      const bubbleId = msg.bubbleId;
      const lib = window.htmlToImage;
      if (!lib) {
        toParent({ type: 'sim:bubble-shot', app: APP, bubbleId, dataUrl: null, error: 'no-lib' });
        return;
      }
      const _W = window.innerWidth || 600;
      const _H = window.innerHeight || 800;
      const targetW = Math.min(1200, Math.max(240, Number(msg.width) || 480));
      const targetH = Math.round(_H * targetW / _W);
      var _clone = hideSecretsIn(document.body.cloneNode(true));
      _clone.querySelectorAll('img[src]').forEach(function (img) {
        var src = img.getAttribute('src') || '';
        if (src && /^https?:\/\//i.test(src) && !src.startsWith(location.origin)) {
          img.setAttribute('src', '/img-proxy?url=' + encodeURIComponent(src));
        }
      });
      var _wrap = document.createElement('div');
      _wrap.style.cssText = 'position:fixed;left:' + (-(_W + 10)) + 'px;top:0;width:' + _W + 'px;height:' + _H + 'px;overflow:hidden;pointer-events:none;';
      document.body.appendChild(_wrap);
      _wrap.appendChild(_clone);
      lib.toJpeg(_clone, {
        quality: 0.72, canvasWidth: targetW, canvasHeight: targetH,
        skipFonts: true, pixelRatio: 1, width: _W, height: _H,
      }).then(function (dataUrl) {
        try { document.body.removeChild(_wrap); } catch {}
        toParent({ type: 'sim:bubble-shot', app: APP, bubbleId, dataUrl, w: targetW, h: targetH });
      }).catch(function (e) {
        try { document.body.removeChild(_wrap); } catch {}
        toParent({ type: 'sim:bubble-shot', app: APP, bubbleId, dataUrl: null, error: String(e) });
      });
    }
  });

  // ── 안정 신호 (sim:idle) ───────────────────────────────────────────────────
  let idleTimer = null;
  let asking = 0; // 답을 기다리는 앱 요청 수

  function scheduleIdle() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (pending.size === 0) toParent({ type: 'sim:idle', app: APP });
    }, 300);
  }

  const _origFetch = window.fetch;
  window.fetch = async function (...args) {
    scheduleIdle();
    asking += 1;
    const p = _origFetch(...args);
    p.finally(() => { asking -= 1; scheduleIdle(); }).catch(() => {});
    return p;
  };

  // ── 누른 순간의 사진 (M0-1219-CD) ──────────────────────────────────────────
  // 화면을 복제해 두는 것은 누른 순간에(앱이 바뀌기 전 모습), 오래 걸리는 그리기는 앱이 반응을 마친 뒤에 한다.
  //   조용함 = 마지막 누름 · 화면 바뀜 · 서버 답에서 PHOTO_QUIET_MS 가 지남. 계속 바쁜 화면도 PHOTO_MAX_MS 뒤에는 찍는다.
  const PHOTO_QUIET_MS = 500, PHOTO_MAX_MS = 6000, PHOTO_KEEP = 20;
  const photos = []; // [{ at, draw }] — 한 번 조용해질 때마다 한 장
  let busyAt = 0, photoTimer = null, drawing = false;
  const whenIdle = window.requestIdleCallback ? (fn) => window.requestIdleCallback(fn, { timeout: 1000 }) : (fn) => setTimeout(fn, 0);
  const onChange = new MutationObserver(() => { busyAt = performance.now(); });
  const photoWait = () => {
    const now = performance.now();
    const quiet = asking > 0 ? PHOTO_QUIET_MS : busyAt + PHOTO_QUIET_MS - now;
    return Math.max(0, Math.min(quiet, photos[0].at + PHOTO_MAX_MS - now));
  };
  function pumpPhotos() {
    if (photoTimer || drawing || !photos.length) return;
    photoTimer = setTimeout(() => whenIdle(() => {
      photoTimer = null;
      if (photoWait() > 0) { pumpPhotos(); return; }
      drawing = true;
      onChange.disconnect(); // 사진용 복제본을 붙였다 떼는 것은 앱의 변화가 아니다
      photos.shift().draw().catch(() => {}).then(() => {
        drawing = false;
        busyAt = performance.now();
        if (photos.length) watchChanges();
        pumpPhotos();
      });
    }), photoWait());
  }
  const watchChanges = () => onChange.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
  function photoLater(draw) {
    busyAt = performance.now();
    photos.push({ at: busyAt, draw });
    if (photos.length > PHOTO_KEEP) photos.shift();
    if (!drawing) watchChanges();
    pumpPhotos();
  }

  // ── 동작 기록 (sim:ui) ────────────────────────────────────────────────────
  const nameMap = {}; // testid → name (sim:names 로 채워짐)

  function getSelector(el) {
    // 1순위: data-testid
    const testid = el.closest('[data-testid]')?.dataset?.testid;
    if (testid) return `[data-testid="${CSS.escape(testid)}"]`;

    // 2순위: role + 텍스트
    const role = el.getAttribute('role') ?? el.closest('[role]')?.getAttribute('role');
    const label = (el.textContent ?? '').trim().slice(0, 40);
    if (role && label) return `[role="${role}"]:contains("${label}")`;

    // 3순위: CSS 경로
    return getCssPath(el);
  }

  function getTestid(el) {
    return el.closest('[data-testid]')?.dataset?.testid ?? null;
  }

  function getName(testid) {
    return nameMap[testid]?.ko ?? nameMap[testid]?.code ?? null;
  }

  function getCssPath(el) {
    const parts = [];
    let cur = el;
    while (cur && cur !== document.body) {
      let part = cur.tagName.toLowerCase();
      if (cur.id) { part += `#${cur.id}`; break; }
      const siblings = cur.parentElement ? [...cur.parentElement.children].filter((c) => c.tagName === cur.tagName) : [];
      if (siblings.length > 1) part += `:nth-of-type(${siblings.indexOf(cur) + 1})`;
      parts.unshift(part);
      cur = cur.parentElement;
    }
    return parts.join(' > ');
  }

  // M3-1212-B: "사용자 조작 1번 = 의미 있는 단계 1개" 판정용.
  const INTERACTIVE = 'button,a[href],input,textarea,select,summary,[contenteditable="true"],[tabindex]:not([tabindex="-1"]),'
    + ['button', 'link', 'tab', 'checkbox', 'radio', 'switch', 'menuitem', 'option', 'slider', 'spinbutton', 'combobox']
      .map((r) => `[role="${r}"]`).join(',');
  const TEXT_ENTRY = 'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]),textarea,[contenteditable="true"]';

  // 실제로 누를 수 있는 것을 눌렀으면 그 요소, 빈 바탕이면 null.
  function findActionEl(el) {
    const hit = el.closest(INTERACTIVE);
    if (hit) return hit;
    if (getComputedStyle(el).cursor === 'pointer') return el;
    // testid 가 달린 말단 요소(직접 만든 버튼)는 조작으로 본다. 다른 버튼을 품은 컨테이너면 바탕이다.
    const tagged = el.closest('[data-testid]');
    return tagged && !tagged.querySelector(INTERACTIVE) ? tagged : null;
  }

  // 전화번호 같은 긴 숫자열은 기록에 남기지 않는다.
  const maskLongDigits = (t) => t.replace(/\+?\d(?:[\s-]?\d){6,}/g, '•••');

  // 비밀번호 칸 (M2-1219-AW): 친 글자를 이 창 밖으로 내보내지 않는다 — 길이도 안 남긴다. [보기] 를 누르면 type 이 text 로 바뀌므로 한 번 본 칸을 기억한다.
  const SECRET = '•••';
  const secretSeen = new WeakSet();
  const rememberSecrets = () => document.querySelectorAll('input[type="password"]').forEach((el) => secretSeen.add(el));
  for (const type of ['pointerdown', 'focusin', 'keydown']) window.addEventListener(type, rememberSecrets, true);
  const isSecret = (el) => el?.type === 'password' || secretSeen.has(el)
    || /password|one-time-code/.test(el?.getAttribute?.('autocomplete') ?? '');
  // 사진용 복제본에서 비밀번호 칸을 비운다 — [보기] 로 글자가 보이는 채 찍힐 수 있다. 원본과 복제본의 입력칸은 순서가 같다.
  function hideSecretsIn(clone) {
    const copies = clone.querySelectorAll('input');
    document.body.querySelectorAll('input').forEach((el, i) => {
      if (!isSecret(el) || !copies[i]) return;
      copies[i].value = el.value ? SECRET : '';
      copies[i].setAttribute('value', copies[i].value);
    });
    return clone;
  }

  // 사람이 읽는 이름 — aria-label → 첫 글자 줄 → placeholder. 입력값은 쓰지 않는다.
  function getLabel(el) {
    const raw = el.getAttribute('aria-label')
      || (el.innerText ?? '').replace(/[\uE000-\uF8FF]/g, '').split('\n').map((s) => s.trim()).find(Boolean)
      || el.getAttribute('placeholder') || el.getAttribute('alt') || '';
    return maskLongDigits(raw.trim()).slice(0, 40);
  }

  // 가까운 것부터 조상 testid 전부 — 셸이 액션 지도에 있는 첫 testid 를 고른다.
  function getTestidChain(el) {
    const ids = [];
    for (let cur = el.closest('[data-testid]'); cur; cur = cur.parentElement?.closest('[data-testid]')) {
      ids.push(cur.dataset.testid);
    }
    return ids;
  }

  function recordUi(kind, el, extra = {}) {
    const testid = getTestid(el);
    const selector = getSelector(el);
    const name = testid ? getName(testid) : null;
    toParent({
      type: 'sim:ui',
      app: APP,
      kind,
      selector,
      testid,
      testids: getTestidChain(el),
      label: getLabel(findActionEl(el) ?? el),
      name,
      screen: location.pathname,
      t: Date.now(),
      ...extra,
    });
  }

  // R066: pointerdown — 클릭 직전 캡처(앱이 반응하기 전). sim:capture 로 셸에 전달.
  // R3: html-to-image 로 화면 사진도 비동기로 찍어 /captures 에 저장.
  // M0-1219-CD: 셸 밖(앱 주소를 직접 연 화면)에서는 받을 곳이 없으므로 아무것도 하지 않는다.
  document.addEventListener('pointerdown', (ev) => {
    if (!parent || ev._simReplay) return;
    const el = ev.target;
    const testid = getTestid(el);
    if (!testid) return;
    const rect = el.getBoundingClientRect();
    const viewW = window.innerWidth || 1;
    const viewH = window.innerHeight || 1;
    // M0-1206-D §6-④: iframe 스크롤 포함 문서 기준 절대 픽셀 좌표. 복원 시 셸이
    //   현재 scroll · shellFit 로 역산해 iframe 감싼 요소 안에 빨간 박스를 그린다.
    const scrollX = window.scrollX || window.pageXOffset || 0;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const rectDoc = {
      x: rect.left + scrollX, y: rect.top + scrollY,
      w: rect.width, h: rect.height,
    };
    const innerSize = { w: viewW, h: viewH };
    const normRect = {
      x: rect.left / viewW, y: rect.top / viewH,
      w: rect.width / viewW, h: rect.height / viewH,
    };
    toParent({
      type: 'sim:capture',
      app: APP,
      testid,
      visibleText: el.textContent?.trim().slice(0, 80) ?? '',
      elementKind: el.tagName.toLowerCase(),
      normRect,
      rectDoc,
      innerSize,
      scroll: { x: scrollX, y: scrollY },
      screen: location.pathname,
    });

    // 비동기 화면 캡처: 복제본의 외부 img src·background url 을 /img-proxy 로 교체하여 렌더링.
    // window.fetch 전역 패치 없음 — 화면 전환 지연 차단 (R0-1205-B §2).
    const lib = window.htmlToImage;
    if (!lib) return;
    const targetW = 600;
    const targetH = Math.round((window.innerHeight || viewW) * targetW / viewW);
    const _W = window.innerWidth || viewW;
    const _H = window.innerHeight || viewH;
    const _clone = hideSecretsIn(document.body.cloneNode(true));
    _clone.querySelectorAll('img[src]').forEach(function (img) {
      var src = img.getAttribute('src') || '';
      if (src && /^https?:\/\//i.test(src) && !src.startsWith(location.origin)) {
        img.setAttribute('src', '/img-proxy?url=' + encodeURIComponent(src));
      }
    });
    _clone.querySelectorAll('[style]').forEach(function (node) {
      var st = node.getAttribute('style') || '';
      if (!st.includes('url(')) return;
      var next = st.replace(
        /url\(\s*(['"]?)(https?:\/\/[^)'"]+)\1\s*\)/gi,
        function (_, q, u) {
          return u.startsWith(location.origin)
            ? 'url(' + q + u + q + ')'
            : 'url(' + q + '/img-proxy?url=' + encodeURIComponent(u) + q + ')';
        }
      );
      if (next !== st) node.setAttribute('style', next);
    });
    photoLater(async function () {
      const _wrap = document.createElement('div');
      _wrap.style.cssText = 'position:fixed;left:' + (-(_W + 10)) + 'px;top:0;width:' + _W + 'px;height:' + _H + 'px;overflow:hidden;pointer-events:none;';
      document.body.appendChild(_wrap);
      _wrap.appendChild(_clone);
      let dataUrl;
      try {
        dataUrl = await lib.toJpeg(_clone, {
          quality: 0.85, canvasWidth: targetW, canvasHeight: targetH,
          skipFonts: true, pixelRatio: 1, width: _W, height: _H,
        });
      } finally { _wrap.remove(); }
      const res = await _fetch('/captures', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ app: APP, testid, dataUrl, normRect }),
      });
      const resp = await res.json();
      if (resp && resp.ok && resp.captureUrl) {
        toParent({ type: 'sim:capture-img', app: APP, testid, captureUrl: resp.captureUrl });
      }
    });
  }, true);

  document.addEventListener('click', (ev) => {
    if (ev._simReplay) return;
    // R083 · M0-1207-O: 프로그램 자동 클릭(카운트다운 자동 제출 등)은 isTrusted=false 이므로 기록 제외.
    if (!ev.isTrusted) return;
    if (!findActionEl(ev.target)) return; // M3-1212-B: 빈 바탕 클릭은 조작이 아니다
    recordUi('click', ev.target);
  }, true);

  document.addEventListener('input', (ev) => {
    if (ev._simReplay) return;
    recordUi('input', ev.target, { value: isSecret(ev.target) ? SECRET : ev.target.value });
  }, true);

  document.addEventListener('keydown', (ev) => {
    if (ev._simReplay) return;
    // M3-1212-B: 키 하나하나는 단계가 아니다 (글자는 input 으로, Esc·단축키·키 반복은 조작 아님).
    //   남기는 것 = 입력칸 Enter(제출) · 네이티브 버튼이 아닌 요소의 Enter/Space(= click 이 안 따라옴).
    if (ev.repeat || ev.isComposing || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    const el = ev.target;
    if (!(el instanceof Element)) return;
    const submits = ev.key === 'Enter' && el.matches(TEXT_ENTRY);
    const presses = (ev.key === 'Enter' || ev.key === ' ')
      && !el.matches(TEXT_ENTRY) && !el.matches('button,a[href],input,select,summary') && el.matches(INTERACTIVE);
    if (!submits && !presses) return;
    recordUi('key', el, { value: ev.key });
  }, true);

  // ── 재생 (sim:do) ─────────────────────────────────────────────────────────
  function findEl(selector) {
    if (!selector) return null;
    try {
      return document.querySelector(selector);
    } catch {
      return null;
    }
  }

  function firePointerClick(el) {
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const opts = { bubbles: true, cancelable: true, clientX: cx, clientY: cy };
    for (const t of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
      const e = new (t === 'click' ? MouseEvent : (t.startsWith('pointer') ? PointerEvent : MouseEvent))(t, opts);
      e._simReplay = true;
      el.dispatchEvent(e);
    }
  }

  async function handleDo(action) {
    if (!action) { toParent({ type: 'sim:done', ok: false, error: 'no action' }); return; }

    const { kind, selector, value } = action;

    if (kind === 'click') {
      const el = findEl(selector);
      if (!el) { toParent({ type: 'sim:done', ok: false, error: `element not found: ${selector}` }); return; }
      firePointerClick(el);
      toParent({ type: 'sim:done', ok: true });
      return;
    }

    if (kind === 'input') {
      const el = findEl(selector);
      if (!el) { toParent({ type: 'sim:done', ok: false, error: `element not found: ${selector}` }); return; }
      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
      if (nativeInputValueSetter) nativeInputValueSetter.call(el, value ?? '');
      const e = new Event('input', { bubbles: true });
      e._simReplay = true;
      el.dispatchEvent(e);
      toParent({ type: 'sim:done', ok: true });
      return;
    }

    if (kind === 'key') {
      const el = findEl(selector) ?? document.activeElement;
      const e = new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true });
      e._simReplay = true;
      el.dispatchEvent(e);
      toParent({ type: 'sim:done', ok: true });
      return;
    }

    toParent({ type: 'sim:done', ok: false, error: `unknown kind: ${kind}` });
  }

  // ── Shift 선택 (sim:select) ───────────────────────────────────────────────
  const overlayEl = (() => {
    const div = document.createElement('div');
    div.id = '__sim_overlay__';
    div.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:999999;';
    document.addEventListener('DOMContentLoaded', () => document.body?.appendChild(div), { once: true });
    if (document.body) document.body.appendChild(div);
    return div;
  })();

  // M3-1212-E: 고른 대상. chain = 안쪽 → 바깥쪽 의미 있는 요소들, depth = 그중 지금 고른 것.
  const picks = []; // [{ chain: Element[], depth, start, outline }]

  const PICK_SMALL_LINES = 3;     // 글자가 이 줄 수 이하인 박스는 "작은 박스" — 안의 글자 대신 박스를 고른다
  const PICK_MAX_AREA = 0.95;     // 화면을 거의 덮는 요소는 [화면 전체] 버튼의 몫

  const textLines = (el) => (el.innerText ?? el.textContent ?? '').replace(/[-]/g, '')
    .split('\n').map((t) => t.trim()).filter(Boolean);
  const hasOwnText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const seeThrough = (c) => !c || c === 'transparent' || /,\s*0\)$/.test(c);

  // 눈에 박스로 보이는 요소 — 테두리·그림자가 있거나 바탕색이 둘레와 다르다.
  function isBox(el) {
    const cs = getComputedStyle(el);
    if (cs.boxShadow !== 'none') return true;
    if (['Top', 'Right', 'Bottom', 'Left'].some((k) => parseFloat(cs['border' + k + 'Width']) > 0
      && cs['border' + k + 'Style'] !== 'none' && !seeThrough(cs['border' + k + 'Color']))) return true;
    if (seeThrough(cs.backgroundColor)) return false;
    for (let p = el.parentElement; p; p = p.parentElement) {
      const bg = getComputedStyle(p).backgroundColor;
      if (!seeThrough(bg)) return bg !== cs.backgroundColor;
    }
    return true;
  }

  function pickChain(from) {
    const root = document.documentElement;
    const chain = [];
    const inButton = from.closest(INTERACTIVE); // 버튼 안의 글자·그림은 버튼이 대표한다
    const rectOf = (el) => el.getBoundingClientRect();
    for (let el = inButton ?? from; el && el !== document.body && el !== root; el = el.parentElement) {
      const r = rectOf(el);
      if (r.width < 1 || r.height < 1) continue;
      if (chain.length && r.width * r.height >= PICK_MAX_AREA * innerWidth * innerHeight) break;
      const leaf = el === from && (hasOwnText(el) || el.matches('img,svg,canvas,input,textarea'));
      if (!leaf && !el.dataset?.testid && !el.matches(INTERACTIVE) && !isBox(el)) continue;
      // 크기가 같은 껍데기는 같은 대상이다 — testid 가 있는 쪽을 남긴다.
      const prev = chain[chain.length - 1];
      if (prev) {
        const q = rectOf(prev);
        if (Math.abs(q.x - r.x) + Math.abs(q.y - r.y) + Math.abs(q.width - r.width) + Math.abs(q.height - r.height) < 4) {
          if (!prev.dataset?.testid && el.dataset?.testid) chain[chain.length - 1] = el;
          continue;
        }
      }
      chain.push(el);
    }
    if (!chain.length) chain.push(inButton ?? from);
    // 글자를 눌렀는데 바로 바깥이 작은 박스면 처음부터 그 박스를 고른다.
    const outer = chain[1];
    const start = !inButton && outer && hasOwnText(chain[0]) && textLines(outer).length <= PICK_SMALL_LINES && isBox(outer) ? 1 : 0;
    return { chain, start };
  }

  function setDepth(pick, depth) {
    if (depth < 0 || depth >= pick.chain.length) return false;
    pick.outline?.remove();
    pick.depth = depth;
    pick.outline = addOutline(pick.chain[depth]);
    return true;
  }
  function addPick(chain, start) {
    const pick = { chain, start, depth: start, outline: null };
    setDepth(pick, start);
    picks.push(pick);
  }
  function dropPick(pick) {
    pick.outline.remove();
    picks.splice(picks.indexOf(pick), 1);
  }
  function clearPicks() {
    picks.forEach((p) => p.outline.remove());
    picks.length = 0;
  }

  function getItemRect(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  }

  function frameScale() {
    try { return (window.frameElement.getBoundingClientRect().width / window.innerWidth) || 1; } catch { return 1; }
  }

  function addOutline(el) {
    const rect = getItemRect(el);
    const div = document.createElement('div');
    // 화면은 셸에서 축소돼 보인다 — 눈에 보이는 굵기가 3px 이 되게 그만큼 키운다.
    const px = 1 / Math.min(1, frameScale());
    div.style.cssText = `position:fixed;left:${rect.x}px;top:${rect.y}px;width:${rect.w}px;height:${rect.h}px;outline:${3 * px}px solid ${COLOR.PICK_BORDER};outline-offset:${px}px;box-shadow:0 0 0 ${5.5 * px}px ${COLOR.PICK_HALO};pointer-events:none;z-index:1000000;box-sizing:border-box;`;
    overlayEl.appendChild(div);
    return div;
  }

  // 고른 대상을 사람과 AI 가 다시 찾을 수 있게 적는다. testid 가 없으면 화면 글자(label) + 위치(within · css · rect).
  function describePick({ chain, depth }) {
    const el = chain[depth];
    const testid = el.dataset?.testid ?? null;
    const lines = textLines(el).map(maskLongDigits);
    const label = maskLongDigits((el.getAttribute('aria-label') || lines[0] || el.getAttribute('placeholder') || el.getAttribute('alt') || '').trim()).slice(0, 40);
    return {
      testid,
      name: testid ? getName(testid) : null,
      label,
      // 이름표 + 값으로 된 박스면 값만, 한 줄이면 그 줄.
      value: (lines.length > 1 ? lines.slice(1) : lines).join(' ').slice(0, 120),
      text: lines.join(' ').slice(0, 120),
      rect: getItemRect(el),
      view: { w: window.innerWidth, h: window.innerHeight },
      within: getTestidChain(el.parentElement ?? el),
      css: testid ? null : getCssPath(el),
      wider: depth < chain.length - 1,
      narrower: depth > 0,
    };
  }

  function emitSelect() {
    toParent({ type: 'sim:select', app: APP, items: picks.map(describePick) });
  }

  // 포인터 이벤트는 onGestureEvent 가 골라서 넘겨준다 (앱에는 이미 막힌 상태).
  let dragStart = null, dragRect = null, dragged = false;

  simGesture.click = (ev) => {
    if (dragged) { dragged = false; return; } // 끌기 끝에 따라오는 click 은 선택이 아니다

    const { chain, start } = pickChain(ev.target);
    // 같은 자리를 다시 누르면 한 겹 바깥으로. 맨 바깥이면 선택 해제.
    const again = picks.find((p) => p.chain[0] === chain[0] || p.chain[p.depth] === chain[start]);
    if (!again) addPick(chain, start);
    else if (!setDepth(again, again.depth + 1)) dropPick(again);
    emitSelect();
  };

  // Shift+드래그 사각형 선택
  simGesture.cancel = () => {
    dragRect?.remove();
    dragStart = null;
    dragRect = null;
  };

  simGesture.down = (ev) => {
    simGesture.cancel();
    dragged = false;
    dragStart = { x: ev.clientX, y: ev.clientY };
    dragRect = document.createElement('div');
    dragRect.style.cssText = `position:fixed;border:2px dashed ${COLOR.SELECT_BORDER};pointer-events:none;z-index:1000001;`;
    document.body?.appendChild(dragRect);
  };

  simGesture.move = (ev) => {
    if (!dragStart || !dragRect) return;
    const x = Math.min(ev.clientX, dragStart.x);
    const y = Math.min(ev.clientY, dragStart.y);
    const w = Math.abs(ev.clientX - dragStart.x);
    const h = Math.abs(ev.clientY - dragStart.y);
    dragRect.style.left = x + 'px';
    dragRect.style.top = y + 'px';
    dragRect.style.width = w + 'px';
    dragRect.style.height = h + 'px';
  };

  simGesture.up = (ev) => {
    if (!dragStart || !dragRect) return;
    const selBox = {
      x: Math.min(ev.clientX, dragStart.x),
      y: Math.min(ev.clientY, dragStart.y),
      x2: Math.max(ev.clientX, dragStart.x),
      y2: Math.max(ev.clientY, dragStart.y),
    };
    simGesture.cancel();
    if (selBox.x2 - selBox.x < 5 || selBox.y2 - selBox.y < 5) return; // 너무 작으면 클릭으로 처리
    dragged = true;

    const all = document.querySelectorAll('[data-testid]');
    all.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.left >= selBox.x && r.right <= selBox.x2 && r.top >= selBox.y && r.bottom <= selBox.y2) {
        if (!picks.some((p) => p.chain[p.depth] === el)) addPick([el], 0);
      }
    });
    emitSelect();
  };

  // Esc 전체 해제
  window.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape' || picks.length === 0) return;
    ev.stopImmediatePropagation(); // 선택 해제는 설계심 조작 — 앱의 Esc(모달 닫기)로 새지 않게
    clearPicks();
    emitSelect();
  }, true);

  // ── 핀 표시 (sim:pins) ────────────────────────────────────────────────────
  const pinEls = [];

  function applyPins(pins) {
    pinEls.forEach((p) => p.remove());
    pinEls.length = 0;
    pins.forEach(({ testid, label }) => {
      const el = document.querySelector(`[data-testid="${CSS.escape(testid)}"]`);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const pin = document.createElement('div');
      pin.textContent = String(label);
      pin.style.cssText = `position:fixed;left:${rect.right - 2}px;top:${rect.top - 10}px;background:${COLOR.PIN_BG};color:${COLOR.PIN_FG};font-size:11px;font-weight:bold;line-height:1;padding:2px 4px;border-radius:3px;pointer-events:none;z-index:1000002;`;
      overlayEl.appendChild(pin);
      pinEls.push(pin);
    });
  }

  // ── 패치 (sim:patch) ──────────────────────────────────────────────────────
  const patchState = new Map(); // testid → {el, op, orig, overlayEl}

  function applyPatch(msg) {
    const patches = Array.isArray(msg) ? msg : (msg.items ?? msg.patches ?? []);
    patches.forEach(({ testid, op, value }) => {
      const el = document.querySelector(`[data-testid="${CSS.escape(testid)}"]`);
      if (!el) return;

      if (op === 'text') {
        const orig = el.textContent;
        patchState.set(testid, { el, op, orig });
        const cover = document.createElement('div');
        const rect = el.getBoundingClientRect();
        cover.textContent = value;
        cover.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;background:${COLOR.PATCH_BG};display:flex;align-items:center;justify-content:center;font-size:inherit;z-index:1000003;pointer-events:none;border:1px solid ${COLOR.SELECT_BORDER};`;
        overlayEl.appendChild(cover);
        patchState.set(testid, { el, op, orig, overlay: cover });
        return;
      }

      if (op === 'highlight') {
        const rect = el.getBoundingClientRect();
        const hl = document.createElement('div');
        hl.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;background:${COLOR.HIGHLIGHT_BG};pointer-events:none;z-index:1000003;`;
        overlayEl.appendChild(hl);
        patchState.set(testid, { el, op, overlay: hl });
        return;
      }

      if (op === 'hide') {
        const cover = document.createElement('div');
        const rect = el.getBoundingClientRect();
        cover.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;background:${COLOR.HIDE_BG};pointer-events:none;z-index:1000003;`;
        overlayEl.appendChild(cover);
        patchState.set(testid, { el, op, overlay: cover });
        return;
      }

      if (op === 'insertAfter') {
        const rect = el.getBoundingClientRect();
        const ins = document.createElement('div');
        ins.textContent = value;
        ins.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.bottom + 2}px;width:${rect.width}px;background:${COLOR.PATCH_BG};border:1px dashed ${COLOR.SELECT_BORDER};padding:4px 8px;z-index:1000003;pointer-events:none;font-size:inherit;`;
        overlayEl.appendChild(ins);
        patchState.set(testid, { el, op, overlay: ins });
        return;
      }
    });
  }

  function clearPatches() {
    patchState.forEach(({ overlay }) => overlay?.remove());
    patchState.clear();
  }

  // ── 초기화 완료 알림 ───────────────────────────────────────────────────────
  toParent({ type: 'sim:ready', app: APP });
  scheduleIdle();
})();
