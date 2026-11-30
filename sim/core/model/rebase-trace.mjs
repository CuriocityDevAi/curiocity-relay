// 설계심 · 코어 · Kyu 확인 기록 리베이스 (제품 무관).
//
// 역할: 승인된 기록(CONTRACT §7) 을 새 모델/새 경로에 다시 맞춘다. changeAtStep
// 직전까지는 자동 재생용 그대로, 그 뒤는 'Kyu 확인 필요' 표시 · 새 단계가 끼면
// 빈 단계 삽입.
//
// 입력:
//   trace        = { version, id, app, seed, steps: [...] }  (CONTRACT §7)
//   oldPath      = { id, events, states, ... }               (기록이 걸어 온 옛 경로)
//   newPath      = { id, events, states, ... }               (리베이스 대상 새 경로)
//   changeAtStep = integer | null                           (impact() 가 돌려준 값)
//
// 트레이스 → 이벤트 평탄화: trace.steps[i].modelEvents 를 한 줄로 늘어뜨린 뒤,
// newPath.events 와 자리를 맞춘다. 공유 접두사(oldPath.events ∩ newPath.events)
// 와 changeAtStep 중 작은 값을 "안전 구간" 으로.
//
// 출력:
//   {
//     version: 1,
//     id: <trace.id>,
//     pathId: newPath.id,
//     app: trace.app,
//     seed: trace.seed,
//     changeAtStep,
//     safePrefix,   // 자동 재생 가능한 평탄 이벤트 개수
//     steps: [
//       // flat 1 event per step
//       { n, event, source: 'approved'|'inserted'|'post-change',
//         app?, kind?, selector?, testid?, name?, value?, screen?, viewport?,
//         modelState?, values?, serverState?, needsKyuCheck: boolean,
//         insertedByNewModel?: boolean, reason?: string }
//     ]
//   }

export function rebaseTrace({ trace, oldPath, newPath, changeAtStep } = {}) {
  if (!trace || !Array.isArray(trace.steps))
    throw new Error("trace.steps 필요");
  if (!oldPath || !Array.isArray(oldPath.events))
    throw new Error("oldPath.events 필요");
  if (!newPath || !Array.isArray(newPath.events))
    throw new Error("newPath.events 필요");

  const flatOld = flattenTrace(trace);
  const commonPrefix = sharedPrefix(oldPath.events, newPath.events);
  const effective =
    typeof changeAtStep === "number"
      ? Math.min(changeAtStep, commonPrefix)
      : commonPrefix;
  const safePrefix = Math.max(0, effective);

  // 새 경로 이벤트 i 가 옛 이벤트 열 어디에 대응하는지 찾는다.
  // 공유 접두사 이후는 대응이 없다(삽입된 새 단계 또는 Kyu 재확인 구간).
  const steps = [];
  for (let i = 0; i < newPath.events.length; i++) {
    const event = newPath.events[i];
    const inPrefix = i < safePrefix;
    const stillMatches = i < commonPrefix && oldPath.events[i] === event;

    if (inPrefix && stillMatches) {
      const old = flatOld[i] ?? {};
      steps.push({
        n: i + 1,
        event,
        source: "approved",
        app: old.app ?? null,
        kind: old.kind ?? null,
        selector: old.selector ?? null,
        testid: old.testid ?? null,
        name: old.name ?? null,
        value: old.value ?? null,
        screen: old.screen ?? null,
        viewport: old.viewport ?? null,
        modelState: old.modelState ?? null,
        values: old.values ?? null,
        serverState: old.serverState ?? null,
        needsKyuCheck: false,
      });
      continue;
    }

    // 새 모델에서만 등장하는 이벤트인지 판정.
    const inserted = i >= commonPrefix && !oldPath.events.includes(event);
    steps.push({
      n: i + 1,
      event,
      source: inserted ? "inserted" : "post-change",
      app: null,
      kind: null,
      selector: null,
      testid: null,
      name: null,
      value: null,
      screen: null,
      viewport: null,
      modelState: null,
      values: null,
      serverState: null,
      needsKyuCheck: true,
      insertedByNewModel: inserted || undefined,
      reason: inserted ? "새 단계가 끼어 빈 단계로 삽입됨" : "변경 지점 이후 Kyu 재확인 필요",
    });
  }

  return {
    version: 1,
    id: trace.id ?? null,
    pathId: newPath.id,
    app: trace.app ?? null,
    seed: trace.seed ?? null,
    changeAtStep: changeAtStep ?? null,
    safePrefix,
    steps,
  };
}

// 기록을 이벤트 단위로 평탄화: 각 step.modelEvents 를 펼치되, step 의 다른 필드
// (app · selector · value 등) 는 그 그룹의 첫 번째 이벤트에 붙인다. 뒤에 붙는
// 추가 이벤트는 같은 step 의 공유 필드를 상속 안 함(실제 사용자 동작은 하나이므로).
function flattenTrace(trace) {
  const out = [];
  for (const s of trace.steps) {
    const me = s.modelEvents || [];
    if (me.length === 0) continue;
    out.push({
      app: s.app ?? null,
      kind: s.kind ?? null,
      selector: s.selector ?? null,
      testid: s.testid ?? null,
      name: s.name ?? null,
      value: s.value ?? null,
      screen: s.screen ?? null,
      viewport: s.viewport ?? null,
      modelState: s.modelState ?? null,
      values: s.values ?? null,
      serverState: s.serverState ?? null,
    });
    for (let i = 1; i < me.length; i++) {
      out.push({
        app: s.app ?? null,
        kind: null,
        selector: null,
        testid: null,
        name: null,
        value: null,
        screen: s.screen ?? null,
        viewport: s.viewport ?? null,
        modelState: null,
        values: null,
        serverState: null,
      });
    }
  }
  return out;
}

function sharedPrefix(a, b) {
  let k = 0;
  while (k < a.length && k < b.length && a[k] === b[k]) k++;
  return k;
}

export default rebaseTrace;
