// M2-1211-F: 설계심 상시(Air) — 판단 로직 + 컨트롤러 셸 통합(가짜 슬롯).
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
import { decide, commit, healthOk, shaKey, busyHubs, statusLine, nextLine, RECOVER_MAX, RECOVER_RETRY_MS } from '../sim-always-on-decide.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT = path.resolve(HERE, '..', 'sim-always-on.sh');
const NOW = Date.parse('2026-12-11T20:00:00Z');
const R1 = { relay: 'a'.repeat(40), storeport: 'b'.repeat(40), fork: 'c'.repeat(40) };
const R2 = { ...R1, relay: 'd'.repeat(40), fork: 'e'.repeat(40) };
const K1 = shaKey(R1), K2 = shaKey(R2);
const LIVE_A = { live: { slot: 'A', key: K1, remote: R1 } };
const IDLE = { hubs: { m0: { current: null }, m1: { current: null } } };
const base = { state: LIVE_A, remote: R2, liveAlive: true, runnerState: IDLE, lastRequestMs: null, memFreePct: 80, nowMs: NOW };

describe('decide — 슬롯 전환 판단', () => {
  it('새 sha + 한가함 → 대기 슬롯 B 로 deploy', () => {
    const d = decide(base);
    assert.equal(d.action, 'deploy'); assert.equal(d.target_slot, 'B'); assert.equal(d.target_key, K2);
  });
  it('live 가 B 면 대기 슬롯은 A', () => {
    assert.equal(decide({ ...base, state: { live: { slot: 'B', key: K1 } } }).target_slot, 'A');
  });
  it('같은 sha → none(up-to-date)', () => {
    assert.equal(decide({ ...base, remote: R1 }).action, 'none');
  });
  it('원격 sha 조회 실패 → none', () => {
    assert.equal(decide({ ...base, remote: { relay: '', storeport: '', fork: '' } }).reason, 'remote-sha-unknown');
  });
  it('같은 sha 로 이미 실패 → 재시도 안 함 · --deploy-now 는 재시도', () => {
    const st = { ...LIVE_A, failed: { key: K2 } };
    assert.equal(decide({ ...base, state: st }).action, 'none');
    assert.equal(decide({ ...base, state: st, force: true }).action, 'deploy');
  });
});

describe('decide — 보류 규칙', () => {
  it('허브 진행 중 → hold(hub-busy)', () => {
    const d = decide({ ...base, runnerState: { hubs: { m1: { current: 'M1-1211-H' }, m2: { current: null } } } });
    assert.equal(d.action, 'hold'); assert.match(d.reason, /^hub-busy:m1:M1-1211-H/);
  });
  it('최근 10분 안 설계심 요청 → hold(recent-request)', () => {
    const d = decide({ ...base, lastRequestMs: NOW - 3 * 60 * 1000 });
    assert.equal(d.action, 'hold'); assert.match(d.reason, /^recent-request:180s/);
  });
  it('10분 지난 요청 → deploy', () => {
    assert.equal(decide({ ...base, lastRequestMs: NOW - 11 * 60 * 1000 }).action, 'deploy');
  });
  it('메모리 여유 25% 미만 → hold', () => {
    assert.match(decide({ ...base, memFreePct: 20 }).reason, /^mem-free-20%/);
  });
  it('러너 state 없음(null) → 바쁨 아님', () => {
    assert.equal(decide({ ...base, runnerState: null }).action, 'deploy');
  });
  it('--deploy-now 는 보류 무시', () => {
    assert.equal(decide({ ...base, force: true, runnerState: { hubs: { m1: { current: 'X' } } } }).action, 'deploy');
  });
});

describe('decide — 복구', () => {
  it('live 없음 → 슬롯 A 로 recover (허브 바쁨이어도)', () => {
    const d = decide({ ...base, state: {}, runnerState: { hubs: { m1: { current: 'X' } } } });
    assert.equal(d.action, 'recover'); assert.equal(d.target_slot, 'A');
  });
  it('live B 가 죽음(연속 3회) → 같은 슬롯 B 로 recover · 최근 요청 있어도 · 마지막 성공 sha 로', () => {
    const d = decide({ ...base, state: { live: { slot: 'B', key: K1, remote: R1 }, live_down_streak: 2 }, liveAlive: false, lastRequestMs: NOW });
    assert.equal(d.action, 'recover'); assert.equal(d.target_slot, 'B'); assert.equal(d.target_key, K1);
    assert.deepEqual(d.target_remote, R1);
  });
  it('원격 조회 실패여도 live key 로 recover', () => {
    const d = decide({ ...base, state: { ...LIVE_A, live_down_streak: 2 }, liveAlive: false, remote: {} });
    assert.equal(d.action, 'recover'); assert.equal(d.target_key, K1);
  });
  it('메모리 10% 미만이면 복구도 보류', () => {
    assert.equal(decide({ ...base, state: {}, memFreePct: 5 }).action, 'hold');
  });
});

describe('B2 · 복구 = 마지막 성공 sha · 무한 재시도 없음 · 연속 3회 판정', () => {
  it('헬스 실패 1·2회째는 none(live-unhealthy) · 3회째 recover', () => {
    const d1 = decide({ ...base, liveAlive: false });
    assert.equal(d1.action, 'none'); assert.equal(d1.reason, 'live-unhealthy:1/3'); assert.equal(d1.down_streak, 1);
    const d2 = decide({ ...base, state: { ...LIVE_A, live_down_streak: 1 }, liveAlive: false });
    assert.equal(d2.action, 'none'); assert.equal(d2.down_streak, 2);
    const d3 = decide({ ...base, state: { ...LIVE_A, live_down_streak: 2 }, liveAlive: false });
    assert.equal(d3.action, 'recover'); assert.equal(d3.down_streak, 3);
  });
  it('헬스 회복되면 down_streak 0', () => {
    assert.equal(decide({ ...base, state: { ...LIVE_A, live_down_streak: 2 }, remote: R1 }).down_streak, 0);
  });
  it('새 sha(K2) 배포 실패 뒤 live 가 죽음 → 실패한 K2 가 아니라 K1(relay·storeport·fork 고정)로 recover', () => {
    const st = { ...LIVE_A, failed: { key: K2 }, live_down_streak: 2 };
    const d = decide({ ...base, state: st, liveAlive: false });
    assert.equal(d.action, 'recover'); assert.equal(d.target_key, K1); assert.deepEqual(d.target_remote, R1);
  });
  it(`마지막 성공 sha 복구가 ${RECOVER_MAX}회 실패 → 원격 새 sha 가 실패 기록 없으면 그것으로`, () => {
    const st = { ...LIVE_A, recover_failed: { key: K1, count: RECOVER_MAX }, live_down_streak: 5 };
    const d = decide({ ...base, state: st, liveAlive: false });
    assert.equal(d.action, 'recover'); assert.equal(d.target_key, K2);
  });
  it('마지막 성공 sha 복구도 · 새 sha 도 실패 기록 → none(recover-gave-up) · --deploy-now 는 재시도', () => {
    const st = { ...LIVE_A, recover_failed: { key: K1, count: RECOVER_MAX }, failed: { key: K2 }, live_down_streak: 5 };
    const d = decide({ ...base, state: st, liveAlive: false });
    assert.equal(d.action, 'none'); assert.match(d.reason, /^recover-gave-up:/);
    assert.equal(decide({ ...base, state: st, liveAlive: false, force: true }).target_key, K1);
  });
  it('첫 설치 실패(live 없음) 같은 sha → none(failed-before) · 새 sha 면 재시도 · --deploy-now 재시도', () => {
    const st = { failed: { key: K1 } };
    assert.equal(decide({ ...base, state: st, remote: R1 }).reason, `failed-before:${K1}`);
    assert.equal(decide({ ...base, state: st, remote: R2 }).action, 'recover');
    assert.equal(decide({ ...base, state: st, remote: R1, force: true }).action, 'recover');
  });
  it('commit: 마지막 성공 sha 복구 실패는 recover_failed 횟수 증가 · live 는 마지막 성공 유지', () => {
    let s = commit({ state: LIVE_A, action: 'recover', slot: 'A', key: K1, remote: R1, healthy: false, nowIso: 't' });
    s = commit({ state: s, action: 'recover', slot: 'A', key: K1, remote: R1, healthy: false, nowIso: 't2' });
    assert.equal(s.recover_failed.count, 2); assert.equal(s.live.key, K1); assert.equal(s.failed, undefined);
    assert.match(statusLine(s, 'u', {}), /복구실패 .* 2\/3/);
    const ok = commit({ state: { ...s, live_down_streak: 3 }, action: 'recover', slot: 'A', key: K1, remote: R1, healthy: true, nowIso: 't3' });
    assert.equal(ok.recover_failed, undefined); assert.equal(ok.live_down_streak, undefined);
    assert.deepEqual(ok.live.remote, R1);
  });
});

describe('M2-1212-A · N1 시간 기반 재시도 · 권고1 failed 유지', () => {
  const DEAD = { ...base, liveAlive: false, remote: R1 };
  const st = (extra = {}) => ({ ...LIVE_A, live_down_streak: 5, ...extra });
  // R0 실측: 정상 기동 → 슬롯 종료 + origin 제거 → tick 5회 → origin 복구 → 30분 경과 → 복구
  it('R0 시나리오: 복구가 연속 실패해 포기 → 30분 전엔 계속 포기 · 30분 뒤 다시 recover · 성공하면 정리', () => {
    let state = st();
    let t = NOW;
    const log = [];
    for (let i = 0; i < 5; i++) { // origin 없음 → 매 tick 복구 실패
      const d = decide({ ...DEAD, state, nowMs: t });
      log.push(d.action);
      if (d.action === 'recover') state = commit({ state, action: 'recover', slot: 'A', key: K1, remote: R1, healthy: false, nowIso: new Date(t).toISOString() });
      t += 60_000;
    }
    assert.deepEqual(log, ['recover', 'recover', 'recover', 'none', 'none']);
    assert.equal(state.recover_failed.count, RECOVER_MAX);
    // origin 복구 · 29분 후까지는 포기 유지 (빠른 무한 반복 금지)
    const lastFail = Date.parse(state.recover_failed.at);
    const early = decide({ ...DEAD, state, nowMs: lastFail + RECOVER_RETRY_MS - 1000 });
    assert.equal(early.action, 'none'); assert.match(early.reason, /^recover-gave-up:/);
    // 30분 경과 → 횟수 리셋 후 recover
    const later = decide({ ...DEAD, state, nowMs: lastFail + RECOVER_RETRY_MS });
    assert.equal(later.action, 'recover'); assert.equal(later.target_key, K1); assert.deepEqual(later.target_remote, R1);
    // 30분 뒤 또 실패하면 count 가 1 부터 다시 → 곧바로 재시도 폭주 없음 (다음 재시도도 3회 후)
    const again = commit({ state, action: 'recover', slot: 'A', key: K1, remote: R1, healthy: false, nowIso: new Date(lastFail + RECOVER_RETRY_MS).toISOString() });
    assert.equal(again.recover_failed.count, 1);
    // 성공 → recover_failed·streak 삭제
    const ok = commit({ state: again, action: 'recover', slot: 'A', key: K1, remote: R1, healthy: true, nowIso: 't' });
    assert.equal(ok.recover_failed, undefined); assert.equal(ok.live.key, K1);
  });
  it('포기 직후(30분 전) --deploy-now 는 기존대로 재시도', () => {
    const state = st({ recover_failed: { key: K1, count: RECOVER_MAX, at: new Date(NOW).toISOString() } });
    assert.equal(decide({ ...DEAD, state, nowMs: NOW + 1000, force: true }).action, 'recover');
  });
  it('at 이 없거나 깨진 recover_failed 는 리셋하지 않음(보수적)', () => {
    const state = st({ recover_failed: { key: K1, count: RECOVER_MAX } });
    assert.equal(decide({ ...DEAD, state, nowMs: NOW + 99 * RECOVER_RETRY_MS }).action, 'none');
  });
  it('권고1: 새 sha(K2) 배포 실패 → 이전 버전 K1 recover 성공해도 failed(K2) 유지 → 다음 tick 에 K2 재배포 안 함', () => {
    let state = commit({ state: LIVE_A, action: 'deploy', slot: 'B', key: K2, remote: R2, healthy: false, nowIso: 't0' });
    assert.equal(state.failed.key, K2);
    state = commit({ state: { ...state, live_down_streak: 3 }, action: 'recover', slot: 'A', key: K1, remote: R1, healthy: true, nowIso: 't1' });
    assert.equal(state.failed.key, K2, 'recover 성공이 failed 를 지우면 안 됨');
    const d = decide({ ...base, state, remote: R2, nowMs: NOW });
    assert.equal(d.action, 'none'); assert.match(d.reason, /^failed-before:/);
  });
  it('권고1 경계: deploy 성공은 failed 를 지움 · 같은 key recover 성공도 지움', () => {
    const f = { ...LIVE_A, failed: { key: K2 } };
    assert.equal(commit({ state: f, action: 'deploy', slot: 'B', key: K2, remote: R2, healthy: true, nowIso: 't' }).failed, undefined);
    assert.equal(commit({ state: f, action: 'recover', slot: 'A', key: K2, remote: R2, healthy: true, nowIso: 't' }).failed, undefined);
  });
});

describe('R6 · 러너 state 신선도', () => {
  it('last_tick 10분 넘게 오래됨 → 허브 바쁨 무시하고 deploy', () => {
    const rs = { last_tick: new Date(NOW - 11 * 60 * 1000).toISOString(), hubs: { m1: { current: 'M1-X' } } };
    assert.equal(decide({ ...base, runnerState: rs }).action, 'deploy');
    assert.deepEqual(busyHubs(rs, NOW), []);
  });
  it('last_tick 신선 → hold', () => {
    const rs = { last_tick: new Date(NOW - 60 * 1000).toISOString(), hubs: { m1: { current: 'M1-X' } } };
    assert.equal(decide({ ...base, runnerState: rs }).action, 'hold');
  });
});

describe('R7 · 채널 적체 경고', () => {
  it('statusLine 에 미전송 N건', () => {
    assert.match(statusLine({}, 'u', {}, 3), /⚠ 채널 미전송 3건/);
    assert.doesNotMatch(statusLine({}, 'u', {}, 0), /채널 미전송/);
  });
});

describe('health · commit', () => {
  it('모두 200 이어야 OK', () => {
    assert.equal(healthOk({ shell: 200, pos: '200', cd: 200, sp_health: 200 }).ok, true);
    const h = healthOk({ shell: 200, pos: 502, cd: 200, sp_health: '000' });
    assert.equal(h.ok, false); assert.deepEqual(h.failed, ['pos=502', 'sp_health=000']);
    assert.equal(healthOk({}).ok, false);
  });
  it('헬스 OK → live 전환 · failed 지움', () => {
    const s = commit({ state: { ...LIVE_A, failed: { key: 'x' } }, action: 'deploy', slot: 'B', key: K2, healthy: true, nowIso: 't' });
    assert.equal(s.live.slot, 'B'); assert.equal(s.previous.slot, 'A'); assert.equal(s.failed, undefined);
  });
  it('헬스 실패 → live A 유지 · failed 기록', () => {
    const s = commit({ state: LIVE_A, action: 'deploy', slot: 'B', key: K2, healthy: false, nowIso: 't', log: '/l' });
    assert.equal(s.live.slot, 'A'); assert.equal(s.live.key, K1); assert.equal(s.failed.key, K2);
    assert.equal(s.last_deploy.ok, false);
  });
  it('status 한 줄', () => {
    const line = statusLine({ live: { slot: 'B', key: K2 }, last_deploy: { at: 't', action: 'deploy', ok: true } },
      'https://air-m1.taild09147.ts.net/', { B: { sp: 8096, sim: 8098 } });
    assert.match(line, /^slot=B \(sp 8096 · sim 8098\) · sha=dddddddd?/);
    assert.match(line, /deploy OK · 다음 재빌드=확인불가 · https:\/\/air-m1/);
    assert.equal(busyHubs({ hubs: { a: { current: 'Q' } } })[0], 'a:Q');
  });
});

// ── 셸 통합: 가짜 슬롯(작은 http 서버)으로 컨트롤러 1 tick ────────────────────
function freePorts(n) {
  // 테스트용 고정 고포트 범위 (허브·설계심 포트와 무관)
  const b = 39000 + Math.floor(Math.random() * 500) * 4;
  return Array.from({ length: n }, (_, i) => b + i);
}

const R3 = { ...R1, relay: '1'.repeat(40), fork: 'f'.repeat(40) };
const R4 = { ...R1, relay: '2'.repeat(40), fork: '9'.repeat(40) };
const K3 = shaKey(R3), K4 = shaKey(R4);
const HANG_SECS = String(31000 + Math.floor(Math.random() * 900));
const code = port => spawnSync('curl', ['-s', '-o', '/dev/null', '-m', '3', '-w', '%{http_code}', `http://127.0.0.1:${port}/`]).stdout.toString();

describe('sim-always-on.sh — 가짜 슬롯 통합', () => {
  let dir, env, ports, argsLog;
  before(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-ao-'));
    ports = freePorts(6);
    argsLog = path.join(dir, 'args.log');
    // 가짜 슬롯: FAKE_MODE=ok → 두 포트 모두 200 · bad → /cd/ 만 500 · hang → 빌드가 끝나지 않음($() 대기)
    // B1: 실행 비트 없이(0644) 둔다 → 컨트롤러가 /bin/bash 로 불러야 뜬다.
    const fake = path.join(dir, 'fake-sim-always-on-slot.sh');
    fs.writeFileSync(fake, `#!/bin/bash
echo "$*" >> "${argsLog}"
while [[ $# -gt 0 ]]; do case "$1" in --sp-port) SP=$2; shift 2;; --sim-port) SIM=$2; shift 2;; *) shift 2;; esac; done
export SP SIM
if [[ "$FAKE_MODE" == hang ]]; then
  trap 'exit 0' TERM
  X=$(sleep ${HANG_SECS}; echo done)   # 리뷰 B3 재현: bash 는 $() 가 끝날 때까지 TERM trap 을 미룸
  exit 0
fi
exec node -e '
const http=require("http");const bad=process.env.FAKE_MODE==="bad";
for (const p of [process.env.SP, process.env.SIM]) http.createServer((q,r)=>{r.writeHead(bad&&q.url==="/cd/"?500:200);r.end("ok")}).listen(Number(p),"127.0.0.1");
'
`);
    fs.chmodSync(fake, 0o644);
    // 가짜 tailscale: TS_STATUS=fail → status 비 0 · 그 외 CertDomains 채움 · serve 는 기록만
    const ts = path.join(dir, 'fake-tailscale');
    fs.writeFileSync(ts, `#!/bin/bash
if [[ "$1" == status ]]; then [[ "$TS_STATUS" == fail ]] && { echo "failed to connect to local tailscaled" >&2; exit 1; }; echo '{"CertDomains":["air-m1.example.ts.net"]}'; exit 0; fi
if [[ "$1" == serve ]]; then echo "$*" >> "${dir}/ts-serve.log"; exit 0; fi
exit 0
`);
    fs.chmodSync(ts, 0o755);
    env = {
      ...process.env,
      SIM_AO_HOME: path.join(dir, 'home'), SIM_AO_STATE: path.join(dir, 'state'),
      SIM_AO_A_SP: String(ports[0]), SIM_AO_A_SIM: String(ports[1]),
      SIM_AO_B_SP: String(ports[2]), SIM_AO_B_SIM: String(ports[3]),
      SIM_AO_SLOT_CMD: fake, SIM_AO_RELAY_DIR: dir, SIM_AO_TAILSCALE: 'off', SIM_AO_TS_BIN: ts,
      SIM_AO_RUNNER_STATE: path.join(dir, 'runner.json'), SIM_AO_MEM_FREE: '80',
      SIM_AO_HEALTH_TIMEOUT: '20', SIM_AO_STOP_WAIT: '5', SIM_AO_REMOTE_JSON: JSON.stringify(R1),
    };
    fs.writeFileSync(env.SIM_AO_RUNNER_STATE, JSON.stringify(IDLE));
  });
  after(() => {
    spawnSync('bash', [SCRIPT, '--stop'], { env, encoding: 'utf8' });
    spawnSync('bash', [SCRIPT, '--stop'], { env: { ...env, SIM_AO_STATE: path.join(dir, 'state2') }, encoding: 'utf8' });
    spawnSync('pkill', ['-f', `sleep ${HANG_SECS}`]);
    fs.rmSync(dir, { recursive: true, force: true });
  });
  const run = (args, extra = {}) => spawnSync('bash', [SCRIPT, ...args], { env: { ...env, ...extra }, encoding: 'utf8', timeout: 90000 });
  const state = () => JSON.parse(fs.readFileSync(path.join(env.SIM_AO_STATE, 'state.json'), 'utf8'));

  it('첫 tick → 슬롯 A recover · live=A', () => {
    const r = run(['--once']);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(state().live.slot, 'A'); assert.equal(state().live.key, K1);
    assert.match(run(['--status']).stdout, /^slot=A .* sha=aaaaaaa-bbbbbbb-ccccccc/);
  });
  it('허브 바쁨 → 새 sha 보류 · live A 유지', () => {
    fs.writeFileSync(env.SIM_AO_RUNNER_STATE, JSON.stringify({ hubs: { m1: { current: 'M1-X' } } }));
    const r = run(['--once'], { SIM_AO_REMOTE_JSON: JSON.stringify(R2) });
    assert.match(r.stdout, /보류: hub-busy:m1:M1-X/);
    assert.equal(state().live.key, K1); assert.equal(state().last_hold.reason, 'hub-busy:m1:M1-X');
    fs.writeFileSync(env.SIM_AO_RUNNER_STATE, JSON.stringify(IDLE));
  });
  it('최근 요청 → 보류', () => {
    const obs = path.join(env.SIM_AO_HOME, 'inbox', 'observer');
    fs.mkdirSync(obs, { recursive: true }); fs.writeFileSync(path.join(obs, 'http-proxy.jsonl'), '{}\n');
    const r = run(['--once'], { SIM_AO_REMOTE_JSON: JSON.stringify(R2) });
    assert.match(r.stdout, /보류: recent-request:/);
    const old = new Date(Date.now() - 20 * 60 * 1000);
    fs.utimesSync(path.join(obs, 'http-proxy.jsonl'), old, old);
  });
  it('새 sha 헬스 실패 → B 내림 · A 유지 · failed 기록', () => {
    const r = run(['--once'], { SIM_AO_REMOTE_JSON: JSON.stringify(R2), FAKE_MODE: 'bad' });
    assert.match(r.stdout, /deploy 실패 — live 유지: A/, r.stdout);
    const s = state();
    assert.equal(s.live.slot, 'A'); assert.equal(s.failed.key, K2);
    assert.ok(fs.existsSync(path.join(env.SIM_AO_STATE, 'last-fail.txt')));
    assert.equal(spawnSync('curl', ['-s', '-o', '/dev/null', '-w', '%{http_code}', `http://127.0.0.1:${ports[1]}/`]).stdout.toString(), '200', 'A 는 계속 응답');
    assert.equal(spawnSync('curl', ['-s', '-o', '/dev/null', '-w', '%{http_code}', `http://127.0.0.1:${ports[3]}/`]).stdout.toString(), '000', 'B 는 내려감');
    // 같은 sha 재시도 안 함
    assert.match(run(['--once'], { SIM_AO_REMOTE_JSON: JSON.stringify(R2) }).stdout, /failed-before/);
  });
  it('--deploy-now 성공 → live=B · A 내림', () => {
    const r = run(['--deploy-now'], { SIM_AO_REMOTE_JSON: JSON.stringify(R2) });
    assert.match(r.stdout, /✓ live = 슬롯 B/, r.stdout);
    assert.equal(state().live.slot, 'B'); assert.equal(state().failed, undefined);
    assert.equal(spawnSync('curl', ['-s', '-o', '/dev/null', '-w', '%{http_code}', `http://127.0.0.1:${ports[1]}/`]).stdout.toString(), '000', 'A 내려감');
  });
  it('B2: live 죽음 → 1·2회 대기 · 3회째 마지막 성공 sha(R2 · relay·storeport·fork 고정)로 recover — 최신 R3 아님', () => {
    const pid = fs.readFileSync(path.join(env.SIM_AO_STATE, 'pids', 'B.pid'), 'utf8').split(' ')[0];
    spawnSync('kill', ['-KILL', '--', `-${pid}`]);
    for (let i = 0; i < 20 && code(ports[3]) === '200'; i++) spawnSync('sleep', ['0.2']);
    const r3 = { SIM_AO_REMOTE_JSON: JSON.stringify(R3) };
    assert.match(run(['--once'], r3).stdout, /live-unhealthy:1\/3/);
    assert.match(run(['--once'], r3).stdout, /live-unhealthy:2\/3/);
    assert.equal(state().live_down_streak, 2);
    fs.writeFileSync(argsLog, '');
    const r = run(['--once'], r3);
    assert.match(r.stdout, /recover → 슬롯 B/, r.stdout);
    const args = fs.readFileSync(argsLog, 'utf8');
    assert.match(args, new RegExp(`--storeport-sha ${R2.storeport} --fork-sha ${R2.fork}`), args);
    assert.doesNotMatch(args, /ffffffff/);
    assert.equal(state().live.key, K2); assert.equal(state().live_down_streak, undefined);
    assert.equal(code(ports[3]), '200');
  });
  it('B3: 빌드 중 시간 초과 → 슬롯 프로세스 그룹째 정리 · 빌드 고아 0', () => {
    const r = run(['--once'], { SIM_AO_REMOTE_JSON: JSON.stringify(R3), FAKE_MODE: 'hang', SIM_AO_HEALTH_TIMEOUT: '3' });
    assert.match(r.stdout, /헬스 시간 초과/, r.stdout);
    assert.match(r.stdout, /deploy 실패 — live 유지: B/);
    const left = spawnSync('pgrep', ['-f', `sleep ${HANG_SECS}`]).stdout.toString().trim();
    assert.equal(left, '', `고아 남음: ${left}`);
    assert.equal(code(ports[3]), '200', 'live B 계속 응답');
  });
  it('B4: deploy 중 tailscale status 실패 → 배포 실패 · 새 슬롯 내림 · 이전 슬롯 유지', () => {
    const r = run(['--once'], { SIM_AO_REMOTE_JSON: JSON.stringify(R4), SIM_AO_TAILSCALE: 'on', TS_STATUS: 'fail' });
    assert.match(r.stdout, /tailscale status 실패/, r.stdout);
    assert.match(r.stdout, /serve 전환 실패 → 새 슬롯 내리고 이전 유지/);
    assert.equal(state().live.slot, 'B'); assert.equal(state().failed.key, K4);
    assert.equal(code(ports[1]), '000', '새 슬롯 A 내려감');
    assert.equal(code(ports[3]), '200', '이전 슬롯 B 유지');
  });
  it('B4: tailscale 정상 → deploy-now 성공 · serve 기록', () => {
    const r = run(['--deploy-now'], { SIM_AO_REMOTE_JSON: JSON.stringify(R4), SIM_AO_TAILSCALE: 'on' });
    assert.match(r.stdout, /✓ live = 슬롯 A/, r.stdout);
    assert.equal(state().serve.port, ports[1]);
    assert.match(fs.readFileSync(path.join(dir, 'ts-serve.log'), 'utf8'), new RegExp(`127.0.0.1:${ports[1]}`));
  });
  it('B2: 첫 설치 실패는 같은 sha 로 재시도 안 함 (상태 표시)', () => {
    const e2 = { SIM_AO_STATE: path.join(dir, 'state2'), SIM_AO_A_SP: String(ports[4]), SIM_AO_A_SIM: String(ports[5]), SIM_AO_HEALTH_TIMEOUT: '5' };
    const r1 = run(['--once'], { ...e2, FAKE_MODE: 'bad' });
    assert.match(r1.stdout, /recover 실패 — live 유지: 없음/, r1.stdout);
    const r2 = run(['--once'], { ...e2, FAKE_MODE: 'bad' });
    assert.match(r2.stdout, /failed-before/); assert.doesNotMatch(r2.stdout, /슬롯 A 기동/);
    assert.match(run(['--status'], e2).stdout, /실패보류 aaaaaaa/);
  });
  it('B1: 슬롯 스크립트가 실행 비트로 커밋됨 + 컨트롤러는 /bin/bash 로 호출', () => {
    const ls = spawnSync('git', ['ls-files', '-s', 'scripts/sim-always-on-slot.sh', 'scripts/sim-always-on.sh', 'scripts/sim-always-on-memlog.sh'],
      { cwd: path.resolve(HERE, '..', '..'), encoding: 'utf8' }).stdout.trim().split('\n');
    for (const l of ls) assert.match(l, /^100755 /, l);
    assert.match(fs.readFileSync(SCRIPT, 'utf8'), /nohup \/bin\/bash "\$SLOT_CMD"/);
    // 실 슬롯 스크립트: 권한 거부 없이 인자 검사까지 도달
    const real = spawnSync('/bin/bash', [path.resolve(HERE, '..', 'sim-always-on-slot.sh'), '--relay', dir, '--sp-port', '1', '--sim-port', '2', '--out', dir, '--inbox', dir], { encoding: 'utf8' });
    assert.equal(real.status, 2); assert.match(real.stderr, /relay 체크아웃 아님/);
  });
});

describe('M2-1212-A · N1-② slot_checkout — fetch 실패해도 로컬 sha 면 진행 (실 git)', () => {
  let dir, home, origin, env, sha;
  const sh = (cmd, cwd) => spawnSync('bash', ['-c', cmd], { cwd, encoding: 'utf8' });
  before(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-ao-co-'));
    home = path.join(dir, 'home'); origin = path.join(dir, 'origin.git');
    const [p1, p2] = freePorts(2);
    sh(`git init -q --bare -b main "${origin}" && git clone -q "${origin}" "${home}/relay" 2>/dev/null; cd "${home}/relay" && git config user.email t@t && git config user.name t && git checkout -q -b main 2>/dev/null; echo x > f && git add f && git commit -qm c1 && git push -q origin main`, dir);
    sha = sh('git rev-parse HEAD', path.join(home, 'relay')).stdout.trim();
    const fake = path.join(dir, 'slot.sh');
    fs.writeFileSync(fake, `#!/bin/bash
while [[ $# -gt 0 ]]; do case "$1" in --sp-port) SP=$2; shift 2;; --sim-port) SIM=$2; shift 2;; *) shift 2;; esac; done
export SP SIM
exec node -e 'const http=require("http");for (const p of [process.env.SP, process.env.SIM]) http.createServer((q,r)=>{r.writeHead(200);r.end("ok")}).listen(Number(p),"127.0.0.1");'
`);
    env = { ...process.env, SIM_AO_HOME: home, SIM_AO_STATE: path.join(dir, 'state'), SIM_AO_A_SP: String(p1), SIM_AO_A_SIM: String(p2),
      SIM_AO_B_SP: String(p1 + 0), SIM_AO_B_SIM: String(p2 + 0), SIM_AO_SLOT_CMD: fake, SIM_AO_RELAY_DIR: '', SIM_AO_TAILSCALE: 'off',
      SIM_AO_RUNNER_STATE: path.join(dir, 'runner.json'), SIM_AO_MEM_FREE: '80', SIM_AO_HEALTH_TIMEOUT: '20', SIM_AO_STOP_WAIT: '5',
      SIM_AO_REMOTE_JSON: JSON.stringify({ relay: sha, storeport: 'b'.repeat(40), fork: 'c'.repeat(40) }) };
    fs.writeFileSync(env.SIM_AO_RUNNER_STATE, JSON.stringify(IDLE));
  });
  after(() => { spawnSync('bash', [SCRIPT, '--stop'], { env }); fs.rmSync(dir, { recursive: true, force: true }); });
  const run = (args, extra = {}) => spawnSync('bash', [SCRIPT, ...args], { env: { ...env, ...extra }, encoding: 'utf8', timeout: 90000 });
  it('origin 정상 → 기동 · origin 사라짐 + 슬롯 종료 → 로컬 sha 로 recover 성공', () => {
    const r1 = run(['--once']);
    assert.match(r1.stdout, /✓ live = 슬롯 A/, r1.stdout);
    const pid = fs.readFileSync(path.join(env.SIM_AO_STATE, 'pids', 'A.pid'), 'utf8').split(' ')[0];
    spawnSync('kill', ['-KILL', '--', `-${pid}`]);
    fs.renameSync(origin, origin + '.gone');
    let out = '';
    for (let i = 0; i < 4; i++) { const r = run(['--once']); out += r.stdout + r.stderr; }
    assert.match(out, /relay fetch 실패 — 로컬에 있는/, out);
    assert.match(out, /✓ live = 슬롯 A/, out);
    assert.equal(JSON.parse(fs.readFileSync(path.join(env.SIM_AO_STATE, 'state.json'), 'utf8')).recover_failed, undefined);
  });
  it('로컬에 없는 sha + fetch 실패 → 여전히 checkout 실패', () => {
    const r = run(['--deploy-now'], { SIM_AO_REMOTE_JSON: JSON.stringify({ relay: '9'.repeat(40), storeport: 'b'.repeat(40), fork: 'c'.repeat(40) }) });
    assert.match(r.stdout, /relay checkout 실패/, r.stdout);
  });
});

describe('R1 · sim-boot-storeport 상시 풀 분리', () => {
  const BOOT = path.resolve(HERE, '..', 'sim-boot-storeport.sh');
  let td, lockDir;
  before(() => { td = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-pool-')); lockDir = path.join(td, 'sim-boot-storeport.locks'); fs.mkdirSync(lockDir); });
  after(() => fs.rmSync(td, { recursive: true, force: true }));
  const boot = (port, pool) => spawnSync('bash', [BOOT, '--port', String(port)], { env: { ...process.env, TMPDIR: td + '/', ...(pool ? { SIM_BOOT_POOL: pool } : {}) }, encoding: 'utf8', timeout: 20000 });
  it('상시 lock 이 있어도 허브 상한(3)에 안 셈 · 같은 포트는 두 풀 모두 충돌 검사', () => {
    for (const p of [8094, 8096]) fs.writeFileSync(path.join(lockDir, `ao-p${p}.pid`), String(process.pid));
    for (const p of [8089, 8090]) fs.writeFileSync(path.join(lockDir, `p${p}.pid`), String(process.pid));
    const r = boot(8094);
    assert.equal(r.status, 3); assert.match(r.stderr, /이미 보트 중 .*ao-p8094/); assert.doesNotMatch(r.stderr, /상한/);
  });
  it('상시 풀은 자체 상한 2', () => {
    const r = boot(8097, 'always-on');
    assert.equal(r.status, 3); assert.match(r.stderr, /상시 동시 상한\(2\)/);
  });
  it('허브 풀 상한 3 그대로', () => {
    fs.writeFileSync(path.join(lockDir, 'p8091.pid'), String(process.pid));
    const r = boot(8097);
    assert.equal(r.status, 3); assert.match(r.stderr, /허브 동시 상한\(3\)/);
  });
});

// ── M2-1212-E ────────────────────────────────────────────────────────────────
describe('M2-1212-E · 경로 자립 — 도구 없으면 쓰기 0 · exit 3', () => {
  it('PATH 에 node 없음 → exit 3 · STATE 디렉터리조차 만들지 않음', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-ao-path-'));
    const stateDir = path.join(dir, 'state');
    const r = spawnSync('/bin/bash', [SCRIPT, '--once'], {
      env: { PATH: '/usr/bin:/bin', HOME: dir, SIM_AO_NO_PATH_AUGMENT: '1', SIM_AO_STATE: stateDir, SIM_AO_HOME: path.join(dir, 'home'), SIM_AO_TAILSCALE: 'off' },
      encoding: 'utf8',
    });
    assert.equal(r.status, 3, r.stdout + r.stderr);
    assert.match(r.stderr, /필수 도구 없음 \(node\)/);
    assert.equal(fs.existsSync(stateDir), false);
    assert.deepEqual(fs.readdirSync(dir), []);
    fs.rmSync(dir, { recursive: true, force: true });
  });
  it('PATH 가 비어 있어도(보강 켜짐) 이 머신의 node 를 찾아 --status 가 동작', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-ao-path2-'));
    const r = spawnSync('/bin/bash', [SCRIPT, '--status'], {
      env: { PATH: '/usr/bin:/bin', HOME: process.env.HOME, SIM_AO_STATE: path.join(dir, 'state'), SIM_AO_HOME: path.join(dir, 'home'),
        SIM_AO_TAILSCALE: 'off', SIM_AO_REMOTE_JSON: JSON.stringify(R1), SIM_AO_MEM_FREE: '80', SIM_AO_RUNNER_STATE: path.join(dir, 'none.json'),
        SIM_AO_A_SP: '39990', SIM_AO_A_SIM: '39991', SIM_AO_B_SP: '39992', SIM_AO_B_SIM: '39993' },
      encoding: 'utf8',
    });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /^slot=- .*다음 재빌드/);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});

describe('M2-1212-E · state.json 보호 (실사고: 1바이트 덮어쓰기 재현)', () => {
  let dir, stateDir, env;
  before(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-ao-st-'));
    stateDir = path.join(dir, 'state');
    env = { ...process.env, SIM_AO_HOME: path.join(dir, 'home'), SIM_AO_STATE: stateDir, SIM_AO_TAILSCALE: 'off',
      SIM_AO_REMOTE_JSON: JSON.stringify(R1), SIM_AO_MEM_FREE: '80', SIM_AO_RUNNER_STATE: path.join(dir, 'none.json'),
      SIM_AO_A_SP: '39980', SIM_AO_A_SIM: '39981', SIM_AO_B_SP: '39982', SIM_AO_B_SIM: '39983' };
    fs.mkdirSync(stateDir, { recursive: true });
  });
  after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const GOOD = { live: { slot: 'B', key: K1, remote: R1, since: 't' }, last_deploy: { at: 't', action: 'deploy', slot: 'B', key: K1, ok: true } };
  const status = () => spawnSync('/bin/bash', [SCRIPT, '--status'], { env, encoding: 'utf8' });
  it('1바이트 state + .good → 자동 복원 · 로그 1줄 · status 는 live 를 본다', () => {
    fs.writeFileSync(path.join(stateDir, 'state.json.good'), JSON.stringify(GOOD) + '\n');
    fs.writeFileSync(path.join(stateDir, 'state.json'), '\n');   // 오늘 사고: 1바이트
    const r = status();
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^slot=B .*sha=aaaaaaa-bbbbbbb-ccccccc/);
    assert.equal((r.stderr.match(/state\.json 손상/g) ?? []).length, 1, r.stderr);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(stateDir, 'state.json'), 'utf8')), GOOD);
  });
  it('잘못된 JSON 도 복원 · .good 없고 손상이면 {} 로 판단하되 파일은 건드리지 않음', () => {
    fs.writeFileSync(path.join(stateDir, 'state.json'), '{"live":');
    assert.match(status().stdout, /^slot=B /);
    fs.rmSync(path.join(stateDir, 'state.json.good'));
    fs.writeFileSync(path.join(stateDir, 'state.json'), '');
    const r = status();
    assert.match(r.stdout, /^slot=- /);
    assert.match(r.stderr, /\.good 없음/);
    assert.equal(fs.readFileSync(path.join(stateDir, 'state.json'), 'utf8'), '');
  });
  it('write_state 는 빈 값·깨진 JSON 을 거부하고 기존 파일 유지 · 성공 쓰기는 .good 갱신', () => {
    const lib = `export SIM_AO_SOURCE_ONLY=1 SIM_AO_STATE="${stateDir}" SIM_AO_HOME="${dir}/home" SIM_AO_TAILSCALE=off; source "${SCRIPT}"`;
    fs.writeFileSync(path.join(stateDir, 'state.json'), JSON.stringify(GOOD) + '\n');
    const run = body => spawnSync('/bin/bash', ['-c', `${lib}; ${body}`], { encoding: 'utf8' });
    for (const bad of ['""', "'not json'", "'[]'", "'null'"]) {
      const r = run(`write_state ${bad}; echo rc=$?`);
      assert.match(r.stdout, /rc=1/, bad);
    }
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(stateDir, 'state.json'), 'utf8')), GOOD);
    run(`write_state '{"a":1}'`);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(stateDir, 'state.json.good'), 'utf8')), { a: 1 });
    assert.deepEqual(fs.readdirSync(stateDir).filter(f => f.includes('.tmp.')), []);
  });
});

describe('M2-1212-E · relay 재빌드 key — 설계심 경로 커밋만 (실 git)', () => {
  let dir, home, env;
  const git = (cmd) => spawnSync('bash', ['-c', cmd], { cwd: path.join(home, 'relay'), encoding: 'utf8' }).stdout.trim();
  const commitFile = (file, msg) => { git(`mkdir -p "$(dirname ${file})"; echo "${msg}" >> ${file}; git add -A; git commit -qm "${msg}"`); return git('git rev-parse HEAD'); };
  const status = head => spawnSync('/bin/bash', [SCRIPT, '--status'], { env: { ...env, SIM_AO_REMOTE_JSON: JSON.stringify({ ...R1, relay: head }) }, encoding: 'utf8' });
  const once = head => spawnSync('/bin/bash', [SCRIPT, '--once'], { env: { ...env, SIM_AO_REMOTE_JSON: JSON.stringify({ ...R1, relay: head }) }, encoding: 'utf8' });
  const sim1 = {}, q1 = {}, q2 = {}, sim2 = {};
  before(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-ao-key-'));
    home = path.join(dir, 'home');
    fs.mkdirSync(path.join(home, 'relay'), { recursive: true });
    git('git init -q -b main && git config user.email t@t && git config user.name t');
    sim1.sha = commitFile('sim/core/a.mjs', 'sim-1');
    q1.sha = commitFile('queue/m2/X.md', 'queue-1');
    q2.sha = commitFile('status/m2.md', 'status-1');
    env = { ...process.env, SIM_AO_HOME: home, SIM_AO_STATE: path.join(dir, 'state'), SIM_AO_TAILSCALE: 'off', SIM_AO_RELAY_BASE: path.join(home, 'relay'),
      SIM_AO_MEM_FREE: '80', SIM_AO_RUNNER_STATE: path.join(dir, 'none.json'), SIM_AO_A_SP: '39970', SIM_AO_A_SIM: '39971', SIM_AO_B_SP: '39972', SIM_AO_B_SIM: '39973' };
    // live 상태를 sim-1 빌드로 심어 둔다(헬스는 죽은 것으로 보이지만 down_streak 0 → 1/3 대기)
    const remote = { ...R1, relay: sim1.sha };
    fs.mkdirSync(env.SIM_AO_STATE, { recursive: true });
    fs.writeFileSync(path.join(env.SIM_AO_STATE, 'state.json'), JSON.stringify({ live: { slot: 'A', key: shaKey(remote), remote, since: 't' } }));
  });
  after(() => fs.rmSync(dir, { recursive: true, force: true }));
  it('queue·status 커밋만 앞서도 key 는 sim 커밋 그대로 → 재빌드 대상 없음', () => {
    const r = status(q2.sha);
    assert.match(r.stdout, /sha=[0-9a-f]{7}/);
    assert.ok(r.stdout.includes(`sha=${sim1.sha.slice(0, 7)}-`), r.stdout);
    assert.match(r.stdout, /다음 재빌드=없음/, r.stdout);   // up-to-date 또는 live 헬스 대기(1/3) — 새 key 대상 아님
    assert.ok(!r.stdout.includes('다음 재빌드 대상='), r.stdout);
  });
  it('sim/ 커밋이 생기면 그 커밋이 새 key → 재빌드 대상', () => {
    // live 헬스 대기 분기를 피하려고 down_streak 를 쓰지 않는 decide 입력을 직접 검증: remote.relay 가 sim2 로 바뀐다
    sim2.sha = commitFile('sim/apps/b.json', 'sim-2');
    const head = commitFile('queue/m2/Y.md', 'queue-2');          // HEAD 는 queue 커밋
    const j = JSON.parse(spawnSync('/bin/bash', ['-c', `export SIM_AO_SOURCE_ONLY=1 SIM_AO_STATE="${dir}/st2" SIM_AO_HOME="${home}" SIM_AO_TAILSCALE=off SIM_AO_RELAY_BASE="${home}/relay" SIM_AO_REMOTE_JSON='${JSON.stringify({ ...R1, relay: head })}'; source "${SCRIPT}"; remote_shas`], { encoding: 'utf8' }).stdout);
    assert.equal(j.relay, sim2.sha);
    assert.notEqual(j.relay, head);
  });
  it('nextLine: 대상 · 이유 한 줄', () => {
    assert.match(nextLine({ action: 'deploy', reason: 'new-sha:a->b', key: 'b', relay: 'd'.repeat(40) }), /다음 재빌드 대상=b \(relay ddddddd\) · 이유=deploy:new-sha:a->b/);
    assert.match(nextLine({ action: 'hold', reason: 'hub-busy:m1:X', key: 'b' }), /이유=hold:hub-busy/);
    assert.match(nextLine({ action: 'none', reason: 'up-to-date', relay: 'a'.repeat(40) }), /없음\(최신/);
    assert.match(nextLine(null), /확인불가/);
  });
});
