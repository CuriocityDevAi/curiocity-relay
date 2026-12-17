// M2-1218-A · U11 · 이벤트 레인(출처 6종 · 모르는 종류 · 정렬 · 거르기 · 가림 · 빈 목록 · 사진). 실행: cd sim && npm run test:unit
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { eventRows, eventsSettings, rowText, makeMasker, maskText, phoneLike, SOURCE_KINDS, KIND_MARK, MASK } from '../model.mjs';
import { eventsSnapshot } from '../snapshot.mjs';
import { laneMaker } from '../../index.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PLANS = path.resolve(HERE, '../../../../../../docs/plans/sim-contract-v3');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const { lane, events } = readJson(path.join(HERE, 'fixtures/six-sources.json'));
const kindOf = Object.fromEntries(lane.events.sources.map((s) => [s.name, s.kind]));
// 가려야 할 가짜 값(픽스처에서 꺼냄 · 시험에 따로 박지 않는다)
const seven = readJson(path.join(HERE, 'fixtures/review-seven.json'));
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

  it('칸 값이 겉에 없으면 body 안에서 찾는다', () => {
    const l = { ...lane, events: { ...lane.events, row: { columns: [{ key: 'at', label: 't' }, { key: 'status', label: 's' }] } } };
    const r = eventRows(l, events).rows.find((x) => x.source === 'cb-in');
    assert.equal(r.cells[1].value, 'ok');
  });
});

describe('이벤트 레인 · 모르는 것은 회색 한 줄(빠지지 않음)', () => {
  it('모르는 출처 종류 → unknown "모르는 출처 종류 (<kind>)"', () => {
    const { rows } = eventRows(lane, events);
    const u = rows.find((r) => r.source === 'future');
    assert.equal(u.type, 'unknown');
    assert.equal(u.text, `모르는 출처 종류 (${kindOf.future})`);
  });

  it('설정에 없는 출처 → unknown "설정에 없는 출처 (<name>)" · 출처 칸이 없어도', () => {
    const { rows } = eventRows(lane, [...events, { at: 1, name: 'x' }]);
    assert.equal(rows.length, events.length + 1);
    assert.equal(rows.find((r) => r.source === 'ghost').text, '설정에 없는 출처 (ghost)');
    assert.equal(rows.find((r) => r.source == null).text, '설정에 없는 출처 (출처 없음)');
    assert.match(rowText(rows.find((r) => r.source === 'ghost')), /^\[\d\d:\d\d:\d\d\] \(설정에 없는 출처/);
  });
});

describe('이벤트 레인 · 시간 순 정렬', () => {
  it('설계심 시계(at) 순 · 같은 시각이면 들어온 순서', () => {
    const { rows } = eventRows(lane, events);
    const expect = events.map((e, i) => ({ e, i })).sort((a, b) => Date.parse(a.e.at) - Date.parse(b.e.at) || a.i - b.i).map(({ e }) => e.source);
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
    assert.equal(rows[0].time, 'nope');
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

  it('칸 이름 · 값 생김새 둘 다로 가린다', () => {
    const m = makeMasker(['extra']);
    assert.deepEqual(m({ phone_number: '1', access_token: 'a', extra: 'e', n: 3, list: ['+1 555 000 1111'], auth: 'Bearer q', keep: 'hello' }),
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
    for (const x of ['+62 812 3456 7890', '081234567890', '0812-3456-7890', '6281234567890', '(021) 555-01234', '8123456789']) assert.ok(phoneLike(x), x);
    for (const x of ['10493000', '10.493.000', '10,493,000.50', '10493000.50', '1765000000', '1765000000000', '2026-12-18 10', '12345']) assert.ok(!phoneLike(x), x);
    assert.equal(maskText('주문 #1234567890 · ORD-1234567890 · x_1234567890'), '주문 #1234567890 · ORD-1234567890 · x_1234567890');
    assert.equal(maskText('2026-12-18 10:00:00 에 0812 3456 7890 로'), `2026-12-18 10:00:00 에 ${MASK} 로`);
    assert.equal(maskText('token=abc · Cookie: s=1 · basic dXNlcg=='), `token=${MASK} · Cookie: ${MASK} · basic ${MASK}`);
  });

  it('숫자 값 — 9자리 이상 정수는 칸 이름이 시각 · 금액 · 번호 꼴일 때만 남긴다', () => {
    const m = makeMasker();
    assert.deepEqual(m({ to: 6281234567890, at: 1765000000000, sent_at: 1765000000000, amount: 1049300000, order_id: 123456789012, qty: 3, n: 12345678, list: [6281234567890] }),
      { to: MASK, at: 1765000000000, sent_at: 1765000000000, amount: 1049300000, order_id: 123456789012, qty: 3, n: 12345678, list: [MASK] });
  });

  it('가림 이름 — auth · credential · session 계열 칸 · [이름, 값] 짝 헤더', () => {
    const m = makeMasker();
    assert.deepEqual(m({ 'X-Auth': 'a', credentials: { u: 'x' }, session_id: 's', hdr: [['Cookie', 'c=1'], ['X-Session', 'q'], ['Accept', 'json'], ['Accept', null]] }),
      { 'X-Auth': MASK, credentials: MASK, session_id: MASK, hdr: [['Cookie', MASK], ['X-Session', MASK], ['Accept', 'json'], ['Accept', null]] });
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
});
