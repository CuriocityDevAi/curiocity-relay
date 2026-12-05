// sim/core/shell/__tests__/scenario-match.test.mjs
// R-γ2 시나리오 일치 비교 단위 테스트 (node:test).
// buildWalkFingerprint · findScenarioMatch 순수 로직 복제.
import { test } from 'node:test';
import assert from 'node:assert/strict';

// app.js buildWalkFingerprint 복제 (브라우저·localStorage 의존 없음).
function buildWalkFingerprint(steps) {
  const out = [];
  for (const s of steps) {
    if (!s.testid || !s.app) continue;
    const key = s.app + ':' + s.testid;
    if (out.length === 0 || out[out.length - 1] !== key) out.push(key);
  }
  return out;
}

// app.js findScenarioMatch 복제 — loadScenarioRef 를 외부에서 주입.
function findScenarioMatch(steps, paths, loadRef) {
  const fp = buildWalkFingerprint(steps);
  if (fp.length === 0) return null;
  for (const p of (paths || [])) {
    const ref = loadRef(p.id);
    if (!ref || ref.length !== fp.length) continue;
    if (ref.every((v, i) => v === fp[i])) return p;
  }
  return null;
}

const PATHS = [
  { id: 'scenario-a', title: 'scenario title A' },
  { id: 'scenario-b', title: 'scenario title B' },
];

const STEPS_A = [
  { app: 'app-x', testid: 'btn-open', kind: 'click' },
  { app: 'app-x', testid: 'btn-add', kind: 'click' },
  { app: 'app-x', testid: 'btn-pay', kind: 'click' },
];

test('일치 — 같은 testid 순서열이면 첫 번째 경로 반환', () => {
  const ref = buildWalkFingerprint(STEPS_A);
  const loadRef = (id) => id === 'scenario-a' ? ref : null;
  const result = findScenarioMatch(STEPS_A, PATHS, loadRef);
  assert.ok(result !== null, '매칭 결과가 null 이면 안 됨');
  assert.equal(result.id, 'scenario-a');
});

test('불일치 — 다른 testid 순서열이면 null 반환', () => {
  const ref = buildWalkFingerprint(STEPS_A);
  const loadRef = (id) => id === 'scenario-a' ? ref : null;
  const differentSteps = [
    { app: 'app-x', testid: 'btn-cancel', kind: 'click' },
  ];
  const result = findScenarioMatch(differentSteps, PATHS, loadRef);
  assert.equal(result, null);
});

test('No 응답 — 빈 steps 는 null 반환 (경로 없음)', () => {
  const loadRef = () => ['app-x:btn-open'];
  const result = findScenarioMatch([], PATHS, loadRef);
  assert.equal(result, null);
});
