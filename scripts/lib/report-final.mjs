// scripts/lib/report-final.mjs — M2-1129-D (v8.3.8)
//
// 리포트 파일이 "최종 리포트" 인지 "중간 보고(진행 중)" 인지 판정.
//
// 사고 ② (2026-11-29 · M2-1129-A):
//   세션이 작업 도중 `<hub>/<id>-report.md` 를 `# M2-1129-A 중간 보고 (진행 중)`
//   로 미리 썼다 (중간에 저장 금지 규약을 어긴 세션). 러너는 파일 존재만 보고
//   착지로 간주 → claim done 처리 → 세션이 뒤이은 커밋·PR 을 못 끝냄.
//
// 이 모듈은 리포트의 **첫 5 비어 있지 않은 줄** 중 하나에 아래 마커가 보이면
// 최종 아님 으로 판정한다:
//   - "중간 보고"
//   - "진행 중"
//   - "in progress" / "in-progress" (대소문자 무시)
//
// 어디까지 검사하나:
//   - 리포트 **첫 비어 있지 않은 줄** (제목 또는 PASS/FAIL 요약)
//   - 리포트 상단 10 줄 안의 markdown 헤더 (`#`, `##`, `###`) — "## 상태: 진행 중" 패턴
//   본문 서술("이 작업은 in progress 상태") 은 검사하지 않는다 — 리포트의 성격을
//   선언적으로 보여주는 자리에만 마커가 있어야 "중간 보고" 로 본다.

import { existsSync, readFileSync } from 'node:fs';

/** 중간 리포트 식별 마커. 전부 case-insensitive. */
export const INTERMEDIATE_MARKERS = [
  /중간\s*보고/i,
  /진행\s*중/i,
  /in[\s\-_]*progress/i,
];

const HEADER_SCAN_LINES = 10;

function matchesAnyMarker(text) {
  for (const re of INTERMEDIATE_MARKERS) {
    if (re.test(text)) return true;
  }
  return false;
}

/**
 * 리포트 본문이 최종 리포트인지 판정.
 * @param {string} content — 리포트 본문 전체.
 * @returns {boolean} 최종이면 true, 중간이면 false. (빈 내용도 false)
 */
export function isReportFinal(content) {
  if (!content || typeof content !== 'string') return false;
  const trimmed = content.trim();
  if (!trimmed) return false;
  const nonEmpty = trimmed.split('\n').filter((l) => l.trim());
  if (nonEmpty.length === 0) return false;
  // (1) 첫 비어 있지 않은 줄
  if (matchesAnyMarker(nonEmpty[0])) return false;
  // (2) 상단 10 줄 안의 markdown 헤더
  const headSlice = nonEmpty.slice(0, HEADER_SCAN_LINES);
  for (const line of headSlice) {
    if (/^#{1,6}\s/.test(line) && matchesAnyMarker(line)) return false;
  }
  return true;
}

/**
 * 파일 경로의 리포트가 최종인지 판정 (파일 없으면 false).
 * @param {string} absPath
 * @returns {boolean}
 */
export function isReportFinalAtPath(absPath) {
  try {
    if (!existsSync(absPath)) return false;
    return isReportFinal(readFileSync(absPath, 'utf8'));
  } catch {
    return false;
  }
}
