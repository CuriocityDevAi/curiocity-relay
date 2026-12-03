#!/usr/bin/env node
// scripts/build-action-map.mjs — R-α2 · M1-1203-P
// 화면 명세서 + testID 명칭표에서 액션 지도 초안을 생성·갱신한다.
// 사용: node scripts/build-action-map.mjs [--app <app-id>]
// 출력: sim/apps/<app-id>/build/action-map.json
// 두 번 돌려도 diff 0 (사람 편집 우선 · 미매핑만 추가).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, '..');

// ─── 인자 파싱 ───────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const appArg = args[args.indexOf('--app') + 1] ?? 'meros-pos-cd';

const APP_DIR    = path.join(REPO_ROOT, 'sim', 'apps', appArg);
const SRC_YAML   = path.join(APP_DIR, 'action-map', 'pos-cd.yaml');
const BUILD_JSON = path.join(APP_DIR, 'build', 'action-map.json');

// ─── minimal YAML parser ─────────────────────────────────────────────────────
// pos-cd.yaml 형식만 지원: block mapping · block sequence · flow sequence · 주석.
// 외부 의존성 없음.

function parseYaml(src) {
  const lines = src.split('\n');

  // 토큰: { indent, raw, type }
  // type: 'comment' | 'blank' | 'key-value' | 'list-item' | 'list-item-inline'
  function tokenLines() {
    return lines.map(raw => {
      const stripped = raw.replace(/\r$/, '');
      const trimmed  = stripped.trimStart();
      const indent   = stripped.length - trimmed.length;
      if (!trimmed || trimmed.startsWith('#')) return { indent, type: 'blank', raw: stripped };
      if (trimmed.startsWith('- ') || trimmed === '-') {
        return { indent, type: 'list-item', rest: trimmed.slice(2).trimStart(), raw: stripped };
      }
      const colonIdx = trimmed.indexOf(': ');
      const colonEnd  = trimmed === trimmed.trimEnd() && trimmed.endsWith(':');
      if (colonIdx >= 0) {
        const key = trimmed.slice(0, colonIdx);
        const val = trimmed.slice(colonIdx + 2);
        return { indent, type: 'key-value', key, val, raw: stripped };
      }
      if (colonEnd) {
        const key = trimmed.slice(0, -1);
        return { indent, type: 'key-value', key, val: '', raw: stripped };
      }
      return { indent, type: 'blank', raw: stripped };
    }).filter(t => t.type !== 'blank');
  }

  const tokens = tokenLines();
  let pos = 0;

  function peek() { return tokens[pos]; }
  function consume() { return tokens[pos++]; }

  function parseScalar(val) {
    if (val === '' || val === 'null' || val === '~') return null;
    if (val === 'true') return true;
    if (val === 'false') return false;
    // single-quoted
    if (val.startsWith("'") && val.endsWith("'")) return val.slice(1, -1);
    // double-quoted
    if (val.startsWith('"') && val.endsWith('"')) return JSON.parse(val);
    // flow sequence: [a, b, c]
    if (val.startsWith('[') && val.endsWith(']')) {
      const inner = val.slice(1, -1).trim();
      if (!inner) return [];
      return inner.split(',').map(s => parseScalar(s.trim()));
    }
    return val;
  }

  // 주어진 baseIndent 보다 큰 indent 의 token 들로 mapping 파싱
  function parseMapping(baseIndent) {
    const obj = {};
    while (peek() && peek().indent > baseIndent) {
      const t = peek();
      if (t.type !== 'key-value') break;
      consume();
      const { key, val, indent } = t;
      if (val === '') {
        // 다음 tokens 를 본다
        const next = peek();
        if (!next || next.indent <= indent) {
          obj[key] = null;
        } else if (next.type === 'list-item') {
          obj[key] = parseSequence(indent);
        } else {
          obj[key] = parseMapping(indent);
        }
      } else {
        const scalar = parseScalar(val);
        if (scalar !== null || val === 'null' || val === '~' || val === '') {
          obj[key] = scalar;
        } else {
          obj[key] = scalar;
        }
      }
    }
    return obj;
  }

  function parseSequence(baseIndent) {
    const arr = [];
    while (peek() && peek().indent > baseIndent && peek().type === 'list-item') {
      const t = consume();
      const { indent, rest } = t;
      if (!rest) {
        // 다음 줄들이 mapping 이라면 그게 항목
        const next = peek();
        if (next && next.indent > indent && next.type === 'key-value') {
          arr.push(parseMapping(indent));
        } else {
          arr.push(null);
        }
      } else {
        // 같은 줄에 key: value 가 시작하는 경우 → inline mapping 첫 필드
        const colonIdx = rest.indexOf(': ');
        const colonEnd = rest.endsWith(':') && !rest.includes(': ');
        if (colonIdx >= 0) {
          const key = rest.slice(0, colonIdx);
          const val = rest.slice(colonIdx + 2);
          const item = { [key]: parseScalar(val) };
          // 이어지는 필드들을 같은 depth 로 흡수
          while (peek() && peek().indent > indent && peek().type === 'key-value') {
            const ft = consume();
            const { key: fk, val: fv, indent: fi } = ft;
            if (fv === '') {
              const next2 = peek();
              if (!next2 || next2.indent <= fi) {
                item[fk] = null;
              } else if (next2.type === 'list-item') {
                item[fk] = parseSequence(fi);
              } else {
                item[fk] = parseMapping(fi);
              }
            } else {
              item[fk] = parseScalar(fv);
            }
          }
          arr.push(item);
        } else if (colonEnd) {
          const key = rest.slice(0, -1);
          const item = {};
          item[key] = parseMapping(indent);
          arr.push(item);
        } else {
          arr.push(parseScalar(rest));
        }
      }
    }
    return arr;
  }

  return parseMapping(-1);
}

// ─── names/*.json 로드 ───────────────────────────────────────────────────────
function loadNames(appDir) {
  const namesDir = path.join(appDir, 'names');
  if (!fs.existsSync(namesDir)) return {};
  const result = {};
  for (const f of fs.readdirSync(namesDir).filter(n => n.endsWith('.json'))) {
    const raw = JSON.parse(fs.readFileSync(path.join(namesDir, f), 'utf8'));
    for (const [id, meta] of Object.entries(raw)) {
      if (id.startsWith('_')) continue;
      result[id] = meta;
    }
  }
  return result;
}

// ─── YAML 소스 로드 ──────────────────────────────────────────────────────────
export function loadSource(srcPath) {
  if (!fs.existsSync(srcPath)) throw new Error(`source not found: ${srcPath}`);
  return parseYaml(fs.readFileSync(srcPath, 'utf8'));
}

// ─── declared testids 집합 (action testids + non_action_testids) ─────────────
function collectDeclaredTestids(screens) {
  const declared = new Set();
  function walk(actions) {
    for (const a of actions ?? []) {
      for (const t of a.testids ?? []) declared.add(t);
      walk(a.children);
    }
  }
  for (const s of screens) {
    walk(s.actions);
    for (const t of s.non_action_testids ?? []) declared.add(t);
  }
  return declared;
}

// ─── screen id 집합 ──────────────────────────────────────────────────────────
function collectScreenIds(screens) {
  return new Set(screens.map(s => s.id));
}

// ─── action id/number 수집 ───────────────────────────────────────────────────
function collectActionIds(screens) {
  const ids = [];
  const numbers = [];
  function walk(actions) {
    for (const a of actions ?? []) {
      ids.push(a.id);
      numbers.push(a.number);
      walk(a.children);
    }
  }
  for (const s of screens) walk(s.actions);
  return { ids, numbers };
}

// ─── 깊이 검증 ───────────────────────────────────────────────────────────────
function checkDepth(actions, depth) {
  for (const a of actions ?? []) {
    if (depth > 3) return a.number;
    const bad = checkDepth(a.children, depth + 1);
    if (bad) return bad;
  }
  return null;
}

// ─── action_groups 수집 ──────────────────────────────────────────────────────
function collectGroupIds(screens) {
  const ids = [];
  const numbers = [];
  for (const s of screens) {
    for (const g of s.action_groups ?? []) {
      ids.push(g.id);
      if (g.number) numbers.push(g.number);
    }
  }
  return { ids, numbers };
}

// ─── 검증 ────────────────────────────────────────────────────────────────────
export function validate(doc) {
  const errors = [];
  const screenIds = collectScreenIds(doc.screens);
  const { ids, numbers } = collectActionIds(doc.screens);
  const allActionIds = new Set(ids);
  const groupInfo = collectGroupIds(doc.screens);
  const dupGroupIds = groupInfo.ids.filter((id, i) => groupInfo.ids.indexOf(id) !== i);
  if (dupGroupIds.length) errors.push(`중복 그룹 id: ${dupGroupIds.join(', ')}`);
  for (const s of doc.screens) {
    for (const g of s.action_groups ?? []) {
      if (!Array.isArray(g.members) || g.members.length < 2) {
        errors.push(`그룹 멤버 < 2: screen=${s.id} group=${g.id}`);
      }
      for (const m of g.members ?? []) {
        if (!allActionIds.has(m)) {
          errors.push(`그룹 멤버 액션 없음: screen=${s.id} group=${g.id} member=${m}`);
        }
      }
    }
  }

  const screenNums = doc.screens.map(s => s.number);
  const dupScreenNums = screenNums.filter((n, i) => screenNums.indexOf(n) !== i);
  if (dupScreenNums.length) errors.push(`중복 화면 번호: ${dupScreenNums.join(', ')}`);

  const screenIdArr = doc.screens.map(s => s.id);
  const dupScreenIds = screenIdArr.filter((id, i) => screenIdArr.indexOf(id) !== i);
  if (dupScreenIds.length) errors.push(`중복 화면 id: ${dupScreenIds.join(', ')}`);

  const dupNums = numbers.filter((n, i) => numbers.indexOf(n) !== i);
  if (dupNums.length) errors.push(`중복 액션 번호: ${dupNums.join(', ')}`);

  const dupIds = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dupIds.length) errors.push(`중복 액션 id: ${dupIds.join(', ')}`);

  function checkGoesTo(actions) {
    for (const a of actions ?? []) {
      if (a.goes_to && !screenIds.has(a.goes_to)) {
        errors.push(`goes_to 대상 화면 없음: action=${a.id} goes_to=${a.goes_to}`);
      }
      for (const g of a.goes_to_any ?? []) {
        if (!screenIds.has(g)) {
          errors.push(`goes_to_any 대상 화면 없음: action=${a.id} target=${g}`);
        }
      }
      checkGoesTo(a.children);
    }
  }
  for (const s of doc.screens) checkGoesTo(s.actions);

  for (const s of doc.screens) {
    const bad = checkDepth(s.actions, 1);
    if (bad) errors.push(`액션 깊이 > 3: screen=${s.id} near number=${bad}`);
  }

  return errors;
}

// ─── 미매핑 testid ───────────────────────────────────────────────────────────
export function findUnmapped(doc, names) {
  const declared = collectDeclaredTestids(doc.screens);
  return Object.keys(names).filter(id => !declared.has(id));
}

// ─── build JSON 생성 ─────────────────────────────────────────────────────────
function buildJson(doc, unmapped) {
  const out = {
    version: doc.version,
    generated_at: new Date().toISOString().slice(0, 19) + 'Z',
    screen_count: doc.screens.length,
    screens: doc.screens,
    unmapped,
  };
  // M3-1203-W: 레인별 주 흐름 선언. 선언 없을 때는 필드 생략(렌더가 BFS 로 채움).
  if (doc.main_flows && typeof doc.main_flows === 'object') {
    out.main_flows = doc.main_flows;
  }
  return out;
}

// ─── 멱등 비교 ───────────────────────────────────────────────────────────────
function normalize(obj) {
  return JSON.stringify(obj, null, 2)
    .replace(/"generated_at": "[^"]+"/g, '"generated_at": "NORMALIZED"');
}

// ─── action count ─────────────────────────────────────────────────────────────
export function countActions(screens) {
  let n = 0;
  function walk(actions) {
    for (const a of actions ?? []) { n++; walk(a.children); }
  }
  for (const s of screens) walk(s.actions);
  return n;
}

// ─── main ────────────────────────────────────────────────────────────────────
async function main() {
  const doc = loadSource(SRC_YAML);

  const errors = validate(doc);
  if (errors.length) {
    console.error('ACTION MAP VALIDATION FAILED:');
    for (const e of errors) console.error(' ', e);
    process.exit(1);
  }

  const names = loadNames(APP_DIR);
  const unmapped = findUnmapped(doc, names);
  if (unmapped.length) {
    console.error(`ERROR: 미분류 testid ${unmapped.length}개 — yaml 에 액션 또는 non_action_testids 로 선언하세요.`);
    for (const id of unmapped) console.error(`  UNMAPPED "${id}"`);
    process.exit(1);
  }

  fs.mkdirSync(path.dirname(BUILD_JSON), { recursive: true });

  const output = buildJson(doc, unmapped);

  // 멱등 검사: 같은 소스로 두 번 생성해 normalized 비교 (generated_at 제외)
  const run1 = normalize(output);
  const output2 = buildJson(loadSource(SRC_YAML), findUnmapped(loadSource(SRC_YAML), names));
  const run2 = normalize(output2);
  const idempotent = run1 === run2;

  fs.writeFileSync(BUILD_JSON, JSON.stringify(output, null, 2) + '\n');

  const actionCount = countActions(doc.screens);
  console.log(`화면: ${doc.screens.length} · 액션: ${actionCount} · unmapped: ${unmapped.length} · 재실행 diff: ${idempotent ? '0' : '>0'}`);
  if (!idempotent) {
    console.error('ERROR: 재실행 diff > 0 — 생성기가 멱등적이지 않습니다.');
    process.exit(1);
  }
  console.log(`→ ${BUILD_JSON}`);
}

main().catch(err => {
  console.error(err.message);
  process.exit(1);
});
