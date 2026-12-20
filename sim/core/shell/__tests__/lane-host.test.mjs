// M0-1219-C · U5 — 레인 칸 끼우기의 순수한 부분. 실행: node --test sim/core/shell/__tests__/lane-host.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const APPS = [{ id: 'screen', label: '화면' }, { id: 'talk', label: '대화', kind: 'chat' }, { id: 'hooks', label: '이벤트', kind: 'events' }];
function load({ apps = APPS, steps = [], frameRefs = {}, off = [], room = null } = {}) {
  const store = new Map();
  const sessionStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
  const ctx = vm.createContext({ window: { sessionStorage }, sessionStorage, document: { querySelector: () => (room ? { clientWidth: room } : null) }, state: { config: { apps }, appIds: apps.map((a) => a.id).filter((id) => !off.includes(id)), offLaneIds: off, frame: Object.fromEntries(apps.map((a) => [a.id, { w: 800, h: 600 }])), shellFit: 0.5 }, frameRefs, walkRecord: () => ({ steps }), selectedApps: () => apps.filter((a) => !off.includes(a.id)), offApps: () => apps.filter((a) => off.includes(a.id)), laneLabel: (id) => apps.find((a) => a.id === id)?.label ?? id });
  vm.runInContext(fs.readFileSync(new URL('../lane-host.js', import.meta.url), 'utf8')
    + '\n;globalThis.__t = { mapWithLanes, isWebLane, webLaneIds, unpickableLanes, lanePickWhy, laneShow, lanePastSet, lanePastRead, laneView, rewindLanes, lanesWalkOn, laneUp, laneLayoutLoad, laneLayoutSave, laneSizeKeep, laneReset, lanesWrap, laneOrderOf, laneSwapped, laneFit, laneBigGrow };', ctx);
  return { t: ctx.__t, store, ctx };
}
const plain = (v) => JSON.parse(JSON.stringify(v));

describe('칸이 많을 때의 배치', () => {
  const some = (n) => Array.from({ length: n }, (_, i) => ({ id: 'l' + i, label: '칸' + i }));
  it('칸이 넷부터 줄을 바꾼다 · 꺼진 칸도 자리를 차지하니 센다', () => {
    assert.deepEqual([1, 2, 3, 4, 5].map((n) => load({ apps: some(n) }).t.lanesWrap()), [false, false, false, true, true]);
    assert.equal(load({ apps: some(4), off: ['l3'] }).t.lanesWrap(), true);
  });
  it('배율: 적으면 다 같은 배율 · 많으면 제 크기, 본문보다 넓을 때만 줄인다', () => {
    assert.equal(load({ apps: some(3), room: 400 }).t.laneFit('l0'), 0.5);
    assert.equal(load({ apps: some(5), room: 1000 }).t.laneFit('l0'), 1);
    assert.equal(load({ apps: some(5), room: 402 }).t.laneFit('l0'), 0.5);
  });
  it('순서: 기억이 없으면 설정대로 · 없어진 칸은 빼고 새 칸은 제자리에 · 깨진 기억은 버린다', () => {
    const { laneOrderOf } = load().t, ids = ['a', 'b', 'c', 'd'];
    assert.deepEqual(plain(laneOrderOf(null, ids)), ids);
    assert.deepEqual(plain(laneOrderOf(['d', 'gone', 'a', 'c', 'a'], ids)), ['d', 'b', 'a', 'c']);
    assert.deepEqual(plain(laneOrderOf('d', ids)), ids);
  });
  // 기억한 크기 — 저장소 · 화면 크기를 흉내 낸다.
  const remember = (size, off) => {
    const apps = some(5).map((a) => ({ ...a, frameDefault: { w: 400, h: 380 } }));
    const l = load({ apps, off }), kept = new Map([['sim.lanes.', JSON.stringify({ order: null, size })]]);
    Object.assign(l.ctx.window, { localStorage: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k) }, screen: { width: 1440, height: 900 } });
    l.ctx.state.frame = Object.fromEntries(apps.map((a) => [a.id, { w: 400, h: 380 }]));
    l.ctx.state.device = {};
    l.t.laneLayoutLoad();
    return { ...l, frames: l.ctx.state.frame, saved: () => JSON.parse(kept.get('sim.lanes.')).size };
  };
  it('꺼진 칸의 크기는 다른 칸을 바꿔 저장해도 남는다 · 설정에 없는 칸은 버린다', () => {
    const r = remember({ l4: { w: 502, h: 442 }, l0: { w: 450, h: 400 }, gone: { w: 1, h: 1 } }, ['l4']);
    r.t.laneSizeKeep('l1');
    assert.deepEqual(r.saved(), { l4: { w: 502, h: 442 }, l0: { w: 450, h: 400 }, l1: { w: 400, h: 380 } });
  });
  it('기억한 크기가 터무니없이 크면 화면에 맞는 데까지만 · 보통 크기는 그대로 · 깨진 값은 처음 크기', () => {
    const r = remember({ l0: { w: 99999, h: 99999 }, l1: { w: 1300, h: 1200 }, l2: { w: 'x', h: 3 } }, []);
    assert.deepEqual(plain([r.frames.l0, r.frames.l1, r.frames.l2]), [{ w: 1442, h: 2700 }, { w: 1300, h: 1200 }, { w: 400, h: 380 }]);
  });
  // M1-1219-BR: 설정이 big 을 단 칸(구성의 layout.big)은 첫 줄을 채우도록 1 ~ 2배로 처음 크기를 키운다 · 나머지는 제 크기.
  const grown = (bigIds, room, size) => {
    const apps = some(5).map((a) => ({ ...a, frameDefault: { w: 400, h: 380 }, ...(bigIds.includes(a.id) ? { big: true } : {}) }));
    const l = load({ apps, room }), kept = new Map(size ? [['sim.lanes.', JSON.stringify({ order: null, size })]] : []);
    Object.assign(l.ctx.window, { localStorage: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k) }, screen: { width: 1440, height: 900 } });
    l.ctx.state.frame = Object.fromEntries(apps.map((a) => [a.id, { w: 400, h: 380 }]));
    l.ctx.state.device = {};
    l.t.laneLayoutLoad();
    return { ...l, frames: plain(l.ctx.state.frame) };
  };
  it('큰 칸: 둘이 첫 줄을 채우게 키우고 나머지는 그대로 · [처음대로] 도 그 크기 · 기억한 크기가 이긴다', () => {
    const r = grown(['l0', 'l3'], 1216); // (1216 - 12 - 16) / (402 * 2) = 1.477…
    assert.deepEqual([r.frames.l0, r.frames.l3], [{ w: 591, h: 561 }, { w: 591, h: 561 }]);
    assert.deepEqual([r.frames.l1, r.frames.l2, r.frames.l4], [{ w: 400, h: 380 }, { w: 400, h: 380 }, { w: 400, h: 380 }]);
    assert.deepEqual(grown(['l0'], 1216, { l0: { w: 450, h: 400 } }).frames.l0, { w: 450, h: 400 });
  });
  it('큰 칸 배율은 1 ~ 2 · 큰 칸이 없거나 폭을 모르면 1 (하나짜리 앱과 같음)', () => {
    assert.equal(grown(['l0'], 9000).frames.l0.w, 800);
    assert.equal(grown(['l0', 'l1', 'l2'], 500).frames.l0.w, 400);
    assert.deepEqual(Object.values(grown([], 1216).frames).map((f) => f.w), [400, 400, 400, 400, 400]);
    assert.equal(load({ apps: some(5).map((a) => ({ ...a, big: true })), room: null }).t.laneBigGrow(some(5).map((a) => ({ ...a, big: true })), 0), 1);
  });
  it('자리 바꾸기: 둘만 바뀌고 나머지는 그대로', () => assert.deepEqual(plain(load().t.laneSwapped(['a', 'b', 'c', 'd'], 'a', 'd')), ['d', 'b', 'c', 'a']));
});

describe('화면이 떴는가', () => {
  const { t } = load();
  const box = (w = 10) => ({ getBoundingClientRect: () => ({ width: w, height: w }) });
  const page = ({ count = 3, text = '', marks = [], at = {} } = {}) => ({
    body: { innerText: text, querySelectorAll: () => ({ length: count }) },
    querySelectorAll: (css) => at[css] ?? (css.startsWith('input,') ? marks : []),
  });
  it('요소가 적어도 글이나 입력칸이 보이면 떴다', () => {
    assert.equal(t.laneUp(page({ text: 'Log in' })), true);
    assert.equal(t.laneUp(page({ marks: [box()] })), true);
  });
  it('빈 틀 · 안 보이는 입력칸만 있으면 아직이다 · 본문이 없어도 아직이다', () => {
    assert.equal(t.laneUp(page({ count: 4, text: ' \n' })), false);
    assert.equal(t.laneUp(page({ marks: [box(0)] })), false);
    assert.equal(t.laneUp({ body: null }), false);
  });
  it('글이 없어도 요소가 많으면 뜬 것으로 본다 (전과 같음)', () => assert.equal(t.laneUp(page({ count: 5 })), true));
  it('설정의 ready_when 이 있으면 그것이 보일 때만', () => {
    assert.equal(t.laneUp(page({ count: 50, text: 'loading' }), '#main'), false);
    assert.equal(t.laneUp(page({ at: { '#main': [box(0)] } }), '#main'), false);
    assert.equal(t.laneUp(page({ at: { '#main': [box()] } }), '#main'), true);
  });
});

describe('지도의 레인 칸', () => {
  const { t } = load();
  const app = (s) => t.mapWithLanes({ screens: [s] }).screens[0].app;
  it('lane 만 있으면 lane · app 만 있으면 app · 둘이 다르면 lane', () => {
    assert.equal(app({ id: 'a', lane: 'talk' }), 'talk');
    assert.equal(app({ id: 'a', app: 'screen' }), 'screen');
    assert.equal(app({ id: 'a', lane: 'talk', app: 'screen' }), 'talk');
  });
  it('지도가 없으면 null · 받은 지도는 고치지 않고 다른 칸은 그대로 둔다', () => {
    assert.equal(t.mapWithLanes(undefined), null);
    const map = { main_flows: { talk: ['a'] }, screens: [{ id: 'a', lane: 'talk' }] };
    assert.deepEqual(plain(t.mapWithLanes(map).main_flows), { talk: ['a'] });
    assert.equal(map.screens[0].app, undefined);
  });
});

describe('레인 종류', () => {
  it('kind 가 없으면 웹 · 웹 아닌 레인은 줄을 못 고르고 까닭에 설정의 이름이 나온다', () => {
    const { t } = load();
    assert.deepEqual(plain(t.webLaneIds()), ['screen']);
    assert.deepEqual(plain(t.unpickableLanes()), ['talk', 'hooks']);
    assert.match(t.lanePickWhy(['talk', 'hooks']), /^대화, 이벤트 .*\[화면 전체\]/);
  });
  it('웹뿐인 앱은 못 고르는 레인이 없다(까닭 줄도 없다)', () => {
    const { t } = load({ apps: APPS.slice(0, 1) });
    assert.deepEqual(plain(t.unpickableLanes()), []);
  });
});

describe('새 길 — 앞 길의 줄 숨기기', () => {
  const host = (t, items) => ({ id: 'talk', items, past: t.lanePastRead('talk'), back: null, seen: new WeakMap(), whys: {}, shown: null, why(k, v) { this.whys[k] = v; }, lane: { update(x) { host.last = x; } } });
  it('새 길 뒤에는 그 뒤에 온 것만 · 숨긴 줄 수를 적는다', () => {
    const { t } = load();
    const h = host(t, [{ text: 'a' }, { text: 'b' }]);
    t.lanePastSet(h, 2);
    h.items = [...h.items, { text: 'c' }];
    t.laneShow(h);
    assert.deepEqual(plain(host.last), [{ text: 'c' }]);
    assert.match(h.whys.past, /2줄/);
  });
  it('받는 쪽이 목록을 비우고 새로 쌓으면 전부 새 것이다', () => {
    const { t } = load();
    const h = host(t, [{ text: 'a' }, { text: 'b' }]);
    t.lanePastSet(h, 2);
    h.items = [{ text: 'x' }, { text: 'y' }, { text: 'z' }];
    t.laneShow(h);
    assert.equal(host.last.length, 3);
    assert.equal(h.whys.past, null);
  });
  it('창을 새로 열어도 기억하고 · 기억에 글은 안 남는다', () => {
    const { t, store } = load();
    const h = host(t, [{ text: '081234567890' }]);
    t.lanePastSet(h, 1);
    assert.equal(t.lanePastRead('talk').n, 1);
    assert.doesNotMatch([...store.values()].join(), /0812/);
  });
  it('그리다 실패하면 까닭을 적는다', () => {
    const { t } = load();
    const h = host(t, [{ text: 'a' }]);
    h.lane = { update() { throw new Error('못 그림'); } };
    t.laneShow(h);
    assert.match(h.whys.draw, /못 그림/);
  });
});

describe('단계로 되돌리기', () => {
  const rows = (...xs) => xs.map((text) => ({ text }));
  // 1단계에 a · b, 2단계에 c 가 온 걷기. canRewind=false 면 되돌리기를 안 내놓는 레인.
  function walked({ canRewind = true } = {}) {
    const steps = [], frameRefs = {};
    const { t } = load({ steps, frameRefs });
    const h = { id: 'talk', items: [], past: { n: 0 }, back: null, seen: new WeakMap(), dirty: false, whys: {}, shown: [], why(k, v) { this.whys[k] = v; } };
    h.lane = { update(x) { h.shown = plain(x); }, ...(canRewind ? { rewind(x) { h.shown = plain(x); } } : {}) };
    frameRefs.talk = { host: h };
    const come = (...xs) => { h.items = [...h.items, ...rows(...xs)]; t.laneShow(h); };
    const walk = () => { steps.push({ n: steps.length + 1 }); t.lanesWalkOn(); };
    walk(); come('a', 'b'); walk(); come('c');
    return { t, h, steps, come, walk };
  }
  it('되돌리기를 내놓는 레인은 그 단계 때 줄만 · 숨긴 수를 적는다 · 그 뒤에 온 것도 숨긴다', () => {
    const { t, h, come } = walked();
    h.dirty = false;
    t.rewindLanes(1);
    assert.deepEqual(h.shown, rows('a', 'b'));
    assert.match(h.whys.back, /^1단계.*1줄/);
    come('d');
    assert.deepEqual(h.shown, rows('a', 'b'));
    assert.match(h.whys.back, /2줄/);
    assert.equal(h.dirty, false, '되돌린 모습이 마지막 단계의 사진이 되지 않는다');
  });
  it('마지막 단계로 가거나 새로 걸으면 지금 모습 · 까닭이 지워진다', () => {
    const { t, h, walk } = walked();
    t.rewindLanes(1); t.rewindLanes(2);
    assert.equal(h.shown.length, 3);
    assert.equal(h.whys.back, null);
    t.rewindLanes(1); walk();
    assert.equal(h.shown.length, 3);
    assert.equal(h.whys.back, null);
    t.rewindLanes(2);
    assert.equal(h.shown.length, 3);
    t.rewindLanes(1);
    assert.deepEqual(h.shown, rows('a', 'b'), '되돌렸다 다시 걸어도 1단계의 기억은 그대로');
  });
  it('되돌리기를 안 내놓는 레인은 다 보이고 까닭 · 그 뒤로 온 것이 없으면 까닭도 없다', () => {
    const { t, h } = walked({ canRewind: false });
    t.rewindLanes(1);
    assert.equal(h.shown.length, 3);
    assert.match(h.whys.back, /되돌리지 못해요/);
    h.back = null; h.items = h.items.slice(0, 2);
    t.rewindLanes(1);
    assert.equal(h.whys.back, null);
  });
  it('그때를 모르면(창을 새로 열었거나 목록이 바뀌었으면) 다 보이고 까닭', () => {
    for (const forget of [(h) => { h.seen = new WeakMap(); }, (h) => { h.items = rows('x', 'y', 'z'); }]) {
      const { t, h } = walked();
      forget(h);
      t.rewindLanes(1);
      assert.equal(h.shown.length, 3);
      assert.match(h.whys.back, /알 수 없어요/);
    }
  });
});
