// scripts/test/reqs-check.test.mjs · M0-1202-B
// 검사기 테스트: 거짓 기록 원천 차단 (Kyu 16:17 "데이터 실존" · 16:54 "이유 없는 미발부 거부")
//
// 커버 (REQ R2 §4·§15):
//   T-REJ-1 이유 없는 priority 이벤트 → reject
//   T-REJ-2 미발부 (queue 없음 + state_manual=null) 인데 wait_reason 없음 → reject
//   T-REJ-3 text_versions 에 current:true 가 2개 → reject
//   T-REJ-4 origin=설계심 인데 bubble_ids 비어있음 → reject
//   T-REJ-5 append-only 위반 (baseline 의 기존 이벤트 줄 수정) → reject
//   T-OK    위 전부 충족 → OK

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { validateLedger } from '../ledger/reqs-check.mjs';

// ─── helpers ──────────────────────────────────────────────────────────────

function setupRepo() {
  const root = mkdtempSync(join(tmpdir(), 'reqs-check-'));
  mkdirSync(join(root, 'ledger'), { recursive: true });
  mkdirSync(join(root, 'queue', 'm0'), { recursive: true });
  // dummy source file so source-exists check passes
  writeFileSync(join(root, 'ledger', 'decision-stub.md'), '# stub\n');
  return root;
}

function jsonl(lines) { return lines.map(o => JSON.stringify(o)).join('\n') + '\n'; }

function baseReq(over = {}) {
  return {
    id: 'R001',
    cat: '설계심',
    title: '자유/시나리오 두 모드',
    asked_at: '2026-12-01T13:18:00+07:00',
    source: 'ledger/decision-stub.md',
    priority: 'P0',
    state_manual: null,
    redot_count: 0,
    edit_count: 0,
    last_asked_at: '2026-12-01T13:18:00+07:00',
    origin: '설계심',
    bubble_ids: ['BB-1201-13:18-001'],
    wait_reason: { code: '결과', text: 'M3-1202-C 뒤' },
    text_versions: [{ at: '2026-12-01T13:18:00+07:00', text: '자유 테스트 / 시나리오 테스트 두 모드', current: true }],
    ...over,
  };
}

function writeOk(root) {
  writeFileSync(join(root, 'ledger', 'reqs.jsonl'), jsonl([baseReq()]));
  writeFileSync(join(root, 'ledger', 'reqs-events.jsonl'), jsonl([
    { at: '2026-12-01T13:18:00+07:00', id: 'R001', type: 'add', priority: 'P0', reason: '설계심 v2 승인 (Kyu 13:18)' },
  ]));
}

function cleanup(root) { try { rmSync(root, { recursive: true, force: true }); } catch {} }

function containsViolation(violations, substr) {
  return violations.some(v => v.includes(substr));
}

// ─── passing baseline ─────────────────────────────────────────────────────

test('T-OK: passing baseline fixture', () => {
  const root = setupRepo();
  try {
    writeOk(root);
    const r = validateLedger({ repoRoot: root });
    assert.equal(r.ok, true, `violations:\n${r.violations.join('\n')}`);
    assert.equal(r.violations.length, 0);
  } finally { cleanup(root); }
});

// ─── T-REJ-1: reason-less priority event ──────────────────────────────────

test('T-REJ-1: reason 없는 priority 이벤트 → reject', () => {
  const root = setupRepo();
  try {
    writeFileSync(join(root, 'ledger', 'reqs.jsonl'), jsonl([baseReq()]));
    writeFileSync(join(root, 'ledger', 'reqs-events.jsonl'), jsonl([
      { at: '2026-12-01T13:18:00+07:00', id: 'R001', type: 'add', priority: 'P0', reason: '설계심 v2 승인 (Kyu 13:18)' },
      { at: '2026-12-02T16:17:00+07:00', id: 'R001', type: 'priority', priority: 'P0', prev: 'P1', reason: '' },
    ]));
    const r = validateLedger({ repoRoot: root });
    assert.equal(r.ok, false);
    assert.ok(containsViolation(r.violations, 'reason 필수'),
      `missing reason violation:\n${r.violations.join('\n')}`);
  } finally { cleanup(root); }
});

// ─── T-REJ-2: 미발부 + wait_reason 없음 ───────────────────────────────────

test('T-REJ-2: 미발부 (queue 없음 + state null) + wait_reason 없음 → reject', () => {
  const root = setupRepo();
  try {
    const bad = baseReq();
    delete bad.wait_reason;
    writeFileSync(join(root, 'ledger', 'reqs.jsonl'), jsonl([bad]));
    writeFileSync(join(root, 'ledger', 'reqs-events.jsonl'), jsonl([
      { at: '2026-12-01T13:18:00+07:00', id: 'R001', type: 'add', priority: 'P0', reason: '설계심 v2 승인 (Kyu 13:18)' },
    ]));
    const r = validateLedger({ repoRoot: root });
    assert.equal(r.ok, false);
    assert.ok(containsViolation(r.violations, 'wait_reason 필수'),
      `missing wait_reason violation:\n${r.violations.join('\n')}`);
  } finally { cleanup(root); }
});

// ─── T-REJ-3: text_versions 에 current:true 2개 ───────────────────────────

test('T-REJ-3: text_versions current 2개 → reject', () => {
  const root = setupRepo();
  try {
    const bad = baseReq({
      edit_count: 1,
      text_versions: [
        { at: '2026-12-01T13:18:00+07:00', text: '초판',      current: true },
        { at: '2026-12-02T15:44:00+07:00', text: '수정',      current: true },
      ],
    });
    writeFileSync(join(root, 'ledger', 'reqs.jsonl'), jsonl([bad]));
    writeFileSync(join(root, 'ledger', 'reqs-events.jsonl'), jsonl([
      { at: '2026-12-01T13:18:00+07:00', id: 'R001', type: 'add', priority: 'P0', reason: '설계심 v2 승인 (Kyu 13:18)' },
      { at: '2026-12-02T15:44:00+07:00', id: 'R001', type: 'edit', reason: '같은 목적 수정 — 원문 교체 (Kyu 15:44)' },
    ]));
    const r = validateLedger({ repoRoot: root });
    assert.equal(r.ok, false);
    assert.ok(containsViolation(r.violations, 'current:true 가 정확히 1개'),
      `missing current-count violation:\n${r.violations.join('\n')}`);
  } finally { cleanup(root); }
});

// ─── T-REJ-4: origin=설계심 + bubble_ids [] ───────────────────────────────

test('T-REJ-4: origin=설계심 인데 bubble_ids 빈 배열 → reject', () => {
  const root = setupRepo();
  try {
    const bad = baseReq({ bubble_ids: [] });
    writeFileSync(join(root, 'ledger', 'reqs.jsonl'), jsonl([bad]));
    writeFileSync(join(root, 'ledger', 'reqs-events.jsonl'), jsonl([
      { at: '2026-12-01T13:18:00+07:00', id: 'R001', type: 'add', priority: 'P0', reason: '설계심 v2 승인 (Kyu 13:18)' },
    ]));
    const r = validateLedger({ repoRoot: root });
    assert.equal(r.ok, false);
    assert.ok(containsViolation(r.violations, 'bubble_ids'),
      `missing bubble_ids violation:\n${r.violations.join('\n')}`);
  } finally { cleanup(root); }
});

// ─── T-REJ-5: append-only 위반 (baseline 줄 수정) ─────────────────────────

test('T-REJ-5: append-only — baseline 의 기존 줄 변경 → reject', () => {
  const root = setupRepo();
  try {
    writeOk(root);
    const eventsPath = join(root, 'ledger', 'reqs-events.jsonl');
    const baselinePath = join(root, 'ledger', 'reqs-events.baseline.jsonl');
    // baseline = snapshot of the current state
    writeFileSync(baselinePath, jsonl([
      { at: '2026-12-01T13:18:00+07:00', id: 'R001', type: 'add', priority: 'P0', reason: '설계심 v2 승인 (Kyu 13:18)' },
    ]));
    // now modify the existing event line in events.jsonl (change reason)
    writeFileSync(eventsPath, jsonl([
      { at: '2026-12-01T13:18:00+07:00', id: 'R001', type: 'add', priority: 'P0', reason: '설계심 v2 (손댐) — baseline 과 다름' },
    ]));
    const r = validateLedger({ repoRoot: root, eventsBaseline: baselinePath });
    assert.equal(r.ok, false);
    assert.ok(containsViolation(r.violations, 'append-only'),
      `missing append-only violation:\n${r.violations.join('\n')}`);
  } finally { cleanup(root); }
});

// ─── T-OK-APPEND: append 는 OK ────────────────────────────────────────────

test('T-OK-APPEND: 이벤트 뒤에 append 는 통과', () => {
  const root = setupRepo();
  try {
    writeOk(root);
    const eventsPath = join(root, 'ledger', 'reqs-events.jsonl');
    const baselinePath = join(root, 'ledger', 'reqs-events.baseline.jsonl');
    writeFileSync(baselinePath, jsonl([
      { at: '2026-12-01T13:18:00+07:00', id: 'R001', type: 'add', priority: 'P0', reason: '설계심 v2 승인 (Kyu 13:18)' },
    ]));
    // append remention event — 실제로 reqs.jsonl 도 redot_count +1
    writeFileSync(join(root, 'ledger', 'reqs.jsonl'), jsonl([baseReq({ redot_count: 1, last_asked_at: '2026-12-02T15:44:00+07:00' })]));
    writeFileSync(eventsPath, jsonl([
      { at: '2026-12-01T13:18:00+07:00', id: 'R001', type: 'add', priority: 'P0', reason: '설계심 v2 승인 (Kyu 13:18)' },
      { at: '2026-12-02T15:44:00+07:00', id: 'R001', type: 'remention', reason: 'Kyu 15:44 "자유 테스트 모드 아직 안 보임"' },
    ]));
    const r = validateLedger({ repoRoot: root, eventsBaseline: baselinePath });
    assert.equal(r.ok, true, `violations:\n${r.violations.join('\n')}`);
  } finally { cleanup(root); }
});

// ─── 폐기·동결 · state 이벤트 (M2-1212-D) ─────────────────────────────────

for (const st of ['폐기', '동결']) {
  test(`T-STATE: state_manual='${st}' 허용 · wait_reason 불필요 · state 이벤트 허용`, () => {
    const root = setupRepo();
    try {
      const req = baseReq({ state_manual: st });
      delete req.wait_reason;
      writeFileSync(join(root, 'ledger', 'reqs.jsonl'), jsonl([req]));
      writeFileSync(join(root, 'ledger', 'reqs-events.jsonl'), jsonl([
        { at: '2026-12-01T13:18:00+07:00', id: 'R001', type: 'add', priority: 'P0', reason: '설계심 v2 승인 (Kyu 13:18)' },
        { at: '2026-12-02T10:00:00+07:00', id: 'R001', type: 'state', to: st, reason: 'Kyu 낡음 정리 — 닫기 판정' },
      ]));
      const r = validateLedger({ repoRoot: root });
      assert.equal(r.ok, true, `violations:\n${r.violations.join('\n')}`);
    } finally { cleanup(root); }
  });
}

test('T-STATE-REJ: state 이벤트 to 누락/잘못된 값 → reject', () => {
  const root = setupRepo();
  try {
    writeFileSync(join(root, 'ledger', 'reqs.jsonl'), jsonl([baseReq()]));
    writeFileSync(join(root, 'ledger', 'reqs-events.jsonl'), jsonl([
      { at: '2026-12-01T13:18:00+07:00', id: 'R001', type: 'add', priority: 'P0', reason: '설계심 v2 승인 (Kyu 13:18)' },
      { at: '2026-12-02T10:00:00+07:00', id: 'R001', type: 'state', to: '엉뚱', reason: 'Kyu 낡음 정리 — 닫기 판정' },
    ]));
    const r = validateLedger({ repoRoot: root });
    assert.equal(r.ok, false);
    assert.ok(containsViolation(r.violations, 'state 이벤트 to'));
  } finally { cleanup(root); }
});
