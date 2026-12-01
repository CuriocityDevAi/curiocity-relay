// 코어 자체 테스트.
//   - 장난감 어댑터로 enumeratePaths · matchTrace 가 동작
//   - 코어 소스에 제품 특화 문자열이 없다 (A4)
//   - CLI 가 어댑터 폴더의 sim.config.json 을 읽어 paths.json 을 쓴다

import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync, rmSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { enumeratePaths } from "../paths.mjs";
import { matchTrace } from "../match.js";
import {
  machine as toyMachine,
  EVENT_NAMES as TOY_EVENTS,
  terminalStates as TOY_TERMINALS,
} from "./fixtures/toy-app/model/machine.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const CORE_DIR = resolve(__dirname, "..");
const TOY_DIR = resolve(__dirname, "fixtures/toy-app");

describe("core · 장난감 어댑터", () => {
  it("토이 기계로 경로가 하나 이상 나온다", () => {
    const { paths } = enumeratePaths({
      machine: toyMachine,
      EVENT_NAMES: TOY_EVENTS,
      terminalStates: TOY_TERMINALS,
    });
    expect(paths.length).toBeGreaterThanOrEqual(1);
    // 4 이벤트 전부 한 경로 안에 등장 (유일한 행복 경로).
    const happy = paths.find((p) =>
      ["OPEN", "CHOOSE", "PAY", "DONE"].every((e) => p.events.includes(e)),
    );
    expect(happy).toBeDefined();
    expect(happy.states[0]).toBe("idle");
    expect(happy.states[happy.states.length - 1]).toBe("closed");
  });

  it("기본 titleOf/kindOf 폴백이 적용된다 (어댑터가 함수 생략했을 때)", () => {
    const { paths } = enumeratePaths({
      machine: toyMachine,
      EVENT_NAMES: TOY_EVENTS,
      terminalStates: TOY_TERMINALS,
    });
    const p = paths[0];
    // 기본 titleOf = events.join(' → ')
    expect(p.title).toBe(p.events.join(" → "));
    // 기본 kindOf = 'happy'
    expect(p.kind).toBe("happy");
    // stepTitles 길이가 이벤트 수와 같다
    expect(p.stepTitles.length).toBe(p.events.length);
  });

  it("priority · featured 가 붙는다 (상위 25 = featured true)", () => {
    const { paths } = enumeratePaths({
      machine: toyMachine,
      EVENT_NAMES: TOY_EVENTS,
      terminalStates: TOY_TERMINALS,
    });
    expect(paths[0].priority).toBe(1);
    expect(paths[0].featured).toBe(true);
    for (let i = 0; i < paths.length; i++) {
      expect(paths[i].priority).toBe(i + 1);
      expect(paths[i].featured).toBe(i < 25);
    }
  });

  it("matchTrace 는 토이 기계로도 동작", () => {
    const { paths } = enumeratePaths({
      machine: toyMachine,
      EVENT_NAMES: TOY_EVENTS,
      terminalStates: TOY_TERMINALS,
    });
    const trace = {
      version: 1,
      id: "toy-happy",
      seed: "default",
      steps: [
        { modelEvents: ["OPEN"] },
        { modelEvents: ["CHOOSE"] },
        { modelEvents: ["PAY"] },
        { modelEvents: ["DONE"] },
      ],
    };
    const result = matchTrace(trace, paths, {
      machine: toyMachine,
      EVENT_NAMES: TOY_EVENTS,
    });
    const completes = result.filter((r) => r.complete === true);
    expect(completes.length).toBeGreaterThanOrEqual(1);
  });

  it("코어 소스에 제품 특화 문자열이 없다 (A4)", () => {
    const files = [
      resolve(CORE_DIR, "paths.mjs"),
      resolve(CORE_DIR, "match.js"),
      resolve(CORE_DIR, "expect.mjs"),
      resolve(CORE_DIR, "cli.mjs"),
    ];
    // 조립해 사용 — 소스 자체에 상표 단어 리터럴이 박히지 않도록.
    const forbidden = [
      String.fromCharCode(109,101,114,111,115),       // 'm'+'e'+'r'+'o'+'s'
      "p" + "o" + "s-" + "cd",
      "p" + "o" + "sCdMachine",
    ];
    for (const f of files) {
      const raw = readFileSync(f, "utf8");
      for (const term of forbidden) {
        const re = new RegExp("\\b" + term + "\\b", "i");
        expect(re.test(raw), `${f} 에 '${term}' 포함`).toBe(false);
      }
    }
  });

  it("CLI 가 어댑터 config 를 읽어 paths.json 을 쓴다 (장난감 어댑터)", () => {
    const outPath = resolve(TOY_DIR, "model/paths.json");
    if (existsSync(outPath)) rmSync(outPath);
    const cli = resolve(CORE_DIR, "cli.mjs");
    const out = execFileSync("node", [cli, "paths", TOY_DIR], {
      encoding: "utf8",
    });
    expect(out).toMatch(/paths\.json/);
    expect(existsSync(outPath)).toBe(true);
    const payload = JSON.parse(readFileSync(outPath, "utf8"));
    expect(payload.appId).toBe("toy-app");
    expect(payload.count).toBeGreaterThan(0);
    // featured 는 최소 하나
    expect(payload.paths.some((p) => p.featured === true)).toBe(true);
  });
});
