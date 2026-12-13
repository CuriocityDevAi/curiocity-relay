// M2-1213-AO — 답 하나의 판정. 올리는 명령(outbox) · ✓ 문(promote) · 응답 화면(routes/reply)이 모두 이것을 쓴다. 화면 글 = shell/reply.js 의 JUDGED.
// outcome = 고치기 전 코드로도 걸어 본 결과(재생기의 --before · replay/fail-case.mjs withBefore). 옛 답에는 없다.
export const OUTCOMES = ['fixed', 'not_reproduced', 'not_fixed', 'human'];

/** → 'fixed' | 'not_reproduced' | 'not_fixed' | 'human' | 'none'(고치기 전과 견주지 않음). 빨강은 견주지 않았어도 안 고쳐진 것이다. */
export function judgedOf({ color, outcome }) {
  if (color === 'red') return 'not_fixed';
  if (outcome) return OUTCOMES.includes(outcome) ? outcome : 'human';
  return color === 'human' ? 'human' : 'none';
}
