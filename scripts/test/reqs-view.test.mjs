// scripts/test/reqs-view.test.mjs · M0-1202-C
// 「요구」 구역 R3 테스트 — plans/ci-watch-reqs-20261202.md §7 + Kyu 16:17 "데이터 실존".
//
// 커버:
//   T-EMPTY     원장 미생성 → "요구 (원장 미생성/오류)" 한 줄만 · 본문 0줄
//   T-NODATA    데이터 없는 칸(예: 다음 깨어남) 렌더 0
//   T-HEAD      미완 · 미발부 · 보류 · 🔴 집계 머리줄
//   T-SORT      우선순위 → 🔴 → 미발부 경과 정렬 (P0 > P1 > P2, 같은 P에서 🔴 많은 쪽 먼저)
//   T-OVER1D    미발부 경과 ≥1일 빨강 색 적용
//   T-IDLE-HUB  허브 전원 쉼 + 보낼 수 있는 미발부 ≥1 → ⚠ 놀고 있는 허브 1줄
//   T-BUSY-HUB  허브 current 있음 → 경보 없음
//   T-WAIT-GRP  미발부 wait_reason code 별 집계 + ⚠이유없음 수
//   T-WIDTH     한글 폭 2칸(CW-RENDER) · 각 줄 터미널 폭 이내

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  collectReqsData,
  renderReqsSection,
  sortReqs,
  computeHeadCounts,
  groupWaitReasons,
  anyHubRunning,
  sendableUnissued,
  classifyReq,
  renderRow,
  REQS_DEFAULT_ROWS,
} from '../watch/reqs-view.mjs';
import { displayWidth, stripAnsi } from '../watch/text-width.mjs';

// ─── fixtures ──────────────────────────────────────────────────────────────

const NOW_MS = new Date('2026-12-02T18:00:00+07:00').getTime();

function makeReq(over = {}) {
  return {
    id: 'R100',
    cat: '설계심',
    title: '테스트 요구',
    asked_at: '2026-12-01T13:18:00+07:00',
    source: 'ledger/x.md',
    priority: 'P1',
    state_manual: null,
    redot_count: 0,
    edit_count: 0,
    last_asked_at: '2026-12-01T13:18:00+07:00',
    origin: 'kyu',
    bubble_ids: [],
    text_versions: [],
    wait_reason: { code: '결과', text: 'x' },
    ...over,
  };
}

function withTmpRepo(fn) {
  const root = mkdtempSync(join(tmpdir(), 'reqs-view-'));
  try { return fn(root); } finally { rmSync(root, { recursive: true, force: true }); }
}

// ─── T-EMPTY: ledger 미생성 ────────────────────────────────────────────────

test('T-EMPTY · 원장 미생성 시 "요구 (원장 미생성/오류)" 한 줄만', () => {
  withTmpRepo((root) => {
    const data = collectReqsData({ repoRoot: root, nowMs: NOW_MS });
    assert.equal(data.ok, false);
    const lines = renderReqsSection({ data, allJson: null, nowMs: NOW_MS, termW: 120 });
    assert.equal(lines.length, 1, 'ledger 미생성 시 body 0줄이어야 함');
    const plain = stripAnsi(lines[0]);
    assert.ok(/원장 미생성/.test(plain), '머리줄에 "원장 미생성" 포함');
    assert.ok(/요구/.test(plain), '머리줄에 "요구" 포함');
  });
});

test('T-EMPTY · 원장 JSON 깨짐 → 본문 렌더 안 함', () => {
  withTmpRepo((root) => {
    mkdirSync(join(root, 'ledger'));
    writeFileSync(join(root, 'ledger', 'reqs.jsonl'), '{bad\n');
    const data = collectReqsData({ repoRoot: root, nowMs: NOW_MS });
    assert.equal(data.ok, false);
    const lines = renderReqsSection({ data, allJson: null, nowMs: NOW_MS, termW: 120 });
    assert.equal(lines.length, 1);
  });
});

// ─── T-NODATA: 데이터 없는 칸 렌더 0 ───────────────────────────────────────

test('T-NODATA · 데이터 출처 없는 칸("다음 깨어남") 은 아예 안 그린다', () => {
  const data = {
    ok: true,
    reqs: [makeReq()],
    events: [],
    issuedIds: new Map(),
    ledgerSha: 'abcdef1234',
    ledgerAtMs: NOW_MS - 12_000,
    lastIssueAtMs: NOW_MS - 15 * 60_000,
    preTransferMissing: 42,
    nowMs: NOW_MS,
  };
  const lines = renderReqsSection({ data, allJson: null, nowMs: NOW_MS, termW: 120 });
  const joined = stripAnsi(lines.join('\n'));
  assert.ok(!/다음 깨어남/.test(joined), '"다음 깨어남" 칸은 R4 에서 출처 정함 — 지금은 렌더 금지');
});

// ─── T-HEAD: 머리 집계 ─────────────────────────────────────────────────────

test('T-HEAD · 미완·미발부·보류·🔴 집계가 reqs 상태와 일치', () => {
  const issuedIds = new Map([['R002', 'm0']]);
  const reqs = [
    makeReq({ id: 'R001', state_manual: null, redot_count: 2 }),            // 미완 · 미발부
    makeReq({ id: 'R002', state_manual: null, redot_count: 0 }),            // 미완 · 발부 (queue)
    makeReq({ id: 'R003', state_manual: '보류', redot_count: 1 }),           // 미완 · 보류
    makeReq({ id: 'R004', state_manual: '실기', redot_count: 0 }),           // 미완 · 실기
    makeReq({ id: 'R005', state_manual: '완료', redot_count: 0 }),           // 완료 (미완 아님)
  ];
  const head = computeHeadCounts(reqs, issuedIds);
  assert.equal(head.미완, 4);
  assert.equal(head.미발부, 1);
  assert.equal(head.보류, 1);
  assert.equal(head.redot, 3);
});

test('T-HEAD · 머리줄 텍스트 포맷 "N건 · 미완 K · 미발부 L · 보류 M · 🔴 R"', () => {
  const data = {
    ok: true,
    reqs: [makeReq({ id: 'R001' })],
    events: [],
    issuedIds: new Map(),
    ledgerSha: 'abcdef1234',
    ledgerAtMs: NOW_MS - 12_000,
    lastIssueAtMs: null,
    preTransferMissing: 0,
    nowMs: NOW_MS,
  };
  const lines = renderReqsSection({ data, allJson: null, nowMs: NOW_MS, termW: 120 });
  const head = stripAnsi(lines[0]);
  assert.ok(/1건/.test(head));
  assert.ok(/미완 1/.test(head));
  assert.ok(/미발부 1/.test(head));
  assert.ok(/보류 0/.test(head));
  assert.ok(/🔴 0/.test(head));
  assert.ok(/원장 abcdef1/.test(head));
  assert.ok(/초 전|분 전/.test(head));
});

// ─── T-SORT: 정렬 ─────────────────────────────────────────────────────────

test('T-SORT · 우선순위 → 🔴 → 미발부 경과(오래된 순)', () => {
  const issuedIds = new Map();
  const reqs = [
    makeReq({ id: 'A', priority: 'P1', redot_count: 0, asked_at: '2026-12-02T00:00:00+07:00' }),
    makeReq({ id: 'B', priority: 'P0', redot_count: 0, asked_at: '2026-12-02T00:00:00+07:00' }),
    makeReq({ id: 'C', priority: 'P0', redot_count: 2, asked_at: '2026-12-02T00:00:00+07:00' }),
    makeReq({ id: 'D', priority: 'P0', redot_count: 2, asked_at: '2026-12-01T00:00:00+07:00' }),
    makeReq({ id: 'E', priority: 'P2', redot_count: 5, asked_at: '2026-12-02T00:00:00+07:00' }),
  ];
  const sorted = sortReqs(reqs, issuedIds).map(r => r.id);
  assert.deepEqual(sorted, ['D', 'C', 'B', 'A', 'E']);
});

// ─── T-OVER1D: 미발부 경과 ≥1일 빨강 ───────────────────────────────────────

test('T-OVER1D · 미발부 ≥1일 경과는 빨간 ANSI 코드 적용', () => {
  const issuedIds = new Map();
  const over = makeReq({ id: 'R100', asked_at: '2026-11-30T13:18:00+07:00' }); // ~2일 전
  const under = makeReq({ id: 'R101', asked_at: '2026-12-02T15:00:00+07:00' }); // ~3시간 전
  const overLine = renderRow(over, { nowMs: NOW_MS, issuedIds });
  const underLine = renderRow(under, { nowMs: NOW_MS, issuedIds });
  assert.ok(/\x1b\[31m/.test(overLine), '≥1일 경과는 빨강');
  assert.ok(!/\x1b\[31m[^\x1b]*\d\.\d일/.test(underLine), '<1일 경과는 빨강 아님');
});

// ─── T-IDLE-HUB: 놀고 있는 허브 경보 ───────────────────────────────────────

test('T-IDLE-HUB · 허브 전원 쉼 + 보낼 수 있는 미발부 ≥1 → 경보 1줄', () => {
  const data = {
    ok: true,
    reqs: [makeReq({ id: 'R100', wait_reason: { code: '결과', text: 'x' } })],
    events: [],
    issuedIds: new Map(),
    ledgerSha: 'a1b2c3d',
    ledgerAtMs: NOW_MS - 5000,
    lastIssueAtMs: null,
    preTransferMissing: 0,
    nowMs: NOW_MS,
  };
  const allJson = { hubs: { m0: { current: null }, m1: { current: null } } };
  const lines = renderReqsSection({ data, allJson, nowMs: NOW_MS, termW: 120 });
  const warnLines = lines.filter(l => /놀고 있는 허브/.test(stripAnsi(l)));
  assert.equal(warnLines.length, 1, '정확히 1줄 경보');
  assert.ok(/⚠/.test(stripAnsi(warnLines[0])));
});

test('T-BUSY-HUB · 허브 하나라도 current 있으면 경보 없음', () => {
  const data = {
    ok: true,
    reqs: [makeReq({ id: 'R100', wait_reason: { code: '결과', text: 'x' } })],
    events: [],
    issuedIds: new Map(),
    ledgerSha: 'a1b2c3d',
    ledgerAtMs: NOW_MS - 5000,
    lastIssueAtMs: null,
    preTransferMissing: 0,
    nowMs: NOW_MS,
  };
  const allJson = { hubs: { m0: { current: 'M0-1202-C' }, m1: { current: null } } };
  const lines = renderReqsSection({ data, allJson, nowMs: NOW_MS, termW: 120 });
  const warnLines = lines.filter(l => /놀고 있는 허브/.test(stripAnsi(l)));
  assert.equal(warnLines.length, 0);
});

test('T-IDLE-HUB · wait_reason.code=Kyu|보류 는 "보낼 수 있는" 미발부 아님', () => {
  const reqs = [
    makeReq({ id: 'R1', wait_reason: { code: 'Kyu', text: 'x' } }),
    makeReq({ id: 'R2', wait_reason: { code: '보류', text: 'x' } }),
  ];
  const sendable = sendableUnissued(reqs, new Map());
  assert.equal(sendable.length, 0);
});

test('T-IDLE-HUB · wait_reason 없는 미발부(⚠이유없음) 도 "보낼 수 있는" 미발부로 포함 안 함? — 현재 설계는 포함', () => {
  // ⚠이유없음은 오케가 아직 이유를 안 적은 미발부. "보낼 수 있는" 판정에는 포함하지 않는 게 안전.
  // 단 현재 설계는 wait_reason code!==Kyu·보류 로 필터 → code 없음 = 포함. 명시적으로 문서화.
  const reqs = [makeReq({ id: 'R1', wait_reason: null })];
  const sendable = sendableUnissued(reqs, new Map());
  assert.equal(sendable.length, 1, '현재 설계: wait_reason 없는 미발부도 "보낼 수 있는" 으로 분류');
});

// ─── T-WAIT-GRP: 대기 이유 집계 ──────────────────────────────────────────

test('T-WAIT-GRP · wait_reason code 별 집계 + ⚠이유없음', () => {
  const reqs = [
    makeReq({ id: 'R1', wait_reason: { code: '결과', text: 'x' } }),
    makeReq({ id: 'R2', wait_reason: { code: '결과', text: 'y' } }),
    makeReq({ id: 'R3', wait_reason: { code: 'Kyu', text: 'z' } }),
    makeReq({ id: 'R4', wait_reason: null }),
    makeReq({ id: 'R5', state_manual: '보류', wait_reason: null }), // 미발부 아님
  ];
  const { counts, missing } = groupWaitReasons(reqs, new Map());
  assert.equal(counts.get('결과'), 2);
  assert.equal(counts.get('Kyu'), 1);
  assert.equal(missing, 1);
});

// ─── T-WIDTH: CW-RENDER 한글 폭 ──────────────────────────────────────────

test('T-WIDTH · 각 줄의 표시 폭이 termW 이내 (한글 2칸)', () => {
  const data = {
    ok: true,
    reqs: Array.from({ length: 10 }, (_, i) => makeReq({
      id: `R${String(i + 1).padStart(3, '0')}`,
      cat: '설계심',
      origin: '설계심',
      priority: i % 2 === 0 ? 'P0' : 'P1',
      redot_count: (i % 3),
      title: '한글 제목 가나다 라마바 사아자 차카타 파하 1234567890',
      asked_at: '2026-12-01T13:18:00+07:00',
      wait_reason: { code: '결과', text: 'M3-1202-C' },
    })),
    events: [],
    issuedIds: new Map(),
    ledgerSha: 'a1b2c3d',
    ledgerAtMs: NOW_MS - 10_000,
    lastIssueAtMs: NOW_MS - 1_000_000,
    preTransferMissing: 10,
    nowMs: NOW_MS,
  };
  const termW = 140;
  const lines = renderReqsSection({ data, allJson: null, nowMs: NOW_MS, termW });
  for (const [i, l] of lines.entries()) {
    const w = displayWidth(l);
    assert.ok(w <= termW, `line ${i} width=${w} > ${termW} · ${stripAnsi(l)}`);
  }
});

test('T-WIDTH · 기본 8줄 (전체 10 중)', () => {
  const data = {
    ok: true,
    reqs: Array.from({ length: 10 }, (_, i) => makeReq({
      id: `R${String(i + 1).padStart(3, '0')}`,
      priority: 'P1',
    })),
    events: [],
    issuedIds: new Map(),
    ledgerSha: 'a1b2c3d',
    ledgerAtMs: NOW_MS - 10_000,
    lastIssueAtMs: null,
    preTransferMissing: 0,
    nowMs: NOW_MS,
  };
  const lines = renderReqsSection({ data, allJson: null, nowMs: NOW_MS, termW: 140 });
  // 머리 1 + 오케 줄(대기 집계 있음) + 8 요구 줄 + 하단 1 = 11 (놀고 있는 허브 allJson null이라 없음)
  // 구조: header(1) + orch(1, 대기집계 있음) + 8 rows + footer(1) = 11
  const bodyRows = lines.filter(l => /\bR\d{3}\b\s+P[0-3]/.test(stripAnsi(l)));
  assert.equal(bodyRows.length, REQS_DEFAULT_ROWS);
});

// ─── T-CLASSIFY: 상태 분류 ─────────────────────────────────────────────────

test('T-CLASSIFY · state_manual + 큐 파일 유무로 상태 결정', () => {
  const issuedIds = new Map([['R002', 'm0']]);
  assert.equal(classifyReq(makeReq({ id: 'R001', state_manual: null }), issuedIds), '미발부');
  assert.equal(classifyReq(makeReq({ id: 'R002', state_manual: null }), issuedIds), '발부');
  assert.equal(classifyReq(makeReq({ id: 'R003', state_manual: '실기' }), issuedIds), '실기');
  assert.equal(classifyReq(makeReq({ id: 'R004', state_manual: '완료' }), issuedIds), '완료');
  assert.equal(classifyReq(makeReq({ id: 'R005', state_manual: '보류' }), issuedIds), '보류');
});

test('T-ANYHUB · 허브 current 판정', () => {
  assert.equal(anyHubRunning({ m0: { current: null } }), false);
  assert.equal(anyHubRunning({ m0: { current: 'X' } }), true);
  assert.equal(anyHubRunning(null), false);
  assert.equal(anyHubRunning({}), false);
});
