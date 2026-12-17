#!/usr/bin/env node
// scripts/sim-e2e-guard-check.mjs — M3-1217-X
//
// 쉬운 말:
//   relay 는 공개 저장소다. Mac 에서 도는 sim-e2e 워크플로가 남의 PR 코드를 돌리지 않게 막는 설정 5가지가
//   워크플로 파일에 그대로 있는지 기계로 확인한다. 한 줄이라도 빠지면 빨강(종료 코드 1).
//
//   ① 같은 저장소 가지에서 연 PR 만: 잡 if 에 head.repo.full_name == github.repository
//   ② pull_request_target 없음
//   ③ permissions 는 contents: read 만 · secrets 참조 0
//   ④ runs-on 이 [self-hosted, sim-e2e]
//   ⑤ 상시 설계심 8094/8095 를 쓰지 않음 (금지 목록 SIM_E2E_FORBIDDEN_PORTS 한 줄에만 · 그 가드 단계가 있음)
//   (덤) pull_request 는 vars.SIM_E2E_ENABLED == '1' 로만 켜짐 — 5가지 밖 · 빠지면 경고만.
//
// 외부 기여자 승인(저장소 설정)은 파일에 없으니 여기서 보지 않는다 — gh api 읽기로 따로 본다(docs/sim-e2e-runner.md ②).
//
// 사용법: node scripts/sim-e2e-guard-check.mjs [워크플로 경로]   (기본 .github/workflows/sim-e2e.yml)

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

const SAME_REPO = /github\.event\.pull_request\.head\.repo\.full_name\s*==\s*github\.repository\b/;

export function checkWorkflow(raw) {
  const text = stripComments(raw);
  const lines = text.split('\n');
  const jobs = jobBlocks(lines);
  const names = Object.keys(jobs);
  const results = [];
  const add = (id, ok, why) => results.push({ id, ok, why });

  // ①
  const noGuard = names.filter((n) => {
    const ifLine = jobs[n].find((l) => /^ {4}if:/.test(l));
    if (!ifLine || !SAME_REPO.test(ifLine)) return true;
    // pull_request 로 도는 갈래가 같은 저장소 조건과 && 로 묶여 있어야 한다.
    return ifLine.split('||').some((part) => /event_name\s*==\s*'pull_request'/.test(part) && !SAME_REPO.test(part));
  });
  add(1, names.length > 0 && noGuard.length === 0,
    names.length === 0 ? '잡이 없음' : noGuard.length ? `같은 저장소 가드 없는 잡: ${noGuard.join(', ')}` : `잡 ${names.length}개 모두 head.repo.full_name == github.repository`);

  // ②
  const prt = /\bpull_request_target\b/.test(text);
  add(2, !prt, prt ? 'pull_request_target 이 있음' : 'pull_request_target 없음');

  // ③
  const perm = topBlock(lines, 'permissions');
  const permBody = (perm ?? []).slice(1).map((l) => l.trim()).filter(Boolean);
  const jobPerm = names.some((n) => jobs[n].some((l) => /^ {4}permissions:/.test(l)));
  const secrets = (text.match(/\bsecrets\.[\w-]+|\bsecrets\[/g) ?? []);
  const permOk = perm && perm[0].trim() === 'permissions:' && permBody.length === 1 && permBody[0] === 'contents: read' && !jobPerm;
  add(3, Boolean(permOk) && secrets.length === 0,
    !permOk ? `permissions 가 contents: read 하나가 아님 (${perm ? [perm[0].trim(), ...permBody].join(' / ') : '없음'}${jobPerm ? ' · 잡 단위 permissions 있음' : ''})`
      : secrets.length ? `secrets 참조 ${secrets.length}건: ${[...new Set(secrets)].join(', ')}` : 'permissions contents: read 만 · secrets 참조 0');

  // ④
  const badRuns = names.filter((n) => {
    const r = jobs[n].find((l) => /^ {4}runs-on:/.test(l));
    if (!r) return true;
    const labels = (/\[(.*)\]/.exec(r)?.[1] ?? r.replace(/^\s*runs-on:\s*/, '')).split(',').map((s) => s.trim().replace(/['"]/g, ''));
    return !(labels.includes('self-hosted') && labels.includes('sim-e2e'));
  });
  add(4, names.length > 0 && badRuns.length === 0, badRuns.length ? `sim-e2e 라벨 아닌 잡: ${badRuns.join(', ')}` : 'runs-on [self-hosted, sim-e2e]');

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
  const { results, warnings } = checkWorkflow(fs.readFileSync(file, 'utf8'));
  const marks = ['', '①', '②', '③', '④', '⑤'];
  for (const r of results) console.log(`${r.ok ? '✓' : '✘'} ${marks[r.id]} ${r.why}`);
  for (const w of warnings) console.log(`⚠ ${w}`);
  const pass = results.filter((r) => r.ok).length;
  console.log(`가드 점검 ${pass}/${results.length} · ${path.relative(process.cwd(), file)}`);
  process.exit(pass === results.length ? 0 : 1);
}
