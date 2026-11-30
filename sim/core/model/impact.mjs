// 설계심 · 코어 · 영향 분석 + 계보 (제품 무관).
//
// 역할: 옛/새 경로 지도 · diff · 각 옛 경로의 상태(미확인·걸어 봄·확인됨·추가
// 확인 필요) 를 받아 어느 경로가 "다시 봐야 하는지" 와 몇 단계부터 다시 보면
// 되는지, 새 경로가 어느 옛 경로에서 갈라졌는지를 계산한다.
//
// 입력:
//   oldPaths   = [{id, events, states, cells, ...}]
//   newPaths   = 같은 형식
//   diff       = diffModels(oldMachine, newMachine) 결과
//   pathStatus = { [pathId]: '미확인'|'걸어 봄'|'확인됨'|'추가 확인 필요' }
//
// 출력:
//   {
//     impacts: [
//       { pathId, from, to, changeAtStep, reason }
//       // from = pathStatus[pathId] (없으면 '미확인')
//       // to   = '추가 확인 필요' | '그대로' | '폐기'
//       // changeAtStep = 0-based 변경 지점 state 인덱스 (0 = 초기 상태 변경 ·
//       //   path.events 의 i 번 이벤트 뒤에 도달한 states[i+1] 이 바뀌면 i+1).
//       //   '그대로' 는 null · '폐기' 는 마지막으로 유지 가능한 index.
//     ],
//     derived: {
//       [newPathId]: { pathId, sharedPrefixSteps } | null
//       // 새 경로가 옛 경로와 앞부분 이벤트 열이 같은 가장 긴 매치.
//     }
//   }
//
// 분류 규칙:
//   - 옛 경로의 id 가 새 경로 지도에 존재 → 경로 자체는 살아있음 → '그대로' 또는
//     '추가 확인 필요' (changeAtStep 가 있으면).
//   - 옛 경로의 id 가 없음 → '폐기'. changeAtStep = 처음으로 갈라지는 지점.
//   - from = '확인됨' 인 경로만 '추가 확인 필요' 로 전이시킬 의미가 있지만, 분석
//     목적상 모든 경로에 영향 결과를 기록한다. 호출자가 '확인됨' 만 보도록 필터.

export function impact(oldPaths, newPaths, diff, pathStatus = {}) {
  if (!Array.isArray(oldPaths)) throw new Error("oldPaths 배열 필요");
  if (!Array.isArray(newPaths)) throw new Error("newPaths 배열 필요");
  if (!diff) throw new Error("diff 필요");

  const newPathById = new Map(newPaths.map((p) => [p.id, p]));
  const newPathByEvents = new Map(newPaths.map((p) => [p.events.join("|"), p]));
  const oldPathByEvents = new Map(oldPaths.map((p) => [p.events.join("|"), p]));

  const changedStateSet = new Set([
    ...(diff.changedStates ?? []),
    ...(diff.changedCells ?? []),
  ]);
  const removedStateSet = new Set(diff.removedStates ?? []);
  const changedTransitionKeys = new Set(
    (diff.changedTransitions ?? []).map((t) => `${t.from}|${t.event}`),
  );

  const impacts = [];
  for (const p of oldPaths) {
    const from = pathStatus[p.id] ?? "미확인";
    const alive = newPathById.has(p.id);
    const changeAtStep = firstChangeIndex(p, {
      changedStateSet,
      removedStateSet,
      changedTransitionKeys,
    });

    if (!alive) {
      const prefixLen = longestCompatiblePrefix(p, oldPathByEvents, newPathByEvents);
      impacts.push({
        pathId: p.id,
        from,
        to: "폐기",
        changeAtStep: changeAtStep ?? prefixLen,
        reason: "이벤트 열이 새 모델에 존재하지 않음",
      });
      continue;
    }
    if (changeAtStep == null) {
      impacts.push({
        pathId: p.id,
        from,
        to: "그대로",
        changeAtStep: null,
        reason: "경로 위에 변경 없음",
      });
      continue;
    }
    impacts.push({
      pathId: p.id,
      from,
      to: "추가 확인 필요",
      changeAtStep,
      reason: explainReason(p, changeAtStep, {
        changedStateSet,
        changedTransitionKeys,
      }),
    });
  }

  const derived = {};
  for (const np of newPaths) {
    if (oldPathByEvents.has(np.events.join("|"))) {
      derived[np.id] = null; // 그대로 또는 영향받은 기존 id
      continue;
    }
    derived[np.id] = longestSharedWithOld(np, oldPaths);
  }

  return { impacts, derived };
}

// path.states 길이 = path.events 길이 + 1. states[i] 는 events[i-1] 을 보낸 뒤
// 도달한 state. 이 함수는 가장 먼저 "다시 봐야 하는" index 를 돌려준다.
function firstChangeIndex(path, { changedStateSet, removedStateSet, changedTransitionKeys }) {
  const states = path.states ?? [];
  const events = path.events ?? [];
  // 초기 state (index 0) 가 바뀌면 changeAtStep = 0.
  if (states.length > 0) {
    const s0 = states[0];
    if (changedStateSet.has(s0) || removedStateSet.has(s0)) return 0;
  }
  for (let i = 0; i < events.length; i++) {
    const from = states[i];
    const event = events[i];
    const to = states[i + 1];
    if (changedTransitionKeys.has(`${from}|${event}`)) return i + 1;
    if (removedStateSet.has(to)) return i + 1;
    if (changedStateSet.has(to)) return i + 1;
  }
  return null;
}

function explainReason(path, idx, { changedStateSet, changedTransitionKeys }) {
  const states = path.states ?? [];
  const events = path.events ?? [];
  if (idx === 0) return `초기 상태 ${states[0]} 의 meta/cells 가 바뀜`;
  const from = states[idx - 1];
  const event = events[idx - 1];
  const to = states[idx];
  if (changedTransitionKeys.has(`${from}|${event}`))
    return `전이 ${from} --${event}--> ${to} 의 target 이 바뀜`;
  if (changedStateSet.has(to)) return `상태 ${to} 의 meta/cells 가 바뀜`;
  return `단계 ${idx} 지점에서 변경`;
}

// 폐기 경로의 "자동 재생 안전 구간" 을 구하는 보조 함수. 옛 경로의 앞부분이
// 새 모델에 그대로 남아있는 가장 긴 접두사 길이.
function longestCompatiblePrefix(oldPath, oldPathByEvents, newPathByEvents) {
  const events = oldPath.events ?? [];
  let best = 0;
  // 접두사 길이 k=events.length..0 순으로 찾음(가장 긴 것 먼저).
  for (let k = events.length; k >= 0; k--) {
    const sig = events.slice(0, k).join("|");
    for (const [npSig] of newPathByEvents) {
      if (npSig === sig || npSig.startsWith(sig + "|") || (k === 0 && npSig.length > 0)) {
        return k;
      }
    }
  }
  return best;
}

function longestSharedWithOld(newPath, oldPaths) {
  const nEv = newPath.events ?? [];
  let bestId = null;
  let bestLen = 0;
  for (const op of oldPaths) {
    const oEv = op.events ?? [];
    let k = 0;
    while (k < nEv.length && k < oEv.length && nEv[k] === oEv[k]) k++;
    if (k > bestLen) {
      bestLen = k;
      bestId = op.id;
    }
  }
  if (bestId == null || bestLen === 0) return null;
  return { pathId: bestId, sharedPrefixSteps: bestLen };
}

export default impact;
