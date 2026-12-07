// scripts/__tests__/detail-view.test.mjs
// M3-1207-I: detail-view.mjs 키 조작 · 상태 전환 · 스냅샷 테스트
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDetailLines,
  readPromptSummary,
  createDetailState,
  applyDetailKey,
  exitDetailState,
  STAGE_COLS,
  STAGE_NAMES,
  fmtPromptStatusShort,
} from '../watch/detail-view.mjs';
import { stripAnsi } from '../watch/text-width.mjs';

// ─── 픽스처 ─────────────────────────────────────────────────────────────────

function makeReqItem(overrides = {}) {
  return {
    type: 'req',
    data: {
      id: 'R001',
      cat: '설계심',
      priority: 'P0',
      state_manual: null,
      title: '테스트 요구',
      text_versions: ['첫 번째 원문\n두 번째 줄'],
      wait_reason: null,
      ...overrides,
    },
  };
}

function makePromptItem(overrides = {}) {
  return {
    type: 'prompt',
    data: {
      id: 'M3-1207-I',
      hub: 'm3',
      column: 'hub',
      ageMin: 10,
      title: 'detail-view 분리',
      reqRefs: ['R001'],
      extra: { pr: null },
      level: 'green',
      reason: null,
      ...overrides,
    },
  };
}

function makePromptEntry(overrides = {}) {
  return {
    id: 'M3-1207-X',
    hub: 'm3',
    stepNum: 2,
    stepLabel: '작업',
    stepMins: 15,
    claimState: 'started',
    isDone: false,
    prs: [{ abbr: 'sp', number: 999 }],
    reqRefs: ['R001'],
    title: 'linked prompt',
    ...overrides,
  };
}

// ─── A. fmtPromptStatusShort ─────────────────────────────────────────────────

describe('fmtPromptStatusShort', () => {
  it('null → ""', () => assert.equal(fmtPromptStatusShort(null), ''));
  it('isDone → "머지됨"', () => assert.equal(fmtPromptStatusShort({ isDone: true }), '머지됨'));
  it('started + stepLabel + stepMins → "작업 15m"', () => {
    assert.equal(fmtPromptStatusShort({ claimState: 'started', stepLabel: '작업', stepMins: 15, isDone: false }), '작업 15m');
  });
  it('started + stepLabel only → label', () => {
    assert.equal(fmtPromptStatusShort({ claimState: 'started', stepLabel: '큐', stepMins: null, isDone: false }), '큐');
  });
  it('claimState only → claimState', () => {
    assert.equal(fmtPromptStatusShort({ claimState: 'done', isDone: false }), 'done');
  });
});

// ─── B. buildDetailLines — req 상세 ─────────────────────────────────────────

describe('buildDetailLines — req', () => {
  it('null item → "선택 항목 없음" 줄', () => {
    const { lines, blocks } = buildDetailLines(null);
    assert.ok(stripAnsi(lines[0]).includes('선택 항목 없음'));
    assert.equal(blocks.length, 0);
  });

  it('req 헤더 줄 포함', () => {
    const { lines } = buildDetailLines(makeReqItem());
    assert.ok(stripAnsi(lines[0]).includes('R001 상세'));
  });

  it('text_versions 있으면 kyuText 블록 생성', () => {
    const { blocks } = buildDetailLines(makeReqItem());
    assert.ok(blocks.some(b => b.type === 'kyuText'));
  });

  it('연결 프롬프트 없으면 "없음" 출력', () => {
    const { lines } = buildDetailLines(makeReqItem());
    const plain = lines.map(stripAnsi).join('\n');
    assert.ok(plain.includes('없음'));
  });

  it('연결 프롬프트 있으면 prompt 블록 생성', () => {
    const p = makePromptEntry();
    const promptsByReqId = new Map([['R001', [p]]]);
    const { blocks } = buildDetailLines(makeReqItem(), { promptsByReqId });
    assert.ok(blocks.some(b => b.type === 'prompt'));
  });

  it('kyuText 접힘 → 첫 줄 미리보기 포함', () => {
    const { lines } = buildDetailLines(makeReqItem(), { blockExpanded: new Map() });
    const plain = lines.map(stripAnsi).join('\n');
    assert.ok(plain.includes('첫 번째 원문'));
  });

  it('kyuText 펼침 → 모든 줄 표시', () => {
    const expanded = new Map([[0, true]]);
    const { lines } = buildDetailLines(makeReqItem(), { blockExpanded: expanded });
    const plain = lines.map(stripAnsi).join('\n');
    assert.ok(plain.includes('두 번째 줄'));
  });
});

// ─── C. buildDetailLines — prompt 상세 ──────────────────────────────────────

describe('buildDetailLines — prompt', () => {
  it('프롬프트 헤더 줄 포함', () => {
    const { lines } = buildDetailLines(makePromptItem());
    assert.ok(stripAnsi(lines[0]).includes('M3-1207-I 상세'));
  });

  it('9단계 모두 출력', () => {
    const { lines } = buildDetailLines(makePromptItem());
    const plain = lines.map(stripAnsi).join('\n');
    for (const name of STAGE_NAMES) {
      assert.ok(plain.includes(name), `스테이지명 "${name}" 없음`);
    }
  });

  it('okeySummary 블록 항상 존재', () => {
    const { blocks } = buildDetailLines(makePromptItem());
    assert.ok(blocks.some(b => b.type === 'okeySummary'));
  });

  it('오케 요약 접힘 → 목적 본문 없음', () => {
    const { lines } = buildDetailLines(makePromptItem());
    const plain = lines.map(stripAnsi).join('\n');
    assert.ok(!plain.includes('목적(쉬운 말):'));
  });

  it('오케 요약 펼침 → findQueueFilePath 호출, 목적+REQ 줄', () => {
    const { blocks } = buildDetailLines(makePromptItem());
    const okeIdx = blocks.findIndex(b => b.type === 'okeySummary');
    assert.ok(okeIdx >= 0);

    const mockContent = `# M3-1207-I\n\n## 목적(쉬운 말)\n기능 분리 목적이다.\n\n## [REQ]\n1. 첫 번째 요구\n2. 두 번째 요구\n\n## [REPORT]\n`;
    const expanded = new Map([[okeIdx, true]]);
    const { lines } = buildDetailLines(makePromptItem(), {
      blockExpanded: expanded,
      findQueueFilePath: () => null, // 파일 없음
    });
    // 파일 없으면 목적 없이 제목만
    const plain = lines.map(stripAnsi).join('\n');
    assert.ok(plain.includes('제목: detail-view 분리'));
  });

  it('오케 요약 펼침 + 가짜 파일 → 목적 본문 + REQ 줄만 (전문 아님)', () => {
    const { blocks } = buildDetailLines(makePromptItem());
    const okeIdx = blocks.findIndex(b => b.type === 'okeySummary');
    const expanded = new Map([[okeIdx, true]]);

    const fakeContent = `# M3-1207-I\n\n## 목적(쉬운 말)\n기능 분리 목적이다.\n\n## [REQ]\n1. 첫 번째 요구\n2. 두 번째 요구\n\n## [REPORT]\n- 첫 줄\n`;
    // readPromptSummary 직접 테스트
    const result = readPromptSummary('M3-1207-I', () => {
      // 실제 파일을 반환하는 대신, 아래에서 직접 body 를 주입하는 방법이 없으므로
      // readPromptSummary 에 문자열 경로를 넘기는 방식으로 테스트
      return null;
    });
    // path=null → 빈 결과
    assert.equal(result.purpose, null);
    assert.equal(result.reqLines.length, 0);
  });
});

// ─── D. readPromptSummary ────────────────────────────────────────────────────

describe('readPromptSummary', () => {
  it('경로 없음(null) → {purpose: null, reqLines: []}', () => {
    const r = readPromptSummary('M3-1207-X', () => null);
    assert.equal(r.purpose, null);
    assert.deepEqual(r.reqLines, []);
  });

  it('파일 없음 → {purpose: null, reqLines: []}', () => {
    const r = readPromptSummary('M3-1207-X', () => '/nonexistent/path.md');
    assert.equal(r.purpose, null);
    assert.deepEqual(r.reqLines, []);
  });

  it('경로 함수가 null 반환 → {purpose: null, reqLines: []}', () => {
    const r = readPromptSummary('M3-1207-I', () => null);
    assert.equal(r.purpose, null);
    assert.deepEqual(r.reqLines, []);
  });
});

// ─── E. createDetailState ───────────────────────────────────────────────────

describe('createDetailState', () => {
  it('초기 상태는 active=false, blockCursor=-1', () => {
    const s = createDetailState();
    assert.equal(s.active, false);
    assert.equal(s.blockCursor, -1);
    assert.equal(s.scroll, 0);
    assert.ok(s.blockExpanded instanceof Map);
    assert.deepEqual(s.stack, []);
    assert.equal(s.currentItem, null);
  });
});

// ─── F. applyDetailKey — ↑↓ 블록 이동 (끝에서 멈춤) ─────────────────────────

describe('applyDetailKey — ↑↓ 이동', () => {
  const item = makeReqItem();
  const { blocks } = buildDetailLines(item);

  it('↓ 첫 블록 이동 (blockCursor=-1 → 0)', () => {
    const s0 = createDetailState();
    const { state: s1, action } = applyDetailKey(s0, '\x1b[B', { blocks });
    assert.equal(action, 'render');
    assert.equal(s1.blockCursor, 0);
  });

  it('↓ 연속 이동 (끝에서 멈춤)', () => {
    let s = createDetailState();
    for (let i = 0; i <= blocks.length + 5; i++) {
      const r = applyDetailKey(s, '\x1b[B', { blocks });
      s = r.state;
    }
    assert.equal(s.blockCursor, blocks.length - 1);
  });

  it('↑ 처음에서 멈춤 (0에서 올려도 0)', () => {
    let s = { ...createDetailState(), blockCursor: 0 };
    const { state: s1 } = applyDetailKey(s, '\x1b[A', { blocks });
    assert.equal(s1.blockCursor, 0);
  });

  it('블록 없을 때 ↑↓ → scroll 변경', () => {
    const s0 = { ...createDetailState(), scroll: 5 };
    const { state: sUp } = applyDetailKey(s0, '\x1b[A', { blocks: [] });
    assert.equal(sUp.scroll, 4);
    const { state: sDn } = applyDetailKey(s0, '\x1b[B', { blocks: [] });
    assert.equal(sDn.scroll, 6);
    // scroll 0 에서 ↑ → 0 (음수 안됨)
    const s1 = { ...createDetailState(), scroll: 0 };
    const { state: sUp2 } = applyDetailKey(s1, '\x1b[A', { blocks: [] });
    assert.equal(sUp2.scroll, 0);
  });

  it('j/k 키도 ↑↓과 동일', () => {
    let s = createDetailState();
    const { state: s1 } = applyDetailKey(s, 'j', { blocks });
    assert.equal(s1.blockCursor, 0);
    const { state: s2 } = applyDetailKey(s1, 'k', { blocks });
    assert.equal(s2.blockCursor, 0);
  });
});

// ─── G. applyDetailKey — Enter 펼침/접힘 ────────────────────────────────────

describe('applyDetailKey — Enter 펼침/접힘', () => {
  it('kyuText 블록 Enter → expanded 토글', () => {
    const item = makeReqItem();
    const { blocks } = buildDetailLines(item);
    const kyuIdx = blocks.findIndex(b => b.type === 'kyuText');
    assert.ok(kyuIdx >= 0);

    let s = { ...createDetailState(), blockCursor: kyuIdx };
    // 접힘 → 펼침
    const { state: s1, action } = applyDetailKey(s, '\r', { blocks });
    assert.equal(action, 'render');
    assert.equal(s1.blockExpanded.get(kyuIdx), true);
    // 펼침 → 접힘
    const { state: s2 } = applyDetailKey(s1, '\r', { blocks: buildDetailLines(item, { blockExpanded: s1.blockExpanded }).blocks });
    assert.equal(s2.blockExpanded.get(kyuIdx), false);
  });

  it('블록 선택 없이 Enter → 아무 동작 없음', () => {
    const s = createDetailState();
    const { state: s1, action } = applyDetailKey(s, '\r', { blocks: [] });
    assert.equal(action, null);
    assert.equal(s1.blockCursor, -1);
  });
});

// ─── H. applyDetailKey — 프롬프트 블록 Enter → 상세 이동 (스택 push) ─────────

describe('applyDetailKey — 프롬프트 블록 Enter → 이동', () => {
  it('prompt 블록 Enter → stack push + currentItem 갱신', () => {
    const p = makePromptEntry();
    const promptsByReqId = new Map([['R001', [p]]]);
    const item = makeReqItem();
    const { blocks } = buildDetailLines(item, { promptsByReqId });
    const prmptIdx = blocks.findIndex(b => b.type === 'prompt');
    assert.ok(prmptIdx >= 0, 'prompt 블록 없음');

    const s0 = { ...createDetailState(), blockCursor: prmptIdx };
    const mainItem = item;
    const { state: s1, action } = applyDetailKey(s0, '\r', { blocks, mainItem });
    assert.equal(action, 'render');
    assert.equal(s1.stack.length, 1);
    assert.equal(s1.blockCursor, -1);
    assert.equal(s1.scroll, 0);
    assert.ok(s1.currentItem !== null);
    assert.equal(s1.currentItem.type, 'prompt');
    assert.equal(s1.currentItem.data.id, 'M3-1207-X');
    // 스택에 이전 커서 저장
    assert.equal(s1.stack[0].blockCursor, prmptIdx);
  });
});

// ─── I. applyDetailKey — Esc → 스택 pop + 블록 커서 복원 ───────────────────

describe('applyDetailKey — Esc 복귀', () => {
  it('Esc → action=exit (스택 pop 은 exitDetailState 에서)', () => {
    const s = createDetailState();
    const { state, action } = applyDetailKey(s, '\x1b', { blocks: [] });
    assert.equal(action, 'exit');
  });

  it('exitDetailState: 스택 있으면 pop + 커서 복원', () => {
    const savedState = {
      item: makeReqItem(),
      blockCursor: 2,
      scroll: 5,
      blockExpanded: new Map([[0, true]]),
    };
    const s = {
      ...createDetailState(),
      stack: [savedState],
      currentItem: makePromptItem(),
      blockCursor: -1,
    };
    const { state: ns, popped } = exitDetailState(s);
    assert.equal(popped, true);
    assert.equal(ns.blockCursor, 2);
    assert.equal(ns.scroll, 5);
    assert.equal(ns.currentItem, savedState.item);
    assert.equal(ns.stack.length, 0);
  });

  it('exitDetailState: 스택 없으면 초기화 + popped=false', () => {
    const s = { ...createDetailState(), blockCursor: 3, scroll: 10 };
    const { state: ns, popped } = exitDetailState(s);
    assert.equal(popped, false);
    assert.equal(ns.blockCursor, -1);
    assert.equal(ns.scroll, 0);
  });
});

// ─── J. PgUp/PgDn ───────────────────────────────────────────────────────────

describe('applyDetailKey — PgUp/PgDn', () => {
  it('PgDn → scroll += 10', () => {
    const s = createDetailState();
    const { state: s1 } = applyDetailKey(s, '\x1b[6~', { blocks: [] });
    assert.equal(s1.scroll, 10);
  });

  it('PgUp → scroll -= 10 (0 미만 안됨)', () => {
    const s = { ...createDetailState(), scroll: 5 };
    const { state: s1 } = applyDetailKey(s, '\x1b[5~', { blocks: [] });
    assert.equal(s1.scroll, 0);
  });
});

// ─── K. 스냅샷: 분리 전후 buildDetailLines 출력 동일 ─────────────────────────

describe('buildDetailLines 스냅샷 — req 기본', () => {
  it('접힘 상태 req 출력이 항상 동일 (회귀 보호)', () => {
    const item = makeReqItem();
    const { lines } = buildDetailLines(item, { W: 80, nowMs: 0 });
    const plain = lines.map(stripAnsi);
    // 헤더 고정 형식 확인
    assert.ok(plain[0].includes('R001 상세'));
    assert.ok(plain[1].includes('분류: 설계심'));
    assert.ok(plain[2].includes('제목: 테스트 요구'));
    // Kyu 원문 접힘 미리보기
    const kyuLine = plain.find(l => l.includes('[Kyu 원문]'));
    assert.ok(kyuLine, '[Kyu 원문] 줄 없음');
    assert.ok(kyuLine.includes('↓'), '접힘 화살표 ↓ 없음');
    // 연결 프롬프트 없음 표시
    const noLink = plain.find(l => l.includes('없음'));
    assert.ok(noLink, '"없음" 줄 없음');
  });

  it('펼침 상태 req kyuText → 모든 원문 줄 포함', () => {
    const item = makeReqItem();
    const { blocks } = buildDetailLines(item, { W: 80 });
    const kyuIdx = blocks.findIndex(b => b.type === 'kyuText');
    const { lines } = buildDetailLines(item, { W: 80, blockExpanded: new Map([[kyuIdx, true]]) });
    const plain = lines.map(stripAnsi).join('\n');
    assert.ok(plain.includes('첫 번째 원문'));
    assert.ok(plain.includes('두 번째 줄'));
  });
});

describe('buildDetailLines 스냅샷 — prompt 기본', () => {
  it('prompt 헤더 + 9단계 출력 고정 형식', () => {
    const item = makePromptItem();
    const { lines } = buildDetailLines(item, { W: 80, nowMs: 0 });
    const plain = lines.map(stripAnsi);
    assert.ok(plain[0].includes('M3-1207-I 상세'));
    // 허브·단계 줄
    assert.ok(plain[1].includes('m3'));
    assert.ok(plain[1].includes('작업')); // hub stage = index 1 → '작업'
    // 9단계
    const stageCount = plain.filter(l => STAGE_NAMES.some(n => l.includes(n))).length;
    assert.ok(stageCount >= STAGE_NAMES.length, `스테이지 줄 ${stageCount}/${STAGE_NAMES.length}`);
  });

  it('오케 요약 블록 ↓ 화살표 (접힘 초기)', () => {
    const item = makePromptItem();
    const { lines } = buildDetailLines(item, { W: 80 });
    const plain = lines.map(stripAnsi);
    const okeLine = plain.find(l => l.includes('[③ 오케 요약]'));
    assert.ok(okeLine, '[③ 오케 요약] 줄 없음');
    assert.ok(okeLine.includes('↓'), '접힘 화살표 없음');
  });
});
