// M3-1213-G (L3) — 시험용 승인(현금 · QRIS+번호 · 손님 찾기 · 전에 온 손님)을 만들고 scripts/sim-replay.sh 를 그대로 돌린다:
//   멀쩡하면 전부 초록(0) · 앱을 망가뜨리면 빨강(1) · 재생 불가는 표에 세고 --strict 일 때만 1 · 서버가 안 뜨면 오류(2).
// 실행: npx playwright test -c scripts/__tests__/sim-replay   (스스로 새 DB 로 한 벌 띄운다 · 재생기는 또 다른 새 DB)
//   FORK_SHA=<sha> 그 POS 로 걷고 재생 · ALSO_FORK_SHA=<sha> 그 승인을 다른 POS 에서도 재생 (이름표가 생기기 전 · 뒤).
//   LOG_DIR 이 있으면 명령 출력을 남긴다.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { walkAndApprove } from './walks.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const CHANNEL = process.env.SIM_CHANNEL_DIR, URL_ = `http://127.0.0.1:${process.env.SIM_PORT}`;
const ids = {};
test.describe.configure({ mode: 'serial' });

async function replay(name, args, env = {}) {
  const out = test.info().outputPath('run');
  const p = spawn('bash', ['scripts/sim-replay.sh', '--channel', CHANNEL, '--out', out, ...(process.env.FORK_SHA && !args.includes('--fork-sha') ? ['--fork-sha', process.env.FORK_SHA] : []), ...args], { cwd: ROOT, env: { ...process.env, ...env } });
  let text = '';
  for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { text += d; });
  const code = await new Promise((r) => p.on('close', r));
  if (process.env.LOG_DIR) fs.writeFileSync(path.join(process.env.LOG_DIR, `cli-${name}.log`), text);
  const file = path.join(out, 'result.json');
  const rows = fs.existsSync(file) ? Object.fromEntries(JSON.parse(fs.readFileSync(file, 'utf8')).rows.map((r) => [r.id, r])) : {};
  return { code, text, rows };
}

for (const how of ['cash', 'cashByName', 'lookup', 'qrisPhone', 'returning']) {
  test(`걷고 승인: ${how}`, async ({ page }) => {
    execFileSync('node', [path.join(ROOT, 'scripts/sim-replay-reset.mjs'), process.env.SIM_OWN_BOOTSTRAP]); // 앞 길의 번호 입력이 남으면 다음 결제가 막힌다
    const { asked, reply } = await walkAndApprove(page, URL_, how);
    expect(asked, '판정이 묻는 것이 없어야 한다').toEqual([]);
    expect(reply.ok, JSON.stringify(reply)).toBe(true);
    ids[how] = reply.path_id;
    const { replay: kept } = JSON.parse(fs.readFileSync(path.join(CHANNEL, 'paths', reply.path_id, 'path.json'), 'utf8'));
    if (how === 'cashByName') expect(fs.readFileSync(path.join(CHANNEL, 'paths', reply.path_id, 'trace.jsonl'), 'utf8').split('\n')[0]).toMatch(/"testid":"product-handle_croissant_card"/);
    if (how === 'returning') expect(kept.customer.state).toBe('returning');
    if (how === 'qrisPhone') expect(kept.customer.state).toBe('first_visit');
  });
}

test('멀쩡한 앱 · 새 DB: 전부 초록 · 재료 없는 옛 기록은 "재생 불가"로 세고 --strict 면 1', async () => {
  const old = path.join(CHANNEL, 'paths', '0ldrecord');
  fs.cpSync(path.join(CHANNEL, 'paths', ids.cash), old, { recursive: true });
  const meta = JSON.parse(fs.readFileSync(path.join(old, 'path.json'), 'utf8'));
  delete meta.replay;
  fs.writeFileSync(path.join(old, 'path.json'), JSON.stringify(meta));

  const got = await replay('green', []);
  expect(got.code, got.text).toBe(0);
  for (const id of new Set(Object.values(ids))) expect(got.rows[id].color, got.text).toBe('green');
  expect(got.text).toMatch(/재생 불가 1개/);
  expect(got.rows['0ldrecord'].reason).toMatch(/다시 승인 필요/);
  expect((await replay('strict', ['--strict', '--paths', '0ldrecord'])).code).toBe(1);
});

for (const [name, how, where] of [['amount', 'cash', /receipt-totals/], ['late', 'cash', /지켜보기/], ['no-qr', 'qrisPhone', /cd qris-qr-svg/], ['change', 'cash', /pos cash-change/], ['gone', 'cash', /계속 떠 있는지/], ['no-customer', 'lookup', /pos cart-customer-name/],
  ['detached', 'lookup', /6단계 · pos cart-customer-name/], ['detached-slow', 'lookup', /6단계 · pos cart-customer-name/], ['inner-button', 'cashByName', /1단계/], ['wrong-card', 'cashByName', /\d단계/]]) {
  test(`망가뜨림 ${name} → 빨강`, async () => {
    const kept = fs.readFileSync(path.join(CHANNEL, 'paths', ids[how], 'expected.json'), 'utf8');
    test.skip(how === 'lookup' && !kept.includes('cart-customer-name'), '이 POS 에는 손님 이름표가 아직 없음 (fork #357)');
    const got = await replay(name, ['--paths', ids[how], '--break', name]);
    expect(got.code, got.text).toBe(1);
    expect(got.rows[ids[how]].color).toBe('red');
    expect(got.rows[ids[how]].at).toMatch(where);
    expect(fs.existsSync(got.rows[ids[how]].shot)).toBe(true);
  });
}

test('손님 찾기: 승인한 POS 와 이름표가 다른 POS 에서도 같은 길로 재생된다', async () => {
  test.skip(!process.env.ALSO_FORK_SHA, 'ALSO_FORK_SHA 가 없음');
  const got = await replay('also', ['--paths', ids.lookup, '--fork-sha', process.env.ALSO_FORK_SHA]);
  expect(got.code, got.text).toBe(0);
});

test('서버가 안 뜨거나 SHA 가 없으면 초록 0개가 아니라 오류(2)', async () => {
  for (const [name, args, env] of [['no-db', [], { DB_PORT: '5999' }], ['no-sha', ['--storeport-sha', '1234567'], {}]]) {
    const got = await replay(name, args, env);
    expect(got.code, got.text).toBe(2);
    expect(got.text).toMatch(/초록도 빨강도 아님/);
    expect(got.text).not.toMatch(/결과: 초록/);
  }
});
