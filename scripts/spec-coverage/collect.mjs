#!/usr/bin/env node
/**
 * spec-coverage/collect.mjs
 *
 * 정답표(YAML) ↔ 테스트 결과(JSON) 연결 수집기.
 * 테스트 이름에 "[CELL-ID]" 형태로 태그된 테스트를 찾아
 * 칸별 통과/실패/없음을 집계한다.
 *
 * 사용법: node scripts/spec-coverage/collect.mjs \
 *   --spec specs/flows/pos-cd-sync.yaml \
 *   --results path/to/vitest-report.json [path/to/playwright-report.json ...] \
 *   [--out specs/flows/pos-cd-sync.coverage.json]
 *
 * 출력: JSON coverage 파일 + 사람용 마크다운 표 (stdout)
 */

import { readFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';

// ── CLI 인수 파싱 ─────────────────────────────────────────────────────────────

function parseArgs(argv) {
  const args = { results: [], out: null, spec: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--spec') args.spec = argv[++i];
    else if (argv[i] === '--results') {
      while (argv[i + 1] && !argv[i + 1].startsWith('--')) args.results.push(argv[++i]);
    } else if (argv[i] === '--out') args.out = argv[++i];
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
if (!args.spec) {
  console.error('Usage: node collect.mjs --spec <yaml> --results <json...> [--out <json>]');
  process.exit(1);
}

// ── YAML 파싱 (최소 인라인 파서 — entries 블록 전용) ─────────────────────────

/**
 * pos-cd-sync.yaml 의 entries 목록을 파싱한다.
 * 완전한 YAML 파서 대신, entries 블록의 필드를 줄 단위로 추출.
 * entries 외 블록은 무시.
 */
function parseSpecYaml(text) {
  const entries = [];
  const lines = text.split('\n');
  let inEntries = false;
  let current = null;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trimEnd();

    if (trimmed === 'entries:') { inEntries = true; continue; }
    if (!inEntries) continue;

    // 최상위 다음 블록이 나오면 (entries 아닌 최상위 key)
    if (/^[a-z_]+:/.test(trimmed) && !trimmed.startsWith('  ')) { inEntries = false; continue; }

    // 새 entry 시작
    if (/^  - id:\s+(.+)/.test(trimmed)) {
      if (current) entries.push(current);
      current = { id: trimmed.match(/^  - id:\s+(.+)/)[1].trim(), when: '', verify: null, status: null };
      continue;
    }
    if (!current) continue;

    const whenM = trimmed.match(/^\s+when:\s+"(.+)"$/);
    if (whenM) { current.when = whenM[1]; continue; }

    const verifyM = trimmed.match(/^\s+verify:\s+(.+)$/);
    if (verifyM) { current.verify = verifyM[1].replace(/^["']|["']$/g, '').trim(); continue; }

    const statusM = trimmed.match(/^\s+status:\s+(.+)$/);
    if (statusM) { current.status = statusM[1].replace(/^["']|["']$/g, '').trim(); continue; }
  }
  if (current) entries.push(current);
  return { entries };
}

const specPath = resolve(args.spec);
const specDoc = parseSpecYaml(readFileSync(specPath, 'utf8'));

// 칸 맵: id → 칸 메타
const cellMap = {};
for (const entry of specDoc.entries ?? []) {
  if (!entry.id) continue;
  cellMap[entry.id] = {
    id: entry.id,
    summary: entry.when ?? '',
    verify: entry.verify ?? null,  // "실기 필요" 등
    status: entry.status ?? null,
  };
}

const allCellIds = new Set(Object.keys(cellMap));

// ── 테스트 결과 파싱 ──────────────────────────────────────────────────────────

// 테스트 이름에서 [CELL-ID] 추출
const CELL_TAG_RE = /\[([A-Z][A-Z0-9-]+)\]/g;

function extractCellIds(name) {
  const ids = [];
  let m;
  CELL_TAG_RE.lastIndex = 0;
  while ((m = CELL_TAG_RE.exec(name)) !== null) ids.push(m[1]);
  return ids;
}

// vitest/jest JSON reporter 형식 처리
// vitest: { testResults: [{ name: filePath, assertionResults: [{ fullName, status }] }] }
// jest:   { testResults: [{ testFilePath, testResults: [{ fullName, status }] }] }
function parseVitestJson(data) {
  const tests = [];
  const suites = data.testResults ?? data.suites ?? [];
  for (const suite of suites) {
    const filePath = suite.name ?? suite.testFilePath ?? suite.filepath ?? '';
    const innerTests = suite.assertionResults ?? suite.testResults ?? suite.tests ?? [];
    for (const t of innerTests) {
      tests.push({
        name: t.fullName ?? t.name ?? '',
        passed: (t.status ?? '') === 'passed',
        source: filePath,
      });
    }
  }
  return tests;
}

// Playwright JSON reporter 형식 처리
// { suites: [{ title, specs: [{ title, tests: [{ results: [{ status }] }] }] }] }
function parsePwJson(data) {
  const tests = [];
  function walkSuites(suites, prefix) {
    for (const s of suites ?? []) {
      const title = prefix ? `${prefix} > ${s.title}` : (s.title ?? '');
      for (const spec of s.specs ?? []) {
        const specTitle = spec.title ?? '';
        const fullName = title ? `${title} > ${specTitle}` : specTitle;
        const passed = (spec.tests ?? []).every(
          (t) => (t.results ?? []).every((r) => r.status === 'passed'),
        );
        const ok = (spec.tests ?? []).length > 0;
        if (ok) tests.push({ name: fullName, passed, source: s.file ?? '' });
      }
      walkSuites(s.suites ?? [], title);
    }
  }
  walkSuites(data.suites ?? [], '');
  return tests;
}

function parseResultFile(filePath) {
  const raw = JSON.parse(readFileSync(resolve(filePath), 'utf8'));
  // 간단한 휴리스틱: Playwright 는 최상위에 "suites" 키만, vitest/jest 는 "testResults"
  if (raw.suites && !raw.testResults) return parsePwJson(raw);
  return parseVitestJson(raw);
}

const allTests = [];
for (const rPath of args.results) {
  try {
    allTests.push(...parseResultFile(rPath));
  } catch (e) {
    console.warn(`[warn] 결과 파일 파싱 실패: ${rPath} — ${e.message}`);
  }
}

// ── 칸별 집계 ─────────────────────────────────────────────────────────────────

// cellId → { tests: [{name, passed, source}], result: 'pass'|'fail'|'none' }
const coverage = {};
for (const id of allCellIds) coverage[id] = { tests: [], result: 'none' };

const unknownTags = [];

for (const t of allTests) {
  const cellIds = extractCellIds(t.name);
  if (cellIds.length === 0) continue;
  for (const id of cellIds) {
    if (!allCellIds.has(id)) {
      unknownTags.push({ id, testName: t.name, source: t.source });
      continue;
    }
    coverage[id].tests.push({ name: t.name, passed: t.passed, source: t.source });
    if (!t.passed) {
      coverage[id].result = 'fail';
    } else if (coverage[id].result !== 'fail') {
      coverage[id].result = 'pass';
    }
  }
}

// ── 출력 JSON 구성 ─────────────────────────────────────────────────────────────

const commitHash = process.env.GIT_COMMIT ?? process.env.GITHUB_SHA ?? null;
const runId = process.env.GITHUB_RUN_ID ?? null;

const outputJson = {
  generated: new Date().toISOString(),
  spec: args.spec,
  commit: commitHash,
  run: runId,
  cells: {},
  warnings: { unknownTags },
};

for (const [id, cov] of Object.entries(coverage)) {
  outputJson.cells[id] = {
    result: cov.result,
    tests: cov.tests.map((t) => ({ name: t.name, passed: t.passed, source: t.source })),
    source: {
      repo: 'agilo-medusa-pos-fork',
      commit: commitHash,
      run: runId,
    },
  };
}

const outPath = args.out ?? 'specs/flows/pos-cd-sync.coverage.json';
writeFileSync(resolve(outPath), JSON.stringify(outputJson, null, 2), 'utf8');
console.error(`[collect] coverage JSON → ${outPath}`);

// ── 사람용 마크다운 표 ─────────────────────────────────────────────────────────

const RESULT_EMOJI = { pass: '✅', fail: '❌', none: '⬜' };

const lines = [
  '## spec-coverage 결과판',
  '',
  `생성: ${new Date().toISOString()}  `,
  `정답표: \`${args.spec}\`  `,
  `테스트 결과 파일: ${args.results.length}개  `,
  '',
  '| 칸 id | when (한 줄) | 결과 | verify | 테스트 수 |',
  '|-------|------------|------|--------|---------|',
];

for (const id of [...allCellIds].sort()) {
  const cov = coverage[id];
  const cell = cellMap[id];
  const emoji = RESULT_EMOJI[cov.result] ?? '⬜';
  const verifyNote = cell.verify ?? 'auto';
  const testCount = cov.tests.length;
  const when = (cell.summary ?? '').replace(/\n/g, ' ').slice(0, 60);
  lines.push(`| \`${id}\` | ${when} | ${emoji} ${cov.result} | ${verifyNote} | ${testCount} |`);
}

if (unknownTags.length > 0) {
  lines.push('');
  lines.push('### 경고: YAML 에 없는 칸 id 태그');
  lines.push('');
  lines.push('| 태그 id | 테스트 이름 | 파일 |');
  lines.push('|--------|-----------|------|');
  for (const u of unknownTags) {
    lines.push(`| \`${u.id}\` | ${u.testName} | ${u.source} |`);
  }
}

lines.push('');
const summary = Object.values(coverage);
const passCount = summary.filter((c) => c.result === 'pass').length;
const failCount = summary.filter((c) => c.result === 'fail').length;
const noneCount = summary.filter((c) => c.result === 'none').length;
lines.push(
  `**요약**: 전체 ${allCellIds.size}칸 · ✅ ${passCount} · ❌ ${failCount} · ⬜ ${noneCount} (미태그)`,
);

console.log(lines.join('\n'));
