// M1-1212-H: Air 메모리 한 줄 · 경보 반복 제한 · 허브별 RSS 합산
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { decideMemAlert, groupRss, memAlertMessage, memLevel, memLine, REPEAT_MS, SUSTAIN_MS } from '../watch/mem-watch.mjs';
import { checkAirMemory } from '../peer-watch.mjs';

const M = (o) => ({ total_gb: 16, used_gb: 10, swap_used_gb: 0, pressure: 'normal', ...o });
const MIN = 60_000;

describe('memLevel', () => {
  test('등급 경계', () => {
    assert.equal(memLevel(M({})), 'normal');
    assert.equal(memLevel(M({ pressure: 'warn' })), 'warn');
    assert.equal(memLevel(M({ used_gb: 14.4 })), 'warn');          // 90%
    assert.equal(memLevel(M({ used_gb: 14.39 })), 'normal');
    assert.equal(memLevel(M({ pressure: 'critical' })), 'critical');
    assert.equal(memLevel(M({ swap_used_gb: 1 })), 'critical');
    assert.equal(memLevel(M({ swap_used_gb: 0.99 })), 'normal');
    assert.equal(memLevel(null), null);
  });
});

describe('memLine', () => {
  test('한 줄 내용 · 허브별 · 색 등급', () => {
    const l = memLine(M({ used_gb: 14.6, swap_used_gb: 1.3 }), { peak: { used_gb: 15.9 }, parts: [{ name: '설계심', mb: 3072 }, { name: 'm1', mb: 1024 }, { name: 'm0', mb: 0 }] });
    assert.equal(l.level, 'critical');
    assert.equal(l.text, 'Air 메모리 14.6/16GB · 압박 normal · 스왑 1.3GB · 오늘 최고 15.9GB · 설계심 3G m1 1G');
    assert.equal(memLine(M({}), {}).level, 'normal');
    assert.equal(memLine(null), null);
  });
});

describe('decideMemAlert — 10분 지속 · 같은 수준 1시간 1번 · 회복 1번', () => {
  const run = (steps) => { let st = {}; return steps.map(([t, lv]) => { const r = decideMemAlert(st, lv, t * MIN); st = r.state; return r.action; }); };
  test('10분 안 끝나면 안 알림', () => {
    assert.deepEqual(run([[0, 'warn'], [5, 'warn'], [9, 'warn'], [12, 'normal'], [20, 'normal']]), ['none', 'none', 'none', 'none', 'none']);
  });
  test('10분 넘게 이어지면 1번, 이후 1시간은 조용, 1시간 뒤 다시', () => {
    assert.deepEqual(run([[0, 'warn'], [10, 'warn'], [15, 'warn'], [60, 'warn'], [70, 'warn'], [71, 'warn']]), ['none', 'alert', 'none', 'none', 'alert', 'none']);
  });
  test('수준이 바뀌면(warn→critical) 새 수준은 바로 알림', () => {
    assert.deepEqual(run([[0, 'warn'], [10, 'warn'], [15, 'critical']]), ['none', 'alert', 'alert']);
  });
  test('회복은 정상 5분 이어진 뒤 1번 · 그 뒤 또 정상이어도 안 알림', () => {
    assert.deepEqual(run([[0, 'warn'], [10, 'warn'], [15, 'normal'], [20, 'normal'], [25, 'normal']]), ['none', 'alert', 'none', 'recover', 'none']);
  });
  test('경보 안 보냈으면 회복도 안 보냄', () => {
    assert.deepEqual(run([[0, 'warn'], [3, 'normal'], [10, 'normal']]), ['none', 'none', 'none']);
  });
  test('깜빡 정상 1번(5분 미만)은 회복·재시작으로 안 침 — 경보 기억 유지', () => {
    assert.deepEqual(run([[0, 'warn'], [10, 'warn'], [12, 'normal'], [14, 'warn'], [30, 'warn']]), ['none', 'alert', 'none', 'none', 'none']);
  });
  test('샘플 실패(null)는 상태를 안 건드림', () => {
    const r = decideMemAlert({ since: 1, alerted: true, sent: { warn: 5 } }, null, 99 * MIN);
    assert.equal(r.action, 'none'); assert.equal(r.state.since, 1);
  });
  test('상수', () => { assert.equal(SUSTAIN_MS, 10 * MIN); assert.equal(REPEAT_MS, 60 * MIN); });
});

describe('메시지', () => {
  test('요구 문구', () => {
    assert.equal(memAlertMessage(M({ used_gb: 15.2, swap_used_gb: 1.3 })), '[Air] 메모리 빠듯 — 15.2/16GB · 스왑 1.3GB · 설계심 재배포·허브 실행이 느려질 수 있음');
  });
});

describe('checkAirMemory (dry-run — 텔레그램 안 감)', () => {
  test('10분 지속 → dry-run:alert, 상태 파일은 안 씀', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'memw-')); const stateFile = join(dir, 's.json');
    const mem = M({ used_gb: 15.2, swap_used_gb: 1.3 });
    // 상태 파일에 11분 전 시작을 심어 둔 것과 같은 효과를 내려고 dryRun=false 로 첫 틱(저장)만 시뮬레이션하면 텔레그램 설정이 필요 → 상태 직접 작성
    const { writeFileSync } = await import('node:fs');
    writeFileSync(stateFile, JSON.stringify({ since: Date.now() - 11 * MIN, alerted: false, sent: {}, calmSince: null }));
    assert.equal(await checkAirMemory({ dryRun: true, mem, stateFile }), 'dry-run:alert');
    assert.equal(JSON.parse(readFileSync(stateFile, 'utf8')).alerted, false);
    assert.equal(await checkAirMemory({ dryRun: true, mem: M({}), stateFile }), 'none');
    assert.equal(existsSync(stateFile), true);
  });
});

describe('groupRss', () => {
  test('허브 pane 하위 합산 · 설계심 명령줄 · 기타 제외', () => {
    const ps = [
      '100 1 1000 -zsh',               // m1 pane
      '101 100 204800 claude',         // m1 자식 200MB
      '102 101 102400 node a.js',      // m1 손자 100MB
      '200 1 1000 -zsh',               // m0 pane
      '201 200 51200 claude',
      '300 1 307200 node /Users/x/curiocity-live/sim-always-on/server.js', // 설계심 300MB
      '400 1 999999 Safari',           // 제외
    ].join('\n');
    const g = groupRss(ps, [{ hub: 'm1', pid: 100 }, { hub: 'm0', pid: 200 }]);
    assert.deepEqual(g, [{ name: '설계심', mb: 300 }, { name: 'm1', mb: 301 }, { name: 'm0', mb: 51 }].sort((a, b) => b.mb - a.mb));
  });
});
