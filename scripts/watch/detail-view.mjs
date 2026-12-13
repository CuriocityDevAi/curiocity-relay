// scripts/watch/detail-view.mjs  M3-1207-I: 상세 화면 순수 함수 분리
// tower.mjs 의 _buildDetailLines · _readPromptSummary · 키 핸들러를 추출.
// 모든 함수는 외부 상태에 의존하지 않는다 — 입력(상태 + 데이터) → 출력(새 상태 + 줄).

import { readFileSync } from 'node:fs';
import { parseQueueText } from './export-category.mjs';

export const STAGE_COLS  = ['queue','hub','report','pr','ci_pending','ci_running','ci_result','review','merge'];
export const STAGE_NAMES = ['큐',   '작업','리포트', 'PR','CI대기',    'CI실행',    'CI결과',   '리뷰',  '머지'];

/** 프롬프트 진행 상태 짧은 문자열. 순수 함수. */
export function fmtPromptStatusShort(prompt) {
  if (!prompt) return '';
  if (prompt.isDone) return '머지됨';
  if (prompt.claimState === 'started' && prompt.stepLabel) {
    const mins = prompt.stepMins != null ? `${prompt.stepMins}m` : '';
    return mins ? `${prompt.stepLabel} ${mins}` : prompt.stepLabel;
  }
  return prompt.claimState || '';
}

/**
 * 프롬프트 큐 파일에서 목적(쉬운 말) + REQ 번호 줄 추출.
 * @param {string} id - 프롬프트 ID
 * @param {(id:string)=>string|null} findPath - 큐 파일 경로 반환 함수 (없으면 null)
 * @returns {{ purpose: string|null, reqLines: string[] }}
 */
export function readPromptSummary(id, findPath) {
  const fpath = findPath(id);
  if (!fpath) return { purpose: null, reqLines: [] };
  let body;
  try { body = readFileSync(fpath, 'utf8'); } catch { return { purpose: null, reqLines: [] }; }
  const lines = body.split('\n');

  let purposeLines = [];
  let inPurpose = false;
  for (const l of lines) {
    if (/^## 목적/.test(l)) { inPurpose = true; continue; }
    if (inPurpose) {
      if (l.startsWith('## ') || l.startsWith('# ')) break;
      purposeLines.push(l);
    }
  }
  while (purposeLines.length && !purposeLines[0].trim()) purposeLines.shift();
  while (purposeLines.length && !purposeLines[purposeLines.length - 1].trim()) purposeLines.pop();

  let reqLines = [];
  let inReq = false;
  for (const l of lines) {
    if (/^## \[REQ\]/.test(l)) { inReq = true; continue; }
    if (inReq) {
      if (/^## /.test(l)) break;
      const t = l.trim();
      if (/^\d+\./.test(t) || /^### /.test(t)) reqLines.push(l);
    }
  }

  return { purpose: purposeLines.join('\n').trim() || null, reqLines, simCase: parseQueueText(body)?.simCase || null };
}

/**
 * 선택 항목의 상세 화면 줄 목록을 생성. 순수 함수.
 * @param {object|null} item - {type, data}
 * @param {object} opts
 * @param {number}  opts.W
 * @param {number}  opts.nowMs
 * @param {Map}     opts.blockExpanded - block index → boolean
 * @param {Map}     opts.promptsByReqId - reqId → PromptEntry[]
 * @param {Map}     opts.reqIdsByPromptId - promptId → Set<reqId>
 * @param {object[]} opts.reqs - 요구 배열 (prompt 상세 → Kyu 원문 표시용)
 * @param {string[]} opts.stageCols
 * @param {string[]} opts.stageNames
 * @param {(id:string)=>string|null} opts.findQueueFilePath
 * @returns {{ lines: string[], blocks: Array<{lineIdx:number, type:string, promptEntry?:object, cvLines?:string[], reqId?:string}> }}
 */
export function buildDetailLines(item, {
  W = 120,
  nowMs = Date.now(),
  blockExpanded = new Map(),
  promptsByReqId = new Map(),
  reqIdsByPromptId = new Map(),
  reqs = [],
  stageCols = STAGE_COLS,
  stageNames = STAGE_NAMES,
  findQueueFilePath = () => null,
} = {}) {
  if (!item) return { lines: [`  \x1b[2m선택 항목 없음\x1b[0m`], blocks: [] };
  const { type, data } = item;
  const lines = [];
  const blocks = [];
  const HR = '─'.repeat(Math.max(0, W - 1));

  if (type === 'req') {
    lines.push(`\x1b[1m─ 요구 ${data.id} 상세 \x1b[0m${HR.slice(0, Math.max(0, W - 10 - (data.id||'').length))}`);
    lines.push(`  분류: ${data.cat||'없음'}  우선순위: ${data.priority||'없음'}  상태: ${data.state_manual||'미발부'}`);
    lines.push(`  제목: ${data.title||'없음'}`);
    const wr = data.wait_reason;
    if (wr) lines.push(`  대기: ${wr.code||'?'} · ${wr.text||''}`);

    const versions = Array.isArray(data.text_versions) ? data.text_versions : [];
    if (versions.length) {
      const cv = versions[versions.length - 1];
      const cvText = typeof cv === 'string' ? cv : (cv?.text || JSON.stringify(cv));
      const cvLines = cvText.split('\n');
      const blockIdx = blocks.length;
      const isExpanded = blockExpanded.get(blockIdx) === true;
      lines.push('');
      const kyuLineIdx = lines.length;
      const arrow = isExpanded ? '↑' : '↓';
      const hint  = isExpanded ? 'Enter 접기' : 'Enter 펼침';
      lines.push(`  \x1b[1m[Kyu 원문] ${arrow} ${hint}\x1b[0m`);
      blocks.push({ lineIdx: kyuLineIdx, type: 'kyuText', cvLines });
      if (isExpanded) {
        for (const l of cvLines) lines.push('    ' + l);
      } else {
        const preview = cvLines.find(l => l.trim()) || '';
        if (preview) lines.push(`    \x1b[2m${preview.slice(0, W - 6)}\x1b[0m`);
      }
    }

    lines.push('');
    lines.push(`  \x1b[1m[연결된 프롬프트]\x1b[0m`);
    const linkedPrompts = promptsByReqId.get(data.id) || [];
    if (linkedPrompts.length) {
      for (const p of linkedPrompts.slice(0, 10)) {
        const blockIdx = blocks.length;
        const lineIdx  = lines.length;
        const title    = p.title ? p.title.slice(0, Math.max(10, W - 40)) : '';
        const status   = fmtPromptStatusShort(p);
        const statusPart = status ? `  · ${status}` : '';
        const titlePart  = title ? `  ${title}` : '';
        lines.push(`    └ ${p.id}${titlePart}${statusPart}`);
        blocks.push({ lineIdx, type: 'prompt', promptEntry: p });
      }
      if (linkedPrompts.length > 10) lines.push(`    └ … (+${linkedPrompts.length - 10})`);
    } else {
      lines.push('    없음');
    }

    lines.push('');
    lines.push(`  \x1b[2m↑↓ 블록선택 · Enter 펼침/이동 · PgUp/PgDn 스크롤 · Esc 복귀\x1b[0m`);

  } else if (type === 'prompt') {
    lines.push(`\x1b[1m─ ${data.id||'?'} 상세 \x1b[0m`);
    const hub = data.hub || '';
    const col_ = data.column || '';
    const colIdx = stageCols.indexOf(col_);
    lines.push(`  허브: ${hub}  현재 단계: ${stageNames[colIdx] ?? col_}  경과: ${typeof data.ageMin === 'number' ? data.ageMin + '분' : '—'}`);
    const { simCase } = readPromptSummary(data.id, findQueueFilePath);
    if (simCase) lines.push(`  설계심 케이스: ${simCase}`);

    lines.push('');
    lines.push('  \x1b[1m[① 9단계 경과]\x1b[0m');
    for (let si = 0; si < stageCols.length; si++) {
      const isCurrent = si === colIdx;
      const isPast    = colIdx > si;
      const mins      = isCurrent && typeof data.ageMin === 'number' ? data.ageMin : null;
      const marker    = isPast ? '●' : isCurrent ? '◐' : '○';
      const timeStr   = isCurrent && mins !== null
        ? (mins >= 45 ? `\x1b[31m${mins}m\x1b[0m` : mins >= 20 ? `\x1b[33m${mins}m\x1b[0m` : `${mins}m`)
        : isPast ? '\x1b[2m✓\x1b[0m' : '\x1b[2m—\x1b[0m';
      lines.push(`    ${marker} ${stageNames[si].padEnd(6)} ${timeStr}`);
    }

    const pr = data.extra?.pr;
    if (pr?.number) {
      lines.push('');
      lines.push('  \x1b[1m[② 관계]\x1b[0m');
      const repo = pr.repo || '';
      const abbr = (repo === 'curiocity-relay') ? 'rl'
        : (repo.includes('fork') || repo.includes('agilo')) ? 'fk' : 'sp';
      lines.push(`    PR: ${abbr}#${pr.number}  상태: ${pr.state||'—'}  머지: ${pr.merged?'✔':'—'}`);
    }
    if (data.level && data.level !== 'green') {
      lines.push(`  \x1b[${data.level==='red'?'31':'33'}m⚠ ${data.reason||data.level}\x1b[0m`);
    }

    const reqRefs = Array.isArray(data.reqRefs) ? data.reqRefs : [];
    const extraReqIds = reqIdsByPromptId.get(data.id) || new Set();
    const allReqIds = [...new Set([...reqRefs, ...extraReqIds])];
    const linkedReqs = allReqIds
      .map(rid => reqs.find(r => r.id === rid))
      .filter(Boolean);
    if (linkedReqs.length > 0) {
      lines.push('');
      lines.push('  \x1b[1m[Kyu 원문]\x1b[0m');
      for (const req of linkedReqs.slice(0, 5)) {
        const versions = Array.isArray(req.text_versions) ? req.text_versions : [];
        const cv = versions.length ? versions[versions.length - 1] : null;
        const cvText = cv ? (typeof cv === 'string' ? cv : (cv?.text || '')) : '';
        const cvLines = cvText.split('\n');
        const blockIdx = blocks.length;
        const isExpanded = blockExpanded.get(blockIdx) === true;
        lines.push(`    ${req.id} · \x1b[2m${(req.title||'').slice(0, W - 20)}\x1b[0m`);
        const expandLineIdx = lines.length;
        const arrow = isExpanded ? '↑' : '↓';
        const hint  = isExpanded ? 'Enter 접기' : 'Enter 펼침';
        lines.push(`      \x1b[1m[원문 ${arrow} ${hint}]\x1b[0m`);
        blocks.push({ lineIdx: expandLineIdx, type: 'reqText', cvLines, reqId: req.id });
        if (isExpanded) {
          for (const l of cvLines) lines.push('      ' + l);
        } else {
          const preview = cvLines.find(l => l.trim()) || '';
          if (preview) lines.push(`      \x1b[2m"${preview.slice(0, W - 10)}"\x1b[0m`);
        }
      }
    }

    lines.push('');
    {
      const blockIdx = blocks.length;
      const isExpanded = blockExpanded.get(blockIdx) === true;
      const okeLineIdx = lines.length;
      const arrow = isExpanded ? '↑' : '↓';
      const hint  = isExpanded ? 'Enter 접기' : 'Enter 펼침';
      lines.push(`  \x1b[1m[③ 오케 요약] ${arrow} ${hint}\x1b[0m`);
      blocks.push({ lineIdx: okeLineIdx, type: 'okeySummary' });
      lines.push(`  제목: ${data.title||'없음'}`);
      if (isExpanded) {
        const summary = readPromptSummary(data.id, findQueueFilePath);
        if (summary.purpose) {
          lines.push('');
          lines.push('  \x1b[1m목적(쉬운 말):\x1b[0m');
          for (const l of summary.purpose.split('\n').slice(0, 15)) {
            lines.push('    ' + l);
          }
        }
        if (summary.reqLines.length > 0) {
          lines.push('');
          lines.push('  \x1b[1m[REQ]\x1b[0m');
          for (const l of summary.reqLines.slice(0, 20)) {
            lines.push('    ' + l);
          }
        }
      }
    }

    lines.push('');
    lines.push(`  \x1b[2m↑↓ 블록선택 · Enter 펼침 · PgUp/PgDn 스크롤 · Esc 복귀\x1b[0m`);

  } else {
    lines.push(`\x1b[1m─ CI 결과 상세 \x1b[0m`);
    lines.push(`  리포: ${data.repo||'—'}`);
    if (data.completed_at) {
      const minsAgo = Math.round((nowMs - new Date(data.completed_at).getTime()) / 60_000);
      lines.push(`  완료: ${data.completed_at}  (${minsAgo}분 전)`);
    }
    lines.push(`  결론: ${data.conclusion||'—'}  워크플로: ${data.workflow||'—'}`);
    if (data.html_url) lines.push(`  URL: ${data.html_url}`);
    lines.push('');
    lines.push(`  \x1b[2m↑↓ 스크롤 · PgUp/PgDn · Esc 복귀\x1b[0m`);
  }
  return { lines, blocks };
}

/** 초기 상세 화면 상태 객체를 생성 */
export function createDetailState() {
  return {
    active: false,
    scroll: 0,
    blockCursor: -1,
    blockExpanded: new Map(),
    stack: [],
    currentItem: null,
  };
}

/**
 * 상세 화면 키 입력 처리. 순수 함수.
 *
 * @param {object} state - createDetailState() 반환값
 * @param {string} key   - 원시 키 문자열
 * @param {object} ctx
 * @param {Array}  ctx.blocks     - buildDetailLines 의 blocks 반환값 (현재 항목 기준)
 * @param {object|null} ctx.mainItem - 메인 커서 항목 (스택 push 시 저장용)
 * @param {string[]} ctx.stageCols
 * @param {string[]} ctx.stageNames
 * @returns {{ state: object, action: 'render'|'exit'|'quit'|null }}
 */
export function applyDetailKey(state, key, { blocks = [], mainItem = null, stageCols = STAGE_COLS, stageNames = STAGE_NAMES } = {}) {
  if (key === '\x03') return { state, action: 'quit' };

  if (key === '\x1b' || key === 'q' || key === 'Q') {
    return { state, action: 'exit' };
  }

  // ↑ / k
  if (key === '\x1b[A' || key === '\x1bOA' || key === 'k') {
    if (blocks.length > 0) {
      const next = state.blockCursor <= 0 ? 0 : state.blockCursor - 1;
      return { state: { ...state, blockCursor: next }, action: 'render' };
    } else {
      return { state: { ...state, scroll: Math.max(0, state.scroll - 1) }, action: 'render' };
    }
  }

  // ↓ / j
  if (key === '\x1b[B' || key === '\x1bOB' || key === 'j') {
    if (blocks.length > 0) {
      const next = state.blockCursor < 0 ? 0 : Math.min(blocks.length - 1, state.blockCursor + 1);
      return { state: { ...state, blockCursor: next }, action: 'render' };
    } else {
      return { state: { ...state, scroll: state.scroll + 1 }, action: 'render' };
    }
  }

  // PgUp
  if (key === '\x1b[5~') {
    return { state: { ...state, scroll: Math.max(0, state.scroll - 10) }, action: 'render' };
  }

  // PgDn
  if (key === '\x1b[6~') {
    return { state: { ...state, scroll: state.scroll + 10 }, action: 'render' };
  }

  // Enter
  if (key === '\r' || key === '\n') {
    if (state.blockCursor >= 0 && state.blockCursor < blocks.length) {
      const blk = blocks[state.blockCursor];
      if (blk.type === 'kyuText' || blk.type === 'okeySummary' || blk.type === 'reqText') {
        const cur = state.blockExpanded.get(state.blockCursor) === true;
        const nextExpanded = new Map(state.blockExpanded);
        nextExpanded.set(state.blockCursor, !cur);
        return { state: { ...state, blockExpanded: nextExpanded }, action: 'render' };
      } else if (blk.type === 'prompt' && blk.promptEntry) {
        const pEntry = blk.promptEntry;
        const colIdx = pEntry.stepNum != null ? Math.min(pEntry.stepNum - 1, stageCols.length - 1) : -1;
        const newItem = {
          type: 'prompt',
          data: {
            id: pEntry.id,
            hub: pEntry.hub || '',
            column: colIdx >= 0 ? stageCols[colIdx] : '',
            ageMin: pEntry.stepMins ?? null,
            title: pEntry.title || '',
            reqRefs: pEntry.reqRefs || [],
            extra: { pr: pEntry.prs?.[0] ? { number: pEntry.prs[0].number, repo: pEntry.prs[0].abbr || '' } : null },
            level: 'green',
            reason: null,
          },
        };
        const stackEntry = {
          item: state.currentItem ?? mainItem,
          blockCursor: state.blockCursor,
          scroll: state.scroll,
          blockExpanded: new Map(state.blockExpanded),
        };
        return {
          state: {
            ...state,
            stack: [...state.stack, stackEntry],
            currentItem: newItem,
            blockCursor: -1,
            blockExpanded: new Map(),
            scroll: 0,
          },
          action: 'render',
        };
      }
    }
    return { state, action: null };
  }

  return { state, action: null };
}

/**
 * Esc/q 로 상세 화면 종료할 때의 상태 전환. 순수 함수.
 * 스택이 있으면 pop → 이전 상태 복원.
 * 스택이 비어 있으면 null 반환 (상위에서 active=false 처리).
 *
 * @param {object} state
 * @returns {{ state: object, popped: boolean }}
 */
export function exitDetailState(state) {
  if (state.stack.length > 0) {
    const prev = state.stack[state.stack.length - 1];
    return {
      state: {
        ...state,
        stack: state.stack.slice(0, -1),
        currentItem: prev.item,
        blockCursor: prev.blockCursor,
        scroll: prev.scroll,
        blockExpanded: prev.blockExpanded,
      },
      popped: true,
    };
  }
  return {
    state: {
      ...createDetailState(),
    },
    popped: false,
  };
}
