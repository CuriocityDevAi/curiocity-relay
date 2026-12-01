// sim/core/export/playwright.mjs — 테스트.
//
// node --test 기반 (vitest 미사용 — sim/core/export/ 가 자체 완결되게).
// 검증 항목:
//   1. 기본 생성 결과의 구조 스냅샷 (describe/test 블록 · 레인별 iframe · 각 단계)
//   2. pending=true 가 섞이면 테스트 전체가 test.fixme 로
//   3. 기록 step 이 testid 없으면 role+name, 그것도 없으면 raw CSS 로 폴백
//   4. 환경 2종 (fake 기본 · real 은 process.env 조회) 분기 라인 포함
//   5. 생성 결과가 node --check 통과 (tsc --noEmit 수준 문법 확인)
//
// R-α4 · M0-1201-M: 테스트 데이터는 앱 이름 없이 가상 레인(laneA/laneB)으로.

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { exportPlaywrightSpec } from "../playwright.mjs";

const TOY_ADAPTER = {
  lanes: [
    {
      id: "la", pageVar: "la",
      fakeUrl: "http://localhost:8093/la/",
      realEnv: "SIM_REAL_LA_URL", realFallback: "",
      viewport: { w: 1194, h: 834 },
    },
    {
      id: "lb", pageVar: "lb",
      fakeUrl: "http://localhost:8093/lb/",
      realEnv: "SIM_REAL_LB_URL", realFallback: "",
      viewport: { w: 800, h: 1280 },
    },
  ],
  assertTimeoutMs: 1234,
};

function expectTable(steps) {
  return steps.map((s, i) => ({
    n: i + 1,
    app: s.app ?? "la",
    action: s.action ?? null,
    expect: s.expect ?? {},
    cells: s.cells ?? [],
    event: s.event ?? "EV",
    state: s.state ?? "unknown",
    ...(s.pending ? { pending: true } : {}),
  }));
}

function minimalRecord(overrides = {}) {
  return {
    version: 1,
    id: "test-record",
    app: "toy",
    seed: "none",
    steps: [],
    ...overrides,
  };
}

test("구조 스냅샷 — describe/test 블록 · 두 레인 iframe · 단계 · 환경 분기", () => {
  const record = minimalRecord({
    steps: [
      {
        n: 1,
        app: "la",
        kind: "click",
        selector: "[data-testid=\"open\"]",
        testid: "open",
        name: "Open",
        value: null,
        screen: "Main",
        modelEvents: ["OPEN"],
      },
      {
        n: 2,
        app: "lb",
        kind: "click",
        selector: "[data-testid=\"confirm\"]",
        testid: "confirm",
        name: "Confirm",
        value: null,
        screen: "Confirm",
        modelEvents: ["CONFIRM"],
      },
    ],
  });
  const table = expectTable([
    {
      app: "la",
      event: "OPEN",
      expect: { screen: "Main", values: {} },
      cells: ["T-01"],
    },
    {
      app: "lb",
      event: "CONFIRM",
      expect: { lane_shows: "confirm panel", values: {} },
      cells: ["T-02"],
    },
  ]);
  const text = exportPlaywrightSpec({ record, expectTable: table, adapter: TOY_ADAPTER });
  // 머리글 주석
  assert.match(text, /설계심 생성 대본/);
  // 환경 분기
  assert.match(text, /const SIM_ENV = process\.env\.SIM_ENV \?\? 'fake';/);
  assert.match(text, /SIM_REAL_LA_URL/);
  assert.match(text, /SIM_REAL_LB_URL/);
  // 레인 두 개 열림
  assert.match(text, /const la = await laCtx\.newPage\(\);/);
  assert.match(text, /const lb = await lbCtx\.newPage\(\);/);
  assert.match(text, /await la\.goto\(LA_URL\);/);
  assert.match(text, /await lb\.goto\(LB_URL\);/);
  // describe/test 블록
  assert.match(text, /test\.describe\("sim · toy · test-record"/);
  assert.match(text, /test\("test-record"/);
  // 각 단계
  assert.match(text, /test\.step\("1: OPEN"/);
  assert.match(text, /test\.step\("2: CONFIRM"/);
  assert.match(text, /la\.getByTestId\("open"\)/);
  assert.match(text, /lb\.getByTestId\("confirm"\)/);
  // 뷰포트
  assert.match(text, /viewport: \{ width: 1194, height: 834 \}/);
  assert.match(text, /viewport: \{ width: 800, height: 1280 \}/);
});

test("pending=true 가 섞이면 test.fixme 로 전환", () => {
  const record = minimalRecord({
    steps: [
      {
        n: 1,
        app: "la",
        kind: "click",
        selector: "[data-testid=\"a\"]",
        testid: "a",
        modelEvents: ["A"],
      },
      {
        n: 2,
        app: "la",
        kind: "click",
        selector: "[data-testid=\"b\"]",
        testid: "b",
        modelEvents: ["B"],
      },
    ],
  });
  const table = expectTable([
    { app: "la", event: "A", expect: { values: {} } },
    { app: "la", event: "B", expect: { values: {} }, pending: true },
  ]);
  const text = exportPlaywrightSpec({ record, expectTable: table, adapter: TOY_ADAPTER });
  assert.match(text, /test\.fixme\(/);
  assert.doesNotMatch(text, /\n\s*test\("test-record"/);
});

test("testid 없으면 role+name 폴백 · 그것도 없으면 raw CSS", () => {
  const record = minimalRecord({
    steps: [
      {
        n: 1,
        app: "la",
        kind: "click",
        selector: "div.header > button.primary",
        testid: null,
        name: "Submit",
        role: "button",
        modelEvents: ["CASH"],
      },
      {
        n: 2,
        app: "la",
        kind: "click",
        selector: "div.header > button.primary",
        testid: null,
        name: null,
        modelEvents: ["PRIMARY"],
      },
    ],
  });
  const table = expectTable([
    { app: "la", event: "CASH", expect: { values: {} } },
    { app: "la", event: "PRIMARY", expect: { values: {} } },
  ]);
  const text = exportPlaywrightSpec({ record, expectTable: table, adapter: TOY_ADAPTER });
  // role+name 폴백
  assert.match(text, /la\.getByRole\("button",\s*\{\s*name:\s*"Submit"/);
  // raw CSS 폴백
  assert.match(text, /la\.locator\("div\.header > button\.primary"\)/);
});

test("환경 2종 분기 — fake 기본 · real 은 env 조회", () => {
  const record = minimalRecord({
    steps: [{ n: 1, app: "la", kind: "click", selector: "x", testid: "x", modelEvents: ["X"] }],
  });
  const table = expectTable([{ app: "la", event: "X", expect: { values: {} } }]);
  const adapter = {
    lanes: [
      {
        id: "la", pageVar: "la",
        fakeUrl: "http://sim.local/la/",
        realEnv: "MY_LA", realFallback: "https://a.example.id",
        viewport: { w: 1024, h: 768 },
      },
      {
        id: "lb", pageVar: "lb",
        fakeUrl: "http://sim.local/lb/",
        realEnv: "MY_LB", realFallback: "https://b.example.id",
        viewport: { w: 800, h: 600 },
      },
    ],
  };
  const text = exportPlaywrightSpec({ record, expectTable: table, adapter });
  assert.match(text, /"http:\/\/sim\.local\/la\/"/);
  assert.match(text, /"http:\/\/sim\.local\/lb\/"/);
  assert.match(text, /process\.env\.MY_LA \?\? "https:\/\/a\.example\.id"/);
  assert.match(text, /process\.env\.MY_LB \?\? "https:\/\/b\.example\.id"/);
});

test("생성 결과가 node --check 통과", () => {
  const record = minimalRecord({
    steps: [
      {
        n: 1,
        app: "la",
        kind: "click",
        selector: "[data-testid=\"x\"]",
        testid: "x",
        name: "X",
        modelEvents: ["X"],
      },
    ],
  });
  const table = expectTable([{ app: "la", event: "X", expect: { values: {} } }]);
  const text = exportPlaywrightSpec({ record, expectTable: table, adapter: TOY_ADAPTER });

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sim-playwright-"));
  const fp = path.join(tmp, "generated.mjs");
  // 간단히 import 구문을 주석 처리해 문법만 확인 (node --check 는 ESM 임포트 해석 안 함).
  const stripped = text.replace(/^import .*;$/m, "// import stripped for syntax check");
  fs.writeFileSync(fp, stripped);

  try {
    execFileSync(process.execPath, ["--check", fp], { stdio: "pipe" });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("특수문자가 포함된 식별자는 JSON 문자열로 안전하게 이스케이프된다", () => {
  const record = minimalRecord({
    steps: [
      {
        n: 1,
        app: "la",
        kind: "click",
        selector: "button",
        testid: null,
        name: "따옴표 \"포함\" 이름",
        role: "button",
        modelEvents: ["X"],
      },
    ],
  });
  const table = expectTable([
    { app: "la", event: "X", expect: { screen: 'a "b" c', values: {} } },
  ]);
  const text = exportPlaywrightSpec({ record, expectTable: table, adapter: TOY_ADAPTER });
  // 따옴표가 포함된 문자열이 JSON 으로 이스케이프되어 들어감
  assert.match(text, /name:\s*"따옴표 \\"포함\\" 이름"/);
  // 주석 내 */ 이스케이프 (안 깨짐)
  assert.doesNotMatch(text, /\*\//);
});
