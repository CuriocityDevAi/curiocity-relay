// M1-1228-A — 허브작업 카드의 색과 이유 = 그 일감의 예상 · 상한 (2026-12-28 04:41Z 스냅샷 값)
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildPipelineView } from '../watch/pipeline-view.mjs';

const NOW_MS = Date.parse('2026-12-28T04:41:00Z');
const ID = 'M3-1219-CV';

/** 허브 일감 하나를 ageMin 분째 돌리는 화면의 카드. queueText 를 주면 큐 파일도 만든다. */
function hubCard(t, ageMin, hub = {}, queueText = null) {
  const root = mkdtempSync(join(tmpdir(), 'tower-hub-limit-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'queue', 'm3'), { recursive: true });
  if (queueText) writeFileSync(join(root, 'queue', 'm3', `${ID}.md`), queueText);
  const started_at = new Date(NOW_MS - ageMin * 60_000).toISOString();
  const allJson = { hubs: { m3: { current: ID, started_at, ...hub } } };
  const view = buildPipelineView({ repoRoot: root, now: new Date(NOW_MS), nowMs: NOW_MS, allJson, claims: [], addedAt: null });
  const card = view.cards.find((c) => c.id === ID);
  assert.equal(card.column, 'hub');
  return { level: card.level, reason: card.reason || '', overdue: view.anomalies.some((a) => a.type === 'hub_overdue') };
}
const SNAP = { expected_min: 45, budget_s: 3600, awake_s: 1700, slept_s: 0 };
const GREEN = { level: 'green', reason: '', overdue: false };

test('29분 · 예상 45 · 상한 60 → 초록 · 이유 없음', (t) => {
  assert.deepEqual(hubCard(t, 29, SNAP), GREEN);
});

test('46분 · 50분 → 노랑 "예상 45분 넘김" (빨강 아님)', (t) => {
  assert.deepEqual(hubCard(t, 46, SNAP), { level: 'yellow', reason: '허브작업 46분 (예상 45분 넘김)', overdue: false });
  assert.deepEqual(hubCard(t, 50, SNAP), { level: 'yellow', reason: '허브작업 50분 (예상 45분 넘김)', overdue: false });
});

test('61분 → 빨강 "상한 초과"', (t) => {
  assert.deepEqual(hubCard(t, 61, SNAP), { level: 'red', reason: '허브작업 61분 (상한 초과)', overdue: true });
});

test('경계 — 딱 예상 · 딱 상한은 아직 넘긴 것이 아니다', (t) => {
  assert.equal(hubCard(t, 45, SNAP).level, 'green');
  assert.equal(hubCard(t, 60, SNAP).level, 'yellow');
});

test('예상도 상한도 없음 → 기존 28/40', (t) => {
  assert.deepEqual(hubCard(t, 27), GREEN);
  assert.deepEqual(hubCard(t, 29), { level: 'yellow', reason: '허브작업 29분', overdue: false });
  assert.deepEqual(hubCard(t, 40), { level: 'red', reason: '허브작업 40분 (상한 초과)', overdue: true });
});

test('all.json 에 없으면 큐 파일의 예상 · 상한', (t) => {
  const text = `${ID}\n모델: opus\n예상: 30분\n\n- 상한 50분 · 끝나면 /exit.\n`;
  assert.equal(hubCard(t, 29, {}, text).level, 'green');
  assert.deepEqual(hubCard(t, 41, {}, text), { level: 'yellow', reason: '허브작업 41분 (예상 30분 넘김)', overdue: false });
  assert.equal(hubCard(t, 51, {}, text).level, 'red');
  assert.equal(hubCard(t, 51, { budget_s: 3600 }, text).level, 'yellow', 'budget_s 가 큐 파일 상한보다 먼저');
});

test('한쪽만 알면 모르는 쪽 색은 내지 않는다', (t) => {
  assert.equal(hubCard(t, 55, { expected_min: 45 }).level, 'yellow');
  assert.deepEqual(hubCard(t, 55, { budget_s: 3600 }), GREEN);
});

test('stuck 글이 그대로 먼저', (t) => {
  const stuck = { kind: 'api_error', line: 'Stream idle timeout', since: null, resolved_at: null };
  assert.match(hubCard(t, 50, { ...SNAP, stuck }).reason, /^\(API 오류: Stream idle timeout/);
  assert.match(hubCard(t, 29, { ...SNAP, stuck }).reason, /^\(API 오류/);
});
