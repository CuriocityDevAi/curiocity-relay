// M3-1219-E · M3-1219-K · U10 · 앱을 진짜 값이 없는 자리에서만 띄운다.
// 설정이나 값 파일을 알아보려 하지 않는다. 앱 리포에서 허락한 종류(allow-files.mjs)와 사람이 적은 파일(fake_files)만 임시 폴더에 복사하고,
// wrangler 설정은 띄울 때 쓰는 것만 남길 칸(wrangler-keep.mjs) + 가짜 vars 로 새로 쓴다. 환경 변수도 빈 것에서 시작한다. 원래 폴더는 읽기만 한다.
// node_modules 도 링크로 잇지 않고 복사한다: 링크면 패키지의 실제 자리가 원래 폴더라, 제 자리 기준으로 위쪽 .env 를 읽는 패키지가 진짜 값을 본다.
// 오류 글에는 파일 이름만 넣는다(내용 · 값은 안 넣음).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { VALUE_FILE, WRANGLER_NAMES, cleanPackage, isAllowed, isAllowedInPackage } from './allow-files.mjs';
import { inside, readLaunch, stop } from './launch-args.mjs';
import { keepConfig } from './wrangler-keep.mjs';

/** 부모 환경에서 받는 것 전부. 나머지는 이름이 무엇이든 넘기지 않는다. */
export const PASS_ENV = Object.freeze(['PATH', 'LANG', 'LC_ALL', 'LC_CTYPE', 'TZ']);
const SKIP_DIR = new Set(['.git', '.wrangler']); // .wrangler = 지난 실행이 남긴 상태
const MAX_FILES = 300000;
const hasPart = (p, name) => p.split(path.sep).includes(name);

/** 값 → TOML 한 줄 값(JSON 으로 나타낼 수 있는 것만). */
const toml = (v) => (Array.isArray(v) ? `[${v.map(toml).join(', ')}]`
  : v && typeof v === 'object' ? `{ ${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)} = ${toml(x)}`).join(', ')} }` : JSON.stringify(v));

/** 남길 칸 + 가짜 값만 넣은 설정 글. dropped = 못 남겨 뺀 환경 { 이름: 까닭 } 을 받는 그릇 */
export function fakeVarsConfig(raw, values, name, fixPath, dropped) {
  const out = keepConfig(raw, values, fixPath, dropped);
  return /toml$/i.test(name) ? Object.entries(out).map(([k, v]) => `${JSON.stringify(k)} = ${toml(v)}\n`).join('') : JSON.stringify(out, null, 2);
}

// 설정은 앱이 쓰는 wrangler 의 읽기 함수로 읽는다(글자 맞추기로 지우면 놓치는 모양이 생긴다).
const READ = `const [tool, file, out] = process.argv.slice(1);
const { rawConfig } = require(tool).experimental_readRawConfig({ config: file });
require('node:fs').writeFileSync(out, JSON.stringify(rawConfig)); process.exit(0);`;

/**
 * 빈 자리를 만든다. 실패하면 던지고 아무것도 남기지 않는다.
 * @param opts.root   앱 리포 뿌리(실제 경로) · opts.alias 부르는 쪽이 적은 그대로의 뿌리(링크일 수 있음)
 * @param opts.entries 앱 시작 파일들(그 자리의 node_modules 도 복사한다)
 * @param opts.files  더 복사할 파일 규칙(allow-files.mjs readFakeFiles)
 * @param opts.values 앱이 받을 값 전부 { 이름: 가짜 값 } · opts.control 막는 장치용 환경 변수
 */
export function createBox({ root, alias, entries = [], files: extra = [], values, control = {} }) {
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
  const configs = new Map(); // 원래 설정 파일 → 뺀 환경 { 이름: 까닭 }. 한 번 쓴 것은 다시 쓰지 않는다(떠 있는 wrangler 가 다시 읽는다)
  const skipped = new Set(); // 허락한 종류가 아니라 복사하지 않은 앱 파일(뿌리 기준 이름)
  const found = new Set(); // fake_files 중 파일을 찾은 것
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
  /** 앱 자리의 파일은 허락한 것만. 링크면 링크 이름과 실제 파일이 둘 다 허락돼야 한다. */
  function copyFile(from, to, link = from) {
    if (++files > MAX_FILES) stop(`복사할 파일이 ${MAX_FILES}개를 넘는다`);
    if (inPkg(link)) {
      if (!isAllowedInPackage(path.basename(link)) || !isAllowedInPackage(path.basename(from))) return;
    } else {
      const names = [link, from];
      if (names.every((p) => path.basename(p) === 'package.json')) {
        const text = cleanPackage(fs.readFileSync(from, 'utf8'));
        if (text) fs.writeFileSync(to, text);
        return;
      }
      const rel = path.relative(root, link).split(path.sep).join('/');
      const listed = extra.filter((r) => r.test(rel));
      for (const r of listed) found.add(r);
      if (!listed.length && !names.every((p) => isAllowed(path.basename(p)))) { skipped.add(rel); return; }
    }
    fs.copyFileSync(from, to, fs.constants.COPYFILE_FICLONE);
  }
  function copyLink(from, to) {
    let real;
    try { real = fs.realpathSync.native(from); } catch { return; } // 끊어진 링크
    const t = treeOf(real);
    if (!t && !inPkg(from)) return; // 리포 밖을 가리키는 링크는 패키지 자리일 때만 따라간다
    if ((t ? path.relative(t.src, real) : real).split(path.sep).some((n) => VALUE_FILE.test(n) || SKIP_DIR.has(n))) return; // 다른 이름으로 값 파일을 가리킴
    if (fs.statSync(real).isFile() && !(inPkg(real) && inPkg(from))) return copyFile(real, to, from);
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
    if (env.PATH) env.PATH = env.PATH.split(path.delimiter).map((p) => (p ? movePath(p) : p)).join(path.delimiter);
    const t = path.join(box, 'tmp');
    return { ...env, HOME: path.join(box, 'home'), TMPDIR: t, TMP: t, TEMP: t, WRANGLER_SEND_METRICS: 'false' };
  };

  /** 원래 설정 하나 → 같은 자리 · 같은 이름의 새로 쓴 가짜 설정. @returns 뺀 환경 { 이름: 까닭 } */
  function writeConfig(from) {
    if (configs.has(from)) return configs.get(from);
    const fail = (why) => stop(`${shown(from)}: ${why}`);
    if (!fs.statSync(from, { throwIfNoEntry: false })?.isFile() || fs.lstatSync(from).isSymbolicLink()) fail('링크로 된 설정은 쓰지 않는다 — 실제 파일을 지목한다');
    const to = toBox(from);
    let tool;
    try { tool = createRequire(path.join(path.dirname(to), 'x.js')).resolve('wrangler'); } catch { fail('wrangler 를 찾지 못해 vars 를 가짜로 바꿀 수 없다'); }
    const out = path.join(box, 'raw.json');
    const r = spawnSync(process.execPath, ['-e', READ, tool, from, out], { cwd: path.join(box, 'home'), env: baseEnv(), stdio: 'ignore', timeout: 60000 });
    let raw = null;
    try { if (r.status === 0) raw = JSON.parse(fs.readFileSync(out, 'utf8')); } catch { /* 아래에서 멈춤 */ }
    fs.rmSync(out, { force: true });
    if (!raw || typeof raw !== 'object') fail('wrangler 가 읽지 못해 vars 를 가짜로 바꿀 수 없다');
    if (!['name', 'main', 'compatibility_date', 'pages_build_output_dir', 'env'].some((k) => k in raw)) fail('wrangler 설정으로 보이지 않아 가짜로 바꿀 수 없다');
    const fixPath = (p) => {
      const real = path.isAbsolute(p) && fs.existsSync(p) ? fs.realpathSync.native(p) : null;
      const at = path.isAbsolute(p) ? real && toBox(real) : path.resolve(path.dirname(to), p);
      if (!at || !inside(at, box)) throw new Error('설정에 적은 경로가 앱 리포 밖이다');
      return path.isAbsolute(p) ? at : p;
    };
    const dropped = {};
    let text;
    try { text = fakeVarsConfig(raw, values, to, fixPath, dropped); } catch (e) { fail(e.message); }
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.rmSync(to, { force: true });
    fs.writeFileSync(to, text);
    configs.set(from, dropped);
    return dropped;
  }

  /** 이번에 wrangler 가 읽을 설정을 모두 새로 쓴다: 지목한 것, 그리고 dir 에서 뿌리까지 올라가며 찾는 것. */
  function writeConfigs({ configs: named, dir, env, known }) {
    const list = [...named];
    for (let d = dir; !named.length && inside(d, root); d = path.dirname(d)) {
      for (const n of WRANGLER_NAMES) if (fs.lstatSync(path.join(d, n), { throwIfNoEntry: false })) list.push(path.join(d, n));
      if (d === root) break;
    }
    for (const from of list) {
      const dropped = writeConfig(from);
      // 안 쓰는 환경은 빠져도 된다. 어느 환경으로 뜨는지 모르면 멈춘다
      const name = known ? env !== null && Object.hasOwn(dropped, env) && env : Object.keys(dropped)[0];
      if (name) stop(`${shown(from)}: ${dropped[name]}`);
    }
  }

  // 원래 자리를 가리키는 글을 복사 자리로. 뿌리를 적는 여러 모양(실제 경로 · 받은 그대로) + 다른 링크로 적은 전체 경로
  const spelled = [...new Set([root, alias])].filter(Boolean).sort((a, b) => b.length - a.length);
  const moveRoot = (s) => spelled.reduce((t, r) => t.split(r).reduce((a, b) => a + (/^([/\\:,;'"]|$)/.test(b) ? app : r) + b), s);
  const movePath = (p) => (path.isAbsolute(p) && fs.existsSync(p) && toBox(fs.realpathSync.native(p))) || moveRoot(p);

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
    const none = extra.find((r) => !found.has(r));
    if (none) stop(`fake_files 에 적은 ${none.text} 를 앱 리포에서 찾지 못했다`);
    for (const f of entries) if (!fs.existsSync(toBox(f) ?? '')) stop(`${shown(f)}: 시작 파일이 허락한 종류가 아니다 — 설정의 fake_files 에 적는다`);
  } catch (e) { wipe(); off(); throw e; }

  return {
    dir: box,
    root: app,
    toBox,
    skipped: () => [...skipped].sort(),
    launch(command, args = [], { cwd = '.', stdio = ['ignore', 'pipe', 'pipe'] } = {}) {
      const at = path.resolve(root, cwd);
      const real = fs.existsSync(at) ? fs.realpathSync.native(at) : null;
      if (!real || !inside(real, root)) stop(`cwd(${cwd}) 가 앱 리포 안에 없다`);
      const ready = (dir) => { want(dir); drain(); };
      ready(real);
      const plan = readLaunch(command, args, { cwd: real, root, toBox, ready, move: moveRoot });
      writeConfigs(plan);
      const child = spawn(plan.command, plan.args, { cwd: toBox(real), env: { ...baseEnv(), ...values, ...control }, stdio, detached: true });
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
