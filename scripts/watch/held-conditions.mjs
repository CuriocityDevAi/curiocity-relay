// scripts/watch/held-conditions.mjs  M2-1213-AA — 오케 보유가 "무엇을 기다리나" 를 기계가 푼다 (순수 함수 · IO 없음)
//
// 조건 칸(권장)  waiting_on: [{pr:"storeport#579"} | {task:"M1-1213-W"} | {human:"Kyu 가 정하면"}]
//   칸이 없으면 waiting_for 글에서 `리포 #숫자` · 일감 ID 를 읽어 추정하고 "추정" 이라고 표시한다.
// 사실을 못 받았으면 풀렸다고도 아니라고도 하지 않고 "확인 불가" 로 둔다.

export const ID_RE = /[A-Z]\d-\d{4}-[A-Z]+/g;
export const PR_REPOS = { storeport: 'storeport', fork: 'agilo-medusa-pos-fork', relay: 'curiocity-relay' };
export const PR_TRUST_MIN = 60; // PR 조회가 이보다 오래됐으면 "확인 불가" (머지는 되돌아가지 않으므로 예외)

const REPO_WORD = { storeport: 'storeport', fork: 'fork', relay: 'relay', 'agilo-medusa-pos-fork': 'fork', 'curiocity-relay': 'relay' };
const WORDS = Object.keys(REPO_WORD).sort((a, b) => b.length - a.length).join('|');

/** `storeport#579` → 같은 꼴로, 모르는 리포·꼴이면 null. */
export function normPr(s) {
  const m = new RegExp(`^(?:CuriocityDevAi/)?(${WORDS})\\s*#(\\d+)$`).exec(String(s || '').trim());
  return m ? `${REPO_WORD[m[1]]}#${m[2]}` : null;
}

/** 글 속 `storeport #574 #577 · fork #358` → 리포가 분명한 PR 만. 리포 이름 없는 `#N` 은 bare 로 센다. */
export function prRefsIn(text) {
  const prs = [];
  let bare = 0;
  let repo = null;
  let end = -1;
  for (const m of String(text || '').matchAll(new RegExp(`(${WORDS})|#(\\d+)`, 'g'))) {
    if (m[1]) { repo = REPO_WORD[m[1]]; end = m.index + m[0].length; continue; }
    // 리포 이름(또는 앞 번호)에서 바로 이어질 때만 같은 리포로 본다
    const gap = String(text).slice(end, m.index);
    if (repo && end >= 0 && /^[\s·,()와과및]*$/.test(gap)) { prs.push(`${repo}#${m[2]}`); end = m.index + m[0].length; } else bare += 1;
  }
  return { prs: [...new Set(prs)], bare };
}

/** waiting_on 칸 검사 — 문제 문장 배열. 칸이 없으면 통과(옛 꼴). */
export function waitingOnErrors(w) {
  if (w == null) return [];
  if (!Array.isArray(w)) return ['waiting_on 은 배열'];
  return w.flatMap((c, i) => {
    const keys = c && typeof c === 'object' ? Object.keys(c) : [];
    const ok = keys.length === 1 && (
      (keys[0] === 'pr' && normPr(c.pr)) || (keys[0] === 'task' && /^[A-Z]\d-\d{4}-[A-Z]+$/.test(c.task)) ||
      (keys[0] === 'human' && typeof c.human === 'string' && c.human.trim()));
    return ok ? [] : [`waiting_on[${i}] 는 {pr:"storeport#1"} · {task:"M1-0101-A"} · {human:"글"} 중 하나`];
  });
}

/**
 * 리포트 첫 줄 → 그 일감이 어떻게 끝났나. 풀림으로 치는 것은 approve · landed 뿐.
 * @returns {'approve'|'landed'|'changes'|'open'|null} null = 판정 글이 없음(확인 불가)
 */
export function reportVerdict(line) {
  const t = String(line || '');
  if (/CHANGES/i.test(t)) return 'changes';
  if (/못\s*(닫|끝|고|함|했)|안\s*닫|미완|부분\s*(완료|착지|만)|막힘|timeout/i.test(t) || /(APPROVE|착지)\**\s*(대기|전|못|안|아님|불가|없)/i.test(t)) return 'open';
  if (/APPROVE/.test(t)) return 'approve';
  return /착지|blocker[^·]*닫음/.test(t) ? 'landed' : null;
}

// 글이 "<PR·일감>(들)이 머지되면 / 끝나면 / 뒤" 꼴뿐일 때만 기계가 풀었다고 한다. 조금이라도 다른 말이 있으면 글 조건이 남는다.
const SIMPLE = /^(?:§[\s·,와과및]*)+(?:PR|일감)?\s*(?:이|가|을|를|은|는)?\s*(?:모두|둘 다|다)?\s*(?:머지|착지|끝|완료|PR\s*을?\s*열)?\s*(?:되면|면|나면|하면|된 뒤|난 뒤|뒤|후|이후)?에?$/;
const MORE = /APPROVE|승인|CI|초록|없으면|있으면|\+|통과|OK|리뷰|확인|\d+\s*(개|건)/i;
function isSimple(text) {
  const core = text.replace(/\([^)]*\)/g, ' ').replace(new RegExp(`(?:${WORDS})?\\s*#\\d+`, 'g'), '§').replace(ID_RE, '§').replace(/\s+/g, ' ').trim();
  return SIMPLE.test(core) && !MORE.test(text);
}

/** 보유 한 건 → 기계가 볼 조건들. */
export function conditionsOf(h) {
  // tower 는 이런 항목을 미리 숨기지만 plan-drift.mjs 는 plan.json 을 그대로 읽는다 → 죽지 않고 확인 불가로
  if (waitingOnErrors(h.waiting_on).length) return { estimated: false, conds: [{ kind: 'invalid' }] };
  if (Array.isArray(h.waiting_on) && h.waiting_on.length) {
    const conds = h.waiting_on.map((c) => (c.pr ? { kind: 'pr', ref: normPr(c.pr) } : c.task ? { kind: 'task', id: c.task } : { kind: 'human', text: c.human }));
    // 배포됐는지는 기계가 모른다 — 칸에 안 적었어도 글에 있으면 사람 조건으로 남긴다
    if (/배포/.test(h.waiting_for || '') && !conds.some((c) => c.kind === 'human')) conds.push({ kind: 'human', text: h.waiting_for });
    return { estimated: false, conds };
  }
  const w = String(h.waiting_for || '').trim();
  if (!w) return { estimated: false, conds: [] };
  if (/Kyu|실기|배포/i.test(w)) return { estimated: false, conds: [{ kind: 'human', text: w }] };
  // `M1-1213-W(#579 재리뷰)` 의 괄호 속 번호는 일감 설명이지 기다리는 PR 이 아니다
  const bareText = w.replace(/([A-Z]\d-\d{4}-[A-Z]+)\s*\([^)]*#\d+[^)]*\)/g, '$1');
  const { prs, bare } = prRefsIn(bareText);
  const ids = [...new Set(bareText.match(ID_RE) || [])];
  const conds = [...prs.map((ref) => ({ kind: 'pr', ref })), ...ids.map((id) => ({ kind: 'task', id, merged: bareText.includes('머지') }))];
  if (bare) conds.push({ kind: 'bare' });
  if (!conds.length || !isSimple(bareText)) conds.push({ kind: 'text', text: w });
  return { estimated: conds.some((c) => c.kind !== 'text'), conds };
}

const CI_TXT = { SUCCESS: 'CI 초록', FAILURE: 'CI 빨강', ERROR: 'CI 빨강', PENDING: 'CI 도는 중', EXPECTED: 'CI 도는 중' };
const TASK_TXT = { started: '진행 중', question: '질문 있음', blocked: '막힘', queued: '대기 중' };

function evalOne(c, f) {
  if (c.kind === 'human') return { state: 'human', label: '사람 조건' };
  if (c.kind === 'text') return { state: 'text', label: '글 조건' };
  if (c.kind === 'invalid') return { state: 'unknown', label: 'waiting_on 꼴 오류' };
  if (c.kind === 'bare') return { state: 'unknown', label: '#번호의 리포를 몰라 확인 불가' };
  if (c.kind === 'task') {
    if (f.mergedIds?.has(c.id)) return { state: 'met', label: `${c.id} 머지됨` };
    if (c.merged) return f.mergedKnown === false ? { state: 'unknown', label: `${c.id} 머지 확인 불가 — r 로 새로` } : { state: 'pending', label: `${c.id} 머지 기록 없음` };
    const s = f.taskState?.(c.id) || null;
    if (s === 'done') {
      const v = f.reportLine ? reportVerdict(f.reportLine(c.id)) : 'landed'; // reportLine 이 없는 쪽 = plan-drift.mjs (리포트를 안 읽음)
      if (v === 'approve' || v === 'landed') return { state: 'met', label: `${c.id} ${v === 'approve' ? 'APPROVE' : '착지'}` };
      if (v) return { state: 'pending', label: `${c.id} ${v === 'changes' ? '리뷰 CHANGES' : '끝났지만 못 닫음'}` };
      return { state: 'unknown', label: `${c.id} 끝남 · 리포트 판정 확인 불가` };
    }
    if (f.tasksKnown === false) return { state: 'unknown', label: `${c.id} 확인 불가 — r 로 새로` };
    return { state: 'pending', label: `${c.id} ${TASK_TXT[s] || '발부 기록 없음'}` };
  }
  const name = c.ref.replace('#', ' #');
  const p = f.prs?.get(c.ref);
  if (p?.state === 'MERGED') return { state: 'met', label: `${name} 머지됨` };
  const age = f.prAtMs ? Math.floor((f.nowMs - f.prAtMs) / 60_000) : null;
  if (!p || age == null || age > PR_TRUST_MIN) return { state: 'unknown', label: `${name} 확인 불가${f.prError ? `(${f.prError})` : ''} — r 로 새로` };
  if (p.state === 'CLOSED') return { state: 'pending', label: `${name} 머지 없이 닫힘` };
  const review = f.reviews?.get(c.ref);
  const parts = ['열림', CI_TXT[p.ci] || 'CI 기록 없음', review ? `리뷰 ${review.running ? '중' : '대기'} ${review.id}` : p.ci === 'SUCCESS' ? '리뷰·머지 대기' : ''];
  return { state: 'pending', label: `${name} ${parts.filter(Boolean).join(' · ')}` };
}

/**
 * @param {object} f { nowMs, prAtMs, prError, prs: Map<ref,{state,ci}>, taskState:(id)=>string|null, reportLine:(id)=>string|null,
 *   mergedIds:Set, mergedKnown, tasksKnown (false = 조회 실패라 "없음" 이라 할 수 없음), reviews: Map<ref,{id,running}> }
 * @returns {{state:'met'|'pending'|'unknown'|'human'|'text'|'none', estimated:boolean, label:string}}
 */
export function evalHeld(h, f) {
  const { estimated, conds } = conditionsOf(h);
  if (!conds.length) return { state: 'none', estimated: false, label: '' };
  const rs = conds.map((c) => evalOne(c, f));
  const state = ['pending', 'unknown', 'human', 'text'].find((s) => rs.some((r) => r.state === s)) || 'met';
  return { state, estimated, label: rs.map((r) => r.label).join(' · ') };
}

/** 보유 전부에 cond 를 붙인다. met 은 화면·대조가 함께 쓰는 표시. */
export function resolveHeld(plan, facts) {
  return { ...plan, held: plan.held.map((h) => { const cond = evalHeld(h, facts); return { ...h, cond, met: cond.state === 'met' }; }) };
}

/** 조회해야 할 PR 목록. */
export const heldPrRefs = (plan) => [...new Set(plan.held.flatMap((h) => conditionsOf(h).conds.filter((c) => c.kind === 'pr').map((c) => c.ref)))];

/** 리포트 첫 줄을 읽어야 할 일감 목록. */
export const heldTaskIds = (held) => [...new Set(held.flatMap((h) => conditionsOf(h).conds.filter((c) => c.kind === 'task').map((c) => c.id)))];

/** 돌고 있거나 기다리는 리뷰 일감 → PR 별. items: [{id,title,running}] */
export function reviewsByPr(items) {
  const out = new Map();
  for (const it of items) if (/리뷰/.test(it.title || '')) for (const ref of prRefsIn(it.title).prs) if (!out.get(ref)?.running) out.set(ref, { id: it.id, running: !!it.running });
  return out;
}
