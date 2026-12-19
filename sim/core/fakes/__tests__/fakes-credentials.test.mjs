// M3-1219-B · E · U10 · 설정에 적는 값은 가짜 표시가 있는 것만. 안 적으면 안 뜬다. 값은 글에 남기지 않는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startFakes } from '../hub.mjs';
import { isFakeValue } from '../credentials.mjs';
import { manifest, fakes, root } from './fixtures/manifest.mjs';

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

test('안 적으면 안 뜬다: 토큰이 필요한 가짜가 있는데 fake_runtimes 가 없거나 비었거나 모르는 실행기', async () => {
  for (const none of [undefined, null, []]) await refuses(() => startFakes({ manifest: { ...manifest, fake_runtimes: none }, root }), /wa: fake_runtimes 가 없다/);
  await refuses(() => startFakes({ manifest: { ...manifest, fake_runtimes: undefined, fakes: [{ ...fakes[0], serves: undefined }] }, servesByName: { wa: 'whatsapp_cloud' }, root }), /fake_runtimes 가 없다/);
  await refuses(() => startFakes({ manifest: { ...manifest, fake_runtimes: [{ runtime: 'bun', process: 'fixtures/toy-app.mjs' }] }, root }), /"bun"\) 를 모른다/);
});

test('fake_env: 비밀이 아닌 것이 뻔한 값만 · 겹치는 이름 · 실행 환경 이름은 안 된다 · 값은 글에 안 남는다', async () => {
  const bad = (fake_env) => () => startFakes({ manifest: { ...manifest, fake_env }, root });
  await refuses(bad({ OTHER: REALISH }), /OTHER: 가짜인지 알 수 없는/);
  await refuses(bad({ URL_A: `https://x.invalid/${REALISH}` }), /URL_A: 가짜인지/);
  await refuses(bad({ TOY_WA_TOKEN: 'sim-fake-2' }), /겹친다/);
  for (const name of ['NODE_OPTIONS', 'HOME', 'SIM_FAKES_BLOCK']) await refuses(bad({ [name]: 'x' }), /쓸 수 없는 이름/);
  await refuses(bad(['a']), /모양이 아니다/);
  await (await bad({ MODE: 'dev', FLAG: 'true', API: 'http://127.0.0.1:80/v1', TOKEN_B: 'sim-fake-b' })()).close();
});
