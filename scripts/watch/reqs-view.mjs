// scripts/watch/reqs-view.mjs — M0-1202-C / M0-1202-G (ci-watch 요구 구역 R3+R4+R6)
// plan: plans/ci-watch-reqs-20261202.md §7 + 승인 시안 요소 (Kyu 16:49 · 16:54)
// M2-1207-D: 칸 8개 통합 행 · 완료/대체됨 첫 화면 숨김 · 검색 같은 포맷
// M2-1207-E: 연결 근거 원장 대사 줄만 · 스피너 모든 진행 단계 · 재언급 N! · 단계 1~9
// M2-1207-F: 대표 폴백 — 없으면 가장 최근 발부 (ID MMDD-LETTER 역순)
// M3-1207-H: 자동 상태 판정 · f=실기 대기만 · 실기 대기 집계 · 그룹 정렬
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
import { displayWidth, padEndWidth, stripAnsi, truncateWidth, truncateAnsiWidth } from './text-width.mjs';

const C = {
  reset: '\x1b[0m', bold: '\x1b[1m', dim: '\x1b[2m',
  red: '\x1b[31m', green: '\x1b[32m', yellow: '\x1b[33m', cyan: '\x1b[36m',
};
const col = (t, ...codes) => codes.join('') + t + C.reset;

export const REQS_DEFAULT_ROWS = 8;
// 이관 범위: 11-30 이후 (plan §8)
export const TRANSFER_CUTOFF_DATE_ISO = '2026-11-30';
// M2-1207-D: braille 스피너
export const SPINNER_FRAMES = ['⠋','⠙','⠹','⠸','⠼','⠴','⠦','⠧','⠇','⠏'];
// M3-1207-H: 실기 대기 표시 색 (시안 — 스피너 초록과 겹치지 않게)
export const COLOR_WAITING = '\x1b[36m'; // cyan

// M2-1207-E: 스피너 판정 표 — "대기" 단계(1=큐·5=CI대기)는 멈춤, 나머지 started 는 회전
// 사용: _spinnerActive(prompt) 에서 참조
export const SPINNER_WAIT_STEPS = new Set([1, 5]); // 멈춤 단계

// 통합 행 칸 폭 (디스플레이 폭 기준)
// REQ(MM-DD)  PX  MT  PRMPT  CTGR  STEP  PR#  DESC
export const UCOL = {
  REQ:   11,  // 'R001(12-01)' = 11
  PX:     2,  // 'P0' = 2
  MT:     2,  // '2!' = 2, blank = '  '
  PRMPT: 13,  // 'M0-1206-A+52' = 12 (up to 13)
  CTGR:   9,  // display width; 'storeport' = 9, '설계심' = 6
  STEP:  18,  // display width; '2(작업 ⠴ 20m)' ≈ 13
  PR:     7,  // '#188   ' = 7
};
// 열 사이 간격 (고정 2칸)
const COL_SEP = '  ';
// 고정 선행 공백
const ROW_LEAD = '  ';
// R6: 분류 필터 순환 목록 (backward-compat export — M3-1207-H 에서 f=실기 대기만 으로 교체)
export const CAT_LIST = ['설계심', 'POS', '손님화면', 'storeport', 'Admin', '러너·CI', '방법론', '기타'];

// M2-1203-H: anomaly 코드 → 한글 레이블 (상세 화면·행 표시 공용)
export const ANOMALY_KO = {
  'issued·no-queue': '큐 연결 없음',
  'done·no-pr':      'PR 연결 없음',
  'hold·running':    '보류인데 진행 중',
  'hold·stale':      '보류 7일+',
  'nudged·still':    '재언급 후 미발부',
};

/** M3-1207-H: 자동 상태 판정 (REQ 1).
 *   완료/대체됨/보류 → state_manual 그대로(사람 결정 우선)
 *   실기 대기 → state_manual==='실기' OR (∉{완료,대체됨,보류} AND 연결≥1 AND 전부 끝남)
 *   진행 → 연결 중 미완료가 있음(isDone=false)
 *   미발부 → 연결 0
 * @param {Object} req
 * @param {Array}  linkedPrompts  promptsByReqId.get(req.id) || []
 */
export function computeAutoReqState(req, linkedPrompts = []) {
  const st = req.state_manual;
  if (st === '완료')   return '완료';
  if (st === '대체됨') return '대체됨';
  if (st === '보류')   return '보류';
  if (st === '실기')   return '실기 대기';
  const prompts = linkedPrompts || [];
  if (prompts.length === 0) return '미발부';
  return prompts.every(p => p.isDone) ? '실기 대기' : '진행';
}

/** M2-1203-F / M2-1207-D / M3-1207-H: 현재 필터 기준으로 화면에 보이는 req 행 수.
 *   filterWaiting=false: 완료·대체됨 제외, 최대 REQS_DEFAULT_ROWS.
 *   filterWaiting=true:  실기 대기만, 행 제한 없음.
 */
export function computeShownReqsCount(data, filterWaiting = false, promptsByReqId = new Map()) {
  if (!data?.ok) return 0;
  if (filterWaiting) {
    return data.reqs.filter(r => {
      const linked = promptsByReqId.get(r.id) || [];
      return computeAutoReqState(r, linked) === '실기 대기';
    }).length;
  }
  const active = data.reqs.filter(r => r.state_manual !== '완료' && r.state_manual !== '대체됨');
  return Math.min(active.length, REQS_DEFAULT_ROWS);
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
// M2-1207-E: 연결 근거 = 첫 10줄의 '원장 대사:' 줄 R번호만 (본문 예시·표 무시)
export function extractReqRefsFromText(text) {
  const refs = new Set();
  const lines = String(text).split(/\r?\n/).slice(0, 10);
  const ledgerLine = lines.find(l => /^원장 대사:/.test(l.trim()));
  if (!ledgerLine) return refs;
  for (const m of ledgerLine.matchAll(/R(\d{3})~R(\d{3})/g)) {
    const start = parseInt(m[1], 10);
    const end   = parseInt(m[2], 10);
    for (let i = start; i <= Math.min(end, start + 50); i++) {
      refs.add('R' + String(i).padStart(3, '0'));
    }
  }
  for (const m of ledgerLine.matchAll(/\bR(\d{3})\b/g)) {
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

// M3-1207-H: 그룹 순위 — 진행·미발부(0) → 실기 대기(1) → 완료·대체됨·보류(2)
function _autoStateGroupRank(r, promptsByReqId) {
  const linked = promptsByReqId.get(r.id) || [];
  const st = computeAutoReqState(r, linked);
  if (st === '진행' || st === '미발부') return 0;
  if (st === '실기 대기') return 1;
  return 2;
}

/** M3-1207-H: 그룹 정렬 추가 — 진행·미발부 먼저, 실기 대기 다음, 나머지 마지막.
 *   각 그룹 내: 우선순위 → 재언급 수 → asked_at(오래된 순). */
export function sortReqs(reqs, issuedIds, promptsByReqId = new Map()) {
  const priRank = { P0: 0, P1: 1, P2: 2, P3: 3 };
  return [...reqs].sort((a, b) => {
    const ga = _autoStateGroupRank(a, promptsByReqId);
    const gb = _autoStateGroupRank(b, promptsByReqId);
    if (ga !== gb) return ga - gb;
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

/** M3-1207-H: 실기대기 집계 추가. M3-1207-M: 손/자동 나눔 추가. */
export function computeHeadCounts(reqs, issuedIds, promptsByReqId = new Map()) {
  let 미완 = 0, 미발부 = 0, 보류 = 0, redot = 0, 실기대기 = 0, 실기대기_손 = 0, 실기대기_자동 = 0;
  for (const r of reqs) {
    const st = r.state_manual;
    if (st !== '완료' && st !== '대체됨') 미완++;
    if (st === '보류') 보류++;
    else if (st === null && !issuedIds?.has?.(r.id)) 미발부++;
    redot += r.redot_count || 0;
    const linked = promptsByReqId.get(r.id) || [];
    if (computeAutoReqState(r, linked) === '실기 대기') {
      실기대기++;
      if (st === '실기') 실기대기_손++;
      else 실기대기_자동++;
    }
  }
  return { 미완, 미발부, 보류, redot, 실기대기, 실기대기_손, 실기대기_자동 };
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

/** M3-1207-M: 연결 프롬프트 중 가장 최근 doneAt 타임스탬프(ms). 없으면 null. */
export function latestDoneAtMs(req, promptsByReqId) {
  const prompts = promptsByReqId.get(req.id) || [];
  let maxMs = 0;
  for (const p of prompts) {
    if (p.isDone && p.doneAt) {
      const t = new Date(p.doneAt).getTime();
      if (Number.isFinite(t) && t > maxMs) maxMs = t;
    }
  }
  return maxMs > 0 ? maxMs : null;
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

// M3-1207-H: filterWaiting — f=실기 대기만 표시 여부. M3-1207-M: 손/자동 나눔 표시.
export function renderHeader({ totalCount, headCounts, ledgerSha, ledgerAtMs, nowMs, W, filterWaiting = false }) {
  const { 미완, 미발부, 보류, redot, 실기대기 = 0, 실기대기_손 = 0, 실기대기_자동 = 0 } = headCounts;
  const 실기대기표시 = `실기 대기 ${실기대기} (손 ${실기대기_손} · 자동 ${실기대기_자동})`;
  const headParts = [
    `${totalCount}건`,
    `미완 ${미완}`,
    `미발부 ${미발부}`,
    `보류 ${보류}`,
    `재언급 ${redot}!`,
    실기대기표시,
  ];
  // M3-1211-A: 머리줄 폭 — 구분자 공백 없이. 그래도 W 를 넘으면 부가 정보를 차례로 뺀다
  // (① f 라벨의 중복 건수 ② 원장 sha ③ 원장 경과). "실기 대기 N (손 M · 자동 K)"·"원장 지연"은 유지.
  const lSec = ageSec(nowMs, ledgerAtMs);
  const stale = lSec !== null && lSec > 300;
  const build = (drop) => {
    let t = `─ 요구 (${headParts.join('·')})`;
    if (!filterWaiting) t += ' [f] 전체';
    else t += drop >= 1 ? ' [f] 실기 대기만' : ` [f] 실기 대기만 (${실기대기})`;
    if (ledgerSha && drop < 2) t += `·원장 ${String(ledgerSha).slice(0, 7)}`;
    if (lSec !== null && drop < 3) t += `·${fmtAgeShort(lSec)}`;
    if (stale) t += ' ⚠ 원장 지연';
    return `${t} `;
  };
  let drop = 0;
  while (drop < 3 && displayWidth(build(drop)) > W) drop++;
  const headTxt = build(drop);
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

export function renderReqsSection({
  data, allJson, nowMs, termW = 120, cursor = -1, detailOpen = false, filterWaiting = false,
  promptsByReqId = new Map(), unlinkedPrompts = [], spinnerFrame = 0,
}) {
  const W = Math.max(termW || 120, 60);
  const lines = [];

  if (!data || !data.ok) {
    const reason = (data && data.reason) || '원장 미생성';
    const prefix = `─ 요구 (${reason}) `;
    lines.push(col(padHead(prefix, W), C.bold, C.dim));
    return lines;
  }

  const { reqs, events, issuedIds, ledgerSha, ledgerAtMs, lastIssueAtMs, preTransferMissing } = data;
  // M2-1207-D: 완료·대체됨 제외. M3-1207-H: promptsByReqId 로 자동 상태 집계.
  const head = computeHeadCounts(reqs, issuedIds, promptsByReqId);

  // ── 머리줄 (M3-1207-H: filterWaiting / 실기 대기 N 집계) ──
  lines.push(renderHeader({
    totalCount: reqs.length,
    headCounts: head,
    ledgerSha,
    ledgerAtMs,
    nowMs,
    W,
    filterWaiting,
  }));

  // ── 범례 줄 (M2-1203-H) ──
  lines.push('  ' + col('범례: P0=최우선 · P1=다음 · ●=Kyu 재언급 횟수 · ⚠=원장 불일치', C.dim));

  // ── 열 헤더 1줄 (M2-1207-D) ──
  lines.push(renderUnifiedReqHeader(W));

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

  // ── M3-1207-H: 완료·대체됨 제외 → 그룹 정렬 → 필터/표시 ──
  const anomalyMap = computeReqAnomalies(reqs, events || [], {
    issuedIds, claimStates: new Map(),
    linkedPrIds: data.linkedPrIds || new Set(),
    mergedPrIds: new Set(), nowMs,
  });
  const activeReqs = reqs.filter(r => r.state_manual !== '완료' && r.state_manual !== '대체됨');
  const sorted = sortReqs(activeReqs, issuedIds, promptsByReqId);
  // filterWaiting=true: 실기 대기만, 최근 끝난 것 먼저, 행 제한 없음. false: 기본 8줄.
  const shownAll = filterWaiting
    ? sorted
        .filter(r => computeAutoReqState(r, promptsByReqId.get(r.id) || []) === '실기 대기')
        .sort((a, b) => {
          const ta = latestDoneAtMs(a, promptsByReqId) ?? askedAtMs(a) ?? 0;
          const tb = latestDoneAtMs(b, promptsByReqId) ?? askedAtMs(b) ?? 0;
          return tb - ta;
        })
    : sorted;
  const shown = filterWaiting ? shownAll : shownAll.slice(0, REQS_DEFAULT_ROWS);
  const clampedCursor = cursor >= 0 ? Math.min(cursor, shown.length + unlinkedPrompts.length - 1) : -1;

  // ── R6: 상세 패널 (detailOpen && 유효 커서) ──
  if (detailOpen && clampedCursor >= 0 && clampedCursor < shown.length) {
    const selectedReq = shown[clampedCursor];
    // M2-1203-H: anomalies 전달 → 상세 화면에 한글 경고 1줄
    lines.push(...renderDetailPanel(selectedReq, events || [], {
      W, anomalies: anomalyMap.get(selectedReq.id) || [],
    }));
  } else {
    // ── 8줄 기본 (M2-1207-D: renderUnifiedReqRow · 커서 하이라이트) ──
    for (let i = 0; i < shown.length; i++) {
      const r = shown[i];
      const linked = promptsByReqId.get(r.id) || [];
      const rowLine = renderUnifiedReqRow(
        { type: 'req', req: r, linkedPrompts: linked, issuedIds },
        { W, nowMs, spinnerFrame },
      );
      if (i === clampedCursor) {
        lines.push('\x1b[7m' + stripAnsi(rowLine) + '\x1b[0m');
      } else {
        lines.push(rowLine);
      }
    }

    // ── 연결 없는 진행 중 프롬프트 (M3-1207-K) ──
    for (let i = 0; i < unlinkedPrompts.length; i++) {
      const p = unlinkedPrompts[i];
      const rowLine = renderUnifiedReqRow(
        { type: 'prompt', ...p },
        { W, nowMs, spinnerFrame },
      );
      if (shown.length + i === clampedCursor) {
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

// ─── M2-1207-D: 통합 행 렌더 ─────────────────────────────────────────────────
// 요구 구역 + 검색 결과 모두 이 함수 하나로 렌더. 같은 칸 순서·폭 보장.

/** 분 → '20m' | '2h5m' | '—' */
function fmtMins(mins) {
  if (mins === null || mins === undefined || mins < 0) return '—';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h${rem}m` : `${hrs}h`;
}

// M2-1207-F: ID의 MMDD-LETTER 역순 정렬 키 — "1207B" 형식, 최신 발부 선택용
function _promptSortKey(p) {
  const m = (p.id || '').match(/-(\d{4})-([A-Z]+)$/);
  return m ? `${m[1]}${m[2]}` : '';
}

/**
 * 대표 프롬프트 선택: ① 진행 중(started && !isDone) 우선 ② 없으면 가장 최근 발부 (ID MMDD-LETTER 역순).
 * `—` 는 연결 0 일 때만.
 * @returns {{ rep, rest }}
 */
function pickRepPrompt(prompts) {
  if (!prompts || prompts.length === 0) return { rep: null, rest: [] };
  const running = prompts.filter(p => p.claimState === 'started' && !p.isDone);
  const others  = prompts.filter(p => !(p.claimState === 'started' && !p.isDone));
  const byStep   = (arr) => [...arr].sort((a, b) => (b.stepNum ?? 0) - (a.stepNum ?? 0));
  // M2-1207-F: 없으면 가장 최근 발부 (ID MMDD-LETTER 역순)
  const byRecent = (arr) => [...arr].sort((a, b) => _promptSortKey(b).localeCompare(_promptSortKey(a)));
  const ordered = running.length > 0
    ? [...byStep(running), ...byRecent(others)]
    : byRecent(others);
  return { rep: ordered[0] ?? null, rest: ordered.slice(1) };
}

// M2-1207-E: 판정 표 — 대기 단계(1=큐·5=CI대기)에서 started 여도 멈춤; CI실행(6)은 무조건 회전.
function _spinnerActive(prompt) {
  if (!prompt || prompt.isDone) return false;
  if (prompt.stepNum === 6) return true; // CI실행 무조건 회전
  if (prompt.claimState !== 'started') return false;
  if (prompt.stepNum != null && SPINNER_WAIT_STEPS.has(prompt.stepNum)) return false;
  return true; // 그 외 started → 회전 (작업·리포트·PR·CI결과·리뷰·머지)
}

function _fmtStepStr(prompt, spinner) {
  if (!prompt) return '—';
  if (prompt.isDone && prompt.doneAt) {
    const elapsed = Math.round((Date.now() - new Date(prompt.doneAt).getTime()) / 60_000);
    // M2-1207-E: 단계는 1~9 — isDone 이면 마지막 단계(stepNum) 그대로, 미상이면 '✓'
    const stepMark = (prompt.stepNum != null && prompt.stepNum >= 1 && prompt.stepNum <= 9)
      ? prompt.stepNum : '✓';
    return `${stepMark}(Done ${fmtMins(elapsed)})`;
  }
  if (prompt.stepNum != null) {
    const label = prompt.stepLabel ?? '?';
    const timeStr = fmtMins(prompt.stepMins);
    return _spinnerActive(prompt)
      ? `${prompt.stepNum}(${label} ${C.green}${spinner}${C.reset} ${timeStr})`
      : `${prompt.stepNum}(${label} ${timeStr})`;
  }
  if (prompt.claimState === 'started') return '시작중';
  return '—';
}

function _fmtPrStr(prs) {
  if (!prs || prs.length === 0) return '—';
  const p = prs[0];
  if (p.abbr === 'fk') return `fk#${p.number}`;
  if (p.abbr === 'rl') return `rl#${p.number}`;
  return p.number ? `#${p.number}` : '—';
}

/** 통합 행 고정 폭 (DESC 제외): 2 + 11 + 2 + 2 + 2 + 2 + 2 + 13 + 2 + 9 + 2 + 18 + 2 + 7 + 2 = 78 */
export const UNIFIED_ROW_FIXED_W = 78;

/**
 * 통합 행 렌더 — 요구 구역 행 · 검색 결과 행 공용.
 *
 * rowSpec:
 *   { type:'req',    req, linkedPrompts?, issuedIds? }
 *   { type:'prompt', id, stepNum, stepLabel, stepMins, claimState, isDone, prs, reqRefs, title, doneAt? }
 *
 * opts: { W, nowMs, spinnerFrame }
 */
export function renderUnifiedReqRow(rowSpec, { W = 120, nowMs = Date.now(), spinnerFrame = 0 } = {}) {
  const spinner = SPINNER_FRAMES[spinnerFrame % SPINNER_FRAMES.length];

  let reqStr, pxStr, mtStr, prmptStr, ctgrStr, stepStr, prStr, descRaw;

  if (rowSpec.type === 'req') {
    const { req, linkedPrompts = [] } = rowSpec;
    const { rep, rest } = pickRepPrompt(linkedPrompts);

    // REQ(MM-DD)
    const mmdd = req.asked_at ? String(req.asked_at).slice(5, 10) : '';
    reqStr = mmdd ? `${req.id}(${mmdd})` : (req.id || '—');

    // PX
    pxStr = req.priority || '—';

    // MT: redot_count → '2!' or ''
    const dot = req.redot_count || 0;
    mtStr = dot > 0 ? `${dot}!` : '';

    // PRMPT
    if (rep) {
      prmptStr = rest.length > 0 ? `${rep.id}+${rest.length}` : rep.id;
    } else {
      prmptStr = '—';
    }

    // CTGR
    ctgrStr = req.cat || '—';

    // STEP — M3-1207-H: 실기 대기 req 는 "실기 대기" 레이블(cyan)
    const _autoSt = computeAutoReqState(req, linkedPrompts);
    if (_autoSt === '실기 대기') {
      stepStr = col('실기 대기', COLOR_WAITING);
    } else {
      stepStr = _fmtStepStr(rep, spinner);
    }

    // PR#
    prStr = rep ? _fmtPrStr(rep.prs) : '—';

    // DESC
    descRaw = req.title || '';

  } else {
    // prompt-only row (search only)
    reqStr  = '—';
    pxStr   = '—';
    mtStr   = '—';
    prmptStr = rowSpec.id || '—';
    ctgrStr = '—';
    stepStr = _fmtStepStr(rowSpec, spinner);
    prStr   = _fmtPrStr(rowSpec.prs);
    descRaw = rowSpec.title || '';
  }

  // DESC 폭 계산
  const descW = Math.max(10, W - UNIFIED_ROW_FIXED_W);

  const reqCell   = padEndWidth(reqStr,                   UCOL.REQ);
  const pxCell    = (reqStr === '—' ? '—' : (pxStr || '—')).padEnd(UCOL.PX);
  const mtCell    = (mtStr || '').padEnd(UCOL.MT);
  const prmptCell = padEndWidth(truncateWidth(prmptStr, UCOL.PRMPT), UCOL.PRMPT);
  const ctgrCell  = padEndWidth(truncateWidth(ctgrStr,  UCOL.CTGR),  UCOL.CTGR);
  const stepCell  = padEndWidth(truncateAnsiWidth(stepStr, UCOL.STEP), UCOL.STEP);
  const prCell    = padEndWidth(prStr,                  UCOL.PR);
  const desc      = truncateWidth(descRaw, descW);

  return ROW_LEAD
    + reqCell  + COL_SEP
    + pxCell   + COL_SEP
    + mtCell   + COL_SEP
    + prmptCell + COL_SEP
    + ctgrCell + COL_SEP
    + stepCell + COL_SEP
    + prCell   + COL_SEP
    + col(desc, C.dim);
}

/** 통합 행 헤더 (열 이름 1줄) */
export function renderUnifiedReqHeader(W = 120) {
  const descW = Math.max(10, W - UNIFIED_ROW_FIXED_W);
  const cols = [
    'REQ(요청일)'.padEnd(UCOL.REQ),
    'PX'.padEnd(UCOL.PX),
    'MT'.padEnd(UCOL.MT),
    'PRMPT'.padEnd(UCOL.PRMPT),
    'CTGR'.padEnd(UCOL.CTGR),
    'STEP'.padEnd(UCOL.STEP),
    'PR#'.padEnd(UCOL.PR),
    'DESC'.slice(0, descW),
  ].join(COL_SEP);
  return ROW_LEAD + col(cols, C.dim);
}
