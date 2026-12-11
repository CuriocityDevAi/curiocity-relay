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

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { spawn } from 'child_process';

const HOME = process.env.HOME ?? process.env.USERPROFILE ?? '';
const CHANNEL_DIR = process.env.SIM_CHANNEL_DIR
  ? path.resolve(process.env.SIM_CHANNEL_DIR)
  : path.join(HOME, 'projects', 'curiocity-sim-channel');
const CHANNEL_REPO = process.env.SIM_CHANNEL_REPO
  ?? 'git@github.com:CuriocityDevAi/curiocity-sim-channel.git';

// 직렬 큐 — 동시 git 작업 방지
let _queue = Promise.resolve();
function enqueue(fn) {
  const task = _queue.then(fn);
  _queue = task.catch(() => {});
  return task;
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

function git(args, cwd) {
  return new Promise(resolve => {
    const proc = spawn('git', args, { cwd });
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
    console.error('[channel] clone 실패:', r.stderr);
    return false;
  }
  return true;
}

// M2-1211-F (계획 S4): 상시 서버(Air)와 MBP 로컬 설계심이 같은 채널에 동시에 쓸 수 있으므로
// push 전에 pull --rebase 로 원격 앞선 커밋을 먼저 받는다. 말풍선·경로 파일은 id 별 새 파일이라
// 충돌은 드물다. 충돌·원격 브랜치 없음 등으로 rebase 가 실패하면 abort 하고 그대로 push 를 시도
// (실패 시 기존처럼 pending 으로 남고 flushPending 이 다음 기동 때 재전송).
async function pullRebase() {
  const br = await git(['rev-parse', '--abbrev-ref', 'HEAD'], CHANNEL_DIR);
  const branch = br.code === 0 && br.stdout && br.stdout !== 'HEAD' ? br.stdout : 'main';
  const r = await git(['pull', '--rebase', '--autostash', '--quiet', 'origin', branch], CHANNEL_DIR);
  if (r.code !== 0) {
    await git(['rebase', '--abort'], CHANNEL_DIR);
    return { ok: false, error: (r.stderr || r.stdout || 'pull --rebase failed').slice(0, 300) };
  }
  return { ok: true };
}

async function tryPush() {
  await pullRebase();
  const r = await git(['push', 'origin', 'HEAD'], CHANNEL_DIR);
  if (r.code === 0) return { ok: true };
  return { ok: false, error: (r.stderr || r.stdout || 'push failed').slice(0, 300) };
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
    const p = path.join(CHANNEL_DIR, 'acks', id + '.json');
    if (fs.existsSync(p)) acked.push(id);
  }
  return { acked };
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

/**
 * 승인된 경로를 채널 저장소 paths/<path_id>/ 에 커밋·push 한다.
 *
 * @param {{ pathId:string, pathJson:object, traceSteps:object[], specContent:string, approvalEntry:object }} opts
 * @returns {Promise<{path_id:string, pushed:boolean, error?:string, note?:string}>}
 */
export async function savePath({ pathId, pathJson, traceSteps, specContent, approvalEntry }) {
  const isTest = (process.env.SIM_CHANNEL_TEST ?? '').trim() === '1';

  return enqueue(async () => {
    if (!(await ensureClone())) return { path_id: pathId, pushed: false, error: 'clone failed' };

    const safePathId = String(pathId).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
    const relDir = isTest ? `paths/_test/${safePathId}` : `paths/${safePathId}`;
    const absDir = path.join(CHANNEL_DIR, relDir);
    fs.mkdirSync(absDir, { recursive: true });

    const pathJsonStr = JSON.stringify(pathJson ?? {}, null, 2);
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
      console.error('[channel] path commit 실패:', commitR.stderr);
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

    const pathsDir = path.join(CHANNEL_DIR, 'paths');
    if (!fs.existsSync(pathsDir)) return { count: 0 };

    fs.mkdirSync(outDir, { recursive: true });
    let count = 0;
    for (const name of fs.readdirSync(pathsDir).sort()) {
      if (name === '_test' || name.startsWith('.')) continue;
      const specSrc = path.join(pathsDir, name, 'spec.mjs');
      if (!fs.existsSync(specSrc)) continue;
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
  const isTest = (process.env.SIM_CHANNEL_TEST ?? '').trim() === '1';

  return enqueue(async () => {
    if (!(await ensureClone())) return { path_id: pathId, pushed: false, error: 'clone failed' };

    const safeId = String(pathId).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
    const relDir = isTest ? `paths/_test/${safeId}` : `paths/${safeId}`;
    const absDir = path.join(CHANNEL_DIR, relDir);
    fs.mkdirSync(absDir, { recursive: true });

    const content = JSON.stringify(expected ?? {}, null, 2);
    const relFile = `${relDir}/expected.json`;

    const check = checkPathContent([{ rel: relFile, content }]);
    if (!check.ok) return { path_id: pathId, pushed: false, error: check.error };

    fs.writeFileSync(path.join(CHANNEL_DIR, relFile), content, 'utf8');
    await git(['add', relFile], CHANNEL_DIR);

    const statusR = await git(['status', '--porcelain'], CHANNEL_DIR);
    if (!statusR.stdout) return { path_id: pathId, pushed: false, note: 'nothing to commit' };

    const commitR = await git(['commit', '-m', `expected: ${safeId} v${expected?.version ?? 1}`], CHANNEL_DIR);
    if (commitR.code !== 0) {
      console.error('[channel] expected commit 실패:', commitR.stderr);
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
  const isTest = (process.env.SIM_CHANNEL_TEST ?? '').trim() === '1';
  const safeId = String(pathId).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
  const relDir = isTest ? `paths/_test/${safeId}` : `paths/${safeId}`;
  const fp = path.join(CHANNEL_DIR, relDir, 'expected.json');
  if (!fs.existsSync(fp)) return null;
  try { return JSON.parse(fs.readFileSync(fp, 'utf8')); } catch { return null; }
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
  const isTest = (process.env.SIM_CHANNEL_TEST ?? '').trim() === '1';

  return enqueue(async () => {
    if (!(await ensureClone())) return { path_id: pathId, pushed: false, error: 'clone failed' };

    const safeId = String(pathId).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
    const relDir = isTest ? `paths/_test/${safeId}` : `paths/${safeId}`;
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
    const newExpected = { ...next, version: toVersion };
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
      console.error('[channel] expected bump commit 실패:', commitR.stderr);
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

export async function saveBubble(bubbleRecord) {
  const isTest = (process.env.SIM_CHANNEL_TEST ?? '').trim() === '1';

  return enqueue(async () => {
    if (!(await ensureClone())) {
      return { bubble_id: null, pushed: false, error: 'clone failed' };
    }

    const bubble_id = makeBubbleId();
    const screen = String(bubbleRecord.screen ?? bubbleRecord.step_id ?? bubbleRecord.path_id ?? 'unknown');
    const subdir = isTest ? path.join('bubbles', '_test') : 'bubbles';
    const bubbleDir = path.join(CHANNEL_DIR, subdir);
    fs.mkdirSync(bubbleDir, { recursive: true });

    const record = { ...bubbleRecord, id: bubble_id };
    const relFile = path.join(subdir, bubble_id + '.json');
    const absFile = path.join(CHANNEL_DIR, relFile);
    fs.writeFileSync(absFile, JSON.stringify(record, null, 2));

    await git(['add', relFile], CHANNEL_DIR);

    const statusR = await git(['status', '--porcelain'], CHANNEL_DIR);
    if (!statusR.stdout) {
      return { bubble_id, pushed: false, note: 'nothing to commit' };
    }

    const msg = `bubble: ${bubble_id} ${screen}`;
    const commitR = await git(['commit', '-m', msg], CHANNEL_DIR);
    if (commitR.code !== 0) {
      console.error('[channel] commit 실패:', commitR.stderr);
      return { bubble_id, pushed: false, error: 'commit failed' };
    }

    // 이전에 쌓인 커밋도 함께 push (재시도)
    const pushResult = await tryPush();
    if (!pushResult.ok) {
      console.warn('[channel] push 실패 — 로컬 커밋 보존, 다음 저장 시 재시도');
      return { bubble_id, pushed: false, error: pushResult.error };
    }
    return { bubble_id, pushed: true };
  });
}
