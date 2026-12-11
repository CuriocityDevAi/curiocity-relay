// M2-1211-F: 설계심 상시(Air) — 판단 로직 + 컨트롤러 셸 통합(가짜 슬롯).
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
import { decide, commit, healthOk, shaKey, busyHubs, statusLine } from '../sim-always-on-decide.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT = path.resolve(HERE, '..', 'sim-always-on.sh');
const NOW = Date.parse('2026-12-11T20:00:00Z');
const R1 = { relay: 'a'.repeat(40), storeport: 'b'.repeat(40), fork: 'c'.repeat(40) };
const R2 = { ...R1, relay: 'd'.repeat(40) };
const K1 = shaKey(R1), K2 = shaKey(R2);
const LIVE_A = { live: { slot: 'A', key: K1 } };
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
  it('live B 가 죽음 → 같은 슬롯 B 로 recover · 최근 요청 있어도', () => {
    const d = decide({ ...base, state: { live: { slot: 'B', key: K1 } }, liveAlive: false, lastRequestMs: NOW });
    assert.equal(d.action, 'recover'); assert.equal(d.target_slot, 'B'); assert.equal(d.target_key, K2);
  });
  it('원격 조회 실패여도 live key 로 recover', () => {
    const d = decide({ ...base, liveAlive: false, remote: {} });
    assert.equal(d.action, 'recover'); assert.equal(d.target_key, K1);
  });
  it('메모리 10% 미만이면 복구도 보류', () => {
    assert.equal(decide({ ...base, state: {}, memFreePct: 5 }).action, 'hold');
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
    assert.match(line, /deploy OK · https:\/\/air-m1/);
    assert.equal(busyHubs({ hubs: { a: { current: 'Q' } } })[0], 'a:Q');
  });
});

// ── 셸 통합: 가짜 슬롯(작은 http 서버)으로 컨트롤러 1 tick ────────────────────
function freePorts(n) {
  // 테스트용 고정 고포트 범위 (허브·설계심 포트와 무관)
  const b = 39000 + Math.floor(Math.random() * 500) * 4;
  return Array.from({ length: n }, (_, i) => b + i);
}

describe('sim-always-on.sh — 가짜 슬롯 통합', () => {
  let dir, env, ports;
  before(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-ao-'));
    ports = freePorts(4);
    // 가짜 슬롯: FAKE_MODE=ok → 두 포트 모두 200 · bad → /cd/ 만 500
    const fake = path.join(dir, 'fake-sim-always-on-slot.sh');
    fs.writeFileSync(fake, `#!/bin/bash
while [[ $# -gt 0 ]]; do case "$1" in --sp-port) SP=$2; shift 2;; --sim-port) SIM=$2; shift 2;; *) shift 2;; esac; done
export SP SIM
exec node -e '
const http=require("http");const bad=process.env.FAKE_MODE==="bad";
for (const p of [process.env.SP, process.env.SIM]) http.createServer((q,r)=>{r.writeHead(bad&&q.url==="/cd/"?500:200);r.end("ok")}).listen(Number(p),"127.0.0.1");
'
`);
    fs.chmodSync(fake, 0o755);
    env = {
      ...process.env,
      SIM_AO_HOME: path.join(dir, 'home'), SIM_AO_STATE: path.join(dir, 'state'),
      SIM_AO_A_SP: String(ports[0]), SIM_AO_A_SIM: String(ports[1]),
      SIM_AO_B_SP: String(ports[2]), SIM_AO_B_SIM: String(ports[3]),
      SIM_AO_SLOT_CMD: fake, SIM_AO_RELAY_DIR: dir, SIM_AO_TAILSCALE: 'off',
      SIM_AO_RUNNER_STATE: path.join(dir, 'runner.json'), SIM_AO_MEM_FREE: '80',
      SIM_AO_HEALTH_TIMEOUT: '20', SIM_AO_REMOTE_JSON: JSON.stringify(R1),
    };
    fs.writeFileSync(env.SIM_AO_RUNNER_STATE, JSON.stringify(IDLE));
  });
  after(() => {
    spawnSync('bash', [SCRIPT, '--stop'], { env, encoding: 'utf8' });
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
});
