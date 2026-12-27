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
const FRAMES = /[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏]/, STAMP = /^\d\d:\d\d:\d\d /;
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
  const env = { ...process.env, HOME: home, CMDS_PLACE: 'air', FAKE: fake, TERM: 'xterm-256color', SIM_ON_STALL_SEC: '3', SIM_ON_TICK_SEC: '0.5', LC_ALL: 'en_US.UTF-8', ...more };
  for (const k of ['HUB_RUNNER_HUB', 'SIM_UP_HUB', 'CI', 'SIM_UP_HOME', 'SIM_AO_STATE']) if (!(k in more)) delete env[k];
  const run = (cmd, args) => new Promise((ok) => {
    const p = spawn(cmd, args, { env, stdio: ['ignore', 'pipe', 'pipe'] }); let out = '';
    for (const s of [p.stdout, p.stderr]) { s.setEncoding('utf8'); s.on('data', (d) => { out += d; }); }
    p.on('close', (code) => ok({ code, out }));
  });
  return {
    home, pipe: (...a) => run('bash', [CMDS, 'ds', ...a]),
    tty: (...a) => run('expect', ['-c', `set timeout 40\nspawn -noecho bash ${CMDS} ds ${a.join(' ')}\nexpect eof\nexit [lindex [wait] 3]`]),
    strays: () => spawnSync('pgrep', ['-f', home], { encoding: 'utf8' }).stdout.trim(),
  };
}
/** 스피너 줄이 그려진 차례 — 지우고 다시 그릴 때마다 하나 */
const draws = (out) => out.split('\r\x1b[2K').map((s) => s.replace(/\x1b\[\?7[lh]/g, '')).filter((s) => /켜는 중 ·|멈춤 ·/.test(s) && !STAMP.test(s));
/** 끝나고 화면에 남는 줄 */
const left = (out) => out.replace(/[^\n]*\r\x1b\[2K/g, '').replace(/\r/g, '').split('\n').filter(Boolean);

test('느린 켜기: 스피너가 돌고 지난 시간이 오르고, 끝나면 시각 줄만 남는다', { skip: NO_TTY }, async () => {
  const r = rig('slow'), { code, out } = await r.tty('wing', 'on'), d = draws(out);
  assert.equal(code, 0, out);
  assert.ok(new Set(d.map((s) => s.match(FRAMES)?.[0]).filter(Boolean)).size >= 8, '여러 모양으로 돈다');
  assert.ok(d.some((s) => / 켜는 중 · 3초/.test(s))); assert.ok(!d.some((s) => /멈춤/.test(s)), '움직이는 동안 멈췄다고 하지 않는다');
  const l = left(out); for (const s of l) assert.match(s, STAMP);
  assert.deepEqual(l.map((s) => s.slice(9).split(' ·')[0]), ['켜는 중… (보통 2~3분', '준비됨', '떴음', '걸린 시간 6초']);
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
