// M2-1218-A · U11 · 이벤트 레인 화면(바닐라 DOM · 설치 0 · U9 대화 레인과 같은 모양).
// 쓰는 법: const lane = createEventsLane(laneConfig, { document }); el.append(lane.mount()); lane.update(events)
// 한 줄 = 시각 · 출처 종류 표지 · 설정 row.columns 칸들. 줄을 누르면 원본 JSON(선언한 칸만 값이 보임)을 펼친다.

import { eventRows, eventsWarnings, rowText } from './model.mjs';
import { eventsSnapshot } from './snapshot.mjs';

const STYLE_ID = 'sim-events-lane-style';
const CSS = `
.sim-events{display:flex;flex-direction:column;min-width:0;max-width:100%;height:100%;overflow:hidden;font:13px/1.35 system-ui,sans-serif;box-sizing:border-box}
.sim-events *{box-sizing:border-box}
.sim-events-filter{display:flex;flex-wrap:wrap;gap:4px;padding:6px;border-bottom:1px solid #ddd;background:#f7f7f7}
.sim-events-filter button{border:1px solid #bbb;background:#fff;border-radius:12px;padding:2px 10px;font:inherit;cursor:pointer;max-width:100%;overflow-wrap:anywhere}
.sim-events-filter button[aria-pressed="true"]{background:#2b5f8a;color:#fff;border-color:#2b5f8a}
.sim-events-head,.sim-events-cells{display:grid;gap:6px;min-width:0}
.sim-events-head{padding:4px 10px 4px 13px;font-size:11px;font-weight:600;color:#54656f;border-bottom:1px solid #e3e3e3;background:#fbfbfb}
.sim-events-head span,.sim-events-cells span{min-width:0;overflow-wrap:anywhere;word-break:break-word}
.sim-events-list{flex:1;overflow-y:auto;overflow-x:hidden;padding:4px;display:flex;flex-direction:column;gap:2px;min-width:0;background:#fafafa}
.sim-events-row{display:block;width:100%;min-width:0;border-left:3px solid #9fb3c8;background:#fff;padding:4px 6px;border-radius:3px}
.sim-events-toggle{display:flex;flex-direction:column;gap:2px;width:100%;min-width:0;text-align:left;border:0;background:none;padding:0;font:inherit;color:inherit;cursor:pointer}
.sim-events-row[data-source-kind="webhook_in"]{border-left-color:#2b8a3e}
.sim-events-row[data-source-kind="webhook_out"]{border-left-color:#1971c2}
.sim-events-row[data-source-kind="queue"]{border-left-color:#7048e8}
.sim-events-row[data-source-kind="outbox"]{border-left-color:#c2255c}
.sim-events-row[data-source-kind="clock"]{border-left-color:#e67700}
.sim-events-row[data-source-kind="http_log"]{border-left-color:#495057}
.sim-events-mark{font-size:11px;color:#54656f;overflow-wrap:anywhere}
.sim-events-row.sim-events-unknown{background:#e5e5e5;color:#777;border-left-color:#aaa}
.sim-events-unknown .sim-events-mark{color:#777}
.sim-events-raw{margin:4px 0 0;padding:6px;background:#f3f3f3;border-radius:3px;font:11px/1.3 ui-monospace,monospace;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;max-width:100%;overflow-x:hidden}
.sim-events-empty{align-self:center;color:#888;font-size:12px;padding:12px}
`;

function el(doc, tag, attrs = {}, children = []) {
  const n = doc.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v; else n.setAttribute(k, String(v));
  }
  for (const c of children) if (c) n.append(c);
  return n;
}

function ensureStyle(doc) {
  if (doc.getElementById(STYLE_ID)) return;
  const s = doc.createElement('style'); s.id = STYLE_ID; s.textContent = CSS;
  (doc.head || doc.documentElement).append(s);
}

const gridOf = (n) => `repeat(${n}, minmax(0, 1fr))`;

/**
 * 이벤트 레인 하나. 셸은 이 객체만 다룬다 — mount() · update(events) · setSources(names|null) · snapshot(step).
 * @param lane manifest lanes[] 의 kind:"events" 한 칸
 * @param opts.document DOM 문서(시험에서 바꿔 끼움) · opts.events 처음 이벤트 목록 · opts.sources 처음 거르기
 */
export function createEventsLane(lane, { document: doc = globalThis.document, events = [], sources = null } = {}) {
  if (!doc) throw new Error('document 가 없다');
  for (const w of eventsWarnings(lane)) console.warn(`이벤트 레인 ${lane?.id ?? ''} · ${w}`);
  let evs = events;
  let only = sources;
  const open = new Set(); // 펼친 줄(들어온 순번 seq)
  let root = null;
  const maskKeys = () => (Array.isArray(lane?.snapshot?.mask) ? lane.snapshot.mask : []);

  // stick = 최근 줄이 보이게 맨 아래로(새 이벤트가 왔을 때만) · 펼침 · 거르기는 보던 자리를 지킨다.
  function draw({ stick = false } = {}) {
    if (!root) return;
    const { settings, rows } = eventRows(lane, evs, { sources: only, mask: maskKeys() });
    root.dataset.filter = only == null ? '' : [].concat(only).join(',');
    const bar = root.querySelector('.sim-events-filter');
    const picked = only == null ? null : new Set([].concat(only));
    const opts = [{ id: null, label: '모두' }, ...settings.sources.map((x) => ({ id: x.name, label: x.name, kind: x.kind }))];
    bar.replaceChildren(...opts.map((o) => {
      const on = o.id == null ? picked == null : picked != null && picked.size === 1 && picked.has(o.id);
      const b = el(doc, 'button', { type: 'button', 'data-events-filter': o.id ?? '', 'data-source-kind': o.kind, 'aria-pressed': String(on), text: o.label });
      b.addEventListener('click', () => api.setSources(o.id == null ? null : [o.id]));
      return b;
    }));
    const head = root.querySelector('.sim-events-head');
    head.style.gridTemplateColumns = gridOf(settings.columns.length);
    head.replaceChildren(...settings.columns.map((c) => el(doc, 'span', { 'data-col': c.key, text: c.label })));
    const list = root.querySelector('.sim-events-list');
    const keep = list.scrollTop;
    list.replaceChildren(...(rows.length
      ? rows.map((r) => rowNode(r, settings.columns.length))
      : [el(doc, 'div', { class: 'sim-events-empty', 'data-events-empty': '1', text: '아직 없음' })]));
    list.scrollTop = stick ? list.scrollHeight : keep;
  }

  function rowNode(row, n) {
    const cells = el(doc, 'span', { class: 'sim-events-cells' }, row.cells.map((c) => el(doc, 'span', { 'data-col': c.key, text: c.value })));
    cells.style.gridTemplateColumns = gridOf(n);
    const isOpen = open.has(row.seq);
    // 누르는 곳(button) 안에는 글 칸(span)만 · 펼친 JSON(pre)은 그 밖에 둔다(글을 골라 복사해도 접히지 않게).
    const toggle = el(doc, 'button', { type: 'button', class: 'sim-events-toggle', 'aria-expanded': String(isOpen), title: rowText(row) }, [
      el(doc, 'span', { class: 'sim-events-mark', text: row.type === 'unknown' ? row.text : `${row.mark} · ${row.source}` }),
      cells,
    ]);
    toggle.addEventListener('click', () => { if (open.has(row.seq)) open.delete(row.seq); else open.add(row.seq); draw(); });
    return el(doc, 'div', {
      class: `sim-events-row${row.type === 'unknown' ? ' sim-events-unknown' : ''}`,
      'data-events-row': '1', 'data-source': row.source, 'data-source-kind': row.source_kind,
      'data-events-unknown': row.type === 'unknown' ? (row.source_kind ?? row.source ?? '?') : null,
      'data-seq': row.seq, 'data-open': String(isOpen),
    }, [toggle, isOpen ? el(doc, 'pre', { class: 'sim-events-raw', 'data-events-raw': '1', text: JSON.stringify(row.raw, null, 2) }) : null]);
  }

  const api = {
    kind: 'events',
    id: lane?.id ?? null,
    mount() {
      ensureStyle(doc);
      root = el(doc, 'div', { class: 'sim-events', 'data-events-lane': lane?.id ?? '', 'aria-label': lane?.label ?? '' }, [
        el(doc, 'div', { class: 'sim-events-filter', role: 'group' }),
        el(doc, 'div', { class: 'sim-events-head', 'aria-hidden': 'true' }),
        el(doc, 'div', { class: 'sim-events-list', role: 'log' }),
      ]);
      draw({ stick: true });
      return root;
    },
    update(next) { evs = Array.isArray(next) ? next : []; open.clear(); draw({ stick: true }); },
    setSources(names) { only = names == null ? null : [].concat(names); draw(); },
    get sources() { return only; },
    snapshot(step = null) {
      const make = (w, h) => Object.assign(doc.createElement('canvas'), { width: w, height: h });
      return eventsSnapshot(lane, evs, { step, sources: only, makeCanvas: make });
    },
  };
  return api;
}
