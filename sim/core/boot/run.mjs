#!/usr/bin/env node
// sim/core/boot/run.mjs — M2-1219-AH: 띄우기 순서(레시피 json)를 그대로 돈다. 앱을 모른다 — 무엇을 어떤 값으로 돌릴지는 전부 레시피에 있다.
//
//   node sim/core/boot/run.mjs --recipe sim/apps/<id>/boot.json [--port N] [--port 이름=N] [--ref 커밋]
//     --check-only  띄우지 않고 띄울 수 있는지만 본다      --clean  지난번에 죽으며 남긴 것만 치운다
//
// 다 뜨면 한 줄 READY <첫 포트> <sha7> · 그 뒤로 떠 있다가 SIGTERM · SIGINT 를 받으면 다 치우고 끝난다.
// 종료 코드: 0 정상 · 1 띄우다 실패 · 2 인자/레시피 · 3 이미 떠 있음/포트 사용 중 · 4 메모리 · 5 상시 설계심이 켜져 있음 · 6 도구/커밋 없음
//
// 레시피 칸 (값 안의 ${이름} 은 아래 값으로 채운다 · 모르는 이름이면 멈춘다)
//   need_mb   이만큼 메모리가 남아야 띄운다
//   ports     { 이름: 번호 } · 첫째가 READY 에 나가는 포트 · listen: false 면 자리만 안다({ "port": N, "listen": false })
//   source    { repo, ref, needs? } — 그 커밋을 꺼내 따로 둔 폴더에서 굽는다. 저장소 폴더는 읽기만 한다
//             ref 를 여럿 적으면 앞에서부터, 있고 needs(꼭 있어야 하는 경로)도 든 첫 커밋을 쓴다 · --ref 나 SIM_BOOT_REF 로 바꾼다
//   vars      { 이름: 글자 } — 위에서 아래로 채운다
//   secrets   [이름…] — 띄울 때마다 새로 만드는 비밀번호. 저장소에 적지 않는다
//   env       { 묶음: { 이름: 값 } } — 명령은 바깥 환경을 물려받지 않고 적은 값만 받는다
//   steps     차례로 돈다. 한 단계 = name + 아래 하나
//     postgres { port, database }          임시 DB 한 개 → ${pg.url} · ${pg.bin} · ${pg.port}
//     run      [명령, 인자…]               끝날 때까지 기다린다 · capture { 이름: 정규식 } 은 출력에서 값을 얻는다
//     serve    [명령, 인자…]               계속 떠 있다 · ready { url, status?, timeout_sec? }
//     copy     [{ from, to, skip? }]       폴더 복사
//     http     [요청…]                     자료 넣기 · 확인 (./http-steps.mjs)
//     곁들이: cwd · env(묶음 이름들 또는 { }) · by_hand(묶음 이름들 — SIM_BOOT_BY_HAND=1, 곧 사람이 켰을 때만 더한다. 기본은 안 더함) · once: true = 같은 커밋 · 같은 값이면 한 번만(굽기)
//             optional: true(http 에만) = 안 되어도 띄우기를 멈추지 않는다. 까닭을 말하고 그 단계가 save 할 값은 모두 '알 수 없음' 이 된다
//             only_if: "${이름}"(optional 에만) = 그 값이 '알 수 없음' 이면 요청을 하나도 안 보내고 위와 같이 된다
//   sidecar   { path, data } — 다 뜨면 0600 으로 적고 끄면 지운다. data.show [{ label, value | path, needs?, open? }] 는 켠 사람의 화면에 보인다(scripts/sim-up.mjs) · open = 켜짐 줄에 적을 주소
//             value 대신 path 를 적으면 연 문의 주소에 붙여 보인다 · needs 의 값을 못 얻었으면 그 줄은 안 나온다
//             serve 의 capture 는 다 뜬 뒤 그 기록에서 읽고, 못 찾으면 멈추지 않고 '알 수 없음' 이 된다
// 값 이름: HOME · app · by_hand(사람이 켰으면 true) · started_by(사람이 켬 · 허브가 켬 · 시험으로 켬) · sha · sha7 · src(꺼낸 폴더) · run(이번에만 쓰는 폴더) · app_dir(레시피 폴더) · port.<이름> · pg.* · secrets · vars · capture

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash, randomInt } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { expand } from '../replay/adapter-manifest.mjs';
import { ALWAYS_ON, listeners } from '../replay/ports.mjs';
import { runRequests } from './http-steps.mjs';

/** serve 의 기록에서 못 찾은 값 */
export const UNKNOWN = '알 수 없음';
class Stop extends Error { constructor(code, message) { super(message); this.code = code; } }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HOME = os.homedir(), STATE = path.join(HOME, '.hub-runner/sim-boot'), BUILD = path.join(HOME, '.hub-runner/sim-build');
const KINDS = ['postgres', 'run', 'serve', 'copy', 'http'];
const KEYS = { recipe: ['$comment', 'need_mb', 'ports', 'source', 'secrets', 'vars', 'env', 'steps', 'sidecar'], step: ['$comment', 'name', 'cwd', 'env', 'by_hand', 'once', 'capture', 'ready', 'optional', 'only_if', ...KINDS] };

/** 글자 · 목록 · 묶음 안의 ${이름} 을 채운다. 모르는 이름을 빈 글자로 두면 엉뚱한 곳에 쓸 수 있어 멈춘다. */
export function fill(value, vars) {
  if (Array.isArray(value)) return value.map((v) => fill(v, vars));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fill(v, vars)]));
  if (typeof value !== 'string') return value;
  for (const [, name, dflt] of value.matchAll(/\$\{([^}:]*)(:-[^}]*)?\}/g)) if (vars[name] == null && dflt === undefined) throw new Stop(2, `모르는 값 이름 \${${name}} — ${value}`);
  const whole = /^\$\{([^}:]*)\}$/.exec(value); // 값 하나뿐이면 숫자는 숫자로 둔다(시작 기록의 포트)
  return whole ? vars[whole[1]] : expand(value, vars);
}

// 헷갈리는 글자(0 · o · 1 · l · i)는 뺀다 — 사람이 보고 친다.
const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
export const madeUp = () => Array.from({ length: 3 }, () => Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join('')).join('-');

/** 한 단계가 받는 환경 값(채우기 전). 사람이 켰을 때만 주는 묶음은 byHand 일 때만 든다. */
export const stepEnv = (r, s, byHand = false) => Object.assign({}, ...(Array.isArray(s.env) ? s.env.map((n) => r.env[n]) : [s.env ?? {}]), ...(byHand ? s.by_hand ?? [] : []).map((n) => r.env[n]));

/** 레시피가 틀렸으면 까닭들을 준다(빈 목록 = 맞음). */
export function checkRecipe(r) {
  const bad = [], strange = (o, keys, at) => Object.keys(o ?? {}).filter((k) => !keys.includes(k)).forEach((k) => bad.push(`${at} 의 모르는 칸 '${k}'`));
  strange(r, KEYS.recipe, '레시피');
  if (!Object.keys(r.ports ?? {}).length) bad.push('ports 가 비었음');
  if (!r.steps?.length) bad.push('steps 가 비었음');
  for (const n of r.secrets ?? []) if (!/^\w+$/.test(n) || n in (r.vars ?? {})) bad.push(`secrets 의 이름 '${n}' 이 이상하거나 vars 와 겹침`);
  const names = new Set();
  for (const [i, s] of (r.steps ?? []).entries()) {
    const at = `단계 ${s.name ?? `#${i + 1}`}`, kinds = KINDS.filter((k) => k in s);
    strange(s, KEYS.step, at);
    if (!/^[a-z0-9-]+$/.test(s.name ?? '')) bad.push(`${at} 의 name 은 소문자 · 숫자 · - 만`);
    if (names.has(s.name)) bad.push(`${at} 의 name 이 겹침`);
    names.add(s.name);
    if (kinds.length !== 1) bad.push(`${at} 는 ${KINDS.join(' · ')} 가운데 하나여야 함 (지금 ${kinds.join(' · ') || '없음'})`);
    if (s.serve && !s.ready?.url) bad.push(`${at} 에 ready.url 이 없음`);
    if (s.once && !(s.run && r.source)) bad.push(`${at} 의 once 는 source 가 있는 run 에만`);
    for (const set of [...(Array.isArray(s.env) ? s.env : []), ...(s.by_hand ?? [])]) if (!r.env?.[set]) bad.push(`${at} 의 env 묶음 '${set}' 이 없음`);
    if (s.optional && !s.http) bad.push(`${at} 의 optional 은 http 에만`);
    if (s.only_if && !s.optional) bad.push(`${at} 의 only_if 는 optional 과 같이만`);
    if (s.postgres && !r.ports?.[s.postgres.port]) bad.push(`${at} 의 포트 이름 '${s.postgres.port}' 가 없음`);
  }
  return bad;
}

export function parseArgs(argv) {
  const o = { recipe: null, ref: null, mode: 'boot', ports: {} };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], next = () => argv[++i] || (() => { throw new Stop(2, `${a} 뒤에 값이 없음`); })();
    if (a === '--recipe') o.recipe = next();
    else if (a === '--ref') o.ref = next();
    else if (a === '--port') { const m = /^(?:([\w-]+)=)?(\d{4,5})$/.exec(next()); if (!m) throw new Stop(2, `포트가 숫자가 아님: ${argv[i]}`); o.ports[m[1] ?? ''] = Number(m[2]); }
    else if (a === '--check-only') o.mode = 'check';
    else if (a === '--clean') o.mode = 'clean';
    else throw new Stop(2, `모르는 인자: ${a}`);
  }
  if (!o.recipe) throw new Stop(2, '--recipe 가 필요함');
  return o;
}

// ── 프로세스: 번호와 태어난 때가 둘 다 맞을 때만 우리 것으로 본다(번호는 남에게 다시 쓰인다) ──
const born = (pid) => { try { return execFileSync('ps', ['-o', 'lstart=', '-p', String(pid)], { encoding: 'utf8', env: { ...process.env, LC_ALL: 'C' }, stdio: ['ignore', 'pipe', 'ignore'] }).trim().replace(/\s+/g, ' '); } catch { return ''; } };
const same = (line) => { const [pid, when] = line.split('|'); return !!when && born(pid) === when; };
const groupAlive = (pid) => { try { process.kill(-pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const signal = (pid, sig) => { try { process.kill(-pid, sig); } catch { /* 이미 끝남 */ } };

/** 이번(또는 지난번) 실행이 남긴 프로세스 · 시작 기록 · 폴더를 치운다. mine = 이 프로세스가 띄운 것(주인이 먼저 죽었어도 무리를 내린다). */
async function sweep(run, mine = new Set()) {
  const read = (f) => { try { return fs.readFileSync(path.join(run, f), 'utf8').split('\n').filter(Boolean); } catch { return []; } };
  const left = read('pids').filter((l) => mine.has(Number(l.split('|')[0])) || same(l)).map((l) => { const [pid, , sig] = l.split('|'); return { pid: Number(pid), sig }; }).reverse();
  for (const { pid, sig } of left) signal(pid, sig);
  for (let i = 0; i < 50 && left.some(({ pid }) => groupAlive(pid)); i++) await sleep(150);
  for (const { pid } of left) signal(pid, 'SIGKILL');
  for (const f of read('sidecar')) if (path.dirname(f) === STATE) fs.rmSync(f, { force: true });
  fs.rmSync(run, { recursive: true, force: true, maxRetries: 5 });
}

function freeMb() {
  if (process.env.SIM_BOOT_FREE_MB) return Number(process.env.SIM_BOOT_FREE_MB);
  try {
    if (process.platform === 'darwin') return Math.floor(os.totalmem() / 1048576 * Number(/free percentage: (\d+)%/.exec(execFileSync('memory_pressure', { encoding: 'utf8' }))[1]) / 100);
    return Math.floor(Number(/^MemAvailable:\s+(\d+)/m.exec(fs.readFileSync('/proc/meminfo', 'utf8'))[1]) / 1024);
  } catch { return NaN; }
}
function findPostgres() {
  const dirs = [process.env.SIM_BOOT_PG_BIN, '/opt/homebrew/opt/postgresql@16/bin', '/usr/local/opt/postgresql@16/bin', '/usr/lib/postgresql/16/bin', ...(process.env.PATH ?? '').split(':')];
  const hit = dirs.find((d) => d && fs.existsSync(path.join(d, 'initdb')) && fs.existsSync(path.join(d, 'postgres')));
  if (!hit) throw new Stop(6, 'Postgres 를 못 찾음 (brew install postgresql@16)');
  return hit;
}

async function main(argv) {
  const opt = parseArgs(argv), file = path.resolve(opt.recipe);
  let recipe;
  try { recipe = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { throw new Stop(2, `레시피를 못 읽음: ${e.message}`); }
  const wrong = checkRecipe(recipe);
  if (wrong.length) throw new Stop(2, `레시피가 틀림 (${opt.recipe})\n  ${wrong.join('\n  ')}`);
  const appDir = path.dirname(file), app = path.basename(appDir), run = path.join(STATE, `run-${app}`);
  if (!/^[a-z0-9-]+$/.test(app)) throw new Stop(2, `레시피 폴더 이름이 앱 이름이 됨 — 소문자 · 숫자 · - 만: ${app}`);

  // 포트
  const names = Object.keys(recipe.ports), port = {}, quiet = [];
  for (const n of names) { const p = recipe.ports[n]; port[n] = p.port ?? p; if (p.listen === false) quiet.push(n); }
  for (const [n, v] of Object.entries(opt.ports)) { const to = n || names[0]; if (!(to in port)) throw new Stop(2, `모르는 포트 이름 '${n}' (${names.join(' · ')})`); port[to] = v; }
  const alwaysOn = process.env.SIM_BOOT_ALWAYS_ON?.split(' ').map(Number) ?? ALWAYS_ON;
  for (const [n, v] of Object.entries(port)) {
    if (!Number.isInteger(v) || v < 1024 || v > 65535) throw new Stop(2, `포트 ${n} 가 이상함: ${v}`);
    if (alwaysOn.includes(v)) throw new Stop(2, `${v} 는 상시 설계심 자리라 쓰지 않는다`);
  }
  if (new Set(Object.values(port)).size !== names.length) throw new Stop(2, `포트가 서로 달라야 함: ${Object.values(port).join(' · ')}`);

  // 지난번에 남은 것
  if (fs.existsSync(run)) {
    const owner = path.join(run, 'owner');
    if (!fs.existsSync(owner) && fs.readdirSync(run).length) throw new Stop(3, `${run} 은 이 명령이 만든 폴더가 아님 — 손대지 않는다`);
    if (fs.existsSync(owner) && same(fs.readFileSync(owner, 'utf8').trim())) throw new Stop(3, `${app} 이 이미 떠 있음 (번호 ${fs.readFileSync(owner, 'utf8').split('|')[0]}) — 먼저 끈다`);
    console.log(`지난번에 남은 것을 치운다: ${run}`);
    await sweep(run);
  }
  if (opt.mode === 'clean') return console.log('치움 끝');

  // 띄워도 되는지
  const on = alwaysOn.find((p) => listeners(p).length);
  if (on) throw new Stop(5, `상시 설계심이 켜져 있음 (포트 ${on}) — 메모리가 모자랄 수 있어 멈춘다. 그것을 끄고 다시 켠다`);
  for (const n of names) if (!quiet.includes(n) && listeners(port[n]).length) throw new Stop(3, `포트 ${port[n]} 를 다른 프로그램이 쓰고 있음 — 건드리지 않고 멈춘다`);
  const free = freeMb(), need = recipe.need_mb ?? 0;
  if (!Number.isFinite(free)) throw new Stop(4, '남은 메모리를 읽지 못해 멈춘다');
  if (free < need) throw new Stop(4, `메모리가 모자람: 남은 것 ${free}MB · 필요한 것 ${need}MB — 다른 것을 끄고 다시 켠다`);
  if (opt.mode === 'check') return console.log(`띄울 수 있음 · 남은 메모리 ${free}MB`);

  const byHand = process.env.SIM_BOOT_BY_HAND === '1', vars = { HOME, app, by_hand: byHand, started_by: byHand ? '사람이 켬' : process.env.HUB_RUNNER_HUB || process.env.SIM_UP_HUB ? '허브가 켬' : '시험으로 켬', app_dir: appDir, run, ...Object.fromEntries(names.map((n) => [`port.${n}`, port[n]])) };
  if (recipe.steps.some((s) => s.postgres)) vars['pg.bin'] = findPostgres();

  // ── 여기서부터 남는 것이 생긴다 ──
  const t0 = Date.now(), say = (m) => console.log(`▶ [${Math.round((Date.now() - t0) / 1000)}초] ${m}`);
  const mine = new Set(), servers = [];
  let leaving;
  const leave = (code, why) => (leaving ??= (async () => {
    if (why) console.error(`✗ ${why}`);
    say('치우는 중');
    await sweep(run, mine);
    console.log(`치움 끝 (종료 코드 ${code})`);
    process.exit(code);
  })());
  fs.mkdirSync(STATE, { recursive: true });
  // 폴더를 만드는 쪽이 하나뿐이라 동시에 둘이 시작해도 하나만 간다.
  try { fs.mkdirSync(run, { mode: 0o700 }); } catch { throw new Stop(3, `${app} 이 이미 뜨는 중`); }
  fs.writeFileSync(path.join(run, 'owner'), `${process.pid}|${born(process.pid)}\n`);
  fs.mkdirSync(path.join(run, 'logs'));
  for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(s, () => leave(0));

  const clean = { PATH: process.env.PATH, HOME, TMPDIR: process.env.TMPDIR ?? '/tmp', LANG: 'en_US.UTF-8', CI: '1' };
  const logOf = (name) => path.join(run, 'logs', `${name}.log`);
  const tail = (name) => fs.readFileSync(logOf(name), 'utf8').trim().split('\n').slice(-25).join('\n');
  /** 제 무리로 띄우고 번호를 적는다. 끄는 중이면 새로 띄우지 않는다. */
  const launch = (name, [cmd, ...args], { cwd = run, env = {}, sig = 'SIGTERM' } = {}) => {
    if (leaving) return new Promise(() => {});
    const fd = fs.openSync(logOf(name), 'a');
    const p = spawn(cmd, args.map(String), { cwd, env: { ...clean, ...env }, detached: true, stdio: ['ignore', fd, fd] });
    fs.closeSync(fd);
    p.gone = new Promise((r) => { p.on('exit', (c, s) => r(c ?? s)); p.on('error', (e) => { fs.appendFileSync(logOf(name), e.message); r(e.message); }); });
    if (p.pid) { mine.add(p.pid); fs.appendFileSync(path.join(run, 'pids'), `${p.pid}|${born(p.pid)}|${sig}\n`); }
    p.alive = () => p.pid && p.exitCode === null && p.signalCode === null;
    return p;
  };
  const exec = async (name, cmd, o) => { const p = await launch(name, cmd, o), code = await p.gone; if (leaving) return new Promise(() => {}); if (p.pid) mine.delete(p.pid); if (code !== 0) throw new Stop(1, `${name} 실패 (${code})\n${tail(name)}`); };
  const serve = async (name, cmd, o, up, limit) => {
    const p = await launch(name, cmd, o);
    servers.push({ name, p });
    for (const until = Date.now() + limit * 1000; ; await sleep(300)) {
      if (!p.alive()) throw new Stop(1, `${name} 이 뜨다가 죽음\n${tail(name)}`);
      if (await up()) return;
      if (Date.now() > until) throw new Stop(1, `${name} 이 ${limit}초 안에 안 뜸\n${tail(name)}`);
    }
  };

  try {
    // 커밋 꺼내기 — 마지막 커밋 하나만 남긴다.
    if (recipe.source) {
      const repo = path.resolve(fill(recipe.source.repo, vars).replace(/^~/, HOME)), given = opt.ref ?? process.env.SIM_BOOT_REF, refs = given ? [given] : [recipe.source.ref].flat(), { needs } = recipe.source;
      const git = async (name, ...a) => exec(name, ['git', '-C', repo, ...a]);
      await git('fetch', 'fetch', '-q', 'origin').catch(() => say('새 커밋을 못 받아 옴 — 있는 것으로 한다'));
      for (const [i, ref] of refs.entries()) {
        const found = await git(`commit-${i}`, 'rev-parse', '--verify', '-q', `${ref}^{commit}`).then(() => fs.readFileSync(logOf(`commit-${i}`), 'utf8').trim(), () => null);
        if (!found || (needs && !await git(`needs-${i}`, 'cat-file', '-e', `${found}:${needs}`).then(() => true, () => false))) continue;
        vars.sha = found; vars.sha7 = found.slice(0, 7);
        say(`커밋 ${vars.sha7} (${ref})`);
        break;
      }
      if (!vars.sha) throw new Stop(6, `'${refs.join(' · ')}' 에 쓸 커밋이 없음 (${repo}${needs ? ` · ${needs} 가 들어 있어야 함` : ''})`);
      const cache = path.join(BUILD, `boot-${app}`);
      vars.src = path.join(cache, vars.sha7);
      fs.mkdirSync(cache, { recursive: true });
      for (const old of fs.readdirSync(cache)) if (/^[0-9a-f]{7}$/.test(old) && old !== vars.sha7) fs.rmSync(path.join(cache, old), { recursive: true, force: true });
      if (!fs.existsSync(path.join(vars.src, '.done-source'))) {
        say(`${vars.sha7} 꺼내기 (처음 보는 커밋)`);
        fs.rmSync(vars.src, { recursive: true, force: true }); fs.mkdirSync(vars.src);
        const tar = path.join(run, 'source.tar');
        await git('archive', 'archive', '-o', tar, vars.sha);
        await exec('extract', ['tar', '-xf', tar, '-C', vars.src]);
        fs.rmSync(tar); fs.writeFileSync(path.join(vars.src, '.done-source'), '');
      }
    }
    for (const n of recipe.secrets ?? []) vars[n] = madeUp();
    for (const [k, v] of Object.entries(recipe.vars ?? {})) vars[k] = fill(v, vars);

    for (const s of recipe.steps) {
      const env = fill(stepEnv(recipe, s, byHand), vars);
      const o = { cwd: fill(s.cwd ?? run, vars), env };
      if (s.postgres) {
        const p = port[s.postgres.port], data = path.join(run, 'pg'), bin = (n) => path.join(vars['pg.bin'], n);
        say(`${s.name}: 임시 DB (포트 ${p})`);
        await exec(`${s.name}-init`, [bin('initdb'), '-D', data, '-U', 'sim', '-A', 'trust', '-E', 'UTF8', '--locale=C']);
        // SIGINT = 붙어 있는 손님을 끊고 바로 내려간다. 버릴 DB 라 fsync 는 끈다.
        await serve(s.name, [bin('postgres'), '-D', data, '-p', String(p), '-h', '127.0.0.1', '-k', '', '-c', 'shared_buffers=64MB', '-c', 'max_connections=60', '-c', 'fsync=off'], { sig: 'SIGINT' },
          async () => { const q = await launch(`${s.name}-ready`, [bin('pg_isready'), '-q', '-h', '127.0.0.1', '-p', String(p)]); const ok = await q.gone === 0; mine.delete(q.pid); return ok; }, 30);
        await exec(`${s.name}-create`, [bin('createdb'), '-h', '127.0.0.1', '-p', String(p), '-U', 'sim', s.postgres.database]);
        Object.assign(vars, { 'pg.port': p, 'pg.url': `postgres://sim@127.0.0.1:${p}/${s.postgres.database}` });
      } else if (s.run) {
        const cmd = fill(s.run, vars), mark = s.once && path.join(vars.src, `.done-${s.name}`);
        const key = createHash('sha256').update(JSON.stringify([cmd, o])).digest('hex');
        if (mark && fs.existsSync(mark) && fs.readFileSync(mark, 'utf8') === key) { say(`${s.name}: 지난번 것을 그대로 쓴다`); continue; }
        say(s.name);
        if (mark) fs.rmSync(mark, { force: true });
        await exec(s.name, cmd, o);
        const out = fs.readFileSync(logOf(s.name), 'utf8');
        for (const [k, re] of Object.entries(s.capture ?? {})) { const m = new RegExp(re, 'm').exec(out); if (!m) throw new Stop(1, `${s.name} 의 출력에서 ${k} 를 못 찾음\n${tail(s.name)}`); vars[k] = m[1] ?? m[0]; }
        if (mark) fs.writeFileSync(mark, key);
      } else if (s.serve) {
        const ready = fill(s.ready, vars);
        say(`${s.name} 띄우기`);
        await serve(s.name, fill(s.serve, vars), o, () => fetch(ready.url, { redirect: 'manual', signal: AbortSignal.timeout(5000) }).then((r) => r.status === (ready.status ?? 200), () => false), ready.timeout_sec ?? 60);
      } else if (s.copy) {
        for (const c of fill(s.copy, vars)) { const skip = (c.skip ?? []).map((x) => path.join(c.from, x)); await fs.promises.cp(c.from, c.to, { recursive: true, verbatimSymlinks: true, filter: (f) => !leaving && !skip.includes(f) }); }
      } else {
        say(s.name);
        try {
          if (s.only_if && fill(s.only_if, vars) === UNKNOWN) throw new Error(`${s.only_if} 가 ${UNKNOWN}`);
          for (const line of await runRequests(s.http, { vars, dir: appDir, fill })) console.log(`  ${line}`);
        } catch (e) {
          if (!s.optional) throw e;
          for (const q of s.http) for (const k of [...Object.keys(q.save ?? {}), ...(q.text ? [q.text] : [])]) vars[k] = UNKNOWN;
          console.log(`  안 됨 — 이 단계 없이 계속: ${e.message}`);
        }
      }
      if (leaving) return;
    }

    for (const s of recipe.steps) if (s.serve) for (const [k, re] of Object.entries(s.capture ?? {})) vars[k] = new RegExp(re, 'm').exec(fs.readFileSync(logOf(s.name), 'utf8'))?.[1] ?? UNKNOWN;
    if (recipe.sidecar) {
      const to = path.resolve(fill(recipe.sidecar.path, vars));
      if (path.dirname(to) !== STATE) throw new Stop(2, `시작 기록은 ${STATE} 바로 아래에만 적는다: ${to}`);
      fs.writeFileSync(path.join(run, 'sidecar'), to + '\n');
      fs.rmSync(to, { force: true });
      fs.writeFileSync(to, JSON.stringify(fill(recipe.sidecar.data, vars), null, 2), { mode: 0o600 });
    }
    say(`다 떴음 · 로그 ${path.join(run, 'logs')}`);
    console.log(`READY ${port[names[0]]}${vars.sha7 ? ` ${vars.sha7}` : ''}`);
    // 하나라도 죽으면 남은 것도 치우고 실패로 끝낸다.
    const dead = await Promise.race(servers.map(({ name, p }) => p.gone.then(() => name)));
    await leave(1, `떠 있던 ${dead} 이 죽음\n${leaving ? '' : tail(dead)}`);
  } catch (e) {
    await leave(e.code > 0 ? e.code : 1, e.message);
  }
}

if (import.meta.main) main(process.argv.slice(2)).catch((e) => { console.error(`✗ ${e.message}`); process.exitCode = e.code > 0 ? e.code : 1; });
