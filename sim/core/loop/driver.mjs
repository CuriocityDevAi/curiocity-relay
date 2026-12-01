// sim/core/loop/driver.mjs — R-α5a · M0-1201-P
// 구동기 (A9): 꺼진 레인의 사용자 조작을 흐름 명세의 drive_via.http 선언으로 **진짜 백엔드**에 발화.
// 가짜 화면·가짜 응답 금지(A1). 코어는 앱을 모른다(A4) — 매니페스트·flow 선언만 읽는다.
//
// 사용 (CLI):
//   node sim/core/loop/driver.mjs <app-id> --step <id> [--lanes a,b] [--port N] [--base <url>]
//     - <app-id> 매니페스트의 flow 를 로드.
//     - --step <id> 가 있으면 그 단계만 발화. 없으면 옵션 --auto 로 off-lane 단계 전부 순회.
//     - 발화 대상 조건: 해당 step 의 lane 이 (lanes 가 지정되면) off-레인에 속하고, drive_via.http 선언이 있을 때만.
//     - base 미지정 시: 매니페스트 lanes[0].mount.url 로부터 호스트 유추.
//
// 사용 (모듈):
//   import { driveStep, driveOffLanes } from './driver.mjs';
//
// 로그: ~/curiocity-live/metrics/sim-driver.log 에 1줄 (G4 비용 측정 보조).

import fs from 'node:fs';
import path from 'node:path';
import { URL } from 'node:url';
import { loadManifest, loadFlowsForApp, resolveLanes, expandPlaceholders } from './manifest.mjs';

const HOME = process.env.HOME ?? process.env.USERPROFILE ?? '';
const METRIC_DIR = path.join(HOME, 'curiocity-live', 'metrics');

function recordMetric(entry) {
  try {
    fs.mkdirSync(METRIC_DIR, { recursive: true });
    fs.appendFileSync(path.join(METRIC_DIR, 'sim-driver.log'),
      JSON.stringify({ at: new Date().toISOString(), ...entry }) + '\n');
  } catch (_) { /* 기록 실패는 무시 */ }
}

function parseHttpSpec(decl) {
  // "METHOD /path [{json body}]" 또는 "METHOD /path"
  if (typeof decl !== 'string') return null;
  const m = decl.match(/^\s*(GET|POST|PUT|PATCH|DELETE)\s+(\S+)(?:\s+(.+))?\s*$/i);
  if (!m) return null;
  const method = m[1].toUpperCase();
  const urlPath = m[2];
  let body = null;
  if (m[3]) {
    const t = m[3].trim();
    try { body = JSON.parse(t); } catch { body = t; }
  }
  return { method, path: urlPath, body };
}

export function baseUrlForLane(manifest, laneId) {
  const lane = (manifest.resolved?.lanes ?? []).find((l) => l.id === laneId);
  const url = lane?.mount?.url;
  if (typeof url !== 'string') return null;
  try {
    const u = new URL(url);
    return `${u.protocol}//${u.host}`;
  } catch { return null; }
}

export function baseUrlFromManifest(manifest) {
  for (const lane of (manifest.resolved?.lanes ?? [])) {
    const u = baseUrlForLane(manifest, lane.id);
    if (u) return u;
  }
  return null;
}

function stepLanes(step) {
  if (step?.lane == null) return [];
  return Array.isArray(step.lane) ? step.lane : [step.lane];
}

async function doFetch(baseUrl, spec) {
  const url = baseUrl.replace(/\/$/, '') + spec.path;
  const init = { method: spec.method };
  if (spec.body != null) {
    init.headers = { 'Content-Type': 'application/json' };
    init.body = typeof spec.body === 'string' ? spec.body : JSON.stringify(spec.body);
  }
  const t0 = Date.now();
  const res = await fetch(url, init);
  const ms = Date.now() - t0;
  let bodyText = '';
  try { bodyText = await res.text(); } catch { /* ignore */ }
  return { url, status: res.status, ms, bodyText };
}

export async function driveStep({ manifest, flows, stepId, baseUrl, offLanes = null, vars = {}, log = true }) {
  const flow = flows.find((f) => (f.spec?.steps ?? []).some((s) => s.id === stepId));
  if (!flow) throw new Error(`[driver] 단계 없음: ${stepId}`);
  const step = flow.spec.steps.find((s) => s.id === stepId);
  const decls = step?.drive_via?.http;
  if (!Array.isArray(decls) || decls.length === 0) {
    throw new Error(`[driver] 단계 ${stepId} 에 drive_via.http 선언 없음 — 가짜 발화 금지(A1)`);
  }
  if (offLanes && offLanes.length > 0) {
    const sl = stepLanes(step);
    const hit = sl.some((l) => offLanes.includes(l));
    if (!hit) {
      return { stepId, skipped: 'lane-on', results: [] };
    }
  }
  const results = [];
  for (const rawDecl of decls) {
    // R-α5b · M0-1201-Q: ${order_id} 같은 동적 파라미터를 CLI --var 로 받아 치환.
    // 미제공 변수는 가짜 호출을 유발할 수 있으므로 명시적 실패(A1).
    if (typeof rawDecl === 'string') {
      const missing = [];
      for (const m of rawDecl.matchAll(/\$\{([^}]+)\}/g)) {
        const key = m[1];
        if (vars[key] == null) missing.push(key);
      }
      if (missing.length > 0) {
        throw new Error(`[driver] 미해결 placeholder: ${rawDecl} · 누락 변수: ${missing.join(',')} — --var key=value 로 전달 필요`);
      }
    }
    const decl = expandPlaceholders(rawDecl, vars);
    const spec = parseHttpSpec(decl);
    if (!spec) throw new Error(`[driver] drive_via.http 선언 파싱 실패: ${decl}`);
    const res = await doFetch(baseUrl, spec);
    results.push({ decl, ...res });
    if (log) recordMetric({ event: 'drive', appId: manifest.resolved?.id, stepId, decl, status: res.status, ms: res.ms });
  }
  return { stepId, results };
}

export async function driveOffLanes({ manifest, flows, offLanes, baseUrl, vars = {}, log = true }) {
  if (!Array.isArray(offLanes) || offLanes.length === 0) return [];
  const drives = [];
  for (const flow of flows) {
    for (const step of (flow.spec?.steps ?? [])) {
      const decls = step?.drive_via?.http;
      if (!Array.isArray(decls) || decls.length === 0) continue;
      const sl = stepLanes(step);
      if (!sl.some((l) => offLanes.includes(l))) continue;
      try {
        const r = await driveStep({ manifest, flows: [flow], stepId: step.id, baseUrl, offLanes, vars, log });
        drives.push(r);
      } catch (e) {
        drives.push({ stepId: step.id, error: e.message });
      }
    }
  }
  return drives;
}

// ── CLI ────────────────────────────────────────────────────────────────────
async function cli() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args[0] === '-h' || args[0] === '--help') {
    console.error('사용: node sim/core/loop/driver.mjs <app-id> --step <id> [--lanes a,b] [--port N] [--base <url>]');
    console.error('       node sim/core/loop/driver.mjs <app-id> --auto --lanes a [--port N]');
    process.exit(1);
  }
  const appId = args[0];
  let stepId = null;
  let selected = null;
  let base = null;
  let auto = false;
  const vars = {};         // placeholder 치환용 값 (manifest + drive_via)
  const driveVars = {};    // drive_via 선언에만 쓰이는 동적 값 (order_id 등)
  for (let i = 1; i < args.length; i++) {
    const a = args[i];
    if (a === '--step') stepId = args[++i];
    else if (a === '--lanes') selected = args[++i].split(',').map(s => s.trim()).filter(Boolean);
    else if (a === '--base') base = args[++i];
    else if (a === '--port') vars.port = args[++i];
    else if (a === '--auto') auto = true;
    else if (a === '--var') {
      // --var key=value 형식. 반복 가능.
      const kv = args[++i] ?? '';
      const idx = kv.indexOf('=');
      if (idx > 0) driveVars[kv.slice(0, idx)] = kv.slice(idx + 1);
    }
  }
  const manifest = loadManifest(appId, vars);
  const flows = loadFlowsForApp(appId, vars);
  const { off } = resolveLanes(manifest, selected);
  const baseUrl = base ?? baseUrlFromManifest(manifest);
  if (!baseUrl) { console.error('[driver] base URL 결정 실패 — --base 지정 필요'); process.exit(1); }
  if (auto) {
    const results = await driveOffLanes({ manifest, flows, offLanes: off, baseUrl, vars: driveVars });
    process.stdout.write(JSON.stringify({ baseUrl, offLanes: off, results }, null, 2) + '\n');
    return;
  }
  if (!stepId) { console.error('[driver] --step 지정 필요 (또는 --auto)'); process.exit(1); }
  const r = await driveStep({ manifest, flows, stepId, baseUrl, offLanes: off, vars: driveVars });
  process.stdout.write(JSON.stringify({ baseUrl, offLanes: off, ...r }, null, 2) + '\n');
}

const isDirect = import.meta.url === `file://${process.argv[1]}` ||
  import.meta.url.endsWith(path.basename(process.argv[1] ?? ''));
if (isDirect) {
  cli().catch((e) => { console.error(e.message || String(e)); process.exit(1); });
}
