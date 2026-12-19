// M3-1219-E · U10 · 앱을 진짜 값이 없는 자리에서만 띄운다.
// 진짜 값을 찾아내지 않는다. 앱 리포를 임시 폴더에 복사하되 값 파일(.env* · .dev.vars* · .npmrc)은 처음부터 담지 않고,
// wrangler 설정은 남길 칸(wrangler-keep.mjs) + 가짜 vars 만으로 새로 쓴다. 환경 변수도 빈 것에서 시작한다. 원래 폴더는 읽기만 한다.
// node_modules 도 링크로 잇지 않고 복사한다: 링크면 패키지의 실제 자리가 원래 폴더라, 제 자리 기준으로 위쪽 .env 를 읽는 패키지가 진짜 값을 본다.
// 오류 글에는 파일 이름만 넣는다(내용 · 값은 안 넣음).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { keepConfig } from './wrangler-keep.mjs';

/** 부모 환경에서 받는 것 전부. 나머지는 이름이 무엇이든 넘기지 않는다. */
export const PASS_ENV = Object.freeze(['PATH', 'LANG', 'LC_ALL', 'LC_CTYPE', 'TZ']);
const VALUE_FILE = /^\.(env|dev\.vars|npmrc)/i;
const SKIP_DIR = new Set(['.git', '.wrangler']); // .wrangler = 지난 실행이 남긴 상태
const MAX_FILES = 300000;
const VALUE_ARG = /^--(env-file|env-file-if-exists|var|vars|secrets-file)(=|$)/;

const inside = (p, dir) => p === dir || p.startsWith(dir.endsWith(path.sep) ? dir : dir + path.sep);
const hasPart = (p, name) => p.split(path.sep).includes(name);
const stop = (why) => { throw new Error(`앱을 띄우지 않음 — ${why}`); };

const CONFIG_EXT = /\.(toml|jsonc?)$/i;
const WRANGLER_NAMES = ['wrangler.toml', 'wrangler.json', 'wrangler.jsonc'];

/** wrangler 설정인가. 이름이 달라도(--config) 내용으로 알아본다. pkg = node_modules 안: .json 은 너무 많아 이름으로만 본다(인자로 지목하면 따로 바꾼다). */
function isWorkerConfig(file, name = path.basename(file), pkg = false) {
  if (!CONFIG_EXT.test(name)) return false;
  if (/^wrangler\./i.test(name) || (!pkg && /^wrangler/i.test(name))) return true;
  if (/^(package(-lock)?|tsconfig.*)\.json$/i.test(name) || (pkg && /\.json$/i.test(name))) return false;
  const text = fs.readFileSync(file, 'utf8');
  return /compatibility_date/.test(text) || (/\.toml$/i.test(name) ? /\bvars\b/.test(text) : /"vars"/.test(text) && /"(main|name)"/.test(text));
}

// 설정이나 띄울 폴더를 고르는 인자. 짧은 것은 묶어 쓰거나 값을 붙여 쓸 수 있다(-c x · -c=x · -c/x)
const CHOOSE_LONG = /^--(config|cwd|prefix|dir)(?:=(.*))?$/s;
const CHOOSE_SHORT = /^-[A-Za-z]*?[cC](?:=?(.*))?$/s;
const SHELL = /^(ba|z|da|k)?sh$/;

/** 인자에서 경로로 쓰일 글을 모은다 → [{ text, config: 설정으로 지목했나, chosen: 위 인자의 값인가 }] */
function argPaths(command, args, exists) {
  const out = [];
  const scan = (list, shell) => list.forEach((arg, i) => {
    const a = String(arg);
    const long = CHOOSE_LONG.exec(a);
    const short = !long && !shell && !a.startsWith('--') ? CHOOSE_SHORT.exec(a) : null;
    if (long || short) {
      const text = (long ? long[2] : short[1]) || list[i + 1];
      if (text != null) out.push({ text: String(text), chosen: true, config: long ? long[1] === 'config' : /c/.test(a.split(/[=/.]/)[0]) });
    }
    const plain = a.replace(/^-[^=]*=/s, '');
    if (!a.startsWith('-') || plain !== a) out.push({ text: plain, chosen: false, config: false });
    // 셸에 글로 넘긴 명령(sh -c "wrangler dev --config …")은 낱말로 다시 본다
    if (/\s/.test(a) && !exists(plain)) scan(a.split(/[\s'"`;&|()]+/).filter(Boolean), false);
  });
  scan(args, SHELL.test(path.basename(String(command))));
  return out;
}

/** 값 → TOML 한 줄 값(JSON 으로 나타낼 수 있는 것만). */
const toml = (v) => (Array.isArray(v) ? `[${v.map(toml).join(', ')}]`
  : v && typeof v === 'object' ? `{ ${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)} = ${toml(x)}`).join(', ')} }` : JSON.stringify(v));

/** 남길 칸 + 가짜 값만 넣은 설정 글. */
export function fakeVarsConfig(raw, values, name, fixPath) {
  const out = keepConfig(raw, values, fixPath);
  return /\.toml$/i.test(name) ? Object.entries(out).map(([k, v]) => `${JSON.stringify(k)} = ${toml(v)}\n`).join('') : JSON.stringify(out, null, 2);
}

// 설정은 앱이 쓰는 wrangler 의 읽기 함수로 읽는다(글자 맞추기로 지우면 놓치는 모양이 생긴다).
const READ = `const [tool, file, out] = process.argv.slice(1);
const { rawConfig } = require(tool).experimental_readRawConfig({ config: file });
require('node:fs').writeFileSync(out, JSON.stringify(rawConfig)); process.exit(0);`;

/**
 * 빈 자리를 만든다. 실패하면 던지고 아무것도 남기지 않는다.
 * @param opts.root   앱 리포 뿌리(실제 경로) · opts.alias 부르는 쪽이 적은 그대로의 뿌리(링크일 수 있음)
 * @param opts.entries 앱 시작 파일들(그 자리의 node_modules 도 복사한다)
 * @param opts.values 앱이 받을 값 전부 { 이름: 가짜 값 } · opts.control 막는 장치용 환경 변수
 */
export function createBox({ root, alias, entries = [], values, control = {} }) {
  const tmp = fs.realpathSync.native(os.tmpdir());
  if (inside(tmp, root)) stop('임시 폴더가 앱 리포 안이라 빈 자리를 만들 수 없다');
  // 도구들은 위쪽 폴더로도 값 파일을 찾아 올라간다
  for (let d = tmp; ; d = path.dirname(d)) {
    const hit = fs.readdirSync(d).find((n) => VALUE_FILE.test(n) || /^wrangler\.(toml|jsonc?)$/i.test(n));
    if (hit) stop(`임시 폴더 위쪽에 값 파일이 있다: ${path.join(d, hit)}`);
    if (d === path.dirname(d)) break;
  }
  const box = fs.mkdtempSync(path.join(tmp, 'sim-fakes-box-'));
  const app = path.join(box, 'app');
  const children = new Set();
  const trees = [{ src: root, dst: app }]; // 원래 자리 → 복사 자리
  const queue = [];
  const done = new Set();
  const configs = new Map(); // 복사 자리 설정 파일 → { from, why = 아직 못 바꾼 까닭(바꿨으면 null), pkg = 패키지 안이라 지목할 때만 바꿈 }
  let files = 0;

  const shown = (p) => (inside(p, root) ? path.relative(root, p) || '.' : p);
  // 앱 리포 안은 뿌리 기준으로 본다(뿌리 자체가 어느 node_modules 안에 있을 수 있다)
  const inPkg = (p) => hasPart(inside(p, root) ? path.relative(root, p) : p, 'node_modules');
  const treeOf = (p) => trees.filter((t) => inside(p, t.src)).sort((a, b) => b.src.length - a.src.length)[0];
  const toBox = (p) => { const t = treeOf(p); return t && path.join(t.dst, path.relative(t.src, p)); };
  const once = (key, run) => { if (!done.has(key)) { done.add(key); queue.push(run); } };

  function copyDir(src, dst) {
    fs.mkdirSync(dst, { recursive: true });
    for (const e of fs.readdirSync(src, { withFileTypes: true })) {
      const from = path.join(src, e.name);
      const to = path.join(dst, e.name);
      if (VALUE_FILE.test(e.name) || SKIP_DIR.has(e.name)) continue;
      if (e.isSymbolicLink()) {
        if (e.name === 'node_modules' && inside(src, root) && !inPkg(src)) continue; // want() 이 한다
        copyLink(from, to);
      } else if (e.isDirectory()) {
        // 앱 리포의 node_modules 는 띄우는 앱에 필요한 것만(want) · pnpm 창고(.pnpm)는 링크가 가리키는 것만
        if (e.name === '.pnpm' || (e.name === 'node_modules' && inside(src, root) && !inPkg(src))) continue;
        copyDir(from, to);
      } else if (e.isFile()) copyFile(from, to);
    }
  }
  function copyFile(from, to) {
    if (++files > MAX_FILES) stop(`복사할 파일이 ${MAX_FILES}개를 넘는다`);
    const pkg = inPkg(from);
    if (isWorkerConfig(from, undefined, pkg) || isWorkerConfig(from, path.basename(to), pkg)) { configs.set(to, { from, why: '아직 읽지 않음', pkg }); return; }
    fs.copyFileSync(from, to, fs.constants.COPYFILE_FICLONE);
  }
  function copyLink(from, to) {
    let real;
    try { real = fs.realpathSync.native(from); } catch { return; } // 끊어진 링크
    const t = treeOf(real);
    if (!t && !inPkg(from)) return; // 리포 밖을 가리키는 링크는 패키지 자리일 때만 따라간다
    if ((t ? path.relative(t.src, real) : real).split(path.sep).some((n) => VALUE_FILE.test(n) || SKIP_DIR.has(n))) return; // 다른 이름으로 값 파일을 가리킴
    if (fs.statSync(real).isFile() && !inPkg(real)) return copyFile(real, to);
    reach(real);
    fs.symlinkSync(toBox(real), to);
  }
  /** 링크가 가리키는 곳도 복사 자리에 있게 한다. */
  function reach(real) {
    const unit = /^(.*\/node_modules\/\.pnpm\/[^/]+)(\/|$)/.exec(real)?.[1];
    if (!treeOf(real)) {
      const src = unit || (fs.statSync(real).isDirectory() ? real : path.dirname(real));
      if (inside(root, src) || inside(fs.realpathSync.native(os.homedir()), src)) stop(`링크가 너무 넓은 폴더를 가리킨다: ${src}`);
      const dst = path.join(box, 'ext', String(trees.length), path.basename(src));
      trees.push({ src, dst });
      once(src, () => copyDir(src, dst));
    } else if (unit && treeOf(unit)) once(unit, () => copyDir(unit, toBox(unit)));
    else if (inside(real, root) && !inPkg(real)) want(real);
  }
  /** 이 자리에서 뜨는 코드가 찾는 node_modules(여기서 뿌리까지). */
  function want(dir) {
    for (let d = dir; inside(d, root); d = path.dirname(d)) {
      const nm = path.join(d, 'node_modules');
      const st = fs.lstatSync(nm, { throwIfNoEntry: false });
      if (st?.isSymbolicLink()) once(nm, () => copyLink(nm, toBox(nm)));
      else if (st?.isDirectory()) once(nm, () => copyDir(nm, toBox(nm)));
      if (d === root) break;
    }
  }
  const drain = () => { while (queue.length) queue.shift()(); };

  const baseEnv = () => {
    const env = {};
    for (const k of PASS_ENV) if (process.env[k] != null) env[k] = process.env[k];
    if (env.PATH) env.PATH = env.PATH.split(path.delimiter).map((p) => (p ? move(p) : p)).join(path.delimiter);
    const t = path.join(box, 'tmp');
    return { ...env, HOME: path.join(box, 'home'), TMPDIR: t, TMP: t, TEMP: t, WRANGLER_SEND_METRICS: 'false' };
  };

  function writeConfigs() {
    for (const [to, c] of configs) {
      if (c.why === null || c.pkg) continue;
      if (path.extname(c.from).toLowerCase() !== path.extname(to).toLowerCase()) { c.why = '링크 이름과 실제 파일의 확장자가 달라 읽을 수 없다'; continue; }
      let tool;
      try { tool = createRequire(path.join(path.dirname(to), 'x.js')).resolve('wrangler'); } catch { c.why = 'wrangler 를 찾지 못해 vars 를 가짜로 바꿀 수 없다'; continue; }
      const out = path.join(box, 'raw.json');
      const r = spawnSync(process.execPath, ['-e', READ, tool, c.from, out], { cwd: path.join(box, 'home'), env: baseEnv(), stdio: 'ignore', timeout: 60000 });
      let raw = null;
      try { if (r.status === 0) raw = JSON.parse(fs.readFileSync(out, 'utf8')); } catch { /* 아래에서 멈춤 */ }
      fs.rmSync(out, { force: true });
      if (!raw || typeof raw !== 'object') { c.why = 'wrangler 가 읽지 못해 vars 를 가짜로 바꿀 수 없다'; continue; }
      if (!['name', 'main', 'compatibility_date', 'pages_build_output_dir', 'env'].some((k) => k in raw)) { c.why = 'wrangler 설정으로 보이지 않아 가짜로 바꿀 수 없다'; continue; }
      const fixPath = (p) => {
        const real = path.isAbsolute(p) && fs.existsSync(p) ? fs.realpathSync.native(p) : null;
        const at = path.isAbsolute(p) ? real && toBox(real) : path.resolve(path.dirname(to), p);
        if (!at || !inside(at, box)) throw new Error('설정에 적은 경로가 앱 리포 밖이다');
        return path.isAbsolute(p) ? at : p;
      };
      try { fs.writeFileSync(to, fakeVarsConfig(raw, values, to, fixPath)); c.why = null; } catch (e) { c.why = e.message; }
    }
  }

  /** 인자로 지목한 설정 → 복사 자리 설정 경로. 리포 밖이면 멈추고, 아직 안 바꾼 것이면 바꿀 목록에 올린다. */
  function nameConfigs(command, args, cwd) {
    const named = new Set();
    const at = (text) => path.resolve(cwd, text);
    for (const { text, chosen, config } of argPaths(command, args, (p) => fs.existsSync(at(p)))) {
      const real = fs.existsSync(at(text)) ? fs.realpathSync.native(at(text)) : null;
      const isFile = real !== null && fs.statSync(real).isFile();
      if (!chosen && !(isFile && CONFIG_EXT.test(text))) continue;
      const lexical = path.isAbsolute(text) ? null : at(text);
      if (lexical ? !inside(lexical, root) : !(real ? toBox(real) : inside(at(text), root))) stop(`인자로 준 설정 · 폴더가 앱 리포 밖이다(${path.basename(text)})`);
      if (!isFile || !CONFIG_EXT.test(text)) continue;
      // 복사본에서 그 글이 가리킬 파일(상대 경로는 복사본의 링크를 따라간다)
      let to = lexical ? toBox(lexical) : toBox(real);
      const dir = fs.existsSync(path.dirname(to)) ? fs.realpathSync.native(path.dirname(to)) : null;
      to = fs.existsSync(to) ? fs.realpathSync.native(to) : dir && path.join(dir, path.basename(to));
      const known = to && configs.get(to);
      if (known) known.pkg = false;
      else if (config || isWorkerConfig(real, path.basename(text))) {
        if (!to || !fs.existsSync(to)) stop(`${path.basename(text)}: 복사본에 없는 설정이다(리포 밖을 가리키는 링크일 수 있다)`);
        fs.rmSync(to);
        configs.set(to, { from: real, why: '아직 읽지 않음', pkg: false });
      } else continue;
      named.add(to);
    }
    // 지목하지 않아도 wrangler 가 위로 찾아 읽는 설정. 복사본에 담지 못한 것(밖을 가리키는 링크)이면 멈춘다
    for (let d = cwd; inside(d, root); d = path.dirname(d)) {
      for (const n of WRANGLER_NAMES) {
        const from = path.join(d, n);
        if (!fs.lstatSync(from, { throwIfNoEntry: false })) continue;
        const c = configs.get(toBox(from));
        if (!c) stop(`${shown(from)}: 리포 밖을 가리키는 링크라 복사본에 담지 않는다`);
        c.pkg = false;
      }
      if (d === root) break;
    }
    return named;
  }

  // 원래 자리를 가리키는 글을 복사 자리로. 뿌리를 적는 여러 모양(실제 경로 · 받은 그대로) + 다른 링크로 적은 전체 경로
  const spelled = [...new Set([root, alias])].filter(Boolean).sort((a, b) => b.length - a.length);
  const moveRoot = (s) => spelled.reduce((t, r) => t.split(r).reduce((a, b) => a + (/^([/\\:,;'"]|$)/.test(b) ? app : r) + b), s);
  const move = (arg) => {
    const [, head, rest] = /^(-[^=]*=)?(.*)$/s.exec(String(arg));
    if (path.isAbsolute(rest) && fs.existsSync(rest)) { const to = toBox(fs.realpathSync.native(rest)); if (to) return (head || '') + to; }
    return moveRoot(String(arg));
  };

  const signal = (sig) => { for (const c of children) { try { process.kill(-c.pid, sig); } catch { /* 이미 끝남 */ } } };
  const wipe = () => { signal('SIGKILL'); fs.rmSync(box, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); };
  const onSignal = (sig) => { wipe(); off(); if (!process.listenerCount(sig)) process.kill(process.pid, sig); };
  const SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP'];
  const off = () => { process.off('exit', wipe); for (const s of SIGNALS) process.off(s, onSignal); };
  process.on('exit', wipe);
  for (const s of SIGNALS) process.on(s, onSignal);

  try {
    for (const d of ['home', 'tmp']) fs.mkdirSync(path.join(box, d));
    copyDir(root, app);
    for (const f of entries) want(path.dirname(f));
    drain();
  } catch (e) { wipe(); off(); throw e; }

  return {
    dir: box,
    root: app,
    toBox,
    launch(command, args = [], { cwd = '.', stdio = ['ignore', 'pipe', 'pipe'] } = {}) {
      const at = path.resolve(root, cwd);
      const real = fs.existsSync(at) ? fs.realpathSync.native(at) : null;
      if (!real || !inside(real, root)) stop(`cwd(${cwd}) 가 앱 리포 안에 없다`);
      const bad = args.find((a) => VALUE_ARG.test(a) || String(a).split(/[=/\\]/).some((n) => VALUE_FILE.test(n)));
      if (bad) stop(`값을 직접 넘기는 인자는 쓸 수 없다(${/^--[a-z-]+/.exec(bad)?.[0] || '값 파일 경로'}) — 가짜 값은 설정에 적는다`);
      want(real);
      drain();
      const named = nameConfigs(command, args, real);
      writeConfigs();
      for (const [to, { from, why }] of configs) if (why !== null && (named.has(to) || inside(toBox(real), path.dirname(to)))) stop(`${shown(from)}: ${why}`);
      const child = spawn(move(command), args.map(move), { cwd: toBox(real), env: { ...baseEnv(), ...values, ...control }, stdio, detached: true });
      if (child.pid) children.add(child);
      return child;
    },
    /** 띄운 것을 (그 아래 프로세스까지) 끝내고 임시 자리를 지운다. */
    async close() {
      const alive = () => [...children].some((c) => { try { process.kill(-c.pid, 0); return true; } catch { return false; } });
      signal('SIGTERM');
      for (let i = 0; i < 30 && alive(); i++) await new Promise((r) => setTimeout(r, 100));
      signal('SIGKILL');
      for (let i = 0; i < 30 && alive(); i++) await new Promise((r) => setTimeout(r, 100));
      wipe();
      off();
    },
  };
}
