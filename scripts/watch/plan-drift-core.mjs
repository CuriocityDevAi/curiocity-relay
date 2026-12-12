// scripts/watch/plan-drift-core.mjs  M1-1212-H — 오케 계획(plan.json) ↔ 사실 대조 (순수 함수 · 네트워크·토큰 없음)
//
// 결정 규약 5(ledger/decision-tower-computed-20261212.md): Kyu 보다 먼저 계획 빠짐을 알아차린다.
// 사실 = queue 새 파일 · 허브 claim(done) · 원장(닫힘) · main 머지 제목. 어긋남 한 건 = { key, kind, id, msg }.
//   key 가 같으면 같은 어긋남 → first_seen 을 이어 붙여 "30분 넘게 안 고쳐짐"을 센다.

import { markMetConditions } from './plan-freshness.mjs';

export const NOTIFY_AFTER_MS = 30 * 60_000; // 30분 넘게 그대로면 텔레그램 1번
export const DRIFT_FRESH_MS = 20 * 60_000;  // plan-drift.json 이 이보다 낡았으면 tower 는 표시 안 함(스크립트가 멈춘 것 — 거짓 경보 방지)

const MET_FIX = '발부하거나 줄을 정리하세요';

/**
 * @param {object} a
 * @param {object} a.plan        ledger/plan.json
 * @param {{id:string,hub:string,at:string}[]} a.queueAdds  최근 24h 새 queue 파일
 * @param {string|null} a.queueAt  마지막 queue 커밋 시각
 * @param {Set<string>} a.mergedIds  최근 머지 제목에 나온 일감 ID
 * @param {(id:string)=>boolean} a.isDone  claim 이 done 인가
 * @param {Set<string>} a.closedReqIds  원장에서 닫힌 요구 ID
 * @param {number} a.nowMs
 * @returns {{key:string,kind:string,id:string,msg:string}[]}
 */
export function detectDrift({ plan, queueAdds = [], queueAt = null, mergedIds = new Set(), isDone = () => false, closedReqIds = new Set(), nowMs = Date.now() }) {
  const out = [];
  const p = { held: [], changes: [], kyu_todo: [], next: [], ...(plan || {}) };

  // 1) 발부(queue)됐는데 계획 "바뀐 순서" 에 줄이 없음 — 오케가 한 커밋에 못 묶은 것
  const written = new Set(p.changes.filter((c) => c.kind === 'dispatch' || c.kind === 'new').map((c) => c.item));
  //    "바뀐 순서" 는 오래된 줄을 정리하므로, 계획을 마지막으로 고친 뒤에 발부된 것만 센다(그 전 것은 이미 오케가 본 뒤).
  const planAt = Date.parse(p.updated_at);
  for (const q of queueAdds) {
    if (written.has(q.id)) continue;
    if (Number.isFinite(planAt) && Date.parse(q.at) <= planAt) continue;
    out.push({ key: `queue:${q.id}`, kind: 'queue_no_plan', id: q.id, msg: `${q.id}(${q.hub}) 발부됐는데 계획 바뀐 순서에 줄이 없음` });
  }

  // 2) 오케 보유·다음 줄의 기다림 조건이 이미 끝남 (claim done 또는 머지)
  const heldMet = markMetConditions({ held: p.held }, { isDone, mergedIds }).held.filter((h) => h.met);
  for (const h of heldMet) out.push({ key: `held:${h.hub}:${h.title}`, kind: 'held_met', id: h.hub, msg: `보유 "${h.title}" — 기다리던 "${h.waiting_for}" 가 끝남. ${MET_FIX}` });
  const nextMet = markMetConditions({ held: p.next.map((n) => ({ ...n, hub: 'next' })) }, { isDone, mergedIds }).held.filter((h) => h.met);
  for (const n of nextMet) out.push({ key: `next:${n.title}`, kind: 'next_met', id: 'next', msg: `다음 "${n.title}" — 기다리던 "${n.waiting_for}" 가 끝남. ${MET_FIX}` });

  // 3) Kyu 할 일의 요구가 원장에서 모두 닫힘 (tower 는 숨기지만 plan 은 그대로)
  for (const t of p.kyu_todo) {
    if (t.req_ids?.length && t.req_ids.every((id) => closedReqIds.has(id))) {
      out.push({ key: `todo:${t.title}`, kind: 'todo_closed', id: t.req_ids.join(','), msg: `Kyu 할 일 "${t.title}" — 요구 ${t.req_ids.join('·')} 가 원장에서 닫힘. 줄을 지우세요` });
    }
  }

  // 4) 마지막 queue 커밋 뒤로 plan.json 을 안 고침
  const pu = Date.parse(p.updated_at), qu = Date.parse(queueAt);
  if (Number.isFinite(pu) && Number.isFinite(qu) && pu < qu) {
    out.push({ key: 'plan_stale', kind: 'plan_stale', id: 'plan.json', msg: `계획 갱신 안 됨 ${Math.max(0, Math.floor((nowMs - pu) / 60_000))}분 (마지막 발부보다 오래됨)` });
  }
  return out;
}

/** 이전 plan-drift.json 의 first_seen 을 같은 key 에 물려준다. 새 key 는 지금. 사라진 key 는 버린다. */
export function carryFirstSeen(prev, items, nowIso) {
  const seen = new Map((prev?.items || []).map((i) => [i.key, i.first_seen]));
  return items.map((i) => ({ ...i, first_seen: seen.get(i.key) || nowIso }));
}

/**
 * 텔레그램 판정. memo = { notified: { [key]: iso } } (로컬 파일 — 같은 어긋남은 한 번만).
 * 30분 넘은 새 어긋남이 있을 때만 1건으로 묶어 알린다. 고쳐진 key 는 memo 에서 빠진다(다시 생기면 다시 30분 뒤 알림).
 * @returns {{ send: boolean, text: string, memo: object }}
 */
export function decideDriftNotify(items, memo, nowMs) {
  const notified = { ...(memo?.notified || {}) };
  const live = new Set(items.map((i) => i.key));
  for (const k of Object.keys(notified)) if (!live.has(k)) delete notified[k];
  const due = items.filter((i) => !notified[i.key] && nowMs - Date.parse(i.first_seen) >= NOTIFY_AFTER_MS);
  if (!due.length) return { send: false, text: '', memo: { notified } };
  for (const i of due) notified[i.key] = new Date(nowMs).toISOString();
  const lines = due.slice(0, 5).map((i) => `· ${i.msg}`);
  if (due.length > 5) lines.push(`· 외 ${due.length - 5}건`);
  return { send: true, text: `[계획 어긋남 ${due.length}건 · 30분 넘게 그대로]\n${lines.join('\n')}`, memo: { notified } };
}

/** tower 문제 섹션 한 줄. 파일이 없거나 낡았거나(스크립트 멈춤) 어긋남 0 이면 null. */
export function driftProblem(drift, nowMs) {
  if (!drift || !Array.isArray(drift.items) || !drift.items.length) return null;
  const at = Date.parse(drift.at);
  if (!Number.isFinite(at) || nowMs - at > DRIFT_FRESH_MS) return null;
  const first = drift.items[0].msg;
  return { msg: `계획 어긋남 ${drift.items.length} — ${first}${drift.items.length > 1 ? ' 외' : ''}`, where: 'plan.json', level: 'yellow' };
}
