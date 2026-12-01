// 코어 · impact 테스트.
// 가상 변경 3건에 대해 영향 경로 수 · changeAtStep · derivedFrom 를 확인한다.

import { describe, it, expect } from "vitest";
import { enumeratePaths } from "../../../../core/model/paths.mjs";
import { diffModels } from "../../../../core/model/diff.mjs";
import { impact } from "../../../../core/model/impact.mjs";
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
import { mutateMachine } from "./helpers/mutate.js";

function genPaths(machine, events, terms) {
  return enumeratePaths({
    machine,
    EVENT_NAMES: events,
    terminalStates: terms,
  });
}

function genMeros(machine) {
  return enumeratePaths({
    machine,
    EVENT_NAMES,
    terminalStates,
    titleOf,
    stepTitleOf,
    kindOf,
  });
}

// MEROS 원본 경로는 한 번만 계산해 공유 (enumeratePaths 가 30초 이상 걸림).
const BASE_MEROS_PATHS = genMeros(posCdMachine).paths;

describe("impact (코어)", () => {
  it("변경 없음 → 전부 '그대로'", () => {
    const old = BASE_MEROS_PATHS;
    const nw = genMeros(posCdMachine).paths;
    const d = diffModels(posCdMachine, posCdMachine);
    const { impacts, derived } = impact(old, nw, d);
    expect(impacts.every((i) => i.to === "그대로")).toBe(true);
    // 모든 새 경로는 옛 경로와 동일한 이벤트 열 → derived null.
    expect(Object.values(derived).every((v) => v === null)).toBe(true);
  });

  it("가상 변경 ① — 6단계 칩 문구만 바뀜 (phone_entering_partial_tender.pos_chip)", () => {
    const old = BASE_MEROS_PATHS;
    const mutated = mutateMachine(posCdMachine, (cfg) => {
      cfg.states.phone_entering_partial_tender.meta.expect.pos_chip =
        "③ Typing (신규 안내 포함)";
    });
    const nw = genMeros(mutated).paths;
    const d = diffModels(posCdMachine, mutated);
    const status = Object.fromEntries(old.map((p) => [p.id, "확인됨"]));
    const { impacts, derived } = impact(old, nw, d, status);

    const needRecheck = impacts.filter((i) => i.to === "추가 확인 필요");
    const same = impacts.filter((i) => i.to === "그대로");
    const discarded = impacts.filter((i) => i.to === "폐기");

    expect(discarded).toHaveLength(0); // 상태 삭제 아님
    // 적어도 1개 이상 영향 경로가 있어야 함
    expect(needRecheck.length).toBeGreaterThan(0);

    // 각 영향 경로의 changeAtStep = 해당 경로의 phone_entering_partial_tender 첫 등장 index
    for (const imp of needRecheck) {
      const p = old.find((x) => x.id === imp.pathId);
      const idx = p.states.indexOf("phone_entering_partial_tender");
      expect(imp.changeAtStep).toBe(idx);
      expect(imp.from).toBe("확인됨");
    }

    // 상태가 지나지 않는 경로는 '그대로'
    for (const imp of same) {
      const p = old.find((x) => x.id === imp.pathId);
      expect(p.states.includes("phone_entering_partial_tender")).toBe(false);
    }

    // 모델 이벤트 열이 안 바뀌었으므로 모든 새 경로 derivedFrom = null
    expect(Object.values(derived).every((v) => v === null)).toBe(true);
  });

  it("가상 변경 ② — 번호 확인 뒤 새 화면 1개 삽입 (CASH_PAID 뒤 cash_confirming)", () => {
    const old = BASE_MEROS_PATHS;
    const mutated = mutateMachine(posCdMachine, (cfg) => {
      cfg.states.tendering_cash_none.on.CASH_PAID = "cash_confirming";
      cfg.states.cash_confirming = {
        meta: {
          expect: {
            cd_shows: "현금 확인 안내",
            pos_chip: "확인 대기",
            locked: "없음",
            server_saved: "payment_phase=confirming",
          },
          cells: ["PAY-CASH-CONFIRM-01"],
        },
        on: { CASH_CONFIRMED: "paid_case1_receipt_full" },
      };
    });
    // 새 이벤트 CASH_CONFIRMED 포함해 경로 생성
    const NEW_EVENTS = [...EVENT_NAMES, "CASH_CONFIRMED"];
    const nw = enumeratePaths({
      machine: mutated,
      EVENT_NAMES: NEW_EVENTS,
      terminalStates,
      titleOf,
      stepTitleOf,
      kindOf,
    }).paths;
    const d = diffModels(posCdMachine, mutated);
    const status = Object.fromEntries(old.map((p) => [p.id, "확인됨"]));
    const { impacts, derived } = impact(old, nw, d, status);

    // (tendering_cash_none, CASH_PAID) 를 지나는 옛 경로는 새 모델에서 이벤트 열이
    // 바뀌어(끼인 단계) 같은 id 로 존재하지 않음 → '폐기'.
    const discarded = impacts.filter((i) => i.to === "폐기");
    const affected = old.filter((p) => {
      const idx = p.states.indexOf("tendering_cash_none");
      return idx >= 0 && p.events[idx] === "CASH_PAID";
    });
    expect(affected.length).toBeGreaterThan(0);
    expect(discarded.length).toBeGreaterThanOrEqual(affected.length);

    // 폐기 경로들 중 하나에 changeAtStep 가 "tendering_cash_none 에 도달한 뒤 CASH_PAID" 지점임을 확인
    const pickDiscarded = discarded.find((i) => {
      const p = old.find((x) => x.id === i.pathId);
      const idx = p.states.indexOf("tendering_cash_none");
      return idx >= 0 && p.events[idx] === "CASH_PAID";
    });
    expect(pickDiscarded).toBeDefined();

    // 새 경로 중 derivedFrom 가 존재하는 것이 있어야 함(앞부분 공유).
    const derivedList = Object.values(derived).filter((v) => v != null);
    expect(derivedList.length).toBeGreaterThan(0);
    // 하나는 영향받은 옛 경로를 기원으로 가리킨다.
    const originIds = new Set(affected.map((p) => p.id));
    const hasOriginMatch = derivedList.some((v) => originIds.has(v.pathId));
    expect(hasOriginMatch).toBe(true);
    // sharedPrefixSteps 는 양수
    expect(derivedList.every((v) => v.sharedPrefixSteps > 0)).toBe(true);
  });

  it("가상 변경 ③ — 상태 1개 삭제 (phone_skipped_inprog_tender)", () => {
    const old = BASE_MEROS_PATHS;
    const mutated = mutateMachine(posCdMachine, (cfg) => {
      delete cfg.states.phone_skipped_inprog_tender;
      for (const name of Object.keys(cfg.states)) {
        const on = cfg.states[name].on;
        if (!on) continue;
        for (const [event, target] of Object.entries(on)) {
          if (target === "phone_skipped_inprog_tender") delete on[event];
        }
      }
    });
    const nw = genMeros(mutated).paths;
    const d = diffModels(posCdMachine, mutated);
    const status = Object.fromEntries(old.map((p) => [p.id, "확인됨"]));
    const { impacts } = impact(old, nw, d, status);

    // 지나던 경로는 전부 '폐기'
    const affected = old.filter((p) =>
      p.states.includes("phone_skipped_inprog_tender"),
    );
    expect(affected.length).toBeGreaterThan(0);
    for (const p of affected) {
      const imp = impacts.find((i) => i.pathId === p.id);
      expect(imp.to).toBe("폐기");
      // 변경 지점: phone_skipped_inprog_tender 에 도달하는 state 인덱스
      expect(imp.changeAtStep).toBe(
        p.states.indexOf("phone_skipped_inprog_tender"),
      );
    }
  });

  it("장난감 어댑터: meta.expect 변경 → 영향 분석 동작", () => {
    const old = genPaths(toyMachine, TOY_EVENTS, TOY_TERMINALS).paths;
    const mutated = mutateMachine(toyMachine, (cfg) => {
      cfg.states.pay.meta.expect.stage = "결제 (신규 안내)";
    });
    const nw = genPaths(mutated, TOY_EVENTS, TOY_TERMINALS).paths;
    const d = diffModels(toyMachine, mutated);
    const { impacts } = impact(
      old,
      nw,
      d,
      Object.fromEntries(old.map((p) => [p.id, "확인됨"])),
    );
    const need = impacts.filter((i) => i.to === "추가 확인 필요");
    expect(need.length).toBe(1); // 유일한 행복 경로가 pay 를 지나감
    const idx = old
      .find((p) => p.id === need[0].pathId)
      .states.indexOf("pay");
    expect(need[0].changeAtStep).toBe(idx);
  });
});
