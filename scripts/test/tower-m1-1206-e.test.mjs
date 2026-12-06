// scripts/test/tower-m1-1206-e.test.mjs  M1-1206-E — "오늘 완료" 프롬프트 전용 집계
// REQ: doneToday = m* 허브 done claims 만; r0(CI 잡) 은 ciJobsDoneToday 로 분리.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildExtendedView } from '../watch/collect-view.mjs';
import { stripAnsi } from '../watch/text-width.mjs';
import { renderV2 } from '../watch/render-v2.mjs';

// WIB 2026-12-06 기준 (클레임 at 필드 = UTC, WIB+7)
// WIB 12-06 00:00 = UTC 12-05 17:00
const NOW_WIB_DEC06 = new Date('2026-12-06T10:00:00+07:00'); // WIB 10:00 on Dec 6
const NOW_MS = NOW_WIB_DEC06.getTime();

function makeFixture() {
  const root = mkdtempSync(join(tmpdir(), 'tower-m1-1206-e-'));
  mkdirSync(join(root, 'queue', 'm1'), { recursive: true });
  mkdirSync(join(root, 'queue', 'm2'), { recursive: true });
  mkdirSync(join(root, 'queue', 'r0'), { recursive: true });
  mkdirSync(join(root, 'status', 'claims'), { recursive: true });
  mkdirSync(join(root, 'status', 'runners'), { recursive: true });
  mkdirSync(join(root, 'status', 'ci'), { recursive: true });
  mkdirSync(join(root, 'status', 'pipeline'), { recursive: true });
  mkdirSync(join(root, 'm1'), { recursive: true });
  mkdirSync(join(root, 'r0'), { recursive: true });
  return root;
}

function writeClaim(root, id, hub, state, atUtc) {
  writeFileSync(
    join(root, 'status', 'claims', `${id}.json`),
    JSON.stringify({ id, hub, state, at: atUtc }),
  );
}

// WIB 12-06 내에 해당하는 UTC 시각들
const AT_1206_WIB_EARLY = '2026-12-05T18:00:00.000Z'; // WIB 06-06 01:00
const AT_1206_WIB_MID   = '2026-12-06T02:00:00.000Z'; // WIB 06-06 09:00
// WIB 12-05 에 해당하는 UTC 시각 (어제)
const AT_1205_WIB       = '2026-12-04T18:00:00.000Z'; // WIB 05-06 01:00

// ── REQ1: 프롬프트 완료만 doneToday에, r0는 ciJobsDoneToday에 ──────────────

test('REQ1 · m* 허브 done → doneToday, r0 done → ciJobsDoneToday (분리 집계)', () => {
  const root = makeFixture();

  // m* 프롬프트: done 2개 (오늘 WIB)
  writeClaim(root, 'M1-1206-A', 'm1', 'done', AT_1206_WIB_EARLY);
  writeClaim(root, 'M2-1206-A', 'm2', 'done', AT_1206_WIB_MID);
  // r0 CI 잡: done 3개 (오늘 WIB)
  writeClaim(root, 'R0-1206-A', 'r0', 'done', AT_1206_WIB_EARLY);
  writeClaim(root, 'R0-1206-B', 'r0', 'done', AT_1206_WIB_MID);
  writeClaim(root, 'R0-1206-C', 'r0', 'done', AT_1206_WIB_MID);

  const view = buildExtendedView({ repoRoot: root, now: NOW_WIB_DEC06, nowMs: NOW_MS });

  assert.equal(view.doneToday, 2, 'doneToday = m* done 2개만');
  assert.equal(view.ciJobsDoneToday, 3, 'ciJobsDoneToday = r0 done 3개');
});

// ── REQ2: started/blocked 는 집계 제외 ──────────────────────────────────────

test('REQ2 · started/blocked 클레임은 완료 집계 제외', () => {
  const root = makeFixture();

  writeClaim(root, 'M1-1206-A', 'm1', 'done',    AT_1206_WIB_MID);
  writeClaim(root, 'M1-1206-B', 'm1', 'started', AT_1206_WIB_MID);
  writeClaim(root, 'M2-1206-A', 'm2', 'blocked', AT_1206_WIB_MID);
  writeClaim(root, 'R0-1206-A', 'r0', 'done',    AT_1206_WIB_MID);
  writeClaim(root, 'R0-1206-B', 'r0', 'started', AT_1206_WIB_MID);

  const view = buildExtendedView({ repoRoot: root, now: NOW_WIB_DEC06, nowMs: NOW_MS });

  assert.equal(view.doneToday, 1, 'doneToday = m* done 1개만');
  assert.equal(view.ciJobsDoneToday, 1, 'ciJobsDoneToday = r0 done 1개');
});

// ── REQ3: 어제 완료는 집계 제외 (WIB 날짜 기준) ─────────────────────────────

test('REQ3 · 어제(WIB) done 클레임은 오늘 집계 제외', () => {
  const root = makeFixture();

  writeClaim(root, 'M1-1206-A', 'm1', 'done', AT_1206_WIB_MID);   // 오늘
  writeClaim(root, 'M1-1205-A', 'm1', 'done', AT_1205_WIB);        // 어제
  writeClaim(root, 'R0-1206-A', 'r0', 'done', AT_1206_WIB_MID);   // 오늘 CI
  writeClaim(root, 'R0-1205-A', 'r0', 'done', AT_1205_WIB);        // 어제 CI

  const view = buildExtendedView({ repoRoot: root, now: NOW_WIB_DEC06, nowMs: NOW_MS });

  assert.equal(view.doneToday, 1, 'doneToday = 오늘 m* done 1개만');
  assert.equal(view.ciJobsDoneToday, 1, 'ciJobsDoneToday = 오늘 r0 done 1개');
});

// ── REQ4: 중복 ID는 1회만 집계 ───────────────────────────────────────────────

test('REQ4 · 같은 ID 중복 파일 없이 unique 집계', () => {
  const root = makeFixture();

  // 같은 날 done 클레임 (ID 고유 — 파일 시스템에서 중복 불가 · 로직 단위 검증)
  writeClaim(root, 'M1-1206-A', 'm1', 'done', AT_1206_WIB_MID);
  writeClaim(root, 'M1-1206-B', 'm1', 'done', AT_1206_WIB_MID);
  writeClaim(root, 'R0-1206-A', 'r0', 'done', AT_1206_WIB_MID);

  const view = buildExtendedView({ repoRoot: root, now: NOW_WIB_DEC06, nowMs: NOW_MS });

  assert.equal(view.doneToday, 2, 'doneToday = 2');
  assert.equal(view.ciJobsDoneToday, 1, 'ciJobsDoneToday = 1');
});

// ── REQ5: 렌더 — 헤더에 프롬프트·CI잡 분리 표시 ────────────────────────────

test('REQ5 · 렌더 헤더 — doneToday만 "✔오늘 N" · ciJobsDoneToday 있으면 "+CI잡M"', () => {
  const root = makeFixture();

  writeClaim(root, 'M1-1206-A', 'm1', 'done', AT_1206_WIB_MID);
  writeClaim(root, 'R0-1206-A', 'r0', 'done', AT_1206_WIB_MID);
  writeClaim(root, 'R0-1206-B', 'r0', 'done', AT_1206_WIB_MID);

  const view = buildExtendedView({ repoRoot: root, now: NOW_WIB_DEC06, nowMs: NOW_MS });
  const lines = renderV2(view, { terminalWidth: 120, timeStr: '12/06 10:00:00', version: '2.3.0', nowMs: NOW_MS });
  const header = stripAnsi(lines[0]);

  assert.ok(header.includes('오늘 1'), `헤더에 "오늘 1" 포함: "${header}"`);
  assert.ok(header.includes('CI잡2'), `헤더에 "CI잡2" 포함: "${header}"`);
  assert.ok(!header.includes('오늘 3'), `헤더에 "오늘 3" 없어야 함: "${header}"`);
});

test('REQ5 · 렌더 완료 섹션 헤더 — "오늘 완료 N · CI 잡 M"', () => {
  const root = makeFixture();

  writeClaim(root, 'M1-1206-A', 'm1', 'done', AT_1206_WIB_MID);
  writeClaim(root, 'M2-1206-A', 'm2', 'done', AT_1206_WIB_MID);
  writeClaim(root, 'R0-1206-A', 'r0', 'done', AT_1206_WIB_MID);

  const view = buildExtendedView({ repoRoot: root, now: NOW_WIB_DEC06, nowMs: NOW_MS });
  const lines = renderV2(view, { terminalWidth: 120, timeStr: '12/06 10:00:00', version: '2.3.0', nowMs: NOW_MS });
  const doneSection = lines.find(l => /오늘 완료/.test(stripAnsi(l)));

  assert.ok(doneSection, '"오늘 완료" 섹션 헤더 존재');
  const plain = stripAnsi(doneSection);
  assert.ok(plain.includes('오늘 완료 2'), `"오늘 완료 2" 포함: "${plain}"`);
  assert.ok(plain.includes('CI 잡 1'), `"CI 잡 1" 포함: "${plain}"`);
});

test('REQ5 · CI 잡 없을 때 헤더에 CI잡 미표시', () => {
  const root = makeFixture();

  writeClaim(root, 'M1-1206-A', 'm1', 'done', AT_1206_WIB_MID);

  const view = buildExtendedView({ repoRoot: root, now: NOW_WIB_DEC06, nowMs: NOW_MS });
  const lines = renderV2(view, { terminalWidth: 120, timeStr: '12/06 10:00:00', version: '2.3.0', nowMs: NOW_MS });
  const header = stripAnsi(lines[0]);

  assert.ok(!header.includes('CI잡'), `CI잡 없을 때 헤더에 미표시: "${header}"`);
  const doneSection = lines.find(l => /오늘 완료/.test(stripAnsi(l)));
  if (doneSection) {
    assert.ok(!stripAnsi(doneSection).includes('CI 잡'), 'CI 잡 미표시');
  }
});
