// M2-1217-AR · U9 · 대화 레인(줄 고르기 · 넘김 구분선 · 보기 · 모르는 종류 · 빈 대화 · 사진). 실행: cd sim && npm run test:unit
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chatRows, chatSettings, rowText, visibleTo } from '../model.mjs';
import { chatSnapshot } from '../snapshot.mjs';
import { laneMaker, LANE_KINDS } from '../../index.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PLANS = path.resolve(HERE, '../../../../../../docs/plans/sim-contract-v3');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
// 견본 설정에서 chat 레인을 읽는다(라벨 · 참가자를 시험에 박지 않는다).
const example = readJson(path.join(PLANS, 'careagent.example.json'));
const lane = example.manifest.lanes.find((l) => l.kind === 'chat');
const { messages } = readJson(path.join(HERE, 'fixtures/three-party.messages.json'));
const P = Object.fromEntries(lane.chat.participants.map((p) => [p.id, p]));
const [VA, VB] = lane.chat.views;

// 캔버스 흉내 — 그린 글만 모은다.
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

describe('대화 레인 · 참가자 3명 한 줄', () => {
  it('설정의 참가자가 3명이고 말이 시각 순으로 한 줄에 놓인다', () => {
    assert.equal(lane.chat.participants.length, 3);
    const shuffled = [...messages].reverse();
    const { rows } = chatRows(lane, shuffled);
    assert.deepEqual(rows.map((r) => r.at), messages.map((m) => m.at));
    const speakers = new Set(rows.filter((r) => r.type === 'bubble').map((r) => r.from));
    assert.deepEqual([...speakers].sort(), Object.keys(P).sort());
  });

  it('말풍선 라벨 · 자리는 설정의 participants 에서 온다', () => {
    const { rows } = chatRows(lane, messages);
    for (const r of rows.filter((x) => x.type === 'bubble')) {
      assert.equal(r.label, P[r.from].label);
      assert.equal(r.side, P[r.from].side);
    }
  });

  it('넘김은 구분선 한 줄로 · 넘긴 쪽 → 받는 쪽 라벨이 글에 보인다', () => {
    const { rows } = chatRows(lane, messages);
    const div = rows.filter((r) => r.type === 'divider');
    assert.equal(div.length, 1);
    const h = messages.find((m) => m.kind === 'handoff');
    assert.match(div[0].text, new RegExp(`${P[h.from].label} → ${P[[].concat(h.to)[0]].label}`));
    assert.match(rowText(div[0]), /^── 넘김/);
  });

  it('text · button · list 를 그린다', () => {
    const { rows } = chatRows(lane, messages);
    const kinds = new Set(rows.filter((r) => r.type === 'bubble').map((r) => r.kind));
    for (const k of ['text', 'button', 'list']) assert.ok(kinds.has(k), k);
    const btn = rows.find((r) => r.kind === 'button');
    assert.deepEqual(btn.buttons, messages.find((m) => m.kind === 'button').buttons.map((b) => b.title));
    const list = rows.find((r) => r.kind === 'list');
    assert.equal(list.list.sections[0].rows.length, 2);
    assert.match(rowText(list), /\[목록/);
  });

  it('show_status 면 상태 표시를 싣는다', () => {
    const { rows } = chatRows(lane, messages);
    assert.equal(rows.find((r) => r.kind === 'button').status, 'read');
  });
});

describe('대화 레인 · views(한 사람 눈)', () => {
  it(`보기 2개가 설정에 있다`, () => assert.equal(lane.chat.views.length, 2));

  for (const v of [VA, VB]) {
    it(`${v.label} — 그 사람이 보내거나 받은 말만 · 자기 말은 오른쪽`, () => {
      const { rows, viewer } = chatRows(lane, messages, { view: v.id });
      assert.equal(viewer, v.as);
      const expected = messages.filter((m) => visibleTo(m, v.as));
      assert.ok(expected.length < messages.length, '보기가 무언가를 거른다');
      assert.deepEqual(rows.map((r) => r.at), expected.map((m) => m.at));
      for (const r of rows.filter((x) => x.type === 'bubble')) assert.equal(r.side, r.from === v.as ? 'right' : 'left');
    });
  }

  it('두 보기가 서로 다른 말을 본다 · 첫 보기는 넘김 안쪽 말을 못 본다', () => {
    const a = chatRows(lane, messages, { view: VA.id }).rows.map((r) => r.at);
    const b = chatRows(lane, messages, { view: VB.id }).rows.map((r) => r.at);
    assert.notDeepEqual(a, b);
    const inner = messages.find((m) => m.from !== VA.as && [].concat(m.to ?? []).length && ![].concat(m.to).includes(VA.as));
    assert.ok(inner && !a.includes(inner.at));
  });

  it('없는 보기는 조용히 넘어가지 않고 알린다', () => {
    assert.throws(() => chatRows(lane, messages, { view: 'nope' }), /views 에 없는 보기/);
  });
});

describe('대화 레인 · 모르는 종류 · 빈 대화 · 단계', () => {
  it('모르는 종류는 회색 한 줄 "그릴 수 없는 말 (<kind>)" — 빠지지 않는다', () => {
    const { rows } = chatRows(lane, [...messages, { at: '2026-12-17T03:09:00Z', from: 'customer', kind: 'sticker' }]);
    assert.equal(rows.length, messages.length + 1);
    const u = rows.at(-1);
    assert.equal(u.type, 'unknown');
    assert.equal(u.text, '그릴 수 없는 말 (sticker)');
  });

  it('bubble.rich 에 없는 종류도 그릴 수 없는 말로', () => {
    const narrow = { ...lane, chat: { ...lane.chat, bubble: { ...lane.chat.bubble, rich: ['text'] } } };
    const { rows } = chatRows(narrow, messages);
    assert.equal(rows.find((r) => r.kind === 'list').type, 'unknown');
    assert.equal(rows.find((r) => r.kind === 'text').type, 'bubble');
  });

  it('빈 대화 · 말 목록이 아닌 값 → 줄 0', () => {
    assert.equal(chatRows(lane, []).rows.length, 0);
    assert.equal(chatRows(lane, null).rows.length, 0);
  });

  it('참가자에 없는 사람의 말도 보인다(라벨에 표시)', () => {
    const { rows } = chatRows(lane, [{ at: 1, from: 'ghost', kind: 'text', text: 'x' }]);
    assert.match(rows[0].label, /알 수 없는 참가자 \(ghost\)/);
  });

  it('step 을 주면 그 단계까지의 말만', () => {
    const { rows } = chatRows(lane, messages, { step: 1 });
    assert.equal(rows.length, messages.filter((m) => m.step <= 1).length);
  });

  it('참가자가 2명 미만이면 설정 오류', () => {
    assert.throws(() => chatSettings({ chat: { participants: [P.customer] } }), /2명 이상/);
  });
});

describe('대화 레인 · 단계 사진(png + 글)', () => {
  it('최근 last_n 개를 png + 글로 · 주소는 가린다', () => {
    const c = fakeCanvas();
    const shot = chatSnapshot(lane, messages, { makeCanvas: c.make });
    assert.equal(shot.format, lane.snapshot.format);
    assert.match(shot.png, /^data:image\/png;base64,/);
    assert.equal(shot.count, Math.min(lane.snapshot.last_n, messages.length));
    assert.equal(typeof shot.text, 'string');
    assert.ok(shot.text.length > 0);
    for (const p of lane.chat.participants) if (p.address) {
      assert.ok(!shot.text.includes(p.address), '글에서 주소가 가려진다');
      assert.ok(!c.drawn.join('\n').includes(p.address), '그림에서 주소가 가려진다');
    }
  });

  it('png+json 이면 JSON(줄 목록)을 낸다 · 단계 · 보기 반영', () => {
    const l = { ...lane, snapshot: { format: 'png+json', last_n: 3 } };
    const shot = chatSnapshot(l, messages, { step: 2, view: VA.id, makeCanvas: fakeCanvas().make });
    assert.ok(Array.isArray(shot.json));
    assert.ok(shot.json.length <= 3);
    assert.equal(shot.text, undefined);
    const seen = new Set(messages.filter((m) => m.step <= 2 && visibleTo(m, VA.as)).map((m) => m.at));
    assert.ok(shot.json.every((r) => seen.has(r.at)));
  });

  it('주소를 선언하지 않은 번호 · 토큰도 사진의 글 · 그림 · JSON 어디에도 안 나간다(이벤트 레인과 같은 그물)', () => {
    const who = lane.chat.participants[0].id;
    const secrets = ['081234567890', '+62 812-3456-7891', 'eyJhbGciOi.eyJzdWIi.c2ln', 'abc123secret'];
    const list = [
      { at: 1, from: who, kind: 'text', text: `번호 ${secrets[0]} · ${secrets[1]}` },
      { at: 2, from: who, kind: 'button', text: `Bearer ${secrets[2]}`, buttons: [`전화 ${secrets[0]}`] },
      { at: 3, from: who, kind: 'list', text: `token=${secrets[3]}`, list: { button: secrets[0], sections: [{ title: secrets[0], rows: [{ title: secrets[1], description: secrets[0] }] }] } },
      { at: 4, from: '6281234567890', to: ['6281234567891'], kind: 'handoff', text: secrets[0] },
      { at: secrets[0], from: '6281234567890', kind: 'text', text: '주문 2개 · 45.000' },
    ];
    for (const format of ['png+text', 'png+json']) {
      const c = fakeCanvas();
      const shot = chatSnapshot({ ...lane, chat: { ...lane.chat, bubble: { shape: 'plain' } }, snapshot: { format } }, list, { makeCanvas: c.make });
      const out = [c.drawn.join('\n'), shot.text ?? '', JSON.stringify(shot.json ?? '')].join('\n');
      for (const x of [...secrets, '6281234567890', '6281234567891']) assert.ok(!out.includes(x), `${format} 에 ${x}`);
      assert.ok(out.includes('45.000'), '금액은 남는다');
    }
  });

  it('사진 함수 · 인자 이름에 화면 틀 · 앱 레인 이름이 없다(레인 무관)', () => {
    const src = fs.readFileSync(path.join(HERE, '../snapshot.mjs'), 'utf8');
    const sigs = [...src.matchAll(/(?:export\s+)?function\s+(\w+)\s*\(([^)]*)\)/g)].map((m) => `${m[1]} ${m[2]}`).join(' ');
    assert.ok(sigs.includes('chatSnapshot'));
    assert.doesNotMatch(sigs, /iframe|\bpos\b|\bcd\b/i);
  });
});

describe('레인 종류 → 그리는 모듈', () => {
  it('chat 은 대화 레인 · 아직 없는 종류는 null', () => {
    assert.deepEqual([...LANE_KINDS], ['web', 'chat', 'events', 'native']);
    assert.equal(typeof laneMaker('chat'), 'function');
    for (const k of ['web', 'native', 'nope', 'constructor']) assert.equal(laneMaker(k), null, k);
  });

  it('견본 설정 전부의 chat 레인이 설정 읽기를 통과한다(앱 수 · 레인 수 무관)', () => {
    let n = 0;
    for (const f of fs.readdirSync(PLANS).filter((x) => x.endsWith('.example.json'))) {
      const j = readJson(path.join(PLANS, f));
      const apps = j.manifest ? [j.manifest] : (j.adapters ?? []).map((a) => a.manifest ?? a).filter(Boolean);
      for (const m of apps) for (const l of m.lanes ?? []) if (l.kind === 'chat') { chatSettings(l); n += 1; }
    }
    assert.ok(n >= 1);
  });
});
