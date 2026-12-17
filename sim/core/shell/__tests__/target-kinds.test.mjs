// M2-1217-AE — 설계심 2단계 C · 타임라인 대상 모양(tl-screen · tl-action)을 읽는 이름 함수.
// 계획서 docs/plans/sim-stage2-plan-20261217.md 8절. 실행: node --test sim/core/shell/__tests__/target-kinds.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// 셸 스크립트는 모듈이 아니라 전역 함수 — 실제 renderer.js · flow.js 를 그대로 올리고 브라우저 것은 빈 흉내.
const SCREENS = [
  { id: 's-one', app: 'lane-a', name: '첫 화면', actions: [{ id: 'act-one', label: '단추 하나', testids: ['btn-one'] }] },
  { id: 's-two', app: 'lane-a', name: '둘째 화면', actions: [{ id: 'act-two', label: '단추 둘', testids: ['btn-two'] }] },
  { id: 's-three', app: 'lane-b', name: '셋째 화면', actions: [] },
];
function load() {
  const ctx = vm.createContext({
    window: { localStorage: { getItem: () => null, setItem: () => {} } },
    document: { addEventListener: () => {}, querySelector: () => null },
    state: { actionMap: { screens: SCREENS }, names: {}, sel: [], stepShots: {}, currentScreenByApp: {} },
    laneLabel: (app) => ({ 'lane-a': '레인A', 'lane-b': '레인B' }[app] ?? app),
    resolveScreenIdForStep: () => null,
    _resolveScreenObj: (screens, step) => screens.find((s) => s.id === step.screen) ?? null,
    flowSummary: () => '',
    registerPart: () => {},
  });
  const src = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  vm.runInContext(src('renderer.js') + '\n' + src('flow.js') + '\n;globalThis.__t = { isTimelineTarget, timelineTargetStep };', ctx);
  return ctx;
}
const ctx = load();
const scr = (app, screen_id, steps = [1]) => ({ kind: 'tl-screen', app, screen_id, steps });
const act = (app, screen_id, step, testid) => ({ kind: 'tl-action', app, screen_id, step, action_id: null, testid });

describe('targetLabel — 타임라인 대상', () => {
  it('tl-screen = 화면 이름', () => {
    assert.equal(ctx.targetLabel(scr('lane-a', 's-one')), '첫 화면');
    assert.equal(ctx.targetLabel(scr('lane-b', 's-three')), '셋째 화면');
  });
  it('tl-action = 액션 이름 (지도에 있으면 지도 label)', () => {
    assert.equal(ctx.targetLabel(act('lane-a', 's-one', 3, 'btn-one')), '단추 하나');
    assert.equal(ctx.targetLabel({ ...act('lane-a', 's-one', 3, 'x'), name: '이름 붙임' }), '이름 붙임');
    assert.equal(ctx.targetLabel(act('lane-a', 's-one', 3, 'some-thing')), 'some thing');
  });
  it('기존 대상은 그대로', () => {
    assert.equal(ctx.targetLabel({ kind: 'screen', app: 'lane-a' }), '화면 전체');
    assert.equal(ctx.targetLabel({ kind: 'el', app: 'lane-a', testid: 'a', label: '칸' }), '칸 박스');
  });
});

describe('targetScreenId — tl-* 는 screen_id 그대로', () => {
  it('tl-screen · tl-action', () => {
    assert.equal(ctx.targetScreenId(scr('lane-a', 's-one')), 's-one');
    assert.equal(ctx.targetScreenId(act('lane-b', 's-three', 2, 'z')), 's-three');
    assert.equal(ctx.targetScreenId({ kind: 'tl-screen', app: 'lane-a' }), null);
  });
});

describe('whereOf — 레인별로 묶음', () => {
  it('레인 2개 = "레인A · 첫 화면 + 레인B · 셋째 화면"', () => {
    assert.equal(ctx.whereOf([scr('lane-a', 's-one'), scr('lane-b', 's-three', [2])]), '레인A · 첫 화면 + 레인B · 셋째 화면');
  });
  it('한 레인 화면 + 액션 = 화면 이름 뒤에 액션 이름', () => {
    assert.equal(ctx.whereOf([act('lane-a', 's-one', 3, 'btn-one')]), '레인A · 첫 화면 · 단추 하나');
    assert.equal(ctx.whereOf([scr('lane-a', 's-two'), act('lane-a', 's-one', 3, 'btn-one')]), '레인A · 둘째 화면, 첫 화면 · 단추 하나');
  });
  it('타임라인 대상이 없고 한 레인이면 예전 글 그대로', () => {
    assert.equal(ctx.whereOf([{ kind: 'el', app: 'lane-a', testid: 'a', label: '칸' }]), '레인A · 칸 박스');
  });
});

describe('저장 때 단계 · 사진', () => {
  it('tl-action = 그 단계 · tl-screen = 그 화면 첫 단계 · 타임라인 대상 없음 = null', () => {
    assert.equal(ctx.__t.timelineTargetStep([act('lane-a', 's-one', 7, 'x')]), 7);
    assert.equal(ctx.__t.timelineTargetStep([scr('lane-a', 's-one', [4, 5])]), 4);
    assert.equal(ctx.__t.timelineTargetStep([{ kind: 'el', app: 'lane-a' }]), null);
  });
  it('isTimelineTarget', () => {
    assert.equal(ctx.__t.isTimelineTarget(scr('lane-a', 'p')), true);
    assert.equal(ctx.__t.isTimelineTarget({ kind: 'screen' }), false);
  });
});

describe('타임라인 선택 도움 함수 (renderer.js)', () => {
  it('tlKey — 화면 단위 · 액션 단위가 서로 다르다', () => {
    assert.equal(ctx.tlKey(scr('lane-a', 's-one', [1, 2])), 's:lane-a:s-one:1,2');
    assert.equal(ctx.tlKey(act('lane-b', 's-three', 4, 'z')), 'a:lane-b:4');
    assert.equal(ctx.tlKey({ kind: 'el' }), null);
  });
  it('rectsOverlap — 사각형 겹침', () => {
    const r = { left: 0, top: 0, right: 10, bottom: 10 };
    assert.equal(ctx.rectsOverlap(r, { left: 5, top: 5, right: 20, bottom: 20 }), true);
    assert.equal(ctx.rectsOverlap(r, { left: 10, top: 0, right: 20, bottom: 10 }), false);
    assert.equal(ctx.rectsOverlap(r, { left: 0, top: 11, right: 10, bottom: 20 }), false);
  });
  it('boxBubbleCount — 화면 대상 + 칩 대상 + 단계 말풍선 · 같은 말풍선 한 번만 · 다른 레인 제외', () => {
    const grp = { screenId: 's-one', steps: [{ n: 3 }, { n: 4 }], bubbles: [] };
    const b1 = { id: 1, step: 3, screen_id: 's-one', targets: [scr('lane-a', 's-one', [3, 4]), act('lane-a', 's-one', 4, 'x')] };
    const b2 = { id: 2, step: 9, screen_id: 's-three', targets: [scr('lane-b', 's-three', [9]), scr('lane-a', 's-one', [3, 4])] };
    const b3 = { id: 3, step: 9, screen_id: 's-three', targets: [scr('lane-b', 's-three', [9])] };
    assert.equal(ctx.boxBubbleCount('lane-a', { ...grp, bubbles: [b1] }, [b1, b2, b3]), 2);
    assert.equal(ctx.boxBubbleCount('lane-a', grp, []), 0);
  });
});
