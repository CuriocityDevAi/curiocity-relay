// scripts/lib/job-procs.mjs — M2-1217-A (b)
// 일감이 끊겼을 때(60분 상한) 그 일감이 띄운 실행기(run.sh · 재생기 · 화면 서버)를
// 프로세스 그룹 단위로 끈다.
//
// 왜 env 로 찾나:
//   Claude Code 의 Bash 도구는 명령마다 새 프로세스 그룹을 만든다. 그 안에서 `cmd &` 로 띄운
//   서버는 명령이 끝나면 부모를 잃고 pid 1 아래로 간다(pgid 는 그대로). 그래서 claude 의
//   자식 나무를 따라가서는 못 찾는다. 대신 러너가 claude 를 띄우기 전에 export 한
//   HUB_RUNNER_JOB=<일감 ID>(옛 일감은 REPORT_PATH=…/<hub>/<id>/report.md) 가 모든 후손의
//   env 에 남는다. `ps -E` 로 그 표시를 가진 프로세스를 찾고, 그 pgid 를 통째로 끈다.
//
// 안전 가드:
//   (1) 러너 자신의 프로세스 그룹 · pgid<=1 은 끄지 않는다.
//   (2) 그룹 리더가 살아 있는데 표시가 안 보이면, 리더가 고아(ppid 1)이거나 리더의 조상 중에
//       표시가 보이는 프로세스(claude 등)가 있을 때만 끈다. 허브 pane 셸(부모 = cmux) ·
//       cmux 탭 셸은 여기서 걸러진다.
//       macOS 는 /bin/sh · /bin/zsh · /bin/bash 같은 시스템 실행 파일의 env 를 `ps -E` 에
//       보여 주지 않는다(같은 사용자라도). node · python · claude 는 보인다.
//   (3) 다른 일감 ID · 다른 허브의 표시는 일치하지 않는다(정확 비교).

import { execFileSync } from 'node:child_process';

export function jobMarkerMatches(envText, { hub, id }) {
  if (!envText || !id) return false;
  const tokens = String(envText).split(/\s+/);
  for (const t of tokens) {
    if (t === `HUB_RUNNER_JOB=${id}`) return true;
    if (hub && t.startsWith('REPORT_PATH=') && t.endsWith(`/${hub}/${id}/report.md`)) return true;
  }
  return false;
}

// `ps -AwwE -o pid=,ppid=,pgid=,command=` 한 줄 = "pid ppid pgid 명령 인자… ENV=…".
export function parsePsEnv(out) {
  const rows = [];
  for (const line of String(out || '').split('\n')) {
    const m = line.match(/^\s*(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/);
    if (!m) continue;
    rows.push({ pid: Number(m[1]), ppid: Number(m[2]), pgid: Number(m[3]), text: m[4] });
  }
  return rows;
}

function defaultPs() {
  return execFileSync('ps', ['-AwwE', '-o', 'pid=,ppid=,pgid=,command='], {
    stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000, maxBuffer: 64 * 1024 * 1024,
  }).toString();
}

export function findJobProcessGroups({ hub, id, ps = defaultPs, selfPgid = null } = {}) {
  const rows = parsePsEnv(ps());
  const byPid = new Map(rows.map((r) => [r.pid, r]));
  const marked = (r) => !!r && jobMarkerMatches(r.text, { hub, id });
  const ownPgid = selfPgid ?? byPid.get(process.pid)?.pgid ?? null;
  // 러너 자신과 조상의 그룹은 끄지 않는다.
  const protectedPgids = new Set([ownPgid]);
  for (let p = byPid.get(process.pid), n = 0; p && n < 64; p = byPid.get(p.ppid), n++) protectedPgids.add(p.pgid);
  const hasMarkedAncestor = (r) => {
    for (let p = byPid.get(r.ppid), n = 0; p && p.pid > 1 && n < 64; p = byPid.get(p.ppid), n++) {
      if (marked(p)) return true;
    }
    return false;
  };
  const groups = new Map();
  const skipped = [];
  const verdict = new Map();
  for (const r of rows) {
    if (r.pid === process.pid) continue;
    if (!marked(r) && !hasMarkedAncestor(r)) continue;
    if (!verdict.has(r.pgid)) {
      let ok = true;
      let reason = '';
      if (!(r.pgid > 1) || protectedPgids.has(r.pgid)) { ok = false; reason = 'own-or-init'; }
      else {
        const leader = byPid.get(r.pgid);
        if (leader && !marked(leader) && leader.ppid !== 1 && !hasMarkedAncestor(leader)) {
          ok = false; reason = 'leader-unmarked';
        }
      }
      verdict.set(r.pgid, ok);
      if (!ok) skipped.push({ pgid: r.pgid, reason });
    }
    if (!verdict.get(r.pgid)) continue;
    if (!groups.has(r.pgid)) groups.set(r.pgid, []);
    groups.get(r.pgid).push(r.pid);
  }
  return { groups, skipped };
}

export async function killJobProcessGroups({
  hub, id, graceMs = 2000, ps, selfPgid,
  killGroup = (pgid, sig) => { try { process.kill(-pgid, sig); return true; } catch { return false; } },
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
} = {}) {
  const first = findJobProcessGroups({ hub, id, ps, selfPgid });
  const summary = { groups: [...first.groups.keys()], pids: [...first.groups.values()].flat(), term: [], kill: [], skipped: first.skipped };
  if (first.groups.size === 0) return summary;
  for (const pgid of first.groups.keys()) if (killGroup(pgid, 'SIGTERM')) summary.term.push(pgid);
  await sleep(graceMs);
  const second = findJobProcessGroups({ hub, id, ps, selfPgid });
  for (const pgid of second.groups.keys()) if (killGroup(pgid, 'SIGKILL')) summary.kill.push(pgid);
  return summary;
}
