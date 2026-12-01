// 설계심 · 코어 · 경로 생성기 (제품 무관).
//
// 어떤 앱이든 어댑터의 sim.config.json 이 가리키는 model 파일에서
// { machine, EVENT_NAMES, terminalStates?, titleOf?, stepTitleOf?, kindOf? } 을
// 내보내 주면 이 모듈이 경로 지도(paths)를 만든다.
//
// 규칙(M0-1130-S 와 동일):
//   - 끝 상태(terminalStates) 까지의 경로
//   - 순환 금지(simple-path · 두 번 방문 금지)
//   - 경로 상한 200 (초과 시 truncated=true)
//   - 경로 id = 이벤트 시퀀스의 SHA-256 앞 10자 (상태 이름이 바뀌어도 id 유지)
//
// 추가(M0-1130-T):
//   - 각 경로에 사람이 읽는 정보: kind · title · stepTitles · priority · featured
//   - priority = 커버리지 그리디 선택 순서(짧고 많이 덮는 경로가 위)
//   - featured = 상위 N 개 대표 경로 (기본 25)

import { createHash } from "node:crypto";
import { getSimplePaths } from "@xstate/graph";

export const PATHS_LIMIT = 200;
export const FEATURED_COUNT = 25;

function defaultTitleOf(events) {
  return events.join(" → ");
}
function defaultStepTitleOf(event) {
  return event;
}
function defaultKindOf(/* events */) {
  return "happy";
}

/**
 * 어댑터에서 받은 모델로 경로 지도를 만든다.
 *
 * @param {object} opts
 * @param {import('xstate').AnyStateMachine} opts.machine
 * @param {string[]} opts.EVENT_NAMES
 * @param {string[]} opts.terminalStates  — 끝으로 간주할 state 이름들
 * @param {(events:string[])=>string} [opts.titleOf]
 * @param {(event:string,i:number,events:string[])=>string} [opts.stepTitleOf]
 * @param {(events:string[])=>string} [opts.kindOf]
 * @param {number} [opts.limit]
 * @param {number} [opts.featuredCount]
 */
export function enumeratePaths({
  machine,
  EVENT_NAMES,
  terminalStates,
  titleOf = defaultTitleOf,
  stepTitleOf = defaultStepTitleOf,
  kindOf = defaultKindOf,
  limit = PATHS_LIMIT,
  featuredCount = FEATURED_COUNT,
} = {}) {
  if (!machine) throw new Error("machine 필요");
  if (!Array.isArray(EVENT_NAMES) || EVENT_NAMES.length === 0)
    throw new Error("EVENT_NAMES 필요");
  if (!Array.isArray(terminalStates) || terminalStates.length === 0)
    throw new Error("terminalStates 필요(끝 상태 하나 이상)");

  const events = EVENT_NAMES.map((type) => ({ type }));
  const simple = getSimplePaths(machine, { events });

  const filtered = [];
  for (const p of simple) {
    const path = extractPath(p);
    const last = path.states[path.states.length - 1];
    if (terminalStates.includes(last)) filtered.push(path);
  }

  // 이벤트 시퀀스 해시로 중복 제거.
  const seen = new Map();
  for (const p of filtered) {
    const sig = p.events.join("|");
    if (!seen.has(sig)) seen.set(sig, p);
  }
  const unique = Array.from(seen.values());

  // 사전식 정렬(결정성).
  unique.sort((a, b) => {
    const sa = a.events.join("|");
    const sb = b.events.join("|");
    if (sa === sb) return 0;
    return sa < sb ? -1 : 1;
  });

  const withMeta = unique.map((p) => ({
    ...p,
    id: hashId(p.events),
    cells: collectCells(machine, p.states),
  }));

  const selected = greedyCoverSelect(withMeta, limit);

  // 경로에 사람이 읽는 정보 붙이기 + priority + featured.
  const paths = selected.map((p, idx) => ({
    id: p.id,
    events: p.events,
    states: p.states,
    cells: p.cells,
    kind: kindOf(p.events),
    title: titleOf(p.events),
    stepTitles: p.events.map((e, i) => stepTitleOf(e, i, p.events)),
    priority: idx + 1,
    featured: idx < featuredCount,
  }));

  return {
    paths,
    truncated: unique.length > limit,
    totalBeforeLimit: unique.length,
  };
}

function greedyCoverSelect(allPaths, limit) {
  const chosen = [];
  const covered = new Set();
  const remaining = new Set(allPaths.map((_, i) => i));

  // 1 단계: 커버리지 그리디.
  while (remaining.size > 0 && chosen.length < limit) {
    let bestIdx = -1;
    let bestGain = 0;
    let bestPath = null;
    for (const idx of remaining) {
      const p = allPaths[idx];
      let gain = 0;
      for (const c of p.cells) if (!covered.has(c)) gain++;
      if (gain > bestGain) {
        bestGain = gain;
        bestIdx = idx;
        bestPath = p;
      }
    }
    if (bestIdx === -1) break;
    chosen.push(bestPath);
    for (const c of bestPath.cells) covered.add(c);
    remaining.delete(bestIdx);
  }

  // 2 단계: 짧은 경로 우선(사전순 안정).
  const rest = Array.from(remaining)
    .map((i) => allPaths[i])
    .sort((a, b) => {
      if (a.events.length !== b.events.length)
        return a.events.length - b.events.length;
      return a.events.join("|").localeCompare(b.events.join("|"));
    });
  for (const p of rest) {
    if (chosen.length >= limit) break;
    chosen.push(p);
  }
  return chosen;
}

function extractPath(p) {
  const steps = p.steps || [];
  const events = [];
  const states = [];
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    const stateValue = stateValueToString(s.state?.value ?? s.state);
    if (i === 0) {
      states.push(stateValue);
      continue;
    }
    events.push(s.event?.type ?? String(s.event));
    states.push(stateValue);
  }
  const finalVal = stateValueToString(p.state?.value ?? p.state);
  if (states[states.length - 1] !== finalVal) states.push(finalVal);
  return { events, states };
}

function stateValueToString(v) {
  if (typeof v === "string") return v;
  if (v && typeof v === "object") return Object.keys(v).join(".");
  return String(v);
}

export function hashId(events) {
  const h = createHash("sha256");
  h.update(events.join("|"));
  return h.digest("hex").slice(0, 10);
}

function collectCells(machine, states) {
  const out = new Set();
  for (const s of states) {
    const meta = machine.config.states?.[s]?.meta;
    const refs = meta?.spec_refs ?? meta?.cells;
    if (refs) for (const c of refs) out.add(c);
  }
  return Array.from(out);
}
