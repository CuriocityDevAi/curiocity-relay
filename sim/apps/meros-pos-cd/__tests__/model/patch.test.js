// 코어 · applyPatch 테스트. 6 종 op · 오류 경로 포함.
// MEROS 원본 머신은 건드리지 않음 (config 만 읽어 structuredClone 으로 패치).

import { describe, it, expect } from "vitest";
import { setup } from "xstate";
import { applyPatch, SUPPORTED_OPS } from "../../../../core/model/patch.mjs";
import {
  machine as toyMachine,
} from "../../../../core/model/__tests__/fixtures/toy-app/model/machine.js";
import { posCdMachine } from "../../model/machine.js";

function toMachine(cfg) {
  return setup({ types: { events: {}, context: {} } }).createMachine(cfg);
}

describe("applyPatch (코어)", () => {
  it("지원 op 6 종", () => {
    expect(SUPPORTED_OPS).toEqual([
      "setExpect",
      "insertState",
      "removeState",
      "addTransition",
      "removeTransition",
      "setMeta",
    ]);
  });

  it("빈 patch → 깊은 복제본 반환(원본 건드리지 않음)", () => {
    const out = applyPatch(toyMachine.config, []);
    expect(out).not.toBe(toyMachine.config);
    expect(out.states).not.toBe(toyMachine.config.states);
    expect(out).toEqual(JSON.parse(JSON.stringify(toyMachine.config)));
  });

  it("setExpect: 얕은 병합 · 원본 불변", () => {
    const before = JSON.stringify(toyMachine.config);
    const out = applyPatch(toyMachine.config, [
      { op: "setExpect", state: "menu", expect: { stage: "고르는 중 · 추가" } },
    ]);
    expect(out.states.menu.meta.expect.stage).toBe("고르는 중 · 추가");
    expect(out.states.menu.meta.cells).toEqual(["TOY-02"]);
    expect(JSON.stringify(toyMachine.config)).toBe(before);
  });

  it("setExpect: 없는 상태 → 오류에 op index 포함", () => {
    expect(() =>
      applyPatch(toyMachine.config, [
        { op: "setExpect", state: "ghost", expect: { stage: "x" } },
      ]),
    ).toThrow(/op #1.*setExpect ghost.*없는 상태: ghost/);
  });

  it("insertState: 전이 쪼개기 · newScreen 메타 · 머신 유효", () => {
    const cfg = applyPatch(toyMachine.config, [
      {
        op: "insertState",
        after: { state: "menu", event: "CHOOSE" }, // 원래 CHOOSE -> pay
        state: {
          id: "review",
          meta: {
            expect: { stage: "리뷰 화면" },
            cells: ["TOY-NEW-01"],
            newScreen: true,
          },
        },
        event: "APPROVE",
      },
    ]);
    expect(cfg.states.review).toBeDefined();
    expect(cfg.states.review.meta.newScreen).toBe(true);
    expect(cfg.states.menu.on.CHOOSE).toBe("review");
    expect(cfg.states.review.on.APPROVE).toBe("pay");
    // xstate 가 setup 할 수 있어야 함.
    const m = toMachine(cfg);
    expect(m.config.states.review).toBeDefined();
  });

  it("insertState: 쪼갤 전이가 없으면 오류", () => {
    expect(() =>
      applyPatch(toyMachine.config, [
        {
          op: "insertState",
          after: { state: "menu", event: "NOT_EXIST" },
          state: { id: "x", meta: {} },
          event: "GO",
        },
      ]),
    ).toThrow(/op #1 .*after 전이 없음/);
  });

  it("insertState: id 가 이미 있으면 오류", () => {
    expect(() =>
      applyPatch(toyMachine.config, [
        {
          op: "insertState",
          after: { state: "menu", event: "CHOOSE" },
          state: { id: "pay", meta: {} },
          event: "APPROVE",
        },
      ]),
    ).toThrow(/op #1 .*이미 있는 상태: pay/);
  });

  it("removeState: 상태 + 그 상태 target 전이 전부 제거", () => {
    const cfg = applyPatch(toyMachine.config, [
      { op: "removeState", state: "pay" },
    ]);
    expect(cfg.states.pay).toBeUndefined();
    expect(cfg.states.menu.on.CHOOSE).toBeUndefined();
  });

  it("removeState: 초기 상태는 거부", () => {
    expect(() =>
      applyPatch(toyMachine.config, [{ op: "removeState", state: "idle" }]),
    ).toThrow(/op #1 .*초기 상태는 삭제 불가: idle/);
  });

  it("addTransition: 새 (from,event) → to", () => {
    const cfg = applyPatch(toyMachine.config, [
      { op: "addTransition", from: "idle", event: "DONE", to: "closed" },
    ]);
    expect(cfg.states.idle.on.DONE).toBe("closed");
  });

  it("addTransition: 이미 있는 (from,event) → 오류", () => {
    expect(() =>
      applyPatch(toyMachine.config, [
        { op: "addTransition", from: "idle", event: "OPEN", to: "closed" },
      ]),
    ).toThrow(/op #1 .*이미 있는 전이/);
  });

  it("removeTransition: 존재하는 전이 삭제", () => {
    const cfg = applyPatch(toyMachine.config, [
      { op: "removeTransition", from: "menu", event: "CHOOSE" },
    ]);
    expect(cfg.states.menu.on.CHOOSE).toBeUndefined();
  });

  it("removeTransition: 없는 전이 → 오류", () => {
    expect(() =>
      applyPatch(toyMachine.config, [
        { op: "removeTransition", from: "idle", event: "GHOST" },
      ]),
    ).toThrow(/op #1 .*없는 전이/);
  });

  it("setMeta: 임의 key 세팅", () => {
    const cfg = applyPatch(toyMachine.config, [
      { op: "setMeta", state: "menu", key: "note", value: "오케 메모" },
    ]);
    expect(cfg.states.menu.meta.note).toBe("오케 메모");
    // 원래 cells 유지
    expect(cfg.states.menu.meta.cells).toEqual(["TOY-02"]);
  });

  it("여러 op 순차 적용 · 두 번째 op 가 실패하면 index 2 표시", () => {
    expect(() =>
      applyPatch(toyMachine.config, [
        { op: "setExpect", state: "menu", expect: { stage: "ok" } },
        { op: "setExpect", state: "ghost", expect: { stage: "x" } },
      ]),
    ).toThrow(/op #2 .*없는 상태: ghost/);
  });

  it("MEROS 복사본에 insertState: 원본 posCdMachine.config 는 불변", () => {
    const before = JSON.stringify(posCdMachine.config);
    const cfg = applyPatch(posCdMachine.config, [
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
    ]);
    expect(cfg.states.phone_number_review.meta.newScreen).toBe(true);
    expect(cfg.states.phone_confirming_tender.on.PHONE_YES).toBe(
      "phone_number_review",
    );
    expect(cfg.states.phone_number_review.on.PHONE_YES).toBe(
      "phone_confirmed_pending",
    );
    expect(JSON.stringify(posCdMachine.config)).toBe(before);
  });

  it("알 수 없는 op → 오류", () => {
    expect(() =>
      applyPatch(toyMachine.config, [{ op: "DANCE", state: "menu" }]),
    ).toThrow(/op #1 .*알 수 없는 op 종류: DANCE/);
  });
});
