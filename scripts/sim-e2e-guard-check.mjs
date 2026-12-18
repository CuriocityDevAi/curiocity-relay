#!/usr/bin/env node
// scripts/sim-e2e-guard-check.mjs — M3-1217-X · M3-1218-B · M3-1218-D
//
// 쉬운 말:
//   relay 는 공개 저장소다. Mac 에서 도는 sim-e2e 워크플로가 남의 PR 코드를 돌리지 않게 막는 설정 5가지가
//   워크플로 파일에 그대로 있는지 기계로 확인한다. 한 줄이라도 빠지면 빨강(종료 코드 1).
//
//   속임수를 하나씩 찾지 않는다. **아는 모양만 통과 · 모르는 모양이면 빨강**이다(M3-1218-D).
//   먼저 parseStrict 가 YAML 의 작은 일부만 읽는다 — 앵커 · 별칭 · <<: · 태그 · 따옴표 키 · { } · 이어지는 줄 ·
//   같은 키 두 번 · 역슬래시 글자 · 탭 · 안 보이는 글자는 모두 "모르는 모양". 그다음 읽은 값으로 아래를 본다.
//
//   ① 같은 저장소 가지에서 연 PR 만: 잡 if 를 || 로 나눈 갈래마다 workflow_dispatch 와 똑같거나,
//      && 조각이 모두 아는 조각이고 그중 하나가 head.repo.full_name == github.repository.
//   ② 이벤트는 아는 것만 (sim-e2e: pull_request · workflow_dispatch / 다른 파일: 거기에 push · schedule · workflow_call).
//      pull_request_target 낱말은 어느 파일에도 없음
//   ③ sim-e2e: permissions 는 contents: read 만 · secrets 낱말 0 · ${{ }} 식은 아는 것 3개만.
//      다른 파일: secrets 는 ${{ secrets.이름 }} 꼴만, pull_request 로 도는 파일에는 없음 · actions: write 없음
//   ④ sim-e2e: runs-on 은 [self-hosted, sim-e2e] 그대로 · 잡 키는 아는 것만.
//      다른 파일: runs-on 은 ubuntu-* · windows-* 한 낱말만 · 잡 uses 는 이 저장소 ./ 만 · 러너 라벨 낱말 없음
//   ⑤ 상시 설계심 8094/8095 는 금지 목록 한 줄에만 · env 는 아는 것만 · 단계(steps) 전체가 STEPS_SHA256 지문과 같음.
//      셸 안의 뜻은 기계가 다 읽을 수 없으므로(포트를 계산으로 만들기 등) 단계는 지문으로 잠근다.
//   (덤) pull_request 는 vars.SIM_E2E_ENABLED == '1' 로만 켜짐 — 5가지 밖 · 빠지면 경고만.
//
// 단계를 일부러 고쳤으면: 이 점검이 새 지문을 찍어 준다. 바뀐 단계를 사람이 읽고 확인한 뒤 STEPS_SHA256 을 바꾼다.
//
// 이 점검은 같은 저장소 실수를 막는 것이다. 포크 PR 은 이 파일 · 워크플로를 지우거나 고칠 수 있으므로
// 포크를 막는 진짜 경계는 저장소 설정 "모든 외부 기여자 승인" 하나다 — gh api 읽기로 따로 본다(docs/sim-e2e-runner.md 단계 ①).
//
// 사용법: node scripts/sim-e2e-guard-check.mjs [워크플로 경로]   (기본 .github/workflows/sim-e2e.yml)
//         같은 폴더의 다른 *.yml · *.yaml 도 ②③④ 로 함께 본다.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DEFAULT_WORKFLOW = path.join(ROOT, '.github/workflows/sim-e2e.yml');
const STEPS_SHA256 = '305488f56701b99113001b00cf9d8bb47d4bc625ec1f164303751045f3a70a12';

// ── 엄격한 읽기 ─────────────────────────────────────────────────────────────

const KEY = /^([A-Za-z_][\w-]*):(?: +(.*))?$/;
const PLAIN_START = /^[^\s\-?:,[\]{}#&*!|>'"%@`]/;
const isMap = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** 한 줄 값. 아는 꼴(빈 값 · '..' · ".." · [a, b] · 맨 글자)이 아니면 던진다. */
function scalar(raw, bad) {
  const v = raw.trim();
  let m;
  if (v === '' || v.startsWith('#')) return null;
  if (v[0] === "'") {
    m = /^'([^']*)'(?: +#.*)?$/.exec(v);
    return m ? m[1] : bad('작은따옴표 값');
  }
  if (v[0] === '"') {
    m = /^"([^"\\]*)"(?: +#.*)?$/.exec(v);
    return m ? m[1] : bad('큰따옴표 값(역슬래시 포함)');
  }
  if (v[0] === '[') {
    m = /^\[([^[\]]*)\](?: +#.*)?$/.exec(v);
    const items = m ? m[1].split(',').map((s) => s.trim()) : [];
    return m && items.every((s) => /^\w[\w./-]*$/.test(s)) ? items : bad('[ ] 목록');
  }
  const plain = v.replace(/ +#.*$/, '');
  if (!PLAIN_START.test(plain) || /: |:$/.test(plain)) return bad('값');
  return plain;
}

/** YAML 의 작은 일부만 읽어 객체로. 모르는 모양이면 줄 번호와 함께 던진다. */
export function parseStrict(text) {
  const lines = text.split('\n');
  const fail = (i, why) => { throw new Error(`${i + 1}번째 줄 모르는 모양 — ${why}: ${(lines[i] ?? '').trim().slice(0, 80)}`); };
  lines.forEach((l, i) => {
    if (/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]|(?! )\p{Zs}/u.test(l)) fail(i, '탭 · 안 보이는 글자');
  });
  const indentOf = (l) => /^ */.exec(l)[0].length;
  const skippable = (l) => /^ *(#.*)?$/.test(l);
  let pos = 0;
  const peek = () => {
    while (pos < lines.length && skippable(lines[pos])) pos++;
    return pos < lines.length ? indentOf(lines[pos]) : -1;
  };

  /** | 또는 > 다음 줄들. 끝에 늘 줄바꿈이 붙어 한 줄 값과 구별된다. */
  function block(parent, folded) {
    const body = [];
    let indent = -1;
    for (; pos < lines.length; pos++) {
      const l = lines[pos];
      const blank = /^ *$/.test(l);
      if (indent < 0 && !blank) {
        if (indentOf(l) <= parent) break;
        indent = indentOf(l);
      }
      if (!blank && indentOf(l) < indent) {
        if (indentOf(l) > parent) fail(pos, '글 덩어리 들여쓰기');
        break;
      }
      if (blank && (indent < 0 || l.length > indent)) {
        if (l !== '') fail(pos, '빈칸만 있는 줄');
      }
      body.push(l.slice(Math.max(indent, 0)));
    }
    while (body.length && body.at(-1) === '') body.pop();
    if (!body.length) fail(pos - 1, '빈 글 덩어리');
    if (folded && body.some((l) => l === '' || l.startsWith(' '))) fail(pos - 1, '접는 글 덩어리 안 빈 줄 · 들여쓰기');
    return `${body.join(folded ? ' ' : '\n')}\n`;
  }

  /** `키: 값` 하나. indent = 그 키가 선 칸. */
  function entry(map, src, indent) {
    const at = pos;
    const m = KEY.exec(src.trimEnd());
    if (!m) fail(at, '"키: 값" 이 아님');
    const [, key, rest = ''] = m;
    if (Object.hasOwn(map, key)) fail(at, `같은 키 두 번(${key})`);
    pos++;
    if (rest === '|' || rest === '>') { map[key] = block(indent, rest === '>'); return; }
    const v = scalar(rest, (why) => fail(at, why));
    const next = peek();
    if (next > indent) {
      if (v !== null) fail(pos, '값이 다음 줄로 이어짐');
      map[key] = node(next);
    } else map[key] = v;
  }

  function node(indent) {
    const isList = lines[pos].startsWith('- ', indent);
    const out = isList ? [] : Object.create(null);
    while (peek() === indent) {
      const src = lines[pos].slice(indent);
      if (!isList) { entry(out, src, indent); continue; }
      const m = /^- ([^ ].*)$/.exec(src);
      if (!m) fail(pos, '목록 줄');
      if (KEY.test(m[1].trimEnd())) {
        const item = Object.create(null);
        entry(item, m[1], indent + 2);
        while (peek() === indent + 2) entry(item, lines[pos].slice(indent + 2), indent + 2);
        out.push(item);
      } else {
        const at = pos;
        const v = scalar(m[1], (why) => fail(at, why));
        if (typeof v !== 'string') fail(at, '목록 값');
        out.push(v);
        pos++;
      }
    }
    if (peek() > indent) fail(pos, '들여쓰기');
    return out;
  }

  if (peek() !== 0) fail(pos, '첫 줄');
  const doc = node(0);
  if (peek() !== -1) fail(pos, '남은 줄');
  if (!isMap(doc)) fail(0, '맨 위가 "키: 값" 이 아님');
  return doc;
}

/** 읽은 값의 글자(키 포함)를 모두 편다. YAML 주석은 이미 빠졌고 run 안의 # 줄은 남는다(GitHub 는 그 안의 식도 푼다). */
function texts(v) {
  if (v === null || v === undefined) return [];
  if (typeof v === 'string') return [v];
  if (Array.isArray(v)) return v.flatMap(texts);
  return Object.entries(v).flatMap(([k, x]) => [k, ...texts(x)]);
}

// ── ① 잡 if ────────────────────────────────────────────────────────────────

const SAME_REPO = 'github.event.pull_request.head.repo.full_name == github.repository';
const DISPATCH = "github.event_name == 'workflow_dispatch'";
const IS_PR = "github.event_name == 'pull_request'";
const VAR_ON = /^vars\.[A-Z][A-Z0-9_]* == '1'$/;

/** if 값을 [갈래[조각]] 으로. ${{ }} 로 통째로 감싼 것 · 갈래를 감싼 괄호 한 겹만 안다. */
function branches(value) {
  const inner = /^\$\{\{(.*)\}\}$/.exec(value)?.[1] ?? value;
  return inner.split('||').map((b) => {
    const t = b.trim();
    return (/^\(([^()]*)\)$/.exec(t)?.[1] ?? t).split('&&').map((p) => p.trim().replace(/ +/g, ' '));
  });
}

/** 잡 if 값이 포크 PR 에서 늘 거짓인지. 문제가 있으면 까닭, 없으면 null. */
export function ifProblem(value) {
  if (typeof value !== 'string' || value === '') return 'if 없음';
  if (value.includes('\n')) return '여러 줄 if';
  for (const parts of branches(value)) {
    if (parts.length === 1 && parts[0] === DISPATCH) continue;
    const unknown = parts.find((p) => p !== SAME_REPO && p !== IS_PR && !VAR_ON.test(p));
    if (unknown !== undefined) return `모르는 조건: ${unknown || '(빈칸)'}`;
    if (!parts.includes(SAME_REPO)) return `같은 저장소 조건이 && 로 묶이지 않은 갈래: ${parts.join(' && ')}`;
  }
  return null;
}

// ── ②③④⑤ 아는 것 목록 ─────────────────────────────────────────────────────

const TOP_KEYS = ['name', 'on', 'permissions', 'concurrency', 'jobs'];
const OTHER_TOP_KEYS = [...TOP_KEYS, 'env'];
const JOB_KEYS = ['name', 'if', 'runs-on', 'timeout-minutes', 'env', 'steps'];
const OTHER_JOB_KEYS = [...JOB_KEYS, 'needs', 'outputs', 'permissions', 'continue-on-error', 'concurrency', 'uses'];
const EVENTS = ['pull_request', 'workflow_dispatch'];
const OTHER_EVENTS = [...EVENTS, 'push', 'schedule', 'workflow_call'];
const EXPRESSIONS = ['github.event.pull_request.number || github.ref', 'vars.SIM_E2E_UPSTREAM_ROOT', 'steps.e2e.outcome'];
const HOSTED = /^(ubuntu|windows)-(latest|\d+\.\d+|20\d\d)$/;
const PORTS_KEY = 'SIM_E2E_FORBIDDEN_PORTS';
const ENV = {
  [PORTS_KEY]: /^8094 8095$/,
  SIM_E2E_APP: /^[\w-]+$/,
  SIM_E2E_UPSTREAM_ROOT: /^\$\{\{ vars\.SIM_E2E_UPSTREAM_ROOT \}\}$/,
  PLAYWRIGHT_VERSION: /^\d+\.\d+\.\d+$/,
};
const SECRET_OK = /\$\{\{ secrets\.[A-Z][A-Z0-9_]*(?: \|\| secrets\.[A-Z][A-Z0-9_]*)* \}\}/g;
const PORT = /(^|\D)809[45](\D|$)/;

const extra = (map, known) => Object.keys(map).filter((k) => !known.includes(k));

/** on: 의 이벤트 이름들 — 한 낱말 · [a, b] · 키 꼴. */
function eventNames(on) {
  if (typeof on === 'string') return [on];
  if (Array.isArray(on)) return on.map(String);
  return isMap(on) ? Object.keys(on) : [];
}

function eventProblems(doc, text, known) {
  const names = eventNames(doc.on);
  const out = names.filter((e) => !known.includes(e)).map((e) => `모르는 이벤트 ${e}`);
  if (!names.length) out.push('on 을 읽지 못함');
  if (/pull_request_target/i.test(text)) out.push('pull_request_target 이 있음');
  return out;
}

/** 다른 워크플로 파일 하나 → { 2: [...], 3: [...], 4: [...] } 문제 목록. */
export function otherWorkflowProblems(raw, siblings = []) {
  const out = { 2: [], 3: [], 4: [] };
  let doc;
  try { doc = parseStrict(raw); } catch (e) {
    for (const k of [2, 3, 4]) out[k].push(e.message);
    return out;
  }
  const text = texts(doc).join('\n');
  out[2] = eventProblems(doc, text, OTHER_EVENTS);

  const hasSecrets = /secrets/i.test(text);
  if (/secrets/i.test(text.replace(SECRET_OK, ''))) out[3].push('모르는 꼴의 secrets');
  else if (hasSecrets && eventNames(doc.on).some((e) => /pull_request|workflow_call/.test(e))) out[3].push('PR 로 도는 파일에 secrets');

  for (const k of extra(doc, OTHER_TOP_KEYS)) out[4].push(`모르는 맨 위 키 ${k}`);
  const jobs = isMap(doc.jobs) ? Object.entries(doc.jobs) : [];
  if (!jobs.length) out[4].push('잡을 읽지 못함');
  for (const p of [doc.permissions, ...jobs.map(([, j]) => j?.permissions)]) {
    if (p === undefined) continue;
    if (!isMap(p) || Object.values(p).some((v) => !['read', 'write', 'none'].includes(v))) out[3].push('모르는 꼴의 permissions');
    else if (p.actions === 'write') out[3].push('actions: write (sim-e2e 를 손으로 돌리기로 부를 수 있음)');
  }
  for (const [n, j] of jobs) {
    if (!isMap(j)) { out[4].push(`잡 ${n} 을 읽지 못함`); continue; }
    for (const k of extra(j, OTHER_JOB_KEYS)) out[4].push(`잡 ${n} 의 모르는 키 ${k}`);
    if (j.uses !== undefined) {
      const file = /^\.\/\.github\/workflows\/([\w.-]+)$/.exec(j.uses)?.[1];
      if (!file || !siblings.includes(file)) out[4].push(`잡 ${n} 이 이 저장소 밖(또는 없는) 워크플로를 부름`);
    } else if (typeof j['runs-on'] !== 'string' || !HOSTED.test(j['runs-on'])) {
      out[4].push(`잡 ${n} 의 runs-on 이 GitHub 호스트(ubuntu · windows) 한 낱말이 아님`);
    }
  }
  if (/self-hosted/i.test(text)) out[4].push('self-hosted 낱말');
  if (/(^|[^\w./-])sim-e2e(?![\w.-])/im.test(text)) out[4].push('sim-e2e 낱말');
  return out;
}

const MARKS = ['', '①', '②', '③', '④', '⑤'];

export function checkWorkflow(raw, others = {}) {
  const problems = { 1: [], 2: [], 3: [], 4: [], 5: [] };
  const warnings = [];
  const finish = (good = {}) => ({
    results: [1, 2, 3, 4, 5].map((id) => ({ id, ok: !problems[id].length, why: problems[id].length ? problems[id].join(' | ') : good[id] })),
    warnings,
  });

  const names = Object.keys(others);
  for (const n of names) {
    for (const [id, list] of Object.entries(otherWorkflowProblems(others[n], names))) {
      if (list.length) problems[id].push(`${n}(${list.join(', ')})`);
    }
  }

  let doc;
  try {
    doc = parseStrict(raw);
    const top = extra(doc, TOP_KEYS);
    if (top.length) throw new Error(`모르는 맨 위 키 ${top.join(', ')}`);
    if (!isMap(doc.jobs) || !Object.values(doc.jobs).every(isMap)) throw new Error('잡을 읽지 못함');
  } catch (e) {
    for (const id of [1, 2, 3, 4, 5]) problems[id].push(e.message); // 읽지 못한 파일은 아무것도 믿지 않는다
    return finish();
  }
  const jobs = Object.entries(doc.jobs);
  const all = texts(doc);
  const text = all.join('\n');

  // ②
  problems[2].push(...eventProblems(doc, text, EVENTS));

  // ③
  if (!isMap(doc.permissions) || Object.keys(doc.permissions).length !== 1 || doc.permissions.contents !== 'read') {
    problems[3].push('permissions 가 contents: read 하나가 아님');
  }
  if (/secrets/i.test(text)) problems[3].push('secrets 낱말이 있음');
  for (const t of all) {
    const left = t.replace(/\$\{\{ (.*?) \}\}/g, (whole, e) => (EXPRESSIONS.includes(e) ? '' : whole));
    if (left.includes('${{') && !jobs.some(([, j]) => j.if === t)) problems[3].push(`모르는 \${{ }} 식: ${left.slice(left.indexOf('${{')).split('\n')[0].slice(0, 60)}`);
  }

  for (const [n, j] of jobs) {
    // ①
    const p = ifProblem(j.if);
    if (p) problems[1].push(`${n} — ${p}`);
    else if (!branches(j.if).filter((b) => b.includes(IS_PR) || b.includes(SAME_REPO)).every((b) => b.includes("vars.SIM_E2E_ENABLED == '1'"))) {
      warnings.push('pull_request 갈래가 vars.SIM_E2E_ENABLED 로 꺼져 있지 않음');
    }
    // ③ · ④
    for (const k of extra(j, JOB_KEYS)) problems[k === 'permissions' ? 3 : 4].push(`잡 ${n} 의 모르는 키 ${k}`);
    const r = j['runs-on'];
    if (!Array.isArray(r) || r.join() !== 'self-hosted,sim-e2e') problems[4].push(`잡 ${n} 의 runs-on 이 [self-hosted, sim-e2e] 가 아님`);
    // ⑤
    const env = isMap(j.env) ? j.env : {};
    for (const [k, v] of Object.entries(env)) if (!Object.hasOwn(ENV, k) || !ENV[k].test(v ?? '')) problems[5].push(`잡 ${n} 의 모르는 env ${k}`);
    if (env[PORTS_KEY] === undefined) problems[5].push(`${PORTS_KEY} 가 없음`);
  }
  if (!jobs.length) problems[1].push('잡이 없음');
  if (all.some((t) => PORT.test(t) && t !== '8094 8095')) problems[5].push('금지 목록 밖에서 8094/8095 를 씀');
  const sha = crypto.createHash('sha256').update(JSON.stringify(jobs.map(([n, j]) => [n, j.steps]))).digest('hex');
  if (sha !== STEPS_SHA256) problems[5].push(`단계(steps)가 아는 모양과 다름 — 바뀐 단계를 사람이 확인한 뒤 STEPS_SHA256 을 ${sha} 로`);

  return finish({
    1: `잡 ${jobs.length}개 모두 갈래마다 head.repo.full_name == github.repository (또는 workflow_dispatch)`,
    2: `pull_request_target 없음 · 아는 이벤트만 (다른 워크플로 ${names.length}개 포함)`,
    3: 'permissions contents: read 만 · secrets 낱말 0 · 아는 식만',
    4: `runs-on [self-hosted, sim-e2e] · 다른 워크플로 ${names.length}개는 GitHub 호스트에서만 돎`,
    5: '8094/8095 는 금지 목록에만 · 단계 지문 같음(포트 가드 포함)',
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_WORKFLOW;
  const dir = path.dirname(file);
  const others = Object.fromEntries(fs.readdirSync(dir)
    .filter((f) => /\.ya?ml$/i.test(f) && path.join(dir, f) !== file)
    .map((f) => [f, fs.readFileSync(path.join(dir, f), 'utf8')]));
  const { results, warnings } = checkWorkflow(fs.readFileSync(file, 'utf8'), others);
  for (const r of results) console.log(`${r.ok ? '✓' : '✘'} ${MARKS[r.id]} ${r.why}`);
  for (const w of warnings) console.log(`⚠ ${w}`);
  const pass = results.filter((r) => r.ok).length;
  console.log(`가드 점검 ${pass}/${results.length} · ${path.relative(process.cwd(), file)}`);
  process.exit(pass === results.length ? 0 : 1);
}
