// sim/core/store/channel.mjs
// R-α6: 말풍선·승인 경로를 비공개 채널 저장소(curiocity-sim-channel)에 로컬 커밋·push.
//
// 환경변수:
//   SIM_CHANNEL         "off" → 비활성 (기본: on)
//   SIM_CHANNEL_DIR     로컬 clone 경로 (기본: ~/projects/curiocity-sim-channel)
//   SIM_CHANNEL_REPO    clone URL (기본: git@github.com:CuriocityDevAi/curiocity-sim-channel.git ·
//                       Air 상시 = https://github.com/CuriocityDevAi/curiocity-sim-channel.git)
//   GIT_AUTHOR_* / GIT_COMMITTER_*  커밋 작성자 (git 이 env 로 읽음 · Air 상시 = sim-air-bot)
//   SIM_CHANNEL_TEST    "1" → bubbles/_test/ · paths/_test/ 에 저장 (기본: bubbles/ · paths/)
//   SIM_CHANNEL_LAYOUT  "app" → 새 기록을 <종류>/<앱>/[_test/]… 에 쓴다 (기본 꺼짐 = 옛 평평한 자리 · M0-1217-PB U1)
//                       읽기는 스위치와 상관없이 새 자리 + 옛 자리를 함께 읽는다 (같은 것이 두 자리에 있으면 새 자리).

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { spawn } from 'child_process';
import { gitBrief, maskPaths } from '../observer/log-safe.mjs';
import { replayGaps } from '../replay/material.mjs';

const HOME = process.env.HOME ?? process.env.USERPROFILE ?? '';
const CHANNEL_DIR = process.env.SIM_CHANNEL_DIR
  ? path.resolve(process.env.SIM_CHANNEL_DIR)
  : path.join(HOME, 'projects', 'curiocity-sim-channel');
const CHANNEL_REPO = process.env.SIM_CHANNEL_REPO
  ?? 'git@github.com:CuriocityDevAi/curiocity-sim-channel.git';

// 직렬 큐 — 동시 git 작업 방지 (프로세스 안)
// M2-1211-G B5: 상시 서버 blue/green 전환 중에는 슬롯 A·B 의 serve 두 프로세스가 같은 clone 을 쓴다 →
// 프로세스 간 파일 잠금(.git/sim-channel.lock 디렉터리 · 주인 pid 기록 · 죽은 주인은 회수)으로 직렬화.
// 작업 시작 시 중단된 rebase/merge/cherry-pick 을 커밋 '전에' 정리한다(recoverInterrupted).
let _queue = Promise.resolve();
function enqueue(fn) {
  const task = _queue.then(() => withChannelLock(async () => {
    await recoverInterrupted();
    return fn();
  }));
  _queue = task.catch(() => {});
  return task;
}

const LOCK_WAIT_MS = Number(process.env.SIM_CHANNEL_LOCK_WAIT_MS ?? 60000);
const sleep = ms => new Promise(r => setTimeout(r, ms));
function pidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; }
}
export async function withChannelLock(fn) {
  const gitDir = path.join(CHANNEL_DIR, '.git');
  if (!fs.existsSync(gitDir)) return fn(); // clone 전(ensureClone 이 만든다) — 잠글 곳 없음
  const lock = path.join(gitDir, 'sim-channel.lock');
  const deadline = Date.now() + LOCK_WAIT_MS;
  for (;;) {
    try {
      fs.mkdirSync(lock);
      fs.writeFileSync(path.join(lock, 'pid'), String(process.pid));
      break;
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      let owner = NaN;
      try { owner = Number(fs.readFileSync(path.join(lock, 'pid'), 'utf8').trim()); } catch { /* 막 생성 중 */ }
      let age = 0;
      try { age = Date.now() - fs.statSync(lock).mtimeMs; } catch { continue; }
      // 주인 프로세스가 죽었거나(pid 기록 후) pid 기록 없이 5초 넘게 방치 → 회수
      if ((Number.isFinite(owner) && !pidAlive(owner)) || (!Number.isFinite(owner) && age > 5000)) {
        fs.rmSync(lock, { recursive: true, force: true });
        continue;
      }
      if (Date.now() > deadline) throw new Error(`channel lock 대기 초과 (owner pid ${owner})`);
      await sleep(100);
    }
  }
  try { return await fn(); } finally { fs.rmSync(lock, { recursive: true, force: true }); }
}

/**
 * M2-1211-G B5: 채널 clone 에 중단된 rebase/merge/cherry-pick 이 남아 있으면(작업 중 슬롯 종료·전원 차단)
 * 새 말풍선을 커밋하기 전에 정리한다. 남의(이전 프로세스의) 커밋을 버리지 않는다:
 *   1) 현재 HEAD 를 refs/sim-rescue/<ts> 로 보존 (detached HEAD 커밋도 GC 되지 않음)
 *   2) 작업 트리의 새 파일(staged A · untracked)을 메모리에 보관
 *   3) 진행 중 작업 종료 (rebase --abort / merge --abort / cherry-pick --abort → 원래 브랜치 끝으로)
 *   4) 보관한 파일 복원 + rescue 에만 있는 커밋을 cherry-pick (패치 동일 커밋은 제외)
 *   cherry-pick 충돌이면 그것만 abort 하고 rescue ref 를 남긴 채 경고 (커밋 자체는 ref 로 보존).
 * @returns {Promise<{recovered:boolean, rescue?:string, picked?:number, warning?:string}>}
 */
export async function recoverInterrupted() {
  const gitDir = path.join(CHANNEL_DIR, '.git');
  if (!fs.existsSync(gitDir)) return { recovered: false };
  const has = f => fs.existsSync(path.join(gitDir, f));
  const kind = has('rebase-merge') || has('rebase-apply') ? 'rebase'
    : has('MERGE_HEAD') ? 'merge'
    : has('CHERRY_PICK_HEAD') ? 'cherry-pick' : null;
  if (!kind) return { recovered: false };

  const head = (await git(['rev-parse', 'HEAD'], CHANNEL_DIR)).stdout;
  const rescue = `refs/sim-rescue/${Date.now()}`;
  if (head) await git(['update-ref', rescue, head], CHANNEL_DIR);

  // 새 파일 보관 (말풍선·경로 파일은 id 별 새 파일)
  const added = (await git(['diff', '--cached', '--name-only', '--diff-filter=A'], CHANNEL_DIR)).stdout;
  const untracked = (await git(['ls-files', '--others', '--exclude-standard'], CHANNEL_DIR)).stdout;
  const keep = new Map();
  for (const rel of [...added.split('\n'), ...untracked.split('\n')].filter(Boolean)) {
    try { keep.set(rel, fs.readFileSync(path.join(CHANNEL_DIR, rel))); } catch { /* 없음 */ }
  }

  const ab = await git([kind, '--abort'], CHANNEL_DIR);
  if (ab.code !== 0 && kind === 'rebase') await git(['rebase', '--quit'], CHANNEL_DIR);
  console.warn(`[channel] 중단된 ${kind} 정리 · HEAD 보존 ${rescue}`);

  for (const [rel, buf] of keep) {
    const abs = path.join(CHANNEL_DIR, rel);
    if (!fs.existsSync(abs)) { fs.mkdirSync(path.dirname(abs), { recursive: true }); fs.writeFileSync(abs, buf); }
  }

  // rescue 에만 있는(브랜치에 없는) 커밋 — 패치 동일(이미 브랜치에 있음) 제외
  let picked = 0, warning;
  if (head) {
    // 원격에 이미 있는 커밋(rebase 가 받아 온 upstream)은 제외 — 우리 쪽에만 있는 것만 되살린다.
    const list = await git(['rev-list', '--reverse', '--right-only', '--cherry-pick', '--no-merges', `HEAD...${head}`, '--not', '--remotes=origin'], CHANNEL_DIR);
    const shas = list.code === 0 ? list.stdout.split('\n').filter(Boolean) : [];
    for (const sha of shas) {
      const cp = await git(['cherry-pick', '--allow-empty', sha], CHANNEL_DIR);
      if (cp.code !== 0) {
        await git(['cherry-pick', '--abort'], CHANNEL_DIR);
        warning = `cherry-pick 충돌 ${sha.slice(0, 7)} — ${rescue} 에 보존`;
        console.warn(`[channel] ${warning}`);
        break;
      }
      picked++;
    }
  }
  if (!warning) await git(['update-ref', '-d', rescue], CHANNEL_DIR);
  return { recovered: true, rescue: warning ? rescue : undefined, picked, warning };
}

function rand4() {
  return crypto.randomBytes(2).toString('hex');
}

function makeBubbleId() {
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  const y = now.getFullYear();
  const mo = pad(now.getMonth() + 1);
  const d = pad(now.getDate());
  const h = pad(now.getHours());
  const mi = pad(now.getMinutes());
  return `BB-${y}${mo}${d}-${h}${mi}-${rand4()}`;
}

function git(args, cwd, opts = {}) {
  return new Promise(resolve => {
    const proc = spawn('git', args, { cwd, ...opts });
    const out = [], err = [];
    proc.stdout?.on('data', d => out.push(d));
    proc.stderr?.on('data', d => err.push(d));
    proc.on('close', code => resolve({
      code: code ?? 1,
      stdout: Buffer.concat(out).toString().trim(),
      stderr: Buffer.concat(err).toString().trim(),
    }));
    proc.on('error', e => resolve({ code: 1, stdout: '', stderr: String(e) }));
  });
}

async function ensureClone() {
  if (fs.existsSync(path.join(CHANNEL_DIR, '.git'))) return true;
  fs.mkdirSync(path.dirname(CHANNEL_DIR), { recursive: true });
  const r = await git(['clone', CHANNEL_REPO, CHANNEL_DIR], HOME);
  if (r.code !== 0) {
    console.error('[channel] clone 실패:', gitBrief(r));
    return false;
  }
  return true;
}

// M2-1211-F (계획 S4): 상시 서버(Air)와 MBP 로컬 설계심이 같은 채널에 동시에 쓸 수 있으므로
// push 전에 pull --rebase 로 원격 앞선 커밋을 먼저 받는다. 말풍선·경로 파일은 id 별 새 파일이라
// 충돌은 드물다. 충돌·원격 브랜치 없음 등으로 rebase 가 실패하면 abort 하고 그대로 push 를 시도
// (실패 시 기존처럼 pending 으로 남고 flushPending 이 다음 기동 때 재전송).
async function currentBranch() {
  const br = await git(['rev-parse', '--abbrev-ref', 'HEAD'], CHANNEL_DIR);
  return br.code === 0 && br.stdout && br.stdout !== 'HEAD' ? br.stdout : 'main';
}
async function pullRebase() {
  const branch = await currentBranch();
  const r = await git(['pull', '--rebase', '--autostash', '--quiet', 'origin', branch], CHANNEL_DIR);
  if (r.code !== 0) {
    // 이 pull 이 시작한 rebase 만 되돌린다(브랜치 끝 = 우리 커밋 포함 원래 상태로 · 커밋 유실 없음).
    // 작업 전에 이미 남아 있던 rebase 는 recoverInterrupted 가 커밋 전에 정리했으므로 여기 해당 없음.
    const gitDir = path.join(CHANNEL_DIR, '.git');
    if (fs.existsSync(path.join(gitDir, 'rebase-merge')) || fs.existsSync(path.join(gitDir, 'rebase-apply'))) {
      await recoverInterrupted();
    }
    return { ok: false, error: maskPaths(r.stderr || r.stdout || 'pull --rebase failed').slice(0, 300) };
  }
  return { ok: true };
}

// 저장이 쓰는 origin/<브랜치> 와 다른 이름이라 받는 중에 저장해도 서로 막지 않는다.
const UPDATES_REF = 'refs/sim-updates/latest';

/**
 * 원격에 새로 올라온 것을 받아 온다 (아무것도 올리지 않는다 · M3-1213-T).
 * 네트워크(fetch)는 저장 줄 밖에서 하고, 파일을 바꾸는 순간만 줄을 선다 — 느린 네트워크가 저장을 막지 않게.
 * @returns {Promise<{ok:boolean, head:string|null, error?:string}>} head 가 바뀌었으면 새것이 있다
 */
export async function pullLatest() {
  if (!fs.existsSync(path.join(CHANNEL_DIR, '.git'))) return { ok: false, head: null, error: 'no clone' };
  const head = async () => (await git(['rev-parse', '--verify', '-q', 'HEAD'], CHANNEL_DIR)).stdout || null;
  const fetched = await git(['-c', 'gc.auto=0', '-c', 'maintenance.auto=false', 'fetch', '--quiet', '--no-tags', '--no-write-fetch-head', '--refmap=', 'origin', `+refs/heads/${await currentBranch()}:${UPDATES_REF}`], CHANNEL_DIR, { timeout: 20_000 });
  if (fetched.code !== 0) return { ok: false, head: await head(), error: maskPaths(fetched.stderr || 'fetch failed').slice(0, 300) };
  const isNew = async () => (await git(['merge-base', '--is-ancestor', UPDATES_REF, 'HEAD'], CHANNEL_DIR)).code !== 0;
  if (!(await isNew())) return { ok: true, head: await head() };
  return enqueue(async () => {
    if (!(await isNew())) return { ok: true, head: await head() }; // 기다리는 사이 저장이 먼저 받았다
    // 먼저 맞춘다 — 안 맞추면 받은 커밋까지 "못 올린 우리 기록"으로 센다 (flushPending · recoverInterrupted)
    await git(['update-ref', `refs/remotes/origin/${await currentBranch()}`, UPDATES_REF], CHANNEL_DIR);
    const r = await git(['rebase', '--autostash', '--quiet', UPDATES_REF], CHANNEL_DIR); // 못 올린 우리 커밋은 그 위에 다시 얹는다
    if (r.code !== 0) {
      await recoverInterrupted();
      return { ok: false, head: await head(), error: maskPaths(r.stderr || r.stdout || 'rebase failed').slice(0, 300) };
    }
    return { ok: true, head: await head() };
  });
}

async function tryPush() {
  await pullRebase();
  const r = await git(['push', 'origin', 'HEAD'], CHANNEL_DIR);
  if (r.code === 0) return { ok: true };
  return { ok: false, error: maskPaths(r.stderr || r.stdout || 'push failed').slice(0, 300) };
}

/**
 * 말풍선 1건을 채널 저장소에 커밋·push 한다.
 *
 * @param {object} bubbleRecord - §4.4 bubble 형식 (id 없어도 됨 — 여기서 생성)
 * @returns {Promise<{bubble_id:string, pushed:boolean, error?:string}>}
 */
/**
 * 여러 bubble ID 에 대해 acks/<id>.json 파일 존재 여부를 확인한다.
 * @param {string[]} ids
 * @returns {{ acked: string[] }}
 */
export function checkAcks(ids) {
  if (!Array.isArray(ids) || ids.length === 0) return { acked: [] };
  const acked = [];
  for (const id of ids) {
    if (typeof id !== 'string' || !/^[\w\-]+$/.test(id)) continue;
    // 고친 판은 옛 확인을 물려받지 않는다 — acks/<id>.v<n>.json 이 있어야 확인.
    // 감시 장치가 쓰는 acks/ 는 시험 모드와 상관없이 맨 위 자리 (예전 그대로) · 앱 자리 acks/<앱>/ 도 함께 본다.
    const revision = bubbleRevisions(id).at(-1)?.revision ?? 1;
    const name = id + (revision > 1 ? `.v${revision}` : '') + '.json';
    const p = [...(CHANNEL_APP.id ? [path.join(CHANNEL_DIR, 'acks', CHANNEL_APP.id, name)] : []), path.join(CHANNEL_DIR, 'acks', name)].find((f) => fs.existsSync(f));
    if (p) acked.push(id);
  }
  return { acked };
}

/**
 * 접수 기록 하나 고르기 — 새 자리(intake/<app>/<id>.json) 기록 cur · 옛 평평한 자리(intake/<id>.json) 기록 old.
 * 감시 장치(scripts/sim-channel-watch.mjs readIntake)와 같은 규칙이다 (M0-1217-S · 두 쪽을 같은 표로 시험한다):
 *  1. 옛 자리 기록에 앱 이름표(app_id → app)가 있고 지금 앱과 다르면 버린다 (다른 앱 것 · 이름표 없으면 읽음).
 *  2. 한 쪽만 answered 면 answered (answered 는 끝 · 고치기 전 sim-reply 가 옛 자리에 씀).
 *  3. 그 밖에는 새 자리 우선 → 옛 자리 → null.
 * @param {object|null} cur @param {object|null} old @param {string|null} app 지금 앱 (null = 앱을 안 정함 · 거르지 않음)
 */
export function pickIntake(cur, old, app) {
  const rec = (j) => (j && typeof j === 'object' && !Array.isArray(j) ? j : null);
  cur = rec(cur);
  old = rec(old);
  const tag = old?.app_id ?? old?.app;
  if (app && old && tag != null && tag !== app) old = null;
  return old?.state === 'answered' && cur?.state !== 'answered' ? old : cur ?? old;
}

/**
 * M0-1217-PA (설계심 2단계 E): 감시 장치가 남긴 접수 기록 intake/<id>.json · intake/_watch.json 을 읽는다.
 * 화면은 이것만 보고 상태를 보인다 — 파일이 없으면 null (지어내지 않는다). 깨진 json 도 null (던지지 않음).
 * 앱을 정했으면 새 자리 intake/<app>/<id>.json 과 옛 자리를 둘 다 읽어 pickIntake 로 고른다 (M0-1217-S).
 * 시험 모드(SIM_CHANNEL_TEST)면 _test/ 를 읽는다 (newRel · oldRel 규칙 그대로).
 * @param {string[]} ids 저장소 번호 (BB-… · FC-…)
 * @returns {{ items: Record<string, object|null>, watch: {at:string|null, ok:boolean|null, version:string|null}|null }}
 */
export function readIntake(ids) {
  const items = {};
  const at = (rel) => readJson(path.join(CHANNEL_DIR, rel));
  for (const id of Array.isArray(ids) ? ids : []) {
    if (typeof id !== 'string' || !SAFE_ID.test(id) || id.startsWith('_')) continue;
    const file = [id + '.json'];
    items[id] = pickIntake(CHANNEL_APP.id ? at(newRel('intake', file)) : null, at(oldRel('intake', file)), CHANNEL_APP.id);
  }
  const w = readJson(channelFile('intake', '_watch.json'));
  const watch = w && typeof w === 'object' && !Array.isArray(w)
    ? { at: typeof w.at === 'string' ? w.at : null, ok: typeof w.ok === 'boolean' ? w.ok : null, version: w.version == null ? null : String(w.version).slice(0, 80) }
    : null;
  return { items, watch };
}

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp', '.tiff']);
const PATH_SIZE_WARN = 200 * 1024; // 200 KB

function checkPathContent(files) {
  let totalBytes = 0;
  for (const f of files) {
    const ext = path.extname(f.rel).toLowerCase();
    if (IMAGE_EXTS.has(ext)) return { ok: false, error: `image extension rejected: ${f.rel}` };
    totalBytes += Buffer.byteLength(f.content, 'utf8');
  }
  if (totalBytes > PATH_SIZE_WARN) console.warn(`[channel] path size ${totalBytes} > ${PATH_SIZE_WARN} bytes`);
  return { ok: true };
}

async function keepFailedPath(absDir, safePathId) {
  const old = readJson(path.join(absDir, 'path.json'));
  if (old?.status !== 'failed') return;
  const id = `${safePathId}-${String(old.failed_at ?? old.approved_at ?? '').replace(/\D/g, '').slice(0, 14) || 'old'}`;
  const relDir = channelRel('fails', id);
  const dest = path.join(CHANNEL_DIR, relDir);
  if (fs.existsSync(dest)) return;
  fs.mkdirSync(dest, { recursive: true });
  const all = listBubbles(Infinity);
  const bubbles = (old.bubble_ids ?? []).map((b) => all.find((x) => x.id === b)).filter(Boolean);
  fs.writeFileSync(path.join(dest, 'case.json'), JSON.stringify(withApp({ ...old, id, path_id: old.id, at: old.failed_at ?? old.approved_at, state: old.fail_state ?? 'sent', bubbles }), null, 2));
  for (const f of ['trace.jsonl', 'expected.json']) {
    if (fs.existsSync(path.join(absDir, f))) fs.copyFileSync(path.join(absDir, f), path.join(dest, f));
  }
  await git(['add', relDir], CHANNEL_DIR);
}

/**
 * 승인된 경로를 채널 저장소 paths/<path_id>/ 에 커밋·push 한다.
 *
 * @param {{ pathId:string, pathJson:object, traceSteps:object[], specContent:string, approvalEntry:object }} opts
 * @returns {Promise<{path_id:string, pushed:boolean, error?:string, note?:string}>}
 */
export async function savePath({ pathId, pathJson, traceSteps, specContent, approvalEntry }) {
  return enqueue(async () => {
    if (!(await ensureClone())) return { path_id: pathId, pushed: false, error: 'clone failed' };

    const safePathId = String(pathId).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
    const relDir = channelRel('paths', safePathId);
    const absDir = path.join(CHANNEL_DIR, relDir);
    fs.mkdirSync(absDir, { recursive: true });

    // M3-1212-E: 실패로 되돌린 기록 위에 새 승인이 오면 실패 기록을 fails/ 로 옮겨 적고 나서 덮는다 (오답지에서 사라지지 않게).
    await keepFailedPath(absDir, safePathId);

    const pathJsonStr = JSON.stringify(withApp(pathJson ?? {}), null, 2);
    const traceArr = Array.isArray(traceSteps) ? traceSteps : [];
    const traceStr = traceArr.map(s => JSON.stringify(s)).join('\n') + (traceArr.length > 0 ? '\n' : '');
    const specStr = specContent ?? '';

    const approvalsFile = path.join(absDir, 'approvals.jsonl');
    const prevApprovals = fs.existsSync(approvalsFile)
      ? (fs.readFileSync(approvalsFile, 'utf8').trimEnd() + '\n')
      : '';
    const approvalsStr = prevApprovals + JSON.stringify(approvalEntry ?? {}) + '\n';

    const files = [
      { rel: `${relDir}/path.json`,       content: pathJsonStr },
      { rel: `${relDir}/trace.jsonl`,     content: traceStr },
      { rel: `${relDir}/spec.mjs`,        content: specStr },
      { rel: `${relDir}/approvals.jsonl`, content: approvalsStr },
    ];

    const check = checkPathContent(files);
    if (!check.ok) return { path_id: pathId, pushed: false, error: check.error };

    for (const f of files) fs.writeFileSync(path.join(CHANNEL_DIR, f.rel), f.content, 'utf8');
    for (const f of files) await git(['add', f.rel], CHANNEL_DIR);

    const statusR = await git(['status', '--porcelain'], CHANNEL_DIR);
    if (!statusR.stdout) return { path_id: pathId, pushed: false, note: 'nothing to commit' };

    const commitR = await git(['commit', '-m', `path: ${safePathId} approved`], CHANNEL_DIR);
    if (commitR.code !== 0) {
      console.error('[channel] path commit 실패:', gitBrief(commitR));
      return { path_id: pathId, pushed: false, error: 'commit failed' };
    }

    const pushResult = await tryPush();
    if (!pushResult.ok) {
      console.warn('[channel] path push 실패 — 로컬 커밋 보존, 다음 저장 시 재시도');
      return { path_id: pathId, pushed: false, error: pushResult.error };
    }
    return { path_id: pathId, pushed: true };
  });
}

/**
 * 채널 저장소 paths/<id>/spec.mjs 를 로컬 outDir 에 복원한다 (정본 = channel).
 * _test/ 경로는 건너뛴다.
 *
 * @param {string} outDir  sim/verify/approved 경로
 * @returns {Promise<{count:number, error?:string}>}
 */
export async function loadApprovedSpecs(outDir) {
  return enqueue(async () => {
    if (!(await ensureClone())) return { count: 0, error: 'clone failed' };

    // pull 최신 (ff-only · 실패 시 로컬 그대로)
    await git(['pull', '--ff-only', 'origin', 'main'], CHANNEL_DIR).catch(() => {});

    // _test/ 는 건너뛴다 (시험 모드와 상관없이 정답 대본은 진짜 자리에서만) · 새 자리 + 옛 자리 · 다른 앱 것 제외
    const records = ownRecords('paths', 'path.json', { test: false, need: 'spec.mjs' });
    if (records.length === 0) return { count: 0 };

    fs.mkdirSync(outDir, { recursive: true });
    let count = 0;
    for (const { id: name, abs, meta } of records.sort((a, b) => a.id.localeCompare(b.id))) {
      const specSrc = path.join(abs, 'spec.mjs');
      if (!fs.existsSync(specSrc)) continue;
      if (['failed', 'withdrawn'].includes(meta?.status)) continue; // 실패로 되돌렸거나 ✓ 를 되돌린 경로는 정답 대본이 아니다
      fs.copyFileSync(specSrc, path.join(outDir, name + '.spec.mjs'));
      count++;
    }
    return { count };
  });
}

/**
 * 로컬에 쌓인 미push 커밋을 origin 으로 재전송한다.
 * serve.mjs 시작(listen 콜백)에서 호출.
 *
 * @returns {Promise<{flushed:number, pending:number, pushed:boolean, error?:string}>}
 */
export async function flushPending() {
  return enqueue(async () => {
    if (!(await ensureClone())) return { flushed: 0, pending: 0, pushed: false, error: 'clone failed' };

    // origin/main 없을 때(초회 push 전) HEAD 전체 커밋 수로 대체
    const aheadR = await git(['rev-list', '--count', 'origin/main..HEAD'], CHANNEL_DIR);
    let count;
    if (aheadR.code === 0) {
      count = parseInt(aheadR.stdout, 10) || 0;
    } else {
      const headR = await git(['rev-list', '--count', 'HEAD'], CHANNEL_DIR);
      count = headR.code === 0 ? (parseInt(headR.stdout, 10) || 0) : 0;
    }
    if (count === 0) return { flushed: 0, pending: 0, pushed: false };

    const pushResult = await tryPush();
    if (pushResult.ok) return { flushed: count, pending: 0, pushed: true };
    return { flushed: 0, pending: count, pushed: false, error: pushResult.error };
  });
}

/**
 * 경로의 정답 값(expected.json)을 채널 저장소에 저장한다.
 *
 * @param {{ pathId:string, expected:object }} opts
 * @returns {Promise<{path_id:string, pushed:boolean, error?:string, note?:string}>}
 */
export async function saveExpected({ pathId, expected }) {
  return enqueue(async () => {
    if (!(await ensureClone())) return { path_id: pathId, pushed: false, error: 'clone failed' };

    const safeId = String(pathId).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
    const relDir = channelRel('paths', safeId);
    const absDir = path.join(CHANNEL_DIR, relDir);
    fs.mkdirSync(absDir, { recursive: true });

    const relFile = `${relDir}/expected.json`;
    // 무효로 표시된 정답지는 expected.v<n>.json 으로 남기고 다음 번호로 저장한다.
    const old = readJson(path.join(CHANNEL_DIR, relFile));
    if (old?.void) {
      const archive = `${relDir}/expected.v${old.version ?? 1}.json`;
      if (!fs.existsSync(path.join(CHANNEL_DIR, archive))) fs.copyFileSync(path.join(CHANNEL_DIR, relFile), path.join(CHANNEL_DIR, archive));
      await git(['add', archive], CHANNEL_DIR);
      expected = { ...expected, version: (old.version ?? 1) + 1 };
    }
    const content = JSON.stringify(withApp(expected ?? {}), null, 2);

    const check = checkPathContent([{ rel: relFile, content }]);
    if (!check.ok) return { path_id: pathId, pushed: false, error: check.error };

    fs.writeFileSync(path.join(CHANNEL_DIR, relFile), content, 'utf8');
    await git(['add', relFile], CHANNEL_DIR);

    const statusR = await git(['status', '--porcelain'], CHANNEL_DIR);
    if (!statusR.stdout) return { path_id: pathId, pushed: false, note: 'nothing to commit' };

    const commitR = await git(['commit', '-m', `expected: ${safeId} v${expected?.version ?? 1}`], CHANNEL_DIR);
    if (commitR.code !== 0) {
      console.error('[channel] expected commit 실패:', gitBrief(commitR));
      return { path_id: pathId, pushed: false, error: 'commit failed' };
    }

    const pushResult = await tryPush();
    if (!pushResult.ok) {
      console.warn('[channel] expected push 실패 — 로컬 커밋 보존, 다음 저장 시 재시도');
      return { path_id: pathId, pushed: false, error: pushResult.error };
    }
    return { path_id: pathId, pushed: true };
  });
}

/**
 * 채널 저장소에서 paths/<pathId>/expected.json 을 읽어 반환한다.
 *
 * @param {string} pathId
 * @returns {object|null}
 */
export function loadExpected(pathId) {
  const safeId = String(pathId).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
  const fp = channelFile('paths', safeId, 'expected.json');
  const data = readJson(fp);
  return data?.void ? null : data; // 무효 정답지는 비교 기준이 아니다
}

/**
 * 기존 expected.json 을 expected.v<n>.json 으로 보관 후 version+1 로 덮어쓰고
 * approvals.jsonl 에 expected_bump 항목을 추가한다.
 *
 * @param {string} pathId
 * @param {object} next  - 새 expected 내용 (version 필드는 여기서 채움)
 * @returns {Promise<{path_id:string, pushed:boolean, from?:number, to?:number, error?:string, note?:string}>}
 */
export async function bumpExpected(pathId, next) {
  return enqueue(async () => {
    if (!(await ensureClone())) return { path_id: pathId, pushed: false, error: 'clone failed' };

    const safeId = String(pathId).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
    const relDir = channelRel('paths', safeId);
    const absDir = path.join(CHANNEL_DIR, relDir);
    fs.mkdirSync(absDir, { recursive: true });

    const currentFp = path.join(absDir, 'expected.json');
    let fromVersion = 0;
    if (fs.existsSync(currentFp)) {
      try {
        const cur = JSON.parse(fs.readFileSync(currentFp, 'utf8'));
        fromVersion = typeof cur.version === 'number' ? cur.version : 1;
      } catch { fromVersion = 1; }
      // 보관: expected.v<n>.json — 덮어쓰기 금지
      let archiveName = `expected.v${fromVersion}.json`;
      let archiveFp = path.join(absDir, archiveName);
      let suffix = 1;
      while (fs.existsSync(archiveFp)) {
        archiveName = `expected.v${fromVersion}-${suffix}.json`;
        archiveFp = path.join(absDir, archiveName);
        suffix++;
      }
      fs.copyFileSync(currentFp, archiveFp);
    }

    const toVersion = fromVersion + 1;
    const newExpected = withApp({ ...next, version: toVersion });
    const newContent = JSON.stringify(newExpected, null, 2);

    const check = checkPathContent([{ rel: `${relDir}/expected.json`, content: newContent }]);
    if (!check.ok) return { path_id: pathId, pushed: false, error: check.error };

    fs.writeFileSync(currentFp, newContent, 'utf8');

    // approvals.jsonl 에 expected_bump 항목 추가
    const approvalsFile = path.join(absDir, 'approvals.jsonl');
    const bumpEntry = JSON.stringify({ type: 'expected_bump', from: fromVersion, to: toVersion, at: new Date().toISOString() });
    fs.appendFileSync(approvalsFile, bumpEntry + '\n', 'utf8');

    const relExpected = `${relDir}/expected.json`;
    const relApprovals = `${relDir}/approvals.jsonl`;
    // 보관 파일도 git add
    const archiveRel = fromVersion > 0
      ? `${relDir}/expected.v${fromVersion}.json`
      : null;
    if (archiveRel) await git(['add', archiveRel], CHANNEL_DIR);
    await git(['add', relExpected], CHANNEL_DIR);
    await git(['add', relApprovals], CHANNEL_DIR);

    const statusR = await git(['status', '--porcelain'], CHANNEL_DIR);
    if (!statusR.stdout) return { path_id: pathId, pushed: false, note: 'nothing to commit', from: fromVersion, to: toVersion };

    const commitR = await git(['commit', '-m', `expected: ${safeId} bump v${fromVersion}->v${toVersion}`], CHANNEL_DIR);
    if (commitR.code !== 0) {
      console.error('[channel] expected bump commit 실패:', gitBrief(commitR));
      return { path_id: pathId, pushed: false, error: 'commit failed', from: fromVersion, to: toVersion };
    }

    const pushResult = await tryPush();
    if (!pushResult.ok) {
      console.warn('[channel] expected bump push 실패 — 로컬 커밋 보존');
      return { path_id: pathId, pushed: false, error: pushResult.error, from: fromVersion, to: toVersion };
    }
    return { path_id: pathId, pushed: true, from: fromVersion, to: toVersion };
  });
}

// 첨부 파일 이름 — 폴더를 벗어나거나 겹치지 않게 순번을 붙인다.
function attachmentFileName(i, name) {
  const safe = path.basename(String(name || 'file')).normalize('NFC').replace(/[^\p{L}\p{N}._-]+/gu, '_').replace(/^\.+/, '').slice(-80) || 'file';
  return `${i + 1}-${safe}`;
}

/**
 * 저장소에 있는 말풍선을 최신순으로 읽는다 (새로고침 뒤 다시 보기용 · 네트워크 안 씀).
 * attachments[].file 은 readBubbleFile 로 읽을 이름이다.
 */
export function listBubbles(limit = 30) {
  const latest = new Map(); // 같은 번호는 가장 높은 판 하나 · 같은 판이면 새 자리 것 (옛 자리부터 읽는다)
  for (const { abs: dir, legacy } of readPlaces('bubbles').reverse()) {
    for (const f of fs.readdirSync(dir).filter((x) => /^BB-.*\.json$/.test(x))) {
      const b = readJson(path.join(dir, f));
      if (b && ownedBy(b, legacy) && !((latest.get(b.id)?.revision ?? 1) > (b.revision ?? 1))) latest.set(b.id, b);
    }
  }
  return [...latest.values()]
    .sort((a, b) => String(b.at).localeCompare(String(a.at)))
    .slice(0, limit);
}

/** 말풍선 첨부 파일의 절대 경로. 저장소 밖을 가리키거나 없으면 null. */
export function bubbleFilePath(bubbleId, file) {
  if (!/^BB-[\w-]+$/.test(bubbleId)) return null;
  const dir = channelFile('bubbles', 'files', bubbleId);
  const abs = path.resolve(dir, file);
  return abs.startsWith(dir + path.sep) && fs.existsSync(abs) ? abs : null;
}

// 한 말풍선의 모든 판 (처음 판이 앞). test = true 면 _test/ 자리 (undefined = SIM_CHANNEL_TEST 따름).
function bubbleRevisions(id, test) {
  if (!/^BB-[\w-]+$/.test(id ?? '')) return [];
  const byRev = new Map(); // 같은 판이 두 자리에 있으면 새 자리 것
  for (const { abs: dir, legacy } of readPlaces('bubbles', { test }).reverse()) {
    for (const f of fs.readdirSync(dir).filter((x) => x === id + '.json' || (x.startsWith(id + '.v') && /\.v\d+\.json$/.test(x)))) {
      const r = readJson(path.join(dir, f));
      if (r && ownedBy(r, legacy)) byRev.set(r.revision ?? 1, r);
    }
  }
  return [...byRev.values()].sort((a, b) => (a.revision ?? 1) - (b.revision ?? 1));
}

// 이 말풍선이 쓰일 자리 — 이미 있는 말풍선의 새 판은 처음 판이 있는 자리에 (옛 자리 기록은 이관 스크립트가 옮긴다).
const bubbleSubdir = (id, test) => channelRelAt(test, 'bubbles', ...(id ? [id + '.json'] : []));
const bubbleDirOf = (id, test) => (id ? path.dirname(bubbleSubdir(id, test)) : bubbleSubdir(null, test));

// 말풍선 파일(+첨부)을 쓰고 git add 한다. 커밋은 부른 쪽이 한다.
// opts.test = true → 이 말풍선만 _test/ 자리 (M0-1217-X · 설계심 "시험으로 보내기" · 감시 장치가 일감으로 안 집는다).
async function writeBubble(bubbleRecord, files = [], opts = {}) {
  const test = opts?.test === true ? true : undefined; // undefined = 예전대로 SIM_CHANNEL_TEST 를 따른다
  // record.id 가 있고 저장소에도 있으면 같은 말풍선의 새 판 — 옛 파일은 그대로 두고 <id>.v<n>.json 을 더한다.
  const prev = bubbleRevisions(bubbleRecord.id, test);
  const subdir = bubbleDirOf(prev.length ? bubbleRecord.id : null, test);
  fs.mkdirSync(path.join(CHANNEL_DIR, subdir), { recursive: true });
  const bubble_id = prev.length ? bubbleRecord.id : makeBubbleId();
  const revision = prev.length ? Math.max(...prev.map((r) => r.revision ?? 1)) + 1 : 1;
  const mark = revision > 1 ? `v${revision}-` : '';

  const attachments = files.map((f, i) => ({ name: f.name, type: f.type, file: mark + attachmentFileName(i, f.name) }));
  const filesRel = path.join(subdir, 'files', bubble_id);
  if (files.length > 0) {
    fs.mkdirSync(path.join(CHANNEL_DIR, filesRel), { recursive: true });
    files.forEach((f, i) => fs.copyFileSync(f.path, path.join(CHANNEL_DIR, filesRel, attachments[i].file)));
  }
  const record = {
    ...withApp(bubbleRecord), id: bubble_id, ...(test ? { test: true } : {}), ...(files.length > 0 ? { attachments } : {}),
    // at 은 처음 단 때 그대로 (목록 순서) · edited_at 이 이번 판의 시각
    ...(revision > 1 ? { at: prev[0].at, revision, edited_at: bubbleRecord.at } : {}),
  };
  const relFile = path.join(subdir, bubble_id + (revision > 1 ? `.v${revision}` : '') + '.json');
  fs.writeFileSync(path.join(CHANNEL_DIR, relFile), JSON.stringify(record, null, 2));
  await git(['add', relFile], CHANNEL_DIR);
  if (files.length > 0) await git(['add', '-f', filesRel], CHANNEL_DIR);
  return bubble_id;
}

// 스테이지된 것을 커밋하고 올린다. 못 올려도 로컬 커밋은 남아 다음 저장·기동 때 다시 올라간다.
async function commitAndPush(message) {
  const statusR = await git(['status', '--porcelain'], CHANNEL_DIR);
  if (!statusR.stdout) return { pushed: false, note: 'nothing to commit' };
  const commitR = await git(['commit', '-m', message], CHANNEL_DIR);
  if (commitR.code !== 0) {
    console.error('[channel] commit 실패:', gitBrief(commitR));
    return { pushed: false, error: 'commit failed' };
  }
  const pushResult = await tryPush();
  if (!pushResult.ok) {
    console.warn('[channel] push 실패 — 로컬 커밋 보존, 다음 저장 시 재시도');
    return { pushed: false, error: pushResult.error };
  }
  return { pushed: true };
}

/**
 * 말풍선 1건을 채널 저장소에 커밋·push 한다.
 * @param {object} bubbleRecord
 * @param {{name:string, type:string, path:string}[]} [files] 같이 저장할 첨부 (bubbles/files/<id>/)
 * @param {{test?:boolean}} [opts] test = true → 채널 _test/ 자리에 저장 (새 자리 bubbles/<app>/_test/ · 옛 자리 bubbles/_test/)
 *   · 기록에 test: true. 감시 장치(scripts/sim-channel-watch.mjs)는 _test/ 를 읽지 않으므로 일감이 생기지 않는다.
 *   · 안 주면 예전 그대로 (SIM_CHANNEL_TEST=1 이면 _test/).
 */
export async function saveBubble(bubbleRecord, files = [], opts = {}) {
  return enqueue(async () => {
    if (!(await ensureClone())) return { bubble_id: null, pushed: false, error: 'clone failed' };
    const screen = String(bubbleRecord.screen ?? bubbleRecord.step_id ?? bubbleRecord.path_id ?? 'unknown');
    const bubble_id = await writeBubble(bubbleRecord, files, opts);
    return { bubble_id, ...(await commitAndPush(`bubble${opts?.test === true ? ' (test)' : ''}: ${bubble_id} ${screen}`)) };
  });
}

// ─────────────────── M0-1217-PB (설계심 범용화 U1): 채널 자리를 앱별로 ───────────────────
// 새 자리 = <종류>/<앱>/[_test/]…  ·  옛 자리 = <종류>/[_test/]…  (앱 = setChannelApp 으로 정한 어댑터 id · 코어에 앱 이름 없음)
// 쓰기: SIM_CHANNEL_LAYOUT=app 일 때만 새 자리 (기본 꺼짐 — 감시 장치 · sim-reply 가 아직 옛 자리만 읽는다).
// 읽기: 새 자리 + 옛 자리. 옛 자리 기록은 app_id 가 있으면 그 앱 것 · 없으면 legacy_flat 을 선언한 어댑터 것.
const CHANNEL_APP = { id: null, legacyFlat: false };

/**
 * 이 서버(또는 시험)가 쓰는 어댑터를 정한다. 서버 = 설정의 id · 설정의 channel.legacy_flat.
 * 안 부르면(id 없음) 예전과 똑같이 옛 자리만 쓰고 읽는다.
 * @param {string|null} id 어댑터 id
 * @param {{legacy_flat?:boolean}} [opts] 설정의 channel 칸 그대로
 */
export function setChannelApp(id, opts = {}) {
  if (id != null && !(typeof id === 'string' && SAFE_ID.test(id) && !id.startsWith('_'))) throw new Error(`채널 앱 id 가 맞지 않음: ${id}`);
  CHANNEL_APP.id = id ?? null;
  CHANNEL_APP.legacyFlat = opts?.legacy_flat === true;
}
export const channelApp = () => ({ ...CHANNEL_APP });
const appLayout = () => Boolean(CHANNEL_APP.id) && (process.env.SIM_CHANNEL_LAYOUT ?? '').trim() === 'app';
const testPart = (test = isTestChannel()) => (test ? ['_test'] : []);
const newRel = (top, rest, test) => path.join(top, CHANNEL_APP.id, ...testPart(test), ...rest);
const oldRel = (top, rest, test) => path.join(top, ...testPart(test), ...rest);
const has = (rel) => fs.existsSync(path.join(CHANNEL_DIR, rel));

/** 기록에 앱 칸을 더한다 (앱을 정했을 때만 · 이미 있으면 그대로 · 스위치와 상관없이). */
export const withApp = (rec) => (CHANNEL_APP.id && rec && typeof rec === 'object' && !Array.isArray(rec) && rec.app_id == null ? { ...rec, app_id: CHANNEL_APP.id } : rec);

/** 옛 자리(legacy) 에서 읽은 기록이 이 앱 것인가. 새 자리 것은 언제나 이 앱 것. */
export const ownedBy = (rec, legacy) => !legacy || !CHANNEL_APP.id || (rec?.app_id != null ? rec.app_id === CHANNEL_APP.id : CHANNEL_APP.legacyFlat);

/** 읽을 자리 목록 (있는 폴더만 · 새 자리가 앞). */
function readPlaces(top, { test } = {}) {
  const rels = CHANNEL_APP.id ? [[newRel(top, [], test), false], [oldRel(top, [], test), true]] : [[oldRel(top, [], test), true]];
  return rels.filter(([rel]) => has(rel)).map(([rel, legacy]) => ({ rel, abs: path.join(CHANNEL_DIR, rel), legacy }));
}

/** <종류>/ 아래 기록 폴더들 (id/<meta>) — 새 자리 우선 · 중복 없이 · 다른 앱 것 제외. */
function ownRecords(top, metaFile, opts) {
  const seen = new Map();
  for (const { abs, legacy } of readPlaces(top, opts)) {
    for (const id of fs.readdirSync(abs)) {
      if (!SAFE_ID.test(id) || id.startsWith('_') || seen.has(id)) continue;
      const meta = readJson(path.join(abs, id, metaFile));
      // 기록 파일이 없는 폴더(= 다른 앱의 자리 등)는 기록이 아니다 · need 를 주면 그 파일이 있는 폴더는 기록 파일 없이도 (예전 loadApprovedSpecs)
      if (meta ? !ownedBy(meta, legacy) : !(opts?.need && fs.existsSync(path.join(abs, id, opts.need)) && ownedBy({}, legacy))) continue;
      seen.set(id, { id, abs: path.join(abs, id), meta, legacy });
    }
  }
  return [...seen.values()];
}

/**
 * 채널 안의 자리. 시험 모드(SIM_CHANNEL_TEST)면 _test/ 밑으로 간다 — bubbles · paths · fails 와 같은 규칙.
 * 앱을 정했으면: 이미 있는 것(파일 · 또는 첫 칸의 기록 폴더)은 그 자리(새 자리 우선 · 다음 옛 자리) ·
 * 없는 것은 쓰는 자리(스위치 켜짐 = <top>/<app>/[_test/]… · 꺼짐 = 옛 자리). 읽기와 쓰기가 같은 자리를 가리킨다.
 */
export const channelRel = (top, ...rest) => channelRelAt(undefined, top, ...rest);
// test: true → 이 호출만 _test/ · undefined → SIM_CHANNEL_TEST 를 따른다 (호출 단위 옵션 · M0-1217-X).
function channelRelAt(test, top, ...rest) {
  if (!CHANNEL_APP.id) return oldRel(top, rest, test);
  const fresh = newRel(top, rest, test), old = oldRel(top, rest, test);
  if (rest.length) {
    if (has(fresh)) return fresh;
    if (has(old)) return old;
    if (rest.length > 1) {
      if (has(newRel(top, rest.slice(0, 1), test))) return fresh;
      if (has(oldRel(top, rest.slice(0, 1), test))) return old;
    }
  }
  return appLayout() ? fresh : old;
}
export const channelFile = (top, ...rest) => path.join(CHANNEL_DIR, channelRel(top, ...rest));

/**
 * 채널을 바꾸는 일 한 번 = 커밋 1개 (store/ 의 화면별 파일이 쓴다 · M3-1213-T).
 * write 는 channelFile 로 파일을 쓰거나 지우고, 건드린 자리(channelRel)들을 돌려준다. 안 하기로 했으면 { refuse: '이유' }.
 * @param {string} message 커밋 글
 * @param {() => string[]|{refuse:string}|Promise<string[]|{refuse:string}>} write
 * @returns {Promise<{ok:boolean, pushed:boolean, error?:string, note?:string}>} ok = 이 컴퓨터에 남음 · pushed = 오케에게 감
 */
export async function changeChannel(message, write) {
  return enqueue(async () => {
    if (!(await ensureClone())) return { ok: false, pushed: false, error: 'clone failed' };
    const touched = await write();
    if (!Array.isArray(touched)) return { ok: false, pushed: false, error: touched?.refuse ?? '바꾼 자리를 알려 주지 않음' };
    const added = await git(['add', '-A', '--', ...touched], CHANNEL_DIR);
    if (added.code !== 0) return { ok: false, pushed: false, error: maskPaths(added.stderr).slice(0, 300) };
    const done = await commitAndPush(message);
    return { ok: done.error !== 'commit failed', ...done };
  });
}

// ─────────────────── M3-1212-E: 실패 케이스 · 경로 목록 ───────────────────
const isTestChannel = () => (process.env.SIM_CHANNEL_TEST ?? '').trim() === '1';
const SAFE_ID = /^[\w-]{1,80}$/;

export function readJson(abs) {
  try { return JSON.parse(fs.readFileSync(abs, 'utf8')); } catch { return null; }
}
function readTrace(abs) {
  try { return fs.readFileSync(abs, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; }
}

/**
 * 실패로 종료한 경로를 fails/<FC-id>/ 에 저장한다 (정답지 paths/ 는 건드리지 않는다).
 * 아직 안 보낸 말풍선도 bubbles/ 에 같이 넣어 커밋 1건으로 올린다.
 *
 * @param {{ caseJson:object, traceSteps:object[], bubbles:{ entry:object, record?:object, files?:object[], photo?:string|null }[] }} opts
 *   photo = 말풍선을 단 순간의 사진 파일 → fails/<FC-id>/<말풍선>.webp 로 옮기고 entry.photo 에 그 이름을 적는다 (없으면 null)
 *   entry = case.json 에 들어갈 말풍선 · record 가 있으면 새 말풍선이라 bubbles/ 에도 저장하고 그 id 를 entry.id 로 쓴다
 * @returns {Promise<{case_id:string|null, pushed:boolean, error?:string}>}
 */
export async function saveFailure({ caseJson, traceSteps, bubbles }) {
  return enqueue(async () => {
    if (!(await ensureClone())) return { case_id: null, pushed: false, error: 'clone failed' };
    const case_id = makeBubbleId().replace(/^BB-/, 'FC-');
    const entries = [];
    const relDir = channelRel('fails', case_id);
    fs.mkdirSync(path.join(CHANNEL_DIR, relDir), { recursive: true });
    for (const { entry, record, files, photo } of bubbles) {
      const id = record ? await writeBubble({ ...record, ...(entry.kind === 'tool' ? {} : { fail_case_id: case_id }) }, files) : entry.id;
      if (entry.kind === 'tool') continue; // 설계심 도구 문제는 제품 실패 케이스에 넣지 않는다
      entries.push({ ...entry, id, photo: copyPhoto(photo, relDir, id) });
    }
    fs.writeFileSync(path.join(CHANNEL_DIR, relDir, 'case.json'), JSON.stringify(withApp({ id: case_id, ...caseJson, bubbles: entries }), null, 2));
    fs.writeFileSync(path.join(CHANNEL_DIR, relDir, 'trace.jsonl'), traceSteps.map((s) => JSON.stringify(s) + '\n').join(''));
    await git(['add', '-f', relDir], CHANNEL_DIR); // 사진은 무시 목록에 걸릴 수 있다
    const done = await commitAndPush(`fail: ${case_id} 말풍선 ${entries.length}`);
    return { case_id: done.error === 'commit failed' ? null : case_id, ...done };
  });
}

// 사진을 못 옮겨도 케이스는 저장한다.
function copyPhoto(from, relDir, id) {
  if (!from || !SAFE_ID.test(id ?? '')) return null;
  try { fs.copyFileSync(from, path.join(CHANNEL_DIR, relDir, id + '.webp')); return id + '.webp'; } catch { return null; }
}

// 실패 케이스를 다시 걸을 수 없는 이유 — replay/fail-case.mjs 가 걷지 않는 것과 같은 말로.
function caseGaps(meta, id) {
  if (!meta.replay) return ['시작 상태를 저장하지 않은 옛 기록 — 다시 걷고 실패로 저장해야 함'];
  const steps = readTrace(channelFile('fails', id, 'trace.jsonl'));
  const gaps = replayGaps({ replay: meta.replay, steps });
  if (meta.replay.seed?.dev_db_copy) gaps.push('개발 DB 복사본에서 걸은 길 — 시드 DB 에 그 상품이 없음');
  if (steps.some((s) => s.private === 'pin')) gaps.push('PIN 을 누른 길 — 새 DB 에 넣을 시험용 PIN 이 없음');
  return gaps;
}
const REVERTED = '승인했다가 실패로 되돌린 옛 기록이라 말풍선의 정답이 없음 — 다시 걷고 실패로 저장해야 함';

/** 정답지(approved)와 오답지(failed) 목록 — 최신순 · 네트워크 안 씀. */
export function listPaths() {
  const bubbles = listBubbles(Infinity);
  const approved = [], failed = [];
  for (const { id, abs, meta: p } of ownRecords('paths', 'path.json')) {
    if (p.status === 'withdrawn') continue; // withdrawn = ✓ 를 되돌려 내린 정답지 (promote.mjs) — 케이스는 오답지에 그대로 있다
    const bad = p.status === 'failed';
    (bad ? failed : approved).push({
      id, kind: 'path', at: (bad && p.failed_at) || p.approved_at, flow: p.flow ?? null, name: p.name ?? id, steps: p.step_count ?? null,
      bubbles: (p.bubble_ids ?? []).filter((b) => bubbles.some((x) => x.id === b)).length,
      state: bad ? p.fail_state ?? 'sent' : 'approved',
      ...(bad ? { replay_gaps: [REVERTED] } : { replay_gaps: replayGaps({ replay: p.replay, steps: p.replay ? readTrace(path.join(abs, 'trace.jsonl')) : [] }) }),
    });
  }
  for (const { id, meta: c } of ownRecords('fails', 'case.json')) {
    failed.push({ id, kind: 'case', at: c.at, flow: c.flow ?? null, name: c.name ?? id, steps: c.step_count ?? null, bubbles: c.bubbles?.length ?? 0, state: c.state ?? 'sent', replay_gaps: caseGaps(c, id) });
  }
  const newest = (a, b) => String(b.at).localeCompare(String(a.at));
  return { approved: approved.sort(newest), failed: failed.sort(newest) };
}

/** 목록 한 줄의 걸은 순서 + 말풍선 (읽기 전용 다시 보기). */
export function loadPathRecord(kind, id) {
  if (!SAFE_ID.test(id) || id === '_test') return null;
  const dir = channelFile(kind === 'case' ? 'fails' : 'paths', id);
  const meta = readJson(path.join(dir, kind === 'case' ? 'case.json' : 'path.json'));
  if (!meta || !ownedBy(meta, !dir.startsWith(path.join(CHANNEL_DIR, kind === 'case' ? 'fails' : 'paths', String(CHANNEL_APP.id)) + path.sep))) return null;
  const all = listBubbles(Infinity);
  return {
    meta, trace: readTrace(path.join(dir, 'trace.jsonl')),
    bubbles: kind === 'case' ? (meta.bubbles ?? []).map((b) => ({ ...b, attachments: all.find((x) => x.id === b.id)?.attachments })) : (meta.bubble_ids ?? []).map((b) => all.find((x) => x.id === b)).filter(Boolean),
  };
}

/** 이 경로의 정답지가 실패로 되돌려졌으면 참. */
export const isFailedPath = (pathId) => readJson(channelFile('paths', String(pathId), 'path.json'))?.status === 'failed';
