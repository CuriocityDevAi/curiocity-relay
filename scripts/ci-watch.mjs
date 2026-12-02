#!/usr/bin/env node
// scripts/ci-watch.mjs  — 옛 이름 호환 연결. 이제 tower — node scripts/tower.mjs
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
process.stderr.write('이제 tower — node scripts/tower.mjs\n');
const child = spawn(process.execPath, [resolve(HERE, 'tower.mjs'), ...process.argv.slice(2)], { stdio: 'inherit' });
child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 0);
});
