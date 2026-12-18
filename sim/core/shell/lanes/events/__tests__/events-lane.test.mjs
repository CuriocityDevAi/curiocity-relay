// M2-1218-A · U11 · 이벤트 레인(출처 6종 · 모르는 종류 · 정렬 · 거르기 · 가림 · 빈 목록 · 사진). 실행: cd sim && npm run test:unit
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { eventRows, eventsSettings, eventsWarnings, rowText, visibleEvent, maskText, phoneLike, SOURCE_KINDS, KIND_MARK, MASK } from '../model.mjs';
import { eventsSnapshot } from '../snapshot.mjs';
import { createEventsLane } from '../render.mjs';
import { laneMaker } from '../../index.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PLANS = path.resolve(HERE, '../../../../../../docs/plans/sim-contract-v3');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const { lane, events } = readJson(path.join(HERE, 'fixtures/six-sources.json'));
const kindOf = Object.fromEntries(lane.events.sources.map((s) => [s.name, s.kind]));
// 가려야 할 가짜 값(픽스처에서 꺼냄 · 시험에 따로 박지 않는다)
const seven = readJson(path.join(HERE, 'fixtures/review-seven.json'));
const { forms } = readJson(path.join(HERE, 'fixtures/review-forms.json'));
const SECRETS = ['+620000000001', '가짜 주소 1', 'fake-token-abc', 'Bearer fake-xyz', '+62 0000 0000 02', '가릴 메모'];

function fakeCanvas() {
  const drawn = [];
  return {
    drawn,
    make: (w, h) => ({
      width: w, height: h,
      getContext: () => ({ fillRect() {}, fillText: (t) => drawn.push(t), set fillStyle(_) {}, set font(_) {}, set textBaseline(_) {} }),
      toDataURL: (type) => `data:${type};base64,ZmFrZQ==`,
    }),
  };
}

/** 견본 설정 전부의 events 레인(앱 수 · 레인 수 무관). */
function exampleEventLanes() {
  const out = [];
  for (const f of fs.readdirSync(PLANS).filter((x) => x.endsWith('.example.json'))) {
    const j = readJson(path.join(PLANS, f));
    const apps = j.manifest ? [j.manifest] : (j.adapters ?? []).map((a) => a.manifest ?? a).filter(Boolean);
    for (const m of apps) for (const l of m.lanes ?? []) if (l.kind === 'events') out.push({ file: f, lane: l });
  }
  return out;
}

/** body 하나를 선언 목록(body 아래 길)으로 보이게 한 결과. */
function shown(body, show, mask = []) {
  const src = { name: 'a', kind: 'queue', show: show.map((d) => (typeof d === 'string' ? `body.${d}` : { ...d, path: `body.${d.path}` })) };
  return visibleEvent({ source: 'a', body }, src, eventsSettings({ sources: [src], row: { columns: [{ key: 'at', label: 't' }] } }), mask).body;
}

describe('이벤트 레인 · 출처 종류 6개', () => {
  it('계약 v3 출처 종류 6개를 모두 안다 · 각 종류에 줄 표지가 있다', () => {
    assert.deepEqual([...SOURCE_KINDS], ['webhook_in', 'webhook_out', 'queue', 'outbox', 'clock', 'http_log']);
    for (const k of SOURCE_KINDS) assert.ok(KIND_MARK[k], k);
  });

  it('픽스처에 6종이 다 있고 각각 보통 줄(event)로 그려진다', () => {
    const { rows } = eventRows(lane, events);
    const seen = new Set(rows.filter((r) => r.type === 'event').map((r) => r.source_kind));
    assert.deepEqual([...seen].sort(), [...SOURCE_KINDS].sort());
    for (const r of rows.filter((x) => x.type === 'event')) {
      assert.equal(r.source_kind, kindOf[r.source]);
      assert.equal(r.mark, KIND_MARK[r.source_kind]);
    }
  });

  it('칸은 설정 row.columns 순서 · 라벨대로 · 시각 칸은 HH:MM:SS', () => {
    const { rows } = eventRows(lane, events);
    for (const r of rows) assert.deepEqual(r.cells.map((c) => c.label), lane.events.row.columns.map((c) => c.label));
    const first = rows[0];
    assert.equal(first.cells.find((c) => c.key === 'at').value, '01:00:00');
    assert.equal(first.cells.find((c) => c.key === 'name').value, 'callback');
  });

  it('칸 값이 겉에 없으면 body 안에서 찾는다(show 에 선언했을 때만)', () => {
    const l = { ...lane, events: { ...lane.events, row: { columns: [{ key: 'at', label: 't' }, { key: 'status', label: 's' }] } } };
    const r = eventRows(l, events).rows.find((x) => x.source === 'cb-in');
    assert.equal(r.cells[1].value, 'ok');
    const hidden = { ...l, events: { ...l.events, sources: l.events.sources.map((s) => ({ ...s, show: [] })) } };
    assert.equal(eventRows(hidden, events).rows.find((x) => x.source === 'cb-in').cells[1].value, MASK);
  });
});

describe('이벤트 레인 · 모르는 것은 회색 한 줄(빠지지 않음)', () => {
  it('모르는 출처 종류 → unknown "모르는 출처 종류 (<kind>)"', () => {
    const { rows } = eventRows(lane, events);
    const u = rows.find((r) => r.source === 'future');
    assert.equal(u.type, 'unknown');
    assert.equal(u.text, `모르는 출처 종류 (${kindOf.future})`);
  });

  it('설정에 없는 출처 → unknown "설정에 없는 출처 (•••)" · 출처 이름도 값이라 가린다 · 출처 칸이 없어도', () => {
    const { rows } = eventRows(lane, [...events, { at: 1, name: 'x' }]);
    assert.equal(rows.length, events.length + 1);
    assert.equal(rows.find((r) => r.source === MASK).text, `설정에 없는 출처 (${MASK})`);
    assert.ok(!JSON.stringify(rows).includes('ghost') && !JSON.stringify(rows).includes('boo'));
    assert.equal(rows.find((r) => r.source == null).text, '설정에 없는 출처 (출처 없음)');
    assert.match(rowText(rows.find((r) => r.source === MASK)), /^\[\d\d:\d\d:\d\d\] \(설정에 없는 출처/);
  });
});

describe('이벤트 레인 · 시간 순 정렬', () => {
  it('설계심 시계(at) 순 · 같은 시각이면 들어온 순서', () => {
    const { rows } = eventRows(lane, events);
    const expect = events.map((e, i) => ({ e, i })).sort((a, b) => Date.parse(a.e.at) - Date.parse(b.e.at) || a.i - b.i).map(({ e }) => (kindOf[e.source] ? e.source : MASK));
    assert.deepEqual(rows.map((r) => r.source), expect);
    // 같은 시각(01:00:00) 둘은 들어온 순서(cb-in 먼저)
    assert.deepEqual(rows.slice(0, 2).map((r) => r.source), ['cb-in', 'call-out']);
  });

  it('뒤섞어 넣어도 같은 시각 아닌 줄들의 순서는 같다', () => {
    const a = eventRows(lane, events).rows.map((r) => r.at);
    const b = eventRows(lane, [...events].reverse()).rows.map((r) => r.at);
    assert.deepEqual(a, b);
  });

  it('row.time = wall 이면 wall_at 기준(없으면 at)', () => {
    const l = { ...lane, events: { ...lane.events, row: { ...lane.events.row, time: 'wall' } } };
    const { rows } = eventRows(l, events.slice(0, 2));
    assert.deepEqual(rows.map((r) => r.source), ['out', 'cb-in']);
    assert.equal(rows[0].time, '09:00:00');
  });

  it('시각을 못 읽으면 들어온 순서 · 숫자(ms) 시각도 받는다', () => {
    const { rows } = eventRows(lane, [{ source: 'tick', at: 'nope' }, { source: 'tick', at: 2000 }, { source: 'tick', at: 1000 }]);
    assert.equal(rows[0].time, MASK); // 시각 꼴이 아닌 글은 보이지 않는다
    assert.deepEqual(rows.slice(1).map((r) => r.time), ['00:00:01', '00:00:02']);
  });
});

describe('이벤트 레인 · 출처별 거르기 · 단계', () => {
  for (const s of lane.events.sources) {
    it(`출처 ${s.name} 만 고르면 그 출처 줄만`, () => {
      const { rows } = eventRows(lane, events, { sources: [s.name] });
      assert.equal(rows.length, events.filter((e) => e.source === s.name).length);
      assert.ok(rows.every((r) => r.source === s.name));
    });
  }

  it('여러 출처 · 빈 거르기([]) → 해당 줄만 / 0줄', () => {
    assert.equal(eventRows(lane, events, { sources: ['jobs', 'out'] }).rows.length, 2);
    assert.equal(eventRows(lane, events, { sources: [] }).rows.length, 0);
  });

  it('step 을 주면 그 단계까지만', () => {
    assert.equal(eventRows(lane, events, { step: 1 }).rows.length, events.filter((e) => e.step <= 1).length);
  });
});

describe('이벤트 레인 · 가림(주소 · 전화번호 · 토큰)', () => {
  it('원본 JSON(raw) · 칸 · 글 어디에도 가짜 비밀값이 없다 · 가림 표지가 있다', () => {
    const { rows } = eventRows(lane, events, { mask: lane.snapshot.mask });
    const all = JSON.stringify(rows) + rows.map(rowText).join('\n');
    for (const x of SECRETS) assert.ok(!all.includes(x), `가려야 함: ${x}`);
    assert.ok(all.includes(MASK));
  });

  it('가리지 않을 칸은 그대로(시각 · 이벤트 이름 · 번호 · 상태)', () => {
    const r = eventRows(lane, events).rows.find((x) => x.source === 'out');
    assert.equal(r.raw.ref, 'T-1');
    assert.equal(r.raw.body.id, 'T-1');
    assert.equal(r.raw.at, events[0].at);
  });

  it('원본 이벤트는 바뀌지 않는다', () => {
    const before = JSON.stringify(events);
    eventRows(lane, events, { mask: ['note'] });
    assert.equal(JSON.stringify(events), before);
  });

  it('선언한 칸이라도 가림 이름 · 설정 mask 이름 · 번호 꼴이면 가린다', () => {
    const body = { phone_number: '1', access_token: 'a', extra: 'e', n: 3, list: ['+1 555 000 1111'], auth: 'Bearer q', keep: 'hello' };
    assert.deepEqual(shown(body, ['phone_number', 'access_token', 'extra', 'n', 'list[]', 'auth', 'keep'], ['extra']),
      { phone_number: MASK, access_token: MASK, extra: MASK, n: 3, list: [MASK], auth: MASK, keep: 'hello' });
  });
});

describe('이벤트 레인 · 가림 고침 1차(M1-1218-B 리뷰 7꼴 × 줄 글 · 펼친 원본 · 사진 JSON · 사진 png 글)', () => {
  const four = (rows, shot, drawn) => ({
    '줄 글': rows.map(rowText).join('\n') + rows.map((r) => r.text).join('\n'),
    '펼친 원본': rows.map((r) => JSON.stringify(r.raw, null, 2)).join('\n'),
    '사진 JSON': JSON.stringify(shot.json),
    '사진 png 글': drawn.join('\n'),
  });

  it('7꼴 모두 네 곳 어디에도 가짜 비밀값이 없다', () => {
    const { rows } = eventRows(lane, seven.events);
    assert.equal(rows.length, 7);
    const c = fakeCanvas();
    const shot = eventsSnapshot({ ...lane, snapshot: { format: 'png+json', last_n: 7 } }, seven.events, { makeCanvas: c.make });
    assert.equal(shot.count, 7);
    for (const [where, text] of Object.entries(four(rows, shot, c.drawn))) {
      for (const x of seven.secrets) assert.ok(!text.includes(x), `${where} 에 보임: ${x}`);
      assert.ok(text.includes(MASK), `${where} 에 가림 표지 없음`);
    }
  });

  it('꼴마다 가린 모양(그 부분만 가림 · 낱말은 남김)', () => {
    const raw = Object.fromEntries(eventRows(lane, seven.events).rows.map((r) => [r.name, r.raw]));
    assert.equal(raw.f1.summary, `paid by ${MASK}`);
    assert.equal(raw.f2.body.memo, `손님에게 ${MASK} 로 연락함`);
    assert.equal(raw.f3.body.msg, `call ${MASK} now`);
    assert.equal(raw.f4.body.to, MASK);
    assert.deepEqual(raw.f5.body.raw_headers, [['Authorization', MASK], ['Accept', 'json']]);
    assert.equal(raw.f6.body.headers['X-Auth'], MASK);
    assert.equal(raw.f7.summary, `Authorization: Bearer ${MASK}`);
    assert.equal(raw.f7.body.line, `Authorization: Bearer ${MASK}`);
  });

  it('금액 · 시각(epoch) · 주문 번호 · 천 단위 금액은 가리지 않는다', () => {
    const { rows } = eventRows(lane, seven.events);
    const all = JSON.stringify(rows.map((r) => r.raw)) + rows.map(rowText).join('\n');
    for (const x of seven.keep) assert.ok(all.includes(x), `남아야 함: ${x}`);
  });

  it('번호 규칙 — 9자리 이상 · + 로 시작하면 늘 · 금액 · epoch · 날짜 · 식별자 뒤는 둔다 · 애매하면 가림', () => {
    for (const x of ['+62 800 0000 0077', '080000000077', '0800-0000-0077', '6280000000077', '(021) 555-01234', '8123456789']) assert.ok(phoneLike(x), x);
    for (const x of ['10493000', '10.493.000', '10,493,000.50', '10493000.50', '1765000000', '1765000000000', '2026-12-18 10', '12345']) assert.ok(!phoneLike(x), x);
    assert.equal(maskText('주문 #1234567890 · ORD-1234567890 · x_1234567890'), '주문 #1234567890 · ORD-1234567890 · x_1234567890');
    assert.equal(maskText('2026-12-18 10:00:00 에 0800 0000 0077 로'), `2026-12-18 10:00:00 에 ${MASK} 로`);
    assert.equal(maskText('token=abc · Cookie: s=1 · basic dXNlcg=='), `token=${MASK} · Cookie: ${MASK} · basic ${MASK}`);
  });

  it('숫자 값 — 선언했어도 9자리 이상 정수는 시각 · 금액 이름이거나 kind:id 일 때만 남긴다', () => {
    const body = { to: 6280000000077, at: 1765000000000, sent_at: 1765000000000, amount: 1049300000, order_id: 123456789012, user_id: 6280000000077, qty: 3, n: 12345678, list: [6280000000077] };
    assert.deepEqual(shown(body, ['to', 'at', 'sent_at', 'amount', { path: 'order_id', kind: 'id' }, 'user_id', 'qty', 'n', 'list[]']),
      { ...body, to: MASK, user_id: MASK, list: [MASK] });
  });

  it('가림 이름 — auth · credential · session 계열 칸 · [이름, 값] · {name, value} 헤더는 선언해도 가린다', () => {
    const body = { 'X-Auth': 'a', credentials: { u: 'x' }, session_id: 's', hdr: [['Cookie', 'c=1'], ['X-Session', 'q'], ['Accept', 'json']], obj: [{ key: 'X-Api-Key', value: 'k' }, { key: 'Accept', value: 'json' }] };
    assert.deepEqual(shown(body, ['X-Auth', 'credentials.u', { path: 'session_id', kind: 'id' }, 'hdr[][]', 'obj[].key', 'obj[].value']),
      { 'X-Auth': MASK, credentials: { u: MASK }, session_id: MASK, hdr: [['Cookie', MASK], ['X-Session', MASK], ['Accept', 'json']], obj: [{ key: 'X-Api-Key', value: MASK }, { key: 'Accept', value: 'json' }] });
  });
});

describe('이벤트 레인 · 선언한 칸만 보이기(첫째 그물)', () => {
  it('선언 안 한 칸은 이름만 남고 값은 ••• — 글 · 숫자 · 참거짓 · 배열 · 깊은 칸', () => {
    const body = { id: 'A-1', plain: '평범한 글', n: 1, b: true, z: null, arr: ['x', 2], deep: { a: [{ ok: 'v', no: '숨김' }] } };
    assert.deepEqual(shown(body, ['id', 'deep.a[].ok']),
      { id: 'A-1', plain: MASK, n: MASK, b: MASK, z: MASK, arr: [MASK, MASK], deep: { a: [{ ok: 'v', no: MASK }] } });
  });

  it('묶음 이름만 선언하면 안쪽 값은 안 보인다 · 점 든 칸 이름으로 길을 흉내 낼 수 없다', () => {
    assert.deepEqual(shown({ c: { who: '홍' }, 'a.b': '샘', a: { b: '보임' } }, ['c', 'a.b']), { c: { who: MASK }, [MASK]: MASK, a: { b: '보임' } });
  });

  it('칸 이름 자리에 자료가 들면 이름도 가린다(번호 · 토큰 · 글) · 겹쳐도 줄지 않는다', () => {
    assert.deepEqual(Object.keys(shown({ '6280000000077': 1, 'eyJmYWtl.eyJ': 2, '가짜 이름': 3, ok_key: 4 }, [])).sort(), ['ok_key', MASK, `${MASK} (2)`, `${MASK} (3)`].sort());
  });

  it('show 가 없는 출처 · 설정에 없는 출처 · 모르는 종류 → 값 전부 •••', () => {
    const ev = { at: 1, name: 'n-val', ref: 'r-val', summary: 's-val', body: { a: 'b-val', l: ['l-val'] } };
    const l = { ...lane, events: { ...lane.events, sources: [{ name: 'no-show', kind: 'queue' }, { name: 'odd', kind: 'pigeon', show: ['name', 'body.a'] }] } };
    const { rows } = eventRows(l, ['no-show', 'odd', 'src-val'].map((source) => ({ ...ev, source })));
    const all = JSON.stringify(rows) + rows.map(rowText).join('');
    for (const x of ['n-val', 'r-val', 's-val', 'b-val', 'l-val', 'src-val']) assert.ok(!all.includes(x), x);
    for (const r of rows) assert.equal(r.raw.body.a, MASK);
  });

  it('body 안에 줄 칸과 같은 이름이 있어도 선언 없이는 안 보인다(사람 이름 name)', () => {
    const r = eventRows(lane, [{ at: 1, source: 'jobs', body: { name: '가짜 사람' } }]).rows[0];
    assert.equal(r.cells.find((c) => c.key === 'name').value, MASK);
  });

  it('시각 칸에 번호 · 문장이 들어와도 안 보인다', () => {
    for (const at of [6280000000077, '080000000077', 'call 1 Budi', '2026-12-18 Budi']) {
      const { rows } = eventRows(lane, [{ at, source: 'tick', name: 'x' }]);
      assert.equal(rows[0].time, MASK);
      assert.ok(!JSON.stringify(rows).includes(String(at)), String(at));
    }
  });

  it('짜 맞춘 칸(parts) — 선언한 값만 잇고 · 없는 칸은 건너뛰고 · 선언 안 한 칸은 •••', () => {
    const l = { events: { sources: [{ name: 'a', kind: 'queue', show: [{ path: 'body.order_id', kind: 'id' }, 'body.st'] }], row: { columns: [{ key: 'summary', label: '요약', parts: ['body.order_id', 'body.none', 'body.st', 'body.who'] }] } } };
    const r = eventRows(l, [{ at: 1, source: 'a', summary: '가짜 사람 앞', body: { order_id: '123456789012', st: 'ok', who: '가짜 사람' } }]).rows[0];
    assert.equal(r.cells[0].value, `123456789012 · ok · ${MASK}`);
    assert.equal(r.text, r.cells[0].value);
    assert.equal(r.raw.summary, MASK);
  });

  it('설정 검사 — 자유 문장을 보이기로 하면 경고 한 줄 · 틀린 길 · 통째(*) · 모르는 kind 는 알린다', () => {
    assert.equal(eventsWarnings(lane).filter((w) => w.includes('자유 문장')).length, 1);
    const mk = (show) => ({ events: { sources: [{ name: 'a', kind: 'queue', show }], row: { columns: [{ key: 'at', label: 't' }] } } });
    assert.deepEqual(eventsWarnings(mk(['body.status'])), []);
    assert.equal(eventsWarnings(mk([{ path: 'body.free', kind: 'text' }, 'body.note'])).length, 1);
    assert.match(eventsWarnings(mk(['body.customer_phone'])).join(), /늘 가려지는/);
    for (const bad of [['body.*'], ['*'], [''], ['a..b'], ['[]'], [{ path: 'a', kind: 'raw' }], 'body.a']) assert.throws(() => eventsSettings(mk(bad)), Error, JSON.stringify(bad));
  });
});

/** 글만 모으는 작은 가짜 문서 — 진짜 render.mjs 를 브라우저 없이 돌려 화면 글 · 속성을 전부 받아 적는다. */
function fakeDocument() {
  class El {
    constructor(tag) { Object.assign(this, { tag, kids: [], attrs: {}, dataset: {}, style: {}, on: {}, className: '', own: '', scrollTop: 0, scrollHeight: 0 }); }
    set textContent(v) { this.own = String(v); this.kids = []; }
    get textContent() { return this.own + this.kids.map((k) => k.textContent).join(''); }
    setAttribute(k, v) { this.attrs[k] = v; }
    append(...n) { this.kids.push(...n); }
    replaceChildren(...n) { this.kids = n; }
    addEventListener(t, f) { this.on[t] = f; }
    all() { return [this, ...this.kids.flatMap((k) => k.all())]; }
    querySelectorAll(sel) { return this.all().filter((n) => n.className.split(' ').includes(sel.slice(1))); }
    querySelector(sel) { return this.querySelectorAll(sel)[0] ?? null; }
    dump() { return this.all().map((n) => [n.own, ...Object.values(n.attrs), ...Object.values(n.dataset)].join('\n')).join('\n'); }
  }
  return { createElement: (t) => new El(t), getElementById: () => null, head: new El('head') };
}

/** 네 곳의 글: 줄 글(화면) · 펼친 원본(화면) · 사진 JSON · 사진 png 글. 화면 두 곳은 진짜 render.mjs 를 돌린다. */
function fourPlaces(l, evs) {
  const doc = fakeDocument();
  const laneApi = createEventsLane(l, { document: doc, events: evs });
  const root = laneApi.mount();
  const line = root.dump();
  for (let i = 0; i < evs.length; i += 1) root.querySelectorAll('.sim-events-toggle')[i].on.click();
  const raws = root.querySelectorAll('.sim-events-raw');
  assert.equal(raws.length, evs.length);
  const c = fakeCanvas();
  const shot = eventsSnapshot({ ...l, snapshot: { ...l.snapshot, format: 'png+json', last_n: evs.length } }, evs, { makeCanvas: c.make });
  assert.equal(shot.count, evs.length);
  return { '줄 글': line, '펼친 원본': raws.map((n) => n.textContent).join('\n'), '사진 JSON': JSON.stringify(shot.json), '사진 png 글': c.drawn.join('\n') };
}

describe('이벤트 레인 · 리뷰 2차 꼴(B3 · B4 · B5) × 네 곳', () => {
  const laneFor = (f, declared) => {
    const p = f.paths ?? [`body.${f.key ?? 't'}`];
    return { id: 'x', label: 'x', events: {
      sources: [{ name: 'a', kind: 'queue', show: declared ? p.map((x) => ({ path: x, kind: f.kind ?? 'value' })) : [] }],
      row: { columns: [{ key: 'at', label: 't' }, { key: 'made', label: 'm', parts: p }] },
    } };
  };
  const unq = (t) => t.replaceAll('\\n', '\n');
  for (const f of forms) {
    it(`${f.id} — 선언한 칸: 그물 · 선언 안 한 칸: 전부 가림`, () => {
      const evs = [{ at: 1000, source: 'a', body: { [f.key ?? 't']: f.value } }];
      for (const [where, t] of Object.entries(fourPlaces(laneFor(f, true), evs))) {
        const text = unq(t);
        for (const x of f.hide) assert.ok(!text.includes(x), `${where} 에 보임: ${x}\n${text}`);
        for (const x of f.keep ?? []) assert.ok(text.includes(x), `${where} 에 없음: ${x}\n${text}`);
      }
      for (const [where, text] of Object.entries(fourPlaces(laneFor(f, false), evs))) {
        for (const x of [...f.hide, ...(f.keep ?? [])].filter((y) => y.length > 3)) assert.ok(!text.includes(x), `선언 안 함 · ${where}: ${x}`);
        assert.ok(text.includes(MASK), where);
      }
    });
  }
});

describe('이벤트 레인 · 무작위 이벤트 200개 — 선언 안 한 값이 네 곳에 0번', () => {
  // 씨앗 고정(mulberry32) — 빨강이 나면 그대로 다시 낼 수 있다.
  const rng = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (const seed of [1, 2, 3]) {
    it(`씨앗 ${seed}`, () => {
      const r = rng(seed); const int = (n) => Math.floor(r() * n); const any = (a) => a[int(a.length)];
      const secrets = []; const visible = [];
      let n = 0;
      const value = () => {
        n += 1; const u = String(100000 + n);
        const v = any([
          () => `+62800${u}77`, () => `0800 ${u} 77`, () => Number(`62800${u}77`), () => `가짜 사람 ${u}`, () => `가짜 길 ${u} 번지`,
          () => `eyJ${u}.eyJx.zz`, () => `Bearer q${u}`, () => `note ${u} / 080${u}99`, () => `${u}@mail.test`, () => Number(`4${u}`), () => `ORD-${u}`, () => `{"token":"k${u}"}`,
        ])();
        secrets.push(u); return v;
      };
      const keys = ['a', 'b', 'items', 'who', 'to', 'id', 'order_id', 'name', 'summary', 'at', 'status', 'note', 'x-h', 'ok'];
      const tree = (d) => {
        const k = int(d > 3 ? 1 : 4);
        if (k === 0 || k === 1) return value();
        if (k === 2) return Array.from({ length: 1 + int(3) }, () => tree(d + 1));
        return Object.fromEntries(Array.from({ length: 1 + int(4) }, () => [any(keys), tree(d + 1)]));
      };
      const l = { id: 'x', label: 'x', events: {
        sources: [{ name: 's1', kind: 'queue', show: [{ path: 'body.shown.order_id', kind: 'id' }, 'body.shown.list[].state'] }, { name: 's2', kind: 'http_log' }, { name: 's3', kind: 'odd', show: ['body.a'] }],
        row: { columns: [{ key: 'at', label: 't' }, { key: 'name', label: 'n' }, { key: 'order', label: 'o', parts: ['body.shown.order_id', 'body.shown.list[].state', 'body.a'] }] },
      } };
      const evs = Array.from({ length: 200 }, (_, i) => {
        const source = any(['s1', 's1', 's2', 's3', 'ghost']);
        const ok = String(900000000000 + i); const st = `st${i}z`;
        if (source === 's1') visible.push(ok, st);
        else secrets.push(ok, st);
        const body = { ...(Object.fromEntries(Array.from({ length: 4 }, () => [any(keys), tree(0)]))), shown: { order_id: ok, list: [{ state: st, extra: tree(1) }] } };
        return { at: 1765000000000 + i, source, name: source === 's1' ? 'evt' : value(), summary: value(), ref: value(), body };
      });
      assert.ok(secrets.length > 1000, `숨길 값 ${secrets.length}`);
      for (const [where, text] of Object.entries(fourPlaces(l, evs))) {
        const leaked = secrets.filter((x) => text.includes(x));
        assert.deepEqual(leaked, [], `${where} 에 샌 값 ${leaked.length}`);
        for (const x of visible) assert.ok(text.includes(x), `${where} 에 선언한 값 없음: ${x}`);
      }
    });
  }

  it('그리는 쪽 · 사진 쪽은 원본 이벤트를 직접 읽지 않는다(eventRows 한 길)', () => {
    for (const f of ['render.mjs', 'snapshot.mjs']) {
      const src = fs.readFileSync(path.join(HERE, '..', f), 'utf8');
      assert.doesNotMatch(src, /\b(evs|events)\s*(\[|\.(map|filter|at|find|forEach|slice)\b)/, f);
      assert.match(src, /eventRows\(/, f);
    }
  });
});

describe('이벤트 레인 · 빈 목록 · 설정 오류', () => {
  it('빈 목록 · 목록이 아닌 값 → 줄 0', () => {
    assert.equal(eventRows(lane, []).rows.length, 0);
    assert.equal(eventRows(lane, null).rows.length, 0);
    assert.equal(eventRows(lane, [null, 3]).rows.length, 0);
  });

  it('sources · row.columns 가 없으면 조용히 넘어가지 않고 알린다', () => {
    assert.throws(() => eventsSettings({ events: { sources: [], row: { columns: [{ key: 'at', label: 't' }] } } }), /sources/);
    assert.throws(() => eventsSettings({ events: { sources: [{ name: 'a', kind: 'clock' }], row: { columns: [] } } }), /row\.columns/);
    assert.throws(() => eventsSettings({ events: { sources: [{ name: 'a' }], row: { columns: [{ key: 'at', label: 't' }] } } }), /kind/);
  });
});

describe('이벤트 레인 · 단계 사진(png + JSON)', () => {
  it('기본 = 최근 last_n 줄 png + JSON · 비밀값 가림', () => {
    const c = fakeCanvas();
    const shot = eventsSnapshot(lane, events, { makeCanvas: c.make });
    assert.equal(shot.format, 'png+json');
    assert.match(shot.png, /^data:image\/png;base64,/);
    assert.equal(shot.count, Math.min(lane.snapshot.last_n, events.length));
    assert.equal(shot.json.length, shot.count);
    const want = eventRows(lane, events).rows.slice(-lane.snapshot.last_n).map((r) => r.seq);
    assert.deepEqual(shot.json.map((r) => r.at), eventRows(lane, events).rows.filter((r) => want.includes(r.seq)).map((r) => r.at));
    const all = JSON.stringify(shot.json) + c.drawn.join('\n');
    for (const x of SECRETS) assert.ok(!all.includes(x), `가려야 함: ${x}`);
  });

  it('snapshot 칸이 없으면 events 기본(png+json · 12줄)', () => {
    const { snapshot, ...bare } = lane;
    const shot = eventsSnapshot(bare, events, { makeCanvas: fakeCanvas().make });
    assert.equal(shot.format, 'png+json');
    assert.equal(shot.last_n, 12);
    assert.equal(shot.count, events.length);
  });

  it('png+text · 단계 · 거르기 반영', () => {
    const l = { ...lane, snapshot: { format: 'png+text', last_n: 3 } };
    const shot = eventsSnapshot(l, events, { step: 2, sources: ['jobs', 'out'], makeCanvas: fakeCanvas().make });
    assert.equal(shot.json, undefined);
    assert.equal(shot.text.split('\n').length, 2);
  });

  it('사진 함수 · 인자 이름에 화면 틀 · 앱 레인 이름이 없다(레인 무관)', () => {
    const src = fs.readFileSync(path.join(HERE, '../snapshot.mjs'), 'utf8');
    const sigs = [...src.matchAll(/(?:export\s+)?function\s+(\w+)\s*\(([^)]*)\)/g)].map((m) => `${m[1]} ${m[2]}`).join(' ');
    assert.ok(sigs.includes('eventsSnapshot'));
    assert.doesNotMatch(sigs, /iframe|\bpos\b|\bcd\b/i);
  });
});

describe('이벤트 레인 · 견본 설정 · 레인 종류 연결', () => {
  it('events 종류 → 이벤트 레인 만들기', () => {
    assert.equal(typeof laneMaker('events'), 'function');
    assert.equal(laneMaker('events').name, 'createEventsLane');
  });

  it('견본 설정 전부의 events 레인이 설정 읽기 · 줄 만들기를 통과한다(앱 수 · 레인 수 무관)', () => {
    const all = exampleEventLanes();
    assert.ok(all.length >= 3, `견본 events 레인 ${all.length}개`);
    for (const { file, lane: l } of all) {
      const s = eventsSettings(l);
      const evs = s.sources.map((src, i) => ({ at: 1000 * (s.sources.length - i), source: src.name, name: `e${i}` }));
      const { rows } = eventRows(l, evs);
      assert.equal(rows.length, evs.length, file);
      for (const r of rows) assert.equal(r.type, SOURCE_KINDS.includes(r.source_kind) ? 'event' : 'unknown', `${file} ${r.source}`);
      assert.deepEqual(rows.map((r) => r.at), [...evs].map((e) => e.at).sort((a, b) => a - b), file);
    }
  });

  it('견본 설정의 선언 — 모든 출처에 show 가 있고 · 번호 · 이름 · 주소 · 토큰 칸이 없고 · 경고 0', () => {
    const bad = /phone|address|alamat|street|email|token|secret|auth|wa_?id|wamid|customer|recipient|profile|msisdn|(first|last|full)_?name|(^|\.)(from|to|text|title|note|reason|metadata)($|[.[])/i;
    for (const { file, lane: l } of exampleEventLanes()) {
      assert.deepEqual(eventsWarnings(l), [], file);
      const declared = new Set();
      for (const s of l.events.sources) {
        assert.ok(Array.isArray(s.show), `${file} ${s.name} show 없음`);
        for (const d of s.show) { const p = d.path ?? d; declared.add(p); assert.doesNotMatch(p, bad, `${file} ${s.name}`); }
      }
      for (const c of l.events.row.columns) {
        assert.doesNotMatch(c.key, bad, file);
        for (const p of c.parts ?? []) assert.ok(declared.has(p), `${file} parts ${p} 가 어느 show 에도 없다`);
      }
    }
  });

  it('견본 설정에 진짜 같은 이벤트를 넣어도 개인정보는 네 곳에 0 · 주문 번호는 보인다', () => {
    const hide = ['0000077', '가짜 사람', '가짜 길', 'fake-tok', 'fake-sig', '안녕하세요'];
    const body = {
      order_id: '123456789012', dialog_id: '6280000000077', link_token: 'fake-tok', customer_name: '가짜 사람', customer_phone: '+6280000000077', signature_key: 'fake-sig',
      customer: { name: '가짜 사람', address: '가짜 길 1' }, total: { amount: 10493000, currency: 'IDR' }, line_items: [{ sku: 'S-1', title: '가짜 사람 케이크', quantity: 1 }],
      to: '6280000000077', type: 'text', text: { body: '안녕하세요 가짜 사람' }, status: 'ready', purpose: 'preorder',
      entry: [{ changes: [{ value: { contacts: [{ profile: { name: '가짜 사람' }, wa_id: '6280000000077' }], messages: [{ from: '6280000000077', type: 'text', text: { body: '안녕하세요' } }] } }] }],
    };
    for (const { file, lane: l } of exampleEventLanes()) {
      const evs = l.events.sources.map((s, i) => ({ at: 1000 * i, source: s.name, name: s.kind, summary: '가짜 사람 +6280000000077', body }));
      for (const [where, text] of Object.entries(fourPlaces(l, evs))) {
        for (const x of hide) assert.ok(!text.includes(x), `${file} ${where}: ${x}`);
        assert.ok(text.includes('123456789012'), `${file} ${where}: 주문 번호`);
      }
    }
  });
});
