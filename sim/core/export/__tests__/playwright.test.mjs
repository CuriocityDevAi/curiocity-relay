// sim/core/export/playwright.mjs — 테스트.
//
// node --test 기반 (vitest 미사용 — sim/core/export/ 가 자체 완결되게).
// 검증 항목:
//   1. 기본 생성 결과의 구조 스냅샷 (describe/test 블록 · POS·CD 두 iframe · 각 단계)
//   2. pending=true 가 섞이면 테스트 전체가 test.fixme 로
//   3. 기록 step 이 testid 없으면 role+name, 그것도 없으면 raw CSS 로 폴백
//   4. 환경 2종 (fake 기본 · real 은 process.env 조회) 분기 라인 포함
//   5. 생성 결과가 node --check 통과 (tsc --noEmit 수준 문법 확인)

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { exportPlaywrightSpec } from "../playwright.mjs";

function expectTable(steps) {
  return steps.map((s, i) => ({
    n: i + 1,
    app: s.app ?? "pos",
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

test("구조 스냅샷 — describe/test 블록 · 두 iframe · 단계 · 환경 분기", () => {
  const record = minimalRecord({
    steps: [
      {
        n: 1,
        app: "pos",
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
        app: "cd",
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
      app: "pos",
      event: "OPEN",
      expect: { screen: "Main", values: {} },
      cells: ["T-01"],
    },
    {
      app: "cd",
      event: "CONFIRM",
      expect: { cd_shows: "confirm panel", values: {} },
      cells: ["T-02"],
    },
  ]);
  const text = exportPlaywrightSpec({ record, expectTable: table });

  // 머리글 · import · describe · test
  assert.match(text, /import \{ test, expect \} from '@playwright\/test';/);
  assert.match(text, /test\.describe\("sim · toy · test-record"/);
  assert.match(text, /test\("test-record"/);
  // 두 페이지 goto
  assert.match(text, /await pos\.goto\(POS_URL\);/);
  assert.match(text, /await cd\.goto\(CD_URL\);/);
  // 단계 2개
  const stepCount = (text.match(/await test\.step\(/g) ?? []).length;
  assert.equal(stepCount, 2, `단계 2개 · 실제=${stepCount}`);
  // CD 단계는 cd page 변수를 쓴다
  assert.match(text, /cd\.getByTestId\("confirm"\)\.click\(\)/);
  // fake/real 두 환경 분기 라인
  assert.match(text, /SIM_ENV === 'real'/);
  assert.match(text, /process\.env\.SIM_REAL_POS_URL/);
  assert.match(text, /process\.env\.SIM_REAL_CD_URL/);
});

test("pending=true 단계가 섞이면 테스트 전체가 test.fixme", () => {
  const record = minimalRecord({
    steps: [
      {
        n: 1,
        app: "pos",
        kind: "click",
        selector: "[data-testid=\"a\"]",
        testid: "a",
        value: null,
        modelEvents: ["A"],
      },
      {
        n: 2,
        app: "pos",
        kind: "click",
        selector: "[data-testid=\"b\"]",
        testid: "b",
        value: null,
        modelEvents: ["B"],
      },
    ],
  });
  const table = expectTable([
    { app: "pos", event: "A", expect: { values: {} } },
    { app: "pos", event: "B", expect: { values: {} }, pending: true },
  ]);
  const text = exportPlaywrightSpec({ record, expectTable: table });
  assert.match(text, /test\.fixme\(/);
  // 보통 test( 는 없어야 함 (test.describe · test.fixme · test.step 는 허용)
  const bareTest = text.match(/(?<!\.)test\((?!describe|fixme|step)/g) ?? [];
  assert.equal(bareTest.length, 0, "test( bare call 은 없어야 함");
  // pending 표식이 단계 제목에 들어간다
  assert.match(text, /2: B \(pending\)/);
});

test("testid 없으면 role+name, 둘 다 없으면 raw CSS 폴백", () => {
  const record = minimalRecord({
    steps: [
      {
        n: 1,
        app: "pos",
        kind: "click",
        // testid 없음 · role 미지정 → name 만. click 이므로 button role 추론.
        selector: "button:nth-of-type(3)",
        testid: null,
        role: null,
        name: "현금",
        value: null,
        modelEvents: ["CASH"],
      },
      {
        n: 2,
        app: "pos",
        kind: "click",
        // testid·name 다 없음 → raw CSS selector 폴백
        selector: "div.header > button.primary",
        testid: null,
        role: null,
        name: null,
        value: null,
        modelEvents: ["PRIMARY"],
      },
    ],
  });
  const table = expectTable([
    { app: "pos", event: "CASH", expect: { values: {} } },
    { app: "pos", event: "PRIMARY", expect: { values: {} } },
  ]);
  const text = exportPlaywrightSpec({ record, expectTable: table });
  // role=button, name=현금 폴백
  assert.match(text, /pos\.getByRole\("button",\s*\{\s*name:\s*"현금"/);
  // raw CSS selector 폴백
  assert.match(text, /pos\.locator\("div\.header > button\.primary"\)/);
});

test("fake dev-host URL · real env 변수명을 adapter 가 바꿀 수 있다", () => {
  const record = minimalRecord({
    steps: [
      {
        n: 1,
        app: "pos",
        kind: "click",
        selector: "[data-testid=\"x\"]",
        testid: "x",
        value: null,
        modelEvents: ["X"],
      },
    ],
  });
  const table = expectTable([{ app: "pos", event: "X", expect: { values: {} } }]);
  const text = exportPlaywrightSpec({
    record,
    expectTable: table,
    adapter: {
      fake: { posUrl: "http://sim.local/pos/", cdUrl: "http://sim.local/cd/" },
      real: {
        posEnv: "MY_POS",
        cdEnv: "MY_CD",
        posUrl: "https://app.meros.id",
        cdUrl: "https://cd.meros.id",
      },
    },
  });
  assert.match(text, /"http:\/\/sim\.local\/pos\/"/);
  assert.match(text, /"http:\/\/sim\.local\/cd\/"/);
  assert.match(text, /process\.env\.MY_POS \?\? "https:\/\/app\.meros\.id"/);
  assert.match(text, /process\.env\.MY_CD \?\? "https:\/\/cd\.meros\.id"/);
});

test("fill 동작 — value 가 있으면 click 이 아니라 fill 호출", () => {
  const record = minimalRecord({
    steps: [
      {
        n: 1,
        app: "cd",
        kind: "input",
        selector: "[data-testid=\"phone-input\"]",
        testid: "phone-input",
        value: "0811222",
        modelEvents: ["PHONE_TYPED"],
      },
    ],
  });
  const table = expectTable([
    { app: "cd", event: "PHONE_TYPED", expect: { values: {} } },
  ]);
  const text = exportPlaywrightSpec({ record, expectTable: table });
  assert.match(text, /cd\.getByTestId\("phone-input"\)\.fill\("0811222"\)/);
});

test("생성 결과가 node --check 통과 (tsc --noEmit 수준 문법)", () => {
  const record = minimalRecord({
    id: "syntax-check",
    steps: [
      {
        n: 1,
        app: "pos",
        kind: "click",
        selector: '[data-testid="x"]',
        testid: "x",
        name: "X",
        value: null,
        modelEvents: ["X"],
      },
      {
        n: 2,
        app: "cd",
        kind: "click",
        selector: null,
        testid: null,
        name: "결제 완료",
        role: "button",
        value: null,
        modelEvents: ["Y"],
      },
    ],
  });
  const table = expectTable([
    { app: "pos", event: "X", expect: { screen: 'a "b" c', values: {} } },
    { app: "cd", event: "Y", expect: { cd_shows: "line1\nline2 */", values: {} } },
  ]);
  const text = exportPlaywrightSpec({ record, expectTable: table });
  const tmp = path.join(
    os.tmpdir(),
    `sim-export-${process.pid}-${Date.now()}.mjs`,
  );
  fs.writeFileSync(tmp, text, "utf8");
  try {
    // node --check 가 통과하면 (SyntaxError 없이) exit 0.
    execFileSync(process.execPath, ["--check", tmp], { stdio: "pipe" });
  } finally {
    fs.unlinkSync(tmp);
  }
});
