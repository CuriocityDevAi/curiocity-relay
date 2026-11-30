// scripts/lib/session-resume.mjs · M3-1130-T (v8.4)
//
// 세션 이어가기(resume) 판정 로직.
// - parseResumeId: 큐 텍스트에서 "이어가기: <ID>" 줄을 파싱
// - extractSessionId: ~/.hub-runner/<hub>/<ID>.log.jsonl 에서 session_id 추출
// - extractContextTokens: 로그 JSONL에서 토큰 수 추출
// - extractPrevReportSnippet: 이전 리포트에서 "## 다음 허브가 알아야 할 것" 절 추출
// - resolveSessionResume: 위 함수들을 조합하여 { resumeArg, reason, prependText } 반환

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * 큐 텍스트에서 "이어가기: <ID>" 줄을 파싱한다.
 * @param {string} queueText
 * @returns {string|null} 이전 프롬프트 ID 또는 null
 */
export function parseResumeId(queueText) {
  if (!queueText || typeof queueText !== 'string') return null;
  for (const line of queueText.split('\n')) {
    const m = line.match(/^\s*이어가기\s*:\s*(\S+)\s*$/);
    if (m) return m[1].trim();
  }
  return null;
}

/**
 * 로그 디렉터리에서 prevId 의 세션 ID를 추출한다.
 * ~/.hub-runner/<hub>/<prevId>.log.jsonl (JSONL) 또는 .log 에서
 * {"type":"system","subtype":"init","session_id":"..."} 라인을 찾는다.
 * @param {string} logDir  ex) ~/.hub-runner/m3
 * @param {string} prevId  ex) M3-1105-N
 * @returns {string|null}
 */
export function extractSessionId(logDir, prevId) {
  const candidates = [
    join(logDir, `${prevId}.log.jsonl`),
    join(logDir, `${prevId}.log`),
  ];
  for (const f of candidates) {
    if (!existsSync(f)) continue;
    try {
      const lines = readFileSync(f, 'utf8').split('\n');
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const obj = JSON.parse(trimmed);
          if (
            obj.type === 'system' &&
            obj.subtype === 'init' &&
            typeof obj.session_id === 'string' &&
            obj.session_id
          ) {
            return obj.session_id;
          }
        } catch { /* 파싱 실패 — 다음 줄 */ }
      }
    } catch { /* 읽기 실패 — 다음 후보 */ }
  }
  return null;
}

/**
 * 로그 JSONL에서 컨텍스트 토큰 수를 추출한다.
 * {"type":"result",...} 라인의 usage.output_tokens + usage.input_tokens 합산,
 * 또는 context_tokens 필드.
 * @param {string} logDir
 * @param {string} prevId
 * @returns {number} 토큰 합계 (추출 불가 시 0)
 */
export function extractContextTokens(logDir, prevId) {
  const candidates = [
    join(logDir, `${prevId}.log.jsonl`),
    join(logDir, `${prevId}.log`),
  ];
  let maxTokens = 0;
  for (const f of candidates) {
    if (!existsSync(f)) continue;
    try {
      const lines = readFileSync(f, 'utf8').split('\n');
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const obj = JSON.parse(trimmed);
          if (obj.type === 'result') {
            if (typeof obj.context_tokens === 'number') {
              maxTokens = Math.max(maxTokens, obj.context_tokens);
            } else if (obj.usage && typeof obj.usage === 'object') {
              const inp = typeof obj.usage.input_tokens === 'number' ? obj.usage.input_tokens : 0;
              const out = typeof obj.usage.output_tokens === 'number' ? obj.usage.output_tokens : 0;
              maxTokens = Math.max(maxTokens, inp + out);
            }
          }
        } catch { /* noop */ }
      }
    } catch { /* noop */ }
  }
  return maxTokens;
}

/**
 * 이전 리포트에서 "## 다음 허브가 알아야 할 것" 절을 추출한다.
 * reportDir: ~/.hub-runner/reports/<hub>/<prevId>/report.md 또는
 *            relay 경로(<hub>/<prevId>-report.md).
 * @param {string} reportDir  리포트 파일을 찾을 기본 경로 (ex: ~/.hub-runner/reports)
 * @param {string} hub
 * @param {string} prevId
 * @returns {{ section: string|null, firstLine: string|null }}
 */
export function extractPrevReportSnippet(reportDir, hub, prevId) {
  const candidates = [
    join(reportDir, hub, prevId, 'report.md'),
    join(reportDir, hub, `${prevId}-report.md`),
    // relay 경로 (relayRoot 로 별도 전달하기보다 candidates 로 커버)
    join(reportDir, `${hub}/${prevId}-report.md`),
  ];
  for (const f of candidates) {
    if (!existsSync(f)) continue;
    try {
      const text = readFileSync(f, 'utf8');
      const lines = text.split('\n');
      const firstLine = lines[0]?.trim() || null;

      // "## 다음 허브가 알아야 할 것" 절 추출
      let sectionStart = -1;
      for (let i = 0; i < lines.length; i++) {
        if (/^##\s*다음\s*허브가\s*알아야\s*할\s*것/.test(lines[i])) {
          sectionStart = i;
          break;
        }
      }
      let section = null;
      if (sectionStart >= 0) {
        // 다음 ## 절 또는 파일 끝까지
        let sectionEnd = lines.length;
        for (let i = sectionStart + 1; i < lines.length; i++) {
          if (/^##\s/.test(lines[i])) { sectionEnd = i; break; }
        }
        const sectionLines = lines.slice(sectionStart, sectionEnd);
        section = sectionLines.join('\n').trim() || null;
      }
      return { section, firstLine };
    } catch { /* noop */ }
  }
  return { section: null, firstLine: null };
}

/**
 * 세션 이어가기를 판정한다.
 *
 * @param {string} prevId  이어가기 대상 ID
 * @param {string} hub  현재 허브 (ex: 'm3')
 * @param {string} logDir  ~/.hub-runner/<hub>
 * @param {string} reportDir  ~/.hub-runner/reports
 * @param {number} maxContextTokens  컨텍스트 상한 (기본 120000)
 * @returns {{ resumeArg: string|null, reason: string, prependText: string|null }}
 */
export function resolveSessionResume(prevId, hub, logDir, reportDir, maxContextTokens = 120000) {
  if (!prevId) return { resumeArg: null, reason: 'no-prev-id', prependText: null };

  // 같은 허브 세션만 이어가기: ID 접두사로 허브 판정
  const prevHub = detectHubFromId(prevId);
  if (prevHub && prevHub !== hub) {
    return {
      resumeArg: null,
      reason: `cross-hub-forbidden(prev=${prevHub},cur=${hub})`,
      prependText: null,
    };
  }

  const sessionId = extractSessionId(logDir, prevId);
  if (!sessionId) {
    // 세션 ID 없음 → 이전 리포트 절 붙이기
    const { section, firstLine } = extractPrevReportSnippet(reportDir, hub, prevId);
    const prependText = buildPrependText(section, firstLine, prevId);
    return {
      resumeArg: null,
      reason: 'no-session-id',
      prependText,
    };
  }

  const contextTokens = extractContextTokens(logDir, prevId);
  if (contextTokens >= maxContextTokens) {
    // 토큰 초과 → 새 세션 + 이전 리포트 절 붙이기
    const { section, firstLine } = extractPrevReportSnippet(reportDir, hub, prevId);
    const prependText = buildPrependText(section, firstLine, prevId);
    return {
      resumeArg: null,
      reason: `context-exceeded(tokens=${contextTokens},max=${maxContextTokens})`,
      prependText,
    };
  }

  return {
    resumeArg: `--resume ${sessionId}`,
    reason: `ok(session=${sessionId.slice(0, 8)})`,
    prependText: null,
  };
}

// --- 내부 헬퍼 ---

function detectHubFromId(id) {
  const m = id.match(/^([a-z])(\d+)-/i);
  if (!m) return null;
  return `${m[1].toLowerCase()}${m[2]}`;
}

function buildPrependText(section, firstLine, prevId) {
  const parts = [];
  if (firstLine) parts.push(`[이전 세션 ${prevId} 요약] ${firstLine}`);
  if (section) parts.push(section);
  return parts.length > 0 ? parts.join('\n\n') : null;
}
