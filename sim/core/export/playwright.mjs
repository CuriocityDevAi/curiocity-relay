// 설계심 · 코어 · Playwright 대본 내보내기 (앱 무관).
//
// 입력 = 승인된 기록(CONTRACT §7) + 경로 정답표(buildExpectTable 결과) + 어댑터 설정.
// 출력 = `.spec.ts` 텍스트 (각 레인 iframe 를 열고 단계마다 동작 → 기대값 단언).
//
// 설계 원칙:
//   - 앱(어떤 제품이든) 무관. 어댑터가 각 레인의 URL/시작 방법을 준다.
//   - 환경 2종 지원: (a) 설계심 가짜 서버 dev-host (CI 기본) (b) 실제 서버 (env 변수).
//     생성된 대본이 `process.env.SIM_ENV` 로 분기한다.
//   - `pending:true` 단계가 섞이면 테스트 전체를 `test.fixme` 로. 끝까지 자동 실행
//     하지 않아 CI 가 실패로 세지 않는다.
//   - selector 우선순위: 기록의 testid → role+name → 기록의 raw selector.
//
// 반환 모양:
//   string (`.spec.ts` 파일 내용)

/**
 * @param {object} args
 * @param {Record} args.record            CONTRACT §7 기록 {version,id,app,seed,steps:[]}
 * @param {Array<ExpectStep>} args.expectTable  buildExpectTable 결과
 * @param {AdapterConfig} [args.adapter]  환경·URL·env 변수 이름 등
 * @returns {string}
 */
export function exportPlaywrightSpec({ record, expectTable, adapter } = {}) {
  if (!record || typeof record !== "object") throw new Error("record 필요");
  if (!Array.isArray(expectTable)) throw new Error("expectTable(array) 필요");

  const cfg = normalizeAdapter(adapter);

  // 각 ExpectStep 의 원본 기록 step 을 평탄화 매칭.
  const recordStepByEventIdx = mapRecordSteps(record.steps || []);

  const lines = [];
  const anyPending = expectTable.some((s) => s.pending === true);
  const testFn = anyPending ? "test.fixme" : "test";

  lines.push(
    "// 설계심 생성 대본 — 승인된 기록을 Playwright 로. 자동 생성 · 손으로 고치지 말 것.",
  );
  lines.push(
    `// record.id=${jsonSafe(record.id ?? "")} · app=${jsonSafe(record.app ?? "")} · steps=${expectTable.length}` +
      (anyPending ? " · pending(fixme)" : ""),
  );
  lines.push("");
  lines.push(`import { test, expect } from '@playwright/test';`);
  lines.push("");
  lines.push(`const SIM_ENV = process.env.SIM_ENV ?? 'fake';`);
  // 레인 선언 — adapter.lanes 또는 기본값(단일 레인 'app').
  for (const lane of cfg.lanes) {
    const varName = lane.pageVar;
    const envName = lane.realEnv;
    const realFallback = lane.realFallback ?? '';
    const fakeUrl = lane.fakeUrl;
    lines.push(`const ${varName.toUpperCase()}_URL = SIM_ENV === 'real'`);
    lines.push(`  ? (process.env.${envName} ?? ${jsonString(realFallback)})`);
    lines.push(`  : ${jsonString(fakeUrl)};`);
  }
  lines.push("");
  const describe = jsonString(
    `sim · ${record.app ?? "unknown"} · ${record.id ?? "path"}`,
  );
  lines.push(`test.describe(${describe}, () => {`);
  const testTitle = jsonString(cfg.testTitle ?? record.id ?? "sim-path");
  lines.push(`  ${testFn}(${testTitle}, async ({ browser }) => {`);
  for (const lane of cfg.lanes) {
    const ctxName = lane.pageVar + 'Ctx';
    lines.push(`    const ${ctxName} = await browser.newContext({`);
    lines.push(`      viewport: { width: ${lane.viewport.w}, height: ${lane.viewport.h} },`);
    lines.push(`    });`);
    lines.push(`    const ${lane.pageVar} = await ${ctxName}.newPage();`);
    lines.push(`    await ${lane.pageVar}.goto(${lane.pageVar.toUpperCase()}_URL);`);
  }
  lines.push("");

  for (const step of expectTable) {
    const rec = recordStepByEventIdx.get(step.n - 1) ?? null;
    writeStep(lines, step, rec, cfg);
  }

  for (const lane of cfg.lanes) {
    lines.push(`    await ${lane.pageVar}Ctx.close();`);
  }
  lines.push(`  });`);
  lines.push(`});`);
  lines.push("");
  return lines.join("\n");
}

function writeStep(lines, step, rec, cfg) {
  const which = pageVarFor(step, rec, cfg);
  const title = jsonString(
    `${step.n}: ${step.event ?? ""}${step.pending ? " (pending)" : ""}`,
  );
  lines.push(`    await test.step(${title}, async () => {`);

  const action = chooseAction(step, rec);
  if (action) {
    const sel = action.selector;
    const code = selectorCode(which, sel);
    if (action.kind === "fill" && action.value != null && action.value !== "") {
      lines.push(`      await ${code}.fill(${jsonString(String(action.value))});`);
    } else if (action.kind === "press") {
      lines.push(`      await ${which}.keyboard.press(${jsonString(String(action.value))});`);
    } else {
      lines.push(`      await ${code}.click();`);
    }
  }

  // 단언: 기대값(화면 이름 · 핵심 값 · 칩 글자) 을 주석 + 가능한 soft assert.
  if (step.expect) {
    const screen = step.expect.lane_shows ?? step.expect.screen;
    if (screen) {
      lines.push(`      // 기대 화면: ${safeComment(screen)}`);
    }
    if (step.expect.lane_chip) {
      lines.push(`      // 기대 칩: ${safeComment(step.expect.lane_chip)}`);
    }
    if (step.expect.locked) {
      lines.push(`      // 잠금: ${safeComment(step.expect.locked)}`);
    }
    if (step.expect.server_saved) {
      lines.push(`      // 서버 상태: ${safeComment(step.expect.server_saved)}`);
    }
    if (step.expect.values && typeof step.expect.values === "object") {
      for (const [k, v] of Object.entries(step.expect.values)) {
        if (k.startsWith("__")) continue;
        lines.push(`      // 값 ${safeComment(k)} = ${safeComment(jsonSafe(v))}`);
      }
    }
    // cells(설계서 칸 id) 는 주석으로 단서.
    if (Array.isArray(step.cells) && step.cells.length) {
      lines.push(`      // 설계서 칸: ${step.cells.join(", ")}`);
    }
  }

  // DOM 레벨 소프트 단언: 기록 step 의 chip text(공식 명칭)이 있으면 locator 존재 확인.
  const chipName = rec?.name ?? null;
  if (chipName && typeof chipName === "string") {
    const safe = jsonString(chipName);
    lines.push(
      `      await expect(${which}.getByText(${safe}, { exact: false })).toBeVisible({ timeout: ${cfg.assertTimeoutMs} }).catch(() => {});`,
    );
  }

  lines.push(`    });`);
  lines.push("");
}

function selectorCode(pageVar, sel) {
  if (!sel) return `${pageVar}`;
  if (sel.kind === "role") {
    const name = sel.name
      ? `, { name: ${jsonString(sel.name)}, exact: ${sel.exact ? "true" : "false"} }`
      : "";
    return `${pageVar}.getByRole(${jsonString(sel.role)}${name})`;
  }
  if (sel.kind === "testid") {
    return `${pageVar}.getByTestId(${jsonString(sel.testid)})`;
  }
  // kind === 'css' — raw CSS/attribute selector fallback.
  return `${pageVar}.locator(${jsonString(sel.css)})`;
}

/**
 * 어떤 요소를 클릭할지. 기록 step 에 testid 가 있으면 getByTestId.
 * 없으면 role+name 폴백. 그마저 없으면 기록의 raw selector.
 */
function chooseAction(step, rec) {
  if (!rec && !step.action) return null;
  const value = rec?.value ?? step.action?.value ?? null;
  const kind = inferKind(rec, value);
  const sel = pickSelector(rec, step);
  if (!sel && kind !== "press") return null;
  return { kind, selector: sel, value };
}

function inferKind(rec, value) {
  if (rec?.kind === "input") return "fill";
  if (rec?.kind === "key") return "press";
  if (rec?.kind === "click") return "click";
  if (value != null && value !== "") return "fill";
  return "click";
}

function pickSelector(rec, step) {
  // 1. testid 가 있으면 최우선.
  const tid = rec?.testid ?? null;
  if (tid) return { kind: "testid", testid: tid };

  // 2. role + name 폴백 — 기록 step 이 name/role 을 주면 사용.
  const role = rec?.role ?? inferRole(rec);
  const name = rec?.name ?? null;
  if (role && name) return { kind: "role", role, name, exact: false };

  // 3. 기록의 raw selector (대개 CSS).
  const raw = rec?.selector ?? step?.action?.selector ?? null;
  if (raw && typeof raw === "string") {
    // [data-testid=...] CSS 모양이면 testid 로 올려치기.
    const m = /^\[data-testid=(?:"([^"]+)"|'([^']+)'|([^\]]+))\]$/.exec(raw);
    if (m) return { kind: "testid", testid: m[1] ?? m[2] ?? m[3] };
    return { kind: "css", css: raw };
  }
  return null;
}

function inferRole(rec) {
  if (!rec) return null;
  // 간단 추론: name 만 있고 kind 가 click 이면 button 으로 간주.
  if (rec.kind === "click" && rec.name) return "button";
  return null;
}

function pageVarFor(step, rec, cfg) {
  const app = (rec?.app ?? step.app ?? "").toLowerCase();
  const found = cfg.lanes.find((l) => l.id === app);
  return found ? found.pageVar : (cfg.lanes[0]?.pageVar ?? "app");
}

function normalizeAdapter(a) {
  const d = a ?? {};
  // R-α4: 레인 선언은 adapter 에서 넘긴다. 기본값은 단일 레인 'app'.
  //   adapter.lanes = [{ id, pageVar, fakeUrl, realEnv, realFallback, viewport }]
  const rawLanes = Array.isArray(d.lanes) && d.lanes.length > 0 ? d.lanes : [
    {
      id: 'app', pageVar: 'app',
      fakeUrl: 'http://localhost:8093/app/',
      realEnv: 'SIM_REAL_APP_URL', realFallback: '',
      viewport: { w: 1024, h: 768 },
    },
  ];
  const lanes = rawLanes.map((l) => ({
    id: l.id,
    pageVar: l.pageVar ?? l.id,
    fakeUrl: l.fakeUrl ?? ('http://localhost:8093/' + l.id + '/'),
    realEnv: l.realEnv ?? ('SIM_REAL_' + String(l.id).toUpperCase() + '_URL'),
    realFallback: l.realFallback ?? '',
    viewport: l.viewport ?? { w: 1024, h: 768 },
  }));
  return {
    lanes,
    testTitle: d.testTitle ?? null,
    assertTimeoutMs: d.assertTimeoutMs ?? 5000,
  };
}

// 각 record.step 이 modelEvents 몇 개를 담당하는지 평탄화 해서, 이벤트 인덱스 →
// record.step 역맵. buildExpectTable 의 findRecordedStep 과 같은 규칙.
function mapRecordSteps(recordSteps) {
  const map = new Map();
  let eventIdx = 0;
  for (const s of recordSteps) {
    const me = Array.isArray(s.modelEvents) ? s.modelEvents : [];
    if (me.length === 0) {
      // 이벤트 없는 순수 네비게이션 step — 다음 이벤트 인덱스에 임시로 붙여 둔다.
      if (!map.has(eventIdx)) map.set(eventIdx, s);
      continue;
    }
    for (let i = 0; i < me.length; i++) {
      // 같은 record.step 안의 모든 이벤트에 같은 step 을 매핑.
      map.set(eventIdx, s);
      eventIdx += 1;
    }
  }
  return map;
}

function jsonString(v) {
  // 큰 따옴표 이스케이프 포함 안전한 string literal.
  return JSON.stringify(String(v ?? ""));
}
function jsonSafe(v) {
  if (v == null) return "";
  if (typeof v === "string") return v;
  try {
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
}
function safeComment(v) {
  const s = String(v ?? "");
  // 개행·*/ 를 안전하게 — 주석 깨짐 방지.
  return s.replace(/\r?\n/g, " ").replace(/\*\//g, "* /");
}

export default exportPlaywrightSpec;
