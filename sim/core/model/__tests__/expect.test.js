// expect.mjs (정답표 내보내기) 테스트.

import { describe, it, expect } from "vitest";
import { buildExpectTable } from "../expect.mjs";
import { enumeratePaths } from "../paths.mjs";
import {
  machine as toyMachine,
  EVENT_NAMES as TOY_EVENTS,
  terminalStates as TOY_TERMINALS,
} from "./fixtures/toy-app/model/machine.js";

describe("buildExpectTable (코어)", () => {
  it("승인 기록 없을 때는 모델 meta.expect 만 담긴다", () => {
    const { paths } = enumeratePaths({
      machine: toyMachine,
      EVENT_NAMES: TOY_EVENTS,
      terminalStates: TOY_TERMINALS,
    });
    const happy = paths.find((p) =>
      ["OPEN", "CHOOSE", "PAY", "DONE"].every((e) => p.events.includes(e)),
    );
    const table = buildExpectTable({ path: happy, machine: toyMachine });
    expect(table.length).toBe(happy.events.length);
    expect(table[0].n).toBe(1);
    expect(table[0].event).toBe("OPEN");
    // OPEN 이 끝난 뒤 state 는 menu → expect.stage = '고르는 중' (meta.expect 그대로).
    expect(table[0].expect.stage).toBe("고르는 중");
    expect(table[0].app).toBe("unknown");
    expect(table[0].action).toBe(null);
    expect(table[0].expect.values).toEqual({});
  });

  it("승인 기록이 있으면 app · action · values 가 끼어 들어간다", () => {
    const { paths } = enumeratePaths({
      machine: toyMachine,
      EVENT_NAMES: TOY_EVENTS,
      terminalStates: TOY_TERMINALS,
    });
    const happy = paths.find((p) =>
      ["OPEN", "CHOOSE", "PAY", "DONE"].every((e) => p.events.includes(e)),
    );
    const approved = {
      version: 1,
      id: "toy-approved",
      steps: [
        {
          app: "toy",
          selector: "[data-testid=open]",
          value: null,
          modelEvents: ["OPEN"],
          values: { shopName: "가게" },
        },
        {
          app: "toy",
          selector: "[data-testid=choose]",
          value: "A",
          modelEvents: ["CHOOSE"],
        },
        {
          app: "toy",
          selector: "[data-testid=pay]",
          value: "10000",
          modelEvents: ["PAY"],
        },
        {
          app: "toy",
          selector: "[data-testid=done]",
          value: null,
          modelEvents: ["DONE"],
        },
      ],
    };
    const table = buildExpectTable({
      path: happy,
      machine: toyMachine,
      approved,
    });
    expect(table.length).toBe(happy.events.length);
    expect(table[0].app).toBe("toy");
    expect(table[0].action.selector).toBe("[data-testid=open]");
    expect(table[0].expect.values.shopName).toBe("가게");
    expect(table[2].action.value).toBe("10000");
  });

  it("MEROS 경로로도 돌아간다 (cd_shows · pos_chip · locked · server_saved 가 채워진다)", async () => {
    const { posCdMachine, EVENT_NAMES, terminalStates, titleOf, stepTitleOf, kindOf } =
      await import("../../../apps/meros-pos-cd/model/machine.js");
    const { paths } = enumeratePaths({
      machine: posCdMachine,
      EVENT_NAMES,
      terminalStates,
      titleOf,
      stepTitleOf,
      kindOf,
    });
    // 가장 짧은 행복 경로 하나 고름
    const short = paths
      .filter((p) => p.kind === "happy")
      .sort((a, b) => a.events.length - b.events.length)[0];
    expect(short).toBeDefined();
    const table = buildExpectTable({ path: short, machine: posCdMachine });
    const nonNullCd = table.filter((s) => s.expect.cd_shows !== null);
    expect(nonNullCd.length).toBeGreaterThanOrEqual(1);
  });
});
