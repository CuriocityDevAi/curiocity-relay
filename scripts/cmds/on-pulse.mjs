#!/usr/bin/env node
// scripts/cmds/on-pulse.mjs — R0-1219-JP: 설계심을 켜는 동안 "정말 움직이고 있는가" 를 재서 신호를 보낸다. 읽기만 한다.
// cmds.sh 의 on_air 가 켜기 명령 옆에 띄운다(설계심이 도는 컴퓨터에서). 신호 = \x1e 로 시작하는 한 줄 · on-show.pl 이 읽고 화면에는 안 나온다.
// 움직임 = 둘 중 하나:
//   1) 켜기 기록 파일에 글이 늘었다
//   2) 켜지는 쪽 프로세스가 최근 WINDOW 초 동안 CPU 를 BUSY 이상 썼다 (글 없이 오래 굽는 때)
// 기다리기만 하는 프로세스도 CPU 를 조금은 쓴다 — 그래서 "살아 있다" 가 아니라 "일한다" 를 본다. 기다리는 켜기 명령 자신은 세지 않는다(멈춰도 늘 돈다).
// 시험용: SIM_UP_HOME · SIM_AO_STATE · SIM_ON_TICK_SEC
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const E = process.env, HUB = path.join(os.homedir(), '.hub-runner');
const UP = E.SIM_UP_HOME ?? path.join(HUB, 'sim-up'), AO = E.SIM_AO_STATE ?? path.join(HUB, 'sim-always-on');
const TICK = Number(E.SIM_ON_TICK_SEC ?? 2), WINDOW = 10, BUSY = 0.05;
const read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const ls = (d) => { try { return fs.readdirSync(d); } catch { return []; } };

/** 켜기 기록들의 크기를 한 글로 — 글이 늘거나 새 기록이 생기면 달라진다. */
export function logMark(up = UP, ao = AO) {
  const files = [path.join(ao, 'ao.log'), read(path.join(ao, 'last-slot-log')).trim()];
  for (const app of ls(up)) {
    const run = path.join(up, app, 'run');
    files.push(path.join(up, app, 'up.log'), path.join(up, app, 'bake.log'), ...ls(run).filter((f) => f.endsWith('.log')).map((f) => path.join(run, f)));
  }
  return files.filter(Boolean).map((f) => { try { return `${f} ${fs.statSync(f).size}`; } catch { return ''; } }).filter(Boolean).join('\n');
}
/** ps 의 시간([일-][시:]분:초) → 초 */
export const cpuSec = (t) => { const [d, r] = t.includes('-') ? t.split('-') : [0, t]; return Number(d) * 86400 + r.split(':').reduce((a, x) => a * 60 + Number(x), 0); };
/** 켜지는 쪽 프로세스 → Map(번호 → CPU 초). roots 의 자손과, roots 가 이끄는 무리 전부. */
export function cpuOf(table, roots) {
  const rows = table.split('\n').map((l) => l.trim().split(/\s+/)).filter((r) => r.length === 4).map(([p, pp, g, t]) => ({ pid: +p, ppid: +pp, pgid: +g, cpu: cpuSec(t) }));
  const kids = new Map(), grow = (seed) => { const s = new Set(seed); for (const p of s) for (const k of kids.get(p) ?? []) s.add(k); return s; };
  for (const r of rows) kids.set(r.ppid, [...(kids.get(r.ppid) ?? []), r.pid]);
  const want = new Set(roots), all = grow(rows.filter((r) => want.has(r.pid) || want.has(r.pgid)).map((r) => r.pid));
  return new Map(rows.filter((r) => all.has(r.pid)).map((r) => [r.pid, r.cpu]));
}
/** 두 때 사이에 쓴 CPU 초. 그 사이 태어난 것은 통째로 센다. */
export const spent = (a, b) => [...b].reduce((n, [pid, cpu]) => n + Math.max(0, cpu - (a.get(pid) ?? 0)), 0);

function roots() {
  let c = null; try { c = JSON.parse(read(path.join(UP, 'current.json'))); } catch { /* 아직 없음 */ }
  const first = (f) => Number(read(f).trim().split(/\s+/)[0]);
  return [c?.pid, ...(c?.procs ?? []).map((p) => p.pid), first(path.join(AO, 'ds/daemon.pid')), first(path.join(AO, 'tick.lock/pid')), ...ls(path.join(AO, 'pids')).map((f) => first(path.join(AO, 'pids', f)))].filter((p) => p > 1);
}

function main() {
  const parent = process.ppid, say = (w) => process.stdout.write(`\x1e${w}\n`);
  for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(s, () => process.exit(0));
  process.stdout.on('error', () => process.exit(0));   // 보는 쪽이 사라짐
  const cpu = () => { try { return cpuOf(execFileSync('ps', ['-axo', 'pid=,ppid=,pgid=,time='], { encoding: 'utf8', env: { ...E, LC_ALL: 'C' }, stdio: ['ignore', 'pipe', 'ignore'] }), roots()); } catch { return null; } };
  let mark = logMark(), past = [];
  const look = () => {
    if (process.ppid !== parent) process.exit(0);      // 켜기 명령이 끝남
    const now = Date.now() / 1000, m = logMark(), c = cpu();
    let moved = m !== mark; mark = m;
    if (c) {
      past.push({ now, c });
      while (past.length > 2 && past[1].now <= now - WINDOW) past.shift();
      const a = past[0];
      if (now - a.now >= Math.min(WINDOW, TICK * 2) && spent(a.c, c) >= BUSY * (now - a.now)) moved = true;
    }
    if (moved) say('move');
  };
  say('ready'); look(); setInterval(look, TICK * 1000);
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
