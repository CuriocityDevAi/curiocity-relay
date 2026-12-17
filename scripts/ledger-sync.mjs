#!/usr/bin/env node
// scripts/ledger-sync.mjs — M1-1217-C · 원장 자동 동기화: 끝난 일은 기계가 닫는다.
//
// Air 에서 10분마다(launchd com.curiocity.ledger-sync · 토큰 0 · LLM 호출 없음).
//   ledger/plan.json 의 kyu_todo · held 항목마다 적힌 resolves_when(조건 배열 · 전부 충족 = 끝)을
//   GitHub(gh · Air 의 인증 · 비공개 storeport/fork 포함) · relay claims · 설계심 채널 clone 으로 확인해
//   충족된 항목을 닫는다(kyu_todo 에서 뺌 · held 는 then 이 있으면 다음 단계로, 없으면 뺌) → changes 에 한 줄씩
//   → health 칸 · ledger/ledger-alerts.md 갱신 → relay main 에 커밋("ledger-sync: …") · push.
//   결과가 같으면 커밋하지 않는다(멱등). push 가 앞질러져 실패하면 다시 받아 처음부터 다시 계산(최대 3번).
//
// 작업 폴더는 전용 clone(기본 ~/.hub-runner/ledger-sync/relay) — 러너 폴더(~/projects/curiocity-relay)는 건드리지 않는다.
// 끄기: ds sync off (= OFF 파일 ~/.hub-runner/ledger-sync/OFF) · 켜기: ds sync on · 상태: ds sync status
//
// 사용법:
//   node scripts/ledger-sync.mjs [--work-dir DIR] [--remote URL] [--state-dir DIR] [--channel-dir DIR] [--channel-remote URL]
//                                [--gh PATH] [--no-push] [--dry-run] [--help|-h]
//   --dry-run : 닫힐 항목만 출력 (파일 · 커밋 · push 없음)
//   --help/-h : 사용법만 (실행 0) · 모르는 옵션 · 값 빠진 옵션 = 한 줄 오류 + 사용법 · 종료 2 · 실행 0 (M2-1217-AI)
// 종료코드: 0 정상(닫음 · 변화 없음 · OFF 포함) · 1 실패(clone/push 3번 실패 · plan.json 못 읽음) · 2 인자 오류

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { alertsMarkdown, checkPlan, healthOf, latestDoneMs, parseCond, planHealthOf, readClaimsDir } from './ledger-check.mjs';

export const OWNER = 'CuriocityDevAi';
export const REPO_ALIAS = { storeport: 'storeport', fork: 'agilo-medusa-pos-fork', relay: 'curiocity-relay' };
export const PLAN_REL = 'ledger/plan.json';
export const ALERTS_REL = 'ledger/ledger-alerts.md';
const LOCK_STALE_MS = 15 * 60_000;
const MAX_TRIES = 3;

export const fullRepo = (r) => (r.includes('/') ? r : `${OWNER}/${REPO_ALIAS[r] || r}`);

/** 조건 하나 판정: true(충족) · false(아직) · null(확인 불가 — 닫지 않음). manual 은 언제나 false. */
export function evalCond(cond, facts) {
  const c = typeof cond === 'string' ? parseCond(cond) : cond;
  if (!c) return null;
  switch (c.kind) {
    case 'pr': return facts.prMerged(c.repo, c.n);
    case 'claim': return facts.claimDone(c.id);
    case 'channel-path': return facts.channelPathApprovedAfter(c.after);
    case 'channel-proposal': return facts.proposalPicked(c.bb);
    case 'file': return facts.fileExists(c.path);
    case 'manual': return false;
    default: return null;
  }
}

/** 항목이 끝났나 — 조건 전부가 true 일 때만(하나라도 false/null 이면 아님). */
export function isResolved(item, facts) {
  const rw = item?.resolves_when;
  if (!Array.isArray(rw) || !rw.length || rw.includes('manual')) return false;
  return rw.every((c) => evalCond(c, facts) === true);
}

/** 원래 파일의 들여쓰기 칸 수를 따른다(오케 손 기록과 diff 가 커지지 않게). */
export const indentOf = (raw) => /^\{\r?\n( +)"/.exec(raw)?.[1].length ?? 1;
const short = (s, n = 60) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };

/**
 * 순수 함수 — 끝난 항목을 닫은 새 plan 과 닫은 목록.
 * 🔴 checkPlan 오류가 있는 항목(id 없음 · 모르는 조건 · then 이 바르지 않음 · 중복 id …)은 건드리지 않는다 — 경고(health ·
 *    ledger-alerts.md)로만 남는다. 오케가 main 에 바로 올린 원장은 PR 검사기를 거치지 않으므로 여기서 막는다(M0-1217-C blocker).
 * @returns {{ plan: object, closed: {list:string, id:string, title:string, conds:string[], advanced:boolean}[] }}
 */
export function syncPlan(plan, facts, { nowIso }) {
  const out = structuredClone(plan);
  const closed = [];
  const todo = Array.isArray(out.kyu_todo) ? out.kyu_todo : [];
  const held = Array.isArray(out.held) ? out.held : [];
  const { bad } = checkPlan(plan);
  const doneTodo = new Set();
  out.kyu_todo = todo.filter((t, i) => {
    if (bad.kyu_todo.has(i) || !isResolved(t, facts)) return true;
    closed.push({ list: 'kyu_todo', id: t.id ?? null, title: t.title, conds: t.resolves_when, advanced: false });
    if (t.id) doneTodo.add(t.id);
    return false;
  });
  out.held = held.flatMap((h, i) => {
    if (bad.held.has(i)) return [h];
    const byRef = h?.ref && doneTodo.has(h.ref);
    if (!byRef && !isResolved(h, facts)) return [h];
    const conds = byRef ? [`ref:${h.ref}`] : h.resolves_when;
    if (h.then && typeof h.then === 'object') {
      const { then, ...rest } = h;
      if (byRef) delete rest.ref; // 가리키던 Kyu 할 일은 끝났다 — 다음 단계는 자기 조건으로(M0-1217-C nit 3)
      closed.push({ list: 'held', id: h.id ?? null, title: h.title, conds, advanced: true, oldAfter: h.after ?? null, oldWaitingFor: h.waiting_for ?? null });
      return [{ ...rest, ...then }];
    }
    closed.push({ list: 'held', id: h.id ?? null, title: h.title, conds, advanced: false });
    return [];
  });
  if (closed.length) {
    out.changes = Array.isArray(out.changes) ? out.changes : [];
    const lines = closed.map((c) => ({
      at: nowIso, hub: 'oke',
      item: `${c.id ?? '(id 없음)'} ${c.advanced ? '다음 단계로' : '닫힘'} — ${short(c.title)} (조건 충족: ${c.conds.join(' · ')})${c.advanced ? ` · 옛 after: ${short(c.oldAfter, 80) || '없음'} · 옛 waiting_for: ${short(c.oldWaitingFor, 120) || '없음'}` : ''}`,
      from: c.list === 'kyu_todo' ? 'Kyu 할 일' : '보유', to: c.advanced ? '다음 단계' : '닫힘', kind: 'close', origin: 'ledger-sync', kyu_quote: '',
    }));
    out.changes = [...lines, ...out.changes];
    out.updated_at = nowIso; // basis.at 은 오케 손 기록 시각으로 남긴다 — 기계가 올리면 "오케가 잊음" 경고가 묻힌다
  }
  return { plan: out, closed };
}

/** plan + health → 새 plan(health 칸 · stale_min 없음) · 경고 md(stale_min 포함). 같은 입력이면 같은 결과. */
export function withHealth(plan, claims) {
  const res = checkPlan(plan, { latestDoneAtMs: latestDoneMs(claims) });
  const health = healthOf(res);
  return { plan: { ...plan, health: planHealthOf(health) }, health, alerts: alertsMarkdown(health, { planUpdatedAt: plan.updated_at ?? null }) };
}

/** 지금 도는 이 스크립트의 sha256 앞 12자 — 옛 사본이 도는지 last.json 으로 알 수 있게(M0-1217-C nit 5). */
export function scriptSha() {
  try { return createHash('sha256').update(readFileSync(fileURLToPath(import.meta.url))).digest('hex').slice(0, 12); } catch { return null; }
}

// ── 사실 읽기 (IO) ─────────────────────────────────────────────────────────

const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: 'utf8', timeout: 60_000, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 32 * 1024 * 1024, ...opts });
const git = (dir, args, opts) => run('git', ['-C', dir, ...args], opts);

export function realFacts({ workDir, ghBin = 'gh', channelDir = null, ensureChannel = () => channelDir }) {
  const prCache = new Map();
  let chDir;
  const channel = () => (chDir === undefined ? (chDir = ensureChannel()) : chDir);
  return {
    prMerged(repo, n) {
      const key = `${fullRepo(repo)}#${n}`;
      if (!prCache.has(key)) {
        let v = null;
        try { v = run(ghBin, ['pr', 'view', String(n), '-R', fullRepo(repo), '--json', 'state', '-q', '.state'], { timeout: 30_000 }).trim() === 'MERGED'; } catch { v = null; }
        prCache.set(key, v);
      }
      return prCache.get(key);
    },
    claimDone(id) { // state 만 본다(status 키는 무시 · M0-1217-C nit 4)
      try { const c = JSON.parse(readFileSync(join(workDir, 'status/claims', `${id}.json`), 'utf8')); return c.state === 'done'; } catch { return false; }
    },
    channelPathApprovedAfter(iso) {
      const d = channel(); if (!d) return null;
      try {
        const after = Date.parse(iso);
        return git(d, ['log', '--format=%cI%x09%s', 'HEAD']).split('\n').some((l) => {
          const [at, subj] = l.split('\t');
          return /^path: .*approved\s*$/.test(subj || '') && Date.parse(at) > after;
        });
      } catch { return null; }
    },
    proposalPicked(bb) {
      const d = channel(); if (!d) return null;
      try {
        const pdir = join(d, 'proposals', bb);
        if (existsSync(pdir)) {
          for (const f of readdirSync(pdir)) {
            if (/^picked/i.test(f)) return true;
            const meta = join(pdir, f, 'meta.json');
            if (existsSync(meta)) { const m = JSON.parse(readFileSync(meta, 'utf8')); if (m.picked === true || m.status === 'picked' || m.state === 'picked') return true; }
          }
        }
        const esc = bb.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return git(d, ['log', '--format=%s', 'HEAD']).split('\n').some((s) => new RegExp(`^(pick|picked|proposal-picked)[: ].*${esc}`).test(s));
      } catch { return null; }
    },
    fileExists(p) { return existsSync(join(workDir, p)); },
  };
}

/** 채널 clone 을 최신으로(없으면 만든다). 실패하면 null(= 채널 조건은 확인 불가). */
export function ensureClone(dir, remote) {
  try {
    if (!existsSync(join(dir, '.git'))) { mkdirSync(dirname(dir), { recursive: true }); run('git', ['clone', '-q', remote, dir], { timeout: 120_000 }); }
    git(dir, ['fetch', '-q', 'origin'], { timeout: 60_000 });
    const head = git(dir, ['symbolic-ref', '--short', 'refs/remotes/origin/HEAD']).trim() || 'origin/main';
    git(dir, ['reset', '-q', '--hard', head]);
    return dir;
  } catch { return null; }
}

function takeLock(stateDir) {
  const lock = join(stateDir, 'lock');
  try { mkdirSync(lock); return lock; } catch {
    try { if (Date.now() - statSync(lock).mtimeMs > LOCK_STALE_MS) { rmSync(lock, { recursive: true, force: true }); mkdirSync(lock); return lock; } } catch { /* 아래 */ }
    return null;
  }
}

/**
 * 한 번 돌기.
 * @returns {{ result: 'off'|'locked'|'no-change'|'committed'|'dry-run'|'error', closed?: object[], commit?: string, error?: string, tries?: number }}
 */
export function runOnce(o) {
  const home = o.home ?? homedir();
  const stateDir = o.stateDir ?? join(home, '.hub-runner/ledger-sync');
  const workDir = o.workDir ?? join(stateDir, 'relay');
  const remote = o.remote ?? `https://github.com/${OWNER}/curiocity-relay.git`;
  const channelDir = o.channelDir ?? join(stateDir, 'channel');
  const channelRemote = o.channelRemote ?? `https://github.com/${OWNER}/curiocity-sim-channel.git`;
  const now = o.now ?? (() => new Date());
  const log = o.log ?? ((s) => console.log(`[${new Date().toISOString()}] ${s}`));
  mkdirSync(stateDir, { recursive: true });
  const sha = scriptSha();
  const finish = (r) => { try { writeFileSync(join(stateDir, 'last.json'), `${JSON.stringify({ at: now().toISOString(), script: fileURLToPath(import.meta.url), script_sha: sha, ...r }, null, 2)}\n`); } catch { /* 상태 파일은 덤 */ } return r; };

  if (existsSync(join(stateDir, 'OFF'))) { log('OFF — 아무것도 안 함 (켜려면 ds sync on)'); return finish({ result: 'off' }); }
  const lock = takeLock(stateDir);
  if (!lock) { log('다른 회차가 도는 중 — 이번은 건너뜀'); return { result: 'locked' }; }
  try {
    if (!existsSync(join(workDir, '.git'))) run('git', ['clone', '-q', remote, workDir], { timeout: 180_000 });
    for (let tries = 1; tries <= MAX_TRIES; tries += 1) {
      git(workDir, ['fetch', '-q', 'origin', 'main'], { timeout: 60_000 });
      git(workDir, ['checkout', '-q', '-B', 'main', 'origin/main']);
      git(workDir, ['reset', '-q', '--hard', 'origin/main']);
      const planPath = join(workDir, PLAN_REL);
      const raw = readFileSync(planPath, 'utf8');
      const before = JSON.parse(raw);
      const facts = realFacts({ workDir, ghBin: o.ghBin ?? 'gh', ensureChannel: () => ensureClone(channelDir, channelRemote) });
      const nowIso = now().toISOString();
      const { plan: synced, closed } = syncPlan(before, facts, { nowIso });
      const { plan: withH, health, alerts } = withHealth(synced, readClaimsDir(join(workDir, 'status/claims')));
      // 닫은 것이 없으면 plan.json 은 쓰지 않는다 — 경고(stale_min 포함)는 경고 파일에만(M0-1217-C nit 1)
      const after = closed.length ? withH : before;
      for (const c of closed) log(`${c.advanced ? '다음 단계' : '닫음'}: ${c.id} ${short(c.title, 50)} ← ${c.conds.join(' · ')}`);
      if (o.dryRun) return finish({ result: 'dry-run', closed });
      const alertsPath = join(workDir, ALERTS_REL);
      const oldAlerts = existsSync(alertsPath) ? readFileSync(alertsPath, 'utf8') : null;
      const planChanged = JSON.stringify(after) !== JSON.stringify(before);
      if (!planChanged && oldAlerts === alerts) { log(`변화 없음 · health ${health.ok ? 'ok' : `경고 ${health.mismatches.length}`}`); return finish({ result: 'no-change', closed: [] }); }
      if (planChanged) writeFileSync(planPath, `${JSON.stringify(after, null, indentOf(raw))}\n`);
      if (oldAlerts !== alerts) writeFileSync(alertsPath, alerts);
      git(workDir, ['add', PLAN_REL, ALERTS_REL]);
      const ids = closed.map((c) => c.id).filter(Boolean);
      const msg = `ledger-sync: ${closed.length ? `${closed.length}개 닫음 (${ids.join(' ')})` : '닫은 것 없음'} · health ${health.ok ? 'ok' : `경고 ${health.mismatches.length}`}`;
      git(workDir, ['-c', 'user.name=ledger-sync', '-c', 'user.email=ledger-sync@users.noreply.github.com', 'commit', '-q', '-m', msg]);
      const head = git(workDir, ['rev-parse', '--short', 'HEAD']).trim();
      if (o.push === false) { log(`커밋 ${head} (push 안 함) · ${msg}`); return finish({ result: 'committed', closed, commit: head, tries }); }
      try {
        o.beforePush?.(tries); // 시험용: push 직전에 누가 main 을 앞지르는 상황 흉내
        git(workDir, ['push', '-q', 'origin', 'HEAD:main'], { timeout: 60_000 });
        log(`push ${head} · ${msg}`);
        return finish({ result: 'committed', closed, commit: head, tries });
      } catch (e) {
        log(`push 실패(${tries}/${MAX_TRIES}) — 다시 받아 처음부터: ${short(e.stderr || e.message, 120)}`);
      }
    }
    return finish({ result: 'error', error: `push ${MAX_TRIES}번 실패` });
  } catch (e) {
    log(`실패: ${short(e.stderr || e.message, 200)}`);
    return finish({ result: 'error', error: short(e.stderr || e.message, 200) });
  } finally { rmSync(lock, { recursive: true, force: true }); }
}

// M2-1217-AI: 아는 옵션 표 — 여기 없는 말은 실행하지 않는다(--help 를 못 알아듣고 진짜 동기화를 돌린 사고 · H-1217-04)
export const USAGE = `사용법: node scripts/ledger-sync.mjs [--work-dir DIR] [--remote URL] [--state-dir DIR] [--channel-dir DIR] [--channel-remote URL]
                                    [--gh PATH] [--no-push] [--dry-run] [--help|-h]
  --dry-run : 닫힐 항목만 출력 (파일 · 커밋 · push 없음)
  --help    : 이 사용법만 출력 (아무것도 안 함)
  값은 띄어 쓴다: --remote URL (--remote=URL 꼴은 모르는 옵션으로 거절)
끄기 ds sync off · 켜기 ds sync on · 상태 ds sync status
종료코드: 0 정상 · 1 실패 · 2 모르는 옵션/값 빠짐 (아무것도 안 함)`;
const VALUE_OPTS = { '--work-dir': 'workDir', '--remote': 'remote', '--state-dir': 'stateDir', '--channel-dir': 'channelDir', '--channel-remote': 'channelRemote', '--gh': 'ghBin' };
const FLAG_OPTS = { '--no-push': 'noPush', '--dry-run': 'dryRun', '--help': 'help', '-h': 'help' };

/** argv → { opts } | { help: true } | { error } — 모르는 옵션 · 값 빠진 옵션 = error (실행 안 함). */
export function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (FLAG_OPTS[a]) { opts[FLAG_OPTS[a]] = true; continue; }
    if (VALUE_OPTS[a]) {
      const v = argv[i + 1];
      if (v === undefined || v.startsWith('-')) return { error: `${a} 에 값이 없음` };
      opts[VALUE_OPTS[a]] = v; i += 1; continue;
    }
    return { error: `모르는 옵션: ${a}` };
  }
  return opts.help ? { help: true } : { opts };
}

function main(argv) {
  const p = parseArgs(argv);
  if (p.help) { console.log(USAGE); return 0; }
  if (p.error) { console.error(`ledger-sync: ${p.error} — 아무것도 안 함`); console.error(USAGE); return 2; }
  const { noPush, dryRun, ghBin, ...rest } = p.opts;
  const r = runOnce({ ...rest, ghBin: ghBin ?? process.env.LEDGER_SYNC_GH, push: !noPush, dryRun: !!dryRun });
  return r.result === 'error' ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
