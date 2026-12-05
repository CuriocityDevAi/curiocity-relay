// sim/core/shell/__tests__/scenario-match.test.mjs
// R-γ2 시나리오 일치 비교 단위 테스트 (node:test).
// buildWalkFingerprint · findScenarioMatch · subjectParticle 순수 로직 복제.
import { test } from 'node:test';
import assert from 'node:assert/strict';

// app.js buildWalkFingerprint 복제 — excludeSet(optional) 지원.
function buildWalkFingerprint(steps, excludeSet) {
  const out = [];
  for (const s of steps) {
    if (!s.testid || !s.app) continue;
    const key = s.app + ':' + s.testid;
    if (excludeSet && excludeSet.has(key)) continue;
    if (out.length === 0 || out[out.length - 1] !== key) out.push(key);
  }
  return out;
}

// app.js findScenarioMatch 복제 — approvedTraces + loadRef 주입.
function findScenarioMatch(steps, paths, nonActionKeys, approvedTraces, loadRef) {
  const fp = buildWalkFingerprint(steps, nonActionKeys);
  if (fp.length === 0) return null;
  for (const p of (paths || [])) {
    const aTrace = (approvedTraces || {})[p.id];
    if (Array.isArray(aTrace) && aTrace.length > 0) {
      const aFp = buildWalkFingerprint(aTrace, nonActionKeys);
      if (aFp.length > 0 && aFp.length === fp.length && aFp.every((v, i) => v === fp[i])) return p;
    }
    const ref = loadRef ? loadRef(p.id) : null;
    if (!ref || ref.length !== fp.length) continue;
    if (ref.every((v, i) => v === fp[i])) return p;
  }
  return null;
}

// app.js subjectParticle 복제.
function subjectParticle(str) {
  if (!str) return '이';
  const last = str[str.length - 1];
  const code = last.charCodeAt(0);
  if (code < 0xAC00 || code > 0xD7A3) return '이';
  return (code - 0xAC00) % 28 === 0 ? '가' : '이';
}

// serve.mjs path-status 병합 순수 로직 복제.
function mergePaths(rawPaths, statusMap) {
  return rawPaths.map((p) => ({
    ...p,
    status: (statusMap[p.id] && statusMap[p.id].status) ? statusMap[p.id].status : (p.status ?? '미확인'),
  }));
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
  const result = findScenarioMatch(STEPS_A, PATHS, null, null, loadRef);
  assert.ok(result !== null, '매칭 결과가 null 이면 안 됨');
  assert.equal(result.id, 'scenario-a');
});

test('불일치 — 다른 testid 순서열이면 null 반환', () => {
  const ref = buildWalkFingerprint(STEPS_A);
  const loadRef = (id) => id === 'scenario-a' ? ref : null;
  const differentSteps = [
    { app: 'app-x', testid: 'btn-cancel', kind: 'click' },
  ];
  const result = findScenarioMatch(differentSteps, PATHS, null, null, loadRef);
  assert.equal(result, null);
});

test('No 응답 — 빈 steps 는 null 반환 (경로 없음)', () => {
  const loadRef = () => ['app-x:btn-open'];
  const result = findScenarioMatch([], PATHS, null, null, loadRef);
  assert.equal(result, null);
});

// ── M0-1205-B 추가 테스트 ──────────────────────────────────────────────────

test('새로고침 유지 — pathStatusMap 이 paths 상태를 덮어씀', () => {
  const rawPaths = [
    { id: 'pt-a', title: 'mock-title-a', status: '미확인' },
    { id: 'pt-b', title: 'mock-title-b', status: '미확인' },
  ];
  const statusMap = { 'pt-a': { status: '확인됨', at: '2026-12-05T00:00:00Z' } };
  const merged = mergePaths(rawPaths, statusMap);
  assert.equal(merged[0].status, '확인됨', 'pt-a status is overridden');
  assert.equal(merged[1].status, '미확인', 'pt-b keeps original');
});

test('조사 — 받침 없는 끝 글자(제·래·페)는 가', () => {
  assert.equal(subjectParticle('\uD604\uAE08 \uACB0\uC81C'), '가');
  assert.equal(subjectParticle('카드'), '가');
});

test('조사 — 받침 있는 끝 글자(님·결·폼)는 이', () => {
  assert.equal(subjectParticle('\uB2E4\uC74C\uC190\uB2D8'), '이');
  assert.equal(subjectParticle('\uD604\uAE08\uACB0'), '이');
});

test('액션 아님 제외 — excludeSet 에 있는 testid 는 지문에서 빠짐', () => {
  const steps = [
    { app: 'app-x', testid: 'btn-open', kind: 'click' },
    { app: 'app-x', testid: 'non-action-banner', kind: 'ui' }, // 비액션
    { app: 'app-x', testid: 'btn-pay', kind: 'click' },
  ];
  const exclude = new Set(['app-x:non-action-banner']);
  const fp = buildWalkFingerprint(steps, exclude);
  assert.deepEqual(fp, ['app-x:btn-open', 'app-x:btn-pay']);
  assert.ok(!fp.includes('app-x:non-action-banner'), '비액션 testid 는 지문에 없어야 함');
});

test('승인 파일 우선 — approvedTraces 가 localStorage ref 보다 우선 사용', () => {
  const approvedTrace = [
    { app: 'app-x', testid: 'btn-open' },
    { app: 'app-x', testid: 'btn-pay' },
  ];
  const approvedTraces = { 'scenario-a': approvedTrace };
  // localStorage ref 는 다른 순서 (불일치) — 그래도 approved 로 일치 확인
  const loadRef = () => ['app-x:btn-wrong'];
  const matchSteps = [
    { app: 'app-x', testid: 'btn-open', kind: 'click' },
    { app: 'app-x', testid: 'btn-pay', kind: 'click' },
  ];
  const result = findScenarioMatch(matchSteps, PATHS, null, approvedTraces, loadRef);
  assert.ok(result !== null, '승인 파일 기준으로 일치해야 함');
  assert.equal(result.id, 'scenario-a');
});
