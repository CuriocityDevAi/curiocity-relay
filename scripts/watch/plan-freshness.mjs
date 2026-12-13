// scripts/watch/plan-freshness.mjs  M1-1212-G — 오케가 plan.json 갱신을 빠뜨려도 낡은 화면이 안 되게
//
// plan.json 은 오케가 손으로 적는다. relay 의 origin/main 기록(queue 커밋 · 머지 제목 · 러너 파일 · events/)과
// 맞춰 봐서 빠진 것은 채우고(바뀐 순서), 끝난 것은 숨기고(Kyu 할 일), 낡은 것은 노랑으로 드러낸다.
// 네트워크 없음 — 이미 받아 둔 origin/main 만 읽고, origin/main 이 바뀔 때만 다시 읽는다.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { latestBlockedEventName, parseBlockedEvent, parseInstallTarget, sha256 } from '../lib/self-update.mjs';
import { isClosed } from './closed-states.mjs';
import { resolveHeld } from './held-conditions.mjs';
import { KYU_EVENTS_REL, parseKyuEvents } from './kyu-todo.mjs';
import { PLAN_REL } from './plan.mjs';
import { gitCatFileBatch } from './sources-git.mjs';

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

/** 얕은 clone 의 끝 커밋들 — git 이 "모든 파일을 새로 더한 커밋" 으로 보여 주므로 새 파일 집계에서 뺀다 (M0-1213-N). */
function shallowShas(repoRoot, git) {
  const p = git(['rev-parse', '--git-path', 'shallow']).trim();
  try { return new Set(readFileSync(resolve(repoRoot, p), 'utf8').split('\n').filter(Boolean)); } catch { return new Set(); }
}

/** plan.json 을 마지막으로 고친 커밋 시각. 얕은 clone 의 끝 커밋이면 진짜 시각을 모르므로 null. */
function planCommitAt(git, shallow) {
  const [sha, iso] = git(['log', '-1', '--format=%H %cI', REF, '--', PLAN_REL]).trim().split(' ');
  return iso && !shallow.has(sha) ? iso : null;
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

  const shallow = shallowShas(repoRoot, git);
  const queueAdds = [];
  let at = null;
  for (const l of git(['log', REF, '--since=24.hours', '--diff-filter=A', '--format=@%H %cI', '--name-only', '--', 'queue/']).split('\n')) {
    if (l.startsWith('@')) { const [sha, iso] = l.slice(1).split(' '); at = shallow.has(sha) ? null : iso; continue; }
    const m = at && QUEUE_RE.exec(l);
    if (m) queueAdds.push({ id: m[2], hub: m[1], at, path: l });
  }
  // 파일마다 git 을 띄우면 수천 개일 때 화면이 몇 분씩 안 뜬다 → 프로세스 1개로 한 번에 읽는다.
  const texts = gitCatFileBatch(repoRoot, queueAdds.map((q) => q.path));
  for (const q of queueAdds) { q.quote = firstKyuQuote(texts.get(q.path)); delete q.path; }

  const mergedIds = new Set();
  for (const s of git(['log', REF, '--since=14.days', '--format=%s']).split('\n')) if (/\(#\d+\)$/.test(s)) for (const id of s.match(ID_RE) || []) mergedIds.add(id);

  const target = parseInstallTarget(git(['show', `${REF}:scripts/hub-runner-install.sh`]));
  const src = target ? git(['show', `${REF}:scripts/${target}`]) : '';
  const runner = src ? { version: /^const RUNNER_VERSION = '([^']+)'/m.exec(src)?.[1] || null, sha: sha256(src) } : null;

  const ev = latestBlockedEventName(git(['ls-tree', '--name-only', REF, 'events/']).split('\n'));
  const blocked = ev ? parseBlockedEvent(ev, git(['show', `${REF}:events/${ev}`])) : null;

  const facts = { queueAdds, queueAt: git(['log', '-1', '--format=%cI', REF, '--', 'queue/']).trim() || null, mergedIds, runner, blocked,
    planAt: planCommitAt(git, shallow), kyuEvents: parseKyuEvents(git(['show', `${REF}:${KYU_EVENTS_REL}`])) };
  _cache = { key, facts };
  return facts;
}

/** 새 queue 파일 → "새로 → 바로 발부" 줄. 오케가 같은 일감을 이미 적었으면 오케 줄만 남긴다. */
export function mergeQueueAdds(rawPlan, queueAdds) {
  // 오케가 "번호 · 제목" 으로 적은 줄도 그 번호의 줄이다(보유 제목과 글이 같으면 그대로 — 제목으로 잇는다)
  const added = new Set(queueAdds.map((q) => q.id));
  const heldTitles = new Set(rawPlan.held.map((h) => h.title));
  const plan = { ...rawPlan, changes: rawPlan.changes.map((c) => {
    const id = /^([A-Z]\d-\d{4}-[A-Z]+)(?=\s|·|$)/.exec(c.item)?.[1];
    return id && id !== c.item && added.has(id) && !heldTitles.has(c.item) ? { ...c, item: id } : c;
  }) };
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
 * 오케 보유가 기다리는 조건이 모두 끝났으면 met=true (계획 대조 스크립트용 · PR 조회 없음).
 * 판정 규칙은 tower 화면과 같은 held-conditions.mjs 하나를 쓴다.
 */
export function markMetConditions(plan, { isDone, mergedIds }) {
  return resolveHeld(plan, { nowMs: 0, taskState: (id) => (isDone(id) ? 'done' : null), mergedIds });
}

export const HAND_HIDE_MIN = 60; // 손 기록은 이보다 오래되면 내용을 보이지 않는다

/** 손 기록의 나이(분). 커밋 시각이 1차 — 손으로 적은 updated_at 은 미래이거나 안 고쳐질 수 있다. 모르면 null. */
export function handAgeMin(plan, planAt, nowMs) {
  const ms = Date.parse(planAt || '') || Date.parse(plan.updated_at || '');
  return Number.isFinite(ms) && ms <= nowMs + 60_000 ? Math.max(0, Math.floor((nowMs - ms) / 60_000)) : null;
}

/** 낡았거나 나이를 모르는 손 기록은 비운다. Kyu 의 p·x 요청과 queue 에서 계산한 줄은 이 뒤에 합쳐지므로 남는다. */
export function hideStaleHand(plan, ageMin) {
  if (ageMin != null && ageMin <= HAND_HIDE_MIN) return { plan, hidden: false };
  return { plan: { ...plan, basis: null, held: [], changes: [], kyu_todo: [], next: [] }, hidden: true };
}

/** 손으로 적은 변경 시각 → 발부는 queue 커밋 시각으로 바꾸고, 아직 오지 않은 시각은 계획을 올린 커밋 시각(모르면 지금)으로 당긴다. */
export function trustChangeTimes(plan, queueAdds, nowMs, planAt = null) {
  const committed = Date.parse(planAt || '');
  const cap = new Date(committed <= nowMs ? committed : nowMs).toISOString();
  const at = new Map(queueAdds.map((q) => [q.id, q.at]));
  return { ...plan, changes: plan.changes.map((c) => {
    if (c.auto) return c;
    if ((c.kind === 'dispatch' || c.kind === 'new') && at.has(c.item)) return { ...c, at: at.get(c.item) };
    return Date.parse(c.at) > nowMs ? { ...c, at: cap } : c;
  }) };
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
