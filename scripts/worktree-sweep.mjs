#!/usr/bin/env node
// scripts/worktree-sweep.mjs — 끝난 일감 폴더(git worktree) 치우기 (M2-1219-EL)
//
//   node scripts/worktree-sweep.mjs            세기만: 치울 폴더 목록과 GB (아무것도 안 지움)
//   node scripts/worktree-sweep.mjs --apply    폴더마다 처음부터 다시 확인한 뒤 `git worktree remove` 로만 지움
//   node scripts/worktree-sweep.mjs --disk     디스크 여유가 15GB 아래면 허브 상태에 한 줄 (지우지 않음)
//   덧붙임: --root DIR(여러 번) · --kept(남긴 폴더도 한 줄씩) · --status-wt DIR
//
// 원칙: 확인하지 못한 것은 "남긴다". 규칙 · 켜는 법 · 끄는 법 = docs/worktree-sweep.md
// 종료코드: 0 정상 · 1 인자 오류 · 2 확인하지 못한 리포나 지우지 못한 폴더가 있음
import { execFile } from 'node:child_process';
import { existsSync, realpathSync, statfsSync, writeFileSync } from 'node:fs';
import { lstat, readFile, readdir, readlink, realpath } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve, sep } from 'node:path';

const HOUR = 3600_000;
export const IDLE_MS = 48 * HOUR;
export const LOW_GB = 15;
const LINKS_MAX_AGE_MS = 5 * 60_000;                  // 지우는 동안 바로가기 목록이 이보다 낡으면 다시 훑는다
const JOB_NAME = /^[A-Z]\d-\d{4}-[A-Z]+/;             // 일감 이름 폴더만. hub-m2 같은 상주 폴더는 후보가 아니다
// 도구가 다시 만드는 것(부품 · 구운 화면 · husky 가 까는 실행 파일). 이 밖의 숨은 파일은 하나라도 있으면 남긴다
const REBUILT = /(^|\/)(node_modules|\.next|\.medusa|\.husky\/_)\/?$/;
const IN_PROGRESS = ['rebase-merge', 'rebase-apply', 'MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'BISECT_LOG'];
const PR_LIMIT = 1000;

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

/** GitHub 에 지금 있는 커밋(가지 · PR)과 열린 PR. 못 물어보면 던진다 → 그 리포는 전부 남긴다. */
async function githubFacts(repo) {
  const slug = (await git(repo, ['remote', 'get-url', 'origin'])).trim().match(/([^/:]+\/[^/]+?)(?:\.git)?\/?$/)?.[1];
  if (!slug) throw new Error('origin 주소를 못 읽음');
  const [refs, prs] = await Promise.all([
    git(repo, ['ls-remote', 'origin', 'refs/heads/*', 'refs/pull/*/head']),
    run('gh', ['pr', 'list', '-R', slug, '--state', 'open', '--limit', String(PR_LIMIT), '--json', 'number,headRefName,headRefOid'], { cwd: repo }).then(JSON.parse),
  ]);
  if (prs.length >= PR_LIMIT) throw new Error('열린 PR 이 너무 많아 다 못 봄');
  const byRef = new Map(lines(refs).map((l) => l.split('\t').reverse()));
  if (!byRef.size) throw new Error('GitHub 가지 목록이 비어 있음');
  const have = async (shas) => lines(await git(repo, ['cat-file', '--batch-check'], { input: shas.join('\n') + '\n' }))
    .filter((l) => / commit \d+$/.test(l)).map((l) => l.split(' ')[0]);
  const remote = await have([...new Set(byRef.values())]);
  const main = byRef.get('refs/heads/main') ?? byRef.get('refs/heads/master');
  const open = await have(prs.map((p) => p.headRefOid).concat(main ?? []));
  const openOnly = open.filter((s) => s !== main);
  const openCommits = new Set(openOnly.length
    ? lines(await git(repo, ['rev-list', '--stdin'], { input: [...openOnly, ...(open.includes(main) ? [`^${main}`] : [])].join('\n') + '\n' })) : []);
  return { remote, prs, openCommits };
}

/** 돌고 있는 프로세스가 붙잡은 경로 전부. 못 읽으면 null → 전부 남긴다. */
async function processFacts() {
  const open = await run('lsof', ['-w', '-Fpn']).catch((e) => e.out || ''); // lsof 는 일부만 못 읽어도 1 로 끝난다
  const args = await run('ps', ['-axww', '-o', 'command=']).catch(() => '');
  if (!open.includes(`p${process.pid}\n`) || !args) return null;            // 자기 자신도 안 보이면 못 읽은 것
  return { files: [...new Set(lines(open).filter((l) => l.startsWith('n/')).map((l) => l.slice(1)))], args };
}

/** 바로가기(symlink)가 가리키는 곳 전부: [{from, to}]. 읽지 못한 폴더가 있으면 unread 에 남긴다. */
async function linkFacts(roots) {
  // 큰 뿌리는 한 층 아래로 나눠 동시에 훑는다
  const jobs = [];
  for (const r of roots) {
    const kids = (await readdir(r, { withFileTypes: true })).filter((e) => e.name !== '.git').map((e) => join(r, e.name));
    if (basename(r) === 'node_modules' || kids.length < 2) jobs.push([r]);
    else for (let i = 0; i < kids.length; i += 40) jobs.push(kids.slice(i, i + 40));
  }
  const found = new Set(); const unread = [];
  await each(jobs, 4, async (dirs) => {
    // 부품 폴더(node_modules)는 맨 위와 @이름 한 층만 본다
    const args = [...dirs, '-type', 'l', '-print0', '-o', '-name', '.git', '-prune', '-o', '-path', '*/node_modules/*', '!', '-name', '@*', '-prune'];
    const out = await run('find', args).catch((e) => {
      const bad = lines(e.err ?? '').filter((l) => !l.endsWith('No such file or directory')); // 훑는 사이 사라진 것은 괜찮다
      if (bad.length || !e.err) unread.push(bad[0] ?? line1(e));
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

async function launchdText() {
  const dir = join(homedir(), 'Library', 'LaunchAgents');
  const names = (await readdir(dir).catch(() => [])).filter((n) => n.endsWith('.plist'));
  return (await Promise.all(names.map((n) => readFile(join(dir, n), 'utf8').catch(() => '')))).join('\n').replaceAll('$HOME', homedir());
}

/** 이틀 안에 고친 파일이 하나라도 있나. 부품 폴더 속은 안 본다. 못 읽는 곳이 있으면 던진다 → 남긴다. */
const touched = async (dir) => (await run('find', [dir, '-mmin', `-${IDLE_MS / 60_000 + 1}`, '-print', '-quit', '-o', '-name', 'node_modules', '-prune'])) !== '';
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

// ── 판정 ────────────────────────────────────────────────────────────────────
/** 남길 까닭 하나를 돌려준다. 까닭이 없으면 {}. 던지면 부르는 쪽이 "확인 못 함" 으로 남긴다. */
async function judge(wt, f) {
  const { path, repo } = wt;
  const paths = [...new Set([path, wt.listed])];
  if (!JOB_NAME.test(basename(path))) return { why: '일감 폴더가 아님' };
  if (wt.locked) return { why: '잠가 둔 폴더' };
  if (!f.gh) return { why: 'GitHub 에 못 물어봄' };
  if (!f.procs) return { why: '쓰는 프로세스를 못 읽음' };

  const pr = f.gh.prs.find((p) => p.headRefName === wt.branch || p.headRefName.includes(basename(path)) || p.headRefOid === wt.head);
  if (pr) return { why: `열린 PR #${pr.number}` };
  if (f.gh.openCommits.has(wt.head)) return { why: '열린 PR 의 커밋' };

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

  // status 가 못 보게 표시해 둔 파일(assume-unchanged · skip-worktree)도 고친 것일 수 있다
  if (/^(?:[a-z]|S) /m.test(await git(path, ['ls-files', '-v']))) return { why: 'git 이 안 보게 표시한 파일' };
  const logs = await lstat(join(gitDir, 'logs', 'HEAD')).catch(() => null);
  if (Date.now() - (logs?.mtimeMs ?? 0) < IDLE_MS || await touched(path)) return { why: '이틀 안에 씀' };

  // 맨 마지막에 본다 — 지우기와의 틈이 가장 짧게
  const st = (await git(path, ['status', '--porcelain=v1', '-z', '--no-renames', '--untracked-files=normal', '--ignored=traditional', '--ignore-submodules=none'])).split('\0').filter(Boolean);
  if (st.some((l) => !/^(\?\?|!!) /.test(l))) return { why: '고친 파일 있음' };
  if (st.some((l) => l.startsWith('??'))) return { why: '안 올린 파일 있음' };
  const hidden = st.find((l) => !REBUILT.test(l.slice(3)));
  if (hidden) return { why: `숨은 파일 있음 (${hidden.slice(3)})` };
  return {};
}

const safeJudge = (wt, f) => judge(wt, f).catch((e) => ({ why: `확인 못 함: ${line1(e)}` }));

/**
 * 기본 = 세기만. apply 일 때만 지운다.
 * hooks.beforeRecheck / hooks.beforeRemove = 시험이 그 틈에 파일을 만들어 보는 자리.
 */
export async function sweep({ roots, linkRoots = [], apply = false, hooks = {}, log = () => {} }) {
  const repos = await findRepos(roots);
  const problems = [];
  const ghFor = new Map(); const worktrees = [];
  await each(repos, 4, async (repo) => {
    worktrees.push(...await listWorktrees(repo));
    ghFor.set(repo, await githubFacts(repo).catch((e) => { problems.push(`${repo}: ${line1(e)}`); return null; }));
  });
  worktrees.sort((a, b) => a.path.localeCompare(b.path));
  const real = [...roots, ...linkRoots].filter(existsSync).map((d) => realpathSync(d));
  const scanRoots = [...new Set([...real, ...worktrees.map((w) => w.path).filter((p) => !real.some((r) => inside(p, r)))])];
  const [procs, launchd] = await Promise.all([processFacts(), launchdText()]);
  const facts = { procs, launchd, worktrees };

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
  if (!apply) return { picked, kept, removed, problems };

  let freshLinks = links;
  for (const p of picked) {
    await hooks.beforeRecheck?.(p.path);
    // 처음 판정은 믿지 않는다: 모든 사실을 새로 모아 한 번 더 판정한다
    let r;
    try {
      if (Date.now() - freshLinks.at > LINKS_MAX_AGE_MS || hooks.beforeRecheck) freshLinks = await linkFacts(scanRoots.filter(existsSync));
      const [gh, nowProcs, nowLaunchd, list] = await Promise.all([githubFacts(p.repo), processFacts(), launchdText(), listWorktrees(p.repo)]);
      const now = list.find((w) => w.path === p.path);
      r = now ? await judge(now, { gh, procs: nowProcs, launchd: nowLaunchd, links: freshLinks, worktrees: [...worktrees.filter((w) => w.repo !== p.repo), ...list] }) : { why: '목록에서 사라짐' };
    } catch (e) { r = { why: `확인 못 함: ${line1(e)}` }; }
    if (r.why) { kept.push({ ...p, why: `지우기 직전에 바뀜: ${r.why}` }); log(`남김 ${p.path} · ${r.why}`); continue; }
    await hooks.beforeRemove?.(p.path);
    try {
      await git(p.repo, ['worktree', 'remove', p.path], { timeout: 600_000 });
      removed.push(p); log(`지움 ${p.path}`);
    } catch (e) { kept.push({ ...p, why: `git 이 거절: ${line1(e)}` }); problems.push(`${p.path}: ${line1(e)}`); }
  }
  return { picked, kept, removed, problems };
}

// ── 디스크 여유 ─────────────────────────────────────────────────────────────
export function freeGb(dir = homedir()) { const s = statfsSync(dir); return (s.bavail * s.bsize) / 1e9; }

/**
 * 15GB 아래면 disk-low.json 한 줄을 쓰고 git add 까지만 한다. 올리는 것은 러너의 다음 상태 보고(같은 커밋에 실린다)
 * — 여기서 따로 push 하면 러너의 push 와 부딪힌다. 여유가 돌아오면 low:false 로 한 번 고쳐 쓴다.
 */
export async function noteDisk({ statusWt, free = freeGb(), now = new Date() }) {
  const file = join(statusWt, 'disk-low.json');
  const low = free < LOW_GB;
  if (!low) {
    const before = await readFile(file, 'utf8').then(JSON.parse).catch(() => null);
    if (!before?.low) return 'ok';
  }
  if (!existsSync(join(statusWt, '.git'))) throw new Error(`허브 상태 폴더 없음: ${statusWt}`);
  const gb = Math.round(free * 10) / 10;
  const msg = low ? `Air 디스크 여유 ${gb}GB (${LOW_GB}GB 아래) — 끝난 폴더를 치울 때` : `Air 디스크 여유 돌아옴 ${gb}GB`;
  writeFileSync(file, JSON.stringify({ at: now.toISOString(), low, free_gb: gb, msg }) + '\n');
  for (let i = 0; ; i++) {
    try { await git(statusWt, ['add', '--', 'disk-low.json']); break; }
    catch (e) { if (i >= 4) throw e; await new Promise((r) => setTimeout(r, 1000)); } // 러너가 같은 순간에 쓰는 중
  }
  return low ? 'low' : 'recovered';
}

// ── CLI ─────────────────────────────────────────────────────────────────────
export async function main(argv) {
  const opt = { roots: [], apply: false, kept: false, disk: false, statusWt: join(homedir(), '.hub-runner', 'status-wt') };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]; const val = () => argv[++i];
    if (a === '--apply') opt.apply = true;
    else if (a === '--kept') opt.kept = true;
    else if (a === '--disk') opt.disk = true;
    else if (a === '--root' && argv[i + 1]) opt.roots.push(resolve(val()));
    else if (a === '--status-wt' && argv[i + 1]) opt.statusWt = resolve(val());
    else { console.error(`모르는 인자: ${a}\n사용: worktree-sweep.mjs [--apply] [--kept] [--root DIR]... | --disk [--status-wt DIR]`); return 1; }
  }
  if (opt.disk && opt.apply) { console.error('--disk 와 --apply 는 같이 못 씀'); return 1; }
  const stamp = new Date().toISOString();
  if (opt.disk) { console.log(`[${stamp}] 디스크 여유 ${freeGb().toFixed(1)}GB · ${await noteDisk({ statusWt: opt.statusWt })}`); return 0; }

  const own = opt.roots.length > 0;
  const roots = own ? opt.roots : ['projects', 'curiocity-live'].map((n) => join(homedir(), n));
  const before = freeGb();
  const r = await sweep({ roots, linkRoots: own ? [] : [join(homedir(), '.hub-runner')], apply: opt.apply, log: console.log });
  const gb = (l) => (l.reduce((s, x) => s + x.bytes, 0) / 1e9).toFixed(1);
  if (!opt.apply) for (const p of r.picked) console.log(`치울 수 있음 ${(p.bytes / 1e6).toFixed(0).padStart(5)}MB ${p.path}`);
  if (opt.kept) for (const k of r.kept) console.log(`남김 ${k.path} · ${k.why}`);
  const why = {};
  for (const k of r.kept) { const w = k.why.replace(/ \(.*| #\d+|: .*/g, ''); why[w] = (why[w] ?? 0) + 1; }
  console.log(`남긴 까닭: ${Object.entries(why).sort((a, b) => b[1] - a[1]).map(([w, n]) => `${w} ${n}`).join(' · ') || '없음'}`);
  for (const p of r.problems) console.log(`못 함: ${p}`);
  console.log(opt.apply
    ? `[${stamp}] 지움 ${r.removed.length}개 · 어림 ${gb(r.removed)}GB · 남김 ${r.kept.length}개 · 디스크 여유 ${before.toFixed(1)} → ${freeGb().toFixed(1)}GB`
    : `[${stamp}] 세기만 함 · 치울 수 있는 폴더 ${r.picked.length}개 · 어림 ${gb(r.picked)}GB(부품 폴더 빼고) · 남김 ${r.kept.length}개 · 지운 것 0`);
  return r.problems.length ? 2 : 0;
}

if (process.argv[1] && import.meta.filename === realpathSync(process.argv[1])) process.exit(await main(process.argv.slice(2)));
