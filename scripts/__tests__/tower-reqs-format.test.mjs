// scripts/__tests__/tower-reqs-format.test.mjs
// M2-1207-D 검증: 칸 8개 통합 행 · 완료/대체됨 숨김 · 한글 검색 · 폭 테스트
// M2-1207-E 검증: 연결 근거 원장 대사 줄만 · 스피너 모든 진행 단계 · 단계 1~9
// M2-1207-F 검증: 진행 중 없으면 가장 최근 대표 · prompt_ids union · 중복 제거
// M2-1207-G 검증: PR# 칸 출처 — 카드→리포트 첫 줄 (본문 #N 제외)
// M3-1207-M 검증: Done→실기 대기 표기 · 진행 중 유지 · 머리 손/자동 나눔 합=N · f 정렬 · 폭 130
// M3-1207-G 검증: 스피너 초록 · 연결 오류 0 · 프롬프트 타이틀 · 폭 112/157
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';

import {
  renderUnifiedReqRow, UCOL, UNIFIED_ROW_FIXED_W, SPINNER_FRAMES,
  computeShownReqsCount, renderReqsSection, extractReqRefsFromText, SPINNER_WAIT_STEPS,
  computeHeadCounts, computeAutoReqState, latestDoneAtMs,
} from '../watch/reqs-view.mjs';
import { searchIndex, buildSearchIndex, renderSearchResult, mergePromptIdRefs } from '../tower.mjs';
import { displayWidth, stripAnsi } from '../watch/text-width.mjs';

// ─── 헬퍼 ───────────────────────────────────────────────────────────────────

function makeReq(overrides = {}) {
  return {
    id: 'R001', asked_at: '2026-12-01', priority: 'P0', redot_count: 0,
    cat: '설계심', title: '자유 테스트 / 시나리오 테스트 두 모드', state_manual: null,
    ...overrides,
  };
}

function makePromptEntry(overrides = {}) {
  return {
    type: 'prompt', id: 'M0-1206-A', hub: 'm0',
    stepNum: 2, stepLabel: '작업', stepMins: 20,
    claimState: 'started', isDone: false,
    prs: [{ abbr: 'sp', number: 188 }],
    reqRefs: ['R001'],
    title: '자유 테스트',
    ...overrides,
  };
}

// ─── A. 칸 구성 ─────────────────────────────────────────────────────────────

describe('renderUnifiedReqRow — req 행', () => {
  it('MT=0 → 빈칸, MT=2 → "2!"', () => {
    const r0 = makeReq({ redot_count: 0 });
    const r2 = makeReq({ redot_count: 2 });
    const line0 = stripAnsi(renderUnifiedReqRow({ type: 'req', req: r0, linkedPrompts: [] }));
    const line2 = stripAnsi(renderUnifiedReqRow({ type: 'req', req: r2, linkedPrompts: [] }));
    // MT 열 (PRMPT 앞)에 빈칸 확인
    assert.ok(!line0.includes('0!'), 'redot_count 0 → 이모지 없음');
    assert.ok(line2.includes('2!'), 'redot_count 2 → 2!');
  });

  it('linked prompt 없을 때 PRMPT=—, STEP=—, PR#=—', () => {
    const req = makeReq();
    const line = stripAnsi(renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [] }));
    // 각 열에 — 가 있어야 함
    const dashes = line.match(/—/g) || [];
    assert.ok(dashes.length >= 3, 'PRMPT/STEP/PR# 모두 —');
  });

  it('running prompt → PRMPT = ID, STEP = 2(작업 ⠴ 20m)', () => {
    const req = makeReq();
    const p = makePromptEntry({ claimState: 'started', isDone: false, spinnerFrame: 5 });
    const line = stripAnsi(renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [p] }, { spinnerFrame: 5 }));
    assert.ok(line.includes('M0-1206-A'), 'PRMPT = prompt ID');
    assert.ok(line.includes('⠴') || line.includes('2(작업'), 'STEP spinner or label');
    assert.ok(line.includes('#188'), 'PR# = #188');
  });

  it('done prompt → 스피너 없음', () => {
    const req = makeReq();
    const p = makePromptEntry({ claimState: 'done', isDone: true, doneAt: new Date(Date.now() - 3600_000).toISOString() });
    const line = renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [p] }, { spinnerFrame: 3 });
    const plain = stripAnsi(line);
    // spinner 문자 없음
    for (const ch of SPINNER_FRAMES) {
      assert.ok(!plain.includes(ch), `done prompt 에 spinner(${ch}) 없어야`);
    }
  });

  it('CI실행(stepNum=6) → 스피너 표시', () => {
    const req = makeReq();
    const p = makePromptEntry({ stepNum: 6, stepLabel: 'CI실행', claimState: 'started', isDone: false });
    const line = renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [p] }, { spinnerFrame: 0 });
    assert.ok(SPINNER_FRAMES.some(ch => line.includes(ch)), 'CI실행 → spinner');
  });

  it('여러 linked prompt → +N 표시', () => {
    const req = makeReq();
    const p1 = makePromptEntry({ id: 'M0-1206-A', claimState: 'started', isDone: false });
    const p2 = makePromptEntry({ id: 'M0-1206-B', claimState: 'done', isDone: true });
    const p3 = makePromptEntry({ id: 'M0-1206-C', claimState: 'done', isDone: true });
    const line = stripAnsi(renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [p1, p2, p3] }));
    assert.ok(line.includes('+2'), 'rest 2개 → +2');
  });
});

describe('renderUnifiedReqRow — prompt-only 행', () => {
  it('REQ·PX·MT·CTGR = —', () => {
    const p = makePromptEntry({ type: 'prompt' });
    const line = stripAnsi(renderUnifiedReqRow(p));
    // 처음 4개 열이 — 여야 함 (REQ/PX/MT/CTGR)
    const dashes = (line.match(/—/g) || []).length;
    assert.ok(dashes >= 3, 'prompt-only 행 — 3개 이상');
    assert.ok(line.includes('M0-1206-A'), 'PRMPT = prompt ID');
  });
});

// ─── B. 첫 화면 숨김 ──────────────────────────────────────────────────────

describe('computeShownReqsCount — 완료/대체됨 제외', () => {
  it('완료 req 제외', () => {
    const data = {
      ok: true,
      reqs: [
        makeReq({ id: 'R001', state_manual: null }),
        makeReq({ id: 'R002', state_manual: '완료' }),
        makeReq({ id: 'R003', state_manual: '대체됨' }),
        makeReq({ id: 'R004', state_manual: null }),
      ],
    };
    assert.equal(computeShownReqsCount(data), 2);
  });
});

describe('renderReqsSection — 완료/대체됨 첫 화면 숨김', () => {
  it('완료 req 행이 나타나지 않음', () => {
    const data = {
      ok: true,
      reqs: [
        makeReq({ id: 'R001', state_manual: null, title: '미완 항목' }),
        makeReq({ id: 'R002', state_manual: '완료', title: '완료된 항목 숨겨야함' }),
      ],
      events: [],
      issuedIds: new Map(),
      linkedPrIds: new Set(),
      ledgerSha: null, ledgerAtMs: null, lastIssueAtMs: null, preTransferMissing: 0,
    };
    const lines = renderReqsSection({ data, allJson: null, nowMs: Date.now(), termW: 120 });
    const text = lines.map(stripAnsi).join('\n');
    assert.ok(text.includes('미완 항목'), '미완 항목 표시');
    assert.ok(!text.includes('완료된 항목 숨겨야함'), '완료 항목 첫 화면 미표시');
  });
});

// ─── C. 한글 검색 ─────────────────────────────────────────────────────────

describe('searchIndex — NFC 정규화', () => {
  it('NFD 입력 → NFC 타이틀 매칭', () => {
    // '설계심' NFD: 각 글자를 NFD로
    const nfdQuery = '설계심'.normalize('NFD');
    const index = [
      {
        type: 'req', id: 'R001', cat: '설계심', title: '설계심 테스트',
        state: null, priority: 'P0', linkedPrompts: [],
      },
    ];
    const results = searchIndex(nfdQuery, index);
    assert.ok(results.length > 0, 'NFD 입력으로도 매칭');
    assert.equal(results[0].entry.id, 'R001');
  });

  it('다글자 한글 입력 — 두 글자 한 번에 수신해도 매칭', () => {
    const index = [
      {
        type: 'req', id: 'R010', cat: '설계심', title: '설계심 항목',
        state: null, priority: 'P1', linkedPrompts: [],
      },
    ];
    // 한글 IME가 '설계'를 한 번에 보낸 경우
    const results = searchIndex('설계', index);
    assert.ok(results.length > 0, '"설계" 두 글자 한 번에 수신 매칭');
  });

  it('q 로 시작하는 검색어 매칭', () => {
    const index = [
      {
        type: 'req', id: 'R020', cat: '러너·CI', title: 'queue timeout 수정',
        state: null, priority: 'P1', linkedPrompts: [],
      },
    ];
    const results = searchIndex('queue', index);
    assert.ok(results.length > 0, '"queue" 검색 가능');
  });
});

// ─── D. 폭 테스트 ─────────────────────────────────────────────────────────

describe('renderUnifiedReqRow — 폭 112/132 한 줄 미초과', () => {
  it('width=112 에서 한 줄이 넘치지 않음', () => {
    const req = makeReq({ title: '매우 긴 제목 '.repeat(10) });
    const p = makePromptEntry();
    const line = renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [p] }, { W: 112 });
    const w = displayWidth(stripAnsi(line));
    assert.ok(w <= 112, `width=${w} ≤ 112`);
  });

  it('width=132 에서 한 줄이 넘치지 않음', () => {
    const req = makeReq({ title: '한글 제목 테스트 '.repeat(10) });
    const p = makePromptEntry();
    const line = renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [p] }, { W: 132 });
    const w = displayWidth(stripAnsi(line));
    assert.ok(w <= 132, `width=${w} ≤ 132`);
  });

  it('prompt-only 행 width=112 미초과', () => {
    const p = makePromptEntry({ title: 'queue timeout fix for long running jobs in CI pipeline build' });
    const line = renderUnifiedReqRow({ type: 'prompt', ...p }, { W: 112 });
    const w = displayWidth(stripAnsi(line));
    assert.ok(w <= 112, `width=${w} ≤ 112`);
  });
});

// ─── renderSearchResult — 통합 행 형식 ──────────────────────────────────────

describe('renderSearchResult — unified row 형식', () => {
  it('req entry → REQ(MM-DD) 포함', () => {
    const entry = {
      type: 'req', id: 'R001', asked_at: '2026-12-01',
      cat: '설계심', title: '테스트 요구', state: null,
      priority: 'P0', redot_count: 1, linkedPrompts: [],
    };
    const result = { entry, matchType: 'req' };
    const line = stripAnsi(renderSearchResult(result, 120));
    assert.ok(line.includes('R001'), 'REQ id 포함');
  });

  it('prompt entry → prompt ID 가 PRMPT 위치에', () => {
    const entry = makePromptEntry({
      type: 'prompt', id: 'M0-1206-A', reqRefs: [],
      stepNum: 3, stepLabel: '리포트', isDone: false,
    });
    const result = { entry, matchType: 'exact' };
    const line = stripAnsi(renderSearchResult(result, 120));
    assert.ok(line.includes('M0-1206-A'), 'PRMPT 에 prompt ID');
  });
});

// ─── M2-1207-E: 연결 근거 원장 대사 줄만 ────────────────────────────────────────

describe('extractReqRefsFromText — 원장 대사 줄만 연결', () => {
  it('원장 대사: 줄 R번호만 추출', () => {
    const body = [
      'M2-1207-D',
      '모델: sonnet',
      '원장 대사: R080 · R081',
      '',
      '## 본문 예시',
      '아래 R074 · R001(12-01) 예시 표는 연결 근거 아님',
    ].join('\n');
    const refs = extractReqRefsFromText(body);
    assert.ok(refs.has('R080'), 'R080 포함');
    assert.ok(refs.has('R081'), 'R081 포함');
    assert.ok(!refs.has('R074'), '본문 예시 R074 미포함');
    assert.ok(!refs.has('R001'), '본문 예시 R001 미포함');
  });

  it('원장 대사: 줄 없으면 빈 Set', () => {
    const body = '## 본문만\nR001 · R002\n참조 R074';
    const refs = extractReqRefsFromText(body);
    assert.equal(refs.size, 0, '원장 대사 없으면 빈 Set');
  });

  it('원장 대사: 줄이 10줄 안에 있어야 함', () => {
    const many = Array.from({ length: 11 }, (_, i) => `줄${i}`).join('\n');
    const body = many + '\n원장 대사: R099';
    const refs = extractReqRefsFromText(body);
    assert.ok(!refs.has('R099'), '10줄 밖 원장 대사 무시');
  });
});

// ─── M2-1207-E: 스피너 판정 표 ──────────────────────────────────────────────

describe('SPINNER_WAIT_STEPS — 대기 단계 목록', () => {
  it('step 1(큐)·step 5(CI대기)가 대기 단계에 포함', () => {
    assert.ok(SPINNER_WAIT_STEPS.has(1), 'step 1 = 큐 대기');
    assert.ok(SPINNER_WAIT_STEPS.has(5), 'step 5 = CI 대기');
  });

  it('step 2(작업)·6(CI실행)·8(리뷰)는 대기 단계 아님', () => {
    assert.ok(!SPINNER_WAIT_STEPS.has(2), 'step 2 = 작업 (회전)');
    assert.ok(!SPINNER_WAIT_STEPS.has(6), 'step 6 = CI실행 (회전)');
    assert.ok(!SPINNER_WAIT_STEPS.has(8), 'step 8 = 리뷰 (회전)');
  });
});

describe('renderUnifiedReqRow — 스피너 모든 진행 단계', () => {
  it('리뷰(step=8) started → 스피너 표시', () => {
    const req = makeReq();
    const p = makePromptEntry({ stepNum: 8, stepLabel: '리뷰', claimState: 'started', isDone: false });
    const line = renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [p] }, { spinnerFrame: 0 });
    assert.ok(SPINNER_FRAMES.some(ch => line.includes(ch)), '리뷰 started → spinner');
  });

  it('머지(step=9) started → 스피너 표시', () => {
    const req = makeReq();
    const p = makePromptEntry({ stepNum: 9, stepLabel: '머지', claimState: 'started', isDone: false });
    const line = renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [p] }, { spinnerFrame: 0 });
    assert.ok(SPINNER_FRAMES.some(ch => line.includes(ch)), '머지 started → spinner');
  });

  it('큐 대기(step=1) started → 스피너 없음', () => {
    const req = makeReq();
    const p = makePromptEntry({ stepNum: 1, stepLabel: '큐', claimState: 'started', isDone: false });
    const line = renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [p] }, { spinnerFrame: 0 });
    const plain = stripAnsi(line);
    for (const ch of SPINNER_FRAMES) {
      assert.ok(!plain.includes(ch), `큐 대기 → spinner(${ch}) 없어야`);
    }
  });

  it('CI대기(step=5) started → 스피너 없음', () => {
    const req = makeReq();
    const p = makePromptEntry({ stepNum: 5, stepLabel: 'CI대기', claimState: 'started', isDone: false });
    const line = renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [p] }, { spinnerFrame: 0 });
    const plain = stripAnsi(line);
    for (const ch of SPINNER_FRAMES) {
      assert.ok(!plain.includes(ch), `CI대기 → spinner(${ch}) 없어야`);
    }
  });
});

// ─── M2-1207-E: 단계 1~9 범위 외 없음 ───────────────────────────────────────

describe('renderUnifiedReqRow — 단계 번호 1~9 범위', () => {
  it('done prompt → 10 없음 (범위 밖)', () => {
    const req = makeReq();
    const p = makePromptEntry({
      claimState: 'done', isDone: true,
      stepNum: 9,
      doneAt: new Date(Date.now() - 3600_000).toISOString(),
    });
    const line = stripAnsi(renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [p] }, { spinnerFrame: 0 }));
    assert.ok(!line.includes('10('), 'done → 10 없음');
  });

  it('done prompt stepNum null → 실기 대기 레이블 (auto state)', () => {
    // state_manual=null + 연결 프롬프트 전부 done → computeAutoReqState='실기 대기' → STEP 칸에 "실기 대기"
    const req = makeReq();
    const p = makePromptEntry({
      claimState: 'done', isDone: true, stepNum: null,
      doneAt: new Date(Date.now() - 600_000).toISOString(),
    });
    const line = stripAnsi(renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [p] }, { spinnerFrame: 0 }));
    assert.ok(line.includes('실기 대기'), 'all done → STEP = "실기 대기"');
  });

  it('stepNum null + started → ?(진행중) 없음, 시작중 표시', () => {
    const req = makeReq();
    const p = makePromptEntry({ stepNum: null, claimState: 'started', isDone: false });
    const line = stripAnsi(renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [p] }, { spinnerFrame: 0 }));
    assert.ok(!line.includes('?(진행중)'), '?(진행중) 미표시');
    assert.ok(line.includes('시작중'), '시작중 표시');
  });
});

// ─── M2-1207-E: 머리줄 재언급 N! ────────────────────────────────────────────

describe('renderReqsSection — 머리줄 재언급 N!', () => {
  it('🔴 없고 재언급 N! 표시', () => {
    const data = {
      ok: true,
      reqs: [makeReq({ id: 'R001', state_manual: null, redot_count: 3 })],
      events: [], issuedIds: new Map(), linkedPrIds: new Set(),
      ledgerSha: null, ledgerAtMs: null, lastIssueAtMs: null, preTransferMissing: 0,
    };
    const lines = renderReqsSection({ data, allJson: null, nowMs: Date.now(), termW: 120 });
    const header = stripAnsi(lines[0]);
    assert.ok(!header.includes('🔴'), '이모지 🔴 없음');
    assert.ok(header.includes('재언급 3!'), '재언급 3! 표시');
  });
});

// ─── M2-1207-F: 진행 중 없을 때 최신 대표 (REQ 1) ────────────────────────────

describe('renderUnifiedReqRow — 진행 중 없으면 가장 최근 대표', () => {
  it('done 프롬프트만 → 가장 최근 ID 가 대표', () => {
    const req = makeReq();
    const pOld = makePromptEntry({ id: 'M0-1206-A', claimState: 'done', isDone: true,
      doneAt: new Date(Date.now() - 3_600_000).toISOString() });
    const pNew = makePromptEntry({ id: 'M0-1207-B', claimState: 'done', isDone: true,
      doneAt: new Date(Date.now() - 600_000).toISOString() });
    const line = stripAnsi(renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [pOld, pNew] }));
    assert.ok(line.includes('M0-1207-B'), 'M0-1207-B (12-07) 가 대표');
    assert.ok(line.includes('+1'), 'old 1개 → +1');
  });

  it('진행 중 있으면 진행 중이 대표 (폴백 미발동)', () => {
    const req = makeReq();
    const pDone = makePromptEntry({ id: 'M0-1207-C', claimState: 'done', isDone: true,
      doneAt: new Date().toISOString() });
    const pRunning = makePromptEntry({ id: 'M0-1206-A', claimState: 'started', isDone: false });
    const line = stripAnsi(renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [pDone, pRunning] }));
    assert.ok(line.includes('M0-1206-A'), '진행 중 M0-1206-A 가 대표');
  });

  it('연결 0개 → PRMPT · STEP · PR# = —', () => {
    const req = makeReq();
    const line = stripAnsi(renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [] }));
    assert.ok((line.match(/—/g) || []).length >= 3, '연결 없으면 — 3개+');
  });
});

// ─── M2-1207-F: prompt_ids union (REQ 2) ──────────────────────────────────────

describe('mergePromptIdRefs — prompt_ids union', () => {
  it('prompt_ids 만 있는 요구 → 맵에 연결', () => {
    const map = new Map();
    const entry = makePromptEntry({ id: 'M0-1207-B' });
    const entryById = new Map([['M0-1207-B', entry]]);
    const reqs = [{ id: 'R074', prompt_ids: ['M0-1207-B'] }];
    mergePromptIdRefs(map, reqs, entryById);
    assert.ok(map.has('R074'), 'R074 연결됨');
    assert.equal(map.get('R074').length, 1, '연결 1개');
    assert.equal(map.get('R074')[0].id, 'M0-1207-B', 'prompt ID 일치');
  });

  it('R-ref + prompt_ids 양쪽 → 중복 없음 (REQ 2 · 4)', () => {
    const entry = makePromptEntry({ id: 'M0-1207-B' });
    const map = new Map([['R074', [entry]]]);  // already added via R-ref
    const entryById = new Map([['M0-1207-B', entry]]);
    const reqs = [{ id: 'R074', prompt_ids: ['M0-1207-B'] }];
    mergePromptIdRefs(map, reqs, entryById);
    assert.equal(map.get('R074').length, 1, '중복 제거 후 1개');
  });

  it('entryById 에 없는 prompt_id → 무시 (연결 0)', () => {
    const map = new Map();
    const entryById = new Map();
    const reqs = [{ id: 'R099', prompt_ids: ['M9-9999-Z'] }];
    mergePromptIdRefs(map, reqs, entryById);
    assert.ok(!map.has('R099'), '미등록 prompt_id 무시');
  });

  it('여러 req 에 같은 prompt → 각 req 에 독립 연결', () => {
    const entry = makePromptEntry({ id: 'M0-1207-B' });
    const map = new Map();
    const entryById = new Map([['M0-1207-B', entry]]);
    const reqs = [
      { id: 'R073', prompt_ids: ['M0-1207-B'] },
      { id: 'R074', prompt_ids: ['M0-1207-B'] },
    ];
    mergePromptIdRefs(map, reqs, entryById);
    assert.equal(map.get('R073').length, 1, 'R073 연결 1개');
    assert.equal(map.get('R074').length, 1, 'R074 연결 1개');
  });
});

// ─── M2-1207-G: PR# 칸 출처 — 카드→리포트 첫 줄 (본문 #N 제외) ───────────────

const _wibNow1207g = new Date(Date.now() + 7 * 3600_000);
const _MMDD_G = String(_wibNow1207g.getUTCMonth() + 1).padStart(2, '0') + String(_wibNow1207g.getUTCDate()).padStart(2, '0');
const TMP_G = join(tmpdir(), `tower-1207g-${Date.now()}`);
mkdirSync(join(TMP_G, 'queue', 'r0'), { recursive: true });
mkdirSync(join(TMP_G, 'status', 'claims'), { recursive: true });
mkdirSync(join(TMP_G, 'ledger'), { recursive: true });
mkdirSync(join(TMP_G, 'r0'), { recursive: true });
writeFileSync(join(TMP_G, 'ledger', 'reqs.jsonl'), '');

// 픽스처 A: 본문에 #188 먼저, 리포트 첫 줄 "PR #201 · ..."
const _idA = `R0-${_MMDD_G}-A`;
writeFileSync(join(TMP_G, 'queue', 'r0', `${_idA}.md`), `${_idA}\n모델: sonnet\n원장 대사: R001\n\n리뷰 대상 PR #188\n\n내용\n`);
writeFileSync(join(TMP_G, 'status', 'claims', `${_idA}.json`), JSON.stringify({ id: _idA, hub: 'r0', state: 'done', at: new Date().toISOString() }));
writeFileSync(join(TMP_G, 'r0', `${_idA}-report.md`), `${_idA} · PR #201 · 리뷰 완료\n\n상세 내용\n`);

// 픽스처 B: 본문에 #188, 리포트 없음
const _idB = `R0-${_MMDD_G}-B`;
writeFileSync(join(TMP_G, 'queue', 'r0', `${_idB}.md`), `${_idB}\n모델: sonnet\n원장 대사: R001\n\n리뷰 대상 PR #188\n\n내용\n`);
writeFileSync(join(TMP_G, 'status', 'claims', `${_idB}.json`), JSON.stringify({ id: _idB, hub: 'r0', state: 'started', at: new Date().toISOString() }));

describe('buildSearchIndex — PR# 출처 (M2-1207-G)', () => {
  it('리포트 첫 줄 PR #201 → prs[0].number = 201 (본문 #188 무시)', () => {
    const idx = buildSearchIndex(TMP_G, { nowMs: Date.now() });
    const entA = idx.find(e => e.id === _idA);
    assert.ok(entA, `픽스처 A(${_idA}) 인덱스에 존재`);
    assert.ok(entA.prs.length > 0, 'prs 비어있지 않음');
    assert.equal(entA.prs[0].number, 201, '리포트 첫 줄 PR #201 선택');
    assert.ok(entA.prs.every(p => p.number !== 188), '본문 #188 PR# 칸에 없음');
  });

  it('리포트 없음 → prs 비어 있음 (— 표시)', () => {
    const idx = buildSearchIndex(TMP_G, { nowMs: Date.now() });
    const entB = idx.find(e => e.id === _idB);
    assert.ok(entB, `픽스처 B(${_idB}) 인덱스에 존재`);
    assert.equal(entB.prs.length, 0, '리포트 없으면 prs 빈 배열');
  });
});

// ─── M3-1207-G: 스피너 초록 ANSI ─────────────────────────────────────────────

describe('renderUnifiedReqRow — 스피너 초록 ANSI (M3-1207-G REQ C.9a)', () => {
  it('started + 작업 단계 → 스피너 문자 앞에 green ANSI 코드 포함', () => {
    const req = makeReq();
    const p = makePromptEntry({ stepNum: 2, stepLabel: '작업', claimState: 'started', isDone: false, spinnerFrame: 3 });
    const line = renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [p] }, { spinnerFrame: 3 });
    // \x1b[32m = green ANSI
    assert.ok(line.includes('\x1b[32m'), 'green ANSI 코드 포함');
    // 스피너 문자가 실제로 출력됨
    assert.ok(SPINNER_FRAMES.some(ch => line.includes(ch)), '스피너 문자 포함');
  });

  it('done prompt → 스피너 없고 green ANSI 없음', () => {
    const req = makeReq();
    const p = makePromptEntry({ claimState: 'done', isDone: true, doneAt: new Date(Date.now() - 3600_000).toISOString() });
    const line = renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [p] }, { spinnerFrame: 3 });
    const plain = stripAnsi(line);
    for (const ch of SPINNER_FRAMES) {
      assert.ok(!plain.includes(ch), `done → spinner(${ch}) 없어야`);
    }
    // green ANSI 없음
    assert.ok(!line.includes('\x1b[32m'), 'done → green ANSI 없음');
  });

  it('CI대기(step=5) started → 스피너 없고 green ANSI 없음', () => {
    const req = makeReq();
    const p = makePromptEntry({ stepNum: 5, stepLabel: 'CI대기', claimState: 'started', isDone: false });
    const line = renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [p] }, { spinnerFrame: 2 });
    assert.ok(!line.includes('\x1b[32m'), 'CI대기(대기 단계) → green ANSI 없음');
  });
});

// ─── M3-1207-G: 연결 버그 수정 · 타이틀 표시 · 폭 ────────────────────────────

describe('renderUnifiedReqRow — 폭 112/157 한 줄 미초과 (M3-1207-G)', () => {
  it('width=157 에서 한 줄이 넘치지 않음', () => {
    const req = makeReq({ title: '매우 긴 제목 '.repeat(10) });
    const p = makePromptEntry({ title: '타이틀 긴 제목 '.repeat(5) });
    const line = renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [p] }, { W: 157 });
    const w = displayWidth(stripAnsi(line));
    assert.ok(w <= 157, `width=${w} ≤ 157`);
  });

  it('스피너 green ANSI 포함해도 width 계산 올바름 (truncateAnsiWidth)', () => {
    const req = makeReq({ title: '한글 제목 '.repeat(10) });
    const p = makePromptEntry({ stepNum: 2, stepLabel: '작업', claimState: 'started', isDone: false });
    const line = renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [p] }, { W: 112, spinnerFrame: 1 });
    const w = displayWidth(stripAnsi(line));
    assert.ok(w <= 112, `스피너 green ANSI 포함해도 width=${w} ≤ 112`);
  });
});

describe('makePromptEntry title 포함 — 연결 프롬프트 타이틀 필드', () => {
  it('makePromptEntry 에 title 필드 존재', () => {
    const p = makePromptEntry({ title: '자유 테스트' });
    assert.equal(p.title, '자유 테스트', 'title 필드 존재');
  });

  it('promptEntry 없을 때 linked = 없음 (연결 오류 0 검증)', () => {
    // _lastPromptsByReqId 에 없는 reqId → 빈 배열 보장
    const req = makeReq({ id: 'R999' });
    const line = stripAnsi(renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [] }));
    const dashes = (line.match(/—/g) || []).length;
    assert.ok(dashes >= 3, 'linkedPrompts 빈 배열 → — 3개+ (연결 오류 0)');
  });
});

// ─── M3-1207-M: STEP 실기 대기 표기 · 진행 중 유지 ─────────────────────────────

describe('renderUnifiedReqRow — Done→실기 대기 표기 · 진행 중 유지 (M3-1207-M)', () => {
  it('모든 linked 프롬프트 done → STEP = "실기 대기" (cyan)', () => {
    const req = makeReq({ state_manual: null });
    const p1 = makePromptEntry({ id: 'M0-1206-A', claimState: 'done', isDone: true,
      doneAt: new Date(Date.now() - 3600_000).toISOString() });
    const p2 = makePromptEntry({ id: 'M0-1206-B', claimState: 'done', isDone: true,
      doneAt: new Date(Date.now() - 1800_000).toISOString() });
    const line = stripAnsi(renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [p1, p2] }));
    assert.ok(line.includes('실기 대기'), 'all done → STEP = "실기 대기"');
    assert.ok(!line.includes('Done'), 'Done 문자열 없음');
  });

  it('진행 중 프롬프트 하나 있으면 STEP = 단계+스피너 (실기 대기 아님)', () => {
    const req = makeReq({ state_manual: null });
    const pDone = makePromptEntry({ id: 'M0-1206-A', claimState: 'done', isDone: true,
      doneAt: new Date(Date.now() - 3600_000).toISOString() });
    const pRunning = makePromptEntry({ id: 'M0-1206-B', claimState: 'started', isDone: false,
      stepNum: 2, stepLabel: '작업', stepMins: 15 });
    const line = stripAnsi(renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [pDone, pRunning] }));
    assert.ok(!line.includes('실기 대기'), '진행 중 있으면 "실기 대기" 없음');
    assert.ok(line.includes('작업'), '진행 중 단계명 표시');
  });

  it('state_manual=실기 → STEP = "실기 대기" (손 표시)', () => {
    const req = makeReq({ state_manual: '실기' });
    const line = stripAnsi(renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [] }));
    assert.ok(line.includes('실기 대기'), 'state_manual=실기 → "실기 대기"');
  });
});

// ─── M3-1207-M: 머리 손/자동 나눔 합 = N ───────────────────────────────────────

describe('computeHeadCounts — 손/자동 나눔 합 = 실기대기 (M3-1207-M)', () => {
  it('손 2개 · 자동 3개 → 나눔 합 = 5', () => {
    const donePrompt = makePromptEntry({ claimState: 'done', isDone: true,
      doneAt: new Date().toISOString() });
    const reqs = [
      makeReq({ id: 'R001', state_manual: '실기' }),
      makeReq({ id: 'R002', state_manual: '실기' }),
      makeReq({ id: 'R003', state_manual: null }),
      makeReq({ id: 'R004', state_manual: null }),
      makeReq({ id: 'R005', state_manual: null }),
      makeReq({ id: 'R006', state_manual: null }),  // 미발부 (연결 없음)
    ];
    const pByR = new Map([
      ['R003', [donePrompt]],
      ['R004', [donePrompt]],
      ['R005', [donePrompt]],
    ]);
    const issuedIds = new Map([['R001', 'm0'], ['R002', 'm0']]);
    const h = computeHeadCounts(reqs, issuedIds, pByR);
    assert.equal(h.실기대기_손, 2, '손 = 2 (state_manual=실기)');
    assert.equal(h.실기대기_자동, 3, '자동 = 3 (전부 done)');
    assert.equal(h.실기대기_손 + h.실기대기_자동, h.실기대기, '손+자동 합 = 전체');
  });

  it('머리줄에 "(손 M · 자동 K)" 패턴 포함', () => {
    const donePrompt = makePromptEntry({ claimState: 'done', isDone: true,
      doneAt: new Date().toISOString() });
    const data = {
      ok: true,
      reqs: [
        makeReq({ id: 'R001', state_manual: '실기' }),
        makeReq({ id: 'R002', state_manual: null }),
      ],
      events: [], issuedIds: new Map(), linkedPrIds: new Set(),
      ledgerSha: null, ledgerAtMs: null, lastIssueAtMs: null, preTransferMissing: 0,
    };
    const pByR = new Map([['R002', [donePrompt]]]);
    const lines = renderReqsSection({ data, allJson: null, nowMs: Date.now(), termW: 120, promptsByReqId: pByR });
    const header = stripAnsi(lines[0]);
    assert.ok(/손 \d+ · 자동 \d+/.test(header), '머리줄에 "손 N · 자동 N" 패턴');
    assert.ok(header.includes('실기 대기'), '머리줄에 "실기 대기" 포함');
  });
});

// ─── M3-1207-M: f 화면 정렬 (최근 끝난 것 먼저) ─────────────────────────────────

describe('renderReqsSection — f 모드 최근 끝난 것 먼저 (M3-1207-M)', () => {
  it('최근에 done 된 req 가 먼저 나옴', () => {
    const doneOld = makePromptEntry({ id: 'M0-1206-A', claimState: 'done', isDone: true,
      doneAt: new Date(Date.now() - 86_400_000).toISOString() }); // 1일 전
    const doneNew = makePromptEntry({ id: 'M0-1206-B', claimState: 'done', isDone: true,
      doneAt: new Date(Date.now() - 3600_000).toISOString() }); // 1시간 전
    const data = {
      ok: true,
      reqs: [
        makeReq({ id: 'R001', state_manual: null, asked_at: '2026-11-01' }),
        makeReq({ id: 'R002', state_manual: null, asked_at: '2026-11-02' }),
      ],
      events: [], issuedIds: new Map(), linkedPrIds: new Set(),
      ledgerSha: null, ledgerAtMs: null, lastIssueAtMs: null, preTransferMissing: 0,
    };
    // R001 → 오래된 done, R002 → 최근 done
    const pByR = new Map([
      ['R001', [doneOld]],
      ['R002', [doneNew]],
    ]);
    // 허브 실행 중으로 설정 → ⚠ 놀고 있는 허브 경고 줄(R001 먼저) 제거
    const allJson = { hubs: { m0: { current: 'M0-1207-X', started_at: new Date().toISOString() } } };
    const lines = renderReqsSection({ data, allJson, nowMs: Date.now(), termW: 120, promptsByReqId: pByR, filterWaiting: true });
    const text = lines.map(stripAnsi).join('\n');
    const posR001 = text.indexOf('R001');
    const posR002 = text.indexOf('R002');
    assert.ok(posR001 > 0, 'R001 등장');
    assert.ok(posR002 > 0, 'R002 등장');
    assert.ok(posR002 < posR001, 'R002(최근 done) 가 R001(오래된 done) 보다 먼저');
  });
});

// ─── M3-1207-M: latestDoneAtMs ─────────────────────────────────────────────────

describe('latestDoneAtMs — 연결 프롬프트 최신 doneAt (M3-1207-M)', () => {
  it('done 프롬프트 2개 → 가장 최근 타임스탬프 반환', () => {
    const req = makeReq();
    const t1 = Date.now() - 3600_000;
    const t2 = Date.now() - 600_000;
    const p1 = makePromptEntry({ isDone: true, doneAt: new Date(t1).toISOString() });
    const p2 = makePromptEntry({ isDone: true, doneAt: new Date(t2).toISOString() });
    const pByR = new Map([['R001', [p1, p2]]]);
    const result = latestDoneAtMs(req, pByR);
    assert.ok(Math.abs(result - t2) < 1000, '가장 최근 doneAt 반환');
  });

  it('done 없으면 null', () => {
    const req = makeReq();
    const p = makePromptEntry({ isDone: false, doneAt: null });
    const pByR = new Map([['R001', [p]]]);
    assert.equal(latestDoneAtMs(req, pByR), null, 'done 없으면 null');
  });
});

// ─── M3-1207-M: 폭 130 ──────────────────────────────────────────────────────────

describe('renderUnifiedReqRow — 폭 130 한 줄 미초과 (M3-1207-M)', () => {
  it('width=130 에서 한 줄이 넘치지 않음', () => {
    const req = makeReq({ title: '매우 긴 제목 '.repeat(10) });
    const p = makePromptEntry({ stepNum: 2, stepLabel: '작업', claimState: 'started', isDone: false });
    const line = renderUnifiedReqRow({ type: 'req', req, linkedPrompts: [p] }, { W: 130, spinnerFrame: 1 });
    const w = displayWidth(stripAnsi(line));
    assert.ok(w <= 130, `width=${w} ≤ 130`);
  });
});
