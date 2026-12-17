// M3-1217-MA — 실패 저장 창 바로 쓰기: 단계 → tl-action 대상 · 드롭다운 이름 · 저장 뒤 단계 맞춤. 실행: node --test sim/core/shell/__tests__/fail-direct.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// 셸 스크립트는 모듈이 아니라 전역 함수 — 실제 파일을 그대로 올린다. 타임라인 조회(renderer.js)는 작은 흉내.
const SCREENS = [
  { id: 's-cart', app: 'left', name: '장바구니', actions: [{ id: 'act-pay', label: '결제하기', testids: ['cart-pay'] }] },
  { id: 's-pay', app: 'left', name: '결제화면', actions: [{ id: 'act-cash', label: '현금', testids: ['pay-cash'] }] },
];
function load() {
  const state = { actionMap: { screens: SCREENS }, sel: [], stepShots: {}, bubbleShots: {}, _pendingSelShot: undefined };
  const renders = [];
  const ctx = vm.createContext({
    state,
    render: () => renders.push(1),
    laneLabel: (app) => ({ left: '왼쪽 앱', right: '오른쪽 앱' })[app] ?? app,
    h: (tag, attrs = {}, children = []) => ({ tag, attrs, children: [].concat(children).filter((c) => c != null) }),
    findActionForStep: (screens, step) => {
      for (const s of screens) for (const a of s.actions) if (s.app === step.app && a.testids.includes(step.mapTestid || step.testid)) return { action: a, screen: s };
      return null;
    },
    timelineActionLabel: (screens, step) => ctx.findActionForStep(screens, step)?.action.label ?? null,
  });
  vm.runInContext(fs.readFileSync(new URL('../fail-direct.js', import.meta.url), 'utf8'), ctx);
  return { ctx, state, renders };
}
const STEPS = [
  { n: 1, app: 'left', testid: 'cart-pay', screen: 's-cart' },
  { n: 2, app: 'left', testid: 'pay-cash', mapTestid: 'pay-cash', screen: 's-pay' },
  { n: 3, app: 'right', testid: 'r-ok', label: '확인', screen: 'r-wait' },
];
const walkOf = (bubbles = [], shots = {}) => ({ steps: STEPS, bubbles, evidence: { shots } });
const plain = (v) => JSON.parse(JSON.stringify(v));

describe('단계 → tl-action 대상', () => {
  const { ctx } = load();
  it('계획서 4(a) 모양 그대로 — kind · app · screen_id · step · action_id · testid', () => {
    assert.deepEqual(plain(ctx.failDirectTarget(STEPS[1], SCREENS)), { kind: 'tl-action', app: 'left', screen_id: 's-pay', step: 2, action_id: 'act-cash', testid: 'pay-cash' });
  });
  it('지도에 없는 조작도 대상이 된다 (action_id 만 비움)', () => {
    assert.deepEqual(plain(ctx.failDirectTarget(STEPS[2], SCREENS)), { kind: 'tl-action', app: 'right', screen_id: 'r-wait', step: 3, action_id: null, testid: 'r-ok' });
  });
  it('드롭다운 이름 = 단계 · 화면 · 조작 이름 (timelineActionLabel) · 없으면 단계 라벨', () => {
    assert.deepEqual(ctx.failDirectChoices(STEPS, SCREENS).map((c) => c.label), ['단계 1 · 장바구니 · 결제하기', '단계 2 · 결제화면 · 현금', '단계 3 · 확인']);
  });
  it('걸은 단계가 없으면 단추도 없다', () => {
    assert.equal(ctx.renderFailDirect({}, { steps: [], bubbles: [], evidence: {} }, false), null);
  });
});

describe('단추 · 단계 고르기', () => {
  it('말풍선 0개 = 큰 단추 "+ 여기서 바로 쓰기" · 있으면 작은 "더 달기"', () => {
    const { ctx } = load();
    const first = ctx.renderFailDirect({}, walkOf(), false);
    const btn = first.children.find((c) => c.tag === 'button');
    assert.equal(btn.attrs['data-testid-fp-write'], 'first');
    assert.deepEqual(btn.children, ['+ 여기서 바로 쓰기']);
    const more = ctx.renderFailDirect({}, walkOf(), true).children.find((c) => c.tag === 'button');
    assert.equal(more.attrs['data-testid-fp-write'], 'more');
  });
  it('누르면 마지막 단계를 대상으로 팝업 (state.sel) · 드롭다운 기본 = 마지막', () => {
    const { ctx, state, renders } = load();
    const panel = {};
    const walk = walkOf();
    ctx.renderFailDirect(panel, walk, false).children.find((c) => c.tag === 'button').attrs.onClick();
    assert.equal(state.sel.length, 1);
    assert.equal(state.sel[0].step, 3);
    assert.equal(state.sel[0].kind, 'tl-action');
    assert.equal(renders.length, 1);
    const pick = ctx.renderFailDirect(panel, walk, false).children.find((c) => c.tag === 'label');
    const select = pick.children.find((c) => c.tag === 'select');
    assert.equal(select.children.find((o) => o.attrs.selected).attrs.value, '3');
    select.attrs.onChange({ target: { value: '1' } });
    assert.equal(state.sel[0].step, 1);
    assert.equal(state.sel[0].screen_id, 's-cart');
  });
  it('그 단계 사진이 있으면 저장 때 그 사진을 쓴다 · 없으면 사진 없이', () => {
    const { ctx, state } = load();
    ctx.failDirectPick({}, walkOf([], { '2:left': 'data:image/png;base64,AA' }), 2);
    assert.equal(state._pendingSelShot.dataUrl, 'data:image/png;base64,AA');
    ctx.failDirectPick({}, walkOf(), 1);
    assert.equal(state._pendingSelShot, null);
  });
});

describe('저장 뒤 맞춤', () => {
  it('바로 쓴 말풍선의 단계 · 화면 · 자리 이름을 고른 단계로 · 지금 화면 사진은 받지 않음 · 고르기 칸 접힘', () => {
    const { ctx, state } = load();
    const panel = {};
    const old = { id: 1, step: 3, targets: [{ kind: 'el', app: 'left', testid: 'x' }] };
    const walk = walkOf([old]);
    ctx.failDirectPick(panel, walk, 2);
    // saveBubble 흉내 — 지금 단계 · 지금 화면으로 적고 sel 을 비운다
    walk.bubbles.push({ id: 2, step: 3, screen_id: 'r-wait', where: 'pay-cash', targets: [plain(state.sel[0])] });
    state.sel = [];
    ctx.renderFailDirect(panel, walk, true);
    const b = walk.bubbles[1];
    assert.equal(b.step, 2);
    assert.equal(b.screen_id, 's-pay');
    assert.equal(b.where, '왼쪽 앱 · 결제화면 · 현금');
    state.bubbleShots[2] = { url: '/live.webp' }; // 늦게 온 지금 화면 사진
    assert.equal(state.bubbleShots[2], undefined);
    assert.equal(panel.direct, null);
    assert.equal(old.step, 3); // 원래 있던 말풍선은 그대로
  });
  it('닫기(취소) — 말풍선이 안 생기고 고르기 칸만 접힌다', () => {
    const { ctx, state } = load();
    const panel = {};
    const walk = walkOf();
    ctx.failDirectPick(panel, walk, 1);
    state.sel = [];
    ctx.renderFailDirect(panel, walk, false);
    assert.equal(walk.bubbles.length, 0);
    assert.equal(panel.direct, null);
  });
});
