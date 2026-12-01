// sim/core/loop/manifest.mjs — R-α5a · M0-1201-P
// 어댑터 매니페스트/흐름 명세 로더 + ${placeholder} 치환.
// 코어는 앱을 모른다(A4): 이 파일은 지시받은 매니페스트 경로만 읽고 내부 키를 참조.
//
// 지원 YAML 하위집합 (매니페스트·흐름 스키마가 쓰는 형식만):
//   - key: value            (문자열 · 숫자 · true/false/null)
//   - key: "따옴표 값"       (" 또는 ' · 이스케이프 \\ \" \n)
//   - key:                  (아래 들여쓰기 블록)
//   - - value               (리스트 항목 · 스칼라)
//   - - key: value          (리스트 항목 · 매핑)
//   - inline flow:         [a, b, c]  또는  {k: v}
// 주석: # 로 시작하는 줄 · 값 뒤 ` # ...` 는 지원하지 않음 (스키마가 요구하지 않음).

import fs from 'node:fs';
import path from 'node:path';

const SCALAR_RE = /^(-?\d+(?:\.\d+)?|true|false|null)$/;

function stripComment(line) {
  // 라인 전체가 공백+주석이면 drop. 값 사이 #은 YAML 의미상 주석이지만 매니페스트가 쓰지 않음.
  if (/^\s*#/.test(line)) return '';
  return line;
}

function parseScalar(raw) {
  const s = raw.trim();
  if (s === '') return '';
  if (s === 'null' || s === '~') return null;
  if (s === 'true') return true;
  if (s === 'false') return false;
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1).replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\'/g, "'").replace(/\\\\/g, '\\');
  }
  if (SCALAR_RE.test(s)) {
    if (s === 'true') return true;
    if (s === 'false') return false;
    if (s === 'null') return null;
    const n = Number(s);
    if (Number.isFinite(n) && String(n) === s.replace(/^\+/, '')) return n;
  }
  return s;
}

function parseInlineList(src) {
  // [a, b, "c d"] — 간단 토크나이저.
  const inner = src.slice(1, -1);
  const out = [];
  let buf = '';
  let depth = 0;
  let inStr = null;
  for (let i = 0; i < inner.length; i++) {
    const c = inner[i];
    if (inStr) {
      buf += c;
      if (c === inStr && inner[i - 1] !== '\\') inStr = null;
    } else if (c === '"' || c === "'") {
      inStr = c; buf += c;
    } else if (c === '[' || c === '{') { depth++; buf += c; }
    else if (c === ']' || c === '}') { depth--; buf += c; }
    else if (c === ',' && depth === 0) {
      out.push(parseInlineValue(buf.trim()));
      buf = '';
    } else buf += c;
  }
  if (buf.trim() !== '') out.push(parseInlineValue(buf.trim()));
  return out;
}

function parseInlineMap(src) {
  const inner = src.slice(1, -1);
  const out = {};
  let buf = '';
  let depth = 0;
  let inStr = null;
  const parts = [];
  for (let i = 0; i < inner.length; i++) {
    const c = inner[i];
    if (inStr) {
      buf += c;
      if (c === inStr && inner[i - 1] !== '\\') inStr = null;
    } else if (c === '"' || c === "'") {
      inStr = c; buf += c;
    } else if (c === '[' || c === '{') { depth++; buf += c; }
    else if (c === ']' || c === '}') { depth--; buf += c; }
    else if (c === ',' && depth === 0) { parts.push(buf); buf = ''; }
    else buf += c;
  }
  if (buf.trim() !== '') parts.push(buf);
  for (const p of parts) {
    const idx = p.indexOf(':');
    if (idx < 0) continue;
    const k = p.slice(0, idx).trim().replace(/^['"]|['"]$/g, '');
    out[k] = parseInlineValue(p.slice(idx + 1).trim());
  }
  return out;
}

function parseInlineValue(s) {
  if (s.startsWith('[') && s.endsWith(']')) return parseInlineList(s);
  if (s.startsWith('{') && s.endsWith('}')) return parseInlineMap(s);
  return parseScalar(s);
}

function indentOf(line) {
  const m = line.match(/^( *)/);
  return m ? m[1].length : 0;
}

export function parseYaml(text) {
  const rawLines = text.split('\n');
  const lines = [];
  for (const l of rawLines) {
    if (/^\s*$/.test(l)) continue;
    const s = stripComment(l);
    if (!s || /^\s*$/.test(s)) continue;
    lines.push(s.replace(/\r$/, ''));
  }

  let i = 0;

  function parseBlock(indent) {
    // 첫 줄이 `- ` 로 시작하면 리스트, 아니면 매핑.
    if (i >= lines.length) return null;
    const first = lines[i];
    const firstIndent = indentOf(first);
    if (firstIndent < indent) return null;
    if (firstIndent === indent && /^\s*-\s/.test(first)) return parseList(indent);
    return parseMap(indent);
  }

  function parseMap(indent) {
    const out = {};
    while (i < lines.length) {
      const line = lines[i];
      const lineIndent = indentOf(line);
      if (lineIndent < indent) break;
      if (lineIndent > indent) {
        // 들여쓰기 깊은 줄이 바로 나오면 구조 오류 — 무시 (skip)
        i++;
        continue;
      }
      // `- ` 로 시작하면 리스트 모드로 바꿔야 함.
      if (/^\s*-\s/.test(line)) break;
      const trimmed = line.trimStart();
      const colon = findKeyColon(trimmed);
      if (colon < 0) { i++; continue; }
      const key = trimmed.slice(0, colon).trim().replace(/^['"]|['"]$/g, '');
      const rest = trimmed.slice(colon + 1).trim();
      i++;
      if (rest === '') {
        // nested block
        const nextIndent = i < lines.length ? indentOf(lines[i]) : -1;
        if (nextIndent > indent) {
          out[key] = parseBlock(nextIndent);
        } else {
          out[key] = null;
        }
      } else if (rest.startsWith('[') || rest.startsWith('{')) {
        out[key] = parseInlineValue(rest);
      } else {
        out[key] = parseScalar(rest);
      }
    }
    return out;
  }

  function parseList(indent) {
    const out = [];
    while (i < lines.length) {
      const line = lines[i];
      const lineIndent = indentOf(line);
      if (lineIndent < indent) break;
      if (lineIndent > indent) { i++; continue; }
      if (!/^\s*-\s/.test(line)) break;
      const dashIdx = line.indexOf('- ');
      const rest = line.slice(dashIdx + 2);
      i++;
      // Inline collection or scalar
      const trimmed = rest.trim();
      if (trimmed === '') {
        // nested block after lone '-'
        const nextIndent = i < lines.length ? indentOf(lines[i]) : -1;
        if (nextIndent > indent) out.push(parseBlock(nextIndent));
        else out.push(null);
        continue;
      }
      // Check if this list item introduces a mapping (contains "key: value").
      const colon = findKeyColon(trimmed);
      if (colon >= 0) {
        // Treat `- key: value` as start of a nested mapping at indent+2 (dash + space).
        // Rewind the virtual indent — synthesize a map with this key.
        const subIndent = dashIdx + 2;
        const key = trimmed.slice(0, colon).trim().replace(/^['"]|['"]$/g, '');
        const vraw = trimmed.slice(colon + 1).trim();
        const entry = {};
        if (vraw === '') {
          const nextIndent = i < lines.length ? indentOf(lines[i]) : -1;
          if (nextIndent > subIndent) {
            entry[key] = parseBlock(nextIndent);
          } else entry[key] = null;
        } else if (vraw.startsWith('[') || vraw.startsWith('{')) {
          entry[key] = parseInlineValue(vraw);
        } else {
          entry[key] = parseScalar(vraw);
        }
        // Then continue absorbing sibling keys at the same subIndent.
        while (i < lines.length) {
          const nl = lines[i];
          const ni = indentOf(nl);
          if (ni < subIndent) break;
          if (ni > subIndent) { i++; continue; }
          if (/^\s*-\s/.test(nl)) break;
          const t = nl.trimStart();
          const c2 = findKeyColon(t);
          if (c2 < 0) { i++; continue; }
          const k2 = t.slice(0, c2).trim().replace(/^['"]|['"]$/g, '');
          const r2 = t.slice(c2 + 1).trim();
          i++;
          if (r2 === '') {
            const nxtI = i < lines.length ? indentOf(lines[i]) : -1;
            if (nxtI > subIndent) entry[k2] = parseBlock(nxtI);
            else entry[k2] = null;
          } else if (r2.startsWith('[') || r2.startsWith('{')) {
            entry[k2] = parseInlineValue(r2);
          } else {
            entry[k2] = parseScalar(r2);
          }
        }
        out.push(entry);
      } else if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
        out.push(parseInlineValue(trimmed));
      } else {
        out.push(parseScalar(trimmed));
      }
    }
    return out;
  }

  // Find the colon that separates `key: value` while respecting URLs/quotes.
  function findKeyColon(trimmed) {
    let inStr = null;
    for (let j = 0; j < trimmed.length; j++) {
      const c = trimmed[j];
      if (inStr) {
        if (c === inStr && trimmed[j - 1] !== '\\') inStr = null;
        continue;
      }
      if (c === '"' || c === "'") { inStr = c; continue; }
      if (c === ':' && (trimmed[j + 1] === ' ' || trimmed[j + 1] == null)) return j;
    }
    return -1;
  }

  const topIndent = lines[0] ? indentOf(lines[0]) : 0;
  return parseBlock(topIndent);
}

// ── 템플릿 치환 ────────────────────────────────────────────────────────────
export function expandPlaceholders(input, vars) {
  if (input == null) return input;
  if (typeof input === 'string') {
    return input.replace(/\$\{([^}]+)\}/g, (_, k) => (vars[k] != null ? String(vars[k]) : ''));
  }
  if (Array.isArray(input)) return input.map((x) => expandPlaceholders(x, vars));
  if (typeof input === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(input)) out[k] = expandPlaceholders(v, vars);
    return out;
  }
  return input;
}

// ── 매니페스트 로더 ────────────────────────────────────────────────────────
export function repoRoot() {
  return path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
}

export function appDir(appId) {
  const d = path.resolve(repoRoot(), 'sim/apps', appId);
  if (!fs.existsSync(d)) throw new Error(`[manifest] 앱 디렉토리 없음: ${d}`);
  return d;
}

export function loadManifest(appId, vars = {}) {
  const dir = appDir(appId);
  const yml = path.join(dir, 'manifest.yaml');
  if (!fs.existsSync(yml)) throw new Error(`[manifest] manifest.yaml 없음: ${yml}`);
  const raw = parseYaml(fs.readFileSync(yml, 'utf8'));
  const vars2 = { repo: repoRoot(), manifest: yml, ...vars };
  return { dir, path: yml, raw, resolved: expandPlaceholders(raw, vars2), vars: vars2 };
}

export function loadFlowsForApp(appId, vars = {}) {
  const { dir, resolved } = loadManifest(appId, vars);
  const out = [];
  for (const f of (resolved.flows ?? [])) {
    if (!f?.path) continue;
    const fp = path.resolve(dir, f.path);
    if (!fs.existsSync(fp)) continue;
    out.push({ path: fp, scope: f.scope ?? '', spec: parseYaml(fs.readFileSync(fp, 'utf8')) });
  }
  return out;
}

export function resolveLanes(manifest, selected) {
  const all = (manifest.resolved?.lanes ?? []).map((l) => l.id);
  const optionalFalse = (manifest.resolved?.lanes ?? []).filter((l) => l.optional === false).map((l) => l.id);
  let picked;
  if (Array.isArray(selected) && selected.length > 0) {
    picked = all.filter((id) => selected.includes(id));
    if (picked.length === 0) throw new Error(`[manifest] 선택 레인 없음 — 요청 ${JSON.stringify(selected)} · 매니페스트 ${JSON.stringify(all)}`);
  } else if (optionalFalse.length > 0) {
    picked = optionalFalse;
  } else {
    // 전부 optional:true 면 전체가 기본값 (A8).
    picked = all.slice();
  }
  const off = all.filter((id) => !picked.includes(id));
  return { all, selected: picked, off };
}

// ── CLI 조회: field 추출 (bash sim-boot.sh 가 호출) ────────────────────────
function pick(obj, dotted) {
  return dotted.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), obj);
}

async function cli() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args[0] === '-h' || args[0] === '--help') {
    console.error('사용: node sim/core/loop/manifest.mjs <app-id> --field <dotted> [--port N] [--ref R]');
    console.error('       node sim/core/loop/manifest.mjs <app-id> --lanes <sel> --resolve');
    process.exit(1);
  }
  const appId = args[0];
  let field = null;
  let selected = null;
  let resolveMode = false;
  const vars = {};
  for (let i = 1; i < args.length; i++) {
    const a = args[i];
    if (a === '--field') { field = args[++i]; }
    else if (a === '--lanes') { selected = args[++i].split(',').map(s => s.trim()).filter(Boolean); }
    else if (a === '--resolve') { resolveMode = true; }
    else if (a === '--port') { vars.port = args[++i]; }
    else if (a === '--ref') { vars.ref = args[++i]; }
    else if (a.startsWith('--var=')) {
      const [k, v] = a.slice(6).split('=');
      vars[k] = v ?? '';
    }
  }
  const m = loadManifest(appId, vars);
  if (resolveMode) {
    const { selected: picked, off, all } = resolveLanes(m, selected);
    process.stdout.write(JSON.stringify({ selected: picked, off, all }) + '\n');
    return;
  }
  if (field) {
    const v = pick(m.resolved, field);
    if (v == null) process.exit(2);
    if (typeof v === 'string') process.stdout.write(v);
    else process.stdout.write(JSON.stringify(v));
    return;
  }
  process.stdout.write(JSON.stringify(m.resolved, null, 2));
}

const isDirect = import.meta.url === `file://${process.argv[1]}` ||
  import.meta.url.endsWith(path.basename(process.argv[1] ?? ''));
if (isDirect) {
  cli().catch((e) => { console.error(e.message || String(e)); process.exit(1); });
}
