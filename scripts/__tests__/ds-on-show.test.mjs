// R0-1219-JP: ds … on 의 시각 · 스피너 · 멈춤. 실행: node --test scripts/__tests__/ds-on-show.test.mjs
// 전부 가짜(임시 HOME 안의 ds.sh · sim-up.mjs)로 켠다 — 상시 설계심 · Air · 네트워크 무접촉. 터미널은 expect 가 만든다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { cpuOf, cpuSec, spent } from '../cmds/on-pulse.mjs';

const SCRIPTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CMDS = path.join(SCRIPTS, 'cmds/cmds.sh');
const FRAMES = /[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏]/, STAMP = /^\[toybox\] \d\d:\d\d:\d\d /, GREEN = '\x1b[32m';
const NO_TTY = process.platform !== 'darwin' && spawnSync('sh', ['-c', 'command -v expect']).status !== 0 && 'expect 없음';

// 가짜 켜기. 켜지는 쪽(keeper)은 따로 떠서 current.json 에 적힌다. 하는 일은 FAKE 로 고른다.
const FAKE = `#!/bin/bash
echo "ds: $*" >> "$HOME/calls"
UP="$HOME/.hub-runner/sim-up"; mkdir -p "$UP/toy/run"
log() { for i in 1 2 3 4 5 6 7 8; do echo "단계 $i" >> "$UP/toy/run/boot.log"; sleep 0.5; done; }
case "$FAKE" in
  slow)  echo "준비됨"; log ;;
  stuck) node -e 'setInterval(()=>{try{require("fs").readFileSync(process.env.HOME+"/x")}catch{}},300)' > /dev/null 2>&1 & K=$!
         echo "{\\"pid\\":$K,\\"procs\\":[]}" > "$UP/current.json"
         for i in 1 2 3 4 5; do echo "화면 굽는 중 · $i분 지남"; sleep 1; done; [ -z "$AGAIN" ] || log; kill $K ;;
  busy)  node -e 'for(;;);' > /dev/null 2>&1 & K=$!
         echo "{\\"pid\\":$K,\\"procs\\":[]}" > "$UP/current.json"; sleep 5; kill $K ;;
  fail)  echo "✗ 못 켰음"; exit 5 ;;
esac
echo "떴음 · http://127.0.0.1:1/"
echo "걸린 시간 6초"
`;
function rig(fake, more = {}, pulse = true) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-on-')), rel = path.join(home, 'curiocity-live/sim-always-on/relay/scripts');
  fs.mkdirSync(path.join(rel, 'cmds'), { recursive: true });
  fs.writeFileSync(path.join(rel, 'ds.sh'), FAKE);
  fs.writeFileSync(path.join(rel, 'sim-up.mjs'), `import{spawnSync}from'node:child_process';process.exit(spawnSync('bash',[${JSON.stringify(path.join(rel, 'ds.sh'))},...process.argv.slice(2)],{stdio:'inherit'}).status)`);
  if (pulse) fs.copyFileSync(path.join(SCRIPTS, 'cmds/on-pulse.mjs'), path.join(rel, 'cmds/on-pulse.mjs'));
  const watch = path.join(home, '.peer-watch-relay/scripts'); fs.mkdirSync(watch, { recursive: true }); fs.writeFileSync(path.join(watch, 'ds.sh'), FAKE);
  // 켜지는 맥의 이름도 가짜
  const names = path.join(home, 'names'); fs.mkdirSync(names); for (const n of ['scutil', 'hostname']) fs.writeFileSync(path.join(names, n), '#!/bin/sh\necho toybox\n', { mode: 0o755 });
  more = { ...more, PATH: `${names}:${more.PATH ?? process.env.PATH}` };
  const env = { ...process.env, HOME: home, CMDS_PLACE: 'air', FAKE: fake, TERM: 'xterm-256color', SIM_ON_STALL_SEC: '3', SIM_ON_TICK_SEC: '0.5', SIM_ON_BAR_SEC: '0.5', LC_ALL: 'en_US.UTF-8', ...more };
  for (const k of ['HUB_RUNNER_HUB', 'SIM_UP_HUB', 'CI', 'SIM_UP_HOME', 'SIM_AO_STATE', 'NO_COLOR']) if (!(k in more)) delete env[k];
  const run = (cmd, args) => new Promise((ok) => {
    const p = spawn(cmd, args, { env, stdio: ['ignore', 'pipe', 'pipe'] }); let out = '';
    for (const s of [p.stdout, p.stderr]) { s.setEncoding('utf8'); s.on('data', (d) => { out += d; }); }
    p.on('close', (code) => ok({ code, out }));
  });
  return {
    home, pipe: (...a) => run('bash', [CMDS, 'ds', ...a]),
    tty: (...a) => run('expect', ['-c', `set timeout 40\nset stty_init "columns ${more.COLS ?? 200}"\nspawn -noecho bash ${CMDS} ds ${a.join(' ')}\nexpect eof\nexit [lindex [wait] 3]`]),
    strays: () => spawnSync('pgrep', ['-f', home], { encoding: 'utf8' }).stdout.trim(),
  };
}
/** 스피너 줄이 그려진 차례 — 지우고 다시 그릴 때마다 하나 */
const draws = (out) => out.split('\r\x1b[2K').map((s) => s.replace(/\x1b\[(\?7[lh]|\d+m)/g, '').replace(/^\[toybox\] /, '')).filter((s) => /켜는 중 ·|멈춤 ·/.test(s) && !/^\[toybox\] \d\d:/.test(s) && !/^\d\d:/.test(s));
/** 끝나고 화면에 남는 줄 */
const left = (out) => out.replace(/[^\n]*\r\x1b\[2K/g, '').replace(/\r/g, '').split('\n').filter(Boolean);

test('느린 켜기: 스피너가 돌고 지난 시간이 오르고, 끝나면 시각 줄만 남는다', { skip: NO_TTY }, async () => {
  const r = rig('slow'), { code, out } = await r.tty('wing', 'on'), d = draws(out);
  assert.equal(code, 0, out);
  assert.ok(new Set(d.map((s) => s.match(FRAMES)?.[0]).filter(Boolean)).size >= 8, '여러 모양으로 돈다');
  assert.ok(d.some((s) => / 켜는 중 · 3초/.test(s))); assert.ok(!d.some((s) => /멈춤/.test(s)), '움직이는 동안 멈췄다고 하지 않는다');
  const l = left(out); for (const s of l) assert.match(s, STAMP);
  assert.deepEqual(l.map((s) => s.replace(STAMP, '').split(' ·')[0]), ['켜는 중… (보통 2~3분', '준비됨', '떴음', '걸린 시간 6초']);
  assert.doesNotMatch(out, /\x1e/); assert.equal(r.strays(), '', '재던 것이 남지 않는다');
});
test('멈춘 켜기: 시계로 나오는 글과 기다리기만 하는 프로세스에 속지 않고 스피너가 멈춘다 · 다시 움직이면 다시 돈다', { skip: NO_TTY }, async () => {
  const { code, out } = await rig('stuck', { AGAIN: '1', SIM_ON_STALL_SEC: '2' }).tty('wing', 'on'), d = draws(out);
  assert.equal(code, 0, out);
  const from = d.findIndex((s) => /^■ 멈춤 · 2초째 새 움직임 없음/.test(s)); assert.ok(from > 0, d.join('\n'));
  const stop = d.slice(from), back = stop.findIndex((s) => FRAMES.test(s));
  assert.ok(back >= 2, `멈춘 동안 스피너 모양이 안 나온다: ${stop.slice(0, 5).join(' | ')}`);
  assert.match(stop[1], /■ 멈춤 · \d초째/); assert.ok(stop.slice(back).length > 5, '다시 돈다');
});
test('글은 없지만 일하는 켜기(오래 굽기)는 멈췄다고 하지 않는다', { skip: NO_TTY }, async () => {
  const { code, out } = await rig('busy').tty('toy', 'on'), d = draws(out);
  assert.equal(code, 0, out); assert.ok(d.length > 10); assert.ok(!d.some((s) => /멈춤/.test(s)), d.filter((s) => /멈춤/.test(s)).join('\n'));
});
test('터미널 아님 · 허브 안: 스피너 글자 0 · 시각 줄만 · 종료 코드 그대로', { skip: NO_TTY }, async () => {
  const p = await rig('slow').pipe('wing', 'on');
  assert.equal(p.code, 0); assert.doesNotMatch(p.out, /[\x1b\x1e\r]/); assert.doesNotMatch(p.out, FRAMES);
  const l = p.out.trimEnd().split('\n'); assert.equal(l.length, 4, p.out); for (const s of l) assert.match(s, STAMP);
  assert.equal((await rig('fail').pipe('wing', 'on')).code, 5); assert.equal((await rig('fail').tty('wing', 'on')).code, 5);
  const hub = await rig('fail', { HUB_RUNNER_HUB: 'x' }).tty('wing', 'on'); assert.doesNotMatch(hub.out, /\x1b/);
});
const bars = (s) => s.match(/━*$/)[0].length;
const cells = (s) => [...s].reduce((n, c) => n + (/[가-힣]/.test(c) ? 2 : 1), 0);
test('색: 스피너와 막대만 초록 · 막대가 하나씩 쌓인다 · NO_COLOR 면 색 글자 0', { skip: NO_TTY }, async () => {
  const { out } = await rig('slow').tty('wing', 'on'), n = draws(out).map(bars);
  assert.match(out, /\[toybox\] \x1b\[32m[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏]\x1b\[0m 켜는 중 · \d초 \x1b\[32m━+\x1b\[0m/);
  assert.ok(Math.max(...n) >= 4, n.join(' ')); n.reduce((a, b) => { assert.ok(b === a || b === a + 1, n.join(' ')); return b; });
  const no = await rig('slow', { NO_COLOR: '1' }).tty('wing', 'on');
  assert.doesNotMatch(no.out, /\x1b\[\d+m/); assert.ok(draws(no.out).some((s) => bars(s) >= 3), '색이 없어도 막대는 쌓인다');
});
test('멈추면 막대가 안 늘고 초록도 아니다 · 다시 움직이면 몰아 쌓지 않고 하나씩', { skip: NO_TTY }, async () => {
  const { out } = await rig('stuck', { AGAIN: '1', SIM_ON_STALL_SEC: '2' }).tty('wing', 'on'), d = draws(out);
  const from = d.findIndex((s) => /^■ 멈춤/.test(s)), back = d.findIndex((s, i) => i > from && FRAMES.test(s)); assert.ok(from > 0 && back > from + 1);
  assert.equal(new Set(d.slice(from, back).map(bars)).size, 1, d.slice(from, back).join('\n'));
  assert.ok(bars(d[back]) <= bars(d[from]) + 1, '멈췄던 동안의 몫이 한꺼번에 나오지 않는다'); assert.ok(bars(d.at(-1)) > bars(d[from]) + 1, '다시 쌓인다');
  for (const s of out.split('\r\x1b[2K').filter((x) => /■ 멈춤/.test(x))) assert.ok(!s.includes(GREEN), JSON.stringify(s));
});
test('좁은 창: 막대는 왼쪽이 접히고 한 줄을 넘지 않는다', { skip: NO_TTY }, async () => {
  const { out } = await rig('slow', { COLS: '32', SIM_ON_BAR_SEC: '0.1' }).tty('wing', 'on'), d = draws(out).filter((s) => FRAMES.test(s));
  assert.ok(d.some((s) => /초 …━+$/.test(s)), d.at(-1)); for (const s of d) assert.ok(cells(`[toybox] ${s}`) < 32, `${cells(s)} ${s}`);
});
test('막대 글자: UTF-8 이면 ━ · 아니면 = · LC_ALL 이 LANG 을 이긴다', { skip: NO_TTY }, async () => {
  const rod = async (env) => (await rig('slow', env).tty('wing', 'on')).out;
  const ascii = [{ LC_ALL: 'C' }, { LC_ALL: 'C', LANG: 'en_US.UTF-8' }, { LC_ALL: '', LC_CTYPE: '', LANG: '' }];
  const utf8 = [{ LC_ALL: '', LC_CTYPE: '', LANG: 'ko_KR.UTF-8' }, { LC_ALL: '', LC_CTYPE: 'UTF-8', LANG: '' }];
  // 거의 기다리기만 하는 가짜라 한꺼번에 켠다
  const outs = await Promise.all([...ascii, ...utf8].map(rod));
  ascii.forEach((env, i) => { assert.match(outs[i], /\x1b\[32m={3,}\x1b\[0m/, JSON.stringify(env)); assert.doesNotMatch(outs[i], /[━|]/); });
  utf8.forEach((env, i) => { const out = outs[ascii.length + i]; assert.match(out, /\x1b\[32m━{3,}\x1b\[0m/, JSON.stringify(env)); assert.doesNotMatch(out, /[=|]/); });
});
test('서버명: ssh 를 건너면 켜지는 맥의 이름 · 못 닿으면 [?] · 이름은 코드에 없다', async () => {
  const go = (ssh) => { const bin = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-ssh-')); fs.writeFileSync(path.join(bin, 'ssh'), ssh, { mode: 0o755 });
    const far = path.join(bin, 'far'); fs.mkdirSync(far); fs.writeFileSync(path.join(far, 'scutil'), '#!/bin/sh\necho farbox\n', { mode: 0o755 });
    return rig('quick', { CMDS_PLACE: 'mbp', PATH: `${bin}:${process.env.PATH}`, FAR: far }).pipe('wing', 'on'); };
  const ok = await go('#!/bin/bash\nPATH="$FAR:$PATH" exec bash -c "${@: -1}"\n'); assert.equal(ok.code, 0);
  const l = ok.out.trimEnd().split('\n'); assert.equal(l.length, 3, ok.out); for (const s of l) assert.match(s, /^\[farbox\] \d\d:\d\d:\d\d /);
  const no = await go('#!/bin/bash\nexit 255\n'); assert.equal(no.code, 255); assert.match(no.out, /^\[\?\] \d\d:\d\d:\d\d 켜는 중…/);
});
test('ds … on 전부 같은 함수를 거친다 · off 와 status 는 그대로', async () => {
  const src = fs.readFileSync(CMDS, 'utf8'), fns = [...src.matchAll(/^do_(ds_(?:\w+_)?on)\(\) \{ (\w+)/gm)];
  assert.equal(fns.length, 7); for (const [, name, first] of fns) assert.equal(first, 'on_show', name);
  for (const a of [['on'], ['anchor', 'on'], ['point', 'on'], ['wing', 'on'], ['toy', 'on'], ['watch', 'on'], ['sync', 'on']]) {
    const { code, out } = await rig('quick').pipe(...a); assert.equal(code, 0, out); for (const s of out.trimEnd().split('\n')) assert.match(s, STAMP, a.join(' '));
  }
  assert.match((await rig('quick').pipe('wing', 'off')).out, /^떴음/);
});
test('맥북프로에서: ssh 를 건너도(그쪽 셸은 zsh) 스피너가 돌고 종료 코드가 돌아온다', { skip: NO_TTY || (spawnSync('zsh', ['-c', 'true']).status !== 0 && 'zsh 없음') }, async () => {
  const go = async (fake) => {
    const bin = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-ssh-')); // 가짜 ssh = 마지막 인자를 zsh 로
    fs.writeFileSync(path.join(bin, 'ssh'), '#!/bin/bash\nexec zsh -c "${@: -1}"\n', { mode: 0o755 });
    return rig(fake, { CMDS_PLACE: 'mbp', PATH: `${bin}:${process.env.PATH}` }).tty('wing', 'on');
  };
  const { code, out } = await go('slow'); assert.equal(code, 0, out); assert.ok(draws(out).some((s) => FRAMES.test(s)), out); assert.equal(left(out).length, 4, out);
  assert.equal((await go('fail')).code, 5);
});
test('재는 것이 없는 옛 Air: 켜기는 되고 스피너는 돌지 않는다', { skip: NO_TTY }, async () => {
  const { code, out } = await rig('slow', {}, false).tty('wing', 'on'), d = draws(out);
  assert.equal(code, 0); assert.ok(d.length); assert.ok(d.every((s) => /못 재고/.test(s) && !FRAMES.test(s)));
});
test('CPU 재기: 시간 읽기 · 자손과 무리만 · 새로 태어난 것 포함', () => {
  assert.equal(cpuSec('1:02.50'), 62.5); assert.equal(cpuSec('1-01:00:01'), 90001);
  const a = cpuOf('10 1 10 0:01.00\n11 10 10 0:02.00\n12 11 12 0:03.00\n13 1 13 9:00.00', [10]); assert.deepEqual([...a.keys()], [10, 11, 12]);
  assert.equal(spent(a, new Map([[10, 1.5], [14, 1]])), 1.5);
});
