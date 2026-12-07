// scripts/test/reqs-view-finallines.test.mjs  M3-1203-B
// 회귀: buildFinalLines 대화형 경로에서 「요구」 줄 ≥1 · 렌더 예외 시 오류 줄 표시.
//
// 커버:
//   T-BUILDFINALLINES-REQS   cursor=-1/detailOpen=false/filterWaiting=false 초기값으로 요구 줄 ≥1
//   T-BUILDFINALLINES-CATCH  renderReqsSection 예외 시 「요구 (렌더 오류: …)」 줄 표시 (조용히 사라지지 않음)
//
// 왜 이 파일이 필요한가:
//   M3-1203-B 이전에는 _reqsCursor·_reqsDetailOpen·_reqsFilterWaiting 이 if(_argv1) 블록 안
//   let 으로 선언되어 모듈 최상위 buildFinalLines() 에서 ReferenceError → try/catch 에 삼켜짐
//   → 「요구」 줄 0건. --once 경로는 이 변수를 쓰지 않아 기존 테스트가 버그를 못 잡음.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { renderReqsSection } from '../watch/reqs-view.mjs';
import { renderLayout }       from '../watch/ci-watch-render.mjs';
import { stripAnsi }          from '../watch/text-width.mjs';

// ─── 헬퍼: buildFinalLines 로직을 직접 재현 ─────────────────────────────────
// tower.mjs 의 buildFinalLines 는 export 되지 않으므로, 동일 패턴을 여기서 재현해
// 변수 범위 수정 후의 동작(요구 줄 삽입 · 예외 시 오류 줄)을 단위 테스트한다.

function simulateBuildFinalLines({ reqsData, allJson, termW, cursor, detailOpen, filterWaiting = false }) {
  const lines = makeLayoutLines(termW);  // renderLayout 대역 — 1줄 이상 반환
  try {
    const reqsLines = renderReqsSection({
      data: reqsData,
      allJson,
      nowMs: NOW_MS,
      termW,
      cursor,
      detailOpen,
      filterWaiting,
    });
    if (reqsLines.length > 0) lines.splice(1, 0, ...reqsLines);
  } catch (e) {
    lines.splice(1, 0, `\x1b[31m요구 (렌더 오류: ${e?.message ?? String(e)})\x1b[0m`);
  }
  return lines;
}

// renderLayout 대역 — termW 에 맞는 더미 레이아웃 줄(1줄)
function makeLayoutLines(termW) {
  return [`mock-layout (W=${termW})`];
}

const NOW_MS = new Date('2026-12-02T18:00:00+07:00').getTime();

function makeReq(over = {}) {
  return {
    id: 'R035', cat: '설계심', title: '테스트 요구',
    asked_at: '2026-12-01T13:18:00+07:00', source: 'ledger/x.md',
    priority: 'P0', state_manual: null, redot_count: 0, edit_count: 0,
    last_asked_at: '2026-12-01T13:18:00+07:00', origin: 'kyu',
    bubble_ids: [], text_versions: [], wait_reason: { code: '결과', text: 'x' },
    ...over,
  };
}

function makeReqsData(overrides = {}) {
  return {
    ok: true,
    reqs: [
      makeReq({ id: 'R035' }),
      makeReq({ id: 'R036' }),
      makeReq({ id: 'R037' }),
      makeReq({ id: 'R038' }),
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

// ─── T-BUILDFINALLINES-REQS ──────────────────────────────────────────────────

test('T-BUILDFINALLINES-REQS · cursor=-1/detailOpen=false/filterWaiting=false 으로 「요구」 줄 ≥1', () => {
  const lines = simulateBuildFinalLines({
    reqsData: makeReqsData(), allJson: null, termW: 112,
    cursor: -1, detailOpen: false, filterWaiting: false,
  });
  const plain = stripAnsi(lines.join('\n'));
  assert.ok(/R03[5-8]/.test(plain), `요구 줄이 ≥1개 포함되어야 함. 실제:\n${plain}`);
  assert.ok(/요구/.test(plain),      '「요구」 헤더가 포함되어야 함');
  // 레이아웃 줄 + 요구 줄들: 최소 2줄
  assert.ok(lines.length >= 2, `줄 수 ${lines.length} < 2`);
});

test('T-BUILDFINALLINES-REQS · 폭 52줄 (111×52) 에서도 「요구」 줄 ≥1', () => {
  const lines = simulateBuildFinalLines({
    reqsData: makeReqsData(), allJson: null, termW: 111,
    cursor: -1, detailOpen: false, filterWaiting: false,
  });
  const plain = stripAnsi(lines.join('\n'));
  assert.ok(/R03[5-8]/.test(plain), `termW=111 에서도 요구 줄 필요. 실제:\n${plain}`);
});

// ─── T-BUILDFINALLINES-CATCH ─────────────────────────────────────────────────

test('T-BUILDFINALLINES-CATCH · renderReqsSection 예외 시 「요구 (렌더 오류: …)」 줄 표시', () => {
  // reqs: null → computeHeadCounts(null, ...) 에서 TypeError 유발
  const brokenData = {
    ok: true, reqs: null, events: [], issuedIds: new Map(),
    ledgerSha: 'x', ledgerAtMs: NOW_MS, lastIssueAtMs: null,
    preTransferMissing: 0, nowMs: NOW_MS,
  };
  const lines = simulateBuildFinalLines({
    reqsData: brokenData, allJson: null, termW: 112,
    cursor: -1, detailOpen: false, filterWaiting: false,
  });
  const plain = stripAnsi(lines.join('\n'));
  assert.ok(/렌더 오류/.test(plain),   `오류 메시지가 포함되어야 함. 실제:\n${plain}`);
  assert.ok(/요구/.test(plain),         '오류 줄에 「요구」 포함');
  // 레이아웃 줄 + 오류 줄 = 최소 2줄 (조용히 사라지지 않음)
  assert.ok(lines.length >= 2, `예외 후에도 줄 수 ${lines.length} < 2 — 오류 줄이 삽입되지 않음`);
});

test('T-BUILDFINALLINES-CATCH · 오류 줄은 레이아웃 줄 바로 뒤(index 1)에 위치', () => {
  const brokenData = {
    ok: true, reqs: null, events: [], issuedIds: new Map(),
    ledgerSha: 'x', ledgerAtMs: NOW_MS, lastIssueAtMs: null,
    preTransferMissing: 0, nowMs: NOW_MS,
  };
  const lines = simulateBuildFinalLines({
    reqsData: brokenData, allJson: null, termW: 112,
    cursor: -1, detailOpen: false, filterWaiting: false,
  });
  assert.ok(lines.length >= 2, '최소 2줄 필요');
  const errorLine = stripAnsi(lines[1]);
  assert.ok(/렌더 오류/.test(errorLine), `index 1 에 오류 줄 없음: "${errorLine}"`);
});
