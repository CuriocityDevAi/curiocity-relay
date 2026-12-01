// sim/verify/serve-double-start.spec.mjs
// A: serve.mjs 를 두 번 띄우면 두 번째가 깔끔히 거절(포트 사용 중)되는지
// 사전 조건: port 8095 가 이미 열려 있어야 함 (run.sh 가 보장).

import { test, expect } from '@playwright/test';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVE_MJS = path.resolve(__dirname, '../core/build/serve.mjs');

test('A-serve-port-conflict — serve.mjs 두 번째 호출 시 EADDRINUSE 로 종료 (hanging 없음)', async () => {
  const result = await new Promise((resolve) => {
    const child = spawn(process.execPath, [SERVE_MJS], {
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env },
    });

    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });

    const timeout = setTimeout(() => {
      child.kill('SIGKILL');
      resolve({ code: null, stdout, stderr, timedOut: true });
    }, 8_000);

    child.on('close', (code) => {
      clearTimeout(timeout);
      resolve({ code, stdout, stderr, timedOut: false });
    });
  });

  // 두 번째 serve.mjs 는 8초 내 종료되어야 함 (포트 충돌 → hanging 아님)
  expect(result.timedOut, '두 번째 serve.mjs 가 8초 내 종료되지 않음 — hanging').toBe(false);

  // 정상 종료(0)가 아니어야 함
  expect(result.code, '두 번째 serve.mjs 가 exit 0 으로 종료 — 충돌 미감지').not.toBe(0);

  // stderr 에 EADDRINUSE 포함 (Node.js 기본 출력)
  const combined = result.stdout + result.stderr;
  expect(combined, 'EADDRINUSE 메시지 없음 — 충돌 원인 미출력').toMatch(
    /EADDRINUSE|address already in use/i
  );
});
