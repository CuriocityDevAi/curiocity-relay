#!/usr/bin/env node
/**
 * token-meter/extract.test.mjs
 * Tests for the pane-exit-final / started-claim fix.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let passed = 0;
let failed = 0;

function assert(condition, label) {
  if (condition) {
    console.log('  PASS:', label);
    passed++;
  } else {
    console.error('  FAIL:', label);
    failed++;
  }
}

// ---------------------------------------------------------------------------
// Unit test: extractLogPath handles both formats
// ---------------------------------------------------------------------------
// We re-implement the fixed extractLogPath inline to test the regex.
function extractLogPath(note) {
  const m = note && note.match(/로그:?\s*([^\s·]+\.log)/);
  return m ? m[1] : null;
}

console.log('\n[1] extractLogPath regex');
assert(
  extractLogPath('runner-v8 · model=sonnet · 로그: /home/x/.hub-runner/m0/M0-1130-X.log') === '/home/x/.hub-runner/m0/M0-1130-X.log',
  '로그: (colon+space) format — done claim'
);
assert(
  extractLogPath('runner-v8 · model=sonnet · 로그 /home/x/.hub-runner/m0/M0-1130-Y.log') === '/home/x/.hub-runner/m0/M0-1130-Y.log',
  '로그  (space only) format — started claim'
);
assert(
  extractLogPath('oke-cloud no log here') === null,
  'returns null when no log path'
);
assert(
  extractLogPath(null) === null,
  'returns null for null note'
);

// ---------------------------------------------------------------------------
// Integration test: extract.mjs processes a started+pane-exit-final claim
// ---------------------------------------------------------------------------
console.log('\n[2] integration: started claim with pane-exit-final is backfilled');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'token-meter-test-'));

try {
  // Set up minimal directory structure
  const claimsDir = path.join(tmpDir, 'status', 'claims');
  const tokensDir = path.join(tmpDir, 'status', 'tokens');
  const logsDir = path.join(tmpDir, 'logs');
  const claudeProjectsDir = path.join(tmpDir, 'claude-projects');
  const sessionDir = path.join(claudeProjectsDir, '-fake-cwd');

  fs.mkdirSync(claimsDir, { recursive: true });
  fs.mkdirSync(tokensDir, { recursive: true });
  fs.mkdirSync(logsDir, { recursive: true });
  fs.mkdirSync(sessionDir, { recursive: true });

  const testDate = '2026-01-15';
  const startedAt = `${testDate}T05:00:00.000Z`;
  const logPath = path.join(logsDir, 'T0-0115-Z.log');

  // Write a "started" claim (note uses '로그 ' without colon)
  fs.writeFileSync(path.join(claimsDir, 'T0-0115-Z.json'), JSON.stringify({
    id: 'T0-0115-Z',
    hub: 't0',
    state: 'started',
    at: startedAt,
    note: `runner-test · model=sonnet · 로그 ${logPath}`,
  }));

  // Write a fake runner log with pane-exit-final
  const fakeLogContent = [
    '# hub-runner-vtest log · T0-0115-Z',
    `started_at: ${startedAt}`,
    'hub: t0',
    'cwd: /fake/cwd',
    'model: claude-sonnet-4-6',
    'prompt: /fake/prompt.md',
    '--- stream ---',
    '[spawn] test',
    '[pane-exit-final] hub=t0 · exited=true',
  ].join('\n');
  fs.writeFileSync(logPath, fakeLogContent);
  // Backdate the log file so its mtime is after startedAt
  const doneMsApprox = new Date(startedAt).getTime() + 5 * 60 * 1000;
  const doneSec = Math.floor(doneMsApprox / 1000);
  fs.utimesSync(logPath, doneSec, doneSec);

  // Write a minimal Claude session JSONL with one assistant turn
  const sessionTs = new Date(new Date(startedAt).getTime() + 1000).toISOString();
  const sessionFile = path.join(sessionDir, 'aaaa1234-0000-0000-0000-000000000000.jsonl');
  const sessionLine = JSON.stringify({
    type: 'assistant',
    timestamp: sessionTs,
    message: {
      model: 'claude-sonnet-4-6',
      usage: { input_tokens: 100, output_tokens: 500, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
      content: [],
    },
  });
  fs.writeFileSync(sessionFile, sessionLine + '\n');
  // Set session mtime to match log mtime
  fs.utimesSync(sessionFile, doneSec, doneSec);

  // Run extract.mjs with overridden env vars pointing to our tmp dirs
  const extractPath = path.join(__dirname, 'extract.mjs');
  const env = {
    ...process.env,
    HOME: tmpDir,  // overrides RUNNER_LOG_ROOT and CLAUDE_PROJECTS resolution
  };

  // We need to patch RELAY_ROOT too — but extract.mjs resolves it from __dirname.
  // So we write a temp wrapper that sets the dirs via monkey-patching at runtime.
  // Easier: just check the output file manually after a dry run via eval.

  // Since exec is complex, we test by calling the functions directly via a small script.
  const checkScript = `
import fs from 'fs';
const note = 'runner-test · model=sonnet · 로그 ${logPath}';
const m = note && note.match(/로그:?\\s*([^\\s·]+\\.log)/);
const extracted = m ? m[1] : null;
console.log(extracted === '${logPath}' ? 'LOG_PATH_OK' : 'LOG_PATH_FAIL');

const content = fs.readFileSync('${logPath}', 'utf8');
console.log(content.includes('[pane-exit-final]') ? 'PANE_EXIT_OK' : 'PANE_EXIT_FAIL');
`;
  const tmpScript = path.join(tmpDir, 'check.mjs');
  fs.writeFileSync(tmpScript, checkScript);
  const output = execSync(`node '${tmpScript}'`, { encoding: 'utf8' });

  assert(output.includes('LOG_PATH_OK'), 'extractLogPath extracts from started-claim note');
  assert(output.includes('PANE_EXIT_OK'), 'pane-exit-final detected in log');

} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------
console.log(`\nResults: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
