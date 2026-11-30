// 제안 P-1130-1718-v1 검증.
//
// Kyu 2026-11-30 17:18·17:30·17:40 확정 요구 R-A~R-E 를 코어의 buildProposal 에
// 적용해 설계심 shell(M0-1130-AA) 이 읽을 제안 JSON 이 되는지 확인.
//
//   - 패치 ops 는 proposals/_patches/P-1130-1718-v1.patch.json 에 들어있고
//     (cli.mjs 입력과 동일 모양) 여기서는 다시 buildProposal 을 직접 호출해
//     결과물의 모양을 검증한다.
//   - 저장된 proposals/P-1130-1718-v1.json 도 같이 schema 체크.
//   - machine.js 는 손대지 않음 (승인 전).
//
// 성능: buildProposal 호출은 각 ~60s (enumeratePaths · MEROS 모든 이벤트). 그래서
// 모듈 로드 시 **한 번만** 두 가지 변형(status 없음 · 전부 '확인됨')을 계산해 두고
// 테스트는 메모이즈된 결과를 가지고 판정한다.

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildProposal } from "../../../../core/model/proposal.mjs";
import { enumeratePaths } from "../paths.mjs";
import {
  posCdMachine,
  EVENT_NAMES,
  terminalStates,
  titleOf,
  stepTitleOf,
  kindOf,
} from "../machine.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ADAPTER_DIR = resolve(__dirname, "..", "..");
const PATCH_PATH = resolve(
  ADAPTER_DIR,
  "proposals",
  "_patches",
  "P-1130-1718-v1.patch.json",
);
const PROPOSAL_PATH = resolve(
  ADAPTER_DIR,
  "proposals",
  "P-1130-1718-v1.json",
);

const patchFile = JSON.parse(readFileSync(PATCH_PATH, "utf8"));
const BASE = enumeratePaths();

const overlays = { EVENT_NAMES, terminalStates, titleOf, stepTitleOf, kindOf };

// 모듈 수준 1회 계산.
const P = buildProposal({
  baseMachine: posCdMachine,
  basePaths: BASE.paths,
  pathStatus: {},
  patch: patchFile.patch,
  overlays,
});
const PC = buildProposal({
  baseMachine: posCdMachine,
  basePaths: BASE.paths,
  pathStatus: Object.fromEntries(BASE.paths.map((x) => [x.id, "확인됨"])),
  patch: patchFile.patch,
  overlays,
});

describe("P-1130-1718-v1 · 패치 적용 (R-A~R-E)", () => {
  it("buildProposal 이 오류 없이 돈다 · summary · impact · paths 모두 존재", () => {
    expect(Array.isArray(P.summary)).toBe(true);
    expect(P.summary.length).toBeGreaterThan(0);
    expect(Array.isArray(P.paths)).toBe(true);
    expect(P.paths.length).toBe(BASE.paths.length);
    expect(P.pathsMeta.count).toBe(P.paths.length);
    expect(P.impact.impacts.length).toBeGreaterThan(0);
  });

  it("패치 ops 수가 입력 그대로 보존됨 (patchApplied)", () => {
    expect(P.patchApplied.length).toBe(patchFile.patch.length);
  });

  it("R-A · R-C2 · R-E — 기대값 변경이 summary 에 포함", () => {
    const joined = P.summary.join("\n");
    expect(joined).toMatch(/handover_inprog/);
    expect(joined).toMatch(/earned_finished/);
    expect(joined).toMatch(/Ask Phone/);
    expect(joined).toMatch(/감사합니다/);
    expect(joined).toMatch(/R-A/);
    expect(joined).toMatch(/R-E/);
  });

  it("R-B/C1 — TICK_20S_IDLE 가 reset_released / phone_skipped_inprog_tender 로 target 변경됨", () => {
    const empty = P.machine.config.states.phone_entering_empty_tender;
    const partial = P.machine.config.states.phone_entering_partial_tender;
    expect(empty.on.TICK_20S_IDLE).toBe("reset_released");
    expect(partial.on.TICK_20S_IDLE).toBe("phone_skipped_inprog_tender");
    const transitionLines = P.summary.filter((l) => /전이 변경/.test(l));
    expect(transitionLines.join("\n")).toMatch(/TICK_20S_IDLE/);
  });

  it("R-C — 모든 비초기 상태에 RESET_ICON_CLICKED → reset_released 전이 존재", () => {
    const nonInitialMustHaveReset = [
      "building_none",
      "tendering_cash_none",
      "tendering_card_none",
      "tendering_split_none",
      "tendering_qris_pre",
      "tendering_qris_qr",
      "phone_entering_empty_tender",
      "phone_entering_partial_tender",
      "phone_confirming_tender",
      "phone_first_visit_tender",
      "phone_confirmed_pending",
      "phone_skipped_inprog_tender",
      "phone_skipped_finished_tender",
      "paid_entering",
      "paid_entering_reenter",
      "paid_confirming_case2",
      "paid_firstvisit_case2",
      "paid_skipped_inprog",
      "paid_skipped_finished",
      "paid_entering_askagain",
      "handover_inprog",
      "phone_confirmed_paid_earned_inprog",
      "phone_earned_pre_bug",
      "earned_finished",
      "paid_case1_receipt_full",
      "paid_entering_case2",
      "paid_failed_confirmed",
      "paid_failed_none",
    ];
    for (const s of nonInitialMustHaveReset) {
      const node = P.machine.config.states[s];
      expect(node, `state ${s} 존재해야 함`).toBeDefined();
      expect(
        node.on?.RESET_ICON_CLICKED,
        `state ${s} 는 RESET_ICON_CLICKED → reset_released 필요`,
      ).toBe("reset_released");
    }
    // idle 은 초기 상태이므로 RESET 불필요.
    expect(P.machine.config.states.idle.on?.RESET_ICON_CLICKED).toBeUndefined();
  });

  it("R-E — earned_finished.cells 에 PAY-OCC-EARNED-HIDE-01 추가됨", () => {
    const cells = P.machine.config.states.earned_finished.meta.cells;
    expect(cells).toContain("PAY-OCC-EARNED-HIDE-01");
    expect(cells).toContain("PAY-OCC-EARN-5S-01");
  });

  it("R-A · PAY-OCC-HANDOVER-WAIT-01 — handover_inprog.cells 에 추가됨", () => {
    const cells = P.machine.config.states.handover_inprog.meta.cells;
    expect(cells).toContain("PAY-OCC-HANDOVER-WAIT-01");
    expect(cells).toContain("PAY-OCC-CHIP-HANDOVER-01");
    expect(cells).toContain("PAY-OCC-HANDOVER-PROG-01");
  });

  it("R-B · PAY-PHONE-IDLE-SKIP-01 — phone_entering 상태 cells 에 추가됨", () => {
    const emptyCells =
      P.machine.config.states.phone_entering_empty_tender.meta.cells;
    const partialCells =
      P.machine.config.states.phone_entering_partial_tender.meta.cells;
    expect(emptyCells).toContain("PAY-PHONE-IDLE-SKIP-01");
    expect(partialCells).toContain("PAY-PHONE-IDLE-SKIP-01");
  });

  it("영향 분석 — 변경 경로가 '추가 확인 필요' 또는 '폐기' 로 분류", () => {
    const buckets = {};
    for (const i of P.impact.impacts) {
      buckets[i.to] = (buckets[i.to] || 0) + 1;
    }
    expect(buckets["추가 확인 필요"]).toBeGreaterThan(0);
    expect(buckets["폐기"]).toBeGreaterThan(0);
  });

  it("pathStatus='확인됨' 시 '확인됨→추가 확인 필요' 전이 샘플 존재", () => {
    const needReview = PC.impact.impacts.filter(
      (i) => i.from === "확인됨" && i.to === "추가 확인 필요",
    );
    expect(needReview.length).toBeGreaterThan(0);
  });

  it("첫 경로 후보 — handover_inprog 를 거치는 '#N · Hand over' 경로가 featured 25 안에 포함", () => {
    const featured = P.paths.filter((pp) => pp.featured);
    const handoverFeatured = featured.filter(
      (pp) =>
        pp.states.includes("handover_inprog") &&
        pp.events.includes("HAND_OVER"),
    );
    expect(handoverFeatured.length).toBeGreaterThan(0);
    const topPriorities = handoverFeatured.map((pp) => pp.priority);
    expect(Math.min(...topPriorities)).toBeLessThanOrEqual(25);
  });

  it("경로별 정답표 (expect) — 영향 경로는 pending 플래그가 붙은 스텝을 가진다", () => {
    const needReview = PC.impact.impacts.filter(
      (i) => i.from === "확인됨" && i.to === "추가 확인 필요",
    );
    expect(needReview.length).toBeGreaterThan(0);
    const sample = needReview.find((i) => Array.isArray(PC.expect[i.pathId]));
    expect(
      sample,
      "영향 경로 중 expect 테이블이 있는 샘플이 존재해야 함",
    ).toBeDefined();
    const table = PC.expect[sample.pathId];
    const pendingSteps = table.filter((s) => s.pending);
    expect(pendingSteps.length).toBeGreaterThan(0);
  });
});

describe("P-1130-1718-v1 · 저장된 proposals/P-1130-1718-v1.json 모양", () => {
  const loaded = JSON.parse(readFileSync(PROPOSAL_PATH, "utf8"));
  it("설계심 shell 이 읽는 최상위 필드(name · note · data 역할) 포함", () => {
    expect(loaded.name).toBe("P-1130-1718-v1");
    expect(typeof loaded.note).toBe("string");
    expect(loaded.note.length).toBeGreaterThan(0);
    expect(Array.isArray(loaded.summaryKo)).toBe(true);
    expect(loaded.summaryKo.length).toBe(6);
  });

  it("buildProposal 원본 결과(summary · paths · impact · machineConfig · patchApplied) 가 그대로 담겨 있다", () => {
    expect(Array.isArray(loaded.summary)).toBe(true);
    expect(Array.isArray(loaded.paths)).toBe(true);
    expect(loaded.paths.length).toBeGreaterThan(0);
    expect(loaded.impact).toBeDefined();
    expect(Array.isArray(loaded.impact.impacts)).toBe(true);
    expect(loaded.machineConfig).toBeDefined();
    expect(loaded.machineConfig.id).toBe("pos-cd");
    expect(Array.isArray(loaded.patchApplied)).toBe(true);
    expect(loaded.patchApplied.length).toBe(patchFile.patch.length);
  });

  it("buckets · rebase-trace · 첫 경로 후보 안내가 담겨 있다", () => {
    expect(loaded.impactsBuckets).toBeDefined();
    expect(loaded.impactsBuckets["추가 확인 필요"]).toBeGreaterThan(0);
    expect(loaded.impactsBuckets["폐기"]).toBeGreaterThan(0);
    expect(loaded.rebaseTrace).toBeDefined();
    expect(Object.keys(loaded.rebaseTrace).length).toBeGreaterThan(0);
    expect(loaded.references.firstPathCandidate).toBeDefined();
    expect(loaded.references.firstPathCandidate.pathId).toBeTruthy();
    expect(loaded.references.firstPathCandidate.priority).toBeLessThanOrEqual(
      25,
    );
  });
});
