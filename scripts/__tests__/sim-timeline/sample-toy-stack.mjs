// M2-1217-AN — sample-toy 설정으로 설계심 서버 한 벌을 빈 포트 · 임시 폴더에 띄운다 (playwright globalSetup).
//   sample-toy 레인은 externalUrl 이라 앱 빌드가 없다 — 레인 목록 · 리다이렉트 시험만 이 서버로 돈다.
//   상시 서버(8094/8095) · 실채널에 쓰지 않는다 (SIM_CHANNEL=off · 임시 inbox/store).
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const freePort = () => new Promise((ok, no) => {
  const s = net.createServer().once('error', no).listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); });
});

export default async function sampleToyStack() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-toy-')), port = await freePort();
  fs.mkdirSync(path.join(dir, 'out'));
  const env = {
    ...process.env, SIM_APP: 'sample-toy', SIM_APP_DIR: '', SIM_PORT: String(port), SIM_OUT: path.join(dir, 'out'),
    SIM_INBOX: path.join(dir, 'inbox'), SIM_STORE_DIR: path.join(dir, 'store'), SIM_CHANNEL: 'off', SIM_LANES: '',
  };
  const log = fs.openSync(path.join(dir, 'serve.log'), 'a');
  const p = spawn('node', [path.join(ROOT, 'sim/core/build/serve.mjs')], { cwd: ROOT, env, stdio: ['ignore', log, log] });
  const down = () => { p.kill(); fs.rmSync(dir, { recursive: true, force: true }); };
  for (let i = 0; i < 100; i++) {
    if (p.exitCode !== null) break;
    try {
      const cfg = await (await fetch(`http://127.0.0.1:${port}/sim-config.json`)).json();
      if (cfg.config?.id === 'sample-toy') { process.env.SIM_PORT = String(port); return down; }
    } catch { /* 아직 안 뜸 */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  const tail = fs.readFileSync(path.join(dir, 'serve.log'), 'utf8').slice(-800);
  down();
  throw new Error(`sample-toy 설계심 서버가 안 떴다\n${tail}`);
}
