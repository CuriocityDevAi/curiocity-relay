// sim/core/replay/run.mjs — M3-1213-G (L3): 무인 재생기. 사용법과 종료 코드는 scripts/sim-replay.sh 머리글.
//   초록 = 대본이 끝까지 갔고, 걸은 단계가 모두 실행됐고, 검사가 전부 맞음. 그 밖은 전부 빨강이거나 오류다.
//   --case <id,...> = 승인한 길 대신 실패로 저장한 길을 걷는다 (fail-case.mjs). 이때만 종료 코드 3 = 빨강은 없고 사람이 봐야 하는 것이 있음.
//   케이스를 하나도 못 걸으면 초록(0)이 아니라 1 이다.
//   --before <SHA> 또는 <이름>=<SHA>[,…] (--case 와 같이) = 고치기 전 코드로 같은 길을 먼저 걷고, 전 빨강 · 후 초록일 때만 "고쳐짐"이라고 적는다.
//     안 적은 앱은 고친 뒤와 같은 코드다. 초록이어도 "재현 안 됨"이면 종료 코드 3. 시험용: --break-before <이름> = 고치기 전 쪽만 망가뜨린다.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { loadConfig } from '../../../scripts/sim-build-fork.mjs';
import { caseTable, hideTyped, judgeCase, OUTCOME, outcomeTable, selectCases, withBefore } from './fail-case.mjs';
import { selectPaths } from './select.mjs';
import { bootStack, breakProxy, EnvError, findModules, lockWarnings, pinShas } from './stack.mjs';

const CHANNEL_REPO = process.env.SIM_CHANNEL_REPO ?? 'https://github.com/CuriocityDevAi/curiocity-sim-channel.git';

/** --sha <레인>=<SHA> 하나. 모양이 틀리거나 같은 레인을 두 번 적으면 멈춘다 — 조용히 다른 커밋을 시험하지 않게. 레인 이름은 pinShas 가 어댑터 선언과 견준다. */
function addSha(shas, v) {
  const m = /^([^=\s]+)=([0-9a-f]{7,40})$/.exec(v);
  if (!m) throw new EnvError(`--sha 는 <레인>=<SHA 7~40자>: '${v}'`);
  if (Object.hasOwn(shas, m[1])) throw new EnvError(`--sha 에 ${m[1]} 레인이 두 번 있음`);
  shas[m[1]] = m[2];
}

export function parseArgs(argv) {
  const out = { shas: {}, strict: false };
  const list = (v) => [...new Set(v.split(',').map((s) => s.trim()).filter(Boolean))];
  const named = { '--paths': (v) => { out.ids = list(v); }, '--case': (v) => { out.cases = list(v); }, '--channel': (v) => { out.channel = path.resolve(v); }, '--out': (v) => { out.out = path.resolve(v); }, '--break': (v) => { out.breakName = v; }, '--break-before': (v) => { out.breakBefore = v; }, '--before': (v) => { out.before = list(v); }, '--app': (v) => { out.app = v; }, '--sha': (v) => addSha(out.shas, v) };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--strict') { out.strict = true; continue; }
    const set = named[argv[i]], value = argv[++i];
    if (!set) throw new EnvError(`모르는 옵션: ${argv[i - 1]}`);
    if (!value || value.startsWith('--')) throw new EnvError(`${argv[i - 1]} 에 값이 없음`);
    set(value);
  }
  if (!out.app) throw new EnvError('--app 이 없음');
  if (out.ids?.length === 0) throw new EnvError('--paths 에 길이 없음');
  if (out.cases?.length === 0) throw new EnvError('--case 에 케이스가 없음');
  if (out.cases && out.ids) throw new EnvError('--case 와 --paths 는 같이 쓸 수 없음');
  if (out.before && !out.cases) throw new EnvError('--before 는 --case 와 같이 써야 함');
  if (out.before && (!out.before.length || (out.before.length > 1 && !out.before.every((s) => s.includes('='))))) throw new EnvError('--before 는 <SHA> 하나 또는 <이름>=<SHA>,<이름>=<SHA>');
  if (out.breakBefore && !out.before) throw new EnvError('--break-before 는 --before 와 같이 써야 함');
  return out;
}

/** --before 의 글 → 고치기 전 코드 전부. 이름 없는 SHA 는 그 커밋이 있는 저장소 하나를 찾는다. */
export function beforeShas(config, after, given, pin = pinShas) {
  const one = (lane, sha) => pin({ ...config, build_sources: { [lane]: config.build_sources[lane] } }, { [lane]: sha })[lane];
  const out = { ...after };
  for (const item of given) {
    if (item.includes('=')) {
      const [lane, sha] = item.split('=');
      if (!Object.hasOwn(config.build_sources, lane) || !sha) throw new EnvError(`--before 의 ${item} 을 모름 (${Object.keys(config.build_sources).join(' · ')} = <SHA>)`);
      out[lane] = one(lane, sha);
      continue;
    }
    const hits = Object.keys(config.build_sources).flatMap((lane) => { try { return [[lane, one(lane, item)]]; } catch { return []; } });
    if (hits.length !== 1) throw new EnvError(`--before 의 ${item} 이 ${hits.length ? '여러 저장소에 있음' : '어느 저장소에도 없음'} — <이름>=<SHA> 로 적어야 함`);
    out[hits[0][0]] = hits[0][1];
  }
  return out;
}

const plain = (s) => String(s ?? '').replace(/\u001b\[[0-9;]*m/g, '');
const oneLine = (s) => s.replace(/\s+/g, ' ').trim();

/** Playwright 의 JSON 결과 → { color:'green'|'red', at?, want?, got?, shot?, ms }. 초록의 조건을 하나라도 못 채우면 빨강. */
export function readResult(json, steps, exitCode) {
  const tests = (function walk(s) { return [...(s.specs ?? []).flatMap((x) => x.tests), ...(s.suites ?? []).flatMap(walk)]; })(json ?? {});
  const r = tests[0]?.results?.at(-1);
  const shot = r?.attachments?.find((a) => a.contentType === 'image/png')?.path ?? null;
  const ran = (r?.steps ?? []).filter((s) => /^#\d+ · /.test(s.title) && !s.error).length;
  const red = (at, want, got) => ({ color: 'red', at, want: oneLine(want).slice(0, 160), got: oneLine(got).slice(0, 160), shot, ms: r?.duration ?? 0 });
  if (exitCode === 0 && tests.length === 1 && tests[0].results.length === 1 && r.status === 'passed' && tests[0].status === 'expected' && ran === steps && !json.errors?.length) return { color: 'green', shot, ms: r.duration };
  if (!r) return red('시작 전', '대본 실행', plain(json?.errors?.[0]?.message ?? `결과가 없음 (exit ${exitCode})`));
  const failed = (r.steps ?? []).find((s) => s.error);
  const message = plain(r.errors?.[0]?.message ?? r.error?.message ?? failed?.error?.message ?? `단계 ${steps}개 중 ${ran}개만 실행됨 (${r.status})`);
  const pick = (re) => re.exec(message)?.[1];
  const diff = (mark) => [...message.matchAll(new RegExp(`^\\${mark} {1,}(.+)$`, 'gm'))].map((m) => m[1].trim()).filter((x) => !/^(Expected|Received)\b/.test(x) && !/^[[\]{}(),]*$/.test(x)).join(' ');
  const where = [.../(?:iframe#frame-([\w-]+))/.exec(message)?.slice(1) ?? [], /data-testid="([^"]+)"/.exec(message)?.[1]].filter(Boolean).join(' ');
  const title = /^#(\d+)/.exec(failed?.title ?? '')?.[1];
  const at = (failed ? (title ? `${title}단계` : failed.title) : `${ran}단계 뒤`) + (where ? ` · ${where}` : '');
  const first = message.split('\n').map((l) => l.trim()).find(Boolean);
  const text = /toHaveText/.test(first);
  return red(at, (text && pick(/^- (?:unexpected )?(?!Expected)(.+)$/m) ? diff('-') : pick(/^\s*Expected[^:\n]*:\s*(.+)$/m)) || first,
    diff('+') || pick(/^\s*Received[^:\n]*:\s*(.+)$/m) || (/not found|waiting for/.test(message) ? '화면에 없음' : first));
}

const PW_CONFIG = (inspect, use) => `import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir: '.', testMatch: /\\.spec\\.mjs$/, timeout: 60_000, expect: { timeout: 45_000 }, workers: 1, retries: 0, forbidOnly: true,
  outputDir: ${JSON.stringify(inspect)}, reporter: [['json']], use: ${JSON.stringify({ video: 'off', trace: 'off', ...use })} });
`;

/** 판정이 스스로 실패한 케이스 — 길이 끊겼으면 빨강, 끝까지 걸었으면 사람이 본다. */
const brokenJudge = (bubbles, walked, e) => {
  const why = `판정하다 멈춤 — ${e.message}`;
  return { ms: walked.ms, shot: null, color: walked.color === 'green' ? 'human' : 'red', at: walked.at ?? '판정', want: walked.want ?? null, got: walked.got ?? why,
    bubbles: bubbles.map(({ key, looks, want, picked, ...b }) => ({ ...b, compare: 'human', seen: null, shot: null, why })) };
};

/** 실패 케이스를 걷는 도구가 남긴 기록에는 번호가 그대로 있다 — 폴더는 지우고 글은 가린다. 케이스의 사진은 cases/ 에 따로 있다. */
function hideRecords({ shots, report, log, hide }) {
  fs.rmSync(shots, { recursive: true, force: true });
  if (fs.existsSync(report)) {
    const text = fs.readFileSync(report, 'utf8');
    let json = null;
    try { json = JSON.parse(text); } catch { /* 쓰다 만 파일 — 글로 가린다 */ }
    fs.writeFileSync(report, json ? JSON.stringify(json, (_, v) => (typeof v === 'string' ? hide(v) : v)) : hide(text));
  }
  if (fs.existsSync(log)) fs.writeFileSync(log, hide(fs.readFileSync(log, 'utf8')));
}

/** 걷는 도구의 자식까지 다 끝날 때까지 — 취소하면 자식이 조금 더 살아서 화면 글을 남긴다. 15초 넘게 안 끝나면 끝낸다. */
async function groupGone(pid) {
  const send = (sig) => { try { process.kill(-pid, sig); return true; } catch { return false; } };
  for (const until = Date.now() + 15_000; send(0); await new Promise((r) => setTimeout(r, 50))) if (Date.now() > until) send('SIGKILL');
}

/** 준비된 길들을 떠 있는 설계심에서 하나씩 걷는다. 길마다 앞 손님을 비운다. */
export async function walkPaths({ stack, paths, dir, modules, port = stack.simPort, onRow = () => {}, signal }) {
  const work = path.join(dir, 'specs');
  fs.mkdirSync(work, { recursive: true });
  fs.rmSync(path.join(work, 'node_modules'), { force: true });
  fs.symlinkSync(modules, path.join(work, 'node_modules'));
  const rows = [];
  for (const p of paths) {
    const began = Date.now();
    const shots = path.join(dir, 'shots', p.id), report = path.join(dir, p.id + '.json'), logFile = path.join(dir, p.id + '.log');
    fs.rmSync(report, { force: true });
    fs.writeFileSync(path.join(work, 'playwright.config.mjs'), PW_CONFIG(shots, p.bubbles ? { screenshot: 'off', viewport: { width: 1440, height: 1400 } } : { screenshot: 'on' })); // 실패 케이스의 사진은 번호를 덮고 스스로 찍는다 — 앱 화면이 원래 크기로 들어갈 창
    const looked = path.join(dir, 'cases', p.id);
    if (p.bubbles) { fs.rmSync(looked, { recursive: true, force: true }); fs.mkdirSync(looked, { recursive: true }); }
    fs.writeFileSync(path.join(work, p.id + '.spec.mjs'), p.spec);
    const fresh = await stack.reset();
    const code = await new Promise((done) => {
      const log = fs.openSync(logFile, 'w');
      const { SIM_REPLAY_PHONE: _, SIM_REPLAY_PIN: __, ...env } = process.env; // 앞에서 정해 둔 번호가 새 번호를 덮지 않게
      const child = spawn(process.execPath, [path.join(modules, '@playwright/test/cli.js'), 'test', '-c', path.join(work, 'playwright.config.mjs'), `/${p.id}.spec.mjs`],
        { cwd: work, env: { ...env, ...fresh, ...p.env, SIM_CASE_DIR: looked, SIM_PORT: String(port), PLAYWRIGHT_JSON_OUTPUT_NAME: report }, stdio: ['ignore', log, log], detached: true, signal });
      fs.closeSync(log);
      child.on('error', () => { if (!child.pid) done(-1); }); // 취소도 error 로 온다 — 떠 있던 것은 끝날 때까지 기다려야 기록을 다 가린다
      child.on('close', (c) => groupGone(child.pid).then(() => done(c)));
    });
    let json = null;
    try { json = JSON.parse(fs.readFileSync(report, 'utf8')); } catch { /* 결과 파일이 없으면 readResult 가 빨강으로 센다 */ }
    const hide = (s) => (s == null ? s : hideTyped(s, p.env?.SIM_REPLAY_PHONE));
    if (p.bubbles) hideRecords({ shots, report, log: logFile, hide }); // 취소됐어도 먼저 가린다
    if (signal?.aborted) throw signal.reason;
    const walked = readResult(json, p.steps, code);
    let result = walked;
    if (p.bubbles) {
      for (const k of ['at', 'want', 'got']) walked[k] = hide(walked[k]);
      // 케이스 하나의 판정이 던져도 나머지는 걷는다 — 초록이 아니라 사람이 본다.
      try { result = judgeCase(p.bubbles, walked, looked); } catch (e) { result = brokenJudge(p.bubbles, walked, e); }
    }
    if (!p.bubbles && result.shot && fs.existsSync(result.shot)) { const to = path.join(dir, 'shots', p.id + '.png'); fs.copyFileSync(result.shot, to); result.shot = to; }
    const row = { ...p, spec: undefined, env: undefined, ...result, total_ms: Date.now() - began };
    if (row.color === 'red' && !(await stack.healthy())) throw new EnvError(`${p.id} 를 걷는 도중 서버가 죽음 — 로그 ${stack.dir}`);
    if (p.data && p.data !== stack.start.seed.data_sha256) row.note = `상품 · 가격 데이터가 ${p.bubbles ? '걸을' : '승인'} 때와 다름`;
    rows.push(row);
    onRow(row);
  }
  return rows;
}

const LABEL = { green: '초록', red: '빨강', human: '사람이 봐야 함', unreplayable: '재생 불가' };
export function table(rows) {
  // 이름이 같은 길이 둘 이상이면 무엇이 다른지 붙인다.
  const nameOf = (r) => (r.hint && rows.some((x) => x !== r && x.name === r.name) ? `${r.name} (${r.hint})` : r.name);
  const cell = (s) => String(s ?? '').replace(/\|/g, '\\|');
  return ['| 길 | 이름 | 결과 | 어디서 | 기대 값 | 본 값 / 이유 | 초 | 스샷 |', '|---|---|---|---|---|---|---|---|',
    ...rows.map((r) => `| ${[r.id, nameOf(r), LABEL[r.color ?? r.state], r.at ?? '', r.want ?? '', [r.got ?? r.reason, r.note].filter(Boolean).join(' · '), r.total_ms ? (r.total_ms / 1000).toFixed(0) : '', r.shot ?? ''].map(cell).join(' | ')} |`)].join('\n');
}

export function exitCodeOf(rows, strict) {
  if (rows.some((r) => r.state === 'ready' && !['green', 'human'].includes(r.color)) || (strict && rows.some((r) => r.state === 'unreplayable'))) return 1;
  return rows.some((r) => r.color === 'human' || (r.outcome && r.outcome !== 'fixed')) ? 3 : 0;
}

/** 화면은 안 건드리고 서버 답만 늦추는 망가뜨림인가. */
export const slowOnly = (b) => typeof b !== 'string' && !b.html;

/** 재생하려면 어댑터에 무엇을 굽고(build_sources) 어떻게 걷는지(replay)가 다 있어야 한다. 커밋 고정(pinShas)만 쓰는 쪽은 replay 가 없어도 된다. */
export function needReplay(config) {
  if (!config.build_sources || !config.replay) throw new EnvError(`어댑터 ${config.id} 는 재생할 수 없음 — sim.config.json 에 build_sources · replay 선언이 있어야 함`);
}

async function main(argv) {
  const began = Date.now(), say = (s) => console.log(`[${((Date.now() - began) / 1000).toFixed(0).padStart(3)}초] ${s}`);
  const args = parseArgs(argv), config = loadConfig(args.app), rules = config.replay;
  needReplay(config);
  for (const b of [args.breakName, args.breakBefore]) if (b && !rules.breaks?.[b]) throw new EnvError(`모르는 망가뜨림: ${b} (${Object.keys(rules.breaks ?? {}).join(' · ')})`);
  const dir = args.out ?? path.join(os.homedir(), '.hub-runner/sim-replay', new Date().toISOString().replace(/[:.]/g, '-'));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-replay-'));
  const cancel = new AbortController();
  let stack, proxy;
  for (const [sig, code] of [['SIGINT', 130], ['SIGTERM', 143], ['SIGHUP', 129]]) process.on(sig, () => { if (!cancel.signal.aborted) { say('취소 — 치우는 중'); cancel.abort(Object.assign(new Error('취소됨'), { exit: code })); } });
  const orCancel = (p) => Promise.race([p, new Promise((_, no) => { if (cancel.signal.aborted) no(cancel.signal.reason); cancel.signal.addEventListener('abort', () => no(cancel.signal.reason)); })]);
  try {
    const channel = path.join(tmp, 'channel');
    if (args.channel) {
      if (!fs.existsSync(args.channel)) throw new EnvError(`채널 폴더가 없음: ${args.channel}`);
      fs.mkdirSync(channel);
      for (const d of ['paths', 'fails']) if (fs.existsSync(path.join(args.channel, d))) fs.cpSync(path.join(args.channel, d), path.join(channel, d), { recursive: true });
    } else {
      try { execFileSync('git', ['clone', '-q', '--depth', '1', CHANNEL_REPO, channel], { stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } }); } catch (e) { throw new EnvError(`채널 저장소를 못 받음 (${CHANNEL_REPO}) — ${oneLine(String(e.stderr)).slice(0, 400)}`); }
    }
    let found;
    try { found = args.cases ? selectCases(channel, { ids: args.cases, rules, app: config.id }) : selectPaths(channel, { ids: args.ids, rules, app: config.id, legacyFlat: config.channel?.legacy_flat === true }); } catch (e) { throw new EnvError(e.message); }
    const ready = found.filter((p) => p.state === 'ready'), blocked = found.filter((p) => p.state !== 'ready');
    say(`${args.cases ? '실패 케이스' : '승인된 길'} ${found.length}개 · 재생할 길 ${ready.length}개 · 재생 불가 ${blocked.length}개`);
    const shas = pinShas(config, args.shas);
    const short = (s) => Object.entries(s).map(([k, v]) => `${k}@${v.slice(0, 7)}`).join(' · ');
    const old = args.before ? beforeShas(config, shas, args.before) : null;
    if (old && !args.breakBefore && Object.keys(shas).every((k) => old[k] === shas[k])) throw new EnvError(`고치기 전과 고친 뒤가 같은 코드임 (${short(shas)}) — 견줄 것이 없음`);
    const pinned = short(shas), warned = [...new Set([...lockWarnings(config, shas), ...(old ? lockWarnings(config, old) : [])])];
    let rows = [...blocked], bootMs = 0;
    if (ready.length) {
      fs.mkdirSync(dir, { recursive: true });
      say(`코드 고정: ${pinned}${old ? ` (고치기 전: ${short(old)})` : ''}`);
      for (const w of warned) say(w);
      const modules = findModules(config);
      // 한 벌을 새 DB 로 띄워 걷고 내린다. 고치기 전과 뒤는 한 벌씩 차례로 — 둘 다 빈 DB 에서 시작해야 견줄 수 있다.
      const walkOn = async (code, to, breakName, label = '') => {
        fs.mkdirSync(to, { recursive: true });
        const booting = bootStack({ appId: args.app, shas: code, dir: path.join(tmp, 'stack'), log: say });
        booting.then((s) => { stack = s; }, () => {});
        const bootAt = Date.now();
        try { stack = await orCancel(booting); } catch (e) { if (cancel.signal.aborted) await booting.then((s) => s.stop(), () => {}); throw e; }
        bootMs += Date.now() - bootAt;
        say(`${label}준비됨 (${((Date.now() - bootAt) / 1000).toFixed(0)}초) · 설계심 포트 ${stack.simPort}`);
        if (breakName) { proxy = await breakProxy(stack.simPort, rules.breaks[breakName]); say(`⚠ ${label}일부러 망가뜨림: ${breakName}${slowOnly(rules.breaks[breakName]) ? ' — 서버 답만 늦춤(값은 그대로라 빨강이 정상은 아님)' : ' — 빨강이 나와야 정상'}`); }
        const got = await walkPaths({ stack, paths: ready, dir: to, modules, port: proxy?.port, signal: cancel.signal, onRow: (r) => say(`${label}${LABEL[r.color]} · ${r.id} · ${r.name} · ${(r.total_ms / 1000).toFixed(0)}초`) });
        proxy?.close();
        await stack.stop();
        stack = proxy = null;
        fs.rmSync(path.join(tmp, 'stack'), { recursive: true, force: true });
        return got;
      };
      const was = old ? await walkOn(old, path.join(dir, 'before'), args.breakBefore, '고치기 전 · ') : null;
      const now = await walkOn(shas, dir, args.breakName);
      rows = [...now.map((r, i) => (was ? withBefore(r, was[i]) : r)), ...blocked];
      // broken 이 있으면 시험용 결과다 — 어느 쪽을 망가뜨렸든 답으로 올리지 않는다.
      fs.writeFileSync(path.join(dir, 'result.json'), JSON.stringify({ at: new Date().toISOString(), shas, before_shas: old, broken: args.breakName ?? args.breakBefore ?? null, boot_ms: bootMs, rows }, null, 2));
    } else say('재생할 길 없음');
    if (rows.length) console.log(`\n시험한 코드: ${pinned}\n\n${table(rows)}\n`);
    if (args.cases && ready.length) console.log(caseTable(rows) + '\n');
    if (old && ready.length) console.log(`고치기 전 ${short(old)}${args.breakBefore ? ` (망가뜨림 ${args.breakBefore})` : ''} → 고친 뒤 ${pinned}\n\n${outcomeTable(rows)}\n`);
    else if (args.cases && ready.length) console.log('⚠ 고치기 전 코드로는 안 걸음 — 초록이어도 "지금 맞다"일 뿐 고쳐졌는지는 모름 (--before <고치기 전 SHA>)\n');
    const count = (c) => rows.filter((r) => (r.color ?? r.state) === c).length;
    const code = exitCodeOf(rows, args.strict || !!args.cases);
    if (blocked.length) console.log(`⚠ 재생 불가 ${blocked.length}개 — 이 길은 지켜지지 않고 있음${args.strict ? ' (--strict 라서 실패)' : args.cases ? ' (케이스를 못 걸어서 실패)' : ''}`);
    for (const w of ready.length ? warned : []) console.log(w);
    console.log(`결과: ${pinned} · 초록 ${count('green')} · 빨강 ${count('red')}${args.cases ? ` · 사람이 봐야 함 ${count('human')}` : ''}${old ? ` · 판정: ${Object.entries(OUTCOME).map(([k, v]) => `${v} ${rows.filter((r) => r.outcome === k).length}`).join(' · ')}` : ''} · 재생 불가 ${blocked.length} · 준비 ${(bootMs / 1000).toFixed(0)}초 · 전체 ${((Date.now() - began) / 1000).toFixed(0)}초 · 종료 코드 ${code}${ready.length ? ` · 기록 ${dir}` : ''}`);
    return code;
  } catch (e) {
    const logs = path.join(tmp, 'stack');
    if (!e.exit && fs.existsSync(logs)) for (const f of ['boot.log', 'serve.log']) if (fs.existsSync(path.join(logs, f))) { fs.mkdirSync(dir, { recursive: true }); fs.copyFileSync(path.join(logs, f), path.join(dir, f)); }
    throw e;
  } finally {
    proxy?.close();
    await stack?.stop();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main(process.argv.slice(2)).then((code) => process.exit(code), (e) => {
    console.error(e.exit ? '취소됨 · 초록이 아님' : `✗ 오류(초록도 빨강도 아님): ${e instanceof EnvError ? e.message : e.stack}`);
    process.exit(e.exit ?? 2);
  });
}
