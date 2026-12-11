// scripts/lib/orphan-claim-recovery.mjs · M1-1207-K (v8.11.5)
//
// 러너 시작 시 orphan started claim 복구 결정.
//
// 배경 (2026-12-07 · M0-1207-R · M2-1207-K · M3-1207-K · R0-1207-W):
//   허브가 리포트까지 다 쓰고 올렸는데 러너가 claim.state='done' 치환을 못 해서
//   status/claims/<ID>.json 이 'started' 로 남는다. tower·오케는 아직 일하는 줄 알고
//   그 허브는 다음 일을 못 집는다 (R0-1207-AC 판단: drainClaimQueue 또는 push 실패 재시도 추정).
//
// 기존 recoverStuckStartedClaims 가 있지만 findStartedClaim(hub) 은 각 허브별 최신 1건만
// 돌려주므로 여러 orphan 이 쌓이면 뒤쪽이 덮인다. 이 모듈은 러너 시작 때 status/claims/*
// 전부를 훑어 "리포트 있으면 done / 없으면 blocked(orphan)" 로 한 번에 정리한다.
//
// 결정만 반환 — 호출자가 enqueueClaim 으로 실제 치환.
//
// REQ (M1-1207-K):
//   · 각 started claim 에 대해:
//       - 리포트 파일이 있으면 → done (note: recovered by runner startup scan)
//       - 리포트 파일이 없으면 → blocked (orphan · blockedBy: oke)
//   · 방금 시작한 claim 은 건드리지 않음 (minAgeMs 기본 5분).
//   · 결정 안에 reason·atMs·elapsedMinutes 포함 (로그/노트 용).

import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

/**
 * 러너 시작 시 orphan started claim 복구 결정을 돌려준다.
 *
 * @param {Object} opts
 * @param {string} opts.claimsDir — status/claims 디렉터리 절대경로.
 * @param {(hub: string, id: string) => boolean} opts.hasReport — 리포트 존재 여부(로컬·격리·오경로 포함).
 * @param {number} [opts.minAgeMs=300000] — 이 시간보다 짧은 started 는 건드리지 않음 (기본 5분).
 * @param {number} [opts.nowMs=Date.now()] — 테스트용 현재 시각.
 * @returns {Array<{id: string, hub: string, action: 'done'|'blocked', reason: string, atMs: number, elapsedMinutes: number}>}
 */
export function scanOrphanStartedClaims({
  claimsDir,
  hasReport,
  minAgeMs = 5 * 60_000,
  nowMs = Date.now(),
}) {
  if (!existsSync(claimsDir)) return [];
  if (typeof hasReport !== 'function') {
    throw new TypeError('scanOrphanStartedClaims: hasReport 콜백 필요');
  }
  const decisions = [];
  let files;
  try { files = readdirSync(claimsDir); } catch { return []; }
  for (const f of files) {
    if (!f.endsWith('.json')) continue;
    let claim;
    try {
      claim = JSON.parse(readFileSync(join(claimsDir, f), 'utf8'));
    } catch { continue; }
    if (!claim || claim.state !== 'started') continue;
    if (!claim.id || !claim.hub) continue;
    const atMs = Date.parse(claim.at || '');
    const ageMs = Number.isFinite(atMs) ? (nowMs - atMs) : Infinity;
    if (Number.isFinite(ageMs) && ageMs < minAgeMs) continue;
    const elapsedMinutes = Number.isFinite(ageMs) ? Math.round(ageMs / 60_000) : -1;
    let hasRep = false;
    try { hasRep = !!hasReport(claim.hub, claim.id); } catch { hasRep = false; }
    if (hasRep) {
      decisions.push({
        id: claim.id,
        hub: claim.hub,
        action: 'done',
        reason: 'report-present',
        atMs: Number.isFinite(atMs) ? atMs : 0,
        elapsedMinutes,
      });
    } else {
      decisions.push({
        id: claim.id,
        hub: claim.hub,
        action: 'blocked',
        reason: 'no-report',
        atMs: Number.isFinite(atMs) ? atMs : 0,
        elapsedMinutes,
      });
    }
  }
  return decisions;
}
