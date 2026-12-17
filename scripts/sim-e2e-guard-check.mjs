#!/usr/bin/env node
// scripts/sim-e2e-guard-check.mjs — M3-1217-X · M3-1218-B
//
// 쉬운 말:
//   relay 는 공개 저장소다. Mac 에서 도는 sim-e2e 워크플로가 남의 PR 코드를 돌리지 않게 막는 설정 5가지가
//   워크플로 파일에 그대로 있는지 기계로 확인한다. 한 줄이라도 빠지면 빨강(종료 코드 1).
//
//   ① 같은 저장소 가지에서 연 PR 만: 잡 if 를 || 로 나눈 갈래마다
//      github.event_name == 'workflow_dispatch' 와 똑같거나, && 로 묶은 조각 중 하나가 정확히
//      github.event.pull_request.head.repo.full_name == github.repository 여야 한다(always() · != · 갈래 덧붙이기 = 빨강).
//      ${{ }} 바깥에 글자가 붙은 if(문자열이 되어 늘 참) · 여러 줄 if 도 빨강.
//   ② pull_request_target 없음
//   ③ permissions 는 contents: read 만 · secrets 낱말 0 (secrets.X · secrets[...] · toJSON(secrets) 모두)
//   ④ runs-on 이 [self-hosted, sim-e2e] · 같은 폴더의 다른 워크플로는 self-hosted · sim-e2e · macOS · ARM64 라벨이나
//      ${{ }} 로 만든 runs-on 을 쓰지 않음 (이 러너를 다른 파일이 잡지 못하게)
//   ⑤ 상시 설계심 8094/8095 를 쓰지 않음 (금지 목록 SIM_E2E_FORBIDDEN_PORTS 한 줄에만 · 그 가드 단계가 있음)
//   (덤) pull_request 는 vars.SIM_E2E_ENABLED == '1' 로만 켜짐 — 5가지 밖 · 빠지면 경고만.
//
// 이 점검은 같은 저장소 실수를 막는 것이다. 포크 PR 은 이 파일 · 워크플로를 지우거나 고칠 수 있으므로
// 포크를 막는 진짜 경계는 저장소 설정 "모든 외부 기여자 승인" 하나다 — gh api 읽기로 따로 본다(docs/sim-e2e-runner.md 단계 ①).
//
// 사용법: node scripts/sim-e2e-guard-check.mjs [워크플로 경로]   (기본 .github/workflows/sim-e2e.yml)
//         같은 폴더의 다른 *.yml · *.yaml 도 ④ 로 함께 본다.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DEFAULT_WORKFLOW = path.join(ROOT, '.github/workflows/sim-e2e.yml');
const FORBIDDEN = ['8094', '8095'];

/** 주석을 뺀다 — 줄 전체 주석과 공백 뒤 # 주석. 따옴표 안의 # 은 이 워크플로에 없다고 본다. */
export function stripComments(text) {
  return text.split('\n').map((l) => (/^\s*#/.test(l) ? '' : l.replace(/\s+#(?![{]).*$/, ''))).join('\n');
}

/** 맨 왼쪽(들여쓰기 0) 키의 블록을 돌려준다. */
function topBlock(lines, key) {
  const i = lines.findIndex((l) => new RegExp(`^${key}:`).test(l));
  if (i < 0) return null;
  const out = [lines[i]];
  for (let j = i + 1; j < lines.length && (lines[j] === '' || /^\s/.test(lines[j])); j++) out.push(lines[j]);
  return out;
}

/** jobs 아래 잡 이름 → 그 잡의 줄들. */
function jobBlocks(lines) {
  const jobs = topBlock(lines, 'jobs') ?? [];
  const out = {};
  let cur = null;
  for (const l of jobs.slice(1)) {
    const m = /^ {2}([\w-]+):\s*$/.exec(l);
    if (m) { cur = m[1]; out[cur] = []; continue; }
    if (cur) out[cur].push(l);
  }
  return out;
}

const SAME_REPO_EXACT = 'github.event.pull_request.head.repo.full_name == github.repository';
const DISPATCH_EXACT = "github.event_name == 'workflow_dispatch'";

const norm = (e) => e.replace(/\s+/g, ' ').trim();

/** 맨 바깥 괄호 한 겹을 벗긴다(짝이 맞을 때만). */
function unwrap(e) {
  let x = norm(e);
  for (;;) {
    if (!x.startsWith('(') || !x.endsWith(')')) return x;
    let depth = 0;
    let closesAtEnd = true;
    for (let i = 0; i < x.length; i++) {
      if (x[i] === '(') depth++;
      else if (x[i] === ')') depth--;
      if (depth === 0 && i < x.length - 1) { closesAtEnd = false; break; }
    }
    if (!closesAtEnd) return x;
    x = norm(x.slice(1, -1));
  }
}

/** 괄호 · 따옴표 밖의 op(|| 또는 &&)로 나눈다. */
export function splitTop(e, op) {
  const out = [];
  let depth = 0;
  let quote = false;
  let cur = '';
  for (let i = 0; i < e.length; i++) {
    const c = e[i];
    if (c === "'") quote = !quote;
    if (!quote) {
      if (c === '(') depth++;
      else if (c === ')') depth--;
      else if (depth === 0 && e.startsWith(op, i)) { out.push(cur); cur = ''; i += op.length - 1; continue; }
    }
    cur += c;
  }
  out.push(cur);
  return out.map(norm);
}

/** 잡 if 한 줄이 포크 PR 에서 늘 거짓인지. 문제가 있으면 까닭 문자열, 없으면 null. */
export function ifProblem(ifLine) {
  if (!ifLine) return 'if 없음';
  let v = ifLine.replace(/^\s*if:\s*/, '').trim();
  if (!v || /^[|>]/.test(v)) return '여러 줄 if';
  if (v.includes('${{')) {
    const m = /^\$\{\{(.*)\}\}$/.exec(v);
    if (!m || m[1].includes('${{') || m[1].includes('}}')) return '${{ }} 바깥에 글자가 붙은 if (문자열이 되어 늘 참)';
    v = m[1];
  }
  for (const branch of splitTop(unwrap(v), '||').map(unwrap)) {
    if (branch === DISPATCH_EXACT) continue;
    const parts = splitTop(branch, '&&').map(unwrap);
    if (!parts.includes(SAME_REPO_EXACT)) return `같은 저장소 조건이 && 로 묶이지 않은 갈래: ${branch}`;
  }
  return null;
}

/** runs-on 값(한 줄 · [..] · 다음 줄들의 - 목록)을 라벨 배열로. ${{ }} 면 dynamic. */
export function runsOnEntries(lines) {
  const out = [];
  lines.forEach((l, i) => {
    const m = /^(\s*)runs-on:\s*(.*)$/.exec(l);
    if (!m) return;
    const indent = m[1].length;
    let raw = m[2].trim();
    const labels = [];
    if (raw === '') {
      for (let j = i + 1; j < lines.length; j++) {
        const lj = lines[j];
        if (lj.trim() === '') continue;
        if ((/^\s*/.exec(lj)[0].length) <= indent) break;
        raw += ` ${lj.trim()}`;
        const item = /^\s*-\s*(.+)$/.exec(lj);
        if (item) labels.push(item[1]);
        const lab = /^\s*labels:\s*(.+)$/.exec(lj);
        if (lab) labels.push(...(/\[(.*)\]/.exec(lab[1])?.[1] ?? lab[1]).split(','));
      }
    } else {
      labels.push(...(/\[(.*)\]/.exec(raw)?.[1] ?? raw).split(','));
    }
    out.push({ dynamic: raw.includes('${{'), labels: labels.map((s) => s.trim().replace(/['"]/g, '')).filter(Boolean) });
  });
  return out;
}

const RUNNER_LABELS = /^(self-hosted|sim-e2e|macos|arm64)$/i;

/** 다른 워크플로 파일이 이 러너를 잡을 수 있는지. 문제 목록. */
export function otherWorkflowProblems(others) {
  const out = [];
  for (const [name, raw] of Object.entries(others)) {
    const text = stripComments(raw);
    const hit = new Set();
    for (const r of runsOnEntries(text.split('\n'))) {
      if (r.dynamic) hit.add('${{ }} runs-on');
      for (const l of r.labels) if (RUNNER_LABELS.test(l)) hit.add(l);
    }
    if (/\bself-hosted\b/.test(text)) hit.add('self-hosted');
    if (/(^|[^\w./-])sim-e2e(?![\w.-])/m.test(text)) hit.add('sim-e2e');
    if (hit.size) out.push(`${name}(${[...hit].join(', ')})`);
  }
  return out;
}

export function checkWorkflow(raw, others = {}) {
  const text = stripComments(raw);
  const lines = text.split('\n');
  const jobs = jobBlocks(lines);
  const names = Object.keys(jobs);
  const results = [];
  const add = (id, ok, why) => results.push({ id, ok, why });

  // ①
  const noGuard = names
    .map((n) => [n, ifProblem(jobs[n].find((l) => /^ {4}if:/.test(l)))])
    .filter(([, p]) => p);
  add(1, names.length > 0 && noGuard.length === 0,
    names.length === 0 ? '잡이 없음' : noGuard.length ? `같은 저장소 가드가 새는 잡: ${noGuard.map(([n, p]) => `${n} — ${p}`).join(' | ')}` : `잡 ${names.length}개 모두 갈래마다 head.repo.full_name == github.repository (또는 workflow_dispatch)`);

  // ②
  const prt = /\bpull_request_target\b/.test(text);
  add(2, !prt, prt ? 'pull_request_target 이 있음' : 'pull_request_target 없음');

  // ③
  const perm = topBlock(lines, 'permissions');
  const permBody = (perm ?? []).slice(1).map((l) => l.trim()).filter(Boolean);
  const jobPerm = names.some((n) => jobs[n].some((l) => /^ {4}permissions:/.test(l)));
  const secrets = (text.match(/\bsecrets\b[.\w[\]-]*/g) ?? []);
  const permOk = perm && perm[0].trim() === 'permissions:' && permBody.length === 1 && permBody[0] === 'contents: read' && !jobPerm;
  add(3, Boolean(permOk) && secrets.length === 0,
    !permOk ? `permissions 가 contents: read 하나가 아님 (${perm ? [perm[0].trim(), ...permBody].join(' / ') : '없음'}${jobPerm ? ' · 잡 단위 permissions 있음' : ''})`
      : secrets.length ? `secrets 낱말 ${secrets.length}건: ${[...new Set(secrets)].join(', ')}` : 'permissions contents: read 만 · secrets 낱말 0');

  // ④
  const badRuns = names.filter((n) => {
    const r = jobs[n].find((l) => /^ {4}runs-on:/.test(l));
    if (!r) return true;
    const labels = (/\[(.*)\]/.exec(r)?.[1] ?? r.replace(/^\s*runs-on:\s*/, '')).split(',').map((s) => s.trim().replace(/['"]/g, ''));
    return !(labels.includes('self-hosted') && labels.includes('sim-e2e'));
  });
  const strayRunners = otherWorkflowProblems(others);
  add(4, names.length > 0 && badRuns.length === 0 && strayRunners.length === 0,
    badRuns.length ? `sim-e2e 라벨 아닌 잡: ${badRuns.join(', ')}`
      : strayRunners.length ? `다른 워크플로가 이 러너 라벨을 씀: ${strayRunners.join(' | ')}`
        : `runs-on [self-hosted, sim-e2e] · 다른 워크플로 ${Object.keys(others).length}개는 이 러너 라벨 안 씀`);

  // ⑤
  const portLines = lines.filter((l) => FORBIDDEN.some((p) => new RegExp(`(^|\\D)${p}(\\D|$)`).test(l)));
  const stray = portLines.filter((l) => !/^\s*SIM_E2E_FORBIDDEN_PORTS:/.test(l));
  const declared = portLines.some((l) => /^\s*SIM_E2E_FORBIDDEN_PORTS:/.test(l) && FORBIDDEN.every((p) => l.includes(p)));
  const guardStep = /-\s*name:.*포트 가드/.test(text) && /process\.env\.SIM_E2E_FORBIDDEN_PORTS/.test(text);
  add(5, stray.length === 0 && declared && guardStep,
    stray.length ? `8094/8095 를 쓰는 줄: ${stray.map((l) => l.trim()).join(' | ')}`
      : !declared ? 'SIM_E2E_FORBIDDEN_PORTS 에 8094 8095 가 없음' : !guardStep ? '포트 가드 단계가 없음' : '8094/8095 는 금지 목록에만 · 포트 가드 단계 있음');

  const gated = names.every((n) => {
    const ifLine = jobs[n].find((l) => /^ {4}if:/.test(l)) ?? '';
    return ifLine.split('||').filter((p) => /'pull_request'/.test(p)).every((p) => /vars\.SIM_E2E_ENABLED\s*==\s*'1'/.test(p));
  });
  return { results, warnings: gated ? [] : ['pull_request 갈래가 vars.SIM_E2E_ENABLED 로 꺼져 있지 않음'] };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_WORKFLOW;
  const dir = path.dirname(file);
  const others = Object.fromEntries(fs.readdirSync(dir)
    .filter((f) => /\.ya?ml$/.test(f) && path.join(dir, f) !== file)
    .map((f) => [f, fs.readFileSync(path.join(dir, f), 'utf8')]));
  const { results, warnings } = checkWorkflow(fs.readFileSync(file, 'utf8'), others);
  const marks = ['', '①', '②', '③', '④', '⑤'];
  for (const r of results) console.log(`${r.ok ? '✓' : '✘'} ${marks[r.id]} ${r.why}`);
  for (const w of warnings) console.log(`⚠ ${w}`);
  const pass = results.filter((r) => r.ok).length;
  console.log(`가드 점검 ${pass}/${results.length} · ${path.relative(process.cwd(), file)}`);
  process.exit(pass === results.length ? 0 : 1);
}
