import { describe, it, expect } from "vitest";
import { enumeratePaths } from "../paths.mjs";
import { matchTrace } from "../match.js";
import { posCdMachine } from "../machine.js";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

describe("경로 생성", () => {
  it("두 번 돌려도 id · 개수가 같다 (결정성)", () => {
    const a = enumeratePaths();
    const b = enumeratePaths();
    expect(b.paths.length).toBe(a.paths.length);
    const aIds = a.paths.map((p) => p.id).sort();
    const bIds = b.paths.map((p) => p.id).sort();
    expect(bIds).toEqual(aIds);
  });

  it("설계서의 결정됨 칸이 최소 한 경로에 등장한다", () => {
    const DETERMINED_CELLS = loadDeterminedCellIds();
    const { paths } = enumeratePaths();
    const covered = new Set();
    for (const p of paths) for (const c of p.cells) covered.add(c);
    const missing = DETERMINED_CELLS.filter((c) => !covered.has(c));
    if (missing.length) {
      console.log("미커버 칸:", missing);
    }
    expect(missing).toEqual([]);
  });
});

describe("matchTrace", () => {
  it("기본 판매 샘플 기록은 complete=true 인 경로가 하나 존재", () => {
    const { paths } = enumeratePaths();
    // 기본 판매: 시작 → 상품 → 현금 → 결제완료 → Hand over → 다음손님
    // 기본 판매 샘플: ITEM_ADDED 는 self-loop 라 simple-path 에서 생략되므로
    // 기록에서도 뺀다 (설계서 cell PAY-BUILD-01 은 building_none 머물기 자체로
    // 충족). HAND_OVER 로 handover_finished 경유 후 NEXT_CUSTOMER.
    const trace = {
      version: 1,
      id: "sample-basic",
      seed: "default",
      steps: [
        { modelEvents: ["SESSION_OPENED"] },
        { modelEvents: ["TENDER_CASH"] },
        { modelEvents: ["CASH_PAID"] },
        { modelEvents: ["HAND_OVER"] },
        { modelEvents: ["NEXT_CUSTOMER"] },
      ],
    };
    const result = matchTrace(trace, paths);
    const completes = result.filter((r) => r.complete === true);
    expect(completes.length).toBeGreaterThanOrEqual(1);
  });

  it("엉뚱한 이벤트는 unexpected 반환", () => {
    const { paths } = enumeratePaths();
    const trace = {
      version: 1,
      id: "sample-unexpected",
      seed: "default",
      steps: [
        { modelEvents: ["SESSION_OPENED"] },
        { modelEvents: ["ITEM_ADDED"] },
        { modelEvents: ["UNICORN_DANCE"] },
      ],
    };
    const result = matchTrace(trace, paths);
    const unexpected = result.find((r) => r.unexpected);
    expect(unexpected).toBeDefined();
    expect(unexpected.unexpected.event).toBe("UNICORN_DANCE");
    expect(unexpected.unexpected.step).toBe(2);
  });

  it("초기 상태에서 받을 수 없는 이벤트도 unexpected", () => {
    const { paths } = enumeratePaths();
    // ITEM_ADDED 는 idle 에서 받지 못함 (SESSION_OPENED 로 먼저 building 가야함).
    const trace = {
      version: 1,
      id: "sample-wrong-order",
      seed: "default",
      steps: [{ modelEvents: ["ITEM_ADDED"] }],
    };
    const result = matchTrace(trace, paths);
    const unexpected = result.find((r) => r.unexpected);
    expect(unexpected).toBeDefined();
    expect(unexpected.unexpected.state).toBe("idle");
  });
});

// ────────────────────────────────────────────────────────────────────────
//  헬퍼: pos-cd-sync.yaml 에서 결정됨 칸 id 만 뽑기.
// ────────────────────────────────────────────────────────────────────────
function loadDeterminedCellIds() {
  // specs/flows/pos-cd-sync.yaml 는 상대 경로. 테스트 실행 위치가 model/ 이므로
  // repo root 를 찾아 올라간다.
  const yamlPath = resolve(__dirname, "..", "..", "..", "..", "..", "specs", "flows", "pos-cd-sync.yaml");
  const raw = readFileSync(yamlPath, "utf8");
  const ids = [];
  const idRe = /^\s*-\s*id:\s*(PAY-[A-Z0-9-]+)/gm;
  const blocks = raw.split(/(?=^\s*-\s*id:\s*PAY-)/m);
  for (const b of blocks) {
    const m = idRe.exec(b);
    idRe.lastIndex = 0;
    if (!m) continue;
    const id = m[1];
    // status 블록 추출. "status: 결정됨" 이어야 포함.
    const statusMatch = /status:\s*([^\n]+)/.exec(b);
    if (!statusMatch) continue;
    if (statusMatch[1].trim() !== "결정됨") continue;
    // code: "미구현..." 이면 flow 모델 미반영 칸(다) → 커버리지 대상 제외.
    if (/^\s+code:\s*"미구현/m.test(b)) continue;
    ids.push(id);
  }
  return ids;
}
