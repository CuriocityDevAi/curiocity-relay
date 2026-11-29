// scripts/lib/ci-wait.mjs — M1-1130-G
//
// "허브가 CI 를 기다리느라 세션을 잡고 있지 않게" (ledger R3 · Kyu 05:52).
//
// 흐름:
//   1. 허브가 PR 생성 · 리포트 마지막에 CI-WAIT 블록을 쓰고 끝낸다.
//      예:
//        CI-WAIT:
//        - CuriocityDevAi/agilo-medusa-pos-fork#321
//        - CuriocityDevAi/storeport#1050
//        then: 다 초록이면 PR 머지 + 리허설 재실행
//      (`-` 줄은 PR 또는 run 참조. run 은 `<owner>/<repo>:run:<run_id>` 형식.)
//   2. 러너가 리포트 착지 시 parseCiWait() 결과가 있으면 claim 을 'done' 대신
//      'ci-wait' 로 올린다. 허브 세션은 즉시 해제 → 다음 큐 받을 수 있음.
//   3. 매 tick 마다 러너가 ci-wait claim 을 모아서 polling (MIN_INTERVAL_MS 가드로
//      claim 당 60s 이상 간격 유지). 전부 completed 가 되면 queue/<hub>/<ID>-ci.md
//      를 생성해 허브에 재투입 + claim 을 'done' 으로 올린다.
//   4. CI_WAIT_EXPIRY_MS (기본 90m) 넘게 안 끝나거나 cancelled 가 섞이면 'ci-wait-expired'.

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const CI_WAIT_MIN_INTERVAL_MS = 60 * 1000;
export const CI_WAIT_EXPIRY_MS = 90 * 60 * 1000;
export const CI_WAIT_FAIL_LOG_TAIL_LINES = 80;

const PR_RE = /^\s*-\s*([\w.\-]+\/[\w.\-]+)#(\d+)\s*$/;
const RUN_RE = /^\s*-\s*([\w.\-]+\/[\w.\-]+):run:(\d+)\s*$/;

/**
 * parseCiWait — 리포트 본문에서 CI-WAIT 블록을 뽑아낸다.
 * CI-WAIT 블록 끝 판정: 빈 줄 2회 · 문서 끝 · `##` 헤더 · 다른 최상위 키(`^\w+:`).
 * `then:` 는 블록 안의 어디에나 올 수 있고, 값은 그 줄 이후 다음 CI-WAIT 끝까지.
 *
 * @param {string} reportText
 * @returns {{targets:Array<{repo:string,pr?:number,run?:number}>,then:string|null}|null}
 */
export function parseCiWait(reportText) {
  if (!reportText || typeof reportText !== 'string') return null;
  const lines = reportText.split(/\r?\n/);
  const headerIdx = lines.findIndex((l) => /^CI-WAIT\s*:/i.test(l.trim()));
  if (headerIdx < 0) return null;

  const targets = [];
  let then = null;
  let thenCollecting = false;
  let blankStreak = 0;
  for (let i = headerIdx + 1; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    if (!line) {
      blankStreak++;
      if (blankStreak >= 2) break;
      continue;
    }
    blankStreak = 0;
    // 블록 종료 신호
    if (/^#{1,6}\s/.test(line)) break;
    const kv = line.match(/^([A-Za-z_][\w-]*)\s*:/);
    if (kv && !/^then$/i.test(kv[1]) && !/^-/.test(raw)) break;

    const prM = line.match(PR_RE);
    if (prM) {
      targets.push({ repo: prM[1], pr: parseInt(prM[2], 10) });
      thenCollecting = false;
      continue;
    }
    const runM = line.match(RUN_RE);
    if (runM) {
      targets.push({ repo: runM[1], run: parseInt(runM[2], 10) });
      thenCollecting = false;
      continue;
    }
    if (/^then\s*:/i.test(line)) {
      const val = line.replace(/^then\s*:/i, '').trim();
      then = val || null;
      thenCollecting = true;
      continue;
    }
    if (thenCollecting) {
      then = (then ? then + ' ' : '') + line;
    }
  }

  if (targets.length === 0) return null;
  return { targets, then };
}

/**
 * runGh — minimal `gh` CLI wrapper. 반환: { ok, stdout, stderr }.
 * 테스트에서는 ghFn 주입으로 교체.
 */
function runGh(args, { timeoutMs = 10_000 } = {}) {
  const r = spawnSync('gh', args, { stdio: ['ignore', 'pipe', 'pipe'], timeout: timeoutMs });
  const stdout = r.stdout?.toString() ?? '';
  const stderr = r.stderr?.toString() ?? '';
  return { ok: r.status === 0, stdout, stderr };
}

/**
 * checkCiWaitTargets — gh API 로 각 target 상태 조회.
 * @returns {{allDone:boolean,results:Array,failures:Array,cancelled:boolean}}
 *   results[i] = { target, status, conclusion, html_url, run_id, jobs:[{name,conclusion,id}] }
 *   failures[i] = { target, failed_jobs:[{name,id}], log_tails:[{job,tail}] }
 */
export function checkCiWaitTargets({ targets, ghFn = runGh } = {}) {
  const results = [];
  const failures = [];
  let allDone = true;
  let anyCancelled = false;

  for (const t of targets) {
    let runInfo = null;
    try {
      if (t.pr) {
        // PR → headRefOid → runs 조회.
        const prView = ghFn([
          'pr', 'view', String(t.pr), '--repo', t.repo,
          '--json', 'headRefOid,url,number', '--jq', '.',
        ]);
        if (!prView.ok) {
          results.push({ target: t, status: 'unknown', conclusion: null, error: prView.stderr.trim().slice(0, 200) });
          allDone = false;
          continue;
        }
        const pr = JSON.parse(prView.stdout);
        // headSha 기반 runs 목록 (최근 1건의 각 workflow).
        const runs = ghFn([
          'api',
          `repos/${t.repo}/actions/runs?head_sha=${pr.headRefOid}&per_page=20`,
          '--jq',
          '.workflow_runs | map({id:.id, name:.name, status:.status, conclusion:.conclusion, html_url:.html_url})',
        ]);
        if (!runs.ok) {
          results.push({ target: t, status: 'unknown', conclusion: null, error: runs.stderr.trim().slice(0, 200) });
          allDone = false;
          continue;
        }
        const rs = JSON.parse(runs.stdout);
        if (!rs.length) {
          results.push({ target: t, status: 'queued', conclusion: null, pr_url: pr.url });
          allDone = false;
          continue;
        }
        // "완료" 는 모든 run 의 status === 'completed'.
        const notDone = rs.filter((r) => r.status !== 'completed');
        if (notDone.length > 0) {
          results.push({ target: t, status: 'in_progress', conclusion: null, pr_url: pr.url, runs: rs });
          allDone = false;
          continue;
        }
        // 완료 — 결과 집계.
        const failed = rs.filter((r) => r.conclusion !== 'success');
        if (failed.length > 0) {
          const cancelled = failed.every((r) => r.conclusion === 'cancelled');
          if (cancelled) anyCancelled = true;
          results.push({
            target: t,
            status: 'completed',
            conclusion: cancelled ? 'cancelled' : 'failure',
            pr_url: pr.url,
            runs: rs,
          });
          failures.push({ target: t, failed_runs: failed, pr_url: pr.url });
        } else {
          results.push({ target: t, status: 'completed', conclusion: 'success', pr_url: pr.url, runs: rs });
        }
        continue;
      }
      if (t.run) {
        const runView = ghFn([
          'api', `repos/${t.repo}/actions/runs/${t.run}`,
          '--jq', '{id:.id, status:.status, conclusion:.conclusion, html_url:.html_url, name:.name}',
        ]);
        if (!runView.ok) {
          results.push({ target: t, status: 'unknown', conclusion: null, error: runView.stderr.trim().slice(0, 200) });
          allDone = false;
          continue;
        }
        runInfo = JSON.parse(runView.stdout);
        if (runInfo.status !== 'completed') {
          results.push({ target: t, status: runInfo.status, conclusion: null, run_url: runInfo.html_url });
          allDone = false;
          continue;
        }
        if (runInfo.conclusion !== 'success') {
          if (runInfo.conclusion === 'cancelled') anyCancelled = true;
          results.push({
            target: t, status: 'completed', conclusion: runInfo.conclusion, run_url: runInfo.html_url,
          });
          failures.push({ target: t, failed_runs: [runInfo], run_url: runInfo.html_url });
        } else {
          results.push({ target: t, status: 'completed', conclusion: 'success', run_url: runInfo.html_url });
        }
        continue;
      }
      // Unknown shape
      results.push({ target: t, status: 'unknown', conclusion: null, error: 'target 필드 없음' });
      allDone = false;
    } catch (e) {
      results.push({ target: t, status: 'unknown', conclusion: null, error: (e?.message || String(e)).slice(0, 200) });
      allDone = false;
    }
  }

  return { allDone, results, failures, cancelled: anyCancelled };
}

/**
 * fetchFailedJobLogs — 실패한 run 의 실패 job 로그 끝 N 줄을 수집.
 * @returns {Array<{target,run_id,job_name,tail}>}
 */
export function fetchFailedJobLogs({ failures, ghFn = runGh, tailLines = CI_WAIT_FAIL_LOG_TAIL_LINES } = {}) {
  const tails = [];
  for (const f of failures) {
    const runs = f.failed_runs || [];
    for (const r of runs) {
      try {
        const jobsR = ghFn([
          'api', `repos/${f.target.repo}/actions/runs/${r.id}/jobs`,
          '--jq', '.jobs | map(select(.conclusion != "success")) | map({id:.id, name:.name, conclusion:.conclusion})',
        ]);
        if (!jobsR.ok) {
          tails.push({ target: f.target, run_id: r.id, job_name: '(jobs 조회 실패)', tail: jobsR.stderr.slice(0, 500) });
          continue;
        }
        const jobs = JSON.parse(jobsR.stdout);
        for (const j of jobs) {
          const logR = ghFn([
            'run', 'view', String(r.id), '--repo', f.target.repo,
            '--job', String(j.id), '--log-failed',
          ], { timeoutMs: 20_000 });
          const lines = (logR.stdout || logR.stderr || '').split('\n');
          const tail = lines.slice(-tailLines).join('\n').slice(-6000);
          tails.push({ target: f.target, run_id: r.id, job_id: j.id, job_name: j.name, tail });
        }
      } catch (e) {
        tails.push({ target: f.target, run_id: r.id, job_name: '(exception)', tail: (e?.message || String(e)).slice(0, 500) });
      }
    }
  }
  return tails;
}

/**
 * formatCiWaitQueueFile — 후속 프롬프트 파일 본문 생성.
 */
export function formatCiWaitQueueFile({ originalId, hub, targets, results, failures, failureLogs, then, originalPromptPath }) {
  const parts = [];
  parts.push(`# ${originalId}-ci — CI 완료 후 이어서`);
  parts.push('');
  parts.push(`원 프롬프트: ${originalPromptPath || `queue/${hub}/${originalId}.md`}`);
  parts.push(`원 ID: ${originalId}`);
  parts.push('');
  parts.push('## CI 결과');
  for (const r of results) {
    const tgt = r.target;
    const ref = tgt.pr ? `${tgt.repo}#${tgt.pr}` : `${tgt.repo}:run:${tgt.run}`;
    const concl = r.conclusion ?? r.status;
    const icon = r.conclusion === 'success' ? '✅' : (r.conclusion === 'cancelled' ? '⚠️' : (r.status === 'unknown' ? '❓' : '❌'));
    parts.push(`- ${icon} ${ref} → ${concl}${r.pr_url ? ` (${r.pr_url})` : ''}${r.run_url ? ` (${r.run_url})` : ''}`);
    if (Array.isArray(r.runs)) {
      for (const run of r.runs) {
        parts.push(`  - run ${run.id} "${run.name}" · ${run.status}/${run.conclusion || '-'} · ${run.html_url}`);
      }
    }
    if (r.error) parts.push(`  - error: ${r.error}`);
  }
  if (failures?.length > 0) {
    parts.push('');
    parts.push('## 실패 잡 로그 (끝 80줄)');
    for (const t of (failureLogs || [])) {
      const ref = t.target.pr ? `${t.target.repo}#${t.target.pr}` : `${t.target.repo}:run:${t.target.run}`;
      parts.push('');
      parts.push(`### ${ref} · run ${t.run_id} · ${t.job_name}`);
      parts.push('```');
      parts.push((t.tail || '(no log)').trim());
      parts.push('```');
    }
  }
  if (then) {
    parts.push('');
    parts.push('## 끝나면 할 일');
    parts.push(then);
  }
  parts.push('');
  return parts.join('\n');
}

/**
 * CiWaitState — status/claims/<ID>.json 안에 들어가는 보조 상태.
 *   { targets, since, last_checked, then, original_prompt_path }
 */
export function buildCiWaitClaimNote({ runnerVersion, targets, then, originalLog }) {
  const list = targets.map((t) => (t.pr ? `${t.repo}#${t.pr}` : `${t.repo}:run:${t.run}`)).join(', ');
  return `runner-${runnerVersion} · CI-WAIT ${targets.length}건 (${list})${then ? ` · then=${then.slice(0, 80)}` : ''}${originalLog ? ` · 로그 ${originalLog}` : ''}`;
}

/**
 * listCiWaitClaims — claims dir 스캔.
 * @returns {Array<{id, hub, at, note, targets, since, last_checked, then}>}
 */
export function listCiWaitClaims(claimsDir) {
  if (!existsSync(claimsDir)) return [];
  const out = [];
  for (const f of readdirSync(claimsDir)) {
    if (!f.endsWith('.json')) continue;
    try {
      const claim = JSON.parse(readFileSync(join(claimsDir, f), 'utf8'));
      if (claim.state === 'ci-wait') out.push(claim);
    } catch { /* noop */ }
  }
  return out;
}

/**
 * writeCiWaitQueueFile — queue/<hub>/<id>-ci.md 를 생성 (상대경로 반환).
 * 이미 존재하면 덮어쓰지 않음.
 */
export function writeCiWaitQueueFile({ queueDir, hub, originalId, body }) {
  const dir = join(queueDir, hub);
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `${originalId}-ci.md`);
  if (existsSync(file)) return { file, created: false };
  writeFileSync(file, body, 'utf8');
  return { file, created: true };
}

/**
 * shouldCheckNow — min-interval gate.
 */
export function shouldCheckNow({ lastCheckedAtMs, nowMs, minIntervalMs = CI_WAIT_MIN_INTERVAL_MS }) {
  if (!lastCheckedAtMs) return true;
  return nowMs - lastCheckedAtMs >= minIntervalMs;
}

/**
 * isExpired — CI_WAIT_EXPIRY_MS 초과 시 true.
 */
export function isExpired({ sinceMs, nowMs, expiryMs = CI_WAIT_EXPIRY_MS }) {
  if (!sinceMs) return false;
  return nowMs - sinceMs >= expiryMs;
}
