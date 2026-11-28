#!/usr/bin/env node
// scripts/ci-watch-web/tests/test-server.mjs  M2-1129-C
// 테스트용 정적 서버 — index.html + ui.js + /api/state (fixture or 지정 파일)
// 사용: node test-server.mjs [--port 7701] [--fixture fixture.json]

import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const WEB  = join(HERE, '..');

const args = process.argv.slice(2);
function argVal(flag, dflt) {
  const i = args.indexOf(flag);
  if (i === -1) return dflt;
  return args[i + 1];
}
const PORT = Number(argVal('--port', '7701'));
const FIXTURE_PATH = (() => {
  const v = argVal('--fixture', 'fixture.json');
  return v.startsWith('/') ? v : join(HERE, v);
})();

if (!existsSync(FIXTURE_PATH)) {
  console.error(`[test-server] 파일 없음: ${FIXTURE_PATH}`);
  process.exit(1);
}

const INDEX = join(WEB, 'index.html');
const UI    = join(WEB, 'ui.js');

const server = createServer((req, res) => {
  if (req.method !== 'GET') { res.writeHead(405); res.end(); return; }
  try {
    if (req.url === '/api/state') {
      const body = readFileSync(FIXTURE_PATH);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
      res.end(body);
      return;
    }
    if (req.url === '/' || req.url === '/index.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(readFileSync(INDEX));
      return;
    }
    if (req.url === '/ui.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(readFileSync(UI));
      return;
    }
    res.writeHead(404); res.end('Not found');
  } catch (e) {
    res.writeHead(500); res.end(String(e.message));
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[test-server] http://127.0.0.1:${PORT}  fixture=${FIXTURE_PATH}`);
});
