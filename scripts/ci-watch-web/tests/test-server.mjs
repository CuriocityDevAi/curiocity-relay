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

const TUI_SPINNER = ['⠋','⠙','⠹','⠸','⠼','⠴','⠦','⠧','⠇','⠏'];
const TUI_FRAME = [
  '\x1b[1mci-watch v8.3.7\x1b[0m   \x1b[36m●진행 5\x1b[0m  \x1b[2m■주의 0\x1b[0m  \x1b[32m✔머지 0\x1b[0m  \x1b[2mv8.3.7\x1b[0m',
  '\x1b[2m── 허브 ──────────────────────────────────────────\x1b[0m',
  '\x1b[1mm0 \x1b[0m \x1b[32m쉼\x1b[0m',
  '\x1b[1mm1 \x1b[0m \x1b[36m◐○○○○○○○○ M1-1128-H           \x1b[0m \x1b[2m60/60분\x1b[0m',
  '\x1b[1mm2 \x1b[0m \x1b[36m●◐○○○○○○○ M2-1129-C           \x1b[0m \x1b[2m45/60분\x1b[0m',
  '\x1b[1mm3 \x1b[0m \x1b[32m쉼\x1b[0m',
  '\x1b[1mr0 \x1b[0m \x1b[36m○◐○○○○○○○ R0-1129-E           \x1b[0m \x1b[2m10/60분\x1b[0m',
  '\x1b[2m── 9단계 ────────────────────────────────────────\x1b[0m',
  '\x1b[2m큐     작업   리포트 PR     CI대기 CI실행 CI결과 리뷰   머지   \x1b[0m',
  '\x1b[36m0      1      1      1      0      1      0      1      0      \x1b[0m',
];

const server = createServer((req, res) => {
  if (req.method !== 'GET') { res.writeHead(405); res.end(); return; }
  try {
    if (req.url === '/api/state') {
      const body = readFileSync(FIXTURE_PATH);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
      res.end(body);
      return;
    }
    if (req.url === '/api/tui-sse' || req.url.startsWith('/api/tui-sse?')) {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      res.write(':ok\n\n');
      // pipelineCount:5 (REST fixture는 6개 — SSE 값이 우선하는지 검증용)
      res.write(`data: ${JSON.stringify({ lines: TUI_FRAME, ts: Date.now(), pipelineCount: 5 })}\n\n`);
      let frame = 0;
      const timer = setInterval(() => {
        frame = (frame + 1) % 10;
        try {
          res.write(`event: spin\ndata: ${JSON.stringify({ f: frame, c: TUI_SPINNER[frame] })}\n\n`);
        } catch { clearInterval(timer); }
      }, 120);
      req.on('close', () => clearInterval(timer));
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
