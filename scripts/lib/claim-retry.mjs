// scripts/lib/claim-retry.mjs · M1-1201-L
// Claim push 재시도 백오프 + exit 파일 우선 로직
//
// 추출된 순수 함수 — hub-runner 와 test 가 공유.

import { existsSync, readFileSync } from 'node:fs';

// 30s · 60s · 2m · 5m (상한)
const RETRY_DELAYS_MS = [30_000, 60_000, 120_000, 300_000];

export const MAX_CLAIM_RETRIES = RETRY_DELAYS_MS.length;

/** attempt 는 0-based: 첫 재시도=0 → 30s */
export function retryDelayMs(attempt) {
  return RETRY_DELAYS_MS[Math.min(attempt, RETRY_DELAYS_MS.length - 1)];
}

/**
 * exitFilePath 가 존재하면 종료 코드를 읽어 반환.
 * @returns {{ exists: boolean, exitCode: number|null }}
 */
export function readExitFile(exitFilePath) {
  if (!existsSync(exitFilePath)) return { exists: false, exitCode: null };
  try {
    const code = parseInt(readFileSync(exitFilePath, 'utf8').trim(), 10);
    return { exists: true, exitCode: Number.isFinite(code) ? code : -1 };
  } catch {
    return { exists: true, exitCode: -1 };
  }
}

/** exitCode 0 → 'done', 그 외 → 'blocked' */
export function exitFileToState(exitCode) {
  return exitCode === 0 ? 'done' : 'blocked';
}
