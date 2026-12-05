// sim/core/shell/__tests__/scenario-path.test.mjs
// R-γ3: 시나리오 경로 안내 단위 테스트 (node:test).
import { test } from 'node:test';
import assert from 'node:assert/strict';

// renderer.js buildActionIndex 복제.
function buildActionIndex(screens) {
  const byApp = new Map();
  const walkActions = (screen, actions) => {
    for (const a of actions) {
      const tids = Array.isArray(a.testids) ? a.testids : [];
      for (const tid of tids) {
        if (!byApp.has(screen.app)) byApp.set(screen.app, new Map());
        const m = byApp.get(screen.app);
        if (!m.has(tid)) m.set(tid, []);
        m.get(tid).push({ actionId: a.id, screenId: screen.id, screenNum: screen.number });
      }
      if (Array.isArray(a.children)) walkActions(screen, a.children);
    }
  };
  for (const s of screens) walkActions(s, Array.isArray(s.actions) ? s.actions : []);
  return { byApp };
}

// renderer.js classifySteps 복제 (단순).
function classifySteps(steps, actionMap) {
  const byActionId = new Map();
  if (!actionMap || !Array.isArray(actionMap.screens)) return { byActionId };
  const { byApp } = buildActionIndex(actionMap.screens);
  for (const step of steps) {
    if (!step || !step.testid) continue;
    const appMap = byApp.get(step.app);
    const hits = appMap ? appMap.get(step.testid) : null;
    if (hits && hits.length > 0) {
      const hit = hits[0];
      if (!byActionId.has(hit.actionId)) byActionId.set(hit.actionId, []);
      byActionId.get(hit.actionId).push(step.n);
    }
  }
  return { byActionId };
}

// renderer.js colorForAction 복제.
function colorForAction(action, ctx) {
  const walked = ctx.byActionId.get(action.id);
  const inScenario = ctx.testMode === 'scenario' && ctx.expectedSet && ctx.expectedSet.size > 0;
  if (walked && walked.length > 0) {
    if (inScenario && !ctx.expectedSet.has(action.id)) return { kind: 'off-path', steps: walked };
    return { kind: 'walked', steps: walked };
  }
  if (inScenario && ctx.expectedSet.has(action.id)) return { kind: 'expected' };
  return { kind: 'unvisited' };
}

// app.js buildScenarioExpectedIds 복제 — approvedTraces·loadRef·nonActionKeys 주입.
function buildScenarioExpectedIds(pathId, actionMap, approvedTraces, nonActionKeys, loadRef) {
  if (!actionMap || !pathId) return { ids: [], hasRef: false };
  let refSteps = null;
  const aTrace = (approvedTraces || {})[pathId];
  if (Array.isArray(aTrace) && aTrace.length > 0) {
    refSteps = aTrace;
  } else {
    const stored = loadRef ? loadRef(pathId) : null;
    if (stored && stored.length > 0) {
      refSteps = stored.map(key => {
        const ci = key.indexOf(':');
        return ci > 0 ? { app: key.slice(0, ci), testid: key.slice(ci + 1) } : null;
      }).filter(Boolean);
    }
  }
  if (!refSteps || refSteps.length === 0) return { ids: [], hasRef: false };
  const { byApp } = buildActionIndex(actionMap.screens);
  const exclude = nonActionKeys || new Set();
  const ids = [];
  for (const s of refSteps) {
    if (!s.testid || !s.app) continue;
    const key = s.app + ':' + s.testid;
    if (exclude.has(key)) continue;
    const appMap = byApp.get(s.app);
    const hits = appMap ? appMap.get(s.testid) : null;
    if (!hits || hits.length === 0) continue;
    const actionId = hits[0].actionId;
    if (ids.length === 0 || ids[ids.length - 1] !== actionId) ids.push(actionId);
  }
  return { ids, hasRef: ids.length > 0 };
}

const ACTION_MAP = {
  screens: [{
    id: 's1', app: 'mock-app', number: '1', name: 'mock-screen',
    actions: [
      { id: 'a-open', number: '1.1', label: 'Open', testids: ['btn-open'] },
      { id: 'a-add',  number: '1.2', label: 'Add',  testids: ['btn-add']  },
      { id: 'a-pay',  number: '1.3', label: 'Pay',  testids: ['btn-pay']  },
      { id: 'a-cancel', number: '1.4', label: 'Cancel', testids: ['btn-cancel'] },
    ],
  }],
};

const APPROVED_TRACE = [
  { app: 'mock-app', testid: 'btn-open' },
  { app: 'mock-app', testid: 'btn-add' },
  { app: 'mock-app', testid: 'btn-pay' },
];

test('노랑 초기화: approved trace 로 expectedIds 순서대로 빌드', () => {
  const result = buildScenarioExpectedIds('P-01', ACTION_MAP, { 'P-01': APPROVED_TRACE }, null, null);
  assert.ok(result.hasRef, 'hasRef true');
  assert.deepEqual(result.ids, ['a-open', 'a-add', 'a-pay']);
});

test('초록 진행: expected 액션 밟으면 walked 색', () => {
  const { ids } = buildScenarioExpectedIds('P-01', ACTION_MAP, { 'P-01': APPROVED_TRACE }, null, null);
  const expectedSet = new Set(ids);
  const steps = [{ app: 'mock-app', testid: 'btn-open', n: 1 }];
  const { byActionId } = classifySteps(steps, ACTION_MAP);
  const color = colorForAction({ id: 'a-open' }, { byActionId, testMode: 'scenario', expectedSet });
  assert.equal(color.kind, 'walked');
});

test('빨강 이탈: expected 아닌 액션 밟으면 off-path', () => {
  const { ids } = buildScenarioExpectedIds('P-01', ACTION_MAP, { 'P-01': APPROVED_TRACE }, null, null);
  const expectedSet = new Set(ids);
  const steps = [{ app: 'mock-app', testid: 'btn-cancel', n: 1 }];
  const { byActionId } = classifySteps(steps, ACTION_MAP);
  const color = colorForAction({ id: 'a-cancel' }, { byActionId, testMode: 'scenario', expectedSet });
  assert.equal(color.kind, 'off-path');
});

test('액션 아님 무시: 액션 맵에 없는 testid 는 expectedIds 에서 제외', () => {
  const traceWithNonAction = [
    { app: 'mock-app', testid: 'btn-open' },
    { app: 'mock-app', testid: 'non-action-banner' },
    { app: 'mock-app', testid: 'btn-pay' },
  ];
  const result = buildScenarioExpectedIds('P-01', ACTION_MAP, { 'P-01': traceWithNonAction }, null, null);
  assert.ok(result.hasRef);
  assert.ok(!result.ids.includes(undefined), '미매핑 항목 없음');
  assert.deepEqual(result.ids, ['a-open', 'a-pay']);
});

test('기준 없음: approved trace 없으면 hasRef=false', () => {
  const result = buildScenarioExpectedIds('P-01', ACTION_MAP, {}, null, null);
  assert.equal(result.hasRef, false);
  assert.deepEqual(result.ids, []);
});

test('완주 감지: 모든 expected 액션 walked 시 allWalked=true', () => {
  const { ids } = buildScenarioExpectedIds('P-01', ACTION_MAP, { 'P-01': APPROVED_TRACE }, null, null);
  const steps = [
    { app: 'mock-app', testid: 'btn-open', n: 1 },
    { app: 'mock-app', testid: 'btn-add',  n: 2 },
    { app: 'mock-app', testid: 'btn-pay',  n: 3 },
  ];
  const { byActionId } = classifySteps(steps, ACTION_MAP);
  const allWalked = ids.every(id => byActionId.has(id));
  assert.ok(allWalked, '완주 조건 성립');
});
