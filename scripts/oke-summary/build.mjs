#!/usr/bin/env node
// scripts/oke-summary/build.mjs  M2-1202-J
// 오케 요약 파일 빌더 — 오케가 한 번에 읽을 수 있는 oke-summary.json 생성
// 결과를 ~/.hub-runner/status-wt/oke-summary.json 에 쓰고 runner-status 브랜치에 push.

import { execFileSync } from 'node:child_process';
import {
  existsSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_RELAY_ROOT = join(HERE, '..', '..');
const DEFAULT_STATUS_WT = join(homedir(), '.hub-runner', 'status-wt');
const DEFAULT_REPORTS_HOME = join(homedir(), '.hub-runner', 'reports');
const DEFAULT_LAUNCHD_ERR_LOG = join(homedir(), '.hub-runner', 'launchd.err.log');

const QUEUE_HUBS = ['m0', 'm1', 'm2', 'm3', 'r0'];
const PROMPT_ID_RE = /^([MRTNK]\d-\d{4}-[A-Z]+)$/;
const REPOS = [
  'CuriocityDevAi/curiocity-relay',
  'CuriocityDevAi/storeport',
  'CuriocityDevAi/agilo-medusa-pos-fork',
];
const MAX_SIZE = 8 * 1024;

function safeRead(path) {
  if (!existsSync(path)) return null;
  try { return readFileSync(path, 'utf8'); } catch { return null; }
}

function safeJson(path) {
  const s = safeRead(path);
  if (!s) return null;
  try { return JSON.parse(s); } catch { return null; }
}

function repoShort(repo) {
  const last = repo.split('/').pop();
  if (last === 'curiocity-relay') return 'relay';
  if (last.endsWith('-fork')) return 'fork';
  return 'storeport';
}

function extractHubFromId(id) {
  const m = String(id || '').match(/^([A-Za-z])(\d)/);
  if (!m) return null;
  return m[1].toLowerCase() + m[2];
}

function sanitizeSecrets(str) {
  return str
    .replace(/https?:\/\/[^@\s]*:[^@\s]*@/g, 'https://***@')
    .replace(/token=[a-zA-Z0-9_\-]+/gi, 'token=***')
    .replace(/Bearer\s+[a-zA-Z0-9_\-\.]+/gi, 'Bearer ***');
}

// --- hubs: all.json 재사용 ---
export function buildHubs(allJson) {
  if (!allJson?.hubs) return {};
  const now = Date.now();
  const out = {};
  for (const [hub, h] of Object.entries(allJson.hubs)) {
    if (!h.current) {
      out[hub] = { id: null, state: 'idle' };
      continue;
    }
    const startedAt = h.started_at ? new Date(h.started_at).getTime() : null;
    const wallMin = startedAt ? Math.round((now - startedAt) / 60_000) : null;
    out[hub] = {
      id: h.current,
      state: 'running',
      wall_min: wallMin,
      awake_s: h.awake_s ?? null,
      stuck: h.stuck ? { kind: h.stuck.kind, line: (h.stuck.line || '').slice(0, 80) } : null,
    };
  }
  return out;
}

// --- landed: 최근 6시간 done/blocked claim ---
export function buildLanded({ claimsDir, reportsHome } = {}) {
  claimsDir = claimsDir ?? join(DEFAULT_RELAY_ROOT, 'status', 'claims');
  reportsHome = reportsHome ?? DEFAULT_REPORTS_HOME;

  if (!existsSync(claimsDir)) return [];
  const cutoff = Date.now() - 6 * 60 * 60 * 1000;
  const out = [];
  let files;
  try { files = readdirSync(claimsDir); } catch { return []; }
  for (const f of files) {
    if (!f.endsWith('.json')) continue;
    const claim = safeJson(join(claimsDir, f));
    if (!claim) continue;
    if (!['done', 'blocked'].includes(claim.state)) continue;
    const at = claim.at ? new Date(claim.at).getTime() : 0;
    if (at < cutoff) continue;
    const id = claim.id || claim.round || f.replace(/\.json$/, '');
    const hub = extractHubFromId(id) || '';
    const reportPath = join(reportsHome, hub, id, 'report.md');
    let firstLine = '';
    if (existsSync(reportPath)) {
      const content = safeRead(reportPath) || '';
      firstLine = (content.split('\n').find(l => l.trim()) || '').slice(0, 200);
    }
    // PR URL: search note field + report first line
    const noteStr = claim.note || claim.notes || '';
    const prMatch = (noteStr + '\n' + firstLine).match(/https:\/\/github\.com\/[^\s)>]+\/pull\/\d+/);
    const pr_url = prMatch ? prMatch[0] : null;
    out.push({ id, at: claim.at, state: claim.state, report_first_line: firstLine, pr_url });
  }
  out.sort((a, b) => (b.at > a.at ? 1 : -1));
  return out;
}

// --- prs: gh pr list for 3 repos ---
export function buildPrs() {
  const out = [];
  for (const repo of REPOS) {
    let prs = [];
    try {
      const raw = execFileSync('gh', [
        'pr', 'list', '--repo', repo, '--state', 'open',
        '--json', 'number,title,headRefName,reviews,statusCheckRollup',
        '--limit', '10',
      ], { timeout: 15_000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      prs = JSON.parse(raw);
    } catch { prs = []; }
    for (const pr of prs) {
      const review = (pr.reviews || []).find(r => r.state === 'APPROVED' || r.state === 'CHANGES_REQUESTED');
      const r0 = review ? review.state : '없음';
      const checks = pr.statusCheckRollup || [];
      let ci = 'pending';
      if (checks.length) {
        const states = checks.map(c => c.state || c.conclusion || '');
        if (states.some(s => /failure/i.test(s))) ci = 'failure';
        else if (states.length && states.every(s => /success/i.test(s))) ci = 'success';
      }
      out.push({
        ref: `${repoShort(repo)}#${pr.number}`,
        title: (pr.title || '').slice(0, 60),
        head: pr.headRefName || '',
        r0,
        ci,
      });
    }
  }
  return out;
}

// --- main_ci: 3 리포 main 최신 CI ---
export function buildMainCi() {
  const out = [];
  for (const repo of REPOS) {
    const branch = repo.includes('agilo') ? 'master' : 'main';
    let entry = { repo: repoShort(repo), branch, conclusion: null, workflow: null, failed_job: null };
    try {
      const raw = execFileSync('gh', [
        'run', 'list', '--repo', repo, '--branch', branch,
        '--limit', '1', '--json', 'conclusion,name,updatedAt',
      ], { timeout: 15_000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      const runs = JSON.parse(raw);
      if (runs.length) {
        const run = runs[0];
        entry.conclusion = run.conclusion || 'in_progress';
        entry.workflow = (run.name || '').slice(0, 60);
      }
    } catch {}
    out.push(entry);
  }
  return out;
}

// --- runner_log: launchd.err.log 최근 30분 중 에러 줄 최대 10개 ---
export function buildRunnerLog({ logPath } = {}) {
  logPath = logPath ?? DEFAULT_LAUNCHD_ERR_LOG;
  const content = safeRead(logPath);
  if (!content) return [];
  const cutoff = Date.now() - 30 * 60 * 1000;
  const ERROR_RE = /멈춤 감지|blocked|실패|error/i;
  const out = [];
  for (const line of content.split('\n')) {
    if (!line.trim()) continue;
    const tsMatch = line.match(/(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?)/);
    if (tsMatch) {
      const ts = tsMatch[1].endsWith('Z') ? tsMatch[1] : tsMatch[1] + 'Z';
      if (new Date(ts).getTime() < cutoff) continue;
    }
    if (!ERROR_RE.test(line)) continue;
    out.push(sanitizeSecrets(line).slice(0, 160));
    if (out.length >= 10) break;
  }
  return out;
}

// --- ports: 8093/8095 lsof ---
export function buildPorts() {
  const out = {};
  for (const port of [8093, 8095]) {
    try {
      const raw = execFileSync('lsof', ['-iTCP:' + port, '-sTCP:LISTEN', '-n', '-P'], {
        timeout: 5_000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
      });
      const lines = raw.trim().split('\n').filter(l => l && !l.startsWith('COMMAND'));
      if (lines.length) {
        const parts = lines[0].split(/\s+/);
        out[port] = { listen: true, pid: parts[1] || '', cmd: lines[0].slice(0, 60) };
      } else {
        out[port] = { listen: false };
      }
    } catch {
      out[port] = { listen: false };
    }
  }
  return out;
}

// --- queue: unclaimed IDs ---
export function buildQueue({ queueRoot, claimsDir } = {}) {
  queueRoot = queueRoot ?? join(DEFAULT_RELAY_ROOT, 'queue');
  claimsDir = claimsDir ?? join(DEFAULT_RELAY_ROOT, 'status', 'claims');

  const claimed = new Set();
  if (existsSync(claimsDir)) {
    try {
      for (const f of readdirSync(claimsDir)) {
        if (f.endsWith('.json')) claimed.add(f.replace(/\.json$/, ''));
      }
    } catch {}
  }
  const unclaimed = [];
  for (const hub of QUEUE_HUBS) {
    const hubDir = join(queueRoot, hub);
    if (!existsSync(hubDir)) continue;
    let files;
    try { files = readdirSync(hubDir); } catch { continue; }
    for (const f of files) {
      if (!f.endsWith('.md')) continue;
      if (f.endsWith('-report.md') || f.endsWith('-selftest.md')) continue;
      const id = f.replace(/\.md$/, '');
      if (!PROMPT_ID_RE.test(id)) continue;
      if (!claimed.has(id)) unclaimed.push(id);
    }
  }
  return unclaimed;
}

// --- trim to fit 8KB (pretty-printed) ---
function trimToSize(summary) {
  while (Buffer.byteLength(JSON.stringify(summary, null, 2), 'utf8') > MAX_SIZE) {
    if (summary.prs.length > 0) { summary.prs.pop(); continue; }
    if (summary.landed.length > 0) { summary.landed.pop(); continue; }
    if (summary.runner_log.length > 0) { summary.runner_log.pop(); continue; }
    break;
  }
}

// --- push to runner-status via status-wt ---
function pushToRunnerStatus(statusWtPath) {
  try {
    execFileSync('git', ['-C', statusWtPath, 'add', 'oke-summary.json'], { stdio: 'pipe' });
    const staged = execFileSync('git', ['-C', statusWtPath, 'diff', '--cached', '--name-only'], {
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
    if (!staged) return;
    let hasCommit = false;
    try {
      execFileSync('git', ['-C', statusWtPath, 'rev-parse', 'HEAD'], { stdio: 'pipe' });
      hasCommit = true;
    } catch {}
    if (hasCommit) {
      execFileSync('git', ['-C', statusWtPath, 'commit', '--amend', '--no-edit'], { stdio: 'pipe' });
    } else {
      execFileSync('git', ['-C', statusWtPath, 'commit', '-m', 'feat: oke-summary.json'], { stdio: 'pipe' });
    }
    execFileSync('git', ['-C', statusWtPath, 'push', '--force', 'origin', 'runner-status:runner-status'], {
      stdio: 'pipe',
    });
    console.log('[oke-summary] pushed to runner-status');
  } catch (e) {
    console.error('[oke-summary] push failed:', e.message);
  }
}

// --- main ---
export async function buildSummary({ statusWtPath, relayRoot, reportsHome, logPath } = {}) {
  statusWtPath = statusWtPath ?? DEFAULT_STATUS_WT;
  relayRoot = relayRoot ?? DEFAULT_RELAY_ROOT;
  reportsHome = reportsHome ?? DEFAULT_REPORTS_HOME;
  logPath = logPath ?? DEFAULT_LAUNCHD_ERR_LOG;

  const allJson = safeJson(join(statusWtPath, 'all.json'));
  const summary = {
    at: new Date().toISOString(),
    hubs: buildHubs(allJson),
    landed: buildLanded({ claimsDir: join(relayRoot, 'status', 'claims'), reportsHome }),
    prs: buildPrs(),
    main_ci: buildMainCi(),
    runner_log: buildRunnerLog({ logPath }),
    ports: buildPorts(),
    queue: buildQueue({ queueRoot: join(relayRoot, 'queue'), claimsDir: join(relayRoot, 'status', 'claims') }),
  };

  trimToSize(summary);

  const json = JSON.stringify(summary, null, 2);
  const size = Buffer.byteLength(json, 'utf8');
  const outputPath = join(statusWtPath, 'oke-summary.json');
  writeFileSync(outputPath, json, 'utf8');

  console.log(`[oke-summary] wrote ${size} bytes → ${outputPath}`);
  if (size > MAX_SIZE) console.error(`[oke-summary] WARN: size ${size} > 8KB`);

  return { summary, size, outputPath };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { size, outputPath } = await buildSummary();
  pushToRunnerStatus(DEFAULT_STATUS_WT);
  console.log(`[oke-summary] done · ${size} bytes · ${outputPath}`);
}
