#!/usr/bin/env node
// scripts/ledger/reqs-check.mjs — M0-1202-B (ci-watch 요구 원장 R1 검사기)
// plan: plans/ci-watch-reqs-20261202.md §1.3 + Kyu 16:49~16:54 수정 규칙·미발부 대기 이유
//
// 검증 범위:
//  - reqs.jsonl: 필드 enum/타입·ID 중복 금지·source 파일 존재
//  - reqs-events.jsonl: 필드·reason 품질(길이 ≥10 · 금칙어)·append-only
//  - 파생 일관: redot_count / edit_count / text_versions.length / state_manual 과 event 상태
//  - 신규 규칙(16:49~16:54): origin=설계심→bubble_ids ≥1 · 미발부(queue 없음+state null)→wait_reason 필수
//                            · superseded_by→state '대체됨' · text_versions 중 current 1개
// exit 0 = OK · exit 1 = reject

import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { resolve, dirname, join, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const HERE = dirname(fileURLToPath(import.meta.url));
const DEFAULT_REPO_ROOT = resolve(HERE, '..', '..');

export const CATS = new Set(['설계심','POS','손님화면','storeport','Admin','러너·CI','방법론','기타']);
export const PRIORITIES = new Set(['P0','P1','P2','P3']);
export const STATES = new Set([null, '실기', '완료', '보류', '대체됨', '폐기', '동결']);
// 닫힘 = 발부 대상 아님 · wait_reason 불필요 (state_manual 이 null 이 아니면 이미 미발부 규칙 비대상)
export const CLOSED_STATES = new Set(['완료', '대체됨', '폐기', '동결']);
export const EVENT_TYPES = new Set(['add','priority','edit','remention','hold','resume','supersede','wait','state']);
export const WAIT_CODES = new Set(['Kyu','결과','순서','보류']);
export const ORIGINS = new Set(['kyu','설계심']);

const ISO_TZ_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
const ID_RE = /^R\d{3}$/;
const REASON_MIN = 10;
const BANNED_REASONS = ['', '.', '..', '...', 'n/a', 'na', '없음', '없다', '그냥', '임시'];

function parseJsonl(text, label) {
  const violations = [];
  const records = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    if (!raw.trim()) continue;
    try {
      records.push({ line: i + 1, data: JSON.parse(raw), raw });
    } catch (e) {
      violations.push(`${label}:${i+1} JSON parse error: ${e.message}`);
    }
  }
  return { records, violations };
}

function isIsoTz(s) {
  if (typeof s !== 'string') return false;
  return ISO_TZ_RE.test(s);
}

function isReasonAcceptable(reason) {
  if (typeof reason !== 'string') return false;
  const t = reason.trim();
  if (t.length < REASON_MIN) return false;
  if (BANNED_REASONS.includes(t.toLowerCase())) return false;
  return true;
}

function scanIssuedIds(repoRoot) {
  const queueDir = join(repoRoot, 'queue');
  const ids = new Set();
  if (!existsSync(queueDir)) return ids;
  for (const hub of readdirSync(queueDir)) {
    const hubDir = join(queueDir, hub);
    let st;
    try { st = statSync(hubDir); } catch { continue; }
    if (!st.isDirectory()) continue;
    for (const f of readdirSync(hubDir)) {
      const m = f.match(/^(R\d{3})\.md$/);
      if (m) ids.add(m[1]);
    }
  }
  return ids;
}

function checkAppendOnly({ eventsPath, baselinePath, repoRoot, strictAppendOnly }) {
  const violations = [];
  const curText = existsSync(eventsPath) ? readFileSync(eventsPath, 'utf8') : '';
  const curLines = curText.split(/\r?\n/).filter(Boolean);

  if (baselinePath) {
    // baseline = snapshot of previous events state. all baseline lines must appear in order at the start of current.
    if (!existsSync(baselinePath)) {
      violations.push(`append-only: baseline not found at ${baselinePath}`);
      return violations;
    }
    const baseText = readFileSync(baselinePath, 'utf8');
    const baseLines = baseText.split(/\r?\n/).filter(Boolean);
    if (curLines.length < baseLines.length) {
      violations.push(`append-only: current events (${curLines.length} lines) shorter than baseline (${baseLines.length})`);
    }
    for (let i = 0; i < baseLines.length; i++) {
      if (curLines[i] !== baseLines[i]) {
        violations.push(`append-only: baseline line ${i+1} modified/removed (expected: ${baseLines[i].slice(0,80)}... got: ${(curLines[i] ?? '<missing>').slice(0,80)}...)`);
        break;
      }
    }
    return violations;
  }

  if (!strictAppendOnly) return violations;

  // git-based append-only: `-` lines (non-header) count = 0 in HEAD diff
  try {
    const rel = eventsPath.startsWith(repoRoot) ? eventsPath.slice(repoRoot.length + 1) : eventsPath;
    const diff = execSync(`git -C ${JSON.stringify(repoRoot)} diff --unified=0 -- ${JSON.stringify(rel)}`, { encoding: 'utf8' });
    for (const line of diff.split(/\r?\n/)) {
      if (!line) continue;
      if (line.startsWith('---')) continue;
      if (line.startsWith('-')) {
        violations.push(`append-only: unstaged deletion detected in ${rel}: ${line.slice(0, 120)}`);
      }
    }
    // also check staged
    const diffStaged = execSync(`git -C ${JSON.stringify(repoRoot)} diff --cached --unified=0 -- ${JSON.stringify(rel)}`, { encoding: 'utf8' });
    for (const line of diffStaged.split(/\r?\n/)) {
      if (!line) continue;
      if (line.startsWith('---')) continue;
      if (line.startsWith('-')) {
        violations.push(`append-only: staged deletion detected in ${rel}: ${line.slice(0, 120)}`);
      }
    }
  } catch (e) {
    // not a git repo or git not available — skip
  }
  return violations;
}

export function validateLedger({
  reqsPath,
  eventsPath,
  repoRoot = DEFAULT_REPO_ROOT,
  eventsBaseline = null,
  strictAppendOnly = false,
} = {}) {
  const violations = [];

  if (!reqsPath)   reqsPath   = join(repoRoot, 'ledger', 'reqs.jsonl');
  if (!eventsPath) eventsPath = join(repoRoot, 'ledger', 'reqs-events.jsonl');

  // ── 1) parse ──────────────────────────────────────────────────────────────
  if (!existsSync(reqsPath))   { violations.push(`reqs.jsonl not found: ${reqsPath}`); return { ok: false, violations }; }
  if (!existsSync(eventsPath)) { violations.push(`reqs-events.jsonl not found: ${eventsPath}`); return { ok: false, violations }; }

  const { records: reqRecs, violations: reqParseV } = parseJsonl(readFileSync(reqsPath, 'utf8'), 'reqs.jsonl');
  const { records: evtRecs, violations: evtParseV } = parseJsonl(readFileSync(eventsPath, 'utf8'), 'reqs-events.jsonl');
  violations.push(...reqParseV, ...evtParseV);
  if (violations.length) return { ok: false, violations };

  // ── 2) reqs.jsonl schema ──────────────────────────────────────────────────
  const issuedIds = scanIssuedIds(repoRoot);
  const seenIds = new Set();
  const reqsById = new Map();

  for (const { line, data: r } of reqRecs) {
    const where = `reqs.jsonl:${line}`;

    if (!ID_RE.test(r.id ?? '')) { violations.push(`${where} id must match /R\\d{3}/: got ${JSON.stringify(r.id)}`); continue; }
    if (seenIds.has(r.id))        { violations.push(`${where} duplicate id ${r.id}`); continue; }
    seenIds.add(r.id);
    reqsById.set(r.id, { line, r });

    if (!CATS.has(r.cat))        violations.push(`${where} cat invalid: ${JSON.stringify(r.cat)}`);
    if (typeof r.title !== 'string' || r.title.length === 0 || r.title.length > 60)
      violations.push(`${where} title must be string ≤60: got len=${r.title?.length}`);
    if (!isIsoTz(r.asked_at))    violations.push(`${where} asked_at must be ISO+TZ: ${JSON.stringify(r.asked_at)}`);
    if (typeof r.source !== 'string' || !r.source.length)
      violations.push(`${where} source must be non-empty string`);
    else {
      const srcFile = r.source.split('#')[0];
      const abs = isAbsolute(srcFile) ? srcFile : join(repoRoot, srcFile);
      if (!existsSync(abs)) violations.push(`${where} source file not found: ${srcFile}`);
    }
    if (!PRIORITIES.has(r.priority)) violations.push(`${where} priority invalid: ${JSON.stringify(r.priority)}`);
    if (!STATES.has(r.state_manual)) violations.push(`${where} state_manual invalid: ${JSON.stringify(r.state_manual)}`);
    if (!Number.isInteger(r.redot_count) || r.redot_count < 0)
      violations.push(`${where} redot_count must be int ≥0: ${JSON.stringify(r.redot_count)}`);
    if (!Number.isInteger(r.edit_count) || r.edit_count < 0)
      violations.push(`${where} edit_count must be int ≥0: ${JSON.stringify(r.edit_count)}`);
    if (r.last_asked_at !== null && !isIsoTz(r.last_asked_at))
      violations.push(`${where} last_asked_at must be ISO+TZ or null`);

    // new fields (16:49~16:54)
    if (!ORIGINS.has(r.origin)) violations.push(`${where} origin must be one of ${[...ORIGINS].join('|')}`);

    if (!Array.isArray(r.bubble_ids)) {
      violations.push(`${where} bubble_ids must be array`);
    } else if (r.origin === '설계심' && r.bubble_ids.length === 0) {
      violations.push(`${where} origin=설계심 요구는 bubble_ids 가 ≥1 이어야 함 (R2 §4 거짓 ID 금지 — "미도착:<단계>" 표기는 허용)`);
    }

    // text_versions (list of {at,text,current})
    if (!Array.isArray(r.text_versions) || r.text_versions.length === 0) {
      violations.push(`${where} text_versions 최소 1개 필요`);
    } else {
      let currentCount = 0;
      for (let i = 0; i < r.text_versions.length; i++) {
        const tv = r.text_versions[i];
        if (!tv || typeof tv !== 'object') { violations.push(`${where} text_versions[${i}] must be object`); continue; }
        if (!isIsoTz(tv.at))           violations.push(`${where} text_versions[${i}].at must be ISO+TZ`);
        if (typeof tv.text !== 'string' || !tv.text.length)
          violations.push(`${where} text_versions[${i}].text must be non-empty string`);
        if (typeof tv.current !== 'boolean')
          violations.push(`${where} text_versions[${i}].current must be boolean`);
        if (tv.current === true) currentCount++;
      }
      if (currentCount !== 1)
        violations.push(`${where} text_versions 중 current:true 가 정확히 1개여야 함 (got ${currentCount})`);
    }

    // supersede
    if (r.superseded_by !== undefined && r.superseded_by !== null) {
      if (!ID_RE.test(r.superseded_by))
        violations.push(`${where} superseded_by must match /R\\d{3}/`);
      if (r.state_manual !== '대체됨')
        violations.push(`${where} superseded_by 가 있으면 state_manual='대체됨' 이어야 함 (got ${JSON.stringify(r.state_manual)})`);
    } else if (r.state_manual === '대체됨') {
      violations.push(`${where} state_manual='대체됨' 이면 superseded_by 필수`);
    }

    // 미발부 → wait_reason 필수
    const isIssued = issuedIds.has(r.id);
    const isSuperseded = !!r.superseded_by;
    if (!isIssued && r.state_manual === null && !isSuperseded) {
      if (!r.wait_reason || typeof r.wait_reason !== 'object') {
        violations.push(`${where} 미발부(queue 없음·state_manual null) 요구는 wait_reason 필수 (규칙 ⑤ · Kyu 16:54)`);
      } else {
        if (!WAIT_CODES.has(r.wait_reason.code))
          violations.push(`${where} wait_reason.code 는 ${[...WAIT_CODES].join('|')} 중 하나 (got ${JSON.stringify(r.wait_reason.code)})`);
        if (typeof r.wait_reason.text !== 'string' || r.wait_reason.text.trim().length < 3)
          violations.push(`${where} wait_reason.text 는 비어있지 않은 문자열이어야 함 (≥3자)`);
      }
    }
  }

  // ── 3) events schema ──────────────────────────────────────────────────────
  const evtByReq = new Map(); // id -> [{type, at, ...}, ...]

  for (const { line, data: e } of evtRecs) {
    const where = `reqs-events.jsonl:${line}`;
    if (!isIsoTz(e.at)) violations.push(`${where} at must be ISO+TZ`);
    if (!ID_RE.test(e.id ?? '')) { violations.push(`${where} id must match /R\\d{3}/`); continue; }
    if (!EVENT_TYPES.has(e.type)) { violations.push(`${where} type must be one of ${[...EVENT_TYPES].join('|')}`); continue; }
    if (!isReasonAcceptable(e.reason))
      violations.push(`${where} reason 필수 (길이 ≥${REASON_MIN}자, 금칙어 아님) got=${JSON.stringify(e.reason)}`);
    if (e.type === 'priority') {
      if (!PRIORITIES.has(e.priority))
        violations.push(`${where} priority 이벤트 priority 필드 enum 필수`);
      if (e.prev !== undefined && !PRIORITIES.has(e.prev))
        violations.push(`${where} priority 이벤트 prev enum 아님`);
    }
    if (e.type === 'hold') {
      if (e.state_manual !== '보류')
        violations.push(`${where} hold 이벤트 state_manual='보류' 필요`);
      if (typeof e.resume_when !== 'string' || !e.resume_when.length)
        violations.push(`${where} hold 이벤트 resume_when 필수`);
    }
    if (e.type === 'state') {
      if (typeof e.to !== 'string' || !STATES.has(e.to) || e.to === null)
        violations.push(`${where} state 이벤트 to 필수 (${[...STATES].filter(Boolean).join('|')}) got=${JSON.stringify(e.to)}`);
    }
    if (e.type === 'resume') {
      if (e.state_manual !== null)
        violations.push(`${where} resume 이벤트 state_manual=null 필요`);
    }
    if (!evtByReq.has(e.id)) evtByReq.set(e.id, []);
    evtByReq.get(e.id).push(e);
  }

  // ── 4) 파생 일관성 ────────────────────────────────────────────────────────
  for (const [id, { line, r }] of reqsById) {
    const es = evtByReq.get(id) ?? [];
    const remention = es.filter(e => e.type === 'remention').length;
    const edits = es.filter(e => e.type === 'edit').length;
    const adds  = es.filter(e => e.type === 'add').length;

    if (adds < 1) violations.push(`reqs.jsonl:${line} id=${id} 'add' 이벤트 없음`);
    if (r.redot_count !== remention)
      violations.push(`reqs.jsonl:${line} id=${id} redot_count=${r.redot_count} ≠ events remention count ${remention}`);
    if (r.edit_count !== edits)
      violations.push(`reqs.jsonl:${line} id=${id} edit_count=${r.edit_count} ≠ events edit count ${edits}`);

    // edit = 새 text_version 1개와 짝 (즉, text_versions.length = edit_count + 1)
    if (Array.isArray(r.text_versions) && r.text_versions.length !== edits + 1) {
      violations.push(`reqs.jsonl:${line} id=${id} text_versions.length=${r.text_versions.length} ≠ edit_count+1=${edits+1}`);
    }

    // last_asked_at = max(asked_at, remention.at)
    const timestamps = [r.asked_at, ...es.filter(e => e.type === 'remention').map(e => e.at)];
    const expected = timestamps.filter(Boolean).sort().at(-1);
    if (expected && r.last_asked_at !== expected)
      violations.push(`reqs.jsonl:${line} id=${id} last_asked_at=${r.last_asked_at} ≠ max(asked_at, remention.at)=${expected}`);

    // supersede event → state 대체됨
    if (es.some(e => e.type === 'supersede') && r.state_manual !== '대체됨')
      violations.push(`reqs.jsonl:${line} id=${id} supersede 이벤트가 있으면 state_manual='대체됨'`);
  }

  // ── 5) append-only ────────────────────────────────────────────────────────
  violations.push(...checkAppendOnly({ eventsPath, baselinePath: eventsBaseline, repoRoot, strictAppendOnly }));

  return { ok: violations.length === 0, violations };
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--reqs') out.reqsPath = argv[++i];
    else if (a === '--events') out.eventsPath = argv[++i];
    else if (a === '--repo-root') out.repoRoot = argv[++i];
    else if (a === '--baseline') out.eventsBaseline = argv[++i];
    else if (a === '--strict-append') out.strictAppendOnly = true;
    else if (a === '--help' || a === '-h') out.help = true;
  }
  return out;
}

function printHelp() {
  console.log(`Usage: node scripts/ledger/reqs-check.mjs [options]
  --reqs <path>         ledger/reqs.jsonl (default)
  --events <path>       ledger/reqs-events.jsonl (default)
  --repo-root <path>    repo root (default: inferred from script path)
  --baseline <path>     snapshot of previous events for append-only check
  --strict-append       use git diff for append-only check
`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) { printHelp(); process.exit(0); }
  const { ok, violations } = validateLedger(args);
  for (const v of violations) console.error(`✘ ${v}`);
  if (ok) console.log(`✓ reqs-check: ${new Date().toISOString()} ledger OK`);
  process.exit(ok ? 0 : 1);
}
