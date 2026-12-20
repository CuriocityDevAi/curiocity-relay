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
// laneLabel 은 진짜 state.js 의 것을 그대로 떼어 쓴다 — 레인 라벨은 설정(config.apps[].label)에서 읽는다.
const src = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const LANE_LABEL_SRC = src('state.js').match(/function laneLabel\(appId\) \{[\s\S]*?\n\}/)[0];
const BASE_CONFIG = { apps: [{ id: 'lane-a', label: '레인A' }, { id: 'lane-b', label: '레인B' }] };
function load(screens = SCREENS, config = BASE_CONFIG) {
  const ctx = vm.createContext({
    window: { localStorage: { getItem: () => null, setItem: () => {} } },
    document: { addEventListener: () => {}, querySelector: () => null },
    state: { actionMap: { screens }, config, names: {}, sel: [], stepShots: {}, currentScreenByApp: {} },
    resolveScreenIdForStep: () => null,
    _resolveScreenObj: (all, step) => all.find((s) => s.id === step.screen) ?? null,
    flowSummary: () => '',
    registerPart: () => {},
  });
  vm.runInContext(LANE_LABEL_SRC + '\n' + src('renderer.js') + '\n' + src('flow.js') + '\n;globalThis.__t = { isTimelineTarget, timelineTargetStep, timelineStepShot, tlActionTarget };', ctx);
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
  it('레인 5개도 고른 차례대로 다 적는다', () => {
    const lanes = ['a', 'b', 'c', 'd', 'e'].map((x) => ({ id: 'lane-' + x, label: '레인 ' + x }));
    const five = load(lanes.map((l) => ({ id: 's-' + l.id, app: l.id, name: l.label + ' 화면', actions: [] })), { apps: lanes });
    assert.equal(five.whereOf(lanes.map((l) => scr(l.id, 's-' + l.id))), lanes.map((l) => `${l.label} · ${l.label} 화면`).join(' + '));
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

// M2-1217-AJA (M0-1217-PBA blocker) — 레인 3개 이상인 앱(뒤에 붙을 앱들)에서도 맞는지.
//   같은 단언을 (1) 이름 없는 레인 3개 (2) sim/apps 의 모든 앱 설정(견본 앱 포함)의 레인 + 셋째 레인 으로 돈다.
//   레인 id · 라벨은 설정에서 읽는다 — 앱 이름은 시험에 적지 않는다(헌장 A4).
const APPS_DIR = new URL('../../../apps/', import.meta.url);
const APP_CONFIGS = fs.readdirSync(APPS_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory() && fs.existsSync(new URL(d.name + '/sim.config.json', APPS_DIR)) && !fs.readFileSync(new URL(d.name + '/manifest.json', APPS_DIR), { encoding: 'utf8', flag: 'r' }).includes('"kind": "composition"'))
  .map((d) => JSON.parse(fs.readFileSync(new URL(d.name + '/sim.config.json', APPS_DIR), 'utf8')));
const THIRD = { id: 'lane-c', label: '셋째 레인' };
// 레인이 하나뿐인 앱도 있다 — 모자란 만큼 이름 없는 레인으로 채워 셋을 만든다.
const two = (apps) => [...apps.map(({ id, label }) => ({ id, label })), ...BASE_CONFIG.apps].slice(0, 2);
const LAYOUTS = [
  { name: '이름 없는 레인 3개', apps: [...BASE_CONFIG.apps, THIRD] },
  ...APP_CONFIGS.map((cfg) => ({ name: cfg.id + ' 설정 레인 + 셋째 레인', apps: [...two(cfg.apps), THIRD] })),
];
it('앱 설정이 2개 이상 있다 (견본 앱 + 실제 앱) · 모두 레인 1개 이상', () => {
  assert.ok(APP_CONFIGS.length >= 2, String(APP_CONFIGS.length));
  for (const cfg of APP_CONFIGS) assert.ok(cfg.apps.length >= 1, cfg.id);
});
for (const layout of LAYOUTS) {
  const lanes = layout.apps;
  const screens = lanes.flatMap((l, i) => [
    { id: 'sc-' + i, app: l.id, name: '화면 ' + (i + 1), actions: [{ id: 'ac-' + i, label: '단추 ' + (i + 1), testids: ['btn-' + i] }] },
  ]);
  const c = load(screens, { apps: lanes });
  describe('레인 3개 — ' + layout.name, () => {
    it('설정의 레인이 3개다', () => assert.equal(lanes.length, 3));
    it('targetLabel = 레인마다 그 화면 · 액션 이름', () => {
      lanes.forEach((l, i) => {
        assert.equal(c.targetLabel(scr(l.id, 'sc-' + i)), '화면 ' + (i + 1));
        assert.equal(c.targetLabel(act(l.id, 'sc-' + i, i + 1, 'btn-' + i)), '단추 ' + (i + 1));
      });
    });
    it('laneLabel = 설정의 label', () => {
      lanes.forEach((l) => assert.equal(c.laneLabel(l.id), l.label));
    });
    it('whereOf = 3토막 · 레인 순서대로 · 각 토막 머리 = 레인 라벨', () => {
      const ts = lanes.map((l, i) => scr(l.id, 'sc-' + i, [i + 1]));
      const out = c.whereOf(ts);
      const parts = out.split(' + ');
      assert.equal(parts.length, 3);
      lanes.forEach((l, i) => assert.equal(parts[i], l.label + ' · 화면 ' + (i + 1)));
      // 셋째 레인만 액션 · 나머지는 화면 — 셋째 토막에 액션 이름이 붙는다
      const mixed = c.whereOf([ts[0], ts[1], act(lanes[2].id, 'sc-2', 3, 'btn-2')]);
      assert.equal(mixed.split(' + ')[2], lanes[2].label + ' · 화면 3 · 단추 3');
    });
    it('boxBubbleCount = 레인마다 1 (세 레인을 묶은 말풍선 하나) · 다른 레인 말풍선은 안 셈', () => {
      const all = { id: 1, step: 1, screen_id: 'sc-0', targets: lanes.map((l, i) => scr(l.id, 'sc-' + i, [i + 1])) };
      const onlyThird = { id: 2, step: 3, screen_id: 'sc-2', targets: [act(lanes[2].id, 'sc-2', 3, 'btn-2')] };
      lanes.forEach((l, i) => {
        const grp = { screenId: 'sc-' + i, steps: [{ n: i + 1 }], bubbles: [] };
        assert.equal(c.boxBubbleCount(l.id, grp, [all]), 1, l.id);
        assert.equal(c.boxBubbleCount(l.id, grp, [all, onlyThird]), i === 2 ? 2 : 1, l.id + ' + 셋째만');
      });
    });
    it('단계 사진 = 셋째 레인 키(n:app)로도 찾는다', () => {
      c.state.stepShots = { ['3:' + lanes[2].id]: 'shot-3' };
      c.currentWalk = () => ({});
      assert.equal(c.__t.timelineStepShot([act(lanes[2].id, 'sc-2', 3, 'btn-2')]), 'shot-3');
    });
  });
}

// M2-1217-AJA (M0-1217-PBA nit 3) — 숫자 키 묶음 칩은 묶음의 모든 단계를 대상으로 잡는다.
describe('숫자 키 묶음 칩 tl-action = 묶음 단계 전부', () => {
  const batch = [{ n: 5 }, { n: 6 }, { n: 7 }];
  const t = ctx.__t.tlActionTarget('lane-a', 's-one', batch[0], SCREENS, batch);
  it('step = 첫 단계 · steps = 묶음 전부 · 하나짜리는 steps 없음', () => {
    assert.equal(t.step, 5);
    assert.deepEqual([...t.steps], [5, 6, 7]);
    assert.equal(ctx.__t.tlActionTarget('lane-a', 's-one', batch[0], SCREENS, [batch[0]]).steps, undefined);
    assert.equal(ctx.__t.tlActionTarget('lane-a', 's-one', batch[0], SCREENS).steps, undefined);
  });
  it('박스 💬N · 단계 사진이 묶음 뒤쪽 단계에서도 잡힌다', () => {
    const grp = { screenId: 's-one', steps: [{ n: 7 }], bubbles: [] };
    assert.equal(ctx.boxBubbleCount('lane-a', grp, [{ id: 9, step: 5, screen_id: 's-one', targets: [t] }]), 1);
    ctx.state.stepShots = { '7:lane-a': 'shot-7' };
    ctx.currentWalk = () => ({});
    assert.equal(ctx.__t.timelineStepShot([t]), 'shot-7');
  });
});
