// M2-1217-AR · U9 · 대화 레인 화면(바닐라 DOM · 설치 0).
// 모양은 chatscope(React 부품)의 말풍선 · 구분선 배치를 참고만 했다. 셸이 React 가 아니라서다.
// 쓰는 법: const lane = createChatLane(laneConfig, { document }); el.append(lane.mount()); lane.update(messages)

import { chatRows, rowText } from './model.mjs';
import { chatSnapshot } from './snapshot.mjs';

const STYLE_ID = 'sim-chat-lane-style';
const CSS = `
.sim-chat{display:flex;flex-direction:column;min-width:0;max-width:100%;height:100%;overflow:hidden;font:14px/1.35 system-ui,sans-serif;box-sizing:border-box}
.sim-chat *{box-sizing:border-box}
.sim-chat-views{display:flex;flex-wrap:wrap;gap:4px;padding:6px;border-bottom:1px solid #ddd;background:#f7f7f7}
.sim-chat-views[hidden]{display:none}
.sim-chat-views button{border:1px solid #bbb;background:#fff;border-radius:12px;padding:2px 10px;font:inherit;cursor:pointer}
.sim-chat-views button[aria-pressed="true"]{background:#2b5f8a;color:#fff;border-color:#2b5f8a}
.sim-chat-list{flex:1;overflow-y:auto;overflow-x:hidden;padding:8px;display:flex;flex-direction:column;gap:6px;min-width:0}
.sim-chat[data-shape="whatsapp"] .sim-chat-list{background:#efeae2}
.sim-chat[data-shape="plain"] .sim-chat-list{background:#fafafa}
.sim-chat-row{display:flex;flex-direction:column;max-width:80%;min-width:0;padding:6px 9px;border-radius:8px;background:#fff;box-shadow:0 1px 1px rgba(0,0,0,.08);overflow-wrap:anywhere;word-break:break-word}
.sim-chat-row[data-side="left"]{align-self:flex-start}
.sim-chat-row[data-side="right"]{align-self:flex-end;background:#d9fdd3}
.sim-chat-row[data-side="center"]{align-self:center;background:#fff4c2}
.sim-chat[data-shape="plain"] .sim-chat-row[data-side="right"]{background:#e3ecf7}
.sim-chat-who{font-size:12px;font-weight:600;color:#2b5f8a}
.sim-chat-text{white-space:pre-wrap}
.sim-chat-meta{align-self:flex-end;font-size:11px;color:#667781}
.sim-chat-buttons{display:flex;flex-direction:column;gap:3px;margin-top:4px}
.sim-chat-buttons span,.sim-chat-listbtn{display:block;text-align:center;color:#027eb5;border-top:1px solid #e3e3e3;padding-top:3px}
.sim-chat-list-sec{font-size:12px;color:#555;margin-top:3px}
.sim-chat-divider{align-self:stretch;text-align:center;font-size:12px;color:#54656f;display:flex;align-items:center;gap:6px;min-width:0;overflow-wrap:anywhere}
.sim-chat-divider::before,.sim-chat-divider::after{content:"";flex:1;border-top:1px solid #b9c1c6}
.sim-chat-unknown{align-self:stretch;text-align:center;font-size:12px;color:#777;background:#e5e5e5;border-radius:6px;padding:3px 6px;overflow-wrap:anywhere}
.sim-chat-empty{align-self:center;color:#888;font-size:12px;padding:12px}
`;

const STATUS = { sent: '✓', delivered: '✓✓', read: '✓✓ 읽음', failed: '! 실패' };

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

/** 줄 하나 → DOM. */
function rowNode(doc, row, bubble) {
  if (row.type === 'divider') {
    return el(doc, 'div', { class: 'sim-chat-divider', 'data-chat-divider': '1', 'data-from': row.from, role: 'separator', text: row.text });
  }
  if (row.type === 'unknown') {
    return el(doc, 'div', { class: 'sim-chat-unknown', 'data-chat-unknown': row.kind || '?', text: row.text });
  }
  const kids = [
    el(doc, 'span', { class: 'sim-chat-who', text: row.label }),
    el(doc, 'span', { class: 'sim-chat-text', text: row.text }),
  ];
  if (row.buttons?.length) kids.push(el(doc, 'div', { class: 'sim-chat-buttons' }, row.buttons.map((b) => el(doc, 'span', { text: b }))));
  if (row.list) {
    for (const sec of row.list.sections) {
      kids.push(el(doc, 'div', { class: 'sim-chat-list-sec', text: `${sec.title ? `${sec.title}: ` : ''}${sec.rows.map((r) => r.title).join(' / ')}` }));
    }
    if (row.list.button) kids.push(el(doc, 'span', { class: 'sim-chat-listbtn', text: `☰ ${row.list.button}` }));
  }
  const meta = [bubble.show_time ? row.time : '', row.status ? STATUS[row.status] ?? row.status : ''].filter(Boolean).join(' ');
  if (meta) kids.push(el(doc, 'span', { class: 'sim-chat-meta', text: meta }));
  return el(doc, 'div', {
    class: 'sim-chat-row', 'data-chat-row': '1', 'data-from': row.from, 'data-kind': row.kind, 'data-side': row.side,
    title: rowText(row),
  }, kids);
}

/**
 * 대화 레인 하나. 셸은 이 객체만 다룬다 — mount() · update(messages) · rewind(그때의 messages) · setView(id) · snapshot(step).
 * @param lane manifest lanes[] 의 kind:"chat" 한 칸
 * @param opts.document DOM 문서(시험에서 바꿔 끼움) · opts.messages 처음 말 목록 · opts.view 처음 보기
 */
export function createChatLane(lane, { document: doc = globalThis.document, messages = [], view = null } = {}) {
  if (!doc) throw new Error('document 가 없다');
  let msgs = messages;
  let current = view;
  let root = null;

  function draw() {
    if (!root) return;
    const { settings, rows } = chatRows(lane, msgs, { view: current });
    root.dataset.shape = settings.bubble.shape;
    root.dataset.view = current ?? '';
    const bar = root.querySelector('.sim-chat-views');
    bar.replaceChildren();
    if (settings.views.length) {
      const opts = [{ id: null, label: '모두' }, ...settings.views.map((v) => ({ id: v.id, label: v.label || v.id }))];
      for (const o of opts) {
        const b = el(doc, 'button', { type: 'button', 'data-chat-view': o.id ?? '', 'aria-pressed': String(o.id === current), text: o.label });
        b.addEventListener('click', () => api.setView(o.id));
        bar.append(b);
      }
    }
    bar.hidden = !settings.views.length;
    const list = root.querySelector('.sim-chat-list');
    list.replaceChildren(...(rows.length
      ? rows.map((r) => rowNode(doc, r, settings.bubble))
      : [el(doc, 'div', { class: 'sim-chat-empty', 'data-chat-empty': '1', text: '아직 말이 없습니다' })]));
    // 최근 말이 보이게 맨 아래로(붙은 뒤에야 높이가 생기므로 다음 그림 때 한 번 더)
    list.scrollTop = list.scrollHeight;
    if (typeof globalThis.requestAnimationFrame === 'function') globalThis.requestAnimationFrame(() => { list.scrollTop = list.scrollHeight; });
  }

  const api = {
    kind: 'chat',
    id: lane?.id ?? null,
    mount() {
      ensureStyle(doc);
      root = el(doc, 'div', { class: 'sim-chat', 'data-chat-lane': lane?.id ?? '', 'aria-label': lane?.label ?? '' }, [
        el(doc, 'div', { class: 'sim-chat-views', role: 'group' }),
        el(doc, 'div', { class: 'sim-chat-list', role: 'log' }),
      ]);
      draw();
      return root;
    },
    update(next) { msgs = Array.isArray(next) ? next : []; draw(); },
    rewind(seen) { api.update(seen); }, // 앞 단계로 — 그때 떠 있던 말만 (화면은 말 목록 그대로라 이것으로 충분하다)
    setView(id) { chatRows(lane, msgs, { view: id }); current = id; draw(); },
    get view() { return current; },
    snapshot(step = null) {
      const make = (w, h) => Object.assign(doc.createElement('canvas'), { width: w, height: h });
      return chatSnapshot(lane, msgs, { step, view: current, makeCanvas: make });
    },
  };
  return api;
}
