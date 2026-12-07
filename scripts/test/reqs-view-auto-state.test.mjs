// scripts/test/reqs-view-auto-state.test.mjs  M3-1207-H
// 자동 상태 판정 · 실기 대기 표시 · f=실기 대기만 · 그룹 정렬 · 완료 숨김 · 폭 테스트
//
// 커버:
//   T-AUTO-STATE-5KIND    판정 표 5종 (완료·대체됨·보류·실기대기·진행·미발부)
//   T-AUTO-REVIEW-ONLY    리뷰 프롬프트만 남은 경우 — done=true → 실기 대기
//   T-AUTO-NO-PR          PR 없는 진단 프롬프트 — done=true → 실기 대기
//   T-FILTER-WAITING      filterWaiting=true → 실기 대기만 보임
//   T-FILTER-WAITING-LABEL 머리줄에 "[f] 실기 대기만 (N)" 표시
//   T-HEAD-WAITING-COUNT  머리 집계에 "실기 대기 N" 표시
//   T-SORT-GROUP          진행·미발부 먼저, 실기 대기 다음
//   T-HIDE-DONE           완료·대체됨 숨김 유지
//   T-WIDTH-WAITING-LABEL STEP 칸 "실기 대기" 레이블 폭 넘침 없음

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  computeAutoReqState,
  computeHeadCounts,
  computeShownReqsCount,
  renderReqsSection,
  renderUnifiedReqRow,
  sortReqs,
} from '../watch/reqs-view.mjs';
import { displayWidth, stripAnsi } from '../watch/text-width.mjs';

// ─── fixtures ──────────────────────────────────────────────────────────────

const NOW_MS = new Date('2026-12-07T00:00:00+07:00').getTime();

function makeReq(over = {}) {
  return {
    id: 'R100', cat: '설계심', title: '테스트 요구',
    asked_at: '2026-12-04T10:00:00+07:00', source: 'ledger/x.md',
    priority: 'P1', state_manual: null, redot_count: 0, edit_count: 0,
    last_asked_at: '2026-12-04T10:00:00+07:00', origin: 'kyu',
    bubble_ids: [], text_versions: [], wait_reason: null,
    ...over,
  };
}

function makePrompt(over = {}) {
  return {
    type: 'prompt', id: 'M0-1207-X', hub: 'm0',
    stepNum: 2, stepLabel: '작업', stepMins: 30,
    claimState: 'started', isDone: false,
    prs: [], reqRefs: [], title: '테스트 작업',
    ...over,
  };
}

function makeReqsData(reqs = [], overrides = {}) {
  return {
    ok: true,
    reqs,
    events: [],
    issuedIds: new Map(),
    ledgerSha: 'abc1234',
    ledgerAtMs: NOW_MS - 5_000,
    lastIssueAtMs: null,
    preTransferMissing: 0,
    nowMs: NOW_MS,
    ...overrides,
  };
}

// ─── T-AUTO-STATE-5KIND: 판정 표 5종 ─────────────────────────────────────────

test('T-AUTO-STATE-5KIND · state_manual=완료 → 완료', () => {
  assert.equal(computeAutoReqState(makeReq({ state_manual: '완료' }), []), '완료');
});

test('T-AUTO-STATE-5KIND · state_manual=대체됨 → 대체됨', () => {
  assert.equal(computeAutoReqState(makeReq({ state_manual: '대체됨' }), []), '대체됨');
});

test('T-AUTO-STATE-5KIND · state_manual=보류 → 보류', () => {
  assert.equal(computeAutoReqState(makeReq({ state_manual: '보류' }), []), '보류');
});

test('T-AUTO-STATE-5KIND · state_manual=실기 → 실기 대기', () => {
  assert.equal(computeAutoReqState(makeReq({ state_manual: '실기' }), []), '실기 대기');
});

test('T-AUTO-STATE-5KIND · state_manual=null, 연결 없음 → 미발부', () => {
  assert.equal(computeAutoReqState(makeReq({ state_manual: null }), []), '미발부');
});

test('T-AUTO-STATE-5KIND · state_manual=null, 연결 전부 done → 실기 대기', () => {
  const prompts = [
    makePrompt({ isDone: true, claimState: 'done' }),
    makePrompt({ id: 'M0-1207-Y', isDone: true, claimState: 'done' }),
  ];
  assert.equal(computeAutoReqState(makeReq({ state_manual: null }), prompts), '실기 대기');
});

test('T-AUTO-STATE-5KIND · state_manual=null, 연결 중 하나라도 not done → 진행', () => {
  const prompts = [
    makePrompt({ isDone: true, claimState: 'done' }),
    makePrompt({ id: 'M0-1207-Y', isDone: false, claimState: 'started' }),
  ];
  assert.equal(computeAutoReqState(makeReq({ state_manual: null }), prompts), '진행');
});

// ─── T-AUTO-REVIEW-ONLY: 리뷰 프롬프트만 남은 경우 ───────────────────────────

test('T-AUTO-REVIEW-ONLY · r0 허브 리뷰 프롬프트 done=true → 실기 대기', () => {
  const reviewPrompt = makePrompt({ hub: 'r0', isDone: true, claimState: 'done', prs: [] });
  assert.equal(computeAutoReqState(makeReq({ state_manual: null }), [reviewPrompt]), '실기 대기');
});

test('T-AUTO-REVIEW-ONLY · r0 허브 리뷰 프롬프트 not done → 진행', () => {
  const reviewPrompt = makePrompt({ hub: 'r0', isDone: false, claimState: 'started', prs: [] });
  assert.equal(computeAutoReqState(makeReq({ state_manual: null }), [reviewPrompt]), '진행');
});

// ─── T-AUTO-NO-PR: PR 없는 진단 프롬프트 ─────────────────────────────────────

test('T-AUTO-NO-PR · PR 없는 진단(diag) 프롬프트 done=true → 실기 대기', () => {
  const diagPrompt = makePrompt({ hub: 'm2', isDone: true, claimState: 'done', prs: [] });
  assert.equal(computeAutoReqState(makeReq({ state_manual: null }), [diagPrompt]), '실기 대기');
});

test('T-AUTO-NO-PR · PR 없는 진단 프롬프트 not done → 진행', () => {
  const diagPrompt = makePrompt({ hub: 'm2', isDone: false, claimState: 'started', prs: [] });
  assert.equal(computeAutoReqState(makeReq({ state_manual: null }), [diagPrompt]), '진행');
});

// ─── T-FILTER-WAITING: filterWaiting=true ─────────────────────────────────────

test('T-FILTER-WAITING · filterWaiting=true → 실기 대기 req 만 표시', () => {
  const prompts = new Map([
    ['R001', [makePrompt({ isDone: true, claimState: 'done' })]],
    // R002: 연결 없음 → 미발부 (숨겨짐)
  ]);
  const data = makeReqsData([
    makeReq({ id: 'R001', state_manual: null }),
    makeReq({ id: 'R002', state_manual: null }),
  ]);
  // allJson: 허브 실행 중 → idle=false → "놀고 있는 허브" 경고(req ID 포함)가 안 뜸
  const allJson = { hubs: { m1: { current: { step: 1 } } } };
  const lines = renderReqsSection({ data, allJson, nowMs: NOW_MS, termW: 120,
    filterWaiting: true, promptsByReqId: prompts });
  const plain = stripAnsi(lines.join('\n'));
  assert.ok(/R001/.test(plain), '실기 대기 R001 보임');
  assert.ok(!/R002/.test(plain), '미발부 R002 숨겨짐');
});

test('T-FILTER-WAITING · filterWaiting=false → 실기 대기 포함 완료 아닌 전부 표시', () => {
  const prompts = new Map([
    ['R001', [makePrompt({ isDone: true, claimState: 'done' })]],
  ]);
  const data = makeReqsData([
    makeReq({ id: 'R001', state_manual: null }),
    makeReq({ id: 'R002', state_manual: null }),
  ]);
  const lines = renderReqsSection({ data, allJson: null, nowMs: NOW_MS, termW: 120,
    filterWaiting: false, promptsByReqId: prompts });
  const plain = stripAnsi(lines.join('\n'));
  assert.ok(/R001/.test(plain), '실기 대기 R001 보임');
  assert.ok(/R002/.test(plain), '미발부 R002 보임');
});

test('T-FILTER-WAITING · filterWaiting=true 에서 행 제한 없음 — 실기 대기 10개 전부 보임', () => {
  const prompts = new Map();
  const reqs = Array.from({ length: 10 }, (_, i) => {
    const id = `R${String(i + 1).padStart(3, '0')}`;
    prompts.set(id, [makePrompt({ isDone: true, claimState: 'done' })]);
    return makeReq({ id, state_manual: null });
  });
  const data = makeReqsData(reqs);
  const lines = renderReqsSection({ data, allJson: null, nowMs: NOW_MS, termW: 120,
    filterWaiting: true, promptsByReqId: prompts });
  const plain = stripAnsi(lines.join('\n'));
  for (let i = 1; i <= 10; i++) {
    assert.ok(plain.includes(`R${String(i).padStart(3, '0')}`), `R${i} 보임`);
  }
});

// ─── T-FILTER-WAITING-LABEL: 머리줄 표시 ────────────────────────────────────

test('T-FILTER-WAITING-LABEL · filterWaiting=true → "[f] 실기 대기만 (N)"', () => {
  const prompts = new Map([
    ['R001', [makePrompt({ isDone: true, claimState: 'done' })]],
  ]);
  const data = makeReqsData([makeReq({ id: 'R001', state_manual: null })]);
  const lines = renderReqsSection({ data, allJson: null, nowMs: NOW_MS, termW: 120,
    filterWaiting: true, promptsByReqId: prompts });
  const head = stripAnsi(lines[0]);
  assert.ok(/\[f\] 실기 대기만/.test(head), '머리줄에 "[f] 실기 대기만" 포함');
  assert.ok(/\(1\)/.test(head), '실기 대기 수 1 표시');
});

test('T-FILTER-WAITING-LABEL · filterWaiting=false → "[f] 전체"', () => {
  const data = makeReqsData([makeReq({ id: 'R001', state_manual: null })]);
  const lines = renderReqsSection({ data, allJson: null, nowMs: NOW_MS, termW: 120 });
  const head = stripAnsi(lines[0]);
  assert.ok(/\[f\] 전체/.test(head), '머리줄에 "[f] 전체" 포함');
});

// ─── T-HEAD-WAITING-COUNT: 머리 집계 ─────────────────────────────────────────

test('T-HEAD-WAITING-COUNT · computeHeadCounts 에 실기대기 집계 포함', () => {
  const reqs = [
    makeReq({ id: 'R001', state_manual: '실기' }),  // 실기 → 실기 대기
    makeReq({ id: 'R002', state_manual: null }),     // 연결 없음 → 미발부
    makeReq({ id: 'R003', state_manual: '완료' }),    // 완료
  ];
  const prompts = new Map([
    ['R001', []],  // 실기는 연결 없어도 실기 대기
  ]);
  const head = computeHeadCounts(reqs, new Map(), prompts);
  assert.equal(head.실기대기, 1, '실기 대기 1건');
  assert.ok('실기대기' in head, 'head 에 실기대기 키 있음');
});

test('T-HEAD-WAITING-COUNT · 머리줄 텍스트에 "실기 대기 N" 포함', () => {
  const prompts = new Map([
    ['R001', [makePrompt({ isDone: true, claimState: 'done' })]],
  ]);
  const data = makeReqsData([
    makeReq({ id: 'R001', state_manual: null }),
    makeReq({ id: 'R002', state_manual: null }),
  ]);
  const lines = renderReqsSection({ data, allJson: null, nowMs: NOW_MS, termW: 120, promptsByReqId: prompts });
  const head = stripAnsi(lines[0]);
  assert.ok(/실기 대기 1/.test(head), '머리줄에 "실기 대기 1" 포함');
});

// ─── T-SORT-GROUP: 그룹 정렬 ──────────────────────────────────────────────────

test('T-SORT-GROUP · 진행 먼저, 실기 대기 다음, 미발부 진행과 같은 그룹', () => {
  const progP = makePrompt({ isDone: false, claimState: 'started' });
  const doneP = makePrompt({ isDone: true, claimState: 'done' });
  const prompts = new Map([
    ['R-WAIT', [doneP]],   // 실기 대기
    ['R-PROG', [progP]],   // 진행
    // R-NONE: 미발부 (연결 없음)
  ]);
  const reqs = [
    makeReq({ id: 'R-WAIT', priority: 'P0' }),
    makeReq({ id: 'R-PROG', priority: 'P1' }),
    makeReq({ id: 'R-NONE', priority: 'P0' }),
  ];
  const sorted = sortReqs(reqs, new Map(), prompts).map(r => r.id);
  // 진행·미발부(rank 0) → 실기 대기(rank 1)
  const waitIdx = sorted.indexOf('R-WAIT');
  const progIdx = sorted.indexOf('R-PROG');
  const noneIdx = sorted.indexOf('R-NONE');
  assert.ok(waitIdx > progIdx, '실기 대기는 진행보다 뒤');
  assert.ok(waitIdx > noneIdx, '실기 대기는 미발부보다 뒤');
});

test('T-SORT-GROUP · 같은 그룹 내에서는 P0 > P1 > P2', () => {
  const prompts = new Map();
  const reqs = [
    makeReq({ id: 'A', priority: 'P2' }),
    makeReq({ id: 'B', priority: 'P0' }),
    makeReq({ id: 'C', priority: 'P1' }),
  ];
  const sorted = sortReqs(reqs, new Map(), prompts).map(r => r.id);
  assert.deepEqual(sorted, ['B', 'C', 'A'], 'P0 → P1 → P2 순서');
});

// ─── T-HIDE-DONE: 완료·대체됨 숨김 유지 ──────────────────────────────────────

test('T-HIDE-DONE · 완료 req 는 첫 화면에서 숨겨짐', () => {
  const data = makeReqsData([
    makeReq({ id: 'R001', state_manual: null, title: '활성 항목' }),
    makeReq({ id: 'R002', state_manual: '완료', title: '완료된 항목 숨겨야함' }),
    makeReq({ id: 'R003', state_manual: '대체됨', title: '대체된 항목 숨겨야함' }),
  ]);
  const lines = renderReqsSection({ data, allJson: null, nowMs: NOW_MS, termW: 120 });
  const plain = stripAnsi(lines.join('\n'));
  assert.ok(plain.includes('활성 항목') || plain.includes('R001'), 'R001 활성 항목 보임');
  assert.ok(!plain.includes('완료된 항목'), '완료 항목 숨겨짐');
  assert.ok(!plain.includes('대체된 항목'), '대체됨 항목 숨겨짐');
});

test('T-HIDE-DONE · computeShownReqsCount 에서 완료·대체됨 제외', () => {
  const data = makeReqsData([
    makeReq({ id: 'R001', state_manual: null }),
    makeReq({ id: 'R002', state_manual: '완료' }),
    makeReq({ id: 'R003', state_manual: '대체됨' }),
    makeReq({ id: 'R004', state_manual: null }),
  ]);
  assert.equal(computeShownReqsCount(data), 2, '완료·대체됨 2개 제외 → 2개');
});

// ─── T-WIDTH-WAITING-LABEL: STEP 칸 "실기 대기" 폭 ─────────────────────────

test('T-WIDTH-WAITING-LABEL · "실기 대기" 레이블 STEP 칸에 표시', () => {
  const req = makeReq({ state_manual: null });
  const p = makePrompt({ isDone: true, claimState: 'done' });
  const line = renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [p] }, { W: 120 });
  const plain = stripAnsi(line);
  assert.ok(plain.includes('실기 대기'), 'STEP 칸에 "실기 대기" 표시');
});

test('T-WIDTH-WAITING-LABEL · width=112 에서 "실기 대기" 레이블 넘침 없음', () => {
  const req = makeReq({ state_manual: null, title: '긴 제목 '.repeat(10) });
  const p = makePrompt({ isDone: true, claimState: 'done' });
  const line = renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [p] }, { W: 112 });
  assert.ok(displayWidth(stripAnsi(line)) <= 112, `폭 ${displayWidth(stripAnsi(line))} ≤ 112`);
  assert.ok(stripAnsi(line).includes('실기 대기'), '"실기 대기" 표시');
});

test('T-WIDTH-WAITING-LABEL · width=157 에서 넘침 없음', () => {
  const req = makeReq({ state_manual: null, title: '한글 제목 '.repeat(10) });
  const p = makePrompt({ isDone: true, claimState: 'done' });
  const line = renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [p] }, { W: 157 });
  assert.ok(displayWidth(stripAnsi(line)) <= 157, `폭 ${displayWidth(stripAnsi(line))} ≤ 157`);
});

test('T-WIDTH-WAITING-LABEL · 진행 중 req 는 "실기 대기" 없이 step 정보 표시', () => {
  const req = makeReq({ state_manual: null });
  const p = makePrompt({ isDone: false, claimState: 'started', stepNum: 2, stepLabel: '작업', stepMins: 30 });
  const line = stripAnsi(renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [p] }, { W: 120 }));
  assert.ok(!line.includes('실기 대기'), '진행 중엔 "실기 대기" 없어야 함');
  assert.ok(line.includes('2(작업'), 'step 정보 표시');
});
