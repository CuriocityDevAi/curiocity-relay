// scripts/watch/archive.mjs  M1-1212-E — 보관함: 요구 원장(reqs.jsonl) + 감사(ledger/audit-reqs-*.md) 합치기
//
// 보관함 = 오케가 아직 안 꺼낸 살아 있는 요구만. 감사가 "이미 됨"·"실기 대기"·"낡음 후보" 로 본 것은
// Kyu 할 일 쪽이라 빠지고, 계획(held)에 이미 있거나 진행 중인 것도 빠진다.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isArchiveExcluded } from './closed-states.mjs';

const SECTION_VERDICT = [
  [/이미 됨/, '이미 됨'], [/실기 대기/, '실기 대기'], [/살아 있음/, '살아 있음'], [/낡음/, '낡음 후보'], [/판단 불가/, '판단 불가'],
];

/** 최신 감사 파일 → Map(R → { verdict, evidence, note, size, bundle, file, line }) */
export function readAudit(repoRoot) {
  const dir = join(repoRoot, 'ledger');
  if (!existsSync(dir)) return new Map();
  const file = readdirSync(dir).filter((f) => /^audit-reqs-\d{8}\.md$/.test(f)).sort().pop();
  return file ? parseAudit(readFileSync(join(dir, file), 'utf8'), `ledger/${file}`) : new Map();
}

export function parseAudit(text, file = '') {
  const out = new Map();
  let verdict = null;
  text.split('\n').forEach((line, i) => {
    const h = line.match(/^## (.+)/);
    if (h) { verdict = /^\d+\./.test(h[1]) ? (SECTION_VERDICT.find(([re]) => re.test(h[1]))?.[1] || null) : null; return; }
    if (!verdict || !/^\| R\d{3} \|/.test(line)) return;
    const c = line.split('|').slice(1, -1).map((s) => s.trim());
    const note = c[6] || '';
    out.set(c[0], {
      verdict, evidence: c[5] || '', note, file, line: i + 1,
      size: verdict === '살아 있음' ? (note.match(/^([SML](?:~[SML])?)(?![A-Za-z])/)?.[1] || null) : null,
      bundle: note.match(/묶음 ([A-Z])/)?.[1] || null,
    });
  });
  return out;
}

const DAY = 86_400_000;
export const OLD_DAYS = 10; // 이보다 묵으면 노랑

/**
 * @returns {{rows: object[], cats: {name,count}[]}} rows 정렬: ★ 순서 → P → 묵은 순
 */
export function buildArchive({ reqs = [], audit = new Map(), plan, inProgressReqIds = new Set(), nowMs }) {
  const heldReqs = new Set(plan.held.flatMap((h) => h.req_ids));
  const closing = new Set(plan.close_proposals.map((c) => c.req_id));
  const star = new Map();
  // 결정 대기(◆ Kyu 할 일) 중인 요구는 꺼낼 후보(★)가 아니다 — Kyu 할 일에만 표시.
  const deciding = new Set((plan.kyu_todo || []).filter((t) => t.kind === '결정').flatMap((t) => t.req_ids || []));
  [...plan.next].sort((a, b) => a.order - b.order).forEach((n) => (n.req_ids || []).forEach((id) => { if (!deciding.has(id)) star.set(id, n); }));
  const rows = [];
  for (const r of reqs) {
    const a = audit.get(r.id) || null;
    if (isArchiveExcluded(r.state_manual)) {
      // 감사가 "살아 있음/판단 불가" 로 되돌린 것만 예외로 남긴다(원장이 감사보다 늦음).
      if (!(a && (a.verdict === '살아 있음' || a.verdict === '판단 불가'))) continue;
    } else if (a && a.verdict !== '살아 있음' && a.verdict !== '판단 불가') continue;
    if (heldReqs.has(r.id) || inProgressReqIds.has(r.id)) continue;
    const n = star.get(r.id);
    const asked = Date.parse(r.asked_at);
    rows.push({
      id: r.id, req: r, audit: a, title: r.title || '', cat: r.cat || '기타', priority: r.priority || 'P?',
      redot: r.redot_count || 0, days: Number.isFinite(asked) ? Math.max(0, Math.floor((nowMs - asked) / DAY)) : null,
      verdict: r.state_manual === '보류' ? '보류' : (a?.verdict || '감사 전'), size: a?.size || n?.size || null,
      star: n ? n.order : null, waiting: n?.waiting_for || r.wait_reason?.text || '', closing: closing.has(r.id),
    });
  }
  rows.sort((a, b) => (a.star ?? 99) - (b.star ?? 99) || a.priority.localeCompare(b.priority) || (b.days ?? 0) - (a.days ?? 0) || a.id.localeCompare(b.id));
  const counts = new Map();
  for (const r of rows) counts.set(r.cat, (counts.get(r.cat) || 0) + 1);
  return { rows, cats: [...counts].map(([name, count]) => ({ name, count })) };
}
