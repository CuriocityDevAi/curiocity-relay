// scripts/watch/reqs-view.mjs — M0-1202-C / M0-1202-G (ci-watch 요구 구역 R3+R4+R6)
// plan: plans/ci-watch-reqs-20261202.md §7 + 승인 시안 요소 (Kyu 16:49 · 16:54)
//
// 데이터 실존 원칙(Kyu 16:17):
//   - 원장(ledger/reqs.jsonl + reqs-events.jsonl) 에서만 읽는다.
//   - 데이터 없는 칸은 렌더하지 않는다. "다음 깨어남" 같은 출처 없는 칸은 아예 그리지 않음.
//   - 원장 파일이 없거나 깨지면 "요구 (원장 미생성/오류)" 한 줄만.
//
// 데이터 수집은 collectReqsData(repoRoot, {nowMs}) — fs/git 접근.
// 렌더는 renderReqsSection({data, allJson, nowMs, termW}) — 순수. 테스트 주입 가능.

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { displayWidth, padEndWidth, stripAnsi, truncateWidth } from './text-width.mjs';

const C = {
  reset: '\x1b[0m', bold: '\x1b[1m', dim: '\x1b[2m',
  red: '\x1b[31m', green: '\x1b[32m', yellow: '\x1b[33m', cyan: '\x1b[36m',
};
const col = (t, ...codes) => codes.join('') + t + C.reset;

export const REQS_DEFAULT_ROWS = 8;
// 이관 범위: 11-30 이후 (plan §8)
export const TRANSFER_CUTOFF_DATE_ISO = '2026-11-30';
// R6: 분류 필터 순환 목록 (plan §7.3)
export const CAT_LIST = ['설계심', 'POS', '손님화면', 'storeport', 'Admin', '러너·CI', '방법론', '기타'];

// M2-1203-H: anomaly 코드 → 한글 레이블 (상세 화면·행 표시 공용)
export const ANOMALY_KO = {
  'issued·no-queue': '큐 연결 없음',
  'done·no-pr':      'PR 연결 없음',
  'hold·running':    '보류인데 진행 중',
  'hold·stale':      '보류 7일+',
  'nudged·still':    '재언급 후 미발부',
};

/** M2-1203-F: 현재 필터/정렬 기준으로 화면에 보이는 req 행 수. */
export function computeShownReqsCount(data, filterCat = null) {
  if (!data?.ok) return 0;
  const filtered = filterCat ? data.reqs.filter(r => r.cat === filterCat) : data.reqs;
  return Math.min(filtered.length, REQS_DEFAULT_ROWS);
}

// ─── ledger I/O ────────────────────────────────────────────────────────────

export function parseJsonl(text) {
  if (!text) return [];
  const out = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    try { out.push(JSON.parse(line)); } catch { /* skip bad line */ }
  }
  return out;
}

export function readLedger(repoRoot) {
  const reqsPath = join(repoRoot, 'ledger', 'reqs.jsonl');
  const eventsPath = join(repoRoot, 'ledger', 'reqs-events.jsonl');
  if (!existsSync(reqsPath)) return { ok: false, reason: '원장 미생성' };
  try {
    const reqs = parseJsonl(readFileSync(reqsPath, 'utf8'));
    const events = existsSync(eventsPath)
      ? parseJsonl(readFileSync(eventsPath, 'utf8'))
      : [];
    if (reqs.length === 0) return { ok: false, reason: '원장 미생성' };
    return { ok: true, reqs, events };
  } catch (e) {
    return { ok: false, reason: `원장 오류 (${String(e.message).slice(0, 40)})` };
  }
}

export function scanIssuedIds(repoRoot) {
  const queueDir = join(repoRoot, 'queue');
  const issued = new Map();
  if (!existsSync(queueDir)) return issued;
  let hubs;
  try { hubs = readdirSync(queueDir); } catch { return issued; }
  for (const hub of hubs) {
    const hubDir = join(queueDir, hub);
    try { if (!statSync(hubDir).isDirectory()) continue; } catch { continue; }
    let files;
    try { files = readdirSync(hubDir); } catch { continue; }
    for (const f of files) {
      const m = f.match(/^(R\d{3})\.md$/);
      if (m) issued.set(m[1], hub);
    }
  }
  return issued;
}

// M2-1203-H: 프롬프트 본문에서 R-ref 추출 (범위 R001~R034 + 단독 R번호).
export function extractReqRefsFromText(text) {
  const refs = new Set();
  for (const m of String(text).matchAll(/R(\d{3})~R(\d{3})/g)) {
    const start = parseInt(m[1], 10);
    const end   = parseInt(m[2], 10);
    for (let i = start; i <= Math.min(end, start + 50); i++) {
      refs.add('R' + String(i).padStart(3, '0'));
    }
  }
  for (const m of String(text).matchAll(/\bR(\d{3})\b/g)) {
    refs.add('R' + m[1]);
  }
  return refs;
}

// M2-1203-H: events reason 에 #\d+ 또는 PR# 가 있으면 해당 req 는 PR 연결 있음으로 간주.
export function buildLinkedPrIdsFromEvents(events) {
  const linked = new Set();
  for (const ev of (events || [])) {
    if (!ev.id || !ev.reason) continue;
    if (/#\d+/.test(ev.reason) || /PR#/.test(ev.reason)) linked.add(ev.id);
  }
  return linked;
}

// M2-1203-H: 큐 파일 이름(R번호.md) + 프롬프트 본문 R-ref + source 경로 일치로 발부 판정.
export function scanExtendedIssuedIds(repoRoot, reqs) {
  const issued = scanIssuedIds(repoRoot);

  // req.source → basename (경로#앵커 제거)
  const sourceFileMap = new Map(); // basename → req.id
  for (const req of (reqs || [])) {
    if (!req.source) continue;
    const bn = req.source.split('#')[0].split('/').pop();
    if (bn) sourceFileMap.set(bn, req.id);
  }

  const queueDir = join(repoRoot, 'queue');
  if (!existsSync(queueDir)) return issued;
  let hubs;
  try { hubs = readdirSync(queueDir); } catch { return issued; }

  for (const hub of hubs) {
    const hubDir = join(queueDir, hub);
    try { if (!statSync(hubDir).isDirectory()) continue; } catch { continue; }
    let files;
    try { files = readdirSync(hubDir); } catch { continue; }
    for (const f of files) {
      if (!f.endsWith('.md')) continue;
      let body;
      try { body = readFileSync(join(hubDir, f), 'utf8'); } catch { continue; }

      // R-ref 추출 (범위 + 단독)
      const refs = extractReqRefsFromText(body);
      for (const rId of refs) {
        if (!issued.has(rId)) issued.set(rId, `${hub}/ref`);
      }

      // source 파일 경로 일치
      for (const [bn, reqId] of sourceFileMap) {
        if (!issued.has(reqId) && body.includes(bn)) {
          issued.set(reqId, `${hub}/source`);
        }
      }
    }
  }
  return issued;
}

function gitLastCommit(repoRoot, path) {
  try {
    const out = execFileSync('git',
      ['log', '-1', '--format=%H %ct', '--', path],
      { cwd: repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (!out) return null;
    const [sha, ct] = out.split(/\s+/);
    const n = Number(ct);
    if (!Number.isFinite(n)) return null;
    return { sha, atMs: n * 1000 };
  } catch {
    return null;
  }
}

export function collectReqsData({ repoRoot, nowMs }) {
  const ledger = readLedger(repoRoot);
  if (!ledger.ok) return { ok: false, reason: ledger.reason };
  // M2-1203-H: 큐 파일 이름 + 프롬프트 본문 R-ref + source 경로 일치로 발부 판정
  const issuedIds = scanExtendedIssuedIds(repoRoot, ledger.reqs);
  // M2-1203-H: events reason 에 #\d+·PR# 가 있으면 PR 연결 있음으로 간주
  const linkedPrIds = buildLinkedPrIdsFromEvents(ledger.events);
  const ledgerInfo = gitLastCommit(repoRoot, 'ledger/reqs.jsonl');
  const queueInfo = gitLastCommit(repoRoot, 'queue');
  const preTransferMissing = estimatePreTransferMissing(repoRoot, ledger.reqs);
  return {
    ok: true,
    reqs: ledger.reqs,
    events: ledger.events,
    issuedIds,
    linkedPrIds,
    ledgerSha: ledgerInfo?.sha || null,
    ledgerAtMs: ledgerInfo?.atMs || null,
    lastIssueAtMs: queueInfo?.atMs || null,
    preTransferMissing,
    nowMs,
  };
}

export function estimatePreTransferMissing(repoRoot, reqs) {
  const ledgerDir = join(repoRoot, 'ledger');
  if (!existsSync(ledgerDir)) return 0;
  let files;
  try { files = readdirSync(ledgerDir); } catch { return 0; }
  const referenced = new Set(
    reqs.map(r => (r.source || '').split('#')[0].replace(/^ledger\//, ''))
  );
  let miss = 0;
  for (const f of files) {
    if (!/^decision-.*-2026(10|11)\d{2}/.test(f)) continue;
    if (!referenced.has(f)) miss++;
  }
  return miss;
}

// ─── pure classification / sort ────────────────────────────────────────────

export function classifyReq(req, issuedIds) {
  const st = req.state_manual;
  if (st === '완료') return '완료';
  if (st === '보류') return '보류';
  if (st === '실기') return '실기';
  if (st === '대체됨') return '대체됨';
  if (issuedIds?.has?.(req.id)) return '발부';
  return '미발부';
}

export function askedAtMs(req) {
  if (!req?.asked_at) return null;
  const t = new Date(req.asked_at).getTime();
  return Number.isFinite(t) ? t : null;
}

export function askedDateShort(req) {
  if (!req?.asked_at) return '';
  const m = String(req.asked_at).match(/^\d{4}-(\d{2})-(\d{2})/);
  return m ? `${m[1]}-${m[2]}` : '';
}

export function pendingDays(req, nowMs) {
  const t = askedAtMs(req);
  if (t === null) return null;
  return Math.max(0, (nowMs - t) / 86_400_000);
}

export function sortReqs(reqs, issuedIds) {
  const priRank = { P0: 0, P1: 1, P2: 2, P3: 3 };
  return [...reqs].sort((a, b) => {
    const ra = priRank[a.priority] ?? 9;
    const rb = priRank[b.priority] ?? 9;
    if (ra !== rb) return ra - rb;
    const dotA = a.redot_count || 0;
    const dotB = b.redot_count || 0;
    if (dotA !== dotB) return dotB - dotA;
    const ta = askedAtMs(a) || 0;
    const tb = askedAtMs(b) || 0;
    return ta - tb; // older asked_at = longer pending → earlier
  });
}

export function computeHeadCounts(reqs, issuedIds) {
  let 미완 = 0, 미발부 = 0, 보류 = 0, redot = 0;
  for (const r of reqs) {
    const st = r.state_manual;
    if (st !== '완료' && st !== '대체됨') 미완++;
    if (st === '보류') 보류++;
    else if (st === null && !issuedIds?.has?.(r.id)) 미발부++;
    redot += r.redot_count || 0;
  }
  return { 미완, 미발부, 보류, redot };
}

export function groupWaitReasons(reqs, issuedIds) {
  const counts = new Map();
  let missing = 0;
  for (const r of reqs) {
    if (!(r.state_manual === null && !issuedIds?.has?.(r.id))) continue;
    const wr = r.wait_reason;
    if (!wr || !wr.code) { missing++; continue; }
    counts.set(wr.code, (counts.get(wr.code) || 0) + 1);
  }
  return { counts, missing };
}

export function anyHubRunning(hubs) {
  if (!hubs) return false;
  for (const k of Object.keys(hubs)) {
    if (hubs[k]?.current) return true;
  }
  return false;
}

export function sendableUnissued(reqs, issuedIds) {
  const out = [];
  for (const r of reqs) {
    if (!(r.state_manual === null && !issuedIds?.has?.(r.id))) continue;
    const code = r.wait_reason?.code;
    if (code === 'Kyu' || code === '보류') continue;
    out.push(r);
  }
  return out;
}

// ─── age formatting ────────────────────────────────────────────────────────

export function ageSec(nowMs, atMs) {
  if (!atMs) return null;
  return Math.max(0, Math.round((nowMs - atMs) / 1000));
}

export function fmtAgeShort(sec) {
  if (sec === null || sec === undefined) return '';
  if (sec < 60) return `${sec}초 전`;
  if (sec < 3600) return `${Math.round(sec / 60)}분 전`;
  if (sec < 86400) return `${Math.round(sec / 3600)}시간 전`;
  return `${Math.round(sec / 86400)}일 전`;
}

export function headColorForAge(sec) {
  if (sec === null || sec === undefined) return '';
  if (sec > 300) return C.yellow;
  if (sec > 60) return C.dim;
  return '';
}

// ─── R4: 모순 감지 ──────────────────────────────────────────────────────────

// ctx: { issuedIds, claimStates, linkedPrIds, mergedPrIds, nowMs }
// 반환: Map<id, string[]> — 요구별 anomaly code 배열.
export function computeReqAnomalies(reqs, events, ctx) {
  const {
    issuedIds = new Map(),
    claimStates = new Map(),
    linkedPrIds = new Set(),
    mergedPrIds = new Set(),
    nowMs = Date.now(),
  } = ctx || {};

  const MS_7D = 7 * 24 * 3600_000;
  const MS_48H = 48 * 3600_000;

  const evByReq = new Map();
  for (const ev of (events || [])) {
    if (!ev.id) continue;
    if (!evByReq.has(ev.id)) evByReq.set(ev.id, []);
    evByReq.get(ev.id).push(ev);
  }

  const result = new Map();
  for (const req of reqs) {
    const codes = [];
    const st = req.state_manual;
    const revs = evByReq.get(req.id) || [];

    // ⚠ISSUED-NOQUE
    if (st === '실기' && !issuedIds.has(req.id)) codes.push('issued·no-queue');

    // ⚠DONE-NOPR
    if (st === '완료' && !linkedPrIds.has(req.id)) codes.push('done·no-pr');

    // ⚠HOLD-RUN
    if (st === '보류' && claimStates.get(req.id) === 'started') codes.push('hold·running');

    // ⚠HOLD-STALE: 마지막 hold 이벤트 7일 초과
    if (st === '보류') {
      const holdEvs = revs.filter(e => e.type === 'hold');
      if (holdEvs.length > 0) {
        const lastHold = holdEvs.reduce((a, b) =>
          new Date(a.at).getTime() > new Date(b.at).getTime() ? a : b
        );
        if (nowMs - new Date(lastHold.at).getTime() > MS_7D) codes.push('hold·stale');
      }
    }

    // ⚠PR-MERGED-OPEN
    if (mergedPrIds.has(req.id) && st !== '완료') codes.push('merged·open');

    // ⚠REMENTION-NOMOVE: 48h 내 remention 있고 그 이후 상태 변화 없음
    const rementions = revs.filter(e => e.type === 'remention');
    if (rementions.length > 0) {
      const lastMention = rementions.reduce((a, b) =>
        new Date(a.at).getTime() > new Date(b.at).getTime() ? a : b
      );
      const mentionMs = new Date(lastMention.at).getTime();
      if (nowMs - mentionMs <= MS_48H) {
        const stateChange = revs.some(e =>
          (e.type === 'hold' || e.type === 'resume' || e.type === 'priority') &&
          new Date(e.at).getTime() > mentionMs
        );
        if (!stateChange) codes.push('nudged·still');
      }
    }

    // ⚠PRIORITY-NOREASON: 검사기가 차단하지만 런타임도 감지
    const badPriority = revs.some(e => e.type === 'priority' && (!e.reason || e.reason.length < 10));
    if (badPriority) codes.push('no-reason');

    if (codes.length > 0) result.set(req.id, codes);
  }
  return result;
}

// ─── R4: 신선도 머리줄 ──────────────────────────────────────────────────────

// 순수 함수. R4: lSec > 300 → ⚠ 원장 지연 텍스트 추가 + 노랑. R6: filterCat 표시.
// M2-1203-H: filterCat=null 도 "전체 (1/N)" 항상 표시.
export function renderHeader({ totalCount, headCounts, ledgerSha, ledgerAtMs, nowMs, W, filterCat = null }) {
  const { 미완, 미발부, 보류, redot } = headCounts;
  const headParts = [
    `${totalCount}건`,
    `미완 ${미완}`,
    `미발부 ${미발부}`,
    `보류 ${보류}`,
    `🔴 ${redot}`,
  ];
  let headTxt = `─ 요구 (${headParts.join(' · ')})`;
  // M2-1203-H: 전체=1, 각 분류=2~N 으로 항상 표시
  const catTotal = CAT_LIST.length + 1;
  if (filterCat) {
    const catIdx = CAT_LIST.indexOf(filterCat);
    headTxt += `  [f] 분류: ${filterCat} (${catIdx + 2}/${catTotal})`;
  } else {
    headTxt += `  [f] 분류: 전체 (1/${catTotal})`;
  }
  if (ledgerSha) headTxt += ` · 원장 ${String(ledgerSha).slice(0, 7)}`;
  const lSec = ageSec(nowMs, ledgerAtMs);
  if (lSec !== null) headTxt += ` · ${fmtAgeShort(lSec)}`;
  if (lSec !== null && lSec > 300) headTxt += ' ⚠ 원장 지연';
  headTxt += ' ';
  const ageColor = headColorForAge(lSec);
  return ageColor
    ? col(padHead(headTxt, W), C.bold, ageColor)
    : col(padHead(headTxt, W), C.bold);
}

// ─── rendering ─────────────────────────────────────────────────────────────

function padHead(prefix, W) {
  const w = displayWidth(prefix);
  const fill = '─'.repeat(Math.max(0, W - 1 - w));
  return prefix + fill;
}

// R6: 상세 패널 — req 한 건의 원문 이력·이벤트 이력·대기 이유·출처를 렌더.
// 없는 칸은 "없음" (지어내지 않기).
// M2-1203-H: anomalies 파라미터 추가 — 경고가 있으면 한글 레이블 1줄 표시.
export function renderDetailPanel(req, events, { W = 120, anomalies = [] } = {}) {
  if (!req) return [];
  const lines = [];
  const reqEvents = (events || []).filter(e => e.id === req.id);

  const hdrText = `─ ${req.id} 상세 `;
  lines.push(col(padHead(hdrText, W), C.bold, C.cyan));

  // 기본 정보
  const st = req.state_manual || '미발부';
  const statusColored = st === '미발부' ? col(st, C.red)
    : st === '발부' ? col(st, C.yellow)
    : st === '실기' ? col(st, C.cyan)
    : st === '완료' ? col(st, C.green)
    : st === '보류' ? col(st, C.dim)
    : st;
  lines.push(`  분류: ${req.cat || '없음'}  우선순위: ${req.priority || '없음'}  상태: ${statusColored}`);
  // M2-1203-H: 경고 한글 레이블 (상세 화면에 뜻 한 줄)
  if (anomalies.length > 0) {
    const labels = anomalies.map(c => `⚠${ANOMALY_KO[c] ?? c}`).join(' · ');
    lines.push(`  ${col(labels, C.red)}`);
  }

  // 날짜 + 출처
  const askedDate = req.asked_at ? String(req.asked_at).slice(0, 10) : '없음';
  lines.push(`  요청일: ${askedDate}  출처: ${req.source || '없음'}`);

  // 대기 이유
  const wr = req.wait_reason;
  const wrStr = wr ? `${wr.code || '없음'} · ${wr.text || '없음'}` : '없음';
  lines.push(`  대기 이유: ${wrStr}`);

  // 텍스트 이력 (text_versions)
  const versions = Array.isArray(req.text_versions) ? req.text_versions : [];
  lines.push('');
  if (versions.length === 0) {
    lines.push(`  텍스트 이력: 없음`);
  } else {
    lines.push(`  텍스트 이력 (${versions.length}):`);
    for (let i = versions.length - 1; i >= 0; i--) {
      const tag = i === versions.length - 1 ? '현재' : `이전 ${versions.length - 1 - i}`;
      const txt = typeof versions[i] === 'string'
        ? versions[i]
        : (versions[i]?.text || JSON.stringify(versions[i]));
      lines.push(`    [${tag}] ${truncateWidth(txt, Math.max(W - 14, 20))}`);
    }
  }

  // 이벤트 이력
  lines.push('');
  if (reqEvents.length === 0) {
    lines.push(`  이벤트 이력: 없음`);
  } else {
    const sorted = [...reqEvents].sort((a, b) => new Date(a.at) - new Date(b.at));
    lines.push(`  이벤트 이력 (${sorted.length}):`);
    for (const ev of sorted) {
      const dateStr = ev.at ? String(ev.at).slice(0, 16).replace('T', ' ') : '없음';
      const typeStr = padEndWidth(ev.type || '?', 10);
      const priStr = ev.priority ? ` → ${ev.priority}` : '';
      const reasonPart = ev.reason
        ? ` · "${truncateWidth(ev.reason, Math.max(W - 52, 20))}"`
        : '';
      lines.push(`    ${col(dateStr, C.dim)} ${col(typeStr, C.cyan)}${priStr}${reasonPart}`);
    }
  }

  lines.push('');
  lines.push(`  ${col('d / Esc 닫기', C.dim)}`);
  return lines;
}

export function renderReqsSection({ data, allJson, nowMs, termW = 120, cursor = -1, detailOpen = false, filterCat = null }) {
  const W = Math.max(termW || 120, 60);
  const lines = [];

  if (!data || !data.ok) {
    const reason = (data && data.reason) || '원장 미생성';
    const prefix = `─ 요구 (${reason}) `;
    lines.push(col(padHead(prefix, W), C.bold, C.dim));
    return lines;
  }

  const { reqs, events, issuedIds, ledgerSha, ledgerAtMs, lastIssueAtMs, preTransferMissing } = data;
  const head = computeHeadCounts(reqs, issuedIds);

  // ── 머리줄 (R4: renderHeader 호출 · 신선도 띠 포함 · R6: filterCat 표시) ──
  lines.push(renderHeader({
    totalCount: reqs.length,
    headCounts: head,
    ledgerSha,
    ledgerAtMs,
    nowMs,
    W,
    filterCat,
  }));

  // ── M2-1203-H: 범례 1줄 ──
  lines.push('  ' + col('범례: P0=최우선 P1=다음 P2·P3=나중 · ●=Kyu 재언급 횟수 · ⚠=원장 불일치', C.dim));

  // ── 오케 줄: 마지막 발부 · 미발부 이유 그룹 · ⚠이유없음 ──
  const orchChunks = [];
  const iSec = ageSec(nowMs, lastIssueAtMs);
  if (iSec !== null) orchChunks.push(`마지막 발부 ${fmtAgeShort(iSec)}`);
  const { counts: waitCounts, missing: waitMissing } = groupWaitReasons(reqs, issuedIds);
  if (waitCounts.size > 0) {
    const order = ['Kyu', '보류', '결과', '순서'];
    const parts = [];
    for (const c of order) if (waitCounts.has(c)) parts.push(`${c} ${waitCounts.get(c)}`);
    for (const [k, v] of waitCounts) if (!order.includes(k)) parts.push(`${k} ${v}`);
    if (parts.length) orchChunks.push(`대기: ${parts.join(' · ')}`);
  }
  if (waitMissing > 0) orchChunks.push(col(`⚠이유없음 ${waitMissing}`, C.yellow));
  if (orchChunks.length) {
    lines.push('  ' + col(orchChunks.join('  '), C.dim));
  }

  // ── ⚠ 놀고 있는 허브 ──
  const idle = !anyHubRunning(allJson?.hubs);
  const sendable = sendableUnissued(reqs, issuedIds);
  if (idle && sendable.length >= 1) {
    const sample = sendable.slice(0, 3).map(r => r.id).join(', ');
    const warn = `⚠ 놀고 있는 허브 · 보낼 수 있는 미발부 ${sendable.length}건 (예: ${sample})`;
    lines.push('  ' + col(warn, C.red, C.bold));
  }

  // ── R6: 분류 필터 적용 → 정렬 → 커서/상세 ──
  // M2-1203-H: linkedPrIds 는 collectReqsData 에서 events reason 파싱으로 구축
  const anomalyMap = computeReqAnomalies(reqs, events || [], {
    issuedIds, claimStates: new Map(),
    linkedPrIds: data.linkedPrIds || new Set(),
    mergedPrIds: new Set(), nowMs,
  });
  const filtered = filterCat ? reqs.filter(r => r.cat === filterCat) : reqs;
  const sorted = sortReqs(filtered, issuedIds);
  const shown = sorted.slice(0, REQS_DEFAULT_ROWS);
  const clampedCursor = cursor >= 0 ? Math.min(cursor, shown.length - 1) : -1;

  // ── R6: 상세 패널 (detailOpen && 유효 커서) ──
  if (detailOpen && clampedCursor >= 0) {
    const selectedReq = shown[clampedCursor];
    // M2-1203-H: anomalies 전달 → 상세 화면에 한글 경고 1줄
    lines.push(...renderDetailPanel(selectedReq, events || [], {
      W, anomalies: anomalyMap.get(selectedReq.id) || [],
    }));
  } else {
    // ── 8줄 기본 (R4: anomaly 코드 전달 · R6: 커서 하이라이트) ──
    for (let i = 0; i < shown.length; i++) {
      const r = shown[i];
      const rowLine = renderRow(r, { nowMs, issuedIds, anomalies: anomalyMap.get(r.id) || [] });
      if (i === clampedCursor) {
        // 선택 행: 전체 반전 강조 (M2-1203-F)
        lines.push('\x1b[7m' + stripAnsi(rowLine) + '\x1b[0m');
      } else {
        lines.push(rowLine);
      }
    }

    // ── 하단: 이관 범위 ──
    lines.push('  ' + col(
      `이관 범위: ${TRANSFER_CUTOFF_DATE_ISO} 이후 · 이전 미이관 ${preTransferMissing}`,
      C.dim,
    ));
  }

  return lines;
}

// 열 폭(디스플레이 폭). 한글 2칸 규칙(CW-RENDER) 준수.
// 🧪 | ID | P? | 🔴 | 분류 | 제목 | 요청 | 상태 | 경과 | 이유 | ✎
const COL_ORIGIN = 2;
const COL_ID = 4;
const COL_PRI = 2;
const COL_DOT = 8;
const COL_CAT = 8;
const COL_TITLE = 36;
const COL_ASKED = 6;
const COL_STATUS = 6;
const COL_PEND = 7;
const COL_WAIT = 8;

export function renderRow(req, { nowMs, issuedIds, anomalies = [] }) {
  const status = classifyReq(req, issuedIds);
  const originCell = req.origin === '설계심' ? '🧪' : '  ';

  const idCell = padEndWidth(req.id || '', COL_ID);
  const priCell = padEndWidth(req.priority || '', COL_PRI);

  const dotCount = req.redot_count || 0;
  let dotRaw = '';
  if (dotCount === 1) dotRaw = '🔴';
  else if (dotCount === 2) dotRaw = '🔴🔴';
  else if (dotCount === 3) dotRaw = '🔴🔴🔴';
  else if (dotCount > 3) dotRaw = `🔴×${dotCount}`;
  const dotCell = padEndWidth(dotRaw, COL_DOT);

  const catCell = padEndWidth(truncateWidth(req.cat || '', COL_CAT), COL_CAT);
  const titleCell = padEndWidth(truncateWidth(req.title || '', COL_TITLE), COL_TITLE);
  const askedCell = padEndWidth(askedDateShort(req), COL_ASKED);

  let statusRaw;
  if (status === '미발부') statusRaw = col('미발부', C.red);
  else if (status === '발부') statusRaw = col('발부', C.yellow);
  else if (status === '실기') statusRaw = col('실기', C.cyan);
  else if (status === '완료') statusRaw = col('완료', C.green);
  else if (status === '보류') statusRaw = col('보류', C.dim);
  else statusRaw = status;
  const statusCell = padEndWidth(statusRaw, COL_STATUS);

  let pendRaw = '';
  if (status === '미발부' || status === '발부') {
    const d = pendingDays(req, nowMs);
    if (d !== null) {
      const s = `${d.toFixed(1)}일`;
      pendRaw = d >= 1 ? col(s, C.red) : col(s, C.dim);
    }
  }
  const pendCell = padEndWidth(pendRaw, COL_PEND);

  let waitRaw = '';
  if (status === '미발부' && req.wait_reason?.code) {
    waitRaw = req.wait_reason.code;
  }
  const waitCell = padEndWidth(truncateWidth(waitRaw, COL_WAIT), COL_WAIT);

  const editCount = req.edit_count || 0;
  const editCell = editCount > 0 ? col(`✎${editCount}`, C.dim) : '';

  // R4: anomaly — 오른쪽 끝에 ⚠한글레이블 (첫 번째 1개) · M2-1203-H 한글화
  const anomStr = anomalies.length > 0
    ? '  ' + col(`⚠${ANOMALY_KO[anomalies[0]] ?? anomalies[0]}`, C.red)
    : '';

  const originPadded = padEndWidth(originCell, COL_ORIGIN);
  return '  ' + [originPadded, idCell, priCell, dotCell, catCell, titleCell, askedCell, statusCell, pendCell, waitCell, editCell].join(' ') + anomStr;
}
