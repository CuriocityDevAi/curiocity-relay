// M2-1218-A · U11 · 이벤트 레인의 "무엇을 그릴지" (DOM 없음 · 순수 함수).
// 입력 = 레인 설정(manifest lanes[] 의 kind:"events" 한 칸) + 이벤트 목록 [{ at, source, name?, summary?, body?, step?, wall_at?, ... }]
// 출력 = 줄 목록(rows). 그리는 쪽(render.mjs) · 사진(snapshot.mjs) 이 이것만 읽는다.
// 코어 코드라 앱 이름 · 업무 용어를 쓰지 않는다. 출처 이름 · 칸 라벨은 전부 설정에서 온다.

/** 계약 v3 출처 종류(manifest.v3.schema.json events_lane.sources[].kind). */
export const SOURCE_KINDS = Object.freeze(['webhook_in', 'webhook_out', 'queue', 'outbox', 'clock', 'http_log']);

/** 출처 종류 → 줄 앞 표지(짧은 글 · 색은 render 가 data-source-kind 로). */
export const KIND_MARK = Object.freeze({
  webhook_in: '→ 들어옴',
  webhook_out: '← 나감',
  queue: '⇢ 큐',
  outbox: '⇠ 내보냄',
  clock: '⏱ 시계',
  http_log: '↔ 요청',
});

export const MASK = '•••';

/** 늘 가리는 칸 이름(주소 · 전화번호 · 토큰 · 비밀). 설정 snapshot.mask 의 칸 이름이 여기에 더해진다. */
const ALWAYS_MASK = /(address|phone|msisdn|wa_?id|token|secret|password|passwd|authorization|cookie|api[_-]?key|signature)/i;
/** 칸 이름과 상관없이 값 생김새로 가리는 것: 전화번호 꼴 · Bearer 토큰. */
const PHONE_LIKE = /^\+?\d[\d\s().-]{7,}\d$/;
const BEARER_LIKE = /^bearer\s+\S+/i;

/** 레인 한 칸(또는 events 칸만)을 받아 events 설정을 꺼낸다. 필수 칸이 없으면 바로 알린다(조용히 빈 화면 금지). */
export function eventsSettings(lane) {
  const ev = lane && lane.events ? lane.events : lane;
  if (!ev || !Array.isArray(ev.sources) || ev.sources.length < 1) {
    throw new Error('이벤트 레인 설정에 sources 가 1개 이상 있어야 한다');
  }
  for (const s of ev.sources) {
    for (const k of ['name', 'kind']) {
      if (typeof s?.[k] !== 'string' || !s[k]) throw new Error(`출처 칸 ${k} 가 비었다 (${JSON.stringify(s)})`);
    }
  }
  const columns = Array.isArray(ev.row?.columns) ? ev.row.columns : [];
  if (!columns.length) throw new Error('이벤트 레인 설정에 row.columns 가 1개 이상 있어야 한다');
  for (const c of columns) {
    if (typeof c?.key !== 'string' || !c.key || typeof c?.label !== 'string') throw new Error(`줄 칸에 key · label 이 있어야 한다 (${JSON.stringify(c)})`);
  }
  return {
    sources: ev.sources,
    columns,
    time: ev.row?.time === 'wall' ? 'wall' : 'sim_clock',
    collapse_body: ev.row?.collapse_body !== false,
  };
}

/** 시각 → 정렬 값. 숫자(ms) · ISO 글 둘 다 받는다. 못 읽으면 null(입력 순서 유지). */
export function timeValue(at) {
  if (typeof at === 'number' && Number.isFinite(at)) return at;
  if (typeof at === 'string') { const t = Date.parse(at); return Number.isNaN(t) ? null : t; }
  return null;
}

/** 줄 옆 시각 글(HH:MM:SS · 설계심 시계 = UTC 로 고정해 사진이 늘 같게). */
export function timeLabel(at) {
  const t = timeValue(at);
  if (t == null) return at == null ? '' : String(at);
  return new Date(t).toISOString().slice(11, 19);
}

/** 이 이벤트의 시각 — 설정 time 이 sim_clock(기본)이면 설계심 시계(at) · wall 이면 wall_at(없으면 at). */
export function eventTime(ev, time = 'sim_clock') {
  return time === 'wall' ? (ev?.wall_at ?? ev?.at ?? null) : (ev?.at ?? null);
}

/** 가리기 함수 만들기 — 칸 이름(늘 가리는 것 + extra) · 값 생김새로 가린다. 원본은 건드리지 않고 새 값을 낸다. */
export function makeMasker(extra = []) {
  const keys = new Set((Array.isArray(extra) ? extra : []).map((k) => String(k).toLowerCase()));
  const keyHit = (k) => ALWAYS_MASK.test(k) || keys.has(String(k).toLowerCase());
  const valueHit = (v) => typeof v === 'string' && (PHONE_LIKE.test(v.trim()) || BEARER_LIKE.test(v.trim()));
  const walk = (v, key = null) => {
    if (key != null && keyHit(key) && v != null && typeof v !== 'object') return MASK;
    if (key != null && keyHit(key) && v != null && typeof v === 'object') return Array.isArray(v) ? v.map(() => MASK) : MASK;
    if (Array.isArray(v)) return v.map((x) => walk(x));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, k)]));
    return valueHit(v) ? MASK : v;
  };
  return walk;
}

/** 칸 값 꺼내기 — 이벤트 겉 칸이 먼저 · 없으면 body 안(한 단계 · 점 경로 a.b 도 받음). */
function cellValue(ev, key) {
  if (ev[key] !== undefined) return ev[key];
  const parts = key.split('.');
  let cur = ev.body;
  for (const p of parts) { if (cur == null || typeof cur !== 'object') return undefined; cur = cur[p]; }
  return cur;
}

const show = (v) => (v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v));

/**
 * 이벤트 목록 → 줄 목록.
 * @param lane    manifest 레인 한 칸(kind:"events") 또는 그 events 칸
 * @param events  이벤트 목록
 * @param opts.sources 보일 출처 이름들(거르기) · null 이면 전부
 * @param opts.step    이 단계까지의 이벤트만(이벤트의 step 이 없으면 늘 포함)
 * @param opts.mask    더 가릴 칸 이름(설정 snapshot.mask 와 같은 뜻)
 */
export function eventRows(lane, events, { sources = null, step = null, mask = [] } = {}) {
  const s = eventsSettings(lane);
  const byName = new Map(s.sources.map((x) => [x.name, x]));
  const only = sources == null ? null : new Set(Array.isArray(sources) ? sources : [sources]);
  const hide = makeMasker(mask);

  const list = (Array.isArray(events) ? events : [])
    .map((e, i) => ({ e, i }))
    .filter(({ e }) => e && typeof e === 'object')
    .map(({ e, i }) => ({ e, i, t: timeValue(eventTime(e, s.time)) }))
    .filter(({ e }) => step == null || e.step == null || e.step <= step)
    .filter(({ e }) => only == null || only.has(e.source ?? ''))
    // 시각이 있으면 시각 순 · 같거나 없으면 들어온 순서 그대로
    .sort((a, b) => (a.t != null && b.t != null && a.t !== b.t ? a.t - b.t : a.i - b.i));

  const rows = list.map(({ e, i }) => {
    const at = eventTime(e, s.time);
    const src = byName.get(e.source);
    const masked = hide(e);
    const cells = s.columns.map((c) => {
      if (c.key === 'at') return { key: c.key, label: c.label, value: timeLabel(at) };
      return { key: c.key, label: c.label, value: show(cellValue(masked, c.key)) };
    });
    const base = { at, time: timeLabel(at), seq: i, source: e.source ?? null, name: e.name ?? null, cells, raw: masked };
    if (!src) return { ...base, type: 'unknown', source_kind: null, text: `설정에 없는 출처 (${e.source ?? '출처 없음'})` };
    if (!SOURCE_KINDS.includes(src.kind)) return { ...base, type: 'unknown', source_kind: src.kind, text: `모르는 출처 종류 (${src.kind})` };
    return { ...base, type: 'event', source_kind: src.kind, mark: KIND_MARK[src.kind], text: show(masked.summary ?? masked.name ?? '') };
  });
  return { settings: s, rows };
}

/** 줄 하나 → 글 한 줄(사진의 글 · 시험 비교용). */
export function rowText(row) {
  const cells = row.cells.filter((c) => c.key !== 'at' && c.value !== '').map((c) => `${c.label}=${c.value}`).join(' · ');
  if (row.type === 'unknown') return `[${row.time}] (${row.text})${cells ? ` ${cells}` : ''}`;
  return `[${row.time}] ${row.mark} ${row.source}${cells ? ` · ${cells}` : ''}`;
}
