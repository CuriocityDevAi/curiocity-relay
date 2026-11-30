// 설계심 · 코어 · 정답표 내보내기 (제품 무관).
//
// 경로 하나(+ 선택적으로 Kyu 가 승인한 자유 기록) 를 받아 Playwright 대본 · CI ·
// 리허설이 공통으로 읽는 **단계별 기대값 목록** 을 만든다. 승인 기록이 있으면
// 그 입력값·화면 값도 같이 끼워 넣는다(없으면 모델의 meta.expect 만).
//
// 반환 모양:
//   [{
//     n, app, action: { selector, value } | null,
//     expect: {
//       ...(그 state 의 meta.expect 전부 그대로 복사),
//       values: { ...approvedRecord values if present... }
//     },
//     cells: [...],
//     pending?: true   // status === '추가 확인 필요' 또는 n >= changeAtStep 일 때
//   }, ...]
// 어떤 필드가 들어 있는지는 어댑터의 모델이 정한다.
//
// n 은 1-based. app 은 기록에 있으면 그 값, 없으면 'unknown'.
//
// 경로 상태(M0-1130-U · CONTRACT-v2.1 §C):
//   - '확인됨'       → 모든 step 확정 (pending 미부착)
//   - '추가 확인 필요' → 모든 step 에 pending:true (CI 가 실패로 세지 않음)
//   - changeAtStep 가 주어지면 그 n 이후만 pending:true
//   - '미확인' · '걸어 봄' · '폐기' → 보류(기본 미부착).

import { createActor } from "xstate";

/**
 * @param {object} args
 * @param {{ id:string, events:string[], states:string[], cells?:string[] }} args.path
 * @param {import('xstate').AnyStateMachine} args.machine
 * @param {{ version:number, id:string, steps: Array<{ app?, selector?, testid?, name?, value?, screen?, viewport?, modelEvents?, modelState?, values?, serverState? }> }} [args.approved]
 * @param {'미확인'|'걸어 봄'|'확인됨'|'추가 확인 필요'|'폐기'} [args.status]
 *   경로 상태 (CONTRACT-v2.1 §C). '추가 확인 필요' 면 모든 step 에 pending:true.
 * @param {number|null} [args.changeAtStep]
 *   변경 지점 state 인덱스. status==='추가 확인 필요' 이면서 값이 있으면 그
 *   n(1-based) 이후 step 만 pending:true. 음수·0 은 전부 pending.
 * @returns {Array<object>}
 */
export function buildExpectTable({ path, machine, approved, status, changeAtStep } = {}) {
  if (!path || !Array.isArray(path.events) || !Array.isArray(path.states))
    throw new Error("path(events·states) 필요");
  if (!machine) throw new Error("machine 필요");

  // 경로의 각 이벤트 뒤 state 들로 기대값 테이블을 만든다.
  // path.states.length === path.events.length + 1 (초기 state 포함).
  // 단계 n 은 '이벤트 n 을 보낸 뒤의 state 의 meta.expect' 를 기대값으로.
  const steps = [];
  const approvedSteps = approved?.steps || [];

  // 승인 기록이 있으면 trace 를 처음부터 재생하면서 서버 상태·values 를 모은다.
  // 없으면 pure model.
  const actor = createActor(machine);
  actor.start();

  for (let i = 0; i < path.events.length; i++) {
    const evType = path.events[i];
    actor.send({ type: evType });
    const snap = actor.getSnapshot();
    const stateName = stateValueToString(snap.value);
    const meta = machine.config.states?.[stateName]?.meta ?? {};
    const expect = meta.expect ?? {};

    // 승인 기록 매칭: 기록의 각 step.modelEvents 에 이 이벤트가 포함된 step 찾음.
    const recordedStep = findRecordedStep(approvedSteps, i);

    const values = buildValuesFromRecord(recordedStep);

    const step = {
      n: i + 1,
      app: recordedStep?.app ?? "unknown",
      action: buildAction(recordedStep),
      expect: {
        ...expect,
        values,
      },
      cells: meta.cells ?? [],
      event: evType,
      state: stateName,
    };
    if (isPendingAt(status, changeAtStep, i + 1)) step.pending = true;
    steps.push(step);
  }

  actor.stop();
  return steps;
}

function isPendingAt(status, changeAtStep, n) {
  if (status !== "추가 확인 필요") return false;
  if (changeAtStep == null) return true; // 전부 보류
  // changeAtStep 는 state 인덱스 (0 = 초기 상태 변경 · 1 = 첫 이벤트 뒤 상태 변경).
  // state n 에 도달한 step 번호 = n (1-based). 초기 상태 변경이면 전부 pending.
  if (changeAtStep <= 0) return true;
  return n >= changeAtStep;
}

function stateValueToString(v) {
  if (typeof v === "string") return v;
  if (v && typeof v === "object") return Object.keys(v).join(".");
  return String(v);
}

// 승인 기록 step 에서 이벤트가 포함된 step 하나를 찾는다. 모델 이벤트 열의
// i 번째 이벤트가 몇 번째 기록 step 에 속하는지 평탄화해 매칭.
function findRecordedStep(approvedSteps, eventIndex) {
  let acc = 0;
  for (const s of approvedSteps) {
    const me = s.modelEvents || [];
    if (me.length === 0) continue;
    if (eventIndex < acc + me.length) return s;
    acc += me.length;
  }
  return null;
}

function buildAction(step) {
  if (!step) return null;
  const selector = step.selector || step.testid || null;
  const value = step.value ?? null;
  if (!selector && value == null) return null;
  return { selector, value };
}

function buildValuesFromRecord(step) {
  if (!step) return {};
  const out = {};
  if (step.values && typeof step.values === "object") Object.assign(out, step.values);
  if (step.serverState && typeof step.serverState === "object")
    out.__serverState = step.serverState;
  if (step.viewport) out.__viewport = step.viewport;
  return out;
}

export default buildExpectTable;
