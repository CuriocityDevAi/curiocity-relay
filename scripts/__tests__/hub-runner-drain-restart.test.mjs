// scripts/__tests__/hub-runner-drain-restart.test.mjs — M2-1217-I
// 러너 자기 갱신 "비우고 다시 뜨기" 시험. 실 ~/.hub-runner · 실 relay 큐 · runner-status 가지는 건드리지 않는다
// (HOME 을 임시 폴더로 바꾼 뒤 러너 모듈을 읽고, git 은 mktemp 아래 임시 저장소만 쓴다).
// 실행: node --test scripts/__tests__/hub-runner-drain-restart.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RUNNER = path.resolve(__dirname, '..', 'hub-runner-v8.11.mjs');
const TMP_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'drain-home-'));
process.env.HOME = TMP_HOME;

const {
  createSelfUpdateDrainer,
  computeRunnerVersion,
  claimNoteWithPid,
  selfUpdateDrainFields,
  isTransientPreflightFailure,
  selfUpdateSwapAndRecord,
} = await import('../hub-runner-v8.11.mjs');

const MIN = 60_000;
const RUN_TIMEOUT_MS = 60 * MIN; // 러너 기본 run_timeout_min=60 과 같은 값

// ── 가짜 러너 세계: 허브별 busy · 큐 · claim 대기열 · 가짜 시계 ───────────────────
function makeWorld({ update = null } = {}) {
  const w = {
    clock: Date.parse('2026-12-17T22:08:00Z'),
    busy: new Map(),
    queue: [],          // { hub, id } — 큐 파일 흉내 (지우거나 옮기면 안 됨)
    claims: [],         // enqueueClaim 기록
    pendingClaims: 0,
    applied: [],
    statuses: [],
    update,             // detect() 가 돌려줄 값 (null = 갱신 없음)
    applyResult: { applied: true },
  };
  w.drainer = createSelfUpdateDrainer({
    now: () => w.clock,
    runTimeoutMs: RUN_TIMEOUT_MS,
    busyHubs: () => [...w.busy.entries()].map(([hub, b]) => ({ hub, id: b.id, startedAt: b.startedAt })),
    pendingClaims: () => w.pendingClaims,
    detect: () => (w.update ? { changed: true, ...w.update } : { changed: false, reason: 'up-to-date' }),
    preflight: () => ({ ok: true }),
    forceTimeout: (entry) => {
      // 러너 본체 selfUpdateForceTimeout 과 같은 모양: blocked(oke) claim + busy 해제.
      w.claims.push({ id: entry.id, hub: entry.hub, state: 'blocked', blockedBy: 'oke', note: 'timeout 60m · self-update 비우기 상한' });
      w.pendingClaims++;
      w.busy.delete(entry.hub);
    },
    apply: (drain) => { w.applied.push(drain); return w.applyResult; },
    onStatus: (st) => { w.statuses.push(st); },
  });
  // 러너 tick 의 허브 루프 흉내: busy 아니고 비우는 중이 아니면 큐 머리를 집는다.
  w.dispatch = (hubs) => {
    const picked = [];
    for (const hub of hubs) {
      if (w.busy.has(hub)) continue;
      if (w.drainer.isDraining()) continue;
      const item = w.queue.find((q) => q.hub === hub && !q.picked);
      if (!item) continue;
      item.picked = true;
      w.busy.set(hub, { id: item.id, startedAt: w.clock });
      w.claims.push({ id: item.id, hub, state: 'started', note: claimNoteWithPid('started', `runner-v8.11.13+aaaaaaa · cmux-split · model=opus`, 4242) });
      picked.push(item.id);
    }
    return picked;
  };
  w.finish = (hub) => { w.busy.delete(hub); };
  return w;
}

function makeRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'drain-relay-'));
  const g = (...a) => execFileSync('git', ['-C', dir, ...a], { stdio: 'pipe' }).toString();
  g('init', '-q', '-b', 'main');
  g('config', 'user.email', 't@example.invalid');
  g('config', 'user.name', 't');
  fs.mkdirSync(path.join(dir, 'scripts'));
  fs.mkdirSync(path.join(dir, 'claims'));
  fs.writeFileSync(path.join(dir, 'scripts', 'hub-runner-v8.11.mjs'), '// v1\n');
  g('add', '-A'); g('commit', '-q', '-m', 'runner v1');
  return { dir, g };
}

// ── (a) 일감 2개 도는 중 갱신 → 새 일감 안 집음 → 둘 다 끝난 뒤 재기동 → 버전 문자열 바뀜 ──
test('(a) 돌던 일감 2개가 끝난 뒤에만 재기동 · 그 사이 새 일감 안 집음 · 큐는 그대로', () => {
  const w = makeWorld();
  w.queue.push({ hub: 'm1', id: 'M1-A' }, { hub: 'm2', id: 'M2-A' });
  assert.deepEqual(w.dispatch(['m1', 'm2', 'm3']), ['M1-A', 'M2-A']);

  // 갱신 머지 → 감지
  w.update = { newSha: 'bbbbbbb', fileSha: 'f00dfeed0000', target: 'hub-runner-v8.11.mjs' };
  w.queue.push({ hub: 'm3', id: 'M3-NEW' }, { hub: 'm1', id: 'M1-NEXT' });
  const r1 = w.drainer.poll();
  assert.equal(r1.action, 'wait');
  assert.equal(w.drainer.isDraining(), true);
  assert.deepEqual(w.dispatch(['m1', 'm2', 'm3']), [], '비우는 중엔 새 일감 안 집음');

  // m1 끝남 → m1 이 비어도 안 집음 · 아직 m2 기다림
  w.clock += 5 * MIN; w.finish('m1');
  assert.equal(w.drainer.tick().action, 'wait');
  assert.deepEqual(w.dispatch(['m1', 'm2', 'm3']), []);
  assert.deepEqual(w.drainer.status().waiting_for, ['m2']);
  assert.equal(w.applied.length, 0);

  // m2 끝남 → 재기동
  w.clock += 7 * MIN; w.finish('m2');
  assert.equal(w.drainer.tick().action, 'apply');
  assert.equal(w.applied.length, 1);
  assert.equal(w.applied[0].newSha, 'bbbbbbb');
  // apply 뒤 exit 까지도 집지 않음
  assert.deepEqual(w.dispatch(['m1', 'm2', 'm3']), []);
  // 큐 파일 흉내: 새 일감 2개가 지워지거나 옮겨지지 않고 그대로 (재기동 뒤 집힘)
  assert.deepEqual(w.queue.filter((q) => !q.picked).map((q) => q.id), ['M3-NEW', 'M1-NEXT']);
});

test('(a) 버전 문자열 = base+sha7 · scripts 머지마다 바뀜 · claim 커밋엔 안 바뀜 · git 실패면 +unknown', () => {
  const { dir, g } = makeRepo();
  try {
    const v1 = computeRunnerVersion('v8.11.13', dir);
    assert.match(v1, /^v8\.11\.13\+[0-9a-f]{7}$/);
    // claim·heartbeat 커밋 (scripts 밖) → 버전 그대로
    fs.writeFileSync(path.join(dir, 'claims', 'X.json'), '{}\n');
    g('add', '-A'); g('commit', '-q', '-m', 'claim(m2): X started');
    assert.equal(computeRunnerVersion('v8.11.13', dir), v1);
    // 러너 고침 머지 (#313 같은) → 버전 바뀜
    fs.writeFileSync(path.join(dir, 'scripts', 'hub-runner-v8.11.mjs'), '// v2\n');
    g('add', '-A'); g('commit', '-q', '-m', 'fix(runner): #313');
    const v2 = computeRunnerVersion('v8.11.13', dir);
    assert.match(v2, /^v8\.11\.13\+[0-9a-f]{7}$/);
    assert.notEqual(v2, v1);
    assert.equal(v2.split('+')[1], g('rev-parse', 'HEAD').trim().slice(0, 7));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  const notGit = fs.mkdtempSync(path.join(os.tmpdir(), 'drain-nogit-'));
  try {
    assert.equal(computeRunnerVersion('v8.11.13', notGit), 'v8.11.13+unknown');
  } finally {
    fs.rmSync(notGit, { recursive: true, force: true });
  }
});

// ── (b) 60분 상한 · 끝나지 않는 일감 → 상한 뒤 timeout 처리하고 재기동 (가짜 시계) ──
test('(b) 비우기 상한(run_timeout 60분) 지나면 남은 일감 blocked(oke) 처리 뒤 재기동', () => {
  const w = makeWorld();
  w.queue.push({ hub: 'm1', id: 'M1-STUCK' }, { hub: 'm2', id: 'M2-OK' });
  w.dispatch(['m1', 'm2']);
  w.update = { newSha: 'ccccccc', target: 'hub-runner-v8.11.mjs' };
  assert.equal(w.drainer.poll().action, 'wait');
  w.clock += 10 * MIN; w.finish('m2');
  assert.equal(w.drainer.tick().action, 'wait');
  w.clock += 49 * MIN; // 59분
  assert.equal(w.drainer.tick().action, 'wait');
  assert.equal(w.applied.length, 0);
  w.clock += 1 * MIN; // 60분 = 상한
  const r = w.drainer.tick();
  assert.equal(r.action, 'force');
  assert.deepEqual(r.forced, ['m1']);
  const blocked = w.claims.filter((c) => c.state === 'blocked');
  assert.equal(blocked.length, 1);
  assert.equal(blocked[0].id, 'M1-STUCK');
  assert.equal(blocked[0].blockedBy, 'oke');
  assert.match(blocked[0].note, /^timeout 60m/);
  // claim push 가 남아 있으면 기다림 → 끝나면 재기동
  assert.equal(w.drainer.tick().action, 'wait');
  w.pendingClaims = 0;
  assert.equal(w.drainer.tick().action, 'apply');
  assert.equal(w.applied.length, 1);
  assert.equal(w.drainer.status().forced, true);
});

test('(b) 재기동 실패(심링크 오류)면 비우기를 풀고 일감 집기 재개', () => {
  const w = makeWorld({ update: { newSha: 'ddddddd' } });
  w.applyResult = { applied: false, reason: 'symlink-error' };
  w.queue.push({ hub: 'm1', id: 'M1-AFTER' });
  assert.equal(w.drainer.poll().action, 'apply-failed');
  assert.equal(w.drainer.isDraining(), false);
  assert.deepEqual(w.dispatch(['m1']), ['M1-AFTER']);
  assert.equal(w.statuses.at(-1), null);
});

// M2-1217-L (리뷰 blocker 1): apply 가 예외를 던져도(EACCES · 디스크 가득 등) 비우기가 풀려야 한다.
//   옛 코드: applied=true 를 먼저 세운 뒤 throw → 이후 tick 은 늘 'applied' · isDraining() 영원히 true → 모든 허브 멈춤.
test('(b) 재기동 중 예외(apply throw)면 비우기를 풀고 다음 tick 에 일감 집기 재개', () => {
  const w = makeWorld();
  const logs = [];
  w.queue.push({ hub: 'm1', id: 'M1-RUN' });
  w.dispatch(['m1']);
  w.update = { newSha: 'fffffff', target: 'hub-runner-v8.11.mjs' };
  // apply 를 throw 하도록 주입 (selfUpdateWritePending 의 writeFileSync EACCES 흉내)
  const d = createSelfUpdateDrainer({
    now: () => w.clock,
    runTimeoutMs: RUN_TIMEOUT_MS,
    busyHubs: () => [...w.busy.entries()].map(([hub, b]) => ({ hub, id: b.id, startedAt: b.startedAt })),
    pendingClaims: () => 0,
    detect: () => ({ changed: true, ...w.update }),
    preflight: () => ({ ok: true }),
    forceTimeout: () => {},
    apply: () => { throw new Error('EACCES writePending'); },
    onStatus: (st) => { w.statuses.push(st); },
    log: (m) => logs.push(m),
  });
  w.drainer = d;
  assert.equal(d.poll().action, 'wait');
  assert.equal(d.isDraining(), true);
  w.queue.push({ hub: 'm1', id: 'M1-NEXT' });
  w.clock += 5 * MIN; w.finish('m1');
  let r;
  assert.doesNotThrow(() => { r = d.tick(); }, 'apply 예외가 판정기 밖으로 새면 안 됨');
  assert.equal(r.action, 'apply-failed');
  assert.equal(r.reason, 'apply-throw');
  assert.equal(d.isDraining(), false);
  assert.equal(w.statuses.at(-1), null, '비우기 해제 공개');
  assert.ok(logs.some((m) => /apply-throw/.test(m) && /EACCES/.test(m)), '로그 1줄');
  // 1h · 2h 뒤에도 갇히지 않음 · 다음 tick 에 집기 재개
  w.clock += 60 * MIN;
  assert.equal(d.tick().action, 'none');
  assert.equal(d.isDraining(), false);
  w.clock += 60 * MIN;
  assert.equal(d.tick().action, 'none');
  assert.deepEqual(w.dispatch(['m1']), ['M1-NEXT']);
});

// M2-1217-L (리뷰 nit 2): preflight 가 계속 실패하는 같은 sha 는 다시 돌리지 않는다 · 새 sha 면 다시 시도.
test('(b) preflight 실패 sha 는 재시도 안 함 · 일감 집기는 계속 · 새 sha 오면 다시 preflight', () => {
  let preflightRuns = 0;
  let detected = { changed: true, newSha: '1111111', fileSha: 'aaaaaaaaaaaa' };
  const d = createSelfUpdateDrainer({
    now: () => 0,
    runTimeoutMs: RUN_TIMEOUT_MS,
    busyHubs: () => [],
    pendingClaims: () => 0,
    detect: () => detected,
    preflight: () => { preflightRuns++; return detected.fileSha === 'aaaaaaaaaaaa' ? { ok: false, stage: 'selftest' } : { ok: true }; },
    forceTimeout: () => {},
    apply: () => ({ applied: true }),
  });
  assert.equal(d.poll().action, 'preflight-failed');
  assert.equal(d.isDraining(), false);
  assert.deepEqual(d.poll(), { action: 'none', reason: 'preflight-blocked-sha' });
  assert.deepEqual(d.poll(), { action: 'none', reason: 'preflight-blocked-sha' });
  assert.equal(preflightRuns, 1, '같은 sha 는 preflight 1번만');
  assert.equal(d.isDraining(), false);
  detected = { changed: true, newSha: '2222222', fileSha: 'bbbbbbbbbbbb' };
  assert.equal(d.poll().action, 'apply');
  assert.equal(preflightRuns, 2);
});

// ── (c) 갱신이 없으면 동작 변화 없음 ─────────────────────────────────────────
test('(c) 갱신 없음 → 비우기 없음 · 일감 집기 그대로 · claim 형식 그대로(started 만 pid 덧붙음)', () => {
  const w = makeWorld();
  w.queue.push({ hub: 'm1', id: 'M1-A' });
  const r = w.drainer.poll();
  assert.equal(r.action, 'none');
  assert.equal(w.drainer.isDraining(), false);
  assert.equal(w.drainer.tick().action, 'none');
  assert.deepEqual(w.dispatch(['m1']), ['M1-A']);
  assert.equal(w.statuses.length, 0, 'status 공개 없음');
  assert.deepEqual(selfUpdateDrainFields(null), { draining: false });
  // claim note: done/blocked 는 그대로, started 는 끝에 ` · pid=N` 만 추가 (중복 추가 안 함)
  const doneNote = 'runner-v8.11.13+aaaaaaa cmux-split · 리포트 확인 m1/M1-A-report.md · model=opus';
  assert.equal(claimNoteWithPid('done', doneNote, 7), doneNote);
  assert.equal(claimNoteWithPid('blocked', 'timeout 60m', 7), 'timeout 60m');
  assert.equal(claimNoteWithPid('started', 'runner-v8.11.13+aaaaaaa · cmux-split', 7), 'runner-v8.11.13+aaaaaaa · cmux-split · pid=7');
  assert.equal(claimNoteWithPid('started', 'x · pid=7', 9), 'x · pid=7');
  assert.equal(w.claims[0].note, 'runner-v8.11.13+aaaaaaa · cmux-split · model=opus · pid=4242');
});

// ── (d) draining 동안 runner-status 필드 · 재기동 뒤 사라짐 ─────────────────────
test('(d) 비우는 중 all.json 에 draining·since·waiting_for·new_sha · 재기동 뒤 draining=false', () => {
  const w = makeWorld();
  w.queue.push({ hub: 'm1', id: 'M1-A' }, { hub: 'm3', id: 'M3-A' });
  w.dispatch(['m1', 'm3']);
  w.update = { newSha: 'eeeeeee', fileSha: '0123456789ab', target: 'hub-runner-v8.11.mjs' };
  w.drainer.poll();
  const f = selfUpdateDrainFields(w.drainer.status());
  assert.equal(f.draining, true);
  assert.equal(f.drain.since, '2026-12-17T22:08:00.000Z');
  assert.deepEqual(f.drain.waiting_for, ['m1', 'm3']);
  assert.equal(f.drain.new_sha, 'eeeeeee');
  assert.equal(f.drain.target, 'hub-runner-v8.11.mjs');
  // onStatus(=writeHeartbeat) 가 감지 즉시 불렸다
  assert.ok(w.statuses.length >= 1 && w.statuses[0].new_sha === 'eeeeeee');
  // m1 끝나면 waiting_for 갱신 공개
  w.finish('m1');
  w.drainer.tick();
  assert.deepEqual(w.statuses.at(-1).waiting_for, ['m3']);
  w.finish('m3');
  assert.equal(w.drainer.tick().action, 'apply');
  // 재기동 = 새 프로세스 = 새 판정기 (origin 과 같아져 갱신 없음)
  const after = makeWorld();
  after.drainer.poll();
  assert.equal(after.drainer.status(), null);
  assert.deepEqual(selfUpdateDrainFields(after.drainer.status()), { draining: false });
});

// ── 러너 본체 배선 확인 (소스 판정) ─────────────────────────────────────────
test('배선: tick 허브 루프가 pickNext 전에 비우기를 보고 · 옛 "모두 쉴 때만" 보류는 없어짐 · all.json 에 필드', () => {
  const src = fs.readFileSync(RUNNER, 'utf8');
  const gate = src.indexOf('if (selfUpdateDrainGate(hub)) continue;');
  const pick = src.indexOf('const item = pickNext(hub);');
  assert.ok(gate > 0 && pick > gate, 'draining 가드가 pickNext 앞에 있어야 함');
  assert.equal(src.includes("log('self-update', `보류 · busy=${busy.size}"), false, '옛 busy 보류 경로 제거');
  assert.match(src, /\.\.\.selfUpdateDrainFields\(selfUpdateDrainStatus\)/);
  assert.match(src, /const RUNNER_VERSION = computeRunnerVersion\(RUNNER_VERSION_BASE, REPO_ROOT\);/);
  assert.match(src, /note = claimNoteWithPid\(state, note\);/);
  assert.match(src, /runTimeoutMs: cfg\.run_timeout_ms,/, '비우기 상한 = 기존 run_timeout_ms 그대로');
});

test('러너 셀프테스트 --selftest-selfupdate-busy-wait (임시 HOME) 통과', () => {
  const r = spawnSync(process.execPath, [RUNNER, '--selftest-selfupdate-busy-wait'], {
    env: { ...process.env, HOME: TMP_HOME },
    encoding: 'utf8',
    timeout: 60_000,
  });
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  assert.match(r.stdout, /OK · busy 중 비우기 · 끝난 뒤 apply/);
});

// M2-1217-L (리뷰 nit 1): 소스 위치가 아니라 동작으로 — 러너 본체의 실제 가드(isSelfUpdateDraining → selfUpdateDrainGate)를
//   비우는 중 상태로 돌려 pickNext 까지 가지 않는지 · apply 예외 뒤 다시 집는지 본다.
test('배선(동작): 러너 셀프테스트 --selftest-selfupdate-drain-gate (임시 HOME) 통과', () => {
  const r = spawnSync(process.execPath, [RUNNER, '--selftest-selfupdate-drain-gate'], {
    env: { ...process.env, HOME: TMP_HOME },
    encoding: 'utf8',
    timeout: 60_000,
  });
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  assert.match(r.stdout, /OK · 비우는 중 pickNext 앞에서 건너뜀 · apply 예외면 집기 재개/);
});


// ── M2-1217-Q (R0-1217-NA nit 5 · 6 · 7) ─────────────────────────────────────
test('nit 5: preflight 셀프테스트 목록에 drain-gate · busy-wait · m1213v-append-keep 이 모두 있다', () => {
  const src = fs.readFileSync(RUNNER, 'utf8');
  const a = src.indexOf('const DEFAULT_SELF_UPDATE_PREFLIGHT = [');
  const b = src.indexOf('];', a);
  const list = src.slice(a, b);
  for (const f of ['--selftest-selfupdate-drain-gate', '--selftest-selfupdate-busy-wait', '--selftest-m1213v-append-keep']) {
    assert.ok(list.includes(`'${f}'`), `${f} 가 preflight 목록에 없음`);
  }
  assert.match(src, /const RUNNER_VERSION_BASE = 'v8\.11\.14';/);
});

test('nit 7: 일시 실패(시간 초과 · 네트워크)는 sha 를 기억하지 않고 다음 감지 때 다시 preflight', () => {
  assert.equal(isTransientPreflightFailure({ ok: false, stage: 'selftest:x', log: ['selftest x → status=? '] }), true);
  assert.equal(isTransientPreflightFailure({ ok: false, stage: 'selftest:x', log: ['selftest x → status=1 '], stderr: 'fatal: unable to access: Could not resolve host: github.com' }), true);
  assert.equal(isTransientPreflightFailure({ ok: false, stage: 'selftest:x', log: ['selftest x → status=1 FAIL · 줄 없음'], stderr: 'AssertionError' }), false);
  assert.equal(isTransientPreflightFailure({ ok: false, stage: 'node-check', log: ['node --check a.mjs → status=1'], stderr: 'SyntaxError' }), false);
  assert.equal(isTransientPreflightFailure({ ok: true, log: [] }), false);

  let runs = 0;
  let transient = true;
  const d = createSelfUpdateDrainer({
    now: () => 0,
    runTimeoutMs: RUN_TIMEOUT_MS,
    busyHubs: () => [],
    pendingClaims: () => 0,
    detect: () => ({ changed: true, newSha: '1111111', fileSha: 'aaaaaaaaaaaa' }),
    preflight: () => { runs++; return transient ? { ok: false, stage: 'selftest:x', transient: true } : { ok: true }; },
    forceTimeout: () => {},
    apply: () => ({ applied: true }),
  });
  assert.deepEqual(d.poll(), { action: 'preflight-failed', stage: 'selftest:x', transient: true });
  assert.equal(d.poll().action, 'preflight-failed', '같은 sha 라도 일시 실패면 다시 preflight');
  assert.equal(runs, 2);
  transient = false;
  assert.equal(d.poll().action, 'apply', '네트워크 돌아오면 같은 sha 로 진행');
  assert.equal(runs, 3);
});

test('nit 6: 심링크 바꾼 뒤 pending 기록이 던지면 심링크를 옛 대상으로 되돌리고 재기동 안 함', () => {
  const dir = fs.mkdtempSync(path.join(TMP_HOME, 'swap-'));
  const link = path.join(dir, 'hub-runner.mjs');
  const oldT = path.join(dir, 'old.mjs');
  const newT = path.join(dir, 'new.mjs');
  fs.writeFileSync(oldT, '');
  fs.writeFileSync(newT, '');
  fs.symlinkSync(oldT, link);
  const ensureSymlink = ({ linkPath, targetPath }) => {
    const prev = fs.readlinkSync(linkPath);
    if (prev === targetPath) return { changed: false, prev };
    fs.rmSync(linkPath);
    fs.symlinkSync(targetPath, linkPath);
    return { changed: true, prev };
  };
  const base = { ensureSymlink, linkPath: link, nextPath: newT, prevAbs: oldT, payload: { x: 1 } };

  // (a) pending 실패 → 되돌림
  let r = selfUpdateSwapAndRecord({ ...base, writePending: () => { throw new Error('EACCES'); } });
  assert.equal(r.applied, false);
  assert.equal(r.reason, 'pending-write-error');
  assert.equal(r.reverted, true);
  assert.equal(fs.readlinkSync(link), oldT, '심링크가 옛 대상으로 돌아와야 함');

  // (b) 정상 → 새 대상 + pending 1회
  let writes = 0;
  r = selfUpdateSwapAndRecord({ ...base, writePending: () => { writes++; } });
  assert.equal(r.applied, true);
  assert.equal(writes, 1);
  assert.equal(fs.readlinkSync(link), newT);

  // (c) 되돌리기도 실패 → pending 재기록 성공이면 재기동 진행 (다음 기동 롤백 안전망 유지)
  fs.rmSync(link); fs.symlinkSync(oldT, link);
  let n = 0;
  let calls = 0;
  r = selfUpdateSwapAndRecord({
    ...base,
    ensureSymlink: (a) => { calls++; if (calls === 2) throw new Error('EPERM revert'); return ensureSymlink(a); },
    writePending: () => { n++; if (n === 1) throw new Error('EIO once'); },
  });
  assert.equal(r.applied, true);
  assert.equal(r.pendingRetried, true);
  assert.equal(n, 2);

  // (d) 심링크 교체 자체 실패 → symlink-error (pending 안 씀)
  let pw = 0;
  r = selfUpdateSwapAndRecord({ ...base, ensureSymlink: () => { throw new Error('ENOENT'); }, writePending: () => { pw++; } });
  assert.equal(r.reason, 'symlink-error');
  assert.equal(pw, 0);
});

test('nit 6 배선: selfUpdateApply 가 selfUpdateSwapAndRecord 를 쓰고 · preflight 일시 실패는 blocked event 없이 돌아간다', () => {
  const src = fs.readFileSync(RUNNER, 'utf8');
  const a = src.indexOf('function selfUpdateApply(drain) {');
  const body = src.slice(a, src.indexOf('\n}\n', a));
  assert.ok(body.includes('selfUpdateSwapAndRecord({'), 'selfUpdateApply → selfUpdateSwapAndRecord');
  assert.ok(body.includes('if (!r.applied) return r;'));
  const p = src.indexOf('function selfUpdatePreflightForDrain(');
  const pbody = src.slice(p, src.indexOf('\n}\n', p));
  const t = pbody.indexOf('isTransientPreflightFailure(pre)');
  const w = pbody.indexOf('selfUpdateWriteBlocked(');
  assert.ok(t > 0 && w > t, '일시 실패 판정이 blocked event 쓰기보다 앞');
});

test.after(() => { try { fs.rmSync(TMP_HOME, { recursive: true, force: true }); } catch { /* noop */ } });
