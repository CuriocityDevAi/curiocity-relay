// M0-1219-C · U5 — 레인 칸 끼우기의 순수한 부분. 실행: node --test sim/core/shell/__tests__/lane-host.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const APPS = [{ id: 'screen', label: '화면' }, { id: 'talk', label: '대화', kind: 'chat' }, { id: 'hooks', label: '이벤트', kind: 'events' }];
function load({ apps = APPS } = {}) {
  const store = new Map();
  const sessionStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
  const ctx = vm.createContext({ window: { sessionStorage }, sessionStorage, state: { config: { apps }, appIds: apps.map((a) => a.id) }, laneLabel: (id) => apps.find((a) => a.id === id)?.label ?? id });
  vm.runInContext(fs.readFileSync(new URL('../lane-host.js', import.meta.url), 'utf8')
    + '\n;globalThis.__t = { mapWithLanes, isWebLane, webLaneIds, unpickableLanes, lanePickWhy, laneShow, lanePastSet, lanePastRead, laneView };', ctx);
  return { t: ctx.__t, store };
}
const plain = (v) => JSON.parse(JSON.stringify(v));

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
  const host = (t, items) => ({ id: 'talk', items, past: t.lanePastRead('talk'), whys: {}, shown: null, why(k, v) { this.whys[k] = v; }, lane: { update(x) { host.last = x; } } });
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
