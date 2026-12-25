// 임시(R0-1219-FX) — 프로세스마다 출력 · 신호 · 끝난 까닭을 파일로 남긴다
import fs from 'node:fs';
const f = process.env.ZZ_TRACE, me = `${(process.env.SIM_UP_HOME ?? process.env.HOME ?? '').split('/').slice(-3).join('/')} ${process.pid} ${process.argv.slice(1).map((a) => a.split('/').at(-1)).join(' ')} hub=${process.env.HUB_RUNNER_HUB ?? ''}${process.env.SIM_UP_HUB ?? ''}`;
if (f && /sim-up|run\.mjs/.test(process.argv[1] ?? '')) {
  const w = (s) => { try { fs.appendFileSync(f, `${Date.now()} [${me}] ${s}\n`); } catch {} };
  w('시작');
  for (const [n, s] of [['out', process.stdout], ['err', process.stderr]]) { const o = s.write.bind(s); s.write = (d, ...a) => { w(`${n}: ${String(d).trimEnd()}`); return o(d, ...a); }; s.on('error', (e) => { w(`${n} 스트림 오류 ${e.code} ${e.message}`); throw e; }); }
  const kill = process.kill.bind(process); process.kill = (p, s) => { if (s) w(`kill ${p} ${s}`); return kill(p, s); };
  process.on('uncaughtExceptionMonitor', (e) => w(`잡히지 않은 예외 ${e.stack}`));
  process.on('exit', (c) => w(`끝 ${c}`));
}
