// M0-1213-A: 경보 장치가 멈추면 iMac 이 알린다 · 답 없는 서버에 git fetch 가 매달리지 않는다. 문자는 전부 가짜 발송 함수.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, utimesSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, describe, mock, test } from 'node:test';
import { readAlertBeat } from '../lib/alert-beat.mjs';
import { checkAlertWatch, checkLocalMemory } from '../peer-watch.mjs';
import { UNSAVED_NOTE } from '../watch/mem-watch.mjs';

const MIN = 60_000;
const T0 = Date.parse('2026-12-13T00:00:00Z');
const iso = (ms) => new Date(ms).toISOString();
const MEM = { total_gb: 16, used_gb: 6.3, swap_used_gb: 1.1, pressure: 'normal' };

describe('checkAlertWatch (iMac)', () => {
  before(() => mock.method(console, 'log', () => {})); after(() => mock.restoreAll());
  const setup = () => {
    const stateFile = join(mkdtempSync(join(tmpdir(), 'aw-')), 's', 'x.json'); const sent = [];
    let t = T0;
    /** beatAge·failAge = 분 · runnerAge = 러너 보고가 낡은 정도(분) */
    const tick = ({ beatAge = 3, failAge = null, runnerAge = 1, ...o } = {}) => {
      t += 5 * MIN; const allMs = t - runnerAge * MIN;
      const all = { at: iso(allMs), mem: MEM, hubs: { m0: { current: 'M0-1213-A' }, m1: { current: null } },
        alert_watch: { at: beatAge == null ? null : iso(allMs - beatAge * MIN), send_fail: failAge == null ? null : { since: iso(allMs - failAge * MIN), result: 'failed', kind: 'pressure-critical' } } };
      return checkAlertWatch({ device: 'Air', now: new Date(t), all, stateFile, send: async (m) => { sent.push(m); return 'sent'; }, ...o });
    };
    return { tick, sent, stateFile };
  };
  test('정상 24시간 0통 · 29분까지는 0통', async () => {
    const { tick, sent } = setup();
    for (let i = 0; i < 288; i++) await tick({ beatAge: i % 6 }); await tick({ beatAge: 29 });
    assert.deepEqual(sent, []);
  });
  test('30분 넘게 낡으면 1통 · 이어지면 12시간마다 · 다시 돌면 1통', async () => {
    const { tick, sent } = setup();
    for (let i = 0; i < 60; i++) await tick({ beatAge: 31 + i * 5 });
    assert.equal(sent.length, 1);
    assert.equal(sent[0], [
      'Air 메모리 경보 장치가 멈췄거나 기록을 못 남기고 있어요 — Air 가 위험해져도 문자가 안 갈 수 있어요',
      '숫자: 31분째 확인 기록 없음(원래 5분마다) · 마지막 확인 12-13 06:33 WIB · 지금 Air 에서 잰 값: 메모리 부족 신호 없음 · 스왑(디스크를 빌려 쓴 양) 1.1GB',
      '급한 정도: 지금 조치 — 일은 계속 돌지만 위험을 알려 줄 장치가 없어요. 다시 돌면 알려 드려요',
      '지금 도는 것: 허브 1개(m0 M0-1213-A) · 설계심 확인 안 됨',
      '할 일: 이 봇에 답장하거나 오케 창에 "Air 메모리 경보 장치가 멈췄어, 다시 켜줘"',
    ].join('\n'));
    for (let i = 60; i < 150; i++) await tick({ beatAge: 31 + i * 5 });
    assert.equal(sent.length, 2);
    await tick(); await tick(); assert.equal(sent.length, 3); assert.match(sent[2], /^Air 메모리 경보 장치가 다시 정상이에요/);
  });
  test('기록이 아예 없거나 미래 시각이어도 알림', async () => {
    for (const beatAge of [null, -525_600]) { const { tick, sent } = setup(); await tick({ beatAge }); assert.equal(sent.length, 1); }
  });
  test('Air 문자 발송이 10분 넘게 실패하면 iMac 이 대신 1통 · 한 번 삐끗한 것은 0통', async () => {
    const { tick, sent } = setup();
    await tick({ failAge: 4 }); assert.equal(sent.length, 0);
    await tick({ failAge: 12 }); await tick({ failAge: 17 }); assert.equal(sent.length, 1);
    assert.match(sent[0], /^Air 가 경보 문자를 보내려다 계속 실패[\s\S]*12분째 실패\(텔레그램에 연결이 안 되거나 거절됨\) · 못 보낸 문자: 메모리가 거의 바닥/);
    await tick(); assert.equal(sent.length, 2);
  });
  test('러너 보고 자체가 낡았거나(다른 경보 담당) 옛 러너면 판단하지 않음', async () => {
    const { tick, sent } = setup();
    await tick({ beatAge: 300, runnerAge: 31 });
    await tick({ all: { at: iso(T0 + 10 * MIN), mem: MEM } }); await tick({ all: {} }); await tick({ all: null });
    assert.deepEqual(sent, []);
  });
  test('발송 실패면 다음에 다시 · dry-run 은 안 보냄 · 상태를 못 저장해도 보냄', async () => {
    const { tick, sent, stateFile } = setup();
    assert.deepEqual(await tick({ beatAge: 40, dryRun: true }), { kind: 'watch-stopped', push: 'dry-run' });
    assert.equal((await tick({ beatAge: 40, send: async () => 'failed' })).push, 'failed');
    chmodSync(dirname(stateFile), 0o555);
    await tick({ beatAge: 40 }); chmodSync(dirname(stateFile), 0o755);
    assert.equal(sent.length, 1); assert.ok(sent[0].endsWith(UNSAVED_NOTE));
  });
});

describe('readAlertBeat (러너가 all.json 에 싣는 값)', () => {
  before(() => mock.method(console, 'log', () => {})); after(() => mock.restoreAll());
  test('수정 시각 · 발송 실패 · 파일 없음/깨짐에도 예외 없음 · 문자 내용은 싣지 않음', async () => {
    const home = mkdtempSync(join(tmpdir(), 'ab-'));
    assert.deepEqual(readAlertBeat(home), { at: null, send_fail: null });
    const f = join(home, '.peer-watch', 'mem-alert.json');
    const now = new Date();
    const tick = (push) => checkLocalMemory({ device: 'Air', now, mem: { ...MEM, at: now.toISOString(), pressure: 'critical' }, stateFile: f, running: {}, send: async () => push });
    await tick('no-config');
    const b = readAlertBeat(home);
    assert.ok(Math.abs(Date.parse(b.at) - Date.now()) < MIN);
    assert.deepEqual(b.send_fail, { since: now.toISOString(), result: 'no-config', kind: 'pressure-critical' });
    await tick('sent'); assert.equal(readAlertBeat(home).send_fail, null);
    // 아무 일 없는 확인도 시각을 갱신한다
    utimesSync(f, new Date(T0), new Date(T0));
    await checkLocalMemory({ device: 'Air', mem: { ...MEM, swap_used_gb: 0, at: new Date().toISOString() }, stateFile: f, running: {}, send: async () => 'sent' });
    assert.ok(Date.now() - Date.parse(readAlertBeat(home).at) < MIN);
    writeFileSync(f, '{"unsent":{"since":"x"}}'); assert.equal(readAlertBeat(home).send_fail, null);
    writeFileSync(f, '{'); assert.ok(readAlertBeat(home).at);
  });
});

// iMac 이 실제로 치는 명령 그대로: 가짜 gh(PATH) + fetch 가로채기 + 임시 HOME
test('peer-watch --target air: 러너 보고는 정상인데 경보 장치가 40분째 멈춤 → 문자 1통 · 다음 실행 0통 · 이슈 안 만듦', () => {
  const root = mkdtempSync(join(tmpdir(), 'awcli-')); const home = join(root, 'home'); mkdirSync(join(home, '.peer-watch'), { recursive: true });
  writeFileSync(join(home, '.peer-watch/telegram.env'), 'TELEGRAM_BOT_TOKEN=fake-bot-token-for-unit-test\nTELEGRAM_CHAT_ID=900000001\n');
  const at = iso(Date.now() - MIN);
  writeFileSync(join(root, 'all.json'), JSON.stringify({ at, mem: MEM, hubs: {}, alert_watch: { at: iso(Date.now() - 41 * MIN), send_fail: null } }));
  writeFileSync(join(root, 'gh'), `#!/bin/sh\necho "$*" >> '${root}/gh.log'\ncase "$*" in *contents/all.json*) cat '${root}/all.json' ;; "api "*) echo '${at}' ;; "issue list"*) echo '[]' ;; *) exit 1 ;; esac\n`);
  chmodSync(join(root, 'gh'), 0o755);
  writeFileSync(join(root, 'fetch.mjs'), `import { appendFileSync } from 'node:fs'; globalThis.fetch = async (u, o) => { appendFileSync('${root}/sent', JSON.parse(o.body).text.split('\\n')[0] + '\\n'); return { ok: true, json: async () => ({}) }; };`);
  for (let i = 0; i < 2; i++) {
    const r = spawnSync(process.execPath, ['--import', join(root, 'fetch.mjs'), new URL('../peer-watch.mjs', import.meta.url).pathname, '--target', 'air'], { encoding: 'utf8', env: { PATH: `${root}:/usr/bin:/bin`, HOME: home } });
    assert.equal(r.status, 0, r.stderr); assert.ok(!(r.stdout + r.stderr).includes('fake-bot-token'));
  }
  assert.equal(readFileSync(join(root, 'sent'), 'utf8'), 'Air 메모리 경보 장치가 멈췄거나 기록을 못 남기고 있어요 — Air 가 위험해져도 문자가 안 갈 수 있어요\n');
  assert.ok(!readFileSync(join(root, 'gh.log'), 'utf8').includes('issue create'));
});

describe('답 없는 서버', () => {
  test('설치 스크립트가 넣는 설정 그대로 git fetch 가 30초 안에 끝난다', async () => {
    const script = readFileSync(new URL('../peer-watch-install.sh', import.meta.url), 'utf8');
    const conf = [...script.matchAll(/^git -C "\$CLONE" config (http\.\S+) (\S+)$/gm)].map((m) => [m[1], m[2]]);
    assert.deepEqual(conf, [['http.lowSpeedLimit', '1'], ['http.lowSpeedTime', '20']]);
    assert.ok(script.indexOf('http.lowSpeedTime') < script.indexOf('" fetch '), '첫 fetch 보다 먼저');
    const dir = mkdtempSync(join(tmpdir(), 'lowspeed-')); mkdirSync(join(dir, 'r'));
    const git = (...a) => assert.equal(spawnSync('git', ['-C', join(dir, 'r'), ...a]).status, 0);
    const socks = []; const srv = createServer((s) => { socks.push(s); s.on('error', () => {}); });
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    git('init', '-q'); git('remote', 'add', 'origin', `http://127.0.0.1:${srv.address().port}/x.git`);
    for (const [k, v] of conf) git('config', k, v);
    const t = Date.now();
    const code = await new Promise((r) => { const p = spawn('git', ['-C', join(dir, 'r'), 'fetch', '-q', '--depth=1', 'origin', 'main'], { stdio: 'ignore', env: { PATH: process.env.PATH, HOME: dir, GIT_TERMINAL_PROMPT: '0' } }); const k = setTimeout(() => p.kill('SIGKILL'), 40_000); p.on('exit', (c) => { clearTimeout(k); r(c); }); });
    const sec = (Date.now() - t) / 1000; socks.forEach((s) => s.destroy()); srv.close();
    assert.ok(code > 0 && sec < 30, `종료 ${code} · ${sec}초`);
    console.log(`# 답 없는 서버 fetch: ${sec.toFixed(1)}초 · 종료 ${code}`);
  });
});
