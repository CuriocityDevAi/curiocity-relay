// sim/core/store/channel.mjs
// R-α6: 말풍선을 비공개 채널 저장소(curiocity-sim-channel)에 로컬 커밋·push.
//
// 환경변수:
//   SIM_CHANNEL         "off" → 비활성 (기본: on)
//   SIM_CHANNEL_DIR     로컬 clone 경로 (기본: ~/projects/curiocity-sim-channel)
//   SIM_CHANNEL_REPO    clone URL (기본: git@github.com:CuriocityDevAi/curiocity-sim-channel.git)
//   SIM_CHANNEL_TEST    "1" → bubbles/_test/ 에 저장 (기본: bubbles/)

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

async function tryPush() {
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
