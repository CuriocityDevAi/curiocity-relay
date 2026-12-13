// scripts/watch/export-category.mjs  M2-1213-AH — 일감 분류 · 큐 파일 머리 읽기 · 늦음 색 (순수 함수 · IO 없음)

import { parseExpectedMin } from './plan.mjs';

/** 분류 이름표 — 이름을 바꿀 때는 오른쪽 글만 고친다. */
export const CATEGORY = { sim: '설계심', anchor: 'Anchor', customer: '고객 화면', server: '서버', tool: '도구' };
export const UNKNOWN = 'unknown';

const BY_NAME = new Map([...Object.entries(CATEGORY).map(([k, v]) => [v.toLowerCase(), k]), ...Object.keys(CATEGORY).map((k) => [k, k]), ['pos', 'anchor'], ['손님 화면', 'customer']]);
const norm = (s) => BY_NAME.get(String(s || '').replace(/\*\*|`/g, '').replace(/\(.*$/, '').trim().toLowerCase()) || null;

/** PR 의 리포 + 바뀐 경로 → 분류 키. 경로를 봐야 아는데 못 받았으면 null. */
export function categoryOfPr({ repo, paths }) {
  if (repo === 'fork') return 'anchor';
  if (!paths?.length) return null;
  if (repo === 'storeport') return paths.some((p) => /customer-display/.test(p)) ? 'customer' : 'server';
  if (repo === 'relay') return paths.some((p) => /^sim\/|^(plans|docs|specs)\/.*(\bsim\b|sim-|설계심)/.test(p)) ? 'sim' : 'tool';
  return null;
}

// 위에서부터 먼저 맞는 것. "손님 화면" 이 "POS" 보다 앞 — 손님 화면 일감 글에는 POS 도 자주 나온다.
const WORDS = [
  ['sim', /설계심|(?<![a-z])sim(?![a-z])|ds (on|off)/i],
  ['tool', /relay|러너|tower|타워|cmds|오케|허브|runner|클라우드 CI|무거운 CI/i],
  ['customer', /손님 화면|고객 화면|customer-display|\(cd\)/i],
  ['anchor', /(?<![a-z])(POS|fork|anchor)(?![a-z])|캐셔|영수증|프린터/i],
  ['server', /storeport|서버|적립|포인트|주문|Admin|결제|환불|쿠폰|재고/i],
];
const byWords = (text) => WORDS.find(([, re]) => re.test(text || ''))?.[0] || null;

/**
 * 큐 파일의 `분류:` 줄 → PR 의 리포와 경로 → 글의 낱말(추정) 순서.
 * @param {{declared?:string|null, prs?:{repo:string,paths?:string[]|null}[], texts?:string[]}} a  texts 는 믿을 만한 것부터
 */
export function categorize({ declared = null, prs = [], texts = [] }) {
  const fixed = norm(declared) || prs.map(categoryOfPr).find(Boolean);
  if (fixed) return { category: CATEGORY[fixed], category_guess: false };
  const guess = texts.map(byWords).find(Boolean);
  return { category: guess ? CATEGORY[guess] : UNKNOWN, category_guess: !!guess };
}

/** `설계심 케이스:` 줄의 값. 빈 값 · 없음 · 채우지 않은 `<ID>` 는 null. */
const simCaseOf = (v) => { const s = String(v || '').replace(/\*\*|`/g, '').trim(); return !s || /^(없음|-|—|<.*>)$/.test(s) ? null : s; };

/** 큐 파일 글 → 머리에 적힌 것들. 없는 것은 null. */
export function parseQueueText(text) {
  if (!text) return null;
  const lines = text.split('\n');
  const head = lines.slice(0, 12);
  const field = (name) => head.map((l) => new RegExp(`^\\s*${name}\\s*[:：]\\s*(.+)$`).exec(l)?.[1].trim()).find(Boolean) || null;
  const at = lines.findIndex((l) => /^##\s*목적/.test(l));
  const rest = at < 0 ? [] : lines.slice(at + 1);
  const end = rest.findIndex((l) => /^#{1,6}\s|^\[[A-Z]+\]/.test(l));
  return {
    declared: field('분류'),
    origin: field('출처'), // 적힌 글 그대로 — 못 읽는 값과 없는 것을 가르려고 (읽기 = origin.mjs normOrigin)
    simCase: simCaseOf(field('설계심 케이스')),
    title: lines.find((l) => /^# \S/.test(l))?.slice(2).trim() || null,
    purpose: (end < 0 ? rest : rest.slice(0, end)).join('\n').trim() || null,
    quote: field('원장 대사'),
    expectedMin: parseExpectedMin(text),
    limitMin: Number(/상한\s*(\d+)\s*분/.exec(text)?.[1]) || null,
    repoLine: lines.find((l) => /^\s*-?\s*리포\s*[=:]/.test(l)) || null,
  };
}

export const OVER_RATIO = 0.85;
/** ok · late(예상을 넘김) · over(상한의 85% 이상) · unknown(잴 수 없음) */
export function toneOf(elapsedMin, expectedMin, limitMin) {
  if (elapsedMin == null || (!expectedMin && !limitMin)) return UNKNOWN;
  if (limitMin && elapsedMin >= limitMin * OVER_RATIO) return 'over';
  return expectedMin && elapsedMin > expectedMin ? 'late' : 'ok';
}
