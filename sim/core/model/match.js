// 설계심 · 코어 · matchTrace (제품 무관).
//
// 호출: matchTrace(trace, paths, { machine, EVENT_NAMES })
//   - trace.steps[i].modelEvents: string[] — 가짜 서버가 emit 한 이벤트 열
//   - paths: enumeratePaths() 의 paths 배열 (각 { id, events, ... })
//
// 반환: 각 경로별 coveredUpTo · complete. trace 에 모델 모르는 이벤트가 있거나
// 전이 안 되는 이벤트가 있으면 { unexpected: {step, event, state} } 한 번.

import { createActor } from "xstate";

/**
 * @param {{ steps: Array<{ modelEvents?: string[] }> }} trace
 * @param {Array<{ id: string, events: string[] }>} paths
 * @param {{ machine: import('xstate').AnyStateMachine, EVENT_NAMES: string[] }} ctx
 */
export function matchTrace(trace, paths, ctx) {
  if (!trace || !Array.isArray(trace.steps))
    throw new Error("trace.steps 필요");
  if (!Array.isArray(paths)) throw new Error("paths 배열 필요");
  if (!ctx || !ctx.machine || !Array.isArray(ctx.EVENT_NAMES))
    throw new Error("ctx.machine · ctx.EVENT_NAMES 필요");

  const { machine, EVENT_NAMES } = ctx;
  const KNOWN = new Set(EVENT_NAMES);

  const traceEvents = [];
  for (let i = 0; i < trace.steps.length; i++) {
    const me = trace.steps[i].modelEvents || [];
    for (const e of me) traceEvents.push({ step: i, event: e });
  }

  const actor = createActor(machine);
  actor.start();
  const result = [];
  for (const { step, event } of traceEvents) {
    if (!KNOWN.has(event)) {
      const snap = actor.getSnapshot();
      result.push({
        unexpected: {
          step,
          event,
          state: stateValueToString(snap.value),
        },
      });
      break;
    }
    const before = actor.getSnapshot().value;
    actor.send({ type: event });
    const after = actor.getSnapshot().value;
    if (stateValueToString(before) === stateValueToString(after)) {
      const stateCfg = machine.config.states?.[stateValueToString(before)];
      const explicitSelf =
        stateCfg?.on?.[event] === stateValueToString(before);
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
    result.push({ pathId: p.id, coveredUpTo, complete });
  }

  return result;
}

function stateValueToString(v) {
  if (typeof v === "string") return v;
  if (v && typeof v === "object") return Object.keys(v).join(".");
  return String(v);
}

export default matchTrace;
