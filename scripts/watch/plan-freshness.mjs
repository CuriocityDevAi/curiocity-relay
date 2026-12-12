// scripts/watch/plan-freshness.mjs  M1-1212-G — 오케가 plan.json 갱신을 빠뜨려도 낡은 화면이 안 되게
//
// plan.json 은 오케가 손으로 적는다. relay 의 origin/main 기록(queue 커밋 · 머지 제목 · 러너 파일 · events/)과
// 맞춰 봐서 빠진 것은 채우고(바뀐 순서), 끝난 것은 숨기고(Kyu 할 일), 낡은 것은 노랑으로 드러낸다.
// 네트워크 없음 — 이미 받아 둔 origin/main 만 읽고, origin/main 이 바뀔 때만 다시 읽는다.

import { execFileSync } from 'node:child_process';
import { latestBlockedEventName, parseBlockedEvent, parseInstallTarget, sha256 } from '../lib/self-update.mjs';
import { isClosed } from './closed-states.mjs';

const QUEUE_RE = /^queue\/(m[0-3]|r0)\/([A-Z]\d-\d{4}-[A-Z]+)\.md$/;
const ID_RE = /[A-Z]\d-\d{4}-[A-Z]+/g;
const REF = 'origin/main';

const gitRead = (repoRoot) => (args) => {
  try {
    return execFileSync('git', ['-C', repoRoot, '-c', 'core.quotePath=false', ...args], { encoding: 'utf8', timeout: 5000, maxBuffer: 16 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
  } catch { return ''; }
};

/** queue 파일 머리 `원장 대사:` 의 첫 Kyu 인용(따옴표 안). 없으면 ''. */
export function firstKyuQuote(text) {
  const line = String(text || '').split('\n').slice(0, 10).find((l) => l.trim().startsWith('원장 대사:')) || '';
  const from = line.indexOf('Kyu');
  return from < 0 ? '' : (/["“]([^"”]+)["”]/.exec(line.slice(from))?.[1].trim() || '');
}

let _cache = { key: '', facts: null };

/**
 * origin/main 에서 읽는 사실들.
 * @returns {{ queueAdds: {id,hub,at,quote}[], queueAt: string|null, mergedIds: Set<string>,
 *   runner: {version: string|null, sha: string}|null, blocked: {atMs,version,test,sha}|null }}
 */
export function readRelayFacts(repoRoot, { git = gitRead(repoRoot) } = {}) {
  const head = git(['rev-parse', REF]).trim();
  const key = `${repoRoot}@${head}`;
  if (head && _cache.key === key) return _cache.facts;

  const queueAdds = [];
  let at = null;
  for (const l of git(['log', REF, '--since=24.hours', '--diff-filter=A', '--format=@%cI', '--name-only', '--', 'queue/']).split('\n')) {
    if (l.startsWith('@')) { at = l.slice(1); continue; }
    const m = QUEUE_RE.exec(l);
    if (m) queueAdds.push({ id: m[2], hub: m[1], at, quote: firstKyuQuote(git(['show', `${REF}:${l}`])) });
  }

  const mergedIds = new Set();
  for (const s of git(['log', REF, '--since=14.days', '--format=%s']).split('\n')) if (/\(#\d+\)$/.test(s)) for (const id of s.match(ID_RE) || []) mergedIds.add(id);

  const target = parseInstallTarget(git(['show', `${REF}:scripts/hub-runner-install.sh`]));
  const src = target ? git(['show', `${REF}:scripts/${target}`]) : '';
  const runner = src ? { version: /^const RUNNER_VERSION = '([^']+)'/m.exec(src)?.[1] || null, sha: sha256(src) } : null;

  const ev = latestBlockedEventName(git(['ls-tree', '--name-only', REF, 'events/']).split('\n'));
  const blocked = ev ? parseBlockedEvent(ev, git(['show', `${REF}:events/${ev}`])) : null;

  const facts = { queueAdds, queueAt: git(['log', '-1', '--format=%cI', REF, '--', 'queue/']).trim() || null, mergedIds, runner, blocked };
  _cache = { key, facts };
  return facts;
}

/** 새 queue 파일 → "새로 → 바로 발부" 줄. 오케가 같은 일감을 이미 적었으면 오케 줄만 남긴다. */
export function mergeQueueAdds(plan, queueAdds) {
  const written = new Set(plan.changes.filter((c) => c.kind === 'dispatch' || c.kind === 'new').map((c) => c.item));
  const auto = queueAdds
    .filter((q) => !written.has(q.id) && !plan.held.some((h) => h.id === q.id && plan.changes.some((c) => c.kind === 'dispatch' && c.item === h.title)))
    .map((q) => ({ at: q.at, hub: q.hub, item: q.id, from: '새로', to: '바로 발부', kind: 'dispatch', kyu_quote: q.quote, auto: true }));
  return { ...plan, changes: [...plan.changes, ...auto] };
}

/** 연결된 요구가 모두 닫힌 Kyu 할 일은 숨긴다. req_ids 가 없거나 원장에 없는 요구가 섞이면 남긴다. */
export function hideClosedTodos(plan, reqs) {
  const closed = new Set(reqs.filter((r) => isClosed(r.state_manual)).map((r) => r.id));
  return { ...plan, kyu_todo: plan.kyu_todo.filter((t) => !(t.req_ids?.length && t.req_ids.every((id) => closed.has(id)))) };
}

/**
 * 오케 보유가 기다리는 ID 가 모두 끝났으면 met=true.
 * "머지" 를 기다리면 머지된 것만 인정. Kyu 의 행동도 같이 기다리는 줄은 ID 만으로 판단할 수 없어 건드리지 않는다.
 */
export function markMetConditions(plan, { isDone, mergedIds }) {
  const met = (w) => {
    const ids = String(w || '').match(ID_RE);
    if (!ids || /Kyu|실기/i.test(w)) return false;
    return ids.every((id) => mergedIds.has(id) || (!w.includes('머지') && isDone(id)));
  };
  return { ...plan, held: plan.held.map((h) => (met(h.waiting_for) ? { ...h, met: true } : h)) };
}

/** 마지막 queue 커밋 뒤로 plan.json 을 안 고쳤으면 갱신 안 된 분, 아니면 null. */
export function planStaleMin(plan, queueAt, nowMs) {
  const p = Date.parse(plan.updated_at);
  const q = Date.parse(queueAt);
  return Number.isFinite(p) && Number.isFinite(q) && p < q ? Math.max(0, Math.floor((nowMs - p) / 60_000)) : null;
}

/** 머리 `runner v8.11.7` 옆 표시. 같은 버전이면 null. 막힘 = 지금 main 러너 파일이 시험에서 떨어진 기록이 있음. */
export function runnerUpdateNote(current, { runner, blocked }, hubsBusy) {
  if (!current || !runner?.version || runner.version === current) return null;
  if (blocked?.sha === runner.sha) return { level: 'red', text: `→ ${runner.version} 막힘(시험 실패)`, blocked };
  return { level: 'yellow', text: `→ ${runner.version} 대기(${hubsBusy ? '허브 사용 중' : '곧 설치'})`, blocked: null };
}
