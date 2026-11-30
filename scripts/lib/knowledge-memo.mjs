// scripts/lib/knowledge-memo.mjs · M3-1130-T (v8.4)
//
// 발견 메모 (knowledge memo) 관리.
// - detectRepo: 허브 cwd 또는 큐 파일 경로에서 저장소 판정
// - extractKnowledgeSection: 리포트에서 "## 다음 허브가 알아야 할 것" 절 추출
// - appendKnowledgeMemo: knowledge/<repo>.md 에 항목 덧붙이기 (중복 ID 제외)
// - readKnowledgeMemo: knowledge/<repo>.md 읽기 (최근 maxLines 줄만)

import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

// 저장소 판정 순위 (부분 문자열 매칭)
const REPO_PATTERNS = [
  { key: 'agilo-medusa-pos-fork', label: 'agilo-medusa-pos-fork' },
  { key: 'storeport', label: 'storeport' },
  { key: 'curiocity-relay', label: 'curiocity-relay' },
];

/**
 * 허브 cwd 또는 큐 파일 경로에서 저장소 이름을 판정한다.
 * @param {string|null} hubCwd
 * @param {string|null} queueFile
 * @returns {string} 저장소 이름 (판정 불가 시 'unknown')
 */
export function detectRepo(hubCwd = null, queueFile = null) {
  const paths = [hubCwd, queueFile].filter(Boolean);
  for (const p of paths) {
    for (const { key, label } of REPO_PATTERNS) {
      if (p.includes(key)) return label;
    }
  }
  return 'unknown';
}

/**
 * 리포트 텍스트에서 "## 다음 허브가 알아야 할 것" 절을 추출한다.
 * @param {string} reportContent
 * @returns {string[]} 줄 목록 (헤더 제외 본문, 빈 줄 trim 후 비어있으면 [])
 */
export function extractKnowledgeSection(reportContent) {
  if (!reportContent || typeof reportContent !== 'string') return [];
  const lines = reportContent.split('\n');
  let start = -1;
  for (let i = 0; i < lines.length; i++) {
    if (/^##\s*다음\s*허브가\s*알아야\s*할\s*것/.test(lines[i])) {
      start = i + 1;
      break;
    }
  }
  if (start < 0) return [];

  const result = [];
  for (let i = start; i < lines.length; i++) {
    if (/^##\s/.test(lines[i])) break; // 다음 절
    const line = lines[i].trim();
    if (line) result.push(line);
  }
  return result;
}

/**
 * knowledge/<repo>.md 에 메모를 덧붙인다.
 * 같은 ID가 이미 있으면 건너뜀 (중복 방지).
 * @param {string} repoRoot  relay 리포 루트
 * @param {string} repo  저장소 이름 (detectRepo 결과)
 * @param {string} date  날짜 문자열 (ex: 2026-11-30)
 * @param {string} id  라운드 ID (ex: M3-1130-T)
 * @param {string[]} lines  "## 다음 허브가 알아야 할 것" 절 줄 목록
 * @returns {{ appended: boolean, reason: string }}
 */
export function appendKnowledgeMemo(repoRoot, repo, date, id, lines) {
  if (!lines || lines.length === 0) {
    return { appended: false, reason: 'no-content' };
  }

  const knowledgeDir = join(repoRoot, 'knowledge');
  mkdirSync(knowledgeDir, { recursive: true });
  const filePath = join(knowledgeDir, `${repo}.md`);

  // 기존 내용 읽기
  let existing = '';
  if (existsSync(filePath)) {
    try { existing = readFileSync(filePath, 'utf8'); } catch { /* noop */ }
  }

  // 중복 ID 확인
  if (existing.includes(`- ${date} ${id}:`)) {
    return { appended: false, reason: `duplicate-id(${id})` };
  }
  // ID 단독으로도 확인 (날짜가 달라도 같은 ID면 건너뜀)
  const idPattern = new RegExp(`^- \\S+ ${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:`, 'm');
  if (idPattern.test(existing)) {
    return { appended: false, reason: `duplicate-id(${id})` };
  }

  // 새 항목 구성
  const content = lines.join(' ').replace(/\s+/g, ' ').trim();
  const newEntry = `- ${date} ${id}: ${content}\n`;

  // 파일이 없거나 비어 있으면 헤더 추가
  let toWrite = existing;
  if (!existing.trim()) {
    toWrite = `# ${repo} knowledge memo\n\n${newEntry}`;
  } else {
    toWrite = existing.endsWith('\n') ? existing + newEntry : existing + '\n' + newEntry;
  }

  writeFileSync(filePath, toWrite, 'utf8');
  return { appended: true, reason: 'ok' };
}

/**
 * knowledge/<repo>.md 를 읽어 최근 maxLines 줄만 반환한다.
 * 파일이 없으면 '' 반환. 파일 자체는 삭제하지 않는다.
 * @param {string} repoRoot
 * @param {string} repo
 * @param {number} maxLines  읽기 상한 (기본 150)
 * @returns {string}
 */
export function readKnowledgeMemo(repoRoot, repo, maxLines = 150) {
  const filePath = join(repoRoot, 'knowledge', `${repo}.md`);
  if (!existsSync(filePath)) return '';
  try {
    const text = readFileSync(filePath, 'utf8');
    const lines = text.split('\n');
    if (lines.length <= maxLines) return text;
    // 최근 maxLines 줄만 반환
    return lines.slice(-maxLines).join('\n');
  } catch {
    return '';
  }
}
