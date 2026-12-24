// scripts/test/hub-runner-device.test.mjs · M2-1212-I
// 기기별 허브 목록 · 두 기기 예약 경쟁 · 화면 없는 실행 리포트 수거 — 로컬 bare 저장소 + 가짜 claude/gh 로 러너를 실제로 띄운다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyDeviceConfig, loadDeviceConfig, parseDeviceConfig, resolveHubs, statusBranchFor } from '../lib/device-config.mjs';
import { checkMachine, createHold, overlapHubs, readMachineNames } from '../lib/machine-guard.mjs';
import { reserveClaim } from '../lib/claim-reserve.mjs';
import { mergeDeviceHubs } from '../watch/gh-truth.mjs';

const SCRIPTS = join(dirname(fileURLToPath(import.meta.url)), '..');
const ENV = { PATH: `${dirname(process.execPath)}:/usr/bin:/bin`, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' };
const g = (cwd, args) => execFileSync('git', args, { cwd, stdio: ['ignore', 'pipe', 'pipe'], env: { ...ENV, HOME: cwd } }).toString().trim();

// ── 설정 ──
test('설정 파일 없음 = 전 허브 · 리포 설정 그대로 · 상태 브랜치 그대로', () => {
  const dev = loadDeviceConfig({ path: '/nonexistent/config.json' });
  assert.deepEqual(resolveHubs(dev), ['m0', 'm1', 'm2', 'm3', 'r0']);
  const raw = { display: 'cmux-split', hubs: { r0: { cwd: '/a' } } };
  assert.equal(applyDeviceConfig(raw, dev), raw);
  assert.equal(statusBranchFor(dev.device), 'runner-status');
});
test('r0 만 / r0 빼고', () => {
  assert.deepEqual(resolveHubs(parseDeviceConfig({ device: 'imac', hubs_only: ['r0'] })), ['r0']);
  assert.deepEqual(resolveHubs(parseDeviceConfig({ hubs_except: ['R0'] })), ['m0', 'm1', 'm2', 'm3']);
  assert.equal(statusBranchFor('imac'), 'runner-status-imac');
});
test('깨진 설정은 전 허브로 돌아가지 않는다', () => {
  for (const t of ['{oops', '[]', '{"hubs_only":["r9"]}', '{"hubs_only":["r0"],"hubs_except":["m0"]}', '{"device":"imac"}']) {
    const dev = loadDeviceConfig({ path: 'x', readText: () => t });
    assert.equal(dev.ok, false, t);
    assert.deepEqual(resolveHubs(dev), [], t);
  }
});
test('기기 설정이 화면 방식·경로를 덮는다', () => {
  const dev = parseDeviceConfig({ device: 'imac', hubs_only: ['r0'], display: 'background', hubs: { r0: { cwd: '/b' } } });
  const out = applyDeviceConfig({ display: 'cmux-split', display_backend: 'tmux', hubs: { r0: { cwd: '/a', model: 'sonnet' } } }, dev);
  assert.equal(out.display, 'background');
  assert.equal(out.display_backend, undefined);
  assert.deepEqual(out.hubs.r0, { cwd: '/b', model: 'sonnet' });
});

// ── tower ──
test('tower: R0 = iMac 표시 · 끊기면 빨강 · 되돌린 뒤엔 감춤', () => {
  const now = Date.parse('2026-12-12T15:00:00Z');
  const air = { hubs: { m0: { current: null } } };
  const imac = { device: 'imac', at: '2026-12-12T14:59:00Z', hubs: { r0: { current: 'R0-1' } }, mem: { used_gb: 5.2, total_gb: 32 } };
  const a = mergeDeviceHubs(air, [imac], now);
  assert.equal(a.allJson.hubs.r0.current, 'R0-1');
  assert.match(a.lines[0].text, /^R0 = iMac 1분 전 · 메모리 5\.2\/32GB$/);
  const old = { ...imac, at: '2026-12-12T14:00:00Z' };
  assert.deepEqual(mergeDeviceHubs(air, [old], now).lines, [{ text: 'R0 = iMac 응답 없음 60분', stale: true }]);
  assert.deepEqual(mergeDeviceHubs({ hubs: { r0: { current: null } } }, [old], now).lines, []);
  assert.equal(mergeDeviceHubs(air, [], now).allJson, air);
});

// ── 샌드박스: bare origin + 기기 2대 ──
function sandbox(t, { shared = ['r0'], claudeBody = '' } = {}) {
  const tmp = realpathSync(mkdtempSync(join(tmpdir(), 'hub-device-')));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  const bare = join(tmp, 'origin.git');
  mkdirSync(bare);
  g(bare, ['init', '-q', '--bare', '-b', 'main']);
  const seed = join(tmp, 'seed');
  mkdirSync(seed);
  g(seed, ['clone', '-q', bare, '.']);
  cpSync(SCRIPTS, join(seed, 'scripts'), { recursive: true, filter: (p) => !/node_modules|scripts\/(test|__tests__|ci-watch)/.test(p) });
  const bin = join(tmp, 'bin');
  mkdirSync(bin);
  const runs = join(tmp, 'runs.log');
  writeFileSync(join(bin, 'gh'), '#!/bin/sh\nexit 1\n');
  writeFileSync(join(bin, 'claude'), `#!${process.execPath}
const fs = require('fs');
if (process.argv.includes('--version')) { console.log('fake 1'); process.exit(0); }
fs.appendFileSync(${JSON.stringify(runs)}, process.env.HOME + '\\n');
const say = (o) => console.log(JSON.stringify(o));
${claudeBody || "fs.writeFileSync(process.env.REPORT_PATH, 'R0 리뷰 · 문제 없음\\n\\n쉬운 말 결론: 한글 확인\\n'); say({ type: 'result', subtype: 'ok', result: '끝' });"}
`);
  for (const f of ['gh', 'claude']) chmodSync(join(bin, f), 0o755);
  const cwd = join(tmp, 'work');
  mkdirSync(cwd);
  mkdirSync(join(seed, 'status', 'claims'), { recursive: true });
  mkdirSync(join(seed, 'queue', 'r0'), { recursive: true });
  writeFileSync(join(seed, 'status', 'hubs.json'), '{}\n');
  writeFileSync(join(seed, 'status', 'runner-config.json'), JSON.stringify({
    display: 'background', claude_bin: join(bin, 'claude'), selfUpdate: { enabled: false }, kyu_watch_dirs: [], shared_hubs: shared,
    hubs: Object.fromEntries(['m0', 'm1', 'm2', 'm3', 'r0'].map((h) => [h, { cwd }])),
  }));
  g(seed, ['add', '-A']); g(seed, ['commit', '-qm', 'init']); g(seed, ['push', '-q', 'origin', 'HEAD:main']);

  const device = (name, config, machine = `${name.toUpperCase()}-M1`) => {
    const home = join(tmp, name);
    const repo = join(home, 'projects', 'curiocity-relay');
    mkdirSync(join(home, '.hub-runner'), { recursive: true });
    mkdirSync(repo, { recursive: true });
    g(repo, ['clone', '-q', bare, '.']);
    if (config) writeFileSync(join(home, '.hub-runner', 'config.json'), JSON.stringify(config));
    const run = () => new Promise((res) => {
      const p = spawn(process.execPath, [join(repo, 'scripts', 'hub-runner-v8.11.mjs'), '--all', '--once'], { cwd: repo, env: { ...ENV, PATH: `${bin}:${ENV.PATH}`, HOME: home, HUB_RUNNER_MACHINE_NAME: machine } });
      let out = '';
      p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
      const timer = setTimeout(() => p.kill('SIGKILL'), 90_000);
      p.on('close', (code) => { clearTimeout(timer); res({ code, out }); });
    });
    return { home, repo, run };
  };
  const put = (path, text) => {
    g(seed, ['pull', '-q', '--rebase', 'origin', 'main']);
    mkdirSync(dirname(join(seed, path)), { recursive: true });
    writeFileSync(join(seed, path), text);
    g(seed, ['add', '-A']); g(seed, ['commit', '-qm', `put ${path}`]); g(seed, ['push', '-q', 'origin', 'HEAD:main']);
  };
  const show = (path, ref = 'main') => { try { return g(bare, ['show', `${ref}:${path}`]); } catch { return null; } };
  const claim = (id) => JSON.parse(show(`status/claims/${id}.json`) || 'null');
  const ranBy = () => (existsSync(runs) ? readFileSync(runs, 'utf8').trim().split('\n') : []);
  return { tmp, bare, device, put, show, claim, ranBy };
}
const IMAC = { device: 'imac', hubs_only: ['r0'], display: 'background' };

test('예약: 같은 부모에서 동시에 밀면 한쪽만 이긴다 · 무관한 main 이동은 재시도', (t) => {
  const s = sandbox(t);
  const a = s.device('air'); const b = s.device('imac', IMAC);
  let other = null;
  // a 가 push 하기 직전에 b 가 끼어들어 예약을 끝낸다 = 가장 나쁜 순간의 경쟁.
  const ra = reserveClaim({ repoRoot: a.repo, id: 'R0-1-A', hub: 'r0', device: 'air', beforePush: () => { other ??= reserveClaim({ repoRoot: b.repo, id: 'R0-1-A', hub: 'r0', device: 'imac' }); } });
  assert.equal(other.won, true);
  assert.equal(ra.won, false); assert.equal(ra.reason, 'taken'); assert.equal(ra.owner, 'imac'); assert.equal(ra.tries, 2);
  assert.equal(s.claim('R0-1-A').device, 'imac');
  assert.equal(reserveClaim({ repoRoot: b.repo, id: 'R0-1-A', hub: 'r0', device: 'imac' }).reason, 'already-mine');
  let moved = false;
  const rc = reserveClaim({ repoRoot: a.repo, id: 'R0-1-B', hub: 'r0', device: 'air', beforePush: () => { if (!moved) { moved = true; s.put('x.txt', 'x'); } } });
  assert.deepEqual([rc.won, rc.tries], [true, 2]);
  s.put('status/claims/R0-1-C.json', JSON.stringify({ id: 'R0-1-C', hub: 'r0', state: 'done' }));
  assert.equal(reserveClaim({ repoRoot: a.repo, id: 'R0-1-C', hub: 'r0', device: 'air' }).won, false);
});

test('러너 2대를 동시에 띄워도 같은 리뷰는 한 번만 돈다 · 리포트 한글 보존 · 상태는 기기별 브랜치', { timeout: 200_000 }, async (t) => {
  const s = sandbox(t);
  const air = s.device('air'); const imac = s.device('imac', IMAC);
  s.put('queue/r0/R0-1212-ZZ.md', 'R0-1212-ZZ\n모델: sonnet\n리뷰\n');
  const [ra, ri] = await Promise.all([air.run(), imac.run()]);
  const dump = `AIR\n${ra.out.slice(-3000)}\nIMAC\n${ri.out.slice(-3000)}`;
  assert.equal(s.ranBy().length, 1, dump);
  assert.equal(s.claim('R0-1212-ZZ').state, 'done', dump);
  assert.match(s.show('r0/R0-1212-ZZ-report.md'), /R0 리뷰 · 문제 없음[\s\S]*한글 확인/);
  const st = JSON.parse(s.show('all.json', 'runner-status-imac') || s.show('state.json', 'runner-status-imac') || 'null');
  assert.ok(st, dump);
  assert.deepEqual(Object.keys(st.hubs), ['r0'], dump);
  assert.ok(s.show('state.json', 'runner-status'), dump);
});

test('r0 만: 다른 허브 일감을 안 집고, 켜질 때 Air 의 진행 중 일감을 닫지 않는다', { timeout: 200_000 }, async (t) => {
  const s = sandbox(t);
  const imac = s.device('imac', IMAC);
  const at = new Date(Date.now() - 20 * 60_000).toISOString();
  s.put('status/claims/M1-1212-ZA.json', JSON.stringify({ id: 'M1-1212-ZA', hub: 'm1', state: 'started', at }));
  s.put('status/claims/R0-1212-ZA.json', JSON.stringify({ id: 'R0-1212-ZA', hub: 'r0', state: 'started', at }));
  s.put('queue/m0/M0-1212-ZB.md', 'M0\n');
  const r = await imac.run();
  assert.equal(s.claim('M1-1212-ZA').state, 'started', r.out.slice(-3000));
  assert.equal(s.claim('R0-1212-ZA').state, 'started', r.out.slice(-3000));
  assert.equal(s.claim('M0-1212-ZB'), null);
  assert.deepEqual(s.ranBy(), []);
});

test('shared_hubs 에 없으면 iMac 은 투입하지 않는다 · Air(설정 없음)는 예약 없이 그대로 돈다', { timeout: 200_000 }, async (t) => {
  const s = sandbox(t, { shared: [] });
  const air = s.device('air'); const imac = s.device('imac', IMAC);
  s.put('queue/r0/R0-1212-ZC.md', 'R0\n');
  const ri = await imac.run();
  assert.match(ri.out, /shared_hubs 에 r0 없음/);
  assert.deepEqual(s.ranBy(), []);
  const ra = await air.run();
  assert.deepEqual(s.ranBy(), [air.home], ra.out.slice(-3000));
  assert.equal(s.claim('R0-1212-ZC').state, 'done');
  assert.doesNotMatch(g(s.bare, ['log', '--format=%s', 'main']), /reserved/);
});

test('`기기: imac` 일감은 Air 가 안 집고 iMac 만 집는다 · 기기 환경 변수·추가 규칙 전달', { timeout: 200_000 }, async (t) => {
  const s = sandbox(t, { claudeBody: "const p = process.argv[process.argv.indexOf('-p') + 1]; fs.writeFileSync(process.env.REPORT_PATH, [process.env.TEST_DB_NAME, p.includes('CI 포트 금지'), p.includes(process.env.HOME + '/projects/x')].join(' ') + '\\n');" });
  const air = s.device('air');
  const imac = s.device('imac', { ...IMAC, extra_rule: 'CI 포트 금지', hubs: { r0: { env: { TEST_DB_NAME: 'review_r0' } } } });
  s.put('queue/r0/R0-1212-ZF.md', 'R0-1212-ZF\n모델: sonnet\n기기: imac\n/Users/kyu.lee/projects/x\n');
  await air.run();
  assert.deepEqual(s.ranBy(), []);
  const r = await imac.run();
  assert.deepEqual(s.ranBy(), [imac.home], r.out.slice(-3000));
  assert.equal(s.show('r0/R0-1212-ZF-report.md'), 'review_r0 true true');
});

test('r0 빼고: Air 가 r0 일감을 집지 않는다', { timeout: 200_000 }, async (t) => {
  const s = sandbox(t);
  const air = s.device('air', { hubs_except: ['r0'] });
  s.put('queue/r0/R0-1212-ZD.md', 'R0\n');
  s.put('queue/m0/M0-1212-ZD.md', 'M0\n');
  const r = await air.run();
  assert.equal(s.claim('R0-1212-ZD'), null, r.out.slice(-3000));
  assert.equal(s.claim('M0-1212-ZD').state, 'done', r.out.slice(-3000));
});

test('화면 없는 실행: 중간 보고만 있으면 done 이 아니고 사본이 남는다', { timeout: 200_000 }, async (t) => {
  const s = sandbox(t, { claudeBody: "fs.writeFileSync(process.env.REPORT_PATH, '[진행 중] 아직\\n');" });
  const imac = s.device('imac', IMAC);
  s.put('queue/r0/R0-1212-ZE.md', 'R0\n');
  const r = await imac.run();
  assert.equal(s.claim('R0-1212-ZE').state, 'blocked', r.out.slice(-3000));
  assert.match(readFileSync(join(imac.home, '.hub-runner', 'r0', 'R0-1212-ZE.report.md'), 'utf8'), /진행 중/);
});

test('깨진 기기 설정이면 러너가 시작하지 않는다', { timeout: 60_000 }, async (t) => {
  const s = sandbox(t);
  const imac = s.device('imac');
  writeFileSync(join(imac.home, '.hub-runner', 'config.json'), '{oops');
  const r = await imac.run();
  assert.equal(r.code, 1); assert.match(r.out, /시작 안 함/);
});

// ── R0-1219-FB: 허브를 맡지 않는 맥이면 스스로 멈춘다 ──
const named = (n) => ({ computerName: n, hostname: n });
const NO_FILE = loadDeviceConfig({ path: '/nonexistent/config.json' });

test('기기 확인: Air · iMac 은 그대로 · 맥북 · 새 Mac mini 는 설정이 있어야 시작', () => {
  const ok = (names, dev) => checkMachine({ names, dev }).ok;
  for (const n of ['AIR-M1', 'air-m1.local', 'AIR-M1 (2)', 'AIR-M1-2']) assert.equal(ok(named(n), NO_FILE), true, n);
  assert.equal(ok(named('AIR-M1'), parseDeviceConfig({ hubs_except: ['r0'] })), true);
  assert.equal(ok(named('IMAC-M1'), parseDeviceConfig(IMAC)), true);
  for (const n of ['MBP-M1', 'IMAC-M1', 'Mac mini', 'MacBook Air', 'AIR-M10']) {
    assert.equal(ok(named(n), NO_FILE), false, n);
    assert.equal(ok(named(n), parseDeviceConfig({ hubs_only: ['r0'] })), false, `${n} · device 없음`);
    assert.equal(ok(named(n), parseDeviceConfig({ device: 'air' })), false, `${n} · hubs_only 없음`);
    assert.equal(ok(named(n), parseDeviceConfig({ device: 'mini', hubs_only: ['m3'] })), true, `${n} · 둘 다 있음`);
  }
});

test('기기 이름을 못 읽으면 막지 않는다 · 한쪽만 읽혀도 Air 는 Air', () => {
  const broken = readMachineNames({ env: {}, exec: () => { throw new Error('scutil 없음'); }, host: () => { throw new Error('x'); } });
  assert.deepEqual(broken, { computerName: null, hostname: null });
  assert.equal(checkMachine({ names: broken, dev: NO_FILE }).why, 'name-unknown');
  assert.equal(checkMachine({ names: { computerName: null, hostname: '192-168-1-5.lan' }, dev: NO_FILE }).ok, true);
  assert.equal(checkMachine({ names: { computerName: 'Kyu Air', hostname: 'AIR-M1.local' }, dev: NO_FILE }).ok, true);
});

test('겹침: 같은 기기 이름의 다른 맥 + 5분 안 + 같은 허브만', () => {
  const now = 1e12;
  const f = (o) => overlapHubs({ signal: { machine: 'MBP-M1', runner: 'v', at: now - 60_000, hubs: ['m0', 'r0'], ...o }, machine: 'AIR-M1', hubs: ['m0', 'm1', 'r0'], now });
  assert.deepEqual(f({}), ['m0', 'r0']);
  assert.deepEqual(f({ machine: 'AIR-M1' }), []);
  assert.deepEqual(f({ machine: null }), []);
  assert.deepEqual(f({ hubs: ['m3'] }), []);
  assert.deepEqual(f({ at: now - 5 * 60_000 }), []);
  assert.deepEqual(overlapHubs({ signal: null, machine: 'AIR-M1', hubs: ['m0'], now }), []);
});

test('보류: 신호가 끊기고 5분 뒤 풀림 · 내가 브랜치를 덮어써도 바로 안 풀림 · 못 읽으면 막지 않고 다시 봄', () => {
  let now = 1e12; let signal = null; let fail = true; let reads = 0; const logs = [];
  const h = createHold({ read: () => { reads += 1; if (fail) throw new Error('네트워크'); return signal; }, machine: 'AIR-M1', log: (m) => logs.push(m), clock: () => now });
  const up = () => { h.update(['m0', 'm1']); return [...h.held()]; };
  assert.deepEqual(up(), []); assert.deepEqual(up(), []);
  assert.equal(logs.length, 1);
  fail = false;
  signal = { machine: 'MBP-M1', runner: 'v', at: now, hubs: ['m0'] };
  assert.deepEqual(up(), ['m0']);
  signal = { machine: 'AIR-M1', runner: 'v', at: now, hubs: ['m1'] }; now += 4 * 60_000;
  assert.deepEqual(up(), ['m0']);
  now += 60_000;
  assert.deepEqual(up(), []);
  assert.equal(logs.length, 3);
  const n = reads; up(); assert.equal(reads, n); // 한 번 풀리면 도는 러너는 다시 막지 않는다
});

test('맥북(설정 없음): 일감 0 · relay 에 아무것도 안 씀 · 까닭은 한 번만', { timeout: 200_000 }, async (t) => {
  const s = sandbox(t);
  const mbp = s.device('mbp');
  s.put('queue/m0/M0-1219-ZA.md', 'M0\n');
  s.put('status/claims/M1-1219-ZA.json', JSON.stringify({ id: 'M1-1219-ZA', hub: 'm1', state: 'started', at: new Date(Date.now() - 20 * 60_000).toISOString() }));
  const refs = g(s.bare, ['for-each-ref']);
  const a = await mbp.run(); const b = await mbp.run();
  assert.equal(a.code, 0, a.out); assert.equal(b.code, 0, b.out);
  assert.equal(a.out.trim().split('\n').length, 1, a.out);
  assert.match(a.out, /MBP-M1.*Air 가 아니고.*일감을 집지 않고 끝냄/);
  assert.equal(b.out, '');
  assert.deepEqual(s.ranBy(), []);
  assert.equal(g(s.bare, ['for-each-ref']), refs);
});

test('Air: 이름을 못 읽어도 일감을 집는다', { timeout: 200_000 }, async (t) => {
  const s = sandbox(t);
  const air = s.device('air', null, '');
  s.put('queue/m0/M0-1219-ZB.md', 'M0\n');
  const r = await air.run();
  assert.match(r.out, /기기 이름을 못 읽음/);
  assert.equal(s.claim('M0-1219-ZB').state, 'done', r.out.slice(-3000));
});

test('같은 이름(air)의 다른 맥이 m0 를 맡는 중이면 m0 만 안 집는다 · 자기 신호로는 안 막힌다', { timeout: 200_000 }, async (t) => {
  const s = sandbox(t, { shared: [] });
  const air = s.device('air'); const mbp = s.device('mbp', { device: 'air', hubs_only: ['m0'], display: 'background' });
  await mbp.run();
  assert.equal(JSON.parse(s.show('state.json', 'runner-status')).machine, 'MBP-M1');
  s.put('queue/m0/M0-1219-ZC.md', 'M0\n');
  s.put('queue/m1/M1-1219-ZC.md', 'M1\n');
  const r = await air.run();
  assert.match(r.out, /집지 않음 · m0=MBP-M1/);
  assert.equal(s.claim('M0-1219-ZC'), null, r.out.slice(-3000));
  assert.equal(s.claim('M1-1219-ZC').state, 'done', r.out.slice(-3000));
  assert.equal(JSON.parse(s.show('state.json', 'runner-status')).machine, 'AIR-M1', r.out.slice(-3000));
  const again = await air.run(); // 방금 자기가 남긴 신호만 있다
  assert.equal(s.claim('M0-1219-ZC').state, 'done', again.out.slice(-3000));
});
