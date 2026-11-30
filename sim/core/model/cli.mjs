#!/usr/bin/env node
// 설계심 · 코어 · 공용 CLI.
//
// 사용:
//   node sim/core/model/cli.mjs paths <appDir>
//     appDir = 어댑터 폴더 (예: apps/<appId> · fixtures/toy-app · 또는 리포 루트
//     기준 절대 경로). sim.config.json 을 읽고 model.js 를 불러 경로 지도를 만든
//     뒤 어댑터의 model/paths.json 에 쓴다.
//
// sim.config.json 모양:
//   { "id":"<appId>", "model": "model/machine.js", ... }
//
// 어댑터의 model 파일에서 export 하는 것:
//   - machine (xstate 기계 · 필수)
//   - EVENT_NAMES (필수)
//   - terminalStates (필수 · 경로 끝 state 이름 배열)
//   - titleOf · stepTitleOf · kindOf (선택)

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve, isAbsolute, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { enumeratePaths } from "./paths.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));

async function main() {
  const [cmd, appDirArg] = process.argv.slice(2);
  if (cmd !== "paths") {
    console.error("사용: node cli.mjs paths <appDir>");
    process.exit(2);
  }
  if (!appDirArg) {
    console.error("appDir 필요 (예: apps/<appId> 또는 절대 경로)");
    process.exit(2);
  }

  // appDir 는 sim/<appDir> 또는 sim/apps/<name> 또는 절대 경로.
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
