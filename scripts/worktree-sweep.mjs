#!/usr/bin/env node
// scripts/worktree-sweep.mjs — 끝난 일감 폴더(git worktree) 치우기 (M2-1219-EL)
//
//   node scripts/worktree-sweep.mjs            세기만: 치울 폴더 목록과 GB (아무것도 안 지움)
//   node scripts/worktree-sweep.mjs --apply    폴더마다 처음부터 다시 확인한 뒤 `git worktree remove` 로만 지움
//   node scripts/worktree-sweep.mjs --disk     디스크 여유가 15GB 아래면 허브 상태에 한 줄 (지우지 않음)
//   덧붙임: --root DIR(여러 번) · --kept(남긴 폴더도 한 줄씩) · --status-wt DIR
//          --keep-approved  승인 대본만 숨어 있는 폴더는 대본을 ~/.hub-runner/kept-approved/<폴더 이름>/ 에 담고 해시로 확인한 뒤 치운다
//                           (--apply 가 없으면 담지도 않고 세기만)
//          --report         결과 한 줄을 허브 상태(worktree-sweep.json)에도 쓴다. 디스크 알림과 같은 길
// 하루에 100개까지만 지우고, 지우기 직전에 폴더 · 커밋 · 가지를 ~/.hub-runner/worktree-sweep-removed.ndjson 에 적는다(되살리기용)
//
// 원칙: 확인하지 못한 것은 "남긴다". 규칙 · 켜는 법 · 끄는 법 = docs/worktree-sweep.md
// 종료코드: 0 정상 · 1 인자 오류 · 2 확인하지 못한 리포나 지우지 못한 폴더가 있음
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, realpathSync, statfsSync, writeFileSync } from 'node:fs';
import { lstat, mkdir, readFile, readdir, readlink, realpath, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve, sep } from 'node:path';

const HOUR = 3600_000;
export const IDLE_MS = 48 * HOUR;
export const DONE_IDLE_MS = 2 * HOUR;               // 끝난 폴더만. 무엇이 끝난 것인지는 judge() 의 done (M2-1219-HM · Kyu 승인 2026-12-28)
export const LOW_GB = 15;
export const MAX_PER_DAY = 100;
const LINKS_MAX_AGE_MS = 5 * 60_000;                  // 지우는 동안 바로가기 목록이 이보다 낡으면 다시 훑는다
const JOB_NAME = /^[A-Z]\d-\d{4}-[A-Z]+/;             // 일감 이름 폴더만. hub-m2 같은 상주 폴더는 후보가 아니다
// 도구가 다시 만드는 것(부품 · 구운 화면 · husky 가 까는 실행 파일). 이 밖의 숨은 파일은 하나라도 있으면 남긴다
const REBUILT = /(^|\/)(node_modules|\.next|\.medusa|\.husky\/_)\/?$/;
const APPROVED = /^sim\/verify\/approved\/[^/]+\.spec\.mjs$/; // 설계심 승인 대본. 다시 못 만들 수 있다
const IN_PROGRESS = ['rebase-merge', 'rebase-apply', 'MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'BISECT_LOG'];
const PR_LIMIT = 1000;
const CLOSED_LIMIT = 3000;

const run = (cmd, args, { input, ...opts } = {}) => new Promise((ok, no) => {
  const p = execFile(cmd, args, { maxBuffer: 512 * 1024 * 1024, timeout: 120_000, ...opts },
    (e, out, err) => (e ? no(Object.assign(e, { out, err })) : ok(out)));
  p.stdin.on('error', () => {});
  p.stdin.end(input ?? '');
});
// GIT_OPTIONAL_LOCKS=0: 보기만 해도 index 를 고쳐 쓰는 것을 막는다
const git = (cwd, args, opts) => run('git', ['-C', cwd, ...args], { ...opts, env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' } });
const line1 = (e) => String(e.err || e.message).trim().split('\n').pop().slice(0, 160);
const lines = (s) => s.split('\n').filter(Boolean);
const inside = (p, dir) => p === dir || p.startsWith(dir + sep);

async function each(items, n, fn) {
  const it = items[Symbol.iterator]();
  await Promise.all(Array.from({ length: n }, async () => { for (const x of it) await fn(x); }));
}

/** 이 리포가 지금 가지고 있는 커밋만 남긴다. */
const have = async (repo, shas) => lines(await git(repo, ['cat-file', '--batch-check'], { input: shas.join('\n') + '\n' }))
  .filter((l) => / commit \d+$/.test(l)).map((l) => l.split(' ')[0]);

// ── 사실 모으기 ─────────────────────────────────────────────────────────────
async function findRepos(roots) {
  const out = [];
  for (const root of roots) {
    const kids = existsSync(root) ? (await readdir(root)).map((n) => join(root, n)) : [];
    for (const d of [root, ...kids]) {
      const st = await lstat(join(d, '.git')).catch(() => null);
      if (st?.isDirectory()) out.push(realpathSync(d));
    }
  }
  return [...new Set(out)];
}

async function listWorktrees(repo) {
  const out = await git(repo, ['worktree', 'list', '--porcelain', '-z']);
  // 첫 항목 = 본체. 본체는 절대 후보가 아니다
  return out.split('\0\0').filter(Boolean).slice(1).map((block) => {
    const get = (k) => block.split('\0').find((l) => l === k || l.startsWith(k + ' '))?.slice(k.length + 1);
    return { repo, listed: get('worktree'), head: get('HEAD'), branch: get('branch')?.replace('refs/heads/', '') ?? null, locked: get('locked') !== undefined };
  }).filter((w) => existsSync(w.listed)).map((w) => ({ ...w, path: realpathSync(w.listed) }));
}

/** GitHub 에 지금 있는 커밋(가지 · PR)과 열린 PR. 못 물어보면 던진다 → 그 리포는 전부 남긴다.
 *  known = 이번에 이미 받은 끝난 PR 목록. 크고, 다시 열린 PR 은 열린 PR 목록이 가려 주므로 한 번만 받는다. */
async function githubFacts(repo, known) {
  const slug = (await git(repo, ['remote', 'get-url', 'origin'])).trim().match(/([^/:]+\/[^/]+?)(?:\.git)?\/?$/)?.[1];
  if (!slug) throw new Error('origin 주소를 못 읽음');
  const prList = (state, limit, fields) => run('gh', ['pr', 'list', '-R', slug, '--state', state, '--limit', String(limit), '--json', fields], { cwd: repo }).then(JSON.parse);
  let closedError = null;
  const [refs, prs, closed] = await Promise.all([
    git(repo, ['ls-remote', 'origin', 'refs/heads/*', 'refs/pull/*/head']),
    prList('open', PR_LIMIT, 'number,headRefName,headRefOid'),
    // 끝난 PR(머지 포함). 못 물어보면 빈 목록 → 끝난 폴더가 없는 것으로 보고 원래대로 이틀을 기다린다
    known ?? prList('closed', CLOSED_LIMIT, 'state,headRefOid').catch((e) => { closedError = line1(e); return []; }),
  ]);
  if (prs.length >= PR_LIMIT) throw new Error('열린 PR 이 너무 많아 다 못 봄');
  const byRef = new Map(lines(refs).map((l) => l.split('\t').reverse()));
  if (!byRef.size) throw new Error('GitHub 가지 목록이 비어 있음');
  const remote = await have(repo, [...new Set(byRef.values())]);
  const main = byRef.get('refs/heads/main') ?? byRef.get('refs/heads/master');
  const open = await have(repo, prs.map((p) => p.headRefOid).concat(main ?? []));
  const openOnly = open.filter((s) => s !== main);
  const openCommits = new Set(openOnly.length
    ? lines(await git(repo, ['rev-list', '--stdin'], { input: [...openOnly, ...(open.includes(main) ? [`^${main}`] : [])].join('\n') + '\n' })) : []);
  return { remote, prs, openCommits, closed, closedError };
}

/** 돌고 있는 프로세스가 붙잡은 경로 전부. 못 읽으면 null → 전부 남긴다. */
async function processFacts() {
  const open = await run('lsof', ['-w', '-Fpn']).catch((e) => (e.code === 1 ? e.out : '')); // 일부만 못 읽어도 1 로 끝난다. 그 밖(신호 · 시간 초과)은 중간에 끊긴 것
  const args = await run('ps', ['-axww', '-o', 'command=']).catch(() => '');
  if (!open.includes(`p${process.pid}\n`) || !args) return null;            // 자기 자신도 안 보이면 못 읽은 것
  return { files: [...new Set(lines(open).filter((l) => l.startsWith('n/')).map((l) => l.slice(1)))], args };
}

/** 바로가기(symlink)가 가리키는 곳 전부: [{from, to}]. 읽지 못한 폴더가 있으면 unread 에 남긴다. */
async function linkFacts(roots) {
  // 큰 뿌리는 한 층 아래로, 일감 폴더를 모아 둔 자리(리포가 아닌 폴더)는 두 층 아래로 나눠 훑는다.
  // 한 덩어리가 크면 기계가 바쁠 때 시간 초과로 끊겨 모든 폴더가 남는다 (2026-12-28 에 40개가 그랬다)
  const jobs = [];
  const below = async (d) => (await readdir(d, { withFileTypes: true })).filter((e) => e.name !== '.git');
  for (const r of roots) {
    const kids = await below(r);
    if (basename(r) === 'node_modules' || kids.length < 2) { jobs.push([r]); continue; }
    const parts = [];
    for (const e of kids) {
      const d = join(r, e.name);
      const split = e.isDirectory() && e.name !== 'node_modules' && !existsSync(join(d, '.git'));
      const deeper = split ? await below(d).catch(() => null) : null; // 못 읽으면 폴더째 넘긴다 → find 가 못 읽었다고 알린다
      if (deeper) parts.push(...deeper.map((x) => join(d, x.name))); else parts.push(d);
    }
    for (let i = 0; i < parts.length; i += 10) jobs.push(parts.slice(i, i + 10));
  }
  const found = new Set(); const unread = [];
  await each(jobs, 4, async (dirs) => {
    // 부품 폴더(node_modules)는 맨 위와 @이름 한 층만 본다
    const args = [...dirs, '-type', 'l', '-print0', '-o', '-name', '.git', '-prune', '-o', '-path', '*/node_modules/*', '!', '-name', '@*', '-prune'];
    const out = await run('find', args).catch((e) => {
      const bad = lines(e.err ?? '').filter((l) => !l.endsWith('No such file or directory')); // 훑는 사이 사라진 것은 괜찮다. 끊긴 것(신호 · 시간 초과)은 아니다
      if (bad.length || !e.err || e.code !== 1) unread.push(bad[0] ?? line1(e));
      return e.out ?? '';
    });
    for (const p of out.split('\0')) if (p) found.add(p);
  });
  const links = [];
  await each(found, 16, async (p) => {
    const to = await readlink(p).catch(() => null);
    if (to === null) return;
    links.push({ from: p, to: resolve(dirname(p), to) });
    const real = await realpath(p).catch(() => null);
    if (real) links.push({ from: p, to: real });
  });
  return { links, unread, at: Date.now() };
}

/** 자동 실행 파일(plist) 글자 전부. 하나라도 못 읽으면 null → 전부 남긴다. */
async function launchdText() {
  const dir = join(homedir(), 'Library', 'LaunchAgents');
  try {
    const names = (await readdir(dir).catch((e) => { if (e.code === 'ENOENT') return []; throw e; })).filter((n) => n.endsWith('.plist'));
    return (await Promise.all(names.map((n) => readFile(join(dir, n), 'utf8')))).join('\n').replaceAll('$HOME', homedir());
  } catch { return null; }
}

/** ms 안에 고친 파일이 하나라도 있나. 부품 폴더 속은 안 본다. 못 읽는 곳이 있으면 던진다 → 남긴다. */
const touched = async (dir, ms) => (await run('find', [dir, '-mmin', `-${ms / 60_000 + 1}`, '-print', '-quit', '-o', '-name', 'node_modules', '-prune'])) !== '';
const sizeOf = async (dir) => parseInt(await run('du', ['-sk', '-I', 'node_modules', dir]), 10) * 1024;

const mentions = (text, dir) => {
  for (let i = text.indexOf(dir); i >= 0; i = text.indexOf(dir, i + 1)) if (!/[\w.-]/.test(text[i + dir.length] ?? '')) return true;
  return false;
};

/** 다른 곳의 바로가기가 이 폴더 안을 가리키면 그 까닭. 바로가기를 다 못 봤으면 그것도 까닭이다. */
function lentBy(wt, { links, unread }) {
  const lent = links.find((l) => [wt.path, wt.listed].some((d) => inside(l.to, d) && !inside(l.from, d)));
  if (lent) return `빌려주는 폴더 (${lent.from})`;
  return unread.length ? `바로가기를 다 못 봄 (${unread[0]})` : null;
}

/** 이 폴더의 HEAD 기록에만 있는 커밋(가지 없이 만든 것). 폴더를 지우면 찾을 길이 없어진다. 로컬 가지와 그 기록은 남으므로 뺀다. */
async function loneCommit(repo, gitDir, remote) {
  const shas = (text) => lines(text).flatMap((l) => l.split(' ', 2)).filter((x) => !/^0+$/.test(x));
  const logDir = join(resolve(repo, (await git(repo, ['rev-parse', '--git-common-dir'])).trim()), 'logs', 'refs', 'heads');
  const logs = (await readdir(logDir, { recursive: true, withFileTypes: true })).filter((e) => e.isFile());
  const branchLogs = await Promise.all(logs.map((e) => readFile(join(e.parentPath, e.name), 'utf8')));
  const mine = shas(await readFile(join(gitDir, 'logs', 'HEAD'), 'utf8'));
  const refs = lines(await git(repo, ['for-each-ref', '--format=%(objectname)', 'refs/heads', 'refs/tags']));
  const safe = await have(repo, [...new Set([...refs, ...shas(branchLogs.join('\n'))])]);
  const input = [...new Set(mine), ...[...remote, ...safe].map((x) => `^${x}`)].join('\n') + '\n';
  return (await git(repo, ['rev-list', '--max-count=1', '--stdin'], { input })).trim();
}

/** git 이 보는 고친 · 새 · 숨은 파일 전부 */
const statusOf = async (path) => (await git(path, ['status', '--porcelain=v1', '-z', '--no-renames', '--untracked-files=normal', '--ignored=traditional', '--ignore-submodules=none'])).split('\0').filter(Boolean);
const approvedIn = (st) => st.filter((l) => l.startsWith('!! ') && APPROVED.test(l.slice(3))).map((l) => l.slice(3));

// ── 승인 대본 보관 (--keep-approved) ────────────────────────────────────────
const sha256 = async (file) => {
  if (!(await lstat(file)).isFile()) throw new Error(`보통 파일이 아님: ${file}`); // 바로가기를 따라가면 원본을 원본과 견주게 된다
  return createHash('sha256').update(await readFile(file)).digest('hex');
};
const orNull = (e) => { if (e.code === 'ENOENT') return null; throw e; };

/** 보관 자리에 같은 내용이 있나: 'same' · 'missing' · 'differs' */
async function keptState(src, dest) {
  const [a, b] = [await sha256(src), await sha256(dest).catch(orNull)];
  return b === null ? 'missing' : a === b ? 'same' : 'differs';
}

/** 없는 것만 담는다. 이미 있는 것은 내용이 달라도 덮어쓰지 않는다(그 폴더는 판정에서 남는다). */
async function keepApproved(path, dir, worktrees) {
  const files = approvedIn(await statusOf(path));
  if (!files.length) return;
  await mkdir(dir, { recursive: true });
  const real = await realpath(dir);
  if (worktrees.some((w) => inside(real, w.path))) throw new Error('보관 자리가 작업 폴더 안에 있음');
  for (const f of files) {
    const [src, dest] = [join(path, f), join(dir, basename(f))];
    if (await keptState(src, dest) === 'missing') await writeFile(dest, await readFile(src), { flag: 'wx', flush: true });
  }
}

// ── 판정 ────────────────────────────────────────────────────────────────────
/** 남길 까닭 하나를 돌려준다. 까닭이 없으면 {}. 던지면 부르는 쪽이 "확인 못 함" 으로 남긴다. */
async function judge(wt, f) {
  const { path, repo } = wt;
  const paths = [...new Set([path, wt.listed])];
  if (!JOB_NAME.test(basename(path))) return { why: '일감 폴더가 아님' };
  if (wt.locked) return { why: '잠가 둔 폴더' };
  if (!f.gh) return { why: 'GitHub 에 못 물어봄' };
  if (!f.procs) return { why: '쓰는 프로세스를 못 읽음' };
  if (f.launchd === null) return { why: '자동 실행 목록을 못 읽음' };

  const pr = f.gh.prs.find((p) => p.headRefName === wt.branch || p.headRefName.includes(basename(path)) || p.headRefOid === wt.head);
  if (pr) return { why: `열린 PR #${pr.number}` };
  // "끝난 폴더" = 일감 기록이 done 이고, 지금 커밋을 마지막 커밋으로 가진 PR 이 머지됐거나, 닫혔어도 열린 묶음 PR 에 들어 있다.
  // 이름만 같고 커밋이 더 있으면 아니다. 기록을 못 읽어도 아니다(허브의 작업 자리는 상주 폴더라 lsof 로는 도는 일감을 다 못 본다)
  const claim = f.claimsDir ? await readFile(join(f.claimsDir, `${basename(path)}.json`), 'utf8').then((s) => JSON.parse(s).state).catch(() => null) : null;
  const done = claim === 'done' && f.gh.closed.some((p) => p.headRefOid === wt.head && (p.state === 'MERGED' || f.gh.openCommits.has(wt.head)));
  // 끝난 폴더면, 그 커밋을 담은 묶음 PR 이 아직 열려 있어도 이 폴더는 끝난 것이다
  if (!done && f.gh.openCommits.has(wt.head)) return { why: '열린 PR 의 커밋' };

  if (paths.some((d) => f.procs.files.some((p) => inside(p, d)) || mentions(f.procs.args, d))) return { why: '쓰는 프로세스 있음' };
  if (paths.some((d) => mentions(f.launchd, d))) return { why: '자동 실행이 이 폴더를 씀' };

  if (f.worktrees.some((w) => w.path !== path && inside(w.path, path))) return { why: '안에 다른 작업 폴더가 있음' };
  const lent = f.links && lentBy(wt, f.links);
  if (lent) return { why: lent };

  const gitDir = (await git(path, ['rev-parse', '--absolute-git-dir'])).trim();
  if (IN_PROGRESS.some((n) => existsSync(join(gitDir, n)))) return { why: '합치거나 옮기다 만 상태' };
  const head = (await git(path, ['rev-parse', 'HEAD'])).trim();
  const missing = await git(repo, ['rev-list', '--max-count=1', '--stdin'], { input: [head, ...f.gh.remote.map((s) => `^${s}`)].join('\n') + '\n' });
  if (head !== wt.head) return { why: '방금 커밋이 바뀜' };
  if (missing.trim()) return { why: 'GitHub 에서 못 찾은 커밋' };

  if (await loneCommit(repo, gitDir, f.gh.remote)) return { why: '가지 없는 커밋 있음' };

  // status 가 못 보게 표시해 둔 파일(assume-unchanged · skip-worktree)도 고친 것일 수 있다
  if (/^(?:[a-z]|S) /m.test(await git(path, ['ls-files', '-v']))) return { why: 'git 이 안 보게 표시한 파일' };
  const logs = await lstat(join(gitDir, 'logs', 'HEAD')).catch(() => null);
  const idle = done ? DONE_IDLE_MS : IDLE_MS;
  if (Date.now() - (logs?.mtimeMs ?? 0) < idle || await touched(path, idle)) return { why: done ? '두 시간 안에 씀' : '이틀 안에 씀' };

  // 맨 마지막에 본다 — 지우기와의 틈이 가장 짧게
  const st = await statusOf(path);
  if (st.some((l) => !/^(\?\?|!!) /.test(l))) return { why: '고친 파일 있음' };
  if (st.some((l) => l.startsWith('??'))) return { why: '안 올린 파일 있음' };
  const approved = f.keepRoot ? approvedIn(st) : [];
  const hidden = st.find((l) => !REBUILT.test(l.slice(3)) && !approved.includes(l.slice(3)));
  if (hidden) return { why: `숨은 파일 있음 (${hidden.slice(3)})` };
  for (const file of approved) {
    const state = await keptState(join(path, file), join(f.keepRoot, basename(path), basename(file)));
    if (state === 'differs') return { why: `보관 자리에 다른 내용이 있음 (${file})` };
    if (state === 'missing' && f.mustBeKept) return { why: `승인 대본이 보관되지 않음 (${file})` };
  }
  return { approved: approved.length };
}

const safeJudge = (wt, f) => judge(wt, f).catch((e) => ({ why: `확인 못 함: ${line1(e)}` }));

/**
 * 기본 = 세기만. apply 일 때만 지운다.
 * keepRoot = 승인 대본을 담을 자리(없으면 대본이 있는 폴더는 남긴다). 담는 것도 apply 일 때만.
 * claimsDir = 일감 기록(<폴더 이름>.json) 자리. 없으면 끝난 폴더가 없는 것으로 보고 모두 이틀을 기다린다.
 * max = 이번에 지울 수 있는 수. 넘는 것은 left 로 돌려준다(다음 날 다시 고른다).
 * record = 지우기 직전에 한 줄 적는 함수. 못 적으면 그 폴더는 남긴다.
 * hooks.beforeRecheck / afterKeep / beforeRemove = 시험이 그 틈에 파일을 만들어 보는 자리.
 */
export async function sweep({ roots, linkRoots = [], apply = false, keepRoot = null, claimsDir = null, max = MAX_PER_DAY, record = () => {}, hooks = {}, log = () => {} }) {
  const repos = await findRepos(roots);
  const problems = [];
  const ghFor = new Map(); const worktrees = [];
  await each(repos, 4, async (repo) => {
    worktrees.push(...await listWorktrees(repo));
    const gh = await githubFacts(repo).catch((e) => { problems.push(`${repo}: ${line1(e)}`); return null; });
    if (gh?.closedError) problems.push(`${repo}: 끝난 PR 목록을 못 받음 → 모두 이틀을 기다림 (${gh.closedError})`);
    ghFor.set(repo, gh);
  });
  worktrees.sort((a, b) => a.path.localeCompare(b.path));
  const real = [...roots, ...linkRoots].filter(existsSync).map((d) => realpathSync(d));
  const scanRoots = [...new Set([...real, ...worktrees.map((w) => w.path).filter((p) => !real.some((r) => inside(p, r)))])];
  const [procs, launchd] = await Promise.all([processFacts(), launchdText()]);
  const facts = { procs, launchd, worktrees, keepRoot, claimsDir };

  const passed = []; const kept = [];
  await each(worktrees, 6, async (wt) => {
    const r = await safeJudge(wt, { ...facts, gh: ghFor.get(wt.repo) });
    (r.why ? kept : passed).push({ ...wt, ...r });
  });
  // 바로가기 훑기가 가장 오래 걸린다 → 나머지를 다 통과한 폴더가 있을 때만
  const links = passed.length ? await linkFacts(scanRoots) : null;
  const picked = [];
  await each(passed, 4, async (wt) => {
    const why = lentBy(wt, links);
    if (why) kept.push({ ...wt, why });
    else picked.push({ ...wt, bytes: await sizeOf(wt.path).catch(() => 0) });
  });
  for (const l of [picked, kept]) l.sort((a, b) => a.path.localeCompare(b.path));
  const removed = [];
  if (!apply) return { picked, kept, removed, problems, left: [] };

  let freshLinks = links; let left = [];
  for (const [i, p] of picked.entries()) {
    if (removed.length >= max) { left = picked.slice(i); break; }
    await hooks.beforeRecheck?.(p.path);
    // 처음 판정은 믿지 않는다: 모든 사실을 새로 모아 한 번 더 판정한다
    let r;
    try {
      // 대본은 다시 판정하기 전에 담는다: 담은 뒤에 바뀌거나 새로 생긴 대본은 판정의 해시 비교에서 걸린다
      if (keepRoot && p.approved) { await keepApproved(p.path, join(keepRoot, basename(p.path)), worktrees); await hooks.afterKeep?.(p.path); }
      if (Date.now() - freshLinks.at > LINKS_MAX_AGE_MS || hooks.beforeRecheck) freshLinks = await linkFacts(scanRoots.filter(existsSync));
      const [gh, nowProcs, nowLaunchd, list] = await Promise.all([githubFacts(p.repo, ghFor.get(p.repo).closed), processFacts(), launchdText(), listWorktrees(p.repo)]);
      const now = list.find((w) => w.path === p.path);
      r = now ? await judge(now, { gh, procs: nowProcs, launchd: nowLaunchd, links: freshLinks, keepRoot, claimsDir, mustBeKept: true, worktrees: [...worktrees.filter((w) => w.repo !== p.repo), ...list] }) : { why: '목록에서 사라짐' };
    } catch (e) { r = { why: `확인 못 함: ${line1(e)}` }; }
    if (r.why) { kept.push({ ...p, why: `지우기 직전에 바뀜: ${r.why}` }); log(`남김 ${p.path} · ${r.why}`); continue; }
    const entry = { path: p.path, repo: p.repo, head: p.head, branch: p.branch, approved: p.approved };
    try { record({ state: 'removing', ...entry }); }
    catch (e) { kept.push({ ...p, why: `지운 목록에 못 적음: ${line1(e)}` }); problems.push(`${p.path}: 지운 목록에 못 적음`); continue; }
    await hooks.beforeRemove?.(p.path);
    try {
      await git(p.repo, ['worktree', 'remove', p.path], { timeout: 600_000 });
      removed.push(p); log(`지움 ${p.path}`);
    } catch (e) { kept.push({ ...p, why: `git 이 거절: ${line1(e)}` }); problems.push(`${p.path}: ${line1(e)}`);
      try { record({ state: 'kept', ...entry }); } catch { /* 앞 줄만 남으면 하루 수에 하나 더 셀 뿐이다 */ }
    }
  }
  return { picked, kept, removed, problems, left };
}

// ── 지운 목록 ───────────────────────────────────────────────────────────────
const dayOf = (d) => d.toLocaleDateString('sv-SE');          // 이 기계 시계의 날짜 YYYY-MM-DD

/** 되살릴 때 볼 목록. 한 줄에 폴더 하나. removing = 지우기 직전 · kept = git 이 거절해 남음. */
export function removedLog(file, now = () => new Date()) {
  return {
    record: (e) => { const d = now(); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, JSON.stringify({ day: dayOf(d), at: d.toISOString(), ...e }) + '\n', { flag: 'a', flush: true }); },
    /** 오늘 지운 수. 목록이 있는데 못 읽으면 던진다 → 아무것도 안 지운다. */
    async today() {
      const mine = lines(await readFile(file, 'utf8').catch(orNull) ?? '').filter((l) => l.includes(`"day":"${dayOf(now())}"`));
      return mine.filter((l) => l.includes('"state":"removing"')).length - mine.filter((l) => l.includes('"state":"kept"')).length;
    },
  };
}

// ── 디스크 여유 ─────────────────────────────────────────────────────────────
export function freeGb(dir = homedir()) { const s = statfsSync(dir); return (s.bavail * s.bsize) / 1e9; }

/**
 * 허브 상태 폴더에 한 줄 파일을 쓰고 git add 까지만 한다. 올리는 것은 러너의 다음 상태 보고(같은 커밋에 실린다)
 * — 여기서 따로 push 하면 러너의 push 와 부딪힌다. 공개 저장소에 실리므로 폴더 경로는 넣지 않는다.
 */
async function putStatus(statusWt, name, data) {
  if (!existsSync(join(statusWt, '.git'))) throw new Error(`허브 상태 폴더 없음: ${statusWt}`);
  writeFileSync(join(statusWt, name), JSON.stringify(data) + '\n');
  for (let i = 0; ; i++) {
    try { await git(statusWt, ['add', '--', name]); break; }
    catch (e) { if (i >= 4) throw e; await new Promise((r) => setTimeout(r, 1000)); } // 러너가 같은 순간에 쓰는 중
  }
}

/**
 * 15GB 아래면 disk-low.json 한 줄을 쓴다. 여유가 돌아오면 low:false 로 한 번 고쳐 쓴다.
 */
export async function noteDisk({ statusWt, free = freeGb(), now = new Date() }) {
  const file = join(statusWt, 'disk-low.json');
  const low = free < LOW_GB;
  if (!low) {
    const before = await readFile(file, 'utf8').then(JSON.parse).catch(() => null);
    if (!before?.low) return 'ok';
  }
  const gb = Math.round(free * 10) / 10;
  const msg = low ? `Air 디스크 여유 ${gb}GB (${LOW_GB}GB 아래) — 끝난 폴더를 치울 때` : `Air 디스크 여유 돌아옴 ${gb}GB`;
  await putStatus(statusWt, 'disk-low.json', { at: now.toISOString(), low, free_gb: gb, msg });
  return low ? 'low' : 'recovered';
}

// ── CLI ─────────────────────────────────────────────────────────────────────
export async function main(argv) {
  const opt = { roots: [], apply: false, kept: false, keepApproved: false, disk: false, report: false, statusWt: join(homedir(), '.hub-runner', 'status-wt') };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]; const val = () => argv[++i];
    if (a === '--apply') opt.apply = true;
    else if (a === '--kept') opt.kept = true;
    else if (a === '--keep-approved') opt.keepApproved = true;
    else if (a === '--disk') opt.disk = true;
    else if (a === '--report') opt.report = true;
    else if (a === '--root' && argv[i + 1]) opt.roots.push(resolve(val()));
    else if (a === '--status-wt' && argv[i + 1]) opt.statusWt = resolve(val());
    else { console.error(`모르는 인자: ${a}\n사용: worktree-sweep.mjs [--apply] [--keep-approved] [--kept] [--report] [--root DIR]... | --disk [--status-wt DIR]`); return 1; }
  }
  if (opt.disk && opt.apply) { console.error('--disk 와 --apply 는 같이 못 씀'); return 1; }
  const stamp = new Date().toISOString();
  if (opt.disk) { console.log(`[${stamp}] 디스크 여유 ${freeGb().toFixed(1)}GB · ${await noteDisk({ statusWt: opt.statusWt })}`); return 0; }

  if (!opt.report) return sweepAndPrint(opt, stamp);
  try { return await sweepAndPrint(opt, stamp); }
  catch (e) { // 도중에 멈춰도 오케에게 한 줄은 간다. 자세한 까닭은 이 기계의 기록에만
    await putStatus(opt.statusWt, 'worktree-sweep.json', { at: stamp, ok: false, msg: '끝난 폴더 치우기가 도중에 멈춤 — Air 의 ~/.hub-runner/worktree-sweep.log 확인' }).catch((e2) => console.log(`못 함: ${line1(e2)}`));
    throw e;
  }
}

async function sweepAndPrint(opt, stamp) {
  const own = opt.roots.length > 0;
  const roots = own ? opt.roots : ['projects', 'curiocity-live'].map((n) => join(homedir(), n));
  const before = freeGb();
  const list = removedLog(join(homedir(), '.hub-runner', 'worktree-sweep-removed.ndjson'));
  const max = opt.apply ? Math.max(0, MAX_PER_DAY - await list.today()) : MAX_PER_DAY;
  const r = await sweep({ max, record: list.record, roots, linkRoots: own ? [] : [join(homedir(), '.hub-runner')], apply: opt.apply, claimsDir: join(homedir(), 'projects', 'curiocity-relay', 'status', 'claims'), keepRoot: opt.keepApproved ? join(homedir(), '.hub-runner', 'kept-approved') : null, log: console.log });
  const gb = (l) => (l.reduce((s, x) => s + x.bytes, 0) / 1e9).toFixed(1);
  if (!opt.apply) for (const p of r.picked) console.log(`치울 수 있음 ${(p.bytes / 1e6).toFixed(0).padStart(5)}MB ${p.path}${p.approved ? ` · 승인 대본 ${p.approved}개를 먼저 담음` : ''}`);
  if (opt.kept) for (const k of r.kept) console.log(`남김 ${k.path} · ${k.why}`);
  const why = {};
  for (const k of r.kept) { const w = k.why.replace(/ \(.*| #\d+|: .*/g, ''); why[w] = (why[w] ?? 0) + 1; }
  const whyLine = `남긴 까닭: ${Object.entries(why).sort((a, b) => b[1] - a[1]).map(([w, n]) => `${w} ${n}`).join(' · ') || '없음'}`;
  console.log(whyLine);
  const withApproved = (opt.apply ? r.removed : r.picked).filter((p) => p.approved);
  if (opt.keepApproved) console.log(`그 가운데 승인 대본을 담는 폴더 ${withApproved.length}개 · 어림 ${gb(withApproved)}GB · 대본 ${withApproved.reduce((n, p) => n + p.approved, 0)}개`);
  for (const p of r.problems) console.log(`못 함: ${p}`);
  const free = freeGb();
  const later = r.left.length ? ` · 하루 ${MAX_PER_DAY}개까지라 다음 날로 ${r.left.length}개` : '';
  const done = `지움 ${r.removed.length}개 · 어림 ${gb(r.removed)}GB${later} · 남김 ${r.kept.length}개 · 디스크 여유 ${before.toFixed(1)} → ${free.toFixed(1)}GB`;
  const counted = `세기만 함 · 치울 수 있는 폴더 ${r.picked.length}개 · 어림 ${gb(r.picked)}GB(부품 폴더 빼고) · 남김 ${r.kept.length}개 · 지운 것 0`;
  console.log(`[${stamp}] ${opt.apply ? done : counted}`);
  if (opt.report) {
    const failed = r.problems.length ? ` · 못 한 것 ${r.problems.length}` : '';
    await putStatus(opt.statusWt, 'worktree-sweep.json', { at: stamp, ok: !failed, removed: r.removed.length, left: r.left.length, kept: r.kept.length, free_gb: Math.round(free * 10) / 10, msg: `끝난 폴더 ${opt.apply ? done : counted}${failed} · ${whyLine}` });
  }
  return r.problems.length ? 2 : 0;
}

if (process.argv[1] && import.meta.filename === realpathSync(process.argv[1])) process.exit(await main(process.argv.slice(2)));
