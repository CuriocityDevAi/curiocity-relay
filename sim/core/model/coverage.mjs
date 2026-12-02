// sim/core/model/coverage.mjs — V-1 (M3-1202-D)
// 지도 노드 단위 밟음/안 밟음 계산기.
// V-2 (색 4단계 · 안 가본 길) 가 재사용할 공용 모듈.
// A4 — 코어는 앱 이름을 모른다. boxes/steps 만 받아 계산한다.

// boxes: [{ index, cellId?, head, kind, stepsForCell? }]
// steps: 실행 트레이스 (state.steps)
// mapMode: 'step' | 'screen'
// 반환: [{ index, walkedSteps: number[], walked: boolean }]
export function computeNodeCoverage(boxes, steps, mapMode = 'step') {
  const stepsArr = Array.isArray(steps) ? steps : [];
  const boxesArr = Array.isArray(boxes) ? boxes : [];
  if (mapMode === 'screen') {
    // screen 모드: boxes[i].steps 가 이미 그 박스에 속한 step 목록.
    return boxesArr.map((b, i) => {
      const walkedSteps = Array.isArray(b.steps) ? b.steps.map((s) => s.n) : [];
      return { index: i, walkedSteps, walked: walkedSteps.length > 0 };
    });
  }
  // step 모드: cells 길이 기준. step n → cell n-1 매핑 (셸 app.js 와 동일 규약).
  return boxesArr.map((b, i) => {
    const direct = Array.isArray(b.stepsForCell) ? b.stepsForCell.slice() : null;
    if (direct && direct.length > 0) {
      return { index: i, walkedSteps: direct, walked: true };
    }
    const walkedSteps = [];
    for (let n = 0; n < stepsArr.length; n++) {
      if (n === i) walkedSteps.push(n + 1);
    }
    return { index: i, walkedSteps, walked: walkedSteps.length > 0 };
  });
}

// 안 가본 길 뱃지 등에 쓰는 요약.
// 반환: { walkedN, totalN, unwalkedIndexes }
export function summarizeCoverage(coverage) {
  const totalN = coverage.length;
  let walkedN = 0;
  const unwalkedIndexes = [];
  for (const c of coverage) {
    if (c.walked) walkedN++;
    else unwalkedIndexes.push(c.index);
  }
  return { walkedN, totalN, unwalkedIndexes };
}
