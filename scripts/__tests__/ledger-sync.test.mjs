// M1-1217-C: 원장 자동 동기화 — 끝에서 끝까지 (가짜 relay 사본 · gh 흉내 · 진짜 GitHub 무접촉)
// 실행: node --test scripts/__tests__/ledger-sync.test.mjs
//   ① PR 머지 흉내 → 그 항목 자동으로 닫힘  ② claim done 흉내 → 닫힘  ③ 두 번 돌려도 커밋 안 생김  ④ OFF 면 아무것도 안 함
//   + push 가 앞질러지면 다시 받아 재시도 · held then(다음 단계) · ref 로 묶인 held 도 같이 닫힘
// LEDGER_E2E_LOG=<파일> 을 주면 회차별 로그를 그 파일에 남긴다(리포트용).
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { runOnce, syncPlan, evalCond, isResolved, indentOf } from '../ledger-sync.mjs';

const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const ID = ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid'];
const E2E_LOG = process.env.LEDGER_E2E_LOG;
const logLines = [];
const logger = (tag) => (s) => { logLines.push(`[${tag}] ${s}`); };

function basePlan() {
  return {
    updated_at: '2026-12-17T03:00:00+07:00',
    basis: { text: '시험', kyu_quote: '시험', at: '2026-12-17T03:00:00+07:00' },
    held: [
      { id: 'H-1217-01', title: '앞 일감 기다림', hub: 'unassigned', order: 1, req_ids: [], wait_kind: 'task', after: 'M9-1217-Z', resolves_when: ['claim:M9-1217-Z:done'] },
      { id: 'H-1217-02', title: '사람이 닫음', hub: 'oke', order: 2, req_ids: [], wait_kind: 'oke', resolves_when: ['manual'] },
      { id: 'H-1217-03', title: 'Kyu 실기 뒤 정리', hub: 'oke', order: 3, req_ids: [], wait_kind: 'kyu', ref: 'K-1217-01', resolves_when: ['manual'] },
    ],
    changes: [],
    kyu_todo: [
      { id: 'K-1217-01', kind: '실기', title: '머지되면 끝나는 실기', what: '', status: '', how: '', req_ids: [], kyu_quote: '', resolves_when: ['pr:storeport#594:merged'] },
      { id: 'K-1217-02', kind: '결정', title: '사람이 닫는 결정', what: '', status: '', how: '', req_ids: [], kyu_quote: '', resolves_when: ['manual'] },
    ],
    next: [],
  };
}

describe('조건 판정 (순수)', () => {
  const facts = { prMerged: (r, n) => r === 'storeport' && n === 594, claimDone: (id) => id === 'A1-0101-A', channelPathApprovedAfter: () => null, proposalPicked: () => false, fileExists: (p) => p === 'x/y.md' };
  it('조건 꼴마다 true/false/null', () => {
    assert.equal(evalCond('pr:storeport#594:merged', facts), true);
    assert.equal(evalCond('pr:fork#1:merged', facts), false);
    assert.equal(evalCond('claim:A1-0101-A:done', facts), true);
    assert.equal(evalCond('channel:path-approved-after:2026-12-17T00:00:00Z', facts), null);
    assert.equal(evalCond('channel:proposal-picked:BB-20261217-0254-ae3d', facts), false);
    assert.equal(evalCond('file-exists:x/y.md', facts), true);
    assert.equal(evalCond('manual', facts), false);
    assert.equal(evalCond('엉터리', facts), null);
  });
  it('전부 true 일 때만 끝 · 확인 불가(null)가 섞이면 닫지 않음 · manual 은 절대 안 닫힘', () => {
    assert.equal(isResolved({ resolves_when: ['pr:storeport#594:merged', 'claim:A1-0101-A:done'] }, facts), true);
    assert.equal(isResolved({ resolves_when: ['pr:storeport#594:merged', 'channel:path-approved-after:2026-12-17T00:00:00Z'] }, facts), false);
    assert.equal(isResolved({ resolves_when: ['manual'] }, facts), false);
    assert.equal(isResolved({}, facts), false);
  });
  it('held then = 지우지 않고 다음 단계로 · ref 로 kyu_todo 를 가리키는 held 는 같이 닫힘', () => {
    const p = basePlan();
    p.held[0].then = { wait_kind: 'free', after: '빈 허브', resolves_when: ['manual'] };
    const f = { ...facts, claimDone: (id) => id === 'M9-1217-Z' };
    const { plan, closed } = syncPlan(p, f, { nowIso: '2026-12-17T04:00:00.000Z' });
    assert.deepEqual(closed.map((c) => [c.id, c.advanced]), [['K-1217-01', false], ['H-1217-01', true], ['H-1217-03', false]]);
    const h1 = plan.held.find((h) => h.id === 'H-1217-01');
    assert.equal(h1.wait_kind, 'free'); assert.deepEqual(h1.resolves_when, ['manual']); assert.equal(h1.then, undefined);
    assert.equal(plan.held.some((h) => h.id === 'H-1217-03'), false);
    assert.equal(plan.changes.length, 3); assert.equal(plan.changes[0].kind, 'close'); assert.equal(plan.changes[0].origin, 'ledger-sync');
    assert.equal(plan.updated_at, '2026-12-17T04:00:00.000Z');
    assert.equal(plan.basis.at, p.basis.at, 'basis.at 은 오케 손 기록 시각 그대로');
  });
  it('들여쓰기는 원래 파일을 따른다', () => { assert.equal(indentOf('{\n "a": 1}'), 1); assert.equal(indentOf('{\n  "a": 1}'), 2); });
});

describe('끝에서 끝까지 — 가짜 relay 사본', () => {
  let tmp; let origin; let seed; let gh; let merged; let stateDir; let workDir;
  const opts = (tag, extra = {}) => ({ stateDir, workDir, remote: origin, ghBin: gh, channelRemote: path.join(tmp, 'no-channel.git'), log: logger(tag), now: () => new Date('2026-12-17T04:10:00Z'), ...extra });
  const originPlan = () => JSON.parse(execFileSync('git', ['-C', origin, 'show', 'main:ledger/plan.json'], { encoding: 'utf8' }));
  const originHead = () => git(origin, 'rev-parse', 'main');
  const seedPush = (rel, body, msg) => {
    git(seed, 'pull', '-q', '--rebase', 'origin', 'main');
    fs.mkdirSync(path.dirname(path.join(seed, rel)), { recursive: true });
    fs.writeFileSync(path.join(seed, rel), body);
    git(seed, 'add', rel); git(seed, ...ID, 'commit', '-q', '-m', msg); git(seed, 'push', '-q', 'origin', 'HEAD:main');
  };

  before(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ledger-sync-'));
    origin = path.join(tmp, 'origin.git');
    seed = path.join(tmp, 'seed');
    stateDir = path.join(tmp, 'state');
    workDir = path.join(stateDir, 'relay');
    merged = path.join(tmp, 'merged.txt');
    fs.writeFileSync(merged, '');
    gh = path.join(tmp, 'gh');
    // gh 흉내: `gh pr view N -R owner/repo --json state -q .state` → merged.txt 에 "owner/repo#N" 줄이 있으면 MERGED
    fs.writeFileSync(gh, `#!/bin/bash\n[ "$1 $2" = "pr view" ] || exit 9\nif grep -qx "$5#$3" "${merged}"; then echo MERGED; else echo OPEN; fi\n`, { mode: 0o755 });
    execFileSync('git', ['init', '-q', '--bare', '-b', 'main', origin]);
    execFileSync('git', ['init', '-q', '-b', 'main', seed]);
    fs.mkdirSync(path.join(seed, 'ledger'), { recursive: true });
    fs.mkdirSync(path.join(seed, 'status/claims'), { recursive: true });
    fs.writeFileSync(path.join(seed, 'ledger/plan.json'), `${JSON.stringify(basePlan(), null, 1)}\n`);
    fs.writeFileSync(path.join(seed, 'status/claims/.keep'), '');
    git(seed, 'add', '.'); git(seed, ...ID, 'commit', '-q', '-m', 'seed');
    git(seed, 'remote', 'add', 'origin', origin); git(seed, 'push', '-q', 'origin', 'main');
  });
  after(() => {
    if (E2E_LOG) fs.writeFileSync(E2E_LOG, `${logLines.join('\n')}\n`);
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('⓪ 처음 돌기: 닫을 것 없음 → health 칸 · 경고 파일만 한 번 커밋', () => {
    const r = runOnce(opts('0-처음'));
    assert.equal(r.result, 'committed');
    assert.deepEqual(r.closed, []);
    assert.equal(typeof originPlan().health.ok, 'boolean');
    assert.match(git(origin, 'log', '-1', '--format=%s', 'main'), /^ledger-sync: 닫은 것 없음/);
  });

  it('① PR 머지 흉내 → K-1217-01 과 그것을 가리키는 held 가 자동으로 닫힘', () => {
    fs.writeFileSync(merged, 'CuriocityDevAi/storeport#594\n');
    const r = runOnce(opts('1-PR머지'));
    assert.equal(r.result, 'committed');
    assert.deepEqual(r.closed.map((c) => c.id), ['K-1217-01', 'H-1217-03']);
    const p = originPlan();
    assert.deepEqual(p.kyu_todo.map((t) => t.id), ['K-1217-02']);
    assert.equal(p.held.some((h) => h.id === 'H-1217-03'), false);
    assert.match(p.changes[0].item, /K-1217-01 닫힘/);
    assert.match(git(origin, 'log', '-1', '--format=%s', 'main'), /^ledger-sync: 2개 닫음 \(K-1217-01 H-1217-03\)/);
  });

  it('② claim done 흉내 → H-1217-01 닫힘', () => {
    seedPush('status/claims/M9-1217-Z.json', JSON.stringify({ id: 'M9-1217-Z', hub: 'm9', state: 'done', at: '2026-12-17T03:30:00.000Z' }), 'claim(m9): M9-1217-Z done');
    const r = runOnce(opts('2-claim'));
    assert.equal(r.result, 'committed');
    assert.deepEqual(r.closed.map((c) => c.id), ['H-1217-01']);
    assert.deepEqual(originPlan().held.map((h) => h.id), ['H-1217-02']);
  });

  it('③ 한 번 더 돌려도 커밋이 생기지 않음(멱등)', () => {
    const head = originHead();
    const r1 = runOnce(opts('3-멱등-1'));
    const r2 = runOnce(opts('3-멱등-2'));
    assert.equal(r1.result, 'no-change'); assert.equal(r2.result, 'no-change');
    assert.equal(originHead(), head);
  });

  it('④ OFF 파일이 있으면 아무것도 안 함 (닫을 것이 생겨도)', () => {
    seedPush('ledger/plan.json', `${JSON.stringify({ ...originPlan(), kyu_todo: [...originPlan().kyu_todo, { id: 'K-1217-09', kind: '실기', title: '곧 닫힐 것', req_ids: [], resolves_when: ['file-exists:ledger/plan.json'] }] }, null, 1)}\n`, '오케 손 기록');
    const head = originHead();
    fs.writeFileSync(path.join(stateDir, 'OFF'), 'test\n');
    const r = runOnce(opts('4-OFF'));
    assert.equal(r.result, 'off');
    assert.equal(originHead(), head);
    fs.rmSync(path.join(stateDir, 'OFF'));
  });

  it('⑤ push 가 앞질러지면 다시 받아 처음부터 계산해 올림 (오케 손 기록을 덮지 않음)', () => {
    let raced = false;
    const r = runOnce(opts('5-경합', {
      beforePush: () => { if (!raced) { raced = true; seedPush('ledger/race.txt', 'x\n', '오케 다른 커밋'); } },
    }));
    assert.equal(r.result, 'committed');
    assert.equal(r.tries, 2);
    assert.deepEqual(r.closed.map((c) => c.id), ['K-1217-09']);
    assert.ok(fs.existsSync(path.join(workDir, 'ledger/race.txt')), '앞지른 커밋 위에 올림');
    assert.equal(git(origin, 'log', '-2', '--format=%s', 'main').split('\n')[1], '오케 다른 커밋');
  });
});

describe('ds sync on|off|status (OFF 파일 · 설계심 설정 안 읽음)', () => {
  const DS = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../ds.sh');
  const ds = (st, ...a) => execFileSync('bash', [DS, 'sync', ...a], { encoding: 'utf8', env: { ...process.env, LEDGER_SYNC_STATE: st } });
  it('off → OFF 파일 · status 꺼짐 · on → 지움 · runOnce 는 OFF 를 본다', () => {
    const st = fs.mkdtempSync(path.join(os.tmpdir(), 'ledger-ds-'));
    try {
      assert.match(ds(st, 'off'), /꺼짐/);
      assert.ok(fs.existsSync(path.join(st, 'OFF')));
      assert.match(ds(st, 'status'), /^꺼짐/);
      assert.equal(runOnce({ stateDir: st, workDir: path.join(st, 'none'), log: () => {} }).result, 'off');
      ds(st, 'on');
      assert.equal(fs.existsSync(path.join(st, 'OFF')), false);
      assert.doesNotMatch(ds(st, 'status'), /^꺼짐/);
    } finally { fs.rmSync(st, { recursive: true, force: true }); }
  });
});
