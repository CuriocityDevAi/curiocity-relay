// scripts/watch/export-facts.mjs  M2-1213-AH — 내보내기용 1차 출처 읽기 · M1-1215-A 클라우드 하루 한도(화면과 공용)
//
// GitHub: GraphQL 7번 동시(세 리포의 열린 · 머지된 PR · 리뷰 코멘트 · 바뀐 경로) + ci.yml 실행 목록 + 그 커밋들의 클라우드 잡.
// 실패한 조각은 null + 이유로 남는다 → 파일에 unknown 으로 나간다.

import { execFile } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { readJsonlFile } from '../lib/ci-history.mjs';
import { PR_REPOS } from './held-conditions.mjs';
import { REVIEW_FIELDS, reviewsOf } from './pr-reviews.mjs';
import { ghErrorReason } from './pr-truth.mjs';

export { reasonOf, verdictOf } from './pr-reviews.mjs';

const OWNER = 'CuriocityDevAi';
const KEYS = Object.keys(PR_REPOS);
const CI_REPOS = ['storeport', 'fork'];

const BY = 'orderBy:{field:UPDATED_AT,direction:DESC}';
const BASE = 'number title headRefName isDraft createdAt updatedAt files(first:60){nodes{path}}';
const OPEN = `${BASE} ${REVIEW_FIELDS} commits(last:1){nodes{commit{committedDate statusCheckRollup{state}}}}`;
const ROUTE = 'route:object(expression:"main:.github/scripts/route-heavy.sh"){... on Blob{text}}';
const one = (k, inner) => `query{${k}:repository(owner:"${OWNER}",name:"${PR_REPOS[k]}"){${inner}}}`;

/** 한 번에 다 물으면 GitHub 가 10초에서 끊는다 → 조각으로 나눠 동시에 묻고 리포별로 합친다. */
export const factsQueries = () => [
  ...KEYS.flatMap((k) => [one(k, `open:pullRequests(states:OPEN,first:40,${BY}){totalCount nodes{${OPEN}}}`), one(k, `merged:pullRequests(states:MERGED,first:40,${BY}){nodes{${BASE} mergedAt}}`)]),
  one('storeport', ROUTE),
];
/** storeport route-heavy.sh 본문에서 하루 한도. 없으면 null. */
export const parseCloudLimit = (text) => Number(/^CLOUD_DAILY_LIMIT=(\d+)/m.exec(text || '')?.[1]) || null;

export const ROUTE_ENDPOINT = `repos/${OWNER}/${PR_REPOS.storeport}/contents/.github/scripts/route-heavy.sh`;

/** `gh api -i` 출력(머리글 + 본문) → 남은 호출 수와 하루 한도. */
export function parseRouteResponse(out) {
  const remaining = /^x-ratelimit-remaining:\s*(\d+)/im.exec(out || '')?.[1];
  return { remaining: remaining == null ? null : Number(remaining), limit: parseCloudLimit(out) };
}

export const CLOUD_LIMIT_CACHE = join(homedir(), '.hub-runner', 'cloud-limit.json');
const CLOUD_LIMIT_FRESH_MS = 24 * 3600_000;

/** 읽은 한도를 남긴다. 못 읽은 값(null)은 덮어쓰지 않는다. */
export function saveCloudLimit(limit, { path = CLOUD_LIMIT_CACHE, nowMs = Date.now() } = {}) {
  if (!limit) return;
  try { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, JSON.stringify({ limit, at: nowMs })); } catch {}
}

/** @returns {{limit:number|null, limitState:'live'|'last'|'unknown'}} live = 마지막 조회가 성공했고 하루 안 */
export function resolveCloudLimit({ path = CLOUD_LIMIT_CACHE, nowMs = Date.now(), readOk = false, extra = 0 } = {}) {
  let c = null;
  try { c = JSON.parse(readFileSync(path, 'utf8')); } catch {}
  if (!Number(c?.limit)) return { limit: null, limitState: 'unknown' };
  return { limit: Number(c.limit) + extra, limitState: readOk && nowMs - c.at <= CLOUD_LIMIT_FRESH_MS ? 'live' : 'last' };
}

export const mergeFacts = (parts) => ({ data: Object.fromEntries(KEYS.map((k) => [k, Object.assign({}, ...parts.map((p) => p?.data?.[k]).filter(Boolean))])), errors: parts.flatMap((p) => p?.errors || (p?.message ? [p.message] : [])) });

const toPr = (repo, n) => ({ ref: `${repo}#${n.number}`, repo, number: n.number, title: n.title, branch: n.headRefName, draft: !!n.isDraft, createdAt: n.createdAt, updatedAt: n.updatedAt, mergedAt: n.mergedAt || null,
  paths: (n.files?.nodes || []).map((f) => f.path) });

/** 커밋별 heavy-cloud 잡. PR 의 커밋 목록으로 찾으면 강제 push 로 사라진 커밋의 사용이 빠진다 → 실행 목록의 커밋으로 찾는다. */
export const cloudQuery = (repo, shas) => one(repo, shas.map((sha, i) => `c${i}:object(oid:"${sha}"){... on Commit{checkSuites(first:20){nodes{checkRuns(first:10,filterBy:{checkName:"heavy-cloud",checkType:ALL}){nodes{conclusion startedAt steps(first:1){totalCount}}}}}}}`).join(' '));

/** 러너를 받은 heavy-cloud 잡만 센다(취소돼도 요금이 나옴) — storeport route-heavy.sh 와 같은 규칙. 답이 빠졌으면 null. */
export function countCloudToday(json, repo, sinceMs) {
  const d = json?.data?.[repo];
  if (!d || Object.values(d).some((c) => !c)) return null;
  const runs = Object.values(d).flatMap((c) => c.checkSuites?.nodes || []).flatMap((s) => s.checkRuns?.nodes || []);
  return runs.filter((r) => r.conclusion !== 'SKIPPED' && Date.parse(r.startedAt) >= sinceMs && (r.conclusion !== 'CANCELLED' || r.steps?.totalCount > 0)).length;
}

export function parseFacts(json) {
  const d = json?.data;
  if (!d || KEYS.some((k) => !Array.isArray(d[k]?.open?.nodes) || !Array.isArray(d[k]?.merged?.nodes))) return null;
  const open = KEYS.flatMap((k) => d[k].open.nodes.map((n) => {
    const c = n.commits?.nodes?.[0]?.commit;
    return { ...toPr(k, n), ci: c?.statusCheckRollup?.state || null, headAt: c?.committedDate || null, ...reviewsOf(n) };
  }));
  const limit = parseCloudLimit(d.storeport.route?.text);
  return { open, openTotal: KEYS.reduce((s, k) => s + (d[k].open.totalCount ?? 0), 0), merged: KEYS.flatMap((k) => d[k].merged.nodes.map((n) => toPr(k, n))), cloudLimit: limit };
}

/** ci.yml 실행 목록 → 오늘 통과/전체 · 마지막 완료. 건너뜀 · 취소는 세지 않는다. */
export function ciToday(runs) {
  const done = runs.filter((r) => r.status === 'completed' && !['skipped', 'cancelled'].includes(r.conclusion));
  return { passed: done.filter((r) => r.conclusion === 'success').length, total: done.length, last_done_at: done.map((r) => r.updated_at).sort().pop() || null };
}

export const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };

/** CI 기록 최근 14개 파일 → `리포|잡` 별 보통 걸리는 분. 성공한 것만 · 3번보다 적으면 모름. */
export function typicalMinutes(records) {
  const by = new Map();
  for (const r of records) if (r.conclusion === 'success' && r.run_min > 0) { const k = `${r.repo}|${r.job}`; by.set(k, [...(by.get(k) || []), r.run_min]); }
  return new Map([...by].filter(([, v]) => v.length >= 3).map(([k, v]) => [k, Math.round(median(v) * 10) / 10]));
}
export function readTypical(dir) {
  try { return typicalMinutes(readdirSync(dir).filter((f) => /^\d{4}-\d\d-\d\d\.jsonl$/.test(f)).sort().slice(-14).flatMap((f) => readJsonlFile(join(dir, f)))); } catch { return new Map(); }
}

const gh = (args) => new Promise((res, rej) => {
  execFile('gh', ['api', ...args], { timeout: 20_000, maxBuffer: 32 * 1024 * 1024 }, (err, stdout, stderr) => {
    try { res(JSON.parse(stdout)); } catch { rej(new Error(err?.killed ? 'timeout' : `${err?.code || ''} ${stderr || ''}`)); }
  });
});

const DAY = 86_400_000;

/** @returns {{prs:object|null, prsError:string|null, runs:object[]|null, runsError:string|null, cloudUsed:number|null, atMs:number}} runs = 오늘(sinceMs 뒤) 만든 것만 */
export async function fetchExportFacts({ sinceMs, call = gh, nowMs = Date.now }) {
  const run = async (f) => { try { return [await f(), null]; } catch (e) { return [null, ghErrorReason(e?.message)]; } };
  const graphql = (q) => call(['graphql', '-f', `query=${q}`]);
  // 어제 만든 실행도 자정 뒤에 클라우드 잡이 생길 수 있다 → 하루 앞부터 읽는다
  const since = encodeURIComponent(`>=${new Date(sinceMs - DAY).toISOString().slice(0, 19)}Z`);
  const readRuns = async (k) => {
    const out = [];
    for (let page = 1; page <= 10; page++) {
      const j = await call([`repos/${OWNER}/${PR_REPOS[k]}/actions/workflows/ci.yml/runs?created=${since}&per_page=100&page=${page}`]);
      if (!Array.isArray(j?.workflow_runs)) throw new Error(JSON.stringify(j?.message || ''));
      out.push(...j.workflow_runs.map((r) => ({ repo: k, sha: r.head_sha, event: r.event, status: r.status, conclusion: r.conclusion, branch: r.head_branch, created_at: r.created_at, updated_at: r.updated_at })));
      if (j.workflow_runs.length < 100) break;
    }
    return out;
  };
  const readCloud = async (rs) => {
    const ns = await Promise.all(CI_REPOS.flatMap((k) => {
      const shas = [...new Set(rs.filter((r) => r.repo === k && r.event === 'pull_request' && Date.parse(r.updated_at) >= sinceMs).map((r) => r.sha))];
      const parts = [];
      for (let i = 0; i < shas.length; i += 40) parts.push(shas.slice(i, i + 40));
      return parts.map(async (p) => countCloudToday(await graphql(cloudQuery(k, p)), k, sinceMs));
    }));
    return ns.includes(null) ? null : ns.reduce((a, b) => a + b, 0);
  };
  const [[prs, prsError], [ci, runsError]] = await Promise.all([
    run(async () => { const j = mergeFacts(await Promise.all(factsQueries().map(graphql))); const p = parseFacts(j); if (!p) throw new Error(JSON.stringify(j.errors)); return p; }),
    run(async () => { const all = (await Promise.all(CI_REPOS.map(readRuns))).flat(); return { runs: all.filter((r) => Date.parse(r.created_at) >= sinceMs), cloudUsed: await readCloud(all).catch(() => null) }; }),
  ]);
  return { prs, prsError, runs: ci?.runs || null, runsError, cloudUsed: ci?.cloudUsed ?? null, atMs: nowMs() };
}
