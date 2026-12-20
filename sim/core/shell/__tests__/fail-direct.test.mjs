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

// M3-1217-OA · 범용 2항 — 레인 수에 묶이지 않는다. 레인 3개 · 붙은 앱 설정 전부로도.
const LANES3 = ['till', 'kitchen', 'board'];
const SCREENS3 = [
  { id: 'k-queue', app: 'kitchen', name: '주문 대기', actions: [{ id: 'act-start', label: '조리 시작', testids: ['k-start'] }] },
  { id: 'b-list', app: 'board', name: '번호판', actions: [{ id: 'act-call', label: '번호 부르기', testids: ['b-call'] }] },
  { id: 't-cart', app: 'till', name: '계산대', actions: [{ id: 'act-pay', label: '결제', testids: ['t-pay'] }] },
];
const STEPS3 = [
  { n: 1, app: 'till', testid: 't-pay', screen: 't-cart' },
  { n: 2, app: 'kitchen', testid: 'k-start', screen: 'k-queue' },
  { n: 3, app: 'board', testid: 'b-call', screen: 'b-list' },
  { n: 4, app: 'kitchen', testid: 'k-unknown', label: '완료', screen: 'k-queue' },
];
function loadWith(screens) {
  const r = load();
  r.state.actionMap = { screens };
  return r;
}

describe('레인 3개 (범용 2항)', () => {
  it('단계마다 그 레인 · 그 화면 · 그 조작으로 대상이 된다 — 레인 이름을 박지 않음', () => {
    const { ctx } = loadWith(SCREENS3);
    const choices = plain(ctx.failDirectChoices(STEPS3, SCREENS3));
    assert.deepEqual(choices.map((c) => c.target.app), ['till', 'kitchen', 'board', 'kitchen']);
    assert.deepEqual(new Set(choices.map((c) => c.target.app)), new Set(LANES3));
    assert.deepEqual(choices.map((c) => c.target.action_id), ['act-pay', 'act-start', 'act-call', null]);
    assert.deepEqual(choices.map((c) => c.label), ['단계 1 · 계산대 · 결제', '단계 2 · 주문 대기 · 조리 시작', '단계 3 · 번호판 · 번호 부르기', '단계 4 · 주문 대기 · 완료']);
  });
  it('세 번째 레인 단계를 고르면 그 레인 사진(단계:레인)을 쓰고 · 다른 레인 사진은 안 쓴다', () => {
    const { ctx, state } = loadWith(SCREENS3);
    const walk = { steps: STEPS3, bubbles: [], evidence: { shots: { '3:board': 'data:board', '3:till': 'data:till' } } };
    ctx.failDirectPick({}, walk, 3);
    assert.equal(state.sel[0].app, 'board');
    assert.deepEqual(plain(state._pendingSelShot), { appId: 'board', dataUrl: 'data:board', w: null, h: null });
    ctx.failDirectPick({}, walk, 2);
    assert.equal(state._pendingSelShot, null); // 2:kitchen 사진 없음 — 다른 레인 사진으로 채우지 않는다
  });
  it('저장 뒤 맞춤 — 세 번째 레인 이름이 자리 이름 앞에 붙는다', () => {
    const { ctx, state } = loadWith(SCREENS3);
    ctx.laneLabel = (app) => ({ till: '계산대 앱', kitchen: '주방 앱', board: '번호판 앱' })[app];
    const panel = {};
    const walk = { steps: STEPS3, bubbles: [], evidence: { shots: {} } };
    ctx.failDirectPick(panel, walk, 3);
    walk.bubbles.push({ id: 1, step: 4, screen_id: 'k-queue', where: 'x', targets: [plain(state.sel[0])] });
    state.sel = [];
    ctx.failDirectSync(panel, walk);
    assert.equal(walk.bubbles[0].step, 3);
    assert.equal(walk.bubbles[0].screen_id, 'b-list');
    assert.equal(walk.bubbles[0].where, '번호판 앱 · 번호판 · 번호 부르기');
  });
});

describe('실제 앱 설정의 레인으로 (sim/apps/*/sim.config.json 전부)', () => {
  // 앱 이름은 박지 않는다 — 붙은 앱마다 그 설정의 레인 목록으로 돈다. 레인이 늘어난 앱이 붙어도 그대로 돈다.
  const root = new URL('../../../apps/', import.meta.url);
  const configs = fs.readdirSync(root).map((d) => new URL(d + '/sim.config.json', root)).filter((u) => fs.existsSync(u) && !(fs.existsSync(new URL('manifest.json', u)) && fs.readFileSync(new URL('manifest.json', u), 'utf8').includes('"kind": "composition"')));
  it('설정이 하나 이상 있다', () => assert.ok(configs.length > 0));
  for (const u of configs) {
    const cfg = JSON.parse(fs.readFileSync(u, 'utf8'));
    it(cfg.id + ' — 레인마다 한 단계씩 걸으면 대상 레인 = 설정 레인 목록', () => {
      const lanes = (cfg.apps ?? []).map((a) => a.id);
      assert.ok(lanes.length >= 1);
      const steps = lanes.map((app, i) => ({ n: i + 1, app, testid: 't' + i, screen: 's' + i }));
      const { ctx } = loadWith([]);
      assert.deepEqual(ctx.failDirectChoices(steps, []).map((c) => c.target.app), lanes);
    });
  }
});

describe('실패 창 첫 그림 (nit 1)', () => {
  // flow.js 의 renderFailPanel 만 떼어 올린다 — 카드(renderBubbleCase)가 그려질 때 이미 고른 단계로 맞춰져 있어야 한다.
  const src = fs.readFileSync(new URL('../flow.js', import.meta.url), 'utf8');
  const fn = src.slice(src.indexOf('function renderFailPanel()'), src.indexOf('\n}\n', src.indexOf('function renderFailPanel()')) + 2);
  it('저장 직후 첫 그림의 카드가 고른 단계(1)로 보인다 — 이전 단계(3) 아님', () => {
    const { ctx, state } = load();
    vm.runInContext(fn, ctx);
    const seen = [];
    Object.assign(ctx, {
      currentWalk: () => walk, isJudged: () => true, kindOf: () => 'wrong', matchedValues: () => [], stepRange: () => '',
      shotUrlOf: () => null, closeFailPanel: () => {}, saveFailure: () => {},
      renderBubbleCase: (b) => { seen.push(b.step); return null; },
    });
    const walk = walkOf();
    state.failPanel = {};
    ctx.failDirectPick(state.failPanel, walk, 1);
    walk.bubbles.push({ id: 1, step: 3, screen_id: 'r-wait', where: 'r-ok', targets: [plain(state.sel[0])] }); // saveBubble 흉내
    state.sel = [];
    ctx.renderFailPanel();
    assert.deepEqual(seen, [1]);
  });
});
