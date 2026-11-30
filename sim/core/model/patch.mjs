// 설계심 · 코어 · 모델 패치 (제품 무관).
//
// 역할: 오케가 "제안"을 만들 때 쓰는 **모델 변형 op 묶음** 을 받아, 원본
// machineConfig 를 복제·변형해 새 config 를 돌려준다. 원본은 건드리지 않는다.
//
// 지원 op (모두 평문 JSON · 사람이 읽을 수 있음):
//   - { op:'setExpect', state, expect:{...} }
//       대상 state 의 meta.expect 를 얕게 병합한다. 전달한 키만 덮어씀.
//   - { op:'insertState', after:{state, event}, state:{id, meta:{expect, cells, newScreen:true}}, event }
//       기존 전이 after.state --after.event--> T 를 다음과 같이 쪼갠다:
//         after.state --after.event--> state.id
//         state.id    --event--------> T (원래 target 그대로)
//       state.meta.newScreen:true 는 summary 에서 "새 화면" 으로 분류.
//   - { op:'removeState', state }
//       대상 state 와 그 state 를 target 으로 하는 모든 전이를 지운다.
//       초기 상태는 삭제 불가(그러면 어떤 경로도 성립 안 함).
//   - { op:'addTransition', from, event, to }
//       새 전이 등록. 이미 같은 (from,event) 전이가 있으면 오류
//       (덮어쓰려면 먼저 removeTransition).
//   - { op:'removeTransition', from, event }
//       전이 삭제.
//   - { op:'setMeta', state, key, value }
//       meta 의 임의 키를 세팅 (cells · newScreen 등).
//
// 오류: 어느 op (index · 요약) 가 왜 실패했는지 메시지에 담는다.
// 전체 패치는 **원자적** 이지 않다 — 중간에 실패하면 그 시점의 변형본과 함께
// 오류를 던진다 (호출자가 트랜잭션을 다루는 건 상위 proposal.mjs 가 한다).
//
// 반환: 새 config (xstate `.config` 모양). xstate 기계 자체는 호출자가
//   setup().createMachine(cfg) 로 다시 짓는다 (proposal.mjs 참조).

export const SUPPORTED_OPS = Object.freeze([
  "setExpect",
  "insertState",
  "removeState",
  "addTransition",
  "removeTransition",
  "setMeta",
]);

/**
 * @param {object} machineConfig xstate `.config` 모양 ({ id, initial, states, ... })
 * @param {Array<object>} patch op 목록
 * @returns {object} 새 machineConfig
 */
export function applyPatch(machineConfig, patch) {
  if (!machineConfig || typeof machineConfig !== "object")
    throw new Error("applyPatch: machineConfig 필요");
  if (!Array.isArray(patch))
    throw new Error("applyPatch: patch 는 op 배열이어야 함");

  const cfg = structuredClone(machineConfig);
  cfg.states = cfg.states || {};

  for (let i = 0; i < patch.length; i++) {
    const op = patch[i];
    try {
      applyOp(cfg, op);
    } catch (e) {
      const summary = describeOp(op);
      const msg = e && e.message ? e.message : String(e);
      const err = new Error(`patch op #${i + 1} (${summary}) 실패: ${msg}`);
      err.opIndex = i;
      err.op = op;
      throw err;
    }
  }
  return cfg;
}

function applyOp(cfg, op) {
  if (!op || typeof op !== "object") throw new Error("op 가 객체가 아님");
  if (!op.op) throw new Error("op.op 필드 없음");
  if (!SUPPORTED_OPS.includes(op.op))
    throw new Error(`알 수 없는 op 종류: ${op.op}`);

  switch (op.op) {
    case "setExpect":
      return opSetExpect(cfg, op);
    case "insertState":
      return opInsertState(cfg, op);
    case "removeState":
      return opRemoveState(cfg, op);
    case "addTransition":
      return opAddTransition(cfg, op);
    case "removeTransition":
      return opRemoveTransition(cfg, op);
    case "setMeta":
      return opSetMeta(cfg, op);
  }
}

function opSetExpect(cfg, op) {
  if (!op.state) throw new Error("state 필드 필요");
  if (!op.expect || typeof op.expect !== "object")
    throw new Error("expect 객체 필요");
  const s = cfg.states[op.state];
  if (!s) throw new Error(`없는 상태: ${op.state}`);
  s.meta = s.meta || {};
  s.meta.expect = { ...(s.meta.expect || {}), ...op.expect };
}

function opSetMeta(cfg, op) {
  if (!op.state) throw new Error("state 필드 필요");
  if (!op.key) throw new Error("key 필드 필요");
  const s = cfg.states[op.state];
  if (!s) throw new Error(`없는 상태: ${op.state}`);
  s.meta = s.meta || {};
  s.meta[op.key] = op.value;
}

function opInsertState(cfg, op) {
  const newState = op.state;
  if (!newState || !newState.id)
    throw new Error("state.id (새 상태 이름) 필요");
  if (!op.event) throw new Error("event (새 상태의 나가는 이벤트) 필요");
  if (!op.after || !op.after.state || !op.after.event)
    throw new Error("after.state · after.event (쪼갤 전이 지정) 필요");

  const fromNode = cfg.states[op.after.state];
  if (!fromNode) throw new Error(`after.state 없음: ${op.after.state}`);
  fromNode.on = fromNode.on || {};
  const origRaw = fromNode.on[op.after.event];
  const origTarget = normalizeTargetName(origRaw);
  if (origTarget == null)
    throw new Error(
      `after 전이 없음: ${op.after.state} --${op.after.event}--> (쪼갤 수 없음)`,
    );
  if (cfg.states[newState.id])
    throw new Error(`이미 있는 상태: ${newState.id}`);

  cfg.states[newState.id] = {
    meta: newState.meta ? structuredClone(newState.meta) : {},
    on: { [op.event]: origTarget },
  };
  fromNode.on[op.after.event] = newState.id;
}

function opRemoveState(cfg, op) {
  if (!op.state) throw new Error("state 필드 필요");
  if (!cfg.states[op.state]) throw new Error(`없는 상태: ${op.state}`);
  if (cfg.initial === op.state)
    throw new Error(`초기 상태는 삭제 불가: ${op.state}`);
  delete cfg.states[op.state];
  // 이 상태를 target 으로 하는 모든 전이 제거.
  for (const node of Object.values(cfg.states)) {
    const on = node && node.on;
    if (!on) continue;
    for (const [ev, raw] of Object.entries(on)) {
      if (normalizeTargetName(raw) === op.state) delete on[ev];
    }
  }
}

function opAddTransition(cfg, op) {
  if (!op.from) throw new Error("from 필드 필요");
  if (!op.event) throw new Error("event 필드 필요");
  if (!op.to) throw new Error("to 필드 필요");
  const s = cfg.states[op.from];
  if (!s) throw new Error(`from 없음: ${op.from}`);
  if (!cfg.states[op.to]) throw new Error(`to 없음: ${op.to}`);
  s.on = s.on || {};
  if (s.on[op.event] !== undefined)
    throw new Error(
      `이미 있는 전이: ${op.from} --${op.event}--> (먼저 removeTransition 하거나 insertState 사용)`,
    );
  s.on[op.event] = op.to;
}

function opRemoveTransition(cfg, op) {
  if (!op.from) throw new Error("from 필드 필요");
  if (!op.event) throw new Error("event 필드 필요");
  const s = cfg.states[op.from];
  if (!s) throw new Error(`from 없음: ${op.from}`);
  if (!s.on || s.on[op.event] === undefined)
    throw new Error(`없는 전이: ${op.from} --${op.event}-->`);
  delete s.on[op.event];
}

function describeOp(op) {
  if (!op || typeof op !== "object") return "(op 없음)";
  const kind = op.op || "?";
  switch (kind) {
    case "setExpect":
      return `setExpect ${op.state ?? "?"}`;
    case "setMeta":
      return `setMeta ${op.state ?? "?"}.${op.key ?? "?"}`;
    case "insertState":
      return `insertState ${op.state?.id ?? "?"} after ${op.after?.state ?? "?"} --${op.after?.event ?? "?"}-->`;
    case "removeState":
      return `removeState ${op.state ?? "?"}`;
    case "addTransition":
      return `addTransition ${op.from ?? "?"} --${op.event ?? "?"}--> ${op.to ?? "?"}`;
    case "removeTransition":
      return `removeTransition ${op.from ?? "?"} --${op.event ?? "?"}-->`;
    default:
      return kind;
  }
}

function normalizeTargetName(raw) {
  if (typeof raw === "string") return raw;
  if (
    raw &&
    typeof raw === "object" &&
    !Array.isArray(raw) &&
    typeof raw.target === "string"
  )
    return raw.target;
  // 배열·guard 등 복잡한 경우는 이름 추출 불가 → null.
  return null;
}

export default applyPatch;
