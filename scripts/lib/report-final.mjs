// scripts/lib/report-final.mjs — M2-1129-D (v8.3.8) · M1-1202-B (v8.9.1)
//
// 리포트 파일이 "최종 리포트" 인지 "중간 보고(진행 중)" 인지 판정.
//
// 사고 ② (2026-11-29 · M2-1129-A):
//   세션이 작업 도중 `<hub>/<id>-report.md` 를 `# M2-1129-A 중간 보고 (진행 중)`
//   로 미리 썼다. 러너는 파일 존재만 보고 착지로 간주 → claim done 처리 → 세션이
//   뒤이은 커밋·PR 을 못 끝냄.
//
// 오판 사고 (2026-12-02 · M0-1202-A):
//   최종 리포트 첫 줄에 ci-watch 의 "진행 중" 구역 설명이 포함됐으나 (본문 내용으로서),
//   러너가 "첫 줄에 '진행 중' 단어가 있다"는 이유로 중간 보고로 오인 → 5분 이상 수거 보류.
//
// v8.9 판정 규칙 (M1-1202-B):
//   첫 비어 있지 않은 줄이 `[중간 보고]` 또는 `[진행 중]` 으로 **시작**할 때만 중간 보고.
//   본문 어디에 단어가 있든, 헤더에 있든, 첫 줄이 그 접두어로 시작하지 않으면 최종.
//
// v8.8 이전 규칙과의 차이:
//   | 항목                           | v8.8 이전              | v8.9                    |
//   |--------------------------------|------------------------|-------------------------|
//   | 첫 줄 "진행 중" 단어 포함       | 중간 보고 (false)      | 최종 (true) ← 변경       |
//   | 상단 헤더 "## 진행 중 …"       | 중간 보고 (false)      | 최종 (true) ← 변경       |
//   | 첫 줄 `[진행 중] …`            | 중간 보고 (false)      | 중간 보고 (false)         |
//   | 첫 줄 `[중간 보고] …`          | 중간 보고 (false)      | 중간 보고 (false)         |

import { existsSync, readFileSync } from 'node:fs';

/** 중간 보고 접두어. 첫 비어 있지 않은 줄이 이 패턴으로 시작할 때만 중간 보고. */
const INTERMEDIATE_PREFIX = /^\[(중간\s*보고|진행\s*중)\]/i;

/**
 * 리포트 본문이 최종 리포트인지 판정.
 * @param {string} content — 리포트 본문 전체.
 * @returns {boolean} 최종이면 true, 중간이면 false. (빈 내용도 false)
 */
export function isReportFinal(content) {
  if (!content || typeof content !== 'string') return false;
  const trimmed = content.trim();
  if (!trimmed) return false;
  const firstLine = trimmed.split('\n').find((l) => l.trim());
  if (!firstLine) return false;
  return !INTERMEDIATE_PREFIX.test(firstLine);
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
