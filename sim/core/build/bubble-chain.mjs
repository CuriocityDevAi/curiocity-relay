// sim/core/build/bubble-chain.mjs — 제안(시안) 위에 단 말풍선의 머리 필드 (M0-1217-RA · 설계심 2단계 일감 G).
// 계획서 docs/plans/sim-stage2-plan-20261217.md 4절 (e).
//   대상 중 하나라도 proposal({bubble, n})이 붙어 있으면 → on_proposal = 그 {bubble, n} · chain_from_bubble_id = 부모 말풍선 id.
//   없으면 둘 다 null (예전 모양 그대로).
//   감시 장치(scripts/sim-channel-watch.mjs proposalOf · reProposalVars)가 읽는 모양과 같다 — 앱 이름 · 레인 수와 무관.

const okProposal = (p) => {
  if (!p || typeof p !== 'object') return null;
  const bubble = typeof p.bubble === 'string' && p.bubble ? p.bubble : null;
  const n = Number.isInteger(p.n) && p.n > 0 ? p.n : null;
  return bubble && n != null ? { bubble, n } : null;
};

/**
 * @param {Array<{proposal?: {bubble: string, n: number}}>|undefined} targets 말풍선이 가리킨 대상들
 * @returns {{ on_proposal: {bubble: string, n: number}|null, chain_from_bubble_id: string|null }}
 */
export function bubbleChain(targets) {
  for (const t of Array.isArray(targets) ? targets : []) {
    const p = okProposal(t?.proposal);
    if (p) return { on_proposal: p, chain_from_bubble_id: p.bubble };
  }
  return { on_proposal: null, chain_from_bubble_id: null };
}

/** 채널에 저장된 말풍선 하나가 어느 제안 위의 말인지. 새 모양(on_proposal) 먼저 · 옛 모양(testid[].proposal)도 읽는다. */
export function chainOf(b) {
  const own = bubbleChain([{ proposal: b?.on_proposal }]);
  return own.on_proposal ? own : bubbleChain([...(Array.isArray(b?.testid) ? b.testid : []), ...(Array.isArray(b?.targets) ? b.targets : [])]);
}

/**
 * 제안 목록(/sim/proposals items)마다 그 위에 단 되물음 말풍선을 붙인다 — 사이드바 '제안' 칸의 줄기.
 * @param {{bubble: {id: string}}[]} items
 * @param {object[]} bubbles 채널 말풍선 (listBubbles)
 * @returns items + reproposals: [{ id, at, n, text }] (오래된 것 먼저)
 */
export function withReproposals(items, bubbles) {
  const kids = new Map();
  for (const b of Array.isArray(bubbles) ? bubbles : []) {
    const p = chainOf(b).on_proposal;
    if (!p || !b?.id) continue;
    if (!kids.has(p.bubble)) kids.set(p.bubble, []);
    kids.get(p.bubble).push({ id: b.id, at: b.at ?? null, n: p.n, text: String(b.text ?? '').slice(0, 80) });
  }
  return (Array.isArray(items) ? items : []).map((i) => ({
    ...i,
    reproposals: (kids.get(i?.bubble?.id) ?? []).sort((a, b) => String(a.at).localeCompare(String(b.at))),
  }));
}
