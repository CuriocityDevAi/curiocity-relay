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
import { execFileSync, spawnSync } from 'node:child_process';
import { runOnce, syncPlan, evalCond, isResolved, indentOf, realFacts, parseArgs } from '../ledger-sync.mjs';
import { validatePlan } from '../watch/plan.mjs';
import { checkPlan, healthOf } from '../ledger-check.mjs';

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
  it('H-09 (M0-1217-C blocker): then 에 resolves_when 이 없는 held 는 건드리지 않는다 — 두 회차 지나도 단계가 남음', () => {
    const p = basePlan();
    p.held[0].then = { wait_kind: 'free', after: '빈 허브' }; // 끝 조건 빠뜨림
    const f = { ...facts, claimDone: (id) => id === 'M9-1217-Z' };
    const r1 = syncPlan(p, f, { nowIso: '2026-12-17T04:00:00.000Z' });
    assert.equal(r1.closed.some((c) => c.id === 'H-1217-01'), false, '1회차: 손대지 않음');
    const r2 = syncPlan(r1.plan, f, { nowIso: '2026-12-17T04:10:00.000Z' });
    const h1 = r2.plan.held.find((h) => h.id === 'H-1217-01');
    assert.ok(h1, '2회차: 아직 남아 있음');
    assert.deepEqual(h1.then, { wait_kind: 'free', after: '빈 허브' }, '다음 단계도 그대로');
    assert.deepEqual(h1.resolves_when, ['claim:M9-1217-Z:done']);
  });
  it('검사 오류 항목(id 없음 · 모르는 조건 · 중복 id)은 조건이 맞아도 닫지 않는다', () => {
    const p = basePlan();
    delete p.kyu_todo[0].id; // id 없음 + 머지됨
    p.held[0].resolves_when = ['claim:M9-1217-Z:done', '엉터리'];
    p.kyu_todo.push({ id: 'K-1217-02', kind: '결정', title: '중복', req_ids: [], resolves_when: ['file-exists:x/y.md'] });
    const f = { ...facts, claimDone: () => true, fileExists: () => true };
    const { closed } = syncPlan(p, f, { nowIso: '2026-12-17T04:00:00.000Z' });
    assert.deepEqual(closed, []);
  });
  it('nit 3: ref 로 닫히는 held 도 then 이 있으면 다음 단계로 (ref 는 뗀다)', () => {
    const p = basePlan();
    p.held[2].then = { wait_kind: 'oke', after: 'Kyu 실기 뒤 오케 정리', resolves_when: ['manual'] };
    const { plan, closed } = syncPlan(p, facts, { nowIso: '2026-12-17T04:00:00.000Z' });
    assert.deepEqual(closed.map((c) => [c.id, c.advanced]), [['K-1217-01', false], ['H-1217-03', true]]);
    const h3 = plan.held.find((h) => h.id === 'H-1217-03');
    assert.equal(h3.wait_kind, 'oke'); assert.equal(h3.ref, undefined); assert.deepEqual(h3.resolves_when, ['manual']);
  });
  it('nit 2: 닫은 뒤 plan 이 tower validatePlan 에서 changes 오류를 늘리지 않는다 (kind=close)', () => {
    const { plan } = syncPlan(basePlan(), facts, { nowIso: '2026-12-17T04:00:00.000Z' });
    assert.equal(plan.changes[0].kind, 'close');
    assert.deepEqual(validatePlan(plan).filter((e) => e.startsWith('changes')), []);
  });
  it('nit 4: claim 은 state 만 본다 — state:started + status:done 은 닫지 않음', () => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ledger-claim-'));
    try {
      fs.mkdirSync(path.join(d, 'status/claims'), { recursive: true });
      fs.writeFileSync(path.join(d, 'status/claims/A1-0101-A.json'), JSON.stringify({ id: 'A1-0101-A', state: 'started', status: 'done' }));
      fs.writeFileSync(path.join(d, 'status/claims/A1-0101-B.json'), JSON.stringify({ id: 'A1-0101-B', state: 'done' }));
      const f = realFacts({ workDir: d });
      assert.equal(f.claimDone('A1-0101-A'), false);
      assert.equal(f.claimDone('A1-0101-B'), true);
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  });
  it('R0-1217-Q blocker: 오케가 기다림을 바꿨는데 옛 끝 조건(이미 머지된 #596)이 남은 held 는 덮어쓰지 않는다', () => {
    const p = basePlan();
    p.held.push({
      id: 'H-1217-04', title: '손님 화면에 쌓인 포인트가 0 으로 덮이는 것', hub: 'oke', order: 4, req_ids: [], wait_kind: 'oke',
      after: 'M2-1217-O', waiting_for: 'storeport #600 리뷰(M2-1217-O) → 개발 서버 배포 → Kyu 실기',
      resolves_when: ['pr:storeport#596:merged'],
      then: { wait_kind: 'oke', after: '오케: storeport #596 머지 뒤 닫기 확인', waiting_for: '(기다리던 것이 풀림)', resolves_when: ['manual'] },
    });
    const f = { ...facts, prMerged: (r, n) => r === 'storeport' && (n === 594 || n === 596) };
    const before = structuredClone(p.held[3]);
    const { plan, closed } = syncPlan(p, f, { nowIso: '2026-12-17T04:00:00.000Z' });
    assert.equal(closed.some((c) => c.id === 'H-1217-04'), false, '옛 조건이 참이어도 손대지 않음');
    assert.deepEqual(plan.held.find((h) => h.id === 'H-1217-04'), before, '오케가 적은 after · waiting_for 그대로');
  });
  it('R0-1217-W blocker: after 를 옮겼는데 waiting_for 에 끝난 번호가 남은 held(H-16 · H-17 모양)는 다음 단계로 넘기지 않고 경고로', () => {
    const p = basePlan();
    p.held.push(
      { id: 'H-1217-16', title: 'relay #316 고침', hub: 'm1', order: 1, req_ids: [], wait_kind: 'oke', after: 'R0-1217-W', waiting_for: 'M1-1217-M 착지(head fa2ccaa) → R0-1217-W 재리뷰 → 머지', resolves_when: ['claim:M1-1217-M:done'], then: { wait_kind: 'oke', after: 'R0-1217-W', resolves_when: ['manual'] } },
      { id: 'H-1217-17', title: '뒤 일감', hub: 'm0', order: 2, req_ids: [], wait_kind: 'task', after: 'M0-1217-K', waiting_for: 'M1-1217-L 착지 → M0-1217-K 발부', resolves_when: ['claim:M1-1217-L:done'] },
    );
    // 끝난 것은 M1-1217-M · M1-1217-L 뿐 (다른 조건은 거짓) — 이 둘이 넘어가지 않으면 plan 은 바이트 그대로
    const f = { ...facts, prMerged: () => false, claimDone: (id) => id === 'M1-1217-M' || id === 'M1-1217-L' };
    const raw = JSON.stringify(p, null, 2);
    const { plan, closed } = syncPlan(p, f, { nowIso: '2026-12-17T05:00:00.000Z' });
    assert.deepEqual(closed, [], '닫힘 · 다음 단계로 0');
    assert.equal(JSON.stringify(plan, null, 2), raw, 'plan 바이트 그대로');
    const h = healthOf(checkPlan(plan));
    for (const id of ['H-1217-16', 'H-1217-17']) assert.ok(h.mismatches.some((m) => m.includes(id)), `${id} 는 경고 파일로`);
  });
  it('덤 3: 다음 단계로 넘길 때 옛 after · waiting_for 를 changes 줄에 남긴다', () => {
    const p = basePlan();
    p.held[0].waiting_for = 'M9-1217-Z 진행 중';
    p.held[0].then = { wait_kind: 'oke', after: '오케: 머지 확인', resolves_when: ['manual'] };
    const f = { ...facts, claimDone: (id) => id === 'M9-1217-Z' };
    const { plan } = syncPlan(p, f, { nowIso: '2026-12-17T04:00:00.000Z' });
    const line = plan.changes.find((c) => c.item.startsWith('H-1217-01'));
    assert.match(line.item, /옛 after: M9-1217-Z/); assert.match(line.item, /옛 waiting_for: M9-1217-Z 진행 중/);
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

  it('⓪ 처음 돌기: 닫을 것 없음 → 경고 파일만 한 번 커밋 (plan.json 은 그대로)', () => {
    const before = git(origin, 'rev-parse', 'main:ledger/plan.json');
    const r = runOnce(opts('0-처음'));
    assert.equal(r.result, 'committed');
    assert.deepEqual(r.closed, []);
    assert.equal(git(origin, 'rev-parse', 'main:ledger/plan.json'), before);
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

  it('nit 1: 닫을 것 없이 claim done 만 2개 들어옴 → plan.json 커밋 0 (stale_min 은 경고 파일에만)', () => {
    const planBlob = git(origin, 'rev-parse', 'main:ledger/plan.json');
    const head0 = originHead();
    seedPush('status/claims/M9-1217-X.json', JSON.stringify({ id: 'M9-1217-X', hub: 'm9', state: 'done', at: '2026-12-17T07:30:00.000Z' }), 'claim(m9): X done');
    runOnce(opts('n1-a'));
    seedPush('status/claims/M9-1217-Y.json', JSON.stringify({ id: 'M9-1217-Y', hub: 'm9', state: 'done', at: '2026-12-17T08:30:00.000Z' }), 'claim(m9): Y done');
    runOnce(opts('n1-b'));
    assert.equal(git(origin, 'rev-parse', 'main:ledger/plan.json'), planBlob, 'plan.json 블롭 그대로');
    assert.equal(git(origin, 'log', '--format=%H', `${head0}..main`, '--', 'ledger/plan.json'), '', 'plan.json 을 바꾼 커밋 0');
    assert.match(git(origin, 'show', 'main:ledger/ledger-alerts.md'), /손 기록 낡음: \d+분/);
    assert.equal(originPlan().health?.stale_min, undefined, 'plan.json health 에 stale_min 없음');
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

// M2-1217-AI: 인자 파싱 — --help 를 못 알아듣고 진짜 동기화를 돌린 사고(H-1217-04 · d75027ae) 재발 방지
//   모르는 말 · 값 빠진 옵션 = 실행 0(가짜 원격 커밋 0 · state 폴더 안 생김) · 아는 옵션은 그대로 돈다(대조군)
describe('CLI 인자 — 모르는 말은 실행하지 않는다', () => {
  const SCRIPT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../ledger-sync.mjs');
  let tmp; let origin; let gh;
  const cli = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', env: { ...process.env, HOME: tmp, LEDGER_SYNC_GH: gh } });
  const commits = () => Number(git(origin, 'rev-list', '--count', 'main'));
  before(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ledger-sync-cli-'));
    origin = path.join(tmp, 'origin.git');
    const seed = path.join(tmp, 'seed');
    gh = path.join(tmp, 'gh');
    fs.writeFileSync(gh, '#!/bin/bash\necho OPEN\n', { mode: 0o755 });
    execFileSync('git', ['init', '-q', '--bare', '-b', 'main', origin]);
    execFileSync('git', ['init', '-q', '-b', 'main', seed]);
    fs.mkdirSync(path.join(seed, 'ledger'), { recursive: true });
    fs.mkdirSync(path.join(seed, 'status/claims'), { recursive: true });
    fs.writeFileSync(path.join(seed, 'ledger/plan.json'), `${JSON.stringify(basePlan(), null, 1)}\n`);
    fs.writeFileSync(path.join(seed, 'status/claims/.keep'), '');
    git(seed, 'add', '.'); git(seed, ...ID, 'commit', '-q', '-m', 'seed');
    git(seed, 'remote', 'add', 'origin', origin); git(seed, 'push', '-q', 'origin', 'main');
  });
  after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const base = (sd) => ['--remote', origin, '--state-dir', sd, '--channel-remote', path.join(tmp, 'no-channel.git')];

  it('parseArgs: 아는 옵션 · help · 모르는 옵션 · 값 빠짐', () => {
    assert.deepEqual(parseArgs(['--remote', 'r', '--no-push', '--dry-run', '--gh', 'g']), { opts: { remote: 'r', noPush: true, dryRun: true, ghBin: 'g' } });
    assert.deepEqual(parseArgs([]), { opts: {} });
    assert.deepEqual(parseArgs(['--remote', 'r', '-h']), { help: true });
    assert.match(parseArgs(['--dryrun']).error, /모르는 옵션: --dryrun/);
    assert.match(parseArgs(['--state-dir']).error, /--state-dir 에 값이 없음/);
    assert.match(parseArgs(['--state-dir', '--no-push']).error, /--state-dir 에 값이 없음/);
  });
  for (const [name, extra, code] of [
    ['--help', ['--help'], 0], ['-h', ['-h'], 0], ['--help 만(기본 경로 · HOME=임시)', null, 0],
    ['모르는 옵션 --dryrun', ['--dryrun'], 2], ['오타 --hepl', ['--hepl'], 2], ['값 빠짐 (맨 끝 --gh)', ['--gh'], 2], ['값 자리에 옵션 (--work-dir --no-push)', ['--work-dir', '--no-push'], 2],
  ]) {
    it(`${name} → 종료 ${code} · 가짜 원격 커밋 0 · state 폴더 안 생김`, () => {
      const sd = path.join(tmp, `state-${name.replace(/\W+/g, '_')}`);
      const n = commits();
      const r = cli(extra ? [...base(sd), ...extra] : ['--help']);
      assert.equal(r.status, code, r.stderr);
      if (code === 0) { assert.match(r.stdout, /^사용법: node scripts\/ledger-sync\.mjs/); assert.equal(r.stderr, ''); }
      else { assert.match(r.stderr, /^ledger-sync: .* — 아무것도 안 함\n사용법:/); assert.equal(r.stdout, ''); }
      assert.equal(commits(), n, '가짜 원격에 커밋 0');
      assert.equal(fs.existsSync(sd), false, 'state 폴더 안 생김');
      assert.equal(fs.existsSync(path.join(tmp, '.hub-runner')), false, '기본 state 폴더도 안 생김');
    });
  }
  it('대조군: 아는 옵션만이면 지금처럼 돈다 (--no-push · state 생김 · 원격 커밋 0)', () => {
    const sd = path.join(tmp, 'state-ok'); const n = commits();
    const r = cli([...base(sd), '--no-push']);
    assert.equal(r.status, 0, r.stderr + r.stdout);
    assert.equal(fs.existsSync(path.join(sd, 'last.json')), true);
    assert.equal(JSON.parse(fs.readFileSync(path.join(sd, 'last.json'), 'utf8')).result, 'committed');
    assert.equal(commits(), n, '--no-push 라 원격은 그대로');
  });
});
