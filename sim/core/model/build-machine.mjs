#!/usr/bin/env node
// sim/core/model/build-machine.mjs
// flow yaml → XState v5 machine.js 생성기.
// 앱 이름·업무 용어 하드코딩 없음 (A4). 스키마만 안다.
//
// 사용:
//   node sim/core/model/build-machine.mjs <appDir>
//   appDir = apps/<appId> (예: sim/apps/meros-pos-cd) 또는 절대 경로
//
// 입력:
//   <appDir>/sim.config.json   — flow 경로·model 출력 경로 취득
//   <appDir>/flow/<name>.yaml  — 흐름 명세 (flow.schema.json 형식 + 비표준 필드)
//
// 출력:
//   <appDir>/model/machine.js  — AUTO-GENERATED 헤더 포함

import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { resolve, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const __dirname = dirname(fileURLToPath(import.meta.url));
// js-yaml: node_modules 에서 require
const require = createRequire(import.meta.url);
const yaml = require("js-yaml");

// ──────────────────────────────────────────────────────────────────────────────
// ID 변환: UPPER-KEBAB-CASE → snake_case
// ──────────────────────────────────────────────────────────────────────────────
function idToSnake(id) {
  return id.toLowerCase().replace(/-/g, "_");
}

// kebab-case → camelCase (기계 별칭 생성용)
function kebabToCamel(str) {
  return str.replace(/-([a-z0-9])/gi, (_, c) => c.toUpperCase());
}

// ──────────────────────────────────────────────────────────────────────────────
// JS 리터럴 직렬화 (JSON.stringify 대체 · 한국어 escaping 없이)
// ──────────────────────────────────────────────────────────────────────────────
function jsStr(s) {
  if (typeof s !== "string") return JSON.stringify(s);
  // escape 필수 문자만 처리 · 한국어 unicode escape 안 함
  return '"' + s
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\r") + '"';
}

function jsVal(v) {
  if (v === null || v === undefined) return "null";
  if (typeof v === "string") return jsStr(v);
  if (typeof v === "boolean") return String(v);
  if (typeof v === "number") return String(v);
  if (Array.isArray(v)) return "[" + v.map(jsVal).join(", ") + "]";
  if (typeof v === "object") {
    const entries = Object.entries(v).map(([k, val]) => `${k}: ${jsVal(val)}`);
    return "{ " + entries.join(", ") + " }";
  }
  return JSON.stringify(v);
}

// ──────────────────────────────────────────────────────────────────────────────
// 메인
// ──────────────────────────────────────────────────────────────────────────────
async function main() {
  const appDirArg = process.argv[2];
  if (!appDirArg) {
    console.error("사용: node build-machine.mjs <appDir>");
    process.exit(1);
  }

  const appDir = resolve(process.cwd(), appDirArg);
  const configPath = resolve(appDir, "sim.config.json");
  const config = JSON.parse(readFileSync(configPath, "utf8"));

  // flow YAML 경로 결정
  let yamlPath;
  if (config.flow_yaml) {
    yamlPath = resolve(appDir, config.flow_yaml);
  } else {
    const flowDir = resolve(appDir, "flow");
    const yamls = readdirSync(flowDir).filter(f => f.endsWith(".yaml") || f.endsWith(".yml"));
    if (!yamls.length) {
      console.error("flow/*.yaml 없음 — sim.config.json 에 flow_yaml 필드 추가 필요");
      process.exit(1);
    }
    yamlPath = resolve(flowDir, yamls[0]);
  }

  const yamlText = readFileSync(yamlPath, "utf8");
  const flow = yaml.load(yamlText);

  if (!flow || !flow.steps) {
    console.error("flow.steps 없음 — YAML 파싱 실패");
    process.exit(1);
  }

  const steps = flow.steps;
  const stateSteps = steps.filter(s => s.kind === "state");
  if (!stateSteps.length) {
    console.error("kind=state 인 step 없음");
    process.exit(1);
  }

  // initial state
  const initialStep = stateSteps.find(s => s.is_initial) || stateSteps[0];
  const initialName = idToSnake(initialStep.id);

  // ── 상태 JS 코드 생성
  const stateEntries = stateSteps.map(step => {
    const name = idToSnake(step.id);
    const expect = step.expect || {};
    const specRefs = Array.isArray(step.spec_refs) ? step.spec_refs : [];
    const isTerminal = step.is_terminal === true;
    const isUndecided = step.undecided === true;
    const transitions = step.next || [];

    // expect 필드
    const expectLines = Object.entries(expect)
      .map(([k, v]) => `          ${k}: ${jsStr(v)},`);

    // meta 블록
    const metaLines = [
      `        expect: {`,
      ...expectLines,
      `        },`,
      `        spec_refs: ${jsVal(specRefs)},`,
    ];
    if (isUndecided) metaLines.push(`        undecided: true,`);
    if (isTerminal) metaLines.push(`        terminal: true,`);

    // on 이벤트 맵
    const onEntries = transitions
      .filter(t => t.on_event)
      .map(t => `        ${t.on_event}: ${jsStr(idToSnake(t.to))},`);

    const lines = [
      `    ${name}: {`,
      `      meta: {`,
      ...metaLines,
      `      },`,
    ];

    if (isTerminal) {
      lines.push(`      type: "final",`);
    } else if (onEntries.length > 0) {
      lines.push(`      on: {`);
      lines.push(...onEntries);
      lines.push(`      },`);
    } else {
      lines.push(`      on: {},`);
    }

    lines.push(`    },`);
    return lines.join("\n");
  });

  // ── EVENT_NAMES: on_event 에서 수집 + extra_events 병합 (중복 제거 · 순서 보존)
  const eventSet = new Set();
  for (const step of stateSteps) {
    for (const t of (step.next || [])) {
      if (t.on_event) eventSet.add(t.on_event);
    }
  }
  // extra_events: 흐름에서 사용하지 않지만 EVENT_NAMES 에 포함해야 하는 이벤트
  if (Array.isArray(flow.extra_events)) {
    for (const e of flow.extra_events) eventSet.add(e);
  }
  const eventNames = Array.from(eventSet);

  // ── 파일 헤더 · 본문
  const flowId = flow.flow_id || basename(yamlPath, ".yaml");
  // machine_id: XState 기계 id (flow_id 와 별도로 지정 가능)
  const machineId = flow.machine_id || flowId;
  const yamlRel = `flow/${basename(yamlPath)}`;

  // 어댑터 하위 호환 별칭: machine_id(kebab) → camelCase + "Machine"
  const machineAlias = kebabToCamel(machineId) + "Machine";

  const lines = [
    `// AUTO-GENERATED from ${yamlRel} — 손으로 고치지 말 것`,
    `// 생성: node sim/core/model/build-machine.mjs ${appDirArg}`,
    ``,
    `import { setup } from "xstate";`,
    `export { EVENT_KO, titleOf, stepTitleOf, kindOf, terminalStates } from "./titles.js";`,
    ``,
    `export const EVENT_NAMES = [`,
    ...eventNames.map(e => `  ${jsStr(e)},`),
    `];`,
    ``,
    `export const machine = setup({`,
    `  types: {`,
    `    events: {},`,
    `    context: {},`,
    `  },`,
    `}).createMachine({`,
    `  id: ${jsStr(machineId)},`,
    `  initial: ${jsStr(initialName)},`,
    `  states: {`,
    stateEntries.join("\n\n"),
    `  },`,
    `});`,
    ``,
    `export const ${machineAlias} = machine;`,
    `export default machine;`,
  ];

  const machineCode = lines.join("\n") + "\n";

  const outPath = resolve(appDir, config.model || "model/machine.js");
  writeFileSync(outPath, machineCode, "utf8");
  console.log(`[build-machine] 완료: ${outPath}`);
  console.log(`[build-machine] 상태 ${stateSteps.length}개 · 이벤트 ${eventNames.length}개`);
}

main().catch(err => { console.error(err); process.exit(1); });
