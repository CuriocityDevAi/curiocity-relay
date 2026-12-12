// M1-1212-H · M0-1212-H: 기기 메모리 한 줄 · 경보 판정(압박·스왑 · 사용량 무시) · 허브별 RSS 합산
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, test } from 'node:test';
import { decideMemAlert, groupRss, memAlertMessage, memLevel, memLine, memRecoverMessage, runningText } from '../watch/mem-watch.mjs';
import { parsePressure, parseSysctlSwap, sampleMem } from '../lib/mem-sample.mjs';
import { checkLocalMemory, readRunning } from '../peer-watch.mjs';

const M = (o) => ({ total_gb: 16, used_gb: 10, swap_used_gb: 0, pressure: 'normal', ...o });
const MIN = 60_000;

describe('memLevel', () => {
  test('사용량이 아무리 높아도 압박 normal · 스왑 0 이면 정상', () => {
    for (const used_gb of [14.4, 15.9, 16]) assert.equal(memLevel(M({ used_gb })), 'normal');
  });
  test('등급 경계', () => {
    assert.equal(memLevel(M({ pressure: 'warn' })), 'warn');
    assert.equal(memLevel(M({ swap_used_gb: 0.48 })), 'normal');   // 실측 잔여 스왑 최댓값
    assert.equal(memLevel(M({ swap_used_gb: 0.5 })), 'warn');
    assert.equal(memLevel(M({ pressure: 'critical' })), 'critical');
  });
  test('읽기 실패 = 모름(정상 아님) · 읽힌 쪽이 위험이면 그 등급', () => {
    assert.equal(memLevel(null), null);
    assert.equal(memLevel(M({ pressure: null })), null);
    assert.equal(memLevel(M({ swap_used_gb: null })), null);
    assert.equal(memLevel(M({ pressure: null, swap_used_gb: 2 })), 'warn');
    assert.equal(memLevel(M({ pressure: 'critical', swap_used_gb: null })), 'critical');
  });
});

describe('mem-sample 읽기', () => {
  test('커널 압박 등급 1·2·4 · 그 외/빈 값은 null', () => {
    const p = (n) => parsePressure(`kern.memorystatus_vm_pressure_level: ${n}\n`);
    assert.deepEqual([p(1), p(2), p(4), p(0), p(9), parsePressure(null), parsePressure('')], ['normal', 'warn', 'critical', null, null, null, null]);
  });
  test('스왑', () => {
    assert.equal(parseSysctlSwap('vm.swapusage: total = 2048.00M  used = 1331.25M  free = 716.75M  (encrypted)'), 1.3);
    assert.equal(parseSysctlSwap(null), null);
  });
  test('명령이 다 실패해도 던지지 않고 read_error 로 남긴다 · 압박을 정상으로 꾸미지 않는다', async () => {
    const m = await sampleMem({ run: async () => null });
    assert.equal(m.pressure, null);
    assert.ok(m.read_error.includes('pressure') && m.read_error.includes('swap_used_gb') && m.read_error.includes('used_gb'));
    assert.equal(memLevel(m), null);
  });
});

describe('memLine', () => {
  test('한 줄 내용 · 허브별 · 색 등급', () => {
    const l = memLine(M({ used_gb: 15.9, swap_used_gb: 1.3 }), { peak: { used_gb: 15.9 }, parts: [{ name: '설계심', mb: 3072 }, { name: 'm1', mb: 1024 }, { name: 'm0', mb: 0 }] });
    assert.equal(l.level, 'warn');
    assert.equal(l.text, 'Air 메모리 15.9/16GB · 압박 normal · 스왑 1.3GB · 오늘 최고 15.9GB · 설계심 3G m1 1G');
    assert.equal(memLine(M({ used_gb: 15.9 })).level, 'normal');
    assert.match(memLine(M({}), { device: 'X' }).text, /^X 메모리 /);
  });
  test('읽기 실패·낡은 값은 줄을 숨기지 않고 표시', () => {
    assert.deepEqual(memLine(null), { text: 'Air 메모리 읽기 실패 — 값 없음', level: 'warn' });
    assert.equal(memLine(M({ pressure: null })).text, 'Air 메모리 읽기 실패 — 압박 값 없음');
    const at = '2026-12-12T10:00:00Z'; const t = Date.parse(at);
    assert.equal(memLine(M({ at }), { refMs: t + 30 * MIN }).text, 'Air 메모리 읽기 실패 — 마지막 값 30분 전');
    assert.equal(memLine(M({ at }), { refMs: t + 2 * MIN }).level, 'normal');
  });
});

describe('decideMemAlert — 등급별 1통 · 되풀이 없음 · 풀림 1통', () => {
  const run = (steps, st = {}) => steps.map(([t, lv]) => { const r = decideMemAlert(st, lv, t * MIN); st = r.state; return r.action; });
  test('warn 이 10분 안에 끝나면 안 알림 · 풀림도 없음', () => {
    assert.deepEqual(run([[0, 'warn'], [5, 'warn'], [9, 'normal'], [30, 'normal']]), ['none', 'none', 'none', 'none']);
  });
  test('10분 이어지면 1통 · 몇 시간을 이어져도 추가 없음', () => {
    assert.deepEqual(run([[0, 'warn'], [10, 'warn'], [70, 'warn'], [600, 'warn']]), ['none', 'alert', 'none', 'none']);
  });
  test('warn → critical 은 바로 1통 더 · critical → warn → critical 은 같은 일이라 추가 없음', () => {
    assert.deepEqual(run([[0, 'warn'], [10, 'warn'], [15, 'critical'], [20, 'warn'], [25, 'critical']]), ['none', 'alert', 'alert', 'none', 'none']);
  });
  test('처음부터 critical 이면 기다리지 않고 1통', () => {
    assert.deepEqual(run([[0, 'critical'], [5, 'critical']]), ['alert', 'none']);
  });
  test('풀림 = 정상 10분 이어진 뒤 1통 · 그 뒤 새 일은 다시 알림', () => {
    assert.deepEqual(run([[0, 'critical'], [5, 'normal'], [10, 'normal'], [15, 'normal'], [20, 'normal'], [25, 'critical']]), ['alert', 'none', 'none', 'recover', 'none', 'alert']);
  });
  test('깜빡 정상은 풀림으로 안 침', () => {
    assert.deepEqual(run([[0, 'critical'], [5, 'normal'], [10, 'warn'], [30, 'warn']]), ['alert', 'none', 'none', 'none']);
  });
  test('읽기 실패(null)는 상태 유지', () => {
    assert.deepEqual(run([[0, 'critical'], [5, null], [10, 'critical']]), ['alert', 'none', 'none']);
  });
  test('옛 기준으로 쌓인 상태는 버린다 — 배포 직후 "풀림" 문자가 안 감', () => {
    assert.deepEqual(run([[0, 'normal'], [60, 'normal']], { since: 1, alerted: true, sent: { warn: 5 }, calmSince: null }), ['none', 'none']);
  });
  test('2026-12-11~12 Air 실측(mem-log [used, swap]) → 0통', () => {
    const used = [15.71, 14.97, 13.7, 15.06, 15.23, 15.47, 14.09, 15.27, 15.42, 15.8, 15.88, 15.83, 15.91, 14.95, 14.1, 13.83, 13.29, 14.65, 12.51, 12.48, 14.29, 15.3, 15.37, 15.47, 15.71, 15.86, 14.99, 14.2, 12.66, 12.39];
    assert.ok(run(used.map((used_gb, i) => [i * 60, memLevel(M({ used_gb }))])).every((a) => a === 'none'));
  });
});

describe('메시지', () => {
  const running = { hubs: ['m0', 'm2'], sim: true };
  test('무엇이 얼마 · 도는 것 · 할 수 있는 것', () => {
    assert.equal(memAlertMessage(M({ used_gb: 15.2, swap_used_gb: 1.3 }), { device: 'Air', running }), [
      '[Air] 메모리 부족 — 느려지기 시작',
      '압박 정상 · 스왑 1.3GB · 사용 15.2/16GB',
      '지금 도는 것: 허브 2개(m0 m2) · 설계심 켜짐',
      '할 수 있는 것: 오케에게 "Air 새 일감 잠시 멈춰" 라고 보내기',
    ].join('\n'));
    assert.match(memAlertMessage(M({ pressure: 'critical' }), { device: 'Air', running }), /메모리 위험[\s\S]*압박 위험[\s\S]*허브 하나 멈춰/);
    assert.equal(memRecoverMessage(M({}), { device: 'Air' }), '[Air] 메모리 풀림 — 압박 정상 · 스왑 0GB · 사용 10/16GB · 할 일 없음');
    assert.equal(runningText(), '허브 확인 안 됨 · 설계심 확인 안 됨');
    assert.equal(runningText({ hubs: [], sim: false }), '허브 없음 · 설계심 꺼짐');
  });
  test('launchd 환경(LANG·LC_* 없음)에서도 한글이 안 깨짐', () => {
    const url = new URL('../watch/mem-watch.mjs', import.meta.url).href;
    const mem = M({ swap_used_gb: 1.3 });
    const code = `import { memAlertMessage } from ${JSON.stringify(url)}; process.stdout.write(memAlertMessage(${JSON.stringify(mem)}, ${JSON.stringify({ device: 'Air', running })}));`;
    const r = spawnSync(process.execPath, ['--input-type=module', '-e', code], { env: { PATH: '/usr/bin:/bin' } });
    assert.equal(r.status, 0, String(r.stderr));
    assert.ok(r.stdout.equals(Buffer.from(memAlertMessage(mem, { device: 'Air', running }), 'utf8')));
  });
});

describe('checkLocalMemory (텔레그램 안 감 — 보내기 주입)', () => {
  const setup = () => {
    const stateFile = join(mkdtempSync(join(tmpdir(), 'memw-')), 's.json'); const sent = [];
    let t = Date.parse('2026-12-12T00:00:00Z');
    const tick = (mem, o = {}) => { t += 5 * MIN; return checkLocalMemory({ device: 'Air', mem, stateFile, now: new Date(t), running: { hubs: [], sim: true }, send: async (m) => { sent.push(m); return 'sent'; }, ...o }); };
    return { tick, sent, stateFile };
  };
  test('정상(15.9GB) 0통 → 압박 warn 1통 → 이어짐 추가 없음 → 풀림 1통', async () => {
    const { tick, sent } = setup();
    for (let i = 0; i < 6; i++) await tick(M({ used_gb: 15.9 }));
    assert.equal(sent.length, 0);
    for (let i = 0; i < 24; i++) await tick(M({ pressure: 'warn' }));
    assert.equal(sent.length, 1); assert.match(sent[0], /압박 주의/);
    for (let i = 0; i < 6; i++) await tick(M({}));
    assert.equal(sent.length, 2); assert.match(sent[1], /풀림/);
  });
  test('스왑 발생 1통', async () => {
    const { tick, sent } = setup();
    for (let i = 0; i < 24; i++) await tick(M({ swap_used_gb: 1.3 }));
    assert.equal(sent.length, 1); assert.match(sent[0], /스왑 1\.3GB/);
  });
  test('발송 실패면 다음에 다시 시도 · dry-run 은 안 보내고 상태도 안 씀', async () => {
    const { tick, sent, stateFile } = setup(); const bad = M({ pressure: 'critical' });
    assert.equal(await tick(bad, { dryRun: true }), 'dry-run:alert'); assert.equal(existsSync(stateFile), false);
    assert.equal(await tick(bad, { send: async () => 'failed' }), 'failed');
    assert.equal(await tick(bad), 'sent'); assert.equal(sent.length, 1);
    assert.equal(JSON.parse(readFileSync(stateFile, 'utf8')).alerted, 'critical');
  });
  test('읽기 실패 → read-failed · 문자 없음', async () => {
    const { tick, sent } = setup();
    assert.equal(await tick(M({ pressure: null })), 'read-failed'); assert.equal(await tick(null), 'read-failed'); assert.equal(sent.length, 0);
  });
});

describe('readRunning', () => {
  test('러너 기록·설계심 state 에서 읽고, 없거나 낡으면 모름', () => {
    const home = mkdtempSync(join(tmpdir(), 'memr-')); const now = new Date('2026-12-12T10:00:00Z');
    assert.deepEqual(readRunning({ home, now }), { hubs: null, sim: null });
    for (const d of ['status-wt', 'sim-always-on']) mkdirSync(join(home, '.hub-runner', d), { recursive: true });
    const all = (at) => writeFileSync(join(home, '.hub-runner/status-wt/all.json'), JSON.stringify({ at, hubs: { m0: { current: 'X' }, m1: { current: null } } }));
    writeFileSync(join(home, '.hub-runner/sim-always-on/state.json'), JSON.stringify({ live: { slot: 'A' } }));
    all('2026-12-12T09:59:00Z'); assert.deepEqual(readRunning({ home, now }), { hubs: ['m0'], sim: true });
    all('2026-12-12T09:00:00Z'); assert.equal(readRunning({ home, now }).hubs, null);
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
