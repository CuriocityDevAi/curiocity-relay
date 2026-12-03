// scripts/test/reqs-view.test.mjs · M0-1202-C / M0-1202-F / M0-1202-G
// 「요구」 구역 R3+R4+R6 테스트 — plans/ci-watch-reqs-20261202.md §7 §3 §4 §R6.
//
// 커버 (R3):
//   T-EMPTY     원장 미생성 → "요구 (원장 미생성/오류)" 한 줄만 · 본문 0줄
//   T-NODATA    데이터 없는 칸(예: 다음 깨어남) 렌더 0
//   T-HEAD      미완 · 미발부 · 보류 · 🔴 집계 머리줄
//   T-SORT      우선순위 → 🔴 → 미발부 경과 정렬 (P0 > P1 > P2, 같은 P에서 🔴 많은 쪽 먼저)
//   T-OVER1D    미발부 경과 ≥1일 빨강 색 적용
//   T-IDLE-HUB  허브 전원 쉼 + 보낼 수 있는 미발부 ≥1 → ⚠ 놀고 있는 허브 1줄
//   T-BUSY-HUB  허브 current 있음 → 경보 없음
//   T-WAIT-GRP  미발부 wait_reason code 별 집계 + ⚠이유없음 수
//   T-WIDTH     한글 폭 2칸(CW-RENDER) · 각 줄 터미널 폭 이내
//
// 커버 (R4):
//   T-ANOMALY-ISSUED-NOQUE    state_manual='실기' + 큐 없음 → issued·no-queue
//   T-ANOMALY-DONE-NOPR       state_manual='완료' + PR 없음 → done·no-pr
//   T-ANOMALY-HOLD-RUN        state_manual='보류' + claim started → hold·running
//   T-ANOMALY-HOLD-STALE      state_manual='보류' + hold 이벤트 7일 초과 → hold·stale
//   T-ANOMALY-PR-MERGED-OPEN  mergedPrIds 있고 state_manual != '완료' → merged·open
//   T-ANOMALY-REMENTION-NOMOVE 48h 내 remention + 상태 변화 없음 → nudged·still
//   T-ANOMALY-PRIORITY-NOREASON priority 이벤트 reason 짧음 → no-reason
//   T-HEAD-AGE-GREY           원장 61초 전 → dim(회색) 색
//   T-HEAD-AGE-YELLOW         원장 301초 전 → yellow + ⚠ 원장 지연
//
// 커버 (R6):
//   T-FILTER-CAT       filterCat 설정 시 해당 분류만 렌더
//   T-FILTER-CAT-HEAD  filterCat 설정 시 머리줄에 "분류: X" 표시
//   T-CURSOR-MARK      cursor 행에 ► 마커 표시 · 나머지 행에 없음
//   T-DETAIL-RENDER    detailOpen=true → text_versions + 이벤트 이력 + wait_reason + source 렌더
//   T-DETAIL-NODATA    없는 필드 → "없음" 표시 (지어내지 않기)
//   T-NO-SECTION-DAMAGE 상세 열림 중 머리줄은 항상 유지 (다른 구역 손상 없음)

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
  computeReqAnomalies,
  renderHeader,
  renderDetailPanel,
  CAT_LIST,
  REQS_DEFAULT_ROWS,
  ANOMALY_KO,
  extractReqRefsFromText,
  buildLinkedPrIdsFromEvents,
  scanExtendedIssuedIds,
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

// ─── R4: computeReqAnomalies 7종 ──────────────────────────────────────────

test('T-ANOMALY-ISSUED-NOQUE · state_manual=실기 + 큐 없음 → issued·no-queue', () => {
  const reqs = [makeReq({ id: 'R001', state_manual: '실기' })];
  const result = computeReqAnomalies(reqs, [], { issuedIds: new Map(), nowMs: NOW_MS });
  assert.deepEqual(result.get('R001'), ['issued·no-queue']);
});

test('T-ANOMALY-ISSUED-NOQUE · 큐 있으면 경보 없음', () => {
  const reqs = [makeReq({ id: 'R001', state_manual: '실기' })];
  const result = computeReqAnomalies(reqs, [], {
    issuedIds: new Map([['R001', 'm0']]), nowMs: NOW_MS,
  });
  assert.ok(!result.has('R001'));
});

test('T-ANOMALY-DONE-NOPR · state_manual=완료 + PR 없음 → done·no-pr', () => {
  const reqs = [makeReq({ id: 'R001', state_manual: '완료' })];
  const result = computeReqAnomalies(reqs, [], { linkedPrIds: new Set(), nowMs: NOW_MS });
  assert.ok(result.get('R001')?.includes('done·no-pr'));
});

test('T-ANOMALY-DONE-NOPR · PR 있으면 경보 없음', () => {
  const reqs = [makeReq({ id: 'R001', state_manual: '완료' })];
  const result = computeReqAnomalies(reqs, [], {
    linkedPrIds: new Set(['R001']), nowMs: NOW_MS,
  });
  assert.ok(!result.has('R001'));
});

test('T-ANOMALY-HOLD-RUN · state_manual=보류 + claim started → hold·running', () => {
  const reqs = [makeReq({ id: 'R001', state_manual: '보류' })];
  const result = computeReqAnomalies(reqs, [], {
    claimStates: new Map([['R001', 'started']]), nowMs: NOW_MS,
  });
  assert.ok(result.get('R001')?.includes('hold·running'));
});

test('T-ANOMALY-HOLD-STALE · 마지막 hold 이벤트 8일 전 → hold·stale', () => {
  const holdAt = new Date(NOW_MS - 8 * 24 * 3600_000).toISOString();
  const reqs = [makeReq({ id: 'R001', state_manual: '보류' })];
  const events = [{ id: 'R001', type: 'hold', at: holdAt, reason: 'hold test reason' }];
  const result = computeReqAnomalies(reqs, events, { nowMs: NOW_MS });
  assert.ok(result.get('R001')?.includes('hold·stale'));
});

test('T-ANOMALY-HOLD-STALE · 마지막 hold 이벤트 3일 전 → 경보 없음', () => {
  const holdAt = new Date(NOW_MS - 3 * 24 * 3600_000).toISOString();
  const reqs = [makeReq({ id: 'R001', state_manual: '보류' })];
  const events = [{ id: 'R001', type: 'hold', at: holdAt, reason: 'hold test reason' }];
  const result = computeReqAnomalies(reqs, events, { nowMs: NOW_MS });
  assert.ok(!result.get('R001')?.includes('hold·stale'));
});

test('T-ANOMALY-PR-MERGED-OPEN · mergedPrIds 있고 state != 완료 → merged·open', () => {
  const reqs = [makeReq({ id: 'R001', state_manual: null })];
  const result = computeReqAnomalies(reqs, [], {
    mergedPrIds: new Set(['R001']), nowMs: NOW_MS,
  });
  assert.ok(result.get('R001')?.includes('merged·open'));
});

test('T-ANOMALY-PR-MERGED-OPEN · state=완료이면 경보 없음', () => {
  const reqs = [makeReq({ id: 'R001', state_manual: '완료' })];
  const result = computeReqAnomalies(reqs, [], {
    mergedPrIds: new Set(['R001']), linkedPrIds: new Set(['R001']), nowMs: NOW_MS,
  });
  assert.ok(!result.get('R001')?.includes('merged·open'));
});

test('T-ANOMALY-REMENTION-NOMOVE · 48h 내 remention + 상태 변화 없음 → nudged·still', () => {
  const mentionAt = new Date(NOW_MS - 24 * 3600_000).toISOString(); // 24h ago
  const reqs = [makeReq({ id: 'R001', state_manual: null })];
  const events = [{ id: 'R001', type: 'remention', at: mentionAt, reason: 'Kyu 재언급' }];
  const result = computeReqAnomalies(reqs, events, { nowMs: NOW_MS });
  assert.ok(result.get('R001')?.includes('nudged·still'));
});

test('T-ANOMALY-REMENTION-NOMOVE · 48h 초과 remention → 경보 없음', () => {
  const mentionAt = new Date(NOW_MS - 50 * 3600_000).toISOString(); // 50h ago
  const reqs = [makeReq({ id: 'R001', state_manual: null })];
  const events = [{ id: 'R001', type: 'remention', at: mentionAt, reason: 'Kyu 재언급' }];
  const result = computeReqAnomalies(reqs, events, { nowMs: NOW_MS });
  assert.ok(!result.get('R001')?.includes('nudged·still'));
});

test('T-ANOMALY-REMENTION-NOMOVE · remention 이후 state 변화 있으면 경보 없음', () => {
  const mentionAt = new Date(NOW_MS - 24 * 3600_000).toISOString();
  const changeAt = new Date(NOW_MS - 12 * 3600_000).toISOString();
  const reqs = [makeReq({ id: 'R001', state_manual: '보류' })];
  const events = [
    { id: 'R001', type: 'remention', at: mentionAt, reason: 'Kyu 재언급' },
    { id: 'R001', type: 'hold', at: changeAt, reason: 'v2 전 보류 결정으로 상태 변경됨' },
  ];
  const result = computeReqAnomalies(reqs, events, { nowMs: NOW_MS });
  assert.ok(!result.get('R001')?.includes('nudged·still'));
});

test('T-ANOMALY-PRIORITY-NOREASON · priority 이벤트 reason 10자 미만 → no-reason', () => {
  const reqs = [makeReq({ id: 'R001', state_manual: null })];
  const events = [{ id: 'R001', type: 'priority', at: new Date(NOW_MS).toISOString(), reason: '짧음' }];
  const result = computeReqAnomalies(reqs, events, { nowMs: NOW_MS });
  assert.ok(result.get('R001')?.includes('no-reason'));
});

test('T-ANOMALY-PRIORITY-NOREASON · reason 충분하면 경보 없음', () => {
  const reqs = [makeReq({ id: 'R001', state_manual: null })];
  const events = [{ id: 'R001', type: 'priority', at: new Date(NOW_MS).toISOString(), reason: 'storeport 전환 전 선착지 유지로 P0 유지' }];
  const result = computeReqAnomalies(reqs, events, { nowMs: NOW_MS });
  assert.ok(!result.get('R001')?.includes('no-reason'));
});

// ─── R4: renderHeader 신선도 띠 ───────────────────────────────────────────

function makeHeadArgs(overrides = {}) {
  return {
    totalCount: 10,
    headCounts: { 미완: 8, 미발부: 5, 보류: 1, redot: 2 },
    ledgerSha: 'abc1234',
    ledgerAtMs: NOW_MS - (overrides.ageSec ?? 10) * 1000,
    nowMs: NOW_MS,
    W: 120,
    ...overrides,
  };
}

test('T-HEAD-AGE-GREY · 원장 61초 전 → dim(회색) 색 적용', () => {
  const line = renderHeader(makeHeadArgs({ ageSec: 61 }));
  assert.ok(/\x1b\[2m/.test(line), 'dim ANSI 코드 있어야 함');
  assert.ok(!/\x1b\[33m/.test(line), 'yellow 코드 없어야 함');
  assert.ok(!/원장 지연/.test(stripAnsi(line)), '원장 지연 텍스트 없어야 함');
});

test('T-HEAD-AGE-YELLOW · 원장 301초 전 → yellow + ⚠ 원장 지연', () => {
  const line = renderHeader(makeHeadArgs({ ageSec: 301 }));
  assert.ok(/\x1b\[33m/.test(line), 'yellow ANSI 코드 있어야 함');
  assert.ok(/원장 지연/.test(stripAnsi(line)), '⚠ 원장 지연 텍스트 있어야 함');
});

test('T-HEAD-AGE-NORMAL · 원장 10초 전 → 색 없음 · 원장 지연 없음', () => {
  const line = renderHeader(makeHeadArgs({ ageSec: 10 }));
  assert.ok(!/원장 지연/.test(stripAnsi(line)));
});

// ─── R6: 단축키 · 상세 · 필터 ────────────────────────────────────────────────

const BUSY_ALL_JSON = { hubs: { m0: { current: 'M0-1202-G' } } };

function makeReqsData(overrides = {}) {
  return {
    ok: true,
    reqs: [
      makeReq({ id: 'R001', cat: '설계심', priority: 'P0', wait_reason: { code: 'Kyu', text: 'x' } }),
      makeReq({ id: 'R002', cat: 'POS',   priority: 'P1', wait_reason: { code: 'Kyu', text: 'x' } }),
      makeReq({ id: 'R003', cat: '설계심', priority: 'P2', wait_reason: { code: 'Kyu', text: 'x' } }),
    ],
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

test('T-FILTER-CAT · filterCat 설정 시 해당 분류만 렌더', () => {
  const data = makeReqsData();
  const lines = renderReqsSection({ data, allJson: BUSY_ALL_JSON, nowMs: NOW_MS, termW: 120, filterCat: 'POS' });
  const plain = stripAnsi(lines.join('\n'));
  assert.ok(/R002/.test(plain), 'POS 분류 R002 포함');
  assert.ok(!/R001/.test(plain), '설계심 R001 제외');
  assert.ok(!/R003/.test(plain), '설계심 R003 제외');
});

test('T-FILTER-CAT-HEAD · filterCat 설정 시 머리줄에 "분류: X" 표시', () => {
  const data = makeReqsData();
  const lines = renderReqsSection({ data, allJson: BUSY_ALL_JSON, nowMs: NOW_MS, termW: 120, filterCat: '설계심' });
  const head = stripAnsi(lines[0]);
  assert.ok(/분류: 설계심/.test(head), '머리줄에 "분류: 설계심" 포함');
});

test('T-FILTER-CAT · CAT_LIST 는 enum 값 8개를 순서대로 포함', () => {
  assert.equal(CAT_LIST.length, 8);
  assert.equal(CAT_LIST[0], '설계심');
  assert.equal(CAT_LIST[CAT_LIST.length - 1], '기타');
});

// M2-1203-F: ► 대신 전체 반전 강조(\x1b[7m)로 변경
test('T-CURSOR-MARK · cursor=0 이면 첫 행에 반전 강조, 나머지 없음', () => {
  const data = makeReqsData();
  const lines = renderReqsSection({ data, allJson: BUSY_ALL_JSON, nowMs: NOW_MS, termW: 120, cursor: 0 });
  const rowLines = lines.filter(l => /R00/.test(stripAnsi(l)));
  assert.ok(rowLines.length >= 1, '요구 행이 있어야 함');
  assert.ok(rowLines[0].includes('\x1b[7m'), '첫 행에 반전 강조(\x1b[7m) 있어야 함');
  for (const l of rowLines.slice(1)) {
    assert.ok(!l.includes('\x1b[7m'), '나머지 행에 반전 강조 없어야 함');
  }
});

test('T-CURSOR-MARK · cursor=-1 이면 모든 행에 반전 강조 없음', () => {
  const data = makeReqsData();
  const lines = renderReqsSection({ data, allJson: BUSY_ALL_JSON, nowMs: NOW_MS, termW: 120, cursor: -1 });
  for (const l of lines) {
    assert.ok(!l.includes('\x1b[7m'), '커서 없을 때 반전 강조 없음');
  }
});

test('T-DETAIL-RENDER · detailOpen=true → text_versions · 이벤트 이력 · wait_reason · source 렌더', () => {
  const req = makeReq({
    id: 'R001',
    cat: '설계심',
    source: 'ledger/decision-sim-v2.md#A1',
    wait_reason: { code: '결과', text: 'M3-1202-C' },
    text_versions: ['초기 텍스트', '현재 텍스트'],
  });
  const events = [
    { id: 'R001', type: 'add',      at: '2026-12-01T13:18:00+07:00', reason: '설계심 v2 승인(13:18)' },
    { id: 'R001', type: 'priority', at: '2026-12-02T16:17:00+07:00', priority: 'P0', reason: '재확인 — storeport 이관 전 선착지 유지' },
  ];
  const lines = renderDetailPanel(req, events, { W: 120 });
  const plain = stripAnsi(lines.join('\n'));

  assert.ok(/R001 상세/.test(plain), '상세 헤더 ID 포함');
  assert.ok(/출처:.*decision-sim-v2\.md/.test(plain), '출처 파일 경로 포함');
  assert.ok(/대기 이유:.*결과/.test(plain), 'wait_reason code 포함');
  assert.ok(/M3-1202-C/.test(plain), 'wait_reason text 포함');
  assert.ok(/텍스트 이력/.test(plain), '텍스트 이력 섹션 있음');
  assert.ok(/현재 텍스트/.test(plain), '현재 버전 텍스트 포함');
  assert.ok(/초기 텍스트/.test(plain), '이전 버전 텍스트 포함');
  assert.ok(/이벤트 이력/.test(plain), '이벤트 이력 섹션 있음');
  assert.ok(/add/.test(plain), 'add 이벤트 타입 포함');
  assert.ok(/priority/.test(plain), 'priority 이벤트 타입 포함');
  assert.ok(/재확인/.test(plain), 'priority 이벤트 reason 포함');
});

test('T-DETAIL-NODATA · 없는 필드 → "없음" 표시', () => {
  const req = makeReq({
    id: 'R099',
    source: null,
    wait_reason: null,
    text_versions: [],
  });
  const lines = renderDetailPanel(req, [], { W: 120 });
  const plain = stripAnsi(lines.join('\n'));

  assert.ok(/출처:.*없음/.test(plain), '출처 없을 때 "없음"');
  assert.ok(/대기 이유:.*없음/.test(plain), 'wait_reason 없을 때 "없음"');
  assert.ok(/텍스트 이력:.*없음/.test(plain), 'text_versions 없을 때 "없음"');
  assert.ok(/이벤트 이력:.*없음/.test(plain), 'events 없을 때 "없음"');
});

test('T-NO-SECTION-DAMAGE · detailOpen=true 중 머리줄은 항상 첫 번째로 유지', () => {
  const data = makeReqsData();
  // cursor=0, detailOpen=true: 상세 패널이 열려도 헤더(머리줄)는 lines[0]
  const lines = renderReqsSection({ data, allJson: BUSY_ALL_JSON, nowMs: NOW_MS, termW: 120, cursor: 0, detailOpen: true });
  assert.ok(lines.length >= 2, '상세 패널이 비어 있지 않아야 함');
  const head = stripAnsi(lines[0]);
  assert.ok(/요구/.test(head), '첫 줄은 머리줄("요구")이어야 함');
  const detailPart = stripAnsi(lines.slice(1).join('\n'));
  assert.ok(/R001 상세/.test(detailPart), '상세 패널 렌더됨');
});

// ─── M2-1203-H: 범례 줄 ──────────────────────────────────────────────────────

test('T-LEGEND · 범례 줄이 머리줄 바로 아래에 있음', () => {
  const data = makeReqsData();
  const lines = renderReqsSection({ data, allJson: BUSY_ALL_JSON, nowMs: NOW_MS, termW: 120 });
  const plain = stripAnsi(lines.join('\n'));
  assert.ok(/범례:/.test(plain), '범례: 텍스트 포함');
  assert.ok(/P0=최우선/.test(plain), 'P0 설명 포함');
  assert.ok(/P1=다음/.test(plain), 'P1 설명 포함');
  assert.ok(/●=Kyu 재언급 횟수/.test(plain), '● 설명 포함');
  assert.ok(/⚠=원장 불일치/.test(plain), '⚠ 설명 포함');
});

test('T-LEGEND · 범례 줄이 폭 112 이내', () => {
  const data = makeReqsData();
  const lines = renderReqsSection({ data, allJson: BUSY_ALL_JSON, nowMs: NOW_MS, termW: 112 });
  const legendLine = lines.find(l => /범례:/.test(stripAnsi(l)));
  assert.ok(legendLine !== undefined, '범례 줄 존재');
  assert.ok(displayWidth(legendLine) <= 112, `범례 줄 폭 ${displayWidth(legendLine)} > 112`);
  // 헤더(머리줄)도 폭 체크
  const head = stripAnsi(lines[0]);
  assert.ok(displayWidth(lines[0]) <= 112, `머리줄 폭 ${displayWidth(lines[0])} > 112`);
  assert.ok(/전체 \(1\/9\)/.test(head), '머리줄에 "[f] 분류: 전체 (1/9)" 포함');
});

test('T-LEGEND · 폭 130에서도 범례·머리줄 정상', () => {
  const data = makeReqsData();
  const lines = renderReqsSection({ data, allJson: BUSY_ALL_JSON, nowMs: NOW_MS, termW: 130 });
  for (const l of lines) {
    assert.ok(displayWidth(l) <= 130, `줄 폭 ${displayWidth(l)} > 130: ${stripAnsi(l)}`);
  }
  const head = stripAnsi(lines[0]);
  assert.ok(/전체 \(1\/9\)/.test(head) || /분류:/.test(head), '머리줄에 필터 표시 포함');
});

// ─── M2-1203-H: 한글 경고 레이블 ─────────────────────────────────────────────

test('T-ANOMALY-KO · ANOMALY_KO 맵이 5개 항목 보유', () => {
  assert.equal(Object.keys(ANOMALY_KO).length, 5);
  assert.equal(ANOMALY_KO['issued·no-queue'], '큐 연결 없음');
  assert.equal(ANOMALY_KO['done·no-pr'],      'PR 연결 없음');
  assert.equal(ANOMALY_KO['hold·running'],    '보류인데 진행 중');
  assert.equal(ANOMALY_KO['hold·stale'],      '보류 7일+');
  assert.equal(ANOMALY_KO['nudged·still'],    '재언급 후 미발부');
});

test('T-ANOMALY-KO · renderRow 에 한글 경고 레이블 출력', () => {
  const req = makeReq({ id: 'R001', state_manual: '실기' });
  const line = renderRow(req, {
    nowMs: NOW_MS, issuedIds: new Map(),
    anomalies: ['issued·no-queue'],
  });
  const plain = stripAnsi(line);
  assert.ok(/큐 연결 없음/.test(plain), '행에 한글 경고 "큐 연결 없음" 포함');
  assert.ok(!/issued·no-queue/.test(plain), '영문 코드가 노출되면 안 됨');
});

test('T-ANOMALY-KO · renderDetailPanel 에 한글 경고 레이블 1줄', () => {
  const req = makeReq({ id: 'R001', state_manual: '완료' });
  const lines = renderDetailPanel(req, [], { W: 120, anomalies: ['done·no-pr'] });
  const plain = stripAnsi(lines.join('\n'));
  assert.ok(/⚠PR 연결 없음/.test(plain), '상세 패널에 "⚠PR 연결 없음" 포함');
});

test('T-ANOMALY-KO · renderDetailPanel anomalies 없으면 경고 없음', () => {
  const req = makeReq({ id: 'R001', state_manual: null });
  const lines = renderDetailPanel(req, [], { W: 120 });
  const plain = stripAnsi(lines.join('\n'));
  assert.ok(!/⚠/.test(plain), 'anomalies 없으면 ⚠ 없어야 함');
});

// ─── M2-1203-H: 거짓 경고 줄이기 ────────────────────────────────────────────

test('T-EXTRACT-REFS · extractReqRefsFromText 단독 R번호 추출', () => {
  const refs = extractReqRefsFromText('원장 대사: R054 후속 · R012 연관');
  assert.ok(refs.has('R054'), 'R054 추출');
  assert.ok(refs.has('R012'), 'R012 추출');
  assert.ok(!refs.has('R001'), 'R001 없어야 함');
});

test('T-EXTRACT-REFS · extractReqRefsFromText 범위 R001~R005 추출', () => {
  const refs = extractReqRefsFromText('계획서 R001~R005 범위');
  for (let i = 1; i <= 5; i++) {
    assert.ok(refs.has('R' + String(i).padStart(3, '0')), `R${String(i).padStart(3,'0')} 포함`);
  }
  assert.ok(!refs.has('R006'), 'R006 범위 밖');
});

test('T-BUILD-LINKED-PR · events reason에 #숫자 → linkedPrIds', () => {
  const events = [
    { id: 'R001', type: 'done', at: '2026-12-01T10:00:00Z', reason: 'PR #145 머지 완료' },
    { id: 'R002', type: 'done', at: '2026-12-01T10:00:00Z', reason: '완료' },
  ];
  const linked = buildLinkedPrIdsFromEvents(events);
  assert.ok(linked.has('R001'), 'R001 PR 연결됨');
  assert.ok(!linked.has('R002'), 'R002 PR 없음');
});

test('T-BUILD-LINKED-PR · events reason에 PR# 패턴 → linkedPrIds', () => {
  const events = [
    { id: 'R010', type: 'done', at: '2026-12-01T10:00:00Z', reason: 'PR#200 머지' },
  ];
  const linked = buildLinkedPrIdsFromEvents(events);
  assert.ok(linked.has('R010'), 'PR# 패턴 인식');
});

test('T-ANOMALY-DONE-NOPR · events reason에 PR# 있으면 done·no-pr 없음', () => {
  const reqs = [makeReq({ id: 'R001', state_manual: '완료' })];
  const events = [
    { id: 'R001', type: 'done', at: '2026-12-01T10:00:00Z', reason: 'PR #145 머지' },
  ];
  const linked = buildLinkedPrIdsFromEvents(events);
  const result = computeReqAnomalies(reqs, events, { linkedPrIds: linked, nowMs: NOW_MS });
  assert.ok(!result.has('R001'), 'events PR# 가 있으면 done·no-pr 없어야 함');
});

test('T-SCAN-EXTENDED · 프롬프트 본문 R-ref → issuedIds 확장', () => {
  withTmpRepo((root) => {
    const ledgerDir = join(root, 'ledger');
    const hubDir = join(root, 'queue', 'm0');
    mkdirSync(ledgerDir, { recursive: true });
    mkdirSync(hubDir, { recursive: true });
    // reqs.jsonl: R054 실기 상태
    writeFileSync(join(ledgerDir, 'reqs.jsonl'),
      JSON.stringify({ id: 'R054', state_manual: '실기', source: 'ledger/plan-v1.md', title: 'T', cat: '설계심', priority: 'P1', asked_at: '2026-12-01T00:00:00Z', redot_count: 0, edit_count: 0, last_asked_at: '2026-12-01T00:00:00Z', origin: 'kyu', bubble_ids: [], text_versions: [], wait_reason: null }) + '\n'
    );
    // 프롬프트 파일에 R054 언급
    writeFileSync(join(hubDir, 'M2-1203-X.md'), '원장 대사: R054 후속 작업\n## 목적\n내용');
    const issued = scanExtendedIssuedIds(root, [{ id: 'R054', source: 'ledger/plan-v1.md' }]);
    assert.ok(issued.has('R054'), 'R054 가 프롬프트 본문 R-ref 로 발부 인정');
  });
});

test('T-SCAN-EXTENDED · source 경로 파일명 일치 → issuedIds 확장', () => {
  withTmpRepo((root) => {
    const ledgerDir = join(root, 'ledger');
    const hubDir = join(root, 'queue', 'm1');
    mkdirSync(ledgerDir, { recursive: true });
    mkdirSync(hubDir, { recursive: true });
    writeFileSync(join(ledgerDir, 'reqs.jsonl'),
      JSON.stringify({ id: 'R010', state_manual: '실기', source: 'plans/design-v2.md#A1', title: 'T', cat: '설계심', priority: 'P0', asked_at: '2026-12-01T00:00:00Z', redot_count: 0, edit_count: 0, last_asked_at: '2026-12-01T00:00:00Z', origin: 'kyu', bubble_ids: [], text_versions: [], wait_reason: null }) + '\n'
    );
    // 프롬프트 파일에 source 파일명 언급
    writeFileSync(join(hubDir, 'M2-1203-Y.md'), '계획서 design-v2.md 기반 작업\n## 내용');
    const issued = scanExtendedIssuedIds(root, [{ id: 'R010', source: 'plans/design-v2.md#A1' }]);
    assert.ok(issued.has('R010'), 'R010 이 source 파일명 일치로 발부 인정');
  });
});

// ─── M2-1203-H: 필터 위치 번호 ────────────────────────────────────────────────

test('T-FILTER-TOTAL · filterCat=null 이면 머리줄에 "[f] 분류: 전체 (1/9)" 포함', () => {
  const data = makeReqsData();
  const lines = renderReqsSection({ data, allJson: BUSY_ALL_JSON, nowMs: NOW_MS, termW: 120 });
  const head = stripAnsi(lines[0]);
  assert.ok(/\[f\] 분류: 전체 \(1\/9\)/.test(head), '머리줄에 "전체 (1/9)" 포함');
});

test('T-FILTER-POS · filterCat=설계심 이면 머리줄에 "(2/9)" 포함', () => {
  const data = makeReqsData();
  const lines = renderReqsSection({ data, allJson: BUSY_ALL_JSON, nowMs: NOW_MS, termW: 120, filterCat: '설계심' });
  const head = stripAnsi(lines[0]);
  assert.ok(/분류: 설계심 \(2\/9\)/.test(head), '설계심이 2/9 로 표시');
});
