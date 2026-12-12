// M3-1213-C — 실제 앱 설정이 번호 숫자판을 모두 아는지 (코어 시험은 앱 이름을 쓰지 않는다 · A4).
// 실행: node --test scripts/__tests__/sim-replay-app.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { filesFingerprint, scrubSteps } from '../../sim/core/replay/material.mjs';

const tap = (testid, ...around) => ({ app: 'a', kind: 'click', testid, testids: [testid, ...around] });

test('실제 앱 설정: 재료 선언이 있고 시드 파일이 실제로 있다 · 손님 화면과 POS 의 번호 숫자판을 안다', () => {
  const dir = new URL('../../sim/apps/meros-pos-cd/', import.meta.url);
  const cfg = JSON.parse(fs.readFileSync(new URL('sim.config.json', dir), 'utf8'));
  assert.match(filesFingerprint(dir.pathname, cfg.replay.seed_files), /^[0-9a-f]{64}$/);
  const kind = (testid, ...around) => scrubSteps([tap(testid, ...around)], cfg.private_inputs)[0].private;
  assert.equal(kind('key-1', 'keypad-panel'), 'phone');
  assert.equal(kind('key-1', 'keypad-screen'), 'phone');
  for (const pad of ['add-customer-phone-numpad', 'link-customer-numpad', 'customer-link-numpad']) assert.equal(kind('numpad-key-1', pad), 'phone');
  assert.equal(kind('numpad-key-1', 'numeric-keypad', 'late-link-phone'), 'phone');
  assert.equal(kind('numpad-key-1', 'numeric-keypad'), 'pin');
  for (const pad of cfg.private_inputs.keep_under) assert.equal(kind('numpad-key-1', pad), undefined);
});
