// scripts/test/hub-runner-orphan-claim-recovery.test.mjs · M1-1207-K (v8.11.5)
//
// 재현 케이스 (2026-12-07):
//   M0-1207-R · M2-1207-K · M3-1207-K · R0-1207-W 가 start 커밋 후 리포트 수거까지
//   끝났는데 claim 이 'started' 로 남은 사고. 다음 기동 때 자동 정리되는지 검증.
//
// REQ (M1-1207-K):
//   · 리포트 파일이 있는 started claim → done (recovered)
//   · 리포트 파일이 없는 started claim → blocked (orphan · blockedBy oke)
//   · 방금 시작한 started (minAgeMs 미만) → 건드리지 않음 (재시작 직후 in-flight 보호)

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { scanOrphanStartedClaims } from '../lib/orphan-claim-recovery.mjs';

function writeClaim(dir, id, hub, state, atIso, extra = {}) {
  const payload = { id, hub, state, at: atIso, ...extra };
  writeFileSync(join(dir, `${id}.json`), JSON.stringify(payload) + '\n', 'utf8');
}

function newTmp() {
  const root = mkdtempSync(join(tmpdir(), 'orphan-claim-'));
  const claimsDir = join(root, 'status', 'claims');
  mkdirSync(claimsDir, { recursive: true });
  return { root, claimsDir };
}

test('scanOrphanStartedClaims · 리포트 있으면 done · 없으면 blocked(orphan)', () => {
  const { root, claimsDir } = newTmp();
  try {
    const oldIso = new Date(Date.now() - 60 * 60_000).toISOString();
    // 오늘 사고 그대로: M0/M2 는 리포트 수거됨 · M3 는 (여기선) 리포트 없음 · R0-1207-W 는 리포트 없음.
    writeClaim(claimsDir, 'M0-1207-R', 'm0', 'started', oldIso);
    writeClaim(claimsDir, 'M2-1207-K', 'm2', 'started', oldIso);
    writeClaim(claimsDir, 'M3-1207-K', 'm3', 'started', oldIso);
    writeClaim(claimsDir, 'R0-1207-W', 'r0', 'started', oldIso);

    const hasReport = (hub, id) => {
      if (id === 'M0-1207-R' || id === 'M2-1207-K') return true;
      return false;
    };
    const decisions = scanOrphanStartedClaims({ claimsDir, hasReport, nowMs: Date.now() });
    const byId = Object.fromEntries(decisions.map((d) => [d.id, d]));

    assert.equal(decisions.length, 4);
    assert.equal(byId['M0-1207-R'].action, 'done');
    assert.equal(byId['M0-1207-R'].reason, 'report-present');
    assert.equal(byId['M2-1207-K'].action, 'done');
    assert.equal(byId['M3-1207-K'].action, 'blocked');
    assert.equal(byId['M3-1207-K'].reason, 'no-report');
    assert.equal(byId['R0-1207-W'].action, 'blocked');
    assert.equal(byId['R0-1207-W'].reason, 'no-report');
    assert.equal(byId['M0-1207-R'].hub, 'm0');
    assert.equal(byId['R0-1207-W'].hub, 'r0');
    assert.ok(byId['M0-1207-R'].elapsedMinutes >= 55);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('scanOrphanStartedClaims · done/blocked/cancelled 등 종결 상태는 무시', () => {
  const { root, claimsDir } = newTmp();
  try {
    const oldIso = new Date(Date.now() - 60 * 60_000).toISOString();
    writeClaim(claimsDir, 'X-DONE', 'm0', 'done', oldIso);
    writeClaim(claimsDir, 'X-BLOCKED', 'm0', 'blocked', oldIso);
    writeClaim(claimsDir, 'X-CANCELLED', 'm0', 'cancelled', oldIso);
    writeClaim(claimsDir, 'X-QUESTION', 'm0', 'question', oldIso);
    writeClaim(claimsDir, 'X-ISSUED', 'm0', 'issued', oldIso);

    const decisions = scanOrphanStartedClaims({ claimsDir, hasReport: () => false });
    assert.equal(decisions.length, 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('scanOrphanStartedClaims · 방금 시작한 (minAgeMs 미만) started 는 건드리지 않음', () => {
  const { root, claimsDir } = newTmp();
  try {
    const nowMs = Date.now();
    const freshIso = new Date(nowMs - 30_000).toISOString(); // 30초 전
    const oldIso = new Date(nowMs - 60 * 60_000).toISOString(); // 1시간 전
    writeClaim(claimsDir, 'FRESH', 'm0', 'started', freshIso);
    writeClaim(claimsDir, 'OLD', 'm0', 'started', oldIso);

    const decisions = scanOrphanStartedClaims({
      claimsDir,
      hasReport: () => true,
      minAgeMs: 5 * 60_000,
      nowMs,
    });
    assert.equal(decisions.length, 1);
    assert.equal(decisions[0].id, 'OLD');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('scanOrphanStartedClaims · claimsDir 없으면 빈 배열', () => {
  const decisions = scanOrphanStartedClaims({
    claimsDir: '/tmp/__no-such-dir-xyz__',
    hasReport: () => false,
  });
  assert.deepEqual(decisions, []);
});

test('scanOrphanStartedClaims · 손상된 JSON 은 조용히 스킵', () => {
  const { root, claimsDir } = newTmp();
  try {
    writeFileSync(join(claimsDir, 'BAD.json'), '{{{not json', 'utf8');
    const oldIso = new Date(Date.now() - 60 * 60_000).toISOString();
    writeClaim(claimsDir, 'OK-1', 'm0', 'started', oldIso);
    const decisions = scanOrphanStartedClaims({ claimsDir, hasReport: () => true });
    assert.equal(decisions.length, 1);
    assert.equal(decisions[0].id, 'OK-1');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('scanOrphanStartedClaims · hasReport 콜백 예외는 "리포트 없음" 으로 처리 → blocked', () => {
  const { root, claimsDir } = newTmp();
  try {
    const oldIso = new Date(Date.now() - 60 * 60_000).toISOString();
    writeClaim(claimsDir, 'BOOM', 'm0', 'started', oldIso);
    const decisions = scanOrphanStartedClaims({
      claimsDir,
      hasReport: () => { throw new Error('io'); },
    });
    assert.equal(decisions.length, 1);
    assert.equal(decisions[0].action, 'blocked');
    assert.equal(decisions[0].reason, 'no-report');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('scanOrphanStartedClaims · hasReport 미주입이면 TypeError', () => {
  assert.throws(
    () => scanOrphanStartedClaims({ claimsDir: '/tmp' }),
    (e) => e instanceof TypeError,
  );
});
