// M1-1217-M: ledger/plan.json 이행 — 빠진 제목 0 · 기존 칸 바이트 같음 · 낡은 규칙은 붙이지 않음 · 규칙 밖 wait_kind=kyu 그대로
// 실행: node --test scripts/__tests__/ledger-migrate.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { migratePlan, step } from '../ledger-migrate.mjs';
import { checkPlan } from '../ledger-check.mjs';
import { syncPlan } from '../ledger-sync.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MIGRATE = path.join(ROOT, 'scripts/ledger-migrate.mjs');

// main 의 손 기록 꼴(id · resolves_when 없음)
function handPlan() {
  return {
    updated_at: '2026-12-17T08:00:00+07:00',
    basis: { text: '시험', kyu_quote: '시험', at: '2026-12-17T08:00:00+07:00' },
    held: [
      { title: '손님 화면에 쌓인 포인트가 0 으로 덮이는 것', hub: 'oke', order: 1, waiting_for: 'storeport #600 리뷰(M2-1217-O) → Kyu 실기', req_ids: [], kyu_quote: '', wait_kind: 'oke', after: 'M2-1217-O', origin: 'x' },
      { title: '앞 일감 기다림 A', hub: 'unassigned', order: 2, waiting_for: 'M9-1217-Z 진행 중', req_ids: [], kyu_quote: '', wait_kind: 'task', after: 'M9-1217-Z' },
      { title: '설치 줄 hub live 넣기', hub: 'oke', order: 3, waiting_for: 'Kyu 가 노트북을 열 때', req_ids: [], kyu_quote: '', wait_kind: 'kyu', after: 'Kyu' },
      { title: '규칙 밖 Kyu 기다림', hub: 'oke', order: 4, waiting_for: 'Kyu 결정', req_ids: [], kyu_quote: '', wait_kind: 'kyu', after: 'Kyu' },
      { id: 'H-1217-01', title: '이미 이행됨', hub: 'oke', order: 5, req_ids: [], wait_kind: 'oke', resolves_when: ['manual'] },
    ],
    changes: [{ at: '2026-12-17T07:00:00+07:00', hub: 'oke', item: 'x', from: 'a', to: 'b', kind: 'new', kyu_quote: '' }],
    kyu_todo: [
      { kind: '실기', title: '맥북프로에서 설치 줄 hub live m1 넣기', what: '', status: '', how: '', req_ids: [], kyu_quote: '' },
      { kind: '결정', title: '카드 시안 고르기', what: '', status: '', how: '', req_ids: [], kyu_quote: '' },
    ],
    next: [{ hub: 'm1', title: '다음' }],
    close_proposals: [],
  };
}
const H_RULES = [
  ['손님 화면에 쌓인 포인트가 0', ['pr:storeport#596:merged'], step('oke', '오케: storeport #596 머지 뒤 닫기 확인')], // 낡은 규칙(#596 은 글에 없음)
  ['앞 일감 기다림 A', ['claim:M9-1217-Z:done'], step('oke', '오케: 머지 확인')],
  ['설치 줄 hub live', ['manual'], null, { ref: /설치 줄 hub live/ }],
];
const K_RULES = [['카드 시안', ['channel:proposal-picked:BB-20261217-0254-ae3d']]];
const run = (p = handPlan()) => migratePlan(p, { hRules: H_RULES, kRules: K_RULES });
const titles = (p) => [...p.kyu_todo, ...p.held].map((x) => x.title);

describe('ledger-migrate', () => {
  it('빠진 제목 0 · 순서 그대로', () => {
    const before = handPlan();
    assert.deepEqual(titles(run(before).plan), titles(before));
  });
  it('기존 칸은 바이트 같음 · 최상위 다른 칸도 같음 · 새 칸만 더해짐', () => {
    const before = handPlan();
    const { plan } = run(before);
    for (const name of ['kyu_todo', 'held']) {
      before[name].forEach((x, i) => {
        for (const [k, v] of Object.entries(x)) assert.equal(JSON.stringify(plan[name][i][k]), JSON.stringify(v), `${name}[${i}].${k}`);
        for (const k of Object.keys(plan[name][i])) if (!(k in x)) assert.ok(['id', 'resolves_when', 'then', 'ref'].includes(k), `새 칸 ${k}`);
      });
    }
    for (const k of Object.keys(before)) if (!['kyu_todo', 'held'].includes(k)) assert.equal(JSON.stringify(plan[k]), JSON.stringify(before[k]), k);
  });
  it('R0-1217-Q blocker: 낡은 규칙(조건 번호가 after · waiting_for 에 없음)은 붙이지 않고 manual', () => {
    const { plan, table } = run();
    assert.deepEqual(plan.held[0].resolves_when, ['manual']); assert.equal(plan.held[0].then, undefined);
    assert.match(table[2].note, /규칙 낡음/);
    // 맞는 규칙은 붙는다
    assert.deepEqual(plan.held[1].resolves_when, ['claim:M9-1217-Z:done']); assert.equal(plan.held[1].then.wait_kind, 'oke');
    // 이행 뒤 #596 이 머지돼도 오케 기록은 그대로
    const f = { prMerged: () => true, claimDone: () => false, channelPathApprovedAfter: () => null, proposalPicked: () => false, fileExists: () => false };
    const { closed } = syncPlan(plan, f, { nowIso: '2026-12-17T09:00:00Z' });
    assert.equal(closed.some((c) => c.title.startsWith('손님 화면')), false);
  });
  it('nit 2: 규칙 밖 held 의 wait_kind=kyu 는 그대로 두고 검사 오류로 남김 · 규칙 안은 ref 로 묶음', () => {
    const { plan, table } = run();
    assert.equal(plan.held[3].wait_kind, 'kyu'); assert.equal(plan.held[3].ref, undefined);
    assert.match(table.find((t) => t.title === '규칙 밖 Kyu 기다림').note, /검사 오류로 남김/);
    assert.equal(plan.held[2].ref, plan.kyu_todo[0].id);
    const errs = checkPlan(plan).errors;
    assert.equal(errs.length, 1); assert.match(errs[0], /규칙 밖 Kyu|wait_kind=kyu 가 held 에 따로 있음/);
  });
  it('id 는 겹치지 않게 · 이미 이행된 항목은 그대로 · 두 번 돌려도 같음', () => {
    const { plan } = run();
    assert.deepEqual(plan.held.map((h) => h.id), ['H-1217-02', 'H-1217-03', 'H-1217-04', 'H-1217-05', 'H-1217-01']);
    assert.deepEqual(plan.kyu_todo.map((t) => t.id), ['K-1217-01', 'K-1217-02']);
    assert.deepEqual(plan.kyu_todo[1].resolves_when, ['channel:proposal-picked:BB-20261217-0254-ae3d']);
    assert.deepEqual(run(plan).plan, plan);
  });
  it('CLI: --out 에 쓰고 합계 줄 · 들여쓰기 따름', () => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ledger-mig-'));
    try {
      const inp = path.join(d, 'in.json'); const out = path.join(d, 'out.json');
      fs.writeFileSync(inp, `${JSON.stringify(handPlan(), null, 1)}\n`);
      const r = spawnSync(process.execPath, [MIGRATE, inp, '--out', out], { encoding: 'utf8' });
      assert.equal(r.status, 0, r.stderr);
      assert.match(r.stdout, /빠진 제목 0/);
      assert.match(fs.readFileSync(out, 'utf8'), /^\{\n "updated_at"/);
      assert.equal(fs.readFileSync(inp, 'utf8'), `${JSON.stringify(handPlan(), null, 1)}\n`, '--out 이면 원본 그대로');
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  });
});
