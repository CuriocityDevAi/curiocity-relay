// 설계심 · 코어 · 제안 빌더 (제품 무관).
//
// 오케가 "제안 n" 을 만들 때 쓰는 엔트리 포인트. 패치 하나와 **참조 model**(기계
// + 경로 지도) 을 받아, 패치 적용된 새 기계 · 새 경로 지도 · 경로별 정답표 ·
// 영향(=기존 경로가 '추가 확인 필요' 로 가야 하는지) · 사람이 읽는 summary 를
// 돌려준다.
//
// 제안 쌓기(v1 → v2 → v3): 호출자가 `baseMachine` 과 `basePaths` 를 갈아끼운다.
//   - **원본 기준 패치**: baseMachine = 리포의 지금 코드 머신, basePaths = 지금
//     코드로 돌린 paths.json.
//   - **앞 제안 위에 쌓기**: baseMachine = 바로 앞 제안의 machine, basePaths = 바로
//     앞 제안의 paths. (이 함수가 반환한 { machine, paths } 를 그대로 다시 넣으면 됨.)
//   → 한 함수가 두 경우를 다 처리 (분기 없음).
//
// 입력:
//   baseMachine  = xstate machine 인스턴스 (상태 머신)
//   basePaths    = 그 머신에서 enumeratePaths 한 결과의 paths 배열
//   pathStatus   = { [pathId]: '확인됨'|'미확인'|'걸어 봄'|'추가 확인 필요'|'폐기' }
//                   (영향 계산용. 없으면 전부 '미확인').
//   patch        = patch.mjs 의 op 배열
//   overlays     = 코어는 기계 구조만 알고 어댑터 특화(EVENT_NAMES · terminalStates ·
//                   titleOf · stepTitleOf · kindOf) 는 어댑터가 넘긴다.
//                   필수: EVENT_NAMES · terminalStates. 선택: titleOf · stepTitleOf · kindOf · featuredCount.
//
// 출력:
//   { machine, paths, expect, impact, summary, diff, patchApplied }
//   - machine     = 패치 적용된 xstate 머신
//   - paths       = 새 기계의 enumeratePaths 결과 paths
//   - expect      = { [pathId]: buildExpectTable(...) }  (approved 미사용 · 모델 meta 기반)
//   - impact      = { impacts, derived }  (impact.mjs 결과 그대로)
//   - summary     = string[] (한국어 바뀐 점 목록 · 단계·대상·전→후)
//   - diff        = diffModels(old,new) 결과 (호출자 재사용용)
//   - patchApplied= 입력 patch 를 그대로 복사해 반환 (오케 저장용)

import { setup } from "xstate";
import { applyPatch } from "./patch.mjs";
import { enumeratePaths } from "./paths.mjs";
import { diffModels } from "./diff.mjs";
import { impact as computeImpact } from "./impact.mjs";
import { buildExpectTable } from "./expect.mjs";

/**
 * @param {object} args
 * @param {import('xstate').AnyStateMachine} args.baseMachine
 * @param {Array<object>} args.basePaths
 * @param {Record<string,string>} [args.pathStatus]
 * @param {Array<object>} args.patch
 * @param {{
 *   EVENT_NAMES: string[],
 *   terminalStates: string[],
 *   titleOf?: Function,
 *   stepTitleOf?: Function,
 *   kindOf?: Function,
 *   featuredCount?: number,
 * }} args.overlays
 * @returns {object}
 */
export function buildProposal({
  baseMachine,
  basePaths,
  pathStatus = {},
  patch,
  overlays,
} = {}) {
  if (!baseMachine) throw new Error("buildProposal: baseMachine 필요");
  if (!Array.isArray(basePaths))
    throw new Error("buildProposal: basePaths (배열) 필요");
  if (!Array.isArray(patch))
    throw new Error("buildProposal: patch (op 배열) 필요");
  if (!overlays || !Array.isArray(overlays.EVENT_NAMES))
    throw new Error("buildProposal: overlays.EVENT_NAMES 필요");
  if (!Array.isArray(overlays.terminalStates))
    throw new Error("buildProposal: overlays.terminalStates 필요");

  // 1) 패치 적용 → 새 config → 새 machine.
  const newConfig = applyPatch(baseMachine.config, patch);
  const machine = setup({
    types: { events: {}, context: {} },
  }).createMachine(newConfig);

  // 2) 경로 지도.
  const pathsResult = enumeratePaths({
    machine,
    EVENT_NAMES: overlays.EVENT_NAMES,
    terminalStates: overlays.terminalStates,
    titleOf: overlays.titleOf,
    stepTitleOf: overlays.stepTitleOf,
    kindOf: overlays.kindOf,
    ...(overlays.featuredCount != null
      ? { featuredCount: overlays.featuredCount }
      : {}),
  });
  const paths = pathsResult.paths;

  // 3) diff · impact. basePaths(옛) 와 paths(새) 를 비교.
  const diff = diffModels(baseMachine, machine);
  const { impacts, derived } = computeImpact(
    basePaths,
    paths,
    diff,
    pathStatus,
  );

  // 4) 경로별 정답표 (approved 기록 없음 · 모델 meta 만으로).
  //    changeAtStep · 영향 후 status 는 영향 분석에서 받은 값을 사용 (옛 경로 id 가
  //    그대로 살아있는 경우에만 매칭). 영향이 '추가 확인 필요' 로 전이된 경로는
  //    pending 플래그가 붙도록 그 값을 status 로 그대로 쓴다.
  const impactByPathId = new Map(impacts.map((i) => [i.pathId, i]));

  const expect = {};
  for (const p of paths) {
    const imp = impactByPathId.get(p.id);
    const status =
      imp && imp.to === "추가 확인 필요"
        ? "추가 확인 필요"
        : (pathStatus[p.id] ?? "미확인");
    const changeAtStep = imp?.changeAtStep ?? null;
    try {
      expect[p.id] = buildExpectTable({
        path: p,
        machine,
        status,
        changeAtStep,
      });
    } catch (_e) {
      expect[p.id] = null;
    }
  }

  // 5) 사람이 읽는 summary (단계·대상·전→후).
  const summary = summarizeDiff(diff, baseMachine, machine);

  return {
    machine,
    paths,
    pathsMeta: {
      truncated: pathsResult.truncated,
      totalBeforeLimit: pathsResult.totalBeforeLimit,
      count: paths.length,
    },
    expect,
    impact: { impacts, derived },
    summary,
    diff,
    patchApplied: structuredClone(patch),
  };
}

function summarizeDiff(diff, oldMachine, newMachine) {
  const lines = [];
  const oldStates = oldMachine.config?.states ?? {};
  const newStates = newMachine.config?.states ?? {};

  for (const s of diff.addedStates) {
    const meta = newStates[s]?.meta ?? {};
    const label = meta.newScreen ? "새 화면 추가" : "새 단계 추가";
    const cd = meta.expect?.cd_shows ? ` · ${meta.expect.cd_shows}` : "";
    lines.push(`${label}: ${s}${cd}`);
  }

  for (const s of diff.removedStates) {
    const meta = oldStates[s]?.meta ?? {};
    const cd = meta.expect?.cd_shows ? ` · ${meta.expect.cd_shows}` : "";
    lines.push(`단계 삭제: ${s}${cd}`);
  }

  for (const s of diff.changedStates) {
    const o = oldStates[s]?.meta?.expect ?? {};
    const n = newStates[s]?.meta?.expect ?? {};
    const keys = new Set([...Object.keys(o), ...Object.keys(n)]);
    const parts = [];
    for (const k of keys) {
      if (jsonEq(o[k], n[k])) continue;
      parts.push(`${k}: ${fmt(o[k])} → ${fmt(n[k])}`);
    }
    lines.push(`기대값 변경 (${s}): ${parts.join(" · ") || "(?)"}`);
  }

  for (const s of diff.changedCells ?? []) {
    if (diff.changedStates?.includes(s)) continue;
    const o = oldStates[s]?.meta?.cells ?? [];
    const n = newStates[s]?.meta?.cells ?? [];
    lines.push(`cells 변경 (${s}): [${o.join(",")}] → [${n.join(",")}]`);
  }

  for (const t of diff.addedTransitions ?? []) {
    lines.push(`전이 추가: ${t.from} --${t.event}--> ${t.to}`);
  }
  for (const t of diff.removedTransitions ?? []) {
    lines.push(`전이 삭제: ${t.from} --${t.event}--> ${t.to}`);
  }
  for (const t of diff.changedTransitions ?? []) {
    lines.push(
      `전이 변경: ${t.from} --${t.event}--> ${t.to} (이전 ${t.oldTo})`,
    );
  }

  return lines;
}

function jsonEq(a, b) {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return a === b;
  }
}

function fmt(v) {
  if (v === undefined) return "(없음)";
  if (typeof v === "string") return JSON.stringify(v);
  try {
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
}

export default buildProposal;
