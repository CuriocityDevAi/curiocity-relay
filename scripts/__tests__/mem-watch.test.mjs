// M1-1212-H · M0-1212-H · M0-1212-J: 기기 메모리 한 줄 · 경보 판정(압박·스왑·오락가락·읽기 실패 · 사용량 무시) · 문자 문구 · 허브별 RSS 합산
import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { after, before, describe, mock, test } from 'node:test';
import { DAY_CAP, decideMemAlert, decideReadAlert, groupRss, memLevel, memLine, memMessage, runningText, UNSAVED_NOTE } from '../watch/mem-watch.mjs';
import { parsePressure, parseSysctlSwap, parseVmStat, realUsedBytes, sampleMem } from '../lib/mem-sample.mjs';
import { checkLocalMemory, readRunning } from '../peer-watch.mjs';

const M = (o) => ({ total_gb: 16, used_gb: 7, used_with_cache_gb: 11, swap_used_gb: 0, pressure: 'normal', ...o });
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
    assert.equal(m.pressure, null); assert.equal(m.used_gb, null);
    assert.ok(m.read_error.includes('pressure') && m.read_error.includes('swap_used_gb') && m.read_error.includes('used_gb'));
    assert.equal(memLevel(m), null);
  });
});

describe('실제 사용량 (M0-1212-J)', () => {
  // 2026-12-12 22:36 WIB Air 의 vm_stat 원문(필요한 줄) — 캐시 포함 10.4GB 인 순간
  const VM = `Mach Virtual Memory Statistics: (page size of 16384 bytes)
Pages free:                                   356998.
Pages active:                                 155261.
Pages inactive:                               282327.
Pages speculative:                              8452.
Pages wired down:                             105888.
Pages purgeable:                                1774.
File-backed pages:                            278893.
Anonymous pages:                              167147.
Pages occupied by compressor:                 104024.
`;
  test('캐시를 뺀 값이 used_gb · 예전 값은 used_with_cache_gb', async () => {
    const run = async (cmd, [key]) => (cmd.endsWith('vm_stat') ? VM : { 'hw.memsize': 'hw.memsize: 17179869184', 'vm.swapusage': 'total = 0.00M  used = 0.00M', 'kern.memorystatus_vm_pressure_level': 'kern.memorystatus_vm_pressure_level: 1' }[key]);
    const m = await sampleMem({ run });
    assert.equal(m.used_gb, 5.73); assert.equal(m.used_with_cache_gb, 10.42); assert.equal(m.read_error, undefined);
  });
  test('vm_stat 에 필요한 줄이 없으면 작은 숫자로 꾸미지 않고 null', () => {
    assert.equal(realUsedBytes(parseVmStat(VM.replace(/Anonymous.*\n/, ''))), null);
    assert.equal(realUsedBytes(null), null);
  });
});

describe('memLine', () => {
  test('한 줄 내용 · 허브별 · 색 등급', () => {
    const l = memLine(M({ swap_used_gb: 1.3 }), { peak: { used_gb: 9.2 }, parts: [{ name: '설계심', mb: 3072 }, { name: 'm1', mb: 1024 }, { name: 'm0', mb: 0 }] });
    assert.equal(l.level, 'warn');
    assert.equal(l.text, 'Air 메모리 실사용 7/16GB (캐시 포함 11) · 압박 normal · 스왑 1.3GB · 오늘 최고 9.2GB · 설계심 3G m1 1G');
    // 옛 러너 기록(새 필드 없음) = used_gb 가 캐시 포함 값 → 그렇게 적는다
    assert.match(memLine(M({ used_gb: 11.1, used_with_cache_gb: undefined })).text, /^Air 메모리 캐시 포함 11\.1\/16GB · /);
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

const WARN = M({ pressure: 'warn' }); const CRIT = M({ pressure: 'critical' }); const OK = M({});
const SW = (swap_used_gb) => M({ swap_used_gb });
/** steps = [[분, mem]…] → [[분, kind]…] (문자가 나간 때만) */
const replay = (steps, st = {}) => steps.flatMap(([t, mem]) => { const r = decideMemAlert(st, mem, t * MIN); st = r.state; return r.kind ? [[t, r.kind]] : []; });
/** 5분 간격 n 번 */
const every5 = (n, f) => Array.from({ length: n }, (_, i) => [i * 5, f(i)]);

describe('decideMemAlert', () => {
  test('주의가 10분 안에 끝나면 0통', () => {
    assert.deepEqual(replay([[0, WARN], [5, WARN], [9, OK], [30, OK]]), []);
  });
  test('주의 10분 → 1통 · 이어지면 6시간마다', () => {
    assert.deepEqual(replay(every5(288, () => WARN)), [10, 370, 730, 1090].map((t) => [t, 'pressure-warn']));
  });
  test('주의 → 위험은 바로 1통 더 · 몇 분 뒤 다시 위험은 추가 없음', () => {
    assert.deepEqual(replay([[0, WARN], [10, WARN], [15, CRIT], [20, WARN], [25, CRIT]]), [[10, 'pressure-warn'], [15, 'pressure-critical']]);
  });
  test('위험이 이어지면 2시간마다 다시 · 24시간 12통 · 상한을 넘겨도 끊기지 않음', () => {
    const got = replay(every5(576, () => CRIT));
    assert.deepEqual(got, Array.from({ length: 24 }, (_, i) => [i * 120, 'pressure-critical']));
  });
  test('다시 알리는 위험 문자는 "아직도" 와 첫 문자 뒤 지난 시간을 적는다', () => {
    let st; let last; for (const [t, m] of every5(49, () => CRIT)) { const d = decideMemAlert(st, m, t * MIN); st = d.state; if (d.kind) last = memMessage(d.kind, m, { device: 'Air', running: RUNNING, info: d.info, nowMs: t * MIN }); }
    assert.match(last, /^Air 메모리가 아직도 거의 바닥났어요[\s\S]*첫 문자 뒤 4시간/);
  });
  test('풀림 = 정상 30분 + 최근 1시간 위험 비율 1/4 이하 · 그 뒤 새 일은 다시 알림', () => {
    assert.deepEqual(replay([[0, CRIT], ...Array.from({ length: 14 }, (_, i) => [5 + i * 5, OK]), [75, CRIT]]), [[0, 'pressure-critical'], [35, 'recover'], [75, 'pressure-critical']]);
    assert.deepEqual(replay([[0, CRIT], [5, OK], [10, WARN], [30, WARN]]), [[0, 'pressure-critical']]);
  });
  // R0-1213-B 가 찾은 세 경우 (전: 추가 0통 · 처음 1통뿐 · 73통)
  test('위험 30분 → 정상 10~50분 → 다시 위험 10시간: 다시 위험해진 뒤 2시간 안에 또 알리고 계속 알린다', () => {
    for (let calm = 2; calm <= 10; calm++) {
      const back = (6 + calm) * 5;
      const crit = replay(every5(6 + calm + 120, (i) => (i < 6 || i >= 6 + calm ? CRIT : OK))).filter(([, k]) => k === 'pressure-critical').map(([t]) => t).filter((t) => t >= back);
      assert.ok(crit[0] - back < 120 && crit.length >= 5, `정상 ${calm * 5}분: ${crit}`);
      if (calm * 5 >= 30) assert.ok(crit[0] <= Math.max(back, 60), `정상 ${calm * 5}분이면 새 일로: ${crit}`);
    }
  });
  test('짧게 되풀이되는 위험: 24시간 통수에 상한 · 어느 구간도 2시간 40분 넘게 조용하지 않음', () => {
    for (const [on, cycle] of [[2, 8], [1, 10], [2, 14], [1, 6], [6, 12]]) {
      const got = replay(every5(288, (i) => (i % cycle < on ? CRIT : OK)));
      const crit = got.filter(([, k]) => k === 'pressure-critical').map(([t]) => t);
      assert.ok(got.length <= DAY_CAP + 8, `${on}/${cycle}: ${got.length}통`);
      for (const [i, t] of [...crit, 1440].entries()) if (i) assert.ok(t - crit[i - 1] <= 160, `${on}/${cycle}: ${crit[i - 1]}~${t}`);
    }
  });
  test('상한을 넘으면 주의·스왑·풀림은 멈추고 위험만 2시간 간격으로', () => {
    const sent = Array.from({ length: DAY_CAP }, (_, i) => 1000 * MIN + i);
    const st = (o) => ({ rule: 3, sent, ...o });
    assert.equal(decideMemAlert(st({ pressureSince: 1000 * MIN, since: 1000 * MIN }), WARN, 1100 * MIN).kind, null);
    assert.equal(decideMemAlert(st({ critSent: 1000 * MIN }), CRIT, 1100 * MIN).kind, null);
    assert.equal(decideMemAlert(st({ critSent: 1000 * MIN }), CRIT, 1120 * MIN).kind, 'pressure-critical');
    assert.equal(decideMemAlert(st({ critSent: null }), CRIT, 1100 * MIN).kind, 'pressure-critical');
  });
  test('스왑 0.6GB 1시간 → 17.6GB 로 커지면 4GB 늘 때마다 1통 · 그 뒤 24시간 그대로면 추가 없음', () => {
    const steps = [[-5, OK], ...every5(13, () => SW(0.6)), ...Array.from({ length: 17 }, (_, i) => [65 + i * 5, SW(1.6 + i)]), ...Array.from({ length: 288 }, (_, i) => [150 + i * 5, SW(17.6)])];
    assert.deepEqual(replay(steps), [[10, 'swap-start'], [80, 'swap-more'], [100, 'swap-more'], [120, 'swap-more'], [140, 'swap-more']]);
    // 한 번에 뛰어도 1통
    assert.deepEqual(replay([[-5, OK], ...every5(13, () => SW(0.6)), ...Array.from({ length: 288 }, (_, i) => [65 + i * 5, SW(17.6)])]), [[10, 'swap-start'], [65, 'swap-more']]);
  });
  test('스왑이 줄었다 다시 커지면 최저값 기준으로 다시 알림', () => {
    assert.deepEqual(replay([[-5, OK], [0, SW(17)], [10, SW(17)], [60, SW(2.5)], [120, SW(6.4)], [180, SW(6.6)]]), [[10, 'swap-start'], [180, 'swap-more']]);
  });
  test('처음 켜질 때 이미 있던 스왑은 기준선 — 0통 · 거기서 0.5GB 더 늘면 알림 · 0 이 됐다 다시 생겨도 알림', () => {
    assert.deepEqual(replay(every5(288, () => SW(1.1))), []);
    assert.deepEqual(replay([...every5(12, () => SW(1.1)), ...Array.from({ length: 12 }, (_, i) => [60 + i * 5, SW(1.7)])]), [[70, 'swap-start']]);
    assert.deepEqual(replay([...every5(12, () => SW(1.1)), [60, SW(0)], [65, SW(0.6)], [75, SW(0.6)]]), [[75, 'swap-start']]);
    // 옛 장치(main)가 남긴 상태에서 이어져도 같다
    assert.deepEqual(replay(every5(288, () => SW(1.1)), { since: 1, alerted: false }), []);
    // 기준선이 있어도 압박은 그대로 알린다
    assert.deepEqual(replay([[0, SW(1.1)], [5, M({ swap_used_gb: 1.1, pressure: 'critical' })]]), [[5, 'pressure-critical']]);
  });
  test('처음 켜질 때 이미 4GB+ 면 1통 — "시작" 이 아니라 "빌려 쓴 상태"', () => {
    let st; const texts = [];
    for (const [t, m] of every5(12, () => SW(6))) { const d = decideMemAlert(st, m, t * MIN); st = d.state; if (d.kind) texts.push(memMessage(d.kind, m, { device: 'Air', running: RUNNING, info: d.info, nowMs: t * MIN })); }
    assert.equal(texts.length, 1); assert.match(texts[0], /^Air 가 지금 디스크를 6GB 빌려 쓴 상태예요\(언제부터인지는 몰라요\)/);
  });
  test('스왑이 며칠 남아 있어 일이 안 닫혀도, 잠잠했던 압박이 다시 오면 알림', () => {
    const steps = [[-5, OK], [0, SW(2)], [10, SW(2)], [20, M({ swap_used_gb: 2, pressure: 'critical' })], ...Array.from({ length: 24 }, (_, i) => [25 + i * 5, SW(2)]), [145, M({ swap_used_gb: 2, pressure: 'critical' })]];
    assert.deepEqual(replay(steps), [[10, 'swap-start'], [20, 'pressure-critical'], [145, 'pressure-critical']]);
  });
  test('시계가 1년 앞섰다 돌아와도 위험을 알린다', () => {
    const y = 525_600;
    assert.deepEqual(replay([[y, CRIT], [y + 5, CRIT], [10, OK], [15, CRIT], ...Array.from({ length: 26 }, (_, i) => [20 + i * 5, CRIT])]), [[y, 'pressure-critical'], [130, 'pressure-critical']]);
  });
  test('오락가락: 5분마다 주의 ↔ 정상 6시간 → 1통(되풀이·가짜 풀림 없음)', () => {
    assert.deepEqual(replay(every5(72, (i) => (i % 2 ? OK : WARN))), [[50, 'pressure-flap']]);
    assert.equal(replay(every5(72, (i) => (i % 2 ? WARN : OK))).length, 1);
    // 15분 주의 · 15분 정상 되풀이도 1통뿐
    assert.deepEqual(replay(every5(72, (i) => (i % 6 < 3 ? WARN : OK))), [[10, 'pressure-warn']]);
    // 1시간에 한두 번 튀는 것은 0통
    assert.deepEqual(replay(every5(72, (i) => (i % 6 === 0 ? WARN : OK))), []);
  });
  test('읽기 실패(null)는 상태 유지', () => {
    assert.deepEqual(replay([[0, CRIT], [5, null], [10, CRIT]]), [[0, 'pressure-critical']]);
  });
  test('옛 기준으로 쌓인 상태는 버린다 — 배포 직후 "풀림" 문자가 안 감', () => {
    for (const old of [{ since: 1, alerted: true, sent: { warn: 5 }, calmSince: null }, { rule: 2, since: 1, alerted: 'warn', calmSince: null }]) assert.deepEqual(replay([[0, OK], [60, OK]], old), []);
  });
  test('실제 기록: Air(12-11~) 0통 · 15일 전체 9통 + 풀림 2통', () => {
    const { rows } = JSON.parse(readFileSync(new URL('./fixtures/mem-swap-history.json', import.meta.url), 'utf8'));
    const steps = rows.map(([at, sw]) => [Date.parse(at) / MIN, SW(sw)]);
    const air = steps.filter((_, i) => rows[i][0] >= '2026-12-11');
    assert.ok(air.length >= 30); assert.deepEqual(replay(air), []);
    const n = {}; for (const [, k] of replay(steps)) n[k] = (n[k] || 0) + 1;
    assert.deepEqual(n, { 'swap-start': 2, 'swap-more': 7, recover: 2 });
  });
});

describe('decideReadAlert', () => {
  const run = (steps) => { let st; return steps.flatMap(([t, mem]) => { const r = decideReadAlert(st, mem, t * MIN); st = r.state; return r.kind ? [[t, r.kind]] : []; }); };
  const at = (min) => new Date(min * MIN).toISOString();
  test('30분 → 1통 · 이어지면 12시간마다 · 10분 이어서 읽히면 1통 · 다음 실패는 다시 알림', () => {
    for (const bad of [null, M({ pressure: null }), M({ swap_used_gb: null }), M({ at: at(-60) })]) {
      const steps = [...every5(288, () => bad), [1440, OK], [1445, OK], [1450, OK], ...Array.from({ length: 7 }, (_, i) => [1455 + i * 5, bad])];
      assert.deepEqual(run(steps), [[30, 'read-fail'], [750, 'read-fail'], [1450, 'read-recover'], [1485, 'read-fail']]);
    }
  });
  test('읽혔다 안 읽혔다 하면 절반 이상 못 읽을 때 1통 · 되풀이·가짜 "다시 읽힘" 없음', () => {
    assert.deepEqual(run(every5(72, (i) => (i % 6 === 5 ? OK : null))).map(([, k]) => k), ['read-fail']);   // 25분 실패 · 5분 성공
    assert.deepEqual(run(every5(72, (i) => (i % 2 ? OK : null))).map(([, k]) => k), ['read-fail']);          // 번갈아
    assert.deepEqual(run(every5(72, (i) => (i % 4 === 0 ? null : OK))), []);                                  // 가끔 한 번은 0통
  });
  test('시작 시각이 미래로 남아 있어도(시계가 돌아옴) 30분 뒤 알림', () => {
    let st = { since: 525_600 * MIN, hist: [] }; const got = [];
    for (const [t] of every5(12, () => null)) { const d = decideReadAlert(st, null, t * MIN); st = d.state; if (d.kind) got.push(t); }
    assert.deepEqual(got, [30]);
  });
});

// 문구 8종 전문 고정 — 받는 사람이 휴대폰에서 이것만 본다. 바꾸면 여기도 같이 바꾼다.
const NOW_MS = Date.parse('2026-12-12T15:00:00Z');
const ago = (min) => NOW_MS - min * MIN;
const RUNNING = { hubs: [{ hub: 'm0', id: 'M0-1212-J' }, { hub: 'm2', id: 'M2-1212-J' }], sim: true };
const RUN_LINE = '지금 도는 것: 허브 2개(m0 M0-1212-J, m2 M2-1212-J) · 설계심 켜짐';
const MESSAGES = {
  'swap-start': [M({ used_gb: 11.2, swap_used_gb: 0.6 }), { from: { gb: 0, at: ago(15) } }, [
    'Air 가 메모리가 잠깐 모자라 디스크를 조금 빌려 썼어요 — 급하지 않아요',
    '숫자: 스왑(디스크를 빌려 쓴 양) 0GB → 0.6GB · 15분 사이 · 메모리 부족 신호 없음 · 실제 사용 11.2/16GB',
    '급한 정도: 지켜보면 됨 — 아직 조금이에요. 4GB 더 늘면 다시 알려 드려요',
    RUN_LINE,
    '할 일: 아무것도 안 해도 돼요. 미리 줄이려면 이 봇에 답장하거나 오케 창에 "Air 새 일감 잠시 멈춰"',
  ]],
  'swap-more': [M({ used_gb: 12.8, swap_used_gb: 4.9 }), { from: { gb: 0.6, at: ago(40) } }, [
    'Air 가 디스크를 빌려 쓰는 양이 크게 늘었어요',
    '숫자: 스왑(디스크를 빌려 쓴 양) 0.6GB → 4.9GB · 40분 사이 · 메모리 부족 신호 없음 · 실제 사용 12.8/16GB',
    '급한 정도: 곧 느려짐 — 일이 더 들어오면 멈칫거릴 수 있어요. 또 4GB 늘면 다시 알려 드려요',
    RUN_LINE,
    '할 일: 이 봇에 답장하거나 오케 창에 "Air 새 일감 잠시 멈춰"',
  ]],
  'pressure-warn': [M({ used_gb: 13.1, pressure: 'warn' }), { from: { gb: 0, at: ago(15) }, pressureSince: ago(10) }, [
    'Air 메모리가 모자라기 시작했어요 — 곧 느려질 수 있어요',
    '숫자: 메모리 부족 신호: 주의(3단계 중 2) 10분째 · 스왑(디스크를 빌려 쓴 양) 0GB · 실제 사용 13.1/16GB',
    '급한 정도: 곧 느려짐 — 더 나빠지면 바로 다시 알려 드려요',
    RUN_LINE,
    '할 일: 이 봇에 답장하거나 오케 창에 "Air 새 일감 잠시 멈춰"',
  ]],
  'pressure-critical': [M({ used_gb: 14.9, swap_used_gb: 3.2, pressure: 'critical' }), { from: { gb: 0.6, at: ago(20) } }, [
    'Air 메모리가 거의 바닥났어요 — 허브나 설계심이 멈추거나 꺼질 수 있어요',
    '숫자: 메모리 부족 신호: 위험(3단계 중 3) · 스왑(디스크를 빌려 쓴 양) 0.6GB → 3.2GB · 20분 사이 · 실제 사용 14.9/16GB',
    '급한 정도: 지금 조치 — 그냥 두면 하던 일이 끊길 수 있어요',
    RUN_LINE,
    '할 일: 이 봇에 답장하거나 오케 창에 "Air 허브 하나 멈춰"',
  ]],
  'pressure-flap': [M({ used_gb: 12.4, pressure: 'warn' }), { from: { gb: 0, at: ago(5) }, flap: { n: 12, bad: 6, spanMs: 55 * MIN } }, [
    'Air 메모리가 모자랐다 괜찮았다를 되풀이하고 있어요',
    '숫자: 최근 55분 중 절반쯤 메모리가 모자랐어요(12번 확인 중 6번) · 지금 메모리 부족 신호: 주의(3단계 중 2) · 스왑(디스크를 빌려 쓴 양) 0GB · 실제 사용 12.4/16GB',
    '급한 정도: 지켜보면 됨 — 일이 더 들어오면 느려질 수 있어요',
    RUN_LINE,
    '할 일: 아무것도 안 해도 돼요. 미리 줄이려면 이 봇에 답장하거나 오케 창에 "Air 새 일감 잠시 멈춰"',
  ]],
  recover: [M({ used_gb: 6.9, swap_used_gb: 0.3 }), { high: 4.9, openedAt: ago(190) }, [
    'Air 메모리가 다시 넉넉해졌어요',
    '숫자: 스왑(디스크를 빌려 쓴 양) 최고 4.9GB → 0.3GB · 메모리 부족 신호 없음 · 실제 사용 6.9/16GB · 시작부터 3시간 걸림',
    '급한 정도: 끝난 일 — 지켜볼 것 없음',
    RUN_LINE,
    '할 일: 없음. 일감을 멈춰 뒀다면 이 봇에 답장하거나 오케 창에 "Air 일감 다시 시작"',
  ]],
  'read-fail': [M({ pressure: null }), { since: ago(30), missing: ['압박'], last: { at: ago(35), swap_used_gb: 0, pressure: 'normal', used_gb: 6.9, total_gb: 16 } }, [
    'Air 경보 장치가 메모리를 못 읽고 있어요 — 위험해도 문자가 안 갈 수 있어요',
    '숫자: 30분째 확인 못 하는 값: 메모리 부족 신호 · 마지막 확인(12-12 21:25 WIB)에는 정상',
    '급한 정도: 지금 조치 — 메모리가 위험한지 알 수 없는 상태예요. 다시 읽히면 알려 드려요',
    RUN_LINE,
    '할 일: 이 봇에 답장하거나 오케 창에 "Air 메모리 경보가 값을 못 읽어, 고쳐줘"',
  ]],
  'read-recover': [M({ used_gb: 7.1 }), { since: ago(45) }, [
    'Air 경보 장치가 메모리를 다시 읽기 시작했어요 — 위험하면 다시 문자가 가요',
    '숫자: 45분 동안 못 읽었음 · 지금 스왑(디스크를 빌려 쓴 양) 0GB · 메모리 부족 신호 없음 · 실제 사용 7.1/16GB',
    '급한 정도: 끝난 일 — 지금 메모리는 정상',
    RUN_LINE,
    '할 일: 아무것도 안 해도 돼요',
  ]],
};
const opts = (info) => ({ device: 'Air', running: RUNNING, info, nowMs: NOW_MS });

describe('문자 문구', () => {
  for (const [kind, [mem, info, want]] of Object.entries(MESSAGES)) {
    test(`${kind} 전문`, () => assert.equal(memMessage(kind, mem, opts(info)), want.join('\n')));
  }
  test('이미 많이 빌려 쓴 채로 처음 잡히면 급한 정도가 올라간다', () => {
    assert.match(memMessage('swap-start', SW(17.6), opts({ from: { gb: 14.9, at: ago(60) } })), /14\.9GB → 17\.6GB · 60분 사이[\s\S]*급한 정도: 곧 느려짐/);
  });
  test('값·상태가 하나도 없어도 문자는 만들어진다', () => {
    const t = memMessage('read-fail', null, { device: 'Air', running: undefined, info: { since: ago(30), missing: ['메모리 값 전부'], last: null }, nowMs: NOW_MS });
    assert.match(t, /30분째 확인 못 하는 값: 메모리 값 전부 · 이전에 확인한 값 없음/); assert.match(t, /허브 확인 안 됨 · 설계심 확인 안 됨/);
    assert.equal(runningText({ hubs: [], sim: false }), '허브 없음 · 설계심 꺼짐');
  });
  test('launchd 환경(LANG·LC_* 없음)에서도 8종 모두 한글이 안 깨짐', () => {
    const url = new URL('../watch/mem-watch.mjs', import.meta.url).href;
    const jobs = Object.entries(MESSAGES).map(([k, [mem, info]]) => [k, mem, opts(info)]);
    const code = `import { memMessage } from ${JSON.stringify(url)}; process.stdout.write(${JSON.stringify(jobs)}.map((a) => memMessage(...a)).join('\\n\\n'));`;
    const r = spawnSync(process.execPath, ['--input-type=module', '-e', code], { env: { PATH: '/usr/bin:/bin' } });
    assert.equal(r.status, 0, String(r.stderr));
    assert.ok(r.stdout.equals(Buffer.from(Object.values(MESSAGES).map((m) => m[2].join('\n')).join('\n\n'), 'utf8')));
  });
});

describe('checkLocalMemory (텔레그램 안 감 — 보내기 주입)', () => {
  before(() => mock.method(console, 'log', () => {})); after(() => mock.restoreAll()); // 5분마다 찍는 로그 줄은 시험 출력에서 뺀다
  const setup = () => {
    const stateFile = join(mkdtempSync(join(tmpdir(), 'memw-')), 's.json'); const sent = [];
    let t = Date.parse('2026-12-12T00:00:00Z');
    const tick = (mem, o = {}) => { t += 5 * MIN; return checkLocalMemory({ device: 'Air', mem: mem && { at: new Date(t).toISOString(), ...mem }, stateFile, now: new Date(t), running: { hubs: [], sim: true }, send: async (m) => { sent.push(m); return 'sent'; }, ...o }); };
    const many = async (n, mem) => { for (let i = 0; i < n; i++) await tick(mem); };
    return { tick, many, sent, stateFile };
  };
  test('정상(캐시 포함 15.9GB) 0통 → 압박 주의 1통 → 이어짐 추가 없음 → 풀림 1통', async () => {
    const { many, sent } = setup();
    await many(6, M({ used_with_cache_gb: 15.9 })); assert.equal(sent.length, 0);
    await many(24, WARN); assert.equal(sent.length, 1); assert.match(sent[0], /신호: 주의.* 10분째/);
    await many(12, OK); assert.equal(sent.length, 2); assert.match(sent[1], /다시 넉넉해졌어요/);
  });
  test('스왑 시작 → 더 커짐, 앞 문자와 이어지는 숫자', async () => {
    const { many, sent } = setup();
    await many(1, OK); await many(12, SW(0.6)); await many(3, SW(4.9));
    assert.equal(sent.length, 2);
    assert.match(sent[0], /0GB → 0\.6GB · 15분 사이/); assert.match(sent[1], /0\.6GB → 4\.9GB · 5분 사이/);
  });
  test('읽기 실패 8시간 → 1통 · 다시 읽힘 1통 (상태는 파일로만 이어짐)', async () => {
    const { many, sent } = setup();
    await many(1, OK); await many(100, M({ pressure: null }));
    assert.equal(sent.length, 1); assert.match(sent[0], /^Air 경보 장치가 메모리를 못 읽고/);
    await many(3, OK); assert.equal(sent.length, 2); assert.match(sent[1], /다시 읽기 시작/);
  });
  test('압박을 못 읽는 동안에도 스왑 경보는 나간다', async () => {
    const { many, sent } = setup();
    await many(12, M({ pressure: null, swap_used_gb: 6 }));
    assert.deepEqual(sent.map((m) => /못 읽고 있어요/.test(m)), [false, true]);
  });
  test('낡은 값(10분+)은 정상이라고 적혀 있어도 읽기 실패', async () => {
    const { many, sent } = setup();
    await many(8, M({ at: '2026-12-11T23:00:00Z' }));
    assert.equal(sent.length, 1); assert.match(sent[0], /못 읽고 있어요[\s\S]*분 전 것/);
  });
  test('발송 실패면 다음에 다시 시도 · dry-run 은 안 보내고 상태도 안 씀', async () => {
    const { tick, sent, stateFile } = setup();
    assert.deepEqual(await tick(CRIT, { dryRun: true }), [{ kind: 'pressure-critical', push: 'dry-run' }]); assert.equal(existsSync(stateFile), false);
    assert.deepEqual(await tick(CRIT, { send: async () => 'failed' }), [{ kind: 'pressure-critical', push: 'failed' }]);
    assert.deepEqual(await tick(CRIT), [{ kind: 'pressure-critical', push: 'sent' }]); assert.equal(sent.length, 1);
    assert.deepEqual(await tick(CRIT), []);
    assert.equal(JSON.parse(readFileSync(stateFile, 'utf8')).told, 'critical');
  });
  const failingDir = () => { const x = setup(); const dir = dirname(x.stateFile); chmodSync(dir, 0o555); return { ...x, unlock: () => chmodSync(dir, 0o755) }; };
  test('저장 못 함(쓰기 금지): 위험은 매번 나가고 반복 안내가 붙는다 · 저장되면 1통으로 돌아옴', async () => {
    const { many, sent, unlock } = failingDir();
    await many(3, CRIT); assert.equal(sent.length, 3);
    for (const t of sent) { assert.match(t, /거의 바닥났어요/); assert.ok(t.endsWith(UNSAVED_NOTE)); }
    unlock(); await many(5, CRIT); assert.equal(sent.length, 4); assert.ok(!sent[3].includes(UNSAVED_NOTE));
  });
  test('저장 못 함: 주의·스왑은 이어진 시간을 못 재므로 매시 첫 확인에 1통씩(5분마다는 아님) · 정상이면 0통', async () => {
    for (const [mem, want] of [[WARN, 3], [SW(1.1), 3], [OK, 0]]) {
      const { many, sent, unlock } = failingDir();
      await many(36, mem); unlock(); assert.ok(Math.abs(sent.length - want) <= 1 && (want || !sent.length), `${sent.length}통`);
    }
  });
  test('상태 파일만 읽기 전용이면 바꿔치기로 저장된다 → 1통', async () => {
    const { many, sent, stateFile } = setup();
    writeFileSync(stateFile, '{}'); chmodSync(stateFile, 0o444);
    await many(4, CRIT); assert.equal(sent.length, 1);
  });
  test('상태 내용이 깨져도(hist 가 null·숫자 · 배열 · 잘림) 첫 측정에 1통 · 스스로 낫는다', async () => {
    for (const bad of ['{"rule":3,"hist":null}', '{"rule":3,"hist":7}', '{"rule":3,"sent":null}', '{"rule":3,"hist":[null]}', '{"rule":3,"read":{"hist":null}}', '{"rule":3,"unsent":5}', '[]', '3', 'null', '', '{"rule":3,"hi']) {
      const { many, sent, stateFile } = setup();
      writeFileSync(stateFile, bad); await many(4, CRIT);
      assert.equal(sent.length, 1, bad); assert.ok(Array.isArray(JSON.parse(readFileSync(stateFile, 'utf8')).hist));
    }
  });
  test('발송이 막힌 동안 지나간 위험은 늦게라도 1통 · 막힌 동안 all.json 용 기록에 실패가 보인다', async () => {
    const { many, tick, sent, stateFile } = setup();
    for (let i = 0; i < 3; i++) await tick(CRIT, { send: async () => 'failed' });
    await tick(OK, { send: async () => 'failed' });
    const u = JSON.parse(readFileSync(stateFile, 'utf8')).unsent;
    assert.equal(u.kind, 'pressure-critical'); assert.equal(u.result, 'failed'); assert.equal(u.at - u.since, 10 * MIN);
    await many(5, OK); assert.equal(sent.length, 1);
    assert.match(sent[0], /^늦게 도착한 문자예요 — 12-12 07:15 WIB 에 보내려다 실패했어요\. 지금은 메모리 부족 신호 없음\nAir 메모리가 거의 바닥났어요/);
    assert.equal(JSON.parse(readFileSync(stateFile, 'utf8')).unsent, null);
  });
});

describe('readRunning', () => {
  test('러너 기록·설계심 state 에서 읽고, 없거나 낡으면 모름', () => {
    const home = mkdtempSync(join(tmpdir(), 'memr-')); const now = new Date('2026-12-12T10:00:00Z');
    assert.deepEqual(readRunning({ home, now }), { hubs: null, sim: null });
    for (const d of ['status-wt', 'sim-always-on']) mkdirSync(join(home, '.hub-runner', d), { recursive: true });
    const all = (at) => writeFileSync(join(home, '.hub-runner/status-wt/all.json'), JSON.stringify({ at, hubs: { m0: { current: 'X' }, m1: { current: null } } }));
    writeFileSync(join(home, '.hub-runner/sim-always-on/state.json'), JSON.stringify({ live: { slot: 'A' } }));
    all('2026-12-12T09:59:00Z'); assert.deepEqual(readRunning({ home, now }), { hubs: [{ hub: 'm0', id: 'X' }], sim: true });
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
