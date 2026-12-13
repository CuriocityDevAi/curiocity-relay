// scripts/watch/pr-reviews.mjs — PR 리뷰 판정 읽기 · 되돌아온 횟수 (순수 함수). 내보내기(export-facts)와 화면(pr-truth)이 함께 쓴다.

const COMMENTS = 50;
export const REVIEW_FIELDS = `reviews(last:20){nodes{state submittedAt body}} comments(last:${COMMENTS}){totalCount nodes{createdAt body}}`;

/** 리뷰 코멘트의 첫 줄 → APPROVE | CHANGES | null. "blocker 닫음 · APPROVE 하지 않음" 같은 고친 쪽 글은 판정이 아니다. */
export function verdictOf(body) {
  const first = String(body || '').split('\n').find((l) => l.trim()) || '';
  if (/닫음|고침|하지 않음|요청/.test(first)) return null;
  return /(?:^|[\s·:*#])(APPROVE|CHANGES)(?=$|[\s·*(_])/.exec(first)?.[1] || null;
}

/** CHANGES 리뷰의 이유 한 줄 — blocker 제목들, 없으면 판정 다음 첫 문장. */
export function reasonOf(body) {
  const ls = String(body || '').split('\n').map((l) => l.trim()).filter(Boolean);
  const heads = ls.slice(1).map((l) => /^(?:#{1,6}\s*|\*\*|[-*]\s*|\d+[.)]\s*)+[^\wㄱ-힣]*blocker\s*[\d①-⑨]*\**\s*[—–:·.)-]+\s*(.+)$/i.exec(l)?.[1]).filter(Boolean);
  return (heads.length ? heads.join(' / ') : ls[1] || '').replace(/\*\*|`/g, '').replace(/^#+\s*/, '') || null;
}

/** PR 노드 → { reviews: 판정이 있는 것만 시간순, commentsCut: 코멘트를 다 못 받음 } */
export function reviewsOf(n) {
  const said = [...(n.comments?.nodes || []).map((x) => ({ at: x.createdAt, body: x.body, verdict: verdictOf(x.body) })),
    ...(n.reviews?.nodes || []).map((x) => ({ at: x.submittedAt, body: x.body, verdict: { APPROVED: 'APPROVE', CHANGES_REQUESTED: 'CHANGES' }[x.state] || verdictOf(x.body) }))];
  return { commentsCut: (n.comments?.totalCount || 0) > COMMENTS,
    reviews: said.filter((x) => x.verdict).sort((a, b) => Date.parse(a.at) - Date.parse(b.at)).map(({ at, body, verdict }) => ({ at, verdict, who: /[MR]\d-\d{4}-[A-Z]+/.exec(body)?.[0] || null, reason: verdict === 'CHANGES' ? reasonOf(body) : null })) };
}

/** 되돌아온 리뷰들 = CHANGES 판정. 횟수는 여기 하나로만 센다. */
export const returnsOf = (reviews) => reviews.filter((r) => r.verdict === 'CHANGES');
