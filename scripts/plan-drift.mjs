#!/usr/bin/env node
// scripts/plan-drift.mjs — 계획·사실 대조 (M1-1212-H · 결정 규약 5)
//
// Air 에서 5분마다(launchd com.curiocity.plan-drift) · 토큰 0 · LLM 호출 없음.
//   ledger/plan.json(origin/main) 을 사실(queue 새 파일 · claim done · 원장 닫힘 · 머지 제목)과 대조 →
//   어긋남 목록을 runner-status 브랜치 plan-drift.json 에 기록(오케가 감시 때 읽음 · tower 가 "계획 어긋남 N" 표시).
//   같은 어긋남이 30분 넘게 안 고쳐지면 텔레그램 1번(peer-watch 의 ~/.peer-watch/telegram.env 재사용 · 같은 어긋남은 다시 안 보냄).
//
// 쓰기 위치는 러너 상태 작업폴더(~/.hub-runner/status-wt) 뿐 — relay 러너 폴더(main 체크아웃)에는 아무것도 쓰지 않는다.
//   (git fetch 로 origin/* 를 받는 것만 · tower 가 하는 것과 같음)
//
// 사용법:
//   node scripts/plan-drift.mjs [--repo-dir DIR] [--status-wt DIR] [--no-fetch] [--dry-run]
//   --dry-run : 결과만 출력. 파일·push·텔레그램 전부 안 함.
// 종료코드: 0 정상 · 2 plan.json 을 못 읽음

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { readClaimsAsync } from './watch/gh-truth.mjs';
import { readRelayFacts } from './watch/plan-freshness.mjs';
import { isClosed } from './watch/closed-states.mjs';
import { carryFirstSeen, decideDriftNotify, detectDrift } from './watch/plan-drift-core.mjs';
import { sendTelegram } from './peer-watch.mjs';

const REWRITE_MS = 10 * 60_000; // 어긋남이 그대로여도 이 간격마다 at 를 갱신(tower 는 20분 넘게 낡으면 무시)

const git = (repo, args, opts = {}) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', timeout: 20_000, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 32 * 1024 * 1024, ...opts });
const readJson = (p) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return null; } };

/** 원장(reqs.jsonl) → 닫힌 요구 ID. 같은 id 가 여러 줄이면 마지막 줄 기준. */
export function closedReqIdsFrom(jsonlText) {
  const last = new Map();
  for (const line of String(jsonlText).split('\n')) {
    if (!line.trim()) continue;
    try { const r = JSON.parse(line); if (r?.id) last.set(r.id, r); } catch { /* 깨진 줄 무시 */ }
  }
  return new Set([...last.values()].filter((r) => isClosed(r.state_manual)).map((r) => r.id));
}

export async function collect({ repoDir, fetch = true, nowMs = Date.now() }) {
  if (fetch) { try { git(repoDir, ['fetch', '-q', 'origin', 'main'], { timeout: 30_000 }); } catch { /* 오프라인이면 받아 둔 origin/main 으로 */ } }
  let plan;
  try { plan = JSON.parse(git(repoDir, ['show', 'origin/main:ledger/plan.json'])); } catch { return null; }
  const facts = readRelayFacts(repoDir);
  const claims = new Map((await readClaimsAsync(repoDir)).map((c) => [c.id, c]));
  let closedReqIds = new Set();
  try { closedReqIds = closedReqIdsFrom(git(repoDir, ['show', 'origin/main:ledger/reqs.jsonl'])); } catch { /* 원장 없음 */ }
  const items = detectDrift({
    plan, queueAdds: facts.queueAdds, queueAt: facts.queueAt, mergedIds: facts.mergedIds,
    isDone: (id) => claims.get(id)?.state === 'done', closedReqIds, nowMs,
  });
  return { items, planUpdatedAt: plan.updated_at ?? null, queueAt: facts.queueAt };
}

function pushStatus(wt, file) {
  git(wt, ['add', file]);
  if (!git(wt, ['diff', '--cached', '--name-only']).trim()) return 'no-change';
  let hasCommit = true;
  try { git(wt, ['rev-parse', 'HEAD']); } catch { hasCommit = false; }
  git(wt, hasCommit ? ['commit', '--amend', '--no-edit'] : ['commit', '-m', 'chore: plan-drift.json']);
  git(wt, ['push', '--force', 'origin', 'runner-status:runner-status'], { timeout: 30_000 });
  return 'pushed';
}

async function main(argv) {
  const get = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
  const repoDir = get('--repo-dir', join(homedir(), 'projects', 'curiocity-relay'));
  const wt = get('--status-wt', join(homedir(), '.hub-runner', 'status-wt'));
  const dryRun = argv.includes('--dry-run');
  const nowMs = Date.now(), nowIso = new Date(nowMs).toISOString();

  const got = await collect({ repoDir, fetch: !argv.includes('--no-fetch'), nowMs });
  if (!got) { console.error('[plan-drift] origin/main:ledger/plan.json 을 읽지 못함'); return 2; }

  const outFile = join(wt, 'plan-drift.json');
  const prev = readJson(outFile);
  const items = carryFirstSeen(prev, got.items, nowIso);
  const doc = { at: nowIso, count: items.length, plan_updated_at: got.planUpdatedAt, queue_at: got.queueAt, items };

  const memoFile = join(homedir(), '.peer-watch', 'plan-drift.json');
  const note = decideDriftNotify(items, readJson(memoFile), nowMs);

  if (dryRun) {
    console.log(JSON.stringify({ dry_run: true, ...doc }, null, 2));
    console.log(note.send ? `[dry-run] 텔레그램 발송 예정:\n${note.text}` : '[dry-run] 텔레그램 발송 없음(30분 넘은 새 어긋남 없음)');
    return 0;
  }

  const sameKeys = (a, b) => JSON.stringify((a || []).map((i) => i.key).sort()) === JSON.stringify(b.map((i) => i.key).sort());
  const fresh = prev && Date.parse(prev.at) > nowMs - REWRITE_MS;
  if (!(fresh && sameKeys(prev.items, items))) {
    if (existsSync(wt)) {
      writeFileSync(outFile, JSON.stringify(doc, null, 2) + '\n');
      try { console.log(`[plan-drift] ${items.length}건 · runner-status ${pushStatus(wt, 'plan-drift.json')}`); } catch (e) { console.error(`[plan-drift] push 실패: ${String(e.stderr || e.message).split('\n')[0]}`); }
    } else console.error(`[plan-drift] status-wt 없음: ${wt}`);
  }
  if (note.send) {
    const r = await sendTelegram(note.text);
    console.log(`[plan-drift] 텔레그램 ${r}`);
    if (r === 'sent') { mkdirSync(dirname(memoFile), { recursive: true }); writeFileSync(memoFile, JSON.stringify(note.memo) + '\n'); }
  } else if (readJson(memoFile) && JSON.stringify(readJson(memoFile).notified) !== JSON.stringify(note.memo.notified)) {
    writeFileSync(memoFile, JSON.stringify(note.memo) + '\n'); // 고쳐진 어긋남은 기억에서 뺀다
  }
  return 0;
}

if (import.meta.url === `file://${process.argv[1]}`) process.exit(await main(process.argv.slice(2)));
