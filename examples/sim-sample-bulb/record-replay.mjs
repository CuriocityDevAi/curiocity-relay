// M1-1219-W (U7) · 견본 길을 실제로 걷고 승인해 replay-channel/ 에 담는다 (재생 기록이 바뀌었을 때 사람이 돌린다 · CI 는 담긴 것을 읽기만).
//   임시 채널 저장소에만 쓴다 — 실채널에 닿지 않는다. 사용: node examples/sim-sample-bulb/record-replay.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { loadConfig } from '../../scripts/sim-build-fork.mjs';
import { bootStack, findModules } from '../../sim/core/replay/stack.mjs';
import { makeTestChannel } from '../../sim/core/replay/test-channel.mjs';

const APP = 'toy-replay', here = path.dirname(fileURLToPath(import.meta.url));
const modules = process.env.PW_MODULES ?? findModules(loadConfig(APP));
const { chromium } = createRequire(path.join(modules, 'x.js'))('@playwright/test');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'toy-record-'));
process.env.SIM_CHANNEL_LAYOUT = 'app';
const channelDir = makeTestChannel(tmp);
let stack, browser;
try {
  stack = await bootStack({ appId: APP, dir: path.join(tmp, 'stack'), channelDir, log: console.log });
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(8_000);
  await page.goto(stack.url + '/');
  const [ca, la] = ['ca', 'la'].map((id) => page.frameLocator('#frame-' + id));
  const both = async (want) => { for (const f of [ca.getByTestId('bulb-state'), la.getByTestId('bulb-state-display')]) await f.filter({ hasText: want }).waitFor(); await page.waitForTimeout(3000); };
  await both('off');
  await ca.getByTestId('toggle-btn').click(); await both('on');
  await ca.getByTestId('toggle-btn').click(); await both('off');
  await page.locator('[data-testid-end-path]').first().click();
  await page.locator('[data-testid-ap-backdrop]').waitFor();
  await page.locator('.ap-loading').waitFor({ state: 'detached' });
  if (!(await page.locator('[data-testid-ap-approve]').count())) throw new Error('승인할 수 없음: ' + (await page.locator('[data-testid-ap-backdrop]').innerText()) + JSON.stringify(await page.evaluate(() => window.__shell_state__.steps)));
  for (const ok of await page.locator('[data-testid-ap-ex-ok]').all()) await ok.click();
  const [answer] = await Promise.all([page.waitForResponse((r) => r.url().endsWith('/sim/approvals') && r.request().method() === 'POST'), page.locator('[data-testid-ap-approve]').click()]);
  const reply = await answer.json();
  if (!reply.ok) throw new Error('승인 거절: ' + JSON.stringify(reply));
  const to = path.join(here, 'replay-channel');
  fs.rmSync(to, { recursive: true, force: true });
  fs.cpSync(path.join(channelDir, 'paths', APP, reply.path_id), path.join(to, 'paths', APP, reply.path_id), { recursive: true });
  console.log('담음: ' + reply.path_id);
} finally {
  await browser?.close();
  await stack?.stop();
  fs.rmSync(tmp, { recursive: true, force: true });
}
