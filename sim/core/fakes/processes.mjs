// M3-1219-B · U10 · 지금 떠 있는 프로세스 읽기 + 선언한 프로그램(실제 파일 경로)마다 막는 장치가 붙었는지 판정.
// 이름이 아니라 심볼릭 링크를 푼 파일 경로로 견준다. 알 수 없으면 초록이 아니라 "모름"(빨강).
// 판정은 부른 그 순간의 목록만 본다. 두 판정 사이에 떴다 사라진 프로세스는 보지 못한다.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';

/** 파일 → 심볼릭 링크를 푼 실제 경로. node 처럼 확장자 생략(`node server`) · 폴더(`node .`)도 푼다. 없으면 null. */
export function realScript(file, base = process.cwd()) {
  if (typeof file !== 'string' || !file.trim()) return null;
  const abs = path.resolve(base, file);
  try { if (fs.statSync(abs).isFile()) return fs.realpathSync.native(abs); } catch { /* 아래에서 node 방식으로 찾는다 */ }
  try { return fs.realpathSync.native(createRequire(path.join(abs, 'x.js')).resolve(abs)); } catch { return null; }
}

const inside = (dir, root) => dir === root || dir.startsWith(root.endsWith(path.sep) ? root : root + path.sep);
const sh = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8', timeout: 10000, maxBuffer: 64 * 1024 * 1024, env: { ...process.env, LC_ALL: 'C' }, stdio: ['ignore', 'pipe', 'ignore'] });

/** ps 의 etime([[일-]시:]분:초) → 초. */
export function etimeSec(s) {
  const m = /^(?:(?:(\d+)-)?(\d+):)?(\d+):(\d+)$/.exec(String(s).trim());
  return m ? Number(m[1] || 0) * 86400 + Number(m[2] || 0) * 3600 + Number(m[3]) * 60 + Number(m[4]) : null;
}

/**
 * 이 사용자의 프로세스 목록. exe 는 커널이 아는 실행 파일(프로세스가 제 제목을 바꿔도 속지 않는다).
 * args = 정확한 인자 배열(linux) · argText = 빈칸으로 이은 인자(mac · 경계를 모른다). cwd · exe 를 못 읽으면 null.
 * 목록 자체를 못 읽으면 null(판정은 "모름").
 * @returns {Array<{pid,ppid,startedAt,exe,cwd,args,argText}>|null}
 */
export function listProcesses() {
  try {
    const uid = process.getuid();
    const rows = [];
    const readAt = Date.now();
    for (const line of sh('ps', ['-axww', '-o', 'pid=,ppid=,uid=,stat=,etime=,args=']).split('\n')) {
      const m = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(\S+)\s+(\S+)\s?(.*)$/.exec(line);
      if (!m || Number(m[3]) !== uid || m[4].startsWith('Z')) continue;
      const age = etimeSec(m[5]);
      rows.push({ pid: Number(m[1]), ppid: Number(m[2]), startedAt: age == null ? null : readAt - age * 1000, exe: null, cwd: null, args: null, argText: m[6] });
    }
    if (!rows.some((r) => r.pid === process.pid)) return null; // 나 자신도 안 보이는 목록은 믿지 않는다
    if (process.platform === 'linux') {
      for (const r of rows) {
        const link = (k) => { try { return fs.readlinkSync(`/proc/${r.pid}/${k}`).replace(/ \(deleted\)$/, ''); } catch { return null; } };
        r.exe = link('exe');
        r.cwd = link('cwd');
        try { r.args = fs.readFileSync(`/proc/${r.pid}/cmdline`, 'utf8').replace(/\0+$/, '').split('\0'); } catch { /* argText 로 본다 */ }
      }
    } else {
      const byPid = new Map(rows.map((r) => [r.pid, r]));
      let out;
      try { out = sh('lsof', ['-nP', '-w', '-a', '-u', String(uid), '-d', 'cwd,txt', '-Fpfn']); } catch (e) { out = e.stdout; }
      if (!out) return null;
      let r = null;
      let fd = '';
      for (const line of out.split('\n')) {
        const v = line.slice(1);
        if (line[0] === 'p') r = byPid.get(Number(v));
        else if (line[0] === 'f') fd = v;
        else if (line[0] === 'n' && r) { if (fd === 'cwd') r.cwd = v; else if (fd === 'txt' && !r.exe) r.exe = v; }
      }
    }
    return rows.filter((r) => r.exe || alive(r.pid)); // 읽는 사이 끝난 것은 뺀다
  } catch { return null; }
}

function alive(pid) { try { process.kill(pid, 0); return true; } catch { return false; } }

const JS_RUNTIME = /^(node|nodejs|bun|deno|electron)([\d.-]|$)/i;
const WORKERD = /^workerd/;
// exe 를 못 읽었을 때만 첫 낱말로 본다
const exeName = (p) => path.basename(p.exe || p.args?.[0] || p.argText.split(' ')[0] || '');
/** 묶음 도구는 제 제목을 "npm run dev" 처럼 바꾼다. 앱은 그 아래 다른 프로세스로 뜬다. */
const TOOL_TITLE = /^(npm|npx|pnpm|yarn|corepack)(\s|$)/;
const EVAL = /(^|\s)(-e|-p|-pe|--eval|--print)(\s|=|$)/;

/** 이 프로세스의 인자가 선언한 파일을 가리키는가: 'yes' | 'no' | 'unknown'. 인자 중 하나라도 그 파일이면 yes(감싼 도구도 빨강 쪽으로). */
export function runsFile(p, file, roots) {
  if (TOOL_TITLE.test(p.argText)) return 'no';
  const exact = Array.isArray(p.args);
  const words = exact ? p.args.slice(1) : p.argText.split(/\s+/).slice(1).filter(Boolean);
  let resolved = false;
  let looksLike = false;
  const stem = path.basename(file).replace(/\.[^.]+$/, '');
  for (let i = 0; i < words.length; i++) {
    // 경계를 모르면 빈칸 든 경로도 되게 이어 붙여 본다
    for (let j = i + 1; j <= (exact ? i + 1 : Math.min(words.length, i + 6)); j++) {
      const w = words.slice(i, j).join(' ');
      if (w.startsWith('-')) break;
      if (!p.cwd && !path.isAbsolute(w)) { looksLike ||= path.basename(w).replace(/\.[^.]+$/, '') === stem; continue; }
      const real = realScript(w, p.cwd || '/');
      if (real === file || path.resolve(p.cwd || '/', w) === file) return 'yes'; // 뒤쪽 = 뜬 뒤 파일이 지워진 경우
      if (real) resolved = true;
      else if (j === i + 1 && path.basename(w).replace(/\.[^.]+$/, '') === stem) looksLike = true; // 뜬 뒤 폴더를 옮겼거나 파일이 지워짐
    }
  }
  if (looksLike) return 'unknown';
  if (resolved || EVAL.test(exact ? words.join(' ') : p.argText)) return 'no';
  // 무엇을 돌리는지 안 보인다(제목을 바꿈 등). 우리 리포 안에서 돌거나 자리도 모르면 "모름"
  return !p.cwd || roots.some((d) => inside(p.cwd, d)) ? 'unknown' : 'no';
}

const nap = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/**
 * 목록을 읽어 판정한다. 막 뜨거나 끝나는 중인 프로세스는 잠깐 안 읽히므로, "모름" 이 있으면 다시 읽어
 * 같은 pid 가 잇달아 모름일 때만 모름으로 둔다(계속 새 모름이 나오면 마지막 것을 그대로 둔다 = 빨강).
 * 장치 없이 떠 있는 것은 늘 마지막 목록으로 본다.
 */
export function judgeRuntimes({ read = listProcesses, tries = 5, waitMs = 100, ...rest }) {
  let before = new Set();
  for (let n = 1; ; n++) {
    const out = unguardedRuntimes({ ...rest, list: read() });
    const unread = out.filter((m) => m.unread);
    if (!unread.length) return out;
    const fresh = unread.some((m) => m.pids.some((pid) => !before.has(pid)));
    if (!fresh || n >= tries) return out;
    before = new Set(unread.flatMap((m) => m.pids));
    nap(waitMs);
  }
}

/**
 * 선언한 프로그램마다 지금 떠 있는 프로세스 전부에 장치가 붙었는지.
 * @param runtimes [{ runtime, process(선언한 글), file(실제 경로), files(복사본에서 뜬 같은 파일까지 · 없으면 [file]) }]
 * @param guards   [{ runtime, process(실제 경로), pid, at(알림 받은 때 ms) }]
 * @param list     listProcesses() 결과 · null = 모름
 * @param roots    리포 뿌리들(원래 자리 · 임시 복사본)
 * @returns 안 막힌 것 [{ runtime, process, why, pids, unread? }]
 */
export function unguardedRuntimes({ runtimes, guards, list, roots }) {
  if (!Array.isArray(list)) return runtimes.map((r) => ({ runtime: r.runtime, process: r.process, why: '모름: 떠 있는 프로세스 목록을 읽지 못했다', pids: [] }));
  const byPid = new Map(list.map((p) => [p.pid, p]));
  // 알림을 낸 그 프로세스가 아직 떠 있는가(같은 pid 를 나중에 뜬 다른 프로세스가 물려받은 것은 세지 않는다 · ps 는 초 단위라 2초 여유)
  const live = guards.filter((g) => { const p = byPid.get(g.pid); return p && p.startedAt != null && p.startedAt <= g.at + 2000; });
  const out = [];
  for (const r of runtimes) {
    const files = r.files || [r.file];
    const mine = new Set(live.filter((g) => g.runtime === r.runtime && files.includes(g.process)).map((g) => g.pid));
    const add = (why, pids = [], more = {}) => out.push({ runtime: r.runtime, process: r.process, why, pids, ...more });
    const { bare, unknown, covered } = r.runtime === 'workerd' ? workerdState(list, byPid, live, mine, roots) : nodeState(list, live, mine, files, roots);
    if (bare.length) add('장치 없이 떠 있다', bare);
    if (unknown.length) add('모름: 무엇을 돌리는지 읽지 못한 프로세스가 있다', unknown, { unread: true });
    if (!bare.length && !unknown.length && !covered) add('장치가 붙어 떠 있는 프로세스가 없다');
  }
  return out;
}

function nodeState(list, live, mine, files, roots) {
  const known = new Set(live.filter((g) => g.runtime === 'node').map((g) => g.pid));
  const bare = [];
  const unknown = [];
  for (const p of list) {
    if (known.has(p.pid) || !JS_RUNTIME.test(exeName(p))) continue;
    const is = files.map((f) => runsFile(p, f, roots));
    if (is.includes('yes')) bare.push(p.pid); else if (is.includes('unknown')) unknown.push(p.pid);
  }
  return { bare, unknown, covered: mine.size };
}

/**
 * workerd 는 인자에 워커 파일이 안 나온다. 장치(outboundService)를 만든 프로세스가 바로 띄운 workerd 만 막힌 것으로 보고,
 * 리포 안에서 돌거나 이 프로세스 아래에서 뜬 나머지 workerd 는 어느 워커인지 가릴 수 없어 빨강으로 둔다.
 */
function workerdState(list, byPid, live, mine, roots) {
  const outbounds = live.filter((g) => g.runtime === 'workerd');
  const ours = (p) => { for (let q = p, n = 0; q && n < 64; q = byPid.get(q.ppid), n++) if (q.pid === process.pid) return true; return false; };
  const children = new Map();
  const bare = [];
  const unknown = [];
  let covered = 0;
  for (const p of list) {
    if (!WORKERD.test(exeName(p))) continue;
    const slots = outbounds.filter((g) => g.pid === p.ppid).length;
    const nth = (children.get(p.ppid) || 0) + 1;
    children.set(p.ppid, nth);
    if (nth <= slots) { if (mine.has(p.ppid)) covered++; } // 장치 수보다 많이 띄웠으면 남는 것은 안 막힌 것
    else if (slots || (p.cwd && roots.some((d) => inside(p.cwd, d))) || ours(p)) bare.push(p.pid);
    else if (!p.cwd) unknown.push(p.pid);
  }
  return { bare, unknown, covered };
}
