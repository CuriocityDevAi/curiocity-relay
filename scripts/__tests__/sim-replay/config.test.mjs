// M3-1213-G — 재생기가 쓰는 앱 설정이 서로 맞물리는지.  실행: node --test scripts/__tests__/sim-replay/config.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT } from '../../../sim/core/replay/stack.mjs';

test('앱 설정: 시험 손님이 한 곳의 값으로 맞물린다 · 망가뜨림 목록이 그대로다', () => {
  const c = JSON.parse(fs.readFileSync(path.join(ROOT, 'sim/apps/meros-pos-cd/sim.config.json'), 'utf8')), g = c.replay.fixtures.test_customer, phone = c.replay.fill.find((f) => f.slot === 'phone').prefix_by_lane;
  assert.deepEqual(c.private_inputs.customers, [g.name]);
  assert.equal(g.phone, '+62' + (phone.pos + g.phone_tail).slice(1));
  assert.equal('08' + phone.cd + g.phone_tail, phone.pos + g.phone_tail);
  // M2-1218-B (U4) · 옛 이름 거울(셸 · serve.mjs 가 U5 까지 읽음)은 새 선언과 같아야 한다
  assert.deepEqual(c.replay.fake_phone, phone);
  assert.deepEqual(c.replay.customer, c.replay.states.map(({ lane, ...s }) => ({ state: s.state, app: lane, testid: s.testid })));
  assert.equal(c.replay.test_customer, undefined, '시험 손님은 fixtures 한 곳');
  assert.deepEqual(Object.keys(c.replay.breaks), ['amount', 'late', 'no-qr', 'change', 'no-customer', 'detached', 'detached-slow', 'inner-button', 'wrong-card', 'gone']);
  assert.equal(c.replay.pickers[0].row_prefix, c.private_inputs.customer_row);
  const always = [8093, 8094, 8095, 8096, 8097, 8098];
  assert.ok(![...c.replay.ports.backend, ...c.replay.ports.sim].some((p) => always.includes(p)), '상시 서버 포트를 쓰지 않는다');
  execFileSync('bash', ['-n', path.join(ROOT, 'scripts/sim-replay.sh')]);
});
