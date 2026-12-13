// M3-1213-G — 실제 앱 시험이 스스로 새 DB · 빈 채널로 한 벌 띄우고 끝나면 치운다 (playwright globalSetup).
//   앞 시험이 쓴 DB 에서 돌리면 멀쩡한 코드도 빨강이었다. SIM_CHANNEL_DIR · SIM_OFF_PORT 를 직접 주면 예전처럼 SIM_PORT 에 떠 있는 것을 쓴다 FORK_SHA 를 주면 그 POS 로 띄운다 (SIM_PORT 만으로는 안 된다 — 허브 창에는 늘 들어 있다).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { bootStack, pinShas } from '../../sim/core/replay/stack.mjs';
import { loadConfig } from '../sim-build-fork.mjs';
import { makeTestChannel } from '../../sim/core/replay/test-channel.mjs';

export default async function ownStack(config) {
  if (process.env.SIM_CHANNEL_DIR || process.env.SIM_OFF_PORT) return undefined;
  const needs = config.metadata?.ownStack ?? [], dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-own-')), stacks = [];
  const down = async () => { for (const s of stacks.reverse()) await s.stop(); fs.rmSync(dir, { recursive: true, force: true }); };
  const shas = pinShas(loadConfig('meros-pos-cd'), process.env.FORK_SHA ? { pos: process.env.FORK_SHA } : {});
  const boot = async (name, channelDir) => { const s = await bootStack({ appId: 'meros-pos-cd', shas, dir: path.join(dir, name), channelDir, log: (t) => console.log('  ' + t) }); stacks.push(s); return s; };
  try {
    const channel = makeTestChannel(dir), stack = await boot('a', channel);
    Object.assign(process.env, { SIM_PORT: String(stack.simPort), SIM_CHANNEL_DIR: channel, SIM_INBOX: stack.inbox, SIM_OWN_BOOTSTRAP: stack.bootstrap });
    if (needs.includes('off')) process.env.SIM_OFF_PORT = String(await stack.addSim({ SIM_QR_STANDIN: 'off' }));
    if (needs.includes('fresh')) process.env.FRESH_PORT = String((await boot('b')).simPort);
  } catch (e) { await down(); throw e; }
  return down;
}
