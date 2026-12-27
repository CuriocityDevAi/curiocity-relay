// M1-1217-C: ledger/plan.json 검사기 — "Kyu 가 할 일"은 한 곳에만 · 끝나는 조건 · 낡음
// 실행: node --test scripts/__tests__/ledger-check.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkPlan, healthOf, alertsMarkdown, parseCond, latestDoneMs } from '../ledger-check.mjs';
import { validatePlan, readPlan } from '../watch/plan.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CHECK = path.join(ROOT, 'scripts/ledger-check.mjs');
const todo = (id, rw = ['manual'], extra = {}) => ({ id, kind: '실기', title: `할 일 ${id}`, req_ids: [], resolves_when: rw, ...extra });
const held = (id, rw = ['manual'], extra = {}) => ({ id, title: `보유 ${id}`, hub: 'oke', order: 1, req_ids: [], wait_kind: 'oke', resolves_when: rw, ...extra });
const plan = (o = {}) => ({ updated_at: '2026-12-17T04:00:00Z', basis: { text: 't', kyu_quote: 'q', at: '2026-12-17T04:00:00Z' }, changes: [], next: [], kyu_todo: [todo('K-1217-01')], held: [held('H-1217-01')], ...o });

describe('조건 꼴', () => {
  it('여섯 가지를 읽고 나머지는 거절', () => {
    assert.deepEqual(parseCond('pr:storeport#594:merged'), { kind: 'pr', raw: 'pr:storeport#594:merged', repo: 'storeport', n: 594 });
    assert.equal(parseCond('pr:CuriocityDevAi/agilo-medusa-pos-fork#360:merged').repo, 'CuriocityDevAi/agilo-medusa-pos-fork');
    assert.equal(parseCond('claim:M1-1217-B:done').id, 'M1-1217-B');
    assert.equal(parseCond('channel:path-approved-after:2026-12-17T05:20:00+09:00').kind, 'channel-path');
    assert.equal(parseCond('channel:proposal-picked:BB-20261217-0254-ae3d').bb, 'BB-20261217-0254-ae3d');
    assert.equal(parseCond('file-exists:m1/M1-1217-C-report.md').path, 'm1/M1-1217-C-report.md');
    assert.equal(parseCond('manual').kind, 'manual');
    for (const bad of ['pr:storeport#594', 'claim:m1:done', 'channel:path-approved-after:어제', 'file-exists:../etc/passwd', 'done', '']) assert.equal(parseCond(bad), null, bad);
  });
});

describe('checkPlan', () => {
  it('바른 원장은 오류 0', () => { assert.deepEqual(checkPlan(plan()).errors, []); });
  it('id 없음 · 꼴 틀림 · 중복', () => {
    const e = checkPlan(plan({ kyu_todo: [todo(undefined), todo('X-1'), todo('K-1217-01'), todo('K-1217-01')] })).errors.join('\n');
    assert.match(e, /kyu_todo\[0\]: id 없음/); assert.match(e, /id 꼴은 K-MMDD-NN/); assert.match(e, /id 중복/);
    assert.match(checkPlan(plan({ held: [held('K-1217-01')] })).errors.join('\n'), /id 꼴은 H-MMDD-NN|id 중복/);
  });
  it('resolves_when 없음 · 빈 배열 · 모르는 조건 · manual 섞음', () => {
    const e = checkPlan(plan({ kyu_todo: [todo('K-1217-01', null), todo('K-1217-02', []), todo('K-1217-03', ['머지되면']), todo('K-1217-04', ['manual', 'pr:fork#1:merged'])] })).errors.join('\n');
    assert.match(e, /K-1217-01: resolves_when 없음/); assert.match(e, /K-1217-02: resolves_when 없음/);
    assert.match(e, /모르는 조건 "머지되면"/); assert.match(e, /manual 은 혼자만/);
  });
  it('held 의 wait_kind=kyu 는 ref 로 kyu_todo id 를 가리킬 때만', () => {
    assert.match(checkPlan(plan({ held: [held('H-1217-01', ['manual'], { wait_kind: 'kyu' })] })).errors.join('\n'), /wait_kind=kyu 가 held 에 따로 있음/);
    assert.match(checkPlan(plan({ held: [held('H-1217-01', ['manual'], { wait_kind: 'kyu', ref: 'K-1217-99' })] })).errors.join('\n'), /ref K-1217-99 가 kyu_todo 에 없음/);
    assert.deepEqual(checkPlan(plan({ held: [held('H-1217-01', ['manual'], { wait_kind: 'kyu', ref: 'K-1217-01' })] })).errors, []);
    assert.match(checkPlan(plan({ held: [held('H-1217-01', ['claim:M1-1217-B:done'], { then: { wait_kind: 'kyu', resolves_when: ['manual'] } })] })).errors.join('\n'), /then.wait_kind=kyu 금지/);
  });
  it('손 기록이 가장 최근 claim done 보다 2시간 넘게 낡으면 경고(오류 아님)', () => {
    const at = (h) => Date.parse('2026-12-17T04:00:00Z') + h * 3_600_000;
    const ok = checkPlan(plan(), { latestDoneAtMs: at(2) });
    assert.equal(ok.stale_min, 120); assert.deepEqual(ok.warnings, []);
    const stale = checkPlan(plan(), { latestDoneAtMs: at(2) + 60_000 });
    assert.equal(stale.stale_min, 121); assert.match(stale.warnings[0], /121분 낡음/); assert.deepEqual(stale.errors, []);
    assert.equal(checkPlan(plan(), { latestDoneAtMs: at(-5) }).stale_min, 0);
  });
  it('bad = 오류 있는 항목 자리 (ledger-sync 가 건드리지 않을 것) · 중복 id 는 양쪽 다', () => {
    const r = checkPlan(plan({
      kyu_todo: [todo('K-1217-01'), todo(undefined), todo('K-1217-03', ['엉터리']), todo('K-1217-01')],
      held: [held('H-1217-01'), held('H-1217-02', ['manual'], { then: { wait_kind: 'free' } }), held('H-1217-03', ['manual'], { wait_kind: 'kyu', ref: 'K-1217-01', then: { resolves_when: ['manual'] } })],
    }));
    assert.deepEqual([...r.bad.kyu_todo].sort(), [0, 1, 2, 3]);
    assert.deepEqual([...r.bad.held].sort(), [1, 2]);
    assert.match(r.errors.join('\n'), /then.wait_kind 필요/);
  });
  it('R0-1217-Q blocker: held 의 pr/claim 조건 번호가 after · waiting_for 에 없으면 오류 · bad', () => {
    const stale = held('H-1217-01', ['pr:storeport#596:merged'], { after: 'M2-1217-O', waiting_for: 'storeport #600 리뷰 → Kyu 실기' });
    const r = checkPlan(plan({ held: [stale] }));
    assert.match(r.errors.join('\n'), /조건 "pr:storeport#596:merged" 의 번호가 after · waiting_for 에 없음/);
    assert.deepEqual([...r.bad.held], [0]);
    // 번호가 적혀 있으면 통과 · claim 도 같다
    assert.deepEqual(checkPlan(plan({ held: [held('H-1217-01', ['pr:storeport#596:merged'], { after: 'storeport #596 머지' })] })).errors, []);
    assert.deepEqual(checkPlan(plan({ held: [held('H-1217-01', ['claim:M0-1217-F:done'], { waiting_for: 'M0-1217-F 진행 중' })] })).errors, []);
    assert.match(checkPlan(plan({ held: [held('H-1217-01', ['claim:M0-1217-F:done'], { after: 'M2-1217-P' })] })).errors.join('\n'), /M0-1217-F:done" 의 번호가/);
    // 접두 일치는 아님: #59 ≠ #596 · M2-1217-A ≠ M2-1217-AB
    assert.equal(checkPlan(plan({ held: [held('H-1217-01', ['pr:relay#59:merged'], { after: 'relay #596' })] })).errors.length, 1);
    assert.equal(checkPlan(plan({ held: [held('H-1217-01', ['claim:M2-1217-A:done'], { after: 'M2-1217-AB 뒤' })] })).errors.length, 1);
    // manual · file · channel 은 번호 검사 없음 · kyu_todo 도 검사 없음
    assert.deepEqual(checkPlan(plan({ held: [held('H-1217-01', ['file-exists:a/b.md'])], kyu_todo: [todo('K-1217-01', ['pr:storeport#1:merged'])] })).errors, []);
  });
  it('R0-1217-W blocker: after 에 번호가 있으면 after 로만 판정 — waiting_for 에 남은 옛 번호로 통과시키지 않음', () => {
    // (a) H-16 모양: after 는 이미 다음 단계(R0-1217-W) · 끝난 M1-1217-M 은 waiting_for 에 기록으로만 남음
    const h16 = held('H-1217-16', ['claim:M1-1217-M:done'], { after: 'R0-1217-W', waiting_for: 'M1-1217-M 착지(head fa2ccaa) → R0-1217-W 재리뷰 → 머지' });
    // (b) H-17 모양
    const h17 = held('H-1217-17', ['claim:M1-1217-L:done'], { after: 'M0-1217-K', waiting_for: 'M1-1217-L 착지 → M0-1217-K 발부 → 리뷰' });
    const r = checkPlan(plan({ held: [h16, h17] }));
    assert.match(r.errors.join('\n'), /H-1217-16.*조건 "claim:M1-1217-M:done" 의 번호가/);
    assert.match(r.errors.join('\n'), /H-1217-17.*조건 "claim:M1-1217-L:done" 의 번호가/);
    assert.deepEqual([...r.bad.held].sort(), [0, 1]);
    // then 도 같은 규칙
    const t = held('H-1217-01', ['manual'], { then: { wait_kind: 'oke', after: 'R0-1217-W', waiting_for: 'M1-1217-M 착지 뒤', resolves_when: ['claim:M1-1217-M:done'] } });
    assert.match(checkPlan(plan({ held: [t] })).errors.join('\n'), /then 의 조건 "claim:M1-1217-M:done"/);
    // H-14 모양: after 에 번호가 없으면 waiting_for 로 판정 → 통과
    const h14 = held('H-1217-14', ['pr:storeport#600:merged'], { after: '오케: 개발 서버 배포 확인 → Kyu 실기', waiting_for: 'storeport #600 머지 → 개발 서버 배포 확인' });
    assert.deepEqual(checkPlan(plan({ held: [h14] })).errors, []);
    // after 에 번호가 있고 그 번호가 조건이면 통과
    assert.deepEqual(checkPlan(plan({ held: [held('H-1217-16', ['claim:R0-1217-W:done'], { after: 'R0-1217-W', waiting_for: 'M1-1217-M 착지 → R0-1217-W' })] })).errors, []);
  });
  it('then 의 pr/claim 조건 번호도 then.after · then.waiting_for 에 있어야', () => {
    const h = held('H-1217-01', ['claim:M1-1217-B:done'], { after: 'M1-1217-B', then: { wait_kind: 'oke', after: '오케: 확인', resolves_when: ['pr:relay#9:merged'] } });
    assert.match(checkPlan(plan({ held: [h] })).errors.join('\n'), /then 의 조건 "pr:relay#9:merged"/);
  });
  it('nit 3: ref 검사는 wait_kind 와 상관없이 모든 held 에', () => {
    const r = checkPlan(plan({ held: [held('H-1217-01', ['manual'], { wait_kind: 'oke', ref: 'K-1217-99' })] }));
    assert.match(r.errors.join('\n'), /ref K-1217-99 가 kyu_todo 에 없음/); assert.deepEqual([...r.bad.held], [0]);
    assert.deepEqual(checkPlan(plan({ held: [held('H-1217-01', ['manual'], { wait_kind: 'task', ref: 'K-1217-01' })] })).errors, []);
  });
  it('latestDoneMs 는 state 만 본다 (status:done 무시)', () => {
    assert.equal(latestDoneMs([{ state: 'started', status: 'done', at: '2026-12-17T09:00:00Z' }]), null);
  });
  it('latestDoneMs 는 done 만 · 시각 없는 것은 무시', () => {
    assert.equal(latestDoneMs([{ state: 'done', at: '2026-12-17T01:00:00Z' }, { state: 'started', at: '2026-12-17T09:00:00Z' }, { state: 'done' }]), Date.parse('2026-12-17T01:00:00Z'));
  });
  it('health · 경고 파일은 같은 입력이면 같은 결과(시각 없음)', () => {
    const h = healthOf(checkPlan(plan({ kyu_todo: [todo(undefined)] }), { latestDoneAtMs: null }));
    assert.equal(h.ok, false); assert.equal(h.mismatches.length, 1);
    assert.equal(alertsMarkdown(h, { planUpdatedAt: 'x' }), alertsMarkdown(h, { planUpdatedAt: 'x' }));
    assert.match(alertsMarkdown(healthOf({ errors: [], warnings: [], stale_min: 3 })), /경고 없음/);
  });
});

describe('하위 호환 — tower 가 쓰는 watch/plan.mjs 가 새 칸을 그대로 받아들임', () => {
  it('id · resolves_when · then · ref · health 가 있어도 validatePlan 문제 0 · readPlan 이 항목을 버리지 않음', () => {
    const p = plan({ held: [held('H-1217-01', ['claim:M1-1217-B:done'], { then: { wait_kind: 'free', resolves_when: ['manual'] } }), held('H-1217-02', ['manual'], { wait_kind: 'kyu', ref: 'K-1217-01' })], health: { ok: true, stale_min: 0, mismatches: [] } });
    assert.deepEqual(validatePlan(p), []);
    const r = readPlan('/nonexistent-ledger-check', { gitShow: () => JSON.stringify(p) });
    assert.equal(r.plan.held.length, 2); assert.equal(r.plan.kyu_todo.length, 1);
    assert.equal(r.plan.held[0].id, 'H-1217-01'); assert.deepEqual(r.plan.held[0].resolves_when, ['claim:M1-1217-B:done']);
    assert.deepEqual(r.errors, []);
  });
  // main push 는 원장 내용 오류를 경고로만 알린다(ledger-check.yml 다음 단계). PR · 로컬은 그대로 빨강.
  it('리포의 지금 ledger/plan.json 이 검사기를 통과하고 tower 검사도 새 문제 없음', { skip: process.env.LEDGER_CHECK_MODE === 'main' && 'main 은 원장 검사 단계가 경고로 알림' }, () => {
    const p = JSON.parse(fs.readFileSync(path.join(ROOT, 'ledger/plan.json'), 'utf8'));
    assert.deepEqual(checkPlan(p).errors, []);
    assert.equal(validatePlan(p).filter((e) => /\]\.(id|req_ids|resolves_when|then|ref)\b|^health/.test(e)).length, 0);
  });
});

describe('CLI 종료코드', () => {
  const write = (obj) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ledger-cli-')); fs.writeFileSync(path.join(d, 'plan.json'), typeof obj === 'string' ? obj : JSON.stringify(obj)); return d; };
  const cli = (d, mode) => spawnSync(process.execPath, [CHECK, '--plan', path.join(d, 'plan.json'), '--claims', path.join(d, 'none'), '--mode', mode], { encoding: 'utf8' });
  it('PR 모드: 오류면 1 · 바르면 0', () => {
    const bad = write(plan({ kyu_todo: [todo(undefined)] }));
    const r = cli(bad, 'pr'); assert.equal(r.status, 1); assert.match(r.stdout, /::error::/);
    assert.equal(cli(write(plan()), 'pr').status, 0);
    assert.equal(cli(write('{깨진'), 'pr').status, 1);
  });
  it('main 모드: 오류여도 0 · ::warning 으로만', () => {
    const r = cli(write(plan({ kyu_todo: [todo(undefined)] })), 'main');
    assert.equal(r.status, 0); assert.match(r.stdout, /::warning::/); assert.doesNotMatch(r.stdout, /::error::/);
    assert.equal(cli(write('{깨진'), 'main').status, 0);
  });
});
