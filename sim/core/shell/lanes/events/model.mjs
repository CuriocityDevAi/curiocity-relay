// M2-1218-A · U11 · 이벤트 레인의 "무엇을 그릴지" (DOM 없음 · 순수 함수).
// 입력 = 레인 설정(manifest lanes[] 의 kind:"events" 한 칸) + 이벤트 목록 [{ at, source, name?, summary?, body?, step?, wall_at?, ... }]
// 출력 = 줄 목록(rows). 그리는 쪽(render.mjs) · 사진(snapshot.mjs) 이 이것만 읽는다.
// 값은 설정이 선언한 칸(row.columns · sources[].show)만 보인다 — visibleEvent 하나가 네 곳(줄 글 · 펼친 원본 · 사진 JSON · 사진 png)을 다 맡는다.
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

// ── 둘째 그물 ── 보이기로 "선언한" 글 · 숫자 값에만 씌운다. 첫째 그물 = visibleEvent(선언 안 한 값은 꼴과 상관없이 •••).

/** 선언했어도 늘 가리는 칸 이름(주소 · 전화번호 · 토큰 · 비밀 · 인증 · 세션). 설정 snapshot.mask 의 칸 이름이 여기에 더해진다. */
const ALWAYS_MASK = /(address|phone|msisdn|wa_?id|token|jwt|secret|password|passwd|auth|credential|session|cookie|api[_-]?key|signature)/i;
/** 글 안의 Bearer · Basic 토큰 → 토큰 부분만 가림("Bearer •••"). */
const BEARER_IN = /\b(bearer|basic)(\s+)[A-Za-z0-9._~+/=:-]+/gi;
/** 홀로 있는 JWT(eyJ 로 시작하는 토막들). */
const JWT_IN = /(?<![A-Za-z0-9])eyJ[\w-]*(?:\.[\w-]*)*/g;
/** 글 안의 "가림이름: 값" · "가림이름=값" · 글로 된 JSON {"가림이름":"값"} → 값만 가림. */
const NAMED_IN = new RegExp(`(${ALWAYS_MASK.source}[\\w-]*)(\\\\*["']?\\s*[:=]\\s*)(?!(?:bearer|basic)\\s)(\\\\*"[^"]*"|'[^']*'|[^\\s,;&}]+)`, 'gi');
/** 글 안에서 먼저 떼어 두는 것: 날짜(시각) · 천 단위 금액 · 소수 금액. 나머지 숫자 덩어리만 번호인지 본다. */
const SAFE_IN = /(?<!\d|\d-)(?:19|20)\d{2}-[01]\d-[0-3]\d(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,6})?)?(?:Z|[+-]\d{2}:\d{2})?)?(?!\d|-\d)|(?<![\d.,+-]|\d )[1-9]\d{0,2}(?:([.,])\d{3})(?:\1\d{3})*(?:[.,]\d{1,2})?(?![\d-]|[.,]\d| \d)|(?<![\d.,+-]|\d )[1-9]\d*\.\d{1,2}(?![\d-]|[.,]\d| \d)/g;
/** 번호 후보: 숫자 사이에 공백 · 괄호 · 점 · 줄표가 섞인 덩어리(여는 괄호까지 같이 가린다). */
const NUMBER_IN = /\(?\+?\d[\d\s().+-]{7,}\d/g;
const MIN_PHONE_DIGITS = 9;
const PHONE_HEAD = /^(?:0|62)\d{7,}$/;
const digitsOf = (t) => t.replace(/\D/g, '');
/** 긴 숫자를 그대로 두는 칸 이름(시각 · 금액 · 개수). 식별 번호는 설정에서 kind:"id" 로 선언한다. */
const NUMBER_OK_KEY = /(^|[_-])(at|ts|time|timestamp|date|epoch|ms|amount|total|subtotal|price|cost|fee|qty|quantity|count|seq|duration|size)$/i;

const EPOCH_LO_S = 946684800; // 2000-01-01
const EPOCH_HI_S = 4102444800; // 2100-01-01
function isEpoch(n) {
  const d = String(Math.trunc(Math.abs(n))).length;
  if (d === 10) return n >= EPOCH_LO_S && n < EPOCH_HI_S;
  if (d === 13) return n >= EPOCH_LO_S * 1000 && n < EPOCH_HI_S * 1000;
  return false;
}

/** 날짜 · 금액을 떼어 낸 글 토막에서 번호 꼴만 가린다. 9자리 이상이면 가림(길이 상한 없음 · 애매하면 가림). */
function maskChunks(part, before = '') {
  return part.replace(NUMBER_IN, (m, at) => {
    if (digitsOf(m).length < MIN_PHONE_DIGITS) return m;
    if (/^\d+$/.test(m) && isEpoch(Number(m))) return m;
    // 글자 · # · _ · - · / 바로 뒤면 식별 번호로 보고 첫 토막만 둔다(0 · 62 로 시작하는 번호 꼴이면 그래도 가림) · 나머지는 다시 본다
    const prev = at > 0 ? part[at - 1] : before;
    if (/[\w#/-]/.test(prev) && /^\d/.test(m)) {
      const head = /^[\d.-]+/.exec(m)[0];
      const pieces = [digitsOf(head), ...head.split(/\D+/)];
      if (!pieces.some((p) => PHONE_HEAD.test(p))) return head + maskChunks(m.slice(head.length));
    }
    return MASK;
  });
}

function maskNumbers(text) {
  let out = ''; let from = 0;
  for (const m of text.matchAll(SAFE_IN)) {
    if (/^62/.test(m[0]) && digitsOf(m[0]).length >= 11) continue; // 62.812.345.678 = 점 찍은 번호일 수 있음
    out += maskChunks(text.slice(from, m.index), text[from - 1]) + m[0];
    from = m.index + m[0].length;
  }
  return out + maskChunks(text.slice(from), text[from - 1]);
}

/** 숫자 덩어리 하나가 번호로 보여 가릴 것인가. */
export const phoneLike = (chunk) => maskNumbers(String(chunk).trim()) !== String(chunk).trim();

/** 글 한 줄 가리기 — JWT · Bearer/Basic · "가림이름: 값" · 번호 꼴 부분만 바꾼다. */
export function maskText(text) {
  if (typeof text !== 'string' || !text) return text;
  return maskNumbers(text
    .replace(JWT_IN, MASK)
    .replace(BEARER_IN, (_, w, sp) => `${w}${sp}${MASK}`)
    .replace(NAMED_IN, (m, name, _inner, sep) => `${name}${sep}${MASK}`));
}

/** 선언한 값 하나에 둘째 그물. kind:"id" 는 그물을 안 씌운다 — 단 공백 없는 한 토막(64자 이하)일 때만 식별 번호로 친다. */
function netValue(v, key, kind) {
  if (v === null || typeof v === 'boolean') return v;
  if (typeof v !== 'string' && typeof v !== 'number') return MASK;
  const t = String(v);
  if (kind === 'id' && /^[\w#:./-]{1,64}$/.test(t)) return v;
  if (/^[1-9]\d*$/.test(t) && key != null && NUMBER_OK_KEY.test(key)) return v;
  return maskText(t) === t ? v : typeof v === 'number' ? MASK : maskText(t);
}

// ── 첫째 그물 ── 선언한 칸 길

const KINDS = ['id', 'value', 'text'];
/** 길 글 → 토막. "body.items[].sku" → ['body','items',ARR,'sku']. 배열 한 칸 = []. 통째로 보이기(*)는 없다. */
const ARR = Symbol('[]');
function pathSegs(path) {
  const segs = [];
  for (const part of String(path).split('.')) {
    const m = /^([^[\]*]*)((?:\[\])*)$/.exec(part);
    if (!m || (!m[1] && !m[2]) || (!m[1] && segs.length === 0)) throw new Error(`칸 길을 못 읽는다 (${JSON.stringify(path)}) — 꼴: body.items[].sku · 통째로 보이기(*)는 없다`);
    if (m[1]) segs.push(m[1]);
    for (let i = 0; i < m[2].length / 2; i += 1) segs.push(ARR);
  }
  return segs;
}
const asDecl = (d) => (typeof d === 'string' ? { path: d } : d);

/** 선언한 칸 나무. 끝 마디의 kind 만 값이 보인다(id 선언이 하나라도 있으면 id). */
function declTree(settings, src) {
  const root = new Map();
  if (!src || !Array.isArray(src.show)) return root; // 선언(show)이 없는 출처 = 값 전부 가림
  const decls = [...settings.columns.filter((c) => !c.parts).map((c) => ({ path: c.key, kind: c.kind })), ...src.show.map(asDecl)];
  for (const d of decls) {
    let at = { kids: root };
    for (const seg of pathSegs(d.path)) {
      if (!at.kids.has(seg)) at.kids.set(seg, { kids: new Map(), kind: null });
      at = at.kids.get(seg);
    }
    at.kind = d.kind === 'id' || at.kind === 'id' ? 'id' : (d.kind ?? 'value');
  }
  return root;
}

/** 칸 이름은 남긴다. 단 이름 자리에 자료(번호 · 긴 토큰 · 글)가 든 꼴이면 이름도 가린다. 선언한 이름은 늘 남긴다. */
const plainKey = (k) => /^[A-Za-z_$][\w$-]{0,39}$/.test(k) && !/\d{5}/.test(k) && maskText(k) === k;

/**
 * ★ 이벤트 하나 → 보여도 되는 모양. 줄 글 · 펼친 원본 · 사진 JSON · 사진 png 가 전부 이 함수의 결과만 읽는다.
 * 선언한 칸만 값이 남고(둘째 그물 거침) 나머지는 칸 이름 + •••. 배열 · 깊은 칸도 같다. 원본은 건드리지 않는다.
 */
export function visibleEvent(ev, src, settings, mask = []) {
  const extra = new Set((Array.isArray(mask) ? mask : []).map((k) => String(k).toLowerCase()));
  const secretName = (k) => typeof k === 'string' && (ALWAYS_MASK.test(k) || extra.has(k.toLowerCase()));
  const known = src != null && SOURCE_KINDS.includes(src.kind);
  const walk = (v, node, key) => {
    if (Array.isArray(v)) {
      const pair = v.length === 2 && secretName(v[0]); // [이름, 값] 헤더 짝
      return v.map((x, i) => walk(x, pair && i === 1 ? null : node?.kids.get(ARR), key));
    }
    if (v && typeof v === 'object') {
      const pair = [v.name, v.key, v.header].some(secretName); // {name, value} 헤더 짝
      const out = [];
      const used = new Set();
      for (const [k, x] of Object.entries(v)) {
        const kid = secretName(k) ? null : node?.kids.get(k);
        let name = kid || plainKey(k) ? k : MASK;
        for (let n = 2; used.has(name); n += 1) name = `${MASK} (${n})`;
        used.add(name);
        out.push([name, walk(x, pair && /^(value|val)$/i.test(k) ? null : kid, k)]);
      }
      return Object.fromEntries(out);
    }
    return v === undefined || !node?.kind ? MASK : netValue(v, key, node.kind);
  };
  const root = { kids: known ? declTree(settings, src) : new Map(), kind: null };
  const out = walk(ev, root, null);
  // 겉봉 칸: 시각은 진짜 시각 꼴일 때만 · 출처는 설정에 적힌 이름일 때만
  for (const k of ['at', 'wall_at']) if (k in ev && root.kids.get(k)?.kind) out[k] = safeTime(ev[k]);
  if (src) out.source = src.name;
  return out;
}

const FREE_TEXT = /^(summary|message|msg|text|note|notes|memo|description|comment|content|title|subject|reason|body|caption)$/i;
/** 설정 검사 — 막지는 않고 경고 글을 낸다: 자유 문장을 보이기로 한 칸(사람 이름 · 주소는 그물이 못 잡는다) · 선언했어도 늘 가려지는 칸. */
export function eventsWarnings(lane) {
  const s = eventsSettings(lane);
  const decls = [...s.columns.filter((c) => !c.parts).map((c) => ({ path: c.key, kind: c.kind })), ...s.sources.flatMap((x) => (x.show ?? []).map(asDecl))];
  const last = (d) => pathSegs(d.path).filter((x) => x !== ARR).at(-1);
  const list = (f) => [...new Set(decls.filter(f).map((d) => d.path))].join(' · ');
  const free = list((d) => d.kind === 'text' || (d.kind !== 'id' && FREE_TEXT.test(last(d))));
  const secret = list((d) => ALWAYS_MASK.test(last(d)));
  const out = [];
  if (free) out.push(`경고: 자유 문장을 보이기로 했다 (${free}) — 사람 이름 · 주소는 못 가린다. 줄 칸의 parts 로 선언한 칸을 짜 맞추는 쪽을 쓴다`);
  if (secret) out.push(`경고: 선언해도 늘 가려지는 칸 (${secret})`);
  return out;
}

function checkDecl(d, where) {
  if (typeof d?.path !== 'string' || !d.path) throw new Error(`${where}: 칸 길(path)이 비었다 (${JSON.stringify(d)})`);
  if (d.kind !== undefined && !KINDS.includes(d.kind)) throw new Error(`${where}: kind 는 ${KINDS.join(' · ')} 중 하나 (${JSON.stringify(d)})`);
  pathSegs(d.path);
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
    if (s.show !== undefined && !Array.isArray(s.show)) throw new Error(`출처 ${s.name} 의 show 는 칸 길 목록이어야 한다`);
    for (const d of s.show ?? []) checkDecl(asDecl(d), `출처 ${s.name} 의 show`);
  }
  const columns = Array.isArray(ev.row?.columns) ? ev.row.columns : [];
  if (!columns.length) throw new Error('이벤트 레인 설정에 row.columns 가 1개 이상 있어야 한다');
  for (const c of columns) {
    if (typeof c?.key !== 'string' || !c.key || typeof c?.label !== 'string') throw new Error(`줄 칸에 key · label 이 있어야 한다 (${JSON.stringify(c)})`);
    if (c.parts === undefined) checkDecl({ path: c.key, kind: c.kind }, `줄 칸 ${c.key}`);
    else if (!Array.isArray(c.parts) || !c.parts.length) throw new Error(`줄 칸 ${c.key} 의 parts 는 칸 길 목록이어야 한다`);
    else for (const p of c.parts) checkDecl({ path: p }, `줄 칸 ${c.key} 의 parts`);
  }
  return {
    sources: ev.sources,
    columns,
    time: ev.row?.time === 'wall' ? 'wall' : 'sim_clock',
    collapse_body: ev.row?.collapse_body !== false,
  };
}

const ISO_TIME = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;
/** 시각 → 정렬 값. 숫자(ms) · ISO 글만 받는다. 시각 꼴이 아니면(번호 · 문장) null(입력 순서 유지 · 화면엔 •••). */
export function timeValue(at) {
  if (typeof at === 'number' && Number.isFinite(at)) return Math.abs(at) < 1e8 || isEpoch(at) ? at : null;
  if (typeof at === 'string' && ISO_TIME.test(at)) { const t = Date.parse(at); return Number.isNaN(t) ? null : t; }
  return null;
}
const safeTime = (at) => (at == null ? null : timeValue(at) == null ? MASK : at);

/** 줄 옆 시각 글(HH:MM:SS · 설계심 시계 = UTC 로 고정해 사진이 늘 같게). 시각 꼴이 아니면 •••. */
export function timeLabel(at) {
  const t = timeValue(at);
  if (t == null) return at == null ? '' : MASK;
  return new Date(t).toISOString().slice(11, 19);
}

/** 이 이벤트의 시각 — 설정 time 이 sim_clock(기본)이면 설계심 시계(at) · wall 이면 wall_at(없으면 at). */
export function eventTime(ev, time = 'sim_clock') {
  return time === 'wall' ? (ev?.wall_at ?? ev?.at ?? null) : (ev?.at ?? null);
}

/** 길을 따라 값 꺼내기(visibleEvent 결과에서만 부른다). 배열 칸([])은 값 목록. */
function pick(v, segs) {
  if (!segs.length) return v;
  const [seg, ...rest] = segs;
  if (seg === ARR) return Array.isArray(v) ? v.map((x) => pick(x, rest)).filter((x) => x !== undefined).flat(Infinity) : undefined;
  return v && typeof v === 'object' && Object.hasOwn(v, seg) ? pick(v[seg], rest) : undefined;
}
/** 칸 값 — 이벤트 겉 칸이 먼저 · 없으면 body 안(body 안 값은 show 에 body.<칸> 이 있어야 보인다). */
const cellValue = (shown, path) => pick(shown, pathSegs(path)) ?? pick(shown.body, pathSegs(path));

const show = (v) => (v == null ? '' : Array.isArray(v) && v.every((x) => x == null || typeof x !== 'object') ? v.map(show).join(', ') : typeof v === 'object' ? JSON.stringify(v) : String(v));
/** 짜 맞춘 칸(parts) — 선언한 칸 값들을 · 로 잇는다. 없는 칸은 건너뛴다. */
const joined = (shown, parts) => parts.map((p) => show(cellValue(shown, p))).filter(Boolean).join(' · ');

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

  const list = (Array.isArray(events) ? events : [])
    .map((e, i) => ({ e, i }))
    .filter(({ e }) => e && typeof e === 'object')
    .map(({ e, i }) => ({ e, i, t: timeValue(eventTime(e, s.time)) }))
    .filter(({ e }) => step == null || e.step == null || e.step <= step)
    .filter(({ e }) => only == null || only.has(e.source ?? ''))
    // 시각이 있으면 시각 순 · 같거나 없으면 들어온 순서 그대로
    .sort((a, b) => (a.t != null && b.t != null && a.t !== b.t ? a.t - b.t : a.i - b.i));

  const rows = list.map(({ e, i }) => {
    const src = byName.get(e.source) ?? null;
    const shown = visibleEvent(e, src, s, mask); // 아래로는 e 를 보지 않는다(시각 · 순번만)
    const at = safeTime(eventTime(e, s.time));
    const time = timeLabel(eventTime(e, s.time));
    const cells = s.columns.map((c) => ({ key: c.key, label: c.label, value: c.parts ? joined(shown, c.parts) : c.key === 'at' ? time : show(cellValue(shown, c.key)) }));
    const source = src ? src.name : e.source == null ? null : MASK;
    const base = { at, time, seq: i, source, name: shown.name ?? null, cells, raw: shown };
    if (!src) return { ...base, type: 'unknown', source_kind: null, text: `설정에 없는 출처 (${source ?? '출처 없음'})` };
    if (!SOURCE_KINDS.includes(src.kind)) return { ...base, type: 'unknown', source_kind: src.kind, text: `모르는 출처 종류 (${src.kind})` };
    const made = s.columns.filter((c) => c.parts).map((c) => joined(shown, c.parts)).find(Boolean);
    return { ...base, type: 'event', source_kind: src.kind, mark: KIND_MARK[src.kind], text: made ?? show(shown.summary ?? shown.name) };
  });
  return { settings: s, rows };
}

/** 줄 하나 → 글 한 줄(사진의 글 · 시험 비교용). */
export function rowText(row) {
  const cells = row.cells.filter((c) => c.key !== 'at' && c.value !== '').map((c) => `${c.label}=${c.value}`).join(' · ');
  if (row.type === 'unknown') return `[${row.time}] (${row.text})${cells ? ` ${cells}` : ''}`;
  return `[${row.time}] ${row.mark} ${row.source}${cells ? ` · ${cells}` : ''}`;
}
