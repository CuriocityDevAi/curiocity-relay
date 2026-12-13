// scripts/watch/origin.mjs  M1-1213-AL — 일감의 출처 (순수 함수 · IO 없음)
// 정본 = ledger/decision-kyu-answers-20261213-1132.md "12-13 22:46~22:54" · 정규 = 사용자 요구 + 리뷰 · 파생 = 재작업 + 오케 판단
//
// 순서: 큐 파일 머리의 `출처:` 줄 → plan.json changes 의 origin → 제목으로 추정(guess) → 모름. 화면과 내보내기가 함께 쓴다.

import { prRefsIn } from './held-conditions.mjs';

export const ORIGINS = {
  kyu: { name: '사용자 요구', group: 'regular', tag: '요' },
  review: { name: '리뷰', group: 'regular', tag: '리' },
  rework: { name: '재작업', group: 'derived', tag: '재' },
  oke: { name: '오케 판단', group: 'derived', tag: '판' },
};
export const GROUPS = { regular: '정규', derived: '파생' };
const UNKNOWN = 'unknown';
const KEY_OF = new Map([...Object.entries(ORIGINS).flatMap(([k, v]) => [[k, k], [v.name, k]]), ['재리뷰', 'rework']]);

/** 적힌 값 → 키. 채우지 않은 틀(`a | b`) · 모르는 값 · 없음은 null. */
export const normOrigin = (v) => KEY_OF.get(String(v ?? '').replace(/\*\*|`/g, '').replace(/\(.*$/, '').trim()) || null;
export const groupOf = (origin) => ORIGINS[origin]?.group || UNKNOWN;

// 추정 규칙은 여기 한 곳. 제목의 " — " 앞부터 보고(뒤는 설명이라 다른 일감의 말이 섞인다), 위에서부터 먼저 맞는 것.
// 사용자 요구는 제목만으로 알 수 없다 → 맞는 것이 없으면 모름.
const RULES = [
  ['rework', /재리뷰|(두|세|네|다섯|\d+)\s*번째 리뷰|리뷰\s*(blocker|nit|지적|차단|수정|뒤처리|막는)|리뷰(가 찾은|에서 남은)/i],
  ['review', /리뷰/],
  ['oke', /(검사|CI|시험).*(실패|빨강).*(진단|조사|원인)/],
  ['rework', /뒤처리|blocker|#\d+\s*(마무리|수정)|main (위로|과의 충돌)/i],
];
export function guessOrigin(title) {
  const t = String(title || '');
  for (const part of [t.split(' — ')[0], t]) {
    const hit = RULES.find(([, re]) => re.test(part));
    if (hit) return hit[0];
  }
  return null;
}

const idOf = (s) => /^[A-Z]\d-\d{4}-[A-Z]+(?=\s|·|$)/.exec(s || '')?.[0] || null;

/** 제목에 적힌 PR 이 되돌아온 횟수 — 여럿이면 가장 많은 것. 조회 못 했으면 returned: null. */
function reworkOf(m, title) {
  const refs = prRefsIn(title).prs;
  const known = refs.filter((r) => m.returned?.has(r)).map((r) => ({ pr: r, ...m.returned.get(r) })).sort((a, b) => b.returned - a.returned);
  return known[0] || { pr: refs[0] || null, returned: null, at_least: false };
}

/**
 * 일감 하나의 출처. m = 화면 모델(originDecl: Map<id, 키> · returned: Map<PR, {returned, at_least}>)
 * @returns {{origin:'kyu'|'review'|'rework'|'oke'|'unknown', guess:boolean, group:string, rework:{pr,returned,at_least}|null}}
 */
export function originFor(m, { id = null, title = '', declared = null, given = null }) {
  const planned = () => (m.originChanges || m.plan.changes).filter((c) => normOrigin(c.origin) && ((id && idOf(c.item) === id) || (title && c.item === title)))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0]?.origin;
  const fixed = normOrigin(given) || m.originDecl?.get(id) || normOrigin(declared) || normOrigin(planned());
  const origin = fixed || guessOrigin(title) || UNKNOWN;
  return { origin, guess: !fixed && origin !== UNKNOWN, group: groupOf(origin), rework: origin === 'rework' ? reworkOf(m, title) : null };
}

/** 바뀐 순서 한 줄의 출처 — 그 줄에 적힌 origin 이 먼저. */
export function originOfChange(m, c) {
  const id = idOf(c.item);
  return originFor(m, { id, title: m.titles?.get(id) || c.item, given: c.origin });
}

/** 출처 목록 → 묶음별 건수. guessed = 그중 제목으로 추정한 수. */
export function countOrigins(list) {
  const n = (k) => list.filter((o) => o.origin === k).length;
  const by = Object.fromEntries([...Object.keys(ORIGINS), UNKNOWN].map((k) => [k, n(k)]));
  return { total: list.length, regular: by.kyu + by.review, derived: by.rework + by.oke, ...by, guessed: list.filter((o) => o.guess).length };
}

/** 허브 줄에 있는 일감 전부(도는 것 · 발부 · 보유). */
export const hubTasks = (h) => [...(h.running ? [h.running] : []), ...h.issued, ...h.held];
export const taskOrigins = (m) => m.hubs.flatMap(hubTasks).map((x) => originFor(m, x));

/** `정규 N(사용자 요구 a · 리뷰 b) · 파생 M(재작업 c · 오케 판단 d)` */
export function countsText(c) {
  const part = (g) => `${GROUPS[g]} ${c[g]}(${Object.entries(ORIGINS).filter(([, v]) => v.group === g).map(([k, v]) => `${v.name} ${c[k]}`).join(' · ')})`;
  return `${part('regular')} · ${part('derived')}${c.unknown ? ` · 모름 ${c.unknown}` : ''}${c.guessed ? ` · 추정 ${c.guessed}건 포함` : ''}`;
}

/** 딱지 글 — `요` `리` `재2` `판` `모` · 추정이면 뒤에 `?`. 5칸을 넘지 않는다. */
export function tagOf(o) {
  const r = o.rework?.returned;
  const num = r == null ? '' : r > 9 ? '9+' : `${r}${o.rework.at_least ? '+' : ''}`;
  return `${ORIGINS[o.origin]?.tag || '?'}${num}${o.guess ? '?' : ''}`;
}
export const TAG_LEGEND = `딱지: ${Object.values(ORIGINS).map((v) => `${v.tag}=${v.name}`).join(' · ')} · ?=모름 · 재 뒤 숫자=그 PR 이 되돌아온 횟수 · 뒤에 붙은 ?=제목으로 추정`;

/** 상세 화면 글 — `재작업 · relay #284 이 되돌아온 횟수 2 (추정)` */
export function originText(o) {
  const name = ORIGINS[o.origin] ? `${GROUPS[o.group]} · ${ORIGINS[o.origin].name}` : '모름';
  const r = o.rework?.pr ? ` · ${o.rework.pr.replace('#', ' #')} 되돌아온 횟수 ${o.rework.returned == null ? '모름' : `${o.rework.returned}${o.rework.at_least ? ' 이상' : ''}`}` : '';
  return `${name}${r}${o.guess ? ' (추정)' : ''}`;
}

export const FILTERS = [null, 'regular', 'derived'];
/** 묶음 하나만 남긴 모델. 가린 수는 hiddenN 으로 남긴다 — 빈 줄을 "일감 없음" 으로 읽지 않게. */
export function filterByOrigin(m, group) {
  if (!group) return m;
  const keep = (x) => originFor(m, x).group === group;
  return { ...m, originChanges: m.plan.changes, plan: { ...m.plan, changes: m.plan.changes.filter((c) => originOfChange(m, c).group === group) },
    hubs: m.hubs.map((h) => {
      const issued = h.issued.filter(keep); const held = h.held.filter(keep);
      return { ...h, issued, held, runHidden: !!h.running && !keep(h.running), hiddenN: h.issued.length + h.held.length - issued.length - held.length };
    }) };
}
