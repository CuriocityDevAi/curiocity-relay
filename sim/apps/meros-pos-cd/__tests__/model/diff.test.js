// 코어 · diffModels 테스트 (장난감 · MEROS 파생 머신).
//
// MEROS 원본 머신 파일은 변경하지 않는다(픽스처에서 복사본으로만 변경).

import { describe, it, expect } from "vitest";
import { setup } from "xstate";
import { diffModels } from "../../../../core/model/diff.mjs";
import {
  machine as toyMachine,
  EVENT_NAMES as TOY_EVENTS,
} from "../../../../core/model/__tests__/fixtures/toy-app/model/machine.js";
import { posCdMachine } from "../../model/machine.js";
import { mutateMachine } from "./helpers/mutate.js";

describe("diffModels (코어)", () => {
  it("장난감: 같은 기계는 차이 0", () => {
    const d = diffModels(toyMachine, toyMachine);
    expect(d.addedStates).toEqual([]);
    expect(d.removedStates).toEqual([]);
    expect(d.changedStates).toEqual([]);
    expect(d.addedTransitions).toEqual([]);
    expect(d.removedTransitions).toEqual([]);
    expect(d.changedTransitions).toEqual([]);
    expect(d.changedCells).toEqual([]);
  });

  it("장난감: meta.expect 만 바꾸면 changedStates 한 개", () => {
    const changed = setup({ types: { events: {}, context: {} } }).createMachine({
      ...toyMachine.config,
      states: {
        ...toyMachine.config.states,
        menu: {
          ...toyMachine.config.states.menu,
          meta: {
            expect: { stage: "고르는 중 · 추가 안내" },
            cells: ["TOY-02"],
          },
        },
      },
    });
    const d = diffModels(toyMachine, changed);
    expect(d.changedStates).toEqual(["menu"]);
    expect(d.changedCells).toEqual([]);
    expect(d.addedStates).toEqual([]);
    expect(d.removedStates).toEqual([]);
  });

  it("장난감: 전이 target 변경 → changedTransitions", () => {
    const cfg = structuredClone(toyMachine.config);
    cfg.states.menu.on.CHOOSE = "done"; // 원래 pay
    const changed = setup({ types: { events: {}, context: {} } }).createMachine(
      cfg,
    );
    const d = diffModels(toyMachine, changed);
    expect(d.changedTransitions).toHaveLength(1);
    expect(d.changedTransitions[0]).toEqual({
      from: "menu",
      event: "CHOOSE",
      to: "done",
      oldTo: "pay",
    });
  });

  it("MEROS 복사본: phone_entering_partial_tender 의 pos_chip 만 바꾸면 changedStates 한 개", () => {
    const mutated = mutateMachine(posCdMachine, (cfg) => {
      cfg.states.phone_entering_partial_tender.meta.expect.pos_chip =
        "③ Typing (파랑 · 번호 입력 중 · 신규 안내)"; // 칩 문구만 바뀜
    });
    const d = diffModels(posCdMachine, mutated);
    expect(d.changedStates).toEqual(["phone_entering_partial_tender"]);
    expect(d.changedCells).toEqual([]);
    expect(d.addedStates).toEqual([]);
    expect(d.removedStates).toEqual([]);
  });

  it("MEROS 복사본: 새 상태 1개 삽입 → addedStates · addedTransitions · changedTransitions", () => {
    const mutated = mutateMachine(posCdMachine, (cfg) => {
      // tendering_cash_none --CASH_PAID--> paid_case1_receipt_full 를
      // tendering_cash_none --CASH_PAID--> cash_confirming --CASH_CONFIRMED--> paid_case1_receipt_full 로.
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
    const d = diffModels(posCdMachine, mutated);
    expect(d.addedStates).toEqual(["cash_confirming"]);
    expect(d.removedStates).toEqual([]);
    // 기존 (tendering_cash_none,CASH_PAID) target 변경
    const tc = d.changedTransitions.find(
      (t) => t.from === "tendering_cash_none" && t.event === "CASH_PAID",
    );
    expect(tc).toEqual({
      from: "tendering_cash_none",
      event: "CASH_PAID",
      to: "cash_confirming",
      oldTo: "paid_case1_receipt_full",
    });
    // 새 전이 cash_confirming --CASH_CONFIRMED--> paid_case1_receipt_full
    const added = d.addedTransitions.find(
      (t) => t.from === "cash_confirming" && t.event === "CASH_CONFIRMED",
    );
    expect(added).toEqual({
      from: "cash_confirming",
      event: "CASH_CONFIRMED",
      to: "paid_case1_receipt_full",
    });
  });

  it("MEROS 복사본: phone_skipped_inprog_tender 삭제 → removedStates + removedTransitions", () => {
    const mutated = mutateMachine(posCdMachine, (cfg) => {
      delete cfg.states.phone_skipped_inprog_tender;
      // 삭제된 상태로의 전이는 전부 제거 (연결 보존을 위한 자명한 재지정 없이 그냥 삭제)
      for (const name of Object.keys(cfg.states)) {
        const on = cfg.states[name].on;
        if (!on) continue;
        for (const [event, target] of Object.entries(on)) {
          if (target === "phone_skipped_inprog_tender") delete on[event];
        }
      }
    });
    const d = diffModels(posCdMachine, mutated);
    expect(d.removedStates).toEqual(["phone_skipped_inprog_tender"]);
    expect(d.addedStates).toEqual([]);
    // 적어도 1개 이상 removedTransitions 가 phone_skipped_inprog_tender 를 target 으로 함
    expect(
      d.removedTransitions.some((t) => t.to === "phone_skipped_inprog_tender"),
    ).toBe(true);
  });
});
