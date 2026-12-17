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

/** 늘 가리는 칸 이름(주소 · 전화번호 · 토큰 · 비밀 · 인증 · 세션). 설정 snapshot.mask 의 칸 이름이 여기에 더해진다.
 *  주소는 칸 이름으로만 잡는다(alamat · street 같은 다른 이름 · 글 속 주소는 설정 snapshot.mask 에 칸 이름을 더해 가린다). */
const ALWAYS_MASK = /(address|phone|msisdn|wa_?id|token|secret|password|passwd|auth|credential|session|cookie|api[_-]?key|signature)/i;
/** 값 전체가 Bearer · Basic 토큰이면 통째로 가린다. */
const BEARER_LIKE = /^(bearer|basic)\s+\S+/i;
/** 글 안의 Bearer · Basic 토큰 → 토큰 부분만 가림("Bearer •••"). */
const BEARER_IN = /\b(bearer|basic)(\s+)[A-Za-z0-9._~+/=:-]+/gi;
/** 글 안의 "가림이름: 값" · "가림이름=값" → 값만 가림(예 "Authorization: xyz" · "token=abc"). */
const NAMED_IN = new RegExp(`(${ALWAYS_MASK.source}[\\w-]*)(\\s*[:=]\\s*)(?!(?:bearer|basic)\\s)("[^"]*"|[^\\s,;&]+)`, 'gi');
/** 글 안의 번호 후보: 앞이 글자 · # · _ · - · / 가 아니고(주문 번호 · 식별자 제외), 숫자로 끝나고 뒤가 글자 · : 가 아님(시각 제외). */
const NUMBER_IN = /(?<![\w#/-])\+?\d[\d\s().-]{7,}\d(?![\w:])/g;
/** 긴 정수(9자리 이상)를 그대로 두는 칸 이름(시각 · 금액 · 개수 · 번호). 그 밖의 칸 · 이름 없는 값이면 가린다(애매하면 가림). */
const NUMBER_OK_KEY = /(^|[_-])(at|ts|time|timestamp|date|epoch|ms|amount|total|subtotal|price|cost|fee|qty|quantity|count|seq|step|id|no|ref|duration|size|version)$|_(at|id|ms|no)$/i;
const MIN_PHONE_DIGITS = 9;

/** 9자리 이상 숫자 덩어리가 전화번호로 보여 가릴 것인가. 금액(천 단위 구분 · 소수 둘째 자리) · 시각(epoch 초/ms · 2000~2100년) · 날짜는 둔다. */
export function phoneLike(chunk) {
  const s = String(chunk).trim();
  const digits = s.replace(/\D/g, '');
  if (digits.length < MIN_PHONE_DIGITS || digits.length > 15) return false;
  if (s.startsWith('+')) return true; // + 로 시작하면 늘 번호
  if (/^\d{1,3}([.,]\d{3})+([.,]\d{1,2})?$/.test(s)) return false; // 10.493.000 · 10,493,000.50
  if (/^\d+[.,]\d{1,2}$/.test(s)) return false; // 10493000.50
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return false; // 날짜
  if (/^\d+$/.test(s) && isEpoch(Number(s))) return false;
  return true;
}
const EPOCH_LO_S = 946684800; // 2000-01-01
const EPOCH_HI_S = 4102444800; // 2100-01-01
function isEpoch(n) {
  const d = String(Math.trunc(Math.abs(n))).length;
  if (d === 10) return n >= EPOCH_LO_S && n < EPOCH_HI_S;
  if (d === 13) return n >= EPOCH_LO_S * 1000 && n < EPOCH_HI_S * 1000;
  return false;
}

/** 글 한 줄 가리기 — 번호 꼴 · Bearer/Basic · "가림이름: 값" 부분만 바꾼다. */
export function maskText(text) {
  if (typeof text !== 'string' || !text) return text;
  return text
    .replace(BEARER_IN, (_, w, sp) => `${w}${sp}${MASK}`)
    .replace(NAMED_IN, (m, name, _inner, sep) => `${name}${sep}${MASK}`)
    .replace(NUMBER_IN, (m) => (phoneLike(m) ? MASK : m));
}

/** 숫자 값 가리기 — 9자리 이상 정수는 칸 이름이 시각 · 금액 · 번호 꼴이 아니면 가린다. */
function numberHit(n, key) {
  if (!Number.isFinite(n) || !Number.isInteger(n)) return false;
  if (String(Math.abs(n)).length < MIN_PHONE_DIGITS) return false;
  return !(key != null && NUMBER_OK_KEY.test(String(key)));
}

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
  const walk = (v, key = null) => {
    if (key != null && keyHit(key) && v != null && typeof v !== 'object') return MASK;
    if (key != null && keyHit(key) && v != null && typeof v === 'object') return Array.isArray(v) ? v.map(() => MASK) : MASK;
    // [이름, 값] 짝(헤더 튜플) — 이름이 가림 이름이면 값을 가린다
    if (Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' && keyHit(v[0])) return [v[0], v[1] == null ? v[1] : MASK];
    if (Array.isArray(v)) return v.map((x) => walk(x));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, k)]));
    if (typeof v === 'number') return numberHit(v, key) ? MASK : v;
    if (typeof v === 'string') {
      const t = v.trim();
      if (BEARER_LIKE.test(t) || (/^\+?[\d\s().-]+$/.test(t) && phoneLike(t))) return MASK; // 값 전체가 토큰 · 번호
      return maskText(v);
    }
    return v;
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
    const base = { at, time: timeLabel(at), seq: i, source: e.source ?? null, name: masked.name ?? null, cells, raw: masked };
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
