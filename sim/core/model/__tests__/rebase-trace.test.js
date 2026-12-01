// 코어 · rebase-trace 테스트.
// changeAtStep 직전까지 자동 재생 가능 · 그 뒤 pending · 새 단계가 끼면 빈 단계.

import { describe, it, expect } from "vitest";
import { rebaseTrace } from "../rebase-trace.mjs";

const oldTrace = {
  version: 1,
  id: "toy-approved",
  app: "toy",
  seed: "default",
  steps: [
    {
      n: 1,
      app: "toy",
      kind: "click",
      selector: "[data-testid=open]",
      testid: "open",
      name: "열기",
      value: null,
      screen: "idle",
      viewport: { toy: { w: 800, h: 600 } },
      modelEvents: ["OPEN"],
      modelState: "menu",
      values: { shop: "가게" },
      serverState: { open: true },
    },
    {
      n: 2,
      app: "toy",
      kind: "click",
      selector: "[data-testid=choose]",
      testid: "choose",
      name: "고르기",
      value: "A",
      screen: "menu",
      viewport: { toy: { w: 800, h: 600 } },
      modelEvents: ["CHOOSE"],
      modelState: "pay",
      values: { item: "A" },
    },
    {
      n: 3,
      app: "toy",
      kind: "click",
      selector: "[data-testid=pay]",
      testid: "pay",
      name: "결제",
      value: "10000",
      screen: "pay",
      modelEvents: ["PAY"],
      modelState: "done",
    },
    {
      n: 4,
      app: "toy",
      kind: "click",
      selector: "[data-testid=done]",
      testid: "done",
      name: "완료",
      value: null,
      screen: "done",
      modelEvents: ["DONE"],
      modelState: "closed",
    },
  ],
};

const oldPath = {
  id: "old-happy",
  events: ["OPEN", "CHOOSE", "PAY", "DONE"],
  states: ["idle", "menu", "pay", "done", "closed"],
};

describe("rebaseTrace (코어)", () => {
  it("동일 경로 · changeAtStep=null → 전부 approved 로 복사", () => {
    const newPath = { ...oldPath };
    const out = rebaseTrace({
      trace: oldTrace,
      oldPath,
      newPath,
      changeAtStep: null,
    });
    expect(out.safePrefix).toBe(4);
    expect(out.steps).toHaveLength(4);
    for (const s of out.steps) {
      expect(s.source).toBe("approved");
      expect(s.needsKyuCheck).toBe(false);
    }
    expect(out.steps[2].selector).toBe("[data-testid=pay]");
    expect(out.steps[2].value).toBe("10000");
  });

  it("changeAtStep=2 → 앞 2 step 만 approved · 뒤는 needsKyuCheck", () => {
    const newPath = { ...oldPath };
    const out = rebaseTrace({
      trace: oldTrace,
      oldPath,
      newPath,
      changeAtStep: 2,
    });
    expect(out.safePrefix).toBe(2);
    expect(out.steps[0].needsKyuCheck).toBe(false);
    expect(out.steps[1].needsKyuCheck).toBe(false);
    expect(out.steps[2].needsKyuCheck).toBe(true);
    expect(out.steps[2].source).toBe("post-change");
    expect(out.steps[3].needsKyuCheck).toBe(true);
    // post-change step 은 값이 비워짐
    expect(out.steps[2].selector).toBeNull();
    expect(out.steps[2].value).toBeNull();
  });

  it("새 단계가 끼면 빈 단계 삽입 (source='inserted')", () => {
    const newPath = {
      id: "new-happy",
      events: ["OPEN", "CHOOSE", "REVIEW", "PAY", "DONE"],
      states: ["idle", "menu", "review", "pay", "done", "closed"],
    };
    const out = rebaseTrace({
      trace: oldTrace,
      oldPath,
      newPath,
      changeAtStep: 2, // 공유 접두사는 2, 뒤부터 모두 pending
    });
    expect(out.steps).toHaveLength(5);
    expect(out.safePrefix).toBe(2);
    expect(out.steps[0].event).toBe("OPEN");
    expect(out.steps[1].event).toBe("CHOOSE");
    expect(out.steps[2].event).toBe("REVIEW");
    expect(out.steps[2].source).toBe("inserted");
    expect(out.steps[2].insertedByNewModel).toBe(true);
    expect(out.steps[2].needsKyuCheck).toBe(true);
    expect(out.steps[3].event).toBe("PAY");
    expect(out.steps[3].source).toBe("post-change");
    expect(out.steps[4].event).toBe("DONE");
  });

  it("공유 접두사가 changeAtStep 보다 짧으면 공유만 approved", () => {
    const newPath = {
      id: "diverged",
      events: ["OPEN", "SKIP", "PAY", "DONE"], // CHOOSE → SKIP
      states: ["idle", "menu", "halt", "pay", "done", "closed"],
    };
    const out = rebaseTrace({
      trace: oldTrace,
      oldPath,
      newPath,
      changeAtStep: 3, // 큰 값이지만 공유 접두사(1) 만 안전
    });
    expect(out.safePrefix).toBe(1);
    expect(out.steps[0].needsKyuCheck).toBe(false);
    expect(out.steps[0].event).toBe("OPEN");
    expect(out.steps[1].needsKyuCheck).toBe(true);
  });

  it("출력에 pathId · id · app · seed 가 담긴다", () => {
    const out = rebaseTrace({
      trace: oldTrace,
      oldPath,
      newPath: oldPath,
      changeAtStep: null,
    });
    expect(out.pathId).toBe(oldPath.id);
    expect(out.id).toBe("toy-approved");
    expect(out.app).toBe("toy");
    expect(out.seed).toBe("default");
  });
});
