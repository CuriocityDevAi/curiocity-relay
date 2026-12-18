// M3-1219-B · U10 · 두 번째 안전줄: 바깥 계정 값(토큰 · 전화번호 id)은 가짜만. 진짜처럼 보이면 띄우지 않고, 그 값은 글에 남기지 않는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startFakes } from '../hub.mjs';
import { isFakeValue } from '../credentials.mjs';
import { manifest, fakes, root } from './fixtures/manifest.mjs';

const PRELOAD = fileURLToPath(new URL('../guard-preload.mjs', import.meta.url));
// 진짜 모양을 흉내 낸 지어낸 글(조각으로 이어 비밀 검사기가 진짜로 보지 않게)
const REALISH = `EA${'A'}${'Gx9'.repeat(12)}`;
const creds = (credentials) => ({ ...manifest, fakes: [{ ...fakes[0], credentials }, fakes[1]] });
const TOKEN = { env: 'TOY_WA_TOKEN', kind: 'token', value: 'sim-fake-token' };
const PHONE = { env: 'TOY_WA_PHONE_ID', kind: 'phone_id', value: '000000000000009' };
/** 거절되고, 그 글에 값이 없어야 한다 */
async function refuses(start, why) {
  await assert.rejects(Promise.resolve().then(start).then((h) => h?.close?.()), (e) => { assert.match(e.message, why); assert.ok(!e.message.includes(REALISH), '값이 글에 샜다'); return true; });
}

test('가짜 표시가 있는 값만 가짜다', () => {
  for (const v of ['sim-fake-token', 'sim-fake-1']) assert.equal(isFakeValue('token', v), true, v);
  for (const v of [REALISH, 'token', '', undefined, `sim-fake-${REALISH}`, 'x sim-fake-1']) assert.equal(isFakeValue('token', v), false);
  assert.equal(isFakeValue('phone_id', '000000000000009'), true);
  for (const v of ['106540352242922', '6200000000009', '000', '']) assert.equal(isFakeValue('phone_id', v), false, v);
  assert.equal(isFakeValue('toString', 'x'), false);
});

test('설정: 가짜 토큰 · 전화번호 id 를 안 적거나 진짜처럼 적으면 띄우지 않는다', async () => {
  await refuses(() => startFakes({ manifest: creds(undefined), root }), /가짜 token 가 없다[\s\S]*가짜 phone_id 가 없다/);
  await refuses(() => startFakes({ manifest: creds([TOKEN]), root }), /가짜 phone_id 가 없다/);
  await refuses(() => startFakes({ manifest: creds([{ ...TOKEN, value: REALISH }, PHONE]), root }), /TOY_WA_TOKEN: 가짜 값이 아니다/);
  await refuses(() => startFakes({ manifest: creds([TOKEN, { ...PHONE, value: '106540352242922' }]), root }), /TOY_WA_PHONE_ID: 가짜 값이 아니다/);
  await refuses(() => startFakes({ manifest: creds([TOKEN, { ...PHONE, env: TOKEN.env }]), root }), /겹친다/);
});

test('앱 환경 변수: 가짜 값으로 덮고 · 다른 이름으로 남은 진짜 토큰이면 멈춘다', async () => {
  const hub = await startFakes({ manifest, root });
  try {
    const env = hub.envFor({ PATH: '/bin', TOY_WA_TOKEN: REALISH });
    assert.deepEqual([env.TOY_WA_TOKEN, env.TOY_WA_PHONE_ID, env.PATH], [TOKEN.value, PHONE.value, '/bin']);
    await refuses(() => hub.envFor({ OLD_TOKEN: REALISH }), /OLD_TOKEN: 진짜 접근 토큰처럼/);
    // envFor 를 안 쓰고 띄워도 미리 읽기가 앱 코드 전에 끝낸다
    const boot = (extra) => spawnSync(process.execPath, ['--import', PRELOAD, '-e', 'console.log("APP RAN")'], { env: { PATH: process.env.PATH, ...hub.env, SIM_FAKES_GUARD_URL: '', ...extra }, encoding: 'utf8', timeout: 20000 });
    assert.match(boot({}).stdout, /APP RAN/);
    for (const extra of [{ TOY_WA_TOKEN: REALISH }, { TOY_WA_TOKEN: '' }, { TOY_WA_PHONE_ID: '106540352242922' }, { OLD_TOKEN: REALISH }]) {
      const r = boot(extra);
      assert.deepEqual([r.status, r.stdout], [78, ''], Object.keys(extra)[0]);
      assert.match(r.stderr, /띄우지 않음/);
      assert.ok(!r.stderr.includes(REALISH), '값이 글에 샜다');
    }
  } finally { await hub.close(); }
});

test('앱이 스스로 읽는 값 파일(.dev.vars · .env): 진짜 값이면 멈추고 견본 · 가짜 · 빈칸은 괜찮다', async (t) => {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'sim-cred-')));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.mkdirSync(path.join(dir, 'apps/a/src'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'apps/a/src/index.mjs'), '');
  const start = () => startFakes({ manifest: { ...manifest, fake_runtimes: [{ runtime: 'workerd', process: 'apps/a/src/index.mjs' }] }, root: dir });
  const vars = path.join(dir, 'apps/a/.dev.vars');
  fs.writeFileSync(`${vars}.example`, `TOY_WA_TOKEN=${REALISH}\n`);
  fs.writeFileSync(vars, '# 주석\nTOY_WA_TOKEN="sim-fake-token" # 가짜\nTOY_WA_PHONE_ID=\nOTHER=1\n');
  await (await start()).close();
  fs.writeFileSync(vars, `TOY_WA_TOKEN="${REALISH}"\n`);
  await refuses(start, /apps\/a\/\.dev\.vars · TOY_WA_TOKEN: 진짜일 수/);
  fs.rmSync(vars);
  fs.writeFileSync(path.join(dir, '.env.local'), `export SOMETHING=${REALISH}\n`);
  await refuses(start, /\.env\.local · SOMETHING: 진짜 접근 토큰처럼/);
});
