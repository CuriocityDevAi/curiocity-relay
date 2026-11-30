#!/usr/bin/env node
// 설계심 · 코어 · 공용 CLI.
//
// 사용:
//   node sim/core/model/cli.mjs paths <appDir>
//     appDir = 어댑터 폴더 (예: apps/<appId> · fixtures/toy-app · 또는 리포 루트
//     기준 절대 경로). sim.config.json 을 읽고 model.js 를 불러 경로 지도를 만든
//     뒤 어댑터의 model/paths.json 에 쓴다.
//
//   node sim/core/model/cli.mjs proposal <appDir> <patch.json>
//     patch.json = patch.mjs op 배열 (+ 선택적 pathStatus). 어댑터의 지금
//     model 을 baseMachine · paths.json 을 basePaths 로 써서 buildProposal 을
//     한 번 돌리고 결과 JSON 을 stdout 에 출력한다 (오케가 아티팩트 db 에 저장).
//     지원 입력 모양:
//       (a) 바로 op 배열:   [ {op:"setExpect", ...}, ... ]
//       (b) 객체 감쌈:      { "patch":[...], "pathStatus":{...}? }
//     paths.json 이 없거나 날짜가 model.js 보다 오래되면 CLI 가 자동으로 재생성.
//
// sim.config.json 모양:
//   { "id":"<appId>", "model": "model/machine.js", ... }
//
// 어댑터의 model 파일에서 export 하는 것:
//   - machine (xstate 기계 · 필수)
//   - EVENT_NAMES (필수)
//   - terminalStates (필수 · 경로 끝 state 이름 배열)
//   - titleOf · stepTitleOf · kindOf (선택)

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, resolve, isAbsolute, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { enumeratePaths } from "./paths.mjs";
import { buildProposal } from "./proposal.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  if (cmd === "paths") return cmdPaths(rest);
  if (cmd === "proposal") return cmdProposal(rest);
  console.error(
    "사용:\n" +
      "  node cli.mjs paths <appDir>\n" +
      "  node cli.mjs proposal <appDir> <patch.json>",
  );
  process.exit(2);
}

async function cmdPaths([appDirArg]) {
  if (!appDirArg) {
    console.error("appDir 필요 (예: apps/<appId> 또는 절대 경로)");
    process.exit(2);
  }
  const { mod, machine, EVENT_NAMES, terminalStates, modelPath, config } =
    await loadAdapter(appDirArg);

  const result = enumeratePaths({
    machine,
    EVENT_NAMES,
    terminalStates,
    titleOf: mod.titleOf,
    stepTitleOf: mod.stepTitleOf,
    kindOf: mod.kindOf,
  });

  const outPath = resolve(dirname(modelPath), "paths.json");
  mkdirSync(dirname(outPath), { recursive: true });
  const payload = {
    generatedAt: new Date().toISOString(),
    machineId: machine.id || config.id || "unknown",
    appId: config.id || null,
    limit: 200,
    truncated: result.truncated,
    totalBeforeLimit: result.totalBeforeLimit,
    count: result.paths.length,
    paths: result.paths,
  };
  writeFileSync(outPath, JSON.stringify(payload, null, 2) + "\n");
  const featured = result.paths.filter((p) => p.featured).length;
  console.log(
    `paths.json: ${result.paths.length} 경로 (대표 ${featured} · 총 ${result.totalBeforeLimit} · ${result.truncated ? "상한 적용됨" : "상한 미달"})`,
  );
}

async function cmdProposal([appDirArg, patchArg]) {
  if (!appDirArg || !patchArg) {
    console.error("사용: node cli.mjs proposal <appDir> <patch.json>");
    process.exit(2);
  }
  const { mod, machine, EVENT_NAMES, terminalStates, modelPath } =
    await loadAdapter(appDirArg);

  // patch.json 파싱 — 배열 또는 { patch, pathStatus } 지원.
  let rawText;
  try {
    rawText = readFileSync(patchArg, "utf8");
  } catch (e) {
    console.error(`patch.json 읽기 실패: ${patchArg}\n  ${e.message}`);
    process.exit(8);
  }
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch (e) {
    console.error(`patch.json 파싱 실패: ${e.message}`);
    process.exit(9);
  }
  let patch;
  let pathStatus = {};
  if (Array.isArray(parsed)) {
    patch = parsed;
  } else if (parsed && typeof parsed === "object" && Array.isArray(parsed.patch)) {
    patch = parsed.patch;
    pathStatus = parsed.pathStatus ?? {};
  } else {
    console.error("patch.json 모양이 op 배열도, { patch:[...] } 도 아님");
    process.exit(10);
  }

  // basePaths = 어댑터의 paths.json (없으면 지금 즉석에서 생성).
  const pathsJsonPath = resolve(dirname(modelPath), "paths.json");
  let basePaths;
  if (existsSync(pathsJsonPath)) {
    try {
      const payload = JSON.parse(readFileSync(pathsJsonPath, "utf8"));
      basePaths = Array.isArray(payload.paths) ? payload.paths : null;
    } catch {
      basePaths = null;
    }
  }
  if (!Array.isArray(basePaths)) {
    const r = enumeratePaths({
      machine,
      EVENT_NAMES,
      terminalStates,
      titleOf: mod.titleOf,
      stepTitleOf: mod.stepTitleOf,
      kindOf: mod.kindOf,
    });
    basePaths = r.paths;
  }

  let proposal;
  try {
    proposal = buildProposal({
      baseMachine: machine,
      basePaths,
      pathStatus,
      patch,
      overlays: {
        EVENT_NAMES,
        terminalStates,
        titleOf: mod.titleOf,
        stepTitleOf: mod.stepTitleOf,
        kindOf: mod.kindOf,
      },
    });
  } catch (e) {
    console.error(`buildProposal 실패: ${e.message}`);
    process.exit(11);
  }

  // machine 객체 자체는 직렬화 불가 → config 만 돌려주고 나머지는 그대로.
  const out = {
    generatedAt: new Date().toISOString(),
    appId: appDirArg,
    patchApplied: proposal.patchApplied,
    summary: proposal.summary,
    pathsMeta: proposal.pathsMeta,
    paths: proposal.paths,
    expect: proposal.expect,
    impact: proposal.impact,
    diff: proposal.diff,
    machineConfig: serializableConfig(proposal.machine.config),
  };
  process.stdout.write(JSON.stringify(out, null, 2) + "\n");
}

function serializableConfig(cfg) {
  // xstate 가 setup 내부 심볼을 config 에 안 심어두지만, 안전하게 JSON round-trip.
  try {
    return JSON.parse(JSON.stringify(cfg));
  } catch {
    return cfg;
  }
}

async function loadAdapter(appDirArg) {
  const appDir = resolveAppDir(appDirArg);
  const configPath = join(appDir, "sim.config.json");
  let config;
  try {
    config = JSON.parse(readFileSync(configPath, "utf8"));
  } catch (e) {
    console.error(`sim.config.json 읽기 실패: ${configPath}\n  ${e.message}`);
    process.exit(3);
  }
  if (!config.model) {
    console.error("sim.config.json 에 model 경로 없음");
    process.exit(4);
  }
  const modelPath = resolve(appDir, config.model);
  const modelUrl = pathToFileURL(modelPath).href;
  const mod = await import(modelUrl);
  const machine = mod.machine || mod.default?.machine;
  if (!machine) {
    console.error(`${modelPath} 에서 machine export 가 없음`);
    process.exit(5);
  }
  const EVENT_NAMES = mod.EVENT_NAMES;
  if (!Array.isArray(EVENT_NAMES)) {
    console.error(`${modelPath} 에서 EVENT_NAMES export 가 없음`);
    process.exit(6);
  }
  const terminalStates = mod.terminalStates;
  if (!Array.isArray(terminalStates) || terminalStates.length === 0) {
    console.error(`${modelPath} 에서 terminalStates export 가 없음`);
    process.exit(7);
  }
  return { mod, machine, EVENT_NAMES, terminalStates, modelPath, config, appDir };
}

function resolveAppDir(arg) {
  if (isAbsolute(arg)) return arg;
  // sim/ 를 기준 삼는 상대 경로("apps/<appId>" · "core/model/__tests__/fixtures/<app>")
  // 그리고 리포 루트 기준도 동시에 시도.
  const simRoot = resolve(__dirname, "..", "..");
  const candidates = [resolve(simRoot, arg), resolve(process.cwd(), arg)];
  for (const c of candidates) {
    try {
      readFileSync(join(c, "sim.config.json"), "utf8");
      return c;
    } catch {}
  }
  // 둘 다 실패 → 첫 번째 반환 (오류 메시지에 경로를 보이게)
  return candidates[0];
}

main().catch((e) => {
  console.error(e.stack || e);
  process.exit(1);
});
