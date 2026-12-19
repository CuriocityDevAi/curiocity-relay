#!/usr/bin/env bash
# sim-schema-check.sh — H1 ④ · B2 헌장 검사
# 모든 어댑터 manifest(yaml|json) 와 flow/*.yaml 을 specs/sim/*.schema.json v0.7 로 검증.
# ajv-cli (npx) 또는 내장 Node.js 간이 검증기 사용.
# W-2(M0-1203-K): external_callbacks required + sim_delivery.mode enum 검사 추가 (report 모드).
# P-6(M2-1204-F): 앱 등록 중복 차단 — id · lanes[].label · boot.cmd 경로 · 코어 이름 · 앱 간 참조.
# U6(M1-1219-A): 동작 지도 화면의 lane(옛 이름 app)이 그 앱 설정의 레인 id 인지 확인.
#
# 사용법: sim-schema-check.sh [--mode report|enforce] [--apps-dir <path>]

set -uo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
MODE="report"
APPS_DIR_OVERRIDE=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --mode) MODE="$2"; shift 2;;
    --apps-dir) APPS_DIR_OVERRIDE="$2"; shift 2;;
    *) shift;;
  esac
done

HITS_FILE="$(mktemp)"
trap 'rm -f "$HITS_FILE"' EXIT

MANIFEST_SCHEMA="$REPO_ROOT/specs/sim/manifest.schema.json"
ACTION_MAP_SCHEMA="$REPO_ROOT/specs/sim/action-map.schema.json"
FLOW_SCHEMA="$REPO_ROOT/specs/sim/flow.schema.json"
SIM_APPS="${APPS_DIR_OVERRIDE:-$REPO_ROOT/sim/apps}"

# Node.js 간이 스키마 검증 함수 (ajv 없이 required 필드 + type 검사)
validate_with_node() {
  local file="$1"
  local schema_file="$2"
  local format="$3"  # "json" or "yaml"

  node - "$file" "$schema_file" "$format" <<'NODE_EOF' 2>&1
const fs = require('fs');
const [,, file, schemaFile, format] = process.argv;

let data;
if (format === 'json') {
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch(e) { console.error('JSON parse error: ' + e.message); process.exit(1); }
} else {
  // yaml: 단순 key: value 추출 (pyyaml 없이)
  const raw = fs.readFileSync(file, 'utf8');
  data = {};
  raw.split('\n').forEach(line => {
    const m = line.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*:/);
    if (m) data[m[1]] = true;
  });
  // arrays도 감지
  if (raw.match(/^steps\s*:/m)) data.steps = [];
  if (raw.match(/^lanes\s*:/m)) data.lanes = [];
  if (raw.match(/^flows\s*:/m)) data.flows = [];
  if (raw.match(/^boot\s*:/m)) data.boot = {};
  if (raw.match(/^apps\s*:/m)) data.apps = [];
}

const schema = JSON.parse(fs.readFileSync(schemaFile, 'utf8'));
const required = schema.required || [];
const missing = required.filter(k => !(k in data));
if (missing.length > 0) {
  console.error('missing required fields: ' + missing.join(', '));
  process.exit(1);
}
process.exit(0);
NODE_EOF
}

# W-2: external_callbacks[*].sim_delivery.mode enum 검사 (yaml 전용)
# external_callbacks 가 선언돼 있고 항목이 있는데 mode 가 enum 밖이면 보고.
check_ext_callbacks_mode() {
  local file="$1"

  node - "$file" <<'NODE_EOF' 2>&1
const fs = require('fs');
const [,, file] = process.argv;
const raw = fs.readFileSync(file, 'utf8');

// external_callbacks 키 없으면 required 검사가 이미 처리 — 여기선 mode enum만
if (!raw.match(/^external_callbacks\s*:/m)) process.exit(0);

const VALID_MODES = ['worker_fanout', 'relay_shim', 'tunnel_direct', 'none'];
const lines = raw.split('\n');
const errors = [];
let inExtCb = false;
let inSimDelivery = false;
let cbIdx = -1;

for (const line of lines) {
  if (/^external_callbacks\s*:/.test(line)) { inExtCb = true; continue; }
  if (inExtCb) {
    // 새 최상위 키(들여쓰기 없음) → external_callbacks 블록 끝
    if (/^[a-zA-Z_]/.test(line)) break;
    // 새 목록 항목
    if (/^\s+-\s/.test(line)) { cbIdx++; inSimDelivery = false; }
    // sim_delivery 블록 진입
    if (/^\s+sim_delivery\s*:/.test(line)) { inSimDelivery = true; }
    // mode 값 검사
    if (inSimDelivery && /^\s+mode\s*:/.test(line)) {
      const m = line.match(/mode\s*:\s*['"]?([^\s'"#,]+)['"]?/);
      const mode = m ? m[1] : '';
      if (!mode) {
        errors.push(`external_callbacks[${cbIdx}].sim_delivery.mode is empty; must be one of: ${VALID_MODES.join(' | ')}`);
      } else if (!VALID_MODES.includes(mode)) {
        errors.push(`external_callbacks[${cbIdx}].sim_delivery.mode "${mode}" must be one of: ${VALID_MODES.join(' | ')}`);
      }
      inSimDelivery = false;
    }
  }
}

if (errors.length > 0) {
  errors.forEach(e => console.error(e));
  process.exit(1);
}
process.exit(0);
NODE_EOF
}

# P-6: 앱 등록 중복 차단 (id · lanes[].label · boot.cmd 경로 · 코어 이름 · 앱 간 참조)
check_app_uniqueness() {
  local apps_dir="$1"

  node - "$apps_dir" <<'NODE_EOF' 2>&1
const fs = require('fs');
const path = require('path');
const SIM_APPS = process.argv[2];

const CORE_NAMES = new Set(['bridge','build','export','loop','model','observer','server','shell','store']);

function parseManifest(raw) {
  const lines = raw.split('\n');
  let id = null;
  const laneLabels = [];
  let bootCmd = null;
  let inLanes = false;
  let inBoot = false;
  for (const line of lines) {
    if (/^\s*#/.test(line) || line.trim() === '') continue;
    const topMatch = line.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*:/);
    if (topMatch) { inLanes = topMatch[1] === 'lanes'; inBoot = topMatch[1] === 'boot'; }
    if (!id && /^id\s*:\s*/.test(line)) {
      const m = line.match(/^id\s*:\s*['"]?([^\s'"#]+)['"]?/);
      if (m) id = m[1];
    }
    if (inLanes && /^[ \t]+label\s*:/.test(line) && !/badge_label/.test(line)) {
      const m = line.match(/label\s*:\s*['"]?(.+?)['"]?\s*(?:#.*)?$/);
      if (m) { const v = m[1].trim().replace(/^['"]|['"]$/g, ''); if (v) laneLabels.push(v); }
    }
    if (inBoot && !bootCmd && /^[ \t]+cmd\s*:/.test(line)) {
      const m = line.match(/cmd\s*:\s*['"]?(.+?)['"]?\s*(?:#.*)?$/);
      if (m) bootCmd = m[1].trim().replace(/^['"]|['"]$/g, '');
    }
  }
  return { id, laneLabels, bootCmd };
}

function extractBootScriptPath(cmd) {
  if (!cmd || ['true','false',''].includes(cmd.trim())) return null;
  const stripped = cmd.replace(/^(?:[A-Z_][A-Z0-9_]*=\S*\s+)*/i, '');
  const m = stripped.match(/^(?:bash|sh|node|npx|python3?)\s+['"]?(\S+?)['"]?(?:\s|$)/);
  return m ? m[1] : (stripped.split(/\s+/)[0] || null);
}

if (!fs.existsSync(SIM_APPS)) process.exit(0);
const apps = fs.readdirSync(SIM_APPS).filter(d =>
  fs.statSync(path.join(SIM_APPS, d)).isDirectory() &&
  fs.existsSync(path.join(SIM_APPS, d, 'manifest.yaml'))
);

const appData = {};
for (const app of apps) {
  const content = fs.readFileSync(path.join(SIM_APPS, app, 'manifest.yaml'), 'utf8');
  const p = parseManifest(content);
  appData[app] = {
    id: p.id,
    laneLabels: p.laneLabels,
    bootPath: extractBootScriptPath(p.bootCmd),
    file: `sim/apps/${app}/manifest.yaml`,
    content,
  };
}

const errors = [];

// 1. id uniqueness
const idSeen = {};
for (const [a, d] of Object.entries(appData)) {
  if (!d.id) continue;
  if (idSeen[d.id]) errors.push(`id "${d.id}" 겹침: ${d.file} ← ${appData[idSeen[d.id]].file} [id]`);
  else idSeen[d.id] = a;
}

// 2. core name check
for (const [, d] of Object.entries(appData)) {
  if (d.id && CORE_NAMES.has(d.id)) errors.push(`id "${d.id}" 코어 모듈 이름 금지: ${d.file} [id]`);
}

// 3. lanes[*].label uniqueness
const labelSeen = {};
for (const [, d] of Object.entries(appData)) {
  for (const label of d.laneLabels) {
    if (labelSeen[label]) errors.push(`lanes[].label "${label}" 겹침: ${d.file} ← ${labelSeen[label]} [lanes.label]`);
    else labelSeen[label] = d.file;
  }
}

// 4. boot.cmd path uniqueness
const bootSeen = {};
for (const [, d] of Object.entries(appData)) {
  if (!d.bootPath) continue;
  if (bootSeen[d.bootPath]) errors.push(`boot.cmd 경로 "${d.bootPath}" 겹침: ${d.file} ← ${bootSeen[d.bootPath]} [boot.cmd]`);
  else bootSeen[d.bootPath] = d.file;
}

// 5. cross-app id references
const allIds = Object.values(appData).map(d => d.id).filter(Boolean);
for (const [, d] of Object.entries(appData)) {
  const noComment = d.content.split('\n').filter(l => !/^\s*#/.test(l)).join('\n');
  for (const oid of allIds) {
    if (!oid || oid === d.id) continue;
    if (noComment.includes(oid)) errors.push(`앱 간 직접 참조 금지: ${d.file} 에 "${oid}" 직접 참조 [cross-ref]`);
  }
}

if (errors.length > 0) { errors.forEach(e => console.error(e)); process.exit(1); }
process.exit(0);
NODE_EOF
}

# U6: 동작 지도(action-map/*.yaml 원본 · build/action-map.json 산출물)의 레인 확인. 위반 한 건에 한 줄.
# 레인 목록은 먼저 있는 것 하나에서: manifest.json lanes[] → sim.config.json lanes{}·apps[] → manifest.yaml lanes[].
# 화면 · 레인을 읽지 못하면 통과가 아니라 위반이다.
check_action_map_lanes() {
  node - "$1" "$ACTION_MAP_SCHEMA" <<'NODE_EOF' 2>&1
const fs = require('fs');
const path = require('path');
const [,, dir, schemaFile] = process.argv;
const app = path.basename(dir);
const errors = [];
const at = (f) => path.join(dir, f);
const json = (f) => {
  if (!fs.existsSync(at(f))) return null;
  try { return JSON.parse(fs.readFileSync(at(f), 'utf8')); }
  catch (e) { errors.push(`앱 ${app} · ${f} · JSON 을 읽지 못함: ${e.message.split('\n')[0]}`); return null; }
};

// yaml 최상위 블록 하나에서 첫 단계 칸만 읽는다: 목록이면 [{칸: 값}] · 아니면 [] 과 keys.
function yamlBlock(raw, name) {
  const items = [], keys = [];
  let inside = false, dash = -1, first = -1;
  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim() || /^\s*#/.test(line)) continue;
    const m = line.match(/^(\s*)(-\s+)?(?:['"]?([\w.-]+)['"]?\s*:(?:\s+(.*))?)?/);
    const indent = m[1].length;
    if (indent === 0 && !m[2]) { inside = m[3] === name; continue; }
    if (!inside) continue;
    if (first < 0) { first = indent; if (m[2]) dash = indent; }
    if (m[2] && indent === dash) items.push({});
    const col = indent + (m[2] ?? '').length;
    if (dash < 0) { if (indent === first && m[3]) keys.push(m[3]); continue; }
    const item = items[items.length - 1];
    if (m[2] && indent === dash) item.$col = col;
    if (m[3] && item && col === item.$col) {
      const v = (m[4] ?? '').trim();
      const q = v.match(/^(['"])(.*?)\1/);
      item[m[3]] = q ? q[2] : v.replace(/\s+#.*$/, '');
    }
  }
  return { items, keys };
}

const maps = [];
const srcDir = at('action-map');
if (fs.existsSync(srcDir)) {
  for (const f of fs.readdirSync(srcDir).filter((n) => /\.ya?ml$/.test(n)).sort()) {
    const raw = fs.readFileSync(path.join(srcDir, f), 'utf8');
    maps.push({ file: `action-map/${f}`, screens: yamlBlock(raw, 'screens').items, flows: yamlBlock(raw, 'main_flows').keys });
  }
}
if (fs.existsSync(at('build/action-map.json'))) {
  const built = json('build/action-map.json');
  if (built) maps.push({ file: 'build/action-map.json', screens: Array.isArray(built.screens) ? built.screens : [], flows: Object.keys(built.main_flows ?? {}) });
}

if (maps.length) {
  const ids = (v) => (Array.isArray(v) ? v.map((l) => l?.id) : Object.keys(v ?? {})).filter(Boolean);
  let lanes = ids(json('manifest.json')?.lanes);
  if (!lanes.length) { const c = json('sim.config.json'); lanes = ids(c?.lanes); if (!lanes.length) lanes = ids(c?.apps); }
  if (!lanes.length && fs.existsSync(at('manifest.yaml'))) lanes = ids(yamlBlock(fs.readFileSync(at('manifest.yaml'), 'utf8'), 'lanes').items);
  const shape = new RegExp(JSON.parse(fs.readFileSync(schemaFile, 'utf8')).definitions.screen.properties.lane.pattern);
  const have = `있는 레인: ${lanes.join(', ') || '없음'}`;
  for (const { file, screens, flows } of maps) {
    const bad = (what) => errors.push(`앱 ${app} · ${file} · ${what} · ${have}`);
    if (!screens.length) bad('화면(screens)을 하나도 읽지 못함');
    screens.forEach((s, i) => {
      const who = `화면 ${s?.id ?? `#${i + 1}`}`;
      const named = ['lane', 'app'].filter((k) => s?.[k] !== undefined);
      if (!named.length) return bad(`${who} · lane 칸 없음`);
      if (named.length === 2 && s.lane !== s.app) return bad(`${who} · lane "${s.lane}" 과 옛 칸 app "${s.app}" 이 다름`);
      const key = named[0], value = s[key];
      if (typeof value !== 'string' || !shape.test(value)) return bad(`${who} · ${key} "${value}" 글자 꼴이 틀림(${shape.source})`);
      if (!lanes.includes(value)) bad(`${who} · 모르는 레인 ${key} "${value}"`);
    });
    for (const lane of flows) if (!lanes.includes(lane)) bad(`main_flows · 모르는 레인 "${lane}"`);
  }
}
errors.forEach((e) => console.log(e));
process.exit(errors.length ? 1 : 0);
NODE_EOF
}

VIOLATIONS=0

# --- manifest 검증 ---
for adapter_dir in "$SIM_APPS"/*/; do
  [ -d "$adapter_dir" ] || continue
  adapter_id="$(basename "$adapter_dir")"

  if [ -f "$adapter_dir/manifest.yaml" ]; then
    if ! validate_with_node "$adapter_dir/manifest.yaml" "$MANIFEST_SCHEMA" "yaml" 2>/dev/null; then
      ERR=$(validate_with_node "$adapter_dir/manifest.yaml" "$MANIFEST_SCHEMA" "yaml" 2>&1 || true)
      echo "  sim/apps/$adapter_id/manifest.yaml: $ERR" >> "$HITS_FILE"
    fi
    # W-2: sim_delivery.mode enum 검사 (required 통과한 경우에도 추가 검사)
    if ! check_ext_callbacks_mode "$adapter_dir/manifest.yaml" 2>/dev/null; then
      ERR=$(check_ext_callbacks_mode "$adapter_dir/manifest.yaml" 2>&1 || true)
      echo "  sim/apps/$adapter_id/manifest.yaml: $ERR" >> "$HITS_FILE"
    fi
  elif [ -f "$adapter_dir/sim.config.json" ]; then
    # sim.config.json 은 구 포맷 — manifest 스키마와 다를 수 있음 · 별도 경고만
    echo "  sim/apps/$adapter_id/sim.config.json: manifest.yaml 없음 (구 포맷 sim.config.json 사용 중)" >> "$HITS_FILE"
  else
    echo "  sim/apps/$adapter_id: manifest.yaml 없음" >> "$HITS_FILE"
  fi

  # U6: 동작 지도의 레인 (지도가 없는 앱은 통과)
  if ! ERR=$(check_action_map_lanes "${adapter_dir%/}"); then
    printf '%s\n' "${ERR:-앱 $adapter_id · 동작 지도 검사가 돌지 못함}" | sed 's/^/  /' >> "$HITS_FILE"
  fi

  # flow/*.yaml 검증
  for flow_file in "$adapter_dir/flow/"*.yaml "$adapter_dir/flow/"*.yml; do
    [ -f "$flow_file" ] || continue
    if ! validate_with_node "$flow_file" "$FLOW_SCHEMA" "yaml" 2>/dev/null; then
      ERR=$(validate_with_node "$flow_file" "$FLOW_SCHEMA" "yaml" 2>&1 || true)
      rel="${flow_file##"$REPO_ROOT"/}"
      echo "  $rel: $ERR" >> "$HITS_FILE"
    fi
  done
done

VIOLATIONS=$(wc -l < "$HITS_FILE" | tr -d ' ')

echo "[sim-schema-check] ④ B2 위반: $VIOLATIONS 건 (스키마 검증 실패)"
if [ "$VIOLATIONS" -gt 0 ]; then
  cat "$HITS_FILE"
fi

# --- P-6: 앱 등록 중복 차단 (항상 enforce) ---
DUP_TEMP="$(mktemp)"
trap 'rm -f "$HITS_FILE" "$DUP_TEMP"' EXIT
check_app_uniqueness "$SIM_APPS" > "$DUP_TEMP" 2>&1
DUP_EXIT=$?
DUP_VIOLATIONS=0
if [ "$DUP_EXIT" -ne 0 ]; then
  DUP_VIOLATIONS=$(wc -l < "$DUP_TEMP" | tr -d ' ')
  echo "[sim-schema-check] P-6 중복 위반: $DUP_VIOLATIONS 건"
  cat "$DUP_TEMP"
else
  echo "[sim-schema-check] P-6 중복 없음 (OK)"
fi

if [ "$MODE" = "enforce" ] && [ "$VIOLATIONS" -gt 0 ]; then
  exit 1
fi
if [ "$DUP_EXIT" -ne 0 ]; then
  exit 1
fi
exit 0
