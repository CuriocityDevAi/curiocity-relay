// M2-1217-AR · U9 · 대화 레인의 "무엇을 그릴지" (DOM 없음 · 순수 함수).
// 입력 = 레인 설정(manifest lanes[] 의 kind:"chat" 한 칸) + 말 목록 [{ at, from, to?, kind, text|buttons|list, status?, step? }]
// 출력 = 줄 목록(rows). 그리는 쪽(render.mjs) · 사진(snapshot.mjs) 이 이것만 읽는다.
// 코어 코드라 앱 이름 · 업무 용어를 쓰지 않는다. 참가자 이름 · 라벨은 전부 설정에서 온다.

/** 그릴 줄 아는 말 종류. bubble.rich 가 있으면 그 안에 든 것만 그린다(text 는 늘 그림). */
export const KNOWN_KINDS = Object.freeze(['text', 'button', 'list']);
/** 말이 아니라 대화 흐름 표시(넘김 구분선). bubble.rich 와 무관하게 늘 그린다. */
export const HANDOFF_KIND = 'handoff';

/** 레인 한 칸(또는 chat 칸만)을 받아 chat 설정을 꺼낸다. 필수 칸이 없으면 바로 알린다(조용히 빈 화면 금지). */
export function chatSettings(lane) {
  const chat = lane && lane.chat ? lane.chat : lane;
  if (!chat || !Array.isArray(chat.participants) || chat.participants.length < 2) {
    throw new Error('대화 레인 설정에 participants 가 2명 이상 있어야 한다');
  }
  for (const p of chat.participants) {
    for (const k of ['id', 'role', 'label', 'side']) {
      if (typeof p[k] !== 'string' || !p[k]) throw new Error(`참가자 칸 ${k} 가 비었다 (${JSON.stringify(p)})`);
    }
  }
  return {
    participants: chat.participants,
    bubble: { shape: 'plain', show_time: false, show_status: false, ...(chat.bubble || {}) },
    views: Array.isArray(chat.views) ? chat.views : [],
    threads: chat.channel?.threads || 'one',
  };
}

const toList = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);

/** 시각 → 정렬 값. 숫자(ms) · ISO 글 둘 다 받는다. 못 읽으면 null(입력 순서 유지). */
function timeValue(at) {
  if (typeof at === 'number' && Number.isFinite(at)) return at;
  if (typeof at === 'string') { const t = Date.parse(at); return Number.isNaN(t) ? null : t; }
  return null;
}

/** 말풍선 옆 시각 글(HH:MM · 설계심 시계 = UTC 로 고정해 사진이 늘 같게). */
export function timeLabel(at) {
  const t = timeValue(at);
  if (t == null) return at == null ? '' : String(at);
  return new Date(t).toISOString().slice(11, 16);
}

/**
 * 한 참가자 눈에 이 말이 보이는가.
 * 보낸 사람이거나 · 받는 사람(to)에 들었거나 · to 가 없으면(모두에게) 보인다.
 */
export function visibleTo(msg, who) {
  if (msg.from === who) return true;
  const to = toList(msg.to);
  return to.length === 0 || to.includes(who);
}

/**
 * 말 목록 → 줄 목록.
 * @param lane  manifest 레인 한 칸(kind:"chat") 또는 그 chat 칸
 * @param messages 말 목록
 * @param opts.view  chat.views[].id · 없으면 전체(모든 참가자)
 * @param opts.step  이 단계까지의 말만(말의 step 이 없으면 늘 포함)
 */
export function chatRows(lane, messages, { view = null, step = null } = {}) {
  const s = chatSettings(lane);
  const byId = new Map(s.participants.map((p) => [p.id, p]));
  let viewer = null;
  if (view != null) {
    const v = s.views.find((x) => x.id === view);
    if (!v) throw new Error(`views 에 없는 보기: ${view}`);
    if (!byId.has(v.as)) throw new Error(`보기 ${view} 의 as(${v.as}) 가 참가자에 없다`);
    viewer = v.as;
  }
  const rich = Array.isArray(s.bubble.rich) && s.bubble.rich.length ? new Set(['text', ...s.bubble.rich]) : null;
  const who = (id) => byId.get(id)?.label ?? `알 수 없는 참가자 (${id})`;

  const list = (Array.isArray(messages) ? messages : [])
    .map((m, i) => ({ m, i, t: timeValue(m?.at) }))
    .filter(({ m }) => m && typeof m === 'object')
    .filter(({ m }) => step == null || m.step == null || m.step <= step)
    .filter(({ m }) => viewer == null || visibleTo(m, viewer))
    // 시각이 있으면 시각 순 · 같거나 없으면 들어온 순서 그대로
    .sort((a, b) => (a.t != null && b.t != null && a.t !== b.t ? a.t - b.t : a.i - b.i));

  const rows = list.map(({ m }) => {
    const base = { at: m.at ?? null, time: timeLabel(m.at), from: m.from ?? null, kind: String(m.kind ?? '') };
    if (m.kind === HANDOFF_KIND) {
      const to = toList(m.to);
      return { ...base, type: 'divider', to, text: `넘김 · ${who(m.from)} → ${to.map(who).join(', ') || '?'}${m.text ? ` · ${m.text}` : ''}` };
    }
    const known = KNOWN_KINDS.includes(m.kind) && (!rich || rich.has(m.kind));
    if (!known) return { ...base, type: 'unknown', text: `그릴 수 없는 말 (${base.kind || '종류 없음'})` };
    const p = byId.get(m.from);
    const side = viewer == null ? (p?.side ?? 'left') : (m.from === viewer ? 'right' : 'left');
    const row = { ...base, type: 'bubble', side, label: who(m.from), role: p?.role ?? null, text: m.text ?? '' };
    if (s.bubble.show_status && m.status) row.status = m.status;
    if (m.kind === 'button') row.buttons = toList(m.buttons).map((b) => (typeof b === 'string' ? b : b?.title ?? b?.id ?? '?'));
    if (m.kind === 'list') {
      const l = m.list || {};
      row.list = {
        button: l.button ?? '',
        sections: toList(l.sections).map((sec) => ({
          title: sec?.title ?? '',
          rows: toList(sec?.rows).map((r) => (typeof r === 'string' ? { title: r } : { title: r?.title ?? r?.id ?? '?', description: r?.description })),
        })),
      };
    }
    return row;
  });
  return { viewer, settings: s, rows };
}

/** 줄 하나 → 글 한 줄(사진의 글 · 시험 비교용). */
export function rowText(row) {
  if (row.type === 'divider') return `── ${row.text} ──`;
  if (row.type === 'unknown') return `(${row.text})`;
  const head = `${row.time ? `[${row.time}] ` : ''}${row.label}: ${row.text}`;
  const extra = [];
  if (row.buttons?.length) extra.push(`  [버튼] ${row.buttons.join(' | ')}`);
  if (row.list) {
    extra.push(`  [목록${row.list.button ? ` · ${row.list.button}` : ''}]`);
    for (const sec of row.list.sections) extra.push(`    ${sec.title ? `${sec.title}: ` : ''}${sec.rows.map((r) => r.title).join(' / ')}`);
  }
  return [head, ...extra].join('\n');
}
