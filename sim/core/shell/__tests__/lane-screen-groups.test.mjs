// M2-1217-AO — 동작이 없는 레인도 화면이 바뀌면 타임라인 박스가 선다 (renderer.js laneScreenGroups).
// 실행: node --test sim/core/shell/__tests__/lane-screen-groups.test.mjs
// 레인 이름 · 수에 기대지 않는다 — 레인 3개(가짜 id)로 돈다.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const SCREENS = [
  { id: 'a1', app: 'la', name: 'A 첫 화면', actions: [{ id: 'a1.x', label: 'x', testids: ['ax'] }] },
  { id: 'a2', app: 'la', name: 'A 둘째 화면', actions: [{ id: 'a2.y', label: 'y', testids: ['ay'] }] },
  { id: 'b1', app: 'lb', name: 'B 대기', non_action_testids: ['b-idle'], actions: [{ id: 'b1.t', label: 't', testids: ['bt'] }] },
  { id: 'b2', app: 'lb', name: 'B 목록', non_action_testids: ['b-list'], actions: [] },
  { id: 'c1', app: 'lc', name: 'C 화면', non_action_testids: ['c-main'], actions: [] },
];
function load() {
  const ctx = vm.createContext({
    window: { localStorage: { getItem: () => null, setItem: () => {} } },
    document: { addEventListener: () => {}, querySelector: () => null },
    state: { actionMap: { screens: SCREENS }, config: { apps: [{ id: 'la' }, { id: 'lb' }, { id: 'lc' }] }, names: {}, sel: [] },
    registerPart: () => {},
  });
  vm.runInContext(src('renderer.js') + '\n;globalThis.__t = { laneScreenGroups };', ctx);
  return ctx.__t;
}
const { laneScreenGroups } = load();
const step = (n, app, screen, testid) => ({ n, app, screen, testid });
const plain = (gs) => JSON.parse(JSON.stringify(gs)).map((g) => ({ screen: g.screenId, steps: g.steps.map((s) => s.n), ...(g.passive ? { at: g.at, by: g.by, first: g.first } : {}) }));

describe('laneScreenGroups', () => {
  // 레인 A 만 누름 (1 · 2 · 3) — B 는 1 뒤에 목록으로 · 3 뒤에 대기로 · C 는 2 뒤에 처음 보임
  const steps = [step(1, 'la', 'a1', 'ax'), step(2, 'la', 'a1', 'ax'), step(3, 'la', 'a2', 'ay')];
  const lanes = { 1: { la: 'a1', lb: 'b2' }, 2: { la: 'a1', lb: 'b2', lc: 'c1' }, 3: { la: 'a2', lb: 'b1', lc: 'c1' } };
  it('동작 없는 레인 = 화면이 바뀐 단계마다 빈 박스 (단계 번호 · 누른 레인)', () => {
    assert.deepEqual(plain(laneScreenGroups(steps, 'lb', SCREENS, lanes)), [
      { screen: 'b2', steps: [], at: 1, by: 'la', first: true },
      { screen: 'b1', steps: [], at: 3, by: 'la', first: false },
    ]);
    assert.deepEqual(plain(laneScreenGroups(steps, 'lc', SCREENS, lanes)), [{ screen: 'c1', steps: [], at: 2, by: 'la', first: true }]);
  });
  it('누른 레인은 그대로 (자기 단계 뒤 화면으로 박스를 더 세우지 않음)', () => {
    assert.deepEqual(plain(laneScreenGroups(steps, 'la', SCREENS, lanes)), [{ screen: 'a1', steps: [1, 2] }, { screen: 'a2', steps: [3] }]);
  });
  it('근거가 없으면 지금 동작 그대로 (빈 레인 = 박스 없음)', () => {
    assert.deepEqual(plain(laneScreenGroups(steps, 'lb', SCREENS, undefined)), []);
    assert.deepEqual(plain(laneScreenGroups(steps, 'lb', SCREENS, {})), []);
  });
  it('바뀐 화면에서 그 레인을 누르면 한 박스로 합친다 · 그 뒤 다른 레인 단계에서 안 바뀌면 박스 안 늘림', () => {
    const s2 = [step(1, 'la', 'a1', 'ax'), step(2, 'lb', 'b2', 'bt'), step(3, 'la', 'a1', 'ax')];
    const l2 = { 1: { lb: 'b2' }, 2: { lb: 'b2' }, 3: { lb: 'b2' } };
    assert.deepEqual(plain(laneScreenGroups(s2, 'lb', SCREENS, l2)), [{ screen: 'b2', steps: [2], at: 1, by: 'la', first: true }]);
  });
  it('다른 레인이 누른 뒤 자기 화면이 바뀌었다 되돌아와도 차례대로', () => {
    const s3 = [step(1, 'lb', 'b1', 'bt'), step(2, 'la', 'a1', 'ax'), step(3, 'lb', 'b1', 'bt')];
    const l3 = { 1: { lb: 'b1' }, 2: { lb: 'b2' }, 3: { lb: 'b1' } };
    assert.deepEqual(plain(laneScreenGroups(s3, 'lb', SCREENS, l3)), [
      { screen: 'b1', steps: [1] },
      { screen: 'b2', steps: [], at: 2, by: 'la', first: false },
      { screen: 'b1', steps: [3] },
    ]);
  });
});
