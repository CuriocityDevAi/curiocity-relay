#!/usr/bin/env node
// scripts/ledger-check.mjs — M1-1217-C · ledger/plan.json 검사기 ("Kyu 가 할 일"은 한 곳에만 · 끝나는 조건을 기계가 읽을 수 있게)
//
// 무엇을 보나 (자세히: docs/ledger-plan.md)
//   오류(PR 에서 빨강)  JSON 유효 · kyu_todo/held 항목마다 id · id 중복 · resolves_when(비지 않은 배열 · 아는 조건 꼴)
//                       · held 에 wait_kind=kyu 가 kyu_todo 와 따로 있음(held 에는 kyu 를 두지 않거나 ref 로 kyu_todo id 만 가리킨다)
//   경고               basis.at(오케 손 기록 시각)이 가장 최근 claim done 보다 2시간 넘게 낡음
//
// 사용법:
//   node scripts/ledger-check.mjs [--plan ledger/plan.json] [--claims status/claims] [--mode pr|main] [--json]
//     --mode pr   : 오류가 있으면 종료코드 1 (경고는 ::warning 만)
//     --mode main : 언제나 종료코드 0 · 오류·경고 모두 ::warning (main 은 막지 않는다 · 경고 파일은 Air 의 ledger-sync 가 쓴다)
// 공개 리포 CI 에서 돈다 — GitHub 조회 · 비공개 리포 조회 없음 (파일만 읽음).

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const STALE_LIMIT_MIN = 120;
export const ID_FORMAT = /^[KH]-\d{4}-\d{2,3}$/;
/** 아는 조건 꼴. 값 = 정규식(전체 일치). */
export const COND_FORMS = {
  pr: /^pr:([A-Za-z0-9_.\/-]+)#(\d+):merged$/,
  claim: /^claim:([A-Z]\d-\d{4}-[A-Z]+):done$/,
  'channel-path': /^channel:path-approved-after:(\d{4}-\d{2}-\d{2}T[0-9:.]+(?:Z|[+-]\d{2}:\d{2}))$/,
  'channel-proposal': /^channel:proposal-picked:(BB-[A-Za-z0-9-]+)$/,
  file: /^file-exists:([A-Za-z0-9_.\/-]+)$/,
  manual: /^manual$/,
};

/** 조건 글 → { kind, ...값 } · 모르는 꼴이면 null. */
export function parseCond(s) {
  const str = String(s ?? '').trim();
  for (const [kind, re] of Object.entries(COND_FORMS)) {
    const m = re.exec(str);
    if (!m) continue;
    if (kind === 'pr') return { kind, raw: str, repo: m[1], n: Number(m[2]) };
    if (kind === 'claim') return { kind, raw: str, id: m[1] };
    if (kind === 'channel-path') return Number.isFinite(Date.parse(m[1])) ? { kind, raw: str, after: m[1] } : null;
    if (kind === 'channel-proposal') return { kind, raw: str, bb: m[1] };
    if (kind === 'file') return m[1].split('/').includes('..') ? null : { kind, raw: str, path: m[1] };
    return { kind, raw: str };
  }
  return null;
}

/** status/claims/*.json → 가장 최근 done 시각(ms) · 없으면 null. */
export function latestDoneMs(claims) {
  let best = null;
  for (const c of claims || []) {
    const t = Date.parse(c?.at);
    if (c?.state === 'done' && Number.isFinite(t) && (best == null || t > best)) best = t;
  }
  return best;
}

export function readClaimsDir(dir) {
  if (!dir || !existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.json')).flatMap((f) => {
    try { return [JSON.parse(readFileSync(join(dir, f), 'utf8'))]; } catch { return []; }
  });
}

/**
 * 검사 (순수 함수).
 * bad = 오류가 하나라도 있는 항목의 자리(목록별 index) — ledger-sync 는 이 항목을 건드리지 않는다(경고만).
 * @returns {{ errors: string[], warnings: string[], stale_min: number|null, bad: { kyu_todo: Set<number>, held: Set<number> } }}
 */
export function checkPlan(plan, { latestDoneAtMs = null } = {}) {
  const errors = [];
  const warnings = [];
  const bad = { kyu_todo: new Set(), held: new Set() };
  if (!plan || typeof plan !== 'object' || Array.isArray(plan)) return { errors: ['plan.json 이 객체가 아님'], warnings, stale_min: null, bad };
  const todo = Array.isArray(plan.kyu_todo) ? plan.kyu_todo : (errors.push('kyu_todo: 배열 필요'), []);
  const held = Array.isArray(plan.held) ? plan.held : (errors.push('held: 배열 필요'), []);
  const seen = new Map();
  const todoIds = new Set(todo.map((t) => t?.id).filter(Boolean));
  const each = (list, name, prefix) => list.forEach((x, i) => {
    const where = `${name}[${i}]${x?.id ? ` ${x.id}` : ''}`;
    const n0 = errors.length;
    if (!x?.id) errors.push(`${where}: id 없음 (예 ${prefix}-1217-01)`);
    else if (!ID_FORMAT.test(x.id) || x.id[0] !== prefix) errors.push(`${where}: id 꼴은 ${prefix}-MMDD-NN`);
    if (x?.id) { if (seen.has(x.id)) errors.push(`${where}: id 중복 (${seen.get(x.id)} 와 같음)`); else seen.set(x.id, `${name}[${i}]`); }
    const rw = x?.resolves_when;
    if (!Array.isArray(rw) || rw.length === 0) errors.push(`${where}: resolves_when 없음 — 끝나는 조건을 적거나 ["manual"]`);
    else {
      for (const c of rw) if (!parseCond(c)) errors.push(`${where}: 모르는 조건 "${c}"`);
      if (rw.includes('manual') && rw.length > 1) errors.push(`${where}: manual 은 혼자만 (다른 조건과 섞으면 영영 안 닫힘)`);
    }
    if (x?.then != null) {
      const t = x.then;
      if (name !== 'held') errors.push(`${where}: then 은 held 에만`);
      else if (!t || typeof t !== 'object' || !Array.isArray(t.resolves_when) || !t.resolves_when.length || t.resolves_when.some((c) => !parseCond(c))) errors.push(`${where}: then.resolves_when 이 바르지 않음`);
      else if (t.wait_kind === 'kyu') errors.push(`${where}: then.wait_kind=kyu 금지 — Kyu 할 일은 kyu_todo 에`);
      else if (x?.wait_kind === 'kyu' && !t.wait_kind) errors.push(`${where}: then.wait_kind 필요 — 없으면 다음 단계가 wait_kind=kyu 로 남음`);
    }
    if (errors.length > n0) bad[name].add(i);
  });
  each(todo, 'kyu_todo', 'K');
  each(held, 'held', 'H');
  held.forEach((h, i) => {
    if (h?.wait_kind !== 'kyu') return;
    const where = `held[${i}]${h?.id ? ` ${h.id}` : ''}`;
    const n0 = errors.length;
    if (!h.ref) errors.push(`${where}: wait_kind=kyu 가 held 에 따로 있음 — kyu_todo 로 옮기거나 ref 로 kyu_todo id 를 가리킬 것`);
    else if (!todoIds.has(h.ref)) errors.push(`${where}: ref ${h.ref} 가 kyu_todo 에 없음`);
    if (errors.length > n0) bad.held.add(i);
  });
  let stale_min = null;
  const handAt = Date.parse(plan.basis?.at ?? plan.updated_at);
  if (latestDoneAtMs != null && Number.isFinite(handAt)) {
    stale_min = Math.max(0, Math.round((latestDoneAtMs - handAt) / 60_000));
    if (stale_min > STALE_LIMIT_MIN) warnings.push(`오케 손 기록(basis.at)이 가장 최근 claim done 보다 ${stale_min}분 낡음 (한도 ${STALE_LIMIT_MIN}분)`);
  } else if (!Number.isFinite(handAt)) warnings.push('basis.at · updated_at 이 없어 낡음을 잴 수 없음');
  // 중복 id 는 앞 항목에도 표시(둘 중 어느 쪽이 맞는지 기계는 모른다 → 둘 다 손대지 않음)
  const idCount = new Map();
  for (const x of [...todo, ...held]) if (x?.id) idCount.set(x.id, (idCount.get(x.id) ?? 0) + 1);
  for (const [name, list] of [['kyu_todo', todo], ['held', held]]) list.forEach((x, i) => { if (idCount.get(x?.id) > 1) bad[name].add(i); });
  return { errors, warnings, stale_min, bad };
}

/**
 * health (tower 가 읽음). 입력이 같으면 결과도 같다(시각 없음 → 멱등).
 * stale_min 은 경고 파일에만 쓴다 — plan.json 에 넣으면 claim done 마다 plan.json 이 바뀐다(M0-1217-C nit 1).
 */
export function healthOf(res) {
  const mismatches = [...res.errors, ...res.warnings];
  return { ok: mismatches.length === 0, stale_min: res.stale_min, mismatches };
}
/** plan.json 에 넣는 health — stale_min 을 뺀다. */
export const planHealthOf = ({ ok, mismatches }) => ({ ok, mismatches });

/** ledger/ledger-alerts.md 본문 (결정적). */
export function alertsMarkdown(health, { planUpdatedAt = null } = {}) {
  const head = '# 원장 경고 (scripts/ledger-sync.mjs 가 자동으로 씀 · 손으로 고치지 말 것)\n\n';
  const basis = `plan.json updated_at: ${planUpdatedAt ?? '없음'} · 손 기록 낡음: ${health.stale_min ?? '모름'}분\n\n`;
  if (health.ok) return `${head}${basis}경고 없음.\n`;
  return `${head}${basis}${health.mismatches.map((m) => `- ${m}`).join('\n')}\n`;
}

function main(argv) {
  const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
  const root = resolve(fileURLToPath(import.meta.url), '..', '..');
  const planPath = arg('--plan', join(root, 'ledger/plan.json'));
  const claimsDir = arg('--claims', join(root, 'status/claims'));
  const mode = arg('--mode', 'pr');
  let plan;
  try { plan = JSON.parse(readFileSync(planPath, 'utf8')); } catch (e) {
    const msg = `plan.json 을 JSON 으로 읽지 못함: ${e.message}`;
    console.log(mode === 'main' ? `::warning::${msg}` : `::error::${msg}`);
    return mode === 'main' ? 0 : 1;
  }
  const res = checkPlan(plan, { latestDoneAtMs: latestDoneMs(readClaimsDir(claimsDir)) });
  if (argv.includes('--json')) { console.log(JSON.stringify({ ...res, health: healthOf(res) }, null, 2)); }
  for (const e of res.errors) console.log(`${mode === 'main' ? '::warning' : '::error'}::${e}`);
  for (const w of res.warnings) console.log(`::warning::${w}`);
  console.log(`ledger-check: 오류 ${res.errors.length} · 경고 ${res.warnings.length} · 손 기록 낡음 ${res.stale_min ?? '모름'}분 · kyu_todo ${plan.kyu_todo?.length ?? 0} · held ${plan.held?.length ?? 0}`);
  return mode === 'main' ? 0 : res.errors.length ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
