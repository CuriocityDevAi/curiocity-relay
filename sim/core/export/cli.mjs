#!/usr/bin/env node
// 설계심 · Playwright 대본 CLI (제품 무관).
//
// 사용: node cli.mjs <record.json> [--machine <path>] [--out <path>]
//                   [--adapter <adapter.json>]
//
// 입력:
//   record.json  — CONTRACT §7 승인 기록
//   --machine    — xstate 모델 ESM 경로. 없으면 record.app 으로 추론
//                  (sim/apps/<app>/model/machine.js).
//   --adapter    — adapter 설정 JSON (fake/real URL 등). 없으면 기본값
//
// 출력:
//   --out 지정 시 그 파일에 쓰고, 아니면 stdout.
//
// 이 CLI 는 "내보내기" 만 담당. 경로 재생·expect 테이블은 core/model/expect.mjs.

import fs from "node:fs";
import path from "node:path";
import url from "node:url";
import { exportPlaywrightSpec } from "./playwright.mjs";

const __filename = url.fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const recordPath = args._[0];
  if (!recordPath) die("record.json 경로 필요");

  const record = JSON.parse(fs.readFileSync(recordPath, "utf8"));
  const adapter = args.adapter
    ? JSON.parse(fs.readFileSync(args.adapter, "utf8"))
    : {};

  const machinePath = args.machine ?? guessMachinePath(record, recordPath);
  if (!machinePath) die("--machine 경로 지정 필요");
  const machineAbs = path.resolve(machinePath);
  if (!fs.existsSync(machineAbs)) die(`machine 파일 없음: ${machineAbs}`);
  const mod = await import(url.pathToFileURL(machineAbs).href);
  const machine = mod.machine ?? mod.default;
  if (!machine) die("machine export 없음");

  const expectTable = await buildTable({ record, machine });

  const text = exportPlaywrightSpec({ record, expectTable, adapter });
  if (args.out) {
    fs.mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true });
    fs.writeFileSync(path.resolve(args.out), text, "utf8");
    process.stderr.write(
      `wrote ${args.out} · ${text.length} bytes · ${expectTable.length} steps\n`,
    );
  } else {
    process.stdout.write(text);
  }
}

async function buildTable({ record, machine }) {
  const events = (record.steps || []).flatMap((s) =>
    Array.isArray(s.modelEvents) ? s.modelEvents : [],
  );
  const states = new Array(events.length + 1).fill("<unknown>");
  const dummyPath = {
    id: record.id ?? "record-path",
    events,
    states,
    cells: [],
  };
  const expectUrl = url.pathToFileURL(
    path.resolve(__dirname, "..", "model", "expect.mjs"),
  ).href;
  const { buildExpectTable } = await import(expectUrl);
  return buildExpectTable({ path: dummyPath, machine, approved: record });
}

function guessMachinePath(record, recordPath) {
  if (!record.app) return null;
  const recAbs = path.resolve(recordPath);
  const match = /^(.*\/sim\/apps\/[^/]+)\//.exec(recAbs);
  if (match) {
    const cand = path.join(match[1], "model", "machine.js");
    if (fs.existsSync(cand)) return cand;
  }
  return null;
}

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      out[a.slice(2)] = argv[i + 1];
      i++;
    } else out._.push(a);
  }
  return out;
}

function die(msg) {
  process.stderr.write(`cli: ${msg}\n`);
  process.exit(2);
}

main().catch((err) => {
  process.stderr.write(`cli 실패: ${err?.stack ?? err}\n`);
  process.exit(1);
});
