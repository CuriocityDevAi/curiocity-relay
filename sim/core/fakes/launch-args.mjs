// M3-1219-K · U10 · 앱을 띄우는 명령과 인자. wrangler 인자는 아는 것만 받고(모르면 멈춤), 설정을 가리키는 인자는 새로 쓴 가짜 설정으로 이어진다.
// 멈출 때 글에는 인자 이름 · 파일 이름만 넣는다(값은 안 넣음).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONFIG_NAME, VALUE_FILE, isCode, isPlainScript } from './allow-files.mjs';

export const stop = (why) => { throw new Error(`앱을 띄우지 않음 — ${why}`); };
export const inside = (p, dir) => p === dir || p.startsWith(dir.endsWith(path.sep) ? dir : dir + path.sep);
const real = (p) => { try { return fs.realpathSync.native(p); } catch { return null; } };
const HERE = real(import.meta.dirname); // 막는 장치(guard-preload) 는 앱 리포 밖인 이 폴더에 있다

// wrangler 에 줄 수 있는 인자 전부. 값이 앱에 닿거나 다른 자리의 파일을 읽는 것은 넣지 않는다.
const FLAG = new Set(['--local', '--live-reload', '--test-scheduled', '--show-interactive-dev-session', '--no-show-interactive-dev-session', '--no-bundle', '--bundle', '--minify', '--version', '--help']);
const WITH_VALUE = new Set(['--port', '--ip', '--inspector-port', '--inspector-ip', '--local-protocol', '--log-level', '--env', '-e', '--compatibility-date', '--compatibility-flag', '--compatibility-flags']);
// 어느 명령에서든 값을 직접 넘기거나 값이 든 자리를 가리키는 인자(빼기표 · 대소문자는 안 가림)
const VALUE_ARG = new Set(['envfile', 'envfileifexists', 'var', 'vars', 'secretsfile', 'define', 'persistto']);

const argName = (a) => /^--?[A-Za-z][A-Za-z-]*/.exec(a)?.[0] ?? '값 인자';
const isWrangler = (p) => /\/node_modules\/wrangler\//.test(p) || /^wrangler(\.[cm]?js|\.cmd)?$/.test(path.basename(p));

/**
 * 명령 · 인자를 읽는다. 멈출 것이면 던진다.
 * @param opts.cwd 띄우는 자리(실제 경로) · opts.root 앱 리포 뿌리 · opts.toBox 원래 경로 → 복사 자리(없으면 undefined)
 * @param opts.ready (폴더) => 그 자리의 node_modules 까지 복사 자리에 있게 한다 · opts.move 글 속 뿌리 경로 바꾸기
 * @returns {{ command, args, dir: 설정을 위로 찾기 시작할 자리, configs: 지목한 설정(원래 경로)[], env: 고른 환경 이름|null, known: 환경 이름을 확실히 아는가 }}
 */
export function readLaunch(command, args, { cwd, root, toBox, ready, move }) {
  const list = args.map(String);
  for (const a of list) {
    if (a.startsWith('-') && VALUE_ARG.has(argName(a).replaceAll('-', '').toLowerCase())) stop(`값을 직접 넘기는 인자는 쓸 수 없다(${argName(a)}) — 가짜 값은 설정에 적는다`);
    if (a.split(/[=/\\\s]/).some((n) => VALUE_FILE.test(n))) stop('값을 직접 넘기는 인자는 쓸 수 없다(값 파일 경로) — 가짜 값은 설정에 적는다');
  }

  /** 있는 파일 · 폴더를 가리키는 글이면 복사 자리의 경로, 아니면 null. 밖이거나 복사하지 않은 것이면 멈춘다. */
  const locate = (text, base) => {
    let abs;
    try { abs = text.startsWith('file://') ? fileURLToPath(text) : path.resolve(base, text); } catch { return null; }
    const at = real(abs);
    if (!at) return null;
    if (inside(at, HERE) && !inside(at, root)) return at;
    const to = toBox(at);
    if (!to || (!path.isAbsolute(text) && !text.startsWith('file://') && !inside(abs, root))) stop(`인자로 준 설정 · 폴더가 앱 리포 밖이다(${path.basename(text)})`);
    if (!fs.existsSync(to)) stop(`${path.basename(text)}: 복사본에 없는 파일이다 — 앱에 꼭 필요하면 설정의 fake_files 에 적는다`);
    if (fs.statSync(at).isFile() && path.relative(root, at).split(path.sep).includes('node_modules') && CONFIG_NAME.test(at)) stop(`${path.basename(text)}: 패키지 안 설정 파일은 인자로 줄 수 없다`);
    return to;
  };
  /** wrangler 가 아닌 명령의 인자 하나 */
  const plain = (a, i, all) => {
    const choose = /^(?:--(?:config|cwd)(?:=(.*))?|-c=?(.*))$/s.exec(a);
    if (choose) {
      const text = choose[1] || choose[2] || all[i + 1];
      const to = text && locate(text, cwd);
      if (!to || (fs.statSync(to).isFile() ? !isCode(to) : to.split(path.sep).includes('node_modules'))) stop(`${argName(a)}: 앱 리포 안의 코드 파일이나 폴더만 가리킬 수 있다`);
    }
    const [, head = '', rest] = /^(-[^=]*=|-[A-Za-z](?=\.{0,2}\/))?(.*)$/s.exec(a);
    const to = rest && (head || !a.startsWith('-')) ? locate(rest, cwd) : null;
    return to && path.isAbsolute(rest) ? head + to : move(a);
  };

  const out = { command, args: [], dir: cwd, configs: [], env: null, known: false };
  /** wrangler 에 넘어가는 인자. base = wrangler 가 도는 자리 */
  const strict = (rest, base) => {
    out.known = true;
    const parts = [];
    const named = [];
    let words = 0;
    for (let i = 0; i < rest.length; i++) {
      const a = rest[i];
      if (!a.startsWith('-')) { if (words++) locate(a, base); parts.push(path.isAbsolute(a) && words > 1 ? locate(a, base) ?? a : a); continue; }
      const [, name, joined] = /^(--[a-z][a-z-]*|-[a-z])(?:=(.*))?$/s.exec(a) ?? [];
      if (FLAG.has(name) && joined === undefined) { parts.push(a); continue; }
      const isDir = name === '--cwd';
      const isConfig = name === '--config' || name === '-c';
      if (!isDir && !isConfig && !WITH_VALUE.has(name)) stop(`wrangler 인자 ${argName(a)} 는 허락 목록에 없다`);
      const value = joined ?? rest[++i];
      if (!value || value.startsWith('-')) stop(`${name} 의 값이 없다`);
      if (isDir || isConfig) { named.push({ isDir, value, at: parts.push(null) - 1 }); continue; }
      if (name === '--env' || name === '-e') { if (out.env !== null) stop(`${name} 가 두 번 나온다`); out.env = value; }
      parts.push(`${name}=${value}`);
    }
    // --cwd 가 어디에 적혀 있든 --config 는 그 자리 기준이다
    const dirs = named.filter((n) => n.isDir);
    if (dirs.length > 1) stop('--cwd 가 두 번 나온다');
    out.dir = base;
    for (const { value, at } of dirs) {
      const to = real(path.resolve(base, value));
      if (!inside(path.resolve(base, value), root) && !(to && path.isAbsolute(value) && inside(to, root))) stop(`인자로 준 설정 · 폴더가 앱 리포 밖이다(${path.basename(value)})`);
      if (!to || !fs.statSync(to).isDirectory() || !inside(to, root)) stop('--cwd 가 앱 리포 안의 폴더가 아니다');
      ready(to);
      if (!fs.existsSync(toBox(to))) stop('--cwd 가 복사본에 없는 폴더다');
      out.dir = to;
      parts[at] = `--cwd=${toBox(to)}`;
    }
    for (const { value, at } of named.filter((n) => !n.isDir)) {
      const abs = path.resolve(out.dir, value);
      const folder = real(path.dirname(abs));
      const file = folder && path.join(folder, path.basename(abs));
      if (path.isAbsolute(value) ? !(folder ? toBox(folder) : inside(abs, root)) : !inside(abs, root)) stop(`인자로 준 설정 · 폴더가 앱 리포 밖이다(${path.basename(value)})`);
      if (!CONFIG_NAME.test(value)) stop(`${path.basename(value)}: wrangler 가 설정으로 읽는 이름(toml · json · jsonc)이 아니다`);
      if (!file || !fs.existsSync(file)) stop(`${path.basename(value)}: 인자로 준 설정을 찾지 못했다`);
      ready(inside(folder, root) ? folder : root);
      if (!toBox(folder)) stop(`인자로 준 설정 · 폴더가 앱 리포 밖이다(${path.basename(value)})`);
      out.configs.push(file);
      parts[at] = `--config=${toBox(file)}`;
    }
    return parts;
  };

  if (/^(npm|pnpm|yarn)$/.test(command)) {
    let i = 0;
    while (list[i] === '--silent' || list[i] === '-s') i++;
    const name = list[i] === 'start' ? 'start' : /^run(-script)?$/.test(list[i] ?? '') ? list[++i] : null;
    if (!name || name.startsWith('-')) stop(`${command} 은 "run 스크립트이름" 이나 "start" 로만 쓸 수 있다`);
    let dir = cwd;
    while (!fs.existsSync(path.join(dir, 'package.json'))) { if (dir === root) stop('package.json 을 찾지 못했다'); dir = path.dirname(dir); }
    let scripts;
    try { scripts = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).scripts ?? {}; } catch { stop('package.json 을 읽지 못했다'); }
    if (!Object.hasOwn(scripts, name)) stop('package.json 에 그 스크립트가 없다');
    for (const n of [`pre${name}`, name, `post${name}`]) {
      if (Object.hasOwn(scripts, n) && !isPlainScript(scripts[n])) stop(`package.json 의 스크립트 ${n} 안에 인자나 이어 붙인 명령이 있다 — 그 명령을 launch 에 바로 적는다`);
    }
    const rest = list.slice(i + 1);
    const dashes = rest[0] === '--' ? [rest.shift()] : [];
    out.args = [...list.slice(0, i + 1), ...dashes, ...strict(rest, dir)];
    return out;
  }
  const isNode = command === process.execPath || command === 'node';
  if (!isNode && command !== 'wrangler') {
    const to = command.includes('/') ? locate(command, cwd) : null;
    if (!to || !fs.statSync(to).isFile()) stop(`명령 ${path.basename(command)} 은 쓸 수 없다 — node · npm run · wrangler · 앱 리포 안의 실행 파일만 된다(셸 글 안의 인자는 확인하지 못한다)`);
    out.command = to;
  }
  if (!isNode && (isWrangler(command) || isWrangler(real(path.resolve(cwd, command)) ?? ''))) { out.args = strict(list, cwd); return out; }
  const at = list.findIndex((a) => !a.startsWith('-') && (isWrangler(a) || isWrangler(real(path.resolve(cwd, a)) ?? '')));
  const head = at < 0 ? list : list.slice(0, at + 1);
  out.args = head.map(plain);
  if (at >= 0) out.args.push(...strict(list.slice(at + 1), cwd));
  return out;
}
