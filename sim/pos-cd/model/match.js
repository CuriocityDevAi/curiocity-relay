// matchTrace — 자유 기록 (CONTRACT §6) 을 paths.json 과 대조.
//
// 호출: matchTrace(trace, paths) → [{pathId, coveredUpTo, complete}]
//   - trace.steps[i].modelEvents: string[] (가짜 서버가 emit 한 이벤트 열)
//   - paths: enumeratePaths().paths (각 { id, events, ... })
//
// 반환: 각 경로별로 얼마나 커버됐는지. complete=true 면 그 경로 끝까지 일치.
// 어느 경로와도 안 맞으면 [] 가 아니라, 가장 멀리 간 경로들의 coveredUpTo 를 반환.
//
// trace 에 모델에 없는 이벤트가 있으면 { unexpected: {step, event, state} } 를
// 결과 객체에 넣어 반환 (설계서에 없는 경우 발견 — 자유 탐색의 핵심 목적).

import { posCdMachine, EVENT_NAMES } from "./pos-cd.machine.js";
import { createActor } from "xstate";

const KNOWN_EVENTS = new Set(EVENT_NAMES);

/**
 * @param {{ steps: Array<{ modelEvents?: string[] }> }} trace
 * @param {Array<{ id: string, events: string[] }>} paths
 * @returns {Array<{pathId: string, coveredUpTo: number, complete: boolean} | {unexpected:{step:number,event:string,state:string}}>}
 */
export function matchTrace(trace, paths) {
  if (!trace || !Array.isArray(trace.steps))
    throw new Error("trace.steps 필요");
  if (!Array.isArray(paths)) throw new Error("paths 배열 필요");

  // 기록을 하나의 이벤트 열로 평탄화.
  const traceEvents = [];
  for (let i = 0; i < trace.steps.length; i++) {
    const me = trace.steps[i].modelEvents || [];
    for (const e of me) traceEvents.push({ step: i, event: e });
  }

  // 1) 상태 기계로 실제 전이를 시도 → 모르는 이벤트 발견 시 즉시 unexpected.
  const actor = createActor(posCdMachine);
  actor.start();
  const result = [];
  for (const { step, event } of traceEvents) {
    if (!KNOWN_EVENTS.has(event)) {
      const snap = actor.getSnapshot();
      result.push({
        unexpected: {
          step,
          event,
          state: stateValueToString(snap.value),
        },
      });
      // 계속 진행 (다른 이벤트도 보고). 하지만 전이는 멈춤 → break.
      break;
    }
    const before = actor.getSnapshot().value;
    actor.send({ type: event });
    const after = actor.getSnapshot().value;
    // 같은 상태로 떨어지는 경우 = 전이 없음 = 설계서상 그 이벤트가 그 상태에서
    // 정의되지 않은 경우 → unexpected.
    if (stateValueToString(before) === stateValueToString(after)) {
      // 단 self-loop 이벤트 (예: TICK_20S_IDLE, PHONE_TYPED on partial) 는 일부
      // 상태에서 명시적으로 self-transition 이 있으므로 '설계서에 있는' 걸로 간주.
      const stateCfg = posCdMachine.config.states?.[stateValueToString(before)];
      const explicitSelf = stateCfg?.on?.[event] === stateValueToString(before);
      if (!explicitSelf) {
        result.push({
          unexpected: {
            step,
            event,
            state: stateValueToString(before),
          },
        });
        break;
      }
    }
  }
  actor.stop();

  // 2) 각 경로별로 trace 이벤트 접두와의 일치 길이 계산.
  const flatTrace = traceEvents.map((t) => t.event);
  for (const p of paths) {
    let i = 0;
    while (
      i < p.events.length &&
      i < flatTrace.length &&
      p.events[i] === flatTrace[i]
    ) {
      i++;
    }
    const coveredUpTo = i;
    const complete =
      i === p.events.length && flatTrace.length === p.events.length;
    result.push({
      pathId: p.id,
      coveredUpTo,
      complete,
    });
  }

  return result;
}

function stateValueToString(v) {
  if (typeof v === "string") return v;
  if (v && typeof v === "object") return Object.keys(v).join(".");
  return String(v);
}

export default matchTrace;
