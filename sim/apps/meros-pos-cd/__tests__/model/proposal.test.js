// 코어 · buildProposal 테스트.
//   ① 6단계 칩 기대값만 바꾸기 (setExpect)
//   ② 번호 확인 뒤 새 화면 삽입 (insertState · newScreen:true)
//   ③ ② 위에 ① 쌓기 (v2 = v1(②) 의 machine 에 ① 패치)
// + 장난감 어댑터 1건으로 기본 경로를 빠르게 재확인.
//
// MEROS 경로 열거가 느리므로 BASE_PATHS 를 모듈 수준에서 한 번만 계산.

import { describe, it, expect } from "vitest";
import { enumeratePaths } from "../../../../core/model/paths.mjs";
import { buildProposal } from "../../../../core/model/proposal.mjs";
import {
  posCdMachine,
  EVENT_NAMES,
  terminalStates,
  titleOf,
  stepTitleOf,
  kindOf,
} from "../../model/machine.js";
import {
  machine as toyMachine,
  EVENT_NAMES as TOY_EVENTS,
  terminalStates as TOY_TERMINALS,
} from "../../../../core/model/__tests__/fixtures/toy-app/model/machine.js";

function genToy(machine) {
  return enumeratePaths({
    machine,
    EVENT_NAMES: TOY_EVENTS,
    terminalStates: TOY_TERMINALS,
  });
}

function genMeros(machine, overrideEvents) {
  return enumeratePaths({
    machine,
    EVENT_NAMES: overrideEvents ?? EVENT_NAMES,
    terminalStates,
    titleOf,
    stepTitleOf,
    kindOf,
  });
}

// 모듈 수준: MEROS 원본 경로 한 번만.
const BASE_MEROS = genMeros(posCdMachine);
const BASE_MEROS_PATHS = BASE_MEROS.paths;

describe("buildProposal · 장난감 (기본 경로)", () => {
  it("빈 패치 → paths 동일 · summary 빈 배열 · impacts 전부 '그대로'", () => {
    const base = genToy(toyMachine);
    const p = buildProposal({
      baseMachine: toyMachine,
      basePaths: base.paths,
      patch: [],
      overlays: {
        EVENT_NAMES: TOY_EVENTS,
        terminalStates: TOY_TERMINALS,
      },
    });
    expect(p.summary).toEqual([]);
    expect(p.paths.map((x) => x.id)).toEqual(base.paths.map((x) => x.id));
    expect(p.impact.impacts.every((i) => i.to === "그대로")).toBe(true);
    // 경로별 정답표도 채워져 있어야 함.
    for (const path of p.paths) {
      expect(Array.isArray(p.expect[path.id])).toBe(true);
      expect(p.expect[path.id].length).toBe(path.events.length);
    }
  });

  it("setExpect 한 번 → summary 1 줄 (기대값 변경 + 대상 + 전→후)", () => {
    const base = genToy(toyMachine);
    const p = buildProposal({
      baseMachine: toyMachine,
      basePaths: base.paths,
      patch: [
        { op: "setExpect", state: "menu", expect: { stage: "고르는 중 · 추가" } },
      ],
      overlays: { EVENT_NAMES: TOY_EVENTS, terminalStates: TOY_TERMINALS },
    });
    expect(p.summary.length).toBe(1);
    expect(p.summary[0]).toMatch(/기대값 변경 \(menu\)/);
    expect(p.summary[0]).toMatch(/고르는 중"? → /);
  });
});

describe("buildProposal · MEROS 3 제안", () => {
  it("제안 ① — 6단계 칩 setExpect (phone_entering_partial_tender.pos_chip)", () => {
    const patch = [
      {
        op: "setExpect",
        state: "phone_entering_partial_tender",
        expect: { pos_chip: "③ Typing (제안 ① · 신규 안내 포함)" },
      },
    ];
    const status = Object.fromEntries(
      BASE_MEROS_PATHS.map((p) => [p.id, "확인됨"]),
    );
    const proposal = buildProposal({
      baseMachine: posCdMachine,
      basePaths: BASE_MEROS_PATHS,
      pathStatus: status,
      patch,
      overlays: {
        EVENT_NAMES,
        terminalStates,
        titleOf,
        stepTitleOf,
        kindOf,
      },
    });

    // summary 는 한 줄 (기대값 변경 · 단계 이름 · 전→후).
    expect(proposal.summary.length).toBe(1);
    expect(proposal.summary[0]).toMatch(
      /기대값 변경 \(phone_entering_partial_tender\).*pos_chip.*→.*제안 ①/,
    );

    // 경로 수는 원본과 동일(상태/전이 수 불변).
    expect(proposal.paths.length).toBe(BASE_MEROS_PATHS.length);

    // 영향 분류: 폐기 0 · 추가 확인 필요 ≥ 1.
    const impacts = proposal.impact.impacts;
    const need = impacts.filter((i) => i.to === "추가 확인 필요");
    const discarded = impacts.filter((i) => i.to === "폐기");
    expect(discarded.length).toBe(0);
    expect(need.length).toBeGreaterThan(0);

    // changeAtStep = 각 경로의 phone_entering_partial_tender 첫 등장 index.
    for (const imp of need) {
      const orig = BASE_MEROS_PATHS.find((x) => x.id === imp.pathId);
      const idx = orig.states.indexOf("phone_entering_partial_tender");
      expect(imp.changeAtStep).toBe(idx);
      expect(imp.from).toBe("확인됨");
    }

    // 정답표 샘플: 영향 경로 하나 골라서 pending 플래그 확인.
    const sampleImp = need[0];
    const sampleTable = proposal.expect[sampleImp.pathId];
    expect(Array.isArray(sampleTable)).toBe(true);
    // changeAtStep 가 1 이상이면 그 n 이후 step 만 pending.
    for (const step of sampleTable) {
      if (step.n >= sampleImp.changeAtStep) expect(step.pending).toBe(true);
    }
  });

  it("제안 ② — 번호 확인 뒤 새 화면 삽입 (insertState · newScreen)", () => {
    // 번호 확인 = phone_confirming_tender --PHONE_YES--> phone_confirmed_pending.
    // 중간에 리뷰 화면 phone_number_review 삽입. 새 이벤트 PHONE_YES 다시 쓰면
    // 같은 이름 전이가 두 번 생기는 문제는 없음 (다른 상태 소유).
    const patch = [
      {
        op: "insertState",
        after: { state: "phone_confirming_tender", event: "PHONE_YES" },
        state: {
          id: "phone_number_review",
          meta: {
            expect: {
              cd_shows: "번호 확인 전용 리뷰 화면",
              pos_chip: "리뷰",
              locked: "없음",
              server_saved: "review=true",
            },
            cells: ["PAY-PHONE-REVIEW-01"],
            newScreen: true,
          },
        },
        event: "PHONE_YES", // phone_number_review --PHONE_YES--> phone_confirmed_pending
      },
    ];
    const status = Object.fromEntries(
      BASE_MEROS_PATHS.map((p) => [p.id, "확인됨"]),
    );
    const proposal = buildProposal({
      baseMachine: posCdMachine,
      basePaths: BASE_MEROS_PATHS,
      pathStatus: status,
      patch,
      overlays: {
        EVENT_NAMES, // PHONE_YES 이미 포함 → 새 상태 traversal 가능
        terminalStates,
        titleOf,
        stepTitleOf,
        kindOf,
      },
    });

    // summary: "새 화면 추가 · phone_number_review" + 전이 쪼개기 2 줄 (추가/변경).
    const addedLine = proposal.summary.find((l) => /새 화면 추가/.test(l));
    expect(addedLine).toBeDefined();
    expect(addedLine).toMatch(/phone_number_review/);
    // 쪼개진 전이: phone_confirming_tender --PHONE_YES--> phone_number_review (변경)
    //            phone_number_review --PHONE_YES--> phone_confirmed_pending (추가)
    const changed = proposal.summary.find(
      (l) => /전이 변경.*phone_confirming_tender.*PHONE_YES/.test(l),
    );
    expect(changed).toBeDefined();
    expect(changed).toMatch(/phone_number_review/);
    const added = proposal.summary.find(
      (l) => /전이 추가.*phone_number_review.*PHONE_YES/.test(l),
    );
    expect(added).toBeDefined();

    // 새 경로 지도에 phone_number_review 가 등장하는 경로 ≥ 1.
    const throughReview = proposal.paths.filter((p) =>
      p.states.includes("phone_number_review"),
    );
    expect(throughReview.length).toBeGreaterThan(0);

    // 영향: PHONE_YES 를 포함한 옛 경로가 전부 '폐기' 로 분류되어야 함
    // (이벤트 열이 새 모델에 그대로 존재하지 않음 — PHONE_YES 뒤 상태가 달라짐).
    // 폐기 수 = 옛 경로에서 phone_confirming_tender → PHONE_YES → ... 가지 있는 경로 수.
    const oldYesPaths = BASE_MEROS_PATHS.filter((p) => p.events.includes("PHONE_YES"));
    const discarded = proposal.impact.impacts.filter((i) => i.to === "폐기");
    expect(discarded.length).toBeGreaterThan(0);
    expect(discarded.length).toBe(oldYesPaths.length);

    // 모든 폐기 경로의 폐기 사유에 "이벤트 열" 문구가 포함.
    for (const d of discarded) {
      expect(d.reason).toMatch(/이벤트 열이 새 모델에 존재하지 않음/);
    }

    // derived: 새 경로 중 PHONE_YES 를 포함하고 phone_number_review 를 지나는
    // 것들은 (옛 PHONE_YES 경로에서 갈라졌으므로) 어떤 old 경로와 공유 접두사가 있어야 함.
    const derivedForReview = throughReview
      .map((p) => proposal.impact.derived[p.id])
      .filter(Boolean);
    expect(derivedForReview.length).toBeGreaterThan(0);
    for (const d of derivedForReview) {
      expect(d.sharedPrefixSteps).toBeGreaterThan(0);
    }
  });

  it("제안 ③ — ② 위에 ① 쌓기 (v2 = 앞 제안의 machine 에 ① 적용)", () => {
    // v1 = insertState (제안 ②)
    const v1 = buildProposal({
      baseMachine: posCdMachine,
      basePaths: BASE_MEROS_PATHS,
      patch: [
        {
          op: "insertState",
          after: { state: "phone_confirming_tender", event: "PHONE_YES" },
          state: {
            id: "phone_number_review",
            meta: {
              expect: {
                cd_shows: "번호 확인 전용 리뷰 화면",
                pos_chip: "리뷰",
                locked: "없음",
                server_saved: "review=true",
              },
              cells: ["PAY-PHONE-REVIEW-01"],
              newScreen: true,
            },
          },
          event: "PHONE_YES",
        },
      ],
      overlays: { EVENT_NAMES, terminalStates, titleOf, stepTitleOf, kindOf },
    });

    // v2 = v1 위에 ① 쌓기 (베이스가 v1.machine · v1.paths).
    const v2 = buildProposal({
      baseMachine: v1.machine,
      basePaths: v1.paths,
      patch: [
        {
          op: "setExpect",
          state: "phone_entering_partial_tender",
          expect: { pos_chip: "③ Typing (제안 ③ · 신규 안내)" },
        },
      ],
      overlays: { EVENT_NAMES, terminalStates, titleOf, stepTitleOf, kindOf },
    });

    // v2 의 summary 는 v1 대비 변경만 (칩 1 줄).
    expect(v2.summary.length).toBe(1);
    expect(v2.summary[0]).toMatch(
      /기대값 변경 \(phone_entering_partial_tender\).*pos_chip/,
    );

    // v2 머신에도 phone_number_review 가 살아있어야 함 (쌓기 유지).
    expect(v2.machine.config.states.phone_number_review).toBeDefined();
    expect(v2.machine.config.states.phone_number_review.meta.newScreen).toBe(true);

    // v2 경로 수는 v1 과 동일 (추가 패치 ① 은 상태/전이 수 불변).
    expect(v2.paths.length).toBe(v1.paths.length);

    // v2.impact: 옛 = v1 기준. phone_entering_partial_tender 를 지나는 경로만
    // 영향 ('그대로' vs '추가 확인 필요'). 폐기 0.
    const d = v2.impact.impacts.filter((i) => i.to === "폐기");
    expect(d.length).toBe(0);

    // 쌓기 확인: 원본 posCdMachine 대비로 비교하면 추가 상태 + 기대값 변경 둘 다 보여야 함.
    const vOriginal = buildProposal({
      baseMachine: posCdMachine,
      basePaths: BASE_MEROS_PATHS,
      patch: [
        {
          op: "insertState",
          after: { state: "phone_confirming_tender", event: "PHONE_YES" },
          state: {
            id: "phone_number_review",
            meta: {
              expect: {
                cd_shows: "번호 확인 전용 리뷰 화면",
                pos_chip: "리뷰",
                locked: "없음",
                server_saved: "review=true",
              },
              cells: ["PAY-PHONE-REVIEW-01"],
              newScreen: true,
            },
          },
          event: "PHONE_YES",
        },
        {
          op: "setExpect",
          state: "phone_entering_partial_tender",
          expect: { pos_chip: "③ Typing (제안 ③ · 신규 안내)" },
        },
      ],
      overlays: { EVENT_NAMES, terminalStates, titleOf, stepTitleOf, kindOf },
    });

    // 원본 기준 vs 쌓기: 머신 config 는 같아야 함 (같은 결과물 두 가지 경로).
    expect(JSON.stringify(v2.machine.config.states)).toBe(
      JSON.stringify(vOriginal.machine.config.states),
    );
    // 원본 기준으로 쌓은 결과 summary 에는 "새 화면 추가" + "기대값 변경" 둘 다.
    expect(vOriginal.summary.some((l) => /새 화면 추가/.test(l))).toBe(true);
    expect(
      vOriginal.summary.some((l) =>
        /기대값 변경 \(phone_entering_partial_tender\)/.test(l),
      ),
    ).toBe(true);
  });
});
