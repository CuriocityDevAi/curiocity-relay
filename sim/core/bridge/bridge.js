/**
 * sim/core/bridge/bridge.js
 * 빌드 도구 없이 직접 실행되는 단일 ES 모듈.
 * 주입: <script src="bridge.js" data-app="pos" data-intercept="/admin/,/store/"
 *            data-preload='{"localStorage":{"key":"val",...}}'>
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

  function toParent(msg) {
    if (parent) parent.postMessage(msg, '*');
  }

  // ── Preload: 앱 스크립트 실행 전 localStorage 주입 ────────────────────────
  const preloadStr = me?.dataset?.preload;
  if (preloadStr) {
    try {
      const cfg = JSON.parse(preloadStr);
      if (cfg && cfg.localStorage) {
        for (const [k, v] of Object.entries(cfg.localStorage)) {
          try { localStorage.setItem(k, String(v)); } catch {}
        }
      }
    } catch {}
  }

  // ── 경로 판단 (호스트 무관 — 절대 URL 도 pathname 추출) ───────────────────
  function shouldIntercept(url) {
    if (!INTERCEPT.length) return false;
    try {
      const path = new URL(url, location.href).pathname;
      return INTERCEPT.some((prefix) => path.startsWith(prefix));
    } catch {
      return false;
    }
  }

  function isExternal(url) {
    try {
      return new URL(url, location.href).origin !== location.origin;
    } catch {
      return false;
    }
  }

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

    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        resolve(new Response('Gateway Timeout', { status: 504 }));
      }, 10000);
      pending.set(id, { resolve, timer });
    });
  }

  // ── fetch 가로채기 ─────────────────────────────────────────────────────────
  const _fetch = window.fetch.bind(window);
  window.fetch = async function (input, init = {}) {
    const url = typeof input === 'string' ? input
      : input instanceof URL ? input.href
      : input.url;

    if (shouldIntercept(url)) {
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
        try { body = JSON.parse(body); } catch {}
      }

      scheduleIdle();
      const p = sendReq(id, method, url, headers, body);
      p.finally(scheduleIdle);
      return p;
    }

    // 외부 URL 이면 차단
    if (isExternal(url)) {
      toParent({ type: 'sim:blocked', url, app: APP });
      return new Response(null, { status: 0, statusText: 'Blocked by sim bridge' });
    }

    // 같은 출처 — 그대로 통과
    scheduleIdle();
    const p = _fetch(input, init);
    p.finally(scheduleIdle);
    return p;
  };

  // ── XHR 가로채기 ──────────────────────────────────────────────────────────
  const _XHR = window.XMLHttpRequest;
  window.XMLHttpRequest = function () {
    const xhr = new _XHR();
    let _method = 'GET', _url = '', _headers = {}, _intercepting = false;

    const origOpen = xhr.open.bind(xhr);
    const origSend = xhr.send.bind(xhr);
    const origSetHeader = xhr.setRequestHeader.bind(xhr);
    const origAEL = xhr.addEventListener.bind(xhr);

    // 가짜 이벤트 리스너 저장소 (addEventListener 로 등록된 것)
    const _simListeners = {};

    function fireSimListeners(type) {
      const ev = new Event(type);
      try { Object.defineProperty(ev, 'target', { value: xhr }); } catch {}
      (_simListeners[type] ?? []).forEach((fn) => { try { fn.call(xhr, ev); } catch {} });
    }

    // addEventListener: 내부 목록에 저장 + 실제 XHR에도 등록
    // 실제 XHR이 발화하지 않는 경우(intercept/blocked)에는 fireSimListeners 로 직접 발화
    xhr.addEventListener = function (type, fn, ...rest) {
      if (!_simListeners[type]) _simListeners[type] = [];
      _simListeners[type].push(fn);
      origAEL(type, fn, ...rest);
    };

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
      if (!_intercepting) {
        // 외부 URL 차단
        if (isExternal(_url)) {
          toParent({ type: 'sim:blocked', url: _url, app: APP });
          setTimeout(() => {
            Object.defineProperty(xhr, 'status', { value: 0, configurable: true });
            Object.defineProperty(xhr, 'readyState', { value: 4, configurable: true });
            xhr.onerror?.();
            fireSimListeners('error');
          }, 0);
          return;
        }
        return origSend(bodyRaw);
      }

      let body = null;
      if (bodyRaw != null) {
        body = typeof bodyRaw === 'string' ? bodyRaw : null;
        try { body = JSON.parse(body); } catch {}
      }

      const id = nextId();
      scheduleIdle();
      sendReq(id, _method, _url, _headers, body).then((simRes) => {
        simRes.text().then((text) => {
          Object.defineProperty(xhr, 'status', { value: simRes.status, configurable: true });
          Object.defineProperty(xhr, 'responseText', { value: text, configurable: true });
          Object.defineProperty(xhr, 'response', { value: text, configurable: true });
          Object.defineProperty(xhr, 'readyState', { value: 4, configurable: true });
          xhr.onreadystatechange?.();
          fireSimListeners('readystatechange');
          xhr.onload?.();
          fireSimListeners('load');
          scheduleIdle();
        });
      });
    };

    return xhr;
  };

  // ── sim:res 수신 ───────────────────────────────────────────────────────────
  window.addEventListener('message', (ev) => {
    const msg = ev.data;
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'sim:res') {
      const entry = pending.get(msg.id);
      if (!entry) return;
      clearTimeout(entry.timer);
      pending.delete(msg.id);

      const bodyStr = msg.body == null ? '' : typeof msg.body === 'string' ? msg.body : JSON.stringify(msg.body);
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
  });

  // ── 안정 신호 (sim:idle) ───────────────────────────────────────────────────
  let idleTimer = null;

  function scheduleIdle() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (pending.size === 0) toParent({ type: 'sim:idle', app: APP });
    }, 300);
  }

  // ── 동작 기록 (sim:ui) ────────────────────────────────────────────────────
  const nameMap = {};

  function getSelector(el) {
    const testid = el.closest('[data-testid]')?.dataset?.testid;
    if (testid) return `[data-testid="${CSS.escape(testid)}"]`;

    const role = el.getAttribute('role') ?? el.closest('[role]')?.getAttribute('role');
    const label = (el.textContent ?? '').trim().slice(0, 40);
    if (role && label) return `[role="${role}"]:contains("${label}")`;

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
      name,
      screen: location.pathname,
      t: Date.now(),
      ...extra,
    });
  }

  document.addEventListener('click', (ev) => {
    if (ev._simReplay) return;
    recordUi('click', ev.target);
  }, true);

  document.addEventListener('input', (ev) => {
    if (ev._simReplay) return;
    recordUi('input', ev.target, { value: ev.target.value });
  }, true);

  document.addEventListener('keydown', (ev) => {
    if (ev._simReplay) return;
    if (['Meta', 'Control', 'Alt', 'Shift'].includes(ev.key)) return;
    recordUi('key', ev.target, { value: ev.key });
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

  const selectedItems = new Map();

  function findSelectableAncestor(el) {
    let cur = el;
    while (cur && cur !== document.documentElement) {
      if (cur.dataset?.testid) return cur;
      cur = cur.parentElement;
    }
    cur = el;
    while (cur && cur !== document.documentElement) {
      if (cur.getAttribute('role')) return cur;
      cur = cur.parentElement;
    }
    return el;
  }

  function getItemRect(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  }

  function addOutline(el) {
    const rect = getItemRect(el);
    const div = document.createElement('div');
    div.style.cssText = `position:fixed;left:${rect.x}px;top:${rect.y}px;width:${rect.w}px;height:${rect.h}px;outline:3px solid #FFD600;outline-offset:-2px;pointer-events:none;z-index:1000000;box-sizing:border-box;`;
    overlayEl.appendChild(div);
    return div;
  }

  function emitSelect() {
    const items = [...selectedItems.values()].map(({ el, testid }) => {
      const rect = getItemRect(el);
      const text = el.textContent?.trim().slice(0, 80) ?? '';
      const name = testid ? getName(testid) : null;
      return { testid, name, rect, text };
    });
    toParent({ type: 'sim:select', app: APP, items });
  }

  document.addEventListener('click', (ev) => {
    if (!ev.shiftKey) return;
    ev.preventDefault();
    ev.stopPropagation();

    const target = findSelectableAncestor(ev.target);
    const testid = target.dataset?.testid ?? `__role_${target.getAttribute('role') ?? 'el'}_${Math.random().toString(36).slice(2, 6)}`;
    const key = target.dataset?.testid ?? testid;

    if (selectedItems.has(key)) {
      const item = selectedItems.get(key);
      item.outline.remove();
      selectedItems.delete(key);
    } else {
      const outline = addOutline(target);
      selectedItems.set(key, { el: target, testid: target.dataset?.testid ?? null, outline });
    }
    emitSelect();
  }, true);

  let dragStart = null, dragRect = null;
  document.addEventListener('mousedown', (ev) => {
    if (!ev.shiftKey) return;
    dragStart = { x: ev.clientX, y: ev.clientY };
    dragRect = document.createElement('div');
    dragRect.style.cssText = 'position:fixed;border:2px dashed #FFD600;pointer-events:none;z-index:1000001;';
    document.body?.appendChild(dragRect);
  }, true);

  document.addEventListener('mousemove', (ev) => {
    if (!dragStart || !dragRect) return;
    const x = Math.min(ev.clientX, dragStart.x);
    const y = Math.min(ev.clientY, dragStart.y);
    const w = Math.abs(ev.clientX - dragStart.x);
    const h = Math.abs(ev.clientY - dragStart.y);
    dragRect.style.left = x + 'px';
    dragRect.style.top = y + 'px';
    dragRect.style.width = w + 'px';
    dragRect.style.height = h + 'px';
  }, true);

  document.addEventListener('mouseup', (ev) => {
    if (!dragStart || !dragRect) return;
    dragRect.remove();
    const selBox = {
      x: Math.min(ev.clientX, dragStart.x),
      y: Math.min(ev.clientY, dragStart.y),
      x2: Math.max(ev.clientX, dragStart.x),
      y2: Math.max(ev.clientY, dragStart.y),
    };
    dragStart = null;
    dragRect = null;
    if (selBox.x2 - selBox.x < 5 || selBox.y2 - selBox.y < 5) return;

    const all = document.querySelectorAll('[data-testid]');
    all.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.left >= selBox.x && r.right <= selBox.x2 && r.top >= selBox.y && r.bottom <= selBox.y2) {
        const key = el.dataset.testid;
        if (!selectedItems.has(key)) {
          const outline = addOutline(el);
          selectedItems.set(key, { el, testid: key, outline });
        }
      }
    });
    emitSelect();
  }, true);

  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape') return;
    selectedItems.forEach(({ outline }) => outline.remove());
    selectedItems.clear();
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
      pin.style.cssText = `position:fixed;left:${rect.right - 2}px;top:${rect.top - 10}px;background:#E53935;color:#fff;font-size:11px;font-weight:bold;line-height:1;padding:2px 4px;border-radius:3px;pointer-events:none;z-index:1000002;`;
      overlayEl.appendChild(pin);
      pinEls.push(pin);
    });
  }

  // ── 패치 (sim:patch) ──────────────────────────────────────────────────────
  const patchState = new Map();

  function applyPatch(msg) {
    const patches = Array.isArray(msg) ? msg : (msg.items ?? msg.patches ?? []);
    patches.forEach(({ testid, op, value }) => {
      const el = document.querySelector(`[data-testid="${CSS.escape(testid)}"]`);
      if (!el) return;

      if (op === 'text') {
        const orig = el.textContent;
        const cover = document.createElement('div');
        const rect = el.getBoundingClientRect();
        cover.textContent = value;
        cover.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;background:rgba(255,253,200,0.95);display:flex;align-items:center;justify-content:center;font-size:inherit;z-index:1000003;pointer-events:none;border:1px solid #FFD600;`;
        overlayEl.appendChild(cover);
        patchState.set(testid, { el, op, orig, overlay: cover });
        return;
      }

      if (op === 'highlight') {
        const rect = el.getBoundingClientRect();
        const hl = document.createElement('div');
        hl.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;background:rgba(255,253,100,0.4);pointer-events:none;z-index:1000003;`;
        overlayEl.appendChild(hl);
        patchState.set(testid, { el, op, overlay: hl });
        return;
      }

      if (op === 'hide') {
        const cover = document.createElement('div');
        const rect = el.getBoundingClientRect();
        cover.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;background:rgba(240,240,240,0.95);pointer-events:none;z-index:1000003;`;
        overlayEl.appendChild(cover);
        patchState.set(testid, { el, op, overlay: cover });
        return;
      }

      if (op === 'insertAfter') {
        const rect = el.getBoundingClientRect();
        const ins = document.createElement('div');
        ins.textContent = value;
        ins.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.bottom + 2}px;width:${rect.width}px;background:rgba(255,253,200,0.95);border:1px dashed #FFD600;padding:4px 8px;z-index:1000003;pointer-events:none;font-size:inherit;`;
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
