#!/usr/bin/env node
// scripts/ledger-migrate.mjs — M1-1217-M · ledger/plan.json 이행: id · resolves_when(· then · ref) 가 없는 kyu_todo · held 에 붙인다.
//
// 약속 (scripts/__tests__/ledger-migrate.test.mjs 가 지킨다)
//   - 제목은 하나도 빼지 않는다 · 항목 순서 그대로.
//   - 이미 있는 칸은 값을 바꾸지 않는다(JSON 바이트 같음). 새 칸(id · resolves_when · then · ref)만 더한다.
//     규칙 밖 held 의 wait_kind=kyu 도 그대로 둔다 — ledger-check 오류로 남겨 오케가 고친다(R0-1217-Q nit 2).
//   - 최상위 다른 칸(changes · next · basis …)은 그대로.
//   - 이미 id 와 resolves_when 이 둘 다 있는 항목은 손대지 않는다(여러 번 돌려도 같음).
//   - 규칙은 제목 일부로 고른다. 그런데 규칙의 pr/claim 조건 번호가 그 항목의 after · waiting_for 에 없으면(오케가 기다림을
//     바꿨는데 규칙이 낡음) 규칙을 버리고 ["manual"] 로 둔다 — 낡은 조건이 다시 붙지 않게(R0-1217-Q blocker · nit 1).
//
// 사용법:
//   node scripts/ledger-migrate.mjs <plan.json> [--out <file>] [--day MMDD]
//     --out 없으면 제자리에 쓴다 · 표(markdown)는 stdout · 마지막 줄에 합계
//     --day : 새 id 의 날짜 칸(기본: plan.updated_at 의 월일)
// 규칙(H_RULES · K_RULES)은 그날 원장에 맞춰 오케/허브가 고친다. 규칙이 틀려도 위 검사 덕에 낡은 조건은 붙지 않는다.

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkPlan, staleConds } from './ledger-check.mjs';

/** 다음 단계(then) — 기다리던 것이 풀리면 오케가 볼 일. 끝 조건은 사람(manual). */
export const step = (wait_kind, after) => ({ wait_kind, after, waiting_for: `${after} (기다리던 것이 풀림 · ledger-sync)`, resolves_when: ['manual'] });

/** [제목 일부, resolves_when] */
export const K_RULES = [
  ['카드 결제 은행 칸 시안 고르기', ['channel:proposal-picked:BB-20261217-0254-ae3d']],
];
/** [제목 일부, resolves_when, then?, { ref: kyu_todo 제목 정규식 }?] — 2026-12-17 main(오케 손 기록) 기준. */
export const H_RULES = [
  ['손님 화면 1·2 — 결제 전 입력 중', ['claim:M0-1217-I:done'], step('oke', '오케: M0-1217-I PR 리뷰 · 머지 확인 → M0-1217-J 발부')],
  ['tower 내보내는 파일을 바뀔 때만', ['claim:M2-1217-A:done'], step('oke', '오케: M2-1217-A PR 머지 확인 뒤 빈 허브에 발부')],
  ['설계심 L5/L6', ['claim:M2-1217-P:done'], step('oke', '오케: M2-1217-P 결과 보고 fork #365 재리뷰 발부')],
  ['적립 회수 도중 서버가 죽으면', ['claim:R0-1217-V:done'], step('oke', '오케: R0-1217-V 리뷰 결과 보고 storeport #601 처리')],
  ['러너가 모델 이름 fable', ['claim:M2-1217-Q:done'], step('oke', '오케: #271 재리뷰를 모델 fable 로 발부')],
  ['relay #271(러너 CI 기록', ['claim:M2-1217-Q:done'], step('oke', '오케: M2-1217-Q 결과 보고 #271 재리뷰 발부')],
  ['설치 줄을 한 번 더 돌려 hub live', ['manual'], null, { ref: /설치 줄.*hub live/ }],
  ['경로 목록에서 따로 올라간 정답지', ['pr:relay#322:merged'], step('oke', '오케: 빈 허브에 발부')],
  ['설계심 2단계 화면(일감 A~G', ['claim:M3-1217-G:done'], step('oke', '오케: M3-1217-G 결과 보고 재리뷰 발부')],
  ['relay #316(원장 자동 동기화)', ['claim:M1-1217-M:done'], step('oke', '오케: M1-1217-M 결과 보고 #316 재리뷰 발부')],
  ['#595 후속: 장바구니 할인', ['claim:M1-1217-L:done'], step('oke', '오케: M1-1217-L PR 재리뷰 · 머지 확인')],
];

const dayOf = (plan) => { const m = /^\d{4}-(\d{2})-(\d{2})/.exec(String(plan?.updated_at ?? '')); return m ? `${m[1]}${m[2]}` : null; };

/**
 * 순수 함수.
 * @returns {{ plan: object, table: {list:string,id:string,title:string,result:string,note:string}[] }}
 */
export function migratePlan(input, { kRules = K_RULES, hRules = H_RULES, day = null } = {}) {
  const plan = structuredClone(input);
  const d = day ?? dayOf(plan) ?? '0000';
  const kyu = Array.isArray(plan.kyu_todo) ? plan.kyu_todo : [];
  const held = Array.isArray(plan.held) ? plan.held : [];
  const used = new Set([...kyu, ...held].map((x) => x?.id).filter(Boolean));
  const nextId = (p) => { for (let n = 1; ; n += 1) { const id = `${p}-${d}-${String(n).padStart(2, '0')}`; if (!used.has(id)) { used.add(id); return id; } } };
  const find = (rules, title) => rules.find(([k]) => String(title ?? '').includes(k));
  const table = [];
  const done = (x) => x?.id && Array.isArray(x.resolves_when);

  plan.kyu_todo = kyu.map((t) => {
    if (done(t)) { table.push({ list: 'kyu_todo', id: t.id, title: t.title, result: '(그대로)', note: '' }); return t; }
    const r = find(kRules, t.title);
    const out = { id: t.id ?? nextId('K'), ...t };
    if (!Array.isArray(t.resolves_when)) out.resolves_when = r ? [...r[1]] : ['manual'];
    table.push({ list: 'kyu_todo', id: out.id, title: t.title, result: out.resolves_when.join(' · '), note: r ? '' : '규칙 없음' });
    return out;
  });

  plan.held = held.map((h) => {
    if (done(h)) { table.push({ list: 'held', id: h.id, title: h.title, result: '(그대로)', note: '' }); return h; }
    const r = find(hRules, h.title);
    const out = { id: h.id ?? nextId('H'), ...h };
    let note = r ? '' : '규칙 없음';
    if (!Array.isArray(h.resolves_when)) {
      out.resolves_when = r ? [...r[1]] : ['manual'];
      if (r?.[2] && h.then == null) out.then = structuredClone(r[2]);
      // 규칙이 낡았나 — 조건 번호가 이 항목의 after · waiting_for 에 없으면 버리고 manual(낡은 조건을 다시 붙이지 않는다)
      const stale = [...staleConds(out), ...(out.then && h.then == null ? staleConds(out.then) : [])];
      if (stale.length) {
        out.resolves_when = ['manual'];
        if (h.then == null) delete out.then;
        note = `규칙 낡음(${stale.join(' · ')} 이 after · waiting_for 에 없음) → manual`;
      }
    }
    const refRe = r?.[3]?.ref;
    if (h.ref == null && refRe) {
      const k = plan.kyu_todo.find((t) => refRe.test(String(t.title ?? '')));
      if (k) out.ref = k.id; else note = `${note ? `${note} · ` : ''}ref 대상 kyu_todo 없음`;
    }
    // 규칙 밖 wait_kind=kyu 는 그대로 — ledger-check 오류로 남는다(nit 2)
    if (h.wait_kind === 'kyu' && out.ref == null) note = `${note ? `${note} · ` : ''}wait_kind=kyu 인데 ref 없음 — 검사 오류로 남김(오케가 kyu_todo 로 옮길 것)`;
    const res = `${out.resolves_when.join(' · ')}${out.then ? ` → then ${out.then.wait_kind}` : ''}${out.ref ? ` · ref ${out.ref}` : ''}`;
    table.push({ list: 'held', id: out.id, title: h.title, result: res, note });
    return out;
  });
  return { plan, table };
}

export const indentOf = (raw) => /^\{\r?\n( +)"/.exec(raw)?.[1].length ?? 1;
const cell = (s, n = 70) => String(s ?? '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim().slice(0, n);

function main(argv) {
  const arg = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
  const file = argv.find((a, i) => !a.startsWith('--') && !['--out', '--day'].includes(argv[i - 1]));
  if (!file) { console.error('사용법: node scripts/ledger-migrate.mjs <plan.json> [--out <file>] [--day MMDD]'); return 2; }
  const raw = readFileSync(file, 'utf8');
  const before = JSON.parse(raw);
  const { plan, table } = migratePlan(before, { day: arg('--day') ?? null });
  writeFileSync(arg('--out') ?? file, `${JSON.stringify(plan, null, indentOf(raw))}\n`);
  console.log('| 목록 | id | 제목 | 끝 조건 | 비고 |\n|---|---|---|---|---|');
  for (const t of table) console.log(`| ${t.list} | ${t.id} | ${cell(t.title)} | ${cell(t.result, 120)} | ${cell(t.note, 120)} |`);
  const titles = (p) => [...(p.kyu_todo ?? []), ...(p.held ?? [])].map((x) => x.title);
  const after = new Set(titles(plan));
  const missing = titles(before).filter((t) => !after.has(t)).length;
  const errs = checkPlan(plan).errors;
  console.log(`\nledger-migrate: kyu_todo ${plan.kyu_todo?.length ?? 0} · held ${plan.held?.length ?? 0} · 빠진 제목 ${missing} · 규칙 낡음 ${table.filter((t) => t.note.includes('규칙 낡음')).length} · 이행 뒤 검사 오류 ${errs.length}`);
  for (const e of errs) console.log(`  - ${e}`);
  return missing ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
