#!/usr/bin/env node
// scripts/cmds/app-key.mjs — M1-1219-BC: 설계심 앱이 쓰는 열쇠(비밀 글자) 하나를 이 컴퓨터의 파일에 두고, 그 앱의 서버 프로세스에만 넘긴다. 앱을 모른다.
//
//   app-key.mjs set <앱>      열쇠를 묻고 저장한다. 친 글자는 안 보이고, 명령에 적지 않으므로 셸 기록에도 안 남는다
//   app-key.mjs off <앱>      지운다
//   app-key.mjs status <앱>   있음 / 없음 만 말한다
//   app-key.mjs run <폴더 이름> <환경 이름> node <인자…>   띄우는 순서(boot.json)가 부른다. 열쇠가 있으면 그 환경 이름에 넣고 이 프로세스가 그 명령이 된다
//
// 파일 = ~/.config/curiocity/app-keys/<폴더 이름> · 저장소 밖 · 주인만 읽기(600). 열쇠 값은 어떤 출력에도 적지 않는다.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DIR = path.join(os.homedir(), '.config/curiocity/app-keys');
const APPS = process.env.SIM_UP_APPS ?? path.resolve(import.meta.dirname, '../../sim/apps');
const fileOf = (id) => path.join(DIR, id);

class Stop extends Error {}
/** 앞뒤 빈칸 · 줄바꿈은 떼고, 빈 글이면 null. 가운데에 빈칸이나 글자 아닌 것이 있으면 잘못 붙여 넣은 것이다. */
const clean = (raw) => {
  const key = raw.trim();
  if (key && !/^[\x21-\x7e]+$/.test(key)) throw new Stop('열쇠 가운데에 빈칸이나 쓸 수 없는 글자가 있어요');
  return key || null;
};

/** 열쇠 글자 · 없거나 비었으면 null · 남이 읽을 수 있는 파일이면 쓰지 않고 멈춘다. */
function readKey(id) {
  let fd;
  try { fd = fs.openSync(fileOf(id), fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK); } catch (e) {
    if (e.code === 'ENOENT') return null;
    throw new Stop(`열쇠 파일을 열 수 없어요 (${e.code})`);
  }
  try {
    const s = fs.fstatSync(fd), mode = (s.mode & 0o777).toString(8);
    if (!s.isFile() || s.uid !== process.getuid()) throw new Stop('열쇠 파일이 내 파일이 아니에요');
    if (mode !== '600') throw new Stop(`열쇠 파일의 권한이 600 이 아니라 ${mode} 이에요. 열쇠를 지우고 다시 넣으세요`);
    return clean(fs.readFileSync(fd, 'utf8'));
  } finally { fs.closeSync(fd); }
}

function writeKey(id, key) {
  fs.mkdirSync(DIR, { recursive: true, mode: 0o700 });
  fs.chmodSync(DIR, 0o700);
  const tmp = path.join(DIR, `.${id}.${process.pid}`);
  try { fs.writeFileSync(tmp, `${key}\n`, { mode: 0o600, flag: 'wx' }); fs.chmodSync(tmp, 0o600); fs.renameSync(tmp, fileOf(id)); } finally { fs.rmSync(tmp, { force: true }); }
}

/** 화면에 안 보이게 한 줄을 받는다. Ctrl-C · Ctrl-D 면 멈춘다. */
function ask(question) {
  const { stdin, stdout } = process;
  if (!stdin.isTTY) throw new Stop('열쇠는 사람이 직접 쳐야 해요 (다른 명령에서 이어 받지 않아요)');
  return new Promise((ok, no) => {
    let text = '';
    stdin.setRawMode(true); stdin.setEncoding('utf8'); // 먼저 가리고 나서 묻는다
    stdout.write(question);
    const end = (f, v) => { stdin.off('data', hear); stdin.setRawMode(false); stdin.pause(); stdout.write('\n'); f(v); };
    const hear = (part) => {
      for (const c of part) {
        if (c === '\r' || c === '\n') return end(ok, text.replace(/\x1b\[20[01]~/g, '')); // 붙여 넣기 앞뒤 표시
        if (c === '\x03' || c === '\x04') return end(no, new Stop('그만뒀어요. 바꾼 것 없음'));
        text = c === '\x7f' || c === '\b' ? text.slice(0, -1) : c === '\x15' ? '' : text + c;
      }
    };
    stdin.on('data', hear);
  });
}

/** 사람이 친 이름(짧은 이름도) → 폴더 이름. 열쇠를 안 쓰는 앱이면 멈춘다. */
async function appOf(name) {
  const { fullName } = await import('../sim-up.mjs');
  const id = /^[a-z0-9][a-z0-9-]*$/.test(name ?? '') ? fullName(name, APPS) : '';
  let recipe = '';
  try { recipe = fs.readFileSync(path.join(APPS, id || '-', 'boot.json'), 'utf8'); } catch { /* 없는 앱 */ }
  if (!recipe.includes('app-key.mjs')) throw new Stop('그런 앱이 없거나, 열쇠를 쓰지 않는 앱이에요. 앱 이름은 ds app status 에 나와요');
  return id;
}

async function main([what, name, envName, ...cmd]) {
  if (what === 'run') {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(name ?? '') || !/^[A-Z][A-Z0-9_]*$/.test(envName ?? '') || cmd[0] !== 'node') throw new Stop('사용법: app-key.mjs run <폴더 이름> <환경 이름> node <인자…>');
    const key = readKey(name), env = { ...process.env };
    delete env[envName];
    if (key) env[envName] = key;
    process.execve(process.execPath, cmd, env); // 돌아오지 않는다. 열쇠를 든 프로세스가 하나 더 남지 않는다
  }
  if (!['set', 'off', 'status'].includes(what)) throw new Stop('사용법: app-key.mjs set | off | status <앱>');
  const id = await appOf(name);
  const later = '켜져 있는 설계심에는 껐다 켜야 바뀌어요.';
  if (what === 'status') return console.log(`열쇠 ${readKey(id) ? '있음' : '없음'}`);
  if (what === 'off') {
    const had = fs.existsSync(fileOf(id));
    fs.rmSync(fileOf(id), { force: true });
    return console.log(had ? `열쇠를 지웠어요. ${later}` : '열쇠 없음 (지울 것이 없어요)');
  }
  const key = clean(await ask('열쇠를 붙여 넣고 Enter 를 누르세요 (화면에는 안 보여요): '));
  if (!key) throw new Stop('빈 글이라 저장하지 않았어요. 바꾼 것 없음');
  writeKey(id, key);
  console.log(`열쇠 있음 (저장했어요). ${later}`);
}

main(process.argv.slice(2)).catch((e) => { console.error(`✗ ${e instanceof Stop ? e.message : `열쇠를 다루지 못했어요 (${e.code ?? e.name})`}`); process.exitCode = 1; });
