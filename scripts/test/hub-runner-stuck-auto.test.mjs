import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractErrorLine, evaluateAutoContinue } from '../lib/detect-stuck.mjs';

const LINE = 'API Error: Stream idle timeout - partial response received';

test('extractErrorLine — API Error 라인 뽑기 ≤80자', () => {
  const screen = `> Working on step 3\n${LINE}\n`;
  const line = extractErrorLine(screen);
  assert.equal(line.length <= 80, true);
  assert.ok(line.includes('API Error'));
});

test('extractErrorLine — 매칭 없으면 빈 문자열', () => {
  assert.equal(extractErrorLine('> all good\n> next step\n'), '');
  assert.equal(extractErrorLine(''), '');
});

test('evaluateAutoContinue — api_error 첫 감지는 kind 전환 (조치 없음)', () => {
  const now = 1_000_000;
  const d = evaluateAutoContinue({
    kind: 'api_error', line: LINE, now,
    state: { id: 'X', kind: null, firstSeenAt: null, actions: [] },
  });
  assert.equal(d.action, 'none');
  assert.equal(d.state.kind, 'api_error');
  assert.equal(d.state.firstSeenAt, now);
  assert.equal(d.state.line, LINE);
});

test('evaluateAutoContinue — api_error 1분 유지 (2분 미만) 조치 없음', () => {
  const now = 1_000_000;
  let d = evaluateAutoContinue({
    kind: 'api_error', line: LINE, now,
    state: { id: 'X', kind: null, firstSeenAt: null, actions: [] },
  });
  d = evaluateAutoContinue({
    kind: 'api_error', line: LINE, now: now + 60_000, state: d.state,
  });
  assert.equal(d.action, 'none');
});

test('evaluateAutoContinue — api_error 2분+ 유지 → continue 1회', () => {
  const now = 1_000_000;
  let d = evaluateAutoContinue({
    kind: 'api_error', line: LINE, now,
    state: { id: 'X', kind: null, firstSeenAt: null, actions: [] },
  });
  d = evaluateAutoContinue({
    kind: 'api_error', line: LINE, now: now + 121_000, state: d.state,
  });
  assert.equal(d.action, 'continue');
  assert.equal(d.logActionCount, 1);
  assert.equal(d.state.actions.filter((a) => a.what === 'continue').length, 1);
});

test('evaluateAutoContinue — api_error 같은 ID 3번째 감지 → blocked (note 에 라인)', () => {
  const now = 1_000_000;
  let d = evaluateAutoContinue({ kind: 'api_error', line: LINE, now, state: { id: 'X', kind: null, firstSeenAt: null, actions: [] } });
  d = evaluateAutoContinue({ kind: 'api_error', line: LINE, now: now + 121_000, state: d.state });
  assert.equal(d.action, 'continue');
  d = evaluateAutoContinue({ kind: 'api_error', line: LINE, now: now + 242_000, state: d.state });
  assert.equal(d.action, 'continue');
  d = evaluateAutoContinue({ kind: 'api_error', line: LINE, now: now + 400_000, state: d.state });
  assert.equal(d.action, 'blocked');
  assert.ok(d.note.includes(LINE));
  assert.ok(d.note.startsWith('api_error 반복'));
});

test('evaluateAutoContinue — idle_no_landing 전환 → 조치 없음', () => {
  const now = 1_000_000;
  const d = evaluateAutoContinue({ kind: 'idle_no_landing', line: '% ', now, state: { id: 'Y', kind: null, firstSeenAt: null, actions: [] } });
  assert.equal(d.action, 'none');
  assert.equal(d.state.kind, 'idle_no_landing');
});

test('evaluateAutoContinue — idle_no_landing 유지 → continue-text 1회', () => {
  const now = 1_000_000;
  let d = evaluateAutoContinue({ kind: 'idle_no_landing', line: '% ', now, state: { id: 'Y', kind: null, firstSeenAt: null, actions: [] } });
  d = evaluateAutoContinue({ kind: 'idle_no_landing', line: '% ', now: now + 1000, state: d.state });
  assert.equal(d.action, 'continue-text');
  assert.equal(d.state.actions.filter((a) => a.what === 'continue-text').length, 1);
});

test('evaluateAutoContinue — idle_no_landing 두 번째 감지 → blocked', () => {
  const now = 1_000_000;
  let d = evaluateAutoContinue({ kind: 'idle_no_landing', line: '% ', now, state: { id: 'Y', kind: null, firstSeenAt: null, actions: [] } });
  d = evaluateAutoContinue({ kind: 'idle_no_landing', line: '% ', now: now + 1000, state: d.state });
  // resolved
  d = evaluateAutoContinue({ kind: null, line: '', now: now + 60_000, state: d.state });
  // 재감지
  d = evaluateAutoContinue({ kind: 'idle_no_landing', line: '% ', now: now + 120_000, state: d.state });
  assert.equal(d.action, 'none');
  d = evaluateAutoContinue({ kind: 'idle_no_landing', line: '% ', now: now + 130_000, state: d.state });
  assert.equal(d.action, 'blocked');
  assert.ok(d.note.startsWith('idle_no_landing 반복'));
});

test('evaluateAutoContinue — asking_user 는 건드리지 않음', () => {
  const now = 1_000_000;
  const d = evaluateAutoContinue({ kind: 'asking_user', line: '', now, state: { id: 'Z', kind: null, firstSeenAt: null, actions: [] } });
  assert.equal(d.action, 'none');
  assert.equal(d.state.kind, 'asking_user');
});

test('evaluateAutoContinue — kind=null 이면 상태만 null 로 전환', () => {
  const now = 1_000_000;
  const d = evaluateAutoContinue({ kind: null, line: '', now, state: { id: 'X', kind: 'api_error', firstSeenAt: now - 10_000, actions: [{ at: new Date(now - 5000).toISOString(), what: 'continue' }], line: LINE } });
  assert.equal(d.action, 'none');
  assert.equal(d.state.kind, null);
  // actions 는 유지 (같은 ID 안에서 continue 카운트 보존)
  assert.equal(d.state.actions.length, 1);
});
