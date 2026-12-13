// scripts/watch/pr-truth.mjs  M2-1213-AA — 보유가 기다리는 PR 상태 + 최근 머지된 제품 PR 본문 (GitHub 조회 1번)
//
// 부르는 때는 tower 의 다른 GitHub 조회와 같다(켤 때 · r 키). 실패하면 옛 값을 지키고 나이를 그대로 둔다 → 화면이 "확인 불가".

import { execFile } from 'node:child_process';
import { PR_REPOS } from './held-conditions.mjs';
import { REVIEW_FIELDS, returnsOf, reviewsOf } from './pr-reviews.mjs';

const OWNER = 'CuriocityDevAi';
const PRODUCT = ['storeport', 'fork'];

/** reviewRefs = refs 중 리뷰 글까지 받을 PR(되돌아온 횟수용). */
export function buildPrQuery(refs, reviewRefs = []) {
  const one = refs.map((r, i) => {
    const [repo, n] = r.split('#');
    return `p${i}: repository(owner:"${OWNER}",name:"${PR_REPOS[repo]}"){pullRequest(number:${Number(n)}){state ${reviewRefs.includes(r) ? `${REVIEW_FIELDS} ` : ''}commits(last:1){nodes{commit{statusCheckRollup{state}}}}}}`;
  });
  const merged = PRODUCT.map((k) => `m_${k}: repository(owner:"${OWNER}",name:"${PR_REPOS[k]}"){pullRequests(states:MERGED,first:100,orderBy:{field:UPDATED_AT,direction:DESC}){nodes{number title body mergedAt}}}`);
  return `query{${[...one, ...merged].join(' ')}}`;
}

/** 응답 → { prs: Map, merged: [] } · 머지 목록을 못 받았으면 null(= 모름). */
export function parsePrResponse(json, refs) {
  const d = json?.data;
  if (!d || PRODUCT.some((k) => !Array.isArray(d[`m_${k}`]?.pullRequests?.nodes))) return null;
  const prs = new Map();
  const returned = new Map(); // PR → 되돌아온 횟수. 리뷰 글을 받은 PR 만 있다
  refs.forEach((r, i) => {
    const p = d[`p${i}`]?.pullRequest;
    if (p?.comments) { const { reviews, commentsCut } = reviewsOf(p); returned.set(r, { returned: returnsOf(reviews).length, at_least: commentsCut }); }
    if (p) prs.set(r, { state: p.state, ci: p.commits?.nodes?.[0]?.commit?.statusCheckRollup?.state || null });
  });
  const merged = PRODUCT.flatMap((k) => d[`m_${k}`].pullRequests.nodes.map((n) => ({ ref: `${k}#${n.number}`, title: n.title, body: n.body, mergedAt: n.mergedAt })));
  return { prs, merged, returned };
}

// 없는 번호가 섞이면 gh 는 실패 코드로 끝나지만 나머지 답은 stdout 에 있다 → 읽을 수 있으면 쓴다.
const ghGraphql = (query) => new Promise((res, rej) => {
  execFile('gh', ['api', 'graphql', '-f', `query=${query}`], { timeout: 15_000, maxBuffer: 32 * 1024 * 1024 }, (err, stdout, stderr) => {
    try { res(JSON.parse(stdout)); } catch { rej(new Error(err?.killed ? 'timeout' : `${err?.code || ''} ${stderr || ''}`)); }
  });
});

/** gh 오류 글 → 화면에 보일 이유. 원문은 화면·파일에 싣지 않는다. */
export function ghErrorReason(text) {
  const t = String(text || '');
  if (/rate.?limit|RATE_LIMITED|abuse/i.test(t)) return '조회 한도 초과';
  if (/timeout|timed out/i.test(t)) return '응답 없음';
  if (/ENOENT/.test(t)) return 'gh 명령 없음';
  if (/resolve|dial tcp|no such host|error connecting|network|ENOTFOUND|ECONN/i.test(t)) return '네트워크 끊김';
  if (/auth|401|credential/i.test(t)) return '로그인 필요';
  return '조회 실패';
}

let _last = { prs: new Map(), returned: new Map(), merged: null, atMs: null, ok: null, error: null };
export const getPrTruth = () => _last;

/** @param heldRefs 보유가 기다리는 PR · reviewRefs 되돌아온 횟수를 셀 PR */
export async function refreshPrTruth(heldRefs, { reviewRefs = [], query = ghGraphql, nowMs = Date.now } = {}) {
  const refs = [...new Set([...heldRefs, ...reviewRefs])];
  let json = null;
  let why = '';
  try { json = await query(buildPrQuery(refs, reviewRefs)); } catch (e) { why = e?.message; }
  const r = parsePrResponse(json, refs);
  _last = r ? { ...r, atMs: nowMs(), ok: true, error: null } : { ..._last, ok: false, error: ghErrorReason(why || JSON.stringify(json?.errors || json?.message || '')) };
  return _last;
}
